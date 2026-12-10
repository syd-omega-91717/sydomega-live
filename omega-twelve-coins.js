/* Twelve Coins: memory-match game over the 12 signs. Canon (sign, voice, god, element) is read from omega-agents.json.
   Voice lines: synthetic text-to-speech (Cartesia via Speko), see docs/media-rights.json. Music and effects are synthesised here with WebAudio. */
(function(){
'use strict';
var EL={Fire:'#ff6a3d',Metal:'#c9a84c',Wind:'#00e5ff',Water:'#4f8cff',Sand:'#e3c288'};
/* Unicode zodiac glyphs are presentation only; names, gods, elements and agents come from omega-agents.json. */
var GLYPH={Aries:'\u2648',Taurus:'\u2649',Gemini:'\u264A',Cancer:'\u264B',Leo:'\u264C',Virgo:'\u264D',Libra:'\u264E',Scorpio:'\u264F',Sagittarius:'\u2650',Capricorn:'\u2651',Aquarius:'\u2652',Pisces:'\u2653'};
var SIGNS=[];
var $=function(i){return document.getElementById(i)};
var board=$('tcBoard'),msg=$('tcMsg'),modal=$('tcModal');
var pairs=6,cards=[],open=[],matched=0,moves=0,misses=0,streak=0,score=0,lock=false,t0=0,timer=null,started=false,audio=null;
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
var esc=(window.OmegaEsc&&window.OmegaEsc.esc)||function(){return ''};
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function bestKey(){return 'twelvecoins-best-'+pairs}
function getBest(){try{var v=localStorage.getItem(bestKey());return v?+v:null}catch(e){return null}}
function setBest(v){try{localStorage.setItem(bestKey(),String(v))}catch(e){}}
var VOICE_DIR='/assets/audio/twelve-coins/';

var snd={on:true,voice:true},music=null,vEl=null,introDone=false;
try{var sv=JSON.parse(localStorage.getItem('twelvecoins-snd')||'null');if(sv){snd.on=sv.on!==false;snd.voice=sv.voice!==false}}catch(e){}
function saveSnd(){try{localStorage.setItem('twelvecoins-snd',JSON.stringify(snd))}catch(e){}}
function ac(){if(!audio){try{audio=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}
  if(audio.state==='suspended')audio.resume();return audio}
function env(g,t,a,pk,r){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(pk,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+r)}
function note(f,t,a,pk,r,type,dest){var A=audio,o=A.createOscillator(),g=A.createGain();o.type=type||'sine';o.frequency.value=f;env(g,t,a,pk,r);o.connect(g);g.connect(dest||A.destination);o.start(t);o.stop(t+a+r+.05)}
function noiseBurst(t,dur,fc,pk){var A=audio,n=Math.floor(A.sampleRate*dur),b=A.createBuffer(1,n,A.sampleRate),d=b.getChannelData(0);
  for(var i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);
  var s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=fc;g.gain.value=pk;
  s.connect(f);f.connect(g);g.connect(A.destination);s.start(t)}
function sfx(kind){if(!snd.on||!ac())return;var t=audio.currentTime;
  if(kind==='flip'){noiseBurst(t,.07,2800,.5);note(520,t,.005,.04,.08,'triangle')}
  else if(kind==='match'){[660,880,1320].forEach(function(f,i){note(f,t+i*.07,.01,.07,.7,'sine')})}
  else if(kind==='miss'){note(150,t,.01,.12,.3,'sine');note(96,t,.01,.1,.35,'triangle');noiseBurst(t,.12,400,.4)}
  else if(kind==='win'){[392,494,587,784,988,1175].forEach(function(f,i){note(f,t+i*.11,.01,.07,1.2,'sine')});note(98,t,.05,.12,2.4,'sine')}}
function chime(ok){sfx(ok?'match':'miss')}
function say(key){if(!snd.voice)return;try{if(vEl){vEl.pause()}vEl=new Audio(VOICE_DIR+key+'.mp3');vEl.volume=.95;var p=vEl.play();if(p&&p.catch)p.catch(function(){})}catch(e){}}
var CH=[[110,220,261.63,329.63],[87.31,174.61,220,261.63],[73.42,146.83,174.61,220],[82.41,164.81,207.65,246.94]],ci=0,mt=null;
function pad(){if(!audio||!snd.on||!music)return;var A=audio,t=A.currentTime,ch=CH[ci++%CH.length];
  ch.forEach(function(f,i){[1,1.003].forEach(function(dt){var o=A.createOscillator(),g=A.createGain(),lp=A.createBiquadFilter();
    o.type='sawtooth';o.frequency.value=f*dt;lp.type='lowpass';lp.frequency.value=700;
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.012,t+3);g.gain.linearRampToValueAtTime(.0001,t+8);
    o.connect(lp);lp.connect(g);g.connect(music);o.start(t);o.stop(t+8.2)})})}
function startMusic(){if(!snd.on||!ac()||mt)return;music=audio.createGain();music.gain.value=1;music.connect(audio.destination);pad();mt=setInterval(pad,6000)}
function stopMusic(){if(mt){clearInterval(mt);mt=null}if(music){try{music.disconnect()}catch(e){}music=null}}
function syncSnd(){$('tcSnd').textContent='SOUND: '+(snd.on?'ON':'OFF');$('tcSnd').classList.toggle('on',snd.on);
  $('tcVoice').textContent='VOICE: '+(snd.voice?'ON':'OFF');$('tcVoice').classList.toggle('on',snd.voice)}
function wake(){if(!ac())return;if(snd.on)startMusic();if(!introDone){introDone=true;say('intro')}}
function fmt(s){return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2)}
function paint(){$('tcMoves').textContent=moves;$('tcScore').textContent=score;var b=getBest();$('tcBest').textContent=b==null?'–':b}
function tick(){$('tcTime').textContent=fmt(Math.floor((Date.now()-t0)/1000))}
function build(){
  clearInterval(timer);started=false;open=[];matched=0;moves=0;misses=0;streak=0;score=0;lock=false;
  $('tcTime').textContent='0:00';msg.textContent='Flip two coins to find a sign and its patron.';
  var set=shuffle(SIGNS.slice()).slice(0,pairs),deck=[];
  set.forEach(function(s,i){
    deck.push({id:i,kind:'sign',s:s});deck.push({id:i,kind:'patron',s:s});
  });
  shuffle(deck);cards=deck;
  board.className='tc-board'+(pairs===12?' full':'');
  board.innerHTML='';
  deck.forEach(function(c,i){
    var b=document.createElement('button');b.type='button';b.className='tc-card';b.dataset.i=i;
    b.style.setProperty('--ec',EL[c.s[4]]);
    var fr=el('span','tc-face tc-front');
    if(c.kind==='sign'){fr.appendChild(el('span','tc-glyph',c.s[1]+'\uFE0E'));fr.appendChild(el('span','tc-nm',c.s[0]));fr.appendChild(el('span','tc-tag',c.s[4].toUpperCase()))}
    else{var nm=el('span','tc-nm',c.s[2]);nm.style.fontSize='clamp(13px,2.6vw,19px)';fr.appendChild(nm);fr.appendChild(el('span','tc-tag',c.s[3].toUpperCase()));var pt=el('span','tc-tag','PATRON');pt.style.opacity='.7';fr.appendChild(pt)}
    var bk=el('span','tc-face tc-back','\u03A9');bk.setAttribute('aria-hidden','true');
    b.appendChild(bk);b.appendChild(fr);
    b.setAttribute('aria-label','Coin '+(i+1)+', face down');
    b.addEventListener('click',function(){flip(i,b)});
    board.appendChild(b);
  });
  paint();
}
function flip(i,el){
  if(lock||el.classList.contains('up')||el.classList.contains('done'))return;
  if(!started){started=true;t0=Date.now();timer=setInterval(tick,500)}
  wake();sfx('flip');el.classList.add('up');var c=cards[i];
  el.setAttribute('aria-label',c.kind==='sign'?c.s[0]+', '+c.s[4]:c.s[2]+', '+c.s[3]);
  open.push({i:i,el:el,c:c});
  if(open.length<2)return;
  moves++;lock=true;
  var a=open[0],b=open[1];
  if(a.c.id===b.c.id&&a.c.kind!==b.c.kind){
    streak++;matched++;score+=100+Math.min(streak-1,4)*25;
    a.el.classList.add('done');b.el.classList.add('done');chime(true);say(a.c.s[0].toLowerCase());
    msg.textContent=a.c.s[0]+' → '+a.c.s[2]+' · '+a.c.s[3]+(streak>1?'   ×'+streak+' STREAK':'');
    open=[];lock=false;paint();
    if(matched===pairs)finish();
  }else{
    streak=0;misses++;score=Math.max(0,score-10);chime(false);
    a.el.classList.add('miss');b.el.classList.add('miss');
    msg.textContent='Not a pair. Remember where they sit.';paint();
    setTimeout(function(){
      [a,b].forEach(function(x){x.el.classList.remove('up','miss');x.el.setAttribute('aria-label','Coin '+(+x.el.dataset.i+1)+', face down')});
      open=[];lock=false;
    },850);
  }
}
function finish(){
  clearInterval(timer);var secs=Math.floor((Date.now()-t0)/1000);
  var bonus=Math.max(0,pairs*30-secs*2);score+=bonus;paint();
  var best=getBest(),isBest=best==null||score>best;if(isBest)setBest(score);paint();
  var mb=$('tcModalBody');mb.textContent='';
  function stat(label,val,big){mb.appendChild(document.createTextNode(label+' '));var b=el('b',null,String(val));if(big){b.style.color='var(--solar)';b.style.fontSize='22px'}mb.appendChild(b)}
  stat('Moves',moves);mb.appendChild(document.createTextNode(' \u00B7 '));stat('Time',fmt(secs));mb.appendChild(document.createTextNode(' \u00B7 '));stat('Speed bonus',bonus);
  mb.appendChild(el('br'));stat('Score',score,true);
  if(isBest){mb.appendChild(el('br'));var nb=el('span',null,'NEW BEST');nb.style.cssText='color:var(--cyan);font-family:var(--M);font-size:12px;letter-spacing:2px';mb.appendChild(nb)}
  sfx('win');setTimeout(function(){say('win')},900);setTimeout(function(){modal.classList.add('show');$('tcModalAgain').focus()},650);
}
function mode(n){pairs=n;$('tcM6').classList.toggle('on',n===6);$('tcM12').classList.toggle('on',n===12);modal.classList.remove('show');build()}
$('tcSnd').onclick=function(){snd.on=!snd.on;saveSnd();if(snd.on){wake();startMusic()}else stopMusic();syncSnd()};
$('tcVoice').onclick=function(){snd.voice=!snd.voice;saveSnd();if(!snd.voice&&vEl)vEl.pause();else wake();syncSnd()};
syncSnd();
$('tcM6').onclick=function(){mode(6)};$('tcM12').onclick=function(){mode(12)};
$('tcAgain').onclick=function(){mode(pairs)};$('tcModalAgain').onclick=function(){mode(pairs)};
var lgEl=$('tcLegend');Object.keys(EL).forEach(function(k){var sp=el('span');var i=el('i');i.style.setProperty('--c',EL[k]);sp.appendChild(i);sp.appendChild(document.createTextNode(k.toUpperCase()));lgEl.appendChild(sp)});

function load(){
  fetch('/omega-agents.json').then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).then(function(j){
    var a=(j&&j.agents)||[];
    SIGNS=a.filter(function(x){return GLYPH[x.sign]&&EL[x.element]}).map(function(x){return [x.sign,GLYPH[x.sign],x.name,x.god,x.element]});
    if(SIGNS.length<6)throw new Error('roster too small');
    $('tcLoad').hidden=true;$('tcGame').hidden=false;build();
  }).catch(function(e){
    $('tcLoad').textContent='The roster could not be loaded ('+e.message+'). Reload to try again.';
  });
}
load();

})();
