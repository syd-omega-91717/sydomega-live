/* ==========================================================================
   Ω SYD OMEGA 91717 — omega-life-stats.js  (life.html only)

   YOUR NUMBERS: statistics over the member's own public.life_entries, drawn
   under the daily log. omega-life-log.js owns the rows and the ten kinds and
   publishes both with the 'omega:life-rows' event; this file only reads them.
   No queries, no writes, nothing leaves the page, no AI.

   HONESTY (CLAUDE.md 8.1 class 9). A day with no entry is unknown, never zero.
   A figure appears only when enough days support it: 3 logged days for an
   average, 3 in each week for a comparison, 5 on each side for a pattern. A
   pattern is stated as something seen in the entries, never as a cause.
   ========================================================================== */
(function (root) {
  'use strict';
  var AVG_MIN = 3, SIDE_MIN = 5;
  /* Kinds where the week is best read as a total; the rest as an average per logged day. */
  var TOTAL = { workout: 1, meditate: 1, breath: 1, gratitude: 1, habit: 1 };

  function dayNum(s) { var p = String(s).split('-'); return Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000); }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function mean(a) { return a.length ? sum(a) / a.length : null; }

  /* rows -> { kind: { dayNumber: value } }, one value per day, by the kind's own rule. */
  function daily(rows, kinds) {
    var how = {}, raw = {}, out = {};
    kinds.forEach(function (d) { how[d.k] = d.agg; });
    rows.forEach(function (r) {
      var v = r.value == null || r.value === '' ? NaN : +r.value;
      if (!how[r.kind] || !isFinite(v)) return;
      var k = raw[r.kind] || (raw[r.kind] = {}), n = dayNum(r.day);
      (k[n] || (k[n] = [])).push({ v: v, at: String(r.created_at || '') });
    });
    Object.keys(raw).forEach(function (kind) {
      out[kind] = {};
      Object.keys(raw[kind]).forEach(function (n) {
        var list = raw[kind][n].slice().sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
        var vals = list.map(function (x) { return x.v; });
        out[kind][n] = how[kind] === 'last' ? vals[vals.length - 1] : how[kind] === 'avg' ? mean(vals) : sum(vals);
      });
    });
    return out;
  }

  function span(map, from, to) {
    var out = [];
    for (var n = from; n <= to; n++) if (map && map[n] !== undefined) out.push(map[n]);
    return out;
  }

  /* One pattern: mood on days where `test` holds against days where it does not. test returns null for unknown. */
  function pattern(mood, from, to, test, yes, no) {
    var a = [], b = [];
    for (var n = from; n <= to; n++) {
      if (!mood || mood[n] === undefined) continue;
      var t = test(n);
      if (t === true) a.push(mood[n]); else if (t === false) b.push(mood[n]);
    }
    return { yes: yes, no: no, a: mean(a), na: a.length, b: mean(b), nb: b.length, ready: a.length >= SIDE_MIN && b.length >= SIDE_MIN };
  }

  /* compute(rows, kinds, today 'YYYY-MM-DD') -> plain data; no DOM. */
  function compute(rows, kinds, today) {
    var d = daily(rows || [], kinds), t = dayNum(today), from = t - 29;
    var perDay = [];
    for (var n = from; n <= t; n++) {
      var c = 0;
      kinds.forEach(function (k) { if (d[k.k] && d[k.k][n] !== undefined) c++; });
      perDay.push(c);
    }
    var out = { perDay: perDay, days: perDay.filter(Boolean).length, kinds: [], patterns: [] };
    kinds.forEach(function (k) {
      var month = span(d[k.k], from, t);
      if (!month.length) return;
      var week = span(d[k.k], t - 6, t), prev = span(d[k.k], t - 13, t - 7), total = !!TOTAL[k.k];
      var read = total ? sum : mean;
      out.kinds.push({
        k: k.k, label: k.label, unit: k.unit, total: total,
        week: week.length >= (total ? 1 : AVG_MIN) ? read(week) : null,
        delta: week.length >= AVG_MIN && prev.length >= AVG_MIN ? read(week) - read(prev) : null,
        month: month.length >= AVG_MIN ? read(month) : null,
        logged: month.length,
        low: Math.min.apply(null, month), high: Math.max.apply(null, month)
      });
    });
    var mood = d.mood, older = t - 89;
    if (mood) {
      out.patterns.push(pattern(mood, older, t, function (n) { return d.sleep && d.sleep[n] !== undefined ? d.sleep[n] >= 7 : null; },
        'you slept 7 hours or more', 'you slept under 7 hours'));
      out.patterns.push(pattern(mood, older, t, function (n) { return !!(d.workout && d.workout[n] !== undefined); },
        'you logged training', 'you logged none'));
      out.patterns.push(pattern(mood, older, t, function (n) { return d.water && d.water[n] !== undefined ? d.water[n] >= 2000 : null; },
        'you logged 2000 ml of water or more', 'you logged less'));
    }
    return out;
  }

  if (typeof module === 'object' && module.exports) module.exports = { compute: compute };
  if (!root || !root.document) return;

  var doc = root.document;
  function el(tag, cls, text, parent) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function fmt(v) {
    if (v == null || !isFinite(v)) return '—';
    var r = Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 10) / 10;
    return Math.abs(r) >= 10000 ? (Math.round(r / 100) / 10) + 'k' : String(r);
  }
  function style() {
    if (doc.getElementById('ols-style')) return;
    var s = el('style', null, [
      '.ols{margin:0 0 28px;display:grid;gap:14px}',
      '.ols h2{font-family:var(--D,serif);letter-spacing:.12em;font-size:1rem;margin:0;color:var(--gold,#d4af37)}',
      '.ols p{margin:0;font-family:var(--R,sans-serif);font-size:var(--fs-2,14px);line-height:1.5;color:var(--ink,#eee)}',
      '.ols .ols-note{color:var(--muted,#9aa);font-size:var(--fs-1,12px)}',
      '.ols-strip{display:grid;grid-template-columns:repeat(30,minmax(0,1fr));gap:2px;height:44px;align-items:end}',
      '.ols-strip i{display:block;min-height:3px;border-radius:2px;background:rgba(255,255,255,.12)}',
      '.ols-strip i.on{background:linear-gradient(180deg,var(--cyan,#00e5ff),var(--gold,#d4af37))}',
      '.ols-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}',
      '.ols-card{padding:14px;border-radius:14px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.035);display:grid;gap:4px;align-content:start}',
      '.ols-card h3{margin:0;font-family:var(--M,monospace);font-size:var(--fs-1,12px);letter-spacing:.16em;color:var(--muted,#9aa)}',
      '.ols-big{font-family:var(--R,sans-serif);font-size:var(--fs-5,28px);font-weight:700;line-height:1.1;color:var(--ink,#eee)}',
      '.ols-big small{font-size:var(--fs-1,12px);font-weight:400;margin-left:4px;color:var(--muted,#9aa)}',
      '.ols-line{font-family:var(--M,monospace);font-size:var(--fs-1,12px);color:var(--muted,#9aa)}'
    ].join(''), doc.head);
    s.id = 'ols-style';
  }

  function render(host, s) {
    host.textContent = '';
    host.className = 'ols';
    el('h2', null, 'YOUR NUMBERS', host);
    var ready = s.patterns.filter(function (p) { return p.ready; });
    if (!s.kinds.length) {
      el('p', null, 'No entries in the last 30 days. Log something above and your numbers appear here.', host);
      if (ready.length) patterns(host, ready);
      el('p', 'ols-note', 'An average needs 3 logged days, a week-on-week change 3 days in each week, a pattern 5 days on each side.', host);
      return;
    }
    el('p', null, 'You logged something on ' + s.days + ' of the last 30 days.', host);
    var strip = el('div', 'ols-strip', null, host), max = Math.max.apply(null, s.perDay.concat(1));
    strip.setAttribute('role', 'img');
    strip.setAttribute('aria-label', 'Kinds logged per day over the last 30 days; ' + s.days + ' days have entries');
    s.perDay.forEach(function (c) { var i = el('i', c ? 'on' : null, null, strip); i.style.height = (c ? Math.max(20, c / max * 100) : 7) + '%'; });
    var grid = el('div', 'ols-grid', null, host);
    s.kinds.forEach(function (k) {
      var card = el('article', 'ols-card', null, grid);
      el('h3', null, k.label, card);
      var big = el('div', 'ols-big', fmt(k.week), card);
      big.appendChild(doc.createTextNode(' '));
      el('small', null, k.week == null ? (k.total ? 'nothing this week' : 'needs 3 days this week') : k.unit + (k.total ? ' this week' : ' avg this week'), big);
      el('div', 'ols-line', k.delta == null ? 'no week to compare yet' :
        (Math.abs(k.delta) < 0.05 ? 'same as the week before' : (k.delta > 0 ? '▲ ' : '▼ ') + fmt(Math.abs(k.delta)) + ' vs week before'), card);
      el('div', 'ols-line', '30 days: ' + (k.month == null ? '' : fmt(k.month) + (k.total ? ' total · ' : ' avg · ')) + k.logged + (k.logged === 1 ? ' day' : ' days') + ' logged', card);
      if (k.logged >= AVG_MIN && !k.total) el('div', 'ols-line', 'range ' + fmt(k.low) + ' to ' + fmt(k.high), card);
    });
    patterns(host, ready);
  }

  function patterns(host, ready) {
    ready.forEach(function (p) {
      /* Under half a point on a ten-point scale is not worth calling a difference. */
      el('p', null, 'Mood averaged ' + fmt(p.a) + ' on days ' + p.yes + ' (' + p.na + ' days) and ' + fmt(p.b) + ' when ' + p.no + ' (' + p.nb + ' days)' +
        (Math.abs(p.a - p.b) < 0.5 ? ': about the same.' : '.'), host);
    });
    el('p', 'ols-note', ready.length ? 'Patterns in your own entries over 90 days. They do not show that one causes the other.' :
      'Patterns appear once mood and sleep, training or water are logged on 5 days each side.', host);
  }

  doc.addEventListener('omega:life-rows', function (e) {
    var host = doc.querySelector('[data-omega-life-stats]');
    if (!host || !e.detail) return;
    style();
    render(host, compute(e.detail.rows, e.detail.kinds, e.detail.today));
  });
})(typeof window === 'object' ? window : null);
