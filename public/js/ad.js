import { h, svg } from './dom.js';
import { sleep, moveAlong } from './anim.js';

const OUS = ['Staging', 'Sales', 'Finance', 'IT', 'Disabled-Users'];
const GROUPS = ['Sales-Share', 'Finance-Share', 'VPN-Users', 'Domain-Admins'];
const META = {
  gpo:     { who: 't.maly',        test: 'Run gpupdate /force on his PC' },
  trust:   { who: 'a.kral',        test: 'Ask the user to log in' },
  skew:    { who: 'k.dvorak',      test: 'Ask the user to log in' },
  newhire: { who: 'p.kowal',       test: 'Check onboarding checklist' },
  leaver:  { who: 'm.wisniewski',  test: 'Check offboarding checklist' },
};

export function mountAd(stage, session) {
  const sc = session.exercise.data.scenario, meta = META[sc];
  let mistakes = 0, wasted = 0, failed = 0, done = false, busy = false;
  const s = { user: null, pc: { trust: sc !== 'trust', skew: sc === 'skew' }, verified: false, drives: [] };
  if (sc === 'gpo') s.user = { name: meta.who, ou: 'Staging', enabled: true, groups: ['Domain-Users', 'Sales-Share'], mustChange: false };
  else if (sc === 'newhire') s.user = null;
  else if (sc === 'leaver') s.user = { name: meta.who, ou: 'Finance', enabled: true, groups: ['Domain-Users', 'Finance-Share', 'VPN-Users'], mustChange: false };
  else s.user = { name: meta.who, ou: 'Sales', enabled: true, groups: ['Domain-Users'], mustChange: false };
  const initial = JSON.stringify(s);

  const scene = svg(`
<rect width="760" height="380" fill="#0f1a40" rx="14"/>
<g transform="translate(120 170)"><rect x="-44" y="-34" width="88" height="56" rx="6" fill="#16224f" stroke="#6d7fb5" stroke-width="3"/><rect x="-38" y="-28" width="76" height="44" rx="2" fill="#070d24"/><text id="scr" y="-8" text-anchor="middle" fill="#22b14c" font-size="13" font-family="Consolas,monospace"></text><text id="drv" y="8" text-anchor="middle" fill="#ffc20e" font-size="14" font-family="Consolas,monospace"></text><path d="M-54 22 h108 l-8 10 h-92z" fill="#6d7fb5"/><text y="60" text-anchor="middle" fill="#dfe6f7" font-size="15">User PC</text></g>
<line x1="170" y1="170" x2="560" y2="170" stroke="#2c3b78" stroke-width="4" stroke-linecap="round"/>
<g transform="translate(620 170)"><rect x="-42" y="-60" width="84" height="120" rx="8" fill="#16224f" stroke="#ffc20e" stroke-width="3"/><g fill="#22b14c"><rect x="-30" y="-46" width="60" height="9" rx="2"/><rect x="-30" y="-28" width="60" height="9" rx="2"/><rect x="-30" y="-10" width="60" height="9" rx="2"/></g><text y="84" text-anchor="middle" fill="#dfe6f7" font-size="15">Domain Controller</text><text id="dcOu" y="100" text-anchor="middle" fill="#9fb0dc" font-size="13" font-family="Consolas,monospace"></text></g>
<g id="packet" opacity="0"><rect x="-14" y="-8" width="28" height="16" rx="4" fill="#ffc20e"/><text id="pkt" y="4" text-anchor="middle" font-size="12" fill="#1b1200">GPO</text></g>
<text id="cap" x="380" y="350" text-anchor="middle" fill="#22b14c" font-size="14"></text>`, { viewBox: '0 0 760 380', class: 'scene', role: 'img', 'aria-label': 'User PC and domain controller' });
  const $ = (id) => scene.querySelector('#' + id);
  const log = h('ol', { class: 'log', 'aria-live': 'polite' });
  const say = (m, k = 'info') => log.prepend(h('li', { class: k }, m));
  const card = h('div', { class: 'usercard' });
  const nameIn = h('input', { id: 'uname', placeholder: 'username, e.g. j.smith', autocomplete: 'off', spellcheck: 'false' });
  const ouSel = h('select', { 'aria-label': 'Organizational unit' }, OUS.map((o) => h('option', { value: o }, o)));
  const grpSel = h('select', { 'aria-label': 'Group' }, GROUPS.map((g) => h('option', { value: g }, g)));
  const b = (id, label, cls = '') => h('button', { class: 'btn small ' + cls, type: 'button', 'data-do': id }, label);

  stage.append(h('div', { class: 'stage-grid' }, h('div', { class: 'scene-wrap' }, scene, h('h3', null, 'Event log'), log),
    h('div', { class: 'panel' },
      h('h3', null, 'Active Directory Users and Computers'), card,
      h('h3', null, 'User'),
      sc === 'newhire' ? h('div', { class: 'btnrow' }, nameIn, ouSel, b('create', 'Create user', 'primary')) : null,
      h('div', { class: 'btnrow' }, b('move', 'Move to selected OU'), b('disable', 'Disable'), b('enable', 'Enable'), b('delete', 'Delete', 'danger')),
      h('div', { class: 'btnrow' }, grpSel, b('addg', 'Add to group'), b('remg', 'Remove from group')),
      h('div', { class: 'btnrow' }, b('verify', 'Verify identity'), b('reset', 'Reset password (must change)')),
      h('h3', null, 'Computer'),
      h('div', { class: 'btnrow' }, b('resetpc', 'Reset computer account'), b('rejoin', 'Rejoin PC to domain'), b('time', 'Sync time with domain')),
      h('h3', null, 'Check'), h('div', { class: 'btnrow' }, h('button', { class: 'btn primary', type: 'button', 'data-do': 'test' }, meta.test)))));
  // OU selector for non-create scenarios lives next to Move button
  if (sc !== 'newhire') stage.querySelector('[data-do=move]').before(ouSel);

  function render() {
    const u = s.user;
    card.replaceChildren(u ? h('div', null,
      h('div', null, 'Account: ', h('b', null, u.name), ' — ', h('b', { class: u.enabled ? 'ok' : 'bad' }, u.enabled ? 'enabled' : 'disabled')),
      h('div', null, 'OU: ', h('b', null, u.ou)), h('div', null, 'Groups: ', u.groups.join(', ')),
      h('div', null, 'Must change password: ', u.mustChange ? 'yes' : 'no'),
      h('div', null, 'Caller identity: ', h('b', { class: s.verified ? 'ok' : 'warn' }, s.verified ? 'verified' : 'not verified')))
      : h('p', { class: 'muted' }, `${meta.who} does not exist yet.`),
      h('div', { class: 'muted' }, `PC: trust ${s.pc.trust ? 'OK' : 'BROKEN'} · clock ${s.pc.skew ? '+3h 12m off' : 'in sync'}`));
    $('drv').textContent = s.drives.join(' ');
    $('dcOu').textContent = u ? `CN=${u.name},OU=${u.ou}` : '';
  }

  const wasteful = (m) => { wasted++; say(m); };
  const needUser = () => (s.user ? true : (say('That account does not exist yet.', 'bad'), false));

  async function flash(label, back = false) {
    const pk = $('packet'); $('pkt').textContent = label; pk.setAttribute('opacity', 1);
    const a = { x: 170, y: 170 }, d = { x: 580, y: 170 };
    await moveAlong(pk, back ? [d, a] : [a, d], 700); pk.setAttribute('opacity', 0);
  }

  function missing() {
    const u = s.user, m = [];
    if (sc === 'newhire') {
      if (!u) return ['account p.kowal is not created'];
      if (u.ou !== 'Sales') m.push('user must be in the Sales OU');
      if (!u.groups.includes('Sales-Share')) m.push('missing Sales-Share');
      if (u.groups.includes('Domain-Admins')) m.push('has Domain-Admins (far too much access!)');
      if (!u.mustChange) m.push('password change at first login is not forced');
    } else if (sc === 'leaver') {
      if (!u) return ['account was deleted'];
      if (u.enabled) m.push('account is still enabled');
      if (u.groups.some((g) => g !== 'Domain-Users')) m.push('still has group access: ' + u.groups.filter((g) => g !== 'Domain-Users').join(', '));
      if (u.ou !== 'Disabled-Users') m.push('not moved to Disabled-Users OU');
    }
    return m;
  }

  async function test() {
    if (busy || done) return;
    busy = true;
    const fail = (msg) => { failed++; say(msg, 'bad'); busy = false; };
    const win = async (msg) => { say(msg, 'ok'); done = true; busy = false; render(); session.finish(mistakes * 10 + wasted * 4 + Math.max(0, failed - 1) * 5, `${mistakes} policy mistakes, ${wasted} unnecessary changes, ${failed} failed checks.`); };
    if (sc === 'gpo') {
      await flash('GPO');
      if (s.user.ou !== 'Sales') { $('scr').textContent = ''; return fail(`gpresult: no policy applied. The user is in OU "${s.user.ou}", which has no drive-mapping GPO.`); }
      s.drives = ['S:']; $('scr').textContent = 'gpupdate OK'; return win('Drive S: (Sales) is mapped. The GPO applied because the user is in the Sales OU.');
    }
    if (sc === 'trust' || sc === 'skew') {
      await flash('login');
      if (!s.pc.trust) { $('scr').textContent = 'ERROR'; await flash('✗', true); return fail('"The trust relationship between this workstation and the primary domain failed."'); }
      if (s.pc.skew) { $('scr').textContent = 'ERROR'; await flash('✗', true); return fail('"There is a time difference between the client and server." (KRB_AP_ERR_SKEW)'); }
      $('scr').textContent = 'Welcome'; await flash('✓', true); return win('The user logs in successfully.');
    }
    const m = missing();
    if (m.length) { await flash('?'); return fail('Checklist not complete: ' + m.join('; ') + '.'); }
    await flash('✓'); return win('Checklist complete.');
  }

  const sensitiveCheck = () => {
    if (!s.verified) { mistakes++; say('Policy: verify the requester\'s identity (HR ticket / callback) before changing credentials. Nothing was changed.', 'bad'); return false; }
    return true;
  };

  async function act(id) {
    const u = s.user;
    switch (id) {
      case 'create': {
        const n = nameIn.value.trim().toLowerCase();
        if (n !== meta.who) return say(`The ticket asks for username "${meta.who}".`, 'bad');
        if (u) return say('That user already exists.');
        s.user = { name: n, ou: ouSel.value, enabled: true, groups: ['Domain-Users'], mustChange: false };
        say(`User ${n} created in OU ${ouSel.value}.`, ouSel.value === 'Sales' ? 'ok' : 'info'); break;
      }
      case 'move': if (!needUser()) break; if (u.ou === ouSel.value) { wasteful('Already in that OU.'); break; } u.ou = ouSel.value; say(`Moved to OU ${u.ou}.`, 'ok'); break;
      case 'disable': if (!needUser()) break; if (!u.enabled) { wasteful('Already disabled.'); break; } u.enabled = false; say('Account disabled.', 'ok'); break;
      case 'enable': if (!needUser()) break; if (u.enabled) { wasteful('Already enabled.'); break; } u.enabled = true; say('Account enabled.'); break;
      case 'delete': if (!needUser()) break; mistakes++; say('You deleted the account — mailbox and files are scheduled for destruction! Policy: disable first, keep 30 days. Restored from the AD Recycle Bin this time.', 'bad'); break;
      case 'addg': {
        if (!needUser()) break; const g = grpSel.value;
        if (g === 'Domain-Admins') { mistakes += 2; say('Domain-Admins is the keys to the whole kingdom. Revoked — never grant this for a ticket like this.', 'bad'); break; }
        if (u.groups.includes(g)) { wasteful('Already a member.'); break; }
        u.groups.push(g); say(`Added to ${g}.`); if (!(sc === 'newhire' && g === 'Sales-Share')) wasted += sc === 'leaver' ? 1 : 0; break;
      }
      case 'remg': {
        if (!needUser()) break; const g = grpSel.value;
        if (!u.groups.includes(g)) { wasteful('Not a member of that group.'); break; }
        u.groups = u.groups.filter((x) => x !== g); say(`Removed from ${g}.`, 'ok'); break;
      }
      case 'verify': s.verified = true; say('Identity confirmed (HR ticket + callback to a known number).', 'ok'); break;
      case 'reset':
        if (!needUser()) break; if (!sensitiveCheck()) break;
        u.mustChange = true; say('Temporary password set; user must change it at next login.', sc === 'newhire' ? 'ok' : 'info');
        if (sc !== 'newhire') wasted++; break;
      case 'resetpc': if (sc === 'trust' && !s.pc.trust) { s.pc.trust = true; say('Computer account reset and secure channel re-established.', 'ok'); } else wasteful('That did nothing useful: the computer account was fine.'); break;
      case 'rejoin': if (sc === 'trust' && !s.pc.trust) { s.pc.trust = true; say('PC rejoined to the domain (slower than resetting the account, but it works).', 'ok'); } else wasteful('Rejoining a healthy PC is pointless and disruptive.'); break;
      case 'time': if (s.pc.skew) { s.pc.skew = false; say('w32tm /resync: clock now matches the domain controller.', 'ok'); } else wasteful('The clock was already in sync.'); break;
      case 'test': return test();
    }
    render();
  }

  const click = (e) => { const t = e.target.closest('[data-do]'); if (t && !done) act(t.dataset.do); };
  stage.addEventListener('click', click);
  render();
  say(sc === 'newhire' || sc === 'leaver' ? 'HR ticket received. Do the job, then run the checklist.' : 'Ticket received. Use the check button to see the symptom first.');
  return {
    restart() { Object.assign(s, JSON.parse(initial)); done = false; mistakes = 0; wasted = 0; failed = 0; busy = false; $('scr').textContent = ''; log.replaceChildren(); render(); say('Scenario reset.'); },
    destroy() { stage.removeEventListener('click', click); },
  };
}
