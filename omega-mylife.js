(function () {
'use strict';
/* My Life (life profile, phase 2): work, interests, concerns and needs. Private to the member by RLS; the page only reads and
   writes its own rows. Every write checks .error and an empty result before it reports success (Supabase resolves to
   {data,error}, it does not throw). The DOM is built with createElement/textContent only: member-written text is never parsed
   as HTML. Nothing here is sent to any AI. */
const $ = (id) => document.getElementById(id);
const SECTIONS = [
  { key: 'work', label: 'Work', hint: 'What you do, what you are building or looking for, skills you want to use or grow.' },
  { key: 'interest', label: 'Interests', hint: 'What you enjoy and want more of: topics, hobbies, things you want to learn.' },
  { key: 'concern', label: 'Concerns', hint: 'What is on your mind or weighing on you. One concern per entry, in your own words.' },
  { key: 'need', label: 'Needs', hint: 'What would help: support, time, skills, decisions you need to make.' }
];
const LABEL = {}; SECTIONS.forEach((s) => { LABEL[s.key] = s.label; });
const COLS = 'id,section,title,note,status,review_on,created_at';
let sb = null, rows = [], current = 'work';

function say(text, cls) { const m = $('ml-msg'); m.textContent = text || ''; m.className = 'ml-msg' + (cls ? ' ' + cls : ''); }
function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

async function client() {
  if (sb) return sb;
  if (!window.OmegaSB || typeof window.OmegaSB.get !== 'function') return null;
  sb = await window.OmegaSB.get();
  return sb && typeof sb.from === 'function' ? sb : null;
}

function renderTabs() {
  const box = $('ml-tabs');
  while (box.firstChild) box.removeChild(box.firstChild);
  SECTIONS.forEach((s) => {
    const n = rows.filter((r) => r.section === s.key && r.status === 'active').length;
    const b = el('button', 'ml-sec', s.label); b.type = 'button';
    b.setAttribute('aria-pressed', s.key === current ? 'true' : 'false');
    b.appendChild(el('small', '', String(n)));
    b.addEventListener('click', () => { current = s.key; say(''); render(); });
    box.appendChild(b);
  });
  const sec = SECTIONS.find((s) => s.key === current);
  $('ml-hint').textContent = sec ? sec.hint : '';
}

function render() {
  renderTabs();
  const list = $('ml-list');
  while (list.firstChild) list.removeChild(list.firstChild);
  const shown = rows.filter((r) => r.section === current);
  if (!shown.length) { list.appendChild(el('li', 'ml-empty', 'Nothing here yet.')); return; }
  shown.forEach((r) => {
    const li = el('li', 'ml-item ' + (r.status === 'active' ? '' : r.status));
    const top = el('div', 'ml-top');
    top.appendChild(el('span', 'ml-kind', LABEL[r.section] || r.section));
    top.appendChild(el('h2', 'ml-title', r.title));
    li.appendChild(top);
    const meta = (r.status === 'active' ? 'Open' : r.status.charAt(0).toUpperCase() + r.status.slice(1)) + (r.review_on ? ' \u00b7 look again ' + r.review_on : '');
    li.appendChild(el('div', 'ml-meta', meta));
    if (r.note) li.appendChild(el('p', 'ml-note', r.note));
    const btns = el('div', 'ml-btns');
    const add = (label, fn) => { const b = el('button', 'btn', label); b.type = 'button'; b.addEventListener('click', fn); btns.appendChild(b); };
    if (r.status === 'active') { add('Resolved', () => setStatus(r, 'resolved')); add('Drop', () => setStatus(r, 'dropped')); }
    else add('Reopen', () => setStatus(r, 'active'));
    add('Delete', () => remove(r));
    if (window.OmegaLife) window.OmegaLife.addShareButton(btns, 'items', r, say);
    li.appendChild(btns);
    list.appendChild(li);
  });
}

async function load() {
  const c = await client();
  if (!c) { say('Could not reach your account. Reload the page to try again.', 'err'); return; }
  const { data: sess } = await c.auth.getSession();
  if (!sess || !sess.session) { say('Sign in to see your entries.', 'err'); return; }
  const res = await c.from('member_profile_items').select(COLS).order('created_at', { ascending: false });
  if (res.error) { say('Could not load your list. Please try again.', 'err'); return; }
  rows = res.data || [];
  render();
}

async function setStatus(r, status) {
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  const res = await c.from('member_profile_items').update({ status, updated_at: new Date().toISOString() }).eq('id', r.id).select(COLS);
  if (res.error || !res.data || !res.data.length) return say('Could not save that change. It was not applied.', 'err');
  r.status = res.data[0].status; render();
  const copy = window.OmegaLife ? await window.OmegaLife.syncCopy('member_profile_items', r.id) : { ok: true };
  say(copy.ok ? 'Saved.' : 'Saved, but its copy in Personal Context could not be updated.', copy.ok ? 'ok' : 'err');
}

async function remove(r) {
  if (!confirm('Delete this entry and any copy of it in Personal Context?')) return;
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  /* The AI-readable copy goes first; if that cannot be done, the entry stays. */
  const copy = window.OmegaLife ? await window.OmegaLife.removeCopies('member_profile_items', r.id) : { ok: false };
  if (!copy.ok) return say('Could not remove its copy in Personal Context, so nothing was deleted.', 'err');
  const res = await c.from('member_profile_items').delete().eq('id', r.id).select('id');
  if (res.error || !res.data || !res.data.length) return say(copy.count ? 'Its copy in Personal Context was removed, but the entry is still saved.' : 'Could not delete it. It is still saved.', 'err');
  rows = rows.filter((x) => x.id !== r.id); render(); say('Deleted.', 'ok');
}

$('ml-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = $('ml-title').value.trim();
  if (!title) return say('Give it a title first.', 'err');
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  const note = $('ml-note').value.trim();
  const review = $('ml-review').value;
  $('ml-add').disabled = true;
  const res = await c.from('member_profile_items').insert({ section: current, title, note: note || null, review_on: review || null }).select(COLS);
  $('ml-add').disabled = false;
  if (res.error || !res.data || !res.data.length) return say('Could not save it. Nothing was added.', 'err');
  rows.unshift(res.data[0]); render();
  $('ml-title').value = ''; $('ml-note').value = ''; $('ml-review').value = ''; say('Added.', 'ok');
});

$('ml-export').addEventListener('click', async () => {
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  const res = await c.from('member_profile_items').select(COLS).order('created_at', { ascending: true });
  if (res.error) return say('Could not export. Please try again.', 'err');
  const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), my_life: res.data || [] }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'my-life.json';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  say('Exported ' + (res.data || []).length + ' item(s).', 'ok');
});

$('ml-erase').addEventListener('click', async () => {
  if (!confirm('Erase ALL your work, interests, concerns and needs? Their copies in Personal Context are deleted too. This cannot be undone.')) return;
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  const { data: sess } = await c.auth.getSession();
  if (!sess || !sess.session) return say('Sign in first.', 'err');
  const copies = window.OmegaLife ? await window.OmegaLife.removeCopies('member_profile_items', null) : { ok: false };
  if (!copies.ok) return say('Could not remove the copies in Personal Context, so nothing was erased.', 'err');
  const res = await c.from('member_profile_items').delete().eq('user_id', sess.session.user.id).select('id');
  if (res.error) return say(copies.count ? 'Copies in Personal Context were removed, but your entries were not erased.' : 'Could not erase. Nothing was removed.', 'err');
  rows = []; render(); say('Erased ' + (res.data || []).length + ' item(s).', 'ok');
});

load();
})();
