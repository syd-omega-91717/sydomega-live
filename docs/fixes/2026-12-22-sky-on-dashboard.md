# The Sky opens the dashboard; three Sky write bugs fixed

Owner asked for the Sky on the home screen. `omega-life-sky.js` now builds its own markup, so `mylife.html` and
`dashboard.html` share one copy; `omega-calm-home.js` mounts it first on the TODAY tab (Calm view only). The "Log my mood"
filler card is hidden there, because the Sky has the same tap; cards about real entries stay.

Codex review of #1812 (posted after merge) found three real bugs, all fixed here:
- a page left open past midnight updated yesterday's row instead of creating today's;
- two quick taps could collide on the one-row-per-day constraint or a stale `updated_at`;
- add buttons showed even when their table's platform flag was off.

Gate: `scripts/tests/test_life_sky_writes.py`. Verified headless with a stand-in database (slow writes, unique day, flags
off) on the dashboard at 1366px and 390px and on My Life. Not verified: the live database with a real account.
Cost: the six doors on the dashboard now start lower.
