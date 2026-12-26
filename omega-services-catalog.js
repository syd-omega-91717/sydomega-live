/* Ω SYD OMEGA 91717 — omega-services-catalog.js (services.html only)
 *
 * The 21 services as one tile grid: tap a tile for what it does and the page that does it; the status chips filter.
 * Replaces the 21 stacked cards and the separate status board that listed the same names again.
 * The statuses are the platform's declared catalogue, not a health check: "How it is built" on the page holds the live
 * capability registry reading (omega-services-native.js). Read-only; DOM is createElement/textContent only.
 */
(function () {
  'use strict';

  /* name, description, status, page (null = no page does this), icon path */
  var SVCS = [
    ['GATEWAY', 'The API entry point the platform pages call', 'live', null, 'M4 20V9a8 8 0 0116 0v11M9 20v-7a3 3 0 016 0v7'],
    ['AUTH', 'Sign-in and sessions. JWT, optional authenticator-app two-factor', 'live', 'profile', 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3M12 14v3'],
    ['USER', 'Profile, identity, cosmology, preferences', 'live', 'profile', 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-5 4-6 8-6s7 1 8 6'],
    ['MATRIX', '9×9×9 lattice engine — progression, nodes, axes', 'live', 'matrix', 'M5 5h4v4H5zM15 5h4v4h-4zM5 15h4v4H5zM15 15h4v4h-4zM9 7h6M9 17h6M7 9v6M17 9v6'],
    ['PAYMENT', 'Stripe/fiat subscription processing — built, gated pending legal review', 'pending', 'subscriptions', 'M3 6h18v12H3zM3 10h18M7 15h4'],
    ['NOTIFICATION', 'Push, email, and in-app alert dispatch', 'live', 'notifications', 'M6 17v-6a6 6 0 0112 0v6l2 2H4zM10 21h4'],
    ['CHAT', 'AI concierge via Anthropic — 12 sovereign agent personas', 'live', 'chatbot', 'M4 5h16v11H9l-5 4zM8 10h8'],
    ['MEDIA', 'Cinematic content delivery — films, series, trailers', 'pending', 'media', 'M4 5h16v14H4zM10 9l5 3-5 3z'],
    ['GAMING', 'Six arcade games that count toward Mastery, plus a catalogue of titles not hosted here', 'pending', 'gaming', 'M7 8h10a5 5 0 010 10l-3-3h-4l-3 3A5 5 0 017 8zM8 11v3M6.5 12.5h3M16 12v1'],
    ['NFT', 'On-chain asset minting, marketplace, wallet bridge', 'planned', null, 'M12 3l8 5v8l-8 5-8-5V8zM12 3v18M4 8l8 5 8-5'],
    ['SEARCH', 'Omni-search across all platform content and members', 'live', 'search', 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM15.5 15.5L21 21'],
    ['HERITAGE', 'Genealogy, bloodline, cultural archive', 'live', 'heritage', 'M12 4v6M5 20v-6h14v6M12 10v4M12 4h.01'],
    ['INVESTMENT', 'Portfolio tracking, crypto view, allocation engine', 'planned', 'invest', 'M4 20V4M4 20h16M7 15l4-4 3 3 5-7'],
    ['HOROSCOPE', 'Zodiac engine — signs, elements, planets, matching', 'live', 'horoscope', 'M12 15a3 3 0 100-6 3 3 0 000 6zM3 15c-2-3 4-8 11-9s9 2 7 5-8 8-13 8-4-1-5-4'],
    ['NEWS', 'Intelligence feed aggregation, AI summaries', 'live', 'news', 'M4 5h13v14H4zM17 9h3v10h-3M7 9h7M7 13h7'],
    ['CONSULTANCY', 'Expert booking, multi-domain paid consultation', 'live', 'consultancy', 'M9 11a3 3 0 100-6 3 3 0 000 6zM17 12a2.5 2.5 0 100-5M3 19c1-4 3-5 6-5s5 1 6 5M16 14c3 0 4 2 5 4'],
    ['PUBLISHING', 'Dispatch, codex, sovereign publishing layer', 'live', 'publishing', 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13'],
    ['BLOCKCHAIN', 'Chain identity, ledger integrity, token infrastructure', 'planned', 'blockchain', 'M3 9h6v6H3zM15 9h6v6h-6zM9 12h6'],
    ['KYC', 'Identity verification, AML compliance, credentials', 'pending', 'kyc', 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5'],
    ['ANALYTICS', 'Intelligence layer — AI logs, dimension viewer, reasoning', 'planned', 'analytics', 'M5 20v-8M10 20V5M15 20v-11M20 20v-5'],
    ['ACADEMY', 'Sovereign education — 12 disciplines × 12 phases × 9×9×9', 'live', 'academy', 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5']
  ];
  var COL = { live: 'var(--green)', pending: 'var(--solar)', planned: 'var(--muted)' };
  var NS = 'http://www.w3.org/2000/svg';

  function el(tag, cls, text, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  function icon(d) {
    var svg = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    p.setAttribute('d', d);
    svg.appendChild(p);
    return svg;
  }

  function boot() {
    var grid = document.getElementById('svc-grid'), bar = document.getElementById('svc-filters');
    if (!grid || !bar) return;
    var tiles = [], open = null;

    var panel = el('div', 'svc-detail');
    panel.id = 'svc-detail';
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-live', 'polite');

    function close() {
      if (!open) return;
      open.setAttribute('aria-expanded', 'false');
      open = null;
      if (panel.parentNode) panel.parentNode.removeChild(panel);
    }

    function show(tile, s) {
      var same = open === tile;
      close();
      if (same) return;
      open = tile;
      tile.setAttribute('aria-expanded', 'true');
      panel.textContent = '';
      panel.style.setProperty('--sc', COL[s[2]]);
      var head = el('div', 'svc-detail-head', null, panel);
      el('b', null, s[0], head);
      el('span', 'svc-status', s[2].toUpperCase(), head);
      el('p', null, s[1], panel);
      if (s[3]) el('a', 'svc-open', 'OPEN ↗', panel).href = '/' + s[3] + '.html';
      tile.insertAdjacentElement('afterend', panel);
    }

    SVCS.forEach(function (s, i) {
      var b = el('button', 'svc-tile', null, grid);
      b.type = 'button';
      b.setAttribute('data-status', s[2]);
      b.setAttribute('aria-expanded', 'false');
      b.setAttribute('aria-label', s[0] + ', ' + s[2]);
      b.style.setProperty('--sc', COL[s[2]]);
      b.style.setProperty('--i', i);
      el('span', 'svc-orb', null, b).appendChild(icon(s[4]));
      el('span', 'svc-name', s[0], b);
      b.addEventListener('click', function () { show(b, s); });
      tiles.push(b);
    });

    [['all', 'ALL'], ['live', 'LIVE'], ['pending', 'PENDING'], ['planned', 'PLANNED']].forEach(function (f) {
      var count = SVCS.filter(function (s) { return f[0] === 'all' || s[2] === f[0]; }).length;
      var chip = el('button', 'svc-chip', f[1] + ' ' + count, bar);
      chip.type = 'button';
      chip.setAttribute('aria-pressed', String(f[0] === 'all'));
      if (COL[f[0]]) chip.style.setProperty('--sc', COL[f[0]]);
      chip.addEventListener('click', function () {
        close();
        [].forEach.call(bar.children, function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
        tiles.forEach(function (t) { t.hidden = f[0] !== 'all' && t.getAttribute('data-status') !== f[0]; });
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
