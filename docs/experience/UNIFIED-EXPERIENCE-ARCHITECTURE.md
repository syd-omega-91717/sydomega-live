# SYD OMEGA 91717 — Unified Experience & Visual Transformation Architecture

**Status:** Proposed implementation contract  
**Scope:** Navigation, page consolidation, visual redesign, media-first presentation, and user life-intelligence data  
**Repository:** `syd-omega-91717/sydomega-live`  
**Branch:** `chatgpt/unified-visual-experience-ia`  
**Rule:** Consolidate presentation without deleting capabilities, records, routes, APIs, permissions, or evidence.

---

## 1. Executive decision

SYD OMEGA must feel like one coherent application, not a directory of unrelated tools. The product should become visually led, simple at the surface, and deep on demand.

The target is **nine primary user destinations plus a restricted owner command area**. These are navigation destinations, not nine independent applications or backends.

The current production architecture remains the baseline: framework-free static HTML/JavaScript, Vercel no-build deployment, Supabase Postgres/RLS/Edge Functions/Storage, and the existing shared runtime. Do not introduce React, Vite, Next.js, Express microservices, a monorepo, new infrastructure, or a competing global shell as part of this initiative.

## 2. Evidence-based starting point

Repository root inspection on the default branch found:
- 241 root-level HTML files.
- 348 root-level JavaScript files.
- The committed `visual-page-survey.json` covers 224 pages.
- The survey records 63,023 body words, 5,536 card-like surfaces, and 18 image elements across its 224 surveyed pages.
- 162 surveyed pages have no detected H1.

The repository root count and survey count are different scopes and must not be presented as interchangeable.

Highest-density survey findings:
| Page | Body words | Card-like surfaces | Focus score |
|---|---:|---:|---:|
| `media.html` | 1,052 | 189 | 82 |
| `profile.html` | 1,168 | 72 | 83 |
| `dashboard.html` | 518 | 139 | 84 |
| `gaming.html` | 2,474 | 201 | 85 |
| `family.html` | 561 | — | 90 |
| `vault.html` | 673 | 88 | 90 |
| `academy.html` | 1,520 | 153 | 91 |
| `intelligence.html` | 482 | 96 | 92 |

These are audit signals, not a claim that every card or word is unnecessary. Each page needs a function-and-data review before any presentation is changed.

## 3. Target information architecture

### 01 — HOME
Personal command surface: today's priorities, relevant alerts, next actions, quick capture, recent activity, and a compact overview of connected life domains. No fabricated KPIs or empty decorative widgets.

### 02 — LIFE
Daily planning, calendar, habits, journal, health and wellbeing records, sleep/activity integrations where authorized, nutrition, goals, routines, mood, personal reflections, and life timeline.

### 03 — WORK
Career, jobs, professional identity, organizations, projects, tasks, time, skills, learning plans, documents, contacts, business operations, and professional network.

### 04 — INTELLIGENCE
One assistant and search surface across authorized user data and platform capabilities. Includes questions, summaries, analysis, recommendations, scenario comparisons, reminders, anomaly detection, and alert explanations.

### 05 — MONEY
Budgets, income, expenses, assets, accounts, wallets, investments, subscriptions, invoices, transactions, business finance, and financial education. Regulated or transactional capabilities remain gated by their own verified controls and provider state.

### 06 — CREATE
Media library, movies, series, trailers, games, interactive experiences, game progress, achievements, publishing, creator tools, and studio production. Lead with artwork, playable previews, video and clear calls to action.

### 07 — EXPLORE
Knowledge, research, news, world atlas, civilizations, heritage, learning, courses, horoscope/elemental experiences, and discovery. Clearly distinguish evidence-based information, user-created content, entertainment, and lore.

### 08 — PEOPLE
Family, friends, contacts, relationships, communities, communication, shared plans, family history, and relationship context. Every shared item has explicit audience and permission settings.

### 09 — ME
Identity, profile, preferences, privacy, security, connected accounts, credentials, passport artifacts, subscriptions, achievements, personal archive, data export and deletion controls.

### OWNER COMMAND — restricted
Owner-only operations, governance, deployment evidence, system health, access approvals, security events, audit logs, content administration and operational controls. Never expose owner controls through ordinary user navigation.

## 4. Page consolidation contract

1. Build a canonical capability registry that maps every existing route to one destination, one subview, its owning capability, data contract, permissions, and current implementation state.
2. Classify every existing HTML route as: canonical surface, embedded subview, compatibility alias, owner-only surface, legal/compliance surface, or retired duplicate candidate.
3. No page is deleted in this initiative. No table, column, API, Edge Function, storage object, user record, event, achievement, or permission is deleted or silently repurposed.
4. Existing URLs must continue to resolve. Compatibility aliases must preserve query parameters, fragments, authentication gates, and meaningful direct links.
5. Move functionality in small vertical slices. Keep old and new entry points working until parity tests prove equivalence.
6. Do not collapse distinct permission boundaries merely because their screens share a destination.
7. Legal notices, consent, privacy, security recovery and critical transaction confirmation remain directly reachable.
8. Measure the actual reduction in primary navigation choices separately from the number of compatibility routes. Do not claim the HTML file count has fallen until files have actually been retired through a separately approved migration.

## 5. Visual direction

### Design objective
Premium cinematic, clear, responsive, fast, accessible and media-led. Retain the established Omega identity and dark-only visual system. The visual language should be consistent across all nine destinations.

### Layout
- A compact, persistent primary navigation with nine destinations; on mobile use a concise bottom navigation and a secondary destination drawer.
- A single global search/assistant entry point.
- One clear page title, one primary action, and a small number of high-value visual modules above the fold.
- Use tabs, filters, drawers, accordions and contextual detail panels for secondary complexity.
- Progressive disclosure: default view is calm; advanced controls appear only when relevant.
- Avoid nested card grids, repeated banners, redundant headings, duplicate stats, and decorative status strips without operational meaning.

### Media-first rules
- Use large editorial imagery for movies, games, worlds, characters and creator content.
- Use video previews with poster frames, captions, playback controls, rights metadata and reduced-motion fallbacks.
- Use 3D only where it improves spatial understanding, product interaction or entertainment; provide a lightweight 2D fallback.
- Use interactive diagrams and data visualizations for relationships, timelines, finance and progress.
- Games must be genuinely playable, keyboard/touch accessible, stateful where appropriate, and server-authoritative for competitive or reward-bearing state.
- Never use generated imagery as evidence of real people, credentials, ownership, achievements, account balances or provider status.
- Verify asset licenses and usage rights before commercial publication. Preserve attribution and source metadata.

### Motion and performance
- Prefer purposeful transitions and restrained ambient effects over constant motion.
- Respect `prefers-reduced-motion`.
- Lazy-load offscreen media; use responsive images, modern formats, posters and explicit dimensions.
- Do not autoplay audio. Avoid heavy 3D on low-power devices and mobile data connections.
- Maintain readable contrast, visible focus, touch targets, semantic headings and screen-reader labels.
- Animation must never delay access to content or core actions.

### Content rules
Every visible text element must do at least one job: identify, explain, guide, warn, confirm, attribute, or support a decision.
- Remove repeated slogans, filler paragraphs, redundant descriptions and internal technical language from user-facing pages.
- Keep concise labels, useful help, legal disclosures, data provenance, risk warnings, accessibility labels and essential explanations.
- Do not hide important consent or risk information merely to achieve a cleaner screen.
- Use progressive detail rather than deleting information.

## 6. The life-intelligence data foundation

The product vision requires a user-controlled personal context system, not a giant unstructured profile or an unrestricted surveillance archive.

### Core record types
- **Profile & preferences:** identity fields, locale, language, accessibility, interests and personalization settings.
- **Life domains:** user-defined areas such as family, health, work, finance, education, home, relationships, creativity and travel.
- **People & organizations:** user-owned contacts, relationship labels, organizations and explicit sharing relationships.
- **Events & timeline:** dated facts and activities with source, owner, visibility, timestamps and correction history.
- **Plans & goals:** desired outcome, milestones, tasks, due dates, status, dependencies and review cadence.
- **Concerns & questions:** user-submitted concerns, context, urgency, preferred response and resolution state.
- **Documents & media:** files, notes, images, voice notes and links with metadata, access policy and retention rules.
- **Measurements & observations:** optional user-entered or connected-source metrics with units, source, timestamp and consent.
- **Decisions:** alternatives, rationale, chosen action, expected outcome and later review.
- **Reminders & alerts:** trigger, threshold, schedule, delivery preference, acknowledgement and escalation policy.
- **Relationships & graph links:** typed, permission-aware links between people, projects, goals, events, documents and other records.

### Required metadata on personal records
Every record must support:
- stable ID and owning user/tenant;
- record type and life-domain classification;
- created, updated and (where relevant) occurred-at timestamps;
- source: user-entered, connected provider, imported, or AI-proposed;
- confidence/provenance where inference is involved;
- visibility: private, selected people, group, or public;
- consent and lawful-purpose context where applicable;
- retention/deletion state and audit history.

### AI trust contract
- AI-generated interpretations are proposals, not facts.
- Never silently convert inferred details into confirmed personal records.
- Show source, timestamp, confidence and reasoning summary for material recommendations.
- Ask permission before accessing a new sensitive domain or connecting a new data source.
- Ask before sharing, messaging another person, booking, purchasing, investing, or making an irreversible change.
- Users can correct, export, restrict, disconnect and delete their data.
- Do not use private family, health, relationship, financial or contact data for advertising or unrelated profiling.
- Separate user-specific private context from public/global knowledge and from platform operational telemetry.
- Recommendations must distinguish evidence, assumptions, uncertainty and entertainment/lore.

## 7. Intelligence services that turn data into utility

Build a unified assistant pipeline:
1. Understand the request and its intent.
2. Identify the minimum relevant domains and records.
3. Check user authorization, consent and sharing permissions.
4. Retrieve relevant data with provenance.
5. Analyze, calculate or compare; do not invent missing values.
6. Produce a concise answer with sources, uncertainty and next action.
7. Request approval before any external or irreversible action.
8. Record the action outcome and allow user correction.

Initial useful capabilities:
- Daily briefing generated from the user's own calendar, plans, reminders and selected priorities.
- Conflict detection across appointments, deadlines and personal plans.
- Goal decomposition and progress review.
- Spending summaries and budget alerts from connected/entered data.
- Project and career planning based on user-selected objectives.
- Relationship follow-up reminders based only on user-provided context.
- Document and conversation recall with source links.
- Pattern discovery with minimum data thresholds and explicit uncertainty.
- A unified concern inbox that prioritizes by urgency, impact, deadline and user preference.

Do not claim to diagnose, guarantee outcomes, predict another person's thoughts, or autonomously optimize a user's life without their direction.

## 8. Data security, privacy and governance gates

- Enforce Supabase RLS and server-side authorization for every private record.
- No service-role key or privileged provider secret in browser code.
- Apply least privilege, secure sessions, rate limits, audit events and encrypted transport/storage as appropriate.
- Sensitive categories require explicit, revocable consent and stricter access policies.
- Family access is invitation- and permission-based, never inferred from biological relationship.
- Contacts remain private unless the user deliberately shares them.
- Provide access history, export, correction, retention and deletion workflows.
- Define data residency, subprocessors, lawful basis, retention and breach response before launching sensitive integrations.
- Never use astrology, personality inference or game status as identity verification, creditworthiness, medical evidence or access authorization.

## 9. Implementation sequence

### Phase 0 — Freeze and inventory
- Capture current `main` SHA and all in-flight pull requests.
- Refresh the root page inventory and the page-survey data.
- Read the authoritative repo contract and identify files owned by the other agent.
- Generate a route-to-capability registry from deployed routes, navigation, links, scripts and API contracts.
- Record baseline screenshots and automated checks.

### Phase 1 — Navigation and visual system
- Define and approve the nine-destination IA.
- Implement a single canonical navigation presentation within the existing navigation ownership rules.
- Establish page composition templates and reusable media components without creating a competing design-token owner.
- Redesign one representative surface per major content pattern; start with HOME, CREATE (media/gaming) and ME (profile).
- Validate desktop, tablet, mobile, keyboard, reduced-motion and low-bandwidth behavior.

### Phase 2 — Consolidate page experiences
- Group related routes into subviews of the nine destinations.
- Migrate one domain at a time.
- Preserve old URLs as compatibility entry points.
- Compare action, data, permissions and route behavior before and after each migration.
- Keep owner, legal, compliance and recovery surfaces protected.

### Phase 3 — Personal data foundation
- Review existing Supabase schema and RLS before proposing additive migrations.
- Add normalized, permission-aware records only where an equivalent source of truth does not already exist.
- Build capture, import, correction, export, retention and deletion flows.
- Add auditability and provenance before AI features consume the data.

### Phase 4 — Intelligence and automation
- Build the permission-aware retrieval and analysis pipeline.
- Add daily briefing, plans, reminders, conflict detection and explainable recommendations.
- Introduce integrations one provider at a time with explicit connection and revocation controls.

### Phase 5 — Immersive media and games
- Build asset cataloguing, rights metadata, responsive delivery and lazy loading.
- Add cinematic trailers, playable previews, 3D scenes and interactive worlds only where the user experience justifies their cost.
- Keep game rewards and competitive state server-authoritative.

### Phase 6 — Decommission only after proof
- Mark obsolete routes as compatibility aliases only after parity evidence.
- Remove duplicate implementation files only under a separate explicit approval, after dependency, inbound-link, data and rollback analysis.
- Do not delete data or capabilities to meet a page-count target.

## 10. Acceptance criteria

A release is not complete until:
- Every existing route has an owner, destination, disposition and test.
- Every capability and action remains reachable or has a documented, approved replacement.
- No existing user data, permissions, API contract or evidence has been lost.
- Primary navigation has nine user destinations plus the restricted owner area.
- Page content is concise, with no unexplained empty or fabricated widgets.
- Images, video, 3D and games have real assets or clearly labelled unavailable states.
- All media has rights/provenance metadata and responsive fallbacks.
- All core flows work on mobile and desktop with keyboard and assistive technology.
- RLS, auth, consent, audit and data export/deletion tests pass.
- Performance budgets and reduced-motion behavior pass.
- Existing CI, repository integrity and deployment checks pass.
- Preview is visually inspected before merge; production is not changed by this work branch.

## 11. Points requiring special caution

1. The older uploaded master prompt proposes a React/Vite/Express microservice monorepo and contains literal credential-like values. That proposal conflicts with the live repository's static/Supabase/Vercel architecture and must not be executed as written.
2. Any credential that was real and exposed in a prompt or committed artifact must be treated as compromised and rotated by its provider. Do not copy those values into code, issues, logs or this document.
3. The blueprint contains aspirational financial, ownership, biometric, prediction and automation claims. They must not be represented as implemented facts or deployed without legal, security, product and technical validation.
4. The visual survey is a point-in-time artifact. Regenerate it after each redesign wave; never edit generated survey/evidence files by hand.
5. Avoid parallel edits to `nav.js`, `bg.js`, shared `omega-*.js`, workflows, deployment files, existing RLS/GRANTs or other protected ownership surfaces without an explicit handoff.

## 12. First execution checklist

- [ ] Confirm this IA and preservation contract.
- [ ] Refresh branch from current `main` before implementation.
- [ ] Produce a machine-readable route/capability map from current source.
- [ ] Identify one safe representative page in each destination.
- [ ] Prepare a visual prototype for HOME and CREATE without touching protected shared files.
- [ ] Open preview and run page, accessibility, security and route-parity checks.
- [ ] Expand to the next destination only after evidence passes.

**Success means:** fewer choices for the user, fewer repeated page patterns for the engineering team, richer visual experiences, one permission-aware personal data foundation, and no lost capability.
