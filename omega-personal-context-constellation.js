(function(){
  'use strict';
  var host=document.getElementById('pc-constellation');
  if(!host||window.__omegaContextConstellationLoaded)return;
  window.__omegaContextConstellationLoaded=true;
  var NS='http://www.w3.org/2000/svg',LIMIT=24;
  var COLORS={goal:'#E8C97A',reflection:'#00E5FF',personality_self_description:'#AB82F2',value:'#D9B86A',skill:'#3FB27F',knowledge:'#78A8FF',relationship:'#E86A3A',family_context:'#D9B86A',friend_context:'#00E5FF',work_context:'#C9A84C',learning:'#78A8FF',preference:'#AB82F2',idea:'#E8C97A',health_context:'#3FB27F',financial_context:'#C9A84C',environment:'#78A8FF'};
  function svg(tag,attrs,text){
    var el=document.createElementNS(NS,tag);
    Object.keys(attrs||{}).forEach(function(k){el.setAttribute(k,String(attrs[k]));});
    if(text!==undefined)el.textContent=String(text);
    return el;
  }
  function textNode(tag,cls,text){
    var el=document.createElement(tag);
    if(cls)el.className=cls;
    el.textContent=text;
    return el;
  }
  function t(key,fallback){
    var api=window.OmegaI18n;
    if(api&&typeof api.t==='function'){
      var value=api.t(key);
      if(value&&value!==key)return value;
    }
    return fallback;
  }
  function localizedNode(tag,cls,key,fallback){
    var el=textNode(tag,cls,t(key,fallback));
    el.setAttribute('data-i18n',key);
    return el;
  }
  function translate(){
    var api=window.OmegaI18n;
    if(api&&typeof api.translate==='function')window.OmegaI18n.translate(api.getLang());
  }
  function openContextForm(event){
    if(event)event.preventDefault();
    var fold=document.getElementById('life-context-fold');
    if(fold)fold.open=true;
    var title=document.getElementById('pc-title');
    if(title){
      title.scrollIntoView({block:'center',behavior:'auto'});
      title.focus({preventScroll:true});
    }
  }
  var editLink=document.querySelector('[data-open-context]');
  if(editLink)editLink.addEventListener('click',openContextForm);
  function render(){
    var api=window.OmegaPersonalContext;
    if(!api||typeof api.status!=='function')return;
    var state=api.status();
    host.replaceChildren();
    if(!state.authenticated){
      host.appendChild(localizedNode('div','pc-constellation-empty','pc_constellation_sign_in','SIGN IN TO VIEW YOUR PRIVATE MAP'));
      translate();
      return;
    }
    if(!state.dataAvailable){
      host.appendChild(localizedNode('div','pc-constellation-empty','pc_constellation_unavailable','PRIVATE CONTEXT UNAVAILABLE'));
      translate();
      return;
    }
    /* Only explicitly confirmed records and links enter the visual projection. */
    var all=api.listMetadata().filter(function(item){return item.user_confirmed===true;});
    var allLinks=api.listLinkMetadata().filter(function(link){return link.user_confirmed===true;});
    if(!all.length){
      host.appendChild(localizedNode('div','pc-constellation-empty','pc_constellation_empty','ADD YOUR FIRST CONTEXT RECORD TO BEGIN'));
      var add=document.createElement('button');
      add.type='button';
      add.className='pc-button';
      add.textContent=t('pc_constellation_add','ADD CONTEXT');
      add.setAttribute('data-i18n','pc_constellation_add');
      add.addEventListener('click',openContextForm);
      host.appendChild(add);
      translate();
      return;
    }
    var items=all.slice(0,LIMIT),visible={};
    items.forEach(function(item,i){visible[item.id]=i;});
    var width=840,height=420,cx=420,cy=205,rx=315,ry=145,positions=[];
    /* A phone gets a squarer canvas so the labels are not scaled down to nothing. */
    var narrow=window.matchMedia('(max-width: 600px)').matches;
    var width=narrow?420:840,height=420,cx=width/2,cy=205,rx=narrow?150:315,ry=narrow?160:145,positions=[];
    items.forEach(function(item,i){
      var angle=-Math.PI/2+(Math.PI*2*i/items.length),ring=i%2===0?.68:1;
      positions.push({x:cx+Math.cos(angle)*rx*ring,y:cy+Math.sin(angle)*ry*ring});
    });
    var root=svg('svg',{viewBox:'0 0 '+width+' '+height,role:'img','aria-label':t('pc_constellation_aria','Visual map of your private context'),'data-i18n-aria-label':'pc_constellation_aria'});
    root.appendChild(svg('ellipse',{cx:cx,cy:cy,rx:rx,ry:ry,class:'pc-orbit'}));
    root.appendChild(svg('ellipse',{cx:cx,cy:cy,rx:rx*.64,ry:ry*.64,class:'pc-orbit'}));
    root.appendChild(svg('circle',{cx:cx,cy:cy,r:42,fill:'rgba(201,168,76,.06)',stroke:'rgba(201,168,76,.48)','stroke-width':1.2}));
    root.appendChild(svg('text',{x:cx,y:cy+12,'text-anchor':'middle',fill:'#E8C97A','font-family':'Cinzel Decorative,serif','font-size':34},'Ω'));
    var visibleLinks=allLinks.filter(function(link){return visible[link.from_item_id]!==undefined&&visible[link.to_item_id]!==undefined;});
    visibleLinks.forEach(function(link){
      var from=positions[visible[link.from_item_id]],to=positions[visible[link.to_item_id]];
      root.appendChild(svg('line',{x1:from.x,y1:from.y,x2:to.x,y2:to.y,class:'pc-edge'}));
    });
    items.forEach(function(item,i){
      var p=positions[i],kind=String(item.context_kind||'context');
      /* The database sensitivity enum is standard | sensitive | highly_sensitive.
         Never expose a title or category for non-standard or intrinsically private records. */
      var masked=item.sensitivity!=='standard'||['family_context','friend_context','health_context','financial_context'].indexOf(kind)>=0;
      var masked=item.sensitivity!=='standard'||['relationship','family_context','friend_context','health_context','financial_context'].indexOf(kind)>=0;
      var color=masked?'#8B93A1':(COLORS[kind]||'#8B93A1');
      var safeLabel=masked?t('pc_constellation_private_view','PRIVATE CONTEXT'):String(item.title||kind);
      var group=svg('g',{role:'button',tabindex:0,class:'pc-node-hit','aria-label':t('pc_constellation_edit','EDIT CONTEXT')});
      group.appendChild(svg('title',{},safeLabel+' · '+t('pc_constellation_edit','EDIT CONTEXT')));
      group.addEventListener('click',function(){window.dispatchEvent(new CustomEvent('omega:personal-context:focus-item',{detail:{id:item.id}}));});
      group.addEventListener('keydown',function(event){
        if(event.key==='Enter'||event.key===' '){event.preventDefault();window.dispatchEvent(new CustomEvent('omega:personal-context:focus-item',{detail:{id:item.id}}));}
      });
      group.appendChild(svg('circle',{cx:p.x,cy:p.y,r:16,fill:color,class:'pc-node'}));
      group.appendChild(svg('circle',{cx:p.x,cy:p.y,r:5,fill:'#020206',class:'pc-node-core'}));
      var label=safeLabel;
      if(label.length>13)label=label.slice(0,12)+'…';
      group.appendChild(svg('text',{x:p.x,y:p.y+31,class:'pc-node-label'},label));
      root.appendChild(group);
    });
    host.appendChild(root);
    var meta=textNode('div','pc-constellation-meta','');
    meta.appendChild(localizedNode('span','','pc_constellation_private_view','PRIVATE VIEW'));
    meta.appendChild(textNode('strong','',String(all.length)));
    meta.appendChild(localizedNode('span','','pc_constellation_records','RECORDS'));
    meta.appendChild(textNode('strong','',String(visibleLinks.length)));
    meta.appendChild(localizedNode('span','','pc_constellation_connections','VISIBLE CONNECTIONS'));
    if(all.length>LIMIT){
      meta.appendChild(localizedNode('span','','pc_constellation_showing','SHOWING'));
      meta.appendChild(textNode('strong','',String(LIMIT)));
    }
    host.appendChild(meta);
    translate();
  }
  window.addEventListener('omega:personal-context:changed',render);
  render();
})();
