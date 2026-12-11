import { h, svg } from './dom.js';
import { sleep, moveAlong, trail, ring } from './anim.js';
import { NET, ping, effective, goalProblem, validIp, validMask } from './netlogic.js';

const POS = {
  pc: { x: 100, y: 150 }, switch: { x: 300, y: 150 }, router: { x: 500, y: 150 }, internet: { x: 685, y: 150 },
  printer: { x: 250, y: 300 }, pc2: { x: 390, y: 300 },
};
const LINKS = [['pc', 'switch'], ['switch', 'router'], ['router', 'internet'], ['switch', 'printer'], ['switch', 'pc2']];
const ICON = {
  pc: '<rect x="-34" y="-30" width="68" height="46" rx="6" fill="#26303f" stroke="#5b6b82" stroke-width="3"/><rect x="-28" y="-24" width="56" height="34" rx="2" fill="#0b1220"/><rect x="-8" y="16" width="16" height="9" fill="#5b6b82"/><rect x="-24" y="25" width="48" height="6" rx="3" fill="#5b6b82"/>',
  switch: '<rect x="-48" y="-16" width="96" height="32" rx="6" fill="#26303f" stroke="#5b6b82" stroke-width="3"/><g fill="#3dd6c6"><rect x="-38" y="-6" width="9" height="12"/><rect x="-24" y="-6" width="9" height="12"/><rect x="-10" y="-6" width="9" height="12"/><rect x="4" y="-6" width="9" height="12"/><rect x="18" y="-6" width="9" height="12"/><rect x="32" y="-6" width="9" height="12"/></g>',
  router: '<path d="M-26 -34 L-18 -12 M26 -34 L18 -12" stroke="#5b6b82" stroke-width="4" stroke-linecap="round"/><rect x="-44" y="-14" width="88" height="30" rx="6" fill="#26303f" stroke="#ffb547" stroke-width="3"/><circle cx="-26" cy="1" r="4" fill="#3dd6c6"/><circle cx="-12" cy="1" r="4" fill="#3dd6c6"/><rect x="6" y="-3" width="28" height="8" rx="3" fill="#0b1220"/>',
  internet: '<path d="M-38 14 a18 18 0 0 1 6 -34 a26 26 0 0 1 50 -6 a20 20 0 0 1 22 40 z" fill="#1d2a40" stroke="#7aa2ff" stroke-width="3"/>',
  printer: '<rect x="-30" y="-6" width="60" height="30" rx="6" fill="#26303f" stroke="#5b6b82" stroke-width="3"/><rect x="-18" y="-24" width="36" height="18" rx="2" fill="#f4f6fa" opacity=".85"/><rect x="-20" y="12" width="40" height="6" fill="#0b1220"/>',
  pc2: '<rect x="-26" y="-22" width="52" height="36" rx="5" fill="#26303f" stroke="#5b6b82" stroke-width="3"/><rect x="-21" y="-17" width="42" height="26" rx="2" fill="#0b1220"/><rect x="-18" y="18" width="36" height="5" rx="2" fill="#5b6b82"/>',
};
const NAME = { pc: 'Your PC', switch: 'Switch', router: 'Router', internet: 'Internet', printer: 'Printer', pc2: 'PC2' };
const TARGETS = [
  ['gateway', 'ping 192.168.10.1 (router)'], ['printer', 'ping 192.168.10.50 (printer)'], ['pc2', 'ping 192.168.10.60 (PC2)'],
  ['internet', 'ping 8.8.8.8 (internet)'], ['domain', 'ping google.com'],
];
const TARGET_CMD = { gateway: NET.gateway, printer: NET.printer, pc2: NET.pc2, internet: NET.internetIp, domain: NET.domain };

function buildScene() {
  let m = '<rect width="780" height="380" fill="#121821" rx="14"/>';
  for (const [a, b] of LINKS) m += `<line x1="${POS[a].x}" y1="${POS[a].y}" x2="${POS[b].x}" y2="${POS[b].y}" stroke="#334155" stroke-width="4" stroke-dasharray="${b === 'internet' ? '2 8' : '0'}" stroke-linecap="round"/>`;
  m += '<g id="fx"></g>';
  for (const id of Object.keys(POS)) {
    const p = POS[id];
    m += `<g class="node" id="n-${id}" transform="translate(${p.x} ${p.y})">${ICON[id]}<text y="${id === 'internet' ? 52 : 54}" text-anchor="middle" fill="#c8d2e0" font-size="13">${NAME[id]}</text><text class="sub" id="s-${id}" y="70" text-anchor="middle" fill="#8a97aa" font-size="11" font-family="Consolas,monospace"></text></g>`;
  }
  m += '<g id="fx2"></g><g id="badges"></g><g id="packet" opacity="0"><circle r="9" fill="#ffb547"/><circle r="14" fill="none" stroke="#ffb547" stroke-width="2" opacity=".5"/></g>';
  m += '<text id="caption" x="390" y="360" text-anchor="middle" fill="#3dd6c6" font-size="14"></text>';
  return svg(m, { viewBox: '0 0 780 380', class: 'scene', role: 'img', 'aria-label': 'Office network: PC, switch, router, internet, printer and a second PC' });
}

export function mountIp(stage, session) {
  const init = session.exercise.data.cfg, { goal, goalText } = session.exercise.data;
  let applied = { ...init }; // what the NIC is really using
  let fails = 0, done = false, busy = false;

  const scene = buildScene();
  const $ = (id) => scene.querySelector('#' + id);

  const fields = {
    dhcp: h('input', { type: 'checkbox', id: 'f-dhcp' }),
    ip: h('input', { id: 'f-ip', autocomplete: 'off', spellcheck: 'false', placeholder: 'e.g. 192.168.10.20', inputmode: 'decimal' }),
    mask: h('input', { id: 'f-mask', autocomplete: 'off', spellcheck: 'false', placeholder: '255.255.255.0', inputmode: 'decimal' }),
    gateway: h('input', { id: 'f-gw', autocomplete: 'off', spellcheck: 'false', placeholder: 'router address', inputmode: 'decimal' }),
    dns: h('input', { id: 'f-dns', autocomplete: 'off', spellcheck: 'false', placeholder: 'DNS server', inputmode: 'decimal' }),
  };
  const err = h('div', { class: 'ferr', role: 'alert' });
  const term = h('pre', { class: 'term', 'aria-live': 'polite', tabindex: '0' });
  const apply = h('button', { class: 'btn primary', type: 'button' }, 'Apply');
  const row = (label, el, id) => h('label', { class: 'frow', for: id }, h('span', null, label), el);

  const form = h('form', { class: 'nic', novalidate: true },
    h('h3', null, 'Network adapter — IPv4 properties'),
    h('label', { class: 'frow check', for: 'f-dhcp' }, fields.dhcp, h('span', null, 'Obtain an IP address automatically (DHCP)')),
    row('IP address', fields.ip, 'f-ip'), row('Subnet mask', fields.mask, 'f-mask'),
    row('Default gateway', fields.gateway, 'f-gw'), row('DNS server', fields.dns, 'f-dns'),
    err, h('div', { class: 'btnrow' }, apply, h('button', { class: 'btn', type: 'button', 'data-ipconfig': '' }, 'ipconfig')));
  const pings = h('div', { class: 'btnrow wrap' }, TARGETS.map(([k, label]) => h('button', { class: 'btn', type: 'button', 'data-ping': k }, label)));
  stage.append(h('div', { class: 'stage-grid' },
    h('div', { class: 'scene-wrap' }, scene, h('h3', null, 'Command prompt'), term),
    h('div', { class: 'panel' }, form, h('h3', null, 'Test connectivity'), pings)));

  const out = (t, cls = '') => { const s = h('span', { class: cls }, t + '\n'); term.append(s); term.scrollTop = term.scrollHeight; };
  const caption = (t) => { $('caption').textContent = t; };

  function fill(c, locked) {
    fields.dhcp.checked = !!c.dhcp;
    fields.ip.value = c.ip || ''; fields.mask.value = c.mask || ''; fields.gateway.value = c.gateway || ''; fields.dns.value = c.dns || '';
    for (const k of ['ip', 'mask', 'gateway', 'dns']) fields[k].disabled = locked;
  }
  function paintPc() {
    const e = effective(applied);
    $('s-pc').textContent = e.ip || 'no address';
    $('s-router').textContent = NET.gateway; $('s-printer').textContent = NET.printer; $('s-pc2').textContent = NET.pc2;
    $('s-internet').textContent = '8.8.8.8';
  }
  function clearMarks() { $('badges').replaceChildren(); $('fx2').replaceChildren(); for (const n of scene.querySelectorAll('.node')) n.classList.remove('ok', 'bad'); }
  function clearBadges() { clearMarks(); $('fx').replaceChildren(); }
  function badge(node, good) {
    clearMarks();
    const p = POS[node];
    ring($('fx2'), p, good);
    $('n-' + node).classList.add(good ? 'ok' : 'bad');
    const g = svg(`<g class="badge ${good ? 'good' : 'bad'}" transform="translate(${p.x + 30} ${p.y - 36})"><circle r="12"/><text y="5" text-anchor="middle">${good ? '✓' : '✗'}</text></g>`);
    $('badges').append(...g.childNodes);
  }

  fields.dhcp.addEventListener('change', () => {
    if (fields.dhcp.checked) { fill({ dhcp: true, ip: '', mask: '', gateway: '', dns: '' }, true); fields.ip.placeholder = 'assigned by DHCP'; }
    else fill({ dhcp: false, ip: applied.ip || '', mask: applied.mask || '', gateway: applied.gateway || '', dns: applied.dns || '' }, false);
  });

  async function packet(path, color = '#ffb547', ms = 450) {
    const pk = $('packet');
    const [core, ring] = pk.querySelectorAll('circle');
    core.setAttribute('fill', color); ring.setAttribute('stroke', color);
    pk.setAttribute('opacity', 1);
    await moveAlong(pk, path.map((n) => POS[n]), ms);
    pk.setAttribute('opacity', 0);
  }

  async function doApply() {
    if (busy || done) return;
    err.textContent = '';
    for (const f of Object.values(fields)) f.removeAttribute('aria-invalid');
    if (fields.dhcp.checked) {
      busy = true; clearBadges();
      out('C:\\> ipconfig /renew');
      const steps = [
        ['pc', 'router', 'DHCP Discover — "Is there a DHCP server out there?" (broadcast)', '#3dd6c6'],
        ['router', 'pc', `DHCP Offer — "You can have ${NET.dhcpLease.ip}"`, '#ffb547'],
        ['pc', 'router', `DHCP Request — "I'll take ${NET.dhcpLease.ip}, please"`, '#3dd6c6'],
        ['router', 'pc', 'DHCP Acknowledge — lease granted for 8 hours', '#ffb547'],
      ];
      for (const [a, b, text, col] of steps) {
        caption(text);
        await packet(a === 'pc' ? ['pc', 'switch', 'router'] : ['router', 'switch', 'pc'], col, 380);
        await sleep(150);
      }
      applied = { dhcp: true, leased: true };
      fill({ dhcp: true, ...NET.dhcpLease }, true);
      caption(''); busy = false; paintPc();
      out(`Lease obtained: ${NET.dhcpLease.ip} / ${NET.dhcpLease.mask}, gateway ${NET.dhcpLease.gateway}, DNS ${NET.dhcpLease.dns}`, 'ok');
      return;
    }
    const c = { dhcp: false, ip: fields.ip.value.trim(), mask: fields.mask.value.trim(), gateway: fields.gateway.value.trim(), dns: fields.dns.value.trim() };
    const bad = [];
    if (c.ip && !validIp(c.ip)) bad.push(['ip', 'IP address must look like 192.168.10.20']);
    if (c.mask && !validMask(c.mask)) bad.push(['mask', 'Subnet mask must be valid, e.g. 255.255.255.0']);
    if (c.gateway && !validIp(c.gateway)) bad.push(['gateway', 'Gateway must be a valid IPv4 address']);
    if (c.dns && !validIp(c.dns)) bad.push(['dns', 'DNS server must be a valid IPv4 address']);
    if (bad.length) { for (const [k] of bad) fields[k].setAttribute('aria-invalid', 'true'); err.textContent = bad.map((b) => b[1]).join('. ') + '.'; return; }
    applied = c; paintPc(); clearBadges();
    out('Settings applied.', 'ok');
  }

  function ipconfig() {
    const e = effective(applied);
    out('C:\\> ipconfig /all');
    out(`   DHCP enabled . . . . : ${e.dhcp ? 'Yes' : 'No'}\n   IPv4 Address . . . . : ${e.ip || '(none)'}\n   Subnet Mask  . . . . : ${e.mask || '(none)'}\n   Default Gateway  . . : ${e.gateway || '(none)'}\n   DNS Server . . . . . : ${e.dns || '(none)'}`);
  }

  async function doPing(target) {
    if (busy || done) return;
    busy = true; clearBadges();
    const draft = { ip: fields.ip.value.trim(), mask: fields.mask.value.trim(), gateway: fields.gateway.value.trim(), dns: fields.dns.value.trim(), dhcp: fields.dhcp.checked };
    const e = effective(applied);
    const unapplied = ['dhcp', 'ip', 'mask', 'gateway', 'dns'].some((k) => !!draft[k] !== !!e[k] || (typeof draft[k] === 'string' && draft[k] !== (e[k] || '')));
    out(`C:\\> ping ${TARGET_CMD[target]}`);
    if (unapplied) out('(Reminder: the active settings are still the old ones — you have not pressed Apply.)', 'warn');
    const r = ping(e, target);
    caption('');
    const route = r.hops;
    if (route.length > 1) trail($('fx'), route.map((n) => POS[n]), r.ok, (route.length - 1) * 420);
    if (route.length > 1) await packet(route, '#ffb547', 420);
    if (r.ok) {
      await packet([...route].reverse(), '#3dd6c6', 300);
      badge(route[route.length - 1], true);
      out(r.reason, 'ok');
      if (target === 'domain') await checkSolved(e);
    } else {
      badge(r.failNode, false);
      fails++;
      out(r.reason, 'bad');
    }
    busy = false;
  }

  async function checkSolved(e) {
    const problem = goalProblem(e, goal, goalText);
    if (problem) { out(`Internet works, but this is not what the ticket asked for: ${problem}`, 'warn'); return; }
    done = true;
    out('✔ Ticket resolved.', 'ok');
    session.finish(Math.max(0, fails - 3) * 3, `${fails} failed pings.`);
  }

  apply.addEventListener('click', doApply);
  form.addEventListener('submit', (ev) => { ev.preventDefault(); doApply(); });
  const click = (ev) => {
    const p = ev.target.closest('[data-ping]'); if (p) doPing(p.dataset.ping);
    if (ev.target.closest('[data-ipconfig]')) ipconfig();
  };
  stage.addEventListener('click', click);

  fill(init, !!init.dhcp); paintPc();
  out('Microsoft Windows [Version 10.0]\nTip: pings show where the path breaks.');
  return {
    restart() { applied = { ...init }; fails = 0; done = false; busy = false; fill(init, false); paintPc(); clearBadges(); term.replaceChildren(); out('Reset to the original (broken) settings.'); },
    destroy() { stage.removeEventListener('click', click); },
  };
}
