#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

# The release gate verifies both sydomega.com aliases before declaring a deploy live.
# Keep this build entrypoint in the Pages build path when release-gate contracts change.

# Cloudflare Pages Git integration deploys main independently of GitHub checks.
# Enforce source/provider/pending migration parity before any production build;
# branch previews remain available while a migration is under review.
if [[ "${CF_PAGES_BRANCH:-}" == "main" ]]; then
  python3 scripts/production-migration-gate.py
fi

printf '\nΩ VERCEL STATIC BUILD — COMPLETE SURFACE\n'
printf '%s\n' '────────────────────────────────────────────────────────'

# Framework-free static build: publish the complete web artifact, preserving
# nested application pages instead of silently dropping them from public/.
rm -rf public
mkdir -p public

# Developer and operations files are NOT web-deliverable even though they are .json: an MCP endpoint, a lockfile, CI and
# alerting configs (one names the owner's alert address). No shipped page or module fetches them (checked 2026-11-29);
# production was serving /.mcp.json with HTTP 200. Add a name here rather than letting the extension rule publish it.
# Copy every web-deliverable asset recursively while excluding source-control,
# dependency, test, build-output and server-only material. This is deliberately
# extension-based so application pages under frontend/, web/, root/, etc. are
# shipped exactly where their absolute /... links expect them.
find . -type f \
  \( -name '*.html' -o -name '*.css' -o -name '*.js' -o -name '*.json' \
     -o -name '*.svg' -o -name '*.ico' -o -name '*.png' -o -name '*.jpg' \
     -o -name '*.jpeg' -o -name '*.webp' -o -name '*.gif' -o -name '*.avif' \
     -o -name '*.webmanifest' -o -name '*.xml' -o -name '*.woff' -o -name '*.woff2' \
     -o -name '*.ttf' -o -name '*.otf' -o -name '*.mp3' -o -name '*.wav' \
     -o -name '*.mp4' -o -name '*.webm' \) \
  ! -path './public/*' \
  ! -path './.git/*' \
  ! -path './node_modules/*' \
  ! -path './tests/*' \
  ! -path './scripts/*' \
  ! -path './.claude/*' \
  ! -path './supabase/*' \
  ! -path './core/*' \
  ! -path './mobile/*' \
  ! -path './docs/*' \
  ! -path './config/omega-implementation-ledger.json' \
  ! -path './config/*' \
  ! -path './vendor/*' \
  ! -path './i18n/*' \
  ! -name 'vercel.json' ! -name 'package.json' \
  ! -name 'package-lock.json' ! -name '.mcp.json' ! -name '.pa11yci.json' \
  ! -name 'lighthouse-ci-config.json' ! -name 'analytics-config.json' ! -name 'deployment-config.json' \
  ! -name 'monitoring-config.json' ! -name 'multi-region-config.json' ! -name 'ml-advanced-config.json' \
  ! -name 'ml-segmentation-config.json' ! -name 'autonomous-agents-config.json' ! -name 'streaming-analytics-config.json' \
  -print0 | while IFS= read -r -d '' file; do
    target="public/${file#./}"
    mkdir -p "$(dirname "$target")"
    cp -f "$file" "$target"
  done

[ -s public/index.html ] || { echo 'VERCEL_BUILD=FAIL missing public/index.html'; exit 1; }

# Git LFS pointer guard (docs/plans/LARGE_MEDIA_LFS.md). The copy above is by extension, so a build host that cloned without
# fetching LFS objects would copy a ~130-byte text pointer under the real media filename and still report success. Fail loudly.
python3 scripts/lfs-pointer-guard.py public || { echo 'VERCEL_BUILD=FAIL Git LFS pointer files would be deployed'; exit 1; }

# Enhance emitted HTML before resolving runtime config references. The enhancer
# injects shared runtime scripts into pages; those scripts can introduce
# /config/*.json dependencies. Resolving config references before this step
# silently omitted those dependencies from public/ and made failover validation
# fail (or left pages broken) even though the canonical Vercel build could pass.
if command -v node >/dev/null 2>&1 && [ -f scripts/vercel-build-enhance.mjs ]; then
  node scripts/vercel-build-enhance.mjs
fi

# config/ is internal (security policies, migration provenance, live-runtime
# evidence: 68 files) except the handful a shipped module fetches at runtime.
# Ship exactly those -- derived from the references in the emitted tree, so a
# new runtime fetch ships itself and nothing else leaks. The unreachable-asset
# scan below still fails the build if a referenced config file is missing.
{ grep -rhoE "/config/[A-Za-z0-9._-]+\.json" --include='*.html' --include='*.js' public 2>/dev/null || true; } \
  | sort -u | while IFS= read -r cfg; do
    [ -f ".${cfg}" ] || continue
    mkdir -p "public/config"
    cp -f ".${cfg}" "public${cfg}"
  done
# Plus the files published by contract (config/public-config.txt: one name per line, # comments).
{ [ -f config/public-config.txt ] && grep -vE '^[[:space:]]*(#|$)' config/public-config.txt || true; } | while IFS= read -r cfg; do
  [ -f "config/${cfg}" ] || { echo "VERCEL_BUILD=FAIL public-config.txt names missing config/${cfg}"; exit 1; }
  mkdir -p public/config
  cp -f "config/${cfg}" "public/config/${cfg}"
done
# `| while` runs in a subshell, so its exit 1 cannot fail this script: re-assert here.
if [ -f config/public-config.txt ]; then
  for cfg in $(grep -vE '^[[:space:]]*(#|$)' config/public-config.txt); do
    [ -s "public/config/${cfg}" ] || { echo "VERCEL_BUILD=FAIL public-config.txt names missing config/${cfg}"; exit 1; }
  done
fi
# A published config file can reference another (the runtime manifest names the
# object model). Follow /config/ references out of public/config until none are new.
for _pass in 1 2 3 4 5; do
  added=0
  for cfg in $( { grep -rhoE "/config/[A-Za-z0-9._-]+\.json" public/config 2>/dev/null || true; } | sort -u); do
    [ -f "public${cfg}" ] && continue
    [ -f ".${cfg}" ] || continue
    cp -f ".${cfg}" "public${cfg}"; added=1
  done
  [ "${added}" -eq 1 ] || break
done
[ ! -e "public/config/omega-implementation-ledger.json" ] || { echo 'VERCEL_BUILD=FAIL internal_ledger_exposed'; exit 1; }
[ ! -e "public/config/omega-live-module-runtime-observations.json" ] || { echo 'VERCEL_BUILD=FAIL internal_runtime_evidence_exposed'; exit 1; }

# Copy directories that cannot be copied by the extension-based find above.
for dir in vendor i18n; do
  [ -d "${dir}" ] || continue
  cp -r "${dir}" "public/${dir}"
done

# The emitted tree must be self-contained. This catches dropped directories,
# renamed assets, and broken absolute local references before Vercel publishes.

# Fingerprint local CSS/JS references with this exact release commit. Cloudflare
# and browser caches may retain an unversioned asset URL across a Pages deploy;
# changing the query key makes every deployed asset URL release-specific.
if [[ "${CF_PAGES_BRANCH:-}" == "main" || "${VERCEL_ENV:-}" == "production" ]]; then
  export OMEGA_ASSET_VERSION_ABSOLUTE=1
fi
python3 scripts/version-static-assets.py || {
  echo 'VERCEL_BUILD=FAIL asset_versioning'; exit 1;
}

missing_refs=0
ref_list="$(grep -rhoE "[\"'(]/[A-Za-z0-9_][A-Za-z0-9._/-]*\\.(js|css|json|html|svg|png|jpg|jpeg|webp|gif|avif|ico|woff|woff2|ttf|otf|mp3|wav|mp4|webm|webmanifest|xml)" \
  --include='*.html' --include='*.js' --include='*.css' --include='*.json' --include='*.webmanifest' \
  public 2>/dev/null | sed 's/^.//' | sort -u || true)"

while IFS= read -r ref; do
  [ -n "${ref}" ] || continue
  case "${ref}" in /_vercel/*) continue ;; esac
  if [ ! -f "public${ref}" ]; then
    echo "VERCEL_BUILD=FAIL unreachable_asset=${ref}"
    missing_refs=$((missing_refs + 1))
  fi
done <<EOF
${ref_list}
EOF

# Runtime-critical paths are sometimes assembled dynamically and cannot be
# discovered by the static reference scan above.
# Every vendored bundle is fetched at runtime by a URL this scan cannot see:
# omega-oss.js builds its <script src> from a registry object, omega-realm.js
# import()s a variable. Naming only supabase-js.js here left the other seven
# unasserted -- and a vendored file absent from production is exactly the
# 404-on-127-pages failure this allow-list exists to prevent. Assert the
# whole directory instead of one member of it.
# Every FILE under vendor/, not just *.js: leaflet.css is fetched by a <link>
# this scan cannot see either, and vendor/images/*.png are referenced from
# inside that CSS by url(images/...) -- a CSS url() is invisible to the HTML/JS
# reference scan above, so those five PNGs had no assertion at all.
find vendor -type f 2>/dev/null | while IFS= read -r vendored; do
  [ -f "public/${vendored}" ] || { echo "VERCEL_BUILD=FAIL missing public/${vendored}"; exit 1; }
done
# `find | while` runs the loop in a subshell, so its exit 1 cannot fail this
# script. Re-assert the count in the parent shell.
vendor_src="$(find vendor -type f 2>/dev/null | wc -l | tr -d ' ')"
vendor_out="$(find public/vendor -type f 2>/dev/null | wc -l | tr -d ' ')"
[ "${vendor_src}" -eq "${vendor_out}" ] || {
  echo "VERCEL_BUILD=FAIL vendor files src=${vendor_src} public=${vendor_out}"; exit 1; }
for lang_pack in i18n/*.json; do
  [ -e "${lang_pack}" ] || break
  [ -f "public/${lang_pack}" ] || { echo "VERCEL_BUILD=FAIL missing public/${lang_pack}"; exit 1; }
done

[ "${missing_refs}" -eq 0 ] || { echo "VERCEL_BUILD=FAIL unreachable_assets=${missing_refs}"; exit 1; }

# Embed the exact source commit in the public artifact. CI validates it before
# upload, and the post-deploy smoke check validates the same SHA from production.
node scripts/omega-release-manifest.mjs --write

# Stamp the same commit into the shipped service worker's cache version, so
# each deploy is a new sw.js and returning browsers drop the old cache on their
# next visit instead of serving it for up to an hour. Exactly one match, or fail:
# a silent no-op here looks identical to success.
# Only where a worker ships (the build tests' fixture repo has none).
if [ -f public/sw.js ]; then
  release_sha="$(node -e 'process.stdout.write(String(JSON.parse(require("fs").readFileSync("public/.well-known/omega-release.json","utf8")).commit_sha||""))')"
  # A local build has no host SHA in the manifest ("unknown"); fall back to the
  # checkout's HEAD, then (no git at all, e.g. a test copy) to a hash of the
  # built files -- still a new value whenever shipped content changes.
  [[ "${release_sha}" =~ ^[0-9a-f]{40}$ ]] || release_sha="$(git rev-parse HEAD 2>/dev/null || true)"
  [[ "${release_sha}" =~ ^[0-9a-f]{40}$ ]] || release_sha="$(find public -type f ! -path public/sw.js -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum | cut -c1-40)"
  sw_stamp="v9-${release_sha:0:12}"
  [ "$(grep -c "^var CACHE_VERSION = 'v9';$" public/sw.js)" -eq 1 ] || { echo 'VERCEL_BUILD=FAIL sw_stamp_anchor'; exit 1; }
  sed -i.bak "s/^var CACHE_VERSION = 'v9';$/var CACHE_VERSION = '${sw_stamp}';/" public/sw.js && rm -f public/sw.js.bak
  grep -q "^var CACHE_VERSION = '${sw_stamp}';$" public/sw.js || { echo 'VERCEL_BUILD=FAIL sw_stamp_missing'; exit 1; }
  echo "sw_cache_version=${sw_stamp}"
fi

# Carry vercel.json's headers and redirects in the artifact for hosts that
# read _headers/_redirects (Cloudflare Pages, Netlify). Fails on a rule it
# cannot translate rather than dropping it.
python3 scripts/portable-host-config.py || { echo 'VERCEL_BUILD=FAIL portable_host_config'; exit 1; }




html_count="$(find public -type f -name '*.html' | wc -l | tr -d ' ')"
js_count="$(find public -type f -name '*.js' | wc -l | tr -d ' ')"
css_count="$(find public -type f -name '*.css' | wc -l | tr -d ' ')"
[ "${html_count}" -gt 0 ] || { echo 'VERCEL_BUILD=FAIL no_html'; exit 1; }

echo 'VERCEL_BUILD=PASS'
echo 'output=public'
echo "html=${html_count}"
echo "js=${js_count}"
echo "css=${css_count}"
exit 0
