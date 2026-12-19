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

  function collect() {
    var seen = {}, out = [];
    function add(a, fromWorkspace) {
      var name = (a.textContent || '').replace(/^[\s\u03A9]+/, '').trim();
      var href = a.getAttribute('href') || '';
      if (!name || !href || href.charAt(0) === '#') return;
      var isHome = pathOf(href) === '/' + path && href.indexOf('omega_module=') < 0;
      if (isHome) return;                                   /* the hub's own "Ω HOME" link */
      var key = name.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (seen[key]) return;
      seen[key] = 1;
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
      if (!name || seen[key]) return;
      seen[key] = 1;
      out.push({ name: name, btn: b });
    });
    return out;
  }

  function accent() {
    try { if (window.OmegaAxis) return OmegaAxis.colourOf(slug) || '#C9A84C'; } catch (e) { }
    return '#C9A84C';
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

  /* A button tile renders its module panel into the hub's own host, which the strip hides, so open the hub first. */
  function openAll() {
    if (!hubRoot || hubRoot.classList.contains('calm-hub-open')) return;
    hubRoot.classList.add('calm-hub-open');
    allBtn.setAttribute('aria-expanded', 'true');
    allBtn.firstChild.nodeValue = 'Fewer modules';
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
    links.slice(0, MAX_TILES).forEach(function (l) {
      var a = l.btn ? el('button', 'calm-hub-tile') : el('a', 'calm-hub-tile');
      if (l.btn) { a.type = 'button'; a.addEventListener('click', function () { openAll(); l.btn.click(); }); }
      else a.href = l.href;
      var mono = el('span', 'calm-hub-mono', l.name.charAt(0).toUpperCase()); mono.setAttribute('aria-hidden', 'true');
      var arrow = el('span', 'calm-hub-go', '\u2192'); arrow.setAttribute('aria-hidden', 'true');
      a.appendChild(mono); a.appendChild(el('span', 'calm-hub-name', l.name)); a.appendChild(arrow);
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
      wrap.appendChild(head); wrap.appendChild(grid);
      con.parentNode.insertBefore(wrap, con);
      /* Only now may CSS hide the originals: a hub with no strip must keep its bands (they are its only module list). */
      hubRoot.classList.add('calm-hub-ready');
    }
    fill(links);
    var own = ownCardNames(), shown = links.slice(0, MAX_TILES), hit = 0;
    shown.forEach(function (l) { if (own[norm(l.name)]) hit++; });
    wrap.classList.toggle('calm-hub-lean', shown.length > 0 && hit >= 6 && hit * 10 >= shown.length * 7);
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
