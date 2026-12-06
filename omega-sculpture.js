/* ==========================================================================
   Ω SYD OMEGA 91717 — THE SCULPTURE (omega-sculpture.js)

   The platform's real-time 3-D layer. Not a picture of a world: a world.

   WHY THIS EXISTS
   ───────────────
   Every visual system in this repo before it is flat. omega-emblems.js
   draws SVG rings, omega-constellation.js lays marks out in a CSS circle,
   omega-cinematic.js slides a curtain, omega-cinematic-system.js prepends a
   starfield <div>. All good craft, all 2-D. Meanwhile three.js — a complete
   3-D engine — has been vendored at /vendor/three.module.js (670KB, MIT)
   since FIXES_LOG 131 and is imported by exactly ONE feature, the elemental
   sphere in omega-realm.js. The engine was bought and left idle.

   The Sculpture spends it. Declarative, one attribute per mount:

       <div data-omega-sculpture="signet"></div>     the Ω mark, extruded, alive
       <div data-omega-sculpture="agents"></div>     the 12 executors in orbit
       <div data-omega-sculpture="matrix"></div>     the 9x9x9 lattice, 729 nodes
       <div data-omega-sculpture="gates"></div>      the twelve gates, in depth
       <div data-omega-sculpture="lion"></div>       the winged lion over the Omega, wings beating
       <div data-omega-sculpture="council"></div>    the twelve executors seated around the Omega dais
       <div data-omega-sculpture="sky"></div>        the member's own records as stars

   Optional: data-sculpt-height (CSS length, default 420px / 300px mobile),
   data-sculpt-accent (hex, default the brand gold), data-sculpt-label.

   ONE WEBGL CONTEXT, MANY MOUNTS — AND WHY IT IS DONE BY BLIT
   ───────────────────────────────────────────────────────────
   Browsers cap live WebGL contexts at roughly 16 and silently kill the
   oldest past that, so one WebGLRenderer per mount does not scale to a page
   with a dozen marks. The usual three.js answer is a single fixed,
   full-viewport canvas with a scissor rect per placeholder. That technique
   is wrong FOR THIS REPO: the shared canvas has to sit either behind all
   content (where every .card's glass background occludes it -- CLAUDE.md 4
   gives .card an opaque-ish surface owned by omega-visual-evolution.css) or
   above it (fighting five layers of fixed chrome, the bottom-stack ladder,
   #om-open at z-9000, and the noise overlay).

   So: ONE renderer against ONE offscreen canvas, and each mount owns a real,
   normally-flowing 2-D canvas that receives a drawImage() blit. One GL
   context total; every mount stacks, scrolls, and clips like any other
   element, with no z-index negotiation at all. The copy costs a texture
   upload per visible mount per frame, which is bounded because only mounts
   actually on screen are ever drawn (IntersectionObserver below).

   CONSTRAINTS THIS FILE IS BUILT AGAINST — each one a real bug in this repo
   ─────────────────────────────────────────────────────────────────────────
   * CLAUDE.md 8.1 class 3. The approval guard hides .shell/#app/main.main
     until the profile resolves and that reveal fires NO resize event, so a
     canvas sized at DOMContentLoaded reads 0 and can never paint. Every
     mount carries a ResizeObserver for its whole life, never a one-shot
     measurement.
   * FIXES_LOG 133/134. A canvas has two sizes. The drawing buffer is set
     from the LIVE box times a capped DPR on every size change, so
     buffer >= box always -- the invariant scripts/verify-runtime.js now
     gates, and which this file must not be the first to break.
   * FIXES_LOG 130. A dynamic import that never resolves runs none of its
     module's code. loadThree() is same-origin and every call site has a
     .catch() that draws a real 2-D fallback rather than leaving a dead box.
   * WebGL can simply be absent (old hardware, blocklisted driver, a
     hardened browser). Detected before the import is even attempted.
   * prefers-reduced-motion. No rAF loop at all: one composed still frame.

   ========================================================================== */
(function () {
  'use strict';
  if (window.__omegaSculpture) return;
  window.__omegaSculpture = 1;

  var REDUCED = false;
  try { REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* Brand palette. Read from the live cascade so theme.js stays the single
     owner of the tokens (CLAUDE.md 4: theme.js is sheet 19 and beats bg.js),
     with the documented values as fallback for a mount that renders before
     the theme layer lands. */
  function token(name, fallback) {
    try {
      var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return v || fallback;
    } catch (e) { return fallback; }
  }
  function hex(name, fallback) {
    var v = token(name, fallback);
    return /^#[0-9a-f]{6}$/i.test(v) ? parseInt(v.slice(1), 16) : parseInt(fallback.slice(1), 16);
  }

  var PAL = {};
  function palette() {
    if (PAL.ready) return PAL;
    PAL.gold   = hex('--gold', '#C9A84C');
    PAL.solar  = hex('--solar', '#E2C86D');
    PAL.bright = hex('--gold-bright', '#F7E0A0');
    PAL.cyan   = hex('--cyan', '#00E5FF');
    PAL.crim   = hex('--crim', '#C4453C');
    PAL.void_  = hex('--void', '#08080F');
    PAL.ready  = true;
    return PAL;
  }

  /* ── WebGL availability, decided once ──────────────────────────────────
     Cheap and definitive: try to get a context off a throwaway canvas. Doing
     this BEFORE import('/vendor/three.module.js') keeps 670KB off the wire
     for anyone who could never render it anyway. */
  var _webgl = null;
  function hasWebGL() {
    if (_webgl !== null) return _webgl;
    try {
      var c = document.createElement('canvas');
      _webgl = !!(window.WebGLRenderingContext &&
                  (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) { _webgl = false; }
    return _webgl;
  }

  var _three = null, _threeP = null;
  function loadThree() {
    if (_three) return Promise.resolve(_three);
    if (_threeP) return _threeP;
    _threeP = import('/vendor/three.module.js').then(function (m) { _three = m; return m; });
    return _threeP;
  }

  /* ══════════════════════════════════════════════════════════════════════
     GEOMETRY — the Ω mark, built rather than drawn

     The signet is the brand's whole identity, so it is real extruded
     geometry, not a texture of a glyph: an open ring whose gap faces down,
     closed by two feet. Angles are measured the usual way (0 = +x, 90 = +y),
     so the arc runs from the lower right (-25 degrees) counter-clockwise
     over the top to the lower left (205 degrees), leaving the mouth of the
     Ω open between them.
     ══════════════════════════════════════════════════════════════════════ */
  function omegaShape(T, R, thick) {
    var r = R - thick;
    var a0 = -25 * Math.PI / 180;
    var a1 = 205 * Math.PI / 180;
    var s = new T.Shape();
    s.absarc(0, 0, R, a0, a1, false);
    s.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
    s.absarc(0, 0, r, a1, a0, true);
    s.closePath();
    return s;
  }

  function buildSignet(T, colour) {
    var R = 1.0, thick = 0.26;
    var grp = new T.Group();
    var extrude = { depth: 0.30, bevelEnabled: true, bevelThickness: 0.045,
                    bevelSize: 0.045, bevelSegments: 4, curveSegments: 64 };

    var mat = new T.MeshStandardMaterial({
      color: colour, metalness: 0.96, roughness: 0.22
    });

    var ring = new T.Mesh(new T.ExtrudeGeometry(omegaShape(T, R, thick), extrude), mat);
    ring.geometry.center();
    grp.add(ring);

    /* The two feet. Both arc ends sit at the SAME height -- sin(205) and
       sin(-25) are equal -- so the feet are plain horizontal bars on one
       baseline, seated with their inner end overlapping the stroke end. A
       first version angled them and offset the y, and rendered as two tabs
       floating near a horseshoe rather than one continuous mark. */
    var footW = 0.54, footH = thick * 0.95;
    var footY = Math.sin(205 * Math.PI / 180) * (R - thick / 2);
    [[-1, 205], [1, -25]].forEach(function (f) {
      var cx = Math.cos(f[1] * Math.PI / 180) * (R - thick / 2);
      var foot = new T.Mesh(
        new T.BoxGeometry(footW, footH, extrude.depth + extrude.bevelThickness * 2), mat);
      foot.position.set(cx + f[0] * (footW * 0.40), footY, 0);
      grp.add(foot);
    });
    /* Seat the whole mark on its own centre of mass: the feet hang below the
       ring, so the raw group's pivot is above the visual centre and it wobbles
       when it turns. */
    grp.position.y = -footY * 0.30;
    return grp;
  }

  /* Cinematic three-point rig: warm gold key, cyan rim from behind for the
     cold edge separation the brand's reference art has everywhere, and a low
     ambient so the unlit side never goes to pure black. */
  function rig(T, scene, p) {
    scene.add(new T.AmbientLight(0xffffff, 0.55));
    var key = new T.DirectionalLight(p.bright, 2.4); key.position.set(3, 4, 5); scene.add(key);
    var rim = new T.DirectionalLight(p.cyan, 2.0);   rim.position.set(-4, 1, -4); scene.add(rim);
    var fill = new T.DirectionalLight(p.gold, 0.9);  fill.position.set(-2, -3, 2); scene.add(fill);
    return { key: key, rim: rim };
  }

  function starfield(T, scene, count, spread, colour) {
    var pos = new Float32Array(count * 3);
    for (var i = 0; i < count; i++) {
      pos[i * 3]     = (Math.random() - 0.5) * spread;
      pos[i * 3 + 1] = (Math.random() - 0.5) * spread;
      pos[i * 3 + 2] = (Math.random() - 0.5) * spread;
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    var pts = new T.Points(g, new T.PointsMaterial({
      color: colour, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false
    }));
    scene.add(pts);
    return pts;
  }

  /* The twelve gates, read from the module that owns them. window.OmegaCanon
     is published by omega-canon.js, which bg.js loads on every page; it
     exposes onReady() and tracks[]. The inline list is a fallback for the case
     where that fetch never resolves -- transcribed from omega-canon.json's
     tracks[].gate, not invented here.

     NOTE, recorded rather than silently resolved: gates.html shows a DIFFERENT
     set of twelve names (Gate of Awareness / Knowledge / Discipline / ...).
     Which set is canonical is an owner's call, so this reads the documented
     single source of truth and the divergence is filed in GAP_ANALYSIS.md. */
  /* The twelve executors, from omega-agents.json -- the roster agents.html and
     omega-constellation.js already consume. Inline list is the same fallback
     posture those take when the fetch fails. */
  var AGENT_FALLBACK = ['Sentinel', 'Merchant', 'Scout', 'Warden', 'Sovereign',
    'Auditor', 'Proxy', 'Oracle', 'Beacon', 'Analyst', 'Tutor', 'Historian'];

  function canonAgents(cb) {
    fetch('/omega-agents.json').then(function (r) { return r.json(); })
      .then(function (j) {
        var list = j && (j.agents || j);
        if (Array.isArray(list) && list.length) {
          cb(list.slice(0, 12).map(function (a) { return a.name || ''; }));
        }
      })['catch'](function () { /* fallback already in place */ });
  }

  var GATE_FALLBACK = ['Gate of Ignition', 'Gate of Abundance', 'Gate of Discourse',
    'Gate of the Hearth', 'Gate of Radiance', 'Gate of Precision', 'Gate of Balance',
    'Gate of Transmutation', 'Gate of Vision', 'Gate of Sovereignty',
    'Gate of Innovation', 'Gate of Dreams'];

  function canonGates(cb) {
    try {
      var C = window.OmegaCanon;
      if (!C || typeof C.onReady !== 'function') return;
      C.onReady(function (api) {
        var out = [];
        for (var i = 1; i <= 12; i++) {
          var g = typeof api.gate === 'function' ? api.gate(i) : null;
          if (g) out.push(g);
        }
        if (out.length) cb(out);
      });
    } catch (e) { /* fallback already in place */ }
  }

  /* THE NINE ELEMENTS, read from the two modules that own them.

     omega-elements.json carries the names and the three-tier grouping;
     window.OmegaRealm.palette carries the colours (published by omega-realm.js
     rather than copied -- see that file). Both are the platform's own.

     WHAT THIS SCENE DELIBERATELY DOES NOT DRAW: the project's concept art
     shows "Water Enki / Fire Hephaestus / Earth Geb / Air Vayu / Aether Thoth
     / Sand Ptah". Measured against the repository, Earth, Air, Aether, Enki,
     Geb, Vayu, Thoth and Ptah appear ZERO times in omega-elements.json or
     omega-canon.json. The canon has NINE: Fire, Water, Wind, Metal, Sand,
     Soul, Space, Void and The Ninth, in three tiers. Drawing the art's set
     would invent a canon this platform does not have -- the same mistake the
     gate corridor made (FIXES_LOG 139). The art is the brief; the canon is
     the fact. */
  var ELEMENT_FALLBACK = [
    { n:1, name:'FIRE',      tier:'PHYSICAL',      key:'Fire'    },
    { n:2, name:'WATER',     tier:'PHYSICAL',      key:'Water'   },
    { n:3, name:'WIND',      tier:'PHYSICAL',      key:'Wind'    },
    { n:4, name:'METAL',     tier:'PHYSICAL',      key:'Metal'   },
    { n:5, name:'SAND',      tier:'PHYSICAL',      key:'Sand'    },
    { n:6, name:'SOUL',      tier:'METAPHYSICAL',  key:'Soul'    },
    { n:7, name:'SPACE',     tier:'METAPHYSICAL',  key:'Space'   },
    { n:8, name:'VOID',      tier:'METAPHYSICAL',  key:'Void'    },
    { n:9, name:'THE ALL',   tier:'TRANSCENDENT',  key:'The All' }
  ];

  /* The ninth element is THE ALL everywhere now: omega-canon.json and
     omega-elements.json once named it by its ordinal while ELEM_PALETTE and ~15
     modules key it "The All" (reconciled 2026-09-27, canon-consistency.py). */
  function elementColour(key, fallbackHex) {
    try {
      var pal = window.OmegaRealm && window.OmegaRealm.palette;
      var e = pal && pal[key];
      if (e && /^#[0-9a-f]{6}$/i.test(e.core)) return parseInt(e.core.slice(1), 16);
    } catch (e) {}
    return parseInt(fallbackHex.slice(1), 16);
  }

  function canonElements(cb) {
    fetch('/omega-elements.json').then(function (r) { return r.json(); })
      .then(function (j) {
        var list = j && (j.elements || j);
        if (Array.isArray(list) && list.length >= 9) {
          cb(list.slice(0, 9).map(function (e, i) {
            return { name: e.name || ELEMENT_FALLBACK[i].name,
                     tier: e.tier || ELEMENT_FALLBACK[i].tier,
                     key:  ELEMENT_FALLBACK[i].key };
          }));
        }
      })['catch'](function () { /* fallback already in place */ });
  }

  /* THE TWELVE TIERS, from window.OmegaCanon. The concept art labels an
     ascension as "9 STAGES"; omega-canon.json's `tiers` is TWELVE (Initiate ..
     Ascendant) and omega-canon.js exposes tier(n). Twelve is what the platform
     actually grants against, so twelve is what is built. */
  var TIER_FALLBACK = ['Initiate','Seeker','Adept','Warden','Vanguard','Architect',
    'Sovereign','Luminary','Radiant','Unyielding','Transcendent','Ascendant'];

  function canonTiers(cb) {
    try {
      var C = window.OmegaCanon;
      if (!C || typeof C.onReady !== 'function') return;
      C.onReady(function (api) {
        var out = [];
        for (var i = 1; i <= 12; i++) {
          var t = typeof api.tier === 'function' ? api.tier(i) : null;
          if (t && t.name) out.push(t.name);
        }
        if (out.length) cb(out);
      });
    } catch (e) {}
  }

  /* ══════════════════════════════════════════════════════════════════════
     THE SCENES
     ══════════════════════════════════════════════════════════════════════ */
  var SCENES = {};

  /* ── SIGNET ───────────────────────────────────────────────────────────
     The mark itself, turning. A slow axial rotation plus a cursor-reactive
     tilt, so it reads as an object in a room rather than a spinning logo. */
  SCENES.signet = function (T, opt) {
    var p = palette();
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(38, 1, 0.1, 100);
    cam.position.set(0, 0, 4.75);
    rig(T, scene, p);
    starfield(T, scene, 220, 16, p.cyan);

    var mark = buildSignet(T, opt.accent || p.gold);
    scene.add(mark);

    /* A halo disc behind the mark, additively blended: the god-ray bloom the
       reference art carries, without a post-processing pass. */
    var halo = new T.Mesh(
      new T.RingGeometry(1.28, 2.05, 96),
      new T.MeshBasicMaterial({ color: p.gold, transparent: true, opacity: 0.10,
                                side: T.DoubleSide, blending: T.AdditiveBlending,
                                depthWrite: false }));
    halo.position.z = -0.9;
    scene.add(halo);

    var orbit = new T.Mesh(
      new T.TorusGeometry(1.62, 0.008, 8, 160),
      new T.MeshStandardMaterial({ color: p.cyan, emissive: p.cyan, emissiveIntensity: 0.3,
                                   transparent: true, opacity: 0.55, metalness: 0.8, roughness: 0.4 }));
    orbit.rotation.x = Math.PI * 0.42;
    scene.add(orbit);

    /* ── THE FIVE STATES ──────────────────────────────────────────────
       The project's logo sheet specifies the mark's animation states:
       IDLE (sway & glow) / PULSE (energy pulse) / REACTOR (core energy) /
       CUBE (9x9x9 reveal) / SEAL (ultimate state). They are built here as
       exactly that -- one mark, five behaviours -- rather than five marks.

       Choose with data-sculpt-state="idle|pulse|reactor|cube|seal".
       Default is idle, which is the only one appropriate to a page the
       member did not ask to be impressed by. The state changes what the
       mark DOES, never what it claims: none of them asserts a number. */
    var lattice = new T.Group();
    (function buildLattice() {
      var S = 3, GAP = 0.62, half = (S - 1) / 2;   /* 3x3x3 shell, readable at mark scale */
      var geo = new T.OctahedronGeometry(0.035, 0);
      var mat = new T.MeshStandardMaterial({ color: p.cyan, emissive: p.cyan,
        emissiveIntensity: 0.6, metalness: 0.7, roughness: 0.3 });
      for (var x = 0; x < S; x++) for (var y = 0; y < S; y++) for (var z = 0; z < S; z++) {
        if (x === 1 && y === 1 && z === 1) continue;       /* the mark occupies the centre */
        var n = new T.Mesh(geo, mat);
        n.position.set((x - half) * GAP, (y - half) * GAP, (z - half) * GAP);
        lattice.add(n);
      }
      lattice.visible = false;
      scene.add(lattice);
    })();

    var seal = new T.Mesh(
      new T.TorusGeometry(1.42, 0.022, 10, 12),      /* 12 segments: the twelve */
      new T.MeshStandardMaterial({ color: p.bright, emissive: p.bright,
        emissiveIntensity: 0.55, metalness: 1, roughness: 0.12 }));
    seal.visible = false;
    scene.add(seal);

    /* RADIANT (opt-in: data-sculpt-glow="radiant"). The owner's reference art (assets/concept/board-01, reel-01, franchise-01) has one thing in
       common: a LUMINOUS gold mark with a halo and rays, drifting embers around it. The default mark is dark bronze with a ~9% halo, which is
       the right restraint for a page the member did not ask to be impressed by and the wrong one for the front door. So this is a mode, and
       only the front door asks for it; every other signet on the site is untouched. Everything is generated here (canvas gradients, a point
       cloud), no image is loaded, and the embers come from a seeded generator so two renders are the same picture and can be measured. */
    var radiant = !!(opt && opt.el && opt.el.getAttribute && opt.el.getAttribute('data-sculpt-glow') === 'radiant');
    var glow = null, rays = null, embers = null, emberSeed = [];
    if (radiant) {
      mark.traverse(function (o) {
        if (o.material && o.material.emissive) { o.material.emissive = new T.Color(p.gold); o.material.emissiveIntensity = 0.34; }
      });
      var canvasTex = function (draw) {
        var c = document.createElement('canvas'); c.width = c.height = 512;
        draw(c.getContext('2d'), 512);
        return new T.CanvasTexture(c);
      };
      var glowTex = canvasTex(function (g, n) {
        var r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
        r.addColorStop(0, 'rgba(255,200,95,0.85)'); r.addColorStop(0.12, 'rgba(240,184,80,0.6)');
        r.addColorStop(0.3, 'rgba(214,158,60,0.28)'); r.addColorStop(0.55, 'rgba(201,150,56,0.08)');
        r.addColorStop(0.8, 'rgba(201,168,76,0.015)'); r.addColorStop(1, 'rgba(201,168,76,0)');
        g.fillStyle = r; g.fillRect(0, 0, n, n);
      });
      glow = new T.Mesh(new T.PlaneGeometry(3.4, 3.4), new T.MeshBasicMaterial({
        map: glowTex, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false }));
      glow.position.z = -0.6;
      scene.add(glow);

      var rayTex = canvasTex(function (g, n) {
        g.translate(n / 2, n / 2);
        for (var i = 0; i < 24; i++) {
          g.save(); g.rotate(i / 24 * Math.PI * 2);
          var len = n / 2 * (i % 2 ? 0.6 : 0.98), lg = g.createLinearGradient(0, 0, len, 0);
          lg.addColorStop(0, 'rgba(255,214,130,0)'); lg.addColorStop(0.14, 'rgba(255,214,130,0.5)'); lg.addColorStop(1, 'rgba(255,214,130,0)');   /* start OUT from the centre: 24 wedges stacking at the exact middle burn it to white */
          g.fillStyle = lg; g.beginPath(); g.moveTo(0, -9); g.lineTo(len, -1.5); g.lineTo(len, 1.5); g.lineTo(0, 9); g.closePath(); g.fill();
          g.restore();
        }
      });
      rays = new T.Mesh(new T.PlaneGeometry(3.5, 3.5), new T.MeshBasicMaterial({
        map: rayTex, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false }));
      rays.position.z = -0.7;
      scene.add(rays);

      /* every layer is sized to what the camera sees (about 1.75 units half-width at the glow's depth), so it has faded to nothing before the canvas edge: a
         glow still 12% bright at the edge shows the edge as a box (measured) */
      var seedN = 7, rnd = function () { seedN = (seedN * 16807) % 2147483647; return (seedN - 1) / 2147483646; };
      var EMBERS = 90, ep = new Float32Array(EMBERS * 3);
      for (var e = 0; e < EMBERS; e++) emberSeed.push({ x: (rnd() - 0.5) * 3.4, y: rnd() * 4.4, z: (rnd() - 0.5) * 1.8 - 0.1, v: 0.05 + rnd() * 0.17, ph: rnd() * 6.28 });
      var eg = new T.BufferGeometry();
      eg.setAttribute('position', new T.BufferAttribute(ep, 3));
      embers = new T.Points(eg, new T.PointsMaterial({ color: 0xFFB84D, size: 0.045, transparent: true, opacity: 0.85,
        blending: T.AdditiveBlending, depthWrite: false }));
      scene.add(embers);
    }

    var state = (opt && opt.state) || 'idle';
    if (state === 'cube') lattice.visible = true;
    if (state === 'seal') { seal.visible = true; lattice.visible = true; }

    return { scene: scene, camera: cam, update: function (t, px, py) {
      var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
      /* state-specific behaviour, applied before the shared sway */
      var taskPulse = 0;
      if (window.OmegaSculptureDataViz && window.OmegaSculptureDataViz.getActiveTaskCount) {
        taskPulse = window.OmegaSculptureDataViz.getActiveTaskCount();
      }
      if (opt && opt.pulseValue !== undefined) taskPulse = opt.pulseValue;
      if (!reduceMotion) {
        if (state === 'pulse') {
          var pulseAmp = 0.055 + taskPulse * 0.035;
          var b = 1 + Math.sin(t * 2.4) * pulseAmp;
          mark.scale.setScalar(b);
          halo.material.opacity = 0.10 + Math.sin(t * 2.4) * (0.06 + taskPulse * 0.04);
        } else if (state === 'reactor') {
          orbit.rotation.z = t * 1.6;
          orbit.rotation.x = Math.PI * 0.42 + Math.sin(t * 0.8) * 0.35;
          halo.material.opacity = 0.16 + Math.sin(t * 5.2) * 0.07;
          halo.scale.setScalar(1 + Math.sin(t * 5.2) * 0.05);
        } else if (state === 'cube') {
          lattice.rotation.y = -t * 0.34;
          lattice.rotation.x = Math.sin(t * 0.4) * 0.22;
          lattice.scale.setScalar(1 + Math.sin(t * 1.1) * 0.04);
        } else if (state === 'seal') {
          lattice.rotation.y = -t * 0.2;
          seal.rotation.z = t * 0.12;
          seal.material.emissiveIntensity = 0.5 + Math.sin(t * 1.6) * 0.22;
          halo.material.opacity = 0.14 + Math.sin(t * 1.2) * 0.04;
        }

        /* A SWAY, NOT A SPIN. The first version ran mark.rotation.y = t * 0.42,
           a continuous turn -- which carries the mark through edge-on twice a
           cycle, where an extruded Omega reads as a plain gold slab. On the
           front door that means the brand mark is illegible for a good part of
           every rotation. Oscillating inside roughly +/-32 degrees keeps it
           dimensional and lit from changing angles while never leaving it
           unreadable. The pointer adds to the sway rather than replacing it,
           so it still answers the cursor. */
        var swayAmp = state === 'seal' ? 0.16 : 0.56;   /* a seal faces you */
        mark.rotation.y = Math.sin(t * 0.33) * swayAmp + px * (state === 'seal' ? 0.14 : 0.42);
        mark.rotation.x = Math.sin(t * 0.31) * 0.14 - py * 0.34;
        halo.rotation.z = -t * 0.16;
        halo.material.opacity = 0.085 + Math.sin(t * 0.9) * 0.030;
        /* The homepage signet keeps its orbital frame still: depth comes from
           the restrained Omega sway and lighting, not a generic spinning ring. */
      }
      if (radiant) {
        var tt = reduceMotion ? 0 : t;                       /* reduced motion: one still frame, glow and all */
        glow.material.opacity = 0.82 + Math.sin(tt * 0.9) * 0.08;
        rays.rotation.z = tt * 0.045;
        rays.material.opacity = 0.5 + Math.sin(tt * 0.7 + 1) * 0.08;
        var pos = embers.geometry.attributes.position.array;
        for (var k = 0; k < emberSeed.length; k++) {
          var sd = emberSeed[k];
          pos[k * 3] = sd.x + Math.sin(tt * 0.6 + sd.ph) * 0.12;
          pos[k * 3 + 1] = ((sd.y + tt * sd.v) % 4.4) - 2.2;
          pos[k * 3 + 2] = sd.z;
        }
        embers.geometry.attributes.position.needsUpdate = true;
      }
      orbit.material.emissiveIntensity = 0.3 + taskPulse * 0.5;
      cam.position.x = px * 0.34;
      cam.position.y = -py * 0.26;
      cam.lookAt(0, 0, 0);
    }};
  };

  /* ── THE WINGED LION ─────────────────────────────────────────────────
     The brand's centrepiece as real geometry: a faceted gold lion (flat-shaded
     so every plane catches the light), a mane of two rings of spikes, six
     blade feathers per wing that beat in a rolling wave, eyes that glow
     cyan, nine stars overhead, and the Omega signet beneath. It is the same
     composition as assets/omega-legion-of-wisdom-seal.svg, which is also its
     flat fallback when WebGL is absent. Cursor turns the head and the camera.

     Honest scope: it is an illustration. It claims nothing, awards nothing,
     and shows no figure. Reduced motion draws one still frame (t = 0).
     Mount:  <div data-omega-sculpture="lion"></div> */
  SCENES.lion = function (T, opt) {
    var p = palette();
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(38, 1, 0.1, 100);
    cam.position.set(0, 0.2, 6.4);
    rig(T, scene, p);
    starfield(T, scene, 160, 14, p.cyan);

    var key = new T.PointLight(0xffe9b8, 1.5, 14); key.position.set(2.2, 2.4, 4.2); scene.add(key);
    var fill = new T.PointLight(0x4fc3ff, 1.6, 12); fill.position.set(-3, -0.5, 3.5); scene.add(fill);

    var gold = opt.accent || p.gold;
    var goldMat = new T.MeshStandardMaterial({ color: gold, metalness: 0.78, roughness: 0.34, flatShading: true });
    var paleMat = new T.MeshStandardMaterial({ color: 0xf3d98a, metalness: 0.7, roughness: 0.3, flatShading: true });
    var deepMat = new T.MeshStandardMaterial({ color: 0x8a6414, metalness: 0.7, roughness: 0.4, flatShading: true });
    var eyeMat = new T.MeshStandardMaterial({ color: 0x8fe0ff, emissive: 0x4fc3ff, emissiveIntensity: 1.4, metalness: 0, roughness: 0.3 });

    var lion = new T.Group();
    lion.position.set(0, 0.6, 0);
    scene.add(lion);

    /* the head, tilted by the cursor as one piece */
    var head = new T.Group();
    lion.add(head);

    var maneDisc = new T.Mesh(new T.CylinderGeometry(0.6, 0.6, 0.16, 14), goldMat);
    maneDisc.rotation.x = Math.PI / 2; maneDisc.position.z = -0.08;
    head.add(maneDisc);
    [{ n: 14, r: 0.60, len: 0.60, w: 0.24, z: -0.06, off: 0, m: goldMat },
     { n: 14, r: 0.50, len: 0.42, w: 0.21, z: 0.02, off: Math.PI / 14, m: paleMat }].forEach(function (ring) {
      for (var i = 0; i < ring.n; i++) {
        var a = (i / ring.n) * Math.PI * 2 + ring.off;
        var spike = new T.Mesh(new T.ConeGeometry(ring.w, ring.len, 4), ring.m);
        spike.position.set(Math.cos(a) * (ring.r + ring.len * 0.38), Math.sin(a) * (ring.r + ring.len * 0.38), ring.z);
        spike.rotation.z = a - Math.PI / 2;
        head.add(spike);
      }
    });

    var face = new T.Mesh(new T.SphereGeometry(0.6, 8, 6), paleMat);
    face.scale.set(0.82, 1.0, 0.74); face.position.z = 0.16;
    head.add(face);
    var muzzle = new T.Mesh(new T.SphereGeometry(0.24, 6, 4), goldMat);
    muzzle.scale.set(1.1, 0.8, 0.9); muzzle.position.set(0, -0.22, 0.52);
    head.add(muzzle);
    var nose = new T.Mesh(new T.TetrahedronGeometry(0.15), deepMat);
    nose.position.set(0, -0.1, 0.66); nose.rotation.set(0.6, 0.785, 0);
    head.add(nose);
    [-1, 1].forEach(function (sd) {
      var brow = new T.Mesh(new T.BoxGeometry(0.34, 0.07, 0.1), deepMat);
      brow.position.set(sd * 0.21, 0.27, 0.5); brow.rotation.z = sd * -0.28;
      head.add(brow);
      var eye = new T.Mesh(new T.SphereGeometry(0.058, 10, 8), eyeMat);
      eye.position.set(sd * 0.2, 0.15, 0.55);
      head.add(eye);
      var ear = new T.Mesh(new T.ConeGeometry(0.17, 0.3, 4), goldMat);
      ear.position.set(sd * 0.46, 0.6, 0.0); ear.rotation.z = sd * -0.25;
      head.add(ear);
    });

    /* wings: six blade feathers on a shoulder pivot; the left wing is the right wing mirrored */
    var feathers = [];
    var WING_LEN = [1.4, 1.8, 2.1, 2.1, 1.9, 1.6];
    var featherMats = [goldMat.clone(), paleMat.clone()];
    featherMats.forEach(function (m) { m.side = T.DoubleSide; });
    function bladeGeo(len, wid) {
      var sh = new T.Shape();
      sh.moveTo(0, 0);
      sh.quadraticCurveTo(len * 0.5, wid, len, 0);
      sh.quadraticCurveTo(len * 0.5, -wid * 0.45, 0, 0);
      return new T.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, curveSegments: 6 });
    }
    function wing(side) {
      var pivot = new T.Group();
      pivot.position.set(side * 0.62, 0.05, -0.15);
      var root = new T.Group(); root.scale.x = side;      /* mirror: negative scale flips winding; three.js compensates */
      pivot.add(root);
      for (var k = 0; k < 6; k++) {
        var f = new T.Mesh(bladeGeo(WING_LEN[k], 0.27 - k * 0.012), featherMats[k % 2]);
        var base = 1.1 - k * 0.24;                          /* fan from raised (about 63 deg) down to level (about 4 deg) */
        f.rotation.z = base; f.position.z = k * 0.012;
        root.add(f);
        feathers.push({ mesh: f, base: base, k: k, side: side });
      }
      lion.add(pivot);
      return pivot;
    }
    var wingR = wing(1), wingL = wing(-1);

    /* the Omega signet beneath, the same extruded mark the signet scene uses */
    var mark = buildSignet(T, gold);
    /* the signet's own lighting assumes it is the only subject; beneath a lion its lower half falls into black, so it carries a gentle glow */
    mark.traverse(function (o) {
      if (o.material && o.material.color) { o.material = o.material.clone(); o.material.emissive = new T.Color(gold); o.material.emissiveIntensity = 0.38; }
    });
    mark.scale.setScalar(0.5); mark.position.set(0, -1.18, 0.15);
    scene.add(mark);

    /* nine stars on an arc over the head */
    var starMat = new T.MeshBasicMaterial({ color: p.cyan, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false });
    var stars = [];
    for (var s = 0; s < 9; s++) {
      var sa = (40 + s * 12.5) * Math.PI / 180;
      var st = new T.Mesh(new T.OctahedronGeometry(s === 4 ? 0.07 : 0.05), starMat.clone());
      st.position.set(Math.cos(sa) * 1.55, 0.6 + Math.sin(sa) * 1.3, -0.2);
      scene.add(st); stars.push(st);
    }

    return { scene: scene, camera: cam, update: function (t, px, py) {
      var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
      var tt = reduceMotion ? 0 : t;
      var lx = reduceMotion ? 0 : px, ly = reduceMotion ? 0 : py;
      /* the wings beat in a wave that travels from the shoulder to the tip */
      var beat = Math.sin(tt * 1.25) * 0.11;
      feathers.forEach(function (f) {
        f.mesh.rotation.z = f.base + beat * (0.55 + f.k * 0.12) + Math.sin(tt * 1.25 - f.k * 0.4) * 0.025;
      });
      wingR.rotation.z = beat * 0.5; wingL.rotation.z = beat * 0.5;
      head.rotation.y = lx * 0.34; head.rotation.x = -ly * 0.2;
      lion.position.y = 0.6 + Math.sin(tt * 0.9) * 0.04;
      eyeMat.emissiveIntensity = 1.4 + Math.sin(tt * 1.7) * 0.5;
      stars.forEach(function (st, i) { st.material.opacity = 0.55 + 0.4 * Math.sin(tt * 1.9 + i * 0.7); });
      mark.rotation.y = Math.sin(tt * 0.5) * 0.22;
      /* A narrow mount (the dashboard's hero art is a ~180 px column) cannot hold the full wingspan at a useful size. Fold the wings in as the
         mount narrows (never below 55%), then set the camera just far enough back to keep both in frame: the head stays large instead of
         shrinking to fit a span it does not have room for. A wide mount keeps the full wings at the original distance. */
      var asp = Math.max(0.4, cam.aspect || 1);
      var ws = Math.max(0.55, Math.min(1, asp / 1.3));
      wingR.scale.setScalar(ws); wingL.scale.setScalar(ws);
      var needHalf = 0.62 + 2.1 * ws + 0.35;                 /* shoulder offset + longest feather + margin, in scene units */
      cam.position.z = Math.max(6.6, needHalf / (0.344 * asp));   /* 0.344 = tan(half of the 38 degree field of view) */
      cam.position.x = lx * 0.3;
      cam.position.y = 0.2 - ly * 0.22;
      cam.lookAt(0, 0.1, 0);
    }};
  };

  /* ── THE COUNCIL CHAMBER ─────────────────────────────────────────────
     The twelve executors seated in a round chamber around the Omega dais. Each
     seat is a real 3-D object, not a picture: a coin carrying that executor's
     own zodiac emblem on both faces, turning about its vertical axis, inside a
     tilted armillary ring that turns about another, on a pedestal, with a
     name plate. The roster, signs, elements and destinations are read from
     omega-agents.json (the file agents.html and omega-constellation.js use);
     element colours from OmegaRealm.palette; inline lists are only the
     fallback when those fetches never resolve. Every coin is a door to that
     executor's own page.

     What "dimensions" mean here, stated so nothing is implied that is not
     built: three of space (x, y, z), one of time (the coins, rings and camera
     turn), and one of state (the same live task-activity signal the agents and
     signet scenes already read, OmegaSculptureDataViz.getActiveTaskCount,
     quickens the turning and lights the rings). No figure is drawn; nothing is
     awarded. Reduced motion draws one still frame.
     Mount:  <div data-omega-sculpture="council"></div> */
  var ZODIAC_GLYPH = { Aries: '\u2648\uFE0E', Taurus: '\u2649\uFE0E', Gemini: '\u264A\uFE0E', Cancer: '\u264B\uFE0E', Leo: '\u264C\uFE0E', Virgo: '\u264D\uFE0E',
    Libra: '\u264E\uFE0E', Scorpio: '\u264F\uFE0E', Sagittarius: '\u2650\uFE0E', Capricorn: '\u2651\uFE0E', Aquarius: '\u2652\uFE0E', Pisces: '\u2653\uFE0E' };
  var COUNCIL_FALLBACK = [
    { name: 'Sentinel', sign: 'Aries', element: 'Fire', href: '/agents.html' }, { name: 'Merchant', sign: 'Taurus', element: 'Metal', href: '/agents.html' },
    { name: 'Scout', sign: 'Gemini', element: 'Wind', href: '/agents.html' }, { name: 'Warden', sign: 'Cancer', element: 'Water', href: '/agents.html' },
    { name: 'Sovereign', sign: 'Leo', element: 'Fire', href: '/agents.html' }, { name: 'Auditor', sign: 'Virgo', element: 'Sand', href: '/agents.html' },
    { name: 'Proxy', sign: 'Libra', element: 'Wind', href: '/agents.html' }, { name: 'Oracle', sign: 'Scorpio', element: 'Water', href: '/agents.html' },
    { name: 'Beacon', sign: 'Sagittarius', element: 'Fire', href: '/agents.html' }, { name: 'Analyst', sign: 'Capricorn', element: 'Metal', href: '/agents.html' },
    { name: 'Tutor', sign: 'Aquarius', element: 'Wind', href: '/agents.html' }, { name: 'Historian', sign: 'Pisces', element: 'Water', href: '/agents.html' }];
  var COUNCIL_ELEMENT_HEX = { Fire: '#ff7a45', Water: '#3da9ff', Wind: '#7fe0cf', Metal: '#c8cdd6', Sand: '#d9b86a', Soul: '#9b6bf0', Space: '#5a78e6', Void: '#b43a3a', 'The All': '#f3d98a' };

  function councilCss(n) { return '#' + ('000000' + n.toString(16)).slice(-6); }

  /* One executor's emblem, drawn once into a canvas: a gold-rimmed disc in the element's tint with the sign's glyph. Drawn in code, so it is
     the platform's own artwork and needs no media-rights record. */
  function councilEmblem(sign, tintCss) {
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var x = c.getContext('2d');
    var g = x.createRadialGradient(128, 112, 14, 128, 128, 126);
    g.addColorStop(0, '#ffe39a'); g.addColorStop(0.5, tintCss); g.addColorStop(1, '#2a2008');
    x.fillStyle = g; x.beginPath(); x.arc(128, 128, 124, 0, 6.2832); x.fill();
    x.strokeStyle = '#f3d98a'; x.lineWidth = 7; x.beginPath(); x.arc(128, 128, 116, 0, 6.2832); x.stroke();
    x.strokeStyle = 'rgba(26,18,4,.75)'; x.lineWidth = 3; x.beginPath(); x.arc(128, 128, 100, 0, 6.2832); x.stroke();
    x.fillStyle = '#1a1204'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '700 128px "Segoe UI Symbol","Noto Sans Symbols","DejaVu Sans",serif';
    x.fillText(ZODIAC_GLYPH[sign] || '\u03A9', 128, 136);
    return c;
  }
  function councilPlate(name, tintCss) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 64;
    var x = c.getContext('2d');
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '700 30px Cinzel,"Cinzel Decorative",Georgia,serif';
    x.shadowColor = 'rgba(0,0,0,.9)'; x.shadowBlur = 6;
    x.fillStyle = tintCss; x.fillText(String(name).toUpperCase(), 128, 34);
    return c;
  }

  SCENES.council = function (T, opt) {
    var p = palette();
    var N = 12, RAD = 2.75;
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(40, 1, 0.1, 100);
    cam.position.set(0, 3.4, 8.6);
    rig(T, scene, p);
    starfield(T, scene, 200, 18, p.cyan);
    var key = new T.PointLight(0xffe9b8, 1.2, 16); key.position.set(0, 4, 2); scene.add(key);

    /* the floor and the dais */
    var floor = new T.Mesh(new T.CircleGeometry(3.7, 64), new T.MeshStandardMaterial({ color: 0x090b16, metalness: 0.0, roughness: 1.0 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.02; scene.add(floor);
    [1.3, 2.2, 3.1, 3.62].forEach(function (r, i) {
      var ring = new T.Mesh(new T.TorusGeometry(r, i === 3 ? 0.03 : 0.012, 8, 160), new T.MeshBasicMaterial({ color: p.gold, transparent: true, opacity: i === 3 ? 0.7 : 0.28 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.01; scene.add(ring);
    });
    var dais = new T.Mesh(new T.CylinderGeometry(0.85, 1.0, 0.16, 48), new T.MeshStandardMaterial({ color: 0x4a380c, metalness: 0.25, roughness: 0.7, flatShading: true }));
    dais.position.y = 0.06; scene.add(dais);
    var core = buildSignet(T, p.gold);
    core.scale.setScalar(0.62); core.position.y = 0.98; scene.add(core);
    core.traverse(function (o) { if (o.material && o.material.color) { o.material = o.material.clone(); o.material.emissive = new T.Color(p.gold); o.material.emissiveIntensity = 0.3; } });

    /* A saved task (omega-dimension-shift.js) names the member's element; the executors who share it answer for about two seconds: their coin
       brightens, swells and its ring flares. Which coins is read from each executor's own element in omega-agents.json, nothing invented.
       Reduced motion skips it. */
    var PULSE_MS = 1900, pulse = { el: '', until: 0 };
    var answering = [];   /* seat indices answering the current shift, rewritten every frame; read-only, published as scene.answering so a harness can test the cause, not the pixels */
    window.addEventListener('omega:dimension-shift', function (ev) {
      var d = ev && ev.detail; if (!d || typeof d.element !== 'string') return;
      pulse.el = d.element.toLowerCase(); pulse.until = Date.now() + PULSE_MS;
    });

    /* the twelve seats */
    var seats = [], links = [];   /* stays EMPTY until the roster has resolved: the host builds its real <a> list from the links present at wiring time */
    var pedMat = new T.MeshStandardMaterial({ color: 0x3a2c0a, metalness: 0.3, roughness: 0.65, flatShading: true });
    var roster = COUNCIL_FALLBACK.slice();
    function tintFor(a) { return elementColour(a.element, COUNCIL_ELEMENT_HEX[a.element] || '#c9a84c'); }

    for (var i = 0; i < N; i++) {
      var a = (i / N) * Math.PI * 2;
      var seat = new T.Group();
      seat.position.set(Math.cos(a) * RAD, 0, Math.sin(a) * RAD);
      scene.add(seat);

      var ped = new T.Mesh(new T.CylinderGeometry(0.2, 0.3, 0.55, 6), pedMat);
      ped.position.y = 0.28; seat.add(ped);

      var holder = new T.Group(); holder.position.y = 1.05; seat.add(holder);
      var faceMat = new T.MeshStandardMaterial({ color: 0x777777, metalness: 0.5, roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.6 });   /* self-lit by its own emblem so the scene's cyan fill cannot wash the element tint out */
      var rimMat = new T.MeshStandardMaterial({ color: p.gold, metalness: 0.9, roughness: 0.3 });
      var coin = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 0.07, 48), [rimMat, faceMat, faceMat]);
      coin.rotation.x = Math.PI / 2; holder.add(coin);

      var armil = new T.Mesh(new T.TorusGeometry(0.56, 0.014, 8, 72), new T.MeshStandardMaterial({ color: p.gold, emissive: p.gold, emissiveIntensity: 0.25, metalness: 0.9, roughness: 0.3 }));
      armil.rotation.x = 0.9; seat.add(armil); armil.position.y = 1.05;
      var armil2 = new T.Mesh(new T.TorusGeometry(0.5, 0.01, 8, 72), new T.MeshBasicMaterial({ color: p.cyan, transparent: true, opacity: 0.5 }));
      armil2.rotation.y = 1.1; seat.add(armil2); armil2.position.y = 1.05;

      var plateMat = new T.SpriteMaterial({ transparent: true, depthWrite: false });
      var plate = new T.Sprite(plateMat); plate.scale.set(0.95, 0.24, 1); plate.position.y = 1.72; seat.add(plate);

      /* the seat faces the dais */
      seat.rotation.y = -a - Math.PI / 2;
      seats.push({ seat: seat, holder: holder, coin: coin, faceMat: faceMat, rimMat: rimMat, armil: armil, armil2: armil2, plateMat: plateMat, phase: a });
    }

    /* (re)paint every seat from the roster: emblem, plate, tint, destination */
    function paint() {
      for (var k = 0; k < N; k++) {
        var ag = roster[k] || COUNCIL_FALLBACK[k], st = seats[k], tint = tintFor(ag), tintCss = councilCss(tint);
        if (st.faceMat.map) st.faceMat.map.dispose();
        st.faceMat.map = new T.CanvasTexture(councilEmblem(ag.sign, tintCss)); st.faceMat.emissiveMap = st.faceMat.map; st.faceMat.needsUpdate = true;
        st.armil2.material.color.setHex(tint);
        if (st.plateMat.map) st.plateMat.map.dispose();
        st.plateMat.map = new T.CanvasTexture(councilPlate(ag.name, tintCss)); st.plateMat.needsUpdate = true;
      }
    }
    paint();
    /* Every coin is a door to that executor's own page. The destination must be settled BEFORE the host wires navigation (it emits a real
       <a> per link once, from the links it sees), so the links are created only here, after the roster resolves or a 4 s wait gives up and
       the fallback roster (which sends every coin to /agents.html) is used. The host re-wires on `ready`. */
    function openDoors() {
      if (links.length) return;
      for (var k = 0; k < N; k++) {
        var ag = roster[k] || COUNCIL_FALLBACK[k];
        var ok = typeof ag.href === 'string' && /^\/[a-z0-9._#\/-]+$/i.test(ag.href);
        links.push({ object: seats[k].coin, href: ok ? ag.href : '/agents.html', label: ag.name });
      }
    }
    var ready = new Promise(function (resolve) {
      var done = false;
      function finish() { if (done) return; done = true; openDoors(); resolve(); }
      setTimeout(finish, 4000);
      fetch('/omega-agents.json').then(function (r) { return r.json(); }).then(function (j) {
        var list = j && (j.agents || j);
        if (Array.isArray(list) && list.length >= N) { roster = list.slice(0, N); paint(); }
      })['catch'](function () { /* the fallback roster is already painted */ }).then(finish);
    });

    return { scene: scene, camera: cam, links: links, ready: ready, answering: answering, update: function (t, px, py) {
      var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
      var tt = reduceMotion ? 0 : t;
      var lx = reduceMotion ? 0 : px, ly = reduceMotion ? 0 : py;
      var load = 0;                                           /* the fifth axis: live task activity, read exactly as the other scenes read it */
      if (window.OmegaSculptureDataViz && window.OmegaSculptureDataViz.getActiveTaskCount) load = Math.min(6, window.OmegaSculptureDataViz.getActiveTaskCount() || 0);
      var spin = 0.9 + load * 0.12;
      var left = pulse.until > Date.now() ? (pulse.until - Date.now()) / PULSE_MS : 0;   /* 1 -> 0 over the pulse */
      answering.length = 0;
      for (var k = 0; k < N; k++) {
        var s2 = seats[k];
        s2.holder.rotation.y = tt * spin + s2.phase;          /* the coin turns: both faces carry the emblem */
        s2.holder.position.y = 1.05 + Math.sin(tt * 1.1 + s2.phase * 2) * 0.05;
        s2.armil.rotation.z = tt * 0.7 + s2.phase;
        s2.armil2.rotation.x = tt * -0.55 + s2.phase;
        s2.faceMat.emissiveIntensity = 0.55 + load * 0.04 + 0.06 * Math.sin(tt * 1.6 + s2.phase);
        var ag2 = roster[k] || COUNCIL_FALLBACK[k];
        var answer = (!reduceMotion && left > 0 && String(ag2.element || '').toLowerCase() === pulse.el) ? left : 0;
        s2.armil.material.emissiveIntensity = 0.25 + 1.4 * answer;
        if (answer) answering.push(k);
        if (answer) { s2.faceMat.emissiveIntensity += 0.9 * answer; s2.holder.scale.setScalar(1 + 0.2 * answer); }
        else if (s2.holder.scale.x !== 1) s2.holder.scale.setScalar(1);
      }
      core.rotation.y = tt * 0.45;
      var ang = tt * 0.09 + lx * 0.55;
      var asp = Math.max(0.4, cam.aspect || 1);
      var r = Math.max(8.6, 4.1 / (0.364 * asp));              /* 0.364 = tan(half of the 40 degree field of view); 4.1 = chamber radius + coin + margin */
      cam.position.set(Math.sin(ang) * r, r * 0.4 - ly * 0.5, Math.cos(ang) * r);
      cam.lookAt(0, 0.6, 0);
      /* the plates always read upright to the viewer; the sprites already face the camera */
    }};
  };

  /* ── SOLAR SYSTEM LEDGER ─────────────────────────────────────────────
     Historical source DNA calls for a planetary/cosmic ledger. This scene
     realizes that idea through the existing single WebGL owner. It is a
     symbolic information architecture: it does not claim ownership,
     extraterrestrial infrastructure, astronomical authority, or a financial
     ledger. The Sun plus the eight canonical planets are deliberately
     readable rather than astronomically to-scale, because this is a product
     map, not a scientific simulator. Each body is a real navigable destination
     on the canonical cosmic-ledger page.
     Source-DNA planetary concept, realized through the canonical single
     WebGL owner. Symbolic information architecture only: no ownership,
     custody, extraterrestrial infrastructure, astronomical authority, or
     financial claims are implied.
     ───────────────────────────────────────────────────────────────────── */
  SCENES['solar-system'] = function (T, opt) {
    var p = palette();
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(42, 1, 0.1, 100);
    cam.position.set(0, 4.8, 8.4);
    rig(T, scene, p);
    starfield(T, scene, 360, 30, p.cyan);

    var system = new T.Group();
    system.rotation.x = -0.22;
    scene.add(system);

    var bodies = [
      {id:'sun',name:'SOLAR CORE',radius:0.52,color:p.solar,emissive:p.gold,orbit:0,href:'#sun',phase:0},
      {id:'mercury',name:'MERCURY',radius:0.11,color:0x9b9284,emissive:0x5b5147,orbit:1.15,href:'#mercury',phase:0.2},
      {id:'venus',name:'VENUS',radius:0.15,color:0xc99d68,emissive:0x6e5034,orbit:1.62,href:'#venus',phase:1.1},
      {id:'earth',name:'EARTH',radius:0.17,color:0x2c8baa,emissive:0x17465a,orbit:2.15,href:'#earth',phase:2.0},
      {id:'mars',name:'MARS LEDGER',radius:0.14,color:0xb64e39,emissive:0x5e2118,orbit:2.72,href:'#mars',phase:2.7},
      {id:'jupiter',name:'JUPITER',radius:0.31,color:0xd8b889,emissive:0x62452f,orbit:3.42,href:'#jupiter',phase:3.4},
      {id:'saturn',name:'SATURN',radius:0.27,color:0xc7b17f,emissive:0x68572f,orbit:4.20,href:'#saturn',phase:4.0},
      {id:'uranus',name:'URANUS',radius:0.21,color:0x79c8cf,emissive:0x315e63,orbit:5.05,href:'#uranus',phase:4.8},
      {id:'neptune',name:'NEPTUNE',radius:0.21,color:0x315fc1,emissive:0x172c67,orbit:5.88,href:'#neptune',phase:5.5}
    ];
    var links=[], nodes=[];
    var orbitRadii=[1.15,1.62,2.15,2.72,3.42,4.20,5.05,5.88];

    orbitRadii.forEach(function(r,i){
    [1.15,1.62,2.15,2.72,3.42,4.20,5.05,5.88].forEach(function(r,i){
      var torus=new T.Mesh(new T.TorusGeometry(r,0.009,8,160),
        new T.MeshBasicMaterial({color:i%2?p.gold:p.cyan,transparent:true,opacity:0.20}));
      torus.rotation.x=Math.PI/2;
      system.add(torus);
    });

    bodies.forEach(function(b,i){
      var mat=new T.MeshStandardMaterial({
        color:b.color, emissive:b.emissive, emissiveIntensity:b.id==='sun'?1.15:0.28,
        metalness:b.id==='sun'?0.25:0.72, roughness:b.id==='sun'?0.30:0.38
      });
      var mesh=new T.Mesh(new T.SphereGeometry(b.radius,24,16),mat);
      var holder=new T.Group();
      holder.rotation.y=b.phase;
      holder.add(mesh);
      if(b.id!=='sun'){
        mesh.position.x=b.orbit;
      }
      if(b.id!=='sun') mesh.position.x=b.orbit;
      if(b.id==='saturn'){
        var ring=new T.Mesh(new T.TorusGeometry(0.38,0.025,8,64),
          new T.MeshStandardMaterial({color:p.gold,emissive:p.gold,emissiveIntensity:0.18,metalness:0.9,roughness:0.3}));
        ring.rotation.x=Math.PI/2.6;
        mesh.add(ring);
      }
      system.add(holder);
      nodes.push({mesh:mesh,holder:holder,phase:b.phase,orbit:b.orbit,id:b.id});
      links.push({object:mesh,href:'/cosmic-ledger.html'+b.href,label:b.name});
    });

    var coreHalo=new T.Mesh(
      new T.SphereGeometry(0.72,24,16),
      new T.MeshBasicMaterial({color:p.gold,transparent:true,opacity:0.055,blending:T.AdditiveBlending,depthWrite:false})
    );
    system.add(coreHalo);

    return {
      scene:scene,camera:cam,links:links,
      update:function(t,px,py){
        var reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
        if(!reduced) system.rotation.y=t*0.055+px*0.35;
        for(var i=0;i<nodes.length;i++){
          var n=nodes[i];
          if(n.id==='sun'){
            n.mesh.rotation.y=reduced?0:t*0.12;
            n.mesh.material.emissiveIntensity=reduced?1.0:1.0+Math.sin(t*1.2)*0.18;
            continue;
          }
          if(!reduced) n.holder.rotation.y=n.phase+t*(0.035+0.010*i);
          n.mesh.rotation.y=reduced?0:t*(0.18+0.02*i);
          if(!n.mesh.userData.omegaHovered){
            var pulse=reduced?1:1+Math.sin(t*1.1+n.phase)*0.035;
            n.mesh.scale.setScalar(pulse);
          }
        }
        cam.position.y=4.8-py*0.8;
        cam.lookAt(0,0,0);
      }
    };
      nodes.push({mesh:mesh,holder:holder,phase:b.phase,id:b.id});
      links.push({object:mesh,href:'/cosmic-ledger.html'+b.href,label:b.name});
    });

    system.add(new T.Mesh(new T.SphereGeometry(0.72,24,16),
      new T.MeshBasicMaterial({color:p.gold,transparent:true,opacity:0.055,blending:T.AdditiveBlending,depthWrite:false})));

    return {scene:scene,camera:cam,links:links,update:function(t,px,py){
      var reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      if(!reduced) system.rotation.y=t*0.055+px*0.35;
      for(var i=0;i<nodes.length;i++){
        var n=nodes[i];
        if(n.id==='sun'){
          n.mesh.rotation.y=reduced?0:t*0.12;
          n.mesh.material.emissiveIntensity=reduced?1.0:1.0+Math.sin(t*1.2)*0.18;
          continue;
        }
        if(!reduced) n.holder.rotation.y=n.phase+t*(0.035+0.010*i);
        n.mesh.rotation.y=reduced?0:t*(0.18+0.02*i);
        if(!n.mesh.userData.omegaHovered){
          n.mesh.scale.setScalar(reduced?1:1+Math.sin(t*1.1+n.phase)*0.035);
        }
      }
      cam.position.y=4.8-py*0.8;
      cam.lookAt(0,0,0);
    }};
  };

  /* ── ELEMENTS ─────────────────────────────────────────────────────────
     The nine, arranged as the canon groups them rather than as a flat ring:
     PHYSICAL (5) on the outer orbit, METAPHYSICAL (3) on a smaller, higher
     one, TRANSCENDENT (1) alone at the apex. The tiers ARE the composition --
     a member can see the shape of the system before reading a single word. */
  SCENES.elements = function (T, opt) {
    var p = palette();
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(44, 1, 0.1, 100);
    cam.position.set(0, 1.7, 5.7);
    rig(T, scene, p);
    starfield(T, scene, 240, 20, p.cyan);

    var grp = new T.Group();
    scene.add(grp);

    var RING = { PHYSICAL: { r: 2.65, y: -0.55 },
                 METAPHYSICAL: { r: 1.45, y: 0.65 },
                 TRANSCENDENT: { r: 0.0,  y: 1.85 } };
    var FB_HEX = ['#FF6B35','#00E5FF','#E0E0E0','#E2C86D','#FFD54F',
                  '#CE93D8','#00E5FF','#334466','#E2C86D'];

    var nodes = [], links = [], linePos = [];
    var byTier = { PHYSICAL: 0, METAPHYSICAL: 0, TRANSCENDENT: 0 };
    var count  = { PHYSICAL: 5, METAPHYSICAL: 3, TRANSCENDENT: 1 };

    ELEMENT_FALLBACK.forEach(function (el, i) {
      var ring = RING[el.tier] || RING.PHYSICAL;
      var idx = byTier[el.tier]++, total = count[el.tier] || 1;
      var a = (idx / total) * Math.PI * 2;
      var x = Math.cos(a) * ring.r, z = Math.sin(a) * ring.r, y = ring.y;
      var col = elementColour(el.key, FB_HEX[i]);

      var m = new T.Mesh(
        new T.IcosahedronGeometry(el.tier === 'TRANSCENDENT' ? 0.42 : 0.24, 0),
        new T.MeshStandardMaterial({ color: col, emissive: col,
          emissiveIntensity: el.tier === 'TRANSCENDENT' ? 0.75 : 0.45,
          metalness: 0.88, roughness: 0.24 }));
      m.position.set(x, y, z);
      grp.add(m);
      nodes.push({ mesh: m, phase: a + i, tier: el.tier });
      links.push({ object: m, href: '/elements.html', label: el.name });
      /* a hairline from every element to the apex: the ninth is what the
         other eight resolve into, and the geometry should say so */
      if (el.tier !== 'TRANSCENDENT') {
        linePos.push(x, y, z, 0, RING.TRANSCENDENT.y, 0);
      }
    });

    var lg = new T.BufferGeometry();
    lg.setAttribute('position', new T.BufferAttribute(new Float32Array(linePos), 3));
    grp.add(new T.LineSegments(lg, new T.LineBasicMaterial({
      color: p.gold, transparent: true, opacity: 0.18 })));

    [RING.PHYSICAL, RING.METAPHYSICAL].forEach(function (r) {
      var band = new T.Mesh(new T.TorusGeometry(r.r, 0.005, 8, 180),
        new T.MeshBasicMaterial({ color: p.gold, transparent: true, opacity: 0.28 }));
      band.rotation.x = Math.PI / 2; band.position.y = r.y;
      grp.add(band);
    });

    canonElements(function (list) {
      for (var i = 0; i < links.length && i < list.length; i++) links[i].label = list[i].name;
    });

    return { scene: scene, camera: cam, links: links, update: function (t, px, py) {
      var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reduceMotion) grp.rotation.y = t * 0.16 + px * 0.5;
      var masteries = {};
      if (window.OmegaSculptureDataViz && window.OmegaSculptureDataViz.getAllElementMasteries) {
        masteries = window.OmegaSculptureDataViz.getAllElementMasteries();
      }
      if (opt && opt.masteryScores && Array.isArray(opt.masteryScores)) {
        for (var j = 0; j < opt.masteryScores.length && j < nodes.length; j++) {
          var el = ELEMENT_FALLBACK[j];
          if (el && el.key) masteries[el.key] = opt.masteryScores[j];
        }
      }
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var el = ELEMENT_FALLBACK[i];
        var mastery = (el && masteries[el.key]) ? masteries[el.key] : 0;
        if (!reduceMotion) {
          n.mesh.rotation.y = t * 0.6 + n.phase;
          n.mesh.rotation.x = t * 0.35;
        }
        if (!n.mesh.userData.omegaHovered) {
          var base = 1 + (reduceMotion ? 0 : Math.sin(t * 1.3 + n.phase) * 0.10);
          n.mesh.scale.setScalar(base + mastery * 0.18);
        }
      }
      cam.position.y = 1.7 - py * 0.7;
      cam.lookAt(0, 0.5, 0);
    }};
  };

  /* ── CHARACTER ─────────────────────────────────────────────────────
     The member's own character as a living object: the sigil made 3-D.
     It draws ONLY what the page hands it, read from the mount's attributes
     EVERY FRAME (the other data-binding attributes are read once at mount
     and, from the scene's side, never arrive; this one cannot go stale):

       data-sculpt-gates="N"            gates the member has really passed, 0-12.
                                        Absent or invalid = unknown, drawn dim.
       data-sculpt-element="Fire"       the element key of OmegaRealm.palette (Fire, Water,
                                        Wind, Metal, Sand...): the core's colour.
       data-sculpt-mana="a,b,c,d,e"     FOCUS,LEARNING,CREATIVE,COLLABORATION,
                                        EXECUTION, each 0-1. A "-" or an empty
                                        slot = no recorded source: drawn as a
                                        hollow ghost, never as a small value.

     Structure it always shows (and claims nothing by): the core, a ring of
     twelve gate nodes, five orbiting satellites. What it shows from data:
     how many gate nodes are lit, how large each satellite is, how bright the
     core burns (the mean of the sourced mana components, with a floor so the
     mark is never invisible). No attribute, no claim: everything neutral. */
  SCENES.character = function (T, opt) {
    var p = palette();
    var accent = new T.Color(opt.accent || p.gold);
    var dim = new T.Color(p.void_ || 0x08080f).lerp(new T.Color(p.cyan), 0.18);
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(40, 1, 0.1, 100);
    cam.position.set(0, 0.35, 5.2);
    rig(T, scene, p);
    starfield(T, scene, 200, 16, p.cyan);

    var grp = new T.Group();
    scene.add(grp);

    var core = new T.Mesh(
      new T.IcosahedronGeometry(0.52, 1),
      new T.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.3,
        metalness: 0.9, roughness: 0.22 }));
    grp.add(core);

    var halo = new T.Mesh(
      new T.RingGeometry(0.75, 1.15, 72),
      new T.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.10,
        side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }));
    halo.position.z = -0.4;
    grp.add(halo);

    /* ring of the twelve gates */
    var N = 12, R = 1.65, gates = [];
    for (var i = 0; i < N; i++) {
      /* gate 1 at the top, then clockwise (screen y points up in this scene) */
      var a = Math.PI / 2 - (i / N) * Math.PI * 2;
      var node = new T.Mesh(
        new T.OctahedronGeometry(0.11, 0),
        new T.MeshStandardMaterial({ color: dim, emissive: dim, emissiveIntensity: 0.1,
          metalness: 0.8, roughness: 0.4 }));
      node.position.set(Math.cos(a) * R, Math.sin(a) * R, 0);
      grp.add(node);
      gates.push({ mesh: node, lit: 0 });
    }
    var band = new T.Mesh(new T.TorusGeometry(R, 0.006, 8, 160),
      new T.MeshBasicMaterial({ color: p.gold, transparent: true, opacity: 0.22 }));
    grp.add(band);

    /* five satellites, one per mana component */
    var sats = [];
    for (var k = 0; k < 5; k++) {
      var holder = new T.Group();
      holder.rotation.x = 0.35 + k * 0.28;
      holder.rotation.z = k * 1.13;
      var body = new T.Mesh(
        new T.OctahedronGeometry(1, 0),
        new T.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.55,
          metalness: 0.85, roughness: 0.25 }));
      var ghost = new T.Mesh(
        new T.OctahedronGeometry(1, 0),
        new T.MeshBasicMaterial({ color: p.cyan, wireframe: true, transparent: true, opacity: 0.28 }));
      body.position.x = ghost.position.x = 0.98;
      holder.add(body); holder.add(ghost);
      grp.add(holder);
      sats.push({ holder: holder, body: body, ghost: ghost, size: 0.1, speed: 0.35 + k * 0.11 });
    }

    var glow = 0.3, lastKey = null;
    /* Element colour, resolved from the canon's own palette (OmegaRealm.palette),
       read live so a page can set it after its data arrives. No copy of the
       nine colours lives here: an unknown or absent key keeps the mount's accent. */
    function applyElement() {
      var key = (opt.el.getAttribute('data-sculpt-element') || '').trim();
      if (key === lastKey) return;
      lastKey = key;
      if (!key) return;
      accent.set(elementColour(key, '#C9A84C'));
      core.material.color.copy(accent); core.material.emissive.copy(accent);
      halo.material.color.copy(accent);
      for (var q = 0; q < sats.length; q++) {
        sats[q].body.material.color.copy(accent); sats[q].body.material.emissive.copy(accent);
      }
    }
    function readGates() {
      var v = parseInt(opt.el.getAttribute('data-sculpt-gates'), 10);
      return (isFinite(v) && v >= 0 && v <= N) ? v : -1;
    }
    function readMana() {
      var raw = (opt.el.getAttribute('data-sculpt-mana') || '').split(',');
      var out = [];
      for (var j = 0; j < 5; j++) {
        var s = (raw[j] || '').trim();
        var f = s === '' || s === '-' ? NaN : parseFloat(s);
        out.push(isFinite(f) ? Math.max(0, Math.min(1, f)) : null);
      }
      return out;
    }

    return { scene: scene, camera: cam, links: [], update: function (t, px, py) {
      var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
      applyElement();
      var passed = readGates();
      var mana = readMana();
      var known = mana.filter(function (v) { return v !== null; });
      var target = known.length ? 0.3 + 0.7 * (known.reduce(function (a, b) { return a + b; }, 0) / known.length) : 0.3;
      glow += (target - glow) * 0.06;
      core.material.emissiveIntensity = glow + (reduceMotion ? 0 : Math.sin(t * 1.6) * 0.06);
      core.scale.setScalar(1 + glow * 0.12);
      halo.material.opacity = 0.06 + glow * 0.12;
      if (!reduceMotion) { core.rotation.y = t * 0.5; core.rotation.x = t * 0.22; grp.rotation.y = px * 0.45; }

      for (var i = 0; i < gates.length; i++) {
        var on = passed >= 0 && i < passed;
        var g = gates[i];
        g.lit += ((on ? 1 : 0) - g.lit) * 0.08;
        g.mesh.material.color.copy(dim).lerp(accent, g.lit);
        g.mesh.material.emissive.copy(dim).lerp(accent, g.lit);
        g.mesh.material.emissiveIntensity = 0.1 + g.lit * 0.9;
        g.mesh.scale.setScalar(0.8 + g.lit * 0.5 + (on && !reduceMotion ? Math.sin(t * 2 + i) * 0.05 : 0));
        if (!reduceMotion) g.mesh.rotation.y = t * 0.6 + i;
      }
      for (var k = 0; k < sats.length; k++) {
        var s = sats[k], v = mana[k];
        var want = v === null ? 0.07 : 0.07 + v * 0.17;
        s.size += (want - s.size) * 0.08;
        s.body.scale.setScalar(s.size);
        s.ghost.scale.setScalar(0.1);
        s.body.visible = v !== null;
        s.ghost.visible = v === null;
        if (!reduceMotion) s.holder.rotation.y = t * s.speed + k;
      }
      cam.position.y = 0.35 - py * 0.5;
      cam.lookAt(0, 0, 0);
    }};
  };

  /* ── ASCENSION ────────────────────────────────────────────────────────
     The twelve tiers as a tower you climb, not a list you scroll. Each ring
     is one tier, widest at Initiate and tightest at Ascendant, so the climb
     reads as a narrowing.

     IT CLAIMS NOTHING ABOUT THE MEMBER. The concept art draws a filled
     progress tower; the cinematic-system skill is explicit that ascension
     progress must be tied to real data and never invented, and this module
     has no access to a member's tier. So the tower renders the STRUCTURE --
     all twelve, equally lit -- rather than a progress level it cannot
     support. FIXES_LOG 139's lesson: the art is the brief, the data is the
     fact. Wiring a real tier is a follow-up, not a guess. */
  SCENES.ascension = function (T, opt) {
    var p = palette();
    var N = 12, STEP = 0.46;
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(42, 1, 0.1, 100);
    cam.position.set(0, 0.5, 8.6);
    rig(T, scene, p);
    starfield(T, scene, 260, 22, p.cyan);

    var tower = new T.Group();
    scene.add(tower);

    var rings = [], links = [];
    var gold = new T.Color(p.gold), bright = new T.Color(p.bright);
    for (var i = 0; i < N; i++) {
      var k = i / (N - 1);
      var rad = 1.55 - k * 0.95;                 /* narrows as it rises */
      var col = gold.clone().lerp(bright, k);
      var ring = new T.Mesh(
        new T.TorusGeometry(rad, 0.028, 10, 80),
        new T.MeshStandardMaterial({ color: col, emissive: col,
          emissiveIntensity: 0.22 + k * 0.45, metalness: 0.94, roughness: 0.22 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -((N - 1) * STEP) / 2 + i * STEP;
      tower.add(ring);
      rings.push({ mesh: ring, i: i });
      links.push({ object: ring, href: '/ascension.html', label: TIER_FALLBACK[i] });
    }

    var apex = new T.Mesh(
      new T.OctahedronGeometry(0.30, 0),
      new T.MeshStandardMaterial({ color: p.bright, emissive: p.bright,
        emissiveIntensity: 0.95, metalness: 1, roughness: 0.06 }));
    apex.position.y = -((N - 1) * STEP) / 2 + N * STEP + 0.12;
    scene.add(apex);

    var spine = new T.Mesh(
      new T.CylinderGeometry(0.012, 0.012, (N - 1) * STEP + 0.9, 8),
      new T.MeshBasicMaterial({ color: p.cyan, transparent: true, opacity: 0.30 }));
    spine.position.y = apex.position.y - ((N - 1) * STEP + 0.9) / 2 + 0.12;
    scene.add(spine);

    canonTiers(function (names) {
      for (var i = 0; i < links.length && i < names.length; i++) links[i].label = names[i];
    });

    return { scene: scene, camera: cam, links: links, update: function (t, px, py) {
      var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
      var tierProgress = 0;
      if (window.OmegaSculptureDataViz && window.OmegaSculptureDataViz.getTierProgress) {
        tierProgress = window.OmegaSculptureDataViz.getTierProgress() / 100;
      }
      if (opt && opt.tierProgress !== undefined) tierProgress = opt.tierProgress;
      if (!reduceMotion) {
        tower.rotation.y = (tierProgress * Math.PI * 2) + t * 0.22 + px * 0.55;
      } else {
        tower.rotation.y = tierProgress * Math.PI * 2;
      }
      for (var i = 0; i < rings.length; i++) {
        var r = rings[i];
        /* a slow rise of light up the tower -- a climb, expressed as motion */
        var wave = reduceMotion ? 0 : Math.sin(t * 0.9 - r.i * 0.42);
        var ringProgress = tierProgress * N;
        r.mesh.material.emissiveIntensity = 0.22 + (r.i / (N - 1)) * 0.45 + wave * 0.16 + (ringProgress > r.i ? 0.18 : 0);
        if (opt && opt.tierColor && /^#[0-9a-f]{6}$/i.test(opt.tierColor)) {
          var tierCol = new T.Color(opt.tierColor);
          r.mesh.material.color.copy(tierCol);
          r.mesh.material.emissive.copy(tierCol);
        }
        if (!r.mesh.userData.omegaHovered) r.mesh.scale.setScalar(1 + wave * 0.018 + (ringProgress > r.i ? 0.08 : 0));
      }
      if (!reduceMotion) {
        apex.rotation.y = t * 1.0 + (tierProgress * 3.14);
        apex.rotation.x = t * 0.6;
        apex.material.emissiveIntensity = tierProgress > 0.98 ? 1.0 : (0.85 + Math.sin(t * 2.2) * 0.28);
      } else {
        apex.rotation.y = tierProgress * 3.14;
        apex.material.emissiveIntensity = tierProgress > 0.98 ? 1.0 : 0.85;
      }
      cam.position.y = 0.5 - py * 0.9;
      cam.lookAt(0, 0.45, 0);
    }};
  };

  /* ── CHRONOS ────────────────────────────────────────────────────────
     The Chronos Omega Tree. Drawn from the owner's blueprint board (assets/concept/board-01.jpg): a golden twin
     helix grown as a tree around an Omega axis, nine stages up the trunk, the twelve houses in a crown. The board
     is the brief, not the texture: nothing here loads the picture, every shape is built in code.

     THE FIVE DIMENSIONS ARE THE CANON'S, NOT A STYLING WORD. omega-canon.json `nine_fold` says every nine-fold
     system expands to a 9x9x9x9x9 lattice of 59,049 nodes. A screen has two, so the other three are carried:
       x y z  space      the three lattice axes a,b,c place a node in the cube
       d      rotation   the fourth coordinate turns the cube about the trunk, one ninth of a turn per step
       e      scale      the fifth coordinate is a shell: nine nested sizes, gold inside to cyan outside
     Time is not one of the five. It is the motion: the nine stages pulse as a wave up the trunk.

     WHAT IS SAMPLED, SAID PLAINLY: drawing all 59,049 points would cost the page and show nothing more, so every
     LATTICE_STRIDE-th node is drawn (2,953 of 59,049). The count is published as scene.count so a harness can check it.

     NOTHING IS INVENTED ABOUT THE MEMBER. A stage is lit only from a measured tier progress (OmegaSculptureDataViz or
     opt.tierProgress); with none, no marker is drawn. A sign is highlighted only if the mount names one with
     data-sculpt-sign; otherwise all twelve houses read alike. */
  var LATTICE_STRIDE = 20;
  var SIGN_FALLBACK = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
    'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];

  SCENES.chronos = function (T, opt) {
    var p = palette();
    var STAGES = 9, TURNS = 3.2, H = 6.0;
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(42, 1, 0.1, 100);
    cam.position.set(0, 1.9, 12.6);
    rig(T, scene, p);
    starfield(T, scene, 320, 28, p.cyan);

    var tree = new T.Group();
    scene.add(tree);

    /* root flare, narrow waist, spreading crown */
    function radius(k) { return 0.38 + 1.0 * Math.pow(1 - k, 3) + 0.85 * Math.pow(k, 3); }
    function helixPoint(k, phase) {
      var a = phase + k * TURNS * Math.PI * 2, r = radius(k);
      return new T.Vector3(Math.cos(a) * r, (k - 0.5) * H, Math.sin(a) * r);
    }
    function strand(phase, colour) {
      var pts = [];
      for (var i = 0; i <= 160; i++) pts.push(helixPoint(i / 160, phase));
      var mesh = new T.Mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(pts), 360, 0.034, 8, false),
        new T.MeshStandardMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.4,
          metalness: 0.94, roughness: 0.24 }));
      tree.add(mesh);
      return mesh;
    }
    var gold = strand(0, p.gold), cyan = strand(Math.PI, p.cyan);

    /* nine stages: a rung across the helix and a node on the axis */
    var stages = [], links = [];
    for (var s = 0; s < STAGES; s++) {
      var k = (s + 0.5) / STAGES;
      var a = helixPoint(k, 0), b = helixPoint(k, Math.PI);
      var rung = new T.Line(new T.BufferGeometry().setFromPoints([a, b]),
        new T.LineBasicMaterial({ color: p.solar, transparent: true, opacity: 0.35 }));
      tree.add(rung);
      var node = new T.Mesh(new T.OctahedronGeometry(0.16, 0),
        new T.MeshStandardMaterial({ color: p.bright, emissive: p.bright, emissiveIntensity: 0.4,
          metalness: 1, roughness: 0.1 }));
      node.position.set(0, (k - 0.5) * H, 0);
      tree.add(node);
      stages.push({ node: node, rung: rung, s: s });
      links.push({ object: node, href: '/ascension.html', label: 'Stage ' + (s + 1) + ' of 9' });
    }

    /* the twelve houses, as a crown ring above the trunk */
    var houses = [];
    var crown = new T.Group();
    crown.position.y = H / 2 + 0.85;
    tree.add(crown);
    for (var h = 0; h < 12; h++) {
      var ang = (h / 12) * Math.PI * 2;
      var med = new T.Group();
      med.position.set(Math.cos(ang) * 1.9, 0, Math.sin(ang) * 1.9);
      var ringM = new T.Mesh(new T.TorusGeometry(0.2, 0.022, 8, 40),
        new T.MeshStandardMaterial({ color: p.gold, emissive: p.gold, emissiveIntensity: 0.35,
          metalness: 0.95, roughness: 0.2 }));
      var gem = new T.Mesh(new T.OctahedronGeometry(0.085, 0),
        new T.MeshStandardMaterial({ color: p.cyan, emissive: p.cyan, emissiveIntensity: 0.6,
          metalness: 0.8, roughness: 0.2 }));
      med.add(ringM); med.add(gem);
      crown.add(med);
      houses.push({ g: med, ring: ringM, gem: gem, h: h, name: SIGN_FALLBACK[h] });
      links.push({ object: ringM, href: '/houses.html', label: SIGN_FALLBACK[h] });
    }
    try {
      var C = window.OmegaCanon;
      if (C && typeof C.onReady === 'function') C.onReady(function (api) {
        var t = api && api.tracks;
        if (!t || !t.length) return;
        for (var i = 0; i < houses.length && i < t.length; i++) {
          if (t[i].sign) { houses[i].name = t[i].sign; links[STAGES + i].label = t[i].sign; }
        }
      });
    } catch (e) { /* the fallback names stand */ }

    /* the 9^5 lattice, sampled and projected (see the header for the mapping) */
    var pos = [], col = [], total = 0, drawn = 0;
    var cIn = new T.Color(p.gold), cOut = new T.Color(p.cyan), tmp = new T.Color();
    for (var A = 0; A < 9; A++) for (var B = 0; B < 9; B++) for (var Cc = 0; Cc < 9; Cc++)
      for (var D = 0; D < 9; D++) for (var E = 0; E < 9; E++) {
        if ((total++) % LATTICE_STRIDE !== 0) continue;
        var u = (A - 4) / 4, v = (B - 4) / 4, w = (Cc - 4) / 4;
        var th = (D / 9) * Math.PI * 2, sc = 1.15 + E * 0.22;
        var x = (u * Math.cos(th) + w * Math.sin(th)) * sc;
        var z = (-u * Math.sin(th) + w * Math.cos(th)) * sc;
        pos.push(x, v * sc * 1.15, z);
        tmp.copy(cIn).lerp(cOut, E / 8);
        col.push(tmp.r, tmp.g, tmp.b);
        drawn++;
      }
    var lg = new T.BufferGeometry();
    lg.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
    lg.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3));
    var lattice = new T.Points(lg, new T.PointsMaterial({ size: 0.028, vertexColors: true,
      transparent: true, opacity: 0.5, depthWrite: false }));
    scene.add(lattice);

    var wq = new T.Quaternion();
    var marker = new T.Mesh(new T.OctahedronGeometry(0.3, 0),
      new T.MeshBasicMaterial({ color: p.bright, transparent: true, opacity: 0.9, wireframe: true }));
    marker.visible = false;
    tree.add(marker);

    return { scene: scene, camera: cam, links: links, count: drawn, update: function (t, px, py) {
      var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      var prog = 0;
      if (window.OmegaSculptureDataViz && window.OmegaSculptureDataViz.getTierProgress) {
        prog = (window.OmegaSculptureDataViz.getTierProgress() || 0) / 100;
      }
      if (opt && opt.tierProgress !== undefined) prog = opt.tierProgress;
      prog = Math.max(0, Math.min(1, +prog || 0));
      var reached = Math.ceil(prog * STAGES);
      tree.rotation.y = calm ? 0.4 : t * 0.16 + px * 0.5;
      lattice.rotation.y = calm ? 0 : -t * 0.04;
      crown.rotation.y = calm ? 0 : t * 0.1;
      for (var i = 0; i < stages.length; i++) {
        var wave = calm ? 0 : Math.sin(t * 1.1 - i * 0.7);
        var lit = i < reached ? 0.35 : 0;
        stages[i].node.material.emissiveIntensity = 0.4 + lit + wave * 0.18;
        stages[i].node.rotation.y = calm ? 0 : t * 0.8 + i;
        stages[i].rung.material.opacity = 0.3 + lit * 0.6 + (wave > 0 ? wave * 0.15 : 0);
      }
      /* The medallions keep their place in the crown but turn their faces to the viewer: a flat ring seen edge-on
         is a sliver, and twelve slivers do not read as twelve houses. */
      scene.updateMatrixWorld(true);
      /* read every frame: omega-character-card.js sets the attribute after the member's profile loads, which is after this scene starts */
      var mine = ((opt && opt.el && opt.el.getAttribute('data-sculpt-sign')) || '').trim().toLowerCase();
      for (var j = 0; j < houses.length; j++) {
        houses[j].g.getWorldQuaternion(wq).invert();
        houses[j].ring.quaternion.copy(wq).multiply(cam.quaternion);
        var me = mine && houses[j].name.toLowerCase() === mine;
        houses[j].ring.scale.setScalar(me ? 1.5 : 1);
        houses[j].ring.material.emissiveIntensity = me ? 1.0 : 0.35;
        houses[j].gem.rotation.y = calm ? 0 : t * 1.2 + j;
      }
      marker.visible = reached > 0;
      if (reached > 0) {
        marker.position.set(0, ((reached - 0.5) / STAGES - 0.5) * H, 0);
        marker.rotation.y = calm ? 0 : t * 1.4;
      }
      cam.position.y = 1.9 - py * 0.8;
      cam.lookAt(0, -0.05, 0);
    }};
  };

  /* ── AGENTS ───────────────────────────────────────────────────────────
     The twelve executors in orbit around the core. Twelve is not a styling
     choice: omega-agents.json defines exactly twelve personas (CLAUDE.md 6),
     and omega-constellation.js already lays the same set out in 2-D. This is
     that diagram with a third axis and a clock. */
  SCENES.agents = function (T, opt) {
    var p = palette();
    var N = 12;
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(42, 1, 0.1, 100);
    cam.position.set(0, 2.45, 5.35);
    rig(T, scene, p);
    starfield(T, scene, 260, 20, p.cyan);

    var core = new T.Group();
    core.add(buildSignet(T, p.solar));
    core.scale.setScalar(0.78);
    scene.add(core);

    var ring = new T.Group();
    scene.add(ring);

    var nodes = [], RAD = 2.5;
    var nodeGeo = new T.OctahedronGeometry(0.205, 0);
    var linePos = [];
    for (var i = 0; i < N; i++) {
      var a = (i / N) * Math.PI * 2;
      var x = Math.cos(a) * RAD, z = Math.sin(a) * RAD;
      var y = Math.sin(a * 3) * 0.20;
      var m = new T.Mesh(nodeGeo, new T.MeshStandardMaterial({
        color: i % 3 === 0 ? p.cyan : p.gold,
        emissive: i % 3 === 0 ? p.cyan : p.gold,
        emissiveIntensity: 0.42, metalness: 0.85, roughness: 0.3
      }));
      m.position.set(x, y, z);
      ring.add(m);
      nodes.push({ mesh: m, phase: a });
      linePos.push(0, 0, 0, x, y, z);
    }
    var lg = new T.BufferGeometry();
    lg.setAttribute('position', new T.BufferAttribute(new Float32Array(linePos), 3));
    ring.add(new T.LineSegments(lg, new T.LineBasicMaterial({
      color: p.gold, transparent: true, opacity: 0.22 })));

    var band = new T.Mesh(
      new T.TorusGeometry(RAD, 0.006, 8, 200),
      new T.MeshBasicMaterial({ color: p.gold, transparent: true, opacity: 0.34 }));
    band.rotation.x = Math.PI / 2;
    ring.add(band);

    /* Each node is a real door. The destination is /agents.html for all
       twelve -- the same href omega-constellation.js:209 uses for the same
       roster. agents.html carries no per-agent anchor (only #app and
       #agent-greeting), so a deep link like #Sentinel would be a destination
       this platform does not have. */
    var links = nodes.map(function (n, i) {
      return { object: n.mesh, href: '/agents.html', label: AGENT_FALLBACK[i] };
    });
    canonAgents(function (names) {
      for (var i = 0; i < links.length && i < names.length; i++) links[i].label = names[i];
    });

    return { scene: scene, camera: cam, links: links, update: function (t, px, py) {
      var taskPulse = 0;
      if (window.OmegaSculptureDataViz && window.OmegaSculptureDataViz.getActiveTaskCount) {
        taskPulse = window.OmegaSculptureDataViz.getActiveTaskCount();
      }
      ring.rotation.y = t * 0.20 + px * 0.5;
      core.rotation.y = Math.sin(t * 0.42) * 0.62 + taskPulse * 0.18;
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        n.mesh.rotation.x = t * 0.8 + n.phase;
        n.mesh.rotation.y = t * 0.6;
        /* Skip the pulse on a hovered node: setHover owns its scale while the
           pointer is on it, and two writers on one property is a flicker, not
           an effect. The flag lives on the mesh because the update closure
           cannot see the mount. */
        if (!n.mesh.userData.omegaHovered) {
          var pulseAmp = 0.16 + taskPulse * 0.12;
          n.mesh.scale.setScalar(1 + Math.sin(t * 1.6 + n.phase * 2) * pulseAmp);
        }
        var emAmp = 0.20 + taskPulse * 0.15;
        n.mesh.material.emissiveIntensity = 0.34 + Math.sin(t * 1.6 + n.phase * 2) * emAmp;
      }
      cam.position.y = 2.45 - py * 0.8;
      cam.lookAt(0, 0, 0);
    }};
  };

  /* ── WORLD ────────────────────────────────────────────────────────────
     Eighteen real platform destinations in three orbital layers. The module
     registry is owned by omega-world-engine.js; this scene reads it rather
     than maintaining a second list. The HTML directory remains the readable
     and accessible route surface when WebGL is unavailable or motion is reduced. */
  /* ── GENESIS PLANET ──────────────────────────────────────────────────
     A navigable planetary model of the platform: the 18 governed realms
     become illuminated waypoints on one rotating world. Nine latitude
     bands and twelve meridians carry the 9x9x9 / twelve-gate visual canon.
     It is a symbolic interface, not a geographic or physical-world claim.
     One shared renderer, no external textures, no generated member data. */
  SCENES.genesis = function (T, opt) {
    var p = palette();
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(42, 1, 0.1, 100);
    cam.position.set(0, 2.4, 12.8);
    rig(T, scene, p);
    starfield(T, scene, 420, 32, p.cyan);

    var planet = new T.Group();
    scene.add(planet);
    var globe = new T.Mesh(new T.SphereGeometry(2.28, 64, 48),
      new T.MeshStandardMaterial({ color: p.void_, metalness: 0.58, roughness: 0.42,
        emissive: p.gold, emissiveIntensity: 0.035 }));
    planet.add(globe);
    var wire = new T.Mesh(new T.SphereGeometry(2.305, 36, 24),
      new T.MeshBasicMaterial({ color: p.cyan, wireframe: true,
        transparent: true, opacity: 0.075, depthWrite: false }));
    planet.add(wire);
    var atmosphere = new T.Mesh(new T.SphereGeometry(2.43, 48, 32),
      new T.MeshBasicMaterial({ color: p.cyan, transparent: true,
        opacity: 0.055, side: T.BackSide, depthWrite: false }));
    planet.add(atmosphere);

    var latitude = [];
    for (var lat = -4; lat <= 4; lat++) {
      var angle = lat * Math.PI / 10;
      var radius = 2.32 * Math.cos(angle);
      var band = new T.Mesh(new T.TorusGeometry(Math.max(0.08, radius), 0.009, 5, 128),
        new T.MeshBasicMaterial({ color: lat === 0 ? p.bright : p.gold,
          transparent: true, opacity: lat === 0 ? 0.42 : 0.20, depthWrite: false }));
      band.rotation.x = Math.PI / 2;
      band.position.y = 2.32 * Math.sin(angle);
      planet.add(band);
      latitude.push(band);
    }

    var meridians = [];
    for (var mer = 0; mer < 12; mer++) {
      var longitude = new T.Mesh(new T.TorusGeometry(2.32, 0.008, 5, 128),
        new T.MeshBasicMaterial({ color: mer % 3 === 0 ? p.cyan : p.gold,
          transparent: true, opacity: mer % 3 === 0 ? 0.24 : 0.12, depthWrite: false }));
      longitude.rotation.y = mer * Math.PI / 12;
      planet.add(longitude);
      meridians.push(longitude);
    }

    var axis = new T.Mesh(new T.TorusGeometry(2.72, 0.014, 6, 160),
      new T.MeshBasicMaterial({ color: p.bright, transparent: true,
        opacity: 0.32, depthWrite: false }));
    axis.rotation.x = Math.PI / 2.45;
    planet.add(axis);

    var core = new T.Group();
    core.add(buildSignet(T, p.bright));
    core.scale.setScalar(0.31);
    scene.add(core);

    var modules = window.OmegaWorldEngine && Array.isArray(window.OmegaWorldEngine.modules)
      ? window.OmegaWorldEngine.modules.slice(0, 18) : [];
    var links = [], nodes = [];
    var nodeGeo = new T.IcosahedronGeometry(0.105, 1);
    var ringGeo = new T.TorusGeometry(0.17, 0.012, 5, 36);
    var count = modules.length;

    modules.forEach(function (mod, i) {
      var y = 1 - (2 * (i + 0.5) / Math.max(1, count));
      var r = Math.sqrt(Math.max(0, 1 - y * y));
      var phi = i * Math.PI * (3 - Math.sqrt(5));
      var normal = new T.Vector3(Math.cos(phi) * r, y, Math.sin(phi) * r);
      var colour = /^#[0-9a-f]{6}$/i.test(mod.accent || '')
        ? parseInt(mod.accent.slice(1), 16) : p.gold;
      var group = new T.Group();
      group.position.copy(normal.clone().multiplyScalar(2.34));
      group.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), normal);
      var node = new T.Mesh(nodeGeo, new T.MeshStandardMaterial({
        color: colour, emissive: colour, emissiveIntensity: 0.7,
        metalness: 0.86, roughness: 0.2
      }));
      var ring = new T.Mesh(ringGeo, new T.MeshBasicMaterial({
        color: colour, transparent: true, opacity: 0.8, depthWrite: false
      }));
      group.add(node);
      group.add(ring);
      planet.add(group);
      nodes.push({ group: group, node: node, ring: ring, phase: phi, mod: mod, routeState: null });
      if (mod.href) links.push({ object: group, href: mod.href, label: mod.name || mod.id });
    });

    return {
      scene: scene,
      camera: cam,
      links: links,
      count: count,
      update: function (t, px, py) {
        var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!reduced) {
          planet.rotation.y = t * 0.075 + px * 0.16;
          planet.rotation.x = py * 0.055 + Math.sin(t * 0.12) * 0.025;
          wire.rotation.y = -t * 0.035;
          atmosphere.scale.setScalar(1 + Math.sin(t * 0.7) * 0.006);
          axis.rotation.z = t * 0.09;
          latitude.forEach(function (entry, i) { entry.rotation.z = Math.sin(t * 0.12 + i) * 0.025; });
          meridians.forEach(function (entry, i) { entry.rotation.z = t * (i % 2 ? 0.012 : -0.012); });
          nodes.forEach(function (entry) {
            entry.node.rotation.y = t * 0.65 + entry.phase;
            var routeState = entry.mod.routeState || 'CHECKING';
            if (routeState !== entry.routeState) {
              var routeColour = routeState === 'LIVE' ? 0x00FF88
                : routeState === 'UNAVAILABLE' ? 0xCF6760 : 0xE8C97A;
              entry.node.material.color.setHex(routeColour);
              entry.node.material.emissive.setHex(routeColour);
              entry.ring.material.color.setHex(routeColour);
              entry.routeState = routeState;
            }
            if (!entry.group.userData.omegaHovered) {
              entry.group.scale.setScalar(1 + Math.sin(t * 1.35 + entry.phase) * 0.07);
            }
          });
          core.rotation.y = -t * 0.12;
          core.rotation.x = Math.sin(t * 0.2) * 0.035;
        }
        cam.position.set(px * 0.38, 2.4 - py * 0.45, 12.8);
        cam.lookAt(0, 0, 0);
      }
    };
  };

  /* ── SOVEREIGN PODIUM ─────────────────────────────────────────────────
     A restrained 3D podium driven only by the verified top-three rows that
     the leaderboard page already displays. Empty slots stay explicitly empty. */
  SCENES.podium = function (T, opt) {
    var p = palette();
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(38, 1, 0.1, 100);
    cam.position.set(0, 2.1, 10.8);
    rig(T, scene, p);
    starfield(T, scene, 220, 24, p.gold);

    var stage = new T.Group();
    scene.add(stage);
    var floor = new T.Mesh(new T.CylinderGeometry(4.15, 4.35, 0.12, 72),
      new T.MeshStandardMaterial({ color: p.void_, metalness: 0.8, roughness: 0.3 }));
    floor.position.y = -0.12;
    stage.add(floor);
    var floorRing = new T.Mesh(new T.TorusGeometry(4.1, 0.018, 6, 160),
      new T.MeshBasicMaterial({ color: p.gold, transparent: true, opacity: 0.45 }));
    floorRing.rotation.x = Math.PI / 2;
    floorRing.position.y = -0.045;
    stage.add(floorRing);

    var placements = [
      { rank: 2, rowIndex: 1, x: -2.15, height: 1.45, colour: 0xBFC7D5 },
      { rank: 1, rowIndex: 0, x: 0, height: 2.15, colour: 0xE8C97A },
      { rank: 3, rowIndex: 2, x: 2.15, height: 1.15, colour: 0xCD7F32 }
    ];
    var entries = [];

    function labelSprite() {
      var canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 256;
      var context = canvas.getContext('2d');
      var texture = new T.CanvasTexture(canvas);
      var sprite = new T.Sprite(new T.SpriteMaterial({
        map: texture, transparent: true, depthWrite: false
      }));
      sprite.scale.set(2.55, 0.64, 1);
      return { canvas: canvas, context: context, texture: texture, sprite: sprite };
    }

    function drawLabel(label, row, rank, source) {
      var ctx = label.context;
      ctx.clearRect(0, 0, label.canvas.width, label.canvas.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = rank === 1 ? '#E8C97A' : rank === 2 ? '#D7E0EA' : '#D99A61';
      ctx.font = '700 40px Cinzel, Georgia, serif';
      ctx.fillText(row ? ('RANK ' + rank + ' · ' + String(row.name || 'NAME UNAVAILABLE').slice(0, 22)) : ('RANK ' + rank + ' · NO VERIFIED ROW'), 512, 86);
      ctx.fillStyle = '#E8E8E8';
      ctx.font = '600 34px "Courier New", monospace';
      ctx.fillText(row && row.auth != null ? ('AUTH ' + String(row.auth).slice(0, 14)) : 'AUTH UNAVAILABLE', 512, 154);
      ctx.fillStyle = '#8B98A8';
      ctx.font = '24px "Courier New", monospace';
      ctx.fillText(String(row && row.element || 'ELEMENT UNAVAILABLE').slice(0, 34), 512, 210);
      label.texture.needsUpdate = true;
    }

    placements.forEach(function (place) {
      var group = new T.Group();
      group.position.x = place.x;
      var material = new T.MeshStandardMaterial({
        color: place.colour, metalness: 0.88, roughness: 0.24,
        emissive: place.colour, emissiveIntensity: 0.16
      });
      var column = new T.Mesh(new T.CylinderGeometry(0.76, 0.92, place.height, 8), material);
      column.position.y = place.height / 2;
      group.add(column);

      var cap = new T.Mesh(new T.CylinderGeometry(0.88, 0.82, 0.12, 8),
        new T.MeshStandardMaterial({ color: place.colour, metalness: 0.9, roughness: 0.18 }));
      cap.position.y = place.height + 0.05;
      group.add(cap);

      var coin = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.12, 48),
        new T.MeshStandardMaterial({ color: place.colour, metalness: 0.92, roughness: 0.16,
          emissive: place.colour, emissiveIntensity: 0.24 }));
      coin.rotation.x = Math.PI / 2;
      coin.position.y = place.height + 0.56;
      group.add(coin);

      var halo = new T.Mesh(new T.TorusGeometry(0.62, 0.018, 6, 72),
        new T.MeshBasicMaterial({ color: place.colour, transparent: true, opacity: 0.7 }));
      halo.rotation.x = Math.PI / 2;
      halo.position.y = place.height + 0.58;
      group.add(halo);

      var label = labelSprite();
      label.sprite.position.set(0, place.height + 1.12, 0.05);
      group.add(label.sprite);
      stage.add(group);
      entries.push({ group: group, coin: coin, halo: halo, label: label,
        place: place, currentRow: null });
    });

    var sourceLabel = labelSprite();
    sourceLabel.sprite.scale.set(3.5, 0.46, 1);
    sourceLabel.sprite.position.set(0, 3.35, 0.15);
    stage.add(sourceLabel.sprite);

    var currentSignature = '';
    function syncVerifiedRows() {
      var payload = window.OmegaLeaderboard3D || {};
      var rows = Array.isArray(payload.rows) ? payload.rows.slice(0, 3) : [];
      var source = String(payload.source || 'WAITING FOR VERIFIED RANKING');
      var signature = source + '|' + rows.map(function (row) {
        return row ? [row.name, row.auth, row.element].join(':') : 'EMPTY';
      }).join('|');
      if (signature === currentSignature) return;
      currentSignature = signature;
      entries.forEach(function (entry) {
        var row = rows[entry.place.rowIndex] || null;
        entry.currentRow = row;
        drawLabel(entry.label, row, entry.place.rank, source);
      });
      sourceLabel.context.clearRect(0, 0, sourceLabel.canvas.width, sourceLabel.canvas.height);
      sourceLabel.context.textAlign = 'center';
      sourceLabel.context.fillStyle = rows.length ? '#E8C97A' : '#8B98A8';
      sourceLabel.context.font = '600 34px "Courier New", monospace';
      sourceLabel.context.fillText(source.toUpperCase().slice(0, 38), 512, 150);
      sourceLabel.texture.needsUpdate = true;
    }

    return {
      scene: scene,
      camera: cam,
      links: [],
      count: 0,
      update: function (t, px, py) {
        syncVerifiedRows();
        var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!reduced) {
          stage.rotation.y = t * 0.045 + px * 0.08;
          stage.rotation.x = py * 0.025;
          entries.forEach(function (entry, i) {
            entry.group.position.y = Math.sin(t * 0.72 + i * 1.3) * 0.035;
            entry.coin.rotation.y = t * 0.34 + i;
            entry.halo.rotation.z = -t * (i + 1) * 0.045;
          });
        }
        cam.position.set(px * 0.25, 2.1 - py * 0.25, 10.8);
        cam.lookAt(0, 1.0, 0);
      }
    };
  };

  /* ── EVIDENCE-BACKED TROPHY VAULT ─────────────────────────────────────
     Three concentric collections, driven only by persisted trophies, medals
     and certificates. Unknown reads are never rendered as locked or earned. */
  SCENES.vault = function (T, opt) {
    var p = palette();
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(40, 1, 0.1, 100);
    cam.position.set(0, 3.2, 12.5);
    rig(T, scene, p);
    starfield(T, scene, 340, 30, p.gold);

    var root = new T.Group();
    scene.add(root);
    var floor = new T.Mesh(new T.CylinderGeometry(4.55, 4.75, 0.12, 72),
      new T.MeshStandardMaterial({ color: p.void_, metalness: 0.84, roughness: 0.3 }));
    floor.position.y = -0.65;
    root.add(floor);

    var core = new T.Group();
    core.add(buildSignet(T, p.bright));
    core.scale.setScalar(0.43);
    core.position.y = 0.05;
    root.add(core);

    var collections = [
      { key: 'trophies', radius: 3.7, colour: 0xE8C97A, speed: 0.035, kind: 'trophy' },
      { key: 'medals', radius: 2.75, colour: 0xC0C0C0, speed: -0.052, kind: 'medal' },
      { key: 'certificates', radius: 1.8, colour: 0x00E5FF, speed: 0.068, kind: 'certificate' }
    ];
    var nodes = [];

    collections.forEach(function (collection) {
      var collectionGroup = new T.Group();
      root.add(collectionGroup);
      collection.group = collectionGroup;
      var orbit = new T.Mesh(new T.TorusGeometry(collection.radius, 0.012, 6, 160),
        new T.MeshBasicMaterial({ color: collection.colour, transparent: true, opacity: 0.28 }));
      orbit.rotation.x = Math.PI / 2;
      collectionGroup.add(orbit);
      collection.orbit = orbit;

      for (var n = 1; n <= 12; n++) {
        var angle = (n - 1) * Math.PI * 2 / 12;
        var group = new T.Group();
        group.position.set(Math.cos(angle) * collection.radius, 0.12, Math.sin(angle) * collection.radius);
        var material = new T.MeshStandardMaterial({
          color: 0x343841, metalness: 0.84, roughness: 0.25,
          emissive: 0x000000, emissiveIntensity: 0.04
        });
        var mesh;
        if (collection.kind === 'trophy') {
          mesh = new T.Mesh(new T.CylinderGeometry(0.16, 0.11, 0.22, 8), material);
          mesh.position.y = 0.11;
          var stem = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.16, 8), material);
          stem.position.y = -0.08;
          group.add(stem);
          var base = new T.Mesh(new T.BoxGeometry(0.2, 0.05, 0.16), material);
          base.position.y = -0.18;
          group.add(base);
        } else if (collection.kind === 'medal') {
          mesh = new T.Mesh(new T.CylinderGeometry(0.19, 0.19, 0.075, 32), material);
          mesh.rotation.x = Math.PI / 2;
        } else {
          mesh = new T.Mesh(new T.BoxGeometry(0.2, 0.28, 0.07), material);
        }
        group.add(mesh);
        var halo = new T.Mesh(new T.TorusGeometry(0.27, 0.012, 5, 40),
          new T.MeshBasicMaterial({ color: 0x555B66, transparent: true, opacity: 0.35 }));
        halo.rotation.x = Math.PI / 2;
        group.add(halo);
        collectionGroup.add(group);
        nodes.push({ group: group, mesh: mesh, halo: halo, material: material,
          collection: collection, number: n, earned: false, state: 'UNKNOWN' });
      }
    });

    var statusCanvas = document.createElement('canvas');
    statusCanvas.width = 1024;
    statusCanvas.height = 160;
    var statusContext = statusCanvas.getContext('2d');
    var statusTexture = new T.CanvasTexture(statusCanvas);
    var statusSprite = new T.Sprite(new T.SpriteMaterial({
      map: statusTexture, transparent: true, depthWrite: false
    }));
    statusSprite.scale.set(5.0, 0.78, 1);
    statusSprite.position.set(0, 4.15, 0);
    root.add(statusSprite);

    var currentSignature = '';
    function syncEvidence() {
      var data = window.OmegaHonorsVault || {};
      var state = String(data.status || 'WAITING');
      var sets = {
        trophies: new Set((data.trophies || []).map(Number)),
        medals: new Set((data.medals || []).map(Number)),
        certificates: new Set((data.certificates || []).map(Number))
      };
      var signature = state + '|' + collections.map(function (c) {
        return Array.from(sets[c.key]).sort(function (a, b) { return a - b; }).join(',');
      }).join('|');
      if (signature === currentSignature) return;
      currentSignature = signature;
      var counts = [];
      collections.forEach(function (collection) {
        var earnedCount = sets[collection.key].size;
        counts.push(earnedCount + '/12');
      });
      nodes.forEach(function (entry) {
        var known = state === 'LIVE';
        var earned = known && sets[entry.collection.key].has(entry.number);
        var colour = earned ? entry.collection.colour : known ? 0x343841 : 0x626975;
        entry.material.color.setHex(colour);
        entry.material.emissive.setHex(earned ? entry.collection.colour : 0x000000);
        entry.material.emissiveIntensity = earned ? 0.48 : 0.025;
        entry.halo.material.color.setHex(earned ? entry.collection.colour : 0x626975);
        entry.halo.material.opacity = earned ? 0.78 : 0.18;
        entry.earned = earned;
        entry.state = known ? (earned ? 'EARNED' : 'LOCKED') : 'UNKNOWN';
      });
      statusContext.clearRect(0, 0, statusCanvas.width, statusCanvas.height);
      statusContext.textAlign = 'center';
      statusContext.fillStyle = state === 'LIVE' ? '#E8C97A' : '#9AA2AF';
      statusContext.font = '600 34px "Courier New", monospace';
      var statusText = state === 'LIVE'
        ? 'LIVE RECORDS  ·  TROPHIES ' + counts[0] + '  ·  MEDALS ' + counts[1] + '  ·  CERTIFICATES ' + counts[2]
        : state === 'UNAVAILABLE' ? 'HONORS DATA UNAVAILABLE  ·  NO EARNED STATE INFERRED'
        : 'WAITING FOR PERSISTED HONORS RECORDS';
      statusContext.fillText(statusText, 512, 92);
      statusTexture.needsUpdate = true;
    }

    return {
      scene: scene,
      camera: cam,
      links: [],
      count: 36,
      update: function (t, px, py) {
        syncEvidence();
        var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!reduced) {
          root.rotation.y = t * 0.038 + px * 0.08;
          root.rotation.x = py * 0.025;
          collections.forEach(function (collection) {
            collection.group.rotation.y = t * collection.speed;
          });
          nodes.forEach(function (entry, i) {
            if (entry.earned) {
              entry.group.scale.setScalar(1 + Math.sin(t * 1.15 + i) * 0.045);
              entry.mesh.rotation.y = t * 0.32 + i;
            }
          });
          core.rotation.y = -t * 0.09;
        }
        cam.position.set(px * 0.32, 3.2 - py * 0.28, 12.5);
        cam.lookAt(0, 0.35, 0);
      }
    };
  };

  /* ── STUDIO FRANCHISE ORRERY ──────────────────────────────────────────
     Seven canonical story-worlds orbit the Omega core. This is an interactive
     narrative index; orbital motion does not imply production, release, or
     cross-franchise chronology. Each node links to its matching 2-D card. */
  SCENES.studio = function (T, opt) {
    var p = palette();
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(40, 1, 0.1, 100);
    cam.position.set(0, 3.8, 13.4);
    rig(T, scene, p);
    starfield(T, scene, 300, 28, p.cyan);

    var root = new T.Group();
    scene.add(root);

    var core = new T.Group();
    core.add(buildSignet(T, p.bright));
    core.scale.setScalar(0.48);
    root.add(core);

    var worlds = [
      { id: 'I', title: 'MYTH OF THE STONES', colour: 0xC9A84C, radius: 1.85, speed: 0.11, phase: 0.18, size: 0.28 },
      { id: 'II', title: 'CAVE OF THE SHADOWS', colour: 0x8B0000, radius: 2.42, speed: -0.085, phase: 1.06, size: 0.25 },
      { id: 'III', title: 'WRATH OF THE GODS', colour: 0xE86A3A, radius: 3.00, speed: 0.072, phase: 2.12, size: 0.29 },
      { id: 'IV', title: 'BABYLON SINGULARITY', colour: 0x9B6BF0, radius: 3.58, speed: -0.064, phase: 3.04, size: 0.25 },
      { id: 'V', title: "SOLOMON'S SOVEREIGNTY", colour: 0xD9B86A, radius: 4.16, speed: 0.055, phase: 4.08, size: 0.28 },
      { id: 'VI', title: 'ZODIAC FLUX', colour: 0x00E5FF, radius: 4.74, speed: -0.048, phase: 5.02, size: 0.27 },
      { id: 'VII', title: 'AI SOVEREIGN', colour: 0x3FB27F, radius: 5.32, speed: 0.042, phase: 5.82, size: 0.29 }
    ];

    var links = [];
    var orbitGroups = [];
    var nodes = [];

    worlds.forEach(function (world) {
      var orbitGroup = new T.Group();
      root.add(orbitGroup);
      orbitGroups.push({ group: orbitGroup, speed: world.speed, phase: world.phase });

      var orbit = new T.Mesh(new T.TorusGeometry(world.radius, 0.009, 5, 144),
        new T.MeshBasicMaterial({ color: world.colour, transparent: true, opacity: 0.24, depthWrite: false }));
      orbit.rotation.x = Math.PI / 2;
      orbitGroup.add(orbit);

      var planet = new T.Group();
      planet.position.set(world.radius, Math.sin(world.phase * 2) * 0.16, 0);
      orbitGroup.add(planet);

      var material = new T.MeshStandardMaterial({
        color: world.colour, emissive: world.colour, emissiveIntensity: 0.32,
        metalness: 0.78, roughness: 0.24
      });
      var sphere = new T.Mesh(new T.SphereGeometry(world.size, 24, 18), material);
      planet.add(sphere);

      var equator = new T.Mesh(new T.TorusGeometry(world.size * 1.42, 0.012, 5, 48),
        new T.MeshBasicMaterial({ color: world.colour, transparent: true, opacity: 0.8, depthWrite: false }));
      equator.rotation.x = Math.PI / 2.25;
      planet.add(equator);

      var moon = new T.Mesh(new T.SphereGeometry(world.size * 0.19, 12, 10),
        new T.MeshStandardMaterial({ color: p.bright, emissive: p.bright, emissiveIntensity: 0.24 }));
      moon.position.set(world.size * 1.65, world.size * 0.35, 0);
      planet.add(moon);

      var labelCanvas = document.createElement('canvas');
      labelCanvas.width = 512;
      labelCanvas.height = 112;
      var ctx = labelCanvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, 512, 112);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#E8E0D0';
        ctx.font = '700 26px Rajdhani, sans-serif';
        ctx.shadowColor = '#' + world.colour.toString(16).padStart(6, '0');
        ctx.shadowBlur = 10;
        ctx.fillText(world.id + '  ·  ' + world.title, 256, 56, 500);
      }
      var texture = new T.CanvasTexture(labelCanvas);
      if (T.SRGBColorSpace) texture.colorSpace = T.SRGBColorSpace;
      texture.generateMipmaps = false;
      texture.minFilter = T.LinearFilter;
      var label = new T.Sprite(new T.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
      label.scale.set(1.55, 0.34, 1);
      label.position.set(0, world.size + 0.34, 0);
      planet.add(label);

      links.push({ object: planet, href: '#studio-franchise-' + world.id, label: world.title });
      nodes.push({ group: planet, sphere: sphere, equator: equator, moon: moon, phase: world.phase, material: material });
    });

    var coreRing = new T.Mesh(new T.TorusGeometry(1.12, 0.014, 6, 144),
      new T.MeshBasicMaterial({ color: p.gold, transparent: true, opacity: 0.32, depthWrite: false }));
    coreRing.rotation.x = Math.PI / 2;
    root.add(coreRing);

    return {
      scene: scene,
      camera: cam,
      links: links,
      count: worlds.length,
      update: function (t, px, py) {
        var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!reduced) {
          root.rotation.y = t * 0.022 + px * 0.055;
          root.rotation.x = py * 0.025;
          orbitGroups.forEach(function (entry) {
            entry.group.rotation.y = entry.phase + t * entry.speed;
          });
          nodes.forEach(function (entry, i) {
            entry.sphere.rotation.y = t * 0.32 + entry.phase;
            entry.equator.rotation.z = -t * (0.12 + i * 0.008);
            entry.moon.position.x = Math.cos(t * 0.7 + entry.phase) * 0.42;
            entry.moon.position.z = Math.sin(t * 0.7 + entry.phase) * 0.42;
            if (!entry.group.userData.omegaHovered) {
              entry.group.scale.setScalar(1 + Math.sin(t * 1.15 + entry.phase) * 0.035);
            }
          });
          core.rotation.y = -t * 0.09;
          coreRing.rotation.z = t * 0.045;
        }
        cam.position.set(px * 0.22, 3.8 - py * 0.35, 13.4);
        cam.lookAt(0, 0.15, 0);
      }
    };
  };

  SCENES.world = function (T, opt) {
    var p = palette();
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(46, 1, 0.1, 100);
    rig(T, scene, p);
    starfield(T, scene, 360, 26, p.cyan);

    var root = new T.Group();
    scene.add(root);

    var core = new T.Group();
    core.add(buildSignet(T, p.solar));
    core.scale.setScalar(0.72);
    root.add(core);

    var coreRing = new T.Mesh(
      new T.TorusGeometry(1.48, 0.018, 8, 120),
      new T.MeshBasicMaterial({ color: p.cyan, transparent: true, opacity: 0.34, depthWrite: false })
    );
    coreRing.rotation.x = Math.PI / 2;
    root.add(coreRing);

    var modules = window.OmegaWorldEngine && Array.isArray(window.OmegaWorldEngine.modules)
      ? window.OmegaWorldEngine.modules.slice(0, 18) : [];
    var links = [], nodes = [], linePos = [];
    var radii = [3.45, 4.65, 5.85];
    var nodeGeometry = new T.IcosahedronGeometry(0.22, 1);

    modules.forEach(function (mod, i) {
      var layer = Math.floor(i / 6);
      var slot = i % 6;
      var angle = (slot / 6) * Math.PI * 2 + layer * 0.18;
      var radius = radii[layer] || radii[2];
      var x = Math.cos(angle) * radius;
      var z = Math.sin(angle) * radius;
      var y = (layer - 1) * 0.82 + Math.sin(angle * 2) * 0.24;
      var colour = /^#[0-9a-f]{6}$/i.test(mod.accent || '')
        ? parseInt(mod.accent.slice(1), 16) : p.gold;

      var group = new T.Group();
      group.position.set(x, y, z);

      var mesh = new T.Mesh(nodeGeometry, new T.MeshStandardMaterial({
        color: colour, emissive: colour, emissiveIntensity: 0.62,
        metalness: 0.82, roughness: 0.24
      }));
      group.add(mesh);

      var ring = new T.Mesh(
        new T.TorusGeometry(0.34, 0.016, 6, 40),
        new T.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.82, depthWrite: false })
      );
      ring.rotation.x = Math.PI / 2;
      group.add(ring);

      var labelCanvas = document.createElement('canvas');
      labelCanvas.width = 512;
      labelCanvas.height = 96;
      var labelContext = labelCanvas.getContext('2d');
      if (labelContext) {
        labelContext.clearRect(0, 0, 512, 96);
        labelContext.font = '700 32px Rajdhani, sans-serif';
        labelContext.textAlign = 'center';
        labelContext.textBaseline = 'middle';
        labelContext.fillStyle = token('--ink', '#E9E6DC');
        labelContext.shadowColor = token('--gold', '#C9A84C');
        labelContext.shadowBlur = 12;
        labelContext.fillText(String(mod.name || mod.id || '').toUpperCase(), 256, 48, 490);
      }
      var labelTexture = new T.CanvasTexture(labelCanvas);
      if (T.SRGBColorSpace) labelTexture.colorSpace = T.SRGBColorSpace;
      labelTexture.generateMipmaps = false;
      labelTexture.minFilter = T.LinearFilter;
      var label = new T.Sprite(new T.SpriteMaterial({
        map: labelTexture, transparent: true, depthWrite: false
      }));
      label.scale.set(1.7, 0.32, 1);
      label.position.set(0, 0.56, 0);
      group.add(label);

      root.add(group);
      nodes.push({ group: group, mesh: mesh, ring: ring, phase: angle });
      links.push({ object: group, href: mod.href, label: mod.name || mod.id });
      linePos.push(0, 0, 0, x, y, z);
    });

    var connections = new T.BufferGeometry();
    connections.setAttribute('position', new T.BufferAttribute(new Float32Array(linePos), 3));
    root.add(new T.LineSegments(connections, new T.LineBasicMaterial({
      color: p.gold, transparent: true, opacity: 0.17, depthWrite: false
    })));

    radii.forEach(function (radius, i) {
      var orbit = new T.Mesh(
        new T.TorusGeometry(radius, 0.008, 4, 144),
        new T.MeshBasicMaterial({
          color: i === 1 ? p.cyan : p.gold,
          transparent: true, opacity: 0.19, depthWrite: false
        })
      );
      orbit.rotation.x = Math.PI / 2;
      root.add(orbit);
    });

    return {
      scene: scene,
      camera: cam,
      links: links,
      update: function (t, px, py) {
        root.rotation.y = t * 0.055 + px * 0.12;
        root.rotation.x = py * 0.035;
        core.rotation.y = -t * 0.14;
        core.rotation.z = Math.sin(t * 0.22) * 0.03;
        coreRing.rotation.z = t * 0.08;
        nodes.forEach(function (node) {
          node.mesh.rotation.x = t * 0.45 + node.phase;
          node.mesh.rotation.y = t * 0.55;
          node.ring.rotation.z = t * 0.18;
          if (!node.group.userData.omegaHovered) {
            node.group.scale.setScalar(1 + Math.sin(t * 1.35 + node.phase) * 0.04);
          }
        });
        var el = opt && opt.el;
        var aspect = el ? el.clientWidth / Math.max(1, el.clientHeight) : 1.6;
        var distance = aspect < 0.9 ? 18 : aspect < 1.3 ? 16 : 13.8;
        cam.position.set(px * 0.42, distance * 0.44 - py * 0.65, distance);
        cam.lookAt(0, 0, 0);
      }
    };
  };

  /* ── MATRIX ───────────────────────────────────────────────────────────
     9 x 9 x 9 = 729 nodes, the lattice drawn in the platform's own concept
     art, with the Crystal-Omega at 9-9-9 burning at its centre.

     One InstancedMesh, not 729 Meshes: 729 draw calls per frame would cost
     more than everything else in this file combined. Per-instance colour
     rides an InstancedBufferAttribute so the lit shells can differ without
     729 materials. */
  SCENES.matrix = function (T, opt) {
    var p = palette();
    var S = 9, N = S * S * S, GAP = 0.42;
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(46, 1, 0.1, 100);
    cam.position.set(0, 0, 7.4);
    rig(T, scene, p);

    var geo = new T.OctahedronGeometry(0.055, 0);
    var mat = new T.MeshStandardMaterial({
      metalness: 0.7, roughness: 0.35, transparent: true, opacity: 0.92,
      emissiveIntensity: 0.5
    });
    var mesh = new T.InstancedMesh(geo, mat, N);
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3);

    var dummy = new T.Object3D();
    var cGold = new T.Color(p.gold), cCyan = new T.Color(p.cyan), cBright = new T.Color(p.bright);
    var half = (S - 1) / 2, i = 0;
    for (var x = 0; x < S; x++) for (var y = 0; y < S; y++) for (var z = 0; z < S; z++) {
      dummy.position.set((x - half) * GAP, (y - half) * GAP, (z - half) * GAP);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      /* The outer shell reads cool and sparse; the deeper you go the warmer
         and denser it gets, so the eye is pulled to the core rather than the
         surface. A scatter of bright nodes keeps it from looking regular. */
      var edge = Math.max(Math.abs(x - half), Math.abs(y - half), Math.abs(z - half)) / half;
      var sparkle = ((Math.imul(i, 1664525) + 1013904223) >>> 0) / 4294967296;
      var c = edge > 0.82 ? cCyan : (sparkle < 0.06 ? cBright : cGold);
      mesh.instanceColor.setXYZ(i, c.r, c.g, c.b);
      i++;
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    scene.add(mesh);

    /* The Crystal-Omega node: 9-9-9, the centre of the lattice. */
    var crystal = new T.Mesh(
      new T.OctahedronGeometry(0.50, 0),
      new T.MeshStandardMaterial({ color: p.bright, emissive: p.bright,
        emissiveIntensity: 0.85, metalness: 1, roughness: 0.08 }));
    scene.add(crystal);
    var cage = new T.Mesh(
      new T.OctahedronGeometry(0.86, 0),
      new T.MeshBasicMaterial({ color: p.cyan, wireframe: true,
        transparent: true, opacity: 0.42 }));
    scene.add(cage);

    var shell = new T.Mesh(
      new T.BoxGeometry(S * GAP, S * GAP, S * GAP),
      new T.MeshBasicMaterial({ color: p.gold, wireframe: true,
        transparent: true, opacity: 0.10 }));
    scene.add(shell);

    var grp = new T.Group();
    scene.add(grp);
    grp.add(mesh); grp.add(shell);

    /* One door, not 729: the Crystal-Omega at the centre. The lattice itself
       is the platform's real structure -- omega-canon.json's structure block
       reads "each phase is a full 9x9x9 cube on 3 axes", 729
       nodes_per_track_per_phase, on Knowledge / Mastery / Contribution -- but
       an individual node is not a page, so only the core is a link. */
    var links = [{ object: crystal, href: '/matrix.html', label: 'The 9x9x9 lattice' }];

    return { scene: scene, camera: cam, links: links, update: function (t, px, py) {
      grp.rotation.y = t * 0.18 + px * 0.6;
      grp.rotation.x = Math.sin(t * 0.22) * 0.20 - py * 0.4;
      crystal.rotation.y = t * 0.9;
      crystal.rotation.x = t * 0.5;
      crystal.material.emissiveIntensity = 0.7 + Math.sin(t * 2.1) * 0.25;
      cage.rotation.y = -t * 0.6;
      cage.rotation.z = t * 0.35;
      var s = 1 + Math.sin(t * 1.4) * 0.05;
      cage.scale.setScalar(s);
    }};
  };

  /* ── GATES ────────────────────────────────────────────────────────────
     The gates as an actual corridor receding into depth, each ring a
     threshold. The camera drifts forward and loops, so the sequence never
     ends -- ascent, not a list.

     TWELVE, NOT NINE. The first version of this scene drew NINE rings and the
     page called them "THE NINE GATES", taken from the platform's concept art.
     The platform's own canon says otherwise, and it is not ambiguous:
       omega-canon.json  tracks[].gate      -> 12 named gates
       omega-canon.json  gate_names         -> 12
       omega-canon.json  gate_thresholds    -> 12
       nav.js            '12 GATES'         -> /elements.html#gates
       gates.html                           -> "12 gates"
     "Nine Gates" appeared nowhere in this repository except the page this
     module shipped. That is CLAUDE.md 8.1 class 8 -- a second, divergent copy
     of a canonical table -- and it is read from the owner now: window
     .OmegaCanon, the single source of truth bg.js loads on every page
     (omega-canon.js). GATE_FALLBACK is used only if that never resolves. */
  SCENES.gates = function (T, opt) {
    var p = palette();
    var N = 12, SPACING = 1.42;
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(55, 1, 0.1, 100);
    rig(T, scene, p);
    starfield(T, scene, 320, 26, p.cyan);

    var gates = [];
    for (var i = 0; i < N; i++) {
      var lit = i / (N - 1);
      var g = new T.Group();
      var col = new T.Color(p.gold).lerp(new T.Color(p.bright), lit);
      var ring = new T.Mesh(
        new T.TorusGeometry(1.15 - i * 0.02, 0.035, 10, 96),
        new T.MeshStandardMaterial({ color: col, emissive: col,
          emissiveIntensity: 0.2 + lit * 0.5, metalness: 0.95, roughness: 0.2 }));
      g.add(ring);
      var inner = new T.Mesh(
        new T.RingGeometry(0.98, 1.1, 64),
        new T.MeshBasicMaterial({ color: p.cyan, transparent: true,
          opacity: 0.05 + lit * 0.10, side: T.DoubleSide,
          blending: T.AdditiveBlending, depthWrite: false }));
      g.add(inner);
      g.position.z = -i * SPACING;
      scene.add(g);
      gates.push(g);
    }

    var crystal = new T.Mesh(
      new T.OctahedronGeometry(0.30, 0),
      new T.MeshStandardMaterial({ color: p.bright, emissive: p.bright,
        emissiveIntensity: 1.0, metalness: 1, roughness: 0.05 }));
    crystal.position.z = -N * SPACING;
    scene.add(crystal);

    /* Every ring is a real destination. The label is the gate's own name from
       the canon, so the 3-D scene and the page it leads to agree. */
    var links = gates.map(function (g, i) {
      return { object: g, href: '/levels.html#gates', label: GATE_FALLBACK[i] };
    });
    canonGates(function (names) {
      for (var i = 0; i < links.length && i < names.length; i++) links[i].label = names[i];
    });

    return { scene: scene, camera: cam, links: links, update: function (t, px, py) {
      var drift = (t * 0.55) % SPACING;
      cam.position.set(px * 0.5, -py * 0.4, 2.2 - drift);
      cam.lookAt(0, 0, -N * SPACING);
      for (var i = 0; i < gates.length; i++) {
        gates[i].rotation.z = t * (0.10 + i * 0.022) * (i % 2 ? -1 : 1);
      }
      crystal.rotation.y = t * 1.1;
      crystal.rotation.x = t * 0.7;
      crystal.material.emissiveIntensity = 0.85 + Math.sin(t * 2.4) * 0.3;
    }};
  };

  /* ── SKY ──────────────────────────────────────────────────────────────
     The member's own record, as a sky. Every star is one real row the member
     owns: a task completion, a lesson completion or a certificate. Nothing
     else is drawn as a star -- no decorative starfield in this scene -- so
     the sky cannot show progress that does not exist (CLAUDE.md 8.1 class 9).

     Placement encodes the data: longitude is the record's date across the
     member's own span (oldest to today), latitude is its kind (tasks on the
     equator, lessons above, certificates highest), and a small offset from a
     hash of the row id keeps two same-day records apart deterministically, so
     the sky is the same on every visit. Records of one kind are joined in
     date order: a constellation per practice.

     Queries filter user_id = the signed-in member EXPLICITLY. RLS alone is
     not enough: task_completions and certificates also pass
     private.is_platform_owner() (measured live 2026-10-25), so for the owner
     an unfiltered read is every member's rows. Each read checks .error; a
     failed read is reported as unavailable, never drawn as an empty sky. */
  var SKY_KINDS = {
    task:        { lat: 0,  colour: 'cyan',   size: 0.09,  href: '/missions.html',     word: 'Task' },
    lesson:      { lat: 26, colour: 'bright', size: 0.10,  href: '/academy.html',      word: 'Lesson' },
    certificate: { lat: 50, colour: 'gold',   size: 0.17,  href: '/achievements.html', word: 'Certificate' }
  };
  var SKY_CAP = 400;

  function skyHash(s) {
    var h = 2166136261;
    s = String(s);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((h >>> 0) % 1000) / 1000;
  }

  function skyRecords() {
    if (!window.OmegaSB || !window.OmegaSB.get) return Promise.reject(new Error('no client'));
    return window.OmegaSB.get().then(function (sb) {
      return sb.auth.getSession().then(function (r) {
        var uid = r && r.data && r.data.session && r.data.session.user && r.data.session.user.id;
        if (!uid) return { signedOut: true, rows: [] };
        var q = [
          sb.from('task_completions').select('id,task_name,task,completed_at').eq('user_id', uid)
            .order('completed_at', { ascending: false }).limit(SKY_CAP),
          sb.from('lesson_completions').select('id,lesson,completed_at').eq('user_id', uid)
            .order('completed_at', { ascending: false }).limit(SKY_CAP),
          sb.from('certificates').select('id,cert_name,title,issued_at').eq('user_id', uid)
            .order('issued_at', { ascending: false }).limit(SKY_CAP)
        ];
        return Promise.all(q).then(function (res) {
          var failed = res.filter(function (x) { return !x || x.error; }).length;
          var rows = [];
          (res[0].data || []).forEach(function (d) {
            rows.push({ kind: 'task', id: d.id, at: d.completed_at, name: d.task_name || d.task || 'Task' });
          });
          (res[1].data || []).forEach(function (d) {
            rows.push({ kind: 'lesson', id: d.id, at: d.completed_at, name: d.lesson || 'Lesson' });
          });
          (res[2].data || []).forEach(function (d) {
            rows.push({ kind: 'certificate', id: d.id, at: d.issued_at, name: d.title || d.cert_name || 'Certificate' });
          });
          rows = rows.filter(function (x) { return x.at && !isNaN(Date.parse(x.at)); });
          rows.sort(function (a, b) { return Date.parse(a.at) - Date.parse(b.at); });
          return { rows: rows.slice(-SKY_CAP), failed: failed, capped: rows.length > SKY_CAP };
        });
      });
    });
  }

  function skyNote(el, text) {
    if (!el) return;
    var n = el.querySelector('.osc-sky-note');
    if (!n) {
      n = document.createElement('div');
      n.className = 'osc-sky-note';
      n.style.cssText = 'position:absolute;left:0;right:0;top:12px;text-align:center;pointer-events:none;' +
        'font:12px/1.5 var(--M,"Courier Prime",monospace);letter-spacing:.14em;text-transform:uppercase;' +
        'color:var(--muted,#9a988f);z-index:3;padding:0 16px';
      el.appendChild(n);
    }
    n.textContent = text;
  }

  SCENES.sky = function (T, opt) {
    var p = palette();
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(40, 1, 0.1, 100);
    cam.position.set(0, 1.2, 11);
    rig(T, scene, p);

    var R = 4.2;
    var sphere = new T.Group();
    scene.add(sphere);

    /* "you": the centre the record turns around. Not a record, and drawn
       unlike one (a soft glow, not a star). */
    var core = new T.Mesh(new T.SphereGeometry(0.26, 24, 16),
      new T.MeshBasicMaterial({ color: p.cyan, transparent: true, opacity: 0.35 }));
    scene.add(core);

    var links = [], stars = [];
    var out = { scene: scene, camera: cam, links: links, count: 0 };

    out.ready = skyRecords().then(function (res) {
      if (res.signedOut) { skyNote(opt && opt.el, 'Sign in to see your sky'); return; }
      var rows = res.rows;
      out.count = rows.length;
      if (!rows.length) {
        skyNote(opt && opt.el, res.failed ? 'Your record could not be read just now'
          : 'No records yet — your first completion becomes your first star');
        return;
      }
      var t0 = Date.parse(rows[0].at), t1 = Math.max(Date.now(), Date.parse(rows[rows.length - 1].at));
      var span = Math.max(1, t1 - t0);
      var byKind = {};
      rows.forEach(function (row) {
        var k = SKY_KINDS[row.kind];
        var f = (Date.parse(row.at) - t0) / span;
        var lon = (f * 300 - 150 + (skyHash(row.id) - 0.5) * 6) * Math.PI / 180;
        var lat = (k.lat + (skyHash(row.id + ':lat') - 0.5) * 10) * Math.PI / 180;
        var pos = new T.Vector3(R * Math.cos(lat) * Math.sin(lon), R * Math.sin(lat) - 1.2, R * Math.cos(lat) * Math.cos(lon));
        var col = p[k.colour];
        var star = new T.Mesh(
          row.kind === 'certificate' ? new T.OctahedronGeometry(k.size, 0) : new T.SphereGeometry(k.size, 12, 8),
          new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.9, metalness: 0.4, roughness: 0.3 }));
        star.position.copy(pos);
        sphere.add(star);
        stars.push({ mesh: star, seed: skyHash(row.id) * 6.28 });
        (byKind[row.kind] = byKind[row.kind] || []).push(pos);
        links.push({ object: star, href: k.href,
          label: k.word + ' · ' + String(row.name).slice(0, 48) + ' · ' + String(row.at).slice(0, 10) });
      });
      Object.keys(byKind).forEach(function (kind) {
        var pts = byKind[kind];
        if (pts.length < 2) return;
        var line = new T.Line(new T.BufferGeometry().setFromPoints(pts),
          new T.LineBasicMaterial({ color: p[SKY_KINDS[kind].colour], transparent: true, opacity: 0.28 }));
        sphere.add(line);
      });
      skyNote(opt && opt.el, rows.length + (rows.length === 1 ? ' record' : ' records') +
        (res.capped ? ' (the most recent ' + SKY_CAP + ')' : '') +
        (res.failed ? ' · part of your record could not be read' : ''));
    }).catch(function () {
      skyNote(opt && opt.el, 'Your record could not be read just now');
    });

    out.update = function (t, px, py) {
      sphere.rotation.y = t * 0.06 + px * 0.5;
      sphere.rotation.x = py * 0.12;
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        if (!s.mesh.userData.omegaHovered) s.mesh.scale.setScalar(1 + Math.sin(t * 1.6 + s.seed) * 0.12);
      }
      core.material.opacity = 0.28 + Math.sin(t * 0.8) * 0.08;
      cam.lookAt(0, 0.2, 0);
    };
    return out;
  };

  /* ══════════════════════════════════════════════════════════════════════
     2-D FALLBACK — drawn when WebGL is unavailable or three.js fails to load

     Deliberately NOT an imitation of the 3-D scene and it claims nothing
     about the engine: the same palette, the same composition, flat. A member
     on a blocklisted driver sees the mark, not a dead box (FIXES_LOG 131 set
     this precedent for the elemental sphere).
     ══════════════════════════════════════════════════════════════════════ */
  function fallback(cv, kind, accent) {
    var ctx;
    try { ctx = cv.getContext('2d'); } catch (e) { return; }
    if (!ctx) return;
    var w = cv.width, h = cv.height;
    if (!w || !h) return;
    var p = palette();
    var gold = '#' + (accent || p.gold).toString(16).padStart(6, '0');
    var cyan = '#' + p.cyan.toString(16).padStart(6, '0');
    var cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.28;

    ctx.clearRect(0, 0, w, h);
    var glow = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 2.1);
    glow.addColorStop(0, gold + '30');
    glow.addColorStop(0.55, cyan + '14');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = gold;
    ctx.lineCap = 'round';

    if (kind === 'council') {
      /* No WebGL: twelve tinted discs on a ring around the Omega, drawn flat. */
      var ring12 = Math.min(w, h) * 0.34;
      ctx.globalAlpha = 0.5; ctx.lineWidth = Math.max(1, R * 0.012); ctx.beginPath(); ctx.arc(cx, cy, ring12, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
      for (var q = 0; q < 12; q++) {
        var qa = (q / 12) * Math.PI * 2 - Math.PI / 2;
        ctx.fillStyle = q % 3 === 0 ? cyan : gold;
        ctx.beginPath(); ctx.arc(cx + Math.cos(qa) * ring12, cy + Math.sin(qa) * ring12, Math.max(4, R * 0.1), 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = gold; ctx.font = '700 ' + Math.round(R * 0.7) + 'px Georgia,serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('\u03A9', cx, cy);
      return;
    }
    if (kind === 'lion') {
      /* No WebGL: the same composition, as the flat seal artwork. Drawn once it loads; the frame above is the glow until then. */
      var seal = new Image();
      seal.onload = function () { try { var side = Math.min(w, h) * 0.92; ctx.drawImage(seal, cx - side / 2, cy - side / 2, side, side); } catch (e) { } };
      seal.src = '/assets/omega-legion-of-wisdom-seal.svg';
      return;
    }
    if (kind === 'solar-system') {
      ctx.globalAlpha = 0.32; ctx.lineWidth = Math.max(1, R * 0.008);
      for (var sr = 0; sr < 8; sr++) {
        ctx.beginPath(); ctx.arc(cx, cy, R * (0.28 + sr * 0.085), 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.fillStyle = gold;
      ctx.beginPath(); ctx.arc(cx, cy, R * 0.16, 0, Math.PI * 2); ctx.fill();
      var planetColours = [cyan,gold,'#79c8cf','#b64e39','#d8b889','#c7b17f','#79c8cf','#315fc1'];
      for (var sp = 0; sp < 8; sp++) {
        var sa = (sp / 8) * Math.PI * 2;
        ctx.fillStyle = planetColours[sp];
        ctx.beginPath(); ctx.arc(cx + Math.cos(sa) * R * (0.28 + sp * 0.085),
          cy + Math.sin(sa) * R * (0.28 + sp * 0.085), Math.max(3,R*(0.025+sp*0.002)), 0, Math.PI*2); ctx.fill();
        var sa = (sp / 8) * Math.PI * 2, sr2 = R * (0.28 + sp * 0.085);
        ctx.fillStyle = planetColours[sp];
        ctx.beginPath(); ctx.arc(cx + Math.cos(sa) * sr2, cy + Math.sin(sa) * sr2,
          Math.max(3,R*(0.025+sp*0.002)), 0, Math.PI*2); ctx.fill();
      }
      return;
    }
    if (kind === 'matrix') {
      ctx.globalAlpha = 0.5; ctx.lineWidth = Math.max(1, R * 0.012);
      for (var gx = -4; gx <= 4; gx++) for (var gy = -4; gy <= 4; gy++) {
        ctx.beginPath();
        ctx.arc(cx + gx * R * 0.30, cy + gy * R * 0.30, R * 0.035, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.fillStyle = cyan;
      ctx.beginPath(); ctx.arc(cx, cy, R * 0.13, 0, Math.PI * 2); ctx.fill();
      return;
    }
    if (kind === 'gates') {
      for (var i = 0; i < 9; i++) {
        ctx.globalAlpha = 0.25 + i * 0.075;
        ctx.lineWidth = Math.max(1, R * 0.03);
        ctx.beginPath(); ctx.arc(cx, cy, R * (0.18 + i * 0.11), 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      return;
    }
    /* signet + agents: the Ω mark, open at the bottom, with its two feet */
    if (kind === 'agents') {
      ctx.globalAlpha = 0.55; ctx.lineWidth = Math.max(1, R * 0.02);
      for (var k = 0; k < 12; k++) {
        var a = (k / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * R * 1.7, cy + Math.sin(a) * R * 1.7);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * R * 1.7, cy + Math.sin(a) * R * 1.7, R * 0.09, 0, Math.PI * 2);
        ctx.fillStyle = k % 3 === 0 ? cyan : gold; ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.lineWidth = Math.max(2, R * 0.22);
    ctx.beginPath();
    ctx.arc(cx, cy, R, -25 * Math.PI / 180, 205 * Math.PI / 180, false);
    ctx.stroke();
    ctx.lineWidth = Math.max(2, R * 0.20);
    [[-1, 205], [1, -25]].forEach(function (f) {
      var a = f[1] * Math.PI / 180;
      var bx = cx + Math.cos(a) * R, by = cy - Math.sin(a) * R;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + f[0] * R * 0.42, by + R * 0.06);
      ctx.stroke();
    });
  }

  /* ══════════════════════════════════════════════════════════════════════
     THE ENGINE
     ══════════════════════════════════════════════════════════════════════ */
  var DPR_CAP = 2;
  var _renderer = null, _glCanvas = null;
  var _mounts = [], _raf = 0, _io = null;
  var _px = 0, _py = 0;               /* pointer, -1..1, whole viewport */

  function dpr() { return Math.min(window.devicePixelRatio || 1, DPR_CAP); }

  /* ══════════════════════════════════════════════════════════════════════
     THE ENVIRONMENT — the half of the metal that was missing

     Every mark in this layer is MeshStandardMaterial at metalness 0.96. In a
     physically-based workflow a metal has NO diffuse term: essentially all of
     its appearance is the environment reflected in it. With directional lights
     and no environment map, a 0.96-metal can only show the few pixels where a
     light happens to specular-reflect straight back at the camera -- so the
     signet was rendering at mean luminance 57.7/255 with 7.03% of its pixels
     carrying any light at all, measured. It was not "dark by design"; half of
     its material model was absent.

     This builds that half procedurally, in-canvas: a dark room with a warm key
     panel above-front-right, a cyan rim behind-left and a dim gold fill, run
     through PMREMGenerator to produce the pre-filtered radiance map that
     roughness sampling needs. PMREMGenerator is exported by the vendored
     three.module.js already (`Oa as PMREMGenerator` in its export map) -- no
     second vendored file, no binary asset, no CSP question, and it costs one
     render at startup, not one per frame.

     Built ONCE for the whole page and shared by every scene: it is the same
     room in every mount, and a PMREM cubemap is the single most expensive
     thing here to build.
     ══════════════════════════════════════════════════════════════════════ */
  var _env = null, _envDone = false;

  function environment(T) {
    if (_envDone) return _env;
    _envDone = true;
    if (!_renderer || !T.PMREMGenerator) return null;
    try {
      var p = palette();
      var room = new T.Scene();
      var junk = [];

      /* The room itself. A near-mirror reflecting literal nothing is still
         black, so the box is not pure void -- it is a faint cool grey that
         gives the unlit side of the metal something to pick up. */
      var shellG = new T.BoxGeometry(24, 24, 24);
      var shellM = new T.MeshBasicMaterial({ color: 0x0d1016, side: T.BackSide });
      room.add(new T.Mesh(shellG, shellM));
      junk.push(shellG, shellM);

      /* Emissive panels. PMREMGenerator renders to a half-float target, so a
         colour scaled past 1.0 survives instead of clamping -- that is what
         makes a panel read as a light source in the reflection rather than a
         pale rectangle. */
      function panel(colour, gain, w, h, x, y, z) {
        var g = new T.PlaneGeometry(w, h);
        var mt = new T.MeshBasicMaterial({ color: colour, side: T.DoubleSide });
        mt.color.multiplyScalar(gain);
        var mesh = new T.Mesh(g, mt);
        mesh.position.set(x, y, z);
        mesh.lookAt(0, 0, 0);
        room.add(mesh);
        junk.push(g, mt);
      }

      panel(p.bright, 7.0, 13, 9, 5, 7, 8);     /* key    — warm, high, front-right */
      panel(p.cyan,   4.2, 11, 11, -8, 1, -7);  /* rim    — cold, behind-left       */
      panel(p.gold,   1.6, 14, 5, -6, -6, 5);   /* fill   — dim, low, front-left    */
      panel(p.bright, 2.2, 22, 0.7, 0, 0.4, -11); /* horizon streak — the long
                                                     specular line that reads as
                                                     a rim on a curved mark */

      /* Capture the room into a SMALL cube first, then pre-filter that.
         pm.fromScene() renders at a fixed 256px cube plus a sigma blur pass,
         and on dashboard.html that one-off GPU job was the 2,432ms the first
         frame's drawImage waited on (it is the flush point) -- measured, the
         first frame fell to ~210ms with no environment at all. The room is
         four soft panels and every material samples it through roughness, so
         a 128px cube carries the same light: across 11 mounts x 3 runs on
         sculpture.html every mount's mean luminance stayed inside the
         run-to-run noise of the 256px original, while the page's longest task
         fell 2,652ms -> 289ms. 64px was cheaper still but measurably dimmed
         the brightest mount (~156 -> ~134), so 128 is the floor. Falls back to
         fromScene where the cube path is unavailable. */
      var pm = new T.PMREMGenerator(_renderer);
      var rt = null;
      if (T.CubeCamera && T.WebGLCubeRenderTarget) {
        var cubeRT = new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType });
        var cubeCam = new T.CubeCamera(0.1, 100, cubeRT);
        cubeCam.update(_renderer, room);
        rt = pm.fromCubemap(cubeRT.texture);
        junk.push(cubeRT);
      } else {
        rt = pm.fromScene(room, 0.04);
      }
      _env = rt.texture;
      pm.dispose();

      /* PMREMGenerator leaves the renderer bound to its own target. The frame
         loop sets viewport and scissor every mount but never the target, so
         without this every subsequent render goes to a texture nobody blits
         and the whole page paints nothing. */
      _renderer.setRenderTarget(null);

      junk.forEach(function (o) { if (o && o.dispose) o.dispose(); });
      return _env;
    } catch (e) {
      _renderer.setRenderTarget(null);
      return null;
    }
  }

  function ensureRenderer(T) {
    if (_renderer) return _renderer;
    _glCanvas = document.createElement('canvas');
    _renderer = new T.WebGLRenderer({ canvas: _glCanvas, antialias: true, alpha: true });
    _renderer.setClearColor(0x000000, 0);
    if ('outputColorSpace' in _renderer && T.SRGBColorSpace) {
      _renderer.outputColorSpace = T.SRGBColorSpace;
    }
    /* Filmic tone mapping -- the single most recognisable "AAA renderer" cue
       (Unreal/Unity both default to it, and it is what the reference render
       pipelines named in the brief actually ship). Without it three.js
       defaults to NoToneMapping, which clips highlights linearly instead of
       rolling them off -- exactly the wrong pairing for the metalness:0.96
       materials + PMREMGenerator environment already in this file (item 5,
       GAP_ANALYSIS.md): a PBR metal under a real environment map produces
       HDR-range values, and clipping them reads as blown-out hotspots on the
       emblem instead of the smooth highlight rolloff a filmic curve gives.
       Confirmed present in the vendored bundle (grep for the literal names,
       not a class declaration -- the file is minified). */
    if ('toneMapping' in _renderer && T.ACESFilmicToneMapping) {
      _renderer.toneMapping = T.ACESFilmicToneMapping;
      _renderer.toneMappingExposure = 1.1;
    }
    /* A lost context is recoverable and common on laptops that switch GPUs.
       Without this the page keeps blitting a dead canvas forever. */
    _glCanvas.addEventListener('webglcontextlost', function (e) {
      e.preventDefault();
      _mounts.forEach(function (m) { m.dead = true; fallback(m.canvas, m.kind, m.accent); });
    }, false);
    return _renderer;
  }

  /* Size a mount's own canvas. Called by its ResizeObserver for as long as it
     lives -- never once at DOMContentLoaded, because the approval guard
     reveals with no resize event (CLAUDE.md 8.1 class 3) and a one-shot
     measurement there reads 0. */
  function sizeMount(m) {
    /* Measure the CANVAS, never the mount element, and never write the
       canvas's CSS size back.

       The first version measured m.el.getBoundingClientRect() -- a BORDER box
       -- and assigned it as the canvas's CONTENT height. .fg-stage carries a
       1px border, so every callback made the canvas 2px taller than the box
       it was measured from, which made the element 2px taller, which fired the
       observer again: mounts declared 360px tall were measured at 1194, 1196,
       1198 and 1200 after seven seconds, each a different height because each
       had run a different number of times. A ResizeObserver that writes back
       into the box it observes is a feedback loop; the fix is to let CSS own
       the layout size and let this function own only the drawing buffer. */
    var b = m.canvas.getBoundingClientRect();
    /* A genuinely collapsed box means the mount is not laid out yet -- most
       often because the approval guard still hides .shell/#app/main.main
       (CLAUDE.md 8.1 class 3). Bail WITHOUT touching the drawing buffer: the
       observer fires again the moment the reveal gives it a real size.

       The guard below used to read `Math.max(1, Math.round(b.width))` and then
       test `if (!w || !h)`, which can never be true -- max(1, x) is always
       truthy -- so a hidden mount was assigned a 1x1 buffer instead of being
       skipped, and assigning width/height clears the bitmap for nothing. */
    if (b.width < 1 || b.height < 1) return false;
    var w = Math.round(b.width);
    var h = Math.round(b.height);
    var d = dpr();
    var bw = Math.ceil(w * d), bh = Math.ceil(h * d);
    /* Assigning width/height CLEARS the bitmap, so only assign on a real
       change (FIXES_LOG 133). Buffer is ceil(box * dpr), so buffer >= box
       always -- the invariant verify-runtime.js gates (FIXES_LOG 134). */
    if (m.canvas.width !== bw)  m.canvas.width = bw;
    if (m.canvas.height !== bh) m.canvas.height = bh;
    m.w = w; m.h = h; m.bw = bw; m.bh = bh;
    if (m.scene && m.scene.camera) {
      m.scene.camera.aspect = w / h;
      m.scene.camera.updateProjectionMatrix();
    }
    if (m.dead || !_renderer) fallback(m.canvas, m.kind, m.accent);
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════
     BLOOM — done in the blit, which is the one place it is free of the
     viewport problem

     The textbook answer is EffectComposer + UnrealBloomPass. It is the wrong
     answer HERE, for a structural reason: that chain owns its own render
     targets sized to the renderer, and this engine deliberately runs ONE
     context shared by every mount, rendering each into a viewport sub-rect of
     a canvas sized to the LARGEST visible mount. A composer would have to be
     resized per mount per frame, and every blur tap near a rect edge would
     read the neighbouring mount's pixels. (It is also not in the vendored
     bundle -- `EffectComposer` appears 0 times in three.module.js -- so it
     would mean vendoring 7 more examples/jsm files whose bare `from 'three'`
     specifiers do not resolve without an import map.)

     Each mount already owns a private 2-D canvas that the GL result is blitted
     into. Compositing the glow THERE is correct by construction: the source
     rect is exactly this mount, so no bleed between mounts is possible, and it
     costs no render targets at all.

     Two octaves, because one is a smudge and two is a bloom: a tight core and
     a wide halo, both accumulated with 'lighter'.

     The filter pair is a real threshold, not a guess. For 8-bit v in [0,1],
     brightness(b) then contrast(c) gives out = c*b*v + (0.5 - 0.5c), which
     crosses zero at v = 0.5(c-1)/(c*b) -- so (b=0.521, c=4) blooms only what
     is already above 72% luminance, and (b=0.538, c=3) above 62% for the wide
     pass. Dark scene stays dark; only the bright metal and the emissive marks
     glow.
     ══════════════════════════════════════════════════════════════════════ */
  var _filterOK = null;

  function canFilter(ctx) {
    if (_filterOK === null) {
      try {
        ctx.filter = 'blur(1px)';
        _filterOK = (ctx.filter === 'blur(1px)');
        ctx.filter = 'none';
      } catch (e) { _filterOK = false; }
    }
    return _filterOK;
  }

  /* Two economies, both of them the reason this is affordable rather than a
     frame-rate tax:

     QUARTER RESOLUTION. The glow is low-frequency by definition, so building
     it at 1/4 linear scale costs a sixteenth of the pixels and upscales
     smooth. This is how bloom is built everywhere; full-resolution blur spends
     16x the fill rate for an image nobody can distinguish.

     HALF RATE. It is also low-frequency in TIME. The glow is cached per mount
     and rebuilt every other frame; every frame still composites it, so nothing
     flickers -- only the expensive half (threshold + two blurs) runs at 30Hz
     while the cheap half (two upscale draws, no filter) runs at 60.

     Cached PER MOUNT, not shared: one shared scratch cannot be cached at all,
     because the next mount overwrites it within the same frame. At quarter
     scale a cache is small -- the 1262x560 hero holds 316x140.
     ══════════════════════════════════════════════════════════════════════ */
  var BLOOM_SCALE = 4, BLOOM_EVERY = 2;

  function bloom(ctx, src, m, w, h, force) {
    if (!m.bloom || !canFilter(ctx) || w < 8 || h < 8) return;
    var sw = Math.max(2, Math.ceil(w / BLOOM_SCALE));
    var sh = Math.max(2, Math.ceil(h / BLOOM_SCALE));

    try {
      if (!m.b1 || m.b1.width !== sw || m.b1.height !== sh) {
        if (!m.b1) { m.b1 = document.createElement('canvas'); m.b2 = document.createElement('canvas'); }
        m.b1.width = sw; m.b1.height = sh;
        m.b2.width = sw; m.b2.height = sh;
        m.b1c = m.b1.getContext('2d'); m.b2c = m.b2.getContext('2d');
        if (!m.b1c || !m.b2c) { _filterOK = false; return; }
        m.bloomAge = BLOOM_EVERY;   /* a resized cache is a stale cache */
      }

      m.bloomAge = (m.bloomAge || 0) + 1;
      if (force || m.bloomAge >= BLOOM_EVERY) {
        m.bloomAge = 0;
        /* Radii in scratch space. Gaussians compose in quadrature, so the wide
           octave is built FROM the tight one with the difference, not from the
           threshold again. */
        var r  = Math.max(4, Math.min(w, h) * 0.016) / BLOOM_SCALE;
        var rw = r * 2.7;
        var dw = Math.sqrt(Math.max(1, rw * rw - r * r));

        /* Threshold + downscale in one draw: brightness(b) then contrast(c)
           gives out = c*b*v + (0.5 - 0.5c), which crosses zero at
           v = 0.5(c-1)/(c*b) -- so b=0.521, c=4 blooms only what is already
           above 72% luminance. The dark scene stays dark. */
        m.b1c.globalCompositeOperation = 'copy';
        m.b1c.filter = 'brightness(0.521) contrast(4)';
        m.b1c.drawImage(src, 0, 0, w, h, 0, 0, sw, sh);
        m.b1c.filter = 'blur(' + r.toFixed(2) + 'px)';
        m.b1c.drawImage(m.b1, 0, 0);          /* in place: source is snapshot */
        m.b1c.filter = 'none';

        m.b2c.globalCompositeOperation = 'copy';
        m.b2c.filter = 'blur(' + dw.toFixed(2) + 'px)';
        m.b2c.drawImage(m.b1, 0, 0);
        m.b2c.filter = 'none';

        /* Fold the wide octave INTO the tight one, here at quarter scale,
           rather than compositing two layers onto the mount at full size.
           The blur was never the expensive part -- measured, caching it moved
           the frame rate not at all. The expensive part is each extra
           full-resolution composite, so the fix is to do one instead of two.
           Weights are preserved exactly: drawing b2 at 0.34/0.62 into b1 and
           then compositing b1 at 0.62 yields 0.62*b1 + 0.34*b2. */
        m.b1c.globalCompositeOperation = 'lighter';
        m.b1c.globalAlpha = 0.548;
        m.b1c.drawImage(m.b2, 0, 0);
        m.b1c.globalAlpha = 1;
        m.b1c.globalCompositeOperation = 'copy';
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.62;
      ctx.drawImage(m.b1, 0, 0, sw, sh, 0, 0, w, h);
      ctx.restore();
    } catch (e) {
      _filterOK = false;
    }
    /* restore() covers these, but a filter surviving onto the next frame's
       clearRect would clear nothing at all. */
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  /* FRAME BUDGET. Uncapped, this loop drew at the display rate (60, or 120 on
     ProMotion phones), and a CPU profile of dashboard.html (390x844, 12s) put
     frame() at 2.1s self time plus 0.57s in three.js -- the largest script
     cost on the page -- while production web_vitals reported dashboard LCP
     p75 8.8s (telemetry_events, 2026-10-26). Decorative motion reads the same
     at 30fps, so draws are capped there. Then the same step drei's
     PerformanceMonitor takes: if a drawn frame still averages over
     DEGRADE_MS once warmed up, bloom (a full-resolution blur composite per
     mount) is dropped for the rest of this page view. status() reports both. */
  var FRAME_MS = 1000 / 30, DEGRADE_MS = 12, WARM_FRAMES = 20;
  var _lastDraw = -1e9, _cost = 0, _drawn = 0, _degraded = false;

  function frame(ms) {
    _raf = requestAnimationFrame(frame);
    if (ms - _lastDraw < FRAME_MS - 1) return;
    _lastDraw = ms;
    var t0 = performance.now();
    drawAll(ms);
    var spent = performance.now() - t0;
    if (spent > 0.05) {
      _drawn++;
      _cost = _drawn === 1 ? spent : _cost * 0.9 + spent * 0.1;
      if (!_degraded && _drawn > WARM_FRAMES && _cost > DEGRADE_MS) {
        _degraded = true;
        for (var k = 0; k < _mounts.length; k++) _mounts[k].bloom = false;
      }
    }
  }

  function drawAll(ms) {
    var t = ms / 1000;
    var maxW = 1, maxH = 1, any = false;
    for (var i = 0; i < _mounts.length; i++) {
      var m = _mounts[i];
      if (!m.visible || m.dead || !m.scene || !m.bw || !m.ready) continue;
      any = true;
      if (m.bw > maxW) maxW = m.bw;
      if (m.bh > maxH) maxH = m.bh;
    }
    if (!any) return;
    /* Grow the shared GL buffer to the largest visible mount and render each
       into its top-left corner, then blit that sub-rect out. One context. */
    if (_glCanvas.width !== maxW || _glCanvas.height !== maxH) {
      _renderer.setSize(maxW, maxH, false);
    }
    for (var j = 0; j < _mounts.length; j++) {
      var n = _mounts[j];
      if (!n.visible || n.dead || !n.scene || !n.bw || !n.ready) continue;
      try {
        n.scene.update(t + n.offset, _px, _py);
        /* WebGL's viewport origin is BOTTOM-left; a 2-D canvas reads from the
           TOP-left. Rendering into GL rows [maxH-bh, maxH] therefore puts the
           image in the TOP bh rows of the shared canvas as drawImage sees it,
           so the source rect is y=0 -- not y=maxH-bh.

           A first version used maxH-bh on both sides. It looked correct in a
           standalone probe where every mount happened to be the same size, so
           maxH === bh and the wrong expression evaluated to 0 anyway. In the
           real page, with a tall hero beside shorter marks, it sampled empty
           rows and every mount painted 0.00% of its pixels. Same size by
           coincidence is not the same as correct (CLAUDE.md 8.4). */
        _renderer.setViewport(0, maxH - n.bh, n.bw, n.bh);
        _renderer.setScissor(0, maxH - n.bh, n.bw, n.bh);
        _renderer.setScissorTest(true);
        _renderer.render(n.scene.scene, n.scene.camera);
        var c2 = n.ctx || (n.ctx = n.canvas.getContext('2d'));
        if (c2) {
          c2.clearRect(0, 0, n.bw, n.bh);
          c2.drawImage(_glCanvas, 0, 0, n.bw, n.bh, 0, 0, n.bw, n.bh);
          bloom(c2, _glCanvas, n, n.bw, n.bh, false);
        }
      } catch (e) {
        n.dead = true;
        fallback(n.canvas, n.kind, n.accent);
      }
    }
  }

  function startLoop() {
    if (_raf || REDUCED) return;
    _raf = requestAnimationFrame(frame);
  }

  /* Reduced motion gets one composed still frame: the scene is built and
     rendered exactly once, never a loop. */
  function renderStill(m) {
    if (!m.scene || !m.bw || !_renderer) return;
    try {
      _renderer.setSize(m.bw, m.bh, false);
      m.scene.update(0.6, 0, 0);
      _renderer.setScissorTest(false);
      _renderer.setViewport(0, 0, m.bw, m.bh);
      _renderer.render(m.scene.scene, m.scene.camera);
      var c2 = m.ctx || (m.ctx = m.canvas.getContext('2d'));
      if (c2) {
        c2.clearRect(0, 0, m.bw, m.bh);
        c2.drawImage(_glCanvas, 0, 0);
        bloom(c2, _glCanvas, m, m.bw, m.bh, true);
      }
    } catch (e) { m.dead = true; fallback(m.canvas, m.kind, m.accent); }
  }

  function mount(el) {
    if (el.__sculpt) return;
    el.__sculpt = 1;
    var kind = (el.getAttribute('data-omega-sculpture') || 'signet').trim().toLowerCase();
    if (!SCENES[kind]) kind = 'signet';

    var accentAttr = (el.getAttribute('data-sculpt-accent') || '').trim();
    var accent = /^#[0-9a-f]{6}$/i.test(accentAttr) ? parseInt(accentAttr.slice(1), 16) : null;

    var h = (el.getAttribute('data-sculpt-height') || '').trim();
    if (!h) h = (window.innerWidth < 700 ? '300px' : '420px');
    el.style.position = el.style.position || 'relative';
    el.style.minHeight = h;
    el.style.display = 'block';

    var cv = document.createElement('canvas');
    cv.className = 'omega-sculpture-canvas';
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', el.getAttribute('data-sculpt-label') || SCULPT_LABEL[kind]);
    cv.style.cssText = 'display:block;width:100%;height:' + h + ';border-radius:inherit';
    el.appendChild(cv);

    /* Bloom is on by default and opt-out per mount. It is not free: measured
       on this repo's headless software rasteriser it costs ~22% of frame rate
       (index.html's hero, 19.1 -> 14.8 fps), because one extra full-resolution
       composite per mount per frame is fill-rate work. On a real GPU that is a
       hardware path, but this environment cannot measure GPU, so the number
       above is the honest one and the escape hatch is real. */
    var bloomOff = (el.getAttribute('data-sculpt-bloom') || '').trim().toLowerCase() === 'off';

    var stAttr = (el.getAttribute('data-sculpt-state') || 'idle').trim().toLowerCase();
    if (['idle','pulse','reactor','cube','seal'].indexOf(stAttr) === -1) stAttr = 'idle';

    /* Data-binding attributes for real-time geometry updates. Pages set these
       via setAttribute() to control scene parameters without re-creating. */
    var pulseValue = parseFloat(el.getAttribute('data-sculpt-pulse') || '0');
    if (isNaN(pulseValue)) pulseValue = 0;
    var tierProgress = parseFloat(el.getAttribute('data-sculpt-tier-progress') || '0');
    if (isNaN(tierProgress)) tierProgress = 0;
    var tierColorAttr = (el.getAttribute('data-sculpt-tier-color') || '').trim();
    var tierColor = /^#[0-9a-f]{6}$/i.test(tierColorAttr) ? parseInt(tierColorAttr.slice(1), 16) : null;
    var masteryScoresStr = (el.getAttribute('data-sculpt-mastery-scores') || '').trim();
    var masteryScores = masteryScoresStr
      ? masteryScoresStr.split(',').map(function (v) {
          var n = parseFloat(v.trim());
          return isNaN(n) ? 0 : Math.max(0, Math.min(1, n));
        }).slice(0, 9)
      : null;

    var m = { el: el, canvas: cv, kind: kind, accent: accent, state: stAttr,
              bloom: !bloomOff, visible: false,
              dead: false, scene: null, ctx: null, w: 0, h: 0, bw: 0, bh: 0,
              offset: Math.random() * 40,
              pulseValue: pulseValue, tierProgress: tierProgress, tierColor: tierColor,
              masteryScores: masteryScores };
    _mounts.push(m);

    /* Attached for life, not one-shot: the approval guard's reveal fires no
       resize event (CLAUDE.md 8.1 class 3). */
    if (window.ResizeObserver) {
      m.ro = new ResizeObserver(function () {
        if (sizeMount(m) && REDUCED) renderStill(m);
      });
      m.ro.observe(el);
      m.ro.observe(cv);
    }
    sizeMount(m);

    if (!hasWebGL()) { m.dead = true; fallback(cv, kind, accent); return; }

    loadThree().then(function (T) {
      ensureRenderer(T);
      m.scene = SCENES[kind](T, { accent: accent, state: m.state, el: el });
      /* The metal's other half (see environment()). Set on the scene, not per
         material, so every MeshStandardMaterial in it picks the map up and any
         MeshBasicMaterial correctly ignores it. */
      var envTex = environment(T);
      if (envTex && m.scene && m.scene.scene) m.scene.scene.environment = envTex;
      sizeMount(m);
      wireNavigation(m);
      /* A scene whose content arrives later (sky: the member's records)
         exposes `ready`. wireNavigation() returns early on an empty link
         list, so it is wired again once the content exists, and a reduced-
         motion still is redrawn with it. */
      if (m.scene && m.scene.ready && m.scene.ready.then) {
        m.scene.ready.then(function () { wireNavigation(m); if (REDUCED && m.ready) renderStill(m); });
      }
      if (REDUCED) { m.ready = true; renderStill(m); return; }
      /* Compile the scene's shaders BEFORE its first frame. three.js otherwise
         compiles them inside the first render(), synchronously. compileAsync
         hands linking to the driver (KHR_parallel_shader_compile where
         present, else one program per 10ms tick), and frame() skips a mount
         until it is ready. Measured honestly: in headless software GL this
         was NOT the 2.6s first-frame stall on dashboard.html -- that was the
         environment map (see environment()). It is kept because on a real
         GPU without the parallel-compile extension the first-render compile
         is a stall of its own. Any failure falls through: render anyway. */
      var go = function () { m.ready = true; };
      try {
        var sc = m.scene.scene, cam = m.scene.camera;
        if (_renderer.compileAsync && sc && cam) _renderer.compileAsync(sc, cam).then(go, go);
        else go();
      } catch (e) { go(); }
      observe(m);
      startLoop();
    })['catch'](function () {
      /* A same-origin import can still fail to parse, and WebGL can die
         between the probe and the first render. Never leave a dead box. */
      m.dead = true;
      fallback(cv, kind, accent);
    });
  }

  /* ══════════════════════════════════════════════════════════════════════
     NAVIGATION — the scene is a map you travel, not a diagram you look at

     A scene may declare `links`: [{object, href, label}]. Hovering one lifts
     and brightens it and names it; clicking it goes there.

     AND EVERY LINK IS ALSO A REAL <a>. A <canvas> is one element: it cannot be
     tabbed into, it exposes no destinations to a screen reader, and a
     raycaster answers a pointer only. So the same list is emitted as real
     anchors under the mount -- visually quiet, fully focusable, in the DOM
     whether or not WebGL ever starts. This is the rule omega-constellation.js
     already holds for the 2-D ring ("each node a real link"); a third
     dimension is not a reason to drop it. A member on a keyboard reaches every
     destination the pointer can.
     ══════════════════════════════════════════════════════════════════════ */
  function linkList(m) {
    if (!m.scene || !m.scene.links || !m.scene.links.length) return;
    if (m.linkEl) return;
    var wrap = document.createElement('nav');
    wrap.className = 'omega-sculpt-links';
    wrap.setAttribute('aria-label', (m.kind === 'agents' || m.kind === 'council' ? 'The twelve executors'
      : m.kind === 'gates' ? 'The twelve gates' : m.kind === 'sky' ? 'Your records'
      : m.kind === 'world' ? 'The eighteen platform modules'
      : 'Destinations') + ' in this sculpture');
    wrap.style.cssText = 'position:absolute;left:0;right:0;top:0;bottom:0;' +
      'pointer-events:none;overflow:hidden';
    var seen = {};
    m.scene.links.forEach(function (lk) {
      if (!lk.href) return;
      var key = lk.href + '|' + lk.label;
      if (seen[key]) return;
      seen[key] = 1;
      var a = document.createElement('a');
      a.href = lk.href;
      a.textContent = lk.label || lk.href;
      /* Off-screen until focused, then shown in place -- the standard
         skip-link pattern, so it never fights the artwork but a keyboard
         still finds it. */
      a.style.cssText = 'position:absolute;left:-9999px;top:auto;width:1px;height:1px;' +
        'overflow:hidden;pointer-events:auto;font:12px/1.4 var(--M,monospace);' +
        'letter-spacing:.08em;color:var(--void,#08080F);background:var(--solar,#E2C86D);' +
        'padding:6px 10px;border-radius:2px;text-decoration:none';
      a.addEventListener('focus', function () {
        a.style.left = '12px'; a.style.top = '12px';
        a.style.width = 'auto'; a.style.height = 'auto'; a.style.overflow = 'visible';
        a.style.zIndex = '5';
      });
      a.addEventListener('blur', function () {
        a.style.left = '-9999px'; a.style.width = '1px'; a.style.height = '1px';
        a.style.overflow = 'hidden';
      });
      wrap.appendChild(a);
    });
    if (!wrap.childNodes.length) return;
    m.el.appendChild(wrap);
    m.linkEl = wrap;
  }

  /* The hovered node's name, drawn as a caption inside the mount. */
  function hoverLabel(m, text) {
    if (!m.capEl) {
      var c = document.createElement('div');
      c.setAttribute('aria-hidden', 'true');   /* the <a> list carries this for AT */
      c.style.cssText = 'position:absolute;left:12px;bottom:12px;pointer-events:none;' +
        'font:12px/1.4 var(--M,"Courier Prime",monospace);letter-spacing:.14em;' +
        'text-transform:uppercase;color:var(--solar,#E2C86D);' +
        'background:rgba(5,5,11,.72);padding:5px 9px;border-radius:2px;' +
        'opacity:0;transition:opacity .16s;z-index:4';
      m.el.appendChild(c);
      m.capEl = c;
    }
    if (text) { m.capEl.textContent = text; m.capEl.style.opacity = '1'; }
    else m.capEl.style.opacity = '0';
  }

  function pickAt(m, clientX, clientY) {
    if (!_three || !m.scene || !m.scene.links || !m.scene.links.length) return null;
    var b = m.canvas.getBoundingClientRect();
    if (b.width < 1 || b.height < 1) return null;
    if (!m.ray) m.ray = new _three.Raycaster();
    var ndc = new _three.Vector2(
      ((clientX - b.left) / b.width) * 2 - 1,
      -((clientY - b.top) / b.height) * 2 + 1);
    m.ray.setFromCamera(ndc, m.scene.camera);
    var objs = m.scene.links.map(function (l) { return l.object; });
    var hits = m.ray.intersectObjects(objs, true);
    if (!hits.length) return null;
    /* intersectObjects(…, true) can report a descendant, so walk back up to
       the object the link was declared on. */
    for (var h = 0; h < hits.length; h++) {
      var node = hits[h].object;
      while (node) {
        for (var i = 0; i < m.scene.links.length; i++) {
          if (m.scene.links[i].object === node) return m.scene.links[i];
        }
        node = node.parent;
      }
    }
    return null;
  }

  function setHover(m, link) {
    if (m.hover === link) return;
    if (m.hover && m.hover.object) {
      m.hover.object.userData.omegaHovered = false;
      m.hover.object.scale.setScalar(m.hoverBase || 1);
    }
    m.hover = link;
    if (link && link.object) {
      m.hoverBase = link.object.scale.x;
      link.object.userData.omegaHovered = true;
      link.object.scale.setScalar(m.hoverBase * 1.45);
    }
    m.canvas.style.cursor = link ? 'pointer' : '';
    hoverLabel(m, link ? link.label : '');
  }

  function wireNavigation(m) {
    if (!m.scene || !m.scene.links || !m.scene.links.length) return;
    linkList(m);
    if (REDUCED) return;    /* no hover motion; the <a> list still works */
    m.canvas.addEventListener('pointermove', function (e) {
      setHover(m, pickAt(m, e.clientX, e.clientY));
    }, { passive: true });
    m.canvas.addEventListener('pointerleave', function () { setHover(m, null); }, { passive: true });
    /* Prefer the tracked hover, not a fresh raycast at the click's own
       coordinates. Every scene here keeps its nodes in continuous motion
       (orbiting, rotating), so a click event's clientX/clientY can differ
       from the pointermove that lit the cursor by less than a pixel of
       rounding and still land the ray off the node an instant later --
       reproduced live: a hover hit at (355.67, 343.44) followed by a click
       at the browser-rounded (355, 343) missed on the very next raycast.
       m.hover already reflects what the pointer was actually resting on;
       falling back to a fresh pickAt() only for the pointer-hasn't-moved
       case (a touch tap, which can fire click with no prior pointermove). */
    function activateLink(hit) {
      if (m.navigationPending || !hit || typeof hit.href !== 'string' || !hit.href) return;
      var destination;
      try { destination = new URL(hit.href, document.baseURI); } catch (e) { return; }
      if (destination.origin !== window.location.origin) return;
      /* Reuse the real, focusable anchor generated for this exact scene link.
         This keeps pointer activation and keyboard navigation on one native
         navigation path instead of maintaining a second URL assignment path. */
      var anchors = m.linkEl && m.linkEl.querySelectorAll('a');
      if (anchors) {
        for (var i = 0; i < anchors.length; i++) {
          if (anchors[i].getAttribute('href') === hit.href &&
              anchors[i].textContent === hit.label) {
            m.navigationPending = true;
            anchors[i].click();
            return;
          }
        }
      }
      m.navigationPending = true;
      window.location.assign(destination.href);
    }
    /* Pointer-up is the primary activation path. It is more reliable than
       waiting for a synthesized click after a WebGL canvas has continuously
       changed its hit geometry; the tracked hover is the raycast-confirmed
       target the user actually saw. The click fallback preserves activation
       for browsers and assistive integrations that synthesize click only. */
    m.canvas.addEventListener('pointerup', function (e) {
      if (e.button !== 0) return;
      activateLink(m.hover || pickAt(m, e.clientX, e.clientY));
    });
    m.canvas.addEventListener('click', function (e) {
      if (m.navigationPending) return;
      activateLink(m.hover || pickAt(m, e.clientX, e.clientY));
    });
  }

  var SCULPT_LABEL = {
    signet: 'The Omega signet, rendered in three dimensions with restrained dimensional sway',
    agents: 'The twelve canonical agent identities orbiting the Omega core; illustrative roster geometry, not live execution telemetry',
    studio: 'Seven canonical story worlds in an interactive franchise orrery; narrative navigation only, not production or release telemetry',
    matrix: 'The nine by nine by nine matrix of 729 nodes, with the Crystal-Omega at its centre',
    gates:  'The twelve gates receding into depth toward the Crystal-Omega',
    character: 'Your character: a core, twelve gate nodes lit by the gates you have passed, and five satellites for your mana',
    sky:    'Your own record as a sky: one star for each task, lesson and certificate you have completed',
    world: 'The eighteen governed platform modules arranged as an interactive three-dimensional Omega world',
    genesis: 'A rotating symbolic planet with eighteen navigable platform realms, nine latitude bands and twelve meridians',
    podium: 'A restrained three-dimensional sovereign podium driven by the verified top-three leaderboard rows',
    vault: 'Three orbital collections of persisted trophies, medals and certificates; unknown data is never shown as earned',
    lion:   'The Legion of Wisdom winged lion above the Omega: a faceted gold lion with beating wings, glowing eyes and nine stars, rendered in three dimensions',
    council: 'The council chamber: twelve executors seated in a ring around the Omega dais, each a turning three-dimensional emblem coin on its own pedestal',
    'solar-system': 'A symbolic Solar System Ledger connecting the Omega world to its historical cosmic concept language'
  };

  /* Only mounts actually on screen are ever rendered. On a page with several
     marks this is the difference between one visible scene and all of them
     costing a texture upload every frame. */
  function observe(m) {
    if (!window.IntersectionObserver) { m.visible = true; return; }
    if (!_io) {
      _io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          for (var i = 0; i < _mounts.length; i++) {
            if (_mounts[i].el === en.target) { _mounts[i].visible = en.isIntersecting; break; }
          }
        });
      }, { rootMargin: '120px' });
    }
    _io.observe(m.el);
  }

  if (!REDUCED) {
    window.addEventListener('pointermove', function (e) {
      _px = (e.clientX / window.innerWidth - 0.5) * 2;
      _py = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
    /* A hidden tab still fires rAF in some browsers and always wastes work
       when it does not. Park the loop. */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { if (_raf) { cancelAnimationFrame(_raf); _raf = 0; } }
      else startLoop();
    });
  }

  function scan(root) {
    var els = (root || document).querySelectorAll('[data-omega-sculpture]');
    for (var i = 0; i < els.length; i++) mount(els[i]);
  }

  function boot() {
    scan(document);
    if (window.MutationObserver) {
      new MutationObserver(function (recs) {
        for (var i = 0; i < recs.length; i++) {
          var added = recs[i].addedNodes;
          for (var j = 0; j < added.length; j++) {
            var n = added[j];
            if (n.nodeType !== 1) continue;
            if (n.hasAttribute && n.hasAttribute('data-omega-sculpture')) mount(n);
            else if (n.querySelectorAll) scan(n);
          }
        }
      }).observe(document.documentElement, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else { boot(); }

  window.OmegaSculpture = {
    scenes: Object.keys(SCENES),
    mount: function (el) { if (el) mount(el); },
    /* Report, for the runtime harness and for anyone debugging a page. */
    status: function () {
      return _mounts.map(function (m) {
        return { kind: m.kind, state: m.state, live: !!m.scene && !m.dead, fallback: m.dead,
                 visible: m.visible, buffer: m.bw + 'x' + m.bh, box: m.w + 'x' + m.h,
                 links: (m.scene && m.scene.links) ? m.scene.links.length : 0,
                 records: (m.scene && typeof m.scene.count === 'number') ? m.scene.count : undefined,
                 answering: (m.scene && Array.isArray(m.scene.answering)) ? m.scene.answering.slice() : undefined,
                 bloom: !!m.bloom, env: !!_env,
                 fpsCap: Math.round(1000 / FRAME_MS), frameMs: +_cost.toFixed(1), degraded: _degraded,
                 hover: m.hover ? m.hover.label : null };
      });
    }
  };
})();
