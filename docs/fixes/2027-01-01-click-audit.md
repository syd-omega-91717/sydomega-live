### Every control clicked: dead tiles, unreachable buttons, panels pushed out of place (2027-01-01)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

Found by rendering all 231 non-redirect pages with a stubbed signed-in member (signed-out for public pages) and
checking about 9,000 controls: roughly 905 findings on the first pass.

- `omega-actions.js` gave every `.kpi` and card a pointer, tab stop and popup, with no destination behind most of them.
  Only elements naming a registered object with a page are interactive now.
- Back, Log out, the guardian score and many tab, chip and card targets were plain elements wired with
  `addEventListener`. `omega-a11y-controls.js` now gives them a role, tab stop and keys.
- The same module turned a backdrop (`if(event.target===this)`) into `role="button"`, which matched button styling and
  showed the closed dialog on `weekly.html`. Backdrops are skipped.
- Three shared sheets set `position:relative` on anything whose class holds "card" or "panel", beating pages' own
  `absolute`/`fixed`. On `realm.html` the element buttons were off-screen. The default is now inside `:where()`.
- `library.html`: a title with an apostrophe broke the curated "+ ADD" buttons.
- Handlers read `e.target` where a child node can be the target (`sleep`, `codex`, `family`, `profile`).
- Decorations with a pointer and no action lost the pointer (`elements`, `travel`, `profile`, `design-showcase`).

Left as they are: two canvas maps (`ecosystem`, the galactic game) are pointer-only drawings with no button role.
Not checked: whether the live database returns rows behind each control; the member in this audit is a stub.

## First steps card

The dashboard's existing "Do this now" card now shows a new member their next step: set a name, then complete a first
task. No screen let a member set `display_name`, although the column grant allows it. Anything of the member's own that
is due still comes first; a failed read or an owner account shows no step.

`evolution.html` drew the same twelve gates `phases.html` shows. It now links there; its own figures and axes stay.
