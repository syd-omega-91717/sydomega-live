/* ==========================================================================
   Ω SYD OMEGA 91717 — omega-life-sync.js  (mood, sleep, water, nutrition, life)

   The mood, sleep and water trackers keep their own list in this browser. This
   sends each NEW entry, and each deletion the member makes, to public.life_entries
   as well. It never sends older entries by itself: a shared browser can hold
   another person's history, so that stays the Import button on the Life hub.

   OWNERSHIP. row() is the one mapping from a tracker entry to a table row, used
   here and by the import in omega-life-log.js; client_ref makes the two agree,
   so an entry is never counted twice.

   WRITES resolve to {data,error} and do not throw (CLAUDE.md 8.1 class 1). The
   page says "saved to your account" only when error is null. Own rows only (RLS).
   Dormant unless platform_settings.life_core_enabled is a confirmed true.
   ========================================================================== */
(function (root) {
  'use strict';

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayOf(v) {
    if (v == null) return null;
    if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
    var d = new Date(typeof v === 'number' ? v : String(v));
    return isNaN(d.getTime()) ? null : d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function num(v) { var n = +v; return isFinite(n) ? n : null; }

  var MAP = {
    mood: function (e) { return { ref: e.id || e.ts, day: dayOf(e.ts), value: num(e.valence), note: e.note, data: { state: e.state || null, energy: num(e.energy), stress: num(e.stress) } }; },
    sleep: function (e) { return { ref: e.id || e.date, day: dayOf(e.date), value: num(e.hours), data: { quality: e.quality == null ? null : e.quality } }; },
    water: function (e) { return { ref: e.id || e.ts, day: dayOf(e.ts), value: num(e.ml) }; }
  };
  function ref(kind, id) { return (kind + ':' + id).slice(0, 120); }

  /* A tracker entry as table columns (without user_id and source), or null when it cannot be stored. */
  function row(kind, e) {
    if (!MAP[kind] || !e || typeof e !== 'object') return null;
    var m = MAP[kind](e);
    if (!m.day || m.ref == null || m.value == null) return null;
    var r = { kind: kind, day: m.day, value: m.value, client_ref: ref(kind, m.ref), data: m.data || {} };
    if (m.note) r.note = String(m.note).slice(0, 2000);
    return r;
  }

  if (typeof module === 'object' && module.exports) module.exports = { row: row };
  if (!root || !root.document || root.OmegaLifeSync) return;

  function say(text, failed) {
    var el = root.document.querySelector('[data-life-sync-status]');
    if (!el) return;
    el.textContent = text;
    el.style.color = failed ? 'var(--crim,#e06060)' : '';
  }

  /* {sb, uid} when the account can take writes, otherwise {why}. */
  async function account() {
    try {
      var sb = root.OmegaSB && root.OmegaSB.get ? await root.OmegaSB.get() : root.__omegaSb;
      if (!sb) return { why: 'the database did not load' };
      var s = (await sb.auth.getSession()).data.session;
      if (!s || !s.user) return { why: 'not signed in' };
      var f = await sb.rpc('get_platform_flag', { p_key: 'life_core_enabled' });
      if (f.error || f.data !== true) return { why: 'account logging is not switched on' };
      return { sb: sb, uid: s.user.id };
    } catch (e) { return { why: 'no connection' }; }
  }

  /* One write at a time, so a quick delete cannot overtake the save it undoes. */
  var chain = Promise.resolve();
  function queue(job) {
    chain = chain.then(job).catch(function () { say('SAVED IN THIS BROWSER ONLY · no connection', true); });
    return chain;
  }
  function changed() { root.document.dispatchEvent(new CustomEvent('omega:life-saved')); }

  function save(kind, entry) {
    var r = row(kind, entry);
    if (!r) return chain;
    return queue(async function () {
      say('SAVING TO YOUR ACCOUNT…');
      var a = await account();
      if (a.why) { say('SAVED IN THIS BROWSER ONLY · ' + a.why, true); return; }
      r.user_id = a.uid; r.source = 'life';
      var res = await a.sb.from('life_entries').upsert([r], { onConflict: 'user_id,kind,client_ref', ignoreDuplicates: true }).select('id');
      if (res.error) { say('SAVED IN THIS BROWSER ONLY · ' + (res.error.code || res.error.message), true); return; }
      say('SAVED TO YOUR ACCOUNT');
      changed();
    });
  }

  function remove(kind, id) {
    return queue(async function () {
      var a = await account();
      if (a.why) { say('REMOVED FROM THIS BROWSER ONLY · ' + a.why, true); return; }
      var res = await a.sb.from('life_entries').delete().eq('user_id', a.uid).eq('kind', kind).eq('client_ref', ref(kind, id)).select('id');
      if (res.error) { say('NOT REMOVED FROM YOUR ACCOUNT · ' + (res.error.code || res.error.message), true); return; }
      /* No row means the entry never reached the account: nothing to report as removed there. */
      say(res.data && res.data.length ? 'REMOVED FROM YOUR ACCOUNT' : 'REMOVED');
      if (res.data && res.data.length) changed();
    });
  }

  root.OmegaLifeSync = { row: row, save: save, remove: remove };
})(typeof window === 'object' ? window : null);
