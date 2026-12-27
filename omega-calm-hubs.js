/* Ω CALM HUBS — the hub pages' half of Calm mode (css/omega-calm-hubs.css; dashboard.html has its own, omega-calm-home.js).
   Every hub page (profile, ascend, cosmos, vault, order, life, services, intel, sovereign-ai, govern, invest, achieve,
   media) opened with up to four stacked bands: the "Unified Workspace" console, a module-chip row, a 20-chip wall, and a
   section sub-nav. This module puts ONE strip of up to eight large tiles in their place, built from the links those
   bands already hold, and a single "All N modules" control that brings the originals back.

   It invents nothing: tile names and hrefs are COPIED from the hub's own links (#omega-workspace, .omega-module-picker),
   accent colour from OmegaAxis (nav.js). Nothing is removed from the DOM, so the console's search, the module frame and
   every other module that reads those nodes keep working. If the hub exposes no links, this module leaves the page alone.
   Loaded by bg.js (loadHubScript); NOT on the dashboard (omega-calm-home.js) and NOT inside an embedded module frame.
   Undo: delete the loader block in bg.js and this file + its stylesheet. */
(function () {
  'use strict';
  var root = document.documentElement;
  /* NOT data-omega-calm: bg.js owns that (the Calm-mode switch). A guard attribute is the module's identity. */
  if (root.hasAttribute('data-omega-calm-hubs')) return;
  root.setAttribute('data-omega-calm-hubs', '1');

  var path = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (path === 'dashboard.html') return;
  if (new URLSearchParams(location.search).get('omega_embed') === '1') return;
  try { if (window.parent !== window) return; } catch (e) { return; }

  var MAX_TILES = 8;
  var slug = path.replace(/\.html$/, '');

  function el(tag, cls, label) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (label != null) n.textContent = label;
    return n;
  }
  function pathOf(href) {
    try { return new URL(href, location.href).pathname.toLowerCase(); } catch (e) { return ''; }
  }

  /* Which page a link ends up showing: a hub's ?omega_module=x.html and a plain /x.html are the same destination. */
  function target(href) {
    try {
      var u = new URL(href, location.href);
      var m = u.searchParams.get('omega_module');
      return m ? '/' + m.replace(/^\//, '').toLowerCase() + u.hash : u.pathname.toLowerCase() + u.hash;
    } catch (e) { return href; }
  }

  function collect() {
    var seen = {}, shown = {}, out = [];
    function add(a, fromWorkspace) {
      var name = (a.textContent || '').replace(/^[\s\u03A9]+/, '').trim();
      var href = a.getAttribute('href') || '';
      if (!name || !href || href.charAt(0) === '#') return;
      var isHome = pathOf(href) === '/' + path && href.indexOf('omega_module=') < 0;
      if (isHome) return;                                   /* the hub's own "Ω HOME" link */
      var key = name.toLowerCase().replace(/[^a-z0-9]/g, ''), to = target(href);
      if (seen[key] || shown[to]) return;                   /* one page, one tile, whatever it is called */
      seen[key] = 1; shown[to] = 1;
      out.push({ name: name, href: href });
    }
    /* The workspace sub-nav is the hub's curated primary list; the picker is the longer tail. */
    [].forEach.call(document.querySelectorAll('#omega-workspace a[href]'), function (a) { add(a, true); });
    [].forEach.call(document.querySelectorAll('.omega-module-picker a[href]'), function (a) { add(a, false); });
    /* Some hubs hold the rest of their modules as buttons (#hub-tools). A tile for one proxies a click to it, so the
       hub's own module-loading logic is reused, never copied. */
    [].forEach.call(document.querySelectorAll('#hub-tools button'), function (b) {
      var name = (b.textContent || '').trim();
      var key = name.toLowerCase().replace(/[^a-z0-9]/g, '');
      /* #hub-tools labels are the page slug in words (omega-single-page-workspaces.js label()). */
      var to = '/' + name.toLowerCase().replace(/\s+/g, '-') + '.html';
      if (!name || seen[key] || shown[to]) return;
      seen[key] = 1; shown[to] = 1;
      out.push({ name: name, btn: b, key: to.slice(1, -5) });
    });
    return out;
  }

  function accent() {
    try { if (window.OmegaAxis) return OmegaAxis.colourOf(slug) || '#C9A84C'; } catch (e) { }
    return '#C9A84C';
  }

  /* A line icon chosen from the tile's own name; anything unmatched gets a small constellation seeded by the name, so no two
     tiles look alike and none claims a meaning it does not have. */
  var ICONS = [
    [/map|atlas|world|globe|realm/, 'M12 21s6-5.6 6-11a6 6 0 10-12 0c0 5.4 6 11 6 11zM12 12a2 2 0 100-4 2 2 0 000 4'],
    [/house|home/, 'M4 11l8-7 8 7M6 10v10h12V10'],
    [/orrery|orbit|planet|astral|cosm|sign|horoscope/, 'M12 15a3 3 0 100-6 3 3 0 000 6zM3 15c-2-3 4-8 11-9s9 2 7 5-8 8-13 8-4-1-5-4'],
    [/element|forge|energy|power/, 'M12 3c1 4 6 6 6 11a6 6 0 11-12 0c0-3 2-4 3-6 1 2 2 3 3 3 1-2 0-5 0-8z'],
    [/agent|oracle|copilot|\bai\b|neural/, 'M12 4v3M6 9h12v9H6zM9.500 13v1M14.500 13v1M3 12v3M21 12v3'],
    [/pantheon|temple|govern|council|law|charter/, 'M3 9l9-5 9 5zM6 10v8M10 10v8M14 10v8M18 10v8M3 20h18'],
    [/chronicle|journal|\blog\b|note|archive|library|book|learn|academy/, 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13'],
    [/subscri/, 'M5 9a7 7 0 0112-3l2 2M19 4v4h-4M19 15a7 7 0 01-12 3l-2-2M5 20v-4h4'],
    [/market|shop|store/, 'M4 9l2-5h12l2 5zM5 9v11h14V9M10 20v-6h4v6'],
    [/ledger|statement|expense/, 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h4'],
    [/vault|wallet|income|money|invest|token|finance/, 'M4 7h16v12H4zM4 10h16M16 14h1'],
    [/physio|body|workout|fitness/, 'M3 12h4l2-6 4 12 2-6h6'],
    [/nutrition|food|diet|fasting/, 'M12 8c-4-3-8 0-7 5s4 9 7 7c3 2 6-2 7-7s-3-8-7-5zM12 8c0-3 1-4 3-5'],
    [/habit|goal|mission|achiev|honor|award|trophy|challenge/, 'M8 4h8v5a4 4 0 01-8 0zM8 6H4c0 3 2 4 4 4M16 6h4c0 3-2 4-4 4M12 13v4M8 20h8'],
    [/life|health|body|sleep|mood|breath|wellness/, 'M12 20s-7-4.4-7-10a4 4 0 017-2.400A4 4 0 0119 10c0 5.600-7 10-7 10z'],
    [/family|social|community|circle|member|people|order|guild/, 'M9 11a3 3 0 100-6 3 3 0 000 6zM17 12a2.500 2.500 0 100-5M3 19c1-4 3-5 6-5s5 1 6 5M16 14c3 0 4 2 5 4'],
    [/series|episode/, 'M7 8h14v11H7zM3 16V5h14M12 11l4 2.500-4 2.500z'],
    [/trailer|clip/, 'M4 10h16v10H4zM4 10l1-5 16 2M9 5.500l3 4M15 6.500l3 4'],
    [/media|film|movie|video|cinema/, 'M4 5h16v14H4zM10 9l5 3-5 3z'],
    [/game|arcade|play/, 'M7 8h10a5 5 0 010 10l-3-3h-4l-3 3A5 5 0 017 8zM8 11v3M6.500 12.500h3M16 12v1']
  ];
  function iconFor(name) {
    var n = name.toLowerCase(), i, d = null;
    for (i = 0; i < ICONS.length; i++) if (ICONS[i][0].test(n)) { d = ICONS[i][1]; break; }
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('focusable', 'false'); svg.setAttribute('aria-hidden', 'true');
    if (!d) {
      var h = 7;
      for (i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) % 100003;
      d = '';
      for (i = 0; i < 5; i++) { h = (h * 137 + 71) % 100003; var x = 4 + (h % 17), y = 4 + ((h >> 5) % 17); d += (i ? 'L' : 'M') + x + ' ' + y + 'm-1 0a1 1 0 102 0a1 1 0 10-2 0m1 0'; }
    }
    var p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); svg.appendChild(p);
    return svg;
  }
  function art() {
    var key = 'command';
    try { if (window.OmegaAxis) key = OmegaAxis.sectionOf(slug); } catch (e) { }
    var img = el('img', 'calm-hub-art');
    img.alt = ''; img.width = 120; img.height = 120;
    img.onerror = function () { img.onerror = null; img.src = '/assets/realms/universe.svg'; };
    img.src = '/assets/realms/' + key + '.svg';
    return img;
  }

  function norm(t) { return (t || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }

  /* Some hubs (order.html) are themselves a grid of titled cards that already name the same modules. A strip of the same
     names above them is the duplication Calm exists to remove, so the strip collapses to its "All modules" control and the
     page's own cards stay (they carry the descriptions). Names are compared, not hrefs: the strip proxies ?omega_module=. */
  function ownCardNames() {
    var set = {};
    [].forEach.call(document.querySelectorAll('main a[href], [role=main] a[href]'), function (a) {
      if (a.closest('#calm-hub, .omega-domain-hub-console, .omega-module-picker, #omega-workspace, #hub-tools, #omega-side')) return;
      var h = a.querySelector('h1,h2,h3,h4');
      if (h && a.offsetParent) set[norm(h.textContent)] = 1;
    });
    return set;
  }

  var wrap = null, grid = null, allBtn = null, hubRoot = null, total = 0, sig = '', closedLabel = '';

  /* The names arrive in two cases ("SUBSCRIPTIONS", "Wallet"). Capitals are about a quarter wider, which is what broke
     long names mid-word on a phone, so an all-capitals word is shown as a capitalised one. DNA, AI, KYC stay. */
  function readable(name) {
    return name.replace(/[A-Z]{4,}/g, function (w) { return w.charAt(0) + w.slice(1).toLowerCase(); }).replace(/\bMY\b/g, 'My');
  }

  function fill(links) {
    var shown = Math.min(links.length, MAX_TILES);
    var con = document.querySelector('.omega-domain-hub-console');
    var countEl = con && con.querySelector('.omega-domain-hub-count strong');
    total = parseInt(countEl && countEl.textContent, 10) || links.length;
    if (links.length > total) total = links.length;
    closedLabel = shown >= total ? 'Search modules' : 'All ' + total + ' modules';
    if (!hubRoot.classList.contains('calm-hub-open')) allBtn.firstChild.nodeValue = closedLabel;
    while (grid.firstChild) grid.removeChild(grid.firstChild);
    links.slice(0, MAX_TILES).forEach(function (l, i) {
      var a = l.btn ? el('button', 'calm-hub-tile') : el('a', 'calm-hub-tile');
      /* The address is the switch: omega-panels opens the tool and scrolls to it. */
      if (l.btn) { a.type = 'button'; a.addEventListener('click', function () { if (location.hash === '#' + l.key) l.btn.click(); else location.hash = l.key; }); }
      else a.href = l.href;
      a.style.setProperty('--i', i);
      var orb = el('span', 'calm-hub-orb'); orb.setAttribute('aria-hidden', 'true'); orb.appendChild(iconFor(l.name));
      a.appendChild(orb); a.appendChild(el('span', 'calm-hub-name', readable(l.name)));
      grid.appendChild(a);
    });
  }

  /* Idempotent: builds the strip the first time the hub has links, refreshes it when more arrive. Returns true once
     the hub has finished loading what it loads (we cannot know that, so the observer's 12 s window decides). */
  function sync() {
    var con = document.querySelector('.omega-domain-hub-console');
    var picker = document.querySelector('.omega-module-picker');
    if (!con || !picker) return;
    var links = collect();
    if (!links.length) return;                                /* nothing to show: the originals stay exactly as they were */
    var nextSig = links.slice(0, MAX_TILES).map(function (l) { return l.name; }).join('|') + '#' + links.length;
    if (nextSig === sig && wrap) return;
    sig = nextSig;
    if (!wrap) {
      hubRoot = con.closest('.omega-domain-hub-root') || con.parentElement;
      wrap = el('section', 'calm-hub');
      wrap.id = 'calm-hub';
      wrap.setAttribute('aria-labelledby', 'calm-hub-h');
      wrap.style.setProperty('--c', accent());
      var head = el('div', 'calm-hub-head');
      var h2 = el('h2', '', 'Start here'); h2.id = 'calm-hub-h';
      allBtn = el('button', 'calm-hub-all', 'All modules');
      allBtn.type = 'button';
      allBtn.setAttribute('aria-expanded', 'false');
      allBtn.addEventListener('click', function () {
        var on = hubRoot.classList.toggle('calm-hub-open');
        allBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
        allBtn.firstChild.nodeValue = on ? 'Fewer modules' : closedLabel;
      });
      head.appendChild(h2); head.appendChild(allBtn);
      grid = el('nav', 'calm-hub-grid');
      grid.setAttribute('aria-label', 'Main modules');
      wrap.appendChild(head); wrap.appendChild(art()); wrap.appendChild(grid);
      /* The page says what it is first; the tiles sit under its title. A hub with no header of its own keeps the old spot. */
      var title = hubRoot.querySelector(':scope > .topbar, :scope > header, :scope > section.hero, :scope > .profile-hero') ||
        hubRoot.querySelector(':scope > div > header, :scope > div > section.hero, :scope > div > .hero, :scope > div > [class$="-hero"]');
      if (title) title.parentNode.insertBefore(wrap, title.nextSibling);
      else con.parentNode.insertBefore(wrap, con);
      /* Only now may CSS hide the originals: a hub with no strip must keep its bands (they are its only module list). */
      hubRoot.classList.add('calm-hub-ready');
    }
    fill(links);
    /* An open tool appears under the strip, not above the page title where omega-single-page-workspaces.js put it. */
    var tools = document.getElementById('hub-tools');
    if (tools && wrap.nextElementSibling !== tools) wrap.parentNode.insertBefore(tools, wrap.nextSibling);
    var own = ownCardNames(), shown = links.slice(0, MAX_TILES), hit = 0;
    shown.forEach(function (l) { if (own[norm(l.name)]) hit++; });
    /* A page of picture doors (.odoors) already is the list, under shorter names than the console's. */
    wrap.classList.toggle('calm-hub-lean', !!document.querySelector('.odoors') || (shown.length > 0 && hit >= 6 && hit * 10 >= shown.length * 7));
  }

  function start() {
    sync();
    /* The console, the picker and #hub-tools are built asynchronously by other modules; keep syncing for 12 s. */
    var queued = false;
    var mo = new MutationObserver(function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; sync(); });
    });
    mo.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(function () { mo.disconnect(); sync(); }, 12000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
