/* ==========================================================================
   Ω SYD OMEGA 91717 — SOVEREIGN NOTIFICATION ENGINE
   Polls for new notifications. Displays badge + toast + notification centre.
   Inspired by Discord notification batching + iOS notification grouping.
   ========================================================================== */
(function(){
  if(window.__omegaNotifyActive) return;
  window.__omegaNotifyActive=true;

  var _count=0;
  var _notifPanel=null;
  var _pollTimer=null;
  var _pollInFlight=false;
  var _pollStarted=false;
  var _notifTrigger=null;

  /* No direct INSERT grant exists on public.notifications today -- only the
     five owner-gated SECURITY DEFINER trigger functions in
     omega_notify_triggers.sql write rows, and every message they insert is a
     static literal. So message/content aren't attacker-controlled yet, same
     as omega-live.js's activity_feed ticker before it was fixed. Escaped
     defensively for the same reason: this widget is loaded by bg.js on
     every page, and a future write path (a member-triggered event, a richer
     notification body) would otherwise re-open the same stored-XSS shape
     already fixed elsewhere (approvals.html, sovereigns.html, graph.html). */
  function esc(v) { return window.OmegaEsc ? OmegaEsc.esc(v) : ''; }

  /* ── BADGE (injected into side nav) ─────────────────────────── */
  function updateBadge(n){
    var badge=document.getElementById('omega-notif-badge');
    if(!badge){
      badge=document.createElement('button');
      badge.type='button';
      badge.id='omega-notif-badge';
      badge.style.cssText='position:fixed;top:16px;right:16px;z-index:500;background:var(--crim,#C4453C);color:#fff;font-family:var(--M,\'Courier Prime\',monospace);font-size:12px;font-weight:bold;width:18px;height:18px;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 2px 8px rgba(139,0,0,.5)';
      badge.setAttribute('aria-label','Open notifications');
      badge.setAttribute('aria-haspopup','dialog');
      badge.setAttribute('aria-controls','omega-notif-panel');
      badge.addEventListener('click',togglePanel);
      document.body.appendChild(badge);
    }
    badge.textContent=n>99?'99+':n;
    badge.setAttribute('aria-label',n+' unread notifications. Open notification centre.');
    badge.style.display=n>0?'flex':'none';
    /* The badge is fixed at the top-right, where the page's own top row (the breadcrumb tabs) runs edge to edge on a phone; it covered the
       last tab (at any width: the bar pins to the top once the page scrolls). While it shows, that row gets a right margin that clears it. */
    if(n>0)document.documentElement.setAttribute('data-omega-notif','1');else document.documentElement.removeAttribute('data-omega-notif');
    if(!document.getElementById('omega-notif-gutter')){
      var gs=document.createElement('style');gs.id='omega-notif-gutter';
      gs.textContent='html[data-omega-notif] .omega-workspace{margin-right:68px;min-width:0;width:calc(100% - 68px);max-width:calc(100% - 68px);box-sizing:border-box}';
      (document.head||document.documentElement).appendChild(gs);
    }
  }

  /* ── TOAST ───────────────────────────────────────────────────── */
  function showToast(msg,type){
    var col={info:'var(--cyan,#00E5FF)',success:'var(--green,#3fb27f)',warning:'var(--solar,#E2C86D)',error:'var(--crim,#C4453C)'}[type||'info'];
    var t=document.createElement('div');
    t.setAttribute('role','alert');t.setAttribute('aria-live','polite');
    t.style.cssText='position:fixed;bottom:100px;right:16px;z-index:5000;min-width:240px;max-width:320px;background:#0A0A0F;border:1px solid '+col.replace('var','').replace(/[()]/g,'')+'33;border-left:3px solid '+col+';border-radius:2px;padding:10px 14px;box-shadow:0 8px 24px rgba(0,0,0,.5);animation:slideIn .25s ease';
    if(!document.getElementById('notif-kf')){var kf=document.createElement('style');kf.id='notif-kf';kf.textContent='@keyframes slideIn{from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:none}}';document.head.appendChild(kf);}
    t.innerHTML='<div style="font-family:var(--M,\'Courier Prime\',monospace);font-size:12px;letter-spacing:2px;color:'+col+';margin-bottom:4px">\u03A9 NOTIFICATION</div>'
      +'<div style="font-size:12px;color:#e9e6dc;line-height:1.5">'+esc(msg)+'</div>';
    document.body.appendChild(t);
    setTimeout(function(){if(t.parentNode)document.body.removeChild(t);},4500);
  }

  /* ── NOTIFICATION PANEL ──────────────────────────────────────── */
  function buildPanel(notifs){
    var p=document.createElement('div');
    p.id='omega-notif-panel';
    p.setAttribute('role','dialog');p.setAttribute('aria-label','Notifications');
    p.style.cssText='position:fixed;top:50px;right:16px;z-index:4999;width:min(360px,90vw);background:#0A0A0F;border:1px solid rgba(201,168,76,.25);border-radius:4px;box-shadow:0 16px 48px rgba(0,0,0,.6);overflow:hidden';
    p.innerHTML='<div style="padding:12px 16px;border-bottom:1px solid rgba(201,168,76,.12);display:flex;align-items:center;justify-content:space-between">'
      +'<span style="font-family:var(--D,\'Cinzel Decorative\',serif);font-size:12px;color:var(--gold,#C9A84C)">\u03A9 NOTIFICATIONS</span>'
      +'<button type="button" class="omega-notif-close" style="font-family:var(--M,\'Courier Prime\',monospace);font-size:12px;color:rgba(138,134,118,.5);background:none;border:none;cursor:pointer" aria-label="Close notifications">\u00d7 CLOSE</button>'
    +'</div>'
    +'<div style="max-height:50vh;overflow-y:auto">'
    +(!notifs.length?'<div style="padding:20px;text-align:center;font-family:var(--M,\'Courier Prime\',monospace);font-size:12px;color:rgba(138,134,118,.4)">NO NOTIFICATIONS</div>'
    :notifs.map(function(n){
      var col={gate_unlock:'var(--gold,#C9A84C)',access_granted:'var(--green,#3fb27f)',trial_start:'var(--cyan,#00E5FF)',task_complete:'var(--purple,#9B6BF0)',system:'var(--muted,#8a8676)'}[n.notification_type]||'var(--gold,#C9A84C)';
      var ts=new Date(n.created_at||Date.now()).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}).toUpperCase();
      return '<div style="padding:12px 16px;border-bottom:1px solid rgba(201,168,76,.05);'+(n.read_at?'opacity:.55':'')+'transition:.12s" class="omega-notif-row">'
        +'<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">'
          +(n.read_at?'':'<span style="width:6px;height:6px;border-radius:50%;background:'+col+';flex-shrink:0"></span>')
          +'<span style="font-family:var(--M,\'Courier Prime\',monospace);font-size:12px;letter-spacing:1.5px;color:'+col+'">'+esc(String(n.notification_type||'').toUpperCase().replace(/_/g,' '))+'</span>'
          +'<span style="font-family:var(--M,\'Courier Prime\',monospace);font-size:12px;color:rgba(138,134,118,.5);margin-left:auto">'+esc(ts)+'</span>'
        +'</div>'
        +'<div style="font-size:12px;line-height:1.6;color:#e9e6dc">'+esc(String(n.message||n.content||'').slice(0,120))+'</div>'
        +'</div>';
    }).join(''))
    +'</div>'
    +'<div style="padding:10px 16px;border-top:1px solid rgba(201,168,76,.08);text-align:center">'
      +'<a href="/notifications.html" style="font-family:var(--M,\'Courier Prime\',monospace);font-size:12px;letter-spacing:2px;color:var(--cyan,#00E5FF);text-decoration:none">VIEW ALL NOTIFICATIONS \u2192</a>'
    +'</div>';
    /* Listeners and a :hover rule instead of inline on*= attributes, which a
       script-src without 'unsafe-inline' refuses. */
    var close=p.querySelector('.omega-notif-close');
    if(close)close.addEventListener('click',function(){
      p.remove();
      restorePanelFocus();
    });
    p.addEventListener('keydown',function(ev){
      if(ev.key==='Escape'){
        p.remove();
        restorePanelFocus();
      }
    });
    if(!document.getElementById('omega-notif-row-style')){
      var st=document.createElement('style');st.id='omega-notif-row-style';
      st.textContent='#omega-notif-panel .omega-notif-row:hover{background:rgba(201,168,76,.03)}';
      document.head.appendChild(st);
    }
    return p;
  }

  function restorePanelFocus(){
    if(_notifTrigger && _notifTrigger.isConnected && _notifTrigger.style.display!=='none'){
      _notifTrigger.focus();return;
    }
    var main=document.getElementById('main-content')||document.querySelector('main');
    if(main){if(!main.hasAttribute('tabindex'))main.setAttribute('tabindex','-1');main.focus();}
  }

  function togglePanel(){
    var existing=document.getElementById('omega-notif-panel');
    if(existing){existing.remove();restorePanelFocus();return;}
    if(!window.__omegaSb){return;}
    _notifTrigger=document.activeElement;
    window.__omegaSb.auth.getSession().then(function(r){
      var s=r.data&&r.data.session;if(!s)return;
      return window.__omegaSb.from('notifications').select('*').eq('user_id',s.user.id).order('created_at',{ascending:false}).limit(20);
    }).then(function(r){
      if(!r)return;
      var notifs=r.data||[];
      var panel=buildPanel(notifs);
      document.body.appendChild(panel);
      var close=panel.querySelector('.omega-notif-close');
      if(close)close.focus();
      /* Mark as read */
      if(notifs.some(function(n){return!n.read_at;})){
        window.__omegaSb.auth.getSession().then(function(r2){
          var s=r2.data&&r2.data.session;if(!s)return;
          /* Clear the badge only if the write actually landed. Supabase
             resolves {data:null,error} rather than rejecting, so the old
             no-argument .then() zeroed the count on failure too and the unread
             badge reappeared on the next page load (CLAUDE.md 8.1 class 1). */
          window.__omegaSb.from('notifications').update({read_at:new Date().toISOString()}).eq('user_id',s.user.id).is('read_at',null).then(function(res){
            if(res&&res.error){console.warn('[OmegaNotify] mark-read failed:',res.error.message);return;}
            updateBadge(0);_count=0;
          });
        });
      }
    }).catch(function(e){ console.warn('[Omega] non-critical async operation failed:', e); });
    /* Close on outside click */
    setTimeout(function(){
      document.addEventListener('click',function handler(e){
        var panel=document.getElementById('omega-notif-panel');
        var badge=document.getElementById('omega-notif-badge');
        if(panel&&!panel.contains(e.target)&&e.target!==badge){panel.remove();document.removeEventListener('click',handler);}
      });
    },100);
  }

  /* ── POLL for unread count ──────────────────────────────────── */
  function poll(){
    if(_pollInFlight || document.hidden || !window.__omegaSb) return Promise.resolve();
    _pollInFlight=true;
    return window.__omegaSb.auth.getSession().then(function(r){
      var s=r.data&&r.data.session;if(!s)return null;
      return window.__omegaSb.from('notifications').select('id',{count:'exact'}).eq('user_id',s.user.id).is('read_at',null);
    }).then(function(r){
      if(!r)return;
      var n=r.count||0;
      if(n!==_count){
        var prev=_count;
        _count=n;updateBadge(n);
        if(n>prev){showToast('You have '+n+' new notification'+(n>1?'s':''),'info');}
      }
    }).catch(function(e){ console.warn('[Omega] non-critical async operation failed:', e); })
      .then(function(){_pollInFlight=false;});
  }

  /* One visibility-aware scheduler: repeated omega:populated events cannot
     create duplicate intervals, slow requests cannot overlap, and hidden tabs
     stop spending requests until the member returns. */
  function schedulePoll(delay){
    if(_pollTimer){clearTimeout(_pollTimer);_pollTimer=null;}
    if(!_pollStarted || document.hidden)return;
    _pollTimer=setTimeout(function(){
      _pollTimer=null;
      poll().then(function(){schedulePoll(30000);});
    },delay);
  }
  function startPolling(){
    if(_pollStarted)return;
    _pollStarted=true;
    schedulePoll(2000);
  }
  document.addEventListener('omega:populated',startPolling);
  document.addEventListener('visibilitychange',function(){
    if(document.hidden){
      if(_pollTimer){clearTimeout(_pollTimer);_pollTimer=null;}
      return;
    }
    if(_pollStarted)schedulePoll(0);
  });

  window.OmegaNotify={poll:poll,showToast:showToast,togglePanel:togglePanel};
})();
