/* Ω SYD OMEGA 91717 — DOMAIN HUB WORKSPACES
   Consolidates mapped specialist routes into persistent domain workspaces.
   Curated specialist routes open inside their canonical workspace through OmegaPanels.
   Unmeasured, protected and ambiguous routes remain standalone. Original URLs stay valid.
   This is a presentation/navigation layer only; authorization and data authority stay
   in each original page, its server-side APIs, Supabase RLS and Edge Functions.
*/
(function(){
  'use strict';
  if(window.__omegaDomainHubsLoaded) return;
  window.__omegaDomainHubsLoaded=true;

  var params=new URLSearchParams(window.location.search);
  var currentPath=decodeURIComponent(window.location.pathname.split('/').pop()||'index.html');
  if(!currentPath.endsWith('.html')) currentPath='index.html';
  currentPath=currentPath.toLowerCase();
  var HUB_PATHS=[
    'dashboard.html','profile.html','ascend.html','cosmos.html','vault.html',
    'order.html','life.html','services.html','intel.html','sovereign-ai.html',
    'govern.html','invest.html','achieve.html','media.html'
  ];
  var embedded=params.get('omega_embed')==='1';
  if(!embedded && window.parent!==window){
    try{
      var parentPath=(window.parent.location.pathname.split('/').pop()||'').toLowerCase();
      embedded=window.parent.location.origin===window.location.origin && HUB_PATHS.indexOf(parentPath)!==-1;
    }catch(error){}
  }
  var PROTECTED_ROUTE_STEMS={
    '404':1,'500':1,offline:1,maintenance:1,login:1,signup:1,
    account:1,approvals:1,contracts:1,'control-center':1,'control-plane':1,'graph-admin':1,
    kyc:1,portfolio:1,privacy:1,security:1,settings:1,
    subscriptions:1,terms:1,treasury:1,wallet:1
  };
  if(embedded && PROTECTED_ROUTE_STEMS[currentPath.replace(/\.html$/i,'')]){
    try{
      var standalone=new URL(window.location.href);
      standalone.searchParams.delete('omega_embed');
      standalone.searchParams.delete('omega_hub');
      standalone.searchParams.delete('omega_module');
      standalone.searchParams.delete('omega_module_query');
      if(window.top.location.origin===window.location.origin)
        window.top.location.replace(standalone.toString());
    }catch(error){}
    return;
  }

  function markEmbedded(){
    document.documentElement.classList.add('omega-embedded');
    if(document.body) document.body.classList.add('omega-embedded');
  }
  function reportFrameHeight(){
    if(window.parent===window) return;
    var height=Math.max(
      document.documentElement ? document.documentElement.scrollHeight : 0,
      document.body ? document.body.scrollHeight : 0
    );
    window.parent.postMessage({type:'omega-domain-hub:height',height:Math.ceil(height)},window.location.origin);
  }

  if(embedded){
    markEmbedded();
    function preserveEmbeddedNavigation(element,attribute){
      if(!element) return;
      var target=element.getAttribute('target')||'_self';
      if(target.toLowerCase()!=='_self') return;
      var raw=element.getAttribute(attribute);
      if(!raw || raw.charAt(0)==='#' || /^(mailto:|tel:|javascript:|data:|blob:)/i.test(raw)) return;
      try{
        var url=new URL(raw,window.location.href);
        if(url.origin!==window.location.origin) return;
        var stem=(url.pathname.split('/').pop()||'').replace(/\.html$/i,'').toLowerCase();
        if(PROTECTED_ROUTE_STEMS[stem]){
          element.setAttribute('target','_blank');
          element.setAttribute('rel','noopener noreferrer');
          return;
        }
        if(url.pathname==='/' || url.pathname.toLowerCase().endsWith('.html')){
          url.searchParams.set('omega_embed','1');
          element.setAttribute(attribute,url.pathname+url.search+url.hash);
        }
      }catch(error){}
    }
    window.addEventListener('click',function(event){
      if(event.defaultPrevented) return;
      var link=event.target && event.target.closest ? event.target.closest('a[href]') : null;
      if(link && !link.hasAttribute('onclick')) preserveEmbeddedNavigation(link,'href');
    },false);
    window.addEventListener('submit',function(event){
      if(event.defaultPrevented) return;
      var form=event.target;
      if(form && form.tagName==='FORM' && !form.hasAttribute('onsubmit')) preserveEmbeddedNavigation(form,'action');
    },false);
    window.addEventListener('load',reportFrameHeight,{once:true});
    window.addEventListener('resize',reportFrameHeight,{passive:true});
    if(window.ResizeObserver){
      var observer=new ResizeObserver(reportFrameHeight);
      if(document.documentElement) observer.observe(document.documentElement);
      if(document.body) observer.observe(document.body);
    }
    requestAnimationFrame(reportFrameHeight);
    return;
  }

  if(!embedded && HUB_PATHS.indexOf(currentPath)===-1) return;

  function humanize(value){
    return String(value||'').replace(/\.html$/i,'').replace(/[-_]+/g,' ')
      .replace(/\b[a-z]/g,function(letter){return letter.toUpperCase();});
  }
  function clear(node){
    while(node.firstChild) node.removeChild(node.firstChild);
  }
  function make(tag,className,textValue){
    var node=document.createElement(tag);
    if(className) node.className=className;
    if(textValue!==undefined) node.textContent=textValue;
    return node;
  }
  function updateAddress(path,moduleQuery,moduleHash,routeHash){
    try{
      var url=new URL(window.location.href);
      if(path) url.searchParams.set('omega_module',path);
      else url.searchParams.delete('omega_module');
      if(moduleQuery) url.searchParams.set('omega_module_query',moduleQuery);
      else url.searchParams.delete('omega_module_query');
      if(moduleHash) url.searchParams.set('omega_module_hash',moduleHash);
      else url.searchParams.delete('omega_module_hash');
      url.hash=routeHash!==undefined?routeHash:(moduleHash||'');
      window.history.replaceState({omegaHub:true},'',url.pathname+url.search+url.hash);
    }catch(error){}
  }

  var panelsLoader=null;
  function ensureOmegaPanels(){
    if(window.OmegaPanels&&typeof window.OmegaPanels.open==='function') return Promise.resolve(window.OmegaPanels);
    if(panelsLoader) return panelsLoader;
    panelsLoader=new Promise(function(resolve,reject){
      var existing=Array.prototype.slice.call(document.querySelectorAll('script[src]')).filter(function(script){
        try{return new URL(script.src,window.location.href).pathname.endsWith('/omega-panels.js');}catch(error){return false;}
      })[0];
      var settled=false,timer=window.setTimeout(fail,12000);
      function done(){
        if(settled)return;
        if(window.OmegaPanels&&typeof window.OmegaPanels.open==='function'){
          settled=true;window.clearTimeout(timer);resolve(window.OmegaPanels);
        }else fail();
      }
      function fail(){
        if(!settled){settled=true;window.clearTimeout(timer);reject(new Error('OmegaPanels failed to initialize'));}
      }
      if(existing){
        existing.addEventListener('load',done,{once:true});
        existing.addEventListener('error',fail,{once:true});
        if(window.OmegaPanels&&typeof window.OmegaPanels.open==='function')done();
        return;
      }
      var script=document.createElement('script');
      script.src='/omega-panels.js';
      script.async=true;
      script.onload=done;
      script.onerror=fail;
      document.head.appendChild(script);
    }).catch(function(error){panelsLoader=null;throw error;});
    return panelsLoader;
  }

  function mount(matrix,panelConfig){
    var hub=(matrix.hubs||[]).filter(function(item){return item.path===currentPath;})[0];
    if(!hub) return;
    var rows=(matrix.pages||[]).filter(function(row){
      return row.classification==='CANDIDATE_MERGE_PANEL' &&
        row.candidate_hub===hub.path && row.path!==hub.path;
    }).sort(function(a,b){return String(a.page_id).localeCompare(String(b.page_id));});
    var protectedRows=(matrix.pages||[]).filter(function(row){
      return row.classification==='KEEP_SEPARATE' && row.protected_hub===hub.path;
    }).sort(function(a,b){return String(a.page_id).localeCompare(String(b.page_id));});
    var configured=panelConfig&&panelConfig.schema_version===1&&panelConfig.panels&&Array.isArray(panelConfig.panels[hub.section])
      ? panelConfig.panels[hub.section] : [];
    var panelSet=new Set(configured);
    rows.forEach(function(row){row.panelable=panelSet.has(row.page_id);});
    var panelCount=rows.filter(function(row){return row.panelable;}).length;
    var fullCount=rows.length-panelCount;
    var root=document.querySelector('main.main,main,.main,.page-shell,.page');
    if(!root || (!rows.length && !protectedRows.length) || root.querySelector('.omega-domain-hub-console')) return;

    root.classList.add('omega-domain-hub-root');
    var shell=make('section','omega-domain-hub-console');
    var startOpen=!!(params&&params.get('omega_module'));
    if(!startOpen) shell.classList.add('is-collapsed');
    shell.setAttribute('aria-label',humanize(hub.section)+' domain workspace');
    var head=make('div','omega-domain-hub-head');
    var heading=make('div','');
    heading.appendChild(make('div','omega-domain-hub-kicker','Ω WORKSPACE · '+String(hub.section).toUpperCase()));
    heading.appendChild(make('h2','omega-domain-hub-title',humanize(hub.section)+' Workspace'));
    heading.appendChild(make('p','omega-domain-hub-copy','One workspace. Eligible tools open here; protected and unmeasured routes stay separate.'));
    var count=make('div','omega-domain-hub-count');
    count.appendChild(make('strong','',String(rows.length)));
    count.appendChild(make('span','','SPECIALIST TOOLS'));
    head.appendChild(heading);head.appendChild(count);shell.appendChild(head);

    var controls=make('div','omega-domain-hub-controls');
    var search=make('input','omega-domain-hub-search');
    search.type='search';search.placeholder='Search tools…';search.setAttribute('aria-label','Search workspace tools');
    var overview=make('button','omega-domain-hub-action','OVERVIEW');
    overview.type='button';overview.hidden=true;
    var showAll=make('button','omega-domain-hub-action omega-domain-hub-showall','SHOW ALL');
    showAll.type='button';
    var browse=make('button','omega-domain-hub-action omega-domain-hub-browse','BROWSE '+rows.length+' TOOLS');
    browse.type='button';browse.setAttribute('aria-expanded',startOpen?'true':'false');
    function setCollapsed(on){
      shell.classList.toggle('is-collapsed',on);
      browse.setAttribute('aria-expanded',on?'false':'true');
      browse.textContent=on?('BROWSE '+rows.length+' TOOLS'):'HIDE TOOLS';
    }
    if(startOpen) browse.textContent='HIDE TOOLS';
    browse.addEventListener('click',function(){setCollapsed(!shell.classList.contains('is-collapsed'));});
    controls.appendChild(search);controls.appendChild(overview);controls.appendChild(browse);controls.appendChild(showAll);
    controls.hidden=!rows.length;
    shell.appendChild(controls);

    var results=make('div','omega-domain-hub-results');
    results.setAttribute('aria-live','polite');
    results.hidden=!rows.length;
    shell.appendChild(results);
    var note=make('p','omega-domain-hub-results-note',panelCount+' IN WORKSPACE · '+fullCount+' FULL PAGE');
    note.hidden=!rows.length;
    shell.appendChild(note);

    if(protectedRows.length){
      var protectedSection=make('section','omega-domain-hub-protected');
      protectedSection.appendChild(make('div','omega-domain-hub-protected-title','PROTECTED WORKFLOWS · OPEN SEPARATELY'));
      var protectedGrid=make('div','omega-domain-hub-protected-grid');
      protectedRows.forEach(function(row){
        var link=make('a','omega-domain-hub-protected-link');
        link.href='/'+row.path;link.target='_blank';link.rel='noopener noreferrer';
        link.setAttribute('aria-label','Open '+humanize(row.page_id)+' separately');
        link.appendChild(make('span','omega-domain-hub-module-name',humanize(row.page_id)));
        link.appendChild(make('span','omega-domain-hub-protected-tag','SEPARATE ↗'));
        protectedGrid.appendChild(link);
      });
      protectedSection.appendChild(protectedGrid);
      shell.appendChild(protectedSection);
    }

    var view=make('div','omega-domain-hub-view');
    view.hidden=!rows.length;
    var viewHead=make('div','omega-domain-hub-view-head');
    var viewTitle=make('div','omega-domain-hub-view-title','MODULE VIEW');
    var viewLinks=make('div','omega-domain-hub-view-links');
    var openLink=make('a','omega-domain-hub-open-link','OPEN FULL PAGE ↗');
    openLink.target='_blank';openLink.rel='noopener noreferrer';openLink.hidden=true;
    viewLinks.appendChild(openLink);viewHead.appendChild(viewTitle);viewHead.appendChild(viewLinks);
    var panelHost=make('div','omega-domain-hub-panel-host');
    panelHost.id='omega-domain-hub-panel-host';
    panelHost.setAttribute('role','region');
    panelHost.setAttribute('aria-live','polite');
    panelHost.setAttribute('aria-label',humanize(hub.section)+' specialist tool');
    view.appendChild(viewHead);view.appendChild(panelHost);shell.appendChild(view);
    root.insertBefore(shell,root.firstChild);

    var showAllState=false,activePath='',activeLifeTab=false;
    function updateButtons(){
      var buttons=results.querySelectorAll('button[data-module-path]');
      buttons.forEach(function(button){
        button.setAttribute('aria-pressed',button.getAttribute('data-module-path')===activePath?'true':'false');
      });
    }
    function clearPanelHost(){
      if(window.OmegaPanels&&typeof window.OmegaPanels.close==='function')window.OmegaPanels.close(panelHost);
      else clear(panelHost);
    }
    function scrollPanelHash(hash){
      var id=String(hash||'').replace(/^#/,'');
      if(!id)return;
      try{id=decodeURIComponent(id);}catch(error){}
      var nodes=panelHost.querySelectorAll('[id]');
      for(var i=0;i<nodes.length;i++){
        if(nodes[i].id===id){
          nodes[i].scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
          break;
        }
      }
    }
    function scrollWithin(host,hash){
      var id=String(hash||'').replace(/^#/,'');
      if(!id)return;
      try{id=decodeURIComponent(id);}catch(error){}
      var nodes=host.querySelectorAll('[id]');
      for(var i=0;i<nodes.length;i++){
        if(nodes[i].id===id){
          nodes[i].scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
          break;
        }
      }
    }
    function moduleUrl(row,moduleQuery,moduleHash){
      var url=new URL('/'+row.path,window.location.origin);
      if(moduleQuery){
        var forwarded=new URLSearchParams(moduleQuery);
        forwarded.forEach(function(value,key){
          if(key!=='omega_embed'&&key!=='omega_hub'&&key!=='omega_module'&&key!=='omega_module_query'){
            url.searchParams.append(key,value);
          }
        });
      }
      url.hash=moduleHash||'';
      return url;
    }
    function openLifeTab(row,moduleQuery,moduleHash){
      var lifeTools=document.getElementById('life-tools');
      if(hub.section!=='life'||!lifeTools||!lifeTools.__omegaPanels||!lifeTools.__omegaPanels.has(row.page_id))return false;
      clearPanelHost();
      activeLifeTab=true;
      view.classList.remove('is-open');
      overview.hidden=false;
      openLink.hidden=true;
      root.classList.remove('omega-domain-hub-view-active');
      document.body.classList.remove('omega-hub-view-active');
      updateAddress(row.path,moduleQuery,moduleHash,'#'+row.page_id);
      var opened=lifeTools.__omegaPanels.open(row.page_id);
      if(opened&&typeof opened.then==='function')opened.then(function(){scrollWithin(lifeTools,moduleHash);});
      else window.setTimeout(function(){scrollWithin(lifeTools,moduleHash);},0);
      lifeTools.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
      return true;
    }
    function openModule(row,moduleQuery,moduleHash,fromAddress){
      setCollapsed(false);
      if(!row)return;
      activePath=row.path;
      viewTitle.textContent=humanize(row.page_id);
      var url=moduleUrl(row,moduleQuery,moduleHash);
      openLink.href=url.pathname+url.search+url.hash;
      updateButtons();
      if(row.panelable&&openLifeTab(row,moduleQuery,moduleHash))return;
      if(!row.panelable){
        if(fromAddress)window.location.replace(openLink.href);
        else window.location.assign(openLink.href);
        return;
      }

      activeLifeTab=false;
      view.hidden=false;
      view.classList.add('is-open');
      overview.hidden=false;
      openLink.hidden=true;
      root.classList.add('omega-domain-hub-view-active');
      document.body.classList.add('omega-hub-view-active');
      updateAddress(row.path,moduleQuery,moduleHash);
      ensureOmegaPanels().then(function(api){
        return api.open(openLink.href,panelHost,{key:row.page_id,label:humanize(row.page_id),scroll:false});
      }).then(function(){scrollPanelHash(moduleHash);})
        .catch(function(){openLink.hidden=false;});
      view.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
    }
    function closeModule(){
      if(activeLifeTab){
        var lifeTools=document.getElementById('life-tools');
        if(lifeTools&&lifeTools.__omegaPanels)lifeTools.__omegaPanels.close();
      }
      clearPanelHost();
      activeLifeTab=false;
      activePath='';
      view.classList.remove('is-open');
      overview.hidden=true;
      openLink.hidden=true;
      root.classList.remove('omega-domain-hub-view-active');
      document.body.classList.remove('omega-hub-view-active');
      updateAddress('','','');
      updateButtons();
      search.focus();
    }
    function renderResults(){
      clear(results);
      var query=search.value.trim().toLowerCase();
      var matches=rows.filter(function(row){
        return !query||(String(row.page_id)+' '+String(row.path)).toLowerCase().includes(query);
      });
      var visible=query||showAllState?matches:matches.slice(0,8);
      visible.forEach(function(row){
        var button=make('button','omega-domain-hub-module');
        button.type='button';button.setAttribute('data-module-path',row.path);button.title='/'+row.path;
        button.setAttribute('aria-label',humanize(row.page_id)+' — '+(row.panelable?'Open in workspace':'Open full page'));
        button.setAttribute('aria-pressed',row.path===activePath?'true':'false');
        var text=make('span','omega-domain-hub-module-content');
        text.appendChild(make('span','omega-domain-hub-module-name',humanize(row.page_id)));
        button.appendChild(text);
        button.appendChild(make('span','omega-domain-hub-module-status '+(row.panelable?'is-in-workspace':'is-full-page'),row.panelable?'IN WORKSPACE':'FULL PAGE'));
        button.appendChild(make('span','omega-domain-hub-module-arrow',row.panelable?'↳':'↗'));
        button.addEventListener('click',function(){openModule(row);});
        results.appendChild(button);
      });
      var panelMatches=matches.filter(function(row){return row.panelable;}).length;
      var fullMatches=matches.length-panelMatches;
      note.textContent=(query?matches.length+' MATCHES · ':'')+panelMatches+' IN WORKSPACE · '+fullMatches+' FULL PAGE';
      showAll.hidden=!!query||rows.length<=8;
      showAll.textContent=showAllState?'SHOW LESS':'SHOW ALL';
    }
    search.addEventListener('input',function(){if(search.value.trim()&&shell.classList.contains('is-collapsed'))setCollapsed(false);showAllState=false;renderResults();});
    showAll.addEventListener('click',function(){showAllState=!showAllState;renderResults();});
    overview.addEventListener('click',closeModule);
    renderResults();
    var requested=String(params.get('omega_module')||'').replace(/^\/+/, '');
    if(requested){
      var initial=rows.filter(function(row){return row.path===requested;})[0];
      if(initial)openModule(initial,params.get('omega_module_query')||'',params.get('omega_module_hash')||window.location.hash,true);
    }
  }

  Promise.all([
    fetch('/config/omega-page-hub-ownership.json',{credentials:'same-origin',cache:'no-cache'}).then(function(response){
      if(!response.ok)throw new Error('Domain workspace registry unavailable');
      return response.json();
    }),
    fetch('/config/omega-domain-hub-panels.json',{credentials:'same-origin',cache:'no-cache'}).then(function(response){
      if(!response.ok)throw new Error('Curated panel registry unavailable');
      return response.json();
    }).catch(function(){return null;})
  ]).then(function(result){mount(result[0],result[1]);})
    .catch(function(){
      /* Fail open: the existing hub page and its original navigation remain usable. */
    });
})();
