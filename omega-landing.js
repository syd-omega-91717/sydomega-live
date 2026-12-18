/* Signed-in members land on Today. Reads only the existing supabase session key (expiry checked); a member who wants the
   public page can open /?landing. A signed-out, expired or unreadable session leaves this page exactly as it was. */
(function(){try{if(/[?&]landing\b/.test(location.search))return;var t=JSON.parse(localStorage.getItem('sb-ydqhzvvoyufiiqvzcjns-auth-token')||'null');
var e=t&&(t.expires_at||(t.currentSession&&t.currentSession.expires_at));if(t&&(t.access_token||t.currentSession)&&e&&e*1000>Date.now()+60000)location.replace('/dashboard.html#today');}catch(x){}})();
