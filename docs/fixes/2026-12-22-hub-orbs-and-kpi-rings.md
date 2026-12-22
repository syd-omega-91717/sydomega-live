# Hub pages become orbs; proportions become rings

Owner asked for the Sky treatment across the platform. The shared layers were changed, not 243 pages:
- `omega-calm-hubs.js`: the letter tiles are floating orbs with a line icon chosen from the module name (else a small
  constellation seeded by the name), over a star field with the section emblem from `assets/realms/`.
- `omega-kpi-rings.js` (bg.js, Calm mode): a figure that is a percentage or `n/m` is also drawn as a filling ring.

Rendered at 1366px and 390px: 11 of 13 hub pages show the strip (`sovereign-ai` and `media` have none, as before);
`ascend`, `order` and `invest` keep it collapsed because their own cards name the same modules. Gate:
`scripts/tests/test_kpi_rings.js`. Not done: the content below the strip on each page is unchanged.
