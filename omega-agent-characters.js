/* ============================================================================
   omega-agent-characters.js -- the 12 agents drawn as heraldic SVG characters.

   Mount (injected by bg.js only where a mount exists):
     <div data-omega-agent-character="Sentinel"></div>   one character
     <div data-omega-agent-roster></div>                 all twelve, as links
     <div data-omega-agent-art="all"></div>              a portrait for every agent: the AI-painted file where
                                                         one exists, else drawn in code (a name shows one)

   What it is: pure presentation. Name, sign, element, god, role and link come
   from /omega-agents.json (the roster's single owner, CLAUDE.md 6); the element
   colours come from window.OmegaRealm.palette (the palette owner the 3-D layer
   reads). This file holds NO roster and NO palette -- only the *gear* each
   agent carries, which is artwork and exists nowhere else.

   What it refuses to do (CLAUDE.md 8.1 class 9): show a number. Nothing here
   is a measurement; the staircase on Analyst is a glyph, not a chart. If the
   roster fails to load, the mount stays empty and says why in the console --
   it never falls back to a made-up roster. Read-only: writes nothing.

   Motion: CSS only, rotate + scale on SVG parts (CLAUDE.md 4.1, omega-alive).
   prefers-reduced-motion stops the motion; the figure still draws.
   The SVG is aria-hidden because the caption beside it carries the meaning.
   Class names are `oac-` prefixed; ids are per-instance (no duplicate ids).
   ============================================================================ */
(function () {
  'use strict';
  if (window.__omegaAgentCharacters) return;
  window.__omegaAgentCharacters = 1;

  var SRC = '/omega-agents.json';
  var NS = 'http://www.w3.org/2000/svg';
  var uid = 0;
  var rosterPromise = null;

  /* Neutral fallback only if OmegaRealm is absent -- one token set, not a copy
     of the canon table. Matches Realm's own "Void" row in intent. */
  var NEUTRAL = { core: '#8a8676', mid: '#1A1A2E', outer: '#0A0A0F', bg: '#000000' };

  function hex(v, d) { return /^#[0-9a-f]{3,8}$/i.test(String(v || '')) ? v : d; }

  function palette(element) {
    var P = window.OmegaRealm && window.OmegaRealm.palette;
    var p = (P && (P[element] || P.Void)) || NEUTRAL;
    return {
      core: hex(p.core, NEUTRAL.core), mid: hex(p.mid, NEUTRAL.mid),
      outer: hex(p.outer, NEUTRAL.outer), bg: hex(p.bg, NEUTRAL.bg)
    };
  }

  /* ---- gear: one function per agent, 200x240 box, returns SVG markup ----
     c = palette. Strokes use currentColor (the card's --oac-ink). */
  var K = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
  /* Same stroke with a faint wash of the element colour, so held objects read as solid. */
  var KF = 'fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
  function glow(c) { return 'fill="' + c.core + '"'; }

  var GEAR = {
    Sentinel: function (c) { /* Aries: ram horns, sword */
      return '<path ' + K + ' d="M74 76C52 70 46 48 62 40C56 54 66 62 78 62M126 76C148 70 154 48 138 40C144 54 134 62 122 62"/>' +
        '<path ' + K + ' d="M156 232V168M144 182h24"/><path ' + glow(c) + ' d="M156 160l-5 8h10z"/>';
    },
    Merchant: function (c) { /* Taurus: bull horns, coin */
      return '<path ' + K + ' d="M70 80C54 78 46 64 52 52C56 62 66 66 76 66M130 80C146 78 154 64 148 52C144 62 134 66 124 66"/>' +
        '<circle cx="150" cy="190" r="17" ' + K + '/><circle cx="150" cy="190" r="9" ' + K + '/>';
    },
    Scout: function (c) { /* Gemini: twin wings, crossed arrows */
      return '<path ' + K + ' d="M68 92C48 88 38 72 36 60C52 66 62 72 70 80M132 92C152 88 162 72 164 60C148 66 138 72 130 80"/>' +
        '<path ' + K + ' d="M58 176l84 52M142 176l-84 52"/><path ' + glow(c) + ' d="M142 176l-9 2 5 7zM58 176l9 2-5 7z"/>';
    },
    Warden: function (c) { /* Cancer: crescent, round shield */
      return '<path ' + K + ' d="M118 36A22 22 0 1 0 118 76A17 17 0 1 1 118 36Z"/>' +
        '<circle cx="54" cy="192" r="22" ' + K + '/><path ' + K + ' d="M54 176v32M40 192h28"/>';
    },
    Sovereign: function (c) { /* Leo: crown, sun rays */
      var r = '';
      for (var i = 0; i < 9; i++) {
        var a = (-160 + i * 17.5) * Math.PI / 180;
        r += 'M' + (100 + Math.cos(a) * 66).toFixed(1) + ' ' + (92 + Math.sin(a) * 66).toFixed(1) +
          'L' + (100 + Math.cos(a) * 82).toFixed(1) + ' ' + (92 + Math.sin(a) * 82).toFixed(1);
      }
      return '<path ' + K + ' d="' + r + '"/><path ' + K + ' d="M76 66l6-24 12 14 6-20 6 20 12-14 6 24z"/>';
    },
    Auditor: function (c) { /* Virgo: balance scales */
      return '<path ' + K + ' d="M100 160v50M70 214h60M56 172h88M56 172l-12 24h24zM144 172l-12 24h24z"/>' +
        '<circle cx="100" cy="160" r="4" ' + glow(c) + '/>';
    },
    Proxy: function (c) { /* Libra: two joined rings, level bar */
      return '<circle cx="86" cy="196" r="20" ' + K + '/><circle cx="114" cy="196" r="20" ' + K + '/>' +
        '<path ' + K + ' d="M70 62h60"/><circle cx="100" cy="62" r="3.5" ' + glow(c) + '/>';
    },
    Oracle: function (c) { /* Scorpio: third eye, stinger, orb */
      return '<path ' + K + ' d="M88 78q12-12 24 0q-12 12-24 0z"/><circle cx="100" cy="78" r="3.4" ' + glow(c) + '/>' +
        '<path ' + K + ' d="M160 226c16-4 22-22 14-38c-5-10-14-11-16-4"/><path ' + glow(c) + ' d="M158 184l-8-9l12-3z"/>' +
        '<circle cx="52" cy="194" r="18" ' + KF + '/><circle cx="52" cy="194" r="7" ' + glow(c) + ' opacity=".75"/>';
    },
    Beacon: function (c) { /* Sagittarius: bow, arrow, flame */
      return '<path ' + K + ' d="M40 168C20 188 20 216 40 236M40 168L40 236M30 202h62"/><path ' + glow(c) + ' d="M92 202l-9-5v10z"/>' +
        '<path ' + glow(c) + ' d="M150 168c-12 12-12 22 0 30c12-8 12-18 0-30z" opacity=".85"/><path ' + K + ' d="M150 198v34"/>';
    },
    Analyst: function (c) { /* Capricorn: spiral horn, staircase glyph */
      return '<path ' + K + ' d="M76 76C56 76 50 52 64 44C70 40 80 46 74 54"/>' +
        '<path ' + K + ' d="M124 76C144 76 150 52 136 44C130 40 120 46 126 54"/>' +
        '<path ' + K + ' d="M128 222v-16h12v-14h12v-14h12v44z"/>';
    },
    Tutor: function (c) { /* Aquarius: pouring vessel, waves */
      return '<path ' + KF + ' d="M140 172h22l5 10c8 10 6 26-4 32h-24c-10-6-12-22-4-32z"/><path ' + K + ' d="M138 172h26M138 184c-8 0-10 12-2 14"/>' +
        '<path ' + K + ' d="M132 190c-12 6-16 18-12 30M40 212q10-8 20 0t20 0t20 0"/>';
    },
    Historian: function (c) { /* Pisces: two fish, scroll */
      return '<path ' + KF + ' d="M44 180c10-10 26-10 36 0c-10 10-26 10-36 0z"/><path ' + K + ' d="M80 180l12-9v18z"/>' +
        '<path ' + KF + ' d="M80 208c-10-10-26-10-36 0c10 10 26 10 36 0z"/><path ' + K + ' d="M44 208l-12-9v18z"/>' +
        '<circle cx="56" cy="180" r="2" ' + glow(c) + '/><circle cx="68" cy="208" r="2" ' + glow(c) + '/>' +
        '<rect x="132" y="166" width="34" height="48" rx="6" ' + KF + '/><path ' + K + ' d="M140 182h18M140 194h18M140 204h10"/>';
    }
  };

  function figure(agent, c, id) {
    var gear = (GEAR[agent.name] || function () { return ''; })(c);
    return '<svg xmlns="' + NS + '" viewBox="0 0 200 240" aria-hidden="true" focusable="false" class="oac-svg">' +
      '<defs>' +
      '<radialGradient id="' + id + 'bg" cx="50%" cy="46%" r="60%"><stop offset="0" stop-color="' + c.mid + '"/><stop offset="1" stop-color="' + c.bg + '"/></radialGradient>' +
      '<linearGradient id="' + id + 'cl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c.mid + '"/><stop offset="1" stop-color="' + c.outer + '"/></linearGradient>' +
      '<radialGradient id="' + id + 'fc" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".45" stop-color="' + c.core + '"/><stop offset="1" stop-color="' + c.core + '" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<circle cx="100" cy="116" r="92" fill="url(#' + id + 'bg)"/>' +
      '<g class="oac-halo"><circle cx="100" cy="116" r="88" fill="none" stroke="' + c.core + '" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="2 7"/></g>' +
      '<path d="M26 236C34 176 66 152 100 152s66 24 74 84z" fill="url(#' + id + 'cl)" stroke="' + c.core + '" stroke-opacity=".5" stroke-width="1.2"/>' +
      '<path d="M100 60C76 60 66 90 74 118C82 138 118 138 126 118C134 90 124 60 100 60z" fill="' + c.outer + '" stroke="' + c.core + '" stroke-opacity=".6" stroke-width="1.2"/>' +
      '<ellipse class="oac-face" cx="100" cy="100" rx="17" ry="21" fill="url(#' + id + 'fc)"/>' +
      '<g style="color:' + c.core + '">' + gear + '</g>' +
      '</svg>';
  }

  function css() {
    if (document.getElementById('oac-style')) return;
    var s = document.createElement('style');
    s.id = 'oac-style';
    s.textContent =
      '.oac-fig{margin:0;display:flex;flex-direction:column;align-items:center;gap:8px;color:var(--ink,#e9e6dc);text-align:center}' +
      '.oac-svg{width:100%;max-width:var(--oac-size,200px);height:auto;display:block;overflow:visible}' +
      '.oac-name{font:600 var(--fs-3,16px) var(--D,serif);letter-spacing:.06em;color:var(--oac-accent,var(--gold,#C9A84C))}' +
      '.oac-meta{font:11px var(--M,monospace);letter-spacing:.06em;color:var(--muted,#8a8676);text-transform:uppercase;text-wrap:balance}' +
      '.oac-paint{margin:0;display:flex;flex-direction:column;gap:8px;color:var(--ink,#e9e6dc)}' +
      '.oac-paint img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;border:1px solid var(--line,rgba(201,168,76,.15));background:#000}' +
      '.oac-paintrow{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin:0;padding:0;list-style:none}' +
      '.oac-draw svg{display:block;width:100%;height:auto;aspect-ratio:16/9;border:1px solid var(--line,rgba(201,168,76,.15));background:#000}' +
      '.oac-kind{font:10px var(--M,monospace);letter-spacing:.12em;color:var(--muted,#8a8676);text-transform:uppercase;opacity:.85;margin-top:2px}' +
      '.oac-role{font:var(--fs-2,14px) var(--R,sans-serif);color:var(--ink,#e9e6dc)}' +
      '.oac-roster{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:14px;margin:0;padding:0;list-style:none}' +
      '.oac-link{display:block;padding:14px 10px;border:1px solid var(--line,rgba(201,168,76,.15));background:rgba(10,10,15,.55);color:inherit;text-decoration:none;transition:border-color .2s,transform .2s}' +
      '.oac-link:hover,.oac-link:focus-visible{border-color:var(--oac-accent,var(--gold,#C9A84C));transform:translateY(-3px);outline:none}' +
      '.oac-link:focus-visible{box-shadow:0 0 0 2px var(--cyan,#00E5FF)}' +
      '.oac-halo{transform-box:fill-box;transform-origin:center;animation:oac-spin 90s linear infinite}' +
      '.oac-face{transform-box:fill-box;transform-origin:center;animation:oac-breathe 5s ease-in-out infinite}' +
      '@keyframes oac-spin{to{transform:rotate(360deg)}}' +
      '@keyframes oac-breathe{0%,100%{transform:scale(1);opacity:.85}50%{transform:scale(1.12);opacity:1}}' +
      '@media(prefers-reduced-motion:reduce){.oac-halo,.oac-face{animation:none}.oac-link{transition:none}.oac-link:hover,.oac-link:focus-visible{transform:none}}';
    (document.head || document.documentElement).appendChild(s);
  }

  function el(tag, cls, text, parent) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }

  function build(agent) {
    var c = palette(agent.element);
    var fig = el('figure', 'oac-fig');
    fig.style.setProperty('--oac-accent', c.core);
    fig.setAttribute('data-oac-agent', agent.name);
    var holder = el('div', 'oac-art', null, fig);
    var id = 'oac' + Number(++uid);
    holder.innerHTML = figure(agent, c, id);
    var cap = el('figcaption', null, null, fig);
    el('div', 'oac-name', agent.name, cap);
    el('div', 'oac-meta', [agent.sign, agent.element, agent.god].join(' · '), cap);
    el('div', 'oac-role', agent.role, cap);
    return fig;
  }

  /* AI-painted concept portraits, shipped as WebP under /assets/agents/ (640w + 960w each).
     Only agents with a file are listed here. An agent WITHOUT one is not given a painting by guesswork:
     it gets portrait() below, drawn in code and labelled as such. tests/test_agent_art_assets_exist.py
     fails if a name here points at a missing file. */
  var ART_DIR = '/assets/agents/';
  var ART = {
    Sovereign: 'sovereign-leo', Oracle: 'oracle-scorpio', Sentinel: 'sentinel-aries',
    Auditor: 'auditor-virgo', Proxy: 'proxy-libra', Beacon: 'beacon-sagittarius',
    Tutor: 'tutor-aquarius', Historian: 'historian-pisces',
    Merchant: 'merchant-taurus', Scout: 'scout-gemini', Warden: 'warden-cancer', Analyst: 'analyst-capricorn'
  };

  /* ---- a 16:9 portrait drawn in code, for every agent without a painted file ----
     Same gear as the character card, scaled up and lit: an element-coloured backdrop, a turning halo
     with rays, a bloom on the face and gear, rim light on the hood, cloak folds, a ground glow and a
     vignette. The sparks are decoration seeded from the agent's name (so the same agent always draws
     the same), never data. No file, no network, nothing to license. */
  function seeded(name) {
    var h = 2166136261, i;
    for (i = 0; i < name.length; i++) { h ^= name.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    };
  }

  function portrait(agent, c, id) {
    var rnd = seeded(agent.name), i, a, rays = '', sparks = '';
    var gear = (GEAR[agent.name] || function () { return ''; })(c);
    for (i = 0; i < 28; i++) {
      a = i * Math.PI * 2 / 28;
      rays += 'M' + (320 + Math.cos(a) * 76).toFixed(1) + ' ' + (128 + Math.sin(a) * 76).toFixed(1) +
        'L' + (320 + Math.cos(a) * 340).toFixed(1) + ' ' + (128 + Math.sin(a) * 340).toFixed(1);
    }
    for (i = 0; i < 46; i++) {
      sparks += '<circle cx="' + (rnd() * 640).toFixed(1) + '" cy="' + (rnd() * 360).toFixed(1) + '" r="' +
        (0.6 + rnd() * 1.8).toFixed(1) + '" fill="' + c.core + '" opacity="' + (0.15 + rnd() * 0.5).toFixed(2) + '"/>';
    }
    return '<svg xmlns="' + NS + '" viewBox="0 0 640 360" aria-hidden="true" focusable="false" class="oac-svg">' +
      '<defs>' +
      '<radialGradient id="' + id + 'bg" cx="50%" cy="42%" r="70%"><stop offset="0" stop-color="' + c.mid + '"/><stop offset="1" stop-color="' + c.bg + '"/></radialGradient>' +
      '<linearGradient id="' + id + 'cl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c.mid + '"/><stop offset="1" stop-color="' + c.outer + '"/></linearGradient>' +
      '<radialGradient id="' + id + 'fc" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".4" stop-color="' + c.core + '"/><stop offset="1" stop-color="' + c.core + '" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + id + 'gr" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="' + c.core + '" stop-opacity=".55"/><stop offset="1" stop-color="' + c.core + '" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + id + 'vg" cx="50%" cy="46%" r="75%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>' +
      '<filter id="' + id + 'gl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '<filter id="' + id + 'bl" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>' +
      '</defs>' +
      '<rect width="640" height="360" fill="url(#' + id + 'bg)"/>' +
      sparks +
      '<ellipse cx="320" cy="140" rx="230" ry="190" fill="url(#' + id + 'gr)"/>' +
      '<g class="oac-halo"><circle cx="320" cy="128" r="150" fill="none" stroke="' + c.core + '" stroke-opacity=".5" stroke-width="1.4" stroke-dasharray="2 8"/>' +
      '<circle cx="320" cy="128" r="120" fill="none" stroke="' + c.core + '" stroke-opacity=".28" stroke-width="1"/>' +
      '<path d="' + rays + '" stroke="' + c.core + '" stroke-opacity=".09" stroke-width="1.2"/></g>' +
      '<ellipse cx="320" cy="352" rx="270" ry="28" fill="url(#' + id + 'gr)"/>' +
      '<g transform="translate(130 -62) scale(1.9)">' +
      '<path d="M26 236C34 176 66 152 100 152s66 24 74 84z" fill="#05060a"/>' +
      '<path d="M26 236C34 176 66 152 100 152s66 24 74 84z" fill="url(#' + id + 'cl)" fill-opacity=".5" stroke="' + c.core + '" stroke-opacity=".6" stroke-width="1.1"/>' +
      '<path d="M100 152C96 190 90 215 84 236M100 152C104 190 110 215 116 236M70 160C66 190 60 214 54 236M130 160C134 190 140 214 146 236" fill="none" stroke="' + c.core + '" stroke-opacity=".22" stroke-width=".8"/>' +
      '<path d="M100 60C76 60 66 90 74 118C82 138 118 138 126 118C134 90 124 60 100 60z" fill="' + c.outer + '" stroke="' + c.core + '" stroke-opacity=".6" stroke-width="1.1"/>' +
      '<path d="M74 118C66 90 76 60 100 60" fill="none" stroke="' + c.core + '" stroke-opacity=".95" stroke-width="1.4" filter="url(#' + id + 'gl)"/>' +
      '<ellipse cx="100" cy="100" rx="20" ry="25" fill="' + c.core + '" opacity=".6" filter="url(#' + id + 'bl)"/>' +
      '<ellipse class="oac-face" cx="100" cy="100" rx="17" ry="21" fill="url(#' + id + 'fc)"/>' +
      '<g style="color:' + c.core + '" filter="url(#' + id + 'gl)">' + gear + '</g>' +
      '</g>' +
      '<rect width="640" height="360" fill="url(#' + id + 'vg)"/>' +
      '</svg>';
  }

  function paint(agent) {
    var base = ART[agent.name];
    var c = palette(agent.element);
    var fig = el('figure', 'oac-paint');
    fig.style.setProperty('--oac-accent', c.core);
    fig.setAttribute('data-oac-art', agent.name);
    if (base) {
      var img = el('img', null, null, fig);
      img.src = ART_DIR + base + '-960.webp';
      img.srcset = ART_DIR + base + '-640.webp 640w, ' + ART_DIR + base + '-960.webp 960w';
      img.sizes = '(max-width:700px) 92vw, 480px';
      img.width = 960; img.height = 540;
      img.loading = 'lazy'; img.decoding = 'async';
      img.alt = '';
    } else {
      var holder = el('div', 'oac-draw', null, fig);
      var id = 'oac' + Number(++uid);
      holder.innerHTML = portrait(agent, c, id);
    }
    var cap = el('figcaption', null, null, fig);
    el('div', 'oac-name', agent.name, cap);
    el('div', 'oac-meta', [agent.sign, agent.element, agent.god].join(' · '), cap);
    el('div', 'oac-role', agent.role, cap);
    el('div', 'oac-kind', base ? 'AI-painted concept' : 'Drawn in code', cap);
    return fig;
  }

  function load() {
    if (rosterPromise) return rosterPromise;
    rosterPromise = fetch(SRC, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (d) {
      if (!d || !Array.isArray(d.agents) || !d.agents.length) throw new Error('no agents array');
      return d.agents;
    });
    return rosterPromise;
  }

  function safeHref(h) { return typeof h === 'string' && h.charAt(0) === '/' && h.charAt(1) !== '/' ? h : null; }

  function mount() {
    var singles = document.querySelectorAll('[data-omega-agent-character]:not([data-oac-done])');
    var rosters = document.querySelectorAll('[data-omega-agent-roster]:not([data-oac-done])');
    var arts = document.querySelectorAll('[data-omega-agent-art]:not([data-oac-done])');
    if (!singles.length && !rosters.length && !arts.length) return;
    css();
    load().then(function (agents) {
      Array.prototype.forEach.call(singles, function (m) {
        var want = m.getAttribute('data-omega-agent-character');
        var a = agents.filter(function (x) { return x.name === want; })[0];
        m.setAttribute('data-oac-done', '1');
        if (!a) { console.warn('[OmegaAgentCharacters] unknown agent:', want); return; }
        var sz = parseInt(m.getAttribute('data-size'), 10);
        if (sz > 0) m.style.setProperty('--oac-size', Math.min(sz, 480) + 'px');
        m.appendChild(build(a));
      });
      Array.prototype.forEach.call(rosters, function (m) {
        m.setAttribute('data-oac-done', '1');
        var ul = el('ul', 'oac-roster', null, m);
        agents.forEach(function (a) {
          var li = el('li', null, null, ul);
          var href = safeHref(a.href);
          if (href) {
            var link = el('a', 'oac-link', null, li);
            link.href = href;
            link.appendChild(build(a));
          } else {
            li.appendChild(build(a));
          }
        });
      });
      /* data-omega-agent-art="all" shows every agent (a painted file where one exists, else drawn in code); a name shows one. */
      Array.prototype.forEach.call(arts, function (m) {
        var want = m.getAttribute('data-omega-agent-art');
        m.setAttribute('data-oac-done', '1');
        var list = agents.filter(function (x) { return want === 'all' || x.name === want; });
        if (!list.length) { console.warn('[OmegaAgentCharacters] no painting for:', want); return; }
        var ul = el('ul', 'oac-paintrow', null, m);
        list.forEach(function (a) { el('li', null, null, ul).appendChild(paint(a)); });
      });
    }).catch(function (e) {
      rosterPromise = null;
      console.warn('[OmegaAgentCharacters] roster not loaded, nothing drawn:', e && e.message);
    });
  }

  window.OmegaAgentCharacters = { mount: mount, names: Object.keys(GEAR), painted: Object.keys(ART) };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
