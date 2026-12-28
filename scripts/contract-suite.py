#!/usr/bin/env python3
"""Run every static contract gate in one process, and report all of them.

WHY THIS EXISTS

Two separate defects, one fix.

1. CI COULD NOT CONCLUDE. Twenty workflows targeted the single serial
   self-hosted Windows runner, eleven of them a full checkout for one short
   Python script. Every push queued twenty jobs behind one worker. Measured on
   2026-09-03: of the last thirty CI runs on `main` -- back to 2026-09-01 --
   *every one* concluded `cancelled`. Not one success, not one failure. The
   runner's own log reports a cancelled job as "completed with result: Failed",
   which is what a stack of red checks in the UI was actually showing.

   The gates were never the cost. Measured locally, the static gates run in
   well under a second combined (`--list` prints the current set); the eleven checkouts around them were the whole
   expense. Folding them into one job removes ten checkouts per commit.

2. THE LOCAL GATE DISAGREED WITH GITHUB. `content-uniqueness-contract` and
   `page-experience-contract` were blocking workflows on GitHub yet absent from
   `ci-local.sh`'s blocking list, so `./scripts/ci-local.sh` and the pre-push
   hook both reported green while `main` carried two genuinely failing gates.
   That is the same shape as CLAUDE.md section 8.4's "verify a 0 findings result
   is real": a clean report from a check that never ran.

   Hence one list, here, consumed by BOTH `.github/workflows/contracts.yml` and
   `scripts/ci-local.sh`. Adding a gate in one place adds it to both. A gate
   that exists on GitHub and not locally can no longer happen, because there is
   no second list to fall out of sync with.

WHY IT RUNS EVERY GATE INSTEAD OF STOPPING AT THE FIRST FAILURE

GitHub Actions stops a job at the first failing step, and
`workflow-contract-lint.py` forbids `continue-on-error: true` outright. On a
runner where a queued job can wait an hour, learning about one failure per hour
is the difference between fixing an afternoon's work in one pass and in six. So
every gate runs, and the exit code is set at the end.

WHAT IS DELIBERATELY NOT HERE

`page-overlap-audit.py` is advisory and O(n^2) over the page estate -- measured
at 2 to 5 minutes locally, which on this runner is longer than the static
gates put together by two orders of magnitude. It is scheduled, not per-push.

`supabase-runtime-contract.py` talks to the live Supabase project. Mixing a
network-dependent liveness probe into the static gates would make a transient
outage look like a source defect. It stays its own workflow.
"""

import hashlib
import os
import subprocess
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# (id, what it protects, argv). Order is cheapest-first only for readability;
# every gate runs regardless, so the order carries no meaning.
GATES = [
    ('token-parity',
     'theme.js and css/omega-system.css agree on every shared palette token, except recorded drift',
     ['scripts/token-parity-contract.py']),
    ('extreme-evolution',
     'major and extreme evolution priorities remain structurally governed and evidence-bound',
     ['scripts/omega-extreme-evolution-contract.py']),
    ('page-contract-remediation',
     'canonical page-contract gaps remain explicit remediation rather than synthetic truth',
     ['scripts/omega-page-contract-remediation-contract.py']),
    ('page-js-binding-audit-tests',
     'page controls are correlated with directly traceable local JavaScript listeners without claiming runtime success',
     ['scripts/tests/test_omega_page_js_binding_audit.py']),
    ('unified-core-contract',
     'the canonical fabric enforces one governed core with domain projections and task acceptance contracts',
     ['scripts/omega-unified-core-contract.py']),
    ('content-registry',
     'the canonical content registry matches the page estate',
     ['scripts/content-registry-contract.py']),
    ('marketplace-access',
     'marketplace listing visibility and file-object paths remain server-protected and feature claims remain truthful',
     ['scripts/marketplace-access-contract.py']),
    ('member-preferences-rpc-access',
     'member preference RPCs deny anonymous execution and preserve authenticated self-scoping',
     ['scripts/member-preferences-rpc-access-contract.py']),
    ('edge-function-auth-config',
     'every deployed Edge Function has explicit JWT configuration and a classified application authentication boundary',
     ['scripts/edge-function-auth-config-contract.py']),
    ('asset-name',
     'no new committed media file has a generic camera/messenger name (blueprint 31)',
     ['scripts/asset-name-contract.py']),
    ('content-uniqueness',
     'no two pages share a title or description',
     ['scripts/content-uniqueness-contract.py']),
    ('page-copy-audit',
     'report exact and near-duplicate visible copy across pages and within pages without rewriting content',
     ['scripts/page-copy-audit.py', '--markdown']),
    ('page-copy-audit-tests',
     'visible page copy extraction excludes shared chrome and reports repeated prose separately from CTA reuse',
     ['tests/test_page_copy_audit.py']),
    ('insight-legacy-route-tests',
     'legacy graph routes preserve their purpose through the canonical Insight workspace and owner admin remains separate',
     ['tests/test_insight_legacy_routes.py']),
    ('page-purpose-audit-tests',
     'purpose overlap extraction ignores shared chrome and prevents shared infrastructure from implying duplicate jobs',
     ['tests/test_page_consolidation.py']),
    ('agent-council-contract-tests',
     'the 12-agent canonical roster, 144-seat hierarchy, server allowlist and truth labels remain aligned',
     ['scripts/tests/test_agent_council_contract.py']),
    ('covenant-owner-access',
     'the sovereign covenant and founder records are owner-only and fail closed',
     ['scripts/tests/test_covenant_owner_access.py']),
    ('academy-gaming-content-boundary',
     'Academy owns the learning catalogue while Gaming retains the play and mastery surface',
     ['scripts/tests/test_academy_gaming_content_boundary.py']),
    ('authority-reference-canonical',
     'the full authority formula has one canonical visible home and other pages link to it',
     ['scripts/tests/test_authority_reference_canonical.py']),
    ('experience-principles',
     'every page honours the stated experience principles',
     ['scripts/experience-principles-contract.py']),
    ('page-estate-quality',
     'the page estate meets its quality floor',
     ['scripts/page-estate-quality.py']),
    ('page-count-claims',
     'every "N pages" claim in member-visible copy matches a real count',
     ['scripts/page-count-claims.py']),
    ('ladder-copy',
     'no hard-coded copy of the 12-gate ladder disagrees with OmegaCanon.authority, and the copy count never grows',
     ['scripts/ladder-copy-contract.py']),
    ('fixes-log-frozen',
     'FIXES_LOG.md is frozen history (new entries are docs/fixes/ files) and CLAUDE.md holds no per-PR counts',
     ['scripts/fixes-log-frozen.py']),
    ('esc-copy-ratchet',
     'no file defines a new local copy of the HTML escaper; omega-esc.js is the one definition',
     ['scripts/esc-copy-ratchet.py']),
    ('xss-sink-ratchet',
     'no file writes more unescaped dynamic values into innerHTML/insertAdjacentHTML/document.write than its baseline',
     ['scripts/xss-sink-ratchet.py']),
    ('authority-formula-ratchet',
     'no file hand-rolls AUTH = sqrt(A^3+B^3+C^3) x phi/e more than its baseline, and phi/e/apex literals match omega-canon.json',
     ['scripts/authority-formula-ratchet.py']),
    ('ci-parity',
     'every script a PR-triggered workflow runs is also run by ci-local.sh, or exempted with a reason',
     ['scripts/ci-parity-contract.py']),
    ('cloudflare-preview-selection',
     'scripts/select_cloudflare_preview_url.py selects the immutable deployment URL for the exact commit, never a stale branch alias',
     ['scripts/tests/test_cloudflare_preview_selection.py']),
    ('cloudflare-preview-url-selector-tests',
     'Cloudflare deployment comment selection is exact-SHA, bot-only, and refuses stale aliases',
     ['scripts/tests/test_select_cloudflare_preview_url.py']),
    ('production-identity-smoke',
     'production and failover smoke checks prove the Omega app identity and canonical asset',
     ['scripts/production-surface-identity-contract.py']),
    ('family-access-privacy',
     'every known member-visible leaderboard and snapshot path excludes linked family accounts',
     ['scripts/family-access-contract.py']),
    ('migration-replay-inventory',
     'the local migration chain is uniquely versioned and valid for fresh replay',
     ['scripts/migration-replay-contract.py']),
    ('main-merge-integrity',
     'runtime snapshots, migration truth, and safety-critical Python tooling remain valid after parallel merges',
     ['scripts/tests/test_main_merge_integrity.py']),
    ('migration-drift',
     'live migration history plus explicit pending registry reconcile with source migrations',
     ['scripts/migration-drift.py', '--source-only']),
    ('production-migration-gate',
     'production builds require exact source/provider parity and an empty pending registry',
     ['scripts/production-migration-gate.py']),
    # Snapshot consistency is blocking; runtime readiness still requires the live checks documented in the reconciliation.
    ('signed-out-rpc-guards',
     'public pages do not issue authenticated-only platform-flag or client-error RPCs without a session',
     ['scripts/tests/test_signed_out_rpc_guards.py']),
    ('supabase-live-reconciliation',
     'the captured Supabase migration, Edge Function, auth-registry and held-feature inventory remains internally consistent',
     ['scripts/tests/test_supabase_live_reconciliation.py']),
    ('migration-pending-boundary',
     'pending migrations remain distinct from live-applied versions and block release',
     ['scripts/tests/test_migration_pending_boundary.py']),
    ('finance-truth-scenario-lab',
     'actual finance is owner/AAL2-gated Stripe ledger data and hypothetical simulations are persisted as immutable, versioned snapshots',
     ['scripts/tests/test_financial_truth_contract.py']),
    ('celestial-covenants-truth',
     'the Celestial Covenants concept page claims no sensor, release or sale, publishes no confidential franchise fact, and stays inside the media nav',
     ['scripts/tests/test_celestial_covenants_truth.py']),
    ('exam-results-member-write-closed',
     'members cannot mint certificates, Knowledge-axis progress or points from client-supplied exam scores: guarded revokes proposed, no caller, no other writer',
     ['scripts/tests/test_exam_results_member_write_closed.py']),
    ('kyc-intake-truth',
     'profile.html and its seven translation tables do not call closed identity-document intake active, compliant or ready',
     ['scripts/tests/test_kyc_intake_truth.py']),
    ('blockchain-dormancy-truth',
     'blockchain.html and its search entry describe the dormant Omega Token economy as planned, never as live, and name tokens_enabled',
     ['scripts/tests/test_blockchain_dormancy_truth.py']),
    ('advance-matrix-closure',
     'advance_matrix stays closed to every API role: both entry points revoked, no caller exists, and nothing else writes matrix_progress',
     ['scripts/tests/test_advance_matrix_closed.py']),
    ('supabase-hibp-config',
     'Supabase Auth leaked-password protection helper changes only the HIBP flag and verifies provider confirmation',
     ['scripts/tests/test_enable_supabase_hibp.py']),
    ('supabase-auth-security-workflow',
     'production HIBP configuration runs only by manual dispatch from main through the protected Supabase environment',
     ['scripts/tests/test_supabase_auth_security_workflow.py']),
    ('github-main-ruleset',
     'main branch ruleset is applied only by manual dispatch through protected repository administration and is verified after write',
     ['scripts/tests/test_apply_github_main_ruleset.py']),
    ('ai-usage-telemetry-grant',
     'AI usage telemetry grants only INSERT to service_role and denies every other table privilege to client roles',
     ['scripts/tests/test_ai_usage_telemetry_grant.py']),
    ('content-ingest-validation',
     'server registration hashes actual bytes and records detected MIME without claiming malware safety',
     ['scripts/tests/test_content_ingest_validation.py']),
    ('edge-runtime-dependency-reconciliation',
     'deployed Edge Function snapshots bind imported helper files as well as index.ts',
     ['scripts/tests/test_supabase_edge_runtime_reconciliation.py']),
    ('storage-bucket-size-limit',
     'private uploads bucket enforces the existing 50 MiB ceiling server-side',
     ['scripts/tests/test_storage_bucket_size_limit.py']),
    ('evidence-matrix-refresh-workflow',
     'generated evidence matrix commits only to a dedicated refresh branch and never to main',
     ['scripts/tests/test_evidence_matrix_refresh_workflow.py']),
    ('page-experience',
     'every experience profile declares its required fields',
     ['scripts/page-experience-contract.py']),
    ('platform-experience-v6',
     'all 242 pages resolve to governed visual archetypes and share the accessible V6 art direction',
     ['scripts/tests/test_omega_platform_experience_v6.py']),
    ('command-palette-ownership',
     'the global navigation palette owns Ctrl/Cmd+K and exposes accessible active-result state',
     ['scripts/tests/test_keyboard_palette_ownership.py']),
    ('living-object-truth',
     'living-object chrome never invents live state, ownership, insights, or unimplemented actions',
     ['scripts/tests/test_living_object_truth_contract.py']),
    ('platform-principles',
     'the platform principles contract holds',
     ['scripts/platform-principles-contract.py']),
    ('production-surface',
     'the shipped surface matches what production expects',
     ['scripts/production-surface-contract.py']),
    ('repository-integrity',
     'repository structure and required files are intact',
     ['scripts/repository-integrity-contract.py']),
    ('user-journey',
     'every declared user journey resolves end to end',
     ['scripts/user-journey-contract.py']),
    ('live-binding-truth',
     'live data distinguishes verified, calculated, unavailable, and failed states and clears member data on sign-out',
     ['scripts/tests/test_live_binding_truth.py']),
    ('workflow-contract-lint',
     'no workflow carries a forbidden production hazard',
     ['scripts/workflow-contract-lint.py']),
    ('cloudflare-manual-release',
     'manual Cloudflare production fallback is main-only and requires an exact release-manifest SHA',
     ['scripts/tests/test_cloudflare_manual_release_contract.py']),
    ('absolute-asset',
     'every absolute URL on our own domain resolves to a committed file',
     ['scripts/absolute-asset-check.py']),
    ('shared-class',
     'markup never asks for a shared primitive no stylesheet defines',
     ['scripts/shared-class-check.py']),
    ('type-scale',
     'no page or module declares interface type below the 12px floor',
     ['scripts/type-scale.py', '--check']),
    ('intelligence-fabric',
     'the Ω Intelligence Fabric evidence matrix carries no failed or '
     'unresolved-critical point',
     ['scripts/omega_fabric_audit.py']),
    ('brand-glyph',
     'no symbol renders as a colour emoji against the monochrome palette',
     ['scripts/brand-glyph-check.py']),
    ('no-dark-patterns',
     'no pre-checked consent box, manufactured urgency or scarcity copy, restart-on-visit countdown, or shaming decline wording ships in a page or client module',
     ['scripts/dark-pattern-gate.py']),
    ('no-biometric',
     'no biometric or genetic datum is stored, no face-recognition or device-fingerprinting library is used, and no copy claims a biometric, DNA or HSM identity exists',
     ['scripts/no-biometric-gate.py']),
    ('canon-consistency',
     'every sign, god, agent, element and token on every page agrees with '
     'the one canon table (omega-canon.json tracks)',
     ['scripts/canon-consistency.py']),
    ('media-visual-review-tests',
     'the local media visual review gallery preserves safe paths, exact-byte hashes, and explicit unverified rights state',
     ['scripts/tests/test_omega_media_review_gallery.py']),
    ('media-review-update-tests',
     'human media review edits are validated, hash-bound, fail-closed and atomically persisted',
     ['scripts/tests/test_omega_media_review_update.py']),
    ('media-video-sampler-tests',
     'local video frame sampling preserves hash-bound provenance and explicit unavailable states',
     ['scripts/tests/test_omega_media_review_video_sampler.py']),
    ('media-rights',
     'every new audio, video or image file has a rights record (source, creator, licence, evidence); '
     'the 532 in-scope files that predate the rule are a frozen, unreviewed baseline',
     ['scripts/media-rights-gate.py']),
    ('csp-inline-ratchet',
     "no file gains inline on*= handlers or inline <script> blocks -- the "
     "migration to a script-src without 'unsafe-inline' only moves one way",
     ['scripts/csp-inline-ratchet.py']),
    ('mission-state',
     'mission and quest state remains server-authoritative and evidence-bound',
     ['scripts/omega-mission-state-contract.py']),
    ('world-realtime',
     'World presence remains ephemeral and privacy-preserving',
     ['scripts/omega-world-realtime-contract.py']),
    ('simulation-arena',
     'deterministic Simulation Arena remains versioned, safe and member-owned',
     ['scripts/omega-simulation-arena-contract.py']),
    ('recovery-continuity',
     'member recovery checkpoints remain server-generated, integrity-verifiable and non-authoritative',
     ['scripts/omega-recovery-contract.py']),
    ('theme-engine',
     'one canonical profile-driven theme writer remains globally active',
     ['scripts/tests/test_theme_engine.py']),
    ('visual-atlas',
     'the governed visual atlas remains aligned with its curated references',
     ['scripts/omega-visual-atlas-contract.py']),
    ('supabase-client-key',
     'every shipped file names only the Supabase project and publishable key '
     'bg.js declares -- a wrong key fails exactly like a signed-out visitor',
     ['scripts/supabase-client-key-contract.py']),
    ('enterprise-api-key-safety',
     'enterprise views never fetch stored API secrets and tier request forms match the live schema',
     ['scripts/tests/test_enterprise_api_key_safety_contract.py']),
    ('identifiers',
     'sync and Creator records never use Math.random for persistent identifiers',
     ['scripts/identifier-contract.py']),
    ('page-world-layout',
     'the shared world membrane stays inside the page content column and owner alerts remain bounded',
     ['scripts/page-world-layout-contract.py']),
    ('visual-page-survey',
     'every visual page is measured for readability, responsive flexibility, scalability and information density',
     ['scripts/visual-page-survey.py']),
    ('visual-page-survey-tests',
     'the visual survey excludes hidden content and uniquely identifies nested HTML documents',
     ['scripts/tests/test_visual_page_survey.py']),
    ('global-chrome-inventory',
     'shared fixed chrome and body-level visual injections remain measurable and reviewable',
     ['scripts/global-chrome-inventory.py']),
    ('creator-identity',
     'Creator member actions never invent a synthetic member identity',
     ['scripts/creator-identity-contract.py']),
    ('world-connector',
     'World actions and district missions use the canonical client and secure idempotency keys',
     ['scripts/world-connector-contract.py']),
    ('implementation-ledger',
     'the source-to-production implementation ledger is structurally valid and evidence-bound',
     ['scripts/omega-implementation-ledger-contract.py']),
    # Both block on GitHub (contracts.yml, omega-object-contract.yml) and were absent
    # here, so on 2026-10-05 main went red on them while ci-local read 28/28: a new
    # page with no City district, and object types sourced from a registry file.
    ('page-world',
     'every root HTML page resolves to exactly one City district',
     ['scripts/page-world-contract.py']),
    ('object-contract',
     'every Omega object is backed by live tables or a validated config registry',
     ['scripts/omega-object-contract.py']),
    ('live-module-runtime-evidence',
     'live Supabase module runtime observations remain complete, mapped and non-promoted',
     ['scripts/omega-live-module-runtime-contract.py']),
    ('runtime-adapter-coverage',
     'all 54 canonical module actions have a concrete authenticated runtime adapter',
     ['scripts/omega-runtime-adapter-coverage-contract.py']),
    # Eight tables shipped on 2026-10-06 with member policies and no GRANT; every
    # member query failed 42501 and rls-auditor (policy text only) passed them.
    ('migration-grant',
     'no new table has client policies without a GRANT (8.1 class 6c)',
     ['scripts/migration-grant-contract.py']),
    # Ideas lived in four unconnected places; two "proposals" were already live.
    ('idea-ledger',
     'every recorded idea has a known status and the ledger is regenerated',
     ['scripts/idea-ledger.py', '--check']),
    # The blueprint's own audit proved 999/999 with is_mapped() returning True.
    ('blueprint-truth-map',
     'every 999-blueprint point is classified once, with a reason',
     ['scripts/blueprint-truth-map.py', '--check']),
    ('blueprint-classification-register',
     'all explicit blueprint occurrences and appendix nodes join to governed dispositions without inventing missing points',
     ['scripts/omega-999-classification-register.py', '--check']),
    ('contract-suite-runner',
     'the unified runner invokes Python scripts with Python and native runtime gates with their own executable',
     ['scripts/tests/test_contract_suite_runner.py']),
    ('omega-srs-runtime',
     'the shared SM-2 scheduler preserves grade mapping, interval, ease-factor, reset and due-date semantics',
     ['node', 'scripts/tests/omega-srs-runtime.test.js']),
    ('dashboard-public-metrics-rpc',
     'platform-wide dashboard totals are exposed only as authenticated aggregate counts and preserve row-level privacy',
     ['scripts/tests/test_dashboard_public_metrics_rpc.py']),
    ('dashboard-tabs',
     'Genesis is a first-class command tab while Today remains the default and every legacy tab hash remains intact',
     ['scripts/tests/test_dashboard_tabs.py']),
    ('kpi-rings',
     'a ring is drawn only for a figure that is itself a proportion',
     ['node', 'scripts/tests/test_kpi_rings.js']),
    ('life-sky-writes',
     'the Sky reads the current day before a check-in, queues quick taps and hides adds whose flag is off',
     ['scripts/tests/test_life_sky_writes.py']),
    ('domain-hub-workspaces',
     'the existing 14 workspaces and the canonical Genesis 12-route directory remain aligned',
     ['scripts/tests/test_omega_domain_hub_workspaces.py']),
    ('spatial-realm-runtime',
     'movies and gaming spatial realms mount with canonical identity and legacy cinema compatibility',
     ['scripts/tests/test_spatial_realm_runtime.py']),
]

INVENTORY_SCRIPT = 'scripts/build-content-registry.py'
INVENTORY_OUTPUT = 'config/page-estate.generated.json'


def _sha256(path):
    with open(path, 'rb') as fh:
        return hashlib.sha256(fh.read()).hexdigest()


def run_gate(argv):
    """Run one gate with its native interpreter.

    Python scripts use the current interpreter; other executables (Node, shell
    tools, etc.) run directly. Treating every command as Python made a Node
    contract fail with "can't open file .../node" instead of executing it.
    """
    if not argv:
        return 2, 'empty gate command\n'
    command = ([sys.executable] + argv) if argv[0].lower().endswith('.py') else argv
    try:
        proc = subprocess.run(
            command, cwd=ROOT, capture_output=True, text=True,
            errors='replace',
        )
    except OSError as exc:
        return 127, 'could not execute %r: %s\n' % (command[0], exc)
    return proc.returncode, (proc.stdout or '') + (proc.stderr or '')


def inventory_determinism():
    """Build the page-estate inventory twice; the bytes must not move.

    Lifted from page-estate-inventory.yml, which did this with two
    Get-FileHash calls in PowerShell. A non-deterministic generator is how a
    committed inventory silently stops describing the repo -- the same failure
    mode CLAUDE.md section 8.4 records for hand-typed counts.
    """
    rc, out = run_gate([INVENTORY_SCRIPT])
    if rc != 0:
        return rc, out
    target = os.path.join(ROOT, INVENTORY_OUTPUT)
    if not os.path.exists(target):
        return 1, out + '\n%s was not produced by %s\n' % (
            INVENTORY_OUTPUT, INVENTORY_SCRIPT)
    first = _sha256(target)
    rc2, out2 = run_gate([INVENTORY_SCRIPT])
    if rc2 != 0:
        return rc2, out + out2
    second = _sha256(target)
    if first != second:
        return 1, (out + out2 + '\n%s is not deterministic: %s then %s\n'
                   % (INVENTORY_OUTPUT, first[:16], second[:16]))
    return 0, out + '\ninventory deterministic across two builds (%s)\n' % first[:16]


def main(argv):
    if '--help' in argv or '-h' in argv:
        print(__doc__)
        return 0

    if '--list' in argv:
        for gate_id, why, _ in GATES:
            print('%-24s %s' % (gate_id, why))
        print('%-24s %s' % ('page-estate-inventory',
                            'the generated inventory is byte-identical across builds'))
        return 0

    # GitHub renders ::group:: as a foldable section and ::error:: as an
    # annotation on the run. Locally both are just text, which is why they are
    # emitted unconditionally rather than sniffing for CI.
    on_ci = bool(os.environ.get('GITHUB_ACTIONS'))

    results = []
    jobs = list(GATES) + [
        ('page-estate-inventory',
         'the generated inventory is byte-identical across builds', None),
    ]

    for gate_id, why, gate_argv in jobs:
        started = time.time()
        if gate_argv is None:
            rc, out = inventory_determinism()
        else:
            rc, out = run_gate(gate_argv)
        elapsed = time.time() - started
        results.append((gate_id, rc, elapsed))

        if on_ci:
            print('::group::%s %s (%s)'
                  % ('PASS' if rc == 0 else 'FAIL', gate_id, why))
        else:
            print('--- %s %s' % ('PASS' if rc == 0 else 'FAIL', gate_id))
        print(out.rstrip())
        print('exit %d in %.2fs' % (rc, elapsed))
        if on_ci:
            print('::endgroup::')

    failed = [g for g, rc, _ in results if rc != 0]

    print()
    print('=' * 68)
    print('CONTRACT SUITE: %s' % ('FAIL' if failed else 'PASS'))
    print('=' * 68)
    for gate_id, rc, elapsed in results:
        print('  %-24s %-4s %6.2fs' % (gate_id, 'ok' if rc == 0 else 'FAIL', elapsed))
    print('  %d gate(s), %d failing' % (len(results), len(failed)))

    if failed:
        # Emit failing gate names into the Actions summary as well as annotations.
        summary = os.environ.get('GITHUB_STEP_SUMMARY')
        if summary:
            with open(summary, 'a', encoding='utf-8') as fh:
                fh.write('## Contract suite failures\n\n')
                for gate_id, rc, elapsed in results:
                    if rc:
                        fh.write('- **%s** — exit %d\n' % (gate_id, rc))
        for gate_id in failed:
            print('::error title=Contract gate failed::%s' % gate_id)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
