/* ==========================================================================
   Ω SYD OMEGA 91717 — omega-services-core.js  (services.html only)

   SERVICES: one catalogue of what a member can ask the platform for, each
   with the member's own requests and their real status, each ending in the
   form that files a new one. Read-only; filing stays on its own page.

     CONSULTANCY  consult_requests      (RLS: own rows)  domain · status
     CONTRACTS    commission_contracts  (RLS: own rows)  reference · status
     TRAVEL       travel_journeys       (RLS: own rows)  destination

   Measured 2026-10-18: all three tables hold 0 rows; a member with none
   sees "none yet" and the action, never a sample request.
   ========================================================================== */
(function () {
  'use strict';
  if (window.OmegaServicesCore) return;

  var KINDS = [
    { id: 'consult', label: 'CONSULTANCY', glyph: '◇', table: 'consult_requests', cols: 'domain,status,created_at', href: '/consultancy.html', act: 'BOOK ADVICE',
      line: function (r) { return [r.domain, r.status]; } },
    { id: 'contract', label: 'CONTRACTS', glyph: '§', table: 'commission_contracts', cols: 'reference,counterparty,status,created_at', href: '/contracts.html', act: 'DRAFT A CONTRACT',
      line: function (r) { return [r.reference || r.counterparty, r.status]; } },
    { id: 'travel', label: 'TRAVEL', glyph: '✈︎', table: 'travel_journeys', cols: 'destination,purpose,created_at', href: '/travel.html', act: 'PLAN A JOURNEY',
      line: function (r) { return [r.destination, r.purpose]; } }
  ];

  function el(tag, cls, text, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  function style() {
    if (document.getElementById('osv-style')) return;
    var s = document.createElement('style');
    s.id = 'osv-style';
    s.textContent = [
      '.osv{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px clamp(14px,3vw,36px)}',
      '.osv-card{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;min-width:0;padding:12px 6px;border-radius:14px;border:1px solid rgba(212,175,55,.3);background:rgba(255,255,255,.03);transition:border-color .18s,transform .18s}',
      '.osv-card:hover,.osv-card:focus-within{border-color:var(--gold,#d4af37);transform:translateY(-2px)}',
      '.osv-h{display:flex;flex-direction:column;align-items:center;gap:6px;max-width:100%;font-family:var(--M,monospace);font-size:var(--fs-1,12px);color:var(--muted,#9aa)}',
      '.osv-h span:first-child{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;border:1px solid var(--gold,#d4af37);font-size:20px;color:var(--gold,#d4af37)}',
      '.osv-big{display:flex;align-items:baseline;gap:6px}',
      '.osv-big b{font-family:var(--R,sans-serif);font-size:20px;line-height:1;color:var(--ink,#eee)}',
      '.osv-big span,.osv-empty{font-family:var(--M,monospace);font-size:var(--fs-1,12px);color:var(--muted,#9aa)}',
      '.osv-li{display:flex;justify-content:space-between;gap:6px;align-self:stretch;padding-top:4px;border-top:1px solid rgba(255,255,255,.06);font-family:var(--R,sans-serif);font-size:var(--fs-2,14px);color:var(--ink,#eee)}',
      '.osv-li span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.osv-li small{font-family:var(--M,monospace);font-size:var(--fs-1,12px);color:var(--gold,#d4af37);text-transform:uppercase}',
      '.osv .osv-act{position:static!important;margin-top:auto;font-family:var(--M,monospace);font-size:var(--fs-1,12px);color:var(--gold,#d4af37);text-decoration:none}',
      /* The whole tile is the link. */
      '.osv .osv-act::after{content:"";position:absolute;inset:0;width:auto!important;height:auto!important;transform:none!important;background:none!important;border-radius:14px}',
      '@media(max-width:560px){.osv{margin:10px 6px}.osv-li{display:none}}'
    ].join('');
    document.head.appendChild(s);
  }

  function card(root, k, res) {
    var c = el('section', 'osv-card', null, root);
    c.setAttribute('data-kind', k.id);
    var h = el('div', 'osv-h', null, c);
    el('span', null, k.glyph, h).setAttribute('aria-hidden', 'true');
    el('span', null, k.label, h);
    if (res.error) {
      el('div', 'osv-empty', res.signedOut ? 'SIGN IN TO SEE YOUR REQUESTS' : 'REQUESTS UNAVAILABLE', c);
    } else {
      var rows = res.data || [];
      var big = el('div', 'osv-big', null, c);
      el('b', null, String(rows.length), big);
      el('span', null, rows.length ? 'YOURS' : 'NONE YET', big);
      rows.slice(0, 3).forEach(function (r) {
        var parts = k.line(r), li = el('div', 'osv-li', null, c);
        el('span', null, parts[0] || '—', li);
        el('small', null, parts[1] || String(r.created_at || '').slice(0, 10), li);
      });
    }
    var a = el('a', 'osv-act', k.act + ' ↗', c);
    a.href = k.href;
  }

  /* The shared "Start here" module strip (omega-calm-hubs.js) mounts under the title, between the member and the services.
     On this page it sits after the service tiles as "More modules"; every link in it stays. */
  function moveStrip() {
    var after = document.querySelector('.svc-wrap');
    if (!after) return;
    function move() {
      var strip = document.getElementById('calm-hub');
      if (!strip) return false;
      var h = document.getElementById('calm-hub-h');
      if (h) h.textContent = 'More modules';
      after.parentNode.insertBefore(strip, after.nextSibling);
      return true;
    }
    if (move()) return;
    var mo = new MutationObserver(function () { if (move()) mo.disconnect(); });
    mo.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(function () { mo.disconnect(); }, 12000);
  }

  async function boot() {
    moveStrip();
    var root = document.querySelector('[data-omega-services-core]');
    if (!root) return;
    var sb = null;
    try { sb = window.OmegaSB && window.OmegaSB.get ? await window.OmegaSB.get() : (window.__omegaSb || null); } catch (e) { sb = null; }
    if (!sb) return;
    var s = null;
    try { s = (await sb.auth.getSession()).data.session; } catch (e) { s = null; }
    style();
    root.classList.add('osv');
    var uid = s && s.user ? s.user.id : null;
    var res = await Promise.all(KINDS.map(function (k) {
      if (!uid) return Promise.resolve({ error: true, signedOut: true });
      return sb.from(k.table).select(k.cols).eq('user_id', uid).order('created_at', { ascending: false }).limit(50);
    }));
    root.textContent = '';
    KINDS.forEach(function (k, i) { card(root, k, res[i]); });
  }

  window.OmegaServicesCore = { kinds: KINDS.map(function (k) { return k.id; }) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
