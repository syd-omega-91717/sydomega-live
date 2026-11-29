(function(){
'use strict';
var NS='http://www.w3.org/2000/svg';
var FALLBACK={FIRE:'#e25b3a',WATER:'#3b8bd8',WIND:'#7bcfed',METAL:'#b0b5c3',SAND:'#d9b36a'};
var SFX={hum:'HMMMMM—',watch:'TSSK',council:'FWOOM',ledger:'KLIK·KLIK',seat:'…!',beacon:'TWANG'};
var SFXPOS={hum:[40,200],watch:[640,60],council:[120,60],ledger:[600,190],seat:[60,180],beacon:[640,190]};
var state={i:0,rtl:false,data:null,colors:FALLBACK};
function el(t,a,p){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function defs(svg,id,c){
 var d=el('defs',{},svg);
 var p=el('pattern',{id:'ht'+id,width:7,height:7,patternUnits:'userSpaceOnUse',patternTransform:'rotate(30)'},d);
 el('circle',{cx:3.5,cy:3.5,r:1.5,fill:'#111'},p);
 var g=el('radialGradient',{id:'gl'+id},d);
 el('stop',{offset:'0','stop-color':c,'stop-opacity':.9},g);el('stop',{offset:'1','stop-color':c,'stop-opacity':0},g);
}
function hood(g,x,y,s,c){
 el('path',{d:'M'+(x-30*s)+' '+(y+60*s)+' Q'+(x-30*s)+' '+(y-30*s)+' '+x+' '+(y-48*s)+' Q'+(x+30*s)+' '+(y-30*s)+' '+(x+30*s)+' '+(y+60*s)+' Z',fill:'#111',stroke:'#111','stroke-width':2},g);
 el('ellipse',{cx:x,cy:y-6*s,rx:14*s,ry:18*s,fill:c,opacity:.28},g);
 el('line',{x1:x-9*s,y1:y-8*s,x2:x-3*s,y2:y-8*s,stroke:c,'stroke-width':2.4*s},g);
 el('line',{x1:x+3*s,y1:y-8*s,x2:x+9*s,y2:y-8*s,stroke:c,'stroke-width':2.4*s},g);
}
function wide(svg,sc,c,id){
 defs(svg,id,c);
 el('rect',{width:720,height:300,fill:'#fff'},svg);
 el('rect',{width:720,height:300,fill:'url(#ht'+id+')',opacity:.35},svg);
 el('circle',{cx:360,cy:150,r:150,fill:'url(#gl'+id+')'},svg);
 for(var i=0;i<46;i++){var a=i/46*Math.PI*2,r1=70+(i%5)*9,r2=300;el('line',{x1:360+Math.cos(a)*r1,y1:150+Math.sin(a)*r1,x2:360+Math.cos(a)*r2,y2:150+Math.sin(a)*r2,stroke:'#111','stroke-width':i%3?.6:1.4,opacity:.35},svg)}
 if(sc.art==='ensemble'){
  var cols=state.data.gates.map(function(g){return (state.colors[String(g.element).toUpperCase()]||c)});
  for(var n=0;n<13;n++){
   var th=Math.PI*(1.12+0.76*n/12),x=360+Math.cos(th)*270,y=270+Math.sin(th)*210;
   if(n===12){el('ellipse',{cx:x,cy:y,rx:22,ry:34,fill:'none',stroke:'#111','stroke-width':2,'stroke-dasharray':'4 4'},svg);continue}
   hood(svg,x,y,.62,cols[n]);
  }
 }else{
  hood(svg,360,170,1.5,c);
  el('path',{d:'M0 300 L720 300 L720 270 Q360 230 0 270Z',fill:'#111'},svg);
 }
 var p=SFXPOS[sc.id]||[40,200];
 var t=el('text',{x:p[0],y:p[1],'font-family':'Impact,Haettenschweiler,sans-serif','font-size':44,fill:'#fff',stroke:'#111','stroke-width':3,'paint-order':'stroke','transform':'rotate(-6 '+p[0]+' '+p[1]+')'},svg);
 t.textContent=SFX[sc.id]||'';
}
function close(svg,sc,c,id){
 defs(svg,id,c);
 el('rect',{width:400,height:420,fill:'#fff'},svg);
 el('rect',{width:400,height:420,fill:'url(#ht'+id+')',opacity:.45},svg);
 el('circle',{cx:200,cy:200,r:190,fill:'url(#gl'+id+')'},svg);
 hood(svg,200,230,3.1,c);
 var k=sc.art.split('-')[0];
 if(k==='sentinel'){
  el('path',{d:'M120 140 Q70 90 110 50 Q110 100 150 120Z M280 140 Q330 90 290 50 Q290 100 250 120Z',fill:'#111',stroke:c,'stroke-width':3},svg);
  el('line',{x1:200,y1:20,x2:200,y2:400,stroke:'#111','stroke-width':9},svg);el('line',{x1:200,y1:20,x2:200,y2:400,stroke:c,'stroke-width':3},svg);
  el('line',{x1:150,y1:300,x2:250,y2:300,stroke:'#111','stroke-width':10},svg);
 }else if(k==='sovereign'){
  for(var i=0;i<9;i++){var a=-Math.PI/2+(i-4)*0.28;el('line',{x1:200+Math.cos(a)*90,y1:115+Math.sin(a)*90,x2:200+Math.cos(a)*190,y2:115+Math.sin(a)*190,stroke:c,'stroke-width':5},svg)}
  el('path',{d:'M130 110 L150 60 L175 100 L200 45 L225 100 L250 60 L270 110Z',fill:c,stroke:'#111','stroke-width':4},svg);
 }else if(k==='auditor'){
  el('rect',{x:110,y:290,width:180,height:110,fill:'#fff',stroke:'#111','stroke-width':4},svg);
  for(var j=0;j<6;j++)el('line',{x1:125,y1:305+j*16,x2:275,y2:305+j*16,stroke:c,'stroke-width':3},svg);
 }else if(k==='oracle'){
  el('circle',{cx:200,cy:330,r:62,fill:'#fff',stroke:'#111','stroke-width':4},svg);
  el('circle',{cx:200,cy:330,r:44,fill:c,opacity:.55},svg);el('circle',{cx:185,cy:314,r:12,fill:'#fff',opacity:.85},svg);
 }else if(k==='beacon'){
  el('path',{d:'M90 80 Q40 220 90 360',fill:'none',stroke:'#111','stroke-width':7},svg);
  el('path',{d:'M90 80 Q40 220 90 360',fill:'none',stroke:c,'stroke-width':2.5},svg);
  el('line',{x1:90,y1:220,x2:330,y2:220,stroke:'#111','stroke-width':4},svg);
  el('path',{d:'M330 220 l-20 -10 v20Z',fill:c},svg);
 }
}
function sentences(t){return String(t).match(/[^.!?]+[.!?]+/g)||[String(t)]}
function render(){
 var s=state.data,ep=s.episodes[0],sc=ep.scenes[state.i],stage=document.getElementById('mg-stage');
 var gate=null;s.gates.forEach(function(g){if(sc.art.toLowerCase().indexOf(g.agent.toLowerCase())===0)gate=g});
 var c=state.colors[String(gate?gate.element:'FIRE').toUpperCase()]||'#e25b3a';
 var page=document.createElement('div');page.className='mg-page';page.setAttribute('role','group');page.setAttribute('aria-label',sc.alt);
 var grid=document.createElement('div');grid.className='mg-grid'+(state.rtl?' rtl':'');
 var w=document.createElement('div');w.className='mg-p mg-wide';var sw=document.createElementNS(NS,'svg');sw.setAttribute('viewBox','0 0 720 300');sw.setAttribute('preserveAspectRatio','xMidYMid slice');sw.setAttribute('role','img');sw.setAttribute('aria-label',sc.alt);w.appendChild(sw);wide(sw,sc,c,'w'+state.i);
 var cl=document.createElement('div');cl.className='mg-p mg-close';var sv=document.createElementNS(NS,'svg');sv.setAttribute('viewBox','0 0 400 420');sv.setAttribute('aria-hidden','true');cl.appendChild(sv);
 if(sc.art==='ensemble'){el('rect',{width:400,height:420,fill:'#111'},sv);var tx=el('text',{x:200,y:215,'text-anchor':'middle','font-family':'Cinzel,serif','font-size':28,fill:c},sv);tx.textContent='12 + 1'}else close(sv,sc,c,'c'+state.i);
 var cap=document.createElement('div');cap.className='mg-cap';
 var ti=document.createElement('div');ti.className='mg-title';ti.textContent=sc.title;cap.appendChild(ti);
 var ss=sentences(sc.narration),pick=[ss[0],ss[Math.min(2,ss.length-1)],ss[ss.length-1]];
 pick.filter(function(v,i,a){return a.indexOf(v)===i}).forEach(function(t){var b=document.createElement('div');b.className='mg-box';b.textContent=t.trim();cap.appendChild(b)});
 if(gate){var q=document.createElement('div');q.className='mg-say';q.textContent='“'+gate.line+'”';cap.appendChild(q)}
 grid.appendChild(w);grid.appendChild(cl);grid.appendChild(cap);page.appendChild(grid);
 stage.replaceChildren(page);
 document.getElementById('mg-pg').textContent='PAGE '+(state.i+1)+' / '+ep.scenes.length;
 document.getElementById('mg-prev').disabled=state.i===0;
 document.getElementById('mg-next').disabled=state.i===ep.scenes.length-1;
 document.getElementById('mg-sting').textContent=state.i===ep.scenes.length-1?ep.stinger:'';
}
function go(d){state.i=Math.max(0,Math.min(state.data.episodes[0].scenes.length-1,state.i+d));render()}
function fail(m){document.getElementById('mg-stage').innerHTML='<p class="mg-f"></p>';document.querySelector('#mg-stage p').textContent=m}
function init(){
 document.getElementById('mg-prev').onclick=function(){go(state.rtl?1:-1)};
 document.getElementById('mg-next').onclick=function(){go(state.rtl?-1:1)};
 var rb=document.getElementById('mg-rtl');
 try{state.rtl=localStorage.getItem('omega_manga_rtl')==='1'}catch(e){}
 function paintRtl(){rb.setAttribute('aria-pressed',String(state.rtl));rb.textContent='READ RIGHT-TO-LEFT: '+(state.rtl?'ON':'OFF')}
 rb.onclick=function(){state.rtl=!state.rtl;try{localStorage.setItem('omega_manga_rtl',state.rtl?'1':'0')}catch(e){}paintRtl();render()};
 paintRtl();
 document.addEventListener('keydown',function(e){if(e.key==='ArrowRight')go(state.rtl?-1:1);if(e.key==='ArrowLeft')go(state.rtl?1:-1)});
 Promise.all([fetch('/omega-saga.json'),fetch('/omega-canon.json')]).then(function(rs){
  rs.forEach(function(r){if(!r.ok)throw new Error(r.url+' '+r.status)});
  return Promise.all(rs.map(function(r){return r.json()}));
 }).then(function(j){
  state.data=j[0];
  (j[1].elements||[]).forEach(function(e){if(e.name&&e.hex)state.colors[String(e.name).toUpperCase()]=e.hex});
  render();
 }).catch(function(e){fail('The manga pages could not load ('+e.message+'). Reload to try again.')});
}
init();
})();
