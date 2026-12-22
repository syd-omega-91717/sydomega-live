# Honors catalogue: invented earned state removed; medal grid; stray "\n" text

- `honors.html` marked the first N catalogue cards as earned from a row count, whichever honors those rows were, and printed
  fixed dates under cards nobody had earned. Catalogue cards have no database record, so they now claim neither: no dates, no
  earned/locked state, and a link to the Vault tab, which reads the real records.
- The cards are a tappable medal grid. Rendered at 390px the page went from 8867px to 3348px tall; detail panel and the Vault
  link verified at 390px and 1366px.
- Seven pages printed a literal `\n` as text (`vault`, `services`, `gaming`, `achievements`, `consultancy`, `investment`,
  `realms`).
