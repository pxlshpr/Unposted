import { spawn } from 'node:child_process';
import { copyFile, mkdir, stat, writeFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { DEVICES } from '../web/devices.js';
import { SCREENS } from '../web/instagram.js';
import { counted } from '../web/seams.js';
import { parse } from '../web/state.js';
import { pictures } from './picture.mjs';
import { read } from './read.mjs';
import { serve } from './serve.mjs';
import { write } from './write.mjs';

export const HELP = `unposted: see a post before it is posted

  unposted [folder | files…]      opens a page with your posts in Instagram's own screens

  --view "a=tide&on=duo"   begin with this view: what stands behind the # in the page's address (i=4: the fourth picture of a post)
  --port 8540              the port (another one when it is taken)
  --share                  also for your phone and others on the same network
  --host ADDRESS           listen on this address only
  --base /path             under this path, behind a server of your own
  --picks FILE             keep what is picked on the page in this file, in the folder (picks.json)
  --no-open                don't open the browser

  unposted [folder | files…] --picture tide.png      a picture of a view instead: the device with the post in it

  --picture shots/         into a folder: one of every design, in every place it is made for
  --view "a=tide&b=seven&v=both&s=story&on=duo&t=dark&marks=1"      (s=strip: all pictures of one post as a strip)
  --ground COLOUR          behind the device: white (as it is), black, own (like the picture's edge), "#f4f1ea", or none
  --at SECONDS             where a film stands (1)

  unposted [folder | files…] --slides FOLDER         cuts one long picture into the pictures of a post, as files ready to upload

  unposted [folder | files…] --check                 says what Instagram's own buttons and words cover, what the grid cuts off, and what
                                                     doesn't go on as it should from one picture of a post to the next

  unposted [folder | files…] --out FOLDER            the page with your posts in it as plain files, to put on any website

  --address https://…      where it will be: then it has a card for when it is sent in a chat

A folder is read by the shape of what is in it: 4:5, 3:4 or square is a post, 9:16 a story, a film a reel. One folder per
design, or names that say it: tide-post.png, tide-story.png, seven-post.png. unposted.json adds names, notes and your account.`;

export const OPTIONS = { view: 'string', port: 'string', host: 'string', base: 'string', picks: 'string', share: 'boolean', 'no-open': 'boolean', open: 'boolean', check: 'boolean', picture: 'string', ground: 'string', at: 'string', slides: 'string', out: 'string', address: 'string', help: 'boolean' };
const PLACES = [['post', 'home'], ['story', 'story'], ['reel', 'reel'], ['picture', 'picture']];      // a kind of file, and the screen it is made for
const list = (all) => all.join(', ');
/** What lies in the folder and can't be shown, and why, in one line. */
const leftOut = ({ left }) => (left.length ? `Left out: ${list(left.slice(0, 6).map((f) => `${f.name} (${f.why})`))}${left.length > 6 ? ` and ${left.length - 6} more` : ''}` : '');
const nothing = (l, to) => new Error(`There is nothing in ${l.root} to ${to}${l.left.length ? `\n${leftOut(l)}` : ''}`);

/** Every word an address can have (web/state.js). */
export const WORDS = ['a', 'b', 'v', 'i', 's', 'on', 't', 'frame', 'insta', 'marks', 'full', 'bleed', 'picks'];
/** The words of a view, as they are in the address. What isn't there is said now, and not shown as something else. */
export function viewed(words, designs) {
  const q = new URLSearchParams((words ?? '').replace(/^[^#]*#/, '')), ids = designs.map((d) => d.id), no = (what, v, there) => { throw new Error(`There is no ${what} “${v}”. There ${there.length === 1 ? 'is' : 'are'}: ${list(there)}`); };
  for (const [k, v] of q) {
    if (!WORDS.includes(k)) no('word', k, WORDS);
    if ((k === 'a' || k === 'b') && v && !ids.includes(v)) no('design', v, ids);
    if (k === 's' && !SCREENS.some((s) => s.id === v)) no('screen', v, SCREENS.map((s) => s.id));
    if (k === 'on' && v !== 'own' && !DEVICES.some((d) => d.id === v)) no('device', v, DEVICES.map((d) => d.id));
  }
  return q;
}

/** A view that names no design gets the first one that is made for the screen it names, or the first of all, in the place that one is made for. */
function named(q, designs) {
  const own = designs.find((x) => x.id === q.get('a')), posted = own && (own.post || own.story || own.reel);
  if (own?.picture && !posted && !q.has('s')) q.set('s', 'picture');
  if (own && (q.get('s') === 'picture' ? !own.picture : !posted && own.picture)) throw new Error(`“${own.id}” has nothing for the screen “${q.get('s') ?? 'home'}”`);
  const all = SCREENS.find((s) => s.id === q.get('s'))?.many, several = (x) => x?.post?.files.length > 1;
  for (const x of all ? [own, designs.find((x) => x.id === q.get('b'))] : []) if (x && !several(x)) throw new Error(`“${x.id}” has one picture, and so no ${q.get('s')}`);
  if (own) return q;
  const kind = PLACES.find(([, screen]) => screen === q.get('s'))?.[0] ?? 'post', d = designs.find((x) => x[kind] && x.id !== q.get('b') && (!all || several(x))) ?? (all ? null : designs[0]);
  if (!d) throw new Error(`Every post here has one picture, and so there is no ${q.get('s')}`);
  q.set('a', d.id);
  if (!q.has('s') && !d.post) q.set('s', PLACES.find(([k]) => d[k])[1]);
  return q;
}

/** What `--picture` comes to: [{ file, view, … }]. */
export async function wanted(v, l) {
  if (!l.designs.length) throw nothing(l, 'make a picture of');
  const q = viewed(v.view, l.designs), own = ['a', 's', 'b'].some((k) => q.has(k)), folder = /[\\/]$/.test(v.picture) || (await stat(v.picture).then((s) => s.isDirectory(), () => false)), ext = extname(v.picture).toLowerCase();
  if (!folder && ext && !['.png', '.jpg', '.jpeg'].includes(ext)) throw new Error(`A picture is a .png or a .jpg, not a ${ext}. A folder ends in /`);
  if (v.at != null && !(Number(v.at) >= 0)) throw new Error('--at takes seconds, like 2.5');
  const type = /^\.jpe?g$/.test(ext) ? 'image/jpeg' : 'image/png', how = { ground: v.ground === 'none' ? '' : v.ground ?? 'white', at: Number(v.at ?? 1), type };
  if (!folder) return [{ file: ext ? v.picture : `${v.picture}.png`, view: String(named(q, l.designs)), ...how }];
  return (own ? [named(q, l.designs)] : l.designs.flatMap((d) => PLACES.filter(([k]) => d[k] && !(k === 'story' && d.reel?.files[0].src === d.story.files[0].src)).map(([, s]) => { const x = new URLSearchParams(q); x.set('a', d.id); x.set('s', s); return x; })))
    .map((x) => { const s = parse(String(x)); return { file: join(v.picture, `${[s.a, s.side === 'both' && s.b].filter(Boolean).join('-')}-${s.screen}${['picture', 'strip', 'sheet'].includes(s.screen) ? '' : `-${s.on}`}${s.i ? `-${s.i + 1}` : ''}.png`), view: String(x), ...how }; });
}

export async function main(args) {
  const { values: v, positionals } = parseArgs({ args, allowPositionals: true, options: Object.fromEntries(Object.entries(OPTIONS).map(([k, type]) => [k, k === 'help' ? { type, short: 'h' } : { type }])) }), where = positionals.length ? positionals : ['.'];
  if (v.help) return console.log(HELP);
  if (v.picks && /[\\/]|^\./.test(v.picks)) throw new Error('--picks takes a file name in the folder, like picks.json');
  if (v.check) {
    const l = await read(where);
    if (!l.designs.length) throw nothing(l, 'look at');
    const [found] = await pictures({ where, wants: [{ check: true }] }), still = (d) => ['post', 'story', 'reel'].some((k) => d[k]?.files.some((f) => !f.film));
    for (const d of l.designs.filter((d) => d.post || d.story || d.reel)) {
      const all = found[d.id] ?? [], places = new Map(all.toReversed().map((f) => [f.at, f])), many = d.post?.files.length;
      console.log(`${d.name}   #a=${d.id}${all.length ? '' : `\n  ${still(d) ? 'Nothing is covered' : 'A film. Those aren’t looked through: see for yourself, with --picture and marks=1'}`}`);
      for (const at of new Set(all.map((f) => f.at))) {
        const { screen, on, i } = places.get(at), here = all.filter((f) => f.at === at);
        console.log(`  ${at}   (--view "a=${d.id}&s=${screen}${on ? `&on=${on}` : ''}${i ? `&i=${i + 1}` : ''}&marks=1")`);
        for (const [why, words] of [['lost', 'White on something bright, so it can’t be seen'], ['under', 'Lies on something in the picture']]) { const these = here.filter((f) => f.why === why); if (these.length) console.log(`    ${words}: ${these.map((f) => `${f.name}${f.pics ? ` (${f.pics.length === many ? 'every picture' : counted(f.pics)})` : ''}`).join(', ')}`); }
        for (const f of here.filter((f) => !f.why)) console.log(`    ${f.says}`);
      }
    }
    if (l.left.length) console.log(leftOut(l));
    return;
  }
  if (v.picture != null) {
    const wants = await wanted(v, await read(where)), made = await pictures({ where, wants: wants.map(({ file: _, ...w }) => w) });
    for (const [i, w] of wants.entries()) { await mkdir(dirname(resolve(w.file)), { recursive: true }); await writeFile(w.file, made[i]); console.log(resolve(w.file)); }
    return;
  }
  if (v.slides != null) {
    const l = await read(where), { designs } = l, q = viewed(v.view, designs), all = designs.filter((d) => d.post?.files.length > 1 && (!q.has('a') || [q.get('a'), q.get('b')].includes(d.id))), long = all.filter((d) => d.post.files.some((f) => f.part));
    if (!long.length) throw new Error(all.length ? `${list(all.map((d) => `“${d.id}”`))} ${all.length > 1 ? 'have' : 'has'} a file for each picture already` : 'There is no long picture here. One that is as wide as several pictures of a post is cut by its shape; "slides": 5 in unposted.json says it of any other');
    const files = long.flatMap((d) => d.post.files.map((f, i) => ({ d, f, i, file: join(v.slides, `${d.id}-${String(i + 1).padStart(d.post.files.length > 9 ? 2 : 1, '0')}${f.part ? '.png' : extname(f.src)}`) }))), cut = files.filter((x) => x.f.part);
    const made = await pictures({ where, wants: cut.map(({ d, i }) => ({ slide: [d.id, i] })) });
    await mkdir(resolve(v.slides), { recursive: true });
    for (const x of files) { if (x.f.part) await writeFile(x.file, made[cut.indexOf(x)]); else await copyFile(join(l.root, x.f.src), x.file); console.log(resolve(x.file)); }
    for (const d of long) { const { w, h } = d.post; console.log(`${d.name}: ${d.post.files.length} pictures of ${Math.round(w)} x ${h}, in this order${Number.isInteger(w) ? '' : `. The long one can’t be cut evenly (${Math.round(w * 1000) / 1000} dots each), so some are a dot wider: better make it ${Math.round(w) * d.post.files.length} wide`}`); }
    return;
  }
  if (v.out != null) {
    const w = await write({ where, out: v.out, address: v.address });
    console.log(`${w.folder}\n${w.designs} ${w.designs === 1 ? 'design' : 'designs'} with their names, notes and words, ${(w.bytes / 1e6).toFixed(1)} MB. Put the folder on any website; search engines are asked to stay away.${w.card ? '' : v.address ? '\nWithout a card: there is no browser here to make one with.' : '\nWith --address https://… it also gets a card, for when it is sent in a chat.'}`);
    return;
  }
  const host = v.host ?? (v.share ? '0.0.0.0' : '127.0.0.1'), o = { where, host, base: v.base, picks: v.picks, heard: (l) => { const now = leftOut(l); if (now && now !== told) console.log(now); told = now; } };
  let s, told = '';
  for (let port = Number(v.port ?? 8540), n = 0; !s; port++, n++)
    try { s = await serve({ ...o, port }); } catch (e) { if (e.code !== 'EADDRINUSE' || v.port || n > 20) throw e; }
  const l = s.list(), n = l.designs.length, view = v.view ? `#${n ? viewed(v.view, l.designs) : v.view.replace(/^[^#]*#/, '')}` : '', at = (h) => `http://${h}:${s.port}${s.base}/${view}`;
  console.log(`${n} ${n === 1 ? 'design' : 'designs'} in ${l.root}`);
  for (const d of l.designs) console.log(`  ${d.name}: ${['post', 'story', 'reel', 'picture'].filter((k) => d[k] && !(k === 'story' && d.story === d.reel)).map((k) => (d[k].files.length > 1 ? `${k} of ${d[k].files.length}${d[k].files[0].part ? ', cut from one picture' : ''}` : k)).join(', ')}   #a=${d.id}`);
  if ((told = leftOut(l))) console.log(told);
  const home = at(host === '0.0.0.0' ? 'localhost' : host);
  console.log(`\n${home}`);
  if (host === '0.0.0.0') for (const i of Object.values(networkInterfaces()).flat()) if (i.family === 'IPv4' && !i.internal) console.log(`${at(i.address)}   on your phone`);
  if (!v['no-open'] && process.stdout.isTTY) spawn(process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open', [home], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}
