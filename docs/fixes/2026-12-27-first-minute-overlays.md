### Welcome video and cookie banner sat on a new member's first minute (2026-12-27)

**Why.** A headless walk of `dashboard.html` as a new member at 390x760 (Supabase stubbed) showed the welcome demo
(`#omg-demo-overlay`, 760px of 760) opening over the Sky's first minute. After skipping it, the consent banner stood
231px tall, covered the five mood faces, and its ACCEPT ALL button ran past the right edge.

**Fix.** `omega-demo-video.js` waits for the Sky and does not open while the first minute is on screen; it stays
unwatched and opens on a later visit, the rule `omega-tour.js` already follows. `omega-legal.js`: under 600px the two
consent buttons share one row and the duplicate POLICY button is hidden (the Privacy Policy link remains).

**Verified.** Same walk: no video, faces visible, both buttons on screen, banner 165px, no page errors. Mood, goal and
concern save and "Your first reading" appears. With an older goal seeded, the video still opens.

**Not done / not verified.** Not checked on a real phone or against the live site. The banner still covers part of
lower steps at heights under 760px until answered.
