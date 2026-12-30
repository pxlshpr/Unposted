// The whole tool put into a website (demo/publish.mjs): whatever its pages ask for is there, with cwebp and without it, and hidden means hidden.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const PUBLISH = fileURLToPath(new URL('../demo/publish.mjs', import.meta.url));
let top;
before(() => { top = mkdtempSync(join(tmpdir(), 'unposted-publish-test-')); mkdirSync(join(top, 'bin')); symlinkSync(process.execPath, join(top, 'bin/node')); });
after(() => rmSync(top, { recursive: true, force: true }));

function publish(name, { bare, ...env } = {}, ...args) {
  const site = join(top, name);
  mkdirSync(site);
  writeFileSync(join(site, 'index.html'), 'theirs');
  execFileSync(process.execPath, [PUBLISH, site, 'https://example.com/unposted', ...args], { env: { ...process.env, ...(bare ? { PATH: join(top, 'bin') } : {}), ...env }, stdio: ['ignore', 'ignore', 'inherit'] });
  assert.equal(readFileSync(join(site, 'index.html'), 'utf8'), 'theirs', 'the site’s own page is left alone');
  const at = join(site, 'unposted'), page = (f) => readFileSync(join(at, f), 'utf8'), asks = (s) => [...s.matchAll(/(?:src|href)="([^"#]+)"/g)].map((m) => m[1]).filter((u) => !/^(https?:|\/)/.test(u));
  return { at, page, asks };
}

for (const [name, bare] of [['with whatever is here', false], ['without cwebp', true]])
  test(`every file that the pages ask for is there, ${name}`, () => {
    const { at, page, asks } = publish(bare ? 'bare' : 'full', { bare });
    if (bare) assert.ok(readdirSync(join(at, 'demo')).includes('tide-post.png'));
    for (const f of ['index.html', 'about/index.html']) {
      const s = page(f), all = asks(s).filter((u) => !['gsap.js', './', 'about'].includes(u));                  // by the page's <base>, whatever folder it is in itself
      assert.ok(all.length > 4, `${f} asks for ${all}`);
      for (const u of all) assert.ok(existsSync(join(at, u.replace(/\/$/, '/index.json'))), `${f} asks for ${u}`);
      const list = JSON.parse(/<script type="application\/json" id="list">(.*?)<\/script>/.exec(s)[1]);
      for (const d of list.designs) for (const k of ['post', 'story', 'reel']) for (const x of d[k]?.files ?? []) assert.ok(existsSync(join(at, 'demo', x.src)), `the list names ${x.src}`);
      assert.ok(!/noindex|CREW|GITHUB|ADDRESS|<!--/.test(s.replace(/<!-- One device[^>]*-->/, '')), `something is left in ${f}`);
      for (const [, u] of s.matchAll(/https:\/\/example\.com\/unposted\/([\w.-]+)/g)) assert.ok(existsSync(join(at, u)), `${f} names ${u}`);
      assert.ok(!/href="#/.test(s), `with a <base>, a link in ${f} that begins with # leads to another page`);
      for (const [, id] of s.matchAll(/href="about#([^"]+)"/g)) assert.ok(page('about/index.html').includes(`id="${id}"`), `${f} leads to #${id}, which isn’t there`);
    }
    for (const f of readdirSync(at).filter((f) => f.endsWith('.css'))) for (const [, u] of page(f).matchAll(/url\("?([^")]+)"?\)/g)) if (!u.startsWith('data:') && !u.startsWith('#')) assert.ok(existsSync(join(at, dirname(f), u)), `${f} asks for ${u}`);
  });

test('hidden: search engines are asked to stay away, and nothing leads to GitHub', () => {
  const { page } = publish('hidden', {}, '--hidden');
  for (const f of ['index.html', 'about/index.html']) { assert.match(page(f), /name="robots" content="noindex"/); assert.ok(!page(f).includes('href="https://github.com')); }
});
