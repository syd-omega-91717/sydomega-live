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
function n(c, one, many) { return c + ' ' + (c === 1 ? one : many); }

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
  const kinds = [[goals.filter(fresh).length, 'goal', 'goals'],
    [items.filter((i) => fresh(i) && i.section === 'concern').length, 'worry', 'worries'],
    [items.filter((i) => fresh(i) && i.section === 'need').length, 'need', 'needs'],
    [items.filter((i) => fresh(i) && i.section !== 'concern' && i.section !== 'need').length, 'other entry', 'other entries']]
    .filter((k) => k[0]).map((k) => n(k[0], k[1], k[2]));
  if (kinds.length) add('You added ' + (kinds.length > 1 ? kinds.slice(0, -1).join(', ') + ' and ' + kinds[kinds.length - 1] : kinds[0]) + ' in the last ' + WEEK + ' days.', '/mylife.html');

  if (daily.length) {
    const days = new Set(daily.map((d) => dn(d.entry_date)).filter(inWeek));
    add('You checked in on ' + days.size + ' of the last ' + WEEK + ' days.', '/mylife.html#dy-section');
  }
  const done = goals.filter((g) => g.status === 'done' && inWeek(dn(g.updated_at))).length;
  if (done) add(n(done, 'goal is', 'goals are') + ' marked done and changed in the last ' + WEEK + ' days.', '/dreams.html');
  const due = goals.filter((g) => g.status === 'active' && dn(g.target_date) != null && dn(g.target_date) <= today + WEEK).length;
  if (due) add(n(due, 'active goal has', 'active goals have') + ' a target date within the next ' + WEEK + ' days, or already past.', '/dreams.html');
  const look = items.filter((i) => i.status === 'active' && dn(i.review_on) != null && dn(i.review_on) <= today).length;
  if (look) add(n(look, 'entry is', 'entries are') + ' waiting for you to look at again.', '/mylife.html');
  const met = people.filter((p) => inWeek(dn(p.last_contact_on))).length;
  if (met) add('You logged contact with ' + n(met, 'person', 'people') + ' in the last ' + WEEK + ' days.', '/mylife.html#pp-section');
  const late = people.filter((p) => p.keep_in_touch_days && (dn(p.last_contact_on) == null || dn(p.last_contact_on) + p.keep_in_touch_days <= today)).length;
  if (late) add(n(late, 'person is', 'people are') + ' past the check-in rhythm you set.', '/mylife.html#pp-section');
  return out;
}

const root = typeof window !== 'undefined' ? window : null;
if (root) root.OmegaLifeWeek = { build: build };
if (!root || typeof document === 'undefined') return;

function el(tag, cls, text) { const x = document.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; }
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
  const r = build(g.error ? [] : g.data, i.error ? [] : i.data, d.error ? [] : d.data, p.error ? [] : p.data, new Date());
  if (!r.total) return;
  while (box.firstChild) box.removeChild(box.firstChild);
  if (!r.lines.length) box.appendChild(el('p', 'lwk-empty', 'Nothing to report from your life file this week.'));
  else {
    const ul = el('ul', 'lwk-list');
    r.lines.forEach((l) => { const li = el('li', 'lwk-line'); const a = el('a', '', l.text); a.href = l.href; li.appendChild(a); ul.appendChild(li); });
    box.appendChild(ul);
  }
  panel.hidden = false;
  /* Arriving from Home's link: the block only exists once the rows are read, after the browser has given up on the anchor. */
  if (location.hash === '#lwk-panel') panel.scrollIntoView({ block: 'start' });
}
/* weekly.html loads this before bg.js, which is what creates OmegaSB. Deferred scripts all run before DOMContentLoaded,
   so without the client yet, wait for that instead of giving up (which left this block hidden on every visit). */
if (window.OmegaSB) run();
else document.addEventListener('DOMContentLoaded', run, { once: true });
})();
