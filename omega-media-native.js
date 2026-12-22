/* Ω MEDIA NATIVE — truthful, member-scoped projection over persisted media records. */
(function(root){
'use strict';
function esc(value){return window.OmegaEsc&&typeof window.OmegaEsc.esc==='function'?window.OmegaEsc.esc(value):'';}
async function load(){
 if(!root.OmegaContentFabric)throw new Error('CONTENT_FABRIC_UNAVAILABLE');
 var result=await root.OmegaContentFabric.list({sources:['media_items']});
 if(result.truth_state==='UNAVAILABLE'&&result.errors&&result.errors.indexOf('SIGN_IN_REQUIRED')>=0)throw new Error('SIGN_IN_REQUIRED');
 return {truth_state:result.truth_state,items:result.items||[],errors:result.errors||[]};
}
function render(data){
 var host=document.getElementById('media-native-state');if(!host)return;
 data=data||{};var items=Array.isArray(data.items)?data.items:[],errors=Array.isArray(data.errors)?data.errors:[];
 var unavailable=data.truth_state==='UNAVAILABLE',types={};
 items.forEach(function(item){var type=String(item.media_type||'UNSPECIFIED');types[type]=(types[type]||0)+1;});
 var concepts=document.querySelectorAll('#media-grid .franchise-card').length;
 var cards=[
  ['PERSISTED MEDIA RECORDS',unavailable?'UNAVAILABLE':String(items.length),data.truth_state||'UNVERIFIED'],
  ['RECORDED MEDIA TYPES',unavailable?'UNAVAILABLE':String(Object.keys(types).length),items.length?'CALCULATED FROM PERSISTED ROWS':'NO RECORDS'],
  ['FRANCHISE CONCEPTS',String(concepts),'STATIC LORE · NOT RELEASED FILMS'],
  ['RIGHTS & RELEASE','UNVERIFIED','NOT ESTABLISHED BY CATALOG PRESENCE']
 ];
 var boundary;
 if(errors.indexOf('SIGN_IN_REQUIRED')>=0)boundary='SIGN IN TO INSPECT MEMBER-SCOPED MEDIA. PRIVATE RECORDS ARE NOT EXPOSED WHILE SIGNED OUT.';
 else if(unavailable)boundary='MEDIA RECORDS COULD NOT BE VERIFIED. COUNTS ARE UNAVAILABLE, NOT ZERO. '+errors.map(String).join(' · ');
 else if(data.truth_state==='EMPTY')boundary='NO PERSISTED MEDIA_ITEMS RECORDS WERE RETURNED FOR THIS AUTHENTICATED CONTEXT. STATIC FRANCHISE ENTRIES BELOW ARE CONCEPTS, NOT PUBLISHED ASSETS.';
 else boundary=items.length+' PERSISTED MEDIA_ITEMS RECORDS ARE READABLE IN THIS AUTHENTICATED CONTEXT. RIGHTS, PUBLICATION, ENTITLEMENT AND DELIVERY REQUIRE SEPARATE VERIFICATION.';
 host.innerHTML='<div class="native-grid" aria-label="Verified media catalogue state">'+cards.map(function(card){return '<div class="native-card"><b>'+esc(card[1])+'</b><span>'+esc(card[0])+'</span><small>'+esc(card[2])+'</small></div>';}).join('')+'</div><div class="native-boundary" role="status" aria-live="polite">'+esc(boundary)+'</div>';
}
root.OmegaMediaNative={load:load,render:render};
})(globalThis);

/* Film wall: a poster opens its own card (media.html styles the closed state). */
(function(){
  document.querySelectorAll('#media-grid > div.franchise-card').forEach(function(card){
    var poster=card.querySelector('.card-poster'), title=card.querySelector('.card-title');
    if(!poster||!title)return;
    var b=document.createElement('button'); b.type='button'; b.className='media-open';
    b.setAttribute('data-omega-task-id','media.concept.open'); b.setAttribute('aria-expanded','false');
    b.setAttribute('aria-label',title.textContent.trim()+': open details');
    b.addEventListener('click',function(){
      var open=card.classList.toggle('open');
      b.setAttribute('aria-expanded',open?'true':'false');
      b.setAttribute('aria-label',title.textContent.trim()+(open?': close details':': open details'));
      if(!open){var v=card.querySelector('video'); if(v)v.pause();}
      else card.scrollIntoView({block:'nearest',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    });
    poster.appendChild(b);
  });
})();
