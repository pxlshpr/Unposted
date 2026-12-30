// The little server: what it hands out, what it doesn't, and what it says when something changes.
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { serve } from '../lib/serve.mjs';

const BAKERY = fileURLToPath(new URL('../examples/bakery', import.meta.url));
let top, s, at;
before(async () => {
  top = mkdtempSync(join(tmpdir(), 'unposted-test-'));
  cpSync(BAKERY, join(top, 'posts'), { recursive: true });
  writeFileSync(join(top, 'secret.png'), 'not yours');
  writeFileSync(join(top, 'posts/.hidden.png'), 'not yours');
  writeFileSync(join(top, 'posts/notes.html'), '<script>alert(1)</script>');
  mkdirSync(join(top, 'posts-too'));
  writeFileSync(join(top, 'posts-too/also.png'), 'not yours');
  s = await serve({ where: [join(top, 'posts')], picks: 'picks.json' });
  at = `http://127.0.0.1:${s.port}`;
});
after(() => { s?.close(); rmSync(top, { recursive: true, force: true }); });

// As it is sent: fetch() would tidy the address first.
const raw = (path, o = {}) => new Promise((yes, no) => { const q = request({ host: '127.0.0.1', port: s.port, path, ...o }, (r) => { const all = []; r.on('data', (d) => all.push(d)); r.on('end', () => yes({ code: r.statusCode, head: r.headers, body: Buffer.concat(all) })); }); q.on('error', no); q.end(o.body); });

test('the page, its scripts and the list are there', async () => {
  for (const [p, type] of [['/', 'text/html'], ['/app.js', 'text/javascript'], ['/app.css', 'text/css'], ['/gsap.js', 'text/javascript'], ['/fonts/handjet.woff2', 'font/woff2'], ['/list', 'application/json']]) {
    const r = await fetch(at + p);
    assert.equal(r.status, 200, p);
    assert.ok(r.headers.get('content-type').startsWith(type), `${p}: ${r.headers.get('content-type')}`);
  }
  const l = await (await fetch(`${at}/list`)).json();
  assert.deepEqual(l.designs.map((d) => d.id), ['tide', 'seven', 'three', 'night', 'queue', 'waves']);
  assert.equal(l.keeps, true);
  assert.ok(!JSON.stringify(l).includes(top), 'the list says nothing of where the folder is');
});

test('only pictures and films of the folder itself', async () => {
  for (const p of ['/files/../secret.png', '/files/%2e%2e/secret.png', '/files/..%2fsecret.png', '/files/%2e%2e%2fsecret.png', '/files/x/../../secret.png', '/files/../posts-too/also.png', '/files//etc/hosts', '/files/.hidden.png', '/files/notes.html', '/files/unposted.json.js', '/files/', '/files', '/../lib/serve.mjs', '/%2e%2e/package.json', '/..%2fpackage.json', '/files/tide-post.png%00.html', '/files/%'])
    assert.notEqual((await raw(p)).code, 200, p);
  assert.equal((await raw('/files/tide-post.png')).code, 200);
});

test('a film comes in the parts that a browser asks for', async () => {
  const whole = readFileSync(join(top, 'posts/waves-reel.mp4')), n = whole.length;
  for (const [range, a, b] of [['bytes=0-1', 0, 1], ['bytes=100-', 100, n - 1], ['bytes=-50', n - 50, n - 1], [`bytes=10-${n * 2}`, 10, n - 1]]) {
    const r = await raw('/files/waves-reel.mp4', { headers: { range } });
    assert.equal(r.code, 206, range);
    assert.equal(r.head['content-range'], `bytes ${a}-${b}/${n}`);
    assert.ok(r.body.equals(whole.subarray(a, b + 1)), range);
  }
  assert.equal((await raw('/files/waves-reel.mp4', { headers: { range: `bytes=${n}-` } })).code, 416);
  const all = await raw('/files/waves-reel.mp4');
  assert.equal(all.code, 200);
  assert.ok(all.body.equals(whole));
  assert.equal((await raw('/files/waves-reel.mp4', { headers: { 'if-none-match': all.head.etag } })).code, 304);
  const head = await raw('/files/waves-reel.mp4', { method: 'HEAD' });
  assert.deepEqual([head.code, head.body.length, Number(head.head['content-length'])], [200, 0, n]);
});

test('what is picked is kept beside the posts, and another site can’t say it', async () => {
  const pick = (picks, headers = {}) => fetch(`${at}/picks`, { method: 'POST', body: JSON.stringify({ picks }), headers });
  assert.equal((await pick(['tide', 7, 'seven'], { origin: at })).status, 200);
  assert.deepEqual(JSON.parse(readFileSync(join(top, 'posts/picks.json'), 'utf8')).picks, ['tide', 'seven']);
  assert.equal((await pick(['waves'], { origin: 'https://elsewhere.example' })).status, 403);
  assert.equal((await pick(['tide', 'seven'], { origin: 'https://mac.example:8549', 'x-forwarded-host': 'mac.example:8549' })).status, 200, 'an https address in front of it');
  assert.deepEqual(JSON.parse(readFileSync(join(top, 'posts/picks.json'), 'utf8')).picks, ['tide', 'seven']);
  assert.equal((await raw('/picks', { method: 'POST', body: '{' })).code, 500);
  assert.equal((await raw('/list', { method: 'POST', body: '{}' })).code, 405);
});

test('a new post in the folder is told of, and is in the list', async () => {
  const dir = join(top, 'fresh');
  mkdirSync(dir);
  cpSync(join(BAKERY, 'tide-post.png'), join(dir, 'tide.png'));
  await new Promise((ok) => setTimeout(ok, 300));
  const f = await serve({ where: [dir] }), here = `http://127.0.0.1:${f.port}`, stop = new AbortController(), ids = async () => (await (await fetch(`${here}/list`)).json()).designs.map((d) => d.id);
  try {
    assert.deepEqual(await ids(), ['tide']);
    const ear = (await fetch(`${here}/live`, { signal: stop.signal })).body.getReader(), text = new TextDecoder();
    const heard = (async () => { for (let all = ''; ;) { const { value, done } = await ear.read(); if (done) return false; if ((all += text.decode(value)).includes('data: changed')) return true; } })();
    await new Promise((ok) => setTimeout(ok, 400));
    cpSync(join(BAKERY, 'seven-post.png'), join(dir, 'new-one.png'));
    assert.equal(await Promise.race([heard, new Promise((ok) => setTimeout(ok, 4000, 'nothing heard'))]), true);
    await new Promise((ok) => setTimeout(ok, 300));
    assert.deepEqual(await ids(), ['new-one', 'tide']);
  } finally { stop.abort(); f.close(); }
});

test('under a path of its own', async () => {
  const b = await serve({ where: [BAKERY], base: '/posts/' });
  try {
    const go = (p) => fetch(`http://127.0.0.1:${b.port}${p}`, { redirect: 'manual' });
    assert.deepEqual([(await go('/posts')).status, (await go('/posts/')).status, (await go('/posts/list')).status, (await go('/list')).status, (await go('/postsx/')).status], [302, 200, 200, 404, 404]);
  } finally { b.close(); }
});
