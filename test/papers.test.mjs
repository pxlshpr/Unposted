// What the papers say is true: the options, devices and fields in them are those of the code, their examples work, and their links lead somewhere.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { HELP, OPTIONS, viewed, WORDS } from '../lib/main.mjs';
import { read } from '../lib/read.mjs';
import { DEVICES } from '../web/devices.js';
import { SCREENS } from '../web/instagram.js';
import { sort } from '../web/sort.js';
import { format, parse } from '../web/state.js';

const top = fileURLToPath(new URL('..', import.meta.url)), text = (f) => readFileSync(join(top, f), 'utf8');
const PAPERS = ['README.md', 'llms.txt', 'CONTRIBUTING.md', 'AGENTS.md', 'CHANGELOG.md', ...readdirSync(join(top, 'docs')).filter((f) => f.endsWith('.md')).map((f) => `docs/${f}`)], REFERENCE = text('docs/REFERENCE.md'), LLMS = text('llms.txt'), PAGE = text('demo/about.html');
const blocks = (s, kind) => [...s.matchAll(/^```(\w*)\n([^]*?)^```$/gm)].filter((m) => m[1] === kind).map((m) => m[2]);

test('every option is in the help and in the reference, and none is made up', () => {
  const real = Object.keys(OPTIONS).filter((o) => o !== 'open');
  for (const o of real) { assert.ok(REFERENCE.includes(`\`--${o}`), `the reference says nothing of --${o}`); if (o !== 'help') assert.ok(HELP.includes(`--${o}`), `the help says nothing of --${o}`); }
  for (const f of ['README.md', 'llms.txt', 'docs/REFERENCE.md', 'demo/about.html'])
    for (const line of text(f).split('\n').filter((l) => /nposted (\.\/posts|\[)|^\| `--|<code>--/.test(l)))
      for (const [, o] of line.matchAll(/(?<![\w-])--([a-z][a-z-]*)/g)) assert.ok(real.includes(o) || o === 'save-dev', `${f}: --${o}`);
});

test('every device, screen and word of an address', () => {
  for (const [name, s] of [['the reference', REFERENCE], ['llms.txt', LLMS]]) {
    for (const x of [...DEVICES, ...SCREENS]) assert.ok(s.includes(`\`${x.id}\``), `${name} says nothing of ${x.id}`);
    for (const k of ['a', 'b', 'v', 'i', 's', 'on', 't', 'frame=0', 'insta=0', 'marks=1', 'full=1', 'bleed']) assert.ok(new RegExp(`\`${k}[\`=]|\`${k}\``).test(s), `${name} says nothing of ${k}`);
  }
  for (const k of WORDS) assert.ok(new RegExp(`^\\| [^|]*\`${k}[\`=]`, 'm').test(REFERENCE), `the reference says nothing of ${k}`);
  for (const d of DEVICES) assert.ok(REFERENCE.includes(`| ${d.w} x ${d.h} |`), `the size of ${d.id}`);
  const designs = ['tide', 'seven', 'three', 'low-tide', 'night'].map((id) => ({ id }));
  for (const [f, s] of [...PAPERS.map((f) => [f, text(f)]), ['the page', PAGE], ['the help', HELP]])
    for (const [, v] of s.matchAll(/(?:--view "|8540\/#|`#|"#)([a-z]+=[^"`\s]+)["`\s]/g)) { assert.doesNotThrow(() => viewed(v, designs), `${f}: ${v}`); const s = parse(v); for (const k of new URLSearchParams(v).keys()) assert.ok(['a', 'b', 'frame', 'insta'].includes(k) || new RegExp(`[#&]${k}=`).test(format(s)) || v.includes('on=iphone&') || v.endsWith('on=iphone'), `${f}: ${k} in ${v} says nothing`); }
});

test('every field of unposted.json', () => {
  const code = text('lib/read.mjs');
  for (const [, k] of code.matchAll(/\bsaid\.(\w+)/g)) assert.ok(REFERENCE.includes(`| \`${k}\` |`), `the reference says nothing of ${k}`);
  const one = REFERENCE.slice(REFERENCE.indexOf('**One of the `designs`**'));
  for (const [, k] of code.matchAll(/\bs\.(\w+)/g)) if (k !== 'split') assert.ok(one.includes(`\`${k}\``), `the reference says nothing of ${k} in a design`);
});

test('the examples of unposted.json can be read', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'unposted-papers-'));
  try {
    cpSync(join(top, 'examples/bakery'), dir, { recursive: true });
    for (const [as, of] of [['rye.png', 'three-loaves-post-1.png'], ['wheat.png', 'three-loaves-post-2.png'], ['seed.png', 'three-loaves-post-3.png'], ['waves.mp4', 'waves-reel.mp4'], ['face.png', 'tide-post.png'], ['poster.png', 'tide-story.png']]) cpSync(join(dir, of), join(dir, as));
    for (const s of [REFERENCE, LLMS]) {
      const [json] = blocks(s, 'json');
      writeFileSync(join(dir, 'unposted.json'), json);
      const l = await read([dir]), said = JSON.parse(json);
      assert.deepEqual(l.designs.map((d) => d.id), said.designs.map((d) => d.id));
      assert.equal(l.pairs.length, said.pairs.length);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('names go together the way the papers and the page say', () => {
  const POST = [1080, 1350], STORY = [1080, 1920], file = (path) => { const [w, h] = /^night/.test(path) ? [10800, 1440] : /story|\.mp4/.test(path) ? STORY : POST; return { path, src: path, w, h, film: path.endsWith('.mp4') }; };
  const comes = (paths) => sort(paths.map(file)).map((d) => `${d.name}: ${['post', 'story', 'reel'].filter((k) => d[k] && !(k === 'story' && d.reel)).map((k) => `${k}${d[k].files.length > 1 ? ` of ${d[k].files.length}` : ''}`).join(', ')}`);
  // the page: three rows of files, and what they become
  const rows = [...PAGE.matchAll(/<li><span class="files">(.*?)<\/span><i><\/i><span class="got">.*?<b>(.*?)<\/b><small>(.*?)<\/small>/g)].map(([, f, name, what]) => [[...f.matchAll(/<code>(.*?)<\/code>/g)].map((m) => m[1]), name, what]);
  assert.deepEqual(rows.map(([f]) => comes(f)), [['Loaves: post of 3'], ['Tide: post, story'], ['Waves: reel']]);
  assert.deepEqual(rows.map(([, n, w]) => `${n}: ${w}`), ['Loaves: A post to swipe through', 'Tide: A post and its story', 'Waves: A reel']);
  // the README's folder
  assert.deepEqual(comes(blocks(text('README.md'), '').find((b) => b.startsWith('posts/')).split('\n').map((l) => /^ {2}(\S+\.(?:png|mp4))/.exec(l)?.[1]).filter(Boolean)), ['Loaves: post of 3', 'Night: post of 10', 'Tide: post, story', 'Waves: reel']);
  // the reference's table
  const table = [...REFERENCE.matchAll(/^\| (`[^|]+\.png`[^|]*) \| ("[^|]*) \|$/gm)].map(([, f, says]) => [comes([...f.matchAll(/`([^`]+)`/g)].map((m) => m[1])), says]);
  assert.deepEqual(table.map(([c]) => c), [['Tide: post, story'], ['Loaves: post of 3'], ['Rye: post of 2'], ['Loaf 1: post', 'Loaf 2: post'], ['Tide: post']]);
  for (const [c, says] of table) for (const x of c) assert.ok(says.includes(`"${x.split(':')[0]}"`), `${x}, and the reference says ${says}`);
});

test('links lead somewhere', () => {
  const anchors = (f) => new Set([...text(f).matchAll(/^#+ (.+)$/gm)].map(([, h]) => h.toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/\s/g, '-')));
  const to = (f, from) => { const [file, at] = f.split('#'), p = file ? join(dirname(from), file) : from; assert.ok(existsSync(join(top, p)), `${from}: ${f}`); if (at) assert.ok(anchors(p).has(at), `${from}: ${f}`); };
  for (const f of PAPERS) {
    for (const [, l] of text(f).replace(/```[^]*?```/g, '').matchAll(/\]\(([^)\s]+)\)/g)) {
      const ours = /^https:\/\/github\.com\/pxlshpr\/Unposted\/(?:blob|tree)\/main\/(.+)$/.exec(l)?.[1];
      if (ours) to(ours, 'README.md'); else if (!/^https?:/.test(l)) to(l, f);
    }
  }
  for (const [, l] of PAGE.matchAll(/GITHUB\/blob\/main\/([^"]+)/g)) to(l, 'README.md');
  assert.ok(PAGE.includes('ADDRESS/llms.txt') && text('demo/publish.mjs').includes("'llms.txt'"), 'the page sends assistants to llms.txt, so it has to be there');
});
