/* Honors, MY RECORD tab: the member's history of persisted records, newest first (moved from the retired
   achievements.html). Text nodes only. Only real rows are listed; a failed read says so instead of showing empty. */
function el(tag, cls, text) { const n = document.createElement(tag); n.className = cls; n.textContent = text; return n; }
async function bootHistory() {
  const list = document.getElementById('hist-list');
  if (!list) return;
  const say = (t) => list.replaceChildren(el('div', 'hist-empty', t));
  try {
    const sb = window.__omegaSb;
    const session = sb && (await sb.auth.getSession()).data.session;
    if (!session) return say('SIGN IN TO SEE YOUR RECORDS.');
    const uid = session.user.id;
    const res = await Promise.all([
      sb.from('task_completions').select('id,task,task_name,task_type,axis,points_earned,completed_at').eq('user_id', uid).order('completed_at', { ascending: false }).limit(200),
      sb.from('trophies').select('id,trophy_num,trophy_name,milestone,tier,earned_at').eq('user_id', uid).order('earned_at', { ascending: false }),
      sb.from('medals').select('medal_num,earned_at').eq('user_id', uid).order('earned_at', { ascending: false }),
      sb.from('certificates').select('cert_num,issued_at').eq('user_id', uid).order('issued_at', { ascending: false })
    ]);
    if (res.some((r) => r.error)) return say('YOUR HISTORY COULD NOT BE READ. NOTHING IS ASSUMED. RELOAD TO TRY AGAIN.');
    const [tasks, trophies, medals, certs] = res.map((r) => r.data || []);
    const rows = [].concat(
      tasks.map((x) => ['TASK', x.task_name || x.task || 'Verified task', [x.axis ? 'AXIS ' + String(x.axis).toUpperCase() : '', x.points_earned != null ? x.points_earned + ' POINTS' : ''].filter(Boolean).join(' \u00b7 '), x.completed_at]),
      trophies.map((x) => ['TROPHY', x.trophy_name || 'Trophy #' + x.trophy_num, [x.tier, x.milestone].filter(Boolean).join(' \u00b7 '), x.earned_at]),
      medals.map((x) => ['MEDAL', 'Medal #' + x.medal_num, '', x.earned_at]),
      certs.map((x) => ['CERTIFICATE', 'Certificate #' + x.cert_num, '', x.issued_at])
    ).sort((a, b) => new Date(b[3] || 0) - new Date(a[3] || 0));
    if (!rows.length) return say('NO RECORDS YET. COMPLETE A MISSION OR TASK AND IT APPEARS HERE.');
    list.replaceChildren(...rows.map(([kind, title, meta, date]) => {
      const row = el('div', 'hist-row', '');
      row.append(el('span', 'hist-kind', kind), el('span', 'hist-title', title),
        el('span', 'hist-meta', [meta, date ? new Date(date).toLocaleDateString() : ''].filter(Boolean).join(' \u00b7 ')));
      return row;
    }));
  } catch (e) { say('YOUR HISTORY COULD NOT BE READ. RELOAD TO TRY AGAIN.'); }
}
window.bootHistory = bootHistory;
/* Links inside this page (the Awards tab points at #record and #vault) switch tabs without a reload. */
/* A deep link lands on the tab it names, not on the page's hero above it. */
if (/^#(record|awards|vault|ascension|science)$/.test(location.hash)) {
  window.addEventListener('load', () => setTimeout(() => document.querySelector('.mtab-row')?.scrollIntoView({ block: 'start' }), 600), { once: true });
}
window.addEventListener('hashchange', () => {
  const b = document.querySelector('.mtab-btn[data-mtab="' + location.hash.slice(1).replace(/[^a-z]/g, '') + '"]');
  if (b) b.click();
});
