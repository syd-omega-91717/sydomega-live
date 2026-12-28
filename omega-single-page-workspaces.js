(function(){
  'use strict';
  /* Workspace hubs: each hub page lists the specialist pages that belong to it as
     plain links. They used to open in an <iframe> dialog, but production sends
     X-Frame-Options: DENY + frame-ancestors 'none' on every page
     (vercel.json "/(.*)", enforced by security-headers-contract.py), so the
     browser refused every frame, and an allowed frame would load a second full
     copy of the platform (bg.js + ~160 modules) inside the first. A link has
     neither problem, keeps every URL, and works with middle-click and no JS. */
  var WORKSPACES={
    '/dashboard.html':['beacon','search','notifications','chatbot','missions','replay','evidence','recovery','decisions','notes','projects','quotes','time','vision'],
    '/profile.html':['identity','passport','character','credentials','membership','kyc','charter','sigil','govern','archive','governance','observatory','enterprise','privacy','roadmap','ecosystem','knowledge','knowledge-loom','maintenance','control-center','platform-kernel','agent-operations','ops','architecture','autonomous-insights','lab','design-system','design-showcase','design-lab'],
    '/life.html':['body','physiology','workout','nutrition','sleep','mood','breath','habits','journal','rituals','fasting','targets','weekly','affirmations','gratitude','oath','stoic','water','dreams','mylife'],
    '/intel.html':['academy','courses','focus','contributions','evolution','levels','phases','ascension','domain-mastery','clarity','flashcard','library','mentors','principles','reading','skills','vocabulary','architect','forge','insight','research','prediction','intelligence','automation','graph-admin','atlas','cipher','codex','mindmap','nexus','pulse','sigma','signal','news','sovereign-ai','agent-network','agents','analytics','queue','my-quests','quest-progress','leaderboard','seasonal-events','grades','kings','triads','hercules','ascend','arena','achieve','exam','honors','ladder'],
    '/cosmos.html':['horoscope','elements','pantheons','houses','chronicle','dna','graph','map','mirror','oracle','realm','rune','tribe','realms','sculpture','cosmic-ledger','world','gaming','game-nine-gates','game-origins','game-origins-bridge','game-zodiac-wars','game-twelve-coins','game-omega-civilization','game-last-galactic-empire','characters','universe','matrix'],
    '/vault.html':['wallet','subscriptions','ledger','blockchain','advertising','ad-network','sovereign-covenant','investment','portfolio','treasury','revenue','income','expenses','wealth','invest'],
    '/order.html':['family','heritage','bloodline','hall','sovereigns','factions','city','approvals','interface-omni','consultancy','contracts','marketing','events','travel','health','social','contacts','network','services'],
    '/media.html':['movies','series','trailers','feed','publications','visual-atlas','manga','studio-library','publishing','studio','creation-studio','project-studio','creator']
  };
  /* PANELS: pages shown as TABS that open in place (omega-panels.js) instead of chips that leave the hub.
     Space-separated strings, not arrays, so the hub-list parser in test_hub_picker_links.py does not read this
     as a second chip list. Only pages that PASSED a measured comparison with their own standalone page are
     here (same controls, same storage written, no errors, content present); every other page in the hub
     stays a chip. Payments, KYC, consent and privacy pages and the ARENA agent tools are deliberately left
     out of this first batch. */
  var PANELS={
    '/profile.html':'governance roadmap ecosystem knowledge knowledge-loom maintenance control-center platform-kernel agent-operations ops architecture autonomous-insights lab design-system design-showcase design-lab charter sigil',
    '/intel.html':'academy focus contributions evolution levels phases ascension domain-mastery clarity flashcard library mentors principles reading skills vocabulary architect forge courses intelligence automation atlas cipher codex mindmap nexus pulse sigma signal news insight research prediction sovereign-ai agent-network agents analytics queue leaderboard grades kings triads hercules my-quests quest-progress seasonal-events',
    '/cosmos.html':'horoscope elements dna graph mirror oracle realm rune tribe realms sculpture cosmic-ledger houses chronicle characters universe',
    '/order.html':'family heritage bloodline hall sovereigns factions city interface-omni consultancy marketing events social travel',
    '/media.html':'movies series trailers feed publications visual-atlas publishing studio creation-studio'
  };
  /* Published for the one-shell router (omega-one-shell.js): the hub -> pages map and the pages already enabled as tabs, read
     from here so the shell never keeps a second copy of them. Copies, so a caller cannot edit the tables this file uses. */
  (function(){
    var hubs={},panels={};
    Object.keys(WORKSPACES).forEach(function(h){hubs[h]=WORKSPACES[h].slice();});
    Object.keys(PANELS).forEach(function(h){panels[h]=PANELS[h];});
    window.OmegaWorkspaces={hubs:hubs,panels:panels,label:label};
    try{document.dispatchEvent(new CustomEvent('omega:workspaces-ready'));}catch(e){}
  })();
  var modules=WORKSPACES[location.pathname]||[];
  if(!modules.length)return;

  function label(key){return key.replace(/[-_]/g,' ').replace(/\b\w/g,function(m){return m.toUpperCase();});}
  function route(key){return '/'+key+'.html';}

  /* Old deep links (#module=<key>) opened the dialog; send them to the page itself. */
  var legacy=(location.hash.match(/(?:^#|[?&])module=([^&]+)/)||[])[1];
  if(legacy){
    var k0=decodeURIComponent(legacy);
    if(modules.indexOf(k0)>=0){location.replace(route(k0));return;}
  }

  if(!document.getElementById('omega-single-page-css')){
    var s=document.createElement('style');s.id='omega-single-page-css';
    s.textContent=[
      '.omega-module-picker{display:flex;gap:6px;overflow:auto;padding:8px 10px;margin:0 0 14px;border:1px solid rgba(201,168,76,.12);background:rgba(10,10,15,.48);scrollbar-width:none}',
      '.omega-module-picker::-webkit-scrollbar{display:none}',
      '.omega-module-chip{flex:0 0 auto;min-height:38px;padding:0 11px;border:1px solid rgba(201,168,76,.16);background:transparent;color:#85837b;font:var(--fs-1,12px) "Courier Prime",monospace;letter-spacing:.8px;cursor:pointer;border-radius:7px;display:inline-flex;align-items:center;text-decoration:none}',
      '.omega-module-chip:hover,.omega-module-chip[aria-current="true"]{color:#e8c97a;border-color:rgba(201,168,76,.5);background:rgba(201,168,76,.08)}'
    ].join('');
    document.head.appendChild(s);
  }

  var main=document.querySelector('main,[role=main]');   /* media.html marks its column with role */
  if(!main)return;
  /* HOME shows no chip strip (2026-11-14): seventeen links above the dashboard's own content was a third
     row of navigation on the first page a member sees. Every one of them is in the menu, the full
     launcher or search, and the old #module= links above still redirect. */
  if(location.pathname==='/dashboard.html'){window.OmegaSinglePage={open:function(k){if(modules.indexOf(k)>=0)location.href=route(k);},close:function(){},modules:modules.slice()};return;}
  /* LIFE: life.html shows each of these twelve as a tab under the daily log (omega-panels.js; nine of them
     also have a tile in omega-life-log.js KINDS), so a chip for each was the same links twice. They stay in WORKSPACES:
     the #module= redirect, search and the launcher still reach them. */
  var AS_TABS=(PANELS[location.pathname]||'').split(' ').filter(Boolean);
  var IN_PAGE=location.pathname==='/life.html'?'body workout sleep mood breath habits fasting gratitude water affirmations stoic rituals'.split(' '):[];
  var picker=document.createElement('nav');picker.className='omega-module-picker';picker.setAttribute('aria-label','Workspace capabilities');
  modules.forEach(function(k){
    if(IN_PAGE.indexOf(k)>=0||AS_TABS.indexOf(k)>=0)return;
    var a=document.createElement('a');a.href=route(k);a.className='omega-module-chip';a.textContent=label(k);a.dataset.module=k;
    picker.appendChild(a);
  });
  main.insertBefore(picker,main.firstChild);
  if(AS_TABS.length){
    var host=document.createElement('section');
    host.id='hub-tools';
    host.setAttribute('aria-label','Tools in this workspace');
    host.setAttribute('data-omega-panels',JSON.stringify(AS_TABS.map(function(k){return [k,label(k).toUpperCase(),route(k)];})));
    host.setAttribute('data-omega-panels-label','Tools in this workspace');
    main.insertBefore(host,picker.nextSibling);
    if(window.OmegaPanels){window.OmegaPanels.boot();}
    else if(!document.querySelector('script[src="/omega-panels.js"]')){var ps=document.createElement('script');ps.src='/omega-panels.js';ps.defer=true;document.head.appendChild(ps);}
  }
  window.OmegaSinglePage={open:function(k){if(modules.indexOf(k)>=0)location.href=route(k);},close:function(){},modules:modules.slice()};
})();
