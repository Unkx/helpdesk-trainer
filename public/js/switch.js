import { h, svg } from './dom.js';
import { sleep, moveAlong, trail, ring } from './anim.js';

const PX = (i) => 100 + (i - 1) * 80; // port x
const MAC = (n) => `00:1a:2b:00:00:0${n}`;
const DEVICES = [
  { name: 'Anna PC', vlan: 10, mac: MAC(1) }, { name: 'Printer', vlan: 10, mac: MAC(2) },
  { name: 'IP phone', vlan: 20, mac: MAC(3) }, { name: 'Colleague PC', vlan: 10, mac: MAC(4) },
  { name: 'Wall socket A', vlan: 10, mac: MAC(5) }, { name: 'Wall socket B', vlan: 10, mac: MAC(6) },
  { name: 'Guest laptop', vlan: 10, mac: 'aa:bb:cc:00:99:07' }, { name: 'Router (uplink)', vlan: 0, mac: '00:1a:2b:ff:00:01' },
];
const WORK = { vlan: [1], shutdown: [2], duplex: [1], trunk: [3, 8], errdisable: [4], loop: [5, 6], mac: [7] };
const TARGET = { vlan: 1, shutdown: 2, duplex: 1, trunk: 3, errdisable: 4, loop: 1, mac: 7 };
const TEST = { vlan: 'Test: Anna PC → router', shutdown: 'Test: Printer → router', duplex: 'Test: Anna PC → router', trunk: 'Test: IP phone → router', errdisable: 'Test: Colleague PC → router', loop: 'Test: Anna PC → router', mac: 'Check rogue is isolated' };
const G = {
  pc: '<rect x="-14" y="-12" width="28" height="18" rx="2" fill="#16224f" stroke="#dfe6f7" stroke-width="2"/><rect x="-8" y="9" width="16" height="3" fill="#dfe6f7"/>',
  printer: '<rect x="-15" y="-4" width="30" height="14" rx="3" fill="#16224f" stroke="#dfe6f7" stroke-width="2"/><rect x="-9" y="-13" width="18" height="9" fill="#dfe6f7"/>',
  phone: '<rect x="-13" y="-8" width="26" height="16" rx="3" fill="#16224f" stroke="#dfe6f7" stroke-width="2"/><path d="M-9 -8 q9 -9 18 0" fill="none" stroke="#dfe6f7" stroke-width="3" stroke-linecap="round"/>',
  socket: '<rect x="-11" y="-11" width="22" height="22" rx="4" fill="none" stroke="#9fb0dc" stroke-width="2" stroke-dasharray="3 3"/>',
  laptop: '<rect x="-13" y="-11" width="26" height="16" rx="2" fill="#16224f" stroke="#dfe6f7" stroke-width="2"/><rect x="-18" y="7" width="36" height="4" rx="2" fill="#dfe6f7"/>',
  uplink: '<rect x="-14" y="-4" width="28" height="12" rx="3" fill="#16224f" stroke="#ffc20e" stroke-width="2"/><path d="M-8 -4 L-10 -13 M8 -4 L10 -13" stroke="#ffc20e" stroke-width="2" stroke-linecap="round"/>',
};
const ICON = { 1: G.pc, 2: G.printer, 3: G.phone, 4: G.pc, 5: G.socket, 6: G.socket, 7: G.laptop, 8: G.uplink };

function freshPorts(sc) {
  const ports = DEVICES.map((d, i) => ({ n: i + 1, ...d, admin: 'up', mode: i === 7 ? 'trunk' : 'access', vlan_cfg: d.vlan || 10, allowed: '10,20', speed: 'auto', duplex: 'auto', err: false, rogue: false, unplugged: false, loop: false }));
  const P = (n) => ports[n - 1];
  if (sc === 'vlan') P(1).vlan_cfg = 20;
  if (sc === 'shutdown') P(2).admin = 'down';
  if (sc === 'duplex') { P(1).speed = '10'; P(1).duplex = 'half'; }
  if (sc === 'trunk') P(8).allowed = '10';
  if (sc === 'errdisable') { P(4).err = true; P(4).rogue = true; }
  if (sc === 'loop') { P(5).loop = true; P(6).loop = true; }
  return ports;
}

export function mountSwitch(stage, session) {
  const sc = session.exercise.data.scenario;
  let ports = freshPorts(sc), sel = TARGET[sc] === 7 ? 1 : TARGET[sc];
  let mistakes = 0, wasted = 0, failed = 0, done = false, busy = false;
  const P = (n) => ports[n - 1];
  const hide = sc === 'mac';

  const portSvg = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<g class="port" data-port="${n}" tabindex="0" role="button" aria-label="Port ${n}"><rect x="${PX(n) - 28}" y="96" width="56" height="60" rx="6" fill="#070d24" stroke="#6d7fb5" stroke-width="2" class="pbox"/><circle id="l${n}" cx="${PX(n) + 18}" cy="106" r="5" class="led off"/><text x="${PX(n)}" y="140" text-anchor="middle" fill="#dfe6f7" font-size="14" font-weight="700">${n}</text><line x1="${PX(n)}" y1="156" x2="${PX(n)}" y2="244" stroke="#2c3b78" stroke-width="3" id="c${n}"/><g transform="translate(${PX(n)} 268)">${ICON[n]}</g><text id="d${n}" x="${PX(n)}" y="296" text-anchor="middle" fill="#9fb0dc" font-size="13"></text></g>`).join('');
  const scene = svg(`<rect width="760" height="380" fill="#0f1a40" rx="14"/><rect x="50" y="80" width="660" height="90" rx="10" fill="#16224f" stroke="#ffc20e" stroke-width="3"/><text x="62" y="70" fill="#9fb0dc" font-size="14">Access switch SW-1</text><g id="fx"></g>${portSvg}<g id="fx2"></g><g id="badges"></g><g id="packet" opacity="0"><circle r="9" fill="#ffc20e"/></g><text id="cap" x="380" y="350" text-anchor="middle" fill="#22b14c" font-size="14"></text>`, { viewBox: '0 0 760 380', class: 'scene', role: 'img', 'aria-label': '8-port switch with connected devices' });
  const $ = (id) => scene.querySelector('#' + id);

  const log = h('ol', { class: 'log', 'aria-live': 'polite' });
  const say = (m, k = 'info') => log.prepend(h('li', { class: k }, m));
  const term = h('pre', { class: 'term', tabindex: '0' });
  const out = (t) => { term.textContent += t + '\n'; term.scrollTop = term.scrollHeight; };
  const f = { admin: h('select', { id: 'f-admin' }, ['up', 'down'].map((v) => h('option', { value: v }, v))),
    mode: h('select', { id: 'f-mode' }, ['access', 'trunk'].map((v) => h('option', { value: v }, v))),
    vlan: h('select', { id: 'f-vlan' }, [10, 20, 30].map((v) => h('option', { value: v }, 'VLAN ' + v))),
    allowed: h('input', { id: 'f-allowed', placeholder: 'e.g. 10,20', autocomplete: 'off', spellcheck: 'false' }),
    speed: h('select', { id: 'f-speed' }, ['auto', '10', '100', '1000'].map((v) => h('option', { value: v }, v))),
    duplex: h('select', { id: 'f-duplex' }, ['auto', 'half', 'full'].map((v) => h('option', { value: v }, v))) };
  const row = (l, el, id) => h('label', { class: 'frow', for: id }, h('span', null, l), el);
  const title = h('h3', null, '');
  const info = h('div', { class: 'usercard' });
  const extra = h('div', { class: 'btnrow' });
  const form = h('form', { class: 'nic', novalidate: true }, title, info,
    row('Admin status', f.admin, 'f-admin'), row('Mode', f.mode, 'f-mode'), row('Access VLAN', f.vlan, 'f-vlan'), row('Trunk allowed', f.allowed, 'f-allowed'),
    row('Speed', f.speed, 'f-speed'), row('Duplex', f.duplex, 'f-duplex'),
    h('div', { class: 'btnrow' }, h('button', { class: 'btn primary', type: 'button', 'data-act': 'apply' }, 'Apply'), extra));
  stage.append(h('div', { class: 'stage-grid' }, h('div', { class: 'scene-wrap' }, scene, h('h3', null, 'Switch CLI'), term,
    h('div', { class: 'btnrow', style: 'margin-top:8px' }, h('button', { class: 'btn small', type: 'button', 'data-act': 'status' }, 'show interfaces status'), h('button', { class: 'btn small', type: 'button', 'data-act': 'mac' }, 'show mac address-table'))),
    h('div', { class: 'panel' }, form, h('div', { class: 'btnrow' }, h('button', { class: 'btn primary', type: 'button', 'data-act': 'test' }, TEST[sc])), h('h3', null, 'Your notes'), log)));

  const loopOn = () => P(5).loop && P(6).loop && [5, 6].every((n) => P(n).admin === 'up' && !P(n).unplugged);
  const allowedList = (s) => s.split(',').map((x) => x.trim()).filter(Boolean).map(Number);

  // Evaluate whether device on port n can reach the router. {ok, reason, failAt:'port'|'uplink'}
  function evaluate(n) {
    const p = P(n), up = P(8);
    if (p.unplugged) return { ok: false, reason: 'No link: the cable is unplugged.', at: n };
    if (p.admin === 'down') return { ok: false, reason: `Port ${n} is administratively down (shutdown). No link.`, at: n };
    if (p.err) return { ok: false, reason: `Port ${n} is err-disabled (port-security violation). No link.`, at: n };
    if (loopOn()) return { ok: false, reason: 'Broadcast storm: the switch CPU is saturated by a loop; everything crawls and drops.', at: n };
    if ((p.speed !== 'auto' || p.duplex !== 'auto') && !(p.speed === '1000' && p.duplex === 'full'))
      return { ok: false, reason: `Duplex/speed mismatch: port is ${p.speed}/${p.duplex}, the device negotiates 1000/full. Late collisions, almost no throughput.`, at: n };
    if (p.mode !== 'access' || Number(p.vlan_cfg) !== p.vlan)
      return { ok: false, reason: `Device belongs to VLAN ${p.vlan} but port ${n} is ${p.mode === 'trunk' ? 'a trunk' : 'in VLAN ' + p.vlan_cfg}: no DHCP and no gateway reachable.`, at: n };
    if (up.admin === 'down' || up.mode !== 'trunk' || !allowedList(up.allowed).includes(p.vlan))
      return { ok: false, reason: `Uplink port 8 does not carry VLAN ${p.vlan} (mode ${up.mode}, allowed ${up.mode === 'trunk' ? up.allowed : 'n/a'}).`, at: 8 };
    return { ok: true, reason: 'Reply from router 192.168.10.1', at: 8 };
  }

  const state = (n) => { const p = P(n); return p.unplugged ? 'notconnect' : p.admin === 'down' ? 'disabled' : p.err ? 'err-disabled' : loopOn() && p.loop ? 'connected (LOOP!)' : 'connected'; };

  function paint() {
    for (const p of ports) {
      const bad = p.err || ((p.speed !== 'auto' || p.duplex !== 'auto') && !(p.speed === '1000' && p.duplex === 'full'));
      const led = $('l' + p.n);
      led.setAttribute('class', 'led ' + (p.unplugged || p.admin === 'down' ? 'off' : p.err ? 'amber' : (loopOn() && p.loop) ? 'green blink' : bad ? 'amber blink' : 'green'));
      $('c' + p.n).setAttribute('stroke', p.unplugged ? '#16224f' : '#2c3b78');
      { const el = $('d' + p.n), name = hide && p.n === 7 ? 'device' : p.name.replace('Router (uplink)', 'Router uplink'); const [a, ...rest] = name.split(' ');
        el.replaceChildren(); for (const [i, t] of [a, rest.join(' ')].entries()) { if (!t) continue; const ts = document.createElementNS('http://www.w3.org/2000/svg', 'tspan'); ts.setAttribute('x', el.getAttribute('x')); ts.setAttribute('dy', i ? '15' : '0'); ts.textContent = t; el.append(ts); } }
      scene.querySelector(`[data-port="${p.n}"] .pbox`).setAttribute('stroke', p.n === sel ? '#22b14c' : '#6d7fb5');
      scene.querySelector(`[data-port="${p.n}"] .pbox`).setAttribute('stroke-width', p.n === sel ? 4 : 2);
    }
  }
  function loadForm() {
    const p = P(sel);
    title.textContent = `Port ${sel} — ${hide && sel === 7 ? 'unknown device' : p.name}`;
    f.admin.value = p.admin; f.mode.value = p.mode; f.vlan.value = p.vlan_cfg; f.allowed.value = p.allowed; f.speed.value = p.speed; f.duplex.value = p.duplex;
    f.vlan.disabled = p.mode === 'trunk'; f.allowed.disabled = p.mode !== 'trunk';
    info.replaceChildren(...[h('div', null, 'Line protocol: ', h('b', { class: state(sel).startsWith('connected') ? 'ok' : 'bad' }, state(sel))),
      h('div', null, 'MAC learned: ', p.mac), p.rogue ? h('div', { class: 'warn' }, '⚠ A second MAC address was seen: a mini switch is plugged in under the desk.') : null,
      p.loop && !hide ? h('div', { class: 'warn' }, '⚠ The cable on this port leads to another port of this switch.') : null].filter(Boolean));
    extra.replaceChildren(...[
      h('button', { class: 'btn', type: 'button', 'data-act': 'unplug' }, p.unplugged ? 'Plug cable in' : 'Unplug cable'),
      p.rogue ? h('button', { class: 'btn', type: 'button', 'data-act': 'rogue' }, 'Remove mini switch') : null].filter(Boolean));
  }
  const render = () => { paint(); loadForm(); };
  f.mode.addEventListener('change', () => { f.vlan.disabled = f.mode.value === 'trunk'; f.allowed.disabled = f.mode.value !== 'trunk'; });

  function clearMarks() { $('badges').replaceChildren(); $('fx').replaceChildren(); $('fx2').replaceChildren(); }
  function badge(n, good) {
    ring($('fx2'), { x: PX(n), y: 126 }, good);
    $('badges').replaceChildren(...svg(`<g class="badge ${good ? 'good' : 'bad'}" transform="translate(${PX(n) + 26} 90)"><circle r="12"/><text y="5" text-anchor="middle">${good ? '✓' : '✗'}</text></g>`).childNodes);
  }
  async function pathAnim(from, at, ok) {
    const pk = $('packet');
    const pts = [{ x: PX(from), y: 260 }, { x: PX(from), y: 150 }];
    if (at === 8 || ok) pts.push({ x: PX(8), y: 150 }, { x: PX(8), y: 250 });
    trail($('fx'), pts, ok, (pts.length - 1) * 380);
    pk.setAttribute('opacity', 1); await moveAlong(pk, pts, 380); pk.setAttribute('opacity', 0);
  }

  function showStatus() {
    out('SW-1# show interfaces status\nPort  Name            Status              Vlan   Duplex Speed');
    for (const p of ports) out(`Fa0/${p.n}`.padEnd(6) + (hide && p.n === 7 ? 'device' : p.name).slice(0, 15).padEnd(16) + state(p.n).padEnd(20) + (p.mode === 'trunk' ? 'trunk' : String(p.vlan_cfg)).padEnd(7) + p.duplex.padEnd(7) + p.speed);
  }
  function showMac() {
    out('SW-1# show mac address-table\nVlan   MAC Address        Port');
    for (const p of ports) if (!p.unplugged && p.admin === 'up' && !p.err && p.n !== 8) out(`${String(p.vlan || 10).padEnd(7)}${p.mac}  Fa0/${p.n}`);
  }

  function apply() {
    const p = P(sel), before = JSON.stringify([p.admin, p.mode, p.vlan_cfg, p.allowed, p.speed, p.duplex]);
    const prevAdmin = p.admin;
    p.admin = f.admin.value; p.mode = f.mode.value; p.vlan_cfg = Number(f.vlan.value);
    p.allowed = f.allowed.value.replace(/[^0-9,]/g, '') || p.allowed; p.speed = f.speed.value; p.duplex = f.duplex.value;
    if (p.err && prevAdmin === 'down' && p.admin === 'up') {
      if (p.rogue) { say(`Port ${sel} recovered, then immediately err-disabled again: the mini switch is still there.`, 'bad'); }
      else { p.err = false; say(`Port ${sel} recovered after shutdown / no shutdown. The link comes up.`, 'ok'); }
    } else if (before !== JSON.stringify([p.admin, p.mode, p.vlan_cfg, p.allowed, p.speed, p.duplex])) say(`Port ${sel} configuration applied.`);
    if (!WORK[sc].includes(sel) && before !== JSON.stringify([p.admin, p.mode, p.vlan_cfg, p.allowed, p.speed, p.duplex])) {
      wasted++; say(`Careful: port ${sel} was not part of this ticket. Changes on production ports cause new outages.`, 'bad');
    }
    // trunk scenario: target is port 8 config
    render();
  }

  async function test() {
    if (busy || done) return; busy = true;
    clearMarks();
    const win = (m) => { say(m, 'ok'); done = true; busy = false; render(); session.finish(wasted * 6 + mistakes * 10 + Math.max(0, failed - 1) * 4, `${wasted} changes on unrelated ports, ${failed} failed tests.`); };
    const lose = (m) => { failed++; say(m, 'bad'); busy = false; };
    if (sc === 'mac') {
      const rogueDown = P(7).admin === 'down' || P(7).unplugged;
      const collateral = ports.filter((p) => p.n !== 7 && (p.admin === 'down' || p.unplugged || p.err));
      if (collateral.length) { mistakes++; return lose(`You also cut off ${collateral.map((p) => p.name).join(', ')}! Restore them — only the rogue port may go down.`); }
      if (!rogueDown) { badge(7, false); return lose('Rogue laptop still has link and keeps scanning.'); }
      badge(7, true); return win('Rogue device isolated. Everyone else is still online.');
    }
    const n = TARGET[sc], r = evaluate(n);
    await pathAnim(n, r.at, r.ok);
    if (r.ok) { badge(n, true); return win(r.reason + ' — fixed.'); }
    badge(r.at, false); lose(r.reason);
  }

  const act = (a) => {
    if (done && a !== 'status' && a !== 'mac') return;
    const p = P(sel);
    if (a === 'apply') apply();
    else if (a === 'status') showStatus();
    else if (a === 'mac') showMac();
    else if (a === 'test') test();
    else if (a === 'rogue') { p.rogue = false; say('You remove the mini switch. Recover the port next (shutdown, then no shutdown).', 'ok'); render(); }
    else if (a === 'unplug') {
      p.unplugged = !p.unplugged;
      say(p.unplugged ? `Cable on port ${sel} unplugged.` : `Cable on port ${sel} plugged in again.`, p.unplugged && p.loop && sc === 'loop' ? 'ok' : 'info');
      if (p.unplugged && !WORK[sc].includes(sel)) wasted++;
      render();
    }
  };
  const click = (e) => {
    const pt = e.target.closest('[data-port]'); if (pt) { sel = Number(pt.dataset.port); return render(); }
    const b = e.target.closest('[data-act]'); if (b) act(b.dataset.act);
  };
  const key = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.port) { e.preventDefault(); sel = Number(e.target.dataset.port); render(); } };
  stage.addEventListener('click', click); stage.addEventListener('keydown', key);
  render();
  out('SW-1 console ready. Click a port, or use the show commands.');
  say('Ticket received. Start with "show interfaces status" and test the failing device.');
  return {
    restart() { ports = freshPorts(sc); sel = TARGET[sc] === 7 ? 1 : TARGET[sc]; done = false; mistakes = 0; wasted = 0; failed = 0; busy = false; clearMarks(); log.replaceChildren(); term.textContent = ''; render(); say('Scenario reset.'); },
    destroy() { stage.removeEventListener('click', click); stage.removeEventListener('keydown', key); },
  };
}
