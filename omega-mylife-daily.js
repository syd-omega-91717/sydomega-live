(function () {
'use strict';
/* My Life daily check-in (life profile, phase 4): one private entry per day (optional mood and energy 1-5, a win, a struggle,
   a plan). Private to the member by RLS. Mood and energy are self-ratings, not health data. Every write checks .error and an
   empty result before it reports success (Supabase resolves to {data,error}, it does not throw). A day is saved by reading
   that day first, then inserting or updating by id. A second tab inserting the same day collides on the unique index. A second
   tab UPDATING a day it loaded earlier is caught by matching the loaded updated_at in the update predicate: if another tab (or
   device) changed the row since, zero rows match and the save is refused with the member's text left in the form, never a silent
   overwrite. DOM is createElement/textContent only. Nothing here is sent to any AI. */
const $ = (id) => document.getElementById(id);
const COLS = 'id,entry_date,mood,energy,win,struggle,plan,created_at,updated_at';
let sb = null, rows = [];

function say(text, cls) { const m = $('dy-msg'); if (!m) return; m.textContent = text || ''; m.className = 'ml-msg' + (cls ? ' ' + cls : ''); }
function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
function todayStr() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function numOrNull(v) { const n = parseInt(v, 10); return n >= 1 && n <= 5 ? n : null; }

async function client() {
  if (sb) return sb;
  if (!window.OmegaSB || typeof window.OmegaSB.get !== 'function') return null;
  sb = await window.OmegaSB.get();
  return sb && typeof sb.from === 'function' ? sb : null;
}

function fillForm(date) {
  const r = rows.find((x) => x.entry_date === date);
  $('dy-mood').value = r && r.mood ? String(r.mood) : '';
  $('dy-energy').value = r && r.energy ? String(r.energy) : '';
  $('dy-win').value = r && r.win ? r.win : '';
  $('dy-struggle').value = r && r.struggle ? r.struggle : '';
  $('dy-plan').value = r && r.plan ? r.plan : '';
  $('dy-save').textContent = r ? 'Update this day' : 'Save this day';
}

function render() {
  const list = $('dy-list');
  while (list.firstChild) list.removeChild(list.firstChild);
  if (!rows.length) { list.appendChild(el('li', 'ml-empty', 'No check-ins yet.')); return; }
  rows.slice(0, 14).forEach((r) => {
    const li = el('li', 'ml-item');
    const top = el('div', 'ml-top');
    top.appendChild(el('h2', 'ml-title', r.entry_date));
    li.appendChild(top);
    const bits = [];
    if (r.mood) bits.push('Mood ' + r.mood + '/5');
    if (r.energy) bits.push('Energy ' + r.energy + '/5');
    if (bits.length) li.appendChild(el('div', 'ml-meta', bits.join(' \u00b7 ')));
    [['Win', r.win], ['Struggle', r.struggle], ['Plan', r.plan]].forEach((p) => {
      if (p[1]) li.appendChild(el('p', 'ml-note', p[0] + ': ' + p[1]));
    });
    const btns = el('div', 'ml-btns');
    const edit = el('button', 'btn', 'Edit'); edit.type = 'button';
    edit.addEventListener('click', () => { $('dy-date').value = r.entry_date; fillForm(r.entry_date); say(''); });
    const del = el('button', 'btn', 'Delete'); del.type = 'button';
    del.addEventListener('click', () => remove(r));
    btns.appendChild(edit); btns.appendChild(del); li.appendChild(btns);
    list.appendChild(li);
  });
}

async function load() {
  const c = await client();
  if (!c) { say('Could not reach your account. Reload the page to try again.', 'err'); return; }
  const { data: sess } = await c.auth.getSession();
  if (!sess || !sess.session) { say('Sign in to see your check-ins.', 'err'); return; }
  const res = await c.from('member_daily_entries').select(COLS).order('entry_date', { ascending: false });
  if (res.error) { say('Could not load your check-ins. Please try again.', 'err'); return; }
  rows = res.data || [];
  fillForm($('dy-date').value); render();
}

async function remove(r) {
  if (!confirm('Delete the check-in for ' + r.entry_date + '?')) return;
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  const res = await c.from('member_daily_entries').delete().eq('id', r.id).select('id');
  if (res.error || !res.data || !res.data.length) return say('Could not delete it. It is still saved.', 'err');
  rows = rows.filter((x) => x.id !== r.id); fillForm($('dy-date').value); render(); say('Deleted.', 'ok');
}

$('dy-date').addEventListener('change', () => { say(''); fillForm($('dy-date').value); });

$('dy-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const date = $('dy-date').value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return say('Pick a date first.', 'err');
  const body = {
    mood: numOrNull($('dy-mood').value), energy: numOrNull($('dy-energy').value),
    win: $('dy-win').value.trim() || null, struggle: $('dy-struggle').value.trim() || null, plan: $('dy-plan').value.trim() || null
  };
  if (body.mood == null && body.energy == null && !body.win && !body.struggle && !body.plan) return say('Fill in at least one thing first.', 'err');
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  $('dy-save').disabled = true;
  const existing = rows.find((x) => x.entry_date === date);
  const patch = Object.assign({}, body, { updated_at: new Date().toISOString() });
  let res;
  if (existing) res = await c.from('member_daily_entries').update(patch).eq('id', existing.id).eq('updated_at', existing.updated_at).select(COLS);
  else res = await c.from('member_daily_entries').insert(Object.assign({ entry_date: date }, body)).select(COLS);
  if (res.error) { $('dy-save').disabled = false; return say('Could not save it. Nothing was changed. If you have this page open in another tab, reload it.', 'err'); }
  $('dy-save').disabled = false;
  if (!res.data || !res.data.length) return say(existing
    ? 'This day was changed somewhere else since you opened it (another tab or device), so your save was not applied. Your text is still in the form. Reload the page to see the newer version, then add your changes again.'
    : 'Could not save it. Nothing was changed.', 'err');
  const saved = res.data[0];
  rows = rows.filter((x) => x.entry_date !== saved.entry_date); rows.push(saved);
  rows.sort((a, b) => (a.entry_date < b.entry_date ? 1 : -1));
  fillForm(date); render(); say('Saved.', 'ok');
});

$('dy-export').addEventListener('click', async () => {
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  const res = await c.from('member_daily_entries').select(COLS).order('entry_date', { ascending: true });
  if (res.error) return say('Could not export. Please try again.', 'err');
  const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), daily_checkins: res.data || [] }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'my-daily-checkins.json';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  say('Exported ' + (res.data || []).length + ' check-in(s).', 'ok');
});

$('dy-erase').addEventListener('click', async () => {
  if (!confirm('Erase ALL your daily check-ins? This cannot be undone.')) return;
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  const { data: sess } = await c.auth.getSession();
  if (!sess || !sess.session) return say('Sign in first.', 'err');
  const res = await c.from('member_daily_entries').delete().eq('user_id', sess.session.user.id).select('id');
  if (res.error) return say('Could not erase. Nothing was removed.', 'err');
  rows = []; fillForm($('dy-date').value); render(); say('Erased ' + (res.data || []).length + ' check-in(s).', 'ok');
});

$('dy-date').value = todayStr();
load();
})();
