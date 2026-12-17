'use strict';
// The members strip must never print a count it did not measure.
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'..','..','omega-realtime.js'),'utf8');
async function run(rpcResult){
  const el={textContent:'--'};
  const sb={rpc:()=>Promise.resolve(rpcResult),from:()=>({select:()=>({eq:()=>Promise.resolve({count:null,error:{message:'x'}})}),})};
  const w={__omegaSb:sb,addEventListener(){},setInterval(){},requestAnimationFrame:f=>f(1e9)};
  const doc={querySelectorAll:s=>s==='[data-live-members]'?[el]:[],getElementById:()=>null,addEventListener(){},readyState:'loading'};
  const ctx={window:w,document:doc,performance:{now:()=>0},requestAnimationFrame:w.requestAnimationFrame,setInterval(){},setTimeout(){},clearInterval(){},console};
  w.document=doc;vm.createContext(ctx);
  try{vm.runInContext(src,ctx);}catch(e){}
  const api=ctx.window.OmegaRealtime;
  if(api)api.refresh();
  await new Promise(r=>setTimeout(r,20));
  return {text:el.textContent,members:api&&api.members()};
}
(async()=>{
  let r=await run({error:{message:'denied'},data:null});
  assert.strictEqual(r.text,'--','error must not render a number'); assert.strictEqual(r.members,null);
  r=await run({data:null});
  assert.strictEqual(r.text,'--','missing data must not render 0');
  r=await run({data:{ok:true,approved_members:7}});
  assert.strictEqual(String(r.text),'7'); assert.strictEqual(r.members,7);
  console.log('omega-realtime members: 3/3 ok');
})().catch(e=>{console.error(e);process.exit(1);});
