/* ==========================================================================
   Ω SYD OMEGA 91717 — MEMBER-COLLAPSIBLE PANELS (omega-collapse.js)

   Blueprint 168 asked for the interface to adapt its information density. Measured on 2026-11-23, the platform's density profiles move page
   height by 0-0.2% and a shared spacing override by -4% to +2%, so a density switch built from CSS would do almost nothing; density changes
   when panels are shown or hidden. This is that control, and it is the member's own: nothing here adapts covertly.

   Mark any panel `data-collapsible="<id>"` and give it a heading as a direct child (h2 or h3). This module adds a button to that heading;
   pressing it hides the rest of the panel and leaves the heading, so the panel can always be reopened. Nothing starts collapsed.

   Store:  omega_collapsed  {"<id>": true}   only collapsed panels are recorded; an empty object is removed.
           A layout preference of this browser, so omega-member-state.js lists it in SKIP beside omega_text and omega_font.
   ========================================================================== */
(function () {
  'use strict';
  if (window.OmegaCollapse) return;

  var KEY = 'omega_collapsed';

  function read() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; }
  }
  function write(map) {
    try {
      var any = false, k;
      for (k in map) if (map[k] === true) { any = true; break; }
      if (any) localStorage.setItem(KEY, JSON.stringify(map)); else localStorage.removeItem(KEY);
      return true;
    } catch (e) { return false; }
  }

  function css() {
    if (document.getElementById('omega-collapse-css')) return;
    var s = document.createElement('style'); s.id = 'omega-collapse-css';
    s.textContent =
      '[data-collapsible][data-collapsed="true"]>:not(.oclp-head){display:none!important}' +
      '.oclp-head{position:relative;display:flex;align-items:center;justify-content:space-between;gap:10px;padding-right:40px}' +
      '.oclp-head>svg{flex:0 0 auto}' +
      /* Out of flow, so the heading keeps its own height: the 44px target hangs off its right edge. */
      '.oclp-btn{position:absolute;right:-10px;top:50%;margin:-22px 0 0;box-sizing:border-box;width:44px;height:44px;padding:0;display:inline-flex;align-items:center;justify-content:center;' +
        'font-family:var(--M,"Courier Prime",monospace);font-size:16px;line-height:1;color:var(--gold,#C9A84C);background:none;border:0;border-radius:8px;cursor:pointer}' +
      '.oclp-btn:hover{background:rgba(201,168,76,.14)}' +
      '.oclp-btn:focus-visible{outline:2px solid var(--cyan,#00E5FF);outline-offset:-2px}';
    document.head.appendChild(s);
  }

  function title(head) {
    /* The heading's own words, never the button's glyph that this module appends to it. */
    var span = head.querySelector('span'), t = '';
    if (span) t = span.textContent || '';
    else for (var i = 0; i < head.childNodes.length; i++) if (head.childNodes[i].nodeType === 3) t += head.childNodes[i].nodeValue;
    return t.replace(/\s+/g, ' ').trim() || 'panel';
  }

  function apply(box, collapsed) {
    box.setAttribute('data-collapsed', collapsed ? 'true' : 'false');
    var b = box.querySelector(':scope > .oclp-head > .oclp-btn');
    if (!b) return;
    var name = title(b.parentNode);
    b.textContent = collapsed ? '+' : '−';
    b.setAttribute('aria-expanded', String(!collapsed));
    b.setAttribute('aria-label', (collapsed ? 'Show ' : 'Hide ') + name);
  }

  function enhance(box) {
    if (box.getAttribute('data-collapse-ready')) return;
    var head = box.querySelector(':scope > h2, :scope > h3');
    var id = box.getAttribute('data-collapsible');
    if (!head || !id) return;
    box.setAttribute('data-collapse-ready', '1');
    head.classList.add('oclp-head');
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'oclp-btn';
    b.addEventListener('click', function () {
      var map = read(), next = box.getAttribute('data-collapsed') !== 'true';
      if (next) map[id] = true; else delete map[id];
      if (!write(map)) return;                       // storage refused: do not show a state that will not stay
      apply(box, next);
    });
    head.appendChild(b);
    apply(box, read()[id] === true);
  }

  function mount() {
    css();
    document.querySelectorAll('[data-collapsible]').forEach(function (b) { try { enhance(b); } catch (e) { console.warn('[collapse]', e); } });
  }

  window.OmegaCollapse = { mount: mount, collapsed: function () { return read(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
