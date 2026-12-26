(function () {
'use strict';
/* Life this week: a read-only block on the weekly review (weekly.html, THIS WEEK tab) that sums up the member's OWN life file for
   the last 7 days. The weekly review already measured habits, water, sleep, mood and priorities; it had nothing from goals, My Life
   entries, daily check-ins or people. Same four tables and rules as omega-life-today.js, nothing sent anywhere, no AI, no writes.
   It stays HIDDEN until the member has at least one row, so with the life-profile flags off (the current state) the page is
   unchanged. A line appears only when a row supports it (CLAUDE.md 8.1 class 9): goals carry no completion date, so "done" is
   counted from status 'done' AND a last-changed date inside the window and is worded that way, never as "finished this week".
   DOM is createElement/textContent only; links are fixed paths. */
const DAY = 86400000, WEEK = 7;
function dn(v) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || '')); return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY) : null; }
function localDay(now) { return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY); }
/* Every line is "label: number", so no language needs a plural rule this file would have to carry. */
function tr(key, en, vars) {
  const i = typeof window !== 'undefined' && window.OmegaI18n, v = i && i.t(key), s = v && v !== key ? v : en;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : s;
}

/* build(goals, items, daily, people, now) -> { total, lines:[{text,href}] } ; pure, no DOM. */
function build(goals, items, daily, people, now) {
  goals = Array.isArray(goals) ? goals : []; items = Array.isArray(items) ? items : []; daily = Array.isArray(daily) ? daily : []; people = Array.isArray(people) ? people : [];
  const today = localDay(now instanceof Date ? now : new Date()), from = today - (WEEK - 1);
  const out = { total: goals.length + items.length + daily.length + people.length, lines: [] };
  if (!out.total) return out;
  const add = (text, href) => out.lines.push({ text: text, href: href });
  const inWeek = (d) => d != null && d >= from && d <= today;

  /* What the member told the platform this week. created_at is a timestamp, so it is read as the member's own day. */
  const fresh = (r) => r.status !== 'dropped' && r.created_at && inWeek(localDay(new Date(r.created_at)));
  const kinds = [[goals.filter(fresh).length, 'lwk_goals', 'goals'],
    [items.filter((i) => fresh(i) && i.section === 'concern').length, 'lwk_worries', 'worries'],
    [items.filter((i) => fresh(i) && i.section === 'need').length, 'lwk_needs', 'needs'],
    [items.filter((i) => fresh(i) && i.section !== 'concern' && i.section !== 'need').length, 'lwk_other', 'other']]
    .filter((k) => k[0]).map((k) => tr(k[1], k[2]) + ' ' + k[0]);
  if (kinds.length) add(tr('lwk_added', 'Added in the last 7 days: {list}', { list: kinds.join(tr('lwk_sep', ', ')) }), '/mylife.html');

  if (daily.length) {
    const days = new Set(daily.map((d) => dn(d.entry_date)).filter(inWeek));
    add(tr('lwk_checkin', 'Days you checked in, of the last 7: {n}', { n: days.size }), '/mylife.html#dy-section');
  }
  const count = (c, key, en, href) => { if (c) add(tr(key, en, { n: c }), href); };
  count(goals.filter((g) => g.status === 'done' && inWeek(dn(g.updated_at))).length, 'lwk_done', 'Goals marked done and changed in the last 7 days: {n}', '/dreams.html');
  count(goals.filter((g) => g.status === 'active' && dn(g.target_date) != null && dn(g.target_date) <= today + WEEK).length, 'lwk_due', 'Active goals with a target date in the next 7 days or already past: {n}', '/dreams.html');
  count(items.filter((i) => i.status === 'active' && dn(i.review_on) != null && dn(i.review_on) <= today).length, 'lwk_look', 'Entries waiting for you to look at again: {n}', '/mylife.html');
  count(people.filter((p) => inWeek(dn(p.last_contact_on))).length, 'lwk_met', 'People you logged contact with in the last 7 days: {n}', '/mylife.html#pp-section');
  count(people.filter((p) => p.keep_in_touch_days && (dn(p.last_contact_on) == null || dn(p.last_contact_on) + p.keep_in_touch_days <= today)).length, 'lwk_late', 'People past the check-in rhythm you set: {n}', '/mylife.html#pp-section');
  return out;
}

const root = typeof window !== 'undefined' ? window : null;
if (root) root.OmegaLifeWeek = { build: build };
if (!root || typeof document === 'undefined') return;

function el(tag, cls, text) { const x = document.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; }
function draw(box, rows) {
  const r = build(rows[0], rows[1], rows[2], rows[3], new Date());
  if (!r.total) return false;
  while (box.firstChild) box.removeChild(box.firstChild);
  if (!r.lines.length) box.appendChild(el('p', 'lwk-empty', tr('lwk_empty', 'Nothing to report from your life file this week.')));
  else {
    const ul = el('ul', 'lwk-list');
    r.lines.forEach((l) => { const li = el('li', 'lwk-line'); const a = el('a', '', l.text); a.href = l.href; li.appendChild(a); ul.appendChild(li); });
    box.appendChild(ul);
  }
  return true;
}
async function run() {
  const box = document.getElementById('lwk-body'), panel = document.getElementById('lwk-panel');
  if (!box || !panel || !window.OmegaSB || typeof window.OmegaSB.get !== 'function') return;
  const c = await window.OmegaSB.get();
  if (!c || typeof c.from !== 'function') return;
  const { data: sess } = await c.auth.getSession();
  if (!sess || !sess.session) return;
  const [g, i, d, p] = await Promise.all([
    c.from('member_goals').select('status,target_date,updated_at,created_at'),
    c.from('member_profile_items').select('status,review_on,section,created_at'),
    c.from('member_daily_entries').select('entry_date'),
    c.from('member_people').select('last_contact_on,keep_in_touch_days')
  ]);
  // a failed read hides that source only; if every read failed the block stays hidden rather than claiming "nothing this week"
  if (g.error && i.error && d.error && p.error) return;
  const rows = [g.error ? [] : g.data, i.error ? [] : i.data, d.error ? [] : d.data, p.error ? [] : p.data];
  if (!draw(box, rows)) return;
  document.addEventListener('omega:lang', () => draw(box, rows));
  panel.hidden = false;
  /* Arriving from Home's link: the block only exists once the rows are read, after the browser has given up on the anchor. */
  if (location.hash === '#lwk-panel') panel.scrollIntoView({ block: 'start' });
}
/* weekly.html loads this before bg.js, which is what creates OmegaSB. Deferred scripts all run before DOMContentLoaded,
   so without the client yet, wait for that instead of giving up (which left this block hidden on every visit). */
if (window.OmegaSB) run();
else document.addEventListener('DOMContentLoaded', run, { once: true });
})();
