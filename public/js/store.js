// Per-visitor database: a real SQLite engine (sql.js, compiled to WASM) whose file is
// persisted to this browser's IndexedDB. Nothing here ever leaves the device.
const IDB = 'helpdesk-trainer', KEY = 'sqlite-file';
let SQL, db, saveTimer, persistent = true;

function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(IDB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
const idbGet = async () => { const d = await idb(); return new Promise((res, rej) => { const q = d.transaction('kv').objectStore('kv').get(KEY); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); };
const idbPut = async (bytes) => { const d = await idb(); return new Promise((res, rej) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(bytes, KEY); t.oncomplete = res; t.onerror = () => rej(t.error); }); };

const SCHEMA = `
CREATE TABLE IF NOT EXISTS attempts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  exercise_id TEXT    NOT NULL,
  score       INTEGER NOT NULL,
  seconds     INTEGER NOT NULL,
  hints_used  INTEGER NOT NULL,
  mistakes    INTEGER NOT NULL,
  finished_at TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE VIEW IF NOT EXISTS progress AS
  SELECT exercise_id, COUNT(*) AS attempts, MAX(score) AS best_score,
         MIN(seconds) AS best_seconds, MAX(finished_at) AS last_done
  FROM attempts GROUP BY exercise_id;`;

export async function init() {
  SQL = await window.initSqlJs({ locateFile: (f) => `/vendor/${f}` });
  let saved;
  try { saved = await idbGet(); } catch { persistent = false; }
  db = saved ? new SQL.Database(saved) : new SQL.Database();
  db.run(SCHEMA);
  return { persistent };
}

function schedulePersist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => idbPut(db.export()).catch(() => { persistent = false; }), 150);
}

export function query(sql, params = []) {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const columns = stmt.getColumnNames(), rows = [];
    while (stmt.step()) rows.push(stmt.get());
    return { columns, rows };
  } finally { stmt.free(); }
}
/** Free-form SQL for the "My data" console. */
export function exec(sql) {
  const res = db.exec(sql);
  schedulePersist();
  return res;
}
export function saveAttempt({ exerciseId, score, seconds, hints, mistakes }) {
  db.run('INSERT INTO attempts (exercise_id, score, seconds, hints_used, mistakes) VALUES (?,?,?,?,?)',
    [exerciseId, score, seconds, hints, mistakes]);
  schedulePersist();
}
export function progress() {
  const { columns, rows } = query('SELECT * FROM progress');
  return Object.fromEntries(rows.map((r) => [r[0], Object.fromEntries(columns.map((c, i) => [c, r[i]]))]));
}
export function reset() {
  db.run("DELETE FROM attempts; DELETE FROM sqlite_sequence WHERE name = 'attempts';");
  schedulePersist();
}
export const isPersistent = () => persistent;
