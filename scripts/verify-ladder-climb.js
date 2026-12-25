#!/usr/bin/env node
/* Browser check: ladder.html (ACHIEVE -> LADDER), rendered by omega-ladder-climb.js.
 *
 * Usage: node scripts/verify-ladder-climb.js [--root DIR]
 *
 * WHY THIS EXISTS: ladder.html shipped blank for members from 2026-10-17 because ce6e67275 rewrote its renderer for levels.html, and the only
 * ladder browser suite (verify-ladder-page.js) renders levels.html, so nothing noticed. This one renders ladder.html itself under the harness
 * Supabase stub and asserts: the shell is revealed, 12 rungs named by the canon, the member's authority/gate/honors from my_matrix and the honor
 * tables, a rung click and the WHAT-IF sliders (simulated, labelled, writing nothing), a failed honors read shows a dash not a made-up 0, a failed
 * profile read leaves the page LOCKED (fail closed), no overflow at 390 px, no page errors. No browser: SKIPPED, exit 0 unless
 * OMEGA_REQUIRE_BROWSER is set.
 */
const fs=require('fs'),path=require('path');
if(process.argv.includes('--help')||process.argv.includes('-h')){console.log(fs.readFileSync(__filename,'utf8').split('*/')[0].replace(/^#!.*\n/,'').replace(/^\/\*\s?/,''));process.exit(0)}
let pw=null;for(const t of [process.env.OMEGA_SCRATCHPAD&&path.join(process.env.OMEGA_SCRATCHPAD,'node_modules','playwright'),'playwright','playwright-core']){if(!t)continue;try{pw=require(t);break}catch(e){}}
if(!pw){console.log('SKIPPED: no playwright');process.exit(process.env.OMEGA_REQUIRE_BROWSER?1:0)}
const ri=process.argv.indexOf('--root');const root=ri>0?path.resolve(process.argv[ri+1]):path.resolve(__dirname,'..');const O='https://lc.test';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml'};
const BASE=require(path.resolve(__dirname,'..','.claude','skills','verify-in-browser','harness','sbstub.js')).STUB;

/* The harness stub answers every rpc/table with empty data. Wrap it: my_matrix returns one row (authority 5.36, past gate 2 at 4.6394, short of
   gate 3 at 6.9592); medals/trophies/certificates return rows, or an error when asked to; a profile read can be made to fail. */
function stub(mode){
  const over=`
const __real=__baseCreate;
const __rows={medals:[{medal_num:1},{medal_num:2}],trophies:[{trophy_num:1}],certificates:[{cert_num:1},{cert_num:2},{cert_num:3}]};
const __done=(r)=>({select(){return this},eq(){return this},then(a,b){return Promise.resolve(r).then(a,b)}});
export function createClient(){
  const c=__real.apply(null,arguments);const from=c.from.bind(c);
  c.from=(t)=>{
    if(${JSON.stringify(mode)}==='profile-fails'&&t==='profiles')return __done({data:null,error:{message:'boom'}});
    if(${JSON.stringify(mode)}==='honors-fail'&&t==='medals')return __done({data:null,error:{message:'denied'}});
    if(__rows[t])return __done({data:__rows[t],error:null});
    return from(t)};
  c.rpc=(n)=>n==='my_matrix'?(${JSON.stringify(mode)}==='matrix-fails'?__done({data:null,error:{message:'denied'}}):__done({data:[{authority:5.36,a:3,b:3,c:3}],error:null})):__done({data:[],error:null});
  return c}
export default {createClient};`;
  /* the original module declares `export function createClient` and a default export: rename it so the wrapper can sit on top */
  return BASE.replace('export function createClient(){','function __baseCreate(){').replace('export default { createClient };','')+over;
}

(async()=>{let b;for(const exe of [undefined,'/opt/pw-browsers/chromium']){try{b=await pw.chromium.launch(exe?{executablePath:exe}:{});break}catch(e){}}
if(!b){console.log('SKIPPED: no browser');process.exit(process.env.OMEGA_REQUIRE_BROWSER?1:0)}
const res=[];const ck=(n,ok,d)=>res.push([ok?'PASS':'FAIL',n,ok?'':JSON.stringify(d).slice(0,300)]);
async function open(vw,mode){
 const S=stub(mode);
 const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:vw,height:900},reducedMotion:'reduce'});
 await ctx.route(O+'/**',async r=>{let u=decodeURIComponent(new URL(r.request().url()).pathname);if(u==='/vendor/supabase-js.js')return r.fulfill({status:200,contentType:'text/javascript',body:S});const f=path.join(root,u);try{r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})}catch(e){r.fulfill({status:404,body:''})}});
 await ctx.route('https://esm.sh/**',r=>r.fulfill({status:200,contentType:'text/javascript',body:S}));await ctx.route('https://fonts.g*/**',r=>r.fulfill({status:200,body:''}));
 await ctx.addInitScript(()=>{try{localStorage.setItem('omega_demo_watched_at','2026-01-01T00:00:00Z');localStorage.setItem('omega_consent_v1','all');localStorage.setItem('omega_genesis_seen','1')}catch(e){}});
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e.message).slice(0,120)));
 await pg.goto(O+'/ladder.html',{waitUntil:'load'});await pg.waitForTimeout(3000);return {ctx,pg,errs}}

// 1. member, desktop
{const {ctx,pg,errs}=await open(1100,'ok');
 const L=await pg.evaluate(()=>{const t=id=>(document.getElementById(id)||{}).textContent;return {
  shown:getComputedStyle(document.getElementById('app')).display!=='none',
  rungs:document.querySelectorAll('#lad-rungs .lad-rung').length,
  names:[...document.querySelectorAll('#lad-rungs .lad-rung i')].map(i=>i.textContent).join(','),
  auth:t('lad-auth'),gate:t('lad-gate'),next:t('lad-next'),honors:[...document.querySelectorAll('#lad-honors > div')].map(d=>d.firstChild.firstChild.textContent+' '+d.lastChild.textContent).join('|'),
  done:document.querySelectorAll('.lad-rung.done').length,here:document.querySelectorAll('.lad-rung.here').length,
  markHidden:document.getElementById('lad-mark').hidden,dup:(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.filter((x,i)=>ids.indexOf(x)!==i)})()}});
 ck('shell revealed and 12 rungs drawn',L.shown&&L.rungs===12,L);
 ck('rung names come from the canon (Initiate ... Apex)',/^Initiate,Acolyte,Scholar/.test(L.names)&&/Apex$/.test(L.names),L);
 ck('member authority 5.3600 sits at gate 2 with 2 rungs done and the next lit',L.auth==='5.3600'&&/^GATE 2/.test(L.gate)&&L.done===2&&L.here===1&&!L.markHidden,L);
 ck('distance to the next gate is stated (6.9592 - 5.36)',/^1\.5992 TO /.test(L.next),L);
 ck('honors read from the member\'s own rows: 2 medals, 1 trophy, 3 certificates',L.honors==='2 MEDALS|1 TROPHIES|3 CERTS',L);
 await pg.click('#lad-rungs .lad-rung:nth-child(5)',{timeout:4000}).catch(()=>{});
 const P=await pg.evaluate(()=>({sel:document.querySelector('#lad-rungs .lad-rung[aria-pressed="true"]')&&document.querySelector('#lad-rungs .lad-rung[aria-pressed="true"]').dataset.i,panel:document.getElementById('lad-panel').textContent}));
 ck('clicking rung 5 opens its panel with its authority gap',P.sel==='4'&&/GATE 5/.test(P.panel)&&/authority to go/.test(P.panel),P);
 /* Record the writes made WHILE the slider event runs. Comparing all of localStorage before and after failed at random: omega-chrono.js
    writes a time-spent counter every second. dispatchEvent is synchronous, so no timer can land inside this evaluate. */
 const Sim=await pg.evaluate(()=>{const writes=[],P=Storage.prototype,real={setItem:P.setItem,removeItem:P.removeItem,clear:P.clear};
  Object.keys(real).forEach(n=>{P[n]=function(){writes.push(n+' '+(arguments[0]||''));return real[n].apply(this,arguments)}});
  /* The wrappers miss `localStorage.key = value`, so also compare the two stores, in the same synchronous step. */
  const snap=()=>JSON.stringify([Object.assign({},localStorage),Object.assign({},sessionStorage)]),before=snap();
  try{const s=document.querySelector('#lad-sliders input');s.value='9';s.dispatchEvent(new Event('input',{bubbles:true}))}finally{Object.assign(P,real)}
  if(snap()!==before)writes.push('stored values changed');
  return {writes,sim:document.getElementById('lad-sim-auth').textContent,gate:document.getElementById('lad-sim-gate').textContent,ghost:!document.getElementById('lad-ghost').hidden,real:document.getElementById('lad-auth').textContent}});
 ck('WHAT-IF recomputes, is labelled SIMULATED, shows the ghost, leaves the real authority alone',/^SIMULATED/.test(Sim.gate)&&Sim.ghost&&Sim.real==='5.3600'&&Number(Sim.sim)>5.36,Sim);
 ck('the simulation writes nothing',Sim.writes.length===0,Sim.writes);
 ck('no duplicate ids',L.dup.length===0,L.dup);
 ck('no page errors (member)',errs.length===0,errs);await ctx.close()}

// 2. an honors read fails: a dash, never a made-up zero
{const {ctx,pg,errs}=await open(1100,'honors-fail');
 const H=await pg.evaluate(()=>[...document.querySelectorAll('#lad-honors > div')].map(d=>d.firstChild.firstChild.textContent).join('|'));
 ck('failed medals read shows a dash, the other two still count',H==='–|1|3',H);
 await ctx.close()}

// 2b. my_matrix read fails: the rank is unknown, never "BELOW GATE 1"
{const {ctx,pg}=await open(1100,'matrix-fails');
 const G=await pg.evaluate(()=>({gate:document.getElementById('lad-gate').textContent,auth:document.getElementById('lad-auth').textContent}));
 ck('failed my_matrix read does not claim a rank',/UNAVAILABLE/i.test(G.gate)&&!/BELOW GATE/i.test(G.gate)&&G.auth==='–',G);
 await ctx.close()}

// 3. profile read fails: stay locked
{const {ctx,pg}=await open(1100,'profile-fails');
 const K=await pg.evaluate(()=>({app:getComputedStyle(document.getElementById('app')).display,panel:!document.getElementById('access-load-error').hidden,rungs:document.querySelectorAll('#lad-rungs .lad-rung').length}));
 ck('access check fails closed: shell hidden, notice shown, ladder not drawn',K.app==='none'&&K.panel&&K.rungs===0,K);
 await ctx.close()}

// 4. phone
{const {ctx,pg,errs}=await open(390,'ok');
 const O2=await pg.evaluate(()=>({ov:document.documentElement.scrollWidth-document.documentElement.clientWidth,rungs:document.querySelectorAll('#lad-rungs .lad-rung').length}));
 ck('390 px: 12 rungs, no horizontal overflow',O2.rungs===12&&O2.ov<=1,O2);
 ck('no page errors (phone)',errs.length===0,errs);await ctx.close()}

await b.close();let bad=0;for(const r of res){console.log(r[0],r[1],r[2]);if(r[0]==='FAIL')bad++}
console.log(bad?bad+' FAILED':'ALL PASS');process.exit(bad?1:0)})();
