// What a folder says, and what its unposted.json adds to it.
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { main } from '../lib/main.mjs';
import { read } from '../lib/read.mjs';
import { signed } from '../lib/size.mjs';

const BAKERY = fileURLToPath(new URL('../examples/bakery', import.meta.url));
let top;
beforeEach(() => { top = mkdtempSync(join(tmpdir(), 'unposted-read-')); });
afterEach(() => rmSync(top, { recursive: true, force: true }));
const put = (as, of = 'tide-post.png') => { mkdirSync(join(top, as, '..'), { recursive: true }); cpSync(join(BAKERY, of), join(top, as)); }, say = (o) => writeFileSync(join(top, 'unposted.json'), JSON.stringify(o));
const files = (d) => Object.fromEntries(['post', 'story', 'reel'].filter((k) => d[k]).map((k) => [k, d[k].files.map((f) => f.src)]));

test('without an unposted.json the folder says it all', async () => {
  put('tide-post.png');
  put('tide-story.png', 'tide-story.png');
  put('rye/1.png');
  put('rye/2.png');
  put('avatar.png');
  writeFileSync(join(top, 'caption.txt'), 'Bread.\n');
  writeFileSync(join(top, 'tide.txt'), 'Low tide.');
  writeFileSync(join(top, 'rye/caption.txt'), 'Rye.');
  const l = await read([top]);
  assert.deepEqual(l.designs.map((d) => [d.id, d.name, d.caption, files(d)]), [['rye', 'Rye', 'Rye.', { post: ['rye/1.png', 'rye/2.png'] }], ['tide', 'Tide', 'Low tide.', { post: ['tide-post.png'], story: ['tide-story.png'] }]]);
  assert.equal(l.account.picture, 'avatar.png');
  assert.deepEqual([l.checks, l.picks, l.start, l.counts.likes], [true, [], '', 214]);
});

test('unposted.json chooses, names and orders, and finds files by the names of a design', async () => {
  put('tide-post.png');
  put('final/version two.png');
  put('other.png');
  put('a.png');
  put('b.png');
  say({ caption: 'All of them', sticker: 'ORDER', counts: { likes: 9 }, picks: ['swipe'], checks: false, designs: [
    { id: 'swipe', post: ['b.png', 'a.png'], counts: { likes: '1.2K' }, sticker: { text: 'RYE', x: 0.2, y: 3 } },
    { id: 'tide', name: 'Low tide', note: 'The sun', caption: 'This one' },
    { id: 'last', folder: 'final', name: 'The last one' },
    { id: 'nowhere' },
  ], pairs: [{ a: 'tide', b: 'last', why: 'Which?' }, { a: 'tide', b: 'nowhere' }] });
  const l = await read([top]);
  assert.deepEqual(l.designs.map((d) => [d.id, d.name, d.note, d.caption, files(d)]), [
    ['swipe', 'Swipe', '', 'All of them', { post: ['b.png', 'a.png'] }], ['tide', 'Low tide', 'The sun', 'This one', { post: ['tide-post.png'] }], ['last', 'The last one', '', 'All of them', { post: ['final/version two.png'] }],
  ]);
  assert.deepEqual(l.designs.map((d) => d.counts?.likes), ['1.2K', undefined, undefined]);
  assert.deepEqual(l.designs.map((d) => d.sticker), [{ text: 'RYE', x: 0.2, y: 1 }, { text: 'ORDER', x: 0.5, y: 0.88 }, { text: 'ORDER', x: 0.5, y: 0.88 }]);
  assert.deepEqual([l.pairs.length, l.counts, l.picks, l.checks], [1, { likes: 9, comments: 18, reposts: 31, sends: 46 }, ['swipe'], false]);
});

test('what isn’t for Instagram is what unposted.json says is a picture, and nothing else', async () => {
  put('tide-post.png');
  put('bag.png');
  put('sign/front.png');
  put('sign/back.png');
  say({ pictures: 'Shop', designs: [{ id: 'tide', note: 'The sun', picture: { files: 'bag.png', note: 'To carry it home' } }, { id: 'door', picture: ['sign/front.png', 'sign/back.png'] }, { id: 'none', picture: [] }] });
  const l = await read([top]), all = (d) => [d.id, d.note, files(d), d.picture?.files.map((f) => f.src), d.picture?.note];
  assert.equal(l.pictures, 'Shop');
  assert.deepEqual(l.designs.map(all), [['tide', 'The sun', { post: ['tide-post.png'] }, ['bag.png'], 'To carry it home'], ['door', '', {}, ['sign/front.png', 'sign/back.png'], undefined]]);
  rmSync(join(top, 'unposted.json'));
  const plain = await read([top]);
  assert.deepEqual([plain.pictures, plain.designs.some((d) => d.picture)], ['', false], 'without it every picture is a post or a story');
  say({ designs: [{ id: 'x', picture: { files: 'gone.png' } }] });
  await assert.rejects(read([top]), /"gone.png", in unposted.json, isn't there/);
});

test('one long picture: by its shape, or as many as somebody says', async () => {
  put('queue.png', 'queue-post.png');
  const n = async (o) => { if (o) say(o); const [d] = (await read([top])).designs; return [d.post.files.length, Math.round(d.post.w), d.post.files.at(-1).part ?? null]; };
  assert.deepEqual(await n(), [10, 1080, [9, 10]]);
  assert.deepEqual(await n({ designs: [{ id: 'queue' }] }), [10, 1080, [9, 10]]);
  assert.deepEqual(await n({ designs: [{ id: 'queue', slides: 5 }] }), [5, 2160, [4, 5]]);
  assert.deepEqual(await n({ designs: [{ id: 'it', post: 'queue.png', slides: 1 }] }), [1, 10800, null]);
  put('a.png');
  assert.deepEqual(await n({ designs: [{ id: 'it', post: 'a.png', slides: 2 }] }), [2, 540, [1, 2]], 'also one that nobody would take for it');
  assert.deepEqual(await n({ designs: [{ id: 'it', post: ['a.png', 'queue.png'], slides: 3 }] }), [11, 1080, [9, 10]], 'of several files each goes by its own shape');
  for (const slides of [0, 21, 2.5, '10']) { say({ designs: [{ id: 'queue', slides }] }); await assert.rejects(read([top]), /"slides", in unposted\.json, is how many/); }
});

test('what is wrong in it is said in words', async () => {
  put('a.png');
  for (const [post, says] of [['b.png', /"b.png", in unposted.json, isn't there/], ['../a.png', /outside the folder/], ['/etc/hosts', /outside the folder/], ['unposted.json', /is no picture or film/]]) {
    say({ designs: [{ id: 'x', post }] });
    await assert.rejects(read([top]), says);
  }
  writeFileSync(join(top, 'unposted.json'), '{ "title": ');
  await assert.rejects(read([top]), /unposted\.json can't be read/);
});

test('what was meant to be shown and can’t be is told, and what is left out on purpose isn’t', async () => {
  put('tide-post.png');
  for (const f of ['IMG_4021.HEIC', 'more/scan.tiff', 'broken.png', 'old.avi', '.hidden.heic', 'avatar.heic', 'cover.png', 'menu.pdf', 'notes.txt', 'design.psd', '_old/x.heic']) { mkdirSync(join(top, f, '..'), { recursive: true }); writeFileSync(join(top, f), 'x'.repeat(300)); }
  writeFileSync(join(top, 'mine.png'), signed(readFileSync(join(BAKERY, 'tide-post.png'))));
  const l = await read([top]);
  assert.deepEqual(l.designs.map((d) => d.id), ['tide']);
  assert.deepEqual(l.left.map((f) => `${f.name}: ${f.why}`), ['broken.png: can’t be read', 'IMG_4021.HEIC: save it as JPG or PNG', 'more/scan.tiff: save it as JPG or PNG', 'old.avi: save it as MP4']);
  say({ designs: [{ id: 'tide' }] });
  assert.deepEqual((await read([top])).left, []);
  for (const [args, says] of [[['--check'], /There is nothing in .* to look at\nLeft out: a\.heic \(save it as JPG or PNG\)$/], [['--picture', 'x.png', '--view', 'a=tide'], /There is nothing in .* to make a picture of\nLeft out/]]) {
    const dir = join(top, 'only');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'a.heic'), 'x');
    await assert.rejects(main([dir, ...args]), says);
  }
});

test('files by themselves, without their folder', async () => {
  put('tide-post.png');
  put('other.png');
  assert.deepEqual((await read([join(top, 'tide-post.png')])).designs.map((d) => d.id), ['tide']);
});
