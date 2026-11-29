/* omega-gate-trial.js : THE STRIKE, the playable trial behind each of THE TWELVE GATES (omega-saga.json).

   A spark flies in from the rim toward the gate ring. Strike (Space, Enter, click or tap) as it crosses the ring.
   Every gate has its own seeded chart, so a gate plays the same way each time and a score means something; later
   gates are faster and denser. 40 seconds. The best result per gate is kept in localStorage on THIS device only.

   The game is a pure state machine (createRun) driven by a timeline in milliseconds, so scoring is testable in Node
   without a browser (scripts/tests/test_gate_trial.py). The canvas, input and loop sit on top of it.

   API: window.OmegaGateTrial.mount(el, { gate, onEnd })  ->  { destroy(), start() }
        window.OmegaGateTrial.loadStats() / .CLEAR_GRADE / .chart(gate)
   Event: document 'omega:gate-trial-end' with detail { gate, score, max, ratio, grade, cleared, combo }.
   No network, no cookies, no tracking. Text is written with textContent only. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root && root.document) root.OmegaGateTrial = api;
})(typeof window !== 'undefined' ? window : this, function (root) {
  'use strict';

  var DURATION_MS = 40000;
  var LEAD_IN_MS = 2400;
  var STORE_KEY = 'omega_gate_trial_v1';
  var CLEAR_GRADE = 'B';
  var ELEMENT_COLOUR = { Fire: '#ff6a3d', Water: '#3da5ff', Wind: '#9be7ff', Metal: '#e0c36a', Sand: '#d8b878' };
  var GATE_ELEMENT = ['', 'Fire', 'Metal', 'Wind', 'Water', 'Fire', 'Sand', 'Wind', 'Water', 'Fire', 'Metal', 'Wind', 'Water'];

  /* Deterministic generator: the same gate always yields the same chart. */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clampGate(g) { g = Math.floor(Number(g)); return g >= 1 && g <= 12 ? g : 1; }

  /* Difficulty rises smoothly from gate 1 to gate 12. travel = how long a spark takes from rim to ring. */
  function difficulty(gate) {
    var k = (clampGate(gate) - 1) / 11;
    return { travelMs: Math.round(1700 - 800 * k), gapMs: Math.round(980 - 500 * k), jitter: 0.18 + 0.12 * k };
  }

  /* chart(gate) -> [{ t (ms the spark must be struck), a (angle, radians) }] */
  function chart(gate) {
    gate = clampGate(gate);
    var d = difficulty(gate), rnd = mulberry32(gate * 7919 + 91717), out = [], t = LEAD_IN_MS + d.travelMs;
    while (t < DURATION_MS) {
      out.push({ t: Math.round(t), a: rnd() * Math.PI * 2 });
      t += d.gapMs * (1 - d.jitter + rnd() * d.jitter * 2);
    }
    return out;
  }

  /* Timing windows in ms. Assist mode widens them so the trial is open to everyone. */
  function windows(assist) { return assist ? { perfect: 130, good: 260, bad: 380 } : { perfect: 75, good: 150, bad: 230 }; }

  /* judge(dt) -> 'perfect' | 'good' | 'bad' | null. dt is strike time minus spark time, in ms. */
  function judge(dt, assist) {
    var w = windows(assist), a = Math.abs(dt);
    if (a <= w.perfect) return 'perfect';
    if (a <= w.good) return 'good';
    if (a <= w.bad) return 'bad';
    return null;
  }

  var POINTS = { perfect: 300, good: 100, bad: 0 };
  function multiplier(combo) { return Math.min(4, 1 + Math.floor(combo / 8)); }

  function maxScore(notes) {
    var s = 0;
    for (var i = 0; i < notes.length; i++) s += POINTS.perfect * multiplier(i);
    return s;
  }

  function gradeFor(ratio) { return ratio >= 0.9 ? 'S' : ratio >= 0.75 ? 'A' : ratio >= 0.55 ? 'B' : 'C'; }
  var GRADE_RANK = { C: 0, B: 1, A: 2, S: 3 };

  /* The state machine. now is never read inside: callers pass the timeline time t in ms. */
  function createRun(opts) {
    opts = opts || {};
    var gate = clampGate(opts.gate), assist = !!opts.assist, notes = chart(gate).map(function (n) {
      return { t: n.t, a: n.a, done: false, result: null };
    });
    var st = { gate: gate, assist: assist, score: 0, combo: 0, best: 0, strays: 0, counts: { perfect: 0, good: 0, bad: 0, miss: 0 }, ended: false };
    var w = windows(assist), max = maxScore(notes);

    function settle(result) {
      st.counts[result]++;
      if (result === 'perfect' || result === 'good') {
        st.score += POINTS[result] * multiplier(st.combo);
        st.combo++;
        if (st.combo > st.best) st.best = st.combo;
      } else st.combo = 0;
    }

    return {
      notes: notes, state: st, max: max,
      /* A strike at timeline time t: judged against the nearest unsettled spark. */
      tap: function (t) {
        if (st.ended) return null;
        var pick = null, bestAbs = 1e9;
        for (var i = 0; i < notes.length; i++) {
          if (notes[i].done) continue;
          var dt = t - notes[i].t, a = Math.abs(dt);
          if (a < bestAbs) { bestAbs = a; pick = notes[i]; }
          if (notes[i].t - t > w.bad) break;
        }
        var verdict = pick ? judge(t - pick.t, assist) : null;
        if (!verdict) { st.strays++; st.score = Math.max(0, st.score - 20); st.combo = 0; return { verdict: 'stray' }; }
        pick.done = true; pick.result = verdict; settle(verdict);
        return { verdict: verdict, note: pick };
      },
      /* Marks sparks that slipped past the ring as missed; call every frame. Returns the number newly missed. */
      advance: function (t) {
        var n = 0;
        for (var i = 0; i < notes.length; i++) {
          if (notes[i].done) continue;
          if (t - notes[i].t > w.bad) { notes[i].done = true; notes[i].result = 'miss'; settle('miss'); n++; }
          else if (notes[i].t - t > w.bad) break;
        }
        if (t >= DURATION_MS + w.bad) st.ended = true;
        return n;
      },
      summary: function () {
        var ratio = max ? Math.min(1, st.score / max) : 0, grade = gradeFor(ratio);
        return { gate: gate, assist: assist, score: st.score, max: max, ratio: ratio, grade: grade,
                 cleared: GRADE_RANK[grade] >= GRADE_RANK[CLEAR_GRADE], combo: st.best, counts: st.counts, strays: st.strays };
      }
    };
  }

  /* Per-device progress. Every storage call is guarded: private windows and blocked storage must not break the game. */
  function loadStats() {
    try { var raw = root.localStorage && root.localStorage.getItem(STORE_KEY); var o = raw ? JSON.parse(raw) : {}; return o && typeof o === 'object' ? o : {}; }
    catch (e) { return {}; }
  }
  function saveResult(sum) {
    var all = loadStats(), g = String(sum.gate), cur = all[g] || { best: 0, grade: 'C', clears: 0, plays: 0 };
    cur.plays = (cur.plays || 0) + 1;
    if (sum.cleared && !sum.assist) cur.clears = (cur.clears || 0) + 1;
    if (sum.cleared) cur.cleared = true;
    if (sum.score > (cur.best || 0)) { cur.best = sum.score; cur.grade = sum.grade; }
    all[g] = cur;
    try { root.localStorage.setItem(STORE_KEY, JSON.stringify(all)); return true; } catch (e) { return false; }
  }

  /* ---------------------------------------------------------------- the canvas game (browser only) */
  function mount(el, opts) {
    if (!root.document || !el) return null;
    opts = opts || {};
    var doc = root.document, gate = clampGate(opts.gate), colour = ELEMENT_COLOUR[GATE_ELEMENT[gate]] || '#C9A84C';
    var reduce = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var assist = false, run = null, phase = 'idle', t0 = 0, pausedAt = 0, pausedTotal = 0, raf = 0, flash = null, resultText = '';
    var sound = false, actx = null;

    el.textContent = '';
    var wrap = doc.createElement('div'); wrap.className = 'ogt';
    var canvas = doc.createElement('canvas'); canvas.className = 'ogt-canvas'; canvas.tabIndex = 0;
    canvas.setAttribute('role', 'application');
    canvas.setAttribute('aria-label', 'The Strike, Gate ' + gate + '. Press Space or Enter, or tap, as each spark crosses the ring.');
    var bar = doc.createElement('div'); bar.className = 'ogt-bar';
    var live = doc.createElement('div'); live.className = 'ogt-live'; live.setAttribute('aria-live', 'polite');
    function mkBtn(label, fn) { var b = doc.createElement('button'); b.type = 'button'; b.className = 'btn ogt-btn'; b.textContent = label; b.addEventListener('click', fn); bar.appendChild(b); return b; }
    var startBtn = mkBtn('START THE STRIKE', function () { if (phase === 'playing' || phase === 'paused') togglePause(); else begin(); });
    var assistBtn = mkBtn('ASSIST: OFF', function () { assist = !assist; assistBtn.textContent = 'ASSIST: ' + (assist ? 'ON' : 'OFF'); assistBtn.setAttribute('aria-pressed', String(assist)); });
    assistBtn.setAttribute('aria-pressed', 'false');
    assistBtn.title = 'Wider timing windows. Assisted clears open the next gate on this device but do not count as a clean clear.';
    var soundBtn = mkBtn('SOUND: OFF', function () { sound = !sound; soundBtn.textContent = 'SOUND: ' + (sound ? 'ON' : 'OFF'); soundBtn.setAttribute('aria-pressed', String(sound)); if (sound) ensureAudio(); });
    soundBtn.setAttribute('aria-pressed', 'false');
    wrap.appendChild(canvas); wrap.appendChild(bar); wrap.appendChild(live); el.appendChild(wrap);
    var ctx = canvas.getContext('2d'), W = 640, H = 400, dpr = 1;

    function size() {
      var w = Math.max(280, Math.min(720, Math.round(canvas.parentNode.clientWidth || el.clientWidth || 640)));
      dpr = Math.min(2, root.devicePixelRatio || 1); W = w; H = Math.round(w * 0.62);
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw(nowT());
    }
    var ro = root.ResizeObserver ? new root.ResizeObserver(size) : null; if (ro) ro.observe(wrap);
    root.addEventListener('resize', size);

    function ensureAudio() {
      if (actx) return; try { var AC = root.AudioContext || root.webkitAudioContext; if (AC) actx = new AC(); } catch (e) { actx = null; }
    }
    function blip(f, ms, vol) {
      if (!sound || !actx) return;
      try {
        var o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(vol || 0.05, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + ms / 1000);
        o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + ms / 1000 + 0.02);
      } catch (e) { /* audio is optional */ }
    }

    function nowT() { return phase === 'playing' ? root.performance.now() - t0 - pausedTotal : phase === 'paused' ? pausedAt - t0 - pausedTotal : 0; }
    function travel() { return difficulty(gate).travelMs * (reduce ? 1.3 : 1) * (assist ? 1.15 : 1); }

    function begin() {
      if (phase === 'playing') return;
      run = createRun({ gate: gate, assist: assist }); phase = 'playing'; t0 = root.performance.now(); pausedTotal = 0; flash = null;
      startBtn.textContent = 'PAUSE'; canvas.focus({ preventScroll: true });
      live.textContent = 'Strike as each spark crosses the ring.';
      cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    }
    function togglePause() { if (phase === 'playing') pause(); else if (phase === 'paused') resume(); }
    function pause() { if (phase !== 'playing') return; phase = 'paused'; pausedAt = root.performance.now(); startBtn.textContent = 'RESUME'; draw(nowT()); }
    function resume() { if (phase !== 'paused') return; pausedTotal += root.performance.now() - pausedAt; phase = 'playing'; startBtn.textContent = 'PAUSE'; canvas.focus({ preventScroll: true }); raf = requestAnimationFrame(loop); }

    function strike() {
      if (phase !== 'playing' || !run) return;
      var r = run.tap(nowT()); if (!r) return;
      flash = { v: r.verdict, at: root.performance.now() };
      blip(r.verdict === 'perfect' ? 880 : r.verdict === 'good' ? 660 : 220, 110, 0.05);
    }
    function onKey(e) {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (phase === 'idle' || phase === 'done') begin(); else strike(); }
      else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { e.preventDefault(); togglePause(); }
    }
    canvas.addEventListener('keydown', onKey);
    canvas.addEventListener('pointerdown', function (e) { e.preventDefault(); if (phase === 'idle' || phase === 'done') begin(); else strike(); });
    function onHide() { if (doc.hidden) pause(); }
    doc.addEventListener('visibilitychange', onHide); root.addEventListener('blur', pause);

    function finish() {
      phase = 'done'; var sum = run.summary(); saveResult(sum);
      resultText = 'GRADE ' + sum.grade + '  ' + Math.round(sum.ratio * 100) + '%';
      live.textContent = 'Gate ' + gate + ' finished. Grade ' + sum.grade + ', ' + Math.round(sum.ratio * 100) + ' percent, score ' + sum.score + ', best combo ' + sum.combo + '. ' + (sum.cleared ? 'Gate cleared.' : 'Not cleared. Reach grade B to clear.');
      startBtn.textContent = 'PLAY AGAIN';
      try { doc.dispatchEvent(new root.CustomEvent('omega:gate-trial-end', { detail: sum })); } catch (e) { /* older engines */ }
      if (typeof opts.onEnd === 'function') { try { opts.onEnd(sum); } catch (e) { /* a consumer error must not break the game */ } }
      draw(nowT());
    }

    function loop() {
      if (phase !== 'playing') return;
      var t = nowT(); run.advance(t); draw(t);
      if (run.state.ended) { finish(); return; }
      raf = requestAnimationFrame(loop);
    }

    function draw(t) {
      if (!ctx) return;
      var cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.17, rim = Math.min(W, H) * 0.46;
      var bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(W, H) * 0.7); bg.addColorStop(0, '#10131f'); bg.addColorStop(1, '#05050c');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(201,168,76,.12)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, rim, 0, Math.PI * 2); ctx.stroke();
      var pulse = reduce ? 0 : Math.sin(t / 380) * 2;
      ctx.lineWidth = 3; ctx.strokeStyle = colour; ctx.shadowColor = colour; ctx.shadowBlur = reduce ? 4 : 16;
      ctx.beginPath(); ctx.arc(cx, cy, R + pulse, 0, Math.PI * 2); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = '600 ' + Math.round(R * 0.9) + 'px Cinzel, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(gate), cx, cy + 2);
      if (run && phase !== 'idle') {
        var trv = travel();
        for (var i = 0; i < run.notes.length; i++) {
          var n = run.notes[i], ahead = n.t - t; if (n.done || ahead > trv || ahead < -300) continue;
          var p = 1 - ahead / trv, r = rim - (rim - R) * Math.max(0, Math.min(1.15, p));
          var x = cx + Math.cos(n.a) * r, y = cy + Math.sin(n.a) * r;
          ctx.fillStyle = colour; ctx.shadowColor = colour; ctx.shadowBlur = reduce ? 4 : 14; ctx.beginPath(); ctx.arc(x, y, 7 + p * 4, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
        }
        ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = '#E8DCC2'; ctx.font = '600 14px "Courier Prime", monospace';
        ctx.fillText('SCORE ' + run.state.score, 14, 12); ctx.fillText('COMBO ' + run.state.combo + '  x' + multiplier(run.state.combo), 14, 32);
        ctx.textAlign = 'right'; ctx.fillText(Math.max(0, Math.ceil((DURATION_MS - t) / 1000)) + 's', W - 14, 12);
        if (flash && root.performance.now() - flash.at < 450) {
          ctx.textAlign = 'center'; ctx.fillStyle = flash.v === 'perfect' ? '#ffe49a' : flash.v === 'good' ? '#bfe9ff' : '#ff8d8d';
          ctx.font = '700 18px "Courier Prime", monospace'; ctx.fillText(flash.v.toUpperCase(), cx, cy + R + 26);
        }
      }
      if (phase === 'idle' || phase === 'done' || phase === 'paused') {
        ctx.fillStyle = 'rgba(5,5,12,.62)'; ctx.fillRect(0, 0, W, H);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#E8DCC2'; ctx.font = '600 20px Cinzel, serif';
        ctx.fillText(phase === 'done' ? resultText : phase === 'paused' ? 'PAUSED' : 'GATE ' + gate, cx, cy - 12);
        ctx.font = '13px "Courier Prime", monospace'; ctx.fillStyle = '#b6b0a0';
        ctx.fillText(phase === 'done' ? 'Space, Enter or tap to play again' : 'Space, Enter or tap to ' + (phase === 'paused' ? 'resume' : 'begin'), cx, cy + 18);
      }
    }
    size();

    return {
      start: begin,
      destroy: function () {
        cancelAnimationFrame(raf); phase = 'idle'; doc.removeEventListener('visibilitychange', onHide); root.removeEventListener('blur', pause);
        root.removeEventListener('resize', size); if (ro) ro.disconnect(); el.textContent = '';
        if (actx && actx.close) { try { actx.close(); } catch (e) { /* ignore */ } }
      }
    };
  }

  return { mount: mount, createRun: createRun, chart: chart, judge: judge, difficulty: difficulty, windows: windows, multiplier: multiplier,
           maxScore: maxScore, gradeFor: gradeFor, loadStats: loadStats, saveResult: saveResult, CLEAR_GRADE: CLEAR_GRADE,
           DURATION_MS: DURATION_MS, STORE_KEY: STORE_KEY };
});
