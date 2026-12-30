// Pictures from the command line, and the page as plain files. The pictures are made by a browser that is there already; where there is none, those are left out.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { main, viewed, wanted } from '../lib/main.mjs';
import { pictures } from '../lib/picture.mjs';
import { read } from '../lib/read.mjs';
import { size } from '../lib/size.mjs';
import { write } from '../lib/write.mjs';

const BAKERY = fileURLToPath(new URL('../examples/bakery', import.meta.url));
let top, posts, list;
before(async () => { top = mkdtempSync(join(tmpdir(), 'unposted-test-')); posts = join(top, 'posts'); cpSync(BAKERY, posts, { recursive: true }); list = await read([posts]); });
after(() => rmSync(top, { recursive: true, force: true }));
const wide = (b) => [b.readUInt32BE(16), b.readUInt32BE(20)], says = async (go) => { const log = console.log, out = []; console.log = (s) => out.push(s); try { await go(); } finally { console.log = log; } return out; };

test('a view is said as in the page’s address, and what isn’t there is told', () => {
  assert.equal(String(viewed('http://localhost:8540/#a=tide&s=story', list.designs)), 'a=tide&s=story');
  assert.equal(String(viewed('a=tide&on=duo', list.designs)), 'a=tide&on=duo');
  for (const [words, no] of [['a=loop', /no design “loop”\. There are: tide, seven, three, night, queue, waves/], ['s=feed', /no screen “feed”.*home, post/], ['on=iphone15', /no device “iphone15”.*iphone, iphone-max/], ['screen=story', /no word “screen”/]]) assert.throws(() => viewed(words, list.designs), no);
});

test('which pictures, and what they are called', async () => {
  const names = async (v) => (await wanted(v, list)).map((w) => w.file);
  assert.deepEqual(await names({ picture: 'x' }), ['x.png']);
  assert.deepEqual(await names({ picture: 'shots/' }), ['tide-home', 'tide-story', 'seven-home', 'seven-story', 'three-home', 'night-home', 'queue-home', 'waves-reel'].map((n) => `shots/${n}-iphone.png`));
  assert.deepEqual(await names({ picture: 'shots/', view: 'on=duo' }), ['tide-home', 'tide-story', 'seven-home', 'seven-story', 'three-home', 'night-home', 'queue-home', 'waves-reel'].map((n) => `shots/${n}-duo.png`));
  assert.deepEqual(await names({ picture: 'shots/', view: 'a=tide&b=seven&v=both&on=android' }), ['shots/tide-seven-home-android.png']);
  assert.deepEqual(await names({ picture: 'shots/', view: 'a=night&i=4' }), ['shots/night-home-iphone-4.png']);
  assert.deepEqual([await names({ picture: 'shots/', view: 's=strip' }), await names({ picture: 'shots/', view: 'a=night&b=three&v=both&s=sheet' })], [['shots/three-strip.png'], ['shots/night-three-sheet.png']], 'a strip is one of a post that has several pictures');
  await assert.rejects(wanted({ picture: 'x.png', view: 'a=tide&s=strip' }, list), /“tide” has one picture, and so no strip/);
  const views = async (view, l = list) => (await wanted({ picture: 'x.png', view }, l)).map((w) => w.view);
  assert.deepEqual([await views(), await views('on=duo'), await views('s=reel'), await views('b=tide&v=both')], [['a=tide'], ['on=duo&a=tide'], ['s=reel&a=waves'], ['b=tide&v=both&a=seven']], 'no design named: the first that is made for it');
  assert.deepEqual(await views('', { designs: [{ id: 'one', story: { files: [{ src: 'one.png' }] } }] }), ['a=one&s=story']);
  assert.deepEqual(await names({ picture: 'shots/', view: 's=reel&on=duo' }), ['shots/waves-reel-duo.png']);
  assert.deepEqual(await Promise.all([{}, { ground: 'none' }, { ground: '#f4f1ea' }].map(async (g) => (await wanted({ picture: 'x.png', ...g }, list))[0].ground)), ['white', '', '#f4f1ea']);
  // what isn't for Instagram has a picture of its own, and no device in its name
  const one = { files: [{ src: 'x.png' }] }, shop = { designs: [{ id: 'tide', post: one, picture: one }, { id: 'sign', picture: one }, { id: 'seven', post: one }] };
  assert.deepEqual((await wanted({ picture: 'shots/' }, shop)).map((w) => w.file), ['shots/tide-home-iphone.png', 'shots/tide-picture.png', 'shots/sign-picture.png', 'shots/seven-home-iphone.png']);
  assert.deepEqual([await views('a=sign', shop), await views('s=picture', shop), await views('s=picture&a=tide', shop)], [['a=sign&s=picture'], ['s=picture&a=tide'], ['s=picture&a=tide']]);
  for (const [view, says] of [['a=seven&s=picture', /“seven” has nothing for the screen “picture”/], ['a=sign&s=story', /“sign” has nothing for the screen “story”/]]) await assert.rejects(views(view, shop), says);
  await assert.rejects(wanted({ picture: 'x.webp' }, list), /\.png or a \.jpg/);
  await assert.rejects(wanted({ picture: 'x.png', at: 'soon' }, list), /seconds/);
});

test('the pictures themselves, and one that lies among the posts is no post', async (t) => {
  let made;
  try {
    made = await pictures({ where: [posts], wants: [{ view: 'a=tide' }, { view: 'a=tide&b=seven&v=both&s=story&on=iphone-small', ground: '#ff0000' }, { view: 'a=seven&s=home&frame=0&insta=0&marks=1', type: 'image/jpeg', ground: 'own' }, { card: ['a=tide', 'a=seven', 'a=three'], ground: '#F3EFFC' }, { view: 'a=night&s=strip' }, { view: 'a=night&s=sheet' }] });
  } catch (e) { if (!/no browser here|open the page here/.test(e.message)) throw e; return t.skip(e.message); }
  const [one, two, three, card, strip, sheet] = made;
  assert.ok(wide(one)[0] > 1300 && wide(one)[1] > 2700, wide(one).join());
  assert.ok(wide(two)[0] > wide(two)[1], 'two of them, side by side');
  assert.equal(three.readUInt16BE(0), 0xffd8);
  assert.deepEqual(wide(card), [1200, 630]);
  assert.ok(wide(strip)[0] > 4000 && wide(strip)[0] > wide(strip)[1] * 5, `all of a strip, and not only what is seen of it: ${wide(strip)}`);
  assert.ok(wide(sheet)[0] < wide(sheet)[1] * 3, `${wide(sheet)}`);
  for (const [n, b] of [['mine.png', one], ['mine.jpg', three]]) { writeFileSync(join(posts, n), b); assert.deepEqual(await size(join(posts, n)), { own: true }); }
  mkdirSync(join(posts, 'shots'));
  writeFileSync(join(posts, 'shots/tide.png'), one);
  rmSync(join(posts, 'unposted.json'));
  assert.deepEqual((await read([posts])).designs.map((d) => d.id), ['night', 'queue', 'seven', 'three-loaves', 'tide', 'waves']);
  cpSync(join(BAKERY, 'unposted.json'), join(posts, 'unposted.json'));
  const words = (await says(() => main([posts, '--check']))).join('\n');
  assert.match(words, /Seven sharp   #a=seven\n  Opened from a link   \(--view "a=seven&s=post&on=iphone&marks=1"\)\n    White on something bright, so it can’t be seen: the heart/);
  assert.match(words, /cuts into something on the right/);
  assert.match(words, /Waves   #a=waves\n  A film/);
  for (const view of [['--view', 'a=tide&s=grid'], []]) {
    const out = await says(() => main([posts, '--picture', join(top, 'new/folder/tide.png'), ...view]));
    assert.deepEqual(out, [join(top, 'new/folder/tide.png')]);
    assert.equal(readFileSync(out[0]).toString('latin1', 1, 4), 'PNG');
    rmSync(out[0]);
  }
});

test('one long picture is cut into files, each as it is in there', async (t) => {
  const out = join(top, 'cut');
  let said;
  try { said = await says(() => main([posts, '--slides', out])); } catch (e) { if (!/no browser here|open the page here/.test(e.message)) throw e; return t.skip(e.message); }
  assert.deepEqual(readdirSync(out), Array.from({ length: 10 }, (_, i) => `queue-${String(i + 1).padStart(2, '0')}.png`));
  assert.deepEqual([said[0], said.at(-1)], [join(out, 'queue-01.png'), 'One long loaf: 10 pictures of 1080 x 1440, in this order']);
  for (const f of readdirSync(out)) { assert.deepEqual(wide(readFileSync(join(out, f))), [1080, 1440]); assert.deepEqual(await size(join(out, f)), { own: true }, 'one that lies among the posts is no post of its own'); }
  await assert.rejects(main([posts, '--slides', out, '--view', 'a=night']), /“night” has a file for each picture already/);
  await assert.rejects(main([join(posts, 'tide-post.png'), '--slides', out]), /no long picture here/);
});

test('the page as plain files: all of it, nothing of the folder’s own names, and only one at a time', async () => {
  const out = join(top, 'out'), w = await write({ where: [posts], out }), [page] = readdirSync(out).filter((f) => f.startsWith('page-'));
  assert.deepEqual(readdirSync(out).sort(), ['index.html', page]);
  assert.equal(w.designs, 6);
  const inPage = () => JSON.parse(/<script type="application\/json" id="list">(.*?)<\/script>/.exec(readFileSync(join(out, 'index.html'), 'utf8'))[1]), l = inPage(), files = l.designs.flatMap((d) => ['post', 'story', 'reel'].flatMap((k) => d[k]?.files ?? [])).map((f) => f.src);
  assert.deepEqual(files.map((f) => f.replace(/\.(webp|png)$/, '')), ['tide-post', 'tide-story', 'seven-post', 'seven-story', 'three-post-1', 'three-post-2', 'three-post-3', ...Array.from({ length: 10 }, (_, i) => `night-post-${i + 1}`), ...Array(10).fill('queue-post-1'), 'waves-story.mp4', 'waves-story.mp4']);
  for (const f of [...files.map((f) => `files/${f}`), 'app.js', 'gsap.js', 'ship.svg', 'fonts/handjet.woff2']) assert.ok(existsSync(join(out, page, f)), f);
  for (const f of ['own.js', 'folder.js', 'picture.js', 'index.html']) assert.ok(!existsSync(join(out, page, f)), f);
  for (const f of readdirSync(join(out, page)).filter((f) => f.endsWith('.js')))                 // whatever a script asks for is there, but for the two other ways of getting posts
    for (const [, x] of readFileSync(join(out, page, f), 'utf8').matchAll(/(?:from |import\()'\.\/([\w-]+\.js)'/g)) if (!['own.js', 'folder.js'].includes(x)) assert.ok(existsSync(join(out, page, x)), `${x}, that ${f} asks for`);
  const html = readFileSync(join(out, 'index.html'), 'utf8');
  assert.match(html, /name="robots" content="noindex"/);
  assert.match(html, new RegExp(`<base href="${page}/">`));
  assert.ok(!html.includes(top), 'it says nothing of where the folder is');
  assert.ok(html.includes(`<link rel="preload" as="image" href="files/${l.designs[0].post.files[0].src}"`), 'the picture it begins with is asked for by the page itself');
  const mark = createHash('sha256');
  for (const f of readdirSync(join(out, page), { recursive: true }).filter((f) => statSync(join(out, page, f)).isFile()).sort()) mark.update(f).update(readFileSync(join(out, page, f)));
  assert.equal(page, `page-${mark.digest('hex').slice(0, 8)}`, 'its name is made of everything in it, so that a browser may keep it for good');

  writeFileSync(join(posts, 'unposted.json'), JSON.stringify({ ...JSON.parse(readFileSync(join(BAKERY, 'unposted.json'))), title: 'Two "of" them <b>', caption: '</script><script>alert(1)</script>', hello: 'Tap these', checks: false, designs: [{ id: 'tide', post: 'tide-post.png' }, { id: 'seven', post: 'seven-post.png', picture: { files: 'three-loaves-post-1.png', note: 'For the door' } }], pairs: [], pictures: 'Posters', start: '#a=seven&s=picture' }));
  writeFileSync(join(out, 'CNAME'), 'example.com');
  await write({ where: [posts], out });
  const now = readdirSync(out).sort();
  assert.deepEqual([now.length, now.includes('CNAME'), now.includes(page)], [3, true, false]);
  assert.match(readFileSync(join(out, 'index.html'), 'utf8'), /<title>Two &quot;of&quot; them &lt;b&gt;<\/title>/);
  const again = inPage();
  assert.deepEqual([again.hello, again.checks, again.designs.map((d) => d.caption)], ['Tap these', false, Array(2).fill('</script><script>alert(1)</script>')]);
  assert.deepEqual(readdirSync(join(out, now.find((f) => f.startsWith('page-')), 'files')).map((f) => f.split('.')[0]), ['seven-picture', 'seven-post', 'seven-story', 'tide-post', 'tide-story'], 'what was taken out is gone from the page');
  assert.deepEqual([again.pictures, again.designs[1].picture.note], ['Posters', 'For the door']);
  assert.match(readFileSync(join(out, 'index.html'), 'utf8'), /<link rel="preload" as="image" href="files\/seven-picture\.\w+"/);

  mkdirSync(join(top, 'theirs'));
  writeFileSync(join(top, 'theirs/index.html'), 'theirs');
  await assert.rejects(write({ where: [posts], out: join(top, 'theirs') }), /a page of its own/);
  assert.equal(readFileSync(join(top, 'theirs/index.html'), 'utf8'), 'theirs');
  await assert.rejects(write({ where: [posts], out, address: 'example.com' }), /--address/);
  rmSync(join(posts, 'unposted.json'));
  const n = (await read([posts])).designs.length;
  await write({ where: [posts], out: join(posts, 'site') });                              // written into the folder it is made from: it isn't taken for posts
  assert.equal((await read([posts])).designs.length, n);
});
