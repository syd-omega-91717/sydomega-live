(function () {
'use strict';
/* Life today: a read-only panel at the top of the dashboard's TODAY tab that lists what in the member's OWN life file needs them
   today: a goal at or past its target date, an entry whose look-again date has come, a person they planned to stay in touch with,
   and whether today's check-in is done. It is a view over the same four tables My Life writes (rules in this file, nothing sent
   anywhere, no AI, no writes). It stays HIDDEN until the member has at least one row, so with the life-profile flags off (the
   current state) the dashboard is unchanged. A line appears only when a row supports it (CLAUDE.md 8.1 class 9). DOM is
   createElement/textContent only; links are fixed paths. */
const DAY = 86400000, SOON = 7, MAX = 3;
function dn(v) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || '')); return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY) : null; }
function localDay(now) { return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY); }
function ago(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

/* build(goals, items, daily, people, now) -> { total, lines:[{tone,text,href}] } ; pure, no DOM. */
function build(goals, items, daily, people, now) {
  goals = Array.isArray(goals) ? goals : []; items = Array.isArray(items) ? items : []; daily = Array.isArray(daily) ? daily : []; people = Array.isArray(people) ? people : [];
  const today = localDay(now instanceof Date ? now : new Date());
  const out = { total: goals.length + items.length + daily.length + people.length, lines: [] };
  if (!out.total) return out;
  const add = (tone, text, href) => out.lines.push({ tone: tone, text: text, href: href });

  // check-in: only for members who use check-ins at all, so nobody is nagged for a feature they never opened
  if (daily.length && !daily.some((d) => dn(d.entry_date) === today)) add('tip', 'You have not checked in today.', '/mylife.html#dy-section');

  goals.filter((g) => g.status === 'active' && g.target_date && dn(g.target_date) != null && dn(g.target_date) <= today + SOON)
    .sort((a, b) => dn(a.target_date) - dn(b.target_date)).slice(0, MAX).forEach((g) => {
      const d = dn(g.target_date) - today;
      add(d < 0 ? 'warn' : 'info', (g.title || 'A goal') + (d < 0 ? ': target date passed ' + ago(-d, 'day', 'days') + ' ago.' : d === 0 ? ': target date is today.' : ': target date in ' + ago(d, 'day', 'days') + '.'), '/dreams.html');
    });

  items.filter((i) => i.status === 'active' && i.review_on && dn(i.review_on) != null && dn(i.review_on) <= today)
    .sort((a, b) => dn(a.review_on) - dn(b.review_on)).slice(0, MAX).forEach((i) => {
      add('info', 'Look again: ' + (i.title || 'an entry') + '.', '/mylife.html');
    });

  people.filter((p) => p.keep_in_touch_days && (dn(p.last_contact_on) == null || dn(p.last_contact_on) + p.keep_in_touch_days <= today))
    .slice(0, MAX).forEach((p) => {
      const last = dn(p.last_contact_on);
      add('info', last == null ? 'No contact logged yet with ' + p.first_name + '.' : 'Time to get in touch with ' + p.first_name + ' (' + ago(today - last, 'day', 'days') + ' since you last did).', '/mylife.html#pp-section');
    });
  return out;
}

const root = typeof window !== 'undefined' ? window : null;
if (root) root.OmegaLifeToday = { build: build };
if (!root || typeof document === 'undefined') return;

function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
async function run() {
  const box = document.getElementById('ltd-body'), panel = document.getElementById('ltd-panel');
  if (!box || !panel || !window.OmegaSB || typeof window.OmegaSB.get !== 'function') return;
  const c = await window.OmegaSB.get();
  if (!c || typeof c.from !== 'function') return;
  const { data: sess } = await c.auth.getSession();
  if (!sess || !sess.session) return;
  const [g, i, d, p] = await Promise.all([
    c.from('member_goals').select('title,status,target_date'),
    c.from('member_profile_items').select('title,status,review_on'),
    c.from('member_daily_entries').select('entry_date'),
    c.from('member_people').select('first_name,last_contact_on,keep_in_touch_days')
  ]);
  // a failed read hides that source only; if every read failed the panel stays hidden rather than claiming "nothing to do"
  if (g.error && i.error && d.error && p.error) return;
  const r = build(g.error ? [] : g.data, i.error ? [] : i.data, d.error ? [] : d.data, p.error ? [] : p.data, new Date());
  if (!r.total) return;
  while (box.firstChild) box.removeChild(box.firstChild);
  if (!r.lines.length) box.appendChild(el('p', 'ltd-empty', 'Nothing in your life file needs you today.'));
  else {
    const ul = el('ul', 'ltd-list');
    r.lines.forEach((l) => { const li = el('li', 'ltd-line ltd-' + l.tone); const a = el('a', '', l.text); a.href = l.href; li.appendChild(a); ul.appendChild(li); });
    box.appendChild(ul);
  }
  panel.hidden = false;
}
run();
})();
