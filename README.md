# Helpdesk Trainer

Hands-on, animated exercises for learning first-line IT support.

| Ticket | Skill |
|---|---|
| Printer does not print (random fault each run: power, paper, cable, toner, stuck job, offline) | Systematic troubleshooting |
| Set a static IP | IP / mask / gateway / DNS |
| Stuck on 169.254.x.x | DHCP (animated Discover/Offer/Request/Ack) |
| Duplicate IP | Static ranges, conflicts |
| Wrong gateway / wrong DNS / wrong mask | Isolating the broken hop with `ping` (packet animation shows where it dies) |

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
