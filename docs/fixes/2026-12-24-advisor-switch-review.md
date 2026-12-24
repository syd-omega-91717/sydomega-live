# Four review findings on the advisor switch and AI disclosure (#1825, merged before the review ended)

- Switching off deleted a copy whose title, type, sensitivity or tags the member had changed. `platform_print` now records
  every editable field.
- One "Allow" granted both AI personalisation and highly sensitive processing. Now one permission per press.
- Two tabs could each make a copy, and switching off removed one. All copies are now acted on.
- `privacy.html` and the consent text left out the authority score `concierge` sends.

The switch was off for all of this (`life_advisor_switch_enabled` has no row). The privacy omission was live.
