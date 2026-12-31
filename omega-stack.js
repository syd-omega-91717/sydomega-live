/* Ω layered stack: an ordered ladder drawn as plates on one axis of light, highest on top.
   Used by ascension.html (stages) and phases.html (phases). The pages own the data; this owns the look.
   OmegaStack.render(ol, layers) with layers lowest first:
   {name, meta, color, state: 'now' | 'open' | '', desc?, next?}. Text only, no markup is parsed. */
(function () {
  'use strict';
  var CSS = '.gstack{list-style:none;margin:0 0 4px;padding:0}'
    + '.glayer{display:grid;grid-template-columns:minmax(90px,42%) 1fr;gap:16px;align-items:center;min-height:56px}'
    + '.gaxis{position:relative;align-self:stretch;display:flex;align-items:center;justify-content:center}'
    + '.gaxis::before{content:"";position:absolute;top:0;bottom:0;left:50%;width:2px;margin-left:-1px;background:var(--line)}'
    + '.gplate{position:relative;width:var(--w);max-width:100%;height:28px;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);background:rgba(255,255,255,.11)}'
    + '.glayer.open .gaxis::before,.glayer.now .gaxis::before{background:var(--gold);box-shadow:0 0 8px var(--gold)}'
    + '.glayer.open .gplate{background:linear-gradient(180deg,var(--c),transparent 160%);opacity:.75}'
    + '.glayer.now .gplate{height:42px;background:var(--c);filter:drop-shadow(0 0 10px var(--c))}'
    + '.ginfo{display:flex;flex-direction:column;gap:3px;padding:8px 0}'
    + '.gname{font-family:var(--D);font-size:14px;color:var(--muted)}'
    + '.glayer.open .gname,.glayer.now .gname{color:var(--c)}'
    + '.gmeta,.gnext{font-family:var(--M);font-size:12px;letter-spacing:1px;color:var(--muted)}'
    + '.gdesc{font-size:12px;line-height:1.6;color:var(--ink)}'
    + '.gnext{color:var(--gold)}'
    + '@media(max-width:600px){.glayer{grid-template-columns:44px minmax(0,1fr);gap:10px}.gplate{width:calc(var(--w) / 7);height:18px}.glayer.now .gplate{height:26px}.gmeta,.gnext{letter-spacing:0}}';

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function render(list, layers) {
    if (!list) return;
    if (!document.getElementById('omega-stack-css')) {
      var style = el('style', '', CSS);
      style.id = 'omega-stack-css';
      document.head.appendChild(style);
    }
    list.className = 'gstack';
    list.textContent = '';
    var step = 180 / Math.max(1, layers.length - 1);
    for (var i = layers.length - 1; i >= 0; i--) {
      var layer = layers[i];
      var li = el('li', 'glayer' + (layer.state ? ' ' + layer.state : ''));
      if (layer.state === 'now') li.setAttribute('aria-current', 'step');
      li.style.setProperty('--c', layer.color);
      li.style.setProperty('--w', Math.round(300 - i * step) + 'px');
      var axis = el('span', 'gaxis');
      axis.setAttribute('aria-hidden', 'true');
      axis.appendChild(el('span', 'gplate'));
      var info = el('span', 'ginfo');
      info.appendChild(el('span', 'gname', layer.name));
      info.appendChild(el('span', 'gmeta', layer.meta));
      if (layer.desc) info.appendChild(el('span', 'gdesc', layer.desc));
      if (layer.next) info.appendChild(el('span', 'gnext', layer.next));
      li.appendChild(axis);
      li.appendChild(info);
      list.appendChild(li);
    }
  }

  window.OmegaStack = { render: render };
})();
