# Life page: the two longest blocks are folded

**Was:** `life.html` rendered 9,221px tall at 390px wide; `#personal-context` alone was 4,984px of it.

**Now:** the private context and the identity/progress cards sit in closed `details.life-more` folds, the pattern the page
already used for "How this page works". Nothing is removed. A link such as `/life.html#personal-context` opens its fold.

**Evidence:** headless Chromium, stubbed data: 9,221 to 3,360px at 390, 5,237 to 2,298px at 1366; the deep link opened the
fold and showed the form; no page errors. No page was merged or removed by this change.
