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
/* Counts are worded "label: number", so no language needs a plural rule this file would have to carry. */
function tr(key, en, vars) {
  const i = typeof window !== 'undefined' && window.OmegaI18n, v = i && i.t(key), s = v && v !== key ? v : en;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : s;
}

/* build(goals, items, daily, people, now) -> { total, lines:[{tone,text,href}] } ; pure, no DOM. */
function build(goals, items, daily, people, now) {
  goals = Array.isArray(goals) ? goals : []; items = Array.isArray(items) ? items : []; daily = Array.isArray(daily) ? daily : []; people = Array.isArray(people) ? people : [];
  const today = localDay(now instanceof Date ? now : new Date());
  const out = { total: goals.length + items.length + daily.length + people.length, lines: [] };
  if (!out.total) return out;
  const add = (tone, text, href, rank) => out.lines.push({ tone: tone, text: text, href: href, rank: rank });

  // check-in: only for members who use check-ins at all, so nobody is nagged for a feature they never opened
  if (daily.length && !daily.some((d) => dn(d.entry_date) === today)) add('tip', tr('ltd_checkin', 'You have not checked in today.'), '/mylife.html#dy-section', 4);

  goals.filter((g) => g.status === 'active' && g.target_date && dn(g.target_date) != null && dn(g.target_date) <= today + SOON)
    .sort((a, b) => dn(a.target_date) - dn(b.target_date)).slice(0, MAX).forEach((g) => {
      const d = dn(g.target_date) - today;
      const v = { title: g.title || tr('ltd_a_goal', 'A goal'), n: Math.abs(d) };
      add(d < 0 ? 'warn' : 'info', d < 0 ? tr('ltd_goal_late', '{title}: target date passed (days ago: {n}).', v) : d === 0 ? tr('ltd_goal_today', '{title}: target date is today.', v) : tr('ltd_goal_soon', '{title}: days to target date: {n}.', v), '/dreams.html', d < 0 ? 0 : 1);
    });

  items.filter((i) => i.status === 'active' && i.review_on && dn(i.review_on) != null && dn(i.review_on) <= today)
    .sort((a, b) => dn(a.review_on) - dn(b.review_on)).slice(0, MAX).forEach((i) => {
      add('info', tr('ltd_look', 'Look again: {title}.', { title: i.title || tr('ltd_an_entry', 'an entry') }), '/mylife.html', 2);
    });

  people.filter((p) => p.keep_in_touch_days && (dn(p.last_contact_on) == null || dn(p.last_contact_on) + p.keep_in_touch_days <= today))
    .slice(0, MAX).forEach((p) => {
      const last = dn(p.last_contact_on);
      add('info', last == null ? tr('ltd_never', 'No contact logged yet with {name}.', { name: p.first_name }) : tr('ltd_touch', 'Time to get in touch with {name} (days since last contact: {n}).', { name: p.first_name, n: today - last }), '/mylife.html#pp-section', 3);
    });
  return out;
}

/* pick(lines) -> the ONE line that matters most right now, or null. Lowest rank wins (a passed goal date, then a goal due soon,
   then a look-again date, then a person, then today's check-in); ties keep build()'s order (soonest first). Pure, no DOM. */
function pick(lines) {
  if (!Array.isArray(lines) || !lines.length) return null;
  return lines.reduce((best, l) => (best == null || (l.rank == null ? 9 : l.rank) < (best.rank == null ? 9 : best.rank) ? l : best), null);
}

const root = typeof window !== 'undefined' ? window : null;
/* firstStep(profile, done) -> 'name' | 'task' | null. A new member's next step, from their own rows only: no name yet, then no
   completed task yet. An unknown count (a failed read) claims nothing, and the owner is never shown it. Pure, no DOM. */
function firstStep(profile, done) {
  if (!profile || profile.is_owner) return null;
  if (!String(profile.display_name || '').trim()) return 'name';
  return done === 0 ? 'task' : null;
}
if (root) root.OmegaLifeToday = { build: build, pick: pick, firstStep: firstStep };
if (!root || typeof document === 'undefined') return;

function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
/* The do-this-now card: one action. From the member's own rows when they support one; otherwise the plainest real first step
   (the existing mood tracker), worded as a suggestion, never as data about the member. Hidden until a decision is made so it
   never flashes a wrong answer. */
function card(line, hasRows) {
  const c = document.getElementById('dtn-card'); if (!c) return;
  const t = document.getElementById('dtn-text'), a = document.getElementById('dtn-go'), k = document.getElementById('dtn-kicker');
  if (!t || !a || !k) return;
  /* The kind lets the dashboard hide the filler cards when the Sky already offers the same tap (css/omega-life-sky.css). */
  c.dataset.kind = line ? (line.rank === 4 ? 'checkin' : 'entry') : hasRows ? 'clear' : 'start';
  let go;
  if (line) {
    k.textContent = tr('ltd_do', 'Do this now'); t.textContent = line.text; a.href = line.href;
    go = line.rank === 4 ? tr('ltd_go_checkin', 'Check in') : line.rank === 3 ? tr('ltd_go_people', 'Open people') : line.rank === 2 ? tr('ltd_go_look', 'Look again') : tr('ltd_go_goal', 'Open goal');
  } else if (hasRows) { k.textContent = tr('ltd_clear_k', 'You are clear'); t.textContent = tr('ltd_clear', 'Nothing in your life file needs you today.'); go = tr('ltd_go_life', 'Open my life'); a.href = '/mylife.html'; }
  else { k.textContent = tr('ltd_start_k', 'Start here'); t.textContent = tr('ltd_start', 'How are you feeling? One tap is enough to begin.'); go = tr('ltd_go_mood', 'Log my mood'); a.href = '/mood.html'; }
  a.textContent = go;
  c.hidden = false;
  raise(c, Boolean(line) && line.rank < 4);
}
/* The same card carries the first steps. Something of the member's own that is due still comes first. */
let me = null; // { client, id, profile, done }
function first(line) {
  const c = document.getElementById('dtn-card');
  const t = document.getElementById('dtn-text'), a = document.getElementById('dtn-go'), k = document.getElementById('dtn-kicker');
  if (!c || !t || !a || !k) return;
  const old = document.getElementById('dtn-name'); if (old) old.remove();
  a.hidden = false;
  const step = me && firstStep(me.profile, me.done);
  if (!step || (line && line.rank < 4)) return;
  c.dataset.kind = 'first';
  k.textContent = tr('ltd_first_k', 'First steps');
  if (step === 'task') {
    t.textContent = tr('ltd_first_task', 'Complete your first task. It starts your score.');
    a.href = '/gaming.html'; a.textContent = tr('ltd_first_go', 'Choose a task');
  } else {
    t.textContent = tr('ltd_first_name', 'What should we call you?');
    a.hidden = true;
    const f = el('form', 'dtn-name'); f.id = 'dtn-name';
    const input = el('input'); input.type = 'text'; input.required = true; input.maxLength = 40; input.autocomplete = 'nickname';
    input.setAttribute('aria-label', t.textContent);
    const save = el('button', 'btn btn-fill', tr('ltd_first_save', 'Save name')); save.type = 'submit';
    const note = el('span', 'dtn-note'); note.setAttribute('role', 'status');
    f.append(input, save, note);
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = input.value.trim(); if (!name) return;
      save.disabled = true;
      const res = await me.client.from('profiles').update({ display_name: name }).eq('id', me.id).select('id');
      save.disabled = false;
      if (res.error || !res.data || !res.data.length) { note.textContent = tr('ltd_first_err', 'Could not save your name. Please try again.'); return; }
      me.profile.display_name = name;
      if (me.redraw) me.redraw();
    });
    c.appendChild(f);
  }
  c.hidden = false;
}
/* Something of the member's own is due: a one-line strip above the Sky, not a card a screen and a half down.
   omega-calm-home.js mounts the Sky after an urgent card when it runs second; this moves the card when it runs first. */
function raise(c, urgent) {
  c.classList.toggle('dtn-urgent', urgent);
  const sky = urgent && c.parentNode && c.parentNode.querySelector(':scope > .sky');
  if (sky && (sky.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING)) sky.before(c);
}
async function run() {
  const box = document.getElementById('ltd-body'), panel = document.getElementById('ltd-panel');
  if (!box || !panel || !window.OmegaSB || typeof window.OmegaSB.get !== 'function') return;
  // card() is called below with what the reads support; on any early return it stays hidden
  const c = await window.OmegaSB.get();
  if (!c || typeof c.from !== 'function') return;
  const { data: sess } = await c.auth.getSession();
  if (!sess || !sess.session) return;
  const uid = sess.session.user.id;
  const [pr, tc, g, i, d, p] = await Promise.all([
    c.from('profiles').select('display_name,is_owner').eq('id', uid).maybeSingle(),
    c.from('task_completions').select('id', { count: 'exact', head: true }).eq('user_id', uid),
    c.from('member_goals').select('title,status,target_date'),
    c.from('member_profile_items').select('title,status,review_on'),
    c.from('member_daily_entries').select('entry_date'),
    c.from('member_people').select('first_name,last_contact_on,keep_in_touch_days')
  ]);
  me = { client: c, id: uid, profile: pr.error ? null : pr.data, done: tc.error ? null : tc.count };
  // a failed read hides that source only; if every read failed the panel stays hidden rather than claiming "nothing to do"
  if (g.error && i.error && d.error && p.error) { first(null); return; }
  const rows = [g.error ? [] : g.data, i.error ? [] : i.data, d.error ? [] : d.data, p.error ? [] : p.data];
  me.redraw = () => draw(box, panel, rows);
  me.redraw();
  document.addEventListener('omega:lang', me.redraw);
}
function draw(box, panel, rows) {
  const r = build(rows[0], rows[1], rows[2], rows[3], new Date());
  const top = pick(r.lines);
  card(top, r.total > 0);
  first(top);
  if (!r.total) return;
  r.lines = r.lines.filter((l) => l !== top); // the card already says it; the list below holds the rest
  while (box.firstChild) box.removeChild(box.firstChild);
  if (!r.lines.length) return; // the card above already says what there is (or that nothing is due); no second panel
  {
    const ul = el('ul', 'ltd-list');
    r.lines.forEach((l) => { const li = el('li', 'ltd-line ltd-' + l.tone); const a = el('a', '', l.text); a.href = l.href; li.appendChild(a); ul.appendChild(li); });
    box.appendChild(ul);
  }
  panel.hidden = false;

}
run();
})();
