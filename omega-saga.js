/* omega-saga.js : the reader behind saga.html (THE TWELVE GATES, Season One).

   Reads /omega-saga.json and renders: the Episode 1 animatic player, the twelve gate cards, the trial section
   (omega-gate-trial.js), the side stories and the season slate. All text goes in through textContent and DOM calls; no markup is ever built from strings.

   Gate rule, shown to the member and implemented in gateOpen(): Gate 1 is open. Gate N opens when the member has
   cleared the trial of Gate N-1 on this device, or when their recorded completions reach 3 per earlier gate.
   Recorded completions are read-only from public.task_completions for the signed-in member; if that read is
   unavailable the page says so and uses the device record alone. Nothing is invented. */
(function () {
  'use strict';
  var doc = document, ART = '/assets/agents/', KEY = 'omega_saga_v1';
  var SB_URL = 'https://ydqhzvvoyufiiqvzcjns.supabase.co', SB_KEY = 'sb_publishable_9KlhhnvRs4OKgw6nxXHmYw_GxszJ46q';
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var saga = null, real = { state: 'pending', count: 0 }, selectedGate = 1, trial = null, player = null, current = 0;

  function $(id) { return doc.getElementById(id); }
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function clear(n) { while (n && n.firstChild) n.removeChild(n.firstChild); }
  function safeArt(id) { return /^[a-z0-9-]+$/.test(String(id)) ? String(id) : 'ensemble'; }
  function words(s) { return String(s).trim().split(/\s+/).length; }

  /* ---- device progress (every storage call guarded) */
  function loadLocal() { try { var o = JSON.parse(window.localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function saveLocal(o) { try { window.localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* private window: progress simply is not kept */ } }
  function trialStats() { return window.OmegaGateTrial ? window.OmegaGateTrial.loadStats() : {}; }
  function cleared(n) { var s = trialStats()[String(n)]; return !!(s && s.cleared); }
  function gateOpen(n) {
    if (n <= 1) return true;
    if (cleared(n - 1)) return true;
    return real.state === 'ok' && real.count >= (saga.progress.per_gate || 3) * (n - 1);
  }

  /* ---- recorded completions: read-only, same client pattern as the existing pages (gaming.html) */
  function loadReal() {
    return import('/vendor/supabase-js.js').then(function (mod) {
      var sb = window.__omegaSb || (window.__omegaSb = mod.createClient(SB_URL, SB_KEY));
      return sb.auth.getSession().then(function (s) {
        var sess = s && s.data && s.data.session;
        if (!sess) return { state: 'signed-out', count: 0 };
        return sb.from('task_completions').select('id', { count: 'exact', head: true }).eq('user_id', sess.user.id).then(function (r) {
          if (r.error) return { state: 'error', count: 0 };
          return { state: 'ok', count: r.count || 0 };
        });
      });
    }).catch(function () { return { state: 'error', count: 0 }; });
  }

  /* ---- Episode 1 player */
  var AC = null, drone = null;
  function droneTo(freq, on) {
    if (!on) { if (drone) { try { drone.g.gain.setTargetAtTime(0.0001, AC.currentTime, 0.4); } catch (e) { /* ignore */ } } return; }
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (!drone) {
        var g = AC.createGain(), a = AC.createOscillator(), b = AC.createOscillator();
        g.gain.value = 0.0001; a.type = 'sine'; b.type = 'sine'; a.connect(g); b.connect(g); g.connect(AC.destination); a.start(); b.start();
        drone = { g: g, a: a, b: b };
      }
      drone.a.frequency.setTargetAtTime(freq, AC.currentTime, 0.8); drone.b.frequency.setTargetAtTime(freq * 1.5, AC.currentTime, 0.8);
      drone.g.gain.setTargetAtTime(0.035, AC.currentTime, 0.6);
    } catch (e) { /* sound is optional */ }
  }

  function buildPlayer(host, ep) {
    clear(host);
    var scenes = ep.scenes, idx = 0, playing = false, timer = 0, narrate = false, sound = false, layerFlip = false, anim = null, ended = false;
    var canSpeak = !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
    var stage = el('div', 'sg-stage'), l1 = el('img', 'sg-layer'), l2 = el('img', 'sg-layer'), cap = el('div', 'sg-cap');
    var capTitle = el('div', 'sg-cap-title'), capText = el('p', 'sg-cap-text'); cap.appendChild(capTitle); cap.appendChild(capText); cap.setAttribute('data-no-clamp', ''); /* omega-readmore.js folds long paragraphs; narration is the content and must stay whole */
    [l1, l2].forEach(function (l) { l.alt = ''; l.decoding = 'async'; l.draggable = false; });
    var bar = el('div', 'sg-bar'), fill = el('div', 'sg-bar-fill'); bar.appendChild(fill);
    var live = el('div', 'sg-live'); live.setAttribute('aria-live', 'polite'); live.setAttribute('role', 'status');
    var frame = el('div', 'sg-frame'); frame.appendChild(l1); frame.appendChild(l2); frame.appendChild(bar);
    stage.appendChild(frame); stage.appendChild(cap);
    var ctl = el('div', 'sg-ctl'), dots = el('div', 'sg-dots');
    function btn(label, fn, extra) { var b = el('button', 'btn sg-btn' + (extra ? ' ' + extra : ''), label); b.type = 'button'; b.addEventListener('click', fn); ctl.appendChild(b); return b; }
    var prev = btn('PREVIOUS', function () { go(idx - 1, true); });
    var play = btn('PLAY EPISODE', function () { toggle(); }, 'btn-fill');
    var next = btn('NEXT', function () { go(idx + 1, true); });
    var snd = btn('SOUND: OFF', function () { sound = !sound; snd.textContent = 'SOUND: ' + (sound ? 'ON' : 'OFF'); snd.setAttribute('aria-pressed', String(sound)); droneTo(scenes[idx].drone || 110, sound); });
    snd.setAttribute('aria-pressed', 'false');
    var nar = null;
    if (canSpeak) { nar = btn('NARRATE: OFF', function () { narrate = !narrate; nar.textContent = 'NARRATE: ' + (narrate ? 'ON' : 'OFF'); nar.setAttribute('aria-pressed', String(narrate)); if (!narrate) stopSpeech(); else if (playing) speak(); }); nar.setAttribute('aria-pressed', 'false'); }
    ctl.appendChild(dots);
    scenes.forEach(function (s, i) { var d = el('button', 'sg-dot'); d.type = 'button'; d.setAttribute('aria-label', 'Scene ' + (i + 1) + ': ' + s.title); d.addEventListener('click', function () { go(i, true); }); dots.appendChild(d); });
    var tail = el('div', 'sg-tail'); tail.hidden = true;
    host.appendChild(stage); host.appendChild(ctl); host.appendChild(live); host.appendChild(tail);
    stage.tabIndex = 0; stage.setAttribute('aria-label', 'Episode ' + ep.n + ' player. Left and right arrows change scene, space plays or pauses.');
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1, true); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1, true); }
      else if (e.key === ' ') { e.preventDefault(); toggle(); }
    });

    function setImg(img, id) {
      id = safeArt(id);
      if (id === 'ensemble') { img.src = ART + 'ensemble-960.webp'; img.srcset = ART + 'ensemble-640.webp 640w, ' + ART + 'ensemble-960.webp 960w, ' + ART + 'ensemble-1280.webp 1280w'; }
      else { img.src = ART + id + '-960.webp'; img.srcset = ART + id + '-640.webp 640w, ' + ART + id + '-960.webp 960w'; }
      img.sizes = '(max-width: 900px) 96vw, 880px';
    }
    function stopSpeech() { try { if (canSpeak) window.speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
    function dwell(s) { return Math.max(s.ms, words(s.narration) * 290); }
    function speak() {
      if (!canSpeak || !narrate) return;
      stopSpeech();
      var parts = scenes[idx].narration.match(/[^.!?]+[.!?]+/g) || [scenes[idx].narration], my = idx, i = 0;
      (function say() {
        if (!playing || !narrate || my !== idx) return;
        if (i >= parts.length) { clearTimeout(timer); timer = setTimeout(function () { if (playing && my === idx) go(idx + 1, false); }, 900); return; }
        var u = new window.SpeechSynthesisUtterance(parts[i++].trim()); u.rate = 0.92; u.pitch = 0.9; u.lang = 'en-US';
        u.onend = say; u.onerror = function () { /* fall back to the reading-time timer already armed */ };
        try { window.speechSynthesis.speak(u); } catch (e) { /* ignore */ }
      })();
    }
    function schedule() {
      clearTimeout(timer); if (!playing) return;
      var d = dwell(scenes[idx]);
      /* With narration on, speech ends the scene; the timer is only a safety net. */
      timer = setTimeout(function () { if (playing) go(idx + 1, false); }, narrate ? d + 12000 : d);
      if (!reduce) { try { fill.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: d, easing: 'linear', fill: 'forwards' }); } catch (e) { /* ignore */ } }
    }
    function go(i, manual) {
      if (i < 0) i = 0;
      if (i >= scenes.length) { finish(); return; }
      idx = i; ended = false; tail.hidden = true; stopSpeech();
      var s = scenes[i], inL = layerFlip ? l1 : l2, outL = layerFlip ? l2 : l1; layerFlip = !layerFlip;
      setImg(inL, s.art); inL.alt = s.alt; inL.classList.add('on'); outL.classList.remove('on');
      if (anim) { try { anim.cancel(); } catch (e) { /* ignore */ } }
      if (!reduce) { try { anim = inL.animate([{ transform: 'scale(1) translate(0,0)' }, { transform: 'scale(1.1) translate(-1.2%,-0.8%)' }], { duration: dwell(s) + 1500, easing: 'ease-out', fill: 'forwards' }); } catch (e) { /* ignore */ } }
      capTitle.textContent = (i + 1) + ' / ' + scenes.length + '  ' + s.title; capText.textContent = s.narration;
      live.textContent = 'Scene ' + (i + 1) + ' of ' + scenes.length + ': ' + s.title + '.';
      Array.prototype.forEach.call(dots.children, function (d, k) { d.classList.toggle('on', k === i); d.setAttribute('aria-current', k === i ? 'true' : 'false'); });
      prev.disabled = i === 0; next.textContent = i === scenes.length - 1 ? 'END' : 'NEXT';
      if (sound) droneTo(s.drone || 110, true);
      if (playing) { schedule(); speak(); } else if (manual) { clearTimeout(timer); }
    }
    function toggle() {
      if (ended) { go(0, false); playing = true; play.textContent = 'PAUSE'; schedule(); speak(); return; }
      playing = !playing; play.textContent = playing ? 'PAUSE' : 'RESUME';
      if (playing) { schedule(); speak(); } else { clearTimeout(timer); stopSpeech(); }
    }
    function finish() {
      playing = false; ended = true; clearTimeout(timer); stopSpeech(); play.textContent = 'WATCH AGAIN'; droneTo(0, false);
      var p = loadLocal(); p.watched = p.watched || {}; p.watched[ep.n] = true; saveLocal(p);
      clear(tail); tail.hidden = false;
      tail.appendChild(el('div', 'sg-stinger-k', 'AFTER THE CREDITS'));
      tail.appendChild(el('p', 'sg-stinger', ep.stinger));
      var cta = el('button', 'btn btn-fill sg-btn', ep.cta.label); cta.type = 'button';
      cta.addEventListener('click', function () { if (ep.n > 1 && ep.cta && ep.cta.gate && gateOpen(ep.cta.gate)) { selectGate(ep.cta.gate, true); return; } var t = $('saga-trial'); if (t) { t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); var c = t.querySelector('canvas'); if (c) c.focus({ preventScroll: true }); } });
      tail.appendChild(cta);
      live.textContent = 'Episode ended. ' + ep.stinger;
      renderGates();
    }
    go(0, false);
    function onHide() { if (doc.hidden && playing) toggle(); }
    doc.addEventListener('visibilitychange', onHide);
    return { stop: function () { playing = false; clearTimeout(timer); stopSpeech(); droneTo(0, false); doc.removeEventListener('visibilitychange', onHide); if (anim) { try { anim.cancel(); } catch (e) { /* ignore */ } } } };
  }

  /* ---- gates, trial, side stories, slate */
  function renderProgress() {
    var host = $('saga-progress'); if (!host) return; clear(host);
    var open = 0, clears = 0, g;
    for (g = 1; g <= 12; g++) { if (gateOpen(g)) open++; if (cleared(g)) clears++; }
    var line = el('div', 'sg-prog-line');
    line.appendChild(el('span', 'sg-prog-k', 'GATES OPEN'));
    line.appendChild(el('span', 'sg-prog-v', open + ' / 12'));
    line.appendChild(el('span', 'sg-prog-k', 'TRIALS CLEARED ON THIS DEVICE'));
    line.appendChild(el('span', 'sg-prog-v', clears + ' / 12'));
    line.appendChild(el('span', 'sg-prog-k', 'RECORDED COMPLETIONS'));
    line.appendChild(el('span', 'sg-prog-v', real.state === 'ok' ? String(real.count) : real.state === 'signed-out' ? 'sign in to count' : real.state === 'pending' ? 'checking' : 'unavailable'));
    host.appendChild(line);
    host.appendChild(el('p', 'sg-fine', saga.progress.rule));
  }

  function renderGates() {
    var host = $('saga-gates'); if (!host) return; clear(host); renderProgress();
    var stats = trialStats();
    saga.gates.forEach(function (g) {
      var open = gateOpen(g.n), card = el('article', 'sg-gate' + (open ? ' open' : ' sealed'));
      card.setAttribute('data-element', g.element.toLowerCase());
      var head = el('div', 'sg-gate-head'); head.appendChild(el('span', 'sg-gate-n', String(g.n))); head.appendChild(el('span', 'sg-gate-name', g.gate));
      card.appendChild(head);
      if (!open) {
        card.appendChild(el('p', 'sg-gate-sealed', 'SEALED'));
        card.appendChild(el('p', 'sg-fine', g.n === 2 ? 'Clear the trial of Gate 1, or record three completions, to open this gate.' : 'Open Gate ' + (g.n - 1) + ' first.'));
        host.appendChild(card); return;
      }
      card.appendChild(el('div', 'sg-gate-who', g.agent + '  /  ' + g.sign + '  /  ' + g.god + '  /  ' + g.element));
      card.appendChild(el('p', 'sg-gate-line', '"' + g.line + '"'));
      var dl = el('dl', 'sg-gate-dl');
      [['WANTS', g.want], ['WOUND', g.wound], ['FLAW', g.flaw]].forEach(function (r) { dl.appendChild(el('dt', null, r[0])); dl.appendChild(el('dd', null, r[1])); });
      card.appendChild(dl);
      var s = stats[String(g.n)];
      card.appendChild(el('p', 'sg-gate-best', s ? 'BEST ' + s.best + '  GRADE ' + s.grade + (s.cleared ? '  CLEARED' : '') : 'NOT YET PLAYED'));
      var row = el('div', 'sg-gate-row');
      var b = el('button', 'btn sg-btn', 'PLAY THE STRIKE'); b.type = 'button'; b.addEventListener('click', function () { selectGate(g.n, true); }); row.appendChild(b);
      if (g.trial && g.trial.kind === 'existing') { var a = el('a', 'btn sg-btn', g.trial.label); a.href = g.trial.href; row.appendChild(a); }
      card.appendChild(row);
      host.appendChild(card);
    });
  }

  function selectGate(n, scroll) {
    selectedGate = n; var host = $('saga-trial-mount'), title = $('saga-trial-title'), g = saga.gates[n - 1];
    if (title) title.textContent = 'GATE ' + n + '  ' + g.gate.toUpperCase();
    if (trial && trial.destroy) trial.destroy();
    var res = $('saga-trial-result'); if (res) clear(res);
    if (window.OmegaGateTrial && host) trial = window.OmegaGateTrial.mount(host, { gate: n, onEnd: onTrialEnd });
    if (scroll && $('saga-trial')) $('saga-trial').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  function onTrialEnd(sum) {
    renderGates();
    var res = $('saga-trial-result'); if (!res) return; clear(res);
    var g = saga.gates[sum.gate - 1];
    res.appendChild(el('p', 'sg-result', 'GATE ' + sum.gate + '  GRADE ' + sum.grade + '  ' + Math.round(sum.ratio * 100) + '%  BEST COMBO ' + sum.combo + (sum.cleared ? (sum.assist ? '  CLEARED WITH ASSIST' : '  CLEARED') : '  NOT CLEARED, REACH GRADE B')));
    if (sum.cleared && sum.gate < 12) res.appendChild(el('p', 'sg-fine', 'Gate ' + (sum.gate + 1) + ' is now open on this device: ' + saga.gates[sum.gate].gate + '.'));
    var text = 'THE TWELVE GATES  Gate ' + sum.gate + ' (' + g.gate + ')  Grade ' + sum.grade + ' ' + Math.round(sum.ratio * 100) + '%  ' + location.origin + '/saga.html';
    var cp = el('button', 'btn sg-btn', 'COPY RESULT'); cp.type = 'button'; var note = el('span', 'sg-fine', '');
    cp.addEventListener('click', function () {
      if (!navigator.clipboard || !navigator.clipboard.writeText) { note.textContent = ' Copy is not available in this browser.'; return; }
      navigator.clipboard.writeText(text).then(function () { note.textContent = ' Copied.'; }, function () { note.textContent = ' Copy was blocked by the browser.'; });
    });
    res.appendChild(cp); res.appendChild(note);
  }

  function renderStatic() {
    var t = $('saga-thirteenth'); if (t) { clear(t); t.appendChild(el('h3', 'sg-h3', saga.thirteenth.title.toUpperCase())); t.appendChild(el('p', 'sg-p', saga.thirteenth.text)); }
    var h = $('saga-hush'); if (h) { clear(h); h.appendChild(el('h3', 'sg-h3', saga.hush.title.toUpperCase())); h.appendChild(el('p', 'sg-p', saga.hush.text)); }
    var a = $('saga-acts'); if (a) { clear(a); saga.season.acts.forEach(function (x) { var c = el('div', 'sg-act'); c.appendChild(el('div', 'sg-act-k', 'ACT ' + x.n + '  GATES ' + x.gates[0] + ' TO ' + x.gates[x.gates.length - 1])); c.appendChild(el('div', 'sg-act-t', x.title)); c.appendChild(el('p', 'sg-fine', x.beat)); a.appendChild(c); }); }
    var sd = $('saga-side'); if (sd) { clear(sd); saga.side_stories.forEach(function (s) { var c = el('a', 'sg-side'); c.href = s.href; c.appendChild(el('span', 'sg-side-t', s.title)); c.appendChild(el('span', 'sg-side-s', s.state)); c.appendChild(el('span', 'sg-fine', s.note)); sd.appendChild(c); }); }
    var sl = $('saga-slate'); if (sl) { clear(sl); saga.slate.forEach(function (s) { var c = el('div', 'sg-slate'); c.appendChild(el('div', 'sg-slate-k', s.phase.toUpperCase() + '  ' + s.status.toUpperCase())); c.appendChild(el('div', 'sg-slate-t', s.title)); c.appendChild(el('p', 'sg-fine', s.note + '  Released: ' + s.released + ' of ' + s.episodes + '.')); sl.appendChild(c); }); }
    var tt = $('saga-title'); if (tt) tt.textContent = saga.title;
    var lg = $('saga-logline'); if (lg) lg.textContent = saga.season.logline;
    var st = $('saga-season'); if (st) st.textContent = 'SEASON ' + saga.season.n + '  ' + saga.season.title.toUpperCase();
  }

  /* ---- which episode is on screen. Only saga.episodes (the RELEASED ones) is ever read here; drafts are kept
     under a different key of the same file and nothing on this page may touch them (scripts/tests/test_saga.py pins that). */
  var NUM = ['zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
  function runSeconds(ep) { var t = 0; ep.scenes.forEach(function (s) { t += Math.max(s.ms, words(s.narration) * 290); }); return t / 1000; }
  function episodeMeta(ep) {
    var n = ep.scenes.length, m = Math.max(1, Math.round(runSeconds(ep) / 60));
    return (NUM[n] || String(n)) + ' scene' + (n === 1 ? '' : 's') + ', about ' + (NUM[m] ? NUM[m].toLowerCase() : String(m)) + ' minute' + (m === 1 ? '' : 's') +
      '. Sound and narration are off until you turn them on. Narration uses your browser\'s built-in voice.';
  }
  function showEpisode(i) {
    var ep = saga.episodes[i], host = $('saga-player'); if (!ep || !host) return;
    if (player) player.stop();
    current = i;
    var h = $('ep1-h'); if (h) h.textContent = 'EPISODE ' + ep.n + ' \u00a0' + ep.title.toUpperCase();
    var m = $('saga-ep-meta'); if (m) m.textContent = episodeMeta(ep);
    player = buildPlayer(host, ep);
    var pk = $('saga-episodes');
    if (pk) Array.prototype.forEach.call(pk.querySelectorAll('button'), function (b, k) { b.setAttribute('aria-pressed', String(k === i)); b.classList.toggle('btn-fill', k === i); });
  }
  function renderEpisodePicker() {
    var host = $('saga-player'); if (!host || !host.parentNode) return;
    var old = $('saga-episodes'); if (old) old.parentNode.removeChild(old);
    if (saga.episodes.length < 2) return;                 /* one released episode: the page is exactly what it was */
    var pk = el('div', 'sg-ctl'); pk.id = 'saga-episodes'; pk.setAttribute('role', 'group'); pk.setAttribute('aria-label', 'Choose an episode');
    saga.episodes.forEach(function (ep, k) {
      var b = el('button', 'btn sg-btn', 'EPISODE ' + ep.n); b.type = 'button'; b.title = ep.title;
      b.addEventListener('click', function () { if (k !== current) showEpisode(k); });
      pk.appendChild(b);
    });
    host.parentNode.insertBefore(pk, host);
  }

  function fail(msg) { var h = $('saga-player'); if (h) { clear(h); h.appendChild(el('p', 'sg-fine', msg)); } }

  function init() {
    fetch('/omega-saga.json').then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }).then(function (d) {
      saga = d; renderStatic(); renderEpisodePicker(); showEpisode(0); renderGates();
      var open = 1; for (var g = 1; g <= 12; g++) if (gateOpen(g)) open = g;
      selectGate(open, false);
      loadReal().then(function (r) { real = r; renderGates(); });
    }).catch(function () { fail('The saga could not be loaded. Check your connection and reload.'); });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
  window.OmegaSaga = { gateOpen: function (n) { return saga ? gateOpen(n) : n <= 1; } };
})();
