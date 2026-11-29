### Production served /.mcp.json and other dev and ops files; secret audit of the repo and the deployed surface (2026-11-29)

**Why.** `scripts/vercel-build.sh` copies every `*.json` it finds by extension, so developer and operations files reached production. Measured on the live site: `GET https://sydomega.com/.mcp.json` returned **HTTP 200** with the Supabase MCP URL (project ref plus the enabled feature list: database, functions, branching, development, debugging). A local build of `main` also shipped `package-lock.json`, `.pa11yci.json`, `lighthouse-ci-config.json`, `analytics-config.json`, `deployment-config.json`, `monitoring-config.json`, `multi-region-config.json`, `ml-advanced-config.json`, `ml-segmentation-config.json`, `autonomous-agents-config.json` and `streaming-analytics-config.json`. `deployment-config.json` and `analytics-config.json` carried the owner's personal address as an alert recipient. A grep of every tracked non-doc file found no page, module or workflow that fetches any of them; the only references are developer scripts that read the repo copies.

**Fix.** `scripts/vercel-build.sh`: those 12 names are excluded from the copy, with a comment saying why. `scripts/tests/test_vercel_static_contract.py::test_developer_and_operations_files_never_ship`: builds a sandbox containing all of them (and a nested `package-lock.json`) and asserts none is deployed while a real runtime file (`omega-agents.json`) still is.

**Secret audit (what was checked, and with what).**
- Tracked non-vendor, non-media files: patterns for Stripe live and restricted keys, Anthropic and OpenAI keys, AWS access keys, private-key blocks, GitHub and Slack tokens, Resend, SendGrid, Google API keys, `sb_secret_`, and every JWT (payload decoded for its `role`): **0 hits**. The scanner was positive-controlled first: a planted file with a Stripe-shaped key, an `sb_secret_` key and a `service_role` JWT was detected on all three.
- `sb_publishable_…` appears in client pages by design (Supabase's public client key).
- One regex hit in `config/omega-civilization-atlas.json` was the word "authorization" in policy names, not a secret.
- Live probes: `/scripts/check-secrets.sh`, `/supabase/config.toml` and `/.git/config` each returned the site's own 404 page (HTTP 404).
- Deployed-surface build: `scripts/`, `supabase/`, `docs/`, `.github/`, `.claude/`, `core/`, `tests/` are absent from `public/`.
- SQL: the owner address appears in migrations only in one-time `UPDATE`/`INSERT ... WHERE email IN (...)` statements run at migration time, not in a signup trigger. `20260928200648_omega_single_sovereign_owner_20260928.sql` makes one account the sole owner.

**Verified.** `python3 -m unittest scripts.tests.test_vercel_static_contract` 23 OK. The new test fails against the old build script (`AssertionError: .mcp.json must not be deployed`) and passes with the fix. Real `bash scripts/vercel-build.sh` after the change: `VERCEL_BUILD=PASS`, 0 of those files in `public/`. Contract suite 100 gates 0 failing; `audit.py` and `omega-registry.py --check` exit 0.

**Not done / not verified.**
- **The live database was not inspected.** The Supabase connector listed only `nvgedlxlkdzvcelimbvq`, which `CLAUDE.md` §8.2 forbids touching, so RLS, grants, advisors and which accounts hold `is_owner` are unchecked this session (`GAP_ANALYSIS.md` §S).
- `.mcp.json` stays in the repo, and the repository is public: the owner's personal address is still in 38 tracked files and in git history. Removing it from HEAD would not remove it from history.
- The fix is not live until `main` deploys; `/.mcp.json` on production should return 404 afterwards. Not yet checked.
- `omega-policy.js` still ships the owner's full name inside a chatbot impersonation filter (a name, no address).
- A secret that was committed and later removed would not be found by a tracked-files scan; the repo's Gitleaks full-history job covers that and has passed on every run seen this session, but it was not re-run locally.
