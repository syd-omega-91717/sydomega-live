# Advisor switch on each star (dormant), and the AI disclosure on the privacy page

- `privacy.html` did not say member requests go to an AI provider. New AI ASSISTANT section: Anthropic by default, OpenAI
  if configured (`_shared/omega-model-router.ts`), and what is sent.
- "Let the advisor use this" on each goal and entry in the Sky, behind `life_advisor_switch_enabled`. No migration: the
  row does not exist, which `get_platform_flag` reads as false (checked live). Consent is enforced by the existing database trigger.
- Found in render: `omega-readmore.js` folded the consent text behind "MORE" next to "Allow". Opted out with
  `data-no-clamp`; a test holds it.

**Checked:** `scripts/tests/test_life_advisor_switch.py` (real module, in-memory database); headless render on My Life
(390px, English) and dashboard (1366px, Arabic) with the flag forced on. Not checked against the real database or model.
