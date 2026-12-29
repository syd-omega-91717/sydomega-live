/* Ω ATLAS — the whole platform on one visual map.
   Reads window.OmegaAtlasData (published by nav.js), so the menu keeps a single owner and no page can be
   missing here that is in the menu. Built with createElement only. The "discovered" count is the set of
   menu pages this browser has actually opened; nothing is estimated. */
(function () {
  'use strict';
  if (window.OmegaAtlas || !window.OmegaAtlasData) return;

  var ART = { command: 'ensemble', identity: 'sovereign-leo', life: 'warden-cancer', ascend: 'tutor-aquarius',
    vault: 'merchant-taurus', order: 'scout-gemini', cosmos: 'oracle-scorpio', intel: 'analyst-capricorn', govern: 'auditor-virgo' };
  var SEEN_KEY = 'omega_atlas_seen';
  var NS = 'http://www.w3.org/2000/svg';
  var doors = window.OmegaAtlasData.doors;
  var root, stage, sky, search, film, x, opener, openDoor = null, raf = 0, stars = [];
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Production serves /habits for /habits.html (Cloudflare Pages), so both forms are one place. */
  function norm(p) { return p.replace(/\.html$/, ''); }
  function path(href) { return norm(href.split('#')[0]); }
  /* The member's arrival screen: the dashboard itself, not a deep link into one of its tabs. */
  var HOME_HASH = { '': 1, '#today': 1 };
  function onDashboard() { return norm(location.pathname) === '/dashboard'; }
  function readSeen() {
    try { var v = JSON.parse(localStorage.getItem(SEEN_KEY)); return Array.isArray(v) ? v.map(norm) : []; } catch (e) { return []; }
  }
  function markHere() {
    var seen = readSeen(), here = norm(location.pathname);
    if (seen.indexOf(here) > -1) return;
    seen.push(here);
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch (e) { /* private mode: the count simply stays put */ }
  }
  function isOwner() { return document.body.classList.contains('omega-owner'); }
  function pages(door) {
    return door.pages.filter(function (p) { return !p.owner || isOwner(); });
  }
  function progress(list, seen) {
    var all = {}, hit = 0;
    list.forEach(function (p) { all[path(p.href)] = 1; });
    var keys = Object.keys(all);
    keys.forEach(function (k) { if (seen.indexOf(k) > -1) hit++; });
    return { hit: hit, of: keys.length };
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function shape(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }
  /* Every page gets its own emblem: a star polygon and inner mark derived from its id, so it is the same
     on every visit and needs no image request. */
  function sigil(id) {
    var h = 2166136261, i;
    for (i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    var points = 3 + h % 7, inner = 9 + (h >>> 4) % 10, turn = (h >>> 9) % 360, d = '';
    for (i = 0; i < points * 2; i++) {
      var r = i % 2 ? inner : 24, a = Math.PI * i / points;
      d += (i ? 'L' : 'M') + (32 + r * Math.sin(a)).toFixed(1) + ' ' + (32 - r * Math.cos(a)).toFixed(1);
    }
    var svg = shape('svg', { viewBox: '0 0 64 64', 'aria-hidden': 'true', focusable: 'false' });
    svg.appendChild(shape('circle', { cx: 32, cy: 32, r: 29, 'class': 'oa-ring', 'stroke-dasharray': (2 + h % 9) + ' ' + (2 + (h >>> 13) % 7) }));
    svg.appendChild(shape('path', { d: d + 'Z', 'class': 'oa-star', transform: 'rotate(' + turn + ' 32 32)' }));
    svg.appendChild(shape('circle', { cx: 32, cy: 32, r: 2 + (h >>> 17) % 4, 'class': 'oa-core' }));
    return svg;
  }

  function styles() {
    var s = el('style'); s.id = 'omega-atlas-css';
    s.textContent = [
      '#omega-atlas{position:fixed;inset:0;z-index:10050;display:none;overflow:auto;overscroll-behavior:contain;background:radial-gradient(ellipse at 50% 35%,#141432 0%,#07070d 70%);color:#F4EFE0}',
      '#omega-atlas.oa-open{display:block;animation:oa-in .35s ease both}',
      /* As the home screen it stays under first-run onboarding (9995) and the consent banner (9990). */
      '#omega-atlas.oa-home{z-index:9980}#omega-atlas.oa-home .oa-stage{padding-bottom:calc(90px + var(--omega-transient-bottom,0px))}',
      '@keyframes oa-in{from{opacity:0;transform:scale(1.04)}to{opacity:1;transform:none}}',
      '#oa-sky{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}',
      '.oa-bar{position:sticky;top:0;z-index:3;display:flex;gap:10px;align-items:center;padding:14px 18px;background:linear-gradient(#07070d 55%,transparent)}',
      '.oa-bar input{flex:1;min-width:0;max-width:440px;margin:0 auto;padding:11px 18px;border-radius:99px;border:1px solid rgba(201,168,76,.4);background:rgba(10,10,18,.8);color:#F4EFE0;font:600 16px var(--R,Rajdhani,sans-serif);letter-spacing:1px}',
      '.oa-btn{min-width:44px;height:44px;padding:0 14px;border-radius:99px;border:1px solid rgba(201,168,76,.4);background:rgba(10,10,18,.8);color:#F0D98F;font:700 16px var(--R,Rajdhani,sans-serif);cursor:pointer}',
      '.oa-btn:hover,.oa-btn:focus-visible,.oa-bar input:focus-visible{border-color:#F0D98F;outline:2px solid #5DAFB5;outline-offset:2px}',
      '.oa-stage{position:relative;z-index:1;padding:0 18px 90px}',
      '.oa-orbit{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px;max-width:640px;margin:0 auto}',
      '.oa-door{position:relative;display:block;aspect-ratio:1;padding:0;border:2px solid var(--c);border-radius:22px;overflow:hidden;cursor:pointer;background:#0b0b14;box-shadow:0 0 28px -8px var(--c);transition:transform .25s,box-shadow .25s}',
      '.oa-door img{width:100%;height:100%;object-fit:cover;transition:transform .5s}',
      '.oa-door:hover,.oa-door:focus-visible{transform:translateY(-4px) scale(1.04);box-shadow:0 0 52px -4px var(--c);outline:none;z-index:2}',
      '.oa-door:hover img,.oa-door:focus-visible img{transform:scale(1.12)}',
      '.oa-name{position:absolute;left:0;right:0;bottom:0;padding:26px 6px 9px;text-align:center;font:700 16px var(--D,"Cinzel Decorative",serif);letter-spacing:2px;background:linear-gradient(transparent,rgba(5,5,10,.95));color:#fff}',
      '.oa-meter{position:absolute;left:12%;right:12%;top:8px;height:4px;border-radius:4px;background:rgba(0,0,0,.6);overflow:hidden}',
      '.oa-meter i{display:block;height:100%;background:var(--c)}',
      '.oa-hub{display:none}',
      '@media(min-width:900px) and (min-height:620px){',
      '.oa-orbit{display:block;position:relative;max-width:none;width:min(84vh,820px);height:min(84vh,820px)}',
      '.oa-orbit .oa-door{position:absolute;left:var(--x);top:var(--y);width:22%;height:22%;margin:-11% 0 0 -11%;border-radius:50%}',
      '.oa-orbit .oa-name{font-size:12px;letter-spacing:1px;padding-bottom:14px}',
      '.oa-orbit .oa-meter{left:30%;right:30%;top:7px}',
      '.oa-hub{display:flex;flex-direction:column;align-items:center;justify-content:center;position:absolute;left:50%;top:50%;width:34%;height:34%;transform:translate(-50%,-50%);border-radius:50%;border:1px solid rgba(201,168,76,.45);box-shadow:0 0 90px -20px #C9A84C inset}',
      '.oa-hub b{font:700 84px/1 var(--D,"Cinzel Decorative",serif);color:#F0D98F;animation:oa-breathe 5s ease-in-out infinite}',
      '.oa-hub span{font:700 16px var(--R,Rajdhani,sans-serif);letter-spacing:3px;color:#cfc6a8}}',
      '@keyframes oa-breathe{50%{transform:scale(1.08);text-shadow:0 0 34px #C9A84C}}',
      '.oa-head{display:flex;align-items:center;gap:16px;max-width:1080px;margin:0 auto 18px}',
      '.oa-head img{width:92px;height:92px;border-radius:50%;object-fit:cover;border:2px solid var(--c);box-shadow:0 0 34px -6px var(--c)}',
      '.oa-head h2{margin:0;font:700 30px var(--D,"Cinzel Decorative",serif);letter-spacing:3px;color:#fff}',
      '.oa-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px;max-width:1080px;margin:0 auto}',
      '.oa-tile{display:flex;flex-direction:column;align-items:center;gap:8px;padding:14px 6px 10px;border-radius:18px;border:1px solid rgba(201,168,76,.18);background:rgba(14,14,26,.82);color:#F4EFE0;text-decoration:none;text-align:center;font:700 13px/1.25 var(--R,Rajdhani,sans-serif);letter-spacing:1px;transition:transform .2s,border-color .2s}',
      '.oa-tile svg{width:58px;height:58px;transition:transform .6s}',
      '.oa-tile:hover,.oa-tile:focus-visible{transform:translateY(-4px);border-color:var(--c);outline:none}',
      '.oa-tile:hover svg,.oa-tile:focus-visible svg{transform:rotate(72deg) scale(1.1)}',
      '.oa-ring{fill:none;stroke:var(--c);stroke-width:1.2;opacity:.5}.oa-star{fill:none;stroke:var(--c);stroke-width:2;stroke-linejoin:round}.oa-core{fill:var(--c)}',
      '.oa-tile.oa-seen{background:linear-gradient(rgba(201,168,76,.16),rgba(14,14,26,.82))}.oa-tile.oa-seen .oa-star{fill:var(--c);fill-opacity:.22}',
      '#oa-film{position:fixed;inset:0;z-index:4;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.94)}',
      '#oa-film.oa-open{display:flex}#oa-film video{max-width:94vw;max-height:84vh;border-radius:14px}#oa-film .oa-btn{position:absolute;top:14px;right:18px}',
      '#oa-open{display:flex;align-items:center;justify-content:center;width:48px;height:48px;margin:4px auto;flex-shrink:0;border-radius:50%;border:2px solid #C9A84C;background:radial-gradient(#2a2440,#0a0a14);color:#F0D98F;font:700 22px var(--D,serif);cursor:pointer;box-shadow:0 0 18px -4px #C9A84C}',
      '#oa-open:focus-visible{outline:2px solid #5DAFB5;outline-offset:2px}',
      '#omega-drawer #oa-open{margin:8px auto 12px}',
      '@media(prefers-reduced-motion:reduce){#omega-atlas *{animation:none!important;transition:none!important}#omega-atlas.oa-open{animation:none}}'
    ].join('');
    document.head.appendChild(s);
  }

  function door(d, seen, i) {
    var b = el('button', 'oa-door'); b.type = 'button'; b.style.setProperty('--c', d.col);
    var img = el('img'); img.src = '/assets/agents/' + (ART[d.key] || 'ensemble') + '-640.webp'; img.alt = ''; img.decoding = 'async';
    var p = progress(pages(d), seen), meter = el('span', 'oa-meter'), fill = el('i');
    fill.style.width = (p.of ? p.hit / p.of * 100 : 0) + '%'; meter.appendChild(fill);
    var name = el('span', 'oa-name', d.label); if (d.lk) name.setAttribute('data-i18n', d.lk);
    b.appendChild(img); b.appendChild(meter); b.appendChild(name);
    b.title = d.label + ' · ' + p.hit + '/' + p.of;
    var a = Math.PI * 2 * i / doors.length;
    b.style.setProperty('--x', (50 + 38 * Math.sin(a)) + '%'); b.style.setProperty('--y', (50 - 38 * Math.cos(a)) + '%');
    b.addEventListener('click', function () { openDoor = d; render(); root.scrollTop = 0; var back = root.querySelector('[data-oa-back]'); if (back) back.focus(); });
    return b;
  }

  function tile(p, col, seen) {
    var a = el('a', 'oa-tile' + (seen.indexOf(path(p.href)) > -1 ? ' oa-seen' : ''));
    a.href = p.href; a.style.setProperty('--c', col);
    a.appendChild(sigil(p.id)); a.appendChild(el('span', '', p.label));
    a.addEventListener('click', function (e) {
      /* The dashboard is already underneath: reloading it would only reopen this map. */
      if (onDashboard() && p.href.indexOf('#') < 0 && path(p.href) === '/dashboard') e.preventDefault();
      close();
    });
    return a;
  }

  function render() {
    var seen = readSeen(), q = search.value.trim().toLowerCase();
    stage.textContent = '';
    if (q) {
      var grid = el('div', 'oa-grid'), done = {};
      doors.forEach(function (d) {
        pages(d).forEach(function (p) {
          if (done[p.href] || (p.label + ' ' + p.id).toLowerCase().indexOf(q) < 0) return;
          done[p.href] = 1; grid.appendChild(tile(p, d.col, seen));
        });
      });
      stage.appendChild(grid);
      return;
    }
    if (openDoor) {
      var head = el('div', 'oa-head'); head.style.setProperty('--c', openDoor.col);
      var back = el('button', 'oa-btn', '←'); back.type = 'button'; back.setAttribute('data-oa-back', ''); back.setAttribute('aria-label', 'All doors');
      back.addEventListener('click', function () { openDoor = null; render(); });
      var img = el('img'); img.src = '/assets/agents/' + (ART[openDoor.key] || 'ensemble') + '-640.webp'; img.alt = '';
      var title = el('h2', '', openDoor.label); if (openDoor.lk) title.setAttribute('data-i18n', openDoor.lk);
      head.appendChild(back); head.appendChild(img); head.appendChild(title);
      var list = el('div', 'oa-grid');
      pages(openDoor).forEach(function (p) { list.appendChild(tile(p, openDoor.col, seen)); });
      stage.appendChild(head); stage.appendChild(list);
      return;
    }
    var orbit = el('div', 'oa-orbit');
    var everything = [];
    doors.forEach(function (d, i) { orbit.appendChild(door(d, seen, i)); everything = everything.concat(pages(d)); });
    var total = progress(everything, seen), hub = el('div', 'oa-hub');
    hub.appendChild(el('b', '', 'Ω')); hub.appendChild(el('span', '', total.hit + ' / ' + total.of));
    hub.title = 'Places you have opened';
    orbit.appendChild(hub);
    stage.appendChild(orbit);
  }

  /* Star field: drifts while the atlas is open, one still frame under reduced motion, stopped when closed. */
  function paint() {
    var c = sky.getContext('2d'), w = sky.width, h = sky.height;
    c.clearRect(0, 0, w, h);
    stars.forEach(function (s) {
      if (!still) { s.y += s.z * 0.35; if (s.y > h) s.y = 0; }
      c.globalAlpha = 0.25 + s.z * 0.6; c.fillStyle = s.z > 0.8 ? '#F0D98F' : '#9fc8ff';
      c.fillRect(s.x, s.y, s.z * 2.4, s.z * 2.4);
    });
    raf = still ? 0 : requestAnimationFrame(paint);
  }
  function startSky() {
    sky.width = window.innerWidth; sky.height = window.innerHeight;
    stars = [];
    for (var i = 0; i < 150; i++) stars.push({ x: Math.random() * sky.width, y: Math.random() * sky.height, z: Math.random() });
    cancelAnimationFrame(raf); paint();
  }

  function playFilm() {
    var v = film.querySelector('video');
    if (!v.getAttribute('src')) v.src = '/assets/large/intro/omega-intro-film.mp4';
    film.classList.add('oa-open');
    var p = v.play(); if (p && p.catch) p.catch(function () { /* autoplay refused: the controls are visible */ });
  }
  function stopFilm() { film.querySelector('video').pause(); film.classList.remove('oa-open'); }

  function build() {
    root = el('div'); root.id = 'omega-atlas';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Omega atlas');
    sky = el('canvas'); sky.id = 'oa-sky'; sky.setAttribute('aria-hidden', 'true');
    var bar = el('div', 'oa-bar');
    var play = el('button', 'oa-btn', '▶'); play.type = 'button'; play.setAttribute('aria-label', 'Play the Omega film'); play.addEventListener('click', playFilm);
    search = el('input'); search.type = 'search'; search.placeholder = '⌕'; search.setAttribute('aria-label', 'Search every page');
    search.addEventListener('input', render);
    x = el('button', 'oa-btn'); x.type = 'button'; x.addEventListener('click', close);
    bar.appendChild(play); bar.appendChild(search); bar.appendChild(x);
    stage = el('div', 'oa-stage');
    film = el('div'); film.id = 'oa-film';
    var v = el('video'); v.controls = true; v.playsInline = true; v.preload = 'none';
    var fx = el('button', 'oa-btn', '✕'); fx.type = 'button'; fx.setAttribute('aria-label', 'Close the film'); fx.addEventListener('click', stopFilm);
    film.appendChild(v); film.appendChild(fx);
    root.appendChild(sky); root.appendChild(bar); root.appendChild(stage); root.appendChild(film);
    root.addEventListener('keydown', trap);
    document.body.appendChild(root);
  }

  function trap(e) {
    if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      if (film.classList.contains('oa-open')) stopFilm();
      else if (search.value) { search.value = ''; render(); }
      else if (openDoor) { openDoor = null; render(); }
      else close();
      return;
    }
    if (e.key !== 'Tab') return;
    var f = Array.prototype.filter.call(root.querySelectorAll('button,a[href],input,video'), function (n) { return n.offsetParent !== null || n.getClientRects().length; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  var lastFocus = null, overflow = '';
  function open(asHome) {
    if (!root) build();
    if (root.classList.contains('oa-open')) {
      if (asHome === true || !root.classList.contains('oa-home')) return;
      close(); /* asked for from the drawer while it is the home screen: bring it to the front */
    }
    lastFocus = document.activeElement; openDoor = null; search.value = '';
    overflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    var home = asHome === true;
    x.textContent = home ? 'Today →' : '✕'; x.setAttribute('aria-label', home ? 'Go to today' : 'Close');
    root.classList.toggle('oa-home', home);
    root.classList.add('oa-open'); render(); startSky();
    /* On arrival nothing steals focus or raises a phone keyboard. */
    if (!home && !window.matchMedia('(pointer: coarse)').matches) search.focus({ preventScroll: true });
  }
  function close() {
    if (!root || !root.classList.contains('oa-open')) return;
    stopFilm(); cancelAnimationFrame(raf); raf = 0;
    root.classList.remove('oa-open'); document.body.style.overflow = overflow;
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function trigger() {
    opener = el('button', '', 'Ω'); opener.type = 'button'; opener.id = 'oa-open';
    opener.setAttribute('aria-label', 'Open the Omega atlas'); opener.setAttribute('aria-haspopup', 'dialog'); opener.title = 'Atlas';
    opener.addEventListener('click', open);
    var drawer = document.getElementById('omega-drawer');
    if (drawer && window.matchMedia('(max-width: 760px)').matches) { drawer.insertBefore(opener, drawer.firstChild); return; }
    var head = document.querySelector('#omega-side .on-hb');
    if (head) head.parentNode.insertBefore(opener, head.nextSibling);
  }

  markHere();
  styles();
  trigger();
  window.OmegaAtlas = { open: function () { open(false); }, close: close };

  /* Home screen: open over the dashboard once the approval guard has revealed it (never before). */
  /* A first visit belongs to the dashboard: its guided tour (omega-tour.js) points at things this map would hide,
     so the map becomes home only once that tour has been finished or closed. */
  function toured() {
    try { return !!(localStorage.getItem('omega_tour_done_dashboard') || sessionStorage.getItem('omega_tour_done_dashboard')); }
    catch (e) { return false; }
  }
  function arrive() {
    if (!onDashboard() || !HOME_HASH[location.hash] || !toured()) return;
    if (document.body.classList.contains('omega-approved')) { open(true); return; }
    var wait = new MutationObserver(function () {
      if (!document.body.classList.contains('omega-approved')) return;
      wait.disconnect(); open(true);
    });
    wait.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
  arrive();
  /* Back to the dashboard from the browser's page cache is an arrival too. */
  window.addEventListener('pageshow', function (e) { if (e.persisted) arrive(); });
})();
