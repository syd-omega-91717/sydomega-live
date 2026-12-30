/* Ω DOOR CUBE -- the whole platform as one object, mounted on gateway.html.

   A 3x3x3 cube whose front face holds up to nine doors of one nav section,
   ringed by every section, under a 9/9 seal that counts real days.

   One source of truth: window.OmegaAxis (nav.js). No page list, no section
   list and no figure lives here. Owner-only pages are listed only once bg.js
   has marked the owner (presentation only; RLS is the boundary).

   Only one face ever holds links, so hidden sides are never focusable. */
(function () {
  'use strict';
  if (window.OmegaDoorCube) return;
  var DAY = 86400000, PER = 9;

  /* Pages that only forward to another page: a door to one would list its
     destination twice. A test holds this to the files that really redirect. */
  var FORWARDS = ['command-center', 'command', 'security', 'settings', 'standing-dashboard'];

  /* Days to the next 9 September, and how far through that year-long cycle
     today is. UTC on calendar fields so a DST shift cannot lose a day. */
  function countdown(now) {
    var today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    var y = now.getFullYear();
    if (today > Date.UTC(y, 8, 9)) y++;
    var next = Date.UTC(y, 8, 9), prev = Date.UTC(y - 1, 8, 9);
    return { year: y, days: Math.round((next - today) / DAY), done: (today - prev) / (next - prev) };
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  var CSS = [
    '.lx{position:relative;margin:0 auto 34px;max-width:920px;width:100%;text-align:center;container-type:inline-size}',
    '.lx-seal{width:132px;height:132px;margin:0 auto 6px;border-radius:50%;display:grid;place-content:center;position:relative;isolation:isolate}',
    '.lx-seal::before{content:"";position:absolute;inset:0;border-radius:50%;z-index:-1;background:conic-gradient(#E2C86D calc(var(--done)*1turn),rgba(201,168,76,.16) 0);-webkit-mask:radial-gradient(circle,transparent 60px,#000 61px);mask:radial-gradient(circle,transparent 60px,#000 61px)}',
    '.lx-seal b{font:700 30px/1 var(--D,serif);color:#E2C86D}',
    '.lx-seal span{font:12px/1.6 var(--M,monospace);letter-spacing:2px;color:#CBD5DC}',
    '.lx-when{font:12px var(--M,monospace);letter-spacing:4px;color:#9AA8B2;margin-bottom:22px}',
    '.lx-doors{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-bottom:26px}',
    '.lx-door{--c:#C9A84C;min-width:92px;min-height:56px;padding:8px 14px;cursor:pointer;display:inline-flex;flex-direction:column;align-items:center;justify-content:center;border:0;background:color-mix(in srgb,var(--c) 12%,#07090F);color:#CBD5DC;font:12px var(--M,monospace);letter-spacing:1.5px;clip-path:polygon(12% 0,88% 0,100% 50%,88% 100%,12% 100%,0 50%)}',
    '.lx .lx-door i{display:block;font-style:normal;font-size:17px;color:var(--c)}',
    '.lx-door:hover,.lx-door[aria-pressed="true"]{background:color-mix(in srgb,var(--c) 30%,#07090F);color:#fff}',
    '.lx-door:focus-visible{outline:2px solid #fff;outline-offset:-6px}',
    '.lx-stage{--s:min(320px,80vw,82cqw);height:calc(var(--s) + 110px);perspective:1100px;display:grid;place-items:center}',
    '.lx-cube{width:var(--s);height:var(--s);position:relative;transform-style:preserve-3d;transition:transform .8s cubic-bezier(.2,.8,.2,1)}',
    '.lx-face{position:absolute;inset:0;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);gap:5px;padding:5px;background:#06080E;border:1px solid rgba(226,200,109,.35);backface-visibility:hidden}',
    '.lx .lx-cell{--c:#C9A84C;min-width:0;min-height:0;overflow-wrap:anywhere;hyphens:auto;display:flex;align-items:center;justify-content:center;padding:3px;overflow:hidden;font:600 12px/1.2 Rajdhani,"Roboto Condensed","Arial Narrow",sans-serif;font-stretch:condensed;letter-spacing:-.3px;text-align:center;text-decoration:none;color:#F1ECDD;background:linear-gradient(145deg,color-mix(in srgb,var(--c) 26%,#0B0F18),#0B0F18 70%);border:1px solid color-mix(in srgb,var(--c) 45%,transparent)}',
    '.lx a.lx-cell:hover,.lx a.lx-cell:focus-visible{border-color:#fff;outline:none;background:color-mix(in srgb,var(--c) 40%,#0B0F18)}',
    '.lx .lx-cell[data-blank]{font-size:22px;color:var(--c)}',
    '.lx-bar{display:flex;gap:14px;justify-content:center;align-items:center;flex-wrap:wrap;font:12px var(--M,monospace);letter-spacing:2px;color:#CBD5DC}',
    '.lx-bar button{min-height:40px;padding:8px 18px;cursor:pointer;background:none;color:#E2C86D;border:1px solid rgba(226,200,109,.4);font:inherit;letter-spacing:2px}',
    '.lx-bar button[hidden]{display:none}',
    '@media(max-width:480px){.lx .lx-cell{padding:1px;letter-spacing:-.9px}.lx-face{gap:2px;padding:2px}}',
    '@media(prefers-reduced-motion:reduce){.lx-cube{transition:none}}'
  ].join('');

  /* rotateY that brings side face k to the front is -90k */
  var FACES = ['translateZ(H)', 'rotateY(90deg) translateZ(H)', 'rotateY(180deg) translateZ(H)',
               'rotateY(-90deg) translateZ(H)', 'rotateX(90deg) translateZ(H)', 'rotateX(-90deg) translateZ(H)'];

  function blank(face, sec) {
    face.textContent = '';
    for (var i = 0; i < PER; i++) {
      var c = el('span', 'lx-cell', i === 4 ? '\u03A9' : sec.icon);
      c.setAttribute('data-blank', ''); c.style.setProperty('--c', sec.col);
      face.appendChild(c);
    }
    face.setAttribute('aria-hidden', 'true');
  }

  function fill(face, sec, list) {
    face.textContent = '';
    face.removeAttribute('aria-hidden');
    for (var i = 0; i < PER; i++) {
      var p = list[i], c;
      if (p) { c = el('a', 'lx-cell', p.label); c.href = p.href; }
      else { c = el('span', 'lx-cell', sec.icon); c.setAttribute('data-blank', ''); c.setAttribute('aria-hidden', 'true'); }
      c.style.setProperty('--c', sec.col);
      face.appendChild(c);
    }
  }

  function mount(host, axis) {
    var owner = !!(window.__omegaIsOwner || document.body.classList.contains('omega-owner'));
    var pages = axis.pages().filter(function (p) { return (owner || !p.owner) && FORWARDS.indexOf(p.href.slice(1, -5)) < 0; });
    var secs = axis.sections().filter(function (s) { return pages.some(function (p) { return p.section === s.key; }); });
    if (!secs.length) return false;

    host.textContent = '';
    host.className = 'lx';
    var cd = countdown(new Date());
    var seal = el('div', 'lx-seal');
    seal.style.setProperty('--done', cd.done.toFixed(4));
    seal.appendChild(el('b', null, '9/9'));
    seal.appendChild(el('span', null, '91717'));
    host.appendChild(seal);
    host.appendChild(el('div', 'lx-when', cd.days === 0 ? 'THE DAY IS TODAY'
      : cd.days + (cd.days === 1 ? ' DAY' : ' DAYS') + ' TO 9 SEPTEMBER ' + cd.year));

    var doors = el('div', 'lx-doors'); doors.setAttribute('role', 'group'); doors.setAttribute('aria-label', 'Sections');
    var stage = el('div', 'lx-stage'), cube = el('div', 'lx-cube'), faces = [];
    FACES.forEach(function (t) {
      var f = el('div', 'lx-face');
      f.style.transform = t.replace('H', 'calc(var(--s) / 2)');
      faces.push(f); cube.appendChild(f);
    });
    stage.appendChild(cube);

    var bar = el('div', 'lx-bar'), status = el('span'), more = el('button', null, 'TURN FOR MORE \u203A');
    status.setAttribute('role', 'status'); more.type = 'button';
    bar.appendChild(status); bar.appendChild(more);

    var turn = 0, front = 0, cur = null, page = 0, buttons = {};
    function show(sec, pg, spin) {
      var list = pages.filter(function (p) { return p.section === sec.key; });
      var total = Math.ceil(list.length / PER);
      cur = sec; page = pg % total;
      if (spin) turn++;
      front = turn % 4;
      faces.forEach(function (f, i) { if (i !== front) blank(f, sec); });
      fill(faces[front], sec, list.slice(page * PER, page * PER + PER));
      /* a slight tilt so it reads as a solid, not a flat grid */
      cube.style.transform = 'translateZ(calc(var(--s) / -2)) rotateX(-16deg) rotateY(' + (-14 - 90 * turn) + 'deg)';
      status.textContent = sec.label + ' \u00B7 ' + list.length + (list.length === 1 ? ' DOOR' : ' DOORS') +
        (total > 1 ? ' \u00B7 FACE ' + (page + 1) + ' OF ' + total : '');
      more.hidden = total < 2;
      Object.keys(buttons).forEach(function (k) { buttons[k].setAttribute('aria-pressed', String(k === sec.key)); });
    }

    secs.forEach(function (s) {
      var b = el('button', 'lx-door'); b.type = 'button'; b.style.setProperty('--c', s.col);
      var ic = el('i', null, s.icon); ic.setAttribute('aria-hidden', 'true');
      b.appendChild(ic); b.appendChild(document.createTextNode(s.label));
      b.addEventListener('click', function () { if (cur !== s) show(s, 0, true); });
      buttons[s.key] = b; doors.appendChild(b);
    });
    more.addEventListener('click', function () { show(cur, page + 1, true); });

    host.appendChild(doors); host.appendChild(stage); host.appendChild(bar);
    show(secs[0], 0, false);
    return true;
  }

  function boot() {
    var host = document.querySelector('[data-omega-door-cube]');
    if (!host) return;
    var style = el('style'); style.textContent = CSS; document.head.appendChild(style);
    /* nav.js is injected by bg.js, so it may publish after us */
    var tries = 0;
    (function wait() {
      if (window.OmegaAxis && window.OmegaAxis.pages) {
        mount(host, window.OmegaAxis);
        /* bg.js marks the owner after a profile read, often later than this */
        if (!document.body.classList.contains('omega-owner')) {
          var seen = new MutationObserver(function () {
            if (!document.body.classList.contains('omega-owner')) return;
            seen.disconnect();
            mount(host, window.OmegaAxis);
          });
          seen.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        }
        return;
      }
      if (++tries < 100) setTimeout(wait, 100);
    })();
  }

  window.OmegaDoorCube = { countdown: countdown, boot: boot };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
