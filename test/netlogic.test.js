import test from 'node:test';
import assert from 'node:assert/strict';
import { ping, validMask, validIp, sameSubnet, goalProblem, effective } from '../public/js/netlogic.js';
import { exercises } from '../src/seed.js';
import { openDb, listExercises, addCompletion, stats } from '../src/db.js';

const good = { ip: '192.168.10.25', mask: '255.255.255.0', gateway: '192.168.10.1', dns: '8.8.8.8' };

test('validators', () => {
  assert.ok(validIp('10.0.0.1')); assert.ok(!validIp('256.1.1.1')); assert.ok(!validIp('1.2.3'));
  assert.ok(validMask('255.255.255.0')); assert.ok(validMask('255.255.255.252'));
  assert.ok(!validMask('255.0.255.0')); assert.ok(!validMask('0.0.0.0'));
  assert.ok(sameSubnet('192.168.10.5', '192.168.10.200', '255.255.255.0'));
  assert.ok(!sameSubnet('192.168.10.5', '192.168.11.5', '255.255.255.0'));
});

test('good config reaches everything', () => {
  for (const t of ['gateway', 'printer', 'pc2', 'internet', 'domain']) assert.ok(ping(good, t).ok, t);
});

test('empty config fails at pc', () => {
  const r = ping({ ip: '', mask: '', gateway: '', dns: '' }, 'gateway');
  assert.equal(r.ok, false); assert.equal(r.failNode, 'pc');
});

test('APIPA fails', () => assert.equal(ping({ ...good, ip: '169.254.88.12', mask: '255.255.0.0' }, 'gateway').ok, false));
test('conflict with printer fails', () => assert.match(ping({ ...good, ip: '192.168.10.50' }, 'gateway').reason, /conflict/));
test('wrong gateway: LAN ok, internet fails', () => {
  const c = { ...good, gateway: '192.168.10.254' };
  assert.ok(ping(c, 'gateway').ok); assert.ok(!ping(c, 'internet').ok);
});
test('bad DNS: internet ok, domain fails', () => {
  const c = { ...good, dns: '192.168.10.99' };
  assert.ok(ping(c, 'internet').ok); assert.ok(!ping(c, 'domain').ok);
});
test('/30 mask breaks gateway reachability', () => assert.ok(!ping({ ...good, mask: '255.255.255.252' }, 'gateway').ok));
test('dhcp lease works once leased', () => {
  assert.ok(ping(effective({ dhcp: true, leased: true }), 'domain').ok);
});

test('every IP exercise is unsolved initially and solvable', () => {
  for (const e of exercises.filter((x) => x.kind === 'ip')) {
    const { cfg, goal, goalText } = e.data;
    const start = effective({ ...cfg });
    assert.ok(!ping(start, 'domain').ok || goalProblem(start, goal, goalText), `${e.id} starts solved`);
  }
  const by = Object.fromEntries(exercises.map((e) => [e.id, e.data]));
  const fixes = {
    'ip-static': { dhcp: false, ...good },
    'ip-dhcp': effective({ dhcp: true, leased: true }),
    'ip-conflict': { dhcp: false, ...good, ip: '192.168.10.150' },
    'ip-gateway': { dhcp: false, ...good, ip: '192.168.10.31' },
    'ip-dns': { dhcp: false, ...good, ip: '192.168.10.42' },
    'ip-mask': { dhcp: false, ...good },
  };
  for (const [id, cfg] of Object.entries(fixes)) {
    assert.ok(ping(cfg, 'domain').ok, id);
    assert.equal(goalProblem(cfg, by[id].goal, by[id].goalText), null, id);
  }
});

test('server db', () => {
  const db = openDb(':memory:');
  assert.equal(listExercises(db).length, exercises.length);
  assert.ok(addCompletion(db, 'ip-dns', 90)); assert.ok(!addCompletion(db, 'nope', 90));
  assert.equal(stats(db)[0].completions, 1);
});
