/* ==========================================================================
   Ω SYD OMEGA 91717 — ONE PAUSE FOR EVERY IN-APP NUDGE (omega-nudge-pause.js)

   Intake I20. omega-reminders.js and omega-microlesson.js each keep their own on/off switch, so a member who is ill or away had to find two
   switches and turn both off, then remember to turn both back on. This is one control above them: pause for a day, a week, or until the member
   resumes. It does not touch either module's own setting, so resuming restores exactly what the member had.

   The member sets it; nothing here pauses for them. A timed pause ends by itself (paused() compares the stored end time with the clock), and the
   stored value is removed when it has passed.

   Stored in localStorage as omega_nudge_pause_until, JSON:  {"until": <epoch ms>}  or  {"until": "resume"}  (until the member resumes).
   Anything else, a past time, or unreadable storage reads as "not paused" - a broken value must never silence the platform for good.

   Consumers ask OmegaNudgePause.paused() at the moment they would speak. bg.js loads this module ahead of both consumers.
   Mount the settings card with <div data-omega-nudge-pause></div>.
   ========================================================================== */
(function () {
  'use strict';
  if (window.OmegaNudgePause) return;

  var KEY = 'omega_nudge_pause_until', DAY = 86400000;

  function read() { try { var v = localStorage.getItem(KEY); return v == null ? null : JSON.parse(v); } catch (e) { return null; } }
  function write(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function clear() { try { localStorage.removeItem(KEY); return true; } catch (e) { return false; } }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  /* {kind:'none'} | {kind:'timed', until:ms} | {kind:'resume'} */
  function state() {
    var v = read();
    if (!v || typeof v !== 'object') return { kind: 'none' };
    if (v.until === 'resume') return { kind: 'resume' };
    if (typeof v.until === 'number' && isFinite(v.until) && v.until > Date.now()) return { kind: 'timed', until: v.until };
    if (typeof v.until === 'number') clear();                // a time that has passed ends the pause
    return { kind: 'none' };
  }
  function paused() { return state().kind !== 'none'; }
  function pauseFor(days) { return write({ until: Date.now() + days * DAY }); }
  function pauseUntilResumed() { return write({ until: 'resume' }); }

  function css() {
    if (document.getElementById('omega-nudge-css')) return;
    var s = document.createElement('style'); s.id = 'omega-nudge-css';
    s.textContent =
      '.onp{margin:0 0 18px;padding:18px;border:1px solid rgba(201,168,76,.22);border-radius:14px;background:rgba(255,255,255,.02)}' +
      '.onp-k{font-family:var(--M,monospace);font-size:12px;letter-spacing:3px;color:var(--gold,#C9A84C)}' +
      '.onp-s{font-family:var(--R,sans-serif);font-size:var(--fs-3,16px);color:var(--ink,#E8E2D0);margin:8px 0 12px;line-height:1.45}' +
      '.onp-n{font-family:var(--M,monospace);font-size:12px;color:var(--muted,#9A968A);margin-top:10px;line-height:1.6}' +
      '.onp-a{display:flex;gap:10px;flex-wrap:wrap}' +
      '.onp-a button{font-family:var(--M,monospace);font-size:12px;letter-spacing:1px;padding:8px 14px;min-height:44px;border-radius:8px;cursor:pointer;' +
        'border:1px solid rgba(201,168,76,.4);color:var(--gold,#C9A84C);background:none}' +
      '.onp-a button[data-resume]{background:rgba(201,168,76,.16)}';
    document.head.appendChild(s);
  }

  function describe(st) {
    if (st.kind === 'resume') return 'Paused until you resume. No reminder or micro-lesson will appear.';
    if (st.kind === 'timed') return 'Paused until ' + new Date(st.until).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '. No reminder or micro-lesson will appear before then.';
    return 'Not paused. Reminders and micro-lessons follow their own settings below.';
  }

  function render(host) {
    while (host.firstChild) host.removeChild(host.firstChild);
    css();
    var st = state(), wrap = el('div', 'onp');
    wrap.appendChild(el('div', 'onp-k', 'PAUSE ALL NUDGES'));
    var line = el('div', 'onp-s', describe(st)); line.setAttribute('role', 'status'); wrap.appendChild(line);
    var row = el('div', 'onp-a');
    function btn(label, fn, attr) {
      var b = el('button', null, label); b.type = 'button'; if (attr) b.setAttribute(attr, '');
      b.addEventListener('click', function () { if (fn()) render(host); else line.textContent = 'This browser would not save the pause, so nothing was paused.'; });
      row.appendChild(b);
    }
    if (st.kind === 'none') {
      btn('PAUSE 1 DAY', function () { return pauseFor(1); });
      btn('PAUSE 1 WEEK', function () { return pauseFor(7); });
      btn('PAUSE UNTIL I RESUME', pauseUntilResumed);
    } else {
      btn('RESUME NOW', clear, 'data-resume');
    }
    wrap.appendChild(row);
    wrap.appendChild(el('div', 'onp-n', 'This only holds back the reminders and micro-lessons below. It does not change their own on/off settings, so resuming puts back exactly what you had. Nothing is paused unless you press a button.'));
    host.appendChild(wrap);
  }
  function mountAll() { document.querySelectorAll('[data-omega-nudge-pause]').forEach(function (h) { try { render(h); } catch (e) { console.warn('[nudge-pause]', e); } }); }

  window.OmegaNudgePause = { paused: paused, state: state, pauseFor: pauseFor, pauseUntilResumed: pauseUntilResumed, resume: clear };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountAll); else mountAll();
})();
