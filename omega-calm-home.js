/* Ω CALM HOME — dashboard.html only (css/omega-calm.css).
   Re-voices the ecosystem hero as a greeting, adds the plain-language doors, and puts the page's secondary
   panels behind one "Show more" control. It deletes nothing: every moved/hidden node stays in the DOM, so the
   modules that fill them (omega-ecosystem-home.js, omega-command-dock.js, omega-daily.js ...) are unaffected.
   Values shown in the chips are COPIED from the platform's own nodes (#ss-gate, #ss-element, #hdr-auth) — nothing
   is computed or invented here (CLAUDE.md §8.1 class 9). Until those nodes hold a real value the chip is absent.
   Undo: remove the <script> and the stylesheet <link> from dashboard.html. */
(function () {
  'use strict';
  var root = document.documentElement;
  /* NOT data-omega-calm: bg.js owns that attribute (the Calm-mode switch). A guard attribute is the module's identity. */
  if (root.hasAttribute('data-omega-calm-home')) return;
  root.setAttribute('data-omega-calm-home', '1');

  /* Doors mirror nav.js's doors minus HOME (the page you are on): href/colour from the same sources (SECTIONS in nav.js). Plain words, one line. */
  var DOORS = [
    { t: 'Life', d: 'Health, routines, family life and plans', c: '#3fb27f', img: '/assets/agents/warden-cancer-640.webp', h: '/life.html',
      i: [['path',{d:'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.4A4 4 0 0 1 19 10c0 5.6-7 10-7 10z'}]] },
    { t: 'Intelligence', d: 'AI, learning, research and decisions', c: '#00E5FF', img: '/assets/agents/tutor-aquarius-640.webp', h: '/intel.html',
      i: [['circle',{cx:6,cy:7,r:2}],['circle',{cx:18,cy:7,r:2}],['circle',{cx:12,cy:18,r:2}],['path',{d:'M8 8.5l2.7 7M16 8.5l-2.7 7M8 7h8'}]] },
    { t: 'Universe', d: 'Worlds, games, characters and progress', c: '#AB82F2', img: '/assets/agents/oracle-scorpio-640.webp', h: '/cosmos.html',
      i: [['circle',{cx:12,cy:12,r:3}],['ellipse',{cx:12,cy:12,rx:9,ry:4,transform:'rotate(-25 12 12)'}]] },
    { t: 'Studios', d: 'Movies, series, video and creation', c: '#E86A3A', img: '/assets/agents/beacon-sagittarius-640.webp', h: '/media.html',
      i: [['path',{d:'M5 4.5h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2z'}],['path',{d:'M10 8.5l5 3.5-5 3.5z'}]] },
    { t: 'Wealth', d: 'Money, assets, payments and investments', c: '#C9A84C', img: '/assets/agents/merchant-taurus-640.webp', h: '/vault.html',
      i: [['rect',{x:3.5,y:6,width:17,height:13,rx:2.5}],['path',{d:'M3.5 10h17'}],['circle',{cx:16.5,cy:14.5,r:1.2}]] },
    { t: 'Network', d: 'People, family, contacts and services', c: '#D9B86A', img: '/assets/agents/scout-gemini-640.webp', h: '/order.html',
      i: [['circle',{cx:9,cy:8.5,r:3}],['circle',{cx:17,cy:9.5,r:2.4}],['path',{d:'M3 19c.7-3.4 3.2-5 6-5s5.3 1.6 6 5'}],['path',{d:'M15.5 14.3c2.6-.3 4.6 1 5.5 4'}]] },
    { t: 'Sovereign', d: 'Identity, privacy, security and settings', c: '#F0D98F', img: '/assets/agents/sovereign-leo-640.webp', h: '/profile.html',
      i: [['path',{d:'M12 3l8 3v5c0 5-3.4 8.2-8 10-4.6-1.8-8-5-8-10V6z'}],['path',{d:'M9 12l2 2 4-4'}]] }
  ];

  function el(tag, cls, label) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (label != null) n.textContent = label;
    return n;
  }
  function span(cls, label) { return el('span', cls, label); }
  function icon(shapes) {
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('focusable', 'false');
    shapes.forEach(function (sh) {
      var n = document.createElementNS(NS, sh[0]);
      Object.keys(sh[1]).forEach(function (k) { n.setAttribute(k, sh[1][k]); });
      svg.appendChild(n);
    });
    return svg;
  }
  function text(sel) {
    var n = document.querySelector(sel);
    var v = n ? (n.textContent || '').trim() : '';
    return v && v !== '--' && v !== '—' && v !== '-' ? v : '';
  }

  function greeting() {
    var h = new Date().getHours();
    return h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  }

  function build() {
    var today = document.getElementById('l-today');
    var oeh = today && today.querySelector('.oeh');
    if (!today || !oeh || today.hasAttribute('data-calm-built')) return;
    /* Calm is a per-viewer switch (bg.js, set synchronously before this runs). With it off the legacy dashboard must stay
       untouched, so no copy is rewritten and no control is added. */
    if (!root.hasAttribute('data-omega-calm')) return;
    today.setAttribute('data-calm-built', '1');

    /* Hero: greeting + name + two actions. */
    var eyebrow = oeh.querySelector('.oeh-eyebrow');
    var title = oeh.querySelector('.oeh-title');
    var sub = oeh.querySelector('.oeh-sub');
    var btns = oeh.querySelector('.oeh-btns');
    if (eyebrow) eyebrow.textContent = greeting();
    if (title) title.textContent = 'Welcome back';
    if (sub) sub.textContent = 'Start with today\u2019s three.';
    if (btns) {
      while (btns.firstChild) btns.removeChild(btns.firstChild);
      var go = el('a', 'btn btn-fill', 'Start today\u2019s three'); go.href = '#oeh-today-loop';
      var me = el('a', 'btn', 'My character'); me.href = '/character.html';
      btns.appendChild(go); btns.appendChild(me);
    }

    /* Real name, once omega-ecosystem-home.js has read the profile. */
    var nameNode = null;
    function syncName() {
      nameNode = nameNode || document.querySelector('.oeh-me-n');
      var n = nameNode && (nameNode.textContent || '').trim();
      if (title && n && n !== 'Member' && !/^reading/i.test(n)) title.textContent = n.split(/\s+/)[0];
    }

    /* Chips: copied from platform nodes, absent until real. */
    var chips = el('ul', 'calm-chips');
    chips.setAttribute('aria-label', 'Your standing');
    function syncChips() {
      var rows = [['Gate', text('#ss-gate')], ['Element', text('#ss-element')], ['Authority', text('#hdr-auth')]];
      while (chips.firstChild) chips.removeChild(chips.firstChild);
      rows.forEach(function (r) {
        if (!r[1]) return;
        var li = el('li', 'calm-chip', r[0] + ' ');
        li.appendChild(el('b', '', r[1]));
        chips.appendChild(li);
      });
    }
    var copy = oeh.querySelector('.oeh-copy');
    if (copy && btns) copy.insertBefore(chips, btns);

    /* Doors. */
    var wrap = el('section', 'calm-doors-wrap');
    wrap.setAttribute('aria-labelledby', 'calm-doors-h');
    var head = el('div', 'calm-doors-head');
    var h2 = el('h2', '', 'Where to?'); h2.id = 'calm-doors-h';
    head.appendChild(h2);
    var navEl = el('nav', 'calm-doors'); navEl.setAttribute('aria-label', 'Main areas');
    DOORS.forEach(function (d) {
      var a = el('a', 'calm-door'); a.href = d.h; a.style.setProperty('--c', d.c);
      var art = el('img', 'calm-door-art'); art.src = d.img; art.alt = ''; art.loading = 'lazy'; art.decoding = 'async'; art.setAttribute('aria-hidden', 'true');
      a.setAttribute('aria-label', d.t);
      var go = span('calm-door-go', '\u2192'); go.setAttribute('aria-hidden', 'true');
      a.setAttribute('aria-label', d.t + ': ' + d.d); a.appendChild(ico); a.appendChild(span('calm-door-t', d.t)); a.appendChild(go);
      navEl.appendChild(a);
    });
    /* One visible way in to the Ctrl+K box (omega-search.js opens it from any [data-search-trigger]). It was reachable only by
       shortcut or a small icon, so a member who did not know Ctrl+K had no search at all. */
    var ask = el('button', 'calm-ask'); ask.type = 'button';
    ask.setAttribute('data-search-trigger', '');
    ask.setAttribute('aria-label', 'Search the platform');
    var askIco = span('calm-ask-ico'); askIco.setAttribute('aria-hidden', 'true'); askIco.appendChild(icon([['circle',{cx:11,cy:11,r:6.5}],['path',{d:'M16 16l4.5 4.5'}]]));
    var mac = /Mac|iPhone|iPad/.test(navigator.platform || '');
    ask.appendChild(askIco); ask.appendChild(span('calm-ask-t', 'Search the platform'));
    var askK = el('kbd', 'calm-ask-k', mac ? '\u2318 K' : 'Ctrl K'); askK.setAttribute('aria-hidden', 'true');
    ask.appendChild(askK);
    wrap.appendChild(head); wrap.appendChild(ask); wrap.appendChild(navEl);
    oeh.insertAdjacentElement('afterend', wrap);

    /* The Sky (omega-life-sky.js) goes first on the home tab: the first thing to see and tap. */
    if (window.OmegaSky) {
      var sky = el('section', 'compact');
      var first = document.getElementById('dtn-card');
      var here = first && first.parentNode === oeh.parentNode;
      (here ? first : oeh).insertAdjacentElement(here && first.classList.contains('dtn-urgent') ? 'afterend' : 'beforebegin', sky);
      window.OmegaSky.mount(sky);
      var label = window.OmegaI18n && window.OmegaI18n.t('sky_open_life');
      var open = el('a', 'sky-open', label && label !== 'sky_open_life' ? label : 'Open my life \u2192'); open.href = '/mylife.html';
      open.setAttribute('data-i18n', 'sky_open_life');
      /* It may be created already translated: give i18n.js the English to put back. */
      open.omegaOriginal = 'Open my life \u2192';
      sky.appendChild(open);
    }

    /* "Show more": reveals the dock, weather, brief, and the full ecosystem board. */
    var anchor = today.querySelector('.intent-box');
    if (anchor) {
      var mw = el('div', 'calm-more-wrap');
      var btn = el('button', 'calm-more', 'Show more on this page');
      btn.type = 'button';
      btn.setAttribute('aria-expanded', 'false');
      btn.addEventListener('click', function () {
        var on = today.classList.toggle('calm-open');
        btn.setAttribute('aria-expanded', on ? 'true' : 'false');
        btn.firstChild.nodeValue = on ? 'Show less' : 'Show more on this page';
        /* Sculptures and canvases in the revealed boxes measured 0 while hidden (CLAUDE.md §8.1 class 3);
           a resize event makes every ResizeObserver/resize listener re-measure. */
        if (on) setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 60);
      });
      mw.appendChild(btn);
      anchor.insertAdjacentElement('afterend', mw);
      /* The Calm switch is a setting, not today's content: it sits with "Show more" instead of above the Sky. */
      var calmRow = document.getElementById('cs-row');
      if (calmRow) mw.appendChild(calmRow);
    }

    syncName(); syncChips();
    var mo = new MutationObserver(function () { syncName(); syncChips(); });
    ['.oeh-me-n', '#ss-gate', '#ss-element', '#hdr-auth'].forEach(function (s) {
      var n = document.querySelector(s);
      if (n) mo.observe(n, { childList: true, characterData: true, subtree: true });
    });
    /* The profile node does not exist until omega-ecosystem-home.js renders it. */
    var slot = document.querySelector('[data-oeh="profile"]');
    if (slot) mo.observe(slot, { childList: true, subtree: true });
  }

  /* Tabs: "More views" control for the four secondary workspaces. */
  function tabs() {
    var list = document.querySelector('.layer-tabs[data-calm-tabs]');
    if (!list || list.querySelector('.calm-toggle-views')) return;
    var b = el('button', 'calm-toggle-views', 'More views');
    b.type = 'button';
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', function () {
      var on = list.classList.toggle('calm-views-open');
      b.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
    list.appendChild(b);
  }

  function init() { tabs(); build(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
