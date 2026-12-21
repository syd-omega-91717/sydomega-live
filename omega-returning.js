/* omega-returning.js -- returning members go straight to TODAY.
   Public pages (index, enter) send everyone to the sign-in door. A member who
   already holds a stored session does not need the door: the primary action
   becomes "OPEN TODAY" and /enter.html skips its animation.
   PRESENTATIONAL ONLY: this reads supabase-js's own stored session
   (sb-<ref>-auth-token) and decides a link target. It grants nothing -- the
   dashboard's approval guard (bg.js) and RLS still decide what a visitor sees,
   and an unapproved or expired session is sent on to pending/sign-in from
   there. Fails closed: any parse problem means "not signed in" and the page
   behaves exactly as before. */
(function () {
  'use strict';
  var TODAY = '/dashboard.html';
  function signedIn() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!/^sb-[a-z0-9]+-auth-token$/.test(k)) continue;
        var t = JSON.parse(localStorage.getItem(k) || 'null');
        var u = t && (t.user || (t.currentSession && t.currentSession.user));
        if (u && u.id) return true;
      }
    } catch (e) {}
    return false;
  }
  var yes = signedIn();
  window.OmegaReturning = { signedIn: yes, today: TODAY };
  if (!yes) return;
  if (/^\/enter(\.html)?$/.test(location.pathname)) { location.replace(TODAY); return; }
  function retarget() {
    var links = document.querySelectorAll('a[href="/enter.html"]');
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      a.setAttribute('href', TODAY);
      for (var n = a.firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 3 && /ENTER THE PLATFORM/i.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/ENTER THE PLATFORM/i, 'OPEN TODAY');
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', retarget); else retarget();
  /* the bottom dock is injected after load */
  if (window.MutationObserver) {
    var mo = new MutationObserver(retarget);
    mo.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(function () { mo.disconnect(); }, 8000);
  }
})();
