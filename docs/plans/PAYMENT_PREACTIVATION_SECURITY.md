# Stripe payment pre-activation hardening

**Status:** source review and implementation handoff; payments remain dormant.  
**Review date:** 2026-11-30.  
**Owner boundary:** checkout and webhook Edge Functions are in the Claude Code ownership lane. This document does not modify them, configure Stripe, or enable payments.

## Existing controls confirmed in source

- `checkout` is double-gated by `payments_enabled === true` and presence of `STRIPE_SECRET_KEY`.
- Checkout requires a valid member JWT and derives the user identity server-side.
- Tier selection is resolved through the server-side `STRIPE_PRICE_MAP`; the client does not supply a Stripe price ID.
- `stripe-webhook` refuses requests when `STRIPE_WEBHOOK_SECRET` is absent.
- Webhook signatures use HMAC-SHA256 over the exact raw payload, enforce a ±300-second timestamp tolerance, accept multiple `v1` signatures, and compare signatures without early-exit byte comparison.
- Subscription lookups have an 8-second abort timeout.
- Payment settlement, subscription reconciliation, and refund handling use restricted server-side RPCs and idempotent event/ledger contracts.
- The repository has focused checkout, webhook, currency, subscription, refund, and migration-replay tests.

These are source and CI controls; they do not prove a live Stripe test-mode transaction has completed.

## Pre-activation gaps to close

1. **Checkout request boundary**
   - Require JSON content type and reject malformed/oversized request bodies before parsing.
   - Validate `tier` as a bounded string and validate the resolved price ID format before contacting Stripe.
   - Validate `SITE_URL` against an explicit approved origin list; never allow arbitrary redirect destinations through environment misconfiguration.
   - Add a bounded timeout/abort to the Checkout Session creation request.
   - Add a stable idempotency key derived from a server-validated request identifier or a durable checkout-attempt record so retries do not create duplicate sessions.

2. **Webhook request boundary**
   - Enforce a strict raw-body byte ceiling before `req.text()` or while streaming the body.
   - Reject oversized bodies and malformed/missing signature headers before JSON parsing.
   - Preserve exact raw-body signature verification; do not parse and reserialize before verification.
   - Bound Stripe subscription lookup response bytes before JSON parsing, in addition to the existing timeout.
   - Keep unsupported event types acknowledged without mutating entitlement or ledger state.

3. **Financial-state integrity**
   - Preserve invoice settlement as the authoritative ledger-posting event; checkout completion must not post a payment.
   - Preserve idempotent event handling, cumulative refund delta accounting, zero-decimal currency correctness, and transactional rollback on invalid states.
   - Verify duplicate, out-of-order, partial-failure, retry, and refund replay behavior in the isolated database before any provider test.

4. **Configuration and observability**
   - Keep `payments_enabled=false` until all gates pass.
   - Require test-mode Stripe credentials and test-mode price IDs for the first end-to-end run.
   - Verify webhook endpoint configuration and signing secret separately from the API key.
   - Record non-secret evidence: test event IDs, internal transaction IDs, status transitions, idempotency outcomes, and reconciliation results.
   - Never log Stripe secrets, full payment payloads, card data, or raw authorization headers.

## Required test-mode acceptance sequence

1. Create a test customer and subscription checkout session using a controlled test account.
2. Confirm the browser returns only the Stripe-hosted Checkout URL and no server secret.
3. Complete a successful test payment and verify the webhook signature.
4. Confirm checkout completion updates subscription state but does not double-post a ledger settlement.
5. Confirm `invoice.payment_succeeded` creates exactly one balanced settlement.
6. Replay the same event and verify idempotency.
7. Test payment failure, subscription update/cancellation, partial refund, full refund, stale cumulative refund, and duplicate refund events.
8. Verify invalid signatures, stale timestamps, oversized bodies, malformed JSON, unknown tiers, missing config, and Stripe timeouts fail closed.
9. Reconcile the Stripe test dashboard with internal ledger/reconciliation rows.
10. Keep the production feature flag false until owner review and explicit production authorization.

## Explicit non-actions

No Stripe API request was made. No test or live credential was read or set. No payment flag was changed. No checkout session, customer, payment, refund, or webhook was created. No production ledger data was modified.
