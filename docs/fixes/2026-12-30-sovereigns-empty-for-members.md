### Hall of Sovereigns showed a member only their own row (2026-12-30)

`sovereigns.html` read `public.profiles` directly. The live `profiles_select` policy is own row or owner
(`pg_policies`, queried 2026-12-30), so a member saw one row, "YOU", ranked #1, with statistics computed from it.

Fixed by merging the page into `hall.html`, which ranks through `public_leaderboard()` (family excluded
server-side), and leaving `sovereigns.html` as a redirect. Member names stay visible (owner's decision).
The "YOU" mark is matched on name, sign and axes, because the function returns no id.

Verified: headless render with a stubbed client at 1280px and 375px (throne, tiers, redirect, no page
errors). Not verified: a signed-in non-owner member against the live database.
