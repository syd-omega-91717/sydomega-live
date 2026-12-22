# My Life: a tap-first "Sky" above the lists

Owner asked for clickable, visual, moving features in place of pages of text.

`omega-life-sky.js` + `css/omega-life-sky.css`, mounted at the top of `mylife.html`: each goal, dream, work, interest, concern
and need is a clickable star; mood and energy are one tap; adding is one line; three daily lights (mood, new star, opened a
star) unlock one of the existing `assets/movies/franchise-NN.mp4` clips. The previous forms and lists are kept, folded under
"Lists, notes & files". No schema change: same tables and RLS as before. Every write checks `.error` and an empty result.

Verified headless against an in-memory stand-in (1366px and 390px): add five, set mood and energy, complete, delete, a
rejected write keeps the typed words and reports failure, film unlocks, no page errors, no horizontal overflow.
Not verified: saving through the live page with a real account.
