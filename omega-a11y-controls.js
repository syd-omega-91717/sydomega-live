/* =========================================================================
   Ω OMEGA — KEYBOARD-OPERABLE CLICK TARGETS
   =========================================================================

   WHY THIS EXISTS

   This estate drives a lot of navigation from a div carrying an onclick that
   assigns location.href to some page URL. A div is not focusable and does not
   fire a click on Enter, so every one of those is invisible to anyone who does
   not use a mouse -- a keyboard user, a switch user, most voice control, and
   anyone whose pointer is temporarily unavailable.

   NOTE: this paragraph deliberately describes that markup in prose instead of
   quoting it. scripts/vercel-build.sh scans every shipped .js for quoted
   absolute asset paths and fails the build when one does not resolve, and it
   does not strip comments. An illustrative placeholder path used to sit in
   this comment; the scanner read it as a real reference and broke PRODUCTION
   deploys for ten consecutive builds. Do not write a quoted absolute asset
   path inside a comment in any shipped file -- describe it instead.

   MEASURED (2026-09-06, rendered, not grepped): 51 keyboard-inaccessible
   click targets across 8 sampled pages -- 44 on dashboard.html and exactly 1
   on every other page. That 1 was the sidebar brand mark, which is now a real
   <a> in nav.js. This module covers the rest.

   WHY AT RUNTIME AND NOT IN THE MARKUP

   The alternative was editing ~145 elements across ~165 files. That is a
   sweep, and CLAUDE.md 8.1 is a catalogue of what estate-wide sweeps cost
   here. One module is reviewable in one diff and revertible in one commit,
   and it also covers markup injected later by other modules, which a
   source sweep never could.

   WHAT IT DOES NOT DO

   It does not invent interactivity. It only makes elements that ALREADY have
   a click handler reachable by the keyboard: an onclick attribute, or one of
   the LISTENED selectors below, whose handler is attached from script. An element that is
   already operable -- a native control, or a div someone gave both tabindex
   and a key handler -- is left completely alone.

   Focus visibility is not this module's job and is not duplicated here:
   bg.js already styles `[tabindex]:focus-visible` with a cyan outline, so
   anything this module makes focusable gets a visible ring for free.
   ========================================================================= */
(function () {
  'use strict';
  if (window.__omegaA11yControls) return;
  window.__omegaA11yControls = 1;

  /* Elements the browser already makes focusable and Enter/Space operable. */
  var NATIVE = { A: 1, BUTTON: 1, INPUT: 1, SELECT: 1, TEXTAREA: 1, SUMMARY: 1 };

  /* An onclick that sends the browser somewhere is a link; anything else that
     merely runs script is a button. The distinction is not cosmetic -- it sets
     what a screen reader announces and which keys are expected to activate it
     (ARIA: link = Enter only, button = Enter and Space). */
  /* Click targets wired with addEventListener, which no attribute reveals.
     Found by clicking every control on every page (2026-12-31). Each also has
     to show a pointer cursor, so a look-alike with no handler is not picked up. */
  var LISTENED = '#on-back,#on-logout,#omega-guardian-badge,div.mtab-btn,div.tab-btn,div.ag-card,' +
    'div.agent-card,div.agent-header,div.domain-card,div.elem-card,div.tech-card,div.mode-card,' +
    'div.ex-card,span.cat-chip,span.ci-tag,div.chip,div.mood-btn,div[data-lattice],g.onm-node';

  /* A backdrop that closes only when clicked itself is not a control. Giving it
     role=button also made it match button styling, which showed a closed dialog. */
  var BACKDROP = /event\.target\s*={2,3}\s*this/;

  var NAVIGATES = /location\s*\.\s*(href|assign|replace)|location\s*=|window\s*\.\s*open/;

  function alreadyOperable(el) {
    var ti = el.getAttribute('tabindex');
    var focusable = ti !== null && ti !== '-1';
    var keyed = el.hasAttribute('onkeydown') || el.hasAttribute('onkeypress');
    return focusable && keyed;
  }

  function onKey(ev) {
    var el = ev.currentTarget;
    var isLink = el.getAttribute('role') === 'link';
    if (ev.key === 'Enter') {
      ev.preventDefault();
      el.click();
      return;
    }
    /* Space activates a button but scrolls the page on a link, so honour the
       role rather than treating every upgraded element the same. */
    if (!isLink && (ev.key === ' ' || ev.key === 'Spacebar')) {
      ev.preventDefault();
      el.click();
    }
  }

  function upgrade(root) {
    var nodes;
    try { nodes = (root || document).querySelectorAll('[onclick],' + LISTENED); }
    catch (e) { return 0; }
    var n = 0;
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (NATIVE[el.tagName]) continue;
      if (el.hasAttribute('data-omega-kb')) continue;   /* already handled */
      if (alreadyOperable(el)) continue;                /* author did it properly */
      var code = el.getAttribute('onclick');
      if (code === null) {
        if (el.hasAttribute('role') || el.hasAttribute('tabindex')) continue;
        if (el.id !== 'omega-guardian-badge' && getComputedStyle(el).cursor !== 'pointer') continue;
      } else if (BACKDROP.test(code)) continue;

      el.setAttribute('data-omega-kb', '1');
      if (el.getAttribute('tabindex') === null) el.setAttribute('tabindex', '0');
      if (!el.getAttribute('role')) {
        el.setAttribute('role', NAVIGATES.test(code || '') ? 'link' : 'button');
      }
      /* A control with no accessible name is announced as just "link" or
         "button". Fall back to title, which this estate uses widely, before
         leaving one unnamed. */
      if (!el.getAttribute('aria-label') && !(el.textContent || '').trim() && el.title) {
        el.setAttribute('aria-label', el.title);
      }
      el.addEventListener('keydown', onKey);
      n++;
    }
    return n;
  }

  /* Modules inject markup well after DOMContentLoaded here (nav.js, the
     copilot, the emblem panel), so a single pass would miss whatever arrives
     late. Observe, but coalesce into one rAF so a chatty module cannot turn
     this into a hot loop. */
  var queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; upgrade(document); });
  }

  function start() {
    upgrade(document);
    try {
      new MutationObserver(schedule)
        .observe(document.body || document.documentElement, { childList: true, subtree: true });
    } catch (e) { /* observation is an enhancement; the first pass already ran */ }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }

  /* Exposed so a page that builds its own controls can re-run it directly
     rather than waiting for the observer. */
  window.OmegaA11yControls = { upgrade: upgrade };
})();
