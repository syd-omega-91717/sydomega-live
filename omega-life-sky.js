(function () {
'use strict';
/* My Life SKY: the tap-first view of the member's own life entries. Every saved goal, dream, work, interest, concern and
   need is a star; mood and energy are one tap; adding is one line. Same tables, RLS and write rules as the list views below
   it (omega-mylife*.js, omega-dreams.js): every write checks .error AND an empty result before it shows success. The DOM is
   built with createElement/textContent only. Nothing here is sent to any AI. Only real rows are drawn: an empty sky is empty. */
const root = document.getElementById('sky');
if (!root) return;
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
const RADII = [20, 32, 44];
let sb = null, stars = [], today = null, open = null, adding = null;

const $ = (s) => root.querySelector(s);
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
  if (!c) return say('Could not reach your account. Reload to try again.', true);
  const { data: sess } = await c.auth.getSession();
  if (!sess || !sess.session) return say('Sign in to see your sky.', true);
  const [g, i, d] = await Promise.all([
    c.from('member_goals').select('id,kind,title,note,status,created_at').order('created_at', { ascending: true }),
    c.from('member_profile_items').select('id,section,title,note,status,created_at').order('created_at', { ascending: true }),
    c.from('member_daily_entries').select('id,entry_date,mood,energy,updated_at').eq('entry_date', dayStr(new Date()))
  ]);
  if (g.error || i.error || d.error) say('Part of your sky could not be loaded. Reload to try again.', true);
  stars = (g.data || []).map((r) => star('member_goals', r.kind, r))
    .concat((i.data || []).map((r) => star('member_profile_items', r.section, r)))
    .filter((s) => KINDS[s.kind] && s.status !== 'dropped');
  today = (d.data || [])[0] || null;
  draw();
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
    b.setAttribute('aria-label', k.label + ': ' + s.title);
    b.title = s.title;
    b.appendChild(svg([k.icon]));
    field.appendChild(b);
  });
  $('.sky-empty').hidden = stars.length > 0;
  drawSun(); drawQuest();
}

function drawSun() {
  const sun = $('.sky-sun'); clear(sun);
  const m = today && today.mood;
  sun.dataset.mood = m || 0;
  sun.appendChild(face(m ? MOODS[m - 1][1] : 'M8 15h8', 'sky-face'));
  sun.appendChild(el('span', '', m ? MOODS[m - 1][0] : 'Today'));
  root.querySelectorAll('.sky-orb').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.v) === m)));
  root.querySelectorAll('.sky-bolt').forEach((b) => {
    b.classList.toggle('lit', !!(today && today.energy >= Number(b.dataset.v)));
    b.setAttribute('aria-pressed', String(!!today && today.energy === Number(b.dataset.v)));
  });
}

function show(s) {
  open = s; looked(true); drawQuest();
  const card = $('.sky-peek'); clear(card); card.hidden = false; card.style.setProperty('--c', KINDS[s.kind].col);
  const x = btn('sky-x', '\u00d7', () => { card.hidden = true; open = null; }); x.setAttribute('aria-label', 'Close');
  card.appendChild(x);
  card.appendChild(el('small', '', KINDS[s.kind].label + (s.status === 'active' ? '' : ' \u00b7 done')));
  card.appendChild(el('strong', '', s.title));
  if (s.note) card.appendChild(el('p', '', s.note));
  const row = el('div', 'sky-row');
  const doneWord = s.table === 'member_goals' ? 'done' : 'resolved';
  row.appendChild(btn('btn btn-fill', s.status === 'active' ? 'Done' : 'Reopen', () => setStatus(s, s.status === 'active' ? doneWord : 'active')));
  row.appendChild(btn('btn', 'Delete', () => remove(s)));
  card.appendChild(row);
  x.focus();
}

async function setStatus(s, status) {
  const c = await client(); if (!c) return say('Could not reach your account.', true);
  const res = await c.from(s.table).update({ status, updated_at: new Date().toISOString() }).eq('id', s.id).select('id,status');
  if (res.error || !res.data || !res.data.length) return say('Could not change it. It is as it was.', true);
  s.status = status; stale(); draw(); show(s); say(status === 'active' ? 'Reopened.' : 'Done. Nice.');
  if (status !== 'active') burst(s);
}

async function remove(s) {
  if (!confirm('Delete "' + s.title + '"? This cannot be undone.')) return;
  const c = await client(); if (!c) return say('Could not reach your account.', true);
  const res = await c.from(s.table).delete().eq('id', s.id).select('id');
  if (res.error || !res.data || !res.data.length) return say('Could not delete it. It is still saved.', true);
  stars = stars.filter((x) => x.id !== s.id); $('.sky-peek').hidden = true; stale(); draw(); say('Deleted.');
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

/* ---- one tap: mood and energy ---- */
async function check(field, value) {
  const c = await client(); if (!c) return say('Could not reach your account.', true);
  const patch = {}; patch[field] = value;
  let res;
  if (today) res = await c.from('member_daily_entries').update(Object.assign({ updated_at: new Date().toISOString() }, patch)).eq('id', today.id).eq('updated_at', today.updated_at).select('id,entry_date,mood,energy,updated_at');
  else res = await c.from('member_daily_entries').insert(Object.assign({ entry_date: dayStr(new Date()) }, patch)).select('id,entry_date,mood,energy,updated_at');
  if (res.error || !res.data || !res.data.length) return say('Not saved. Reload the page and tap again.', true);
  today = res.data[0]; stale(); drawSun(); drawQuest(); say('Saved.');
}

/* ---- one line: a new star ---- */
function ask(kind) {
  adding = kind;
  const f = $('.sky-add'); f.hidden = false; f.style.setProperty('--c', KINDS[kind].col);
  const input = f.querySelector('input'); input.placeholder = KINDS[kind].ask; input.setAttribute('aria-label', KINDS[kind].ask);
  root.querySelectorAll('.sky-planet').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === kind)));
  input.focus();
}

async function add(e) {
  e.preventDefault();
  const f = $('.sky-add'), input = f.querySelector('input'), send = f.querySelector('button');
  const title = input.value.trim(), kind = adding;
  if (!title || !kind) return;
  const c = await client(); if (!c) return say('Could not reach your account.', true);
  const goal = kind === 'goal' || kind === 'dream';
  const table = goal ? 'member_goals' : 'member_profile_items';
  send.disabled = true;
  const res = await c.from(table).insert(goal ? { kind, title, horizon: 'someday' } : { section: kind, title })
    .select(goal ? 'id,kind,title,note,status,created_at' : 'id,section,title,note,status,created_at');
  send.disabled = false;
  if (res.error || !res.data || !res.data.length) return say('Could not save it. Your words are still here.', true);
  const s = star(table, kind, res.data[0]);
  stars.push(s); input.value = ''; stale(); draw(s.id); burst(s); say(KINDS[kind].label + ' added to your sky.');
}

/* ---- daily quest: three lights, then a film ---- */
function drawQuest() {
  const now = dayStr(new Date());
  const lit = [!!(today && today.mood), stars.some((s) => dayStr(new Date(s.made)) === now), looked()];
  root.querySelectorAll('.sky-light').forEach((n, i) => { n.classList.toggle('lit', lit[i]); n.setAttribute('aria-label', n.dataset.t + (lit[i] ? ': done' : ': not yet')); });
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

function build() {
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

build(); draw(); load();
})();
