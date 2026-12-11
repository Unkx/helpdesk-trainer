import { h, svg } from './dom.js';
import { sleep } from './anim.js';

const FAULTS = {
  power:   { symptom: 'Nothing happens. The printer shows no lights at all.' },
  paper:   { symptom: 'The printer beeps and its light blinks amber. Display: "Load paper".' },
  cable:   { symptom: 'Windows says: "Printer not responding". The printer is on and idle.' },
  toner:   { symptom: 'A page comes out — but it is completely blank.' },
  stuck:   { symptom: 'Nothing is printed. The job just sits in the queue.' },
  offline: { symptom: 'Windows says: "Printer offline". The printer itself looks fine.' },
};

const SCENE = `
<defs>
  <linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#25326a"/><stop offset="1" stop-color="#16224f"/></linearGradient>
</defs>
<rect width="760" height="380" fill="#0f1a40" rx="14"/>
<rect x="0" y="300" width="760" height="80" fill="#121c47"/>
<!-- wall socket -->
<g transform="translate(676 74)"><rect x="-26" y="-34" width="52" height="68" rx="8" fill="#ffffff"/><rect x="-12" y="-14" width="6" height="12" fill="#25326a"/><rect x="6" y="-14" width="6" height="12" fill="#25326a"/></g>
<!-- computer -->
<g>
  <rect x="40" y="120" width="170" height="116" rx="8" fill="url(#pg)" stroke="#3d4f93" stroke-width="3"/>
  <rect x="50" y="130" width="150" height="96" rx="3" fill="#070d24"/>
  <text id="pcText" x="125" y="184" text-anchor="middle" fill="#22b14c" font-size="15" font-family="Consolas,monospace">Ready</text>
  <rect x="110" y="236" width="30" height="26" fill="#3d4f93"/><rect x="85" y="262" width="80" height="8" rx="4" fill="#3d4f93"/>
  <rect x="50" y="288" width="150" height="14" rx="4" fill="#25326a"/>
  <text x="125" y="108" text-anchor="middle" fill="#9fb0dc" font-size="14">Anna's PC</text>
</g>
<!-- data cable (PC -> printer) -->
<path d="M205 214 C 300 214 330 276 428 262" stroke="#4f86ff" stroke-width="5" fill="none" stroke-linecap="round"/>
<g id="dataPlug" class="plug"><rect x="418" y="252" width="22" height="20" rx="3" fill="#4f86ff"/></g>
<g class="hot" data-action="cable"><rect x="396" y="236" width="56" height="48" fill="transparent"/><title>Data cable</title></g>
<!-- printer body -->
<g>
  <rect x="440" y="176" width="230" height="116" rx="12" fill="url(#pg)" stroke="#6d7fb5" stroke-width="3"/>
  <rect x="460" y="150" width="190" height="34" rx="6" fill="#16224f" stroke="#6d7fb5" stroke-width="3"/>
  <rect x="470" y="167" width="170" height="6" rx="3" fill="#070d24"/>
  <text x="555" y="136" text-anchor="middle" fill="#9fb0dc" font-size="14">Office printer</text>
  <circle id="led" cx="640" cy="204" r="7" class="led"/>
  <g class="hot" data-action="power"><circle cx="612" cy="204" r="11" fill="#34457f" stroke="#9fb0dc" stroke-width="2"/><path d="M612 197v8M607 199a7 7 0 1 0 10 0" stroke="#ffffff" stroke-width="2" fill="none" stroke-linecap="round"/><title>Power button</title></g>
  <g class="hot" data-action="toner"><rect id="tonerBox" x="462" y="196" width="60" height="36" rx="5" fill="#16224f" stroke="#9fb0dc" stroke-width="2"/><rect id="tonerFill" x="470" y="204" width="44" height="20" rx="3" fill="#ffc20e"/><text x="492" y="246" text-anchor="middle" fill="#9fb0dc" font-size="12">toner</text><title>Toner cartridge</title></g>
  <g class="hot" data-action="paper"><rect id="tray" x="470" y="256" width="170" height="28" rx="5" fill="#16224f" stroke="#9fb0dc" stroke-width="2"/><rect id="trayPaper" x="480" y="261" width="150" height="14" rx="2" fill="#ffffff"/><title>Paper tray</title></g>
  <!-- paper coming out -->
  <g id="sheet" class="sheet"><rect x="480" y="108" width="130" height="64" rx="3" fill="#ffffff" stroke="#dfe6f7"/><g id="sheetText" opacity="0"><rect x="492" y="120" width="90" height="4" fill="#2c3b78"/><rect x="492" y="130" width="106" height="4" fill="#2c3b78"/><rect x="492" y="140" width="70" height="4" fill="#2c3b78"/></g></g>
</g>
<!-- power cable -->
<path d="M670 262 C 720 262 712 140 676 108" stroke="#ffffff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>
<g id="powerPlug" class="plug"><rect x="662" y="96" width="30" height="22" rx="4" fill="#ffffff"/></g>
<g class="hot" data-action="power-cable"><rect x="650" y="84" width="54" height="50" fill="transparent"/><title>Power cable</title></g>
`;

export function mountPrinter(stage, session) {
  const faultIds = session.exercise.data.faults;
  const s = {};
  let wasted = 0, failedTests = 0, done = false, busy = false;

  function reset() {
    Object.assign(s, { fault: faultIds[Math.floor(Math.random() * faultIds.length)], power: true, paper: true, cable: true, toner: true, stuck: false, offline: false });
    if (s.fault === 'power') s.power = false;
    if (s.fault === 'paper') s.paper = false;
    if (s.fault === 'cable') s.cable = false;
    if (s.fault === 'toner') s.toner = false;
    if (s.fault === 'stuck') s.stuck = true;
    if (s.fault === 'offline') s.offline = true;
  }
  reset();

  const scene = svg(SCENE, { viewBox: '0 0 760 380', class: 'scene', role: 'img', 'aria-label': 'Printer connected to a computer' });
  const log = h('ol', { class: 'log', 'aria-live': 'polite' });
  const queue = h('div', { class: 'queue', hidden: true });

  const act = (id, label, cls = '') => h('button', { class: 'btn ' + cls, 'data-do': id }, label);
  const panel = h('div', { class: 'panel' },
    h('h3', null, 'At the printer'),
    h('div', { class: 'btnrow' }, act('power-cable', 'Check power cable'), act('power', 'Press power button'), act('paper', 'Check paper tray'), act('cable', 'Check data cable'), act('toner', 'Check toner')),
    h('h3', null, 'On the computer'),
    h('div', { class: 'btnrow' }, act('queue', 'Open print queue'), act('clear', 'Cancel all jobs'), act('online', 'Set printer online')),
    h('div', { class: 'btnrow' }, act('test', 'Print test page', 'primary')),
    queue,
    h('h3', null, 'Your notes'), log);
  stage.append(h('div', { class: 'stage-grid' }, h('div', { class: 'scene-wrap' }, scene), panel));

  const $ = (id) => scene.querySelector('#' + id);
  const say = (msg, kind = 'info') => { log.prepend(h('li', { class: kind }, msg)); };

  function render() {
    $('powerPlug').classList.toggle('out', !s.power);
    $('dataPlug').classList.toggle('out', !s.cable);
    $('trayPaper').style.opacity = s.paper ? 1 : 0;
    $('tonerFill').style.opacity = s.toner ? 1 : 0.12;
    const led = $('led');
    led.setAttribute('class', 'led ' + (!s.power ? 'off' : !s.paper ? 'amber blink' : 'green'));
    $('pcText').textContent = s.offline ? 'Printer offline' : s.stuck ? 'Job error' : 'Ready';
    renderQueue();
  }

  function renderQueue() {
    if (queue.hidden) return;
    const status = s.offline ? 'Offline' : s.stuck ? 'Error - printing' : !s.cable ? 'Not responding' : 'Ready';
    const job = s.stuck ? ['invoices.pdf', 'Error - printing'] : s.offline ? ['invoices.pdf', 'Pending'] : null;
    queue.replaceChildren(
      h('div', { class: 'qtitle' }, 'Office-Printer — print queue'),
      h('div', { class: 'qstatus' }, 'Printer status: ', h('b', { class: status === 'Ready' ? 'ok' : 'bad' }, status)),
      job ? h('div', { class: 'qjob' }, h('span', null, job[0]), h('span', null, job[1])) : h('div', { class: 'qjob empty' }, 'No documents waiting'));
  }

  // Each action returns {changed, msg, kind}.
  const actions = {
    'power-cable'() {
      if (!s.power && s.fault === 'power') { s.power = true; return { changed: true, msg: 'The power cable was unplugged. You plug it back in — lights come on.', kind: 'ok' }; }
      return { msg: 'Power cable is firmly plugged in.' };
    },
    power() {
      if (!s.power) return { msg: 'You press the power button — nothing. No power reaches the printer. Check the cable.' };
      return { msg: 'The printer is already on.' };
    },
    paper() {
      if (!s.paper) { s.paper = true; return { changed: true, msg: 'The paper tray was empty. You load A4 paper.', kind: 'ok' }; }
      return { msg: 'The tray holds plenty of paper.' };
    },
    cable() {
      if (!s.cable) { s.cable = true; return { changed: true, msg: 'The data cable had slipped out. You push it in until it clicks.', kind: 'ok' }; }
      return { msg: 'The data cable is connected on both ends.' };
    },
    toner() {
      if (!s.toner) { s.toner = true; return { changed: true, msg: 'Toner is empty. You swap in a new cartridge.', kind: 'ok' }; }
      return { msg: 'Toner level is fine.' };
    },
    queue() {
      queue.hidden = false;
      const q = s.offline ? 'The queue says "Printer offline".' : s.stuck ? 'One job is stuck with status "Error - printing".' : 'The queue is empty and status is Ready.';
      return { msg: q, free: true };
    },
    clear() {
      queue.hidden = false;
      if (s.stuck) { s.stuck = false; return { changed: true, msg: 'You cancel all documents. The stuck job disappears from the queue.', kind: 'ok' }; }
      return { msg: 'Nothing to cancel.' };
    },
    online() {
      queue.hidden = false;
      if (s.offline) { s.offline = false; return { changed: true, msg: 'You untick "Use Printer Offline". Status changes to Ready.', kind: 'ok' }; }
      return { msg: 'The printer is already online.' };
    },
  };

  async function testPrint() {
    busy = true;
    $('pcText').textContent = 'Printing…';
    await sleep(500);
    const problem = Object.entries({ power: !s.power, paper: !s.paper, cable: !s.cable, stuck: s.stuck, offline: s.offline })
      .find(([, bad]) => bad);
    const sheet = $('sheet'), txt = $('sheetText');
    if (problem) {
      failedTests++;
      say(`Test page failed. ${FAULTS[problem[0]].symptom}`, 'bad');
      busy = false; render(); return;
    }
    txt.setAttribute('opacity', s.toner ? 1 : 0);
    sheet.classList.add('out');
    await sleep(1300);
    if (!s.toner) {
      failedTests++;
      say(`Test page failed. ${FAULTS.toner.symptom}`, 'bad');
      await sleep(900); sheet.classList.remove('out'); busy = false; render(); return;
    }
    say('A clean test page slides out. Problem solved!', 'ok');
    done = true; busy = false; render();
    const penalty = Math.max(0, wasted - 3) * 4 + Math.max(0, failedTests - 1) * 8;
    session.finish(penalty, `${wasted} unnecessary checks, ${failedTests} failed test prints.`);
  }

  async function run(id) {
    if (done || busy) return;
    if (id === 'test') return testPrint();
    const key = id === 'power-cable' ? 'power-cable' : id;
    const r = actions[key]();
    if (!r.changed && !r.free) wasted++;
    say(r.msg, r.kind || 'info');
    render();
  }

  const click = (e) => {
    const t = e.target.closest('[data-do],[data-action]');
    if (t) run(t.dataset.do || t.dataset.action);
  };
  stage.addEventListener('click', click);

  render();
  say('Ticket received. Start by looking for a symptom: try "Print test page" or inspect the hardware.');
  return {
    restart() { reset(); done = false; wasted = 0; failedTests = 0; queue.hidden = true; log.replaceChildren(); $('sheet').classList.remove('out'); render(); say('New fault generated. Good luck!'); },
    destroy() { stage.removeEventListener('click', click); },
  };
}
