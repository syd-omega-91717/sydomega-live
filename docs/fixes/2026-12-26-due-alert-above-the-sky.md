### A due life entry now shows at the top of Home, in seven languages (2026-12-26)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

**Found.** Rendered at 390x844 with stand-in rows: the "Do this now" card for a passed goal date started at y=1343, a screen and
a half down, under the Sky. It and the "Your life today" panel were English only.
**Changed.** When the member's own entry is due (goal, look-again date, person) the card becomes a compact strip above the Sky;
both load orders are handled. Check-in, "clear" and first-run states keep their old place. Both surfaces are translated and
re-drawn on a language change, worded "label: number".
**Verified.** Same render: strip at y=134, English and Arabic, no page errors.
**Limit.** Stand-in database. With something due, the "Tell me anything" box sits lower on a phone. Translations are model-written.
