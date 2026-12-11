import { h, svg } from './dom.js';
import { sleep, moveAlong } from './anim.js';

const SCENE = `
<rect width="760" height="380" fill="#0f1a40" rx="14"/>
<rect x="0" y="310" width="760" height="70" fill="#121c47"/>
<!-- server / intranet -->
<g transform="translate(680 120)"><rect x="-34" y="-46" width="68" height="92" rx="8" fill="#16224f" stroke="#6d7fb5" stroke-width="3"/><g fill="#22b14c"><rect x="-24" y="-34" width="48" height="8" rx="2"/><rect x="-24" y="-18" width="48" height="8" rx="2"/><rect x="-24" y="-2" width="48" height="8" rx="2"/></g><text y="68" text-anchor="middle" fill="#9fb0dc" font-size="14">intranet.corp</text></g>
<line x1="380" y1="120" x2="646" y2="120" stroke="#2c3b78" stroke-width="4" stroke-linecap="round"/>
<!-- access point -->
<g transform="translate(380 120)">
  <g id="waves" class="waves" fill="none" stroke="#22b14c" stroke-width="3" stroke-linecap="round"><path d="M-30 -48 a44 44 0 0 1 60 0"/><path d="M-48 -66 a70 70 0 0 1 96 0"/><path d="M-66 -84 a96 96 0 0 1 132 0"/></g>
  <rect x="-40" y="-14" width="80" height="30" rx="8" fill="#16224f" stroke="#ffc20e" stroke-width="3"/><circle cx="-20" cy="1" r="4" fill="#22b14c"/><circle cx="-8" cy="1" r="4" fill="#22b14c"/>
  <text y="38" text-anchor="middle" fill="#dfe6f7" font-size="15">CorpWiFi (office AP)</text>
</g>
<!-- laptop -->
<g id="laptop" class="laptop">
  <rect x="-44" y="-34" width="88" height="56" rx="6" fill="#16224f" stroke="#6d7fb5" stroke-width="3"/><rect x="-38" y="-28" width="76" height="44" rx="2" fill="#070d24"/>
  <path d="M-54 22 h108 l-8 10 h-92z" fill="#6d7fb5"/>
  <text id="lapState" y="-4" text-anchor="middle" fill="#22b14c" font-size="13" font-family="Consolas,monospace"></text>
  <g id="bars" transform="translate(0 40)"><rect id="b1" x="-14" y="0" width="6" height="6"/><rect id="b2" x="-5" y="-4" width="6" height="10"/><rect id="b3" x="4" y="-8" width="6" height="14"/><rect id="b4" x="13" y="-12" width="6" height="18"/></g>
  <text y="76" text-anchor="middle" fill="#dfe6f7" font-size="15">Laptop</text>
</g>
<g id="packet" opacity="0"><circle r="9" fill="#ffc20e"/></g>
<text id="caption" x="380" y="352" text-anchor="middle" fill="#22b14c" font-size="14"></text>
`;

export function mountWifi(stage, session) {
  const { faults, ssid: CORP, password: PASS } = session.exercise.data;
  const s = {};
  let wasted = 0, failed = 0, done = false, busy = false, picking = null;

  function reset() {
    Object.assign(s, { fault: faults[Math.floor(Math.random() * faults.length)], airplane: false, wifiOn: true, connected: CORP, saved: { [CORP]: PASS }, far: false });
    if (s.fault === 'airplane') { s.airplane = true; s.connected = null; }
    if (s.fault === 'wifiOff') { s.wifiOn = false; s.connected = null; }
    if (s.fault === 'stalePw') { s.saved = { [CORP]: 'Tulip-Harbor-12' }; s.connected = null; }
    if (s.fault === 'guest') { s.connected = 'CorpWiFi-Guest'; s.saved = { 'CorpWiFi-Guest': '' }; }
    if (s.fault === 'far') s.far = true;
    picking = null;
  }
  reset();

  const scene = svg(SCENE, { viewBox: '0 0 760 380', class: 'scene', role: 'img', 'aria-label': 'Laptop, office access point and intranet server' });
  const $ = (id) => scene.querySelector('#' + id);
  const log = h('ol', { class: 'log', 'aria-live': 'polite' });
  const say = (m, k = 'info') => log.prepend(h('li', { class: k }, m));
  const btn = (id, label, cls = '') => h('button', { class: 'btn ' + cls, type: 'button', 'data-do': id }, label);

  const nets = h('div', { class: 'nets' });
  const pwBox = h('div', { class: 'pwbox', hidden: true });
  const toggles = h('div', { class: 'toggles' });
  stage.append(h('div', { class: 'stage-grid' }, h('div', { class: 'scene-wrap' }, scene),
    h('div', { class: 'panel' },
      h('h3', null, 'Quick settings'), toggles,
      h('h3', null, 'Available networks'), nets, pwBox,
      h('h3', null, 'Physical'), h('div', { class: 'btnrow' }, btn('closer', 'Move laptop next to the AP')),
      h('div', { class: 'btnrow' }, btn('test', 'Open intranet.corp', 'primary')),
      h('div', { class: 'note' }, 'Sticky note on the desk: "CorpWiFi password (changed Monday): ', h('b', null, PASS), '"'),
      h('h3', null, 'Your notes'), log)));

  const signal = () => (s.airplane || !s.wifiOn || !s.connected ? 0 : s.far ? 1 : 4);

  let lastSig = -1;
  function render() {
    const lap = $('laptop');
    lap.style.transform = `translate(${s.far ? 130 : 270}px, 250px)`;
    const sig = signal();
    if (sig !== lastSig) { lastSig = sig; const wv = $('waves'); wv.classList.remove('go'); void wv.getBoundingClientRect(); if (sig > 0) wv.classList.add('go'); }
    for (let i = 1; i <= 4; i++) $('b' + i).setAttribute('fill', i <= sig ? '#3fcb6b' : '#34457f');
    $('waves').style.opacity = s.airplane ? 0.15 : 1;
    $('lapState').textContent = s.airplane ? '✈ airplane' : !s.wifiOn ? 'Wi-Fi off' : s.connected ? s.connected : 'not connected';
    toggles.replaceChildren(
      h('label', { class: 'tgl' }, h('input', { type: 'checkbox', checked: s.airplane, 'data-tgl': 'airplane' }), ' Airplane mode'),
      h('label', { class: 'tgl' }, h('input', { type: 'checkbox', checked: s.wifiOn, 'data-tgl': 'wifi' }), ' Wi-Fi'));
    nets.replaceChildren(...(!s.wifiOn || s.airplane ? [h('p', { class: 'muted' }, 'Wi-Fi is off.')] :
      [['CorpWiFi', 4], ['CorpWiFi-Guest', 3], ['Neighbour-5G', 2]].map(([n, b]) => {
        const on = s.connected === n;
        return h('div', { class: 'net' + (on ? ' on' : '') }, h('span', null, `${n}${s.saved[n] !== undefined ? ' (saved)' : ''}${on ? ' — connected' : ''}`),
          h('span', { class: 'row' },
            on ? null : h('button', { class: 'btn small', type: 'button', 'data-conn': n }, 'Connect'),
            s.saved[n] !== undefined ? h('button', { class: 'btn small', type: 'button', 'data-forget': n }, 'Forget') : null));
      })));
    pwBox.hidden = !picking;
    if (picking) {
      const inp = h('input', { type: 'text', id: 'pw', autocomplete: 'off', spellcheck: 'false', placeholder: 'Network security key' });
      pwBox.replaceChildren(h('label', { for: 'pw' }, `Password for ${picking}`), inp, h('button', { class: 'btn small primary', type: 'button', 'data-pw': '' }, 'Join'));
    }
  }

  async function connect(n, typed) {
    const needs = n !== 'Neighbour-5G' ? (n === 'CorpWiFi' ? PASS : '') : 'secret';
    const given = typed !== undefined ? typed : s.saved[n];
    if (given === undefined) { picking = n; render(); return; }
    if (n === 'CorpWiFi-Guest' || given === needs) {
      s.connected = n; s.saved[n] = given; picking = null; say(`Connected to ${n}.`, 'ok');
      s.fault === 'stalePw' && n === CORP && (s.fault = 'fixed');
      wasted += n === CORP ? 0 : 1;
    } else { failed++; picking = null; say(`"Can't connect to this network" — wrong password for ${n}.`, 'bad'); }
    render();
  }

  async function test() {
    if (busy || done) return;
    busy = true;
    const pk = $('packet'), lap = { x: s.far ? 130 : 270, y: 250 }, ap = { x: 380, y: 120 }, srv = { x: 680, y: 120 };
    let why = null;
    if (s.airplane) why = 'Airplane mode is on: all radios are off.';
    else if (!s.wifiOn) why = 'The Wi-Fi switch is off.';
    else if (!s.connected) why = 'The laptop is not connected to any network.';
    $('caption').textContent = '';
    if (why) { say(`Browser: "No internet". ${why}`, 'bad'); failed++; busy = false; return; }
    pk.setAttribute('opacity', 1);
    await moveAlong(pk, s.far ? [lap, { x: 200, y: 200 }] : [lap, ap], 600);
    if (s.far) { pk.setAttribute('opacity', 0); say('Page keeps timing out. The signal is one bar — the packet barely leaves the laptop.', 'bad'); failed++; busy = false; return; }
    if (s.connected === 'CorpWiFi-Guest') { pk.setAttribute('opacity', 0); say('Page blocked: the guest network is isolated from the intranet. Which network should staff use?', 'bad'); failed++; busy = false; return; }
    if (s.connected !== CORP) { pk.setAttribute('opacity', 0); say('Connected network has no route to intranet.corp.', 'bad'); failed++; busy = false; return; }
    await moveAlong(pk, [ap, srv], 600); await moveAlong(pk, [srv, ap, lap], 450);
    pk.setAttribute('opacity', 0);
    say('intranet.corp loads. Fixed!', 'ok'); done = true; busy = false; render();
    session.finish(Math.max(0, wasted - 2) * 4 + Math.max(0, failed - 1) * 6, `${failed} failed tests, ${wasted} wrong moves.`);
  }

  const click = async (e) => {
    if (done) return;
    const t = e.target.closest('[data-do],[data-conn],[data-forget],[data-pw],[data-tgl]');
    if (!t) return;
    if (t.dataset.tgl) {
      const on = t.checked;
      if (t.dataset.tgl === 'airplane') { s.airplane = on; if (!on && s.fault === 'airplane') { s.connected = CORP; s.fault = 'fixed'; say('Airplane mode off — the laptop reconnects to CorpWiFi.', 'ok'); } else if (!on) wasted++; }
      else { s.wifiOn = on; if (on && s.fault === 'wifiOff') { s.connected = CORP; s.fault = 'fixed'; say('Wi-Fi switched on — connected to CorpWiFi.', 'ok'); } else if (!on) { wasted++; s.connected = null; } }
      return render();
    }
    if (t.dataset.conn) return connect(t.dataset.conn);
    if (t.dataset.forget) { const n = t.dataset.forget; delete s.saved[n]; if (s.connected === n) s.connected = null; say(`Forgot ${n}.`, n === CORP ? 'ok' : 'info'); return render(); }
    if (t.dataset.pw !== undefined && t.hasAttribute('data-pw')) return connect(picking, scene.ownerDocument.getElementById('pw').value.trim());
    if (t.dataset.do === 'closer') { if (s.far) { s.far = false; say('You move next to the access point: full signal.', 'ok'); } else { wasted++; say('The signal was already strong.'); } return render(); }
    if (t.dataset.do === 'test') return test();
  };
  stage.addEventListener('click', click);
  render();
  say('Ticket received. Try opening the intranet to see the symptom, then inspect the laptop.');
  return {
    restart() { reset(); done = false; wasted = 0; failed = 0; busy = false; log.replaceChildren(); render(); say('New fault generated.'); },
    destroy() { stage.removeEventListener('click', click); },
  };
}
