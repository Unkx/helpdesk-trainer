# Helpdesk Trainer

Hands-on, animated exercises for learning first-line IT support.

| Ticket | Skill |
|---|---|
| Printer does not print (random fault each run: power, paper, cable, toner, stuck job, offline) | Systematic troubleshooting |
| Network printer: printer changed IP, stale DNS record, wrong subnet, duplicate IP, hostname typo | Printers + `ping` / `nslookup`, DHCP vs static, DNS A records |
| Set a static IP | IP / mask / gateway / DNS |
| Stuck on 169.254.x.x | DHCP (animated Discover/Offer/Request/Ack) |
| Duplicate IP | Static ranges, conflicts |
| Wrong gateway / DNS / mask, typo, broadcast address, missing DNS, 3 faults at once | Isolating the broken hop with `ping` (packet animation shows where it dies) |
| Laptop will not use Wi-Fi (random: airplane, adapter off, stale password, guest network, weak signal) | Wi-Fi troubleshooting |
| User cannot log in (random: locked, disabled, forgotten password, missing group) | Accounts, identity verification, least privilege |
| Printer panel: wrong mask, missing digit in the port IP, set up a brand-new printer | Typing IP/mask/gateway on the printer front panel, APIPA 169.254 addresses, reserved ranges |
| Workstations, e-mail and security (10 triage tickets): slow PC, no sound, no monitor signal, wrong keyboard layout, BSOD after update, no-admin install, full mailbox, VPN clock, missing mapped drive, phishing | Inspect-then-fix triage; risky "fixes" cost points |
| Switches: wrong VLAN, shut-down port, duplex mismatch, trunk missing a VLAN, err-disabled port, broadcast-storm loop, find a rogue device by MAC | Layer-2 troubleshooting (VLANs, trunks, port security, STP-less loops, CLI `show` commands) |
| Active Directory: wrong OU / GPO, trust relationship failed, Kerberos clock skew, onboard a new hire, offboard a leaver | AD administration and policy |

## Databases

- **Server – SQLite** (`node:sqlite`, no native deps): exercise catalogue + anonymous completion scores (`data/helpdesk.sqlite`).
- **Browser – SQLite** ([sql.js](https://github.com/sql-js/sql.js), WASM) persisted to the visitor's IndexedDB: personal attempts/progress. Never uploaded. The **My data** page has a SQL console.

## Run

Requires Node >= 22.13.

```
npm install   # also copies the sql.js WASM into public/vendor
npm start     # http://localhost:3000
npm test
```

## Add an exercise

Add an entry to `src/seed.js`. For `kind: 'ip'` only data is needed (start config + goal); new kinds need an engine in `public/js/` registered in `main.js`.
