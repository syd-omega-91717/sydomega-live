/* ==========================================================================
   Ω SYD OMEGA 91717 — omega-panels.js

   One page, many tools. A host page lists existing pages as tabs; choosing a
   tab shows that page's own content IN PLACE, so a member moves between them
   without a page load and the menu needs one entry, not one per page.

   NOTHING IS REWRITTEN. The source pages stay as they are (same files, same
   URLs, still open on their own); this module reads one, puts its <main>
   content in the host, and runs its scripts. Framing is not an option --
   production sends X-Frame-Options: DENY -- so the content is moved, not framed.

   HOW A PANEL IS LOADED (one at a time; the previous one is torn down first):
     1. fetch the page, parse it with DOMParser (never innerHTML on the string);
     2. copy its <main> children, minus <script>, into the stage;
     3. copy its <style> blocks into <head> (tagged, removed on unload);
     4. run its scripts in order. External scripts load once (bg.js, nav, morph,
        analytics are the host's own and are skipped). A CLASSIC inline script is
        wrapped in a function, because its top-level let/const/class would throw
        "already declared" the second time the panel opens; the handler names its
        markup calls from an inline event attribute are copied back to window. A MODULE script has
        its own scope already and runs as written;
     5. while a panel's scripts and callbacks run, setInterval/setTimeout and
        document/window listeners it creates are recorded and removed on unload.
        A panel that registers `DOMContentLoaded` is called once instead of waiting
        for an event that already fired, and is not allowed to re-fire it for bg.js.

   MOUNT: <section data-omega-panels='[["water","WATER","/water.html"],...]'
           data-omega-panels-label="Trackers"></section>
   GROUPS: a fourth item, ["grades","GRADES","/grades.html","DESIGNS"], files the tab under a group button; only
           the tools are listed by group in a menu behind one button. data-omega-panels-home="THE CLIMB" adds a
           button beside it that closes the open panel and returns to the host's own content.
   URL:   #water opens that tab; a tab that fails to load shows a link to the
          full page instead of an empty box. Reduced motion: no animation here.
   ========================================================================== */
(function () {
  'use strict';
  if (window.OmegaPanels) return;

  var SKIP_SCRIPT = /(^|\/)(bg|nav|omega-morph|omega-analytics-init|omega-speed-insights-init|omega-sparkline)\.js(\?|$)/;
  var SKIP_STYLE_ID = /^omega-vt/;
  /* Page scripts that build the view when they are evaluated. They must run on every open, not once; the value is
     the run-once guard global to clear first. */
  var RERUN = {
    '/omega-ladder.js': 'OmegaLadder',
    '/omega-achieve-native.js': 'OmegaAchieveNative',
    '/omega-achieve-boot.js': '',
    '/omega-ascend-native.js': '',
    '/omega-mylife.js': '',
    '/omega-mylife-overview.js': 'OmegaMyLifeOverview',
    '/omega-mylife-daily.js': '',
    '/omega-mylife-people.js': '',
    '/omega-life-sky.js': 'OmegaSky',
    '/omega-dreams.js': ''
  };
  var docCache = {};
  var extLoaded = {};

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function injectCSS() {
    if (document.getElementById('omega-panels-css')) return;
    var s = el('style');
    s.id = 'omega-panels-css';
    s.textContent = [
      '.op{margin:18px 0 0;scroll-margin-top:76px}',
      '.op-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}',
      '@media (max-width:700px){.op-tabs{flex-wrap:nowrap;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:none;padding-bottom:4px}.op-tabs::-webkit-scrollbar{display:none}.op-tab{flex:0 0 auto;scroll-snap-align:start}}',
      '.op-tab{min-height:44px;padding:0 14px;border:1px solid rgba(201,168,76,.22);border-radius:8px;background:transparent;color:#B8B6AE;font:600 12px/1 var(--M,"Courier Prime",monospace);letter-spacing:1.6px;cursor:pointer}',
      '.op-tab:hover{color:#E8C966;border-color:rgba(201,168,76,.5)}',
      '.op-tab[aria-selected="true"]{color:#0A0A0F;background:#C9A84C;border-color:#C9A84C}',
      '.op-tab:focus-visible,.op-open:focus-visible{outline:2px solid #C9A84C;outline-offset:3px}',
      '.op-tab[aria-pressed="true"]{color:#E8C966;border-color:#C9A84C}',
      '.op-pick.op-on{color:#0A0A0F;background:#C9A84C;border-color:#C9A84C}',
      '.op-row{flex-wrap:wrap}',
      '.op-menu{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px;margin:0 0 14px;padding:14px;border:1px solid rgba(201,168,76,.3);border-radius:8px;background:rgba(10,10,15,.96)}',
      '.op-menu[hidden]{display:none}',
      '.op-col{display:flex;flex-direction:column;gap:6px;min-width:0}',
      '.op-col-h{color:#B8B6AE;font:12px/1 var(--M,"Courier Prime",monospace);letter-spacing:2px;padding:0 0 4px}',
      '.op-col .op-tab{text-align:left}',
      '.op-col .op-tab[aria-current="true"]{color:#0A0A0F;background:#C9A84C;border-color:#C9A84C}',
      '.op-stage{min-width:0}',
      '.op-stage:empty{display:none}',
      '.op-bar{display:flex;align-items:center;justify-content:flex-end;gap:12px;margin:0 0 10px;font:12px/1.4 var(--M,"Courier Prime",monospace);letter-spacing:1.4px;color:#B8B6AE}',
      '.op-open{color:#E8C966;text-decoration:none;min-height:44px;display:inline-flex;align-items:center}',
      '.op-msg{padding:18px;border:1px solid rgba(201,168,76,.22);border-radius:8px;color:#B8B6AE;font:14px/1.6 var(--R,Rajdhani,sans-serif)}',
      '.op-hint{margin:0 0 12px;color:#B8B6AE;font:14px/1.6 var(--R,Rajdhani,sans-serif)}'
    ].join('');
    document.head.appendChild(s);
  }

  /* ---- fetch + parse ---------------------------------------------------- */
  /* The only URLs the engine will load or link to: same-origin http(s) paths. OmegaPanels.open(url, host) is public,
     so the URL is a caller's, and it ends up in an href (a javascript: or data: URL there would run on click).
     Returns the path+query to use, or null to refuse. */
  function localPath(src) {
    try {
      var u = new URL(String(src), location.href);
      if ((u.protocol !== 'http:' && u.protocol !== 'https:') || u.origin !== location.origin) return null;
      return u.pathname + u.search;
    } catch (e) { return null; }
  }

  function fetchDoc(src) {
    if (docCache[src]) return Promise.resolve(docCache[src]);
    return fetch(src, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    }).then(function (t) {
      var d = new DOMParser().parseFromString(t, 'text/html');
      docCache[src] = d;
      return d;
    });
  }

  /* ---- recording of what a panel leaves running ------------------------- */
  var cur = null; /* the panel being run or shown: {timers,intervals,raf,listeners,styles,exports,dead} */
  var patched = false;
  /* A callback made while a panel runs is tied to that panel: it is skipped once the panel is torn
     down, and while it runs `cur` is the panel again, so a timer it starts is tied too. */
  function tie(panel, fn) {
    if (typeof fn !== 'function') return fn;
    return function () {
      if (panel.dead) return;
      var prev = cur;
      cur = panel;
      try { return fn.apply(this, arguments); } finally { cur = prev; }
    };
  }
  function patchOnce() {
    if (patched) return;
    patched = true;
    var si = window.setInterval, st = window.setTimeout, raf = window.requestAnimationFrame;
    window.setInterval = function (fn) {
      var args = Array.prototype.slice.call(arguments);
      if (cur) args[0] = tie(cur, fn);
      var id = si.apply(window, args);
      if (cur) cur.intervals.push(id);
      return id;
    };
    window.setTimeout = function (fn) {
      var args = Array.prototype.slice.call(arguments);
      if (cur) args[0] = tie(cur, fn);
      var id = st.apply(window, args);
      if (cur) cur.timers.push(id);
      return id;
    };
    window.requestAnimationFrame = function (fn) {
      var id = raf.call(window, cur ? tie(cur, fn) : fn);
      if (cur) cur.raf.push(id);
      return id;
    };
    [window, document].forEach(function (target) {
      var add = target.addEventListener;
      target.addEventListener = function (type, fn, opts) {
        if (cur && type === 'DOMContentLoaded' && target === document) {
          cur.ready.push(fn);
          return;
        }
        if (cur) {
          var wrapped = tie(cur, fn);
          cur.listeners.push([target, type, wrapped, opts]);
          return add.call(target, type, wrapped, opts);
        }
        return add.call(target, type, fn, opts);
      };
    });
  }

  function teardown(p) {
    if (!p) return;
    p.dead = true;
    p.intervals.forEach(clearInterval);
    p.raf.forEach(function (i) { cancelAnimationFrame(i); });
    p.timers.forEach(clearTimeout);
    p.listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
    p.styles.forEach(function (s) { if (s.parentNode) s.parentNode.removeChild(s); });
    p.exports.forEach(function (n) {
      try {
        if (p.saved[n]) Object.defineProperty(window, n, p.saved[n]);
        else delete window[n];
      } catch (e) { /* a property that cannot be restored is left as it is */ }
    });
  }

  /* ---- scripts ----------------------------------------------------------- */
  var RESERVED = /^(if|for|while|switch|return|function|typeof|new|catch|void|delete|in|of|do|else|try|with|alert|confirm|prompt|event|this)$/;
  /* Every function the markup (or a template string in the script) calls from an on*= attribute, kept only
     when the code declares it: that is the set the page needs on window, and nothing else is touched. */
  function handlerNames(markup, js) {
    var called = {}, m, attr = /\bon[a-z]+\s*=\s*\\?["']([^"'<>]*)/g;
    [markup, js].forEach(function (src) {
      attr.lastIndex = 0;
      while ((m = attr.exec(src))) {
        var call = /([A-Za-z_$][\w$]*)\s*\(/g, c;
        while ((c = call.exec(m[1]))) if (!RESERVED.test(c[1])) called[c[1]] = 1;
      }
    });
    return Object.keys(called).filter(function (n) { return declares(js, n); });
  }

  /* Does the code declare `n` as a function, or as a variable that is assigned? Plain string search plus
     LITERAL patterns on a short window around each hit: no regular expression is ever built from a name. */
  function declares(js, n) {
    var from = 0, i;
    while ((i = js.indexOf(n, from)) >= 0) {
      from = i + 1;
      if (/[\w$]/.test(js.charAt(i - 1)) || /[\w$]/.test(js.charAt(i + n.length))) continue; /* part of a longer name */
      var before = js.slice(Math.max(0, i - 40), i);
      if (/(?:^|[^\w$])function\s+$/.test(before)) return true;
      if (/(?:^|[^\w$])(?:const|let|var)\s+$/.test(before) && /^\s*=/.test(js.slice(i + n.length, i + n.length + 40))) return true;
    }
    return false;
  }

  /* Returns a promise that resolves when the script has run. A classic script runs inside this call. A
     module script is evaluated later by the browser, after this call returns, so the panel stays "current"
     (for timers and listeners it creates) until a trailing statement reports it finished -- or 2.5 s pass,
     which is the case where the module threw before reaching it. */
  var moduleSeq = 0;
  function runModule(code, panel) {
    var s = document.createElement('script');
    var tag = '__opd' + (++moduleSeq);
    return new Promise(function (res) {
      var done = false;
      function finish() {
        if (done) return;
        done = true;
        try { delete window[tag]; } catch (e) { window[tag] = undefined; }
        if (cur === panel) cur = null;
        res();
      }
      window[tag] = finish;
      /* A module with imports is evaluated only after they load, and the tab may be closed by then. Imports are
         hoisted, so this first statement runs at evaluation time; a torn-down panel's module stops there. The
         gate is removed by the module itself because it can run after the 2.5 s fallback above. */
      var gate = '__opg' + moduleSeq;
      window[gate] = function () { delete window[gate]; return panel.dead; };
      setTimeout(finish, 2500);
      s.type = 'module';
      s.textContent = 'if (window.' + gate + ' && window.' + gate + '()) await new Promise(function () {});\n' + code + '\n;window.' + tag + ' && window.' + tag + '();';
      cur = panel;
      document.body.appendChild(s);
      s.parentNode.removeChild(s);
    });
  }

  /* All of a page's classic inline scripts share one scope on the real page (a function in one is visible to
     the next), so they run here as ONE wrapped unit, in order. On the real page a top-level `function` or `var`
     is also a window global -- other scripts, module scripts and inline event attributes all reach it that way -- so
     each one is mirrored onto window as a live binding. Whatever it shadows on the host (a global such as `esc`
     or `sid`) is saved first and put back when the panel is torn down. */
  /* The names declared by one `var/let/const a = 1, b = [2, 3], c;` statement. A scan, not a regex, because the
     later names (b, c) are the ones a first-name pattern misses (`var PHI=1.6,EU=2.7;`). It follows strings,
     template literals and bracket depth so a comma inside an initializer is not read as a new declarator,
     and it gives up quietly on destructuring. */
  function declaredNames(code, from) {
    var names = [], i = from, n = code.length;
    while (i < n) {
      while (i < n && /\s/.test(code[i])) i++;
      var m = /^[A-Za-z_$][\w$]*/.exec(code.slice(i, i + 80));
      if (!m) break;
      names.push(m[0]);
      i += m[0].length;
      var depth = 0, last = '';
      for (; i < n; i++) {
        var ch = code[i];
        if (ch === '"' || ch === "'" || ch === '`') {
          var q = ch;
          for (i++; i < n && code[i] !== q; i++) if (code[i] === '\\') i++;
          last = q;
          continue;
        }
        if (ch === '/' && code[i + 1] === '/') { while (i < n && code[i] !== '\n') i++; i--; continue; }
        if (ch === '/' && code[i + 1] === '*') { i = code.indexOf('*/', i + 2); if (i < 0) return names; i++; continue; }
        if (ch === '(' || ch === '[' || ch === '{') depth++;
        else if (ch === ')' || ch === ']' || ch === '}') depth--;
        else if (depth === 0 && ch === ',') { i++; break; }
        else if (depth === 0 && ch === ';') return names;
        else if (depth === 0 && ch === '\n' && !/[,+\-*/%&|=<>?:!(\[{]$/.test(last)) return names;
        if (!/\s/.test(ch)) last = ch;
      }
      if (i >= n) break;
    }
    return names;
  }

  function topLevelNames(code) {
    var out = {}, m, f = /^(?:async\s+)?function\s*\*?\s+([A-Za-z_$][\w$]*)/gm, d = /^(?:var|let|const)\s+/gm, c = /^class\s+([A-Za-z_$][\w$]*)/gm;
    while ((m = f.exec(code))) out[m[1]] = 1;
    while ((m = c.exec(code))) out[m[1]] = 1;
    while ((m = d.exec(code))) declaredNames(code, m.index + m[0].length).forEach(function (n) { out[n] = 1; });
    return Object.keys(out);
  }

  function runClassic(codes, markup, panel) {
    var code = codes.join('\n;\n');
    if (!code.trim()) return;
    function free(n) {
      var d = Object.getOwnPropertyDescriptor(window, n);
      return !d || d.configurable;
    }
    /* Names the page's markup calls from on*= attributes are copied to window BY VALUE, and only when the
       page's own binding is a function: copying is harmless even if the name only resolved to a host global
       (it copies its own value), and it deliberately replaces a host global of the same name (switchTab) for
       as long as the panel is open. */
    var handlers = handlerNames(markup, code).filter(free);
    /* Every other top-level name becomes a LIVE window binding, but only when the host has no global of that
       name. Then `n;` is an exact test of "declared at this scope" (it throws otherwise, e.g. for names the
       page declares inside its own inner function), and an accessor can never read itself. */
    var live = topLevelNames(code).filter(function (n) { return free(n) && !(n in window) && handlers.indexOf(n) < 0; });
    handlers.concat(live).forEach(function (n) { panel.saved[n] = Object.getOwnPropertyDescriptor(window, n) || null; });
    panel.exports = panel.exports.concat(handlers, live);
    var tail = handlers.map(function (n) {
      return 'try{if(typeof ' + n + '==="function")window[' + JSON.stringify(n) + ']=' + n + ';}catch(e){}';
    }).join('') + live.map(function (n) {
      /* A page can assign window.n itself (window.n = n inside its inner function). Then `n;` below would
         resolve to that global and the getter would read itself, so the name must still be ABSENT from
         window here: a binding declared in this wrapper never puts itself there. */
      return 'try{' + n + ';if(!(' + JSON.stringify(n) + ' in window))Object.defineProperty(window,' + JSON.stringify(n) + ',{configurable:true,enumerable:true,get:function(){return ' + n + '},set:function(v){' + n + '=v}})}catch(e){}';
    }).join('');
    var s = document.createElement('script');
    s.textContent = '(function(){\n' + code + '\n;' + tail + '\n})();';
    cur = panel;
    try { document.body.appendChild(s); } finally { cur = null; }
    s.parentNode.removeChild(s);
  }

  /* A classic external script loads once (bg.js and the shared helpers are the host's already). A MODULE
     external script is evaluated once per URL by the browser, so reopening a tab would never run it again:
     it gets a throw-away query string, a fresh evaluation, and the panel stays current until it has run. */
  var extSeq = 0;
  function loadExternal(url, isModule, panel) {
    var rerun = Object.prototype.hasOwnProperty.call(RERUN, url);
    if (rerun && RERUN[url]) window[RERUN[url]] = undefined;
    if (!isModule) {
      if (!rerun && (extLoaded[url] || document.querySelector('script[src="' + url + '"]'))) return Promise.resolve();
      return new Promise(function (res) {
        var s = document.createElement('script');
        s.src = url;
        s.onload = function () { extLoaded[url] = 1; if (rerun) s.parentNode && s.parentNode.removeChild(s); res(); };
        s.onerror = function () { res(); };
        cur = rerun ? panel : null;
        var done = res;
        res = function () { cur = null; done(); };
        document.body.appendChild(s);
      });
    }
    return new Promise(function (res) {
      var s = document.createElement('script');
      s.type = 'module';
      s.src = url + (url.indexOf('?') < 0 ? '?' : '&') + 'op=' + (++extSeq);
      function done() { cur = null; res(); }
      s.onload = function () { done(); s.parentNode && s.parentNode.removeChild(s); };
      s.onerror = done;
      cur = panel;
      document.body.appendChild(s);
    });
  }

  function runScripts(doc, base, markup, panel) {
    var list = Array.prototype.slice.call(doc.querySelectorAll('script'));
    var classic = [], modules = [], chain = Promise.resolve();
    list.forEach(function (node) {
      var srcAttr = node.getAttribute('src');
      if (srcAttr) {
        var url = new URL(srcAttr, new URL(base, location.href)).pathname;
        if (SKIP_SCRIPT.test(url)) return;
        var isModule = (node.getAttribute('type') || '').toLowerCase() === 'module';
        chain = chain.then(function () { return panel.dead ? undefined : loadExternal(url, isModule, panel); });
        return;
      }
      if (node.id && /^omega-(vt|morph)/.test(node.id)) return;
      if ((node.getAttribute('type') || '').toLowerCase() === 'module') modules.push(node.textContent || '');
      else classic.push(node.textContent || '');
    });
    /* A tab switched while an external script was still loading tears this panel down. Its inline code must not
       run afterwards: the elements it looks up are gone (sleep.html threw on #inDate inside life.html). */
    chain = chain.then(function () { if (!panel.dead) runClassic(classic, markup, panel); });
    modules.forEach(function (code) {
      chain = chain.then(function () { return !panel.dead && code.trim() ? runModule(code, panel) : undefined; });
    });
    return chain;
  }

  /* ---- one view: a stage that shows ONE page at a time ------------------- */
  /* The part of a panel that does not depend on tabs: load a page into `stage`, tear the previous one down, keep
     a handler written as an inline event attribute attached to the open panel. mount() (tabs) and
     OmegaPanels.open(url, host) (any element) are both clients of it. hooks, all optional:
       opening(key)  just before the previous panel is torn down and the stage cleared
       loaded(key)   once the page's scripts have run
       closed()      after close()
     open(o) takes {key, label, src, scroll, host} and returns a promise that resolves when the page is in, or
     when the "could not load here" message has replaced it. It never rejects: a failure is shown, not thrown. */
  function view(stage, hooks) {
    hooks = hooks || {};
    var active = null, token = 0;

    /* A handler written as an inline event attribute runs outside everything recorded so far, so a timer or listener it
       starts would outlive the tab and later write into elements that are gone. While an event is being
       delivered inside the stage, the open panel is "current"; it is released when the event has finished
       bubbling (window, last) or, if something stopped it, at the end of the task. */
    ['click', 'input', 'change', 'submit', 'keydown', 'keyup', 'pointerdown', 'mousedown', 'touchstart', 'focusin'].forEach(function (type) {
      stage.addEventListener(type, function () {
        if (!active || cur) return;
        var panel = active.panel, released = false;
        function release() {
          if (released) return;
          released = true;
          window.removeEventListener(type, release, false);
          if (cur === panel) cur = null;
        }
        /* registered BEFORE the panel is made current, so the patched addEventListener/setTimeout pass them
           through untouched instead of wrapping and recording them */
        window.addEventListener(type, release, false);
        setTimeout(release, 0);
        cur = panel;
      }, true);
    });
    function close() {
      token++;
      if (active) teardown(active.panel);
      active = null;
      stage.textContent = '';
      if (hooks.closed) hooks.closed();
    }

    function open(o) {
      var my = ++token;
      if (active) teardown(active.panel);
      active = null;
      stage.textContent = '';
      var src = localPath(o.src);
      if (!src) {
        console.warn('[omega-panels] refused a source that is not a same-origin path:', o.key);
        stage.appendChild(el('div', 'op-msg', 'This tool could not load here.'));
        return Promise.resolve();
      }
      if (hooks.opening) hooks.opening(o.key);
      var panel = { intervals: [], timers: [], raf: [], listeners: [], styles: [], exports: [], saved: {}, ready: [], dead: false };
      active = { key: o.key, panel: panel };
      stage.setAttribute('aria-busy', 'true');
      stage.appendChild(el('div', 'op-msg', 'Loading ' + o.label + '\u2026'));

      return fetchDoc(src).then(function (doc) {
        if (my !== token) return;
        /* The page's own wrapper is what its scripts look up (getElementById('app')), so it is kept, with
           its id and class, around the copied children. Without one, <main> is the content. A page with none of
           those marks its own content wrapper with data-omega-panel-root (honors, matrix, media). */
        var root = doc.querySelector('[data-omega-panel-root]') || doc.querySelector('#app') || doc.querySelector('.page-shell') || doc.querySelector('main');
        if (!root) throw new Error('no content');
        stage.textContent = '';
        var top = el('div', 'op-bar');
        var full = el('a', 'op-open', 'OPEN FULL PAGE \u2197');
        full.href = src;
        if (!full.search) full.search = '?full=1';   /* bg.js keeps a ?query address on its own page */
        top.appendChild(full);
        stage.appendChild(top);
        var ser = new XMLSerializer();
        var markup = ser.serializeToString(root);
        var holder = stage;
        if (root.id && !document.getElementById(root.id)) {
          holder = document.createElement(root.tagName.toLowerCase() === 'main' ? 'div' : root.tagName.toLowerCase());
          holder.id = root.id;
          if (root.className) holder.className = root.className;
          stage.appendChild(holder);
        }
        function isNav(n) {
          return n.nodeType === 1 && (n.hasAttribute('data-omega-panel-hide') || n.tagName === 'SCRIPT' || n.tagName === 'ASIDE' || n.tagName === 'STYLE' || n.tagName === 'LINK' || n.tagName === 'NOSCRIPT' || /^omega-/.test(n.id || '') || /\bomega-/.test(typeof n.className === 'string' ? n.className : ''));
        }
        Array.prototype.forEach.call(root.childNodes, function (n) {
          if (isNav(n)) return;
          holder.appendChild(document.importNode(n, true));
        });
        Array.prototype.forEach.call(stage.querySelectorAll('script'), function (s) { s.parentNode.removeChild(s); });
        /* The host already has its own skip-link target; a second one is a duplicate id. */
        if (document.getElementById('main-content')) {
          Array.prototype.forEach.call(stage.querySelectorAll('#main-content'), function (m) { m.removeAttribute('id'); });
        }
        /* Authored elements outside the wrapper -- modals, overlays, toasts -- are looked up by id too, and
           are position:fixed on the real page, so the stage is a fine home. Navigation and the host's own
           chrome (aside, omega-*) are left out, and so is anything that contains the wrapper. */
        Array.prototype.forEach.call(doc.body.children, function (m) {
          if (m === root || m.contains(root) || isNav(m) || m.classList.contains('shell')) return;
          if (m.getAttribute('id') && document.getElementById(m.getAttribute('id'))) return;
          markup += ser.serializeToString(m);
          stage.appendChild(document.importNode(m, true));
        });
        Array.prototype.forEach.call(doc.querySelectorAll('style'), function (s) {
          if (SKIP_STYLE_ID.test(s.id || '')) return;
          var c = document.createElement('style');
          c.setAttribute('data-op-style', o.key);
          c.textContent = s.textContent;
          document.head.appendChild(c);
          panel.styles.push(c);
        });
        /* omega-flags.js scans once, at load. Content added later stays hidden, switched on or not, until scanned. */
        if (window.OmegaFlags && window.OmegaFlags.scan) window.OmegaFlags.scan(stage);
        return runScripts(doc, src, markup, panel).then(function () {
          if (my !== token) return;
          var ready = panel.ready.slice();
          panel.ready.length = 0;
          cur = panel;
          try { ready.forEach(function (fn) { try { fn.call(document, new Event('DOMContentLoaded')); } catch (e) { console.error(e); } }); }
          finally { cur = null; }
          stage.removeAttribute('aria-busy');
          if (hooks.loaded) hooks.loaded(o.key);
          /* Scroll only now: before the panel is in, the page above it is still settling (the approval
             guard keeps the shell at zero height until it lifts), so an earlier scroll lands at the top. */
          if (o.scroll && o.host) o.host.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        });
      }).catch(function (err) {
        if (my !== token) return;
        stage.textContent = '';
        stage.removeAttribute('aria-busy');
        var m = el('div', 'op-msg', 'This tool could not load here. ');
        var a = el('a', 'op-open', 'OPEN ' + o.label + ' ON ITS OWN PAGE \u2197');
        a.href = src;
        m.appendChild(a);
        stage.appendChild(m);
        console.warn('[omega-panels]', o.key, err);
      });
    }

    return { open: open, close: close, current: function () { return active && active.key; } };
  }

  /* ---- one mount --------------------------------------------------------- */
  function mount(host) {
    var tabs;
    try { tabs = JSON.parse(host.getAttribute('data-omega-panels')); } catch (e) { return; }
    if (!Array.isArray(tabs) || !tabs.length) return;
    injectCSS();
    patchOnce();

    host.classList.add('op');
    var bar = el('div', 'op-tabs');
    bar.setAttribute('role', 'tablist');
    bar.setAttribute('aria-label', host.getAttribute('data-omega-panels-label') || 'Tools');
    var stage = el('div', 'op-stage');
    stage.setAttribute('role', 'tabpanel');
    stage.setAttribute('aria-live', 'polite');
    host.appendChild(bar);
    host.appendChild(stage);

    var buttons = {};
    var homeLabel = host.getAttribute('data-omega-panels-home');
    /* GROUPED mount: the tools sit in a menu behind one button, so the host adds a single row, not two. */
    var grouped = tabs.some(function (t) { return t[3]; });
    var picker = null, homeBtn = null;

    function showMenu(on) {
      if (!picker) return;
      bar.hidden = !on;
      picker.setAttribute('aria-expanded', on ? 'true' : 'false');
    }
    /* which tool is open: tabs say aria-selected, menu entries aria-current */
    function mark(key) {
      host.classList.toggle('op-live', !!key);   /* Calm hubs hide the tool area until a tool is open */
      Object.keys(buttons).forEach(function (k) {
        if (!grouped) buttons[k].setAttribute('aria-selected', k === key ? 'true' : 'false');
        else if (k === key) buttons[k].setAttribute('aria-current', 'true');
        else buttons[k].removeAttribute('aria-current');
      });
      if (!grouped) return;
      var tab = tabs.filter(function (t) { return t[0] === key; })[0];
      picker.textContent = (tab ? tab[1] : (host.getAttribute('data-omega-panels-label') || 'Tools').toUpperCase()) + ' \u25BE';
      picker.classList.toggle('op-on', !!tab);
      if (homeBtn) homeBtn.setAttribute('aria-pressed', tab ? 'false' : 'true');
      showMenu(false);
    }

    /* keep the chosen tab in view in the one-row phone strip: scrollLeft only, never the page. Called again
       once the panel is in, because the approval guard can leave the strip unmeasured at first. */
    function centerTab(key) {
      var bt = buttons[key];
      if (!grouped && bt && bar.clientWidth) bar.scrollLeft = Math.max(0, bt.offsetLeft - (bar.clientWidth - bt.offsetWidth) / 2);
    }

    var v = view(stage, {
      opening: function (key) { mark(key); centerTab(key); },
      loaded: function (key) { centerTab(key); },
      closed: function () { mark(null); }
    });

    function close() { v.close(); }

    function open(key, scroll) {
      var tab = tabs.filter(function (t) { return t[0] === key; })[0];
      if (!tab) return;
      v.open({ key: key, label: tab[1], src: tab[2], scroll: scroll, host: host });
    }

    tabs.forEach(function (t) {
      var b = el('button', 'op-tab', t[1]);
      b.type = 'button';
      if (!grouped) { b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', 'false'); }
      b.addEventListener('click', function () {
        if (v.current() === t[0] && grouped) showMenu(false);
        else if (v.current() === t[0]) { close(); history.replaceState(null, '', location.pathname + location.search); }
        else { open(t[0]); history.replaceState(null, '', '#' + t[0]); }
      });
      buttons[t[0]] = b;
      bar.appendChild(b);
    });

    if (grouped) {
      var row = el('div', 'op-tabs op-row');
      if (homeLabel) {
        homeBtn = el('button', 'op-tab', homeLabel);
        homeBtn.type = 'button';
        homeBtn.addEventListener('click', function () {
          close(); showMenu(false); history.replaceState(null, '', location.pathname + location.search);
        });
        row.appendChild(homeBtn);
      }
      picker = el('button', 'op-tab op-pick');
      picker.type = 'button';
      picker.setAttribute('aria-haspopup', 'true');
      picker.addEventListener('click', function () { showMenu(bar.hidden); });
      row.appendChild(picker);
      host.insertBefore(row, bar);

      bar.className = 'op-menu';
      bar.removeAttribute('role');
      stage.removeAttribute('role');
      tabs.map(function (t) { return t[3]; }).filter(function (g, i, a) { return g && a.indexOf(g) === i; }).forEach(function (g) {
        var col = el('div', 'op-col');
        col.setAttribute('role', 'group');
        col.setAttribute('aria-label', g);
        col.appendChild(el('div', 'op-col-h', g));
        tabs.forEach(function (t) { if (t[3] === g) col.appendChild(buttons[t[0]]); });
        bar.appendChild(col);
      });
      host.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !bar.hidden) { showMenu(false); picker.focus(); }
      });
      document.addEventListener('click', function (e) {
        if (!bar.hidden && !bar.contains(e.target) && e.target !== picker) showMenu(false);
      });
      mark(null);
    }

    function fromHash() {
      var k = decodeURIComponent((location.hash || '').replace(/^#/, ''));
      if (k && buttons[k]) { open(k, true); }
    }
    window.addEventListener('hashchange', fromHash);
    /* A hosted page's own tabs write their own fragment (#all, #science). Put the open tool's fragment back, so a
       reload or a shared link returns to the same tool. A sibling tool's key is left alone: that is a real link. */
    stage.addEventListener('click', function () {
      setTimeout(function () {
        var k = v.current(), h = (location.hash || '').slice(1);
        if (k && h !== k && !buttons[h]) history.replaceState(history.state, '', '#' + k);
      }, 0);
    });
    fromHash();
    host.__omegaPanels = { open: open, close: close, has: function (k) { return !!buttons[k]; }, current: function () { return v.current(); } };
  }


  /* ---- OmegaPanels.open(url, host): show one page in any element -------------- */
  /* For a caller that is not a tab strip (the one-shell router). host gets one stage; calling open again on the same
     host tears the previous page down first. Returns a promise that resolves when the page is in, or when the
     "could not load here" message is showing; it does not reject. Refuses a host that is a tab mount. */
  function viewFor(host) {
    if (host.__omegaView) return host.__omegaView;
    injectCSS();
    patchOnce();
    host.classList.add('op');
    var stage = el('div', 'op-stage');
    stage.setAttribute('aria-live', 'polite');
    host.appendChild(stage);
    host.__omegaView = view(stage, {});
    return host.__omegaView;
  }
  function keyOf(src) { return String(src).replace(/[?#].*$/, '').replace(/^.*\//, '').replace(/\.html$/, '') || 'page'; }
  function openIn(src, host, opts) {
    opts = opts || {};
    if (!host || host.nodeType !== 1) return Promise.reject(new TypeError('OmegaPanels.open(url, host): host must be an element'));
    if (host.__omegaPanels) return Promise.reject(new Error('OmegaPanels.open: host is a tab mount; use its own open(key)'));
    var key = opts.key || keyOf(src);
    return viewFor(host).open({ key: key, label: opts.label || key.toUpperCase(), src: src, scroll: !!opts.scroll, host: host });
  }
  function closeIn(host) { if (host && host.__omegaView) host.__omegaView.close(); }
  function currentIn(host) { return (host && host.__omegaView) ? host.__omegaView.current() : null; }

  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-omega-panels]'), function (h) {
      if (!h.__omegaPanels) mount(h);
    });
  }
  window.OmegaPanels = { mount: mount, boot: boot, open: openIn, close: closeIn, current: currentIn };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
