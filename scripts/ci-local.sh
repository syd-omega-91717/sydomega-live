#!/usr/bin/env bash
# Run the repository's deterministic production verification suite locally.
#
# A local pass is execution evidence, never a fabricated GitHub Actions pass.
# GitHub remains the authoritative merge gate when its runners are available.

case "${1:-}" in
  --help|-h)
    cat <<'OMEGA_HELP'
Run the complete deterministic production verification suite locally.

Usage: scripts/ci-local.sh [--all] [--browser] [--hidpi] [--help]

  (no flags)  run every blocking repository contract
  --all       also run advisory checks
  --browser   run core Chromium regressions (HiDPI isolated)
  --hidpi     run the separate long HiDPI Chromium regression suite
  --help      show this text
OMEGA_HELP
    exit 0
    ;;
esac

set -uo pipefail
cd "$(dirname "$0")/.." || exit 1

RUN_ALL=0
RUN_BROWSER=0
RUN_HIDPI=0
for arg in "$@"; do
  case "$arg" in
    --all) RUN_ALL=1 ;;
    --browser) RUN_BROWSER=1 ;;
    --hidpi) RUN_HIDPI=1 ;;
    *) printf 'Unknown option: %s\n' "$arg" >&2; exit 2 ;;
  esac
done

pass=0; fail=0
step() {
  local name="$1"; shift
  printf '\n\033[1m── %s\033[0m\n' "$name"
  if "$@"; then
    printf '\033[32m   PASS\033[0m  %s\n' "$name"; pass=$((pass+1))
  else
    printf '\033[31m   FAIL\033[0m  %s\n' "$name"; fail=$((fail+1))
  fi
}

# The eight node contract tests ci.yml runs one step each. ci-local ran none of them, so a regression in
# test_settings_fail_closed.js reached GitHub red while this script was green (FIXES_LOG 203).
node_contract_tests() {
  local bad=0
  for t in test_contacts_network_migration test_omega_execution_program test_omega_memory_consent \
           test_omega_password_guard test_settings_fail_closed test_stripe_checkout_guard \
           test_stripe_checkout_subscription_guard test_stripe_webhook_guard; do
    node "scripts/tests/$t.js" >/dev/null 2>&1 || { echo "  FAILED: scripts/tests/$t.js"; bad=1; }
  done
  return $bad
}

# Scripts that PR-triggered workflows run (ci.yml, contracts.yml, vercel-production.yml, production-contract.yml,
# omega-release-readiness.yml, ...) and that this script never ran: a change could be green here and red on GitHub
# (FIXES_LOG 203a, 207). Arguments are the workflows' own. scripts/ci-parity-contract.py fails if a PR workflow gains a
# script that is neither named here/contract-suite.py nor in config/ci-parity-exempt.json.
# Output is shown only for a failure; each of these exits 0 on main (measured 2026-11-02, ~15s total).
workflow_gates() {
  local bad=0 line
  for line in \
    "architecture-contract.py" \
    "architecture-readiness.py" \
    "audit-information-architecture.py" \
    "audit-webgl-ownership.py" \
    "capability-evidence-freshness.py" \
    "check-js-syntax.py" \
    "control_center_contract.py" \
    "csp-static-inventory.py --format json" \
    "omega-achievement-referral-contract.py" \
    "omega-agent-tool-contract.py" \
    "omega-canon-agent-contract.py" \
    "omega-capability-contract.py" \
    "omega-capability-provenance-contract.py" \
    "omega-convergence-audit.py --json" \
    "omega-enterprise-readiness-contract.py" \
    "omega-eternity-contract.py" \
    "omega-event-fabric-contract.py" \
    "omega-evidence-graph-contract.py" \
    "omega-execution-program.py" \
    "omega-gameful-contract.py" \
    "omega-module-runtime-contract.py" \
    "omega-notification-worker-contract.py" \
    "omega-page-action-audit.py --check" \
    "omega-page-js-binding-audit.py --check" \
    "omega-page-contract-bootstrap.py" \
    "omega-platform-contract.py" \
    "omega-product-catalog-contract.py" \
    "omega-production-chain-contract.py" \
    "omega-responsive-surface-contract.py" \
    "omega-rpc-security-policy-contract.py" \
    "omega-runtime-frontier-contract.py" \
    "omega-runtime-gateway-contract.py" \
    "omega-runtime-adapter-coverage-contract.py" \
    "omega-scale-readiness.py" \
    "omega-schema-evidence.py" \
    "omega-seo-contract.py" \
    "omega-source-canon-contract.py" \
    "omega_fabric_platform_gate.py" \
    "omega_release_readiness.py" \
    "platform-kernel-contract.py" \
    "production-proof-contract.py" \
    "release-surface-quality.py" \
    "rpc-consolidation-gate.py" \
    "schema-consolidation-gate.py" \
    "security-definer-audit.py" \
    "security-headers-contract.py" \
    "supabase-edge-runtime-reconciliation.py" \
    "tests/test_csp_static_inventory.py" \
    "tests/test_omega_living_intelligence_contract.py" \
    "tests/test_omega_personal_context_consent_audit.py" \
    "tests/test_omega_public_source_catalog.py" \
    "tests/test_financial_truth_contract.py" \
    "tests/test_advance_matrix_closed.py" \
    "validate-monitoring.py"; do
    # shellcheck disable=SC2086
    set -- $line
    local s="$1"; shift
    local out
    case "$s" in
      *.py) out=$(python3 "scripts/$s" "$@" 2>&1) ;;
      *.js) out=$(node "scripts/$s" "$@" 2>&1) ;;
      *)    out=$(bash "scripts/$s" "$@" 2>&1) ;;
    esac || { echo "  FAILED: scripts/$s $*"; printf '%s\n' "$out" | tail -8 | sed 's/^/    /'; bad=1; }
  done
  return $bad
}

js_syntax() {
  local bad=0
  for f in *.js; do
    node --check "$f" || { echo "  syntax error: $f"; bad=1; }
  done
  return $bad
}

broken_assets() {
  local missing=0
  for page in *.html; do
    local assets
    assets=$(grep -oE '(src|href)="/[^"#?:]+\.(js|css|png|jpg|svg|ico|webp|mp4)"' "$page" \
             | sed -E 's/.*"\/(.*)"/\1/' | sort -u)
    for asset in $assets; do
      [ -e "$asset" ] || { echo "  $page -> missing $asset"; missing=$((missing+1)); }
    done
  done
  [ "$missing" -eq 0 ]
}

service_role_scan() {
  python3 scripts/client-credential-scan.py
  # Mirror ci.yml's "Client credential scan" scope exactly, including its
  # exemptions: that workflow skips any path with a '.git' or 'scripts'
  # component. scripts/ is provably not client-shipped -- vercel-build.sh:28
  # excludes './scripts/*' from the production copy -- so a match there is not
  # the leak this gate exists to catch. Without the exemption this mirror went
  # red on main over a SQL GRANT assertion inside a test
  # (scripts/tests/test_stripe_webhook_guard.js) while GitHub stayed green,
  # which is the failure mode a mirror must never have: it trains a session to
  # ignore its own gate.
  # ci.yml also exempts three internal evidence snapshots by exact path
  # (implementation ledger, live runtime observations, remote migration ledger).
  # The static build's config allowlist and artifact assertions keep them out of public/.
  if grep -rIn --include='*.js' --include='*.html' --include='*.json' \
       --exclude-dir='.git' --exclude-dir='scripts' \
       -e 'service_role' -e 'SUPABASE_SERVICE' . \
       | grep -v -e '^\./config/omega-implementation-ledger\.json:' -e '^\./config/omega-live-module-runtime-observations\.json:' -e '^\./supabase/remote-migrations\.json:' ; then
    echo "  service_role reference found in client code"
    return 1
  fi
  return 0
}
sw_precache() {
  local bad=0 assets
  assets=$(node -e "
    const src = require('fs').readFileSync('sw.js','utf8');
    const m = src.match(/var CORE_ASSETS\\s*=\\s*\\[([\\s\\S]*?)\\]/);
    if(!m) process.exit(0);
    (m[1].replace(/\\/\\/[^\\n]*/g,'').match(/'([^']+)'/g)||[])
      .forEach(a => console.log(a.replace(/'/g,'')));
  ") || return 1
  for asset in $assets; do
    [ -e "${asset#/}" ] || { echo "  sw.js precache references missing $asset"; bad=1; }
  done
  return $bad
}

manifest_icons() {
  node -e "
    const fs = require('fs');
    const m = JSON.parse(fs.readFileSync('manifest.json','utf8'));
    const icons = [...(m.icons||[]), ...(m.shortcuts||[]).flatMap(s=>s.icons||[])];
    let bad = 0;
    icons.forEach(i => {
      if(!fs.existsSync(i.src.replace(/^\\//,''))){ console.log('  missing icon ' + i.src); bad = 1; }
    });
    process.exit(bad);
  "
}

printf '\033[1mLocal CI — complete production verification\033[0m\n'

# Mirrors vercel-production.yml's `validate` job step for step. It was the one
# blocking GitHub job with no local twin: on 2026-09-27 a new page (world.html)
# merged without a navigation shell and failed "Vercel Production" four times
# on main while this script reported 26/26.
vercel_artifact() {
  python3 scripts/vercel_static_contract.py &&
  bash scripts/vercel-build.sh >/dev/null &&
  python3 scripts/omega-production-surface-contract.py &&
  test -s public/index.html && test -f public/vendor/supabase-js.js
}
step "0.   Workflow contract"                  python3 scripts/workflow-contract.py
step "0b.  Release completeness gate"          python3 scripts/release-gate.py
step "1.   JavaScript syntax"                  js_syntax
step "1b.  Inline <script> syntax"             python3 scripts/check-inline-js.py
step "1c.  Duplicate keys and cases"         python3 scripts/check-dupe-keys.py
step "2.   Repository audit"                   python3 scripts/audit.py
# ci.yml's "Unified page contract audit" had no local twin: a new page with no
# config/omega-page-contracts.json entry (orrery.html, 2026-10-17) passed every
# step here and failed `verify` on GitHub. Read-only; the bootstrap that
# precedes it in ci.yml rewrites a config file, so it is not run here.
step "2a.  Unified page contract audit"        python3 scripts/omega-page-contract-audit.py
step "2b.  Audit tooling self-tests"           python3 -m unittest discover -s scripts/tests
step "2c.  Intelligence fabric self-tests"     python3 -m unittest discover -s tests
step "2g.  TypeScript types from schema"       python3 scripts/types-from-schema.py
step "2h.  Context budget"                     python3 scripts/context-budget.py
step "2j.  Skill/agent registry"               python3 scripts/omega-registry.py --check
step "2k.  i18n contract"                      python3 scripts/i18n-contract.py
step "2l.  Resilience audit"                   python3 scripts/resilience-audit.py
step "2m.  Commerce contract"                  python3 scripts/commerce-contract.py
step "2n.  Reachability contract"              python3 scripts/reachability-contract.py
step "2o.  Module contracts"                   python3 scripts/module-contract.py
step "2o2. Panel eligibility registry"         python3 scripts/panel-eligibility.py --check
step "2o3. Workspace relations evidence"       python3 scripts/relations-build.py --check
step "2p.  All-roles control"                  python3 scripts/omega-all-roles-control.py
step "2q.  Edge service-role authorization"     python3 scripts/edge-service-role-auth-audit.py
step "2r.  Edge Function census"               python3 scripts/edge-function-census.py
step "2s.  Copilot behaviour contract"         node scripts/copilot-contract.js
step "2t.  Grant contract (live grants)"       python3 scripts/grant-contract.py
step "2u.  Node contract tests (ci.yml)"        node_contract_tests
step "2v.  PR-workflow gates (ci/contracts/vercel-production/…)" workflow_gates
step "3.   Static contract suite"              python3 scripts/contract-suite.py
step "4.   Broken local asset refs"            broken_assets
step "4b.  Repository integrity (local refs)"  python3 scripts/repository_integrity_audit.py
step "5.   Service-role key scan"               service_role_scan
step "7.   Service worker precache"             sw_precache
step "8.   PWA manifest icons"                  manifest_icons
step "9.   Production contract"                 python3 scripts/production-contract.py
step "9b.  Vercel artifact + production surface" vercel_artifact
step "10.  Capability evidence contract"       python3 scripts/capability-audit.py --check
step "10b. Capability registry JSON"            python3 -m json.tool docs/capabilities/registry.json >/dev/null
step "11.  Production JavaScript syntax"       js_syntax

if [ "$RUN_ALL" -eq 1 ]; then
  # These audits are blocking in .github/workflows/ci.yml. Mirror them locally
  # without swallowing their exit codes: a local command that says ALL PASSED
  # must not conceal a failing GitHub merge gate.
  printf '\n\033[1m── blocking on GitHub, mirrored locally ──────────────────\033[0m\n'
  for s in schema-dictionary rls-auditor silent-failure-detector \
           migration-consistency migration-history-contract upsert-conflict-check \
           supabase-migration-security-audit; do
    printf '\n\033[1m── %s (blocking in ci.yml)\033[0m\n' "$s"
    if [ "$s" = "migration-history-contract" ]; then
      if python3 "scripts/$s.py" --local; then
        printf '\033[32m   PASS\033[0m  %s\n' "$s"; pass=$((pass+1))
      else
        printf '\033[31m   FAIL\033[0m  %s\n' "$s"; fail=$((fail+1))
      fi
    else
      if python3 "scripts/$s.py"; then
        printf '\033[32m   PASS\033[0m  %s\n' "$s"; pass=$((pass+1))
      else
        printf '\033[31m   FAIL\033[0m  %s\n' "$s"; fail=$((fail+1))
      fi
    fi
  done
  printf '\n\033[1m── runtime verification (advisory; needs playwright-core + Chrome)\033[0m\n'
  node scripts/verify-runtime.js || true
fi

# Browser checks are explicit local opt-ins. Core and HiDPI use the same
# fail-closed runner as their separate pull-request jobs; HiDPI is isolated
# because its canvas/pointer checks are deliberately long-running.
if [ "$RUN_BROWSER" -eq 1 ]; then
  step "12.  Core Chromium browser regressions" python3 scripts/run-browser-regressions.py --suite core
fi
if [ "$RUN_HIDPI" -eq 1 ]; then
  step "13.  Isolated HiDPI Chromium regressions" python3 scripts/run-browser-regressions.py --suite hidpi
fi

printf '\n══════════════════════════════════════════════════════════\n'
if [ "$fail" -eq 0 ]; then
  printf '\033[32m  ALL %d BLOCKING CHECKS PASSED\033[0m\n' "$pass"
  printf '══════════════════════════════════════════════════════════\n'
  exit 0
fi
printf '\033[31m  %d BLOCKING CHECK(S) FAILED\033[0m (%d passed)\n' "$fail" "$pass"
printf '══════════════════════════════════════════════════════════\n'
exit 1
