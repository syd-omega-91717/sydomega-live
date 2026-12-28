(function(){
'use strict';
var board=document.getElementById('ng-board'),movesEl=document.getElementById('ng-moves'),timeEl=document.getElementById('ng-time'),bestEl=document.getElementById('ng-best'),progressEl=document.getElementById('ng-progress-value'),barEl=document.getElementById('ng-progress-bar'),message=document.getElementById('ng-announcer'),record=document.getElementById('ng-record');
if(!board)return;
var levels={initiate:18,adept:32,apex:52},level='initiate',tiles=[],moves=0,started=0,elapsed=0,clock=null,legal=false,finished=false,hintTimer=null;
var glyphs=['','◈','✧','◇','✦','⬡','✺','✣','◎'];
function solved(){return [1,2,3,4,5,6,7,8,0];}
function neighbours(i){var r=Math.floor(i/3),c=i%3,a=[];if(r>0)a.push(i-3);if(r<2)a.push(i+3);if(c>0)a.push(i-1);if(c<2)a.push(i+1);return a;}
function swap(a,b){var t=tiles[a];tiles[a]=tiles[b];tiles[b]=t;}
function isSolved(){return tiles.every(function(v,i){return v===i+1||i===8&&v===0;});}
function aligned(){return tiles.reduce(function(n,v,i){return n+(v===i+1?1:0);},0);}
function timeText(ms){var s=Math.floor(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
function updateClock(){if(!started||finished)return;elapsed=Date.now()-started;timeEl.textContent=timeText(elapsed);}
function startClock(){if(clock)clearInterval(clock);started=Date.now()-elapsed;clock=setInterval(updateClock,250);}
function stopClock(){if(clock)clearInterval(clock);clock=null;updateClock();}
function bestKey(){return 'omega-nine-gates-best-'+level;}
function readBest(){try{var v=JSON.parse(localStorage.getItem(bestKey())||'null');bestEl.textContent=v&&Number.isFinite(v.moves)?String(v.moves):'—';}catch(e){bestEl.textContent='—';}}
function render(hintIndex,focusIndex){
var empty=tiles.indexOf(0),legalSet=neighbours(empty);board.textContent='';
tiles.forEach(function(v,i){var b=document.createElement('button');b.type='button';b.className='ng-tile'+(v===0?' ng-empty':'')+(v&&v===i+1?' is-correct':'')+(legal&&legalSet.indexOf(i)!==-1?' is-legal':'')+(hintIndex===i?' is-hint':'');b.dataset.index=String(i);b.disabled=v===0||finished;b.setAttribute('aria-label',v===0?'Empty gate':('Move sigil '+v+', '+(legalSet.indexOf(i)!==-1?'legal move':'not adjacent to empty gate')));b.textContent=v?glyphs[v]:' ';b.addEventListener('click',function(){move(i);});board.appendChild(b);});
if(Number.isInteger(focusIndex)){var focusTarget=board.querySelector('[data-index="'+focusIndex+'"]');if(focusTarget&&!focusTarget.disabled)focusTarget.focus();}
movesEl.textContent=String(moves);progressEl.textContent=aligned()+' / 8';barEl.style.width=(aligned()/8*100)+'%';
}
function shuffle(){tiles=solved();var prev=-1,empty=8;for(var n=0;n<levels[level];n++){var opts=neighbours(empty).filter(function(x){return x!==prev;});var pick=opts[Math.floor(Math.random()*opts.length)];swap(empty,pick);prev=empty;empty=pick;}if(isSolved())return shuffle();}
function newGame(){if(hintTimer)clearTimeout(hintTimer);levelButtons();shuffle();moves=0;elapsed=0;started=0;finished=false;legal=false;timeEl.textContent='00:00';message.textContent='Transmission received. Align the eight sigils. Every move is reversible.';record.textContent='SESSION IN PROGRESS';readBest();render();}
function levelButtons(){document.querySelectorAll('[data-level]').forEach(function(b){var on=b.dataset.level===level;b.setAttribute('aria-pressed',String(on));});}
function complete(){finished=true;stopClock();message.textContent='GATE RESTORED. All nine positions are aligned. Your session is complete.';record.textContent='GATE RESTORED · '+moves+' MOVES · '+timeText(elapsed);try{var old=JSON.parse(localStorage.getItem(bestKey())||'null');if(!old||moves<old.moves){localStorage.setItem(bestKey(),JSON.stringify({moves:moves,time:elapsed,at:new Date().toISOString()}));readBest();}}catch(e){}render();}
function move(i){if(finished)return;var empty=tiles.indexOf(0);if(neighbours(empty).indexOf(i)===-1){message.textContent='That sigil is outside the empty gate. Choose a highlighted neighbour.';return;}swap(i,empty);moves++;if(!started)startClock();elapsed=Date.now()-started;legal=false;message.textContent='Signal shifted. '+aligned()+' of 8 sigils are in their correct positions.';if(isSolved()){complete();return;}render(null,empty);}
function revealHint(){if(finished)return;var empty=tiles.indexOf(0),opts=neighbours(empty);var target=opts[0],best=Infinity;opts.forEach(function(i){var v=tiles[i],goal=v-1,dist=Math.abs(Math.floor(i/3)-Math.floor(goal/3))+Math.abs(i%3-goal%3);if(dist<best){best=dist;target=i;}});render(target);message.textContent='A legal move is illuminated in green. This is a positional hint, not a guaranteed optimal solution.';if(hintTimer)clearTimeout(hintTimer);hintTimer=setTimeout(function(){render();},1800);}
document.querySelectorAll('[data-level]').forEach(function(b){b.addEventListener('click',function(){level=b.dataset.level;newGame();message.textContent=level.toUpperCase()+' transmission generated with '+levels[level]+' legal shuffle moves.';});});
document.getElementById('ng-new').addEventListener('click',newGame);
document.getElementById('ng-hint').addEventListener('click',revealHint);
document.getElementById('ng-legal').addEventListener('click',function(){legal=!legal;this.setAttribute('aria-pressed',String(legal));this.textContent=legal?'HIDE LEGAL MOVES':'SHOW LEGAL MOVES';render();});
document.addEventListener('keydown',function(e){if(e.altKey||e.ctrlKey||e.metaKey)return;var k=e.key;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].indexOf(k)<0)return;if(!board.contains(document.activeElement))return;e.preventDefault();var i=Number(document.activeElement.dataset.index);if(!Number.isInteger(i))return;var r=Math.floor(i/3),c=i%3,delta=k==='ArrowUp'?[-1,0]:k==='ArrowDown'?[1,0]:k==='ArrowLeft'?[0,-1]:[0,1],nr=r+delta[0],nc=c+delta[1];if(nr>=0&&nr<3&&nc>=0&&nc<3){var target=nr*3+nc;if(tiles[target]===0)move(i);}});
newGame();
})();