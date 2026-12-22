/* Ω KPI RINGS — a number that IS a proportion ("40%", "3/5") is also drawn as a filling ring, on every page (bg.js, Calm
   mode). It adds no data: the ring is read from the figure the page already shows, and follows it when the page changes it.
   Anything else (counts, money, "0d", over 100%) is left alone. Text is never rewritten, only a class and a CSS variable. */
(function () {
  'use strict';
  if (window.OmegaKpiRings) return;
  var SEL = '.kpi-n,.kpi-val,.kpi-value,.stat-val,.stat-n,.stat-num,.kpi>:first-child,.kpi-card>:first-child';

  /* -> 0..100, or null when the text is not a proportion. */
  function ratio(text) {
    var t = String(text == null ? '' : text).trim();
    var m = /^(\d+(?:\.\d+)?)\s*%$/.exec(t);
    if (m) return +m[1] <= 100 ? +m[1] : null;
    m = /^(\d+)\s*\/\s*(\d+)$/.exec(t);
    if (m && +m[2] > 0 && +m[2] <= 1000 && +m[1] <= +m[2]) return 100 * m[1] / m[2];
    return null;
  }
  window.OmegaKpiRings = { ratio: ratio };
  if (typeof document === 'undefined' || !document.documentElement) return;

  function paint() {
    if (!document.documentElement.hasAttribute('data-omega-calm')) return;
    var list = document.querySelectorAll(SEL);
    for (var i = 0; i < list.length; i++) {
      var n = list[i], p = n.children.length ? null : ratio(n.textContent);
      if (p === null) { if (n.classList.contains('okr')) { n.classList.remove('okr'); n.style.removeProperty('--okr'); } continue; }
      var v = p.toFixed(1);
      if (n.style.getPropertyValue('--okr') !== v) n.style.setProperty('--okr', v);
      if (!n.classList.contains('okr')) n.classList.add('okr');
    }
  }
  var queued = 0;
  function schedule() { if (!queued) queued = setTimeout(function () { queued = 0; paint(); }, 250); }
  function start() {
    var st = document.createElement('style');
    st.id = 'okr-style';
    st.textContent = '@property --okr-now{syntax:"<number>";inherits:false;initial-value:0}' +
      'html[data-omega-calm] .okr{--okr-now:var(--okr,0);display:grid!important;place-items:center;width:92px;height:92px;margin-left:auto!important;margin-right:auto!important;' +
      'border-radius:50%;font-size:20px!important;position:relative;isolation:isolate;transition:--okr-now .9s cubic-bezier(.2,.8,.2,1)}' +
      'html[data-omega-calm] .okr::before{content:"";position:absolute;inset:0;border-radius:50%;z-index:-1;' +
      'background:conic-gradient(var(--kc,var(--gold,#C9A84C)) calc(var(--okr-now)*1%),rgba(255,255,255,.09) 0);' +
      '-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 8px),#000 calc(100% - 7px));mask:radial-gradient(farthest-side,transparent calc(100% - 8px),#000 calc(100% - 7px))}' +
      '@media (prefers-reduced-motion:reduce){html[data-omega-calm] .okr{transition:none}}';
    document.head.appendChild(st);
    paint();
    new MutationObserver(schedule).observe(document.body, { childList: true, characterData: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
