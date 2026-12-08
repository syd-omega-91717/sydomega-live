import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.8";
import { secretKey, publishableKey } from "../_shared/keys.ts";
import { assertUploadSize, assertSupportedMime, assertKycDocument, MAX_KYC_UPLOAD_BYTES, detectMime, sha256Hex } from "../_shared/content-validation.mjs";

const url = Deno.env.get("SUPABASE_URL")!;
const adminKey = secretKey();
const publicKey = publishableKey();
const admin = adminKey ? createClient(url, adminKey) : null;

// Fail closed until a real malware scanner is integrated and independently verified.
const KYC_MALWARE_SCAN_PIPELINE_AVAILABLE = false;


const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

function callerClient(req: Request) {
  const auth = req.headers.get("Authorization");
  if (!auth || !publicKey) return null;
  return createClient(url, publicKey, { global: { headers: { Authorization: auth } } });
}

function requestJwtClaims(req: Request): Record<string, unknown> | null {
  const authorization = req.headers.get("Authorization") || "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) return null;
  try {
    const encoded = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = encoded.padEnd(Math.ceil(encoded.length / 4) * 4, "=");
    const binary = atob(padded);
    const payload = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const claims = JSON.parse(new TextDecoder().decode(payload));
    return claims && typeof claims === "object" && !Array.isArray(claims) ? claims : null;
  } catch {
    return null;
  }
}

function safeName(value: unknown): string {
  if (typeof value !== "string" || !value.trim() || value.length > 255) {
    throw new Error("invalid_filename");
  }
  const cleaned = value.replace(/[^A-Za-z0-9._-]+/g, "_");
  if (!cleaned || cleaned === "." || cleaned === "..") throw new Error("invalid_filename");
  return cleaned;
}

function parseOwnedPath(value: unknown, userId: string): { path: string; folder: string; objectName: string } {
  if (typeof value !== "string" || !value || value.length > 1024) throw new Error("invalid_path");
  const parts = value.split("/");
  if (parts[0] !== userId) throw new Error("path_not_owned");
  if (
    parts.length < 2 ||
    parts.some((part) =>
      !part || part === "." || part === ".." || part.length > 255 ||
      part.includes("\\") || /[\u0000-\u001f\u007f]/.test(part)
    )
  ) throw new Error("invalid_path");

  const objectName = parts[parts.length - 1];
  const folder = parts.slice(0, -1).join("/");
  return { path: value, folder, objectName };
}

async function removeAndConfirm(path: string, folder: string, objectName: string): Promise<boolean> {
  if (!admin) return false;
  const storage = admin.storage.from("uploads");
  const removed = await storage.remove([path]);
  if (removed.error) return false;
  const { data, error } = await storage.list(folder, { limit: 100, search: objectName });
  if (error) return false;
  return !(data || []).some((entry) => entry.name === objectName && entry.id);
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const caller = callerClient(req);
  if (!caller) return json({ error: "not_authenticated" }, 401);
  let userId: string | null = null;
  try {
    const { data, error } = await caller.auth.getUser();
    userId = error || !data?.user ? null : data.user.id;
  } catch {
    userId = null;
  }
  if (!userId) return json({ error: "not_authenticated" }, 401);
  if (!admin) return json({ error: "server_not_configured" }, 503);

  try {
    const body = await req.json();
    if (body?.bucket !== "uploads") return json({ error: "unsupported_bucket" }, 400);

    const filename = safeName(body?.filename);
    const ownedPath = parseOwnedPath(body?.path, userId);
    const { path, folder, objectName } = ownedPath;
    const storage = admin.storage.from("uploads");

    // Storage.list() is scoped to one folder. Resolve the actual parent folder
    // so valid nested object paths do not fail or accidentally match a sibling.
    const { data: objects, error: listError } = await storage.list(folder, {
      limit: 100,
      search: objectName,
    });
    if (listError) throw listError;
    const object = (objects || []).find((entry) => entry.name === objectName && entry.id);
    if (!object) return json({ error: "object_not_found" }, 404);

    if (body?.requested_content_type === "kyc_identity_document") {
      const rejectKyc = async (error: string) => {
        const cleanupConfirmed = await removeAndConfirm(path, folder, objectName);
        if (!cleanupConfirmed) {
          console.error(JSON.stringify({
            event: "KYC_REJECTED_UPLOAD_CLEANUP_UNCONFIRMED",
            reason: error,
          }));
        }
        return json({
          ok: false,
          error,
          cleanup_state: cleanupConfirmed ? "CONFIRMED" : "UNCONFIRMED",
        });
      };

      if (body?.consent !== true) return await rejectKyc("consent_required");
      // KYC remains closed by default. Re-check the flag server-side before
      // reading identity bytes; a caller cannot bypass the page-level gate.
      const [intake, scanGate, providerGate] = await Promise.all([
        caller.rpc("get_platform_flag", { p_key: "kyc_intake_enabled" }),
        caller.rpc("get_platform_flag", { p_key: "kyc_document_scan_enabled" }),
        caller.rpc("get_platform_flag", { p_key: "kyc_provider_approved" }),
      ]);
      if (intake.error || scanGate.error || providerGate.error) {
        return await rejectKyc("kyc_intake_unavailable");
      }
      if (intake.data !== true) return await rejectKyc("intake_closed");
      if (scanGate.data !== true || !KYC_MALWARE_SCAN_PIPELINE_AVAILABLE) {
        return await rejectKyc("kyc_scanning_unavailable");
      }
      if (providerGate.data !== true) return await rejectKyc("kyc_provider_not_approved");

      const claims = requestJwtClaims(req);
      if (!claims || claims.sub !== userId || claims.role !== "authenticated") {
        return await rejectKyc("not_authenticated");
      }
      if (claims.aal !== "aal2") return await rejectKyc("aal2_required");

      // Use Storage metadata as a bounded preflight only; the downloaded Blob
      // size remains authoritative and is checked again below.
      const listedKycSize = Number(object.metadata?.size);
      if (Number.isFinite(listedKycSize) && listedKycSize > MAX_KYC_UPLOAD_BYTES) {
        return await rejectKyc("kyc_file_too_large");
      }

      const { data: kycBlob, error: kycDownloadError } = await storage.download(path);
      if (kycDownloadError || !kycBlob) {
        return json({ ok: false, error: "kyc_validation_unavailable", cleanup_state: "NOT_ATTEMPTED" });
      }
      if (!Number.isFinite(kycBlob.size) || kycBlob.size <= 0) {
        return await rejectKyc("kyc_size_mismatch");
      }
      if (kycBlob.size > MAX_KYC_UPLOAD_BYTES) return await rejectKyc("kyc_file_too_large");

      const kycBytes = new Uint8Array(await kycBlob.arrayBuffer());
      if (kycBytes.byteLength !== kycBlob.size) return await rejectKyc("kyc_size_mismatch");
      const declaredKycMime = object.metadata?.mimetype;
      let kycValidation;
      try {
        kycValidation = assertKycDocument(kycBytes, declaredKycMime, objectName);
      } catch (error) {
        const reason = error instanceof Error ? error.message : "kyc_validation_unavailable";
        if ([
          "unsupported_kyc_file_type",
          "kyc_mime_mismatch",
          "kyc_extension_mismatch",
          "kyc_size_mismatch",
        ].includes(reason)) return await rejectKyc(reason);
        return json({ ok: false, error: "kyc_validation_unavailable", cleanup_state: "NOT_ATTEMPTED" });
      }
      const kycMimeType = kycValidation.mimeType;

      let submission;
      try {
        // The migration revokes the legacy member-callable submit_kyc RPC.
        // Only this JWT-verified Edge Function may invoke the service-role
        // bridge after binding the signed subject and AAL2 claim to getUser().
        submission = await admin.rpc("submit_kyc_from_ingest", {
          p_user_id: userId,
          p_doc_path: path,
          p_consent: true,
          p_aal2: claims.aal === "aal2",
        });
      } catch {
        return json({ ok: false, error: "kyc_submission_uncertain", cleanup_state: "NOT_ATTEMPTED" });
      }
      if (submission.error) {
        // The RPC may have committed before a transport failure was observed.
        // Preserve the private object until the member's state can be re-read.
        return json({ ok: false, error: "kyc_submission_uncertain", cleanup_state: "NOT_ATTEMPTED" });
      }
      if (!submission.data || submission.data.ok !== true) {
        const reason = typeof submission.data?.error === "string"
          ? submission.data.error
          : "kyc_submission_rejected";
        return await rejectKyc(reason);
      }

      let replacedCleanupState = "NOT_REQUIRED";
      const replacedPath = typeof submission.data.replaced === "string" ? submission.data.replaced : null;
      if (replacedPath && replacedPath !== path) {
        try {
          const previous = parseOwnedPath(replacedPath, userId);
          const removed = await removeAndConfirm(previous.path, previous.folder, previous.objectName);
          replacedCleanupState = removed ? "CONFIRMED" : "UNCONFIRMED";
        } catch {
          replacedCleanupState = "UNCONFIRMED";
        }
        if (replacedCleanupState === "UNCONFIRMED") {
          console.error(JSON.stringify({
            event: "KYC_REPLACED_DOCUMENT_CLEANUP_UNCONFIRMED",
          }));
        }
      }

      return json({
        ok: true,
        status: "submitted",
        detected_mime_type: kycMimeType,
        size_bytes: kycBytes.byteLength,
        replaced_cleanup_state: replacedCleanupState,
      });
    }

    // Never trust client-supplied size or MIME. Download the private object,
    // enforce the same 50 MiB limit as the bucket, identify its byte signature,
    // and calculate SHA-256 before registering metadata.
    const { data: objectBlob, error: downloadError } = await storage.download(path);
    if (downloadError || !objectBlob) throw downloadError || new Error("object_download_failed");

    let sizeBytes: number;
    try {
      sizeBytes = assertUploadSize(objectBlob.size);
    } catch (error) {
      if (error instanceof RangeError && error.message === "upload_too_large") {
        return json({ error: "upload_too_large" }, 413);
      }
      throw error;
    }

    const bytes = new Uint8Array(await objectBlob.arrayBuffer());
    if (bytes.byteLength !== sizeBytes) throw new Error("object_size_mismatch");
    const mimeType = detectMime(bytes);
    assertSupportedMime(mimeType);
    const checksum = await sha256Hex(bytes);
    const declaredMime = object.metadata?.mimetype;
    const declaredMimeType = typeof declaredMime === "string" && declaredMime.length <= 255
      ? declaredMime
      : null;
    const signatureState = mimeType === "application/octet-stream"
      ? "UNRECOGNIZED_BINARY"
      : "SIGNATURE_IDENTIFIED";

    const { data: existing, error: existingError } = await admin
      .from("storage_files")
      .select("id,storage_path,owner_id,checksum")
      .eq("storage_path", path)
      .eq("owner_id", userId)
      .limit(1)
      .maybeSingle();
    if (existingError) throw existingError;
    if (existing) {
      if (existing.checksum && existing.checksum !== checksum) {
        return json({ error: "path_content_conflict" }, 409);
      }
      return json({
        ok: true,
        duplicate: true,
        content_id: "storage_files:" + existing.id,
        file: existing,
        checksum,
        detected_mime_type: mimeType,
        signature_state: signatureState,
        scan_state: "UNAVAILABLE",
        review_state: "PENDING_REVIEW",
      });
    }

    const { data: file, error: insertError } = await admin
      .from("storage_files")
      .insert({
        owner_id: userId,
        folder: userId,
        filename,
        storage_path: path,
        mime_type: mimeType,
        extension: filename.includes(".") ? filename.split(".").pop() : null,
        size_bytes: sizeBytes,
        checksum,
        visibility: "private",
      })
      .select("id,owner_id,folder,filename,storage_path,mime_type,extension,size_bytes,checksum,visibility,created_at")
      .single();
    if (insertError) throw insertError;

    const { error: eventError } = await admin.from("omega_platform_events").insert({
      // event_id is NOT NULL with no default live (20261002073936).
      event_id: crypto.randomUUID(),
      event_type: "evidence_recorded",
      route: "/content",
      actor_user_id: userId,
      metadata: {
        schema_version: "1",
        event_name: "content_asset_registered",
        content_id: "storage_files:" + file.id,
        storage_path: path,
        review_state: "PENDING_REVIEW",
        rights_state: "UNVERIFIED",
        publication_state: "UNVERIFIED",
        entitlement_state: "UNVERIFIED",
        scan_state: "UNAVAILABLE",
        size_bytes: sizeBytes,
        detected_mime_type: mimeType,
        declared_mime_type: declaredMimeType,
        signature_state: signatureState,
        sha256: checksum,
      },
    });

    if (eventError) {
      // Registration is not complete until its audit event exists. Compensate
      // both writes and the already-uploaded object; report partial rollback in
      // server logs without leaking provider/database errors to the caller.
      const rollback = await admin.from("storage_files").delete().eq("id", file.id).eq("owner_id", userId);
      const objectRollback = await storage.remove([path]);
      const rollbackState = !rollback.error && !objectRollback.error ? "complete" : "partial";
      console.error(JSON.stringify({
        event: "CONTENT_INGEST_ROLLBACK",
        content_id: "storage_files:" + file.id,
        path,
        rollback_state: rollbackState,
        metadata_rollback_failed: Boolean(rollback.error),
        object_rollback_failed: Boolean(objectRollback.error),
      }));
      return json({ error: "content_registration_failed", rollback_state: rollbackState }, 500);
    }

    return json({
      ok: true,
      duplicate: false,
      content_id: "storage_files:" + file.id,
      file,
      checksum,
      detected_mime_type: mimeType,
      signature_state: signatureState,
      scan_state: "UNAVAILABLE",
      review_state: "PENDING_REVIEW",
    }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "content_ingest_failed";
    // Supabase errors are plain objects, not Error instances: log their code so a
    // 500 names its cause server-side. Never returned to the caller.
    const detail = error as { code?: unknown; message?: unknown } | null;
    console.error(JSON.stringify({
      event: "CONTENT_INGEST_FAILED",
      code: typeof detail?.code === "string" ? detail.code : null,
      detail: typeof detail?.message === "string" ? detail.message.slice(0, 300) : null,
    }));
    const clientErrors = new Set([
      "invalid_filename",
      "unsupported_bucket",
      "invalid_path",
      "path_not_owned",
      "upload_too_large",
      "unsupported_file_type",
    ]);
    return json(
      { error: clientErrors.has(message) ? message : "content_ingest_failed" },
      clientErrors.has(message) ? (message === "path_not_owned" ? 403 : message === "upload_too_large" ? 413 : message === "unsupported_file_type" ? 415 : 400) : 500,
    );
  }
});
