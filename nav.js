/* SYD OMEGA 91717 -- Sovereign Navigation v5.0
   Icon dock. Full deployed-page coverage. Permanent labels. Rotating Omega. */
(function(){
  var el=document.getElementById('omega-side');
  if(!el) return;
  var dp=el.getAttribute('data-page')||
    ((location.pathname.split('/').pop()||'').replace('.html',''))||'dashboard';

  /* Map every page to a section. Sovereign Command Core is a single COMMAND destination. */
  var PS={
    '404':'command',
    'academy':'ascend',
    'account':'identity',
    'achieve':'achieve',
    'achieve-home':'achieve',
    'achievements-alias-1':'ascend',
    'achievements-alias-2':'achieve',
    'ad-network':'vault',
    'advertising':'vault',
    'affirmations':'life',
    'agent-network':'arena',
    'agent-operations':'govern',
    'agents':'cosmos',
    'analytics':'arena',
    'approvals':'order',
    'architect':'ascend',
    'architecture':'govern',
    'archive':'archive',
    'arena':'arena',
    'ascend':'ascend',
    'ascension':'achieve',
    'ascension-alias-1':'ascend',
    'atlas':'intel',
    'automation':'intel',
    'autonomous-insights':'govern',
    'awards-alias-1':'achieve',
    'beacon':'command',
    'billing':'vault',
    'blockchain':'vault',
    'bloodline':'order',
    'bloodline-alias-1':'order',
    'body':'life',
    'breath':'life',
    'celestial-covenants':'media',
    'character':'archive',
    'character-alias-1':'identity',
    'character-record':'archive',
    'characters':'archive',
    'charter':'identity',
    'charter-alias-1':'ascend',
    'chatbot':'command',
    'chronicle':'cosmos',
    'cinema':'media',
    'cipher':'intel',
    'city':'order',
    'clarity':'ascend',
    'codex':'intel',
    'command':'command',
    'command-center':'command',
    'compliance':'intel',
    'consultancy':'services',
    'contacts':'order',
    'contracts':'services',
    'contributions':'ascend',
    'control-center':'govern',
    'control-plane':'govern',
    'cosmetics':'achieve',
    'cosmic-ledger':'cosmos',
    'cosmos':'cosmos',
    'council':'govern',
    'courses':'ascend',
    'covenant':'achieve',
    'creation-studio':'media',
    'creator':'media',
    'credentials':'identity',
    'dashboard':'command',
    'data-observatory':'command',
    'decisions':'command',
    'design_system':'govern',
    'design-lab':'govern',
    'design-showcase':'govern',
    'design-system':'govern',
    'dna':'cosmos',
    'domain-mastery':'achieve',
    'dreams':'life',
    'ecosystem':'govern',
    'elements':'cosmos',
    'enter':'identity',
    'enterprise':'govern',
    'eternity':'command',
    'events':'services',
    'evidence':'command',
    'evolution':'ascend',
    'exam':'ascend',
    'expenses':'invest',
    'factions':'order',
    'family':'order',
    'fasting':'life',
    'feed':'media',
    'flashcard':'ascend',
    'focus':'ascend',
    'forge':'ascend',
    'game-last-galactic-empire':'cosmos',
    'game-nine-gates':'cosmos',
    'game-omega-civilization':'cosmos',
    'game-origins':'cosmos',
    'game-origins-bridge':'cosmos',
    'game-twelve-coins':'cosmos',
    'game-zodiac-wars':'cosmos',
    'gaming':'cosmos',
    'gates-alias-1':'cosmos',
    'gateway':'command',
    'govern':'govern',
    'governance':'govern',
    'grades':'achieve',
    'graph':'cosmos',
    'graph-admin':'intel',
    'graph-anomalies':'insight',
    'graph-centrality':'insight',
    'graph-evidence':'insight',
    'graph-explorer':'insight',
    'graph-timeline':'insight',
    'graphify':'insight',
    'gratitude':'life',
    'grid-alias-1':'ascend',
    'guide':'command',
    'habits':'life',
    'hall':'order',
    'health':'services',
    'healthz':'command',
    'hercules':'achieve',
    'heritage':'order',
    'heritage-alias-1':'order',
    'honors':'ascend',
    'horoscope':'cosmos',
    'horoscope-page':'intel',
    'houses':'cosmos',
    'identity':'identity',
    'identity-alias-1':'identity',
    'income':'vault',
    'index':'command',
    'insight':'intel',
    'intel':'intel',
    'intelligence':'intel',
    'interface-omni':'order',
    'invest':'invest',
    'investment':'invest',
    'journal':'life',
    'kings':'achieve',
    'kings-alias-1':'cosmos',
    'knowledge':'govern',
    'knowledge-loom':'govern',
    'kyc':'identity',
    'lab':'govern',
    'ladder':'achieve',
    'leaderboard':'achieve',
    'ledger':'vault',
    'levels':'achieve',
    'library':'ascend',
    'life':'life',
    'maintenance':'govern',
    'manga':'media',
    'map':'cosmos',
    'marketing':'services',
    'marketplace':'vault',
    'matrix':'ascend',
    'media':'media',
    'membership':'identity',
    'mentors':'ascend',
    'mindmap':'intel',
    'mirror':'cosmos',
    'missions':'command',
    'monitoring-dashboard':'govern',
    'mood':'life',
    'movies':'media',
    'my-quests':'achieve',
    'mylife':'life',
    'network':'order',
    'news':'intel',
    'nexus':'intel',
    'nine-gates-film':'media',
    'notes':'command',
    'notifications':'command',
    'nutrition':'life',
    'oath':'life',
    'observatory':'govern',
    'offline':'command',
    'omega-platform-navigator':'govern',
    'ops':'govern',
    'oracle':'cosmos',
    'order':'order',
    'orrery':'cosmos',
    'pantheons':'cosmos',
    'passport':'identity',
    'pending':'identity',
    'personal-intelligence':'intel',
    'phases':'achieve',
    'physiology':'life',
    'platform-kernel':'govern',
    'points':'command',
    'portfolio':'invest',
    'portfolio-alias-1':'identity',
    'prediction':'intel',
    'principles':'ascend',
    'privacy':'govern',
    'profile':'identity',
    'project-studio':'media',
    'projects':'command',
    'publications':'media',
    'publishing':'media',
    'pulse':'intel',
    'quest-progress':'achieve',
    'queue':'arena',
    'quotes':'command',
    'reading':'ascend',
    'realm':'cosmos',
    'realms':'cosmos',
    'recovery':'command',
    'replay':'command',
    'research':'intel',
    'reset':'identity',
    'revenue':'invest',
    'rituals':'life',
    'roadmap':'govern',
    'rune':'cosmos',
    'saga':'media',
    'sculpture':'cosmos',
    'search':'command',
    'seasonal-events':'achieve',
    'security':'identity',
    'series':'media',
    'services':'services',
    'settings':'identity',
    'sigil':'identity',
    'sigil-alias-1':'vault',
    'sigma':'intel',
    'signal':'intel',
    'simulation-arena':'arena',
    'skills':'ascend',
    'sleep':'life',
    'social':'services',
    'sovereign_ai':'arena',
    'sovereign-ai':'arena',
    'sovereign-core':'command',
    'sovereign-covenant':'vault',
    'sovereigns':'order',
    'standing-dashboard':'ascend',
    'stoic':'life',
    'studio':'media',
    'studio-library':'media',
    'subscriptions':'vault',
    'targets':'life',
    'terms':'govern',
    'time':'command',
    'trailers':'media',
    'travel':'services',
    'treasury':'invest',
    'treasury-alias-1':'vault',
    'triads':'achieve',
    'triads-alias-1':'ascend',
    'tribe':'cosmos',
    'universe':'cosmos',
    'vault':'vault',
    'vault-settings':'vault',
    'verify-deployment':'govern',
    'verify-modules':'govern',
    'vision':'command',
    'visual-atlas':'media',
    'vocabulary':'ascend',
    'wallet':'invest',
    'wallet-alias-1':'vault',
    'water':'life',
    'wealth':'invest',
    'weekly':'life',
    'workout':'life',
    'world':'cosmos',
    'world-atlas':'cosmos',
    'world-shell':'govern',
    'worlds':'cosmos'
  
  };

  var SECTIONS=[
    {key:'command', icon:'\u2316', label:'HOME', href:'/dashboard.html',  col:'#C9A84C',
     sub:[['gateway','GATEWAY','/gateway.html'],['dashboard','HOME','/dashboard.html'],['command-center','COMMAND CENTER','/command-center.html','folded'],['beacon','BEACON','/beacon.html','folded'],
          ['search','SEARCH','/search.html','folded'],['data-observatory','DATA OBSERVATORY','/data-observatory.html','folded'],['notifications','NOTIFICATIONS','/notifications.html','folded'],['chatbot','CONCIERGE','/chatbot.html','folded'],
          ['guide','GUIDE','/guide.html'],['eternity','CONTINUITY','/eternity.html','folded'],['replay','REPLAY','/replay.html','folded'],['evidence','EVIDENCE GRAPH','/evidence.html'],['points','SOVEREIGN POINTS','/points.html','folded'],['command','COMMAND BRIEF','/command.html','folded'],
          ['decisions','DECISIONS','/decisions.html','folded'],['missions','MISSIONS','/missions.html'],['recovery','RECOVERY','/recovery.html','folded'],
          ['notes','NOTES','/notes.html','folded'],['projects','PROJECTS','/projects.html'],
          ['quotes','WISDOM','/quotes.html','folded'],['time','TIME TRACKER','/time.html','folded'],['vision','VISION BOARD','/vision.html','folded'],['sovereign-core','SOVEREIGN COMMAND CORE','/sovereign-core.html','owner']]},
    {key:'identity',icon:'\u25C8', label:'SOVEREIGN', href:'/profile.html', col:'#00E5FF',
     sub:[['identity-alias-1','IDENTITY HUB','/profile.html#identity','folded'],['profile','PROFILE','/profile.html'],['identity','IDENTITY','/identity.html','folded'],['passport','PASSPORT','/passport.html','folded'],['kyc','KYC VERIFY','/kyc.html','folded'],
          ['character-alias-1','CHARACTER','/profile.html#character','folded'],['portfolio-alias-1','PORTFOLIO','/profile.html#portfolio','folded'],['settings','SETTINGS','/profile.html#settings','folded'],['security','SECURITY','/security.html','folded'],['credentials','CREDENTIALS','/credentials.html','folded'],['membership','MEMBERSHIP','/membership.html','folded'],['charter','CHARTER','/charter.html','folded'],['sigil','SIGIL','/sigil.html','folded']] },
    {key:'ascend',  icon:'▲', label:'GROWTH',   href:'/ascend.html',col:'#E86A3A',
     sub:[['ascend','GROW HOME','/ascend.html'],['ascension-alias-1','ASCENSION MAP','/honors.html#ascension','folded'],['matrix','THE MATRIX','/matrix.html','folded'],['triads-alias-1','12 TRIADS','/matrix.html#triads','folded'],['grid-alias-1','THE GRID','/matrix.html#grid','folded'],['charter-alias-1','CHARTER','/matrix.html#charter','folded'],['achievements-alias-1','MY RECORD','/honors.html#record','folded'],
          ['standing-dashboard','STANDING DASHBOARD','/standing-dashboard.html','folded'],
          ['academy','ACADEMY','/academy.html'],['courses','COURSES','/courses.html'],['exam','EXAMINATION','/exam.html','folded'],
          ['contributions','CONTRIBUTIONS','/contributions.html','folded'],['evolution','EVOLUTION','/evolution.html'],
          ['architect','ARCHITECT','/architect.html','folded'],['clarity','CLARITY','/clarity.html','folded'],['flashcard','FLASHCARDS','/flashcard.html','folded'],
          ['focus','DEEP WORK','/focus.html'],['forge','FORGE','/forge.html'],['library','LIBRARY','/library.html','folded'],
          ['mentors','MENTORS','/mentors.html','folded'],['principles','PRINCIPLES','/principles.html','folded'],['reading','READING LIST','/reading.html','folded'],
          ['skills','SKILLS','/skills.html'],['vocabulary','VOCABULARY','/vocabulary.html','folded']]},
    {key:'cosmos',  icon:'\u2609', label:'UNIVERSE',   href:'/cosmos.html',   col:'#AB82F2',
     /* ORRERY folds signs, gods, elements, agents, gates and houses into one
        wheel. A 4th field 'folded' keeps an entry in search (Ctrl/Cmd K), the
        owner deck and the reachability gate, but out of the sidebar and the
        mobile drawer: the wheel is the door, its facets deep-link here. */
     sub:[['orrery','ORRERY','/orrery.html'],['cosmos','UNIVERSE HOME','/cosmos.html'],['cosmic-ledger','SOLAR SYSTEM LEDGER','/cosmic-ledger.html','folded'],['sculpture','SCULPTURE HALL','/sculpture.html','folded'],['realms','18 REALMS','/realms.html','folded'],['world','OMEGA WORLD','/world.html'],['world-atlas','CIVILIZATION ATLAS','/world-atlas.html','folded'],['worlds','WORLDS','/worlds.html'],['universe','UNIVERSE','/universe.html','folded'],['celestial-covenants','CELESTIAL COVENANTS','/celestial-covenants.html'],['gaming','GAMES','/gaming.html'],['game-nine-gates','NINE GATES','/game-nine-gates.html','folded'],['game-origins','ORIGINS SLICE 0','/game-origins.html'],['game-origins-bridge','TWO-HAND BRIDGE','/game-origins-bridge.html'],['game-zodiac-wars','ZODIAC WARS: ASCENSION','/game-zodiac-wars.html'],['game-twelve-coins','TWELVE COINS','/game-twelve-coins.html'],['game-omega-civilization','CIVILIZATION 91717','/game-omega-civilization.html'],['game-last-galactic-empire','LAST GALACTIC EMPIRE','/game-last-galactic-empire.html'],
          ['horoscope','HOROSCOPE','/horoscope.html'],['agents','AGENTS','/agents.html'],['elements','THE NINE ELEMENTS','/elements.html'],
          ['pantheons','PANTHEONS','/pantheons.html'],['gates-alias-1','12 GATES','/elements.html#gates','folded'],['houses','ASTRAL HOUSES','/houses.html'],
          ['kings-alias-1','28 KINGS','/elements.html#kings','folded'],['chronicle','CHRONICLE','/chronicle.html','folded'],['dna','SOVEREIGN DNA','/dna.html','folded'],
          ['graph','CONSTELLATION GRAPH','/graph.html','folded'],['map','STAR MAP','/map.html','folded'],['mirror','SOVEREIGN MIRROR','/mirror.html','folded'],
          ['oracle','ORACLE','/oracle.html'],['realm','REALM','/realm.html','folded'],['rune','RUNES','/rune.html','folded'],
          ['tribe','TRIBE','/tribe.html','folded']]},
    {key:'vault',   icon:'\u03A9', label:'WEALTH',    href:'/vault.html',    col:'#C9A84C',
     sub:[['vault','MONEY HOME','/vault.html'],['treasury-alias-1','RESERVE','/vault.html#reserve','folded'],['wallet-alias-1','WALLET','/vault.html#wallet','folded'],
          ['blockchain','BLOCKCHAIN','/blockchain.html','folded'],['billing','BILLING','/subscriptions.html#payments','folded'],['subscriptions','SUBSCRIPTIONS','/subscriptions.html'],
          ['marketplace','MARKETPLACE','/marketplace.html'],['income','INCOME','/income.html','folded'],
          ['ledger','ASSET LEDGER','/ledger.html','folded'],['sigil-alias-1','SIGIL VAULT','/vault.html#nft','folded'],['vault-settings','SYSTEM SETTINGS','/settings.html'],
          ['advertising','ADVERTISING','/advertising.html'],['ad-network','AD NETWORK','/ad-network.html','folded'],['sovereign-covenant','COVENANT','/sovereign-covenant.html','owner']]},
    {key:'order',   icon:'\u22D4', label:'NETWORK',    href:'/order.html',   col:'#D9B86A',
     sub:[['order','PEOPLE HOME','/order.html'],['family','FAMILY','/family.html'],['bloodline-alias-1','BLOODLINE','/family.html#bloodline','folded'],['heritage-alias-1','HERITAGE','/family.html#heritage','folded'],['heritage','HERITAGE','/heritage.html','folded'],['bloodline','BLOODLINE','/bloodline.html','folded'],
          ['hall','HALL OF THE ORDER','/hall.html'],['sovereigns','SOVEREIGNS','/sovereigns.html'],['factions','FACTIONS','/factions.html'],
          ['city','CITY','/city.html'],['contacts','CONTACTS','/contacts.html','folded'],['network','NETWORK','/network.html','folded'],['approvals','APPROVALS','/approvals.html','owner'],['interface-omni','CONTROL DECK','/interface-omni.html','folded']]},
    {key:'life', icon:'\u2665', label:'LIFE', href:'/life.html', col:'#00E5FF',
     sub:[['life','LIFE HOME','/life.html'],['body','BODY','/body.html','folded'],['physiology','PHYSIOLOGY','/physiology.html'],['workout','WORKOUT','/workout.html','folded'],['nutrition','NUTRITION','/nutrition.html'],['sleep','SLEEP','/sleep.html','folded'],['mood','MOOD','/mood.html','folded'],['breath','BREATHWORK','/breath.html','folded'],['habits','HABITS','/habits.html','folded'],['journal','JOURNAL','/journal.html'],['dreams','GOALS & DREAMS','/dreams.html'],['mylife','MY LIFE','/mylife.html'],['rituals','RITUALS','/rituals.html'],['fasting','FASTING','/fasting.html','folded'],['targets','GOALS & TARGETS','/targets.html'],['weekly','WEEKLY REVIEW','/weekly.html'],['affirmations','AFFIRMATIONS','/affirmations.html','folded'],['gratitude','GRATITUDE','/gratitude.html','folded'],['oath','OATH','/oath.html'],['stoic','STOIC PRACTICE','/stoic.html','folded'],['water','HYDRATION','/water.html','folded']]},
    {key:'services',icon:'\u2726', label:'SERVICES', href:'/services.html',col:'#3fb27f',
     sub:[['services','ALL SERVICES','/services.html'],['consultancy','CONSULTANCY','/consultancy.html'],['contracts','COMMISSIONS','/contracts.html'],['marketing','MARKETING','/marketing.html'],['social','SOCIAL HUB','/social.html'],['events','EVENTS','/events.html'],['travel','TRAVEL','/travel.html','folded'],['health','HEALTH SERVICE','/health.html','folded']]},
    {key:'intel',   icon:'\u25CF', label:'INTELLIGENCE',    href:'/intel.html',col:'#AB82F2',
     sub:[['insight','INSIGHT','/insight.html'],['research','RESEARCH','/research.html'],['prediction','ORACLE PREDICTION','/prediction.html'],['intelligence','INTELLIGENCE','/intelligence.html'],['personal-intelligence','PERSONAL INTELLIGENCE','/personal-intelligence.html'],
          ['automation','AUTOMATION','/automation.html'],['compliance','COMPLIANCE','/compliance.html'],['news','NEWS INTELLIGENCE','/news.html','folded'],
          ['graph-admin','GRAPH ADMIN','/graph-admin.html','folded'],
          
          ['horoscope-page','HOROSCOPE','/horoscope.html','folded'],['atlas','ATLAS','/atlas.html','folded'],['cipher','CIPHER','/cipher.html','folded'],
          ['codex','CODEX','/codex.html','folded'],['mindmap','MIND MAP','/mindmap.html','folded'],['nexus','NEXUS','/nexus.html','folded'],
          ['pulse','PULSE','/pulse.html','folded'],['sigma','SIGMA PROTOCOL','/sigma.html','folded'],['signal','SIGNAL INTEL','/signal.html','folded'],['intel','INTEL WORKSPACE','/intel.html']]},
    /* ── EXTENDED SECTIONS — deployed-page coverage ─────────────── */
    {key:'arena',  icon:'\u25CF', label:'ARENA',   href:'/sovereign-ai.html',col:'#AB82F2',
     sub:[['sovereign-ai','AI COMMAND','/sovereign-ai.html'],['agent-network','AGENT NETWORK','/agent-network.html'],['analytics','ANALYTICS','/analytics.html'],
          ['queue','SOVEREIGN QUEUE','/queue.html'],['simulation-arena','SIMULATION ARENA','/arena.html']]},
    {key:'govern', icon:'\u2736', label:'GOVERN',  href:'/govern.html',   col:'#3fb27f',
     sub:[['govern','GOVERN WORKSPACE','/govern.html'],['council','DECISION ENGINE','/council.html'],['governance','GOVERNANCE','/governance.html'],['observatory','OBSERVATORY','/observatory.html'],
          ['autonomous-insights','AGENT INSIGHTS','/autonomous-insights.html','folded'],['enterprise','ENTERPRISE','/enterprise.html'],['privacy','PRIVACY','/privacy.html'],
          ['roadmap','ROADMAP','/roadmap.html'],['lab','INNOVATION LAB','/lab.html','folded'],['design-system','DESIGN SYSTEM','/design-system.html','folded'],
          ['design-showcase','DESIGN SHOWCASE','/design-showcase.html','folded'],['design-lab','DESIGN LAB','/design-lab.html','folded'],['ecosystem','ECOSYSTEM','/ecosystem.html','folded'],['knowledge','KNOWLEDGE GRAPH','/knowledge.html','folded'],['knowledge-loom','KNOWLEDGE LOOM','/knowledge-loom.html','folded'],
          ['omega-platform-navigator','PLATFORM NAVIGATOR','/omega-platform-navigator.html','folded'],['maintenance','MAINTENANCE','/maintenance.html'],['control-center','CONTROL CENTER','/control-center.html','folded'],['platform-kernel','PLATFORM KERNEL','/platform-kernel.html','folded'],['agent-operations','AGENT OPERATIONS','/agent-operations.html','folded'],['ops','OPS','/ops.html','folded'],['architecture','ARCHITECTURE','/architecture.html','folded'],['control-plane','OWNER DECK','/control-plane.html','owner'],
          ['world-shell','WORLD SHELL','/world-shell.html','folded']]},
    {key:'invest', icon:'\u25C6', label:'INVEST',  href:'/invest.html',   col:'#E2C86D',
     sub:[['invest','INVEST WORKSPACE','/invest.html'],['investment','INVESTMENT ENGINE','/investment.html'],['portfolio','PORTFOLIO','/portfolio.html'],['treasury','TREASURY','/treasury.html'],
          ['wallet','WALLET','/wallet.html'],['revenue','REVENUE','/revenue.html'],
          ['expenses','EXPENSES','/expenses.html','folded'],['wealth','WEALTH','/wealth.html']]},
    {key:'achieve',icon:'\u265A', label:'ACHIEVE', href:'/ladder.html', col:'#C9A84C',
     sub:[['ladder','LADDER','/ladder.html'],['achieve-home','ACHIEVE HOME','/achieve.html','folded'],['achievements-alias-2','MY RECORD','/honors.html#record'],['leaderboard','LEADERBOARD','/leaderboard.html'],['quest-progress','QUEST PROGRESS','/quest-progress.html'],['my-quests','MY QUESTS','/my-quests.html'],['cosmetics','COSMETICS','/cosmetics.html','folded'],['domain-mastery','DOMAIN MASTERY','/domain-mastery.html','folded'],['covenant','MONTHLY COVENANT','/covenant.html','folded'],['seasonal-events','SEASONAL EVENTS','/seasonal-events.html','folded'],
          ['grades','GRADES','/grades.html','folded'],['levels','LEVELS','/levels.html','folded'],['phases','PHASES','/phases.html','folded'],
          ['ascension','ASCENSION','/ascension.html','folded'],['kings','KINGS LATTICE','/kings.html','folded'],['triads','TRIADS','/triads.html','folded'],
          ['awards-alias-1','AWARDS','/honors.html#awards','folded'],['hercules','HERCULES LABORS','/hercules.html']]},
    {key:'archive',icon:'\u2735', label:'ARCHIVE', href:'/archive.html',     col:'#3fb27f',
     sub:[['archive','ARCHIVE WORKSPACE','/archive.html'],['characters','CHARACTERS','/characters.html'],['character-record','CHARACTER RECORD','/character.html','folded']]},
    {key:'media',  icon:'\u25B6', label:'STUDIOS',   href:'/media.html',       col:'#AB82F2',
     sub:[['cinema','CINEMA','/media.html'],['media','STUDIOS HOME','/media.html'],['movies','WATCH','/movies.html'],['saga','THE TWELVE GATES','/saga.html'],['manga','MANGA: EPISODE 1','/manga.html'],['series','SERIES','/series.html','folded'],['trailers','TRAILERS','/trailers.html','folded'],['feed','ACTIVITY FEED','/feed.html'],['publications','PUBLICATIONS','/publications.html'],['publishing','PUBLISHING','/publishing.html'],['studio','PRODUCTION STUDIO','/studio.html'],['creation-studio','CREATION STUDIO','/creation-studio.html','folded'],['project-studio','PROJECT STUDIO','/project-studio.html','folded'],['creator','IDEA FORGE','/creator.html','folded'],['visual-atlas','VISUAL ATLAS','/visual-atlas.html'],['studio-library','STUDIO LIBRARY','/studio-library.html'],['nine-gates-film','THE GATEKEEPER: FIRST SIGNAL','/nine-gates-film.html','folded']]},
    
  ];

  /* INJECT CSS */
  if(!document.getElementById('omega-nav-css')){
    var s=document.createElement('style'); s.id='omega-nav-css';
    s.textContent=[
      /* Immediate layout fix before JS runs. overflow was 'visible' -- with a
         fixed height:100vh, items past the viewport had nowhere to go: not
         clipped, not scrollable, just unreachable. Sidebar items below the
         fold could never be scrolled to. Changed to overflow-y:auto so the
         dock scrolls independently of the page. */
      '#omega-side{width:80px!important;flex-shrink:0!important;height:100vh!important;position:sticky!important;top:0!important;overflow-y:auto!important;overflow-x:visible!important;z-index:200!important;background:linear-gradient(180deg,rgba(201,168,76,0.09) 0%,rgba(0,0,0,0) 42%,rgba(0,229,255,0.06) 100%),linear-gradient(180deg,#08080F,#05050C)!important;box-shadow:inset -1px 0 0 rgba(201,168,76,0.16),22px 0 48px -34px rgba(0,229,255,0.5)!important;border-right:1px solid rgba(201,168,76,0.12)!important}',
      '.side{width:80px!important}',
      /* Icon dock */
      '.omega-side{width:80px;flex-shrink:0;background:#08080F;display:flex;flex-direction:column;align-items:center;padding:10px 0 14px;position:sticky;top:0;height:100vh;overflow-y:auto;overflow-x:visible;scrollbar-width:thin;scrollbar-color:rgba(201,168,76,.35) transparent;z-index:200;border-right:1px solid rgba(201,168,76,0.12)}','.omega-side::-webkit-scrollbar{width:4px}','.omega-side::-webkit-scrollbar-thumb{background:rgba(201,168,76,.35);border-radius:2px}',
      '.on-hb{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;padding:0 6px 10px;border-bottom:1px solid rgba(201,168,76,0.1);width:100%;justify-content:center}',
      '#omega-side .on-menu{flex:0 0 100%;box-sizing:border-box;height:44px;margin:0 0 4px;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;border:1px solid rgba(201,168,76,.42);border-radius:12px;background:linear-gradient(165deg,#2C2822,#1B1914);box-shadow:inset 0 1px 0 rgba(247,224,160,.14);color:#E2C86D;transition:box-shadow .2s,border-color .2s}',
      '#omega-side .on-menu:hover{border-color:rgba(226,200,109,.8);box-shadow:inset 0 1px 0 rgba(247,224,160,.22),0 0 18px rgba(201,168,76,.28)}',
      '#omega-side .on-menu:focus-visible{outline:2px solid #5DAFB5;outline-offset:2px}',
      '.on-btn{font-family:"Courier Prime",monospace;font-size:12px;letter-spacing:1px;width:34px;height:24px;display:flex;align-items:center;justify-content:center;cursor:pointer;border:1px solid rgba(201,168,76,0.2);color:#85837b;background:transparent;transition:all .14s;text-decoration:none}',
      '.on-btn:hover{color:#C9A84C;border-color:rgba(201,168,76,0.5)}',
      '.on-brand{width:44px;height:44px;border-radius:50%;border:1px solid rgba(201,168,76,0.3);display:flex;align-items:center;justify-content:center;cursor:pointer;margin-bottom:8px;flex-shrink:0;text-decoration:none}',
      /* The a11y sheet pads every a[href] to a 44px touch target (15px each side at 14px type), which left this 44px link 12px of content and squeezed the emblem canvas to 12x44. The link is already 44x44, so it needs no padding. Its 1px ring leaves a 42px content box, so the emblem is drawn 42x42 (square), not 42x44. */
      '#omega-side .on-brand{padding:0}',
      '#omega-side .on-brand canvas{width:42px!important;height:42px!important}',
      '.on-sections{display:flex;flex-direction:column;gap:2px;align-items:center;width:100%;flex:1;overflow-y:auto;scrollbar-width:none}',
      '#omega-side:not(.on-all) .on-item.on-more-item{display:none!important}',
      '#omega-side .on-more{background:none;font:inherit;color:inherit;cursor:pointer;width:68px}',
      '#omega-side .on-music{background:none;font-family:"Courier Prime",monospace;font-size:12px;letter-spacing:1px;color:var(--muted,#8a8676);cursor:pointer;width:68px;min-height:32px;border:1px solid rgba(201,168,76,.2);border-radius:6px}',
      '#omega-side .on-music[aria-pressed="true"]{color:var(--solar,#E2C86D);border-color:rgba(226,200,109,.6)}',
      '#omega-side .on-more-wrap{display:flex;justify-content:center;width:100%;flex-shrink:0;margin-top:2px}',
      /* A short window (<=760px tall) cannot hold the header, eight primary doors, MORE and LOG OUT: the last door sat behind a hidden scrollbar. The brand emblem duplicates Home just above it, so it goes here. */
      '@media (max-height:760px){#omega-side .on-brand{display:none!important}#omega-side .on-icon{padding:6px 4px 4px}}',
      '#omega-side .on-more:focus-visible{outline:2px solid #5DAFB5;outline-offset:2px}',
      '#omega-side .on-lbl-less,#omega-side.on-all .on-lbl-more{display:none}',
      '#omega-side.on-all .on-lbl-less{display:inline}',
      '.on-sections::-webkit-scrollbar{display:none}',
      /* Each icon cell: icon + permanent label */
      '.on-item{position:relative;width:100%;display:flex;flex-direction:column;align-items:center}',
      '.on-icon{width:68px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:8px 4px 6px;cursor:pointer;transition:all .15s;position:relative;border-radius:8px;text-decoration:none;border:1px solid transparent}',
      '.on-item:hover .on-icon,.on-icon.on-active{background:rgba(201,168,76,0.07);border-color:rgba(201,168,76,0.25)}',
      '.on-icon.on-active{box-shadow:0 0 10px rgba(201,168,76,0.15)}',
      '.on-glyph{font-size:16px;line-height:1;transition:transform .2s}',
      /* Eight picture doors. A door is one tap to its page; the hover lists stay only on the system sections behind MORE. */
      '#omega-side .on-door .on-tip{display:none}',
      '#omega-side .on-door .on-icon{padding:3px 4px}',
      '#omega-side .on-art{width:40px;height:40px;border-radius:12px;object-fit:cover;border:1px solid rgba(201,168,76,.28);transition:transform .2s,border-color .2s}',
      '#omega-side .on-door:hover .on-art,#omega-side .on-door .on-active .on-art{transform:scale(1.08);border-color:var(--col,#C9A84C)}',
      '@media (max-height:860px){#omega-side .on-art{width:30px;height:30px;border-radius:9px}#omega-side .on-door .on-icon{padding:2px 4px;gap:2px}#omega-side .on-brand{display:none!important}}',
      '@media (max-height:680px){#omega-side .on-art{width:24px;height:24px;border-radius:7px}#omega-side .on-door .on-icon{padding:0 4px;gap:1px}#omega-side .on-sections{gap:0}#omega-side .on-hb{margin-bottom:2px;padding-bottom:3px}#omega-side .on-menu{height:36px;margin:0}}',
      '.nd-pic{display:block;width:calc(100% - 24px);height:clamp(140px,24vw,240px);margin:12px 12px 14px;object-fit:cover;object-position:center 22%;border-radius:16px;border:1px solid rgba(201,168,76,.28);flex:none;box-sizing:border-box}',
      '.nd-pic.nd-sm{height:clamp(88px,12vw,128px);grid-column:1/-1}',
      /* Sections grouped under a door, shown on that door's page. */
      '.nd-also{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 14px;padding:0 12px;box-sizing:border-box}',
      '.nd-also a.nd-door{display:flex;align-items:center;gap:10px;min-height:56px;padding:6px 16px 6px 6px;border-radius:14px;border:1px solid rgba(201,168,76,.28);background:#0A0A0F;color:#F6E7B0;text-decoration:none;font:600 var(--fs-3,16px) var(--D,"Cinzel Decorative",serif)}',
      '.nd-also img{width:44px;height:44px;border-radius:10px;object-fit:cover}',
      '.nd-also a.nd-door:hover,.nd-also a.nd-door:focus-visible{border-color:#E8C966}',
      '.on-item:hover .on-glyph,.on-icon.on-active .on-glyph{transform:scale(1.15)}',
      /* was #55534e -- 2.57:1 on --void, measured across 179 pages as the
         widest-reaching contrast failure in the repo. var(--muted) is 5.41:1
         and follows theme.js, so the dock stays dim without being unreadable. */
      '.on-lbl{font-family:"Courier Prime",monospace;font-size:12px;letter-spacing:1.5px;color:var(--muted);text-align:center;line-height:1;transition:color .15s}',
      '.on-item:hover .on-lbl,.on-icon.on-active .on-lbl{color:var(--col,#C9A84C)}',
      /* Fly-out tooltip */
      /* position:FIXED, not absolute. .on-sections and #omega-side are both
         overflow:auto and 79px wide, so an absolutely-positioned panel at
         x=78..268 was clipped away entirely -- elementFromPoint inside its own
         rect returned the page behind it, never the tooltip. No ancestor sets
         transform/filter/backdrop-filter/contain/will-change (measured), so
         fixed escapes both clips. max-height keeps a 23-link section (1044px)
         inside a 700px viewport instead of running 469px off the bottom.
         The bottom clamp reads --omega-chrome-bottom (omega-bottom-stack.js
         publishes 94px) rather than a constant, per CLAUDE.md 4. It is not
         cosmetic: #omega-side is `z-index:200 !important`, which makes it a
         STACKING CONTEXT, so this panel's z-index:9990 is scoped inside it and
         the whole sidebar competes at 200. #ofb-btn (z-9000, x=12..116) and
         #omega-ticker-strip (z-200) therefore paint OVER the panel's lower edge,
         and 5 of 18 links were not clickable. Keeping the panel above the
         published chrome line is what makes them reachable; raising the
         sidebar's own z-index would fix the symptom and restack the estate. */
      '.on-tip{position:fixed;left:78px;top:0;background:#0d0d18;border:1px solid rgba(201,168,76,0.25);min-width:180px;max-width:240px;max-height:calc(100vh - 16px - var(--omega-chrome-bottom, 0px));overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;pointer-events:none;opacity:0;transition:opacity .15s;z-index:9990;box-shadow:6px 6px 24px rgba(0,0,0,0.7)}',
      '.on-tip::-webkit-scrollbar{width:6px}',
      '.on-tip::-webkit-scrollbar-thumb{background:rgba(201,168,76,0.3);border-radius:3px}',
      '.on-item:hover .on-tip,.on-item:focus-within .on-tip{opacity:1;pointer-events:all}',
      '.tip-head{font-family:"Courier Prime",monospace;font-size:12px;letter-spacing:3px;padding:8px 12px 6px;border-bottom:1px solid rgba(201,168,76,0.12)}',
      /* `.on-tip .tip-a`, not `.tip-a`. omega-accessibility-audit.css sets
         `button,[role=button],a[href],.clickable{display:inline-flex;...}` for the
         44px touch target, and `a[href]` (0,1,1) outranks `.tip-a` (0,1,0) — so an
         EARLIER sheet won and these links computed inline-flex. Inline-flex boxes
         flow inline, so two SHORT labels shared a 240px line while long ones did
         not: 33 links rendered on 29 rows (EVENTS/TRAVEL, HABITS/JOURNAL,
         NUTRITION/OATH, RITUALS/SLEEP). Raising specificity here fixes the rows
         without touching the estate-wide touch-target rule, which is correct:
         ~354 of ~440 links per page ARE navigation, and 0 sit in running text.
         `justify-content:flex-start` looks redundant -- it is flex's own default --
         but that same a11y rule sets `center`, and nav.js never declared the
         property, so every row centred itself in the panel and the list rendered
         with a ragged left edge. Restoring it here is what gives the links one
         shared margin. */
      '.on-tip .tip-a{display:flex;align-items:center;justify-content:flex-start;padding:6px 12px;font-family:"Courier Prime",monospace;font-size:12px;color:#85837b;text-decoration:none;transition:all .1s;gap:6px;white-space:nowrap}',
      '.tip-a:hover{color:#C9A84C;background:rgba(201,168,76,0.05)}',
      '.tip-a.tip-on{color:#C9A84C}',
      '.tip-a.tip-workspace{color:#C9A84C;border-top:1px solid rgba(201,168,76,.12);margin-top:4px;padding-top:8px}',

      '.tip-dot{width:4px;height:4px;border-radius:50%;flex-shrink:0}',
      /* Logout */
      '.on-logout{font-family:"Courier Prime",monospace;font-size:12px;letter-spacing:2px;color:var(--muted);padding:6px;cursor:pointer;border-top:1px solid rgba(201,168,76,0.08);width:100%;text-align:center;transition:color .15s;margin-top:4px}',
      '.on-logout:hover{color:#C9A84C}',
      /* Mobile bottom nav */
      /* top/height/padding/border-bottom are declared DEFENSIVELY, not because
         this bar needs them. #omega-mob is a real <nav> element, and three pages
         (honors, matrix, media) carry a page-local BARE element rule:

             nav{position:fixed;top:0;left:0;right:0;height:64px;...}

         An id selector outranks `nav`, but specificity only decides a property
         both rules declare. This rule never set `top`, so the page's `top:0`
         applied unopposed -- and with `bottom:0` also in force the element became
         over-constrained, where CSS resolves in favour of `top`. The bottom nav
         rendered as a 64px bar across the TOP of the phone, on top of whatever
         that page put there (measured: 38x34px over #om-open on media.html).
         `height:64px` leaked the same way, which is why it measured 64 there and
         49 everywhere else.

         This is the bug class CLAUDE.md 4.1 already records for `body::before` --
         a bare-selector page rule colliding with a shared injected element -- so
         the same defence applies: declare the properties a bare `nav{}` can
         reach, and let id specificity do its job. */
      '#omega-mob{display:none;position:fixed;top:auto;bottom:0;left:0;right:0;height:auto;',
      'padding:0;border-bottom:0;z-index:9990;background:rgba(8,8,15,0.97);',
      'border-top:1px solid rgba(201,168,76,0.15);backdrop-filter:blur(12px)}',
      '#omega-mob ul{display:flex;list-style:none;margin:0;padding:0}',
      '#omega-mob ul li{flex:1}',
      '#omega-mob ul li a{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:9px 3px 11px;text-decoration:none;gap:3px}',
      '#omega-mob ul li a .mi{font-size:var(--fs-4,20px);line-height:1;transition:all .15s;color:#353330}',
      '#omega-mob ul li a .ml{font-family:"Courier Prime",monospace;font-size:12px;letter-spacing:1.5px;color:var(--muted)}',
      '#omega-mob ul li a.m-on .mi,#omega-mob ul li a:hover .mi{color:#C9A84C;text-shadow:0 0 10px rgba(201,168,76,0.6);transform:translateY(-2px)}',
      '#omega-mob ul li a.m-on .ml,#omega-mob ul li a:hover .ml{color:#C9A84C}',
      'html.omega-desktop-pointer #omega-mob{display:none!important}',
      'html.omega-desktop-pointer body{padding-bottom:0!important}',
      'html.omega-desktop-pointer aside.omega-side,html.omega-desktop-pointer aside.side{display:flex!important}',
      'html.omega-desktop-pointer .shell{flex-direction:row!important}',
      /* +76px: #cp-btn rests 16px above the dock and is 52px tall, so with only
         the dock reserved the last 68px of every phone page (the legal footer on
         17 pages) sat under it at full scroll. Measured 2026-10-25. */
      '@media(max-width:760px){#omega-mob{display:block}body{padding-bottom:calc(var(--omega-chrome-bottom,66px) + 76px)}aside.omega-side,aside.side{display:none!important}}',
      '@media(min-width:761px){#omega-mob{display:none}}',
      /* Top scan line */
      '#omega-top{position:fixed;top:0;left:0;right:0;height:2px;z-index:10000;pointer-events:none;background:linear-gradient(90deg,transparent,#C9A84C 30%,#00E5FF 70%,transparent);background-size:200% 100%;animation:top-sc 3.5s linear infinite}',
      /* width:0 + min-width:100% keeps this scroll strip out of its parent's min-content width. Without it the nowrap links
         (629-1216px) widened <main> past a 390px phone on 4 pages while body{overflow-x:hidden} hid the excess. */
      '.omega-workspace{display:flex;align-items:center;gap:6px;position:sticky;top:0;z-index:80;width:0;min-width:100%;box-sizing:border-box;padding:8px 12px;margin:0 0 12px;background:rgba(5,5,12,.88);border-bottom:1px solid rgba(201,168,76,.12);backdrop-filter:blur(14px);overflow-x:auto;scrollbar-width:none}',
      '.omega-workspace::-webkit-scrollbar{display:none}',
      '.omega-workspace .ow-home{display:flex;align-items:center;gap:6px;flex:0 0 auto;font:600 var(--fs-1,12px)/1 "Courier Prime",monospace;letter-spacing:1.4px;color:#C9A84C;text-decoration:none;padding:7px 9px;border:1px solid rgba(201,168,76,.25);border-radius:6px}',
      '.omega-workspace .ow-sep{color:rgba(133,131,123,.5);flex:0 0 auto}',
      '.omega-workspace .ow-current{font:600 var(--fs-1,12px)/1 "Courier Prime",monospace;letter-spacing:1.2px;color:var(--muted);white-space:nowrap}',
      '.omega-workspace .ow-link{font:500 var(--fs-1,12px)/1 "Courier Prime",monospace;letter-spacing:1px;color:var(--muted);text-decoration:none;white-space:nowrap;padding:7px 9px;border:1px solid transparent;border-radius:6px}',
      '.omega-workspace .ow-link:hover,.omega-workspace .ow-link.ow-on{color:#C9A84C;border-color:rgba(201,168,76,.25);background:rgba(201,168,76,.05)}',
      '@media(max-width:760px){.omega-workspace{top:0;margin-bottom:8px;padding:7px 8px}.omega-workspace .ow-link,.omega-workspace .ow-home{padding:9px 10px;font-size:12px}}',
      '@keyframes top-sc{0%{background-position:200% 0}100%{background-position:-200% 0}}',
    ].join('');
    (document.head||document.documentElement).appendChild(s);
  }

  var activeSection=PS[dp]||'command';

  /* ── PUBLISH THE MAP ────────────────────────────────────────────────────
     PS (page -> nav section) and SECTIONS (section -> label, icon, colour)
     are the platform's single source of truth for which axis a page belongs
     to, and they were private to this IIFE -- so anything else that wanted a
     page's axis had to keep its own copy, which is CLAUDE.md 8.1 class 8, the
     class that once assigned the wrong god and agent to 9 of 12 signs.
     omega-identity.js reads this instead of duplicating it: change a page's
     section HERE and its colour, eyebrow and hero follow with no other edit. */
  /* Published as OmegaAxis, NOT OmegaNav. `window.OmegaNav` is already probed
     by omega-emblems-catalog.js:578, which calls OmegaNav.updateEmblems() --
     an API nothing has ever assigned, so that call has never run on any page
     (CLAUDE.md 8.1 class 4b, a shared accessor nobody publishes). Publishing
     OmegaNav here made its guard pass and the call throw on every page. The
     dead path is recorded in GAP_ANALYSIS.md rather than papered over; this
     object owns a different, honest name. */
  window.OmegaAxis = window.OmegaAxis || {
    sectionOf: function (slug) { return PS[String(slug || '').toLowerCase()] || 'command'; },
    section: function (key) {
      for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].key === key) return SECTIONS[i];
      return null;
    },
    colourOf: function (slug) {
      var sec = this.section(this.sectionOf(slug));
      return sec ? sec.col : '#C9A84C';
    },
    labelOf: function (slug) {
      var sec = this.section(this.sectionOf(slug));
      return sec ? sec.label : 'COMMAND';
    },
    sections: function () { return SECTIONS.map(function (x) {
      return { key: x.key, label: x.label, icon: x.icon, col: x.col, href: x.href }; }); },
    slug: function () { return dp; },
    /* Every page the nav reaches, once each (first section wins), with its
       section. Read by omega-owner-deck.js so the deck never keeps a copy. */
    pages: function () {
      var seen = {}, out = [];
      SECTIONS.forEach(function (x) {
        x.sub.forEach(function (it) {
          var path = String(it[2]).split('#')[0];
          if (seen[path]) return;
          seen[path] = 1;
          out.push({ key: it[0], label: it[1], href: path, section: x.key,
                     sectionLabel: x.label, icon: x.icon, col: x.col, owner: it[3] === 'owner' });
        });
      });
      return out;
    }
  };

  function injectWorkspaceRail(){
    var main=document.querySelector('main');
    if(!main||document.getElementById('omega-workspace'))return;
    var sec=SECTIONS.filter(function(x){return x.key===activeSection;})[0];
    if(!sec)return;
    var currentLabel=dp.replace(/^game-/,'').toUpperCase().replace(/[-_]/g,' ');
    var rail=document.createElement('nav');
    rail.id='omega-workspace';
    rail.className='omega-workspace';
    rail.setAttribute('aria-label',sec.label+' workspace navigation');
    /* The trail starts at the visual door the member clicked (HOME, SOVEREIGN, INTELLIGENCE...), not the internal domain name.
       A section merged into a door keeps its own step; a hub does not repeat itself as the current page. */
    var door=doorOf(sec.key),here=location.pathname,pathOf=function(u){return String(u).split('#')[0];};
    var home=document.createElement('a');
    home.className='ow-home';home.href=door.href;home.textContent='Ω '+door.label;
    rail.appendChild(home);
    var addSep=function(){var sep=document.createElement('span');sep.className='ow-sep';sep.textContent='›';rail.appendChild(sep);};
    if(door.merged&&pathOf(sec.href)!==here){addSep();var up=document.createElement('a');up.className='ow-link';up.href=sec.href;up.textContent=sec.label;rail.appendChild(up);}
    if(pathOf(door.href)!==here){addSep();var cur=document.createElement('span');cur.className='ow-current';cur.textContent=(door.merged&&pathOf(sec.href)===here)?sec.label:currentLabel;rail.appendChild(cur);}
    compactSub(sec).filter(function(x){return x[0]!==dp;}).slice(0,5).forEach(function(x){
      var a=document.createElement('a');a.className='ow-link';a.href=workspaceHref(x[2]);a.textContent=x[1];rail.appendChild(a);
    });
    main.insertBefore(rail,main.firstChild);
  }

  /* The menu shows eight doors, so a door's page carries the sections grouped under it. */
  function injectGroupedDoors(){
    var main=document.querySelector('main');
    if(!main||document.getElementById('nd-also'))return;
    var head=SECTIONS.filter(function(x){return x.href===location.pathname&&groupOf(x.key)===x.key;})[0];
    if(!head)return;
    var merged=SECTIONS.filter(function(x){return x.key!==head.key&&groupOf(x.key)===head.key;});
    if(!merged.length)return;
    var row=document.createElement('nav');row.id='nd-also';row.className='nd-also';
    row.setAttribute('aria-label','More in '+doorOf(head.key).label);
    merged.forEach(function(x){
      var a=document.createElement('a');a.className='nd-door';a.href=x.href;
      var img=document.createElement('img');img.src=x.key==='intel'?'/assets/nav/intel.svg':x.key==='govern'?'/assets/nav/govern.svg':x.key==='insight'?'/assets/nav/insight.svg':'/assets/nav/'+x.key+'.webp';img.alt='';img.width=44;img.height=44;
      var name=document.createElement('span');name.textContent=x.label.charAt(0)+x.label.slice(1).toLowerCase();
      a.appendChild(img);a.appendChild(name);row.appendChild(a);
    });
    var rail=document.getElementById('omega-workspace');
    main.insertBefore(row,rail&&rail.parentNode===main?rail.nextSibling:main.firstChild);
  }

  /* A door's page, and each section page grouped under a door, opens on its picture. Pages that already
     open on a picture (.ohead) are left alone; HOME keeps its own sky. */
  var DOOR_ART={identity:'sovereign-leo',life:'warden-cancer',intel:'tutor-aquarius',ascend:'tutor-aquarius',vault:'merchant-taurus',order:'scout-gemini',
    cosmos:'oracle-scorpio',achieve:'historian-pisces',arena:'sentinel-aries',invest:'analyst-capricorn',services:'proxy-libra',
    media:'beacon-sagittarius',archive:'auditor-virgo'};
  /* Module pages behind a door carry the same art as a slimmer strip, so every page says which door it is in.
     HOME, the signed-out pages and pages that already open on a picture are left alone. */
  var NO_PIC={'':1,index:1,dashboard:1,account:1,enter:1,reset:1,terms:1,pending:1};
  function pictureHost(){
    var side=document.getElementById('omega-side');
    var list=document.querySelectorAll('main,.shell>.main,[role="main"],.page-shell,.page,.shell>.content,.shell>.wrap,#app,.wrap,.container');
    for(var i=0;i<list.length;i++){
      var el=list[i],cs=getComputedStyle(el);
      if(side&&el.contains(side))continue;
      if(cs.display.indexOf('flex')>-1&&cs.flexDirection.indexOf('row')===0)continue;
      return el;
    }
    return null;
  }
  function injectDoorPicture(){
    if(document.getElementById('nd-pic')||document.querySelector('.ohead'))return;
    var door=SECTIONS.filter(function(x){return x.href===location.pathname&&DOOR_ART[x.key];})[0];
    if(!door&&NO_PIC[location.pathname.replace(/^\//,'').replace(/\.html$/,'')])return;
    var main=pictureHost();
    if(!main)return;
    var key=door?door.key:activeSection;
    var img=document.createElement('img');img.id='nd-pic';img.className=door?'nd-pic':'nd-pic nd-sm';img.alt='';img.width=640;img.height=360;
    img.src='/assets/agents/'+(DOOR_ART[key]||DOOR_ART[groupOf(key)]||'ensemble')+'-640.webp';
    var row=document.getElementById('nd-also'),rail=document.getElementById('omega-workspace');
    main.insertBefore(img,row&&row.parentNode===main?row:rail&&rail.parentNode===main?rail.nextSibling:main.firstChild);
  }

  /* BUILD SIDEBAR */
  /* User-facing navigation is intentionally flatter than the physical HTML estate.
     Specialized pages remain addressable/deep-linkable, but only the highest-value
     jobs appear in the persistent dock. This turns hundreds of files into a small
     set of workspaces without deleting capabilities. */
  /* Route specialist navigation through its owning domain workspace.
     The original route remains available inside the workspace and by direct URL. */
  var HUB_ROUTE_BY_SECTION={
    command:'/dashboard.html',identity:'/profile.html',ascend:'/ascend.html',
    cosmos:'/cosmos.html',vault:'/vault.html',order:'/order.html',life:'/life.html',
    services:'/services.html',intel:'/intel.html',arena:'/sovereign-ai.html',
    govern:'/govern.html',invest:'/invest.html',achieve:'/achieve.html',media:'/media.html'
  };
  var HUB_SEPARATE_ROUTE_STEMS={
    '404':1,'500':1,offline:1,maintenance:1,login:1,signup:1,
    account:1,approvals:1,'contracts':1,'control-center':1,'control-plane':1,'graph-admin':1,
    kyc:1,portfolio:1,privacy:1,security:1,settings:1,
    subscriptions:1,terms:1,treasury:1,wallet:1
  };
  function isEmbeddedView(){
    if(new URLSearchParams(window.location.search).get('omega_embed')==='1') return true;
    if(window.parent===window) return false;
    try{
      var hubParentPaths=Object.keys(HUB_ROUTE_BY_SECTION).map(function(key){return HUB_ROUTE_BY_SECTION[key];});
      return window.parent.location.origin===window.location.origin &&
        hubParentPaths.indexOf(window.parent.location.pathname)!==-1;
    }catch(error){return false;}
  }
  /* Off: every page is served X-Frame-Options: DENY, so a module routed into its hub's frame showed an empty box.
     Links go to the page itself (bg.js then opens a tabbed page inside its hub). */
  var HUB_FRAMING=false;
  var NATIVE_PANEL_ROUTE={
    mylife:'life',dreams:'life',body:'life',workout:'life',sleep:'life',mood:'life',
    breath:'life',habits:'life',fasting:'life',gratitude:'life',water:'life',
    affirmations:'life',stoic:'life',rituals:'life'
  };
  function nativePanelTarget(rawHref){
    try{
      var url=new URL(rawHref,window.location.href);
      if(url.origin!==window.location.origin || url.search || url.hash) return null;
      var file=url.pathname.split('/').pop()||'';
      if(!file.toLowerCase().endsWith('.html')) return null;
      var stem=file.replace(/\.html$/i,'').toLowerCase();
      if(HUB_SEPARATE_ROUTE_STEMS[stem]) return null;
      var section=NATIVE_PANEL_ROUTE[stem],hub=section&&HUB_ROUTE_BY_SECTION[section];
      if(!hub) return null;
      var target=new URL(hub,window.location.origin);
      target.hash=stem;
      return {stem:stem,pathname:target.pathname,href:target.pathname+target.search+target.hash};
    }catch(error){return null;}
  }
  function workspaceHref(rawHref){
    try{
      if(isEmbeddedView()) return rawHref;
      var nativeTarget=nativePanelTarget(rawHref);
      if(nativeTarget) return nativeTarget.href;
      if(!HUB_FRAMING) return rawHref;
      var url=new URL(rawHref,window.location.href);
      if(url.origin!==window.location.origin || url.pathname===window.location.pathname) return rawHref;
      var file=url.pathname.split('/').pop()||'';
      if(!file.toLowerCase().endsWith('.html')) return rawHref;
      var modulePath=url.pathname.replace(/^\/+/, '');
      var stem=file.replace(/\.html$/i,'').toLowerCase();
      if(HUB_SEPARATE_ROUTE_STEMS[stem]) return rawHref;
      var section=PS[stem];
      var hub=HUB_ROUTE_BY_SECTION[section];
      if(!hub || url.pathname===hub) return rawHref;
      var target=new URL(hub,window.location.origin);
      target.searchParams.set('omega_module',modulePath);
      var forwarded=new URLSearchParams(url.search);
      ['omega_embed','omega_hub','omega_module','omega_module_query'].forEach(function(key){forwarded.delete(key);});
      if(forwarded.toString()) target.searchParams.set('omega_module_query',forwarded.toString());
      target.hash=url.hash;
      return target.pathname+target.search+target.hash;
    }catch(error){return rawHref;}
  }
  (function installWorkspaceRouteHandler(){
    if(isEmbeddedView()) return;
    window.addEventListener('click',function(event){
      if(event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var link=event.target && event.target.closest ? event.target.closest('a[href]') : null;
      if(!link || link.hasAttribute('download') || link.hasAttribute('onclick')) return;
      if(link.target && link.target.toLowerCase()!=='_self') return;
      var raw=link.getAttribute('href')||'';
      if(!raw || /^(#|javascript:|mailto:|tel:|data:|blob:)/i.test(raw)) return;
      var nativeTarget=nativePanelTarget(raw);
      if(nativeTarget && window.location.pathname===nativeTarget.pathname){
        var panelHost=document.querySelector('[data-omega-panels]');
        if(panelHost && panelHost.__omegaPanels && panelHost.__omegaPanels.has(nativeTarget.stem)){
          event.preventDefault();
          panelHost.__omegaPanels.open(nativeTarget.stem);
          return;
        }
      }
      var routed=workspaceHref(raw);
      if(routed===raw) return;
      event.preventDefault();
      window.location.assign(routed);
    },false);
  })();

  var COMPACT={
    /* search, notifications, chatbot and points are folded: the dashboard's
       command dock (omega-command-dock.js) carries ASK / POINTS / INBOX, and
       Ctrl/Cmd K is search. */
    command:['dashboard','missions','projects','guide'],
    identity:['profile','security'],
    life:['life','mylife','dreams','habits','journal'],
    ascend:['ascend','academy','focus','evolution','contributions','forge'],
    cosmos:['orrery','cosmos','sculpture','realms','world-atlas','elements','pantheons','houses','agents','horoscope'],
    vault:['vault','wallet','subscriptions','marketplace','blockchain'],
    order:['order','family','approvals','hall','sovereigns'],
    services:['services','creation-studio','consultancy','contracts','publishing','travel'],
    /* Legacy knowledge-graph routes redirect to insight.html; graph.html remains the separate Cosmos constellation. */
    intel:['insight','intel','intelligence','research','knowledge-loom','cipher'],
    arena:['arena','sovereign-ai','agent-network','analytics'],
    govern:['govern','control-center','observatory','enterprise','knowledge-loom','architecture'],
    invest:['invest','investment','portfolio','treasury','revenue','wallet','expenses','wealth'],
    /* Owner decision 2026-12-23: the progression pages are tabs of ladder.html (LADDER_TABS), each keeping its own
       design. This replaces the 2026-10-19 decision that listed grades, levels, phases and ascension beside it. */
    achieve:['ladder','achievements-alias-2'],
    archive:['archive','heritage','credentials','kyc','membership'],
    media:['media','movies','series','publications','visual-atlas','trailers']
  };
  /* These files are still the content of ladder.html's tabs; the menu opens them there, not on their own.
     scripts/tests/test_ladder_tabs.py holds this list to ladder.html's. */
  var LADDER_TABS=['grades','levels','phases','ascension','ascend','evolution','honors','achieve','leaderboard','my-quests','quest-progress','covenant','seasonal-events','hercules','domain-mastery','kings','triads','matrix','cosmetics','contributions'];
  SECTIONS.forEach(function(sec){sec.sub.forEach(function(x){
    var f=/^\/([\w-]+)\.html$/.exec(x[2]);
    if(f&&LADDER_TABS.indexOf(f[1])>-1){x[2]='/ladder.html#'+f[1];if(x[0]!=='ascend')x[3]='folded';}
  });});
  function compactSub(sec){
    var wanted=sec.compact||COMPACT[sec.key]||[];
    var byKey={};sec.sub.forEach(function(x){byKey[x[0]]=x;});
    var out=[];
    wanted.forEach(function(k){if(byKey[k]&&byKey[k][3]!=='folded')out.push(byKey[k]);});
    var active=null;
    sec.sub.forEach(function(x){if(x[0]===dp)active=x;});
    if(active && !out.some(function(x){return x[0]===active[0];}))out.push(active);
    return out;
  }
  /* DOORS, 15 -> 8. The dock, its tooltips and the phone drawer group the 15 sections into 8 doors so the
     achievements, media, services, investing and archive sections are no longer all behind MORE. Only the GROUPING
     changes: PS, SECTIONS, OmegaAxis, the full launcher (omega-menu), search and the owner deck still use the 15
     sections, so every page keeps its accent, hero and URL. A door keeps its head section's key, label and
     translation. Each merged door lists at most eight entries (GROUP_COMPACT) so merging does not lengthen the
     tooltips. To undo: render from SECTIONS instead of GROUPS. */
  var GROUP_OF={identity:'identity',govern:'identity',insight:'intel',
                ascend:'intel',achieve:'intel',arena:'intel',
                cosmos:'cosmos',media:'media',
                vault:'vault',invest:'vault',services:'order'};
  function groupOf(k){return GROUP_OF[k]||k;}
  var GROUP_COMPACT={
    identity:['profile','identity','passport','credentials','settings'],
    life:['life','mylife','dreams','habits','journal'],
    intel:['intel','news','research','automation','academy'],
    cosmos:['cosmos','world','horoscope','gaming','elements'],
    vault:['vault','wallet','expenses','portfolio','subscriptions'],
    order:['order','family','contacts','network','social'],
    media:['media','movies','series','trailers','creator']
  };
  var DOOR_LABEL={command:'HOME',identity:'SOVEREIGN',life:'LIFE',intel:'INTELLIGENCE',cosmos:'UNIVERSE',vault:'WEALTH',order:'NETWORK',media:'STUDIOS'};
  var DOOR_I18N={command:'nav_door_command',identity:'nav_door_identity',life:'nav_door_life',intel:'nav_door_intelligence',cosmos:'nav_sec_universe',vault:'nav_door_vault',order:'nav_door_order',media:'nav_door_studios'};
  function doorOf(secKey){
    var g=groupOf(secKey),head=SECTIONS.filter(function(x){return x.key===g;})[0]||SECTIONS[0];
    return {key:g,label:DOOR_LABEL[g]||head.label,href:head.href,merged:g!==secKey};
  }
  var GROUPS=[],seenGroup={};
  SECTIONS.forEach(function(sec){
    var g=groupOf(sec.key);if(seenGroup[g])return;seenGroup[g]=1;
    var members=SECTIONS.filter(function(x){return groupOf(x.key)===g;})
      .sort(function(a,b){return (b.key===g)-(a.key===g);});
    var head=members[0],byKey={},sub=[];
    members.forEach(function(m){m.sub.forEach(function(e){
      var have=byKey[e[0]];
      if(!have){byKey[e[0]]=e;sub.push(e);}
      else if(have[3]==='folded'&&e[3]!=='folded'){sub[sub.indexOf(have)]=e;byKey[e[0]]=e;}
    });});
    GROUPS.push({key:head.key,icon:head.icon,label:DOOR_LABEL[head.key]||head.label,lk:DOOR_I18N[head.key]||('nav_sec_'+head.key),col:head.col,href:head.href,sub:sub,compact:GROUP_COMPACT[g]});
  });
  /* One order everywhere: HOME, SOVEREIGN, LIFE, INTELLIGENCE, UNIVERSE, WEALTH, NETWORK, STUDIOS.
     The dashboard shows the seven non-Home destinations on compact screens. */
  var DOOR_ORDER=['command','identity','life','intel','cosmos','vault','order','media'];
  GROUPS.sort(function(a,b){var ia=DOOR_ORDER.indexOf(a.key),ib=DOOR_ORDER.indexOf(b.key);return (ia<0?99:ia)-(ib<0?99:ib);});
  var ACTIVE_GROUP=groupOf(activeSection);
  /* PROGRESSIVE DISCLOSURE. Fifteen domain sections are grouped into eight primary visual doors.
     Archive remains secondary behind MORE. Nothing is deleted: specialist routes stay in search, the full menu,
     the phone drawer and the owner deck; the active domain remains visible, and the choice is remembered. */
  var CORE_SECTIONS=['command','identity','life','intel','cosmos','vault','order','media'];
  var NAV_ALL=false; try{NAV_ALL=localStorage.getItem('omega_nav_all')==='1';}catch(e){}
  var h='';
  h+='<div class="on-hb">';
  /* The hamburger: first control in the rail (the design puts it top-left). In flow, so it cannot
     collide with Home the way the floating #om-open did; opens the full launcher. */
  h+='<button type="button" class="on-menu" id="on-menu" aria-label="Open the full menu" aria-haspopup="dialog" title="Menu"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>';
  h+='<div class="on-btn" id="on-back" title="Back">&#x2190;</div>';
  h+='</div>';
  /* A real <a>, not a div with onclick. This mark sits on EVERY page, so as a
     div it was the one keyboard-inaccessible control on all of them (measured:
     1 per page across the estate, 44 on dashboard where more are page-local).
     A native link is focusable, Enter-activatable, and supports middle-click
     and open-in-new-tab for free -- none of which a div+role can give back.
     Its only child is a <canvas>, so it has no text to name it: aria-label
     carries what the title attribute used to. */
  h+='<a class="on-brand" href="/dashboard.html" title="SYD OMEGA 91717" aria-label="SYD OMEGA 91717 — Command Bridge"><canvas id="on-bcv" width="88" height="88" style="width:44px;height:44px"></canvas></a>';
  h+='<div class="on-sections">';
  GROUPS.forEach(function(sec){
    var isAct=sec.key===ACTIVE_GROUP;
    var isDoor=CORE_SECTIONS.indexOf(sec.key)>-1;
    h+='<div class="on-item'+(isDoor?' on-door':'')+(CORE_SECTIONS.indexOf(sec.key)<0&&!isAct?' on-more-item':'')+'">';
    h+='<a class="on-icon'+(isAct?' on-active':'')+'" href="'+sec.href+'" style="--col:'+sec.col+'">';
    h+=isDoor?''
      :'<span class="on-glyph" style="color:'+(isAct?sec.col:'var(--muted)')+'">'+sec.icon+'</span>';
    h+='<span class="on-lbl" data-i18n="'+sec.lk+'">'+sec.label+'</span>';
    h+='</a>';
    /* Tooltip -- a SIBLING of the icon, never a child. It contains .tip-a
       anchors, and an <a> inside an <a> is invalid: the HTML parser's adoption
       agency algorithm hoists .on-tip out of .on-icon and re-parents the icon
       INSIDE the tooltip, so `.on-icon:hover .on-tip` matched 0 elements and
       all 15 section tooltips were permanently invisible on all 202 pages. */
    h+='<div class="on-tip"><div class="tip-head" data-i18n="'+sec.lk+'" style="color:'+sec.col+'">'+sec.label+'</div>';
    compactSub(sec).forEach(function(sub){
      var on=sub[0]===dp;
      var own=sub[3]==='owner';
      h+='<a class="tip-a'+(on?' tip-on':'')+(own?' tip-owner':'')+'" href="'+workspaceHref(sub[2])+'"'+(own?' style="display:none"':'')+'>';
      h+='<div class="tip-dot" style="background:'+(on?sec.col:'rgba(133,131,123,0.4)')+'"></div>';
      h+=sub[1]+'</a>';
    });
    if(sec.href && !compactSub(sec).some(function(x){return x[2]===sec.href;})){
      h+='<a class="tip-a tip-workspace" href="'+sec.href+'"><div class="tip-dot" style="background:'+sec.col+'"></div>OPEN WORKSPACE</a>';
    }
    h+='</div></div>';
  });
  h+='</div>';
  /* MORE is pinned OUTSIDE the scrolling section list (beside LOG OUT): inside it, a 700px-tall window pushed it below
     the fold behind a hidden scrollbar, which hides the one control the folding depends on. */
  h+='<div class="on-item on-more-wrap"><button type="button" class="on-icon on-more" id="on-more" aria-expanded="'+(NAV_ALL?'true':'false')+'" aria-label="Show or hide the other sections">';
  h+='<span class="on-glyph" style="color:var(--muted)">\u22EF</span>';
  h+='<span class="on-lbl on-lbl-more" data-i18n="nav_more">MORE</span><span class="on-lbl on-lbl-less" data-i18n="nav_less">LESS</span></button></div>';
  /* Owner-only: the one place that reaches every page. Hidden until bg.js
     confirms is_owner (body.omega-owner). An inline display:none, not the
     hidden attribute: .on-icon sets display itself and would override it.
     The page gates itself too; this only keeps members' docks uncluttered. */
  h+='<div class="on-item on-owner" style="display:none"><a class="on-icon'+(dp==='control-plane'?' on-active':'')+'" href="/control-plane.html" style="--col:#C9A84C" aria-label="Owner deck: every page">';
  h+='<span class="on-glyph" style="color:#C9A84C">\u03A9</span><span class="on-lbl">OWNER</span></a></div>';
  /* Owner-only: access requests waiting for a decision (count from bg.js,
     'omega:waiting'). A sibling item, never a badge inside the OWNER anchor:
     an <a> inside an <a> is rewritten by the parser (CLAUDE.md 8.1 class 10). */
  h+='<div class="on-item on-wait" style="display:none"><a class="on-icon" href="/approvals.html" style="--col:#E0736B">';
  h+='<span class="on-glyph on-wait-n" style="color:#E0736B"></span><span class="on-lbl">WAITING</span></a></div>';
  /* Generative-music fallback for pages with no visible .topbar (calm mode hides the controls dock, so the dock cannot carry it;
     the sidebar survives calm). Hidden until omega-music.js finds no topbar control; its click delegate and label sync cover it.
     A sibling button, never an <a> inside an <a>. */
  h+='<div class="on-item on-music-wrap" style="display:none"><button type="button" class="on-icon on-music" data-music-toggle="side" aria-pressed="false" aria-label="Toggle generative music" title="Play generative music">\u266C OFF</button></div>';
  h+='<div class="on-logout" id="on-logout">LOG OUT</div>';

  injectWorkspaceRail();
  injectGroupedDoors();
  injectDoorPicture();

  el.className='omega-side'+(NAV_ALL?' on-all':'');
  el.innerHTML=h;
  /* The eight primary doors' pictures, in the same order as the visual navigation. */
  var doorIcons=el.querySelectorAll('.on-door > a.on-icon');
  GROUPS.filter(function(x){return CORE_SECTIONS.indexOf(x.key)>-1;}).forEach(function(x,i){
    var img=document.createElement('img');img.className='on-art';var artName=DOOR_ART[x.key];img.src=x.key==='intel'?'/assets/nav/intel.svg':(artName?'/assets/agents/'+artName+'-640.webp':'/assets/nav/'+x.key+'.webp');img.alt='';img.width=44;img.height=44;
    if(doorIcons[i])doorIcons[i].insertBefore(img,doorIcons[i].firstChild);
  });
  (function(){
    var b=document.getElementById('on-more'); if(!b) return;
    b.addEventListener('click',function(){
      var on=el.classList.toggle('on-all');
      b.setAttribute('aria-expanded',on?'true':'false');
      try{localStorage.setItem('omega_nav_all',on?'1':'0');}catch(e){}   /* a blocked store only costs the memory */
    });
  })();

  /* Reveal owner-only entries once bg.js marks the owner. It adds the class
     after an async profile read, so watch for it rather than check once. */
  (function(){
    function reveal(){
      if(!(window.__omegaIsOwner||(document.body&&document.body.classList.contains('omega-owner')))) return false;
      document.querySelectorAll('.on-owner,.tip-owner,.ds-owner').forEach(function(n){n.style.display='';});
      return true;
    }
    function paintWaiting(n){
      document.querySelectorAll('.on-wait').forEach(function(item){
        var a=item.querySelector('a');
        if(!(n>0)){item.style.display='none';return;}
        item.querySelector('.on-wait-n').textContent=String(n);
        a.setAttribute('aria-label',n+(n===1?' person':' people')+' waiting for access approval');
        item.style.display='';
      });
    }
    /* The phone drawer is built later and calls this again. */
    window.__omegaPaintWaiting=function(){ if(window.__omegaWaiting!=null) paintWaiting(window.__omegaWaiting); };
    window.__omegaPaintWaiting();
    document.addEventListener('omega:waiting',function(e){paintWaiting(e.detail&&e.detail.count);});
    /* The phone drawer is built after this runs; it calls this again. */
    window.__omegaRevealOwner=reveal;
    if(reveal()||!document.body||typeof MutationObserver!=='function') return;
    var mo=new MutationObserver(function(){ if(reveal()) mo.disconnect(); });
    mo.observe(document.body,{attributes:true,attributeFilter:['class']});
  })();

  /* Tooltip placement. .on-tip is position:fixed (see the CSS note above), so
     nothing in CSS can keep it beside its own icon -- place it here, clamped
     into the viewport. It is measured while still opacity:0, which is safe:
     opacity does not affect layout, and max-height has already clamped the
     height by the time offsetHeight is read. Placed 2px OVER the icon's right
     edge on purpose: a gap is a dead zone that drops :hover as the pointer
     crosses it, and the panel's links are only reachable while hover holds. */
  function placeTip(item){
    if(!item) return;
    var tip=item.querySelector('.on-tip'); if(!tip) return;
    var icon=item.querySelector('.on-icon')||item;
    var ir=icon.getBoundingClientRect();
    tip.style.left=Math.round(ir.right-2)+'px';
    var h=tip.offsetHeight;
    var top=Math.round(ir.top);
    var chrome=parseFloat(getComputedStyle(document.documentElement)
      .getPropertyValue('--omega-chrome-bottom'))||0;
    var lowest=window.innerHeight-8-chrome-h;
    if(top>lowest) top=lowest;
    if(top<8) top=8;
    tip.style.top=top+'px';
  }
  var sections=el.querySelector('.on-sections');
  if(sections){
    sections.addEventListener('mouseover',function(e){
      placeTip(e.target.closest?e.target.closest('.on-item'):null);
    });
    sections.addEventListener('focusin',function(e){
      placeTip(e.target.closest?e.target.closest('.on-item'):null);
    });
    /* The dock scrolls and the panel does not follow a fixed element, so
       re-place whatever is currently open rather than leaving it stranded. */
    var reflow=function(){ placeTip(el.querySelector('.on-item:hover')||el.querySelector('.on-item:focus-within')); };
    sections.addEventListener('scroll',reflow,{passive:true});
    window.addEventListener('resize',reflow,{passive:true});
  }

  /* Back btn */
  document.getElementById('on-menu')?.addEventListener('click',function(){
    if(window.OmegaMenu&&typeof window.OmegaMenu.open==='function')window.OmegaMenu.open();
    else location.href='/search.html';   /* launcher not loaded yet: search reaches every page */
  });
  document.getElementById('on-back')?.addEventListener('click',function(){
    window.history.length>1?window.history.back():location.href='/dashboard.html';
  });

  /* Logout */
  document.getElementById('on-logout')?.addEventListener('click',function(){
    /* Reuse the shared client so signOut acts on the SAME GoTrueClient that
       holds the session. A fresh client here signs out a different instance
       under the same storage key -- the exact concurrent-use case Supabase
       warns about. Falls back to a one-off module if the singleton is absent. */
    if(window.OmegaSB){
      window.OmegaSB.get().then(function(sb){
        return sb.auth.signOut();
      }).then(function(){ location.href='/account.html'; })
        .catch(function(){ location.href='/account.html'; });
      return;
    }
    var sc=document.createElement('script');sc.type='module';
    sc.textContent='import{createClient}from"/vendor/supabase-js.js";createClient("https://ydqhzvvoyufiiqvzcjns.supabase.co","sb_publishable_9KlhhnvRs4OKgw6nxXHmYw_GxszJ46q").auth.signOut().then(()=>location.href="/account.html")';
    document.body.appendChild(sc);
  });

  /* Rotating Omega brand */
  (function(){
    var cv=document.getElementById('on-bcv');if(!cv)return;
    var ctx=cv.getContext('2d'),t=0,on=true,last=0;
    /* Authored 88x88 for a 44px box (sharp at 2x); above 2x the store grows by dpr/2 and the context carries it. */
    var K=Math.max(1,Math.min(window.devicePixelRatio||1,3)/2);
    if(K>1){cv.width=cv.height=Math.round(88*K);ctx.setTransform(K,0,0,K,0,0);}
    /* It drew at 60fps with a shadowBlur for the life of every page -- also on
       phones, where the sidebar is hidden and this canvas is 0x0. Now it draws
       only while on screen, at 30fps; t advances by elapsed time, so the turn
       keeps its speed. */
    if(window.IntersectionObserver)new IntersectionObserver(function(es){on=es[es.length-1].isIntersecting;}).observe(cv);
    function f(now){
      now=now||performance.now();
      if(!on||(last&&now-last<1000/30-1)){requestAnimationFrame(f);return;}
      t+=.022*(last?Math.min(3,(now-last)/(1000/60)):1);last=now;ctx.clearRect(0,0,88,88);
      ctx.save();ctx.translate(44,44);
      ctx.save();ctx.rotate(t*.5);ctx.beginPath();ctx.arc(0,0,38,0,Math.PI*2);ctx.strokeStyle='rgba(201,168,76,0.2)';ctx.lineWidth=1;ctx.stroke();ctx.restore();
      ctx.save();ctx.rotate(-t*.8);ctx.beginPath();ctx.ellipse(0,0,36,13,0,0,Math.PI*2);ctx.strokeStyle='rgba(201,168,76,0.12)';ctx.lineWidth=0.8;ctx.stroke();ctx.restore();
      ctx.fillStyle='rgba(201,168,76,'+(0.7+0.28*Math.sin(t*1.5))+')';
      ctx.shadowColor='rgba(201,168,76,0.7)';ctx.shadowBlur=12+4*Math.sin(t);
      ctx.font='700 22px "Cinzel Decorative",serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('\u03A9',0,1);ctx.shadowBlur=0;
      ctx.restore();requestAnimationFrame(f);
    }
    f();
  })();

  /* ===== MOBILE NAV -- ALL 9 SECTIONS ===== */
  if(!document.getElementById('omega-mob')){
    /* CSS for mobile nav + drawer */
    var mcs=document.createElement('style');mcs.id='omega-mob-css';
    mcs.textContent=[
      '#omega-mob{display:none;position:fixed;bottom:0;left:0;right:0;z-index:9990;background:rgba(8,8,15,.97);border-top:1px solid rgba(201,168,76,.15);backdrop-filter:blur(16px)}',
      '#omega-mob-bar{display:flex;list-style:none;margin:0;padding:0}',
      '.mob-item{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:9px 3px 12px;cursor:pointer;text-decoration:none;gap:3px;border:none;background:transparent}',
      '.mob-item .mi{font-size:20px;line-height:1;color:#353330;transition:all .15s}',
      '.mob-item .ml{font-family:"Courier Prime",monospace;font-size:12px;letter-spacing:1.5px;color:var(--muted);transition:all .15s}',
      '.mob-item.m-on .mi,.mob-item:hover .mi{color:#C9A84C;text-shadow:0 0 10px rgba(201,168,76,.6);transform:translateY(-2px)}',
      '.mob-item.m-on .ml,.mob-item:hover .ml{color:#C9A84C}',
      '.mob-item.mob-menu-btn .mi{color:#85837b}',
      '.mob-item.mob-menu-btn.menu-open .mi{color:#C9A84C}',
      /* DRAWER */
      '#omega-drawer{position:fixed;bottom:-100%;left:0;right:0;z-index:9989;background:rgba(8,8,15,.99);border-top:1px solid rgba(201,168,76,.25);backdrop-filter:blur(20px);transition:bottom .3s cubic-bezier(.25,.46,.45,.94);max-height:85vh;overflow-y:auto;padding-bottom:16px}',
      '#omega-drawer.drawer-open{bottom:66px}',
      '.drawer-header{display:flex;align-items:center;justify-content:space-between;padding:16px 18px;border-bottom:1px solid rgba(201,168,76,.1)}',
      '.dh-title{font-family:"Cinzel Decorative",serif;font-size:14px;color:#C9A84C;font-weight:700;letter-spacing:2px}',
      '.dh-close{font-family:"Courier Prime",monospace;font-size:12px;letter-spacing:2px;color:#85837b;cursor:pointer;padding:6px 12px;border:1px solid rgba(201,168,76,.2)}',
      '.drawer-sections{display:grid;grid-template-columns:1fr 1fr;gap:0}',
      '#omega-drawer:not(.ds-all) .drawer-sections{display:none}',
      '.nd-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:12px 14px 0}',
      '#omega-drawer a.nd-tile{position:relative;display:block;height:104px;min-height:0;margin:0;padding:0;border-radius:14px;overflow:hidden;border:1px solid rgba(201,168,76,.28);text-decoration:none}',
      '#omega-drawer a.nd-tile:first-child{grid-column:1/-1}',
      '#omega-drawer a.nd-tile img{display:block;width:100%;height:100%;margin:0;object-fit:cover;object-position:center 20%}',
      '#omega-drawer a.nd-tile span{position:absolute;left:0;right:0;bottom:0;padding:22px 10px 7px;font:700 var(--fs-3,16px) var(--D,"Cinzel Decorative",serif);letter-spacing:1px;color:#F6E7B0;background:linear-gradient(transparent,rgba(2,2,6,.94))}',
      '#omega-drawer a.nd-tile.nd-on{border-color:#E8C966}',
      '.ds-section{border-right:1px solid rgba(201,168,76,.08);border-bottom:1px solid rgba(201,168,76,.08);padding:14px 16px}',
      '.ds-section:nth-child(2n){border-right:none}',
      '#omega-drawer:not(.ds-all) .ds-section.ds-more{display:none}#omega-drawer:not(.ds-all) .ds-link.ds-extra{display:none}',
      '#omega-drawer .dm-less,#omega-drawer.ds-all .dm-more{display:none}',
      '#omega-drawer.ds-all .dm-less{display:inline}',
      /* padding here is what carries these to a real touch size: the drawer is
         the ONLY navigation on a phone (the desktop aside is display:none
         below 761px), and measured at 375px every one of its 82 links and 11
         section heads came out 21px tall -- under the 24px WCAG 2.5.8 floor,
         and far under 44px. The text size is left alone; only the hit area
         grows. */
      '.dss-head{display:flex;align-items:center;gap:8px;margin-bottom:10px;padding:5px 2px;min-height:24px;cursor:pointer;text-decoration:none}',
      '.dss-icon{font-size:var(--fs-4,20px);color:var(--muted)}',
      '.dss-label{font-family:"Courier Prime",monospace;font-size:12px;letter-spacing:2px;color:#85837b}',
      '.dss-head:hover .dss-icon,.dss-head.ds-on .dss-icon{color:#C9A84C;text-shadow:0 0 8px rgba(201,168,76,.5)}',
      '.dss-head:hover .dss-label,.dss-head.ds-on .dss-label{color:#C9A84C}',
      '.ds-links{display:flex;flex-direction:column;gap:3px;padding-left:4px}',
      '.ds-link{font-family:"Courier Prime",monospace;font-size:12px;color:var(--muted);text-decoration:none;padding:9px 6px;min-height:24px;border-left:2px solid transparent;transition:all .13s;letter-spacing:1px}',
      '.ds-link:hover,.ds-link.dl-on{color:#C9A84C;border-left-color:#C9A84C;background:rgba(201,168,76,.04);padding-left:8px}',
      '@media(min-width:761px){#omega-mob{display:none!important}#omega-drawer{display:none!important}}',
      '@media(max-width:760px){#omega-mob{display:block}body{padding-bottom:calc(var(--omega-chrome-bottom,66px) + 76px)}}',
      /* ===== MOBILE HARDENING -- no sideways scroll, tables + media fit ===== */
      '@media(max-width:760px){',
        'html,body{overflow-x:hidden;max-width:100vw}',
        '.main,.shell,.pad{max-width:100vw}',
        'table{display:block;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}',
        'img,video,iframe{max-width:100%;height:auto}',
        'canvas,svg{max-width:100%}',
        'pre,code{max-width:100%;overflow-x:auto}',
        '.topbar .t small{display:block;font-size:12px;line-height:1.5;margin-top:3px;white-space:normal}',
        /* Phone header: HOME is in the bottom bar, SOUND and MUSIC are in MENU. Touch devices only -- a narrow
           desktop window has neither the bar nor the menu. */
        'html:not(.omega-desktop-pointer) #omega-tb-nav a.tnav-btn,html:not(.omega-desktop-pointer) .topbar [data-ambient-toggle],html:not(.omega-desktop-pointer) .topbar [data-music-toggle]{display:none!important}',
        /* Title bar in two rows: BACK with the title, then the small controls. The long subtitle keeps two lines
           (the full text stays in the page for screen readers). */
        'html:not(.omega-desktop-pointer) .topbar{flex-wrap:wrap;row-gap:8px;column-gap:6px;padding:12px 10px!important}',
        'html:not(.omega-desktop-pointer) .topbar>#omega-tb-nav{order:-2;margin:0}',
        'html:not(.omega-desktop-pointer) .topbar>.t{order:-1;flex:1 1 calc(100% - 100px);min-width:0}',
        'html:not(.omega-desktop-pointer) .topbar>.t small{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}',
        'html:not(.omega-desktop-pointer) .topbar>.omega-live-pulse{display:none}',
      '}',
    ].join('');
    (document.head||document.documentElement).appendChild(mcs);

    /* BOTTOM BAR - HOME, LIFE, INTELLIGENCE, WEALTH + MENU. The other visual doors
       (SOVEREIGN, UNIVERSE, NETWORK, STUDIOS) remain one tap away in the drawer. */
    var MOB5=[
      {icon:'\u2302',label:DOOR_LABEL.command,lk:DOOR_I18N.command,href:'/dashboard.html',key:'command'},
      {icon:'\u2665\uFE0E',label:DOOR_LABEL.life,lk:DOOR_I18N.life,href:'/life.html',key:'life'},
      {icon:'\u25CE',label:DOOR_LABEL.intel,lk:DOOR_I18N.intel,href:'/intel.html',key:'intel'},
      {icon:'\u03A9',label:DOOR_LABEL.vault,lk:DOOR_I18N.vault,href:'/vault.html',key:'vault'},
      {icon:'\u2630',label:'MENU',key:'menu',isMenu:true},
    ];

    var mob=document.createElement('nav');mob.id='omega-mob';
    var ul=document.createElement('ul');ul.id='omega-mob-bar';
    MOB5.forEach(function(m){
      var li=document.createElement('li');li.style.flex='1';
      var a=document.createElement('a');
      a.className='mob-item'+(m.isMenu?' mob-menu-btn':m.key===groupOf(activeSection)?' m-on':'');
      if(!m.isMenu){a.href=m.href;}else{a.href='#';}
      var mi=document.createElement('span');mi.className='mi';mi.textContent=m.icon;
      var ml=document.createElement('span');ml.className='ml';ml.textContent=m.label;if(m.lk)ml.setAttribute('data-i18n',m.lk);
      a.appendChild(mi);a.appendChild(ml);
      if(m.isMenu){
        a.addEventListener('click',function(e){e.preventDefault();toggleDrawer();});
      }
      li.appendChild(a);ul.appendChild(li);
    });
    mob.appendChild(ul);document.body.appendChild(mob);

    /* DRAWER -- ALL 9 SECTIONS */
    /* DRAWER — derived from SECTIONS so mobile and desktop cannot drift. */
    var DRAWER_SECTIONS=GROUPS.map(function(sec){
      return {
        icon:sec.icon,label:sec.label,lk:sec.lk,col:sec.col,href:sec.href,key:sec.key,
        /* The drawer leads with the same short list as the dock tooltip; the rest of the door's links are
           marked ds-extra and appear with MORE SECTIONS (ds-all), so nothing is lost on a phone. */
        links:(function(){var short={};compactSub(sec).forEach(function(x){short[x[0]]=1;});
          return sec.sub.filter(function(sub){return sub[3]!=='folded';}).map(function(sub){return [sub[1],sub[2],sub[3]==='owner',!short[sub[0]]];});})()
      };
    });

    var drawer=document.createElement('div');drawer.id='omega-drawer';
    var dh=document.createElement('div');dh.className='drawer-header';
    dh.innerHTML='<div class="dh-title">&#937; SYD OMEGA 91717</div><div class="dh-close" id="drawer-close">CLOSE &#x2715;</div>';
    drawer.appendChild(dh);
    /* The owner's one place, first in the phone menu (the desktop dock item
       does not exist on a phone). Hidden until bg.js confirms is_owner. */
    var dOwner=document.createElement('a');dOwner.className='dss-head ds-owner';dOwner.href='/control-plane.html';
    dOwner.style.display='none';dOwner.style.cssText+=';color:#E8C766;font-family:var(--M,"Courier Prime",monospace);font-size:var(--fs-2,14px);letter-spacing:3px;padding:14px 18px;border-bottom:1px solid rgba(232,199,102,.25)';dOwner.textContent='\u03A9 OWNER DECK \u00B7 EVERY PAGE';
    drawer.appendChild(dOwner);
    var dWait=document.createElement('div');dWait.className='on-wait';dWait.style.display='none';
    var dWaitA=document.createElement('a');dWaitA.href='/approvals.html';
    dWaitA.style.cssText='display:block;color:#E0736B;font-family:var(--M,"Courier Prime",monospace);font-size:var(--fs-2,14px);letter-spacing:3px;padding:12px 18px;border-bottom:1px solid rgba(224,115,107,.3);text-decoration:none';
    var dWaitN=document.createElement('span');dWaitN.className='on-wait-n';
    dWaitA.appendChild(dWaitN);dWaitA.appendChild(document.createTextNode(' WAITING FOR APPROVAL'));
    dWait.appendChild(dWaitA);drawer.appendChild(dWait);
    /* DRAWER QUICK — search, concierge and the command palette are folded out
       of the section lists, so on a phone this row is their only entry. */
    var dq=document.createElement('div');dq.className='drawer-quick';
    dq.style.cssText='display:flex;flex-wrap:wrap;gap:6px;padding:10px 14px;border-bottom:1px solid rgba(201,168,76,.15)';
    [['/search.html','⌕ SEARCH'],['/chatbot.html','✦ CONCIERGE'],[null,'⌘ COMMAND']].forEach(function(q){
      var el=document.createElement(q[0]?'a':'button');el.className='ds-link drawer-quick-item';el.textContent=q[1];
      el.style.cssText='flex:1 0 30%;min-height:44px;display:flex;align-items:center;justify-content:center;padding:0 4px;border:1px solid rgba(201,168,76,.22);border-radius:7px;background:rgba(201,168,76,.05);color:#E8C97A;font:12px "Courier Prime",monospace;letter-spacing:1px;text-decoration:none;cursor:pointer';
      if(q[0])el.href=q[0];else{el.type='button';el.addEventListener('click',function(){closeDrawer();if(window.OmegaCommandPalette)window.OmegaCommandPalette.open();});}
      dq.appendChild(el);
    });
    /* Generative music: the sidebar fallback does not exist on a phone (the aside is display:none below 761px), so the
       opened menu carries it. Always present here (the drawer is only seen when opened); omega-music.js's click delegate
       and label sync already cover [data-music-toggle], and it never closes the drawer so the new state is visible. */
    var dMus=document.createElement('button');dMus.type='button';dMus.className='ds-link drawer-quick-item';
    dMus.setAttribute('data-music-toggle','drawer');dMus.setAttribute('aria-pressed','false');
    dMus.setAttribute('aria-label','Toggle generative music');dMus.title='Play generative music';
    dMus.textContent='\u266C OFF';
    dMus.style.cssText=dq.lastChild.style.cssText;
    dq.appendChild(dMus);
    /* Ambient sound, likewise: omega-ambient.js's click delegate and label sync cover [data-ambient-toggle]. */
    var dSnd=document.createElement('button');dSnd.type='button';dSnd.className='ds-link drawer-quick-item';
    dSnd.setAttribute('data-ambient-toggle','drawer');dSnd.setAttribute('aria-pressed','false');
    dSnd.setAttribute('aria-label','Toggle ambient sound');dSnd.title='Enable ambient sound';
    dSnd.textContent='\u266A OFF';
    dSnd.style.cssText=dMus.style.cssText;
    dq.appendChild(dSnd);
    drawer.appendChild(dq);
    /* ALL PAGES — omega-menu.js's searchable launcher. Its own hamburger button
       is hidden on a phone (bg.js, "Phone chrome budget"), so without this row the
       launcher had no way to open there. Hidden if the module did not load. */
    var dAll=document.createElement('button');dAll.type='button';dAll.className='drawer-allpages';dAll.id='drawer-allpages';
    dAll.setAttribute('aria-label','Search all pages');dAll.textContent='☰  ALL PAGES';
    dAll.style.cssText='display:block;width:calc(100% - 28px);min-height:44px;margin:10px 14px 0;padding:0 4px;border:1px solid rgba(201,168,76,.22);border-radius:7px;background:rgba(201,168,76,.05);color:#E8C97A;font:12px "Courier Prime",monospace;letter-spacing:2px;cursor:pointer;-webkit-text-fill-color:currentColor';
    dAll.addEventListener('click',function(){closeDrawer();if(window.OmegaMenu)window.OmegaMenu.open();});
    drawer.appendChild(dAll);
    var doors=document.createElement('nav');doors.className='nd-grid';doors.setAttribute('aria-label','Main doors');
    DOOR_ORDER.forEach(function(key){
      var sec=GROUPS.filter(function(x){return x.key===key;})[0];if(!sec)return;
      var a=document.createElement('a');a.className='nd-tile'+(key===ACTIVE_GROUP?' nd-on':'');a.href=sec.href;
      var img=document.createElement('img');img.src='/assets/nav/'+key+'.webp';img.alt='';img.width=192;img.height=192;img.loading='lazy';
      var name=document.createElement('span');name.textContent=sec.label;name.setAttribute('data-i18n',sec.lk);
      a.appendChild(img);a.appendChild(name);
      a.addEventListener('click',function(){setTimeout(closeDrawer,100);});
      doors.appendChild(a);
    });
    drawer.insertBefore(doors,dq);
    var dsgrid=document.createElement('div');dsgrid.className='drawer-sections';
    DRAWER_SECTIONS.forEach(function(sec){
      var ds=document.createElement('div');ds.className='ds-section'+(CORE_SECTIONS.indexOf(sec.key)<0&&sec.key!==ACTIVE_GROUP?' ds-more':'');
      var head=document.createElement('a');head.className='dss-head'+(sec.key===ACTIVE_GROUP?' ds-on':'');head.href=sec.href;
      var emblemHTML='';if(window.OmegaEmblems&&window.OmegaEmblems[sec.key]){emblemHTML='<span class="dss-emblem" style="color:'+sec.col+';font-size:20px;display:inline-block;margin-right:8px;">'+window.OmegaEmblems[sec.key]+'</span>';}
      head.innerHTML=emblemHTML+'<span class="dss-icon" style="color:'+(sec.key===ACTIVE_GROUP?sec.col:'')+'">'+sec.icon+'</span><span class="dss-label" data-i18n="'+sec.lk+'" style="color:'+(sec.key===ACTIVE_GROUP?sec.col:'')+'">'+sec.label+'</span>';
      ds.appendChild(head);
      var links=document.createElement('div');links.className='ds-links';
      sec.links.forEach(function(lk){
        var a=document.createElement('a');a.className='ds-link'+(lk[2]?' ds-owner':'')+(lk[3]?' ds-extra':'');a.href=lk[1];a.textContent=lk[0];
        /* Owner-only entries stay hidden until the owner is confirmed; the
           drawer used to list OWNER DECK for every member on a phone. */
        if(lk[2])a.style.display='none';
        links.appendChild(a);
      });
      ds.appendChild(links);dsgrid.appendChild(ds);
    });
    drawer.appendChild(dsgrid);
    /* Same rule as the desktop dock: the eight primary doors first, Archive and specialist routes one tap away. */
    var dMore=document.createElement('button');dMore.type='button';dMore.id='drawer-more';dMore.className='drawer-more';
    dMore.innerHTML='<span class="dm-more" data-i18n="nav_more_sections">MORE SECTIONS</span><span class="dm-less" data-i18n="nav_fewer_sections">FEWER SECTIONS</span>';
    dMore.setAttribute('aria-expanded',NAV_ALL?'true':'false');
    dMore.style.cssText='display:block;width:calc(100% - 28px);min-height:44px;margin:12px 14px 14px;padding:0 4px;border:1px solid rgba(201,168,76,.22);border-radius:7px;background:rgba(201,168,76,.05);color:#E8C966;font-family:var(--M,"Courier Prime",monospace);font-size:var(--fs-2,14px);letter-spacing:2px;cursor:pointer';
    if(NAV_ALL)drawer.classList.add('ds-all');
    dMore.addEventListener('click',function(){
      var on=drawer.classList.toggle('ds-all');
      dMore.setAttribute('aria-expanded',on?'true':'false');
      try{localStorage.setItem('omega_nav_all',on?'1':'0');}catch(e){}
    });
    drawer.appendChild(dMore);document.body.appendChild(drawer);
    if(window.__omegaRevealOwner)window.__omegaRevealOwner();
    if(window.__omegaPaintWaiting)window.__omegaPaintWaiting();

    document.getElementById('drawer-close').addEventListener('click',function(){closeDrawer();});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'){var d=document.getElementById('omega-drawer');if(d&&d.classList.contains('drawer-open'))closeDrawer();}});
    drawer.addEventListener('click',function(e){if(e.target===drawer) closeDrawer();});

    function toggleDrawer(){
      var d=document.getElementById('omega-drawer');
      var btn=document.querySelector('.mob-menu-btn');
      if(d.classList.contains('drawer-open')){closeDrawer();}
      else{d.classList.add('drawer-open');if(btn)btn.classList.add('menu-open');}
    }
    function closeDrawer(){
      var d=document.getElementById('omega-drawer');
      var btn=document.querySelector('.mob-menu-btn');
      d.classList.remove('drawer-open');if(btn)btn.classList.remove('menu-open');
    }
    window.__closeOmegaDrawer=closeDrawer;
    /* Close drawer on navigation */
    document.querySelectorAll('.ds-link:not([data-music-toggle]):not([data-ambient-toggle]),.dss-head').forEach(function(a){
      a.addEventListener('click',function(){setTimeout(closeDrawer,100);});
    });
  }

  /* ── ELEMENTAL THEMING DISPATCHER (Phase 4) ────────────────────────────
     Listen for nav section changes and emit theme-update events. */
  var currentAxis = PS[dp] || 'command';
  window.addEventListener('omega-axis-change', function(e) {
    var detail = e.detail || {};
    currentAxis = detail.axis || currentAxis;
    /* Theme module subscribes to this event and handles tier gating */
    document.dispatchEvent(new CustomEvent('omega-theme-update', { detail: detail }));
  });

  /* ── LOCAL NAVIGATION MEMORY ────────────────────────────────────────
     Device-local only: not server truth, account state, telemetry, or audit data. */
  (function(){
    try{
      var key='omega:recent-pages';
      var now=location.pathname+(location.hash||'');
      var label=document.title||((location.pathname.split('/').pop()||'dashboard').replace('.html','').replace(/[-_]/g,' ').toUpperCase());
      var list=JSON.parse(localStorage.getItem(key)||'[]');
      if(!Array.isArray(list))list=[];
      list=list.filter(function(x){return x&&x.href&&x.href!==now;}).slice(0,7);
      list.unshift({href:now,label:label});
      localStorage.setItem(key,JSON.stringify(list.slice(0,8)));
    }catch(e){}
  })();

  /* ── UNIVERSAL KEYBOARD ACCESS ─────────────────────────────────────
     Every nav-managed page gets one deterministic skip target. Existing page
     accessibility modules remain authoritative when already present. */
  (function(){
    try{
      var main=document.querySelector('main')||document.querySelector('[role="main"]')||document.querySelector('.main')||document.getElementById('app');
      if(!main)return;
      if(!main.id)main.id='omega-main-content';
      if(!document.querySelector('.skip-link,#omega-skip')){
        var skip=document.createElement('a');
        skip.className='skip-link';skip.id='omega-skip';skip.href='#'+main.id;
        skip.textContent='SKIP TO CONTENT';
        skip.style.cssText='position:fixed;left:8px;top:-60px;z-index:2147483647;padding:10px 14px;background:#C9A84C;color:#020206;text-decoration:none;font:700 12px "Courier Prime",monospace;letter-spacing:1px;border-radius:5px;transition:top .12s ease';
        skip.addEventListener('focus',function(){skip.style.top='8px';});
        skip.addEventListener('blur',function(){skip.style.top='-60px';});
        document.body.insertBefore(skip,document.body.firstChild);
      }
    }catch(e){}
  })();

  /* ── UNIVERSAL COMMAND PALETTE ───────────────────────────────────────
     Inspired by the command-first navigation used by Vercel and modern
     operator dashboards: one keyboard shortcut exposes the whole platform
     without forcing visitors to learn the sidebar hierarchy.
     Ctrl/Cmd+K opens it; Escape closes it; arrows move; Enter opens. */
  (function(){
    if(document.getElementById('omega-command-palette')) return;

    function buildNavIndex(){
      var all=[];
      for(var si=0;si<SECTIONS.length;si++){
        var sec=SECTIONS[si];
        all.push({key:sec.key,label:sec.label,href:sec.href,section:sec.label,icon:sec.icon,col:sec.col});
        for(var sj=0;sj<sec.sub.length;sj++){
          var item=sec.sub[sj];
          if(item[3]==='owner'&&!window.__omegaIsOwner) continue;
          all.push({key:item[0],label:item[1],href:workspaceHref(item[2]),section:sec.label,icon:sec.icon,col:sec.col});
        }
      }
      var seen={};
      all=all.filter(function(x){
        if(seen[x.href]) return false;
        seen[x.href]=true;
        return true;
      });
      var recent=[],pinned=[];
      try{
        var r=JSON.parse(localStorage.getItem('omega:recent-pages')||'[]');
        if(Array.isArray(r))r.forEach(function(p){
          var recentHref=workspaceHref(p.href);
          var hit=all.filter(function(x){return x.href===recentHref;})[0];
          if(hit && !recent.some(function(x){return x.href===hit.href;}))
            recent.push({key:hit.key,label:'RECENT · '+hit.label,href:hit.href,section:hit.section,icon:'↺',col:'#00E5FF'});
        });
      }catch(e){}
      try{
        for(var li=0;li<localStorage.length;li++){
          var k=localStorage.key(li)||'';
          if(k.indexOf('omega:pinned:')!==0||localStorage.getItem(k)!=='1')continue;
          var href=k.slice('omega:pinned:'.length);
          var pinnedHref=workspaceHref(href);
          var hit2=all.filter(function(x){return x.href===pinnedHref;})[0];
          if(hit2)pinned.push({key:hit2.key,label:'PINNED · '+hit2.label,href:hit2.href,section:hit2.section,icon:'★',col:'#C9A84C'});
        }
      }catch(e){}
      return {all:all,recent:recent.slice(0,8),pinned:pinned.slice(0,8)};
    }
    var navIndex=buildNavIndex();
    var all=navIndex.all;

    var wrap=document.createElement('div');
    wrap.id='omega-command-palette';
    wrap.setAttribute('aria-hidden','true');
    wrap.style.cssText='display:none;position:fixed;inset:0;z-index:2147483000;background:rgba(2,2,6,.72);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);align-items:flex-start;justify-content:center;padding:11vh 18px 24px;box-sizing:border-box';

    var panel=document.createElement('div');
    panel.setAttribute('role','dialog');
    panel.setAttribute('aria-modal','true');
    panel.setAttribute('aria-label','Omega quick navigation');
    panel.style.cssText='width:min(720px,100%);max-height:min(72vh,680px);overflow:hidden;background:#0A0A0F;border:1px solid rgba(201,168,76,.28);box-shadow:0 30px 100px rgba(0,0,0,.65),0 0 40px rgba(0,229,255,.08);border-radius:16px';

    var head=document.createElement('div');
    head.style.cssText='display:flex;align-items:center;gap:12px;padding:14px 16px;border-bottom:1px solid rgba(255,255,255,.08)';
    var glyph=document.createElement('span');
    glyph.textContent='Ω';
    glyph.style.cssText='font:700 22px Cinzel Decorative,serif;color:#C9A84C;min-width:26px;text-align:center';
    var input=document.createElement('input');
    input.type='search';
    input.autocomplete='off';
    input.spellcheck=false;
    input.placeholder='Search pages, hubs, tools…';
    input.setAttribute('aria-label','Search pages and hubs');
    input.setAttribute('role','combobox');
    input.setAttribute('aria-autocomplete','list');
    input.setAttribute('aria-controls','omega-command-palette-list');
    input.setAttribute('aria-expanded','false');
    input.style.cssText='flex:1;min-width:0;background:transparent;border:0;outline:0;color:#E8C97A;font:16px "Courier Prime",monospace;letter-spacing:.3px';
    var esc=document.createElement('kbd');
    esc.textContent='ESC';
    esc.style.cssText='padding:4px 7px;border:1px solid rgba(255,255,255,.14);border-radius:5px;color:rgba(232,201,122,.65);font:12px "Courier Prime",monospace';
    head.appendChild(glyph);head.appendChild(input);head.appendChild(esc);

    var list=document.createElement('div');
    list.id='omega-command-palette-list';
    list.setAttribute('role','listbox');
    list.setAttribute('aria-label','Navigation results');
    list.style.cssText='padding:8px;overflow:auto;max-height:58vh';
    var live=document.createElement('div');live.setAttribute('role','status');live.setAttribute('aria-live','polite');live.setAttribute('aria-atomic','true');live.style.cssText='position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0';live.textContent='Quick navigation ready';

    var foot=document.createElement('div');
    foot.style.cssText='padding:9px 14px;border-top:1px solid rgba(255,255,255,.07);color:rgba(255,255,255,.42);font:12px "Courier Prime",monospace;letter-spacing:1px';
    foot.textContent='↑ ↓ NAVIGATE   ENTER OPEN   ESC CLOSE   ·   ⌘/CTRL K   ·   PINS/RECENTS LOCAL';

    panel.appendChild(head);panel.appendChild(list);panel.appendChild(live);panel.appendChild(foot);wrap.appendChild(panel);document.body.appendChild(wrap);

    var active=-1, filtered=[],restoreFocus=null;
    function close(){
      wrap.style.display='none';wrap.setAttribute('aria-hidden','true');active=-1;input.value='';
      input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');
      document.body.style.overflow='';
      if(restoreFocus&&typeof restoreFocus.focus==='function'){try{restoreFocus.focus();}catch(e){}}restoreFocus=null;
    }
    function open(){
      restoreFocus=document.activeElement;
      wrap.style.display='flex';wrap.setAttribute('aria-hidden','false');input.setAttribute('aria-expanded','true');document.body.style.overflow='hidden';
      active=0;render('');setTimeout(function(){input.focus();},0);
    }
    function render(q){
      navIndex=buildNavIndex();all=navIndex.all;
      var needle=String(q||'').trim().toLowerCase();
      var special=needle?[]:navIndex.pinned.concat(navIndex.recent);
      var normal=all.filter(function(x){
        return !needle || (x.label+' '+x.section+' '+x.href).toLowerCase().indexOf(needle)>=0;
      });
      var renderSeen={};
      filtered=special.concat(normal).filter(function(x){
        if(renderSeen[x.href])return false;
        renderSeen[x.href]=true;
        return true;
      }).slice(0,80);
      if(active>=filtered.length) active=filtered.length-1;
      if(active>=0) input.setAttribute('aria-activedescendant','omega-command-option-'+active);
      else input.removeAttribute('aria-activedescendant');
      list.innerHTML='';
      live.textContent=filtered.length ? (filtered.length+' navigation results available') : 'No navigation matches';
       if(!filtered.length){
        var empty=document.createElement('div');
        empty.textContent='NO MATCHES';
        empty.style.cssText='padding:28px;text-align:center;color:rgba(255,255,255,.42);font:12px "Courier Prime",monospace;letter-spacing:2px';
        list.appendChild(empty);return;
      }
      filtered.forEach(function(x,i){
        var row=document.createElement('a');
        row.id='omega-command-option-'+i;
        row.href=x.href;
        row.setAttribute('role','option');
        row.setAttribute('aria-selected',String(i===active));
        row.style.cssText='display:flex;align-items:center;gap:12px;padding:11px 12px;margin:2px 0;border-radius:9px;color:#E8E8EE;text-decoration:none;cursor:pointer;background:'+(i===active?'rgba(201,168,76,.12)':'transparent');
        var ico=document.createElement('span');
        ico.textContent=x.icon||'•';ico.style.cssText='width:28px;text-align:center;color:'+(x.col||'#C9A84C')+';font-size:var(--fs-3,16px)';
        var body=document.createElement('span');body.style.cssText='min-width:0;flex:1';
        var name=document.createElement('span');name.textContent=x.label;name.style.cssText='display:block;font:600 var(--fs-2,14px) Rajdhani,sans-serif;letter-spacing:.8px';
        var meta=document.createElement('span');meta.textContent=x.section+' · '+x.href;meta.style.cssText='display:block;margin-top:2px;color:rgba(255,255,255,.4);font:12px "Courier Prime",monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
        body.appendChild(name);body.appendChild(meta);row.appendChild(ico);row.appendChild(body);list.appendChild(row);
        row.addEventListener('mouseenter',function(){setActive(i);});
      });
    }
    function setActive(index){
      active=index;
      var options=list.querySelectorAll('[role="option"]');
      for(var oi=0;oi<options.length;oi++){
        var selected=oi===active;
        options[oi].setAttribute('aria-selected',String(selected));
        options[oi].style.background=selected?'rgba(201,168,76,.12)':'transparent';
      }
      if(active>=0&&active<filtered.length)input.setAttribute('aria-activedescendant','omega-command-option-'+active);
      else input.removeAttribute('aria-activedescendant');
    }
    function move(delta){
      if(!filtered.length)return;
      active=(active+delta+filtered.length)%filtered.length;
      render(input.value);
      var opt=list.children[active];if(opt&&opt.scrollIntoView)opt.scrollIntoView({block:'nearest'});
    }
    function choose(){
      if(filtered[active]) location.href=filtered[active].href;
      else if(filtered[0]) location.href=filtered[0].href;
    }
    input.addEventListener('input',function(){active=0;render(input.value);});
    panel.addEventListener('keydown',function(e){
      if(e.key!=='Tab')return;
      var focusables=panel.querySelectorAll('input,button,a[href],[tabindex]:not([tabindex="-1"])');
      if(!focusables.length){e.preventDefault();return;}
      var first=focusables[0],last=focusables[focusables.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    });

    input.addEventListener('keydown',function(e){
      if(e.key==='ArrowDown'){e.preventDefault();move(1);}
      else if(e.key==='ArrowUp'){e.preventDefault();move(-1);}
      else if(e.key==='Enter'){e.preventDefault();choose();}
      else if(e.key==='Escape'){e.preventDefault();close();}
    });
    wrap.addEventListener('click',function(e){if(e.target===wrap)close();});
    document.addEventListener('keydown',function(e){
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open();}
      if(e.key==='Escape'&&wrap.style.display!=='none')close();
    });
    window.OmegaCommandPalette={open:open,close:close,search:render};
  })();

  /* ── CONTEXT RAIL + MOBILE COMMAND BAR ───────────────────────────────
     Progressive disclosure keeps the complete navigation available while
     surfacing current location, parent hub, and a few high-value actions.
     Device-local pins are preferences only; they are never server truth. */
  (function(){
    var sec=null,current=null;
    for(var i=0;i<SECTIONS.length;i++){if(SECTIONS[i].key===currentAxis){sec=SECTIONS[i];break;}}
    if(!sec)sec=SECTIONS[0];
    for(var j=0;j<sec.sub.length;j++){
      var h=sec.sub[j][2], base=h.split('#')[0];
      if(h===location.pathname||base===location.pathname){current=sec.sub[j];break;}
    }
    if(!current)current=[dp,(dp||'CURRENT').replace(/[-_]/g,' ').toUpperCase(),location.pathname];

    /* The <style> and the <nav> used to share id omega-context-rail: a duplicate
       id on every page, and the style guard then read the rail as its own. */
    if(!document.getElementById('omega-context-rail-style')){
      var style=document.createElement('style');style.id='omega-context-rail-style';
      style.textContent='.omega-context-rail{display:flex;align-items:center;gap:8px;min-height:38px;padding:7px 12px;margin:0 0 10px;border-bottom:1px solid rgba(201,168,76,.12);background:rgba(2,2,6,.52);backdrop-filter:blur(10px);font:12px "Courier Prime",monospace;letter-spacing:.7px;box-sizing:border-box;position:relative;z-index:20}.omega-context-rail a{color:rgba(232,201,122,.72);text-decoration:none;white-space:nowrap}.omega-context-rail a:hover,.omega-context-rail a:focus-visible{color:#E8C97A;text-decoration:underline}.omega-context-sep{color:rgba(255,255,255,.22)}.omega-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}.omega-context-current{color:#F1F1F5;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.omega-context-actions{margin-left:auto;display:flex;gap:6px;flex-shrink:0}.omega-context-btn{min-height:32px;padding:0 9px;border:1px solid rgba(201,168,76,.2);background:rgba(201,168,76,.04);color:rgba(232,201,122,.78);font:12px "Courier Prime",monospace;letter-spacing:.7px;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;border-radius:7px;cursor:pointer}.omega-context-btn:hover,.omega-context-btn:focus-visible{border-color:rgba(201,168,76,.55);color:#E8C97A;background:rgba(201,168,76,.09)}body>.omega-context-rail{padding-left:62px}.omega-mobile-bar{display:none}@media(max-width:760px){.omega-context-rail{padding:7px 10px}body>.omega-context-rail{padding-left:62px}.omega-context-actions .omega-context-fav-label{display:none}.omega-mobile-bar{display:flex;position:sticky;bottom:0;z-index:1900;gap:4px;padding:7px max(8px,env(safe-area-inset-left)) max(7px,env(safe-area-inset-bottom));background:rgba(5,5,12,.94);backdrop-filter:blur(16px);border-top:1px solid rgba(201,168,76,.18);box-sizing:border-box}.omega-mobile-bar a,.omega-mobile-bar button{flex:1;min-width:0;min-height:44px;border:0;background:transparent;color:rgba(255,255,255,.68);text-decoration:none;font:12px "Courier Prime",monospace;letter-spacing:.4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border-radius:7px}.omega-mobile-bar a[aria-current="page"],.omega-mobile-bar button:hover{color:#E8C97A;background:rgba(201,168,76,.08)}.omega-mobile-glyph{font-size:var(--fs-3,16px);line-height:16px}.omega-mobile-label{font-size:12px;line-height:11px}.omega-context-rail{position:sticky;top:0}.omega-context-current{font-size:12px}}';
      document.head.appendChild(style);
    }

    var rail=document.createElement('nav');rail.id='omega-context-rail';rail.className='omega-context-rail';rail.setAttribute('aria-label','Current location');
    var parent=document.createElement('a');var crumb=doorOf(sec.key).merged?sec.label:doorOf(sec.key).label;parent.href=sec.href;parent.textContent=crumb;parent.setAttribute('aria-label','Open '+crumb+' hub');
    var sep=document.createElement('span');sep.className='omega-context-sep';sep.textContent='›';
    var here=document.createElement('span');here.className='omega-context-current';here.textContent=current[1];here.setAttribute('aria-current','page');
    var actions=document.createElement('span');actions.className='omega-context-actions';
    var back=document.createElement('a');back.className='omega-context-btn';back.href=sec.href;back.textContent='HUB';back.setAttribute('aria-label','Open '+crumb+' hub');
    var fav=document.createElement('button');fav.type='button';fav.className='omega-context-btn';fav.innerHTML='<span class="omega-context-fav-label">PIN </span>☆';fav.setAttribute('aria-pressed','false');fav.setAttribute('aria-label','Pin this page on this device');
    /* On a section's own hub the parent link and HUB both point at this page
       and repeat its name; the rail then carries only PIN. */
    var _np=function(u){return String(u).split('#')[0].replace(/\.html$/,'').replace(/\/$/,'')||'/';};var onHub=_np(sec.href)===_np(location.pathname);
    if(!onHub)actions.appendChild(back);actions.appendChild(fav);if(!onHub)rail.appendChild(parent);
    /* The page's own title sits right below this rail, so repeating it here
       was one more copy of the same name. The section link (where you are)
       and the actions stay; the current page is marked for assistive tech
       only. */
    here.className+=' omega-sr';rail.appendChild(here);rail.appendChild(actions);
    /* The rail goes INSIDE the content column, at its top. It used to be
       inserted before <main> -- i.e. into .shell, a flex ROW -- or as the
       first child of a flex-row <body>, so it rendered as a 315px-wide,
       full-height empty column beside the sidebar on every page (measured
       dashboard.html: x=80 w=315 h=3485), pushing the content right. A
       candidate that contains the sidebar is the shell itself, not the
       content column, and is skipped (CLAUDE.md section 4). */
    var side=document.getElementById('omega-side');
    var cands=document.querySelectorAll('main, .main, [role="main"], .page-shell, #app');
    var col=null;
    for(var ci=0;ci<cands.length;ci++){if(!(side&&cands[ci].contains(side))){col=cands[ci];break;}}
    if(col)col.insertBefore(rail,col.firstChild);
    else if(getComputedStyle(document.body).flexDirection!=='row'||getComputedStyle(document.body).display.indexOf('flex')<0)document.body.insertBefore(rail,document.body.firstChild);

    var pinKey='omega:pinned:'+location.pathname;
    try{
      var pinned=window.localStorage.getItem(pinKey)==='1';
      fav.setAttribute('aria-pressed',String(pinned));fav.lastChild.textContent=pinned?'★':'☆';fav.title=pinned?'Unpin on this device':'Pin on this device';
      fav.addEventListener('click',function(){var next=fav.getAttribute('aria-pressed')!=='true';fav.setAttribute('aria-pressed',String(next));fav.lastChild.textContent=next?'★':'☆';fav.title=next?'Unpin on this device':'Pin on this device';try{window.localStorage.setItem(pinKey,next?'1':'0');}catch(e){}});
    }catch(e){fav.disabled=true;fav.title='Device pinning unavailable';}

    /* Not where #omega-mob exists: this sticky bar sat at z-1900 directly
       beneath that fixed z-9990 dock on every phone render, so its SEARCH/
       AI/MORE could never be tapped. Its destinations live in the drawer's
       quick row instead (see DRAWER QUICK below). */
    if(!document.getElementById('omega-mobile-bar')&&!document.getElementById('omega-mob')){
      var mb=document.createElement('nav');mb.id='omega-mobile-bar';mb.className='omega-mobile-bar';mb.setAttribute('aria-label','Mobile navigation');
      var mobileItems=[[sec.href,sec.icon||'Ω',sec.label],[ '/dashboard.html','⌘','COMMAND'],['/search.html','⌕','SEARCH'],['/chatbot.html','✦','AI']];
      mobileItems.forEach(function(it){var a=document.createElement('a');a.href=it[0];a.innerHTML='<span class="omega-mobile-glyph">'+it[1]+'</span><span class="omega-mobile-label">'+it[2]+'</span>';if(it[0].split('#')[0]===location.pathname)a.setAttribute('aria-current','page');mb.appendChild(a);});
      var more=document.createElement('button');more.type='button';more.innerHTML='<span class="omega-mobile-glyph">Ω</span><span class="omega-mobile-label">MORE</span>';more.addEventListener('click',function(){if(window.OmegaCommandPalette)window.OmegaCommandPalette.open();});mb.appendChild(more);document.body.appendChild(mb);
    }
  })();

  /* Accessibility/performance guardrails: honor reduced motion and keep interactive targets usable. */
  (function(){
    if(document.getElementById('omega-a11y-nav-guard'))return;
    var s=document.createElement('style');s.id='omega-a11y-nav-guard';
    s.textContent='@media (prefers-reduced-motion:reduce){#omega-command-palette *,#omega-context-rail *,#omega-mobile-bar *{animation-duration:.01ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important;transition-duration:.01ms!important}}#omega-command-palette a[role="option"]{min-height:44px;box-sizing:border-box}#omega-context-rail a,#omega-context-rail button{min-height:32px}';
    document.head.appendChild(s);
  })();

  /* Canonical workspaces expose specialist capabilities as in-page views. Legacy URLs remain deep-linkable. */
  if(!document.getElementById('omega-single-page-loader')){
    var spl=document.createElement('script');spl.id='omega-single-page-loader';spl.src='/omega-single-page-workspaces.js';spl.defer=true;document.head.appendChild(spl);
  }

  /* Ω ATLAS (omega-portal.js) draws the same doors as a full-screen visual map. It reads this, so the
     menu has one owner and the map cannot list a different set of pages. */
  window.OmegaAtlasData={doors:GROUPS.map(function(g){
    return {key:g.key,label:g.label,lk:g.lk,col:g.col,pages:g.sub.map(function(e){return {id:e[0],label:e[1],href:e[2],owner:e[3]==='owner'};})};
  })};
  if(!document.querySelector('script[data-omega-portal]')){
    var op=document.createElement('script');op.src='/omega-portal.js';op.setAttribute('data-omega-portal','1');document.body.appendChild(op);
  }

  /* Top scan bar */
  if(!document.getElementById('omega-top')){
    var tb=document.createElement('div');tb.id='omega-top';document.body.appendChild(tb);
  }
})();
