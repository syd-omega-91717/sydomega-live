# P250 — SM-2 flashcard review normalization

**Source point:** 250, preserved verbatim in `docs/OMEGA_999_CONCEPT_REGISTRY.json`.
**Disposition:** `PARTIAL`.
**Normalization state:** `DRAFT`.
**Owner decision:** `NOT_REVIEWED`.

## Supported implementation

The repository supports member-created flashcards scheduled by the shared SM-2 scheduler in `omega-srs.js`. `flashcard.html` loads the shared module and delegates review grading to `OmegaSRS.review(card, q, 'card')`. The four grades map to SM-2 qualities 1, 3, 4 and 5. Interval calculation uses the existing ease factor before updating that factor; AGAIN resets repetitions and interval to one day without changing ease. New cards with no due date are not counted as due.

## Explicitly not implemented or claimed

The source point's Digital Twin, exact biological memory-decay prediction, and guaranteed recall claims are not supported by the repository. This draft does not normalize or approve those claims.

## Acceptance test

Run `node scripts/tests/omega-srs-runtime.test.js` and `python3 -m unittest scripts/tests/test_review_queue.py -v`. The runtime test executes the actual `omega-srs.js` module under Node's built-in VM and checks grade mapping, interval progression, ease adjustment order, AGAIN reset, and due-date behavior.

This draft remains unapproved until owner review.