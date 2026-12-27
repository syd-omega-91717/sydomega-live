### Hub tile labels spilled on phones; omega-alive threw on a node with no style (2026-12-27)

**Why.** Rendering the 13 hubs: 12 of 45 "Start here" labels ran outside their tile at 360px and 10 at 390px
(`SUBSCRIPTIONS` into `MARKETPLACE`, `HOROSCOPE`, `PUBLICATIONS`). "Physiology" drew the book icon because `/log/` matched
inside the word, and Movies, Series and Trailers shared one icon. `client_errors` (live, 2026-12-27) held a
`el.style.setProperty` TypeError from `omega-alive.js` on `/cosmos`.

**Fix.** Narrow screens size columns by room (`minmax(100px,1fr)`) instead of a fixed four; all-capitals words are shown
capitalised; `\blog\b`; separate series and trailer icons; `omega-alive.js` skips nodes with no `.style`.

**Verified.** Headless Chromium, signed-in stub, 13 hubs: labels outside their tile 12/10/0 -> 0/0/0 at 360/390/1366;
no word wider than its label box; hubs repeating an icon 4 -> 1.

**Not done / not verified.** The `omega-alive.js` error was seen once, on Safari, and was not reproduced; the guard is
from the stack, not from a replay. One repeated icon remains. Not seen on a real phone.
