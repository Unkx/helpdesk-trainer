import { h, svg } from './dom.js';
import { ring } from './anim.js';

// Data-driven "inspect, then fix" ticket. data = { device, screen: { broken: [...], fixed: [...] }, needs: [fixIds], actions: [...] }
// action = { id, kind: 'check' | 'fix', label, result, harm?: number }  (harm = penalty for a risky or wrong fix)
export function mountTriage(stage, session) {
  const d = session.exercise.data;
  const needs = new Set(d.needs);
  let fixed, harm, wrong, done, busy, checks;
  const reset = () => { fixed = new Set(); harm = 0; wrong = 0; done = false; busy = false; checks = 0; };
  reset();

  const lines = (arr, cls) => arr.map((t, i) => `<text x="64" y="${92 + i * 24}" class="${cls}" font-size="15" font-family="Consolas,monospace">${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`).join('');
  const scene = svg(`<rect width="760" height="300" fill="#0f1a40" rx="14"/>
<rect x="40" y="36" width="680" height="200" rx="12" fill="#070d24" stroke="#6d7fb5" stroke-width="4"/>
<text x="64" y="64" fill="#9fb0dc" font-size="14">${d.device}</text>
<g id="screen"></g><g id="fx2"></g><g id="badges"></g>
<rect x="340" y="236" width="80" height="14" fill="#6d7fb5"/><rect x="290" y="250" width="180" height="10" rx="5" fill="#6d7fb5"/>`,
  { viewBox: '0 0 760 300', class: 'scene', role: 'img', 'aria-label': d.device });
  const $ = (id) => scene.querySelector('#' + id);
  const screen = (arr, ok) => { $('screen').replaceChildren(...svg(`<g>${lines(arr, ok ? 'ok' : 'bad')}</g>`).childNodes); };

  const log = h('ul', { class: 'log', 'aria-live': 'polite' });
  const say = (m, k = 'info') => log.prepend(h('li', { class: k }, m));
  const shuffled = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const group = (title, kind) => [h('h3', null, title), h('div', { class: 'btnrow wrap' }, (kind === 'fix' ? shuffled : (x) => x)(d.actions.filter((a) => a.kind === kind)).map((a) =>
    h('button', { class: 'btn small', type: 'button', 'data-act': a.id }, a.label)))];

  stage.append(h('div', { class: 'stage-grid' }, h('div', { class: 'scene-wrap' }, scene, h('h3', null, 'What the user sees'), h('p', { class: 'muted' }, d.symptom)),
    h('div', { class: 'panel' }, ...group('Check', 'check'), ...group('Fix', 'fix'), h('h3', null, 'Your notes'), log)));
  screen(d.screen.broken, false);

  function pulse(good) { ring($('fx2'), { x: 380, y: 136 }, good); }
  const click = (e) => {
    const t = e.target.closest('[data-act]'); if (!t || busy || done) return;
    const a = d.actions.find((x) => x.id === t.dataset.act);
    if (a.kind === 'check') { checks++; say(a.result, 'info'); return; }
    if (needs.has(a.id)) {
      if (fixed.has(a.id)) { say('Already done.', 'info'); return; }
      fixed.add(a.id); say(a.result, 'ok'); pulse(true);
      if ([...needs].every((n) => fixed.has(n))) {
        done = true; screen(d.screen.fixed, true); say('✔ Ticket resolved.', 'ok');
        const guess = checks === 0 ? 10 : 0;
        session.finish(harm + guess + Math.max(0, wrong - 2) * 3, `${wrong} ineffective fixes${harm ? ', risky action used' : ''}${guess ? ', fixed without checking first' : ''}.`);
      }
    } else {
      wrong++; harm += a.harm || 0; say(a.result, 'bad'); pulse(false);
    }
  };
  stage.addEventListener('click', click);
  say('Ticket received. Gather facts with "Check" first, then pick the fix.');
  return {
    restart() { reset(); log.replaceChildren(); screen(d.screen.broken, false); say('Scenario reset.'); },
    destroy() { stage.removeEventListener('click', click); },
  };
}
