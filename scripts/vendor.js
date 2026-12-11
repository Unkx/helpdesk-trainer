// Copies the sql.js (SQLite -> WASM) runtime into public/vendor so the browser can load it from our own origin.
import { cpSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const from = path.join(root, 'node_modules', 'sql.js', 'dist');
const to = path.join(root, 'public', 'vendor');
mkdirSync(to, { recursive: true });
for (const f of ['sql-wasm.js', 'sql-wasm.wasm']) cpSync(path.join(from, f), path.join(to, f));
console.log('sql.js copied to public/vendor');
