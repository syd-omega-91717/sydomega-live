(function () {
'use strict';
/* Life core: the ONE registry of everything the member keeps about their own life on this platform (goals, work/interests/
   concerns/needs, daily check-ins, people). Every section is declared once here: its table, the flag that gates writes, and
   whether it may ever reach an AI. Whole-file export, whole-file erase and the sharing note all read this list, so a new
   section is one entry, not a new copy of the same logic.
   AI access (docs/life-profile/ADVISOR_PLAN.md, option A): nothing in these four tables is read by any AI. The only AI-facing
   store is the existing personal context graph (omega_personal_context_items), read by the concierge function under account-
   and item-level consent. A member may COPY one goal or one entry there as a dated snapshot (share()). The copy is created
   with AI permission OFF: consent stays in the Personal Context control, whose database trigger enforces the account opt-in
   (and the separate sensitive-data opt-in for highly sensitive items). Re-copying changes the content, so it switches AI
   permission off again. Check-ins and people are never copyable. Every read/write checks .error and an empty result and
   reports per section; a partial failure is shown as partial, never as success. DOM is createElement/textContent only. */
const CTX = 'omega_personal_context_items';
const ITEM_KIND = { work: ['work_context', 'sensitive', 'Work'], interest: ['preference', 'sensitive', 'Interest'], concern: ['reflection', 'highly_sensitive', 'Concern'], need: ['other', 'highly_sensitive', 'Need'] };
function lines(arr) { return arr.filter(Boolean).join('\n').trim(); }
const SECTIONS = [
  { key: 'goals', label: 'Goals and dreams', table: 'member_goals', flag: 'life_profile_enabled', cols: 'id,kind,title,note,horizon,status,target_date,created_at', never_ai: false, reveals: 'your goals and dreams',
    share: (r) => ({ kind: 'goal', sensitivity: 'sensitive', content: lines([(r.kind === 'dream' ? 'Dream' : 'Goal') + (r.horizon ? ' (' + r.horizon + ')' : '') + '.', r.status && r.status !== 'active' ? 'Status: ' + r.status + '.' : '', r.target_date ? 'Target date: ' + r.target_date + '.' : '', r.note]) }) },
  { key: 'items', label: 'Work, interests, concerns and needs', table: 'member_profile_items', flag: 'life_profile_items_enabled', cols: 'id,section,title,note,status,review_on,created_at', never_ai: false, reveals: 'your work, interests and what worries you',
    share: (r) => { const m = ITEM_KIND[r.section]; if (!m) return null; return { kind: m[0], sensitivity: m[1], content: lines([m[2] + ' entry.', r.status && r.status !== 'active' ? 'Status: ' + r.status + '.' : '', r.review_on ? 'Look again on: ' + r.review_on + '.' : '', r.note]) }; } },
  { key: 'daily', label: 'Daily check-ins', table: 'member_daily_entries', flag: 'life_profile_daily_enabled', cols: 'id,entry_date,mood,energy,win,struggle,plan,created_at,updated_at', never_ai: false, reveals: 'your mood, energy and daily notes', share: null },
  { key: 'people', label: 'People in my life', table: 'member_people', flag: 'life_profile_people_enabled', cols: 'id,first_name,relationship,last_contact_on,keep_in_touch_days,created_at,updated_at', never_ai: true, reveals: 'first names and relationships of people close to you', share: null }
];
const $ = (id) => document.getElementById(id);
function say(t, c) { const m = $('lc-msg'); if (!m) return; m.textContent = t || ''; m.className = 'ml-msg' + (c ? ' ' + c : ''); }
function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
async function client() {
  if (!window.OmegaSB || typeof window.OmegaSB.get !== 'function') return null;
  const c = await window.OmegaSB.get();
  return c && typeof c.from === 'function' ? c : null;
}
function sec(key) { return SECTIONS.find((x) => x.key === key); }
/* Sections whose entries may be copied to Personal Context. Check-ins and people never are. */
function shareable(key) { const x = sec(key); return !!(x && x.share && !x.never_ai); }
const flagCache = {};
async function flagOn(key) {
  if (flagCache[key] !== undefined) return flagCache[key];
  const c = await client(); if (!c || typeof c.rpc !== 'function') return false;
  const r = await c.rpc('get_platform_flag', { p_key: key });
  return (flagCache[key] = !r.error && r.data === true);
}
const COPIED = 'Copied to Personal Context as a snapshot taken now. AI cannot see it: you decide that for this copy in Personal Context (Life page). Deleting the original entry deletes this copy too.';
const UPDATED = 'Updated your copy in Personal Context. Because its content changed, AI permission for that copy was switched off; turn it on again there if you want.';
const STALE_COPY = 'The copy in Personal Context was changed somewhere else, so it was not updated. Reload and try again.';

/* share(key, row) -> { ok, msg }. Creates or refreshes ONE snapshot of ONE of the member's own rows in their personal context
   graph, with AI permission off. Never throws; every database call is checked. */
async function share(key, row) {
  const x = sec(key);
  if (!shareable(key) || !row || !row.id) return { ok: false, msg: 'This cannot be copied to Personal Context.' };
  const spec = x.share(row);
  if (!spec) return { ok: false, msg: 'This cannot be copied to Personal Context.' };
  const c = await client(); if (!c) return { ok: false, msg: 'Could not reach your account.' };
  const { data: sess } = await c.auth.getSession();
  if (!sess || !sess.session) return { ok: false, msg: 'Sign in first.' };
  const uid = sess.session.user.id;
  const origin = { origin: 'my-life', table: x.table, row_id: row.id };
  const ex = await c.from(CTX).select('id,updated_at').eq('user_id', uid).contains('metadata', origin).limit(1);
  if (ex.error) return { ok: false, msg: 'Could not check for an earlier copy. Nothing was copied.' };
  const body = {
    title: String(row.title || x.label).slice(0, 160), context_kind: spec.kind, content: spec.content, sensitivity: spec.sensitivity,
    source_kind: 'user_authored', source_label: 'My Life snapshot', tags: ['my-life'],
    metadata: origin,
    ai_processing_allowed: false, ai_consent_at: null, review_status: 'confirmed', user_confirmed: true
  };
  body.metadata = Object.assign({ snapshot_at: new Date().toISOString(), platform_print: print(body) }, origin);
  const old = ex.data && ex.data[0];
  let res;
  if (old) res = await c.from(CTX).update(body).eq('id', old.id).eq('user_id', uid).eq('updated_at', old.updated_at).select('id');
  else res = await c.from(CTX).insert(Object.assign({ user_id: uid }, body)).select('id');
  if (res.error) return { ok: false, msg: 'Could not copy it. Nothing was changed.' };
  if (!res.data || !res.data.length) return { ok: false, msg: old ? STALE_COPY : 'Could not copy it. Nothing was changed.' };
  return { ok: true, msg: old ? UPDATED : COPIED };
}

/* removeCopies(table, rowId) -> { ok, count }. Deletes the Personal Context copies of one entry, or of every entry of
   that table when rowId is null. Pages call it BEFORE deleting the original, and keep the original if it fails, so an
   AI-readable copy never outlives what the member believes is gone. Hand-written notes carry no origin and are not matched.
   Not gated on a flag: erasure is always allowed. */
async function removeCopies(table, rowId) {
  const c = await client(); if (!c) return { ok: false, count: 0 };
  const { data: sess } = await c.auth.getSession();
  if (!sess || !sess.session) return { ok: false, count: 0 };
  const origin = { origin: 'my-life', table };
  if (rowId) origin.row_id = rowId;
  const res = await c.from(CTX).delete().eq('user_id', sess.session.user.id).contains('metadata', origin).select('id');
  return res.error ? { ok: false, count: 0 } : { ok: true, count: (res.data || []).length };
}

/* The advisor switch: "Let the advisor use this" on one goal or entry (docs/life-profile/UNIFY_PLAN.md step 3).
   Dormant behind ADVISOR_FLAG. Consent itself is enforced by the database trigger on the context table, not here.
   On = a copy of the entry exists and AI is allowed for it. A copy the member has edited in Personal Context is never
   overwritten or deleted by the switch: metadata.platform_print records every editable field the platform last wrote.
   All copies of an entry are acted on, because two tabs can each have made one. */
const ADVISOR_FLAG = 'life_advisor_switch_enabled';
const PREFS = 'omega_personal_context_preferences';
const COPY_COLS = 'id,title,context_kind,content,sensitivity,tags,metadata,ai_processing_allowed,updated_at';
function print(f) { return JSON.stringify([f.title, f.context_kind, f.content, f.sensitivity, f.tags || []]); }
const untouched = (copy) => !!copy.metadata && copy.metadata.platform_print === print(copy);
async function ctx() {
  const c = await client(); if (!c) return null;
  const { data: sess } = await c.auth.getSession();
  return sess && sess.session ? { c, uid: sess.session.user.id } : null;
}
/* { ok, copies } for one entry; ok false means "could not tell", never "no copy". */
async function findCopies(me, table, id) {
  const res = await me.c.from(CTX).select(COPY_COLS).eq('user_id', me.uid).contains('metadata', { origin: 'my-life', table, row_id: id });
  return res.error ? { ok: false } : { ok: true, copies: res.data || [] };
}
async function sourceRow(me, key, id) {
  const x = sec(key), res = await me.c.from(x.table).select(x.cols).eq('id', id).maybeSingle();
  if (res.error || !res.data) return null;
  const spec = x.share(res.data);
  return spec ? { x, row: res.data, spec, title: String(res.data.title || x.label).slice(0, 160) } : null;
}
/* The platform's new title and text for a copy it wrote, with the record that lets it recognise the copy later. */
function refreshed(src, copy) {
  const next = { title: src.title, content: src.spec.content };
  next.metadata = { origin: 'my-life', table: src.x.table, row_id: src.row.id, snapshot_at: new Date().toISOString(), platform_print: print(Object.assign({}, copy, next)) };
  return next;
}
async function updateCopy(me, copy, body) {
  const res = await me.c.from(CTX).update(body).eq('id', copy.id).eq('user_id', me.uid).eq('updated_at', copy.updated_at).select('id');
  return !res.error && !!(res.data && res.data.length);
}
/* A copy the platform wrote is deleted; one the member edited stays, with AI off. */
async function withdraw(me, copy) {
  if (!untouched(copy)) return (await updateCopy(me, copy, { ai_processing_allowed: false, ai_consent_at: null })) ? { ok: true, kept: true } : { ok: false };
  const res = await me.c.from(CTX).delete().eq('id', copy.id).eq('user_id', me.uid).select('id');
  return !res.error && res.data && res.data.length ? { ok: true, kept: false } : { ok: false };
}

async function advisorState(key, id) {
  const me = await ctx(); if (!me || !shareable(key)) return { ok: false };
  const f = await findCopies(me, sec(key).table, id);
  return f.ok ? { ok: true, on: f.copies.some((c) => c.ai_processing_allowed) } : { ok: false };
}

/* -> { ok: true, edited } or { ok: false, need: { ai, sensitive } } when the account has not agreed yet, or { ok: false }. */
async function advisorOn(key, id) {
  const me = await ctx(); if (!me || !shareable(key)) return { ok: false };
  const src = await sourceRow(me, key, id); if (!src) return { ok: false };
  const f = await findCopies(me, src.x.table, id); if (!f.ok) return { ok: false };
  const pref = await me.c.from(PREFS).select('ai_personalization_enabled,sensitive_data_processing_enabled').eq('user_id', me.uid).maybeSingle();
  if (pref.error) return { ok: false };
  /* An edited copy wins over a platform one: it holds the member's own words. */
  const copy = f.copies.find((c) => !untouched(c)) || f.copies[0] || null;
  const sensitivity = copy ? copy.sensitivity : src.spec.sensitivity;
  const need = {
    ai: !(pref.data && pref.data.ai_personalization_enabled === true),
    sensitive: sensitivity === 'highly_sensitive' && !(pref.data && pref.data.sensitive_data_processing_enabled === true)
  };
  if (need.ai || need.sensitive) return { ok: false, need };
  for (const other of f.copies) if (other !== copy && !(await withdraw(me, other)).ok) return { ok: false };
  const allow = { ai_processing_allowed: true, ai_consent_at: new Date().toISOString() };
  if (copy) {
    const edited = !untouched(copy);
    return (await updateCopy(me, copy, edited ? allow : Object.assign(refreshed(src, copy), allow))) ? { ok: true, edited } : { ok: false };
  }
  const fresh = { title: src.title, content: src.spec.content, context_kind: src.spec.kind, sensitivity, tags: ['my-life'] };
  const metadata = { origin: 'my-life', table: src.x.table, row_id: src.row.id, snapshot_at: new Date().toISOString(), platform_print: print(fresh) };
  const res = await me.c.from(CTX).insert(Object.assign({ user_id: me.uid, source_kind: 'user_authored', source_label: 'My Life snapshot',
    review_status: 'confirmed', user_confirmed: true, metadata }, fresh, allow)).select('id');
  return !res.error && res.data && res.data.length ? { ok: true, edited: false } : { ok: false };
}

/* Records the account agreement the member has just given on screen. Only ever switches things on. */
async function advisorConsent(need) {
  const me = await ctx(); if (!me) return { ok: false };
  const values = {};
  if (need.ai) values.ai_personalization_enabled = true;
  if (need.sensitive) values.sensitive_data_processing_enabled = true;
  const has = await me.c.from(PREFS).select('user_id').eq('user_id', me.uid).maybeSingle();
  if (has.error) return { ok: false };
  const res = await (has.data ? me.c.from(PREFS).update(values).eq('user_id', me.uid) : me.c.from(PREFS).insert(Object.assign({ user_id: me.uid }, values))).select('user_id');
  return { ok: !res.error && !!(res.data && res.data.length) };
}

async function advisorOff(key, id) {
  const me = await ctx(); if (!me || !shareable(key)) return { ok: false };
  const f = await findCopies(me, sec(key).table, id); if (!f.ok) return { ok: false };
  let kept = false, ok = true;
  for (const copy of f.copies) {
    const r = await withdraw(me, copy);
    ok = ok && r.ok; kept = kept || !!r.kept;
  }
  return ok ? { ok: true, kept } : { ok: false };
}

/* After an entry changes: bring a copy the platform wrote up to date, keeping the permission the member gave it. */
async function syncCopy(table, id) {
  const x = SECTIONS.find((s) => s.table === table && s.share), me = x && await ctx();
  if (!me) return { ok: false };
  const f = await findCopies(me, table, id); if (!f.ok) return { ok: false };
  const mine = f.copies.filter(untouched);
  if (!mine.length) return { ok: true };
  const src = await sourceRow(me, x.key, id); if (!src) return { ok: false };
  let ok = true;
  for (const copy of mine) ok = (await updateCopy(me, copy, refreshed(src, copy))) && ok;
  return { ok };
}

/* Adds the "Copy to Personal Context" button to a row's button group, only while the section's own flag is on (so a dormant
   section offers nothing). say(text, cls) is the page's own message line. */
async function addShareButton(btns, key, row, say) {
  if (!btns || !shareable(key) || !(await flagOn(sec(key).flag))) return;
  const b = el('button', 'btn', 'Copy to Personal Context'); b.type = 'button';
  b.addEventListener('click', async () => {
    b.disabled = true;
    const r = await share(key, row);
    b.disabled = false;
    if (typeof say === 'function') say(r.msg, r.ok ? 'ok' : 'err');
  });
  btns.appendChild(b);
}

/* What Personal Context holds, so "Export everything" includes it. */
const CONTEXT = [
  { key: 'items', label: 'Personal Context notes', table: CTX, cols: 'id,title,context_kind,content,sensitivity,source_kind,source_label,tags,metadata,ai_processing_allowed,ai_consent_at,review_status,user_confirmed,expires_at,created_at,updated_at' },
  { key: 'links', label: 'links between notes', table: 'omega_personal_context_links', cols: 'id,from_item_id,to_item_id,relation_kind,source_kind,user_confirmed,note,created_at' },
  { key: 'consent_history', label: 'consent history', table: 'omega_personal_context_consent_events', cols: 'id,consent_key,decision,policy_version,created_at' },
  { key: 'consent_settings', label: 'consent settings', table: 'omega_personal_context_preferences', cols: 'ai_personalization_enabled,web_research_enabled,proactive_alerts_enabled,sensitive_data_processing_enabled,consent_version,consent_updated_at,created_at' }
];
const PAGE = 500;
/* Every row, page by page: one unpaged read is silently cut at the server's row limit. Null on any error. */
async function readAll(c, table, cols) {
  let rows = [];
  for (;;) {
    let q = c.from(table).select(cols).order('created_at', { ascending: true });
    if (cols.startsWith('id,')) q = q.order('id', { ascending: true });
    const res = await q.range(rows.length, rows.length + PAGE - 1);
    if (res.error) return null;
    const page = res.data || [];
    rows = rows.concat(page);
    if (page.length < PAGE) return rows;
  }
}

async function exportAll() {
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  const out = { exported_at: new Date().toISOString(), sections: {}, personal_context: {} }, failed = [];
  for (const [list, into] of [[SECTIONS, out.sections], [CONTEXT, out.personal_context]]) {
    for (const s of list) {
      const rows = await readAll(c, s.table, s.cols);
      if (rows === null) failed.push(s.label); else into[s.key] = rows;
    }
  }
  if (failed.length) return say('Could not read: ' + failed.join(', ') + '. Nothing was exported, so you do not get an incomplete file by mistake.', 'err');
  const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'my-whole-life-file.json';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  say('Exported ' + SECTIONS.length + ' sections and your Personal Context (' + out.personal_context.items.length + ' notes).', 'ok');
}

async function eraseAll() {
  if (!confirm('Erase EVERYTHING you keep in My Life: goals, work and interests, check-ins and people, and any copies you made of them in Personal Context? This cannot be undone.')) return;
  const c = await client(); if (!c) return say('Could not reach your account.', 'err');
  const { data: sess } = await c.auth.getSession();
  if (!sess || !sess.session) return say('Sign in first.', 'err');
  const uid = sess.session.user.id, done = [], failed = [];
  for (const s of SECTIONS) {
    const res = await c.from(s.table).delete().eq('user_id', uid).select('id');
    if (res.error) failed.push(s.label); else done.push(s.label + ' (' + (res.data || []).length + ')');
  }
  const cp = await c.from(CTX).delete().eq('user_id', uid).contains('metadata', { origin: 'my-life' }).select('id');
  if (cp.error) failed.push('Copies in Personal Context'); else done.push('Copies in Personal Context (' + (cp.data || []).length + ')');
  if (failed.length) return say('Erased: ' + (done.join(', ') || 'nothing') + '. NOT erased: ' + failed.join(', ') + '. Reload and try again.', 'err');
  say('Everything erased: ' + done.join(', ') + '. Reload to see the empty pages.', 'ok');
}

function mount() {
  const host = $('lc-panel'); if (!host) return;
  const ul = $('lc-sections');
  SECTIONS.forEach((s) => {
    const li = el('li', 'ml-item');
    li.appendChild(el('span', '', s.label + ': '));
    li.appendChild(el('span', 'ml-empty', s.never_ai ? 'never sent to an AI' : s.share ? 'sent to an AI only for entries you allow' : 'not sent to any AI'));
    ul.appendChild(li);
  });
  $('lc-export').addEventListener('click', exportAll);
  $('lc-erase').addEventListener('click', eraseAll);
}
window.OmegaLife = { advisorEnabled: () => flagOn(ADVISOR_FLAG), advisorState: advisorState, advisorOn: advisorOn, advisorConsent: advisorConsent, advisorOff: advisorOff, syncCopy: syncCopy, removeCopies: removeCopies, sections: SECTIONS.map((s) => ({ key: s.key, label: s.label, table: s.table, flag: s.flag, never_ai: !!s.never_ai, copyable: !!(s.share && !s.never_ai) })), shareable: shareable, share: share, addShareButton: addShareButton };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
