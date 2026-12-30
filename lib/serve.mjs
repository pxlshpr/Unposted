// The server: the page, the folder's files (a film in the pieces a browser asks for), the list, and a word when something changes.

import { createReadStream, watch } from 'node:fs';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { basename, dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { read } from './read.mjs';

export const WEB = fileURLToPath(new URL('../web/', import.meta.url));
// GSAP moves the page. It is fetched with the tool, from its makers, and isn't ours to hand on; without it nothing moves and everything works.
export const GSAP = (() => { try { return createRequire(import.meta.url).resolve('gsap/dist/gsap.min.js'); } catch { return null; } })();
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.m4s': 'video/iso.segment', '.mov': 'video/quicktime', '.webm': 'video/webm', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

/** o: { where: [folder or files], host, port, base, picks, heard: (list) → called when it has been read again, still: nothing moves and nothing is watched, also: (q, r, path) → true when it has answered } → { port, base, close, list } */
export async function serve(o) {
  let list = await read(o.where), stale = false;
  const root = list.root, ears = new Set(), base = (o.base ?? '').replace(/\/$/, '');

  // Saving a file is several small changes: one word for all of them, once it is quiet.
  let quiet;
  const tell = () => { stale = true; clearTimeout(quiet); quiet = setTimeout(() => { for (const r of ears) r.write('data: changed\n\n'); }, 160); };
  let eye = null;
  if (!o.still) try { eye = watch(root, { recursive: true }, (_, f) => { if (!f || (!String(f).split(sep).some((p) => p.startsWith('.')) && String(f) !== o.picks)) tell(); }); eye.on('error', () => {}); } catch { /* no word of changes on this system: reload by hand */ }

  const server = createServer(async (q, r) => {
    try {
      const url = new URL(q.url, 'http://x'), path = decodeURIComponent(url.pathname);
      if (base && path === base) return r.writeHead(302, { location: base + '/' }).end();
      if (base && !path.startsWith(base + '/')) return r.writeHead(404).end();
      const p = path.slice(base.length);
      if (o.also && (await o.also(q, r, p))) return;
      if (q.method === 'POST' && p === '/picks' && o.picks) return ours(q) ? await keep(q, r, join(root, o.picks)) : r.writeHead(403).end();
      if (q.method !== 'GET' && q.method !== 'HEAD') return r.writeHead(405).end();
      if (p === '/list') {
        if (stale) { stale = false; try { list = await read(o.where); o.heard?.(list); } catch (e) { return send(r, 500, { error: e.message }); } }
        const { root: _, left: __, ...rest } = list;                                     // neither is the page's business, that others may be looking at
        return send(r, 200, { ...rest, keeps: !!o.picks });
      }
      if (p === '/live') {
        r.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
        r.write(': here\n\n');
        ears.add(r);
        q.on('close', () => ears.delete(r));
        return;
      }
      if (p === '/gsap.js') return GSAP && !o.still ? await file(q, r, dirname(GSAP), basename(GSAP), false) : r.writeHead(200, { 'content-type': TYPE['.js'] }).end('');
      if (p.startsWith('/files/')) return await file(q, r, root, p.slice(7), true);
      return await file(q, r, WEB, p === '/' ? 'index.html' : p.slice(1), false);
    } catch (e) {
      if (!r.headersSent) r.writeHead(e?.code === 'ENOENT' || e instanceof URIError ? 404 : 500);
      r.end();
    }
  });
  await new Promise((yes, no) => { server.once('error', no); server.listen(o.port ?? 0, o.host ?? '127.0.0.1', yes); });
  const { port } = server.address();
  return { port, base, list: () => list, close: () => { eye?.close(); for (const e of ears) e.end(); server.close(); server.closeAllConnections?.(); } };
}

// Only the tool's own page may change anything: another site open in the same browser can send things here too. What stands in front of it with an https
// address says which that is; a site can't, a browser asks us first.
export const ours = (q) => { try { return !q.headers.origin || [q.headers.host, q.headers['x-forwarded-host']].includes(new URL(q.headers.origin).host); } catch { return false; } };

const send = (r, code, body) => r.writeHead(code, { 'content-type': TYPE['.json'], 'cache-control': 'no-store' }).end(JSON.stringify(body));

async function file(q, r, root, name, theirs) {
  const f = normalize(join(root, name));
  if (!(f + sep).startsWith(root.endsWith(sep) ? root : root + sep) || name.split('/').some((p) => p.startsWith('.'))) return r.writeHead(404).end();
  const ext = extname(f).toLowerCase();
  if (theirs && (!TYPE[ext] || ext === '.html' || ext === '.js')) return r.writeHead(404).end();       // of the folder only pictures, films and their lists
  const s = await stat(f);
  if (!s.isFile()) return r.writeHead(404).end();
  const tag = `"${s.size.toString(36)}-${Math.round(s.mtimeMs).toString(36)}"`;
  const head = { 'content-type': TYPE[ext] ?? 'application/octet-stream', 'cache-control': 'no-cache', etag: tag, 'accept-ranges': 'bytes', 'x-content-type-options': 'nosniff' };
  if (ext === '.svg') head['content-security-policy'] = "script-src 'none'";
  if (q.headers['if-none-match'] === tag) return r.writeHead(304, head).end();
  const m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range ?? '');
  let from = 0, to = s.size - 1, code = 200;
  if (m && (m[1] || m[2])) {
    from = m[1] ? Number(m[1]) : Math.max(0, s.size - Number(m[2]));
    to = m[1] && m[2] ? Math.min(Number(m[2]), to) : to;
    if (from > to || from >= s.size) return r.writeHead(416, { 'content-range': `bytes */${s.size}` }).end();
    code = 206;
    head['content-range'] = `bytes ${from}-${to}/${s.size}`;
  }
  head['content-length'] = s.size ? to - from + 1 : 0;
  r.writeHead(code, head);
  if (q.method === 'HEAD' || !s.size) return r.end();
  createReadStream(f, { start: from, end: to }).on('error', () => r.destroy()).pipe(r);
}

// What somebody picked on the page, kept beside the posts, so whoever started the tool can read it.
async function keep(q, r, into) {
  let body = '';
  for await (const c of q) if ((body += c).length > 20000) return r.writeHead(413).end();
  const said = JSON.parse(body);
  const picks = Array.isArray(said.picks) ? said.picks.filter((p) => typeof p === 'string').slice(0, 200) : [];
  const old = await readFile(into, 'utf8').then(JSON.parse).catch(() => ({}));
  await writeFile(into, JSON.stringify({ ...old, picks, note: String(said.note ?? '').slice(0, 4000), at: new Date().toISOString() }, null, 2) + '\n');
  return send(r, 200, { ok: true });
}
