// Exercise catalogue. Seeded into the server's SQLite database on startup.
// `kind` selects the client-side engine; `data` is engine-specific configuration.
import { itExercises } from './seed-it.js';

const base = [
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
  {
    id: 'ip-typo',
    category: 'Networking',
    difficulty: 1,
    title: 'One wrong digit',
    summary: 'A typo in the third octet puts the PC in another network.',
    ticket:
      'Ticket #1110 — New desk, static IP 192.168.10.77 was entered by a colleague, yet nothing works. Compare what is configured with the standard before touching anything else.',
    hints: [
      'Run ipconfig and read the address digit by digit.',
      'Same /24 means the first three octets must match the router 192.168.10.1.',
      'Fix the IP to 192.168.10.77 and Apply.',
    ],
    kind: 'ip',
    data: {
      cfg: { dhcp: false, ip: '192.168.100.77', mask: '255.255.255.0', gateway: '192.168.10.1', dns: '8.8.8.8' },
      goal: { dhcp: false, ip: '192.168.10.77' },
      goalText: 'The desk standard in the ticket is 192.168.10.77.',
    },
  },
  {
    id: 'ip-broadcast',
    category: 'Networking',
    difficulty: 2,
    title: 'An address that cannot be a host',
    summary: 'The PC was given the broadcast address of the subnet.',
    ticket:
      'Ticket #1118 — Someone set 192.168.10.255 on a lab PC. Explain to yourself why it fails, then assign a valid address from the free range .100 – .199.',
    hints: [
      'In a /24, .0 is the network address and .255 is the broadcast address.',
      'Neither can be given to a host.',
      'Choose an address between .100 and .199 and Apply.',
    ],
    kind: 'ip',
    data: {
      cfg: { dhcp: false, ip: '192.168.10.255', mask: '255.255.255.0', gateway: '192.168.10.1', dns: '8.8.8.8' },
      goal: { dhcp: false, ipRange: [100, 199] },
      goalText: 'Use a host address from .100 to .199.',
    },
  },
  {
    id: 'ip-nodns',
    category: 'Networking',
    difficulty: 1,
    title: 'No DNS server configured',
    summary: 'The IP side is perfect but the DNS field is empty.',
    ticket:
      'Ticket #1125 — "I can ping addresses but typing a web address gives an error." Confirm with ping, then fix.',
    hints: [
      'Ping 8.8.8.8 first, then google.com.',
      'An empty DNS field means the PC cannot turn names into addresses.',
      'Use 192.168.10.1 (router) or 8.8.8.8.',
    ],
    kind: 'ip',
    data: {
      cfg: { dhcp: false, ip: '192.168.10.64', mask: '255.255.255.0', gateway: '192.168.10.1', dns: '' },
      goal: { dhcp: false, dnsValid: true },
      goalText: 'Configure a reachable DNS server.',
    },
  },
  {
    id: 'ip-multi',
    category: 'Networking',
    difficulty: 3,
    title: 'Everything is wrong',
    summary: 'Three faults at once: mask, gateway and DNS. Isolate them one by one.',
    ticket:
      'Ticket #1133 — A PC was restored from an old backup of another office. Keep IP 192.168.10.88 but make it a fully working member of this network.',
    hints: [
      'Fix in layers: mask first (can you reach the router?), then gateway (internet by IP?), then DNS (names?).',
      'The mask is 255.255.255.0 and the gateway 192.168.10.1.',
      'DNS can be 192.168.10.1 or 8.8.8.8.',
    ],
    kind: 'ip',
    data: {
      cfg: { dhcp: false, ip: '192.168.10.88', mask: '255.255.255.240', gateway: '10.0.0.1', dns: '10.0.0.53' },
      goal: { dhcp: false, ip: '192.168.10.88', mask: '255.255.255.0', gateway: '192.168.10.1', dnsValid: true },
      goalText: 'Keep .88 and fix mask, gateway and DNS.',
    },
  },
  {
    id: 'wifi-laptop',
    category: 'Wi-Fi',
    difficulty: 1,
    title: 'Laptop will not use Wi-Fi',
    summary: 'Airplane mode, switched-off adapter, stale password, wrong network or bad signal.',
    ticket:
      'Ticket #1140 — "My laptop cannot open the intranet." Corporate network is CorpWiFi. The password was changed on Monday to Tulip-Harbor-77. Find the cause (it differs each run) and get the intranet loading.',
    hints: [
      'Check the quick settings first: airplane mode and the Wi-Fi switch.',
      'Look at which network is connected — guest networks cannot reach the intranet.',
      'A saved network with an old password must be forgotten before reconnecting.',
    ],
    kind: 'wifi',
    data: { faults: ['airplane', 'wifiOff', 'stalePw', 'guest', 'far'], ssid: 'CorpWiFi', password: 'Tulip-Harbor-77' },
  },
  {
    id: 'acct-lockout',
    category: 'Accounts',
    difficulty: 2,
    title: 'User cannot log in',
    summary: 'Locked, disabled, forgotten password or missing group — and always verify the caller first.',
    ticket:
      'Ticket #1150 — Jana Novak (Finance) calls: "I cannot get into my work account." Different cause each run. Policy: verify the caller\'s identity BEFORE changing anything, and never grant more access than the ticket needs.',
    hints: [
      'Click "Ask Jana to log in" to read the exact error message.',
      'Verify identity (employee ID + manager) before any change.',
      'If login works but a folder is denied, it is a group membership problem — add only the group named in the error.',
    ],
    kind: 'accounts',
    data: { faults: ['locked', 'disabled', 'forgot', 'noaccess'] },
  },
  {
    id: 'ad-gpo-ou',
    category: 'Active Directory',
    difficulty: 2,
    title: 'Network drive missing (wrong OU)',
    summary: 'Group Policy maps drives per OU. The new user sits in the wrong one.',
    ticket:
      'Ticket #1201 — Tomas started in Sales last week but his S: drive never appeared. Group Policy for Sales is linked to the "Sales" OU. Find out where his account lives, fix it, and prove it with gpupdate.',
    hints: [
      'Run the PC test first: gpresult tells you which OU the user is in.',
      'GPOs apply to the OU an object is in, not to security groups.',
      'Move user t.maly to the Sales OU, then run gpupdate /force again.',
    ],
    kind: 'ad',
    data: { scenario: 'gpo' },
  },
  {
    id: 'ad-trust',
    category: 'Active Directory',
    difficulty: 2,
    title: 'Trust relationship failed',
    summary: 'A PC lost its secure channel with the domain.',
    ticket:
      'Ticket #1207 — A restored-from-snapshot PC shows: "The trust relationship between this workstation and the primary domain failed." The user account is fine. Fix the machine, not the person.',
    hints: [
      'The computer has its own account and password in AD, separate from the user.',
      'Resetting the user password will not help.',
      'Reset the computer account (or rejoin the PC to the domain).',
    ],
    kind: 'ad',
    data: { scenario: 'trust' },
  },
  {
    id: 'ad-time',
    category: 'Active Directory',
    difficulty: 3,
    title: 'Kerberos clock skew',
    summary: 'Logins fail with a cryptic error because the PC clock is hours off.',
    ticket:
      'Ticket #1213 — After a BIOS battery change a PC cannot sign in: "There is a time difference between the client and server." Kerberos tolerates only 5 minutes of drift.',
    hints: [
      'Kerberos tickets carry timestamps. Too much drift and the domain controller rejects them.',
      'Domain PCs normally sync time from a domain controller.',
      'Use "Sync time with domain" (w32tm /resync).',
    ],
    kind: 'ad',
    data: { scenario: 'skew' },
  },
  {
    id: 'ad-newhire',
    category: 'Active Directory',
    difficulty: 2,
    title: 'Onboard a new employee',
    summary: 'Create the account in the right OU with least-privilege groups.',
    ticket:
      'Ticket #1220 — HR: "Peter Kowal (username p.kowal) joins Sales on Monday." Create the account in the Sales OU, add only the Sales-Share group, and force a password change at first login. Never give admin rights.',
    hints: [
      'Type the username, pick the Sales OU and press Create user.',
      'Add Sales-Share; do not add Domain-Admins.',
      'Reset the password so the user must change it at first sign-in (verify the HR request first).',
    ],
    kind: 'ad',
    data: { scenario: 'newhire' },
  },
  {
    id: 'ad-leaver',
    category: 'Active Directory',
    difficulty: 3,
    title: 'Offboard a leaver',
    summary: 'Disable, strip access and move — never delete straight away.',
    ticket:
      'Ticket #1226 — HR: "Martin Wisniewski (m.wisniewski) left the company today." Offboard him following policy: disable the account, remove his group access, and move him to the Disabled-Users OU. Do NOT delete the account: his mailbox is under 30-day retention.',
    hints: [
      'Disabling is reversible; deleting is not.',
      'Remove Finance-Share and VPN-Users; Domain-Users stays.',
      'Move the account to the Disabled-Users OU and use the checklist button to confirm.',
    ],
    kind: 'ad',
    data: { scenario: 'leaver' },
  },
  {
    id: "sw-vlan",
    category: 'Switches',
    difficulty: 1,
    title: "PC in the wrong VLAN",
    summary: "The cable is fine but the switch port belongs to another VLAN.",
    ticket:
      "Ticket #1301 \u2014 Anna's PC (port 1) has a link light but no IP address and no network. Office devices use VLAN 10. Inspect the port on the switch and fix its VLAN.",
    hints: [
      "Click port 1 and compare its VLAN with the office VLAN (10).",
      "Test the connection to see where the packet dies.",
      "Set the access VLAN to 10 and Apply."
    ],
    kind: 'switch',
    data: { scenario: "vlan" },
  },
  {
    id: "sw-shutdown",
    category: 'Switches',
    difficulty: 1,
    title: "Printer port is shut down",
    summary: "An administratively disabled port: no link, no light.",
    ticket:
      "Ticket #1308 \u2014 The office printer (port 2) is unreachable and its switch light is off. The printer itself is fine. Check the port and bring it up \u2014 do not touch other ports.",
    hints: [
      "Run \"show interfaces status\" and look at port 2.",
      "\"disabled\" / admin down means someone ran \"shutdown\".",
      "Set Admin status to up and Apply."
    ],
    kind: 'switch',
    data: { scenario: "shutdown" },
  },
  {
    id: "sw-duplex",
    category: 'Switches',
    difficulty: 2,
    title: "Speed and duplex mismatch",
    summary: "Link is up but the PC crawls: one side is hard-coded.",
    ticket:
      "Ticket #1315 \u2014 Anna's PC (port 1) works but file copies crawl and the switch shows many late collisions. The PC network card is set to auto-negotiate. Fix the switch port.",
    hints: [
      "Look at port 1: speed 10 / half duplex is hard-coded.",
      "A fixed setting on one side and auto on the other causes a duplex mismatch.",
      "Set speed and duplex to auto (or 1000/full) and Apply."
    ],
    kind: 'switch',
    data: { scenario: "duplex" },
  },
  {
    id: "sw-trunk",
    category: 'Switches',
    difficulty: 3,
    title: "IP phone dead: trunk missing a VLAN",
    summary: "The uplink must carry VLAN 20 (voice) as well as VLAN 10.",
    ticket:
      "Ticket #1322 \u2014 IP phones (VLAN 20, port 3) show \"No network\", but PCs in VLAN 10 work. Phones must reach the router through the uplink on port 8. Find what the trunk does not allow.",
    hints: [
      "Test the phone: the packet dies at the uplink, not at the phone port.",
      "Open port 8: which VLANs does the trunk allow?",
      "Add VLAN 20 to the allowed list (10,20) and Apply."
    ],
    kind: 'switch',
    data: { scenario: "trunk" },
  },
  {
    id: "sw-errdisable",
    category: 'Switches',
    difficulty: 3,
    title: "Port err-disabled by port security",
    summary: "Someone plugged in a mini switch and port security shut the port.",
    ticket:
      "Ticket #1330 \u2014 A colleague's PC on port 4 died overnight. \"show interfaces status\" says err-disabled: port security saw a second MAC address. Remove the cause first, then recover the port (shutdown, then no shutdown).",
    hints: [
      "Open port 4: a rogue mini switch is plugged in under the desk.",
      "Remove the rogue device. If you recover the port first, it just shuts down again.",
      "Set admin to down, Apply, then up, Apply \u2014 and test."
    ],
    kind: 'switch',
    data: { scenario: "errdisable" },
  },
  {
    id: "sw-loop",
    category: 'Switches',
    difficulty: 3,
    title: "Network crawling: broadcast storm",
    summary: "A patch cable joins two wall sockets and creates a switching loop.",
    ticket:
      "Ticket #1337 \u2014 The whole office is crawling, every switch light blinks wildly. Yesterday someone tidied the patch panel. Find the two ports that are connected to each other and break the loop.",
    hints: [
      "Run \"show interfaces status\": which two ports show the same \"loop\" note?",
      "Ports 5 and 6 are wall sockets \u2014 their cable goes back to the same switch.",
      "Unplug the cable on one of them (or shut one port) and test."
    ],
    kind: 'switch',
    data: { scenario: "loop" },
  },
  {
    id: "sw-mac",
    category: 'Switches',
    difficulty: 2,
    title: "Find a device by MAC address",
    summary: "Use the MAC address table to locate and isolate a rogue laptop.",
    ticket:
      "Ticket #1344 \u2014 Security: \"A device with MAC address aa:bb:cc:00:99:07 is scanning the network.\" Find its port with \"show mac address-table\" and shut that port down. Do not disturb other ports.",
    hints: [
      "Run show mac address-table and look for the MAC from the ticket.",
      "The port name hides the device; the MAC table shows which port learned it.",
      "Open that port, set Admin status to down, Apply, then run the check."
    ],
    kind: 'switch',
    data: { scenario: "mac" },
  },
  {
    id: "np-oldip",
    category: 'Printers',
    difficulty: 2,
    title: "Printer changed its IP address",
    summary: "After a power cut the printer took a new DHCP address; the PC still sends jobs to the old one.",
    ticket:
      "Ticket #1401 \u2014 Since this morning's power cut nobody can print to the network printer. The Windows printer port is 192.168.10.50. Find the printer's real address and make printing work. Bonus: make sure it cannot happen again.",
    hints: ["Ping the port address: does anything answer? Then print a config page on the printer to read its real IP.", "The printer is in DHCP mode and got a different address after rebooting.", "Point the port to the new IP \u2014 or set a static IP on the printer so the old port address works again."],
    kind: 'netprinter',
    data: { scenario: "oldip" },
  },
  {
    id: "np-dns",
    category: 'Printers',
    difficulty: 2,
    title: "Printer found by name, but at the wrong address",
    summary: "The port uses printer01.corp, and DNS still holds the old IP.",
    ticket:
      "Ticket #1408 \u2014 The accounting printer is mapped as printer01.corp and prints stopped after the printer was re-addressed. Use nslookup, compare it with the printer's real address and fix the right thing.",
    hints: ["nslookup printer01.corp shows which IP DNS hands out.", "Print a config page: the printer really has a different IP.", "Fix the A record in the DNS console (best) \u2014 typing the IP into the port also works but hides the real problem."],
    kind: 'netprinter',
    data: { scenario: "dns" },
  },
  {
    id: "np-subnet",
    category: 'Printers',
    difficulty: 2,
    title: "Printer on the wrong subnet",
    summary: "A static IP from another office was typed into the printer panel.",
    ticket:
      "Ticket #1415 \u2014 A technician replaced the printer and typed settings from his notebook. It has a link light but no PC can reach it. The office network is 192.168.10.0/24, the printer should be 192.168.10.50, gateway 192.168.10.1.",
    hints: ["Print the config page and compare the network part of the printer IP with the PC (192.168.10.x).", "192.168.1.50 is not in 192.168.10.0/24.", "Set the printer to static 192.168.10.50 / 255.255.255.0 / gateway 192.168.10.1."],
    kind: 'netprinter',
    data: { scenario: "subnet" },
  },
  {
    id: "np-conflict",
    category: 'Printers',
    difficulty: 3,
    title: "Someone else uses the printer IP",
    summary: "A meeting-room laptop was given 192.168.10.50 statically.",
    ticket:
      "Ticket #1422 \u2014 Printing works one minute and fails the next, and sometimes pages come out on the wrong device. The printer's reserved range is 192.168.10.51 \u2013 .59. The laptop cannot be changed. Move the printer, then update the Windows port.",
    hints: ["Ping 192.168.10.50 and read who answers.", "The printer and the laptop share an address: only one can keep it.", "Set the printer to a free address in .51\u2013.59 and update the PC port to match."],
    kind: 'netprinter',
    data: { scenario: "conflict" },
  },
  {
    id: "np-typo",
    category: 'Printers',
    difficulty: 1,
    title: "Hostname typo in the printer port",
    summary: "A single typo makes DNS return \"non-existent domain\".",
    ticket:
      "Ticket #1429 \u2014 A new PC cannot print: Windows says the port is unavailable. The printer's DNS name is printer01.corp. Check the port settings carefully.",
    hints: ["nslookup the port name and watch for \"non-existent domain\".", "Compare the name letter by letter with printer01.corp.", "Correct the port address and print the test page."],
    kind: 'netprinter',
    data: { scenario: "typo" },
  },
];

export const exercises = [...base, ...itExercises];
