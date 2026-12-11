import { h, svg } from './dom.js';
import { sleep, moveAlong, trail, ring } from './anim.js';
import { validIp, validMask, sameSubnet, NET } from './netlogic.js';

const POS = { pc: { x: 110, y: 210 }, switch: { x: 330, y: 210 }, printer: { x: 550, y: 210 }, dns: { x: 330, y: 70 }, laptop: { x: 550, y: 335 } };
const HOST = 'printer01.corp';

function initial(sc) {
  const s = {
    printer: { mode: 'static', ip: '192.168.10.50', mask: '255.255.255.0', gw: '192.168.10.1' },
    port: '192.168.10.50', dns: '192.168.10.50', conflict: false,
  };
  if (sc === 'oldip') s.printer = { mode: 'dhcp', ip: '192.168.10.77', mask: '255.255.255.0', gw: '192.168.10.1' };
  if (sc === 'dns') { s.printer = { mode: 'static', ip: '192.168.10.77', mask: '255.255.255.0', gw: '192.168.10.1' }; s.port = HOST; }
  if (sc === 'subnet') s.printer = { mode: 'static', ip: '192.168.1.50', mask: '255.255.255.0', gw: '192.168.1.1' };
  if (sc === 'conflict') s.conflict = true;
  if (sc === 'typo') s.port = 'pritner01.corp';
  if (sc === 'mask') s.printer.mask = '255.255.255.192';
  if (sc === 'iptypo') s.port = '192.168.10.5';
  if (sc === 'newprinter') { s.printer = { mode: 'static', ip: '169.254.18.44', mask: '255.255.0.0', gw: '' }; s.port = ''; }
  return s;
}

export function mountNetPrinter(stage, session) {
  const sc = session.exercise.data.scenario;
  let s = initial(sc), failed = 0, penalty = 0, done = false, busy = false;

  const scene = svg(`<rect width="760" height="380" fill="#0f1a40" rx="14"/>
<line x1="110" y1="210" x2="550" y2="210" stroke="#2c3b78" stroke-width="4"/><line x1="330" y1="210" x2="330" y2="90" stroke="#2c3b78" stroke-width="4" stroke-dasharray="2 8" stroke-linecap="round"/><line id="lapLink" x1="330" y1="210" x2="550" y2="335" stroke="#2c3b78" stroke-width="4"/>
<g transform="translate(110 210)"><rect x="-34" y="-30" width="68" height="46" rx="6" fill="#16224f" stroke="#6d7fb5" stroke-width="3"/><rect x="-28" y="-24" width="56" height="34" rx="2" fill="#070d24"/><rect x="-24" y="25" width="48" height="6" rx="3" fill="#6d7fb5"/><text y="54" text-anchor="middle" fill="#dfe6f7" font-size="15">Your PC</text><text y="70" text-anchor="middle" fill="#9fb0dc" font-size="13" font-family="Consolas,monospace">192.168.10.25</text></g>
<g transform="translate(330 210)"><rect x="-48" y="-16" width="96" height="32" rx="6" fill="#16224f" stroke="#6d7fb5" stroke-width="3"/><g fill="#22b14c"><rect x="-38" y="-6" width="9" height="12"/><rect x="-24" y="-6" width="9" height="12"/><rect x="-10" y="-6" width="9" height="12"/><rect x="4" y="-6" width="9" height="12"/></g><text y="38" text-anchor="middle" fill="#dfe6f7" font-size="15">Switch</text></g>
<g id="nPrinter" class="node" transform="translate(550 210)"><rect x="-30" y="-6" width="60" height="30" rx="6" fill="#16224f" stroke="#6d7fb5" stroke-width="3"/><rect x="-18" y="-24" width="36" height="18" rx="2" fill="#ffffff" opacity=".85"/><rect x="-20" y="12" width="40" height="6" fill="#070d24"/><text y="46" text-anchor="middle" fill="#dfe6f7" font-size="15">Printer</text><text id="pIp" y="62" text-anchor="middle" fill="#9fb0dc" font-size="13" font-family="Consolas,monospace"></text></g>
<g transform="translate(330 70)"><rect x="-34" y="-24" width="68" height="48" rx="6" fill="#16224f" stroke="#4f86ff" stroke-width="3"/><g fill="#4f86ff"><rect x="-24" y="-14" width="48" height="6" rx="2"/><rect x="-24" y="-2" width="48" height="6" rx="2"/></g><text y="44" text-anchor="middle" fill="#dfe6f7" font-size="15">DNS server</text></g>
<g id="lap" transform="translate(550 335)"><rect x="-26" y="-18" width="52" height="30" rx="5" fill="#16224f" stroke="#ff4a55" stroke-width="3"/><text y="32" text-anchor="middle" fill="#9fb0dc" font-size="13" font-family="Consolas,monospace">Meeting laptop 192.168.10.50</text></g>
<g id="fx"></g><g id="fx2"></g><g id="badges"></g><g id="packet" opacity="0"><circle r="9" fill="#ffc20e"/></g><text id="cap" x="380" y="20" text-anchor="middle" fill="#22b14c" font-size="14"></text>`,
    { viewBox: '0 0 760 380', class: 'scene', role: 'img', 'aria-label': 'PC, switch, DNS server and network printer' });
  const $ = (id) => scene.querySelector('#' + id);
  const log = h('ol', { class: 'log', 'aria-live': 'polite' });
  const say = (m, k = 'info') => log.prepend(h('li', { class: k }, m));
  const term = h('pre', { class: 'term', tabindex: '0' });
  const out = (t, c = '') => { term.append(h('span', { class: c }, t + '\n')); term.scrollTop = term.scrollHeight; };
  const inp = (id, ph) => h('input', { id, placeholder: ph, autocomplete: 'off', spellcheck: 'false' });
  const f = { port: inp('f-port', 'IP or hostname'), pmode: h('select', { id: 'f-pmode' }, [['static', 'Static IP'], ['dhcp', 'DHCP (automatic)']].map(([v, l]) => h('option', { value: v }, l))),
    pip: inp('f-pip', 'printer IP'), pmask: inp('f-pmask', 'mask'), pgw: inp('f-pgw', 'gateway'), dns: inp('f-dns', 'A record IP') };
  const row = (l, el, id) => h('label', { class: 'frow', for: id }, h('span', null, l), el);
  const b = (act, label, cls = '') => h('button', { class: 'btn small ' + cls, type: 'button', 'data-act': act }, label);

  stage.append(h('div', { class: 'stage-grid' }, h('div', { class: 'scene-wrap' }, scene, h('h3', null, 'Command prompt'), term),
    h('div', { class: 'panel nic' },
      h('h3', null, 'Windows — printer port'), row('Port address', f.port, 'f-port'),
      h('div', { class: 'btnrow' }, b('port', 'Save port'), b('ping', 'ping port address'), b('nslookup', 'nslookup port address')),
      h('h3', null, 'Printer front panel'), row('Addressing', f.pmode, 'f-pmode'), row('IP address', f.pip, 'f-pip'), row('Subnet mask', f.pmask, 'f-pmask'), row('Gateway', f.pgw, 'f-pgw'),
      h('div', { class: 'btnrow' }, b('papply', 'Apply on printer'), b('cfg', 'Print config page')),
      h('h3', null, 'DNS server — record ' + HOST), row('A record →', f.dns, 'f-dns'), h('div', { class: 'btnrow' }, b('dsave', 'Save record')),
      h('div', { class: 'btnrow' }, h('button', { class: 'btn primary', type: 'button', 'data-act': 'print' }, 'Print test page')),
      h('h3', null, 'Your notes'), log)));

  const isIp = (x) => validIp(x);
  const resolve = (name) => (!name.trim() ? { err: 'No printer address is set in the port' } : isIp(name) ? { ip: name } : name.trim().toLowerCase() === HOST ? { ip: s.dns, viaDns: true } : { err: `Non-existent domain: ${name}` });
  const printerOnLan = () => isIp(s.printer.ip) && sameSubnet(s.printer.ip, NET.network, '255.255.255.0');
  function reach(ip) {
    if (ip === '192.168.10.50' && s.conflict && s.printer.ip === ip) return { ok: false, node: 'printer', msg: 'Duplicate IP: the printer and the Meeting laptop both claim 192.168.10.50. Replies come randomly from either.' };
    if (s.conflict && ip === '192.168.10.50' && s.printer.ip !== ip) return { ok: false, node: 'laptop', msg: 'Reply from 192.168.10.50 — but that is the Meeting laptop, not the printer. Jobs go to the wrong device.' };
    if (ip !== s.printer.ip) return { ok: false, node: 'switch', msg: `Request timed out: nothing at ${ip} (the printer is not there).` };
    if (!printerOnLan()) return { ok: false, node: 'switch', msg: `Request timed out: the printer (${s.printer.ip}) is in another subnet and not reachable from 192.168.10.0/24.` };
    if (s.printer.mask !== '255.255.255.0') return { ok: false, node: 'printer', msg: `Printer mask ${s.printer.mask} is wrong for this LAN.` };
    return { ok: true, node: 'printer', msg: `Reply from ${ip}: bytes=32 time<1ms` };
  }

  function clearMarks() { $('badges').replaceChildren(); $('fx').replaceChildren(); $('fx2').replaceChildren(); }
  const badge = (node, good) => { const p = POS[node]; ring($('fx2'), p, good); $('badges').replaceChildren(...svg(`<g class="badge ${good ? 'good' : 'bad'}" transform="translate(${p.x + 34} ${p.y - 40})"><circle r="12"/><text y="5" text-anchor="middle">${good ? '✓' : '✗'}</text></g>`).childNodes); };
  async function travel(path, color = '#ffc20e') {
    const pk = $('packet'); pk.querySelector('circle').setAttribute('fill', color); pk.setAttribute('opacity', 1);
    await moveAlong(pk, path.map((n) => POS[n]), 380); pk.setAttribute('opacity', 0);
  }
  function paint() {
    f.port.value = s.port; f.pmode.value = s.printer.mode; f.pip.value = s.printer.ip; f.pmask.value = s.printer.mask; f.pgw.value = s.printer.gw; f.dns.value = s.dns;
    f.pip.disabled = f.pmask.disabled = f.pgw.disabled = s.printer.mode === 'dhcp';
    $('pIp').textContent = ''; $('lap').style.display = $('lapLink').style.display = s.conflict ? '' : 'none';
  }
  f.pmode.addEventListener('change', () => { const d = f.pmode.value === 'dhcp'; f.pip.disabled = f.pmask.disabled = f.pgw.disabled = d; });

  async function lookup(name, announce = true) {
    const r = resolve(name);
    if (!isIp(name)) { if (announce) out(`C:\\> nslookup ${name}`); await travel(['pc', 'switch', 'dns']); await travel(['dns', 'switch', 'pc'], '#4f86ff'); }
    return r;
  }

  async function doPing() {
    out(`C:\\> ping ${s.port}`);
    const r = await lookup(s.port, false);
    if (r.err) { out(`Ping request could not find host ${s.port}. Please check the name and try again.`, 'bad'); badge('dns', false); return false; }
    if (!isIp(s.port)) out(`Pinging ${s.port} [${r.ip}] (from DNS)`);
    const t = reach(r.ip); const hop = ['pc', 'switch', t.node === 'laptop' ? 'laptop' : 'printer']; trail($('fx'), hop.map((n) => POS[n]), t.ok, (hop.length - 1) * 380); await travel(hop);
    badge(t.node, t.ok); out(t.msg, t.ok ? 'ok' : 'bad'); return t.ok;
  }

  async function act(a) {
    if (busy || done) return;
    busy = true;
    try {
      if (a === 'port') { s.port = f.port.value.trim(); say(`Printer port set to "${s.port}".`); }
      else if (a === 'dsave') { if (!isIp(f.dns.value.trim())) say('That is not a valid IPv4 address.', 'bad'); else { s.dns = f.dns.value.trim(); say(`DNS record ${HOST} now points to ${s.dns}.`, 'ok'); } }
      else if (a === 'papply') {
        if (f.pmode.value === 'dhcp') { s.printer = { mode: 'dhcp', ip: sc === 'oldip' ? '192.168.10.77' : '192.168.10.77', mask: '255.255.255.0', gw: '192.168.10.1' }; say('Printer set to DHCP and received 192.168.10.77.'); }
        else {
          const [ip, mask, gw] = [f.pip.value.trim(), f.pmask.value.trim(), f.pgw.value.trim()];
          if (!isIp(ip) || !validMask(mask) || !isIp(gw)) say('The printer panel rejects those values (invalid address or mask).', 'bad');
          else { s.printer = { mode: 'static', ip, mask, gw }; say(`Printer set to static ${ip}/${mask}, gateway ${gw}.`, 'ok'); }
        }
      }
      else if (a === 'cfg') out(`--- Printer configuration page ---\nIP mode : ${s.printer.mode === 'dhcp' ? 'DHCP' : 'Static'}\nIP      : ${s.printer.ip}\nMask    : ${s.printer.mask}\nGateway : ${s.printer.gw}\nHostname: PRN-ACC-01`);
      else if (a === 'ping') await doPing();
      else if (a === 'nslookup') {
        const r = await lookup(s.port);
        if (r.err) { out(`*** ${r.err}`, 'bad'); badge('dns', false); } else if (r.viaDns) { out(`Name: ${HOST}\nAddress: ${r.ip}`, 'ok'); badge('dns', true); } else out(`${s.port} is already an IP address — no lookup needed.`);
      }
      else if (a === 'print') {
        clearMarks(); out('Printing test page…');
        const r = await lookup(s.port, false);
        if (r.err) { failed++; badge('dns', false); say(`Windows: cannot reach the printer. ${r.err}.`, 'bad'); return; }
        const t = reach(r.ip); const hop = ['pc', 'switch', t.node === 'laptop' ? 'laptop' : 'printer']; trail($('fx'), hop.map((n) => POS[n]), t.ok, (hop.length - 1) * 380); await travel(hop);
        badge(t.node, t.ok);
        if (!t.ok) { failed++; say(`Print job failed. ${t.msg}`, 'bad'); return; }
        // working. Check workaround penalties
        if (sc === 'dns' && isIp(s.port)) penalty += 10;
        if (sc === 'newprinter') {
          const last = Number(s.printer.ip.split('.')[3]);
          if (!(last >= 51 && last <= 59)) { penalty += 10; say('Works, but the reserved printer range is 192.168.10.51–.59; this address may be handed out to a PC later.', 'warn'); }
          if (s.printer.gw !== '192.168.10.1') { penalty += 3; say('Gateway is missing or wrong: scan-to-email and updates would fail.', 'warn'); }
        }
        if (sc === 'oldip' && s.printer.mode === 'dhcp') penalty += 5;
        say('A test page slides out of the printer. Solved!', 'ok');
        const extra = sc === 'dns' && isIp(s.port) ? ' Workaround: IP in the port works until the printer moves again; fixing DNS is cleaner.' : sc === 'oldip' && s.printer.mode === 'dhcp' ? ' The printer is still on DHCP, so it may change address again — a static IP or DHCP reservation is safer.' : '';
        if (extra) say(extra.trim(), 'info');
        done = true; render();
        session.finish(penalty + Math.max(0, failed - 1) * 5, `${failed} failed prints${extra ? ', workaround used' : ''}.`);
      }
    } finally { busy = false; paint(); }
  }
  const render = () => paint();
  const click = (e) => { const t = e.target.closest('[data-act]'); if (t) act(t.dataset.act); };
  stage.addEventListener('click', click);
  paint(); out('C:\\> Tip: ping and nslookup show where the path breaks.');
  say('Ticket received. Start with a test page, then ping and nslookup.');
  return {
    restart() { s = initial(sc); failed = 0; penalty = 0; done = false; busy = false; clearMarks(); log.replaceChildren(); term.replaceChildren(); paint(); say('Scenario reset.'); },
    destroy() { stage.removeEventListener('click', click); },
  };
}
