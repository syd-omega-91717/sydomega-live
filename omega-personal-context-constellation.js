(function(){
  'use strict';
  var host=document.getElementById('pc-constellation');
  if(!host||window.__omegaContextConstellationLoaded)return;
  window.__omegaContextConstellationLoaded=true;
  var NS='http://www.w3.org/2000/svg',LIMIT=48;
  var COLORS={goal:'#E8C97A',reflection:'#00E5FF',personality_self_description:'#AB82F2',value:'#D9B86A',skill:'#3FB27F',knowledge:'#78A8FF',relationship:'#E86A3A',family_context:'#D9B86A',friend_context:'#00E5FF',work_context:'#C9A84C',learning:'#78A8FF',preference:'#AB82F2',idea:'#E8C97A',health_context:'#3FB27F',financial_context:'#C9A84C',environment:'#78A8FF'};
  function svg(tag,attrs,text){
    var el=document.createElementNS(NS,tag);
    Object.keys(attrs||{}).forEach(function(k){el.setAttribute(k,String(attrs[k]));});
    if(text!==undefined)el.textContent=String(text);
    return el;
  }
  function textNode(tag,cls,text){var el=document.createElement(tag);if(cls)el.className=cls;el.textContent=text;return el;}
  function render(){
    var api=window.OmegaPersonalContext;
    if(!api||typeof api.status!=='function')return;
    var state=api.status();host.replaceChildren();
    if(!state.authenticated){host.appendChild(textNode('div','pc-constellation-empty','SIGN IN TO VIEW YOUR PRIVATE MAP'));return;}
    if(!state.dataAvailable){host.appendChild(textNode('div','pc-constellation-empty','PRIVATE CONTEXT UNAVAILABLE'));return;}
    var all=api.listMetadata(),allLinks=api.listLinkMetadata();
    if(!all.length){
      var empty=textNode('div','pc-constellation-empty','ADD YOUR FIRST CONTEXT RECORD TO BEGIN');
      var add=document.createElement('a');add.className='pc-button';add.href='#pc-form';add.textContent='ADD CONTEXT';host.append(empty,add);return;
    }
    var items=all.slice(0,LIMIT),visible={};
    items.forEach(function(item,i){visible[item.id]=i;});
    var width=840,height=420,cx=420,cy=205,rx=315,ry=145,positions=[];
    items.forEach(function(item,i){var angle=-Math.PI/2+(Math.PI*2*i/items.length),ring=i%4===0?.78:1;positions.push({x:cx+Math.cos(angle)*rx*ring,y:cy+Math.sin(angle)*ry*ring});});
    var root=svg('svg',{viewBox:'0 0 '+width+' '+height,role:'img','aria-label':'Private context map with '+items.length+' visible records'});
    root.appendChild(svg('ellipse',{cx:cx,cy:cy,rx:rx,ry:ry,class:'pc-orbit'}));
    root.appendChild(svg('ellipse',{cx:cx,cy:cy,rx:rx*.64,ry:ry*.64,class:'pc-orbit'}));
    root.appendChild(svg('circle',{cx:cx,cy:cy,r:42,fill:'rgba(201,168,76,.06)',stroke:'rgba(201,168,76,.48)','stroke-width':1.2}));
    root.appendChild(svg('text',{x:cx,y:cy+12,'text-anchor':'middle',fill:'#E8C97A','font-family':'Cinzel Decorative,serif','font-size':34},'Ω'));
    var visibleLinks=allLinks.filter(function(link){return visible[link.from_item_id]!==undefined&&visible[link.to_item_id]!==undefined;});
    visibleLinks.forEach(function(link){var from=positions[visible[link.from_item_id]],to=positions[visible[link.to_item_id]];root.appendChild(svg('line',{x1:from.x,y1:from.y,x2:to.x,y2:to.y,class:'pc-edge'}));});
    items.forEach(function(item,i){
      var p=positions[i],color=COLORS[item.context_kind]||'#8B93A1',group=svg('g',{role:'img','aria-label':item.title||item.context_kind});
      group.appendChild(svg('title',{},(item.title||'Untitled')+' · '+(item.context_kind||'context')));
      group.appendChild(svg('circle',{cx:p.x,cy:p.y,r:16,fill:color,class:'pc-node'}));
      group.appendChild(svg('circle',{cx:p.x,cy:p.y,r:5,fill:'#020206',class:'pc-node-core'}));
      var label=String(item.title||item.context_kind||'Context');if(label.length>18)label=label.slice(0,17)+'…';
      group.appendChild(svg('text',{x:p.x,y:p.y+31,class:'pc-node-label'},label));root.appendChild(group);
    });
    host.appendChild(root);
    var note='PRIVATE VIEW · '+all.length+' RECORDS · '+visibleLinks.length+' VISIBLE CONNECTIONS';
    if(all.length>LIMIT)note+=' · SHOWING '+LIMIT;
    host.appendChild(textNode('div','pc-constellation-meta',note));
  }
  window.addEventListener('omega:personal-context:changed',render);
  render();
})();