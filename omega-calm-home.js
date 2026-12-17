/* Ω CALM HOME — dashboard.html only (css/omega-calm.css).
   Re-voices the ecosystem hero as a greeting, adds the six plain-language doors, and puts the page's secondary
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

  /* Doors mirror nav.js's six: href/colour from the same sources (SECTIONS in nav.js). Plain words, one line. */
  var DOORS = [
    { t: 'Me',       d: 'Your profile, identity and settings',  c: '#00E5FF', h: '/profile.html',
      i: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c.9-4 4-6 7.5-6s6.6 2 7.5 6"/>' },
    { t: 'Life',     d: 'Habits, body, sleep and reflection',   c: '#3fb27f', h: '/life.html',
      i: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.4A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>' },
    { t: 'Grow',     d: 'Learn, practise and level up',         c: '#E86A3A', h: '/ascend.html',
      i: '<path d="M4 19h16"/><path d="M6 19v-5M12 19V9M18 19V5"/><path d="M5 8l4-4 3 3 6-5"/>' },
    { t: 'Money',    d: 'Your vault, wallet and subscriptions', c: '#C9A84C', h: '/vault.html',
      i: '<rect x="3.5" y="6" width="17" height="13" rx="2.5"/><path d="M3.5 10h17"/><circle cx="16.5" cy="14.5" r="1.2"/>' },
    { t: 'People',   d: 'Family, community and your circle',    c: '#D9B86A', h: '/order.html',
      i: '<circle cx="9" cy="8.5" r="3"/><circle cx="17" cy="9.5" r="2.4"/><path d="M3 19c.7-3.4 3.2-5 6-5s5.3 1.6 6 5"/><path d="M15.5 14.3c2.6-.3 4.6 1 5.5 4"/>' },
    { t: 'Universe', d: 'Signs, agents, realms and the oracle', c: '#AB82F2', h: '/cosmos.html',
      i: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-25 12 12)"/>' }
  ];

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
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
    today.setAttribute('data-calm-built', '1');

    /* Hero: greeting + name + two actions. */
    var eyebrow = oeh.querySelector('.oeh-eyebrow');
    var title = oeh.querySelector('.oeh-title');
    var sub = oeh.querySelector('.oeh-sub');
    var btns = oeh.querySelector('.oeh-btns');
    if (eyebrow) eyebrow.textContent = greeting();
    if (title) title.textContent = 'Welcome back';
    if (sub) sub.textContent = 'Start with today\u2019s three, or pick a door below.';
    if (btns) {
      btns.innerHTML = '<a class="btn btn-fill" href="#oeh-today-loop">Start today\u2019s three</a>' +
                       '<a class="btn" href="/character.html">My character</a>';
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
      chips.innerHTML = rows.filter(function (r) { return r[1]; }).map(function (r) {
        return '<li class="calm-chip">' + esc(r[0]) + ' <b>' + esc(r[1]) + '</b></li>';
      }).join('');
    }
    var copy = oeh.querySelector('.oeh-copy');
    if (copy && btns) copy.insertBefore(chips, btns);

    /* Doors. */
    var wrap = el('section', 'calm-doors-wrap');
    wrap.setAttribute('aria-labelledby', 'calm-doors-h');
    wrap.innerHTML = '<div class="calm-doors-head"><h2 id="calm-doors-h">Where to?</h2><span>Six doors, everything inside</span></div>' +
      '<nav class="calm-doors" aria-label="Main areas">' + DOORS.map(function (d) {
        return '<a class="calm-door" href="' + d.h + '" style="--c:' + d.c + '">' +
          '<span class="calm-door-ico" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false">' + d.i + '</svg></span>' +
          '<span class="calm-door-t">' + d.t + '</span><span class="calm-door-d">' + d.d + '</span>' +
          '<span class="calm-door-go" aria-hidden="true">\u2192</span></a>';
      }).join('') + '</nav>';
    oeh.insertAdjacentElement('afterend', wrap);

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
    var list = document.querySelector('.layer-tabs.calm-tabs');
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
