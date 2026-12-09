#!/usr/bin/env python3
"""Read-only capture of the Supabase Edge Function runtime state, proposed as a new snapshot.

Compares what the provider runs against supabase/functions/ byte for byte and writes a PROPOSED
docs/runtime/supabase-edge-functions-live.json. It never edits the repository: a person (or a reviewed PR)
copies the artifact in. Provider facts come from two read-only sources the workflow supplies:
  --list      JSON from GET /v1/projects/<ref>/functions  (slug, version, verify_jwt, status, updated_at, ezbr_sha256)
  --downloads dir produced by `supabase functions download` (mirrors supabase/functions/<slug>/...)
A function is DEPLOYED only if every file the snapshot binds (index.ts plus declared dependencies) is
byte-identical to the provider's copy; otherwise it is PENDING_DEPLOY. A file the provider copy lacks is
reported UNVERIFIED and keeps the function PENDING_DEPLOY: absence of proof is never recorded as parity.

Usage: supabase-edge-capture.py --list list.json --downloads DIR --out proposed.json [--source-commit SHA]
"""
from __future__ import annotations
import argparse, copy, datetime as dt, hashlib, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FUNCTIONS = ROOT / "supabase" / "functions"
SNAPSHOT = ROOT / "docs" / "runtime" / "supabase-edge-functions-live.json"


def blob_sha(data: bytes) -> str:
    # Git defines a blob's identity as SHA-1 of this header + content (as scripts/supabase-edge-runtime-reconciliation.py
    # computes it); this is an identity comparison against git, not a security use.
    # nosemgrep: python.lang.security.insecure-hash-algorithms.insecure-hash-algorithm-sha1
    return hashlib.sha1(b"blob %d\0" % len(data) + data, usedforsecurity=False).hexdigest()


def iso(ms_or_iso) -> str:
    if isinstance(ms_or_iso, (int, float)):
        return dt.datetime.fromtimestamp(ms_or_iso / 1000, dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.") + f"{int(ms_or_iso) % 1000:03d}Z"
    return str(ms_or_iso)


def bound_files(slug: str, row: dict) -> dict:
    files = row.get("repository_files_blob_sha") or {"index.ts": row.get("repository_blob_sha")}
    out = {}
    for rel in files:
        out[rel] = (FUNCTIONS / slug / rel).resolve()
    return out


def provider_copy(downloads: Path, slug: str, rel: str) -> Path:
    return (downloads / "supabase" / "functions" / slug / rel).resolve()


def capture(snapshot: dict, listing: list, downloads: Path, captured_at: str, source_commit: str | None):
    live = {f["slug"]: f for f in listing}
    proposed = copy.deepcopy(snapshot)
    report, problems = [], []
    for slug, row in sorted(proposed["functions"].items()):
        if row["state"] == "LOCAL_ONLY":
            if slug in live:
                problems.append(f"{slug}: recorded LOCAL_ONLY but the provider runs it")
            continue
        prov = live.get(slug)
        if prov is None:
            problems.append(f"{slug}: recorded {row['state']} but absent from the provider")
            continue
        verdicts, shas = [], {}
        for rel, repo_path in bound_files(slug, row).items():
            if not repo_path.is_file():
                verdicts.append((rel, "MISSING_IN_REPO")); continue
            repo_sha = blob_sha(repo_path.read_bytes()); shas[rel] = repo_sha
            theirs = provider_copy(downloads, slug, rel)
            if not theirs.is_file():
                verdicts.append((rel, "UNVERIFIED")); continue
            verdicts.append((rel, "MATCH" if blob_sha(theirs.read_bytes()) == repo_sha else "DIFFERS"))
        exact = bool(verdicts) and all(v == "MATCH" for _, v in verdicts)
        row.update({
            "version": prov["version"], "verify_jwt": prov["verify_jwt"], "provider_status": prov["status"],
            "live_sha256": prov.get("ezbr_sha256", row.get("live_sha256")),
            "provider_observed_at": captured_at, "provider_updated_at": iso(prov["updated_at"]),
            "repository_blob_sha": shas.get("index.ts", row["repository_blob_sha"]),
        })
        if row.get("repository_files_blob_sha"):
            row["repository_files_blob_sha"] = {**row["repository_files_blob_sha"], **shas}
        if exact:
            row["state"], row["source_parity"] = "DEPLOYED", "EXACT_ENTRYPOINT_MATCH"
            row.pop("pending_note", None)
        else:
            row["state"], row["source_parity"] = "PENDING_DEPLOY", "SOURCE_AHEAD_OF_PROVIDER"
            row["pending_note"] = ("Provider copy is not byte-identical to repository source (or could not be compared): "
                                   + ", ".join(f"{r}={v}" for r, v in verdicts) + f". Observed {captured_at}.")
        report.append((slug, row["state"], row["version"], verdicts))
    extra = sorted(set(live) - set(proposed["functions"]))
    if extra:
        problems.append(f"provider runs functions the snapshot does not classify: {extra}")
    proposed["captured_at"] = captured_at
    proposed["classification_updated_at"] = captured_at
    proposed["provider_function_count"] = len(live)
    if source_commit:
        proposed["source_tree_commit"] = source_commit
    return proposed, report, problems


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--list", required=True, type=Path)
    ap.add_argument("--downloads", required=True, type=Path)
    ap.add_argument("--out", required=True, type=Path)
    ap.add_argument("--source-commit")
    a = ap.parse_args(argv)
    listing = json.loads(a.list.read_text(encoding="utf-8"))
    if not isinstance(listing, list) or not listing:
        print("CAPTURE=FAILED empty or malformed provider list"); return 1
    snapshot = json.loads(SNAPSHOT.read_text(encoding="utf-8"))
    now = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.") + f"{dt.datetime.now().microsecond // 1000:03d}Z"
    proposed, report, problems = capture(snapshot, listing, a.downloads, now, a.source_commit)
    a.out.write_text(json.dumps(proposed, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    for slug, state, ver, verdicts in report:
        print(f"{state:15} v{ver:<4} {slug}  " + " ".join(f"{r}:{v}" for r, v in verdicts))
    for p in problems:
        print("PROBLEM:", p)
    print(f"CAPTURE={'PROBLEMS' if problems else 'OK'} deployed={sum(1 for r in report if r[1]=='DEPLOYED')} pending={sum(1 for r in report if r[1]=='PENDING_DEPLOY')}")
    return 1 if problems else 0


if __name__ == "__main__":
    raise SystemExit(main())
