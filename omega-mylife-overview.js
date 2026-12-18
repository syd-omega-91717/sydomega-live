(function () {
'use strict';
/* My Life overview (life profile, phase 3): a read-only summary of the member's OWN goals/dreams and work/interest/concern/
   need entries. Plain rules over the member's own rows, nothing else: no AI, no network call beyond two SELECTs that RLS
   already limits to the signed-in member, no writes, no cross-member figures. A line appears only when the rows support it
   (CLAUDE.md 8.1 class 9: never state a figure the data cannot back). With fewer than 3 entries it says so instead of
   guessing. DOM is createElement/textContent only. */
const STALE_DAYS = 30, SOON_DAYS = 7, MIN_ENTRIES = 3;
const DAY = 86400000;

function dayNumber(v) { // 'YYYY-MM-DD' or ISO timestamp -> whole days since epoch, in the viewer's local calendar
  if (!v) return null;
  const s = String(v);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (m) return Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY);
  const t = Date.parse(s);
  if (isNaN(t)) return null;
  const d = new Date(t);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
}
function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

/* compute(goals, items, now) -> { total, enough, lines:[{tone,text}] } ; pure, no DOM. */
function compute(goals, items, now, daily, people) {
  goals = Array.isArray(goals) ? goals : []; items = Array.isArray(items) ? items : []; daily = Array.isArray(daily) ? daily : []; people = Array.isArray(people) ? people : [];
  const t = now instanceof Date ? now : new Date();
  const today = Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / DAY);
  const total = goals.length + items.length + daily.length + people.length;
  const out = { total: total, enough: total >= MIN_ENTRIES, lines: [] };
  const add = (tone, text) => out.lines.push({ tone: tone, text: text });
  if (!out.enough) return out;

  const openGoals = goals.filter((g) => g.status === 'active');
  const openItems = items.filter((i) => i.status === 'active');
  const bySec = (k) => openItems.filter((i) => i.section === k).length;
  const parts = [];
  if (openGoals.length) parts.push(plural(openGoals.length, 'open goal or dream', 'open goals and dreams'));
  [['work', 'work entry', 'work entries'], ['interest', 'interest', 'interests'], ['concern', 'concern', 'concerns'], ['need', 'need', 'needs']]
    .forEach((s) => { const n = bySec(s[0]); if (n) parts.push(plural(n, s[1], s[2])); });
  if (parts.length) add('info', 'Open now: ' + parts.join(', ') + '.');

  // dates the member set themselves
  const overdueItems = openItems.filter((i) => i.review_on && dayNumber(i.review_on) < today);
  const soonItems = openItems.filter((i) => { const d = dayNumber(i.review_on); return d != null && d >= today && d <= today + SOON_DAYS; });
  const pastTarget = openGoals.filter((g) => g.target_date && dayNumber(g.target_date) < today);
  if (overdueItems.length) add('warn', plural(overdueItems.length, 'entry is', 'entries are') + ' past the date you set to look at again.');
  if (soonItems.length) add('info', plural(soonItems.length, 'entry is', 'entries are') + ' due to look at again within ' + SOON_DAYS + ' days.');
  if (pastTarget.length) add('warn', plural(pastTarget.length, 'goal is', 'goals are') + ' still open past its target date. Finish it, move the date, or drop it.');

  // untouched for a while
  const stale = (r) => { const d = dayNumber(r.updated_at || r.created_at); return d != null && today - d >= STALE_DAYS; };
  const staleGoals = openGoals.filter(stale).length, staleItems = openItems.filter(stale).length;
  if (staleGoals + staleItems) add('info', plural(staleGoals + staleItems, 'open entry has', 'open entries have') + ' not been touched in ' + STALE_DAYS + '+ days. Still true? Update, resolve or drop it.');

  // completion: only once something has actually been closed, and only as a plain count
  const done = goals.filter((g) => g.status === 'done').length;
  if (done) add('good', 'You have finished ' + plural(done, 'goal or dream', 'goals and dreams') + ' so far.');
  const resolved = items.filter((i) => i.status === 'resolved').length;
  if (resolved) add('good', 'You have resolved ' + plural(resolved, 'entry', 'entries') + ' in My Life.');

  // daily check-ins: plain counts of what the member logged. Mood only with 3+ rated days in the last 7, and as a bare average.
  if (daily.length) {
    const days = {}; daily.forEach((d) => { const n = dayNumber(d.entry_date); if (n != null) days[n] = d; });
    const last7 = Object.keys(days).map(Number).filter((n) => n <= today && today - n < 7);
    if (last7.length) add('info', 'You checked in on ' + last7.length + ' of the last 7 days.');
    let streak = 0; for (let n = today; days[n]; n--) streak++;
    if (!days[today] && days[today - 1]) { streak = 0; for (let n = today - 1; days[n]; n--) streak++; }
    if (streak >= 2) add('good', 'Check-in streak: ' + plural(streak, 'day', 'days') + ' in a row.');
    const moods = last7.map((n) => days[n].mood).filter((m) => m >= 1 && m <= 5);
    if (moods.length >= 3) add('info', 'Average mood over your last ' + plural(moods.length, 'rated day', 'rated days') + ': ' + (moods.reduce((a, b) => a + b, 0) / moods.length).toFixed(1) + ' of 5.');
  }

  // people: only the member's own stay-in-touch plan. A person with no cadence set is never called overdue.
  if (people.length) {
    const due = people.filter((p) => p.keep_in_touch_days > 0).map((p) => {
      const last = dayNumber(p.last_contact_on);
      return { name: p.first_name, over: last == null ? null : today - last - p.keep_in_touch_days };
    });
    const overdue = due.filter((d) => d.over != null && d.over > 0);
    const never = due.filter((d) => d.over == null);
    const names = (a) => a.slice(0, 3).map((d) => d.name).join(', ') + (a.length > 3 ? ' and ' + (a.length - 3) + ' more' : '');
    if (overdue.length) add('warn', plural(overdue.length, 'person is', 'people are') + ' past the stay-in-touch time you set: ' + names(overdue) + '.');
    if (never.length) add('info', 'No contact logged yet for ' + names(never) + '. Log one when you next talk.');
  }

  // a gentle prompt, labelled as one: concerns written down but nothing said about what would help
  if (bySec('concern') > 0 && bySec('need') === 0) add('tip', 'Suggestion: you listed concerns but no needs. Adding what would help makes the next step easier to see.');
  if (!openGoals.length && !out.lines.some((l) => l.tone === 'good')) add('tip', 'Suggestion: you have no open goals or dreams yet. The Goals page is where they go.');
  return out;
}

const root = typeof window !== 'undefined' ? window : null;
if (root) root.OmegaMyLifeOverview = { compute: compute };
if (!root || typeof document === 'undefined') return;

const $ = (id) => document.getElementById(id);
function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
function show(textOnly, lines) {
  const box = $('mo-body'); if (!box) return;
  while (box.firstChild) box.removeChild(box.firstChild);
  if (textOnly) { box.appendChild(el('p', 'mo-empty', textOnly)); return; }
  const ul = el('ul', 'mo-list');
  lines.forEach((l) => ul.appendChild(el('li', 'mo-line mo-' + l.tone, l.text)));
  box.appendChild(ul);
}

async function run() {
  if (!$('mo-body')) return;
  if (!window.OmegaSB || typeof window.OmegaSB.get !== 'function') return show('Could not reach your account. Reload the page to try again.');
  const c = await window.OmegaSB.get();
  if (!c || typeof c.from !== 'function') return show('Could not reach your account. Reload the page to try again.');
  const { data: sess } = await c.auth.getSession();
  if (!sess || !sess.session) return show('Sign in to see your overview.');
  const [g, i, d, pe] = await Promise.all([
    c.from('member_goals').select('status,target_date,created_at,updated_at'),
    c.from('member_profile_items').select('section,status,review_on,created_at,updated_at'),
    c.from('member_daily_entries').select('entry_date,mood'),
    c.from('member_people').select('first_name,last_contact_on,keep_in_touch_days')
  ]);
  if (g.error || i.error) return show('Could not build your overview. Please try again.');
  // check-ins are optional extras: if that read fails the rest of the overview still stands, with no check-in lines
  const r = compute(g.data || [], i.data || [], new Date(), d.error ? [] : (d.data || []), pe.error ? [] : (pe.data || []));
  if (!r.total) return show('Nothing to summarise yet. Add a goal or a My Life entry and a summary appears here.');
  if (!r.enough) return show('Only ' + plural(r.total, 'entry', 'entries') + ' so far, not enough for a useful summary. It appears once you have ' + MIN_ENTRIES + '.');
  show(null, r.lines);
}
run();
})();
