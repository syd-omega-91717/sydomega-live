(function () {
'use strict';
/* My Life SKY: the tap-first view of the member's own life entries. Every saved goal, dream, work, interest, concern and
   need is a star; mood and energy are one tap; adding is one line. Same tables, RLS and write rules as the list views below
   it (omega-mylife*.js, omega-dreams.js): every write checks .error AND an empty result before it shows success. Member text is
   only ever set with createElement/textContent (the one innerHTML is the constant SHELL). Nothing here is sent to any AI. Only real rows are drawn: an empty sky is empty. */
let root = null, queue = Promise.resolve(), loadedDay = '';
const NS = 'http://www.w3.org/2000/svg';
const FILMS = 12;
const KINDS = {
  goal:     { label: 'Goal',     col: '#F2C94C', ring: 0, ask: 'What do you want to reach?', icon: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z' },
  dream:    { label: 'Dream',    col: '#B794F6', ring: 0, ask: 'What do you dream about?',   icon: 'M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z' },
  work:     { label: 'Work',     col: '#4CC3D9', ring: 1, ask: 'What are you working on?',   icon: 'M4 8h16v11H4zM9 8V5h6v3' },
  interest: { label: 'Interest', col: '#3FD08A', ring: 1, ask: 'What pulls your interest?',  icon: 'M12 20s-7-4.4-7-10a4 4 0 017-2.4A4 4 0 0119 10c0 5.6-7 10-7 10z' },
  concern:  { label: 'Concern',  col: '#F2766B', ring: 2, ask: 'What is weighing on you?',   icon: 'M12 3l9 16H3zM12 10v4M12 17v.5' },
  need:     { label: 'Need',     col: '#F2A65A', ring: 2, ask: 'What would help?',           icon: 'M12 4v16M4 12h16' }
};
const MOODS = [['Heavy', 'M8 17q4-4 8 0'], ['Low', 'M8 16q4-2 8 0'], ['Even', 'M8 15.500h8'], ['Good', 'M8 14q4 3 8 0'], ['Bright', 'M7.500 13q4.500 7 9 0z']];
const RADII = [24, 34, 45];
const RINGS = RADII.map((r) => '<ellipse cx="50" cy="50" rx="' + r + '" ry="' + r + '"/>').join('');
/* One static template for both pages (mylife.html and the dashboard), so there are not two copies to drift. No member data in it. */
const SHELL = '<div class="sky-head"><h2 id="sky-h">Your Sky</h2><small>Private to your account &middot; not read by AI</small></div>' +
  '<div class="sky-stage"><svg class="sky-rings" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + RINGS + '</svg>' +
  '<div class="sky-sun"></div><div class="sky-field"></div>' +
  '<p class="sky-empty" hidden>Your sky is empty.</p><div class="sky-peek" hidden></div></div>' +
  '<div class="sky-first" hidden></div>' +
  '<div class="sky-cards" role="group" hidden></div>' +
  '<div class="sky-tap" hidden><div class="sky-q"><span aria-hidden="true">How is today?</span><div class="sky-moods" role="group" aria-label="How is today"></div></div>' +
  '<div class="sky-q"><span aria-hidden="true">Energy</span><div class="sky-energy" role="group" aria-label="Energy today"></div></div></div>' +
  '<form class="sky-tell" autocomplete="off" hidden><label for="sky-tell-in">Tell me anything</label><input id="sky-tell-in" class="sky-tell-in" type="text" maxlength="140"><p class="sky-told" role="status" aria-live="polite" hidden></p>' +
  '<div class="sky-row sky-kinds" role="group" aria-label="Save as"></div>' +
  '<div class="sky-who" hidden><small>First name only. Nothing else about them is kept.</small><select></select><button class="btn btn-fill" type="submit" data-omega-task-id="mylife.sky.person">Save person</button></div></form>' +
  '<div class="sky-planets" role="group" aria-label="Add to your sky"></div>' +
  '<form class="sky-add" autocomplete="off" hidden><input type="text" maxlength="140" required><button class="btn btn-fill" type="submit" data-omega-task-id="mylife.sky.add">Add</button></form>' +
  '<p class="sky-msg" role="status" aria-live="polite"></p>' +
  '<div class="sky-read" hidden><h3>What your days say</h3><div class="sky-trail" role="img"></div><ul class="sky-notes"></ul><a class="sky-open sky-week" href="/weekly.html#lwk-panel" data-i18n="sky_week">Your week in review &rarr;</a></div>' +
  '<div class="sky-quest"><b>Today:</b><span class="sky-light" data-t="Log mood">Log mood</span><span class="sky-light" data-t="Add a star">Add a star</span><span class="sky-light" data-t="Open a star">Open a star</span>' +
  '<button class="btn btn-fill sky-film" type="button" data-omega-task-id="mylife.sky.film" hidden>Watch today&rsquo;s film</button></div>' +
  '<div class="sky-screen" hidden></div>';
/* "Tell me" (Home only): type first, then say what it is. A person goes to member_people, which keeps a first name and a label. */
const TELL = ['goal', 'concern', 'need', 'person'];
const RELS = { partner: 'Partner', parent: 'Parent', child: 'Child', sibling: 'Sibling', relative: 'Relative', friend: 'Friend', colleague: 'Colleague', mentor: 'Mentor', other: 'Other' };
let sb = null, stars = [], days = [], today = null, open = null, adding = null, guided = false, step = null, uid = '', canAdd = false;

const $ = (s) => root.querySelector(s);
/* Words come from the language packs; the English here is what shows until a pack is loaded. {name} is filled in one pass, so
   a member's own text that contains braces is left alone. */
function tr(key, en, vars) {
  const i = window.OmegaI18n, v = i && i.t(key), s = v && v !== key ? v : en;
  return vars ? s.replace(/\{(\w+)\}/g, (m, n) => (n in vars ? vars[n] : m)) : s;
}
const moodName = (v) => tr('sky_mood_' + v, MOODS[v - 1][0]);
const kindName = (k) => tr('sky_kind_' + k, KINDS[k].label);
const kindAsk = (k) => tr('sky_ask_' + k, KINDS[k].ask);
function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
function btn(cls, text, fn) { const b = el('button', cls, text); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; }
function svg(paths, cls) {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); if (cls) s.setAttribute('class', cls);
  paths.forEach((d) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); s.appendChild(p); });
  return s;
}
/* Faces are only eyes and a mouth, so crop the box to them or they read as three dots. */
function face(mouth, cls) { const s = svg([mouth, 'M8.500 9.500v1', 'M15.500 9.500v1'], cls); s.setAttribute('viewBox', '5 5 14 14'); return s; }
function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
function dayStr(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function say(text, bad) { const m = $('.sky-msg'); m.textContent = text || ''; m.classList.toggle('bad', !!bad); }
function looked(set) { const k = 'omega_sky_look_' + dayStr(new Date()); try { if (set) localStorage.setItem(k, '1'); return localStorage.getItem(k) === '1'; } catch (e) { return !!set; } }
/* Which flag each table's insert policy asks for (supabase/migrations). Anything not confirmed true stays hidden. */
const FLAGS = { goals: 'life_profile_enabled', items: 'life_profile_items_enabled', daily: 'life_profile_daily_enabled' };
async function gate(c) {
  const keys = Object.keys(FLAGS);
  const res = await Promise.all(keys.map((k) => c.rpc('get_platform_flag', { p_key: FLAGS[k] })));
  const on = {}; keys.forEach((k, n) => { on[k] = !res[n].error && res[n].data === true; });
  $('.sky-tap').hidden = !on.daily;
  guided = on.goals && on.items && on.daily;
  root.querySelectorAll('.sky-planet').forEach((b) => { b.hidden = !(b.dataset.k === 'goal' || b.dataset.k === 'dream' ? on.goals : on.items); });
  canAdd = on.goals || on.items;
  const tell = $('.sky-tell');
  if (root.classList.contains('compact')) {
    const people = await c.rpc('get_platform_flag', { p_key: 'life_profile_people_enabled' });
    const open = { goal: on.goals, concern: on.items, need: on.items, person: !people.error && people.data === true };
    tell.querySelectorAll('[data-t]').forEach((b) => { b.hidden = !open[b.dataset.t]; });
    tell.hidden = !TELL.some((t) => open[t]);
    tell.querySelector('.sky-more').hidden = !canAdd;
    root.classList.toggle('telling', !tell.hidden);
  }
  emptyText();
}
/* The list views below loaded before this write; they are reloaded the next time they are opened. */
function stale() { root.dataset.stale = '1'; }

async function client() {
  if (sb) return sb;
  if (!window.OmegaSB || typeof window.OmegaSB.get !== 'function') return null;
  sb = await window.OmegaSB.get();
  return sb && typeof sb.from === 'function' ? sb : null;
}

function star(table, kind, r) { return { table, kind, id: r.id, title: r.title, note: r.note, status: r.status, made: r.created_at }; }

async function load() {
  const c = await client();
  if (!c) return say(tr('sky_err_account_reload', 'Could not reach your account. Reload to try again.'), true);
  const { data: sess } = await c.auth.getSession();
  if (!sess || !sess.session) return say(tr('sky_err_signin', 'Sign in to see your sky.'), true);
  uid = (sess.session.user && sess.session.user.id) || '';
  await gate(c);
  loadedDay = dayStr(new Date());
  const [g, i, d] = await Promise.all([
    c.from('member_goals').select('id,kind,title,note,status,created_at').order('created_at', { ascending: true }),
    c.from('member_profile_items').select('id,section,title,note,status,created_at').order('created_at', { ascending: true }),
    c.from('member_daily_entries').select('id,entry_date,mood,energy,updated_at').order('entry_date', { ascending: false }).limit(60)
  ]);
  if (g.error || i.error || d.error) { guided = false; say(tr('sky_err_partial', 'Part of your sky could not be loaded. Reload to try again.'), true); }
  stars = (g.data || []).map((r) => star('member_goals', r.kind, r))
    .concat((i.data || []).map((r) => star('member_profile_items', r.section, r)))
    .filter((s) => KINDS[s.kind] && s.status !== 'dropped');
  days = d.data || [];
  today = days.find((r) => r.entry_date === loadedDay) || null;
  $('.sky-read').hidden = !!d.error || $('.sky-tap').hidden;
  draw();
}

/* ---- the first minute: mood, one goal, one concern, then those three read back ----
   Which step comes next is worked out from the saved rows, so a reload resumes it. It ends for good once anything is older
   than today, or the member skips or closes it. */
function firstStep(entry, items, entries, now) {
  const t = dayStr(now);
  if (entries.some((e) => e.entry_date < t) || items.some((s) => dayStr(new Date(s.made)) < t)) return null;
  if (!(entry && entry.mood)) return 'mood';
  if (!items.some((s) => s.kind === 'goal' || s.kind === 'dream')) return 'goal';
  if (!items.some((s) => s.kind === 'concern')) return 'concern';
  return 'done';
}
/* Skipping or closing it is remembered per account, so a second member on the same browser still gets it. */
function firstOver(set) { const k = 'omega_sky_first_' + uid; try { if (set) localStorage.setItem(k, '1'); return localStorage.getItem(k) === '1'; } catch (e) { return !!set; } }
function endFirst() { firstOver(true); guided = false; drawGuide(); }
/* The goal and concern steps can be answered with one tap on a picture. The card saves the area's name through the same
   write as typing it; the box below stays for anything else. The art is the menu's own (assets/nav). */
const AREAS = [['health', 'Health', 'life'], ['work', 'Work', 'services'], ['money', 'Money', 'vault'], ['family', 'Family', 'order'],
  ['learning', 'Learning', 'ascend'], ['calm', 'Calm', 'cosmos'], ['creating', 'Creating', 'media'], ['myself', 'Myself', 'identity']];
let picking = false;
function drawCards(kind) {
  const grid = $('.sky-cards'); clear(grid); grid.hidden = !kind;
  if (!kind) return;
  grid.setAttribute('aria-label', kindAsk(kind));
  AREAS.forEach(([key, en, art]) => {
    const name = tr('sky_area_' + key, en);
    const b = btn('sky-card', null, async () => {
      if (picking) return;                                   /* two quick taps must not save two stars */
      picking = true;
      try { await put(kind, { value: name }); } finally { picking = false; }
    });
    b.setAttribute('data-omega-task-id', 'mylife.sky.card.' + key);
    const img = el('img'); img.src = '/assets/nav/' + art + '.webp'; img.alt = ''; img.width = 192; img.height = 192;
    b.appendChild(img); b.appendChild(el('span', '', name)); grid.appendChild(b);
  });
}
function drawGuide() {
  const box = $('.sky-first'), next = guided && !firstOver() ? firstStep(today, stars, days, new Date()) : null;
  const moved = next !== step, was = step; step = next; clear(box); box.hidden = !next;
  root.classList.toggle('first', !!next && next !== 'done');
  root.dataset.step = next || '';
  drawCards(next === 'goal' || next === 'concern' ? next : null);
  if (!next) return;
  if (next === 'done') {
    if (moved && was) $('.sky-add').hidden = true;
    const find = (a, b) => stars.filter((s) => s.kind === a || s.kind === b).pop();
    box.appendChild(el('h3', '', tr('sky_first_reading', 'Your first reading')));
    const list = el('ul');
    list.appendChild(el('li', '', tr('sky_first_today', 'Today feels:') + ' ' + moodName(today.mood)));
    list.appendChild(el('li', '', tr('sky_first_want', 'You want:') + ' ' + find('goal', 'dream').title));
    list.appendChild(el('li', '', tr('sky_first_mind', 'On your mind:') + ' ' + find('concern').title));
    box.appendChild(list);
    box.appendChild(el('p', '', (today.mood <= 2 ? tr('sky_first_heavy', 'A heavy day counts too. If it keeps up, talk to someone you trust.') + ' ' : '') +
      tr('sky_first_next', 'One next step: name one thing that would help. Patterns come after a few more days.')));
    const row = el('div', 'sky-row');
    row.appendChild(btn('btn btn-fill', tr('sky_first_need', 'Name what would help'), () => { endFirst(); ask('need'); const f = $('.sky-add'); if (f.scrollIntoView) f.scrollIntoView({ block: 'center' }); }));
    row.appendChild(btn('btn', tr('sky_first_show', 'Show my sky'), endFirst));
    box.appendChild(row);
    if (moved && was) box.scrollIntoView({ block: 'center' });
    return;
  }
  const n = { mood: 1, goal: 2, concern: 3 }[next];
  box.appendChild(el('small', '', tr('sky_first_kicker', 'Your first minute') + ' \u00b7 ' + n + '/3'));
  box.appendChild(el('strong', '', tr('sky_first_' + next, { mood: 'Tap the face that fits today.', goal: 'Name one thing you want to reach.', concern: 'Name one thing weighing on you.' }[next])));
  box.appendChild(btn('sky-skip', tr('sky_first_skip', 'Skip'), endFirst));
  if (next === 'mood') $('.sky-add').hidden = true;
  else if (moved) ask(next, true);
  /* A new step after a member's own tap is brought into view; on arrival the page is left where it is. */
  if (moved && was && box.scrollIntoView) box.scrollIntoView({ block: 'start' });
}

/* ---- the sky ---- */
function draw(newId) {
  const field = $('.sky-field'); clear(field);
  const count = [0, 0, 0];
  stars.forEach((s) => {
    const k = KINDS[s.kind], n = count[k.ring]++;
    const a = (n * 137.5 + k.ring * 47 - 90) * Math.PI / 180;
    const b = btn('sky-star' + (s.status === 'active' ? '' : ' done') + (s.id === newId ? ' born' : ''), null, () => show(s));
    b.style.left = (50 + Math.cos(a) * RADII[k.ring]) + '%';
    b.style.top = (50 + Math.sin(a) * RADII[k.ring]) + '%';
    b.style.setProperty('--c', k.col);
    b.style.animationDelay = (-(n % 7) * 0.9) + 's';
    b.setAttribute('aria-label', kindName(s.kind) + ': ' + s.title);
    b.title = s.title;
    b.appendChild(svg([k.icon]));
    field.appendChild(b);
  });
  $('.sky-empty').hidden = stars.length > 0;
  drawSun(); drawQuest(); drawRead(); drawGuide();
}

function drawSun() {
  const sun = $('.sky-sun'); clear(sun);
  const m = today && today.mood;
  sun.dataset.mood = m || 0;
  sun.appendChild(face(m ? MOODS[m - 1][1] : 'M8 15h8', 'sky-face'));
  sun.appendChild(el('span', '', m ? moodName(m) : tr('sky_today', 'Today:').replace(/\s*[:：]$/, '')));
  root.querySelectorAll('.sky-orb').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.v) === m)));
  root.querySelectorAll('.sky-bolt').forEach((b) => {
    b.classList.toggle('lit', !!(today && today.energy >= Number(b.dataset.v)));
    b.setAttribute('aria-pressed', String(!!today && today.energy === Number(b.dataset.v)));
  });
}

function show(s) {
  open = s; looked(true); drawQuest(); closeAgree();
  const card = $('.sky-peek'); clear(card); card.hidden = false; card.style.setProperty('--c', KINDS[s.kind].col);
  const x = btn('sky-x', '\u00d7', () => { card.hidden = true; open = null; closeAgree(); }); x.setAttribute('aria-label', tr('sky_close', 'Close'));
  card.appendChild(x);
  card.appendChild(el('small', '', kindName(s.kind) + (s.status === 'active' ? '' : ' \u00b7 ' + tr('sky_done_tag', 'done'))));
  card.appendChild(el('strong', '', s.title));
  if (s.note) card.appendChild(el('p', '', s.note));
  const row = el('div', 'sky-row');
  const doneWord = s.table === 'member_goals' ? 'done' : 'resolved';
  row.appendChild(btn('btn btn-fill', s.status === 'active' ? tr('sky_done', 'Done') : tr('sky_reopen', 'Reopen'), () => setStatus(s, s.status === 'active' ? doneWord : 'active')));
  row.appendChild(btn('btn', tr('sky_delete', 'Delete'), () => remove(s)));
  card.appendChild(row);
  advisorControl(card, s);
  x.focus();
}

/* ---- "let the advisor use this": one star at a time, off until the member says so (dormant behind a platform flag) ---- */
const ADVISOR_KEY = { member_goals: 'goals', member_profile_items: 'items' };
let advisorLive = false;
function privacyLine() {
  $('.sky-head small').textContent = advisorLive ? tr('sky_private_ai', 'Private to your account \u00b7 read by AI only for stars you allow') : tr('sky_private', 'Private to your account \u00b7 not read by AI');
}

async function advisorControl(card, s) {
  const life = window.OmegaLife, key = ADVISOR_KEY[s.table];
  if (!life || !key || !(await life.advisorEnabled())) return;
  const state = await life.advisorState(key, s.id);
  if (open !== s || card.querySelector('.sky-ai') || !state.ok) return;
  const box = el('div', 'sky-ai'), label = el('label', ''), input = el('input', '');
  box.setAttribute('data-no-clamp', '');
  input.type = 'checkbox'; input.className = 'sky-check'; input.checked = state.on; input.setAttribute('data-omega-task-id', 'mylife.sky.advisor');
  label.appendChild(input); label.appendChild(el('span', '', tr('sky_ai_label', 'Let the advisor use this')));
  box.appendChild(label);
  box.appendChild(el('p', '', tr('sky_ai_help', 'The assistant may use it when your question shares a word with it. An AI provider then receives it.')));
  card.appendChild(box);
  const failed = () => say(tr('sky_ai_err', 'Could not change that. Check the switch again.'), true);
  const turnOn = async () => {
    const r = await life.advisorOn(key, s.id);
    if (r.ok) { input.checked = true; return say(r.edited ? tr('sky_ai_used_edited', 'On. The advisor gets your edited copy from Personal Context.') : tr('sky_ai_on', 'On for this star.')); }
    input.checked = false;
    if (r.need) return open === s ? askConsent(r.need, turnOn) : undefined;
    failed();
  };
  input.addEventListener('change', async () => {
    closeAgree();
    input.disabled = true;
    if (input.checked) await turnOn();
    else {
      const r = await life.advisorOff(key, s.id);
      if (r.ok) say(r.kept ? tr('sky_ai_off_kept', 'Off. Your edited copy stays in Personal Context.') : tr('sky_ai_off_removed', 'Off. The advisor\u2019s copy is deleted.'));
      else { input.checked = true; failed(); }
    }
    input.disabled = false;
  });
}

/* The account-level agreement, shown in full the first time, below the sky where there is room to read it. Nothing is
   switched on unless the member presses Allow. */
function closeAgree() { const p = root.querySelector('.sky-consent'); if (p) p.remove(); }

function askConsent(need, then) {
  closeAgree();
  /* One permission per press: highly sensitive processing is asked for on its own, after AI personalisation. */
  const step = need.ai ? { ai: true, sensitive: false } : { ai: false, sensitive: true };
  const panel = el('div', 'sky-consent');
  panel.setAttribute('data-no-clamp', ''); /* consent is read in full, never folded behind "More" (omega-readmore.js) */
  if (step.ai) panel.appendChild(el('p', '', tr('sky_ai_consent', 'First, allow AI personalisation for your account. The assistant can then also send an AI provider your sign, rank, matrix values and authority score, short notes it saved about your earlier use (and it may save new ones), and the Personal Context notes you allow one by one. You can switch this off on the Life page. What was already sent cannot be taken back.')));
  if (step.sensitive) panel.appendChild(el('p', '', tr('sky_ai_consent_sensitive', 'This one is highly sensitive. It needs a second permission, for highly sensitive notes.')));
  const row = el('div', 'sky-row');
  const allow = btn('btn btn-fill', tr('sky_ai_allow', 'Allow'), async () => {
    allow.disabled = true;
    const r = await window.OmegaLife.advisorConsent(step);
    if (!r.ok) { allow.disabled = false; return say(tr('sky_ai_err', 'Could not change that. Check the switch again.'), true); }
    panel.remove(); then();
  });
  row.appendChild(allow); row.appendChild(btn('btn', tr('sky_ai_not_now', 'Not now'), () => panel.remove()));
  panel.appendChild(row); $('.sky-stage').after(panel); panel.scrollIntoView({ block: 'nearest' }); allow.focus({ preventScroll: true });
}

async function setStatus(s, status) {
  const c = await client(); if (!c) return say(tr('sky_err_account', 'Could not reach your account.'), true);
  const res = await c.from(s.table).update({ status, updated_at: new Date().toISOString() }).eq('id', s.id).select('id,status');
  if (res.error || !res.data || !res.data.length) return say(tr('sky_err_change', 'Could not change it. It is as it was.'), true);
  s.status = status; stale(); draw(); show(s); say(status === 'active' ? tr('sky_reopened', 'Reopened.') : tr('sky_done_nice', 'Done. Nice.'));
  if (status !== 'active') burst(s);
  const copy = window.OmegaLife ? await window.OmegaLife.syncCopy(s.table, s.id) : { ok: true };
  if (!copy.ok) say(tr('sky_ai_sync_fail', 'Saved, but the advisor\u2019s copy could not be updated.'), true);
}

async function remove(s) {
  if (!confirm(tr('sky_delete_confirm', 'Delete "{title}" and any copy of it in Personal Context? This cannot be undone.', { title: s.title }))) return;
  if (await drop(s)) say(tr('sky_deleted', 'Deleted.'));
}
/* The delete itself, shared by Delete and Undo. True only when the row is really gone. */
async function drop(s) {
  const c = await client(); if (!c) return say(tr('sky_err_account', 'Could not reach your account.'), true);
  /* The AI-readable copy goes first; if that cannot be done, the entry stays. */
  const copy = window.OmegaLife ? await window.OmegaLife.removeCopies(s.table, s.id) : { ok: false };
  if (!copy.ok) return say(tr('sky_err_copy', 'Could not remove its copy in Personal Context, so nothing was deleted.'), true);
  const res = await c.from(s.table).delete().eq('id', s.id).select('id');
  if (res.error || !res.data || !res.data.length) return say(copy.count ? tr('sky_err_delete_copied', 'Its copy in Personal Context was removed, but the entry is still saved.') : tr('sky_err_delete', 'Could not delete it. It is still saved.'), true);
  stars = stars.filter((x) => x.id !== s.id); $('.sky-peek').hidden = true; closeAgree(); stale(); draw(); near('');
  return true;
}

function burst(s) {
  const at = [...$('.sky-field').children][stars.indexOf(s)];
  if (!at) return;
  for (let i = 0; i < 14; i++) {
    const p = el('i', 'sky-spark'), a = i / 14 * Math.PI * 2;
    p.style.left = at.style.left; p.style.top = at.style.top; p.style.setProperty('--c', KINDS[s.kind].col);
    p.style.setProperty('--x', Math.cos(a) * 60 + 'px'); p.style.setProperty('--y', Math.sin(a) * 60 + 'px');
    $('.sky-stage').appendChild(p);
    setTimeout(() => p.remove(), 900);
  }
}

/* ---- what your days say ----
   Plain arithmetic on the member's own rows, in the browser. No AI, nothing sent anywhere. A line appears only when enough
   real entries support it (CLAUDE.md 8.1 class 9); below that there is no line rather than a guess. */
const WEEKDAYS = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
function dayNum(s) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 : null; }
function mean(a) { return a.reduce((t, v) => t + v, 0) / a.length; }
function notice(entries, items, now) {
  const t = dayNum(dayStr(now)), out = [], add = (tone, text) => out.push({ tone, text });
  const list = entries.filter((e) => { const d = dayNum(e.entry_date); return d !== null && d <= t && (e.mood || e.energy); })
    .sort((a, b) => dayNum(b.entry_date) - dayNum(a.entry_date));
  const moods = list.filter((e) => e.mood);
  if (moods.length >= 3 && moods.slice(0, 3).every((e) => e.mood <= 2) && t - dayNum(moods[0].entry_date) <= 3) {
    add('warn', tr('sky_note_low', 'Your last three moods were low. If that keeps up, talk to someone you trust.'));
  }
  const span = (from, to) => moods.filter((e) => { const ago = t - dayNum(e.entry_date); return ago >= from && ago <= to; }).map((e) => e.mood);
  const week = span(0, 6), before = span(7, 13);
  if (week.length >= 3 && before.length >= 3) {
    const diff = mean(week) - mean(before);
    if (Math.abs(diff) >= 0.5) add(diff > 0 ? 'good' : 'warn', tr(diff > 0 ? 'sky_note_up' : 'sky_note_down', 'Your mood is ' + (diff > 0 ? 'higher' : 'lower') + ' than the week before ({a} against {b} of 5).', { a: mean(week).toFixed(1), b: mean(before).toFixed(1) }));
  }
  const power = list.filter((e) => e.energy);
  if (power.length >= 14) {
    const by = WEEKDAYS.map(() => []);
    power.forEach((e) => by[new Date(dayNum(e.entry_date) * 864e5).getUTCDay()].push(e.energy));
    const all = mean(power.map((e) => e.energy));
    const best = by.map((v, i) => ({ i, n: v.length, m: v.length ? mean(v) : 0 })).filter((x) => x.n >= 3).sort((a, b) => b.m - a.m)[0];
    if (best && best.m - all >= 0.5) add('good', tr('sky_note_weekday', '{day} tend to be your highest-energy days. Put the hard thing there.', { day: tr('sky_day_' + best.i, WEEKDAYS[best.i]) }));
  }
  const old = items.filter((s) => s.kind === 'concern' && s.status === 'active' && t - dayNum(dayStr(new Date(s.made))) >= 14)[0];
  if (old) add('tip', tr('sky_note_concern', '\u201c{title}\u201d has been open for {n} days. What would help? Add it as a need.', { title: old.title, n: t - dayNum(dayStr(new Date(old.made))) }));
  const seen = list.filter((e) => t - dayNum(e.entry_date) <= 6).length;
  if (seen) add('info', tr('sky_note_seen', 'You checked in on {n} of the last 7 days.', { n: seen }));
  else add('info', tr('sky_note_start', 'Tap a face above to start. Patterns appear once there are enough days to show one.'));
  return out;
}
function drawRead() {
  const trail = $('.sky-trail'), notes = $('.sky-notes'), now = new Date(), t = dayNum(dayStr(now)); clear(trail); clear(notes);
  let logged = 0;
  for (let ago = 29; ago >= 0; ago--) {
    const e = days.find((r) => dayNum(r.entry_date) === t - ago), dot = el('i', 'sky-day');
    if (e && e.mood) { dot.dataset.mood = e.mood; dot.style.height = (20 + e.mood * 16) + '%'; dot.title = e.entry_date + ': ' + moodName(e.mood); logged++; }
    trail.appendChild(dot);
  }
  trail.setAttribute('aria-label', tr('sky_trail_aria', 'Mood over the last 30 days: {n} of 30 days logged', { n: logged }));
  notice(days, stars, now).forEach((n) => notes.appendChild(el('li', n.tone, n.text)));
}

/* ---- one tap: mood and energy ----
   Taps run one after another, and each reads the row for the day it is NOW before writing: two quick taps cannot collide,
   and a page left open past midnight cannot overwrite yesterday. */
function check(field, value) {
  queue = queue.then(() => save(field, value)).catch(() => say(tr('sky_err_save', 'Not saved. Reload the page and tap again.'), true));
  return queue;
}
async function save(field, value) {
  const c = await client(); if (!c) return say(tr('sky_err_account', 'Could not reach your account.'), true);
  const day = dayStr(new Date()), cols = 'id,entry_date,mood,energy,updated_at', t = () => c.from('member_daily_entries');
  const found = await t().select(cols).eq('entry_date', day);
  if (found.error) return say(tr('sky_err_save', 'Not saved. Reload the page and tap again.'), true);
  const row = (found.data || [])[0] || null, patch = {}; patch[field] = value;
  if (row) patch.updated_at = new Date().toISOString(); else patch.entry_date = day;
  const res = await (row ? t().update(patch).eq('id', row.id).eq('updated_at', row.updated_at) : t().insert(patch)).select(cols);
  if (res.error || !res.data || !res.data.length) return say(tr('sky_err_save', 'Not saved. Reload the page and tap again.'), true);
  today = res.data[0]; stale(); days = [today].concat(days.filter((r) => r.entry_date !== today.entry_date));
  drawSun(); drawQuest(); drawRead(); drawGuide(); say(tr('sky_saved', 'Saved.'));
}

/* ---- one line: a new star ---- */
function ask(kind, quiet) {
  adding = kind;
  const f = $('.sky-add'); f.hidden = false; f.style.setProperty('--c', KINDS[kind].col);
  const input = f.querySelector('input'); input.placeholder = kindAsk(kind); input.setAttribute('aria-label', kindAsk(kind));
  root.querySelectorAll('.sky-planet').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === kind)));
  if (!quiet) input.focus();
}

async function add(e) {
  e.preventDefault();
  const f = $('.sky-add'), input = f.querySelector('input'), send = f.querySelector('button');
  if (!adding) return;
  send.disabled = true;
  await put(adding, input);
  send.disabled = false;
}
/* The one write for a star. The words stay in the box unless the row really came back. */
async function put(kind, input) {
  const title = input.value.trim();
  if (!title) return false;
  const c = await client(); if (!c) { say(tr('sky_err_account', 'Could not reach your account.'), true); return false; }
  const goal = kind === 'goal' || kind === 'dream';
  const table = goal ? 'member_goals' : 'member_profile_items';
  const res = await c.from(table).insert(goal ? { kind, title, horizon: 'someday' } : { section: kind, title })
    .select(goal ? 'id,kind,title,note,status,created_at' : 'id,section,title,note,status,created_at');
  if (res.error || !res.data || !res.data.length) { say(tr('sky_err_add', 'Could not save it. Your words are still here.'), true); return false; }
  const s = star(table, kind, res.data[0]);
  stars.push(s); input.value = ''; stale(); draw(s.id); burst(s); say(tr('sky_added', '{kind} added to your sky.', { kind: kindName(kind) }));
  return true;
}

/* ---- Tell me ---- */
let telling = false;
/* Tell me reports under its own box: the Sky's message line sits below the fold, behind the phone's bottom bar. */
function near(text, bad, last) {
  const line = $('.sky-told'); if (!line) return;
  clear(line); line.hidden = !text; line.classList.toggle('bad', !!bad);
  if (text) line.appendChild(el('span', '', text));
  if (last) line.appendChild(btn('sky-skip sky-undo', tr('sky_undo', 'Undo'), () => undo(last)));
  if (text) say('');
}
async function undo(s) {
  const b = $('.sky-undo'); if (b) b.disabled = true;
  if (!(await drop(s))) return near($('.sky-msg').textContent, true);
  const input = $('#sky-tell-in'); if (!input.value) input.value = s.title;
  say(''); near(tr('sky_undone', 'Removed. Your words are back in the box.'));
}
async function tell(kind) {
  const box = $('.sky-tell'), input = box.querySelector('input'), who = box.querySelector('.sky-who');
  box.querySelectorAll('[data-t]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === kind && kind === 'person')));
  who.hidden = kind !== 'person';
  input.maxLength = kind === 'person' ? 60 : 140;
  if (!input.value.trim()) { input.focus(); return near(tr('sky_tell_empty', 'Type it first, then pick what it is.'), true); }
  if (kind === 'person') { near(''); return who.querySelector('select').focus(); }
  if (telling) return;
  telling = true;
  near('');
  const saved = await put(kind, input);
  near($('.sky-msg').textContent, !saved, saved ? stars[stars.length - 1] : null);
  telling = false;
}
async function tellPerson(e) {
  e.preventDefault();
  const box = $('.sky-tell'), input = box.querySelector('input'), who = box.querySelector('.sky-who');
  /* Enter in the box before a type is picked saves nothing: the member says what it is. */
  if (who.hidden) return near(tr('sky_tell_empty', 'Type it first, then pick what it is.'), true);
  const name = input.value.trim().slice(0, 60), rel = who.querySelector('select').value;
  if (!name) return near(tr('sky_tell_empty', 'Type it first, then pick what it is.'), true);
  if (!RELS[rel]) return near(tr('sky_tell_pick', 'Pick how you know them.'), true);
  const c = await client(); if (!c) return near(tr('sky_err_account', 'Could not reach your account.'), true);
  const send = who.querySelector('button'); send.disabled = true;
  const res = await c.from('member_people').insert({ first_name: name, relationship: rel }).select('id');
  send.disabled = false;
  if (res.error || !res.data || !res.data.length) return near(tr('sky_err_add', 'Could not save it. Your words are still here.'), true);
  input.value = ''; input.maxLength = 140; who.hidden = true; who.querySelector('select').value = '';
  box.querySelectorAll('[data-t]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
  stale(); near(tr('sky_tell_person_saved', 'Saved to People in my life.'));
}
function tellLabels() {
  const box = $('.sky-tell');
  box.querySelector('label').textContent = tr('sky_tell_label', 'Tell me anything');
  box.querySelector('input').placeholder = tr('sky_tell_hint', 'What\u2019s on your mind?');
  box.querySelector('.sky-kinds').setAttribute('aria-label', tr('sky_tell_as', 'Save as'));
  const names = { goal: kindName('goal'), concern: tr('sky_tell_worry', 'Worry'), need: kindName('need'), person: tr('sky_tell_person', 'Person') };
  box.querySelectorAll('[data-t]').forEach((b) => { b.textContent = names[b.dataset.t]; });
  box.querySelector('.sky-more').textContent = tr('sky_tell_more', 'More kinds');
  box.querySelector('small').textContent = tr('sky_tell_name', 'First name only. Nothing else about them is kept.');
  box.querySelector('.sky-who button').textContent = tr('sky_tell_save', 'Save person');
  const sel = box.querySelector('select'), was = sel.value;
  clear(sel); sel.setAttribute('aria-label', tr('sky_tell_how', 'How do you know them?'));
  [''].concat(Object.keys(RELS)).forEach((k) => { const o = el('option', '', k ? tr('sky_rel_' + k, RELS[k]) : tr('sky_tell_how', 'How do you know them?')); o.value = k; sel.appendChild(o); });
  sel.value = was;
}

/* ---- daily quest: three lights, then a film ---- */
function drawQuest() {
  const now = dayStr(new Date());
  const lit = [!!(today && today.mood), stars.some((s) => dayStr(new Date(s.made)) === now), looked()];
  root.querySelectorAll('.sky-light').forEach((n, i) => { n.classList.toggle('lit', lit[i]); n.setAttribute('aria-label', n.textContent + ': ' + (lit[i] ? tr('sky_q_done', 'done') : tr('sky_q_todo', 'not yet'))); });
  $('.sky-film').hidden = !lit.every(Boolean);
}

function film() {
  const box = $('.sky-screen'); clear(box); box.hidden = false;
  const d = new Date(), n = String((Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5) % FILMS) + 1).padStart(2, '0');
  const v = document.createElement('video');
  v.controls = true; v.playsInline = true; v.poster = '/assets/movies/franchise-' + n + '.jpg'; v.src = '/assets/movies/franchise-' + n + '.mp4';
  box.appendChild(v);
  const p = v.play(); if (p && p.catch) p.catch(() => {});
}

function emptyText() {
  $('.sky-empty').textContent = canAdd ? tr('sky_empty_add', 'Your sky is empty. Add your first star below.') : tr('sky_empty', 'Your sky is empty.');
}
/* Everything that was written once when the Sky was built, so a language change reaches it too. */
function relabel() {
  const text = (sel, v) => { $(sel).textContent = v; };
  const aria = (sel, v) => { $(sel).setAttribute('aria-label', v); };
  text('#sky-h', tr('sky_title', 'Your Sky'));
  text('.sky-week', tr('sky_week', 'Your week in review \u2192'));
  privacyLine();
  const q = root.querySelectorAll('.sky-q > span');
  q[0].textContent = tr('sky_how', 'How is today?'); q[1].textContent = tr('sky_energy', 'Energy');
  aria('.sky-moods', q[0].textContent); aria('.sky-energy', tr('sky_energy_today', 'Energy today'));
  aria('.sky-planets', tr('sky_add_group', 'Add to your sky'));
  text('.sky-add button', tr('sky_add', 'Add'));
  text('.sky-read h3', tr('sky_days_say', 'What your days say'));
  text('.sky-quest b', tr('sky_today', 'Today:'));
  const lights = [['sky_q_mood', 'Log mood'], ['sky_q_add', 'Add a star'], ['sky_q_open', 'Open a star']];
  root.querySelectorAll('.sky-light').forEach((n, i) => { n.textContent = tr(lights[i][0], lights[i][1]); });
  text('.sky-film', tr('sky_film', 'Watch today\u2019s film'));
  root.querySelectorAll('.sky-orb').forEach((b) => { const m = moodName(Number(b.dataset.v)); b.setAttribute('aria-label', tr('sky_mood_aria', 'Mood: {mood}', { mood: m })); b.title = m; });
  root.querySelectorAll('.sky-bolt').forEach((b) => b.setAttribute('aria-label', tr('sky_energy_aria', 'Energy {n} of 5', { n: b.dataset.v })));
  root.querySelectorAll('.sky-planet').forEach((b) => { b.lastChild.textContent = kindName(b.dataset.k); });
  if (adding) { const input = $('.sky-add input'); input.placeholder = kindAsk(adding); input.setAttribute('aria-label', kindAsk(adding)); }
  tellLabels();
  emptyText();
}

function build(el0) {
  root = el0; root.classList.add('sky'); root.setAttribute('aria-labelledby', 'sky-h');
  /* xss-ok: SHELL is a constant built from RADII numbers only; member text goes in through textContent */
  root.innerHTML = SHELL;
  const moods = $('.sky-moods');
  MOODS.forEach((m, i) => {
    const b = btn('sky-orb', null, () => check('mood', i + 1)); b.dataset.v = i + 1; b.setAttribute('aria-label', 'Mood: ' + m[0]); b.title = m[0];
    b.appendChild(face(m[1])); moods.appendChild(b);
  });
  const energy = $('.sky-energy');
  for (let v = 1; v <= 5; v++) {
    const b = btn('sky-bolt', null, () => check('energy', v)); b.dataset.v = v; b.setAttribute('aria-label', 'Energy ' + v + ' of 5');
    b.appendChild(svg(['M13 2L5 14h6l-1 8 9-13h-6z'])); energy.appendChild(b);
  }
  const planets = $('.sky-planets');
  Object.keys(KINDS).forEach((key) => {
    const k = KINDS[key], b = btn('sky-planet', null, () => ask(key)); b.dataset.k = key; b.style.setProperty('--c', k.col); b.setAttribute('aria-pressed', 'false');
    const orb = el('span', 'sky-globe'); orb.appendChild(svg([k.icon])); b.appendChild(orb); b.appendChild(el('span', '', k.label)); planets.appendChild(b);
  });
  if (window.OmegaLife) window.OmegaLife.advisorEnabled().then((on) => { advisorLive = on; privacyLine(); });
  const kinds = $('.sky-kinds');
  TELL.forEach((t) => {
    const b = btn('btn', null, () => tell(t)); b.dataset.t = t; b.hidden = true; b.setAttribute('aria-pressed', 'false');
    b.setAttribute('data-omega-task-id', 'mylife.sky.tell.' + t); kinds.appendChild(b);
  });
  const more = btn('sky-skip sky-more', null, () => more.setAttribute('aria-expanded', String(root.classList.toggle('more'))));
  more.setAttribute('aria-expanded', 'false'); kinds.appendChild(more);
  $('.sky-tell').addEventListener('submit', tellPerson);
  $('.sky-add').addEventListener('submit', add);
  $('.sky-film').addEventListener('click', film);
  const lists = document.getElementById('sky-lists');
  if (lists) {
    lists.addEventListener('toggle', () => { if (lists.open && root.dataset.stale) { location.hash = 'sky-lists'; location.reload(); } });
    /* Deep links such as /mylife.html#dy-section point inside the folded lists. */
    const t = location.hash && document.getElementById(location.hash.slice(1));
    if (t && lists.contains(t)) { lists.open = true; setTimeout(() => t.scrollIntoView(), 400); }
  }
}

function mount(target) {
  if (!target || root) return;
  build(target); relabel(); draw();
  /* data-ready tells the page tour that it is now known whether the first minute is on screen. */
  load().finally(() => { root.dataset.ready = '1'; });
  document.addEventListener('omega:lang', () => { relabel(); $('.sky-peek').hidden = true; closeAgree(); say(''); draw(); });
  /* A tab left open overnight shows the new day when it is looked at again. */
  document.addEventListener('visibilitychange', () => { if (!document.hidden && loadedDay && loadedDay !== dayStr(new Date())) { today = null; load(); } });
}
window.OmegaSky = { mount, notice, firstStep };
if (document.getElementById('sky')) mount(document.getElementById('sky'));
})();
