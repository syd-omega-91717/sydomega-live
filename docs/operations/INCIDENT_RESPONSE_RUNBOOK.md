# SYD OMEGA 91717 — Incident Response Operating Runbook

**Status:** operational procedure drafted; paging, external alert delivery, and persisted incident lifecycle remain UNAVAILABLE until their providers and evidence paths are configured.
**Related controls:** issue #1048, production SLI/SLO catalog, production HTTP evidence workflow, recovery and release runbooks.

## 1. Operating principles

1. Protect people, customer data, financial integrity, and service availability before convenience.
2. Treat alerts and probe failures as evidence to triage, not automatic proof of a production incident.
3. Never infer healthy status from missing telemetry, empty incident tables, or a green CI run.
4. Keep incident state separate from fictional platform lore, simulated events, and client-side activity.
5. Never place credentials, recovery codes, personal data, payment payloads, or private provider URLs in tickets, chat, source control, or public logs.
6. Record UTC timestamps, affected service, environment, source revision, evidence reference, decisions, and operator role.
7. Production rollback, credential revocation, data restore, payment disablement, and security containment must be performed by an authorized operator under the relevant provider and repository ownership rules.
8. Do not close an incident merely because an alert stopped. Verify recovery and record residual risk.

## 2. Severity classification

Severity is assigned by observed impact and risk. These labels are a response taxonomy, not an assertion that automated severity routing or response-time SLAs are configured.

| Severity | Criteria | Initial response |
|---|---|---|
| SEV-1 — Critical | Confirmed or strongly suspected credential compromise; unauthorized privileged access; confirmed exposure or loss of sensitive data; payment/ledger integrity failure; broad production outage; destructive data corruption | Start incident command immediately; contain through authorized security/platform owners; preserve evidence; assess notification and legal obligations |
| SEV-2 — High | A critical authenticated journey or core dependency is unavailable for multiple users; repeated release/identity failures; provider outage blocks a major platform capability; recoverability is at risk | Assign incident commander and technical lead; establish scope and workaround; escalate to the owning service team |
| SEV-3 — Moderate | A single module or limited cohort is impaired, with a safe workaround and no evidence of data/security/financial compromise | Assign service owner; track impact, mitigation, and target fix release |
| SEV-4 — Low | Cosmetic, documentation, or non-critical degradation without material data, security, financial, or availability impact | Record as a defect or maintenance item; schedule normal remediation |

If severity is uncertain, choose the higher provisional level until impact is bounded. Downgrades require a recorded reason and evidence.

## 3. Detection and triage

### Current evidence sources

- Production HTTP evidence workflow: .github/workflows/production-http-evidence.yml checks the apex, www, and Pages origins, critical public routes, application identity, release manifest, security headers, and observed latency. Its six-hour cadence is sampled evidence, not continuous monitoring.
- Release verification: Cloudflare production release checks establish whether a specific commit is served and whether the tested public surface passes at that run time.
- Repository CI/security checks: identify code, dependency, migration, and contract regressions; they do not prove every production user journey works.
- Supabase/provider evidence: use only fresh, authorized provider read-backs and controlled tests. A source-code claim or historical snapshot is not a fresh live read.
- User reports and support evidence: preserve the minimum information needed to reproduce the issue; redact personal and secret data.

### Triage checklist

1. Capture the first observed UTC time, source, exact failing check, environment, and correlation/run ID.
2. Verify the evidence is recent and belongs to the intended production origin and commit.
3. Reproduce with a read-only check where possible; distinguish DNS/TLS, HTTP, wrong-content, route identity, application, authorization, and provider failure.
4. Determine affected users, modules, data classes, geographic scope, and whether the issue is ongoing.
5. Check for security, privacy, payment, or data-integrity impact before treating the issue as a routine availability defect.
6. Assign provisional severity and an incident commander.
7. Open a restricted incident record in the approved tracking system. Until a provider-backed incident system is configured, use a restricted GitHub issue with no secrets or personal data.
8. Record the next update time and accountable role. Do not invent an alert acknowledgement or notification delivery event.

## 4. Response roles

Assign roles by function for each incident; this runbook does not presume named personnel or 24/7 staffing.

| Role | Responsibility |
|---|---|
| Incident Commander | Owns severity, priorities, decisions, escalation, status, and closure |
| Technical Lead | Coordinates diagnosis, mitigation, rollback assessment, and verification |
| Security/Privacy Lead | Leads credential compromise, unauthorized access, personal-data exposure, and notification assessment |
| Data/Payments Lead | Validates ledger, entitlement, reconciliation, backup, and restore integrity when implicated |
| Communications Lead | Produces approved internal/external updates; does not speculate or expose sensitive details |
| Scribe | Maintains UTC timeline, decisions, evidence references, actions, and outstanding risks |

One person may hold multiple roles in a small incident, but the Incident Commander and technical decision owner must be explicit.

## 5. Incident lifecycle

Use the following state transitions in the approved incident tracker when available:

1. DETECTED — a real probe, provider signal, security report, or user report identifies a possible incident.
2. TRIAGED — scope, impact, provisional severity, and accountable roles are recorded.
3. MITIGATING — an approved containment or repair action is in progress.
4. MONITORING — the change is in place and fresh evidence is being collected to verify recovery.
5. RESOLVED — the service and relevant data/security invariants have passed the agreed verification; residual risks are documented.
6. POSTMORTEM — root cause, contributing factors, timeline, impact, corrective actions, and owners are reviewed.

A report may be marked DUPLICATE or NOT_AN_INCIDENT only with a linked primary record or documented evidence-based rationale. Do not erase the original report or timeline.

## 6. Containment and recovery controls

Choose the narrowest safe action that addresses the confirmed risk.

- Credential exposure: treat uncertain credentials as potentially compromised; revoke/rotate at the issuing provider, replace in the approved secret manager, inspect provider usage, and verify the new credential through a controlled health test. Never copy the old or new value into the incident record.
- Unauthorized access: preserve audit evidence, restrict the affected identity or capability through the authorized provider/owner process, invalidate affected sessions where supported, and verify denial behavior.
- Application/release regression: identify the exact bad SHA and last known-good SHA; require release-owner approval before rollback; verify the production alias and critical journeys after rollback.
- Storage/media issue: keep affected objects private or quarantined; do not publish or feed them to AI while scan, rights, or review state is unknown; preserve object hashes and audit evidence.
- AI/provider issue: leave unconfigured or unverified providers unavailable; stop unsafe work through existing server-side controls; do not mark providers READY based on a key's presence or a single HTTP response.
- Payment/ledger issue: preserve provider event IDs and redacted reconciliation references; prevent duplicate processing; do not edit balances or entitlements manually in the browser.
- Data corruption or suspected loss: stop destructive retries; preserve snapshots/logs; restore only into an isolated target until an authorized recovery operator approves the procedure.
- Privacy incident: minimize further access, preserve relevant evidence, restrict disclosure, and route legal/regulatory notification decisions to the authorized privacy/legal owner.

Do not improvise destructive SQL, alter RLS, disable security checks, change bucket visibility, or bypass CI as an incident workaround.

## 7. Recovery verification and closure

Before moving to RESOLVED, record evidence appropriate to the incident:

- fresh public HTTP and critical-route identity checks;
- exact production release SHA and alias;
- authenticated journey or authorization-denial tests, where relevant;
- provider request/response identity with secrets and personal content redacted;
- audit-log or event evidence for consequential changes;
- reconciliation of payments, entitlements, storage objects, or data records where affected;
- confirmation that temporary access, test objects, and emergency controls were removed or formally retained;
- residual risks, monitoring window, and owner of follow-up actions.

A successful homepage response is not proof that Auth, payments, KYC, storage, AI, or other authenticated workflows recovered.

## 8. Communications

Use factual, timestamped updates:

- what is affected and what is not yet known;
- when the issue was first observed;
- what has been verified;
- what mitigation is underway;
- what users should do or avoid;
- when the next update will be provided.

Do not disclose credentials, exploit details, personal data, unverified root causes, or speculative recovery times. External statements require approval by the designated communications/legal owner.

## 9. Post-incident review

For SEV-1 and SEV-2, and for any security, privacy, payment, or data-integrity incident, complete a review that records:

- customer and system impact;
- event timeline and evidence links;
- root cause and contributing conditions;
- detection and response gaps;
- what worked and what failed;
- corrective actions with an accountable role and due date;
- test, monitoring, and documentation changes;
- whether a controlled restore/rollback drill is required.

The review is blameless but evidence-driven. An action is not complete until its change and verification evidence are linked.

## 10. Activation gaps — do not represent as operational

The following are not established by this document:

- external uptime provider, pager, SMS/email alert destination, or on-call rota;
- automatic incident creation, alert delivery, acknowledgement, or escalation;
- approved SLO thresholds or contractual response-time targets;
- a persisted incident state machine connected to real monitoring;
- completed provider-level backup restore drill or measured RPO/RTO;
- completed legal/privacy notification matrix.

These require explicit owner/provider decisions and real end-to-end tests. Until then, monitoring and paging status must remain PARTIAL / UNAVAILABLE, not LIVE.

## 11. Incident evidence record

Use the approved restricted incident system. Minimum fields:

| Field | Requirement |
|---|---|
| Incident ID | Stable tracker/provider identifier |
| Severity and state | Current value plus timestamped history |
| First observed / detected / resolved | UTC timestamps; unknown remains null |
| Environment and affected service | Explicit production/staging/local scope |
| Source revision | Full commit SHA where applicable |
| Evidence | Workflow run, artifact, provider event, or redacted audit reference |
| Impact | Confirmed scope; label estimates as estimates |
| Roles | Incident Commander and technical/security/data owners as relevant |
| Actions | Action, approver, operator role, timestamp, result |
| Recovery verification | Fresh checks and their observation times |
| Residual risk | Explicit outstanding work or none with rationale |
| Postmortem | Review reference and corrective-action links |

Never store secret values, recovery codes, session tokens, raw payment payloads, or unnecessary personal data in this record.
