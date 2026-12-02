# Ω SYD OMEGA 91717 — Blueprint normalization protocol

**Canonical data:** `docs/OMEGA_999_CONCEPT_REGISTRY.json`  
**Generator:** `scripts/blueprint-truth-map.py`  
**Source wording and line provenance:** `docs/OMEGA_999_POINT_SOURCE_REGISTER.json`  
**Generated review view:** `docs/OMEGA_999_POINT_CLASSIFICATION_REGISTER_20261202.csv`

## Purpose

The concept registry records source identity, candidate class, governed disposition and evidence. It does not yet contain point-specific normalized requirements or acceptance criteria. The `normalization` object is the controlled place to add those fields without creating a parallel registry.

All 413 current entries start at `NOT_STARTED`. This is an explicit backlog state, not an assertion that the source text is complete, safe, approved or implemented.

## Fields

- `state`: `NOT_STARTED`, `DRAFT`, `OWNER_REVIEW`, `APPROVED`, `EXCLUDED`, or `NON_EXECUTABLE`.
- `normalized_requirement`: concise, testable statement derived from the source wording and explicitly scoped to the approved product.
- `acceptance_criteria`: observable pass/fail conditions; no vague quality claims.
- `canonical_refs`: typed references to existing `module`, `page`, `capability`, or `issue` IDs. Do not create parallel identifiers.
- `owner_decision`: `NOT_REVIEWED`, `APPROVED`, `REJECTED`, `DEFERRED`, or `NOT_REQUIRED`.
- `verification_method`: the exact test, audit, runtime probe, or provider check that proves the acceptance criteria.
- `implementation_evidence`: evidence references for implementation claims; empty until verified.
- `reviewed_at`: ISO date of the explicit review.

## First point-specific draft: P250

P250's source wording describes a Bayesian Digital Twin and exact memory-decay prediction. Repository evidence supports a narrower feature: a shared SM-2 scheduler for flashcards. The registry therefore changes the point disposition from `SHIPPED` to `PARTIAL` and records this draft:

- **Normalized scope:** schedule member-created flashcard reviews using the shared SM-2 scheduler and stored repetition count, interval and ease factor.
- **Explicit exclusions:** no Digital Twin, biological forgetting prediction or guaranteed recall.
- **Canonical reference:** page `flashcard`.
- **Owner decision:** `NOT_REVIEWED`; the draft is not approved.
- **Runtime verification:** `node scripts/tests/omega-srs-runtime.test.js` plus the existing `scripts/tests/test_review_queue.py` source contract.

This is the first mapped example, not a claim that the other 412 entries have been normalized.

## Approval rules

- A source `ledger_status` is not a normalized acceptance state.
- `SHIPPED` and `PARTIAL` do not automatically populate acceptance criteria or implementation evidence.
- `APPROVED` requires a normalized requirement, non-empty acceptance criteria, typed canonical refs, an explicit owner decision, a verification method, and a review date.
- `EXCLUDED` requires a rejection decision and a disposition reason.
- `NON_EXECUTABLE` requires a non-approval decision and disposition evidence.
- Legal, financial, identity, privacy, medical, physical-security, autonomous-action, and speculative claims must not be converted into executable requirements without the appropriate owner/legal/security review.
- Preserve original `source_text`; never silently rewrite the source to fit the implementation.

## Reproducibility and gates

```sh
python3 scripts/blueprint-truth-map.py
python3 scripts/blueprint-truth-map.py --check
python3 -m unittest scripts/tests/test_blueprint_truth_map.py -v
python3 scripts/omega-999-classification-register.py --check
```

The existing blueprint truth-map contract gate verifies that the generated registry matches the classification map. Unit tests verify the explicit normalization scaffold, preserve reviewed drafts during regeneration, and reject an `APPROVED` state without the required acceptance and evidence structure.
