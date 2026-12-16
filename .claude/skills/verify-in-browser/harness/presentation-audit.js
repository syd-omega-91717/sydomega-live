/* Presentation audit: renders every root page at 1280x800 (signed-in stub) and writes one JSON record per page.
   Metrics: visible text, shared-card primitives (.card/.kpi/.glass), art above the fold, running animations,
   text under 11.5px, request count and decoded KB, page errors, and literal undefined/NaN/null in the main column.
   Usage:  SHARD=0/4 OMEGA_SCRATCHPAD=<dir> node presentation-audit.js   (run 4 shards; needs serve.js on :8765)
   Output: out2-<shard>.json and shots2/<page>.png in the current directory (mkdir shots2 first).
   Marks omega_genesis_seen so the one-time Genesis intro (bg.js) does not cover the page; without it pages
   caught mid-intro read as thin. Fonts are NOT measured: the sandbox blocks Google Fonts. */
const S=require('./session.js');
const fs=require('fs');
const [shard,total]=(process.env.SHARD||'0/1').split('/').map(Number);
const all=fs.readdirSync('/home/user/sydomega-live').filter(f=>f.endsWith('.html')).sort();
const pages=all.filter((_,i)=>i%total===shard);
const PUBLIC=/^(account|enter|reset|terms|pending|index)\.html$/;
(async()=>{
 const out=[];
 for(const f of pages){
  const rec={page:f};
  try{
   const {browser,ctx}=await S.launch({width:1280,height:800,signedIn:!PUBLIC.test(f)});
   await ctx.addInitScript(()=>{try{localStorage.setItem('omega_genesis_seen','1')}catch(e){}});const page=await ctx.newPage(); const errs=[]; page.on('pageerror',e=>errs.push(String(e.message).slice(0,120)));
   await page.goto('http://localhost:8765/'+f,{timeout:20000,waitUntil:'load'}).catch(e=>errs.push('goto:'+e.message.slice(0,80)));
   await page.waitForTimeout(4800);
   await page.evaluate(()=>document.querySelectorAll('.shepherd-modal-overlay-container,.shepherd-element,#omega-consent').forEach(e=>e.remove())).catch(()=>{});
   const m=await page.evaluate(()=>{
    const vis=el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>2&&r.height>2&&s.visibility!=='hidden'&&s.display!=='none'&&parseFloat(s.opacity)>0.05};
    const vh=innerHeight,vw=innerWidth;
    const fold=el=>{const r=el.getBoundingClientRect();const w=Math.max(0,Math.min(r.right,vw)-Math.max(r.left,0)),h=Math.max(0,Math.min(r.bottom,vh)-Math.max(r.top,0));return w*h};
    const media=[...document.querySelectorAll('img,video,canvas,svg')].filter(vis).filter(e=>!e.closest('#omega-side,#omega-mob,#omega-drawer'));
    let foldMedia=0;media.forEach(e=>{const r=e.getBoundingClientRect(); if(r.width*r.height<vw*vh*0.9) foldMedia+=fold(e)});
    const txt=(document.querySelector('main,.main,#app,.page-shell')||document.body).innerText||'';
    let small=0;const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
    while(n=walker.nextNode()){const p=n.parentElement;if(!p||!n.textContent.trim()||p.closest('script,style,#omega-side'))continue;if(!vis(p))continue;if(parseFloat(getComputedStyle(p).fontSize)<11.5)small++;}
    const res=performance.getEntriesByType('resource');
    return {
     splash:!!document.getElementById('omega-genesis'),bad:(()=>{const t=(document.querySelector('main,.main,#app,.page-shell')||document.body).innerText||'';const m=t.match(/.{0,24}\b(undefined|NaN|\[object Object\]|null)\b.{0,24}/g)||[];return m.slice(0,3).map(x=>x.replace(/\s+/g,' '))})(),
     axis:document.documentElement.getAttribute('data-omega-axis')||'',
     text:txt.replace(/\s+/g,' ').length,
     media:media.length, foldMediaPct:Math.round(100*foldMedia/(vw*vh)),
     canvas:[...document.querySelectorAll('canvas')].filter(vis).length,
     video:[...document.querySelectorAll('video')].filter(vis).length,
     anims:document.getAnimations().filter(a=>a.playState==='running').length,
     cards:document.querySelectorAll('.card,.kpi,.kpi-card,.glass').length,
     small, height:document.documentElement.scrollHeight, 
     reqs:res.length, kb:Math.round(res.reduce((a,r)=>a+(r.decodedBodySize||0),0)/1024),
     fonts:['Cinzel','Rajdhani','Courier'].map(x=>document.fonts?[...document.fonts].some(ff=>ff.family.includes(x)&&ff.status==='loaded'):false)
    };});
   Object.assign(rec,m); rec.errs=errs.length; rec.err0=errs[0]||'';
   await page.screenshot({path:`shots2/${f.replace('.html','')}.png`}).catch(()=>{});
   await browser.close();
  }catch(e){rec.fatal=String(e.message).slice(0,100)}
  out.push(rec); fs.writeFileSync(`out2-${shard}.json`,JSON.stringify(out));
 }
 console.log('shard',shard,'done',out.length);
})();
