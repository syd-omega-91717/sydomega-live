(function () {
'use strict';
/* Goals & Dreams (life profile, phase 1). Private to the member by RLS; the page only reads and writes its own rows.
   Every write checks .error before it reports success (Supabase resolves to {data,error}, it does not throw).
   The DOM is built with createElement/textContent only: member-written text is never parsed as HTML. */
const $ = (id) => document.getElementById(id);
const KIND = { goal: 'Goal', dream: 'Dream' };
const HORIZON = { week: 'This week', month: 'This month', year: 'This year', someday: 'Someday' };
const COLS = 'id,kind,title,note,horizon,status,target_date,created_at';
let sb = null, rows = [];

function say(text, cls) { const m = $('gd-msg'); m.textContent = text || ''; m.className = 'gd-msg' + (cls ? ' ' + cls : ''); }
function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

async function client() {
  if (sb) return sb;
  if (!window.OmegaSB || typeof window.OmegaSB.get !== 'function') return null;
  sb = await window.OmegaSB.get();
  return sb && typeof sb.from === 'function' ? sb : null;
}

function render() {
  const list = $('gd-list');
  while (list.firstChild) list.removeChild(list.firstChild);
  if (!rows.length) { const li = el('li', 'gd-empty', 'Nothing here yet. Add your first goal or dream above.'); list.appendChild(li); return; }
  rows.forEach((r) => {
    const li = el('li', 'gd-item ' + (r.status === 'active' ? '' : r.status));
    const top = el('div', 'gd-top');
    top.appendChild(el('span', 'gd-kind', KIND[r.kind] || r.kind));
    top.appendChild(el('h2', 'gd-title', r.title));
    li.appendChild(top);
    li.appendChild(el('div', 'gd-meta', (HORIZON[r.horizon] || r.horizon) + (r.status === 'active' ? '' : ' \u00b7 ' + r.status)));
    if (r.note) li.appendChild(el('p', 'gd-note', r.note));
    const btns = el('div', 'gd-btns');
    const add = (label, fn) => { const b = el('button', 'btn', label); b.type = 'button'; b.addEventListener('click', fn); btns.appendChild(b); };
    if (r.status === 'active') { add('Done', () => setStatus(r, 'done')); add('Drop', () => setStatus(r, 'dropped')); }
    else add('Reopen', () => setStatus(r, 'active'));
    add('Delete', () => remove(r));
    if (window.OmegaLife) window.OmegaLife.addShareButton(btns, 'goals', r, say);
    li.appendChild(btns);
    list.appendChild(li);
  });
}

async function load() {
  const c = await client();
  if (!c) { say('Could not reach your account. Reload the page to try again.', 'err'); return; }
  const { data: sess } = await c.auth.getSession();
  if (!sess || !sess.session) { say('Sign in to see your goals and dreams.', 'err'); return; }
  const res = await c.from('member_goals').select(COLS).order('created_at', { ascending: false });
  if (res.error) { say('Could not load your list. Please try again.', 'err'); return; }
  rows = res.data || [];
  render();
}

async function setStatus(r, status) {
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  const res = await c.from('member_goals').update({ status, updated_at: new Date().toISOString() }).eq('id', r.id).select(COLS);
  if (res.error || !res.data || !res.data.length) return say('Could not save that change. It was not applied.', 'err');
  r.status = res.data[0].status; render();
  const copy = window.OmegaLife ? await window.OmegaLife.syncCopy('member_goals', r.id) : { ok: true };
  say(copy.ok ? 'Saved.' : 'Saved, but its copy in Personal Context could not be updated.', copy.ok ? 'ok' : 'err');
}

async function remove(r) {
  if (!confirm('Delete this ' + (KIND[r.kind] || 'item').toLowerCase() + ' and any copy of it in Personal Context?')) return;
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  /* The AI-readable copy goes first; if that cannot be done, the entry stays. */
  const copy = window.OmegaLife ? await window.OmegaLife.removeCopies('member_goals', r.id) : { ok: false };
  if (!copy.ok) return say('Could not remove its copy in Personal Context, so nothing was deleted.', 'err');
  const res = await c.from('member_goals').delete().eq('id', r.id).select('id');
  if (res.error || !res.data || !res.data.length) return say(copy.count ? 'Its copy in Personal Context was removed, but the entry is still saved.' : 'Could not delete it. It is still saved.', 'err');
  rows = rows.filter((x) => x.id !== r.id); render(); say('Deleted.', 'ok');
}

$('gd-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = $('gd-title').value.trim();
  if (!title) return say('Give it a title first.', 'err');
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  const note = $('gd-note').value.trim();
  $('gd-add').disabled = true;
  const res = await c.from('member_goals').insert({ kind: $('gd-kind').value, title, note: note || null, horizon: $('gd-horizon').value }).select(COLS);
  $('gd-add').disabled = false;
  if (res.error || !res.data || !res.data.length) return say('Could not save it. Nothing was added.', 'err');
  rows.unshift(res.data[0]); render();
  $('gd-title').value = ''; $('gd-note').value = ''; say('Added.', 'ok');
});

$('gd-export').addEventListener('click', async () => {
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  const res = await c.from('member_goals').select(COLS).order('created_at', { ascending: true });
  if (res.error) return say('Could not export. Please try again.', 'err');
  const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), goals_and_dreams: res.data || [] }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'my-goals-and-dreams.json';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  say('Exported ' + (res.data || []).length + ' item(s).', 'ok');
});

$('gd-erase').addEventListener('click', async () => {
  if (!confirm('Erase ALL your goals and dreams? Their copies in Personal Context are deleted too. This cannot be undone.')) return;
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  const { data: sess } = await c.auth.getSession();
  if (!sess || !sess.session) return say('Sign in first.', 'err');
  const copies = window.OmegaLife ? await window.OmegaLife.removeCopies('member_goals', null) : { ok: false };
  if (!copies.ok) return say('Could not remove the copies in Personal Context, so nothing was erased.', 'err');
  const res = await c.from('member_goals').delete().eq('user_id', sess.session.user.id).select('id');
  if (res.error) return say(copies.count ? 'Copies in Personal Context were removed, but your entries were not erased.' : 'Could not erase. Nothing was removed.', 'err');
  rows = []; render(); say('Erased ' + (res.data || []).length + ' item(s).', 'ok');
});

load();
})();
