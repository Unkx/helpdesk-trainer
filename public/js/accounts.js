import { h, svg } from './dom.js';
import { sleep, moveAlong } from './anim.js';

const GROUPS = ['Sales-Share', 'Finance-Share', 'VPN-Users', 'Domain-Admins'];
const ERR = {
  disabled: 'Your account has been disabled. Contact your system administrator.',
  locked: 'Your account has been locked out. Too many failed sign-in attempts.',
  forgot: 'The password is incorrect. Try again.',
  noaccess: 'You are signed in, but opening \\\\fs01\\Finance fails: "Access denied - you do not have permission".',
};

export function mountAccounts(stage, session) {
  const faults = session.exercise.data.faults;
  const s = {};
  let mistakes = 0, wasted = 0, done = false, busy = false;

  function reset() {
    Object.assign(s, { fault: faults[Math.floor(Math.random() * faults.length)], verified: false, locked: false, disabled: false, pwOk: true, groups: ['Domain-Users', 'Sales-Share'] });
    if (s.fault === 'locked') s.locked = true;
    if (s.fault === 'disabled') s.disabled = true;
    if (s.fault === 'forgot') s.pwOk = false;
  }
  reset();

  const scene = svg(`
<rect width="760" height="380" fill="#121821" rx="14"/>
<g transform="translate(110 200)"><circle cy="-52" r="26" fill="#5b6b82"/><path d="M-44 20 a44 44 0 0 1 88 0z" fill="#5b6b82"/><text y="52" text-anchor="middle" fill="#c8d2e0" font-size="13">Jana Novak</text></g>
<g transform="translate(380 170)"><rect x="-44" y="-34" width="88" height="56" rx="6" fill="#26303f" stroke="#5b6b82" stroke-width="3"/><rect x="-38" y="-28" width="76" height="44" rx="2" fill="#0b1220"/><text id="scr" y="-4" text-anchor="middle" fill="#3dd6c6" font-size="11" font-family="Consolas,monospace">login</text><path d="M-54 22 h108 l-8 10 h-92z" fill="#5b6b82"/></g>
<g transform="translate(650 170)"><rect x="-40" y="-52" width="80" height="104" rx="8" fill="#26303f" stroke="#5b6b82" stroke-width="3"/><g fill="#3dd6c6"><rect x="-28" y="-38" width="56" height="9" rx="2"/><rect x="-28" y="-20" width="56" height="9" rx="2"/><rect x="-28" y="-2" width="56" height="9" rx="2"/></g><text y="72" text-anchor="middle" fill="#c8d2e0" font-size="13">Active Directory</text></g>
<line x1="440" y1="170" x2="610" y2="170" stroke="#334155" stroke-width="4"/>
<g id="lock" transform="translate(650 250)"><rect x="-14" y="-6" width="28" height="22" rx="4" id="lockBody"/><path d="M-8 -6 v-8 a8 8 0 0 1 16 0 v8" id="lockArc" fill="none" stroke-width="4"/></g>
<g id="packet" opacity="0"><rect x="-10" y="-7" width="20" height="14" rx="3" fill="#ffb547"/><text y="4" text-anchor="middle" font-size="10" fill="#1b1200">key</text></g>
<text id="cap" x="380" y="350" text-anchor="middle" fill="#3dd6c6" font-size="14"></text>`, { viewBox: '0 0 760 380', class: 'scene', role: 'img', 'aria-label': 'User, PC and Active Directory server' });
  const $ = (id) => scene.querySelector('#' + id);
  const log = h('ol', { class: 'log', 'aria-live': 'polite' });
  const say = (m, k = 'info') => log.prepend(h('li', { class: k }, m));
  const card = h('div', { class: 'usercard' });
  const sel = h('select', { id: 'grp', 'aria-label': 'Group to add' }, GROUPS.map((g) => h('option', { value: g }, g)));
  const btn = (id, label, cls = '') => h('button', { class: 'btn ' + cls, type: 'button', 'data-do': id }, label);

  stage.append(h('div', { class: 'stage-grid' }, h('div', { class: 'scene-wrap' }, scene),
    h('div', { class: 'panel' },
      h('h3', null, 'User: j.novak'), card,
      h('h3', null, 'Phone'), h('div', { class: 'btnrow' }, btn('login', 'Ask Jana to log in', 'primary'), btn('verify', 'Verify caller identity')),
      h('h3', null, 'Admin console'), h('div', { class: 'btnrow' }, btn('unlock', 'Unlock account'), btn('enable', 'Enable account'), btn('reset', 'Reset password')),
      h('div', { class: 'btnrow' }, sel, btn('addgrp', 'Add to group')),
      h('h3', null, 'Your notes'), log)));

  function render() {
    card.replaceChildren(
      h('div', null, 'Status: ', h('b', { class: s.disabled || s.locked ? 'bad' : 'ok' }, s.disabled ? 'Disabled' : s.locked ? 'Locked out' : 'Active')),
      h('div', null, 'Identity: ', h('b', { class: s.verified ? 'ok' : 'warn' }, s.verified ? 'verified' : 'not verified')),
      h('div', null, 'Groups: ', s.groups.join(', ')));
    const bad = s.locked || s.disabled;
    $('lockBody').setAttribute('fill', bad ? '#ff6b6b' : '#5be28a');
    $('lockArc').setAttribute('stroke', bad ? '#ff6b6b' : '#5be28a');
    $('lockArc').style.transform = bad ? 'none' : 'translate(10px,-4px) rotate(18deg)';
  }

  const SENSITIVE = ['unlock', 'enable', 'reset', 'addgrp'];
  function act(id) {
    if (SENSITIVE.includes(id) && !s.verified) {
      mistakes++; say('Policy violation: you changed nothing, but you tried to act before verifying who is calling. Social engineers love this. Verify first.', 'bad'); return;
    }
    switch (id) {
      case 'verify': if (s.verified) return say('Already verified.'); s.verified = true; say('Caller confirmed employee ID and manager name. Identity verified.', 'ok'); break;
      case 'unlock': if (s.locked) { s.locked = false; say('Account unlocked.', 'ok'); } else { wasted++; say('The account is not locked — unnecessary change.'); } break;
      case 'enable': if (s.disabled) { s.disabled = false; say('Account re-enabled.', 'ok'); } else { wasted++; say('The account is already enabled.'); } break;
      case 'reset': if (!s.pwOk) { s.pwOk = true; say('Temporary password set; user must change it at next sign-in.', 'ok'); } else { wasted++; say('You reset a working password and annoyed the user for no reason.'); } break;
      case 'addgrp': {
        const g = sel.value;
        if (g === 'Domain-Admins') { mistakes += 6; say('You made a Finance clerk a domain administrator! Never grant more than the ticket needs. Revoked.', 'bad'); break; }
        if (s.groups.includes(g)) { say(`Already a member of ${g}.`); break; }
        if (g === 'Finance-Share' && s.fault === 'noaccess') { s.groups.push(g); say('Added to Finance-Share (as the error message requested).', 'ok'); }
        else { wasted++; say(`${g} is not what the error asked for. Revoked.`, 'bad'); }
        break;
      }
    }
    render();
  }

  async function login() {
    if (busy || done) return;
    busy = true;
    const pk = $('packet'), cap = $('cap');
    cap.textContent = 'Jana signs in…';
    pk.setAttribute('opacity', 1);
    await moveAlong(pk, [{ x: 140, y: 200 }, { x: 380, y: 170 }, { x: 640, y: 170 }], 600);
    pk.setAttribute('opacity', 0);
    const bad = s.disabled ? 'disabled' : s.locked ? 'locked' : !s.pwOk ? 'forgot' : (s.fault === 'noaccess' && !s.groups.includes('Finance-Share')) ? 'noaccess' : null;
    cap.textContent = '';
    if (bad) {
      $('scr').textContent = 'ERROR'; say(`Jana reads you the screen: "${ERR[bad]}"`, 'bad');
      await sleep(900); $('scr').textContent = 'login'; busy = false; return;
    }
    $('scr').textContent = 'Welcome';
    say('Jana is in and can open her files. Ticket resolved.', 'ok'); done = true; busy = false; render();
    session.finish(mistakes * 10 + wasted * 4, `${mistakes} policy mistakes, ${wasted} unnecessary changes.`);
  }

  const click = (e) => {
    const t = e.target.closest('[data-do]'); if (!t || done) return;
    t.dataset.do === 'login' ? login() : act(t.dataset.do);
  };
  stage.addEventListener('click', click);
  render();
  say('Jana is on the phone. Ask her to log in to hear the exact error.');
  return {
    restart() { reset(); done = false; mistakes = 0; wasted = 0; busy = false; log.replaceChildren(); render(); say('New caller, new problem.'); },
    destroy() { stage.removeEventListener('click', click); },
  };
}
