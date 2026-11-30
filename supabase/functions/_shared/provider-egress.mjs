// Shared fail-closed outbound provider request primitives.
// Exact host allowlists are owner-controlled configuration, not user input.
// DNS rebinding is not solved by URL parsing alone; production provider activation
// still requires provider-owned domains and a controlled egress/DNS policy.

const RESERVED_SUFFIXES = [
  ".localhost",
  ".local",
  ".internal",
  ".test",
  ".invalid",
  ".example",
  ".onion",
  ".home.arpa",
  ".nip.io",
  ".sslip.io",
  ".xip.io",
  ".localtest.me",
];

function isIpLikeHost(host) {
  return host.includes(":") ||
    /^(?:0x[0-9a-f]+|[0-9]+)(?:\.(?:0x[0-9a-f]+|[0-9]+)){0,3}$/i.test(host);
}

function isValidDnsHost(value) {
  if (typeof value !== "string") return false;
  const host = value.trim().toLowerCase();
  if (!host || host.length > 253 || host.endsWith(".") || host.includes("*")) return false;
  if (isIpLikeHost(host) || RESERVED_SUFFIXES.some((suffix) => host === suffix.slice(1) || host.endsWith(suffix))) {
    return false;
  }
  if (!/^[a-z0-9.-]+$/.test(host) || host.includes("..")) return false;
  const labels = host.split(".");
  return labels.length >= 2 && labels.every((label) =>
    label.length > 0 && label.length <= 63 &&
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)
  );
}

export function parseProviderHostAllowlist(raw, providerKey) {
  if (typeof raw !== "string" || !raw.trim() || typeof providerKey !== "string") return new Set();
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return new Set();
    const hosts = parsed[providerKey];
    if (!Array.isArray(hosts)) return new Set();
    return new Set(hosts.filter(isValidDnsHost).map((host) => host.trim().toLowerCase()));
  } catch {
    return new Set();
  }
}

export function parseExactHostAllowlist(raw) {
  if (typeof raw !== "string" || !raw.trim()) return new Set();
  return new Set(raw.split(",").filter(isValidDnsHost).map((host) => host.trim().toLowerCase()));
}

export function validateHttpsProviderUrl(raw, allowedHosts) {
  if (typeof raw !== "string" || !raw.trim() || !(allowedHosts instanceof Set) || !allowedHosts.size) {
    throw new Error("provider_destination_not_allowed");
  }
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("provider_destination_not_allowed");
  }
  const host = url.hostname.toLowerCase();
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (url.port && url.port !== "443") ||
    !isValidDnsHost(host) ||
    !allowedHosts.has(host)
  ) {
    throw new Error("provider_destination_not_allowed");
  }
  return url;
}

export function isJsonContentType(value) {
  if (typeof value !== "string") return false;
  const mediaType = value.split(";", 1)[0].trim().toLowerCase();
  return mediaType === "application/json" || mediaType.endsWith("+json");
}

export function parseJsonObject(raw) {
  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new TypeError("provider_response_invalid_json");
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError("provider_response_invalid_json");
  }
  return value;
}

export async function readBoundedText(response, maxBytes) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new TypeError("invalid_provider_response_limit");
  }
  const declaredLength = response.headers.get("content-length");
  if (declaredLength && /^\d+$/.test(declaredLength) && Number(declaredLength) > maxBytes) {
    await response.body?.cancel();
    throw new RangeError("provider_response_too_large");
  }
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new RangeError("provider_response_too_large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new TypeError("provider_response_invalid_utf8");
  }
}
