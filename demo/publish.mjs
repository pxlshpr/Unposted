// Puts the tool into a website, as a folder of plain files that ask for nothing of their own server: there it shows the made-up bakery, and then
// whatever somebody puts in themselves, which stays in their browser.
//
//   node demo/publish.mjs SITE https://the.address/unposted [--hidden]
//
// SITE is the website's folder, or that of what makes one. The page takes the place of the folder in it that the address names (SITE/unposted); nothing
// else there is touched. --hidden asks search engines to stay away. First all of it is looked through for words that must not be there; a file
// ~/.config/unposted/private-words.txt, if there is one, has more of them, a line each.
//
// GSAP isn't among what it writes, because it isn't ours to hand on: put its gsap.min.js (npm, or gsap.com) there as gsap.js yourself. Without it
// nothing moves, and everything works.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, hostname, tmpdir, userInfo } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { read } from '../lib/read.mjs';

const here = dirname(fileURLToPath(import.meta.url)), web = join(here, '../web'), hidden = process.argv.includes('--hidden'), [site, address] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const [, host, folder] = /^https?:\/\/([^/]+)\/([a-z0-9-]+)$/.exec(address ?? '') ?? [];
if (!folder || !existsSync(site ?? '')) { console.error('publish.mjs SITE https://the.address/unposted [--hidden]   (SITE is the folder of a website)'); process.exit(2); }

const work = mkdtempSync(join(tmpdir(), 'unposted-publish-')), out = join(work, 'out'), parts = join(work, 'web');
const text = (f) => readFileSync(f, 'utf8'), mark = (s) => createHash('sha256').update(s).digest('hex').slice(0, 8);
const put = (name, data) => { const f = join(out, name); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, data); return name; };
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`not there, or more than once: ${a}`); return s.replace(a, () => b); };
const pack = (...args) => execFileSync('npx', ['--yes', 'esbuild@0.25', ...args, '--minify', '--legal-comments=none', '--log-level=warning'], { maxBuffer: 1e8 }).toString();

/* ---- The scripts and the styles, each packed into one file with a name of its own; Flick by itself, for it is only needed for a film ---- */
cpSync(web, parts, { recursive: true });
writeFileSync(join(parts, 'app.js'), swap(`import * as own from './own.js';\n${text(join(web, 'app.js'))}`, "await (root.dataset.posts === 'own' ? import('./own.js') : import('./folder.js'))", 'own'));
const TARGET = '--target=es2022,safari16.4,chrome105,firefox120';
const flick = pack(join(parts, 'flick.js'), '--format=esm', TARGET), flickName = put(`flick-${mark(flick)}.js`, flick);
export const script = (file, name, more = []) => {
  const js = pack(join(parts, file), '--bundle', '--format=esm', '--external:./flick.js', TARGET, ...more).replaceAll('./flick.js', `./${flickName}`);
  return put(`${name}-${mark(js)}.js`, js);
};
const styles = (files, name) => {
  writeFileSync(join(parts, `${name}.all.css`), files.map((f) => text(join(parts, f))).join('\n'));
  const css = pack(join(parts, `${name}.all.css`), '--target=safari16.4,chrome105,firefox120');
  return put(`${name}-${mark(css)}.css`, css);
};
const js = script('app.js', 'tool'), css = styles(['app.css', 'instagram.css', 'devices.css'], 'tool');

/* ---- The page ---- */
const SAY = { title: 'Unposted: see it before you post it', words: 'Your picture or film in Instagram’s own screens, on every device, one against the other. It stays in your browser.' };
const head = (path, say) => `<base href="/${folder}/">${hidden ? '' : `<link rel="canonical" href="${address}${path}">`}<meta name="description" content="${say.words}"><meta property="og:type" content="website"><meta property="og:url" content="${address}${path}"><meta property="og:title" content="${say.title}"><meta property="og:description" content="${say.words}">${existsSync(join(here, 'card.jpg')) ? `<meta property="og:image" content="${address}/card.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : ''}`;
let html = text(join(web, 'index.html'));
html = swap(html, '<html lang="en">', '<html lang="en" data-posts="own">');
html = swap(html, '<title>Unposted</title>', `<title>${SAY.title}</title>\n${head('', SAY)}`);
if (!hidden) html = swap(html, '<meta name="robots" content="noindex">\n', '');
html = swap(html, '<link rel="stylesheet" href="app.css">\n<link rel="stylesheet" href="instagram.css">\n<link rel="stylesheet" href="devices.css">', `<link rel="stylesheet" href="${css}">`);
html = swap(html, 'src="app.js"', `src="${js}"`);
put('index.html', html);
for (const f of readdirSync(join(web, 'fonts'))) put(`fonts/${f}`, readFileSync(join(web, 'fonts', f)));
for (const f of ['icon.svg', 'ship.svg']) put(f, readFileSync(join(web, f)));
if (existsSync(join(here, 'card.jpg'))) put('card.jpg', readFileSync(join(here, 'card.jpg')));

/* ---- The bakery: its pictures in a lighter format where there is a tool for it ---- */
const bakery = join(here, '../examples/bakery'), { root: _, ...list } = await read([bakery]);
const lighter = (f) => {
  mkdirSync(join(out, 'demo'), { recursive: true });
  const to = f.replace(/\.png$/, '.webp');
  if (to !== f) try { execFileSync('cwebp', ['-quiet', '-q', '90', '-m', '6', join(bakery, f), '-o', join(out, 'demo', to)]); return to; } catch { /* no cwebp here: as it is */ }
  copyFileSync(join(bakery, f), join(out, 'demo', f));
  return f;
};
const done = new Map();
for (const d of list.designs) for (const k of ['post', 'story', 'reel']) for (const f of d[k]?.files ?? []) { if (!done.has(f.src)) done.set(f.src, lighter(f.src)); f.src = done.get(f.src) ?? f.src; }
put('demo/list.json', JSON.stringify(list));

/* ---- Nothing private in it? Every byte is looked through; the page's own address and the author's may be there ---- */
const extra = join(homedir(), '.config/unposted/private-words.txt'), pack_ = JSON.parse(text(join(here, '../package.json')));
const never = [userInfo().username, hostname().replace(/\..*$/, ''), '/Users/', '/home/', '.ts.net', '@gmail', ...(existsSync(extra) ? text(extra).split('\n').map((x) => x.trim()).filter(Boolean) : [])];
const mine = [host, /https:\/\/([^)]+)/.exec(pack_.author)[1], ...[/github\.com\/([\w-]+\/[\w-]+)/.exec(JSON.stringify(pack_.repository ?? ''))?.[1]].filter(Boolean)].map((x) => x.toLowerCase());
const all = readdirSync(out, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name)), found = [];
for (const f of all) { const t = mine.reduce((t, x) => t.replaceAll(x, ''), readFileSync(f).toString('latin1').toLowerCase()); for (const w of never) if (t.includes(w.toLowerCase())) found.push(`${relative(out, f)}: ${w}`); }
if (found.length) { console.error(`NOT DONE, there is something private in it:\n${found.join('\n')}`); rmSync(work, { recursive: true, force: true }); process.exit(1); }

const to = join(site, folder), size = (re) => `${Math.round(all.filter((f) => re.test(f)).reduce((n, f) => n + statSync(f).size, 0) / 1024)} KB`;
const says = `${to}: ${all.length} files. Scripts ${size(/tool.*\.js$/)}, Flick ${size(/flick.*\.js$/)}, styles ${size(/\.css$/)}, fonts ${size(/woff2$/)}, the demo ${size(/\/demo\//)}.`;
rmSync(to, { recursive: true, force: true });
try { renameSync(out, to); } catch { cpSync(out, to, { recursive: true }); }
rmSync(work, { recursive: true, force: true });
console.log(says);
