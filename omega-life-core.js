(function () {
'use strict';
/* Life core: the ONE registry of everything the member keeps about their own life on this platform (goals, work/interests/
   concerns/needs, daily check-ins, people). Every section is declared once here: its table, the flag that gates writes, whether
   it may ever be sent to an AI, and what that would reveal. Whole-file export, whole-file erase and the AI-scope note all read
   this list, so a new section is one entry, not a new copy of the same logic. Nothing here is sent anywhere: the advisor does
   not exist yet, so aiScope() is empty and the panel says so. Every delete/read checks .error and reports per section; a
   partial failure is shown as partial, never as success. DOM is createElement/textContent only. */
const SECTIONS = [
  { key: 'goals', label: 'Goals and dreams', table: 'member_goals', flag: 'life_profile_enabled', cols: 'id,kind,title,note,horizon,status,target_date,created_at', ai: false, reveals: 'your goals and dreams' },
  { key: 'items', label: 'Work, interests, concerns and needs', table: 'member_profile_items', flag: 'life_profile_items_enabled', cols: 'id,section,title,note,status,review_on,created_at', ai: false, reveals: 'your work, interests and what worries you' },
  { key: 'daily', label: 'Daily check-ins', table: 'member_daily_entries', flag: 'life_profile_daily_enabled', cols: 'id,entry_date,mood,energy,win,struggle,plan,created_at,updated_at', ai: false, reveals: 'your mood, energy and daily notes' },
  { key: 'people', label: 'People in my life', table: 'member_people', flag: 'life_profile_people_enabled', cols: 'id,first_name,relationship,last_contact_on,keep_in_touch_days,created_at,updated_at', ai: false, never_ai: true, reveals: 'first names and relationships of people close to you' }
];
const $ = (id) => document.getElementById(id);
function say(t, c) { const m = $('lc-msg'); if (!m) return; m.textContent = t || ''; m.className = 'ml-msg' + (c ? ' ' + c : ''); }
function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
async function client() {
  if (!window.OmegaSB || typeof window.OmegaSB.get !== 'function') return null;
  const c = await window.OmegaSB.get();
  return c && typeof c.from === 'function' ? c : null;
}
/* Sections the member has switched on for the AI advisor. None yet: the advisor is not built, so nothing is ever sent. */
function aiScope() { return SECTIONS.filter((s) => s.ai === true && !s.never_ai); }

async function exportAll() {
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  const out = { exported_at: new Date().toISOString(), sections: {} }, failed = [];
  for (const s of SECTIONS) {
    const res = await c.from(s.table).select(s.cols).order('created_at', { ascending: true });
    if (res.error) { failed.push(s.label); continue; }
    out.sections[s.key] = res.data || [];
  }
  if (failed.length) return say('Could not read: ' + failed.join(', ') + '. Nothing was exported, so you do not get an incomplete file by mistake.', 'err');
  const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'my-whole-life-file.json';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  say('Exported ' + SECTIONS.length + ' sections.', 'ok');
}

async function eraseAll() {
  if (!confirm('Erase EVERYTHING you keep in My Life: goals, work and interests, check-ins and people? This cannot be undone.')) return;
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  const { data: sess } = await c.auth.getSession();
  if (!sess || !sess.session) return say('Sign in first.', 'err');
  const uid = sess.session.user.id, done = [], failed = [];
  for (const s of SECTIONS) {
    const res = await c.from(s.table).delete().eq('user_id', uid).select('id');
    if (res.error) failed.push(s.label); else done.push(s.label + ' (' + (res.data || []).length + ')');
  }
  if (failed.length) return say('Erased: ' + (done.join(', ') || 'nothing') + '. NOT erased: ' + failed.join(', ') + '. Reload and try again.', 'err');
  say('Everything erased: ' + done.join(', ') + '. Reload to see the empty pages.', 'ok');
}

function mount() {
  const host = $('lc-panel'); if (!host) return;
  const ul = $('lc-sections');
  SECTIONS.forEach((s) => {
    const li = el('li', 'ml-item');
    li.appendChild(el('span', '', s.label + ': '));
    li.appendChild(el('span', 'ml-empty', s.never_ai ? 'never sent to an AI' : 'not sent to any AI'));
    ul.appendChild(li);
  });
  $('lc-export').addEventListener('click', exportAll);
  $('lc-erase').addEventListener('click', eraseAll);
}
window.OmegaLife = { sections: SECTIONS.map((s) => ({ key: s.key, label: s.label, table: s.table, flag: s.flag, never_ai: !!s.never_ai })), aiScope: () => aiScope().map((s) => s.key) };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
