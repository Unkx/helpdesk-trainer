import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb, listExercises, stats, addCompletion } from './src/db.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const pub = path.join(root, 'public');
const db = openDb(process.env.DB_FILE || path.join(root, 'data', 'helpdesk.sqlite'));

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
};
const SECURITY = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

// Tiny in-memory rate limit for the only write endpoint.
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > 30;
}

function json(res, code, body) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...SECURITY });
  res.end(JSON.stringify(body));
}

function readBody(req, max = 2048) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > max) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function api(req, res, pathname) {
  if (req.method === 'GET' && pathname === '/api/exercises') return json(res, 200, listExercises(db));
  if (req.method === 'GET' && pathname === '/api/stats') return json(res, 200, stats(db));
  if (req.method === 'POST' && pathname === '/api/completions') {
    if (limited(req.socket.remoteAddress || '')) return json(res, 429, { error: 'slow down' });
    let body;
    try { body = JSON.parse(await readBody(req)); } catch { return json(res, 400, { error: 'bad json' }); }
    const score = body && body.score;
    if (typeof body?.exerciseId !== 'string' || !Number.isInteger(score) || score < 0 || score > 100)
      return json(res, 400, { error: 'invalid payload' });
    if (!addCompletion(db, body.exerciseId, score)) return json(res, 404, { error: 'unknown exercise' });
    return json(res, 201, { ok: true });
  }
  return json(res, 404, { error: 'not found' });
}

export const server = http.createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname.startsWith('/api/')) return await api(req, res, pathname);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    const rel = pathname === '/' ? '/index.html' : decodeURIComponent(pathname);
    const file = path.normalize(path.join(pub, rel));
    if (!file.startsWith(pub + path.sep)) { res.writeHead(403); return res.end(); }
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', ...SECURITY });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch (e) {
    if (e.code === 'ENOENT' || e.code === 'EISDIR') { res.writeHead(404, SECURITY); return res.end('Not found'); }
    console.error(e);
    res.writeHead(500, SECURITY); res.end('Server error');
  }
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  server.listen(port, () => console.log(`Helpdesk Trainer on http://localhost:${port}`));
}
