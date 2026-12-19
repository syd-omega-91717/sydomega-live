(function () {
'use strict';
/* My Life people (life profile, phase 5): the people in the member's life, kept to a FIRST NAME and a RELATIONSHIP LABEL, plus
   the member's own plan to stay in touch (last contact date, a cadence in days). Nothing else about the other person is stored
   or asked for: no surname, contact details or notes, by design. Private to the member by RLS. Every write checks .error and an
   empty result before it reports success (Supabase resolves to {data,error}, it does not throw). Updates match the loaded
   updated_at, so a stale second tab is refused instead of silently overwriting (Codex P1 on the daily check-in). DOM is
   createElement/textContent only. Nothing here is sent to any AI. */
const $ = (id) => document.getElementById(id);
const COLS = 'id,first_name,relationship,last_contact_on,keep_in_touch_days,created_at,updated_at';
const REL = { partner: 'Partner', parent: 'Parent', child: 'Child', sibling: 'Sibling', relative: 'Relative', friend: 'Friend', colleague: 'Colleague', mentor: 'Mentor', other: 'Other' };
let sb = null, rows = [];

function say(text, cls) { const m = $('pp-msg'); if (!m) return; m.textContent = text || ''; m.className = 'ml-msg' + (cls ? ' ' + cls : ''); }
function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
function todayStr() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function dayNum(s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) : null; }
const STALE = 'This entry was changed somewhere else since you opened it (another tab or device), so your change was not applied. Reload the page to see the newer version, then try again.';

async function client() {
  if (sb) return sb;
  if (!window.OmegaSB || typeof window.OmegaSB.get !== 'function') return null;
  sb = await window.OmegaSB.get();
  return sb && typeof sb.from === 'function' ? sb : null;
}

function dueText(r) {
  if (!r.keep_in_touch_days) return '';
  const last = dayNum(r.last_contact_on), today = dayNum(todayStr());
  if (last == null) return 'No contact logged yet';
  const left = r.keep_in_touch_days - (today - last);
  if (left < 0) return 'Overdue by ' + (-left) + (left === -1 ? ' day' : ' days');
  return left === 0 ? 'Due today' : 'Next in ' + left + (left === 1 ? ' day' : ' days');
}

function render() {
  const list = $('pp-list');
  while (list.firstChild) list.removeChild(list.firstChild);
  if (!rows.length) { list.appendChild(el('li', 'ml-empty', 'No one added yet.')); return; }
  rows.forEach((r) => {
    const li = el('li', 'ml-item');
    const top = el('div', 'ml-top');
    top.appendChild(el('span', 'ml-kind', REL[r.relationship] || r.relationship));
    top.appendChild(el('h2', 'ml-title', r.first_name));
    li.appendChild(top);
    const bits = [];
    if (r.last_contact_on) bits.push('Last contact ' + r.last_contact_on);
    if (r.keep_in_touch_days) bits.push('Every ' + r.keep_in_touch_days + ' days');
    const due = dueText(r); if (due) bits.push(due);
    if (bits.length) li.appendChild(el('div', 'ml-meta', bits.join(' \u00b7 ')));
    const btns = el('div', 'ml-btns');
    const mk = (label, fn) => { const b = el('button', 'btn', label); b.type = 'button'; b.addEventListener('click', fn); btns.appendChild(b); };
    mk('Talked today', () => change(r, { last_contact_on: todayStr() }, 'Logged today as last contact.'));
    mk('Delete', () => remove(r));
    li.appendChild(btns);
    list.appendChild(li);
  });
}

async function load() {
  const c = await client();
  if (!c) { say('Could not reach your account. Reload the page to try again.', 'err'); return; }
  const { data: sess } = await c.auth.getSession();
  if (!sess || !sess.session) { say('Sign in to see your people.', 'err'); return; }
  const res = await c.from('member_people').select(COLS).order('created_at', { ascending: false });
  if (res.error) { say('Could not load your list. Please try again.', 'err'); return; }
  rows = res.data || []; render();
}

async function change(r, patch, okText) {
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  const body = Object.assign({}, patch, { updated_at: new Date().toISOString() });
  const res = await c.from('member_people').update(body).eq('id', r.id).eq('updated_at', r.updated_at).select(COLS);
  if (res.error) return say('Could not save that change. It was not applied.', 'err');
  if (!res.data || !res.data.length) return say(STALE, 'err');
  Object.assign(r, res.data[0]); render(); say(okText, 'ok');
}

async function remove(r) {
  if (!confirm('Delete ' + r.first_name + ' from your list?')) return;
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  const res = await c.from('member_people').delete().eq('id', r.id).select('id');
  if (res.error || !res.data || !res.data.length) return say('Could not delete it. It is still saved.', 'err');
  rows = rows.filter((x) => x.id !== r.id); render(); say('Deleted.', 'ok');
}

$('pp-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('pp-name').value.trim();
  if (!name) return say('Enter a first name first.', 'err');
  const rel = $('pp-rel').value;
  if (!REL[rel]) return say('Pick how you know them.', 'err');
  const cad = parseInt($('pp-cadence').value, 10);
  const last = $('pp-last').value;
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  $('pp-add').disabled = true;
  const res = await c.from('member_people').insert({ first_name: name, relationship: rel, keep_in_touch_days: cad > 0 ? cad : null, last_contact_on: last || null }).select(COLS);
  $('pp-add').disabled = false;
  if (res.error || !res.data || !res.data.length) return say('Could not save it. Nothing was added.', 'err');
  rows.unshift(res.data[0]); render();
  $('pp-name').value = ''; $('pp-last').value = ''; $('pp-cadence').value = ''; say('Added.', 'ok');
});

$('pp-export').addEventListener('click', async () => {
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  const res = await c.from('member_people').select(COLS).order('created_at', { ascending: true });
  if (res.error) return say('Could not export. Please try again.', 'err');
  const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), people: res.data || [] }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'my-people.json';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  say('Exported ' + (res.data || []).length + ' person/people.', 'ok');
});

$('pp-erase').addEventListener('click', async () => {
  if (!confirm('Erase everyone from your list? This cannot be undone.')) return;
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  const { data: sess } = await c.auth.getSession();
  if (!sess || !sess.session) return say('Sign in first.', 'err');
  const res = await c.from('member_people').delete().eq('user_id', sess.session.user.id).select('id');
  if (res.error) return say('Could not erase. Nothing was removed.', 'err');
  rows = []; render(); say('Erased ' + (res.data || []).length + ' entry/entries.', 'ok');
});

load();
})();
