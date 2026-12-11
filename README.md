# Helpdesk Trainer

Hands-on, animated exercises for learning first-line IT support. Pick a ticket, diagnose the fault, apply a fix, and watch the packet travel the network until it arrives, or dies at the broken hop.

43 tickets across printers, networking, Wi-Fi, accounts, Active Directory, switches, workstations, e-mail and security. Dark and light themes. Works on desktop and phone.

![Ticket list](docs/home.png)

| Dark | Light |
|---|---|
| ![Switch ticket in the dark theme](docs/ticket-dark.png) | ![Network ticket in the light theme](docs/ticket-light.png) |

## Tickets

| Area | Tickets | Skill practised |
|---|---|---|
| Printers | Does not print (random fault each run: power, paper, cable, toner, stuck job, offline) | Systematic troubleshooting |
| Printers (network) | Printer changed IP, stale DNS record, wrong subnet, duplicate IP, hostname typo | `ping` / `nslookup`, DHCP vs static, DNS A records |
| Printers (front panel) | Wrong mask, missing digit in the port IP, set up a brand-new printer | Typing IP / mask / gateway on the printer panel, APIPA `169.254.x.x`, reserved ranges |
| Networking | Static IP, stuck on 169.254 (DHCP), duplicate IP, wrong gateway / DNS / mask, typo, broadcast address, missing DNS, three faults at once | Isolating the broken hop with `ping` |
| Wi-Fi | Laptop will not use Wi-Fi (random: airplane mode, adapter off, stale password, guest network, weak signal) | Wi-Fi troubleshooting |
| Accounts | User cannot log in (random: locked, disabled, forgotten password, missing group) | Identity verification, least privilege |
| Active Directory | Wrong OU / GPO, trust relationship failed, Kerberos clock skew, onboard a new hire, offboard a leaver | AD administration and policy |
| Switches | Wrong VLAN, shut-down port, duplex mismatch, trunk missing a VLAN, err-disabled port, broadcast-storm loop, find a rogue device by MAC | VLANs, trunks, port security, CLI `show` commands |
| Workstations | Slow PC, no sound, "No signal" monitor, wrong keyboard layout, blue screen after an update, install needs admin | Inspect-then-fix triage |
| E-mail and remote | Full mailbox, VPN refusing a wrong clock, mapped drive missing at home | Inspect-then-fix triage |
| Security | User typed a password on a phishing page | Incident response basics |

Scoring: 100 points, minus 15 per hint, minus penalties for wasted pings, workarounds, risky "fixes" (reinstalling Windows, making a user admin, switching the firewall off) and fixing without checking first. Never below 10.

## Databases

- **Server: SQLite** (`node:sqlite`, no native dependencies). Holds the exercise catalogue and anonymous completion scores in `data/helpdesk.sqlite`.
- **Browser: SQLite** ([sql.js](https://github.com/sql-js/sql.js), WebAssembly) persisted in the visitor's IndexedDB. Personal attempts and progress, never uploaded. The **My data** page has a SQL console for exploring it.

## Run

Requires Node 22.13 or newer.

```
npm install   # also copies the sql.js WASM into public/vendor
npm start     # http://localhost:3000
npm test      # unit tests for the network simulation
```

Set `PORT` to change the port. After editing `src/seed.js` restart the server so the catalogue is re-seeded; the browser may need a hard reload (Ctrl+Shift+R) because static files have no cache validators.

## Project layout

```
server.js            plain http server, CSP headers, rate-limited POST /api/completions
src/db.js            SQLite access (exercises, stats, completions)
src/seed.js          exercise catalogue (upserted on startup)
src/seed-it.js       printer-panel and triage tickets
public/              the app: vanilla ES modules, hash router, no build step
public/js/netlogic.js  pure network simulation (ping, subnets, gateways), unit-tested
public/js/*.js         one engine per ticket kind
public/style.css       theme tokens (dark / light) and components
test/                  node --test
```

## Add an exercise

Add an entry to `src/seed.js` or `src/seed-it.js`: `id`, `category`, `difficulty`, `title`, `summary`, `ticket`, `hints`, `kind`, `data`.

- **`kind: 'triage'`** needs data only. Describe the device, the broken and fixed screen text, the fix ids that must be applied (`needs`) and the actions. Each action is a `check` (reveals a fact) or a `fix` (a correct one, or a wrong one with an optional `harm` penalty). See `src/seed-it.js`.
- **`kind: 'ip'`** needs data only: the starting configuration and the goal.
- A new kind needs an engine in `public/js/` exporting `mountX(stage, session)` that returns `{ restart, destroy }` and calls `session.finish(penalty, detail)`, registered in `ENGINES` in `public/js/main.js`.

## Accessibility

Reduced motion is respected: packets and paths appear without travelling, and results stay visible through colour, icons and text. The theme follows the system setting until the visitor chooses one.

## Licence

[MIT](LICENSE)
