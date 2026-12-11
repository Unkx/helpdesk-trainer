// Pure simulation of the office network. No DOM, so it is unit-tested in test/.
export const NET = {
  network: '192.168.10.0',
  mask: '255.255.255.0',
  gateway: '192.168.10.1',
  printer: '192.168.10.50',
  pc2: '192.168.10.60',
  dhcpLease: { ip: '192.168.10.137', mask: '255.255.255.0', gateway: '192.168.10.1', dns: '192.168.10.1' },
  dnsOk: ['192.168.10.1', '8.8.8.8', '8.8.4.4', '1.1.1.1'],
  internetIp: '8.8.8.8',
  domain: 'google.com',
};

export function toInt(ip) {
  if (typeof ip !== 'string') return null;
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip.trim());
  if (!m) return null;
  const o = m.slice(1).map(Number);
  if (o.some((n) => n > 255)) return null;
  return ((o[0] << 24) | (o[1] << 16) | (o[2] << 8) | o[3]) >>> 0;
}
export const validIp = (s) => toInt(s) !== null;
export function validMask(s) {
  const n = toInt(s);
  if (n === null || n === 0) return false;
  const inv = (~n) >>> 0;
  return (inv & (inv + 1)) === 0; // contiguous ones then zeros
}
export function sameSubnet(a, b, mask) {
  const [x, y, m] = [toInt(a), toInt(b), toInt(mask)];
  if (x === null || y === null || m === null) return false;
  return ((x & m) >>> 0) === ((y & m) >>> 0);
}
export const lastOctet = (ip) => toInt(ip) & 255;

/** Resolve what the NIC really has after pressing Apply. */
export function effective(applied) {
  if (applied.dhcp && applied.leased) return { ...NET.dhcpLease, dhcp: true };
  return { ...applied };
}

/**
 * Simulate `ping target` from the user's PC.
 * target: 'gateway' | 'printer' | 'pc2' | 'internet' | 'domain'
 * returns { ok, hops: node ids the packet reaches, failNode, reason }
 */
export function ping(cfg, target) {
  const fail = (hops, failNode, reason) => ({ ok: false, hops, failNode, reason });
  const ip = (cfg.ip || '').trim();
  if (!ip || ip === '0.0.0.0') return fail(['pc'], 'pc', 'General failure. The PC has no IP address configured.');
  if (!validIp(ip)) return fail(['pc'], 'pc', `"${ip}" is not a valid IPv4 address.`);
  if (!validMask(cfg.mask)) return fail(['pc'], 'pc', 'Subnet mask is missing or invalid.');
  if (ip.startsWith('169.254.'))
    return fail(['pc', 'switch'], 'switch', 'Self-assigned 169.254.x.x (APIPA) address: no DHCP lease, nobody answers.');

  const dest = { gateway: NET.gateway, printer: NET.printer, pc2: NET.pc2, internet: NET.internetIp, domain: NET.domain }[target];
  const lan = target === 'gateway' || target === 'printer' || target === 'pc2';
  const lanNode = { gateway: 'router', printer: 'printer', pc2: 'pc2' }[target];

  // Which addresses on the real 192.168.10.0/24 segment are already taken?
  const taken = { [NET.gateway]: 'the router', [NET.printer]: 'the printer', [NET.pc2]: 'PC2' };
  if (taken[ip]) return fail(['pc', 'switch'], 'switch', `IP address conflict: ${ip} is already used by ${taken[ip]}.`);

  // Need to be on the real segment.
  if (!sameSubnet(ip, NET.gateway, cfg.mask))
    return fail(['pc'], 'pc', `Destination host unreachable. ${ip}/${cfg.mask} is not in the same subnet as the router ${NET.gateway}.`);
  if (!sameSubnet(ip, NET.network, NET.mask))
    return fail(['pc', 'switch'], 'switch', 'Traffic leaves the PC but the router drops it: wrong network.');
  const last = lastOctet(ip);
  if (last === 0 || last === 255) return fail(['pc'], 'pc', `${ip} is a network/broadcast address and cannot be used by a host.`);

  if (lan) return { ok: true, hops: ['pc', 'switch', lanNode], failNode: null, reason: `Reply from ${dest}` };

  // Leaving the LAN requires a correct default gateway.
  const gw = (cfg.gateway || '').trim();
  if (!gw) return fail(['pc'], 'pc', 'No default gateway configured: the PC does not know how to leave the subnet.');
  if (!validIp(gw)) return fail(['pc'], 'pc', `"${gw}" is not a valid gateway address.`);
  if (gw !== NET.gateway)
    return fail(['pc', 'switch'], 'switch', `Request timed out: default gateway ${gw} does not answer (no such device).`);

  if (target === 'internet') return { ok: true, hops: ['pc', 'switch', 'router', 'internet'], failNode: null, reason: `Reply from ${dest}` };

  const dns = (cfg.dns || '').trim();
  if (!dns) return fail(['pc', 'switch', 'router'], 'router', 'Ping request could not find host google.com: no DNS server configured.');
  if (!NET.dnsOk.includes(dns))
    return fail(['pc', 'switch'], 'switch', `Ping request could not find host google.com: DNS server ${dns} does not respond.`);
  return { ok: true, hops: ['pc', 'switch', 'router', 'internet'], failNode: null, reason: 'Reply from 142.250.74.46 (google.com)' };
}

/** Does the applied config satisfy the ticket's requirements? Returns null or an explanation naming the wrong fields. */
export function goalProblem(cfg, goal, goalText) {
  const d = [];
  if ('dhcp' in goal && !!cfg.dhcp !== goal.dhcp)
    d.push(goal.dhcp ? 'automatic (DHCP) addressing should be ON' : 'automatic (DHCP) addressing should be OFF — the ticket wants manual settings');
  const label = { ip: 'IP address', mask: 'Subnet mask', gateway: 'Default gateway' };
  for (const k of ['ip', 'mask', 'gateway'])
    if (goal[k] && cfg[k] !== goal[k]) d.push(`${label[k]} is ${cfg[k] || 'empty'}, the ticket wants ${goal[k]}`);
  if (goal.ipRange) {
    const last = lastOctet(cfg.ip);
    if (!sameSubnet(cfg.ip, NET.network, NET.mask) || last < goal.ipRange[0] || last > goal.ipRange[1])
      d.push(`IP address ${cfg.ip || 'empty'} is outside the allowed range .${goal.ipRange[0]} – .${goal.ipRange[1]}`);
  }
  if (goal.dnsValid && !NET.dnsOk.includes(cfg.dns)) d.push(`DNS server ${cfg.dns || 'empty'} is not a reachable resolver`);
  if (!d.length) return null;
  return `${goalText || 'The settings do not match the ticket.'} Fix: ${d.join('; ')}.`;
}
