import { h } from './dom.js';
import * as api from './api.js';
import * as store from './store.js';
import { countUp } from './anim.js';
import { mountPrinter } from './printer.js';
import { mountIp } from './ipnet.js';
import { mountWifi } from './wifi.js';
import { mountAccounts } from './accounts.js';
import { mountAd } from './ad.js';
import { mountSwitch } from './switch.js';
import { mountNetPrinter } from './netprinter.js';
import { mountTriage } from './triage.js';

const ENGINES = { printer: mountPrinter, ip: mountIp, wifi: mountWifi, accounts: mountAccounts, ad: mountAd, switch: mountSwitch, netprinter: mountNetPrinter, triage: mountTriage };
const app = document.getElementById('app');
let exercises = [], globalStats = {}, cleanup = null, storeInfo = { persistent: true };

const dots = (n) => h('span', { class: 'dots', title: `Difficulty ${n}/3`, 'aria-label': `Difficulty ${n} of 3` },
  [1, 2, 3].map((i) => h('i', { class: i <= n ? 'on' : '' })));

function home() {
  const prog = store.progress();
  const cats = [...new Set(exercises.map((e) => e.category))];
  const done = exercises.filter((e) => prog[e.id]).length;
  app.replaceChildren(
    h('section', { class: 'hero' },
      h('h1', null, 'Fix it like a real helpdesk.'),
      h('p', null, 'Pick a ticket, diagnose the fault, and watch your fix travel through the network. Your progress lives in a SQLite database inside this browser.'),
      h('div', { class: 'meter', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': exercises.length, 'aria-valuenow': done },
        h('div', { style: `width:${exercises.length ? (done / exercises.length) * 100 : 0}%` }), h('span', null, `${done} / ${exercises.length} tickets solved`))),
    ...cats.map((cat) => h('section', null,
      h('h2', { class: 'cat' }, cat),
      h('div', { class: 'cards' }, exercises.filter((e) => e.category === cat).map((e) => {
        const p = prog[e.id], g = globalStats[e.id];
        return h('a', { class: 'card' + (p ? ' solved' : ''), href: `#/ex/${e.id}` },
          h('div', { class: 'card-top' }, dots(e.difficulty), p ? h('span', { class: 'badge-solved' }, `Best ${p.best_score}`) : h('span', { class: 'badge-new' }, 'New')),
          h('h3', null, e.title), h('p', null, e.summary),
          h('div', { class: 'card-foot' }, g ? `${g.completions} solved by learners · avg ${g.avgScore}` : 'Be the first to solve it'));
      })))));
}

function exercisePage(id) {
  const ex = exercises.find((e) => e.id === id);
  if (!ex) return notFound();
  const engine = ENGINES[ex.kind];
  const t0 = { v: Date.now() };
  let hintsUsed = 0, finished = false;
  const timer = h('span', { class: 'timer' }, '0:00');
  const tick = setInterval(() => { if (finished) return; const s = Math.floor((Date.now() - t0.v) / 1000); timer.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, 500);

  const hintList = h('ol', { class: 'hints' });
  const hintBtn = h('button', { class: 'btn', type: 'button' }, `Get a hint (−15 points)`);
  hintBtn.addEventListener('click', () => {
    if (hintsUsed >= ex.hints.length || finished) return;
    hintList.append(h('li', null, ex.hints[hintsUsed++]));
    if (hintsUsed >= ex.hints.length) { hintBtn.disabled = true; hintBtn.textContent = 'No more hints'; }
  });

  const dialog = h('dialog', { class: 'result' });
  const stage = h('div', { class: 'stage' });
  const restart = h('button', { class: 'btn', type: 'button' }, 'Restart');

  const session = {
    exercise: ex,
    finish(penalty, detail) {
      if (finished) return;
      finished = true;
      const seconds = Math.max(1, Math.round((Date.now() - t0.v) / 1000));
      const score = Math.max(10, 100 - 15 * hintsUsed - Math.round(penalty));
      store.saveAttempt({ exerciseId: ex.id, score, seconds, hints: hintsUsed, mistakes: Math.round(penalty) });
      api.postCompletion(ex.id, score).catch(() => {});
      const next = exercises[exercises.indexOf(ex) + 1];
      const scoreNum = h('span', null, '0');
      dialog.replaceChildren(
        h('h2', null, 'Ticket closed ✔'),
        h('div', { class: 'score' }, scoreNum, h('small', null, ' / 100')),
        h('p', null, `Time ${Math.floor(seconds / 60)}m ${seconds % 60}s · ${hintsUsed} hint${hintsUsed === 1 ? '' : 's'} · ${detail}`),
        h('p', { class: 'muted' }, 'Saved to the SQLite database in your browser. See it under "My data".'),
        h('div', { class: 'btnrow' },
          h('button', { class: 'btn', type: 'button', onclick: () => { dialog.close(); } }, 'Review'),
          h('button', { class: 'btn', type: 'button', onclick: () => { dialog.close(); location.hash = '#/data'; } }, 'My data'),
          next ? h('a', { class: 'btn primary', href: `#/ex/${next.id}` }, 'Next ticket →') : h('a', { class: 'btn primary', href: '#/' }, 'All tickets')));
      dialog.showModal();
      countUp(scoreNum, score);
    },
  };

  app.replaceChildren(h('div', { class: 'ex' },
    h('a', { class: 'back', href: '#/' }, '← All tickets'),
    h('header', { class: 'ticket' },
      h('div', { class: 'ticket-meta' }, h('span', { class: 'chip', 'data-cat': ex.category }, ex.category), dots(ex.difficulty), timer),
      h('h1', null, ex.title), h('p', null, ex.ticket)),
    stage,
    h('div', { class: 'helpbar' }, hintBtn, restart, hintList),
    dialog));

  const inst = engine(stage, session);
  restart.addEventListener('click', () => { finished = false; t0.v = Date.now(); hintsUsed = 0; hintList.replaceChildren(); hintBtn.disabled = false; hintBtn.textContent = 'Get a hint (−15 points)'; inst.restart(); });
  cleanup = () => { clearInterval(tick); inst.destroy(); };
}

function dataPage() {
  const result = h('div', { class: 'sqlout' });
  const ta = h('textarea', { id: 'sql', rows: '4', spellcheck: 'false', 'aria-label': 'SQL query' }, 'SELECT * FROM progress;');
  const run = () => {
    try {
      const res = store.exec(ta.value);
      if (!res.length) { result.replaceChildren(h('p', { class: 'muted' }, 'Query OK (no rows returned).')); return refresh(); }
      result.replaceChildren(...res.map((r) => table(r.columns, r.values)));
      refresh();
    } catch (e) { result.replaceChildren(h('p', { class: 'bad' }, String(e.message || e))); }
  };
  const ex = (label, sql) => h('button', { class: 'btn small', type: 'button', onclick: () => { ta.value = sql; run(); } }, label);
  const prog = h('div');
  function refresh() {
    const { columns, rows } = store.query('SELECT * FROM progress ORDER BY exercise_id');
    prog.replaceChildren(rows.length ? table(columns, rows) : h('p', { class: 'muted' }, 'No attempts yet — solve a ticket first.'));
  }
  app.replaceChildren(h('div', { class: 'data' },
    h('h1', null, 'My data'),
    h('p', null, 'This is a real SQLite database running in your browser (sql.js / WebAssembly). It is saved in this browser\'s IndexedDB — it never gets uploaded, and other visitors cannot see it.'),
    storeInfo.persistent ? null : h('p', { class: 'bad' }, 'Your browser blocks IndexedDB, so progress will be lost when you close this tab.'),
    h('h2', null, 'Progress (view)'), prog,
    h('h2', null, 'SQL console'),
    h('p', { class: 'muted' }, 'Tables: attempts · View: progress. Try your own queries.'),
    ta,
    h('div', { class: 'btnrow wrap' }, h('button', { class: 'btn primary', type: 'button', onclick: run }, 'Run (Ctrl+Enter)'),
      ex('All attempts', 'SELECT * FROM attempts ORDER BY id DESC;'),
      ex('Average score', 'SELECT ROUND(AVG(score),1) AS avg_score, COUNT(*) AS attempts FROM attempts;'),
      ex('Hint-free solves', 'SELECT exercise_id, score FROM attempts WHERE hints_used = 0;'),
      h('button', { class: 'btn small danger', type: 'button', onclick: () => { if (confirm('Delete all your attempts?')) { store.reset(); refresh(); result.replaceChildren(); } } }, 'Reset my data')),
    result));
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
  refresh();
}

function table(columns, rows) {
  return h('div', { class: 'tablewrap' }, h('table', null,
    h('thead', null, h('tr', null, columns.map((c) => h('th', null, c)))),
    h('tbody', null, rows.map((r) => h('tr', null, r.map((v) => h('td', null, v === null ? 'NULL' : String(v))))))));
}

function notFound() { app.replaceChildren(h('p', null, 'Not found. '), h('a', { href: '#/' }, 'Back to tickets')); }

function route() {
  if (cleanup) { cleanup(); cleanup = null; }
  const hash = location.hash.replace(/^#/, '') || '/';
  for (const a of document.querySelectorAll('nav a')) a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + (hash.startsWith('/data') ? '/data' : '/'));
  window.scrollTo(0, 0);
  app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter');
  const m = /^\/ex\/([\w-]+)$/.exec(hash);
  if (m) return exercisePage(m[1]);
  if (hash === '/data') return dataPage();
  return home();
}

async function boot() {
  try {
    const [info, list, stats] = await Promise.all([store.init(), api.getExercises(), api.getStats().catch(() => [])]);
    storeInfo = info; exercises = list;
    globalStats = Object.fromEntries(stats.map((s) => [s.exerciseId, s]));
    window.addEventListener('hashchange', route);
    route();
  } catch (e) {
    console.error(e);
    app.replaceChildren(h('p', { class: 'bad' }, 'Could not start: ' + e.message));
  }
}
boot();
