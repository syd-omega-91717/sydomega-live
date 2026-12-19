/* Ω CALM NAVIGATOR — Calm mode's fold for omega-platform-navigator.html (a concept catalogue: 12 agent sections, ~36
   product cards, ~11,000px). Under html[data-omega-calm] each agent section shows only its header (name, domain, a
   concept count) and opens on a click; the existing agent filter buttons keep working and open the section they pick.
   Nothing is removed or rewritten: the cards stay in the DOM, with Calm off the sections render exactly as before and the
   added count/chevron are hidden. Built with DOM calls only; the section's own header element becomes the control.
   Undo: delete the <script> and <link> on the page and this file + css/omega-calm-navigator.css. */
(function () {
  'use strict';
  var root = document.documentElement;
  if (root.hasAttribute('data-omega-calm-navigator')) return;      /* NOT data-omega-calm: bg.js owns that switch */
  root.setAttribute('data-omega-calm-navigator', '1');

  function init() {
    if (!root.hasAttribute('data-omega-calm')) return;             /* Calm off: leave the page exactly as authored */
    var sections = [].slice.call(document.querySelectorAll('.agent-section'));
    if (!sections.length) return;

    function setOpen(sec, on) {
      sec.classList.toggle('calm-open', on);
      var b = sec.querySelector('.calm-fold-btn');
      if (b) b.setAttribute('aria-expanded', on ? 'true' : 'false');
    }

    sections.forEach(function (sec) {
      var h = sec.querySelector('.agent-header');
      if (!h || h.hasAttribute('data-calm-fold')) return;
      h.setAttribute('data-calm-fold', '1');
      /* Accordion pattern: the heading stays a heading and holds a real <button>, so the section is still reachable by
         heading and the control is keyboard-operable natively (a role=button on the header would flatten the h2). */
      var title = h.querySelector('.agent-title');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calm-fold-btn';
      if (title) {
        while (title.firstChild) btn.appendChild(title.firstChild);
        title.appendChild(btn);
      }
      var n = sec.querySelectorAll('.product-card').length;
      var meta = document.createElement('span');
      meta.className = 'calm-fold-meta';
      meta.textContent = n + (n === 1 ? ' concept' : ' concepts');
      var chev = document.createElement('span');
      chev.className = 'calm-fold-chev';
      chev.setAttribute('aria-hidden', 'true');
      h.appendChild(meta);
      h.appendChild(chev);
      function toggle() { setOpen(sec, !sec.classList.contains('calm-open')); }
      h.addEventListener('click', function (e) { if (!e.target.closest('.calm-fold-btn')) toggle(); });
      btn.addEventListener('click', toggle);
      setOpen(sec, false);
    });

    /* The page's own filter (omega-platform-filters.js) shows/hides sections; picking one agent opens it, "All" folds. */
    var bar = document.querySelector('.nav-bar');
    if (bar) bar.addEventListener('click', function (e) {
      var b = e.target.closest('.filter-btn');
      if (!b || !b.dataset.filterAgent) return;
      var which = b.dataset.filterAgent;
      sections.forEach(function (sec) { setOpen(sec, which !== 'all' && sec.dataset.agent === which); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
