/* ============================================================================
   Ω ASK -- the member's own life file, inside the one search box (Ctrl+K)

   docs/life-profile/ONE_BODY_VISION.md, spine 3: "one box over the member's own file and the
   platform". The box already existed (omega-search.js: pages, tracks, elements, canon), so this is
   not a fourth search UI. It is one PROVIDER for that box: while the overlay is open and the query
   has 2+ characters, matching rows of the member's OWN life sections appear above the page results.

   What it is, deliberately:
     - Search, not AI. Nothing here is sent anywhere. The rows are read with the member's own
       session (RLS is the boundary), filtered in the browser, shown, and forgotten.
     - Fail closed per section. A section's rows are read only if its own platform flag reads a
       confirmed true (OmegaFlags.get); a dormant section offers nothing, same as its page.
     - Private by construction. Results are never added to omega-search.js's INDEX (shared, fuzzy
       indexed, counted), never written to localStorage/sessionStorage, and the in-memory copy
       expires after 20 s. Only a title and a section label are shown; note text is searched but
       never displayed, so shoulder-surfing a search reveals no more than the page's own list.
     - Honest about partial results. A section that could not be read, or that has more rows than
       the 300 newest searched, is named in a note instead of silently looking empty (§8.1 class 1).
     - No query text reaches the database. All matching happens client-side on the fetched rows, so
       there is no PostgREST filter string to inject into.
   The section list mirrors omega-life-core.js (same tables, flags, columns); that file is only loaded
   on My Life, this one is loaded everywhere, so the few lines are repeated here on purpose.
   ============================================================================ */
(function () {
  'use strict';
  if (window.__omegaAsk) return;
  window.__omegaAsk = 1;

  var TTL = 20000, LIMIT = 300, COLOR = '#E58BB6';
  var ITEM_LABEL = { work: 'Work', interest: 'Interests', concern: 'Concerns', need: 'Needs' };
  var SECTIONS = [
    { label: 'Goals and dreams', table: 'member_goals', flag: 'life_profile_enabled', cols: 'title,note,kind,horizon,status,created_at', href: '/dreams.html',
      title: function (r) { return r.title; }, tag: function () { return 'Goals and dreams'; },
      head: function (r) { return [r.title, r.kind, r.horizon]; }, body: function (r) { return [r.note]; } },
    { label: 'Work, interests, concerns and needs', table: 'member_profile_items', flag: 'life_profile_items_enabled', cols: 'section,title,note,status,created_at', href: '/mylife.html',
      title: function (r) { return r.title; }, tag: function (r) { return 'My Life \u00B7 ' + (ITEM_LABEL[r.section] || 'Entry'); },
      head: function (r) { return [r.title, r.section]; }, body: function (r) { return [r.note]; } },
    { label: 'Daily check-ins', table: 'member_daily_entries', flag: 'life_profile_daily_enabled', cols: 'entry_date,win,struggle,plan,created_at', href: '/mylife.html',
      title: function (r) { return 'Check-in ' + r.entry_date; }, tag: function () { return 'My Life \u00B7 Check-ins'; },
      head: function (r) { return [r.entry_date]; }, body: function (r) { return [r.win, r.struggle, r.plan]; } },
    { label: 'People in my life', table: 'member_people', flag: 'life_profile_people_enabled', cols: 'first_name,relationship,created_at', href: '/mylife.html',
      title: function (r) { return r.first_name; }, tag: function () { return 'My Life \u00B7 People'; },
      head: function (r) { return [r.first_name, r.relationship]; }, body: function () { return []; } }
  ];

  var cache = null, cacheAt = 0, inflight = null;

  function client() {
    if (!window.OmegaSB || typeof window.OmegaSB.get !== 'function') return Promise.resolve(null);
    return Promise.resolve(window.OmegaSB.get()).then(function (c) { return c && typeof c.from === 'function' && c.auth ? c : null; }, function () { return null; });
  }
  function flagOn(key) {
    if (!window.OmegaFlags || typeof window.OmegaFlags.get !== 'function') return Promise.resolve(false);
    return Promise.resolve(window.OmegaFlags.get(key)).then(function (v) { return v === true; }, function () { return false; });
  }
  /* One read of every enabled section, shared by concurrent keystrokes and reused for TTL ms. */
  function load() {
    if (cache && Date.now() - cacheAt < TTL) return Promise.resolve(cache);
    if (inflight) return inflight;
    inflight = client().then(function (c) {
      var state = { rows: [], failed: [], capped: [] };
      if (!c) return state;
      return Promise.resolve(c.auth.getSession()).then(function (r) {
        if (!r || !r.data || !r.data.session) return state;
        return Promise.all(SECTIONS.map(function (sec) {
          return flagOn(sec.flag).then(function (on) {
            if (!on) return; /* dormant section: offers nothing */
            return Promise.resolve(c.from(sec.table).select(sec.cols).order('created_at', { ascending: false }).limit(LIMIT)).then(function (res) {
              if (!res || res.error || !Array.isArray(res.data)) { state.failed.push(sec.label); return; }
              if (res.data.length >= LIMIT) state.capped.push(sec.label);
              res.data.forEach(function (row) { state.rows.push({ sec: sec, row: row }); });
            }, function () { state.failed.push(sec.label); });
          });
        })).then(function () { return state; });
      });
    }).then(function (st) { cache = st; cacheAt = Date.now(); inflight = null; return st; },
            function () { inflight = null; return { rows: [], failed: [], capped: [] }; });
    return inflight;
  }
  function text(parts) { return parts.filter(function (x) { return x != null && x !== ''; }).join(' ').toLowerCase(); }
  function hasAll(hay, words) { for (var i = 0; i < words.length; i++) if (hay.indexOf(words[i]) < 0) return false; return true; }

  function provider(q) {
    var words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
    if (String(q || '').trim().length < 2 || !words.length) return [];
    return load().then(function (st) {
      var items = [];
      for (var i = 0; i < st.rows.length && items.length < 6; i++) {
        var s = st.rows[i].sec, r = st.rows[i].row;
        var inHead = hasAll(text(s.head(r)), words);
        if (!inHead && !hasAll(text(s.head(r).concat(s.body(r))), words)) continue;
        var t = s.title(r);
        if (!t) continue;
        var d = s.tag(r) + (r.status && r.status !== 'active' ? ' \u00B7 ' + r.status : '') + (inHead ? '' : ' \u00B7 in note');
        items.push({ t: String(t), d: d, u: s.href, c: 'LIFE', col: COLOR });
      }
      var notes = [];
      if (st.failed.length) notes.push('Could not search: ' + st.failed.join(', ') + '.');
      if (st.capped.length) notes.push('Searched only the newest ' + LIMIT + ' in: ' + st.capped.join(', ') + '.');
      return { items: items, note: notes.join(' ') };
    });
  }
  (window.__omegaSearchProviders = window.__omegaSearchProviders || []).push(provider);
})();
