// Exercise catalogue. Seeded into the server's SQLite database on startup.
// `kind` selects the client-side engine; `data` is engine-specific configuration.
export const exercises = [
  {
    id: 'printer-not-printing',
    category: 'Printers',
    difficulty: 1,
    title: 'The printer does not print',
    summary: 'Walk the checklist: power, paper, cable, toner, queue, status.',
    ticket:
      'Ticket #1042 — Anna from Accounting: "I sent the invoices to the printer 20 minutes ago and nothing comes out. Please help!" Find the real cause and get a test page out.',
    hints: [
      'Start with the physical layer: does the printer have power, paper and a cable?',
      'Use "Print test page" to see a symptom — each fault behaves differently.',
      'If the hardware is fine, open the print queue on the computer and look at the status.',
    ],
    kind: 'printer',
    data: { faults: ['power', 'paper', 'cable', 'toner', 'stuck', 'offline'] },
  },
  {
    id: 'ip-static',
    category: 'Networking',
    difficulty: 1,
    title: 'Set a static IP address',
    summary: 'Configure IP, subnet mask, gateway and DNS by hand.',
    ticket:
      'Ticket #1051 — The new reception PC has no network. Company standard for this desk: IP 192.168.10.25, mask 255.255.255.0, gateway 192.168.10.1, DNS 8.8.8.8. Configure it, press Apply, then prove it works with a ping.',
    hints: [
      'The LAN is 192.168.10.0/24. A /24 network uses mask 255.255.255.0.',
      'The default gateway is the router: 192.168.10.1.',
      'After typing the values you must press Apply — then ping google.com.',
    ],
    kind: 'ip',
    data: {
      cfg: { dhcp: false, ip: '', mask: '', gateway: '', dns: '' },
      goal: { dhcp: false, ip: '192.168.10.25', mask: '255.255.255.0', gateway: '192.168.10.1' },
      goalText: 'Static settings must match the desk standard from the ticket.',
    },
  },
  {
    id: 'ip-dhcp',
    category: 'Networking',
    difficulty: 1,
    title: 'Stuck on 169.254.x.x (DHCP)',
    summary: 'Switch a laptop back to automatic addressing and watch DHCP work.',
    ticket:
      'Ticket #1063 — A laptop shows an address starting with 169.254 and cannot reach anything. Our office hands out addresses automatically. Do not type addresses by hand: fix it the proper way.',
    hints: [
      '169.254.x.x is an APIPA address: Windows gave itself one because it found no DHCP server.',
      'Tick "Obtain an IP address automatically".',
      'Press Apply and watch the Discover → Offer → Request → Acknowledge exchange.',
    ],
    kind: 'ip',
    data: {
      cfg: { dhcp: false, ip: '169.254.88.12', mask: '255.255.0.0', gateway: '', dns: '' },
      goal: { dhcp: true },
      goalText: 'The ticket asks for automatic (DHCP) addressing, not manual values.',
    },
  },
  {
    id: 'ip-conflict',
    category: 'Networking',
    difficulty: 2,
    title: 'Duplicate IP address',
    summary: 'Two devices claim the same address. Pick a free one from the static range.',
    ticket:
      'Ticket #1077 — "Windows says there is an IP address conflict." This PC uses a static address. Known devices: router .1, printer .50, PC2 .60. The free static range is 192.168.10.100 – 192.168.10.199. Pick an unused address in that range; keep mask, gateway and DNS correct.',
    hints: [
      'The PC currently uses 192.168.10.50 — that belongs to the printer.',
      'Choose any address from .100 to .199. Never use .0 (network), .255 (broadcast) or the router.',
      'Press Apply, then ping the printer and google.com.',
    ],
    kind: 'ip',
    data: {
      cfg: { dhcp: false, ip: '192.168.10.50', mask: '255.255.255.0', gateway: '192.168.10.1', dns: '8.8.8.8' },
      goal: { dhcp: false, ipRange: [100, 199] },
      goalText: 'Static address must be inside the free range .100 – .199.',
    },
  },
  {
    id: 'ip-gateway',
    category: 'Networking',
    difficulty: 2,
    title: 'Can reach the office, not the internet',
    summary: 'Local pings work but the internet does not: the default gateway is wrong.',
    ticket:
      'Ticket #1088 — "I can open the shared printer but no website loads." Find which hop breaks the path with ping and fix the setting.',
    hints: [
      'Ping the router (192.168.10.1), then 8.8.8.8, then google.com. Where does it stop?',
      'Local traffic does not need a gateway; anything outside the subnet does.',
      'The router is 192.168.10.1 — the PC points to a different address.',
    ],
    kind: 'ip',
    data: {
      cfg: { dhcp: false, ip: '192.168.10.31', mask: '255.255.255.0', gateway: '192.168.10.254', dns: '8.8.8.8' },
      goal: { dhcp: false, gateway: '192.168.10.1' },
      goalText: 'The gateway must be the router, 192.168.10.1.',
    },
  },
  {
    id: 'ip-dns',
    category: 'Networking',
    difficulty: 2,
    title: 'Websites do not load, ping 8.8.8.8 works',
    summary: 'Name resolution fails: spot a broken DNS server.',
    ticket:
      'Ticket #1094 — "Internet is down" — but Skype-style apps with IP addresses work. Prove the network layer is fine, then find the name-resolution fault.',
    hints: [
      'Ping 8.8.8.8 (works) then ping google.com (fails): the path is fine, the name lookup is not.',
      'Which DNS server does this PC use? Does that address exist on our network?',
      'Use the router (192.168.10.1) or a public resolver such as 8.8.8.8.',
    ],
    kind: 'ip',
    data: {
      cfg: { dhcp: false, ip: '192.168.10.42', mask: '255.255.255.0', gateway: '192.168.10.1', dns: '192.168.10.99' },
      goal: { dhcp: false, dnsValid: true },
      goalText: 'Use a reachable DNS server.',
    },
  },
  {
    id: 'ip-mask',
    category: 'Networking',
    difficulty: 3,
    title: 'Wrong subnet mask',
    summary: 'The mask is too narrow, so the gateway looks like a foreign network.',
    ticket:
      'Ticket #1101 — A technician "tidied up" a PC and now it cannot reach the router even though IP and gateway look right. Check every field, not just the IP.',
    hints: [
      'Compare the PC and the gateway: are they in the same subnet with the current mask?',
      '255.255.255.252 is a /30 — it only holds 2 usable hosts.',
      'The office LAN is a /24, so the mask is 255.255.255.0.',
    ],
    kind: 'ip',
    data: {
      cfg: { dhcp: false, ip: '192.168.10.25', mask: '255.255.255.252', gateway: '192.168.10.1', dns: '8.8.8.8' },
      goal: { dhcp: false, mask: '255.255.255.0' },
      goalText: 'The LAN mask is 255.255.255.0.',
    },
  },
];
