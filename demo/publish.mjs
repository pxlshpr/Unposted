// Puts the tool into a website, as a folder of plain files that ask for nothing of their own server: there it shows the made-up bakery, and then
// whatever somebody puts in themselves, which stays in their browser. Beside it, at /unposted/about, the page that explains it.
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
import { buildSync } from 'esbuild';
import { read } from '../lib/read.mjs';
import { begins, within } from '../lib/write.mjs';
import { crew } from '../web/art.js';

const here = dirname(fileURLToPath(import.meta.url)), web = join(here, '../web'), hidden = process.argv.includes('--hidden'), [site, address] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const [, host, folder] = /^https?:\/\/([^/]+)\/([a-z0-9-]+)$/.exec(address ?? '') ?? [];
if (!folder || !existsSync(site ?? '')) { console.error('publish.mjs SITE https://the.address/unposted [--hidden]   (SITE is the folder of a website)'); process.exit(2); }

const work = mkdtempSync(join(tmpdir(), 'unposted-publish-')), out = join(work, 'out'), parts = join(work, 'web');
const text = (f) => readFileSync(f, 'utf8'), mark = (s) => createHash('sha256').update(s).digest('hex').slice(0, 8);
const put = (name, data) => { const f = join(out, name); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, data); return name; };
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`not there, or more than once: ${a}`); return s.replace(a, () => b); };
const pack = (file, o = {}) => buildSync({ entryPoints: [file], write: false, minify: true, legalComments: 'none', logLevel: 'warning', target: ['safari16.4', 'chrome105', 'firefox120'], ...o }).outputFiles[0].text;

/* ---- The scripts and the styles, each packed into one file with a name of its own; Flick by itself, for it is only needed for a film ---- */
cpSync(web, parts, { recursive: true });
writeFileSync(join(parts, 'app.js'), swap(`import * as own from './own.js';\n${text(join(web, 'app.js'))}`, "await ({ own: () => import('./own.js'), written: () => import('./written.js') }[root.dataset.posts] ?? (() => import('./folder.js')))()", 'own'));
const flick = pack(join(parts, 'flick.js'), { format: 'esm' }), flickName = put(`flick-${mark(flick)}.js`, flick);
const script = (file, name) => {
  const js = pack(join(parts, file), { bundle: true, format: 'esm', external: ['./flick.js'] }).replaceAll('./flick.js', `./${flickName}`);
  return put(`${name}-${mark(js)}.js`, js);
};
const styles = (files, name) => {
  writeFileSync(join(parts, `${name}.all.css`), files.map((f) => text(join(parts, f))).join('\n'));
  const css = pack(join(parts, `${name}.all.css`));
  return put(`${name}-${mark(css)}.css`, css);
};
for (const f of ['about.js', 'about.css']) writeFileSync(join(parts, f), text(join(here, f)).replaceAll('../web/', './'));
const js = script('app.js', 'tool'), aboutJs = script('about.js', 'about'), aboutCss = styles(['look.css', 'instagram.css', 'devices.css', 'about.css'], 'about'), css = styles(['look.css', 'app.css', 'instagram.css', 'devices.css'], 'tool');

/* ---- The bakery: its pictures in a lighter format where there is a tool for it ---- */
const bakery = join(here, '../examples/bakery'), { root: _, left: __, ...list } = await read([bakery]);
const lighter = (f) => {
  mkdirSync(join(out, 'demo'), { recursive: true });
  const to = f.replace(/\.png$/, '.webp');
  if (to !== f) try { execFileSync('cwebp', ['-quiet', '-q', '90', '-m', '6', join(bakery, f), '-o', join(out, 'demo', to)]); return to; } catch { /* no cwebp here: as it is */ }
  copyFileSync(join(bakery, f), join(out, 'demo', f));
  return f;
};
const done = new Map();
for (const d of list.designs) for (const k of ['post', 'story', 'reel']) for (const f of d[k]?.files ?? []) { if (!done.has(f.src)) done.set(f.src, lighter(f.src)); f.src = done.get(f.src) ?? f.src; }

/* ---- The two pages ---- */
const pack_ = JSON.parse(text(join(here, '../package.json'))), github = `https://github.com/${/github\.com\/([\w-]+\/[\w-]+)/.exec(JSON.stringify(pack_.repository))[1]}`, filmed = existsSync(join(here, 'film'));
const SAY = { title: 'Unposted: see it before you post it', words: 'Your picture or film in Instagram’s own screens, on every device, one against the other. It stays in your browser.' };
const ABOUT = { title: 'What Unposted does', words: 'See your picture or film in Instagram’s own screens before you post it: on every device, one design against another, with what gets covered.' };
// What a page may ask for, for the browser to see to: its own files, and what a visitor has put in. So nothing can carry that anywhere, whatever a script does.
const ONLY = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self'; connect-src 'self' blob:; base-uri 'self'; form-action 'none'";
const head = (path, say) => `<meta http-equiv="Content-Security-Policy" content="${ONLY}"><base href="/${folder}/"><meta name="apple-mobile-web-app-title" content="Unposted">${hidden ? '' : `<link rel="canonical" href="${address}${path}">`}<meta name="description" content="${say.words}"><meta property="og:type" content="website"><meta property="og:url" content="${address}${path}"><meta property="og:title" content="${say.title}"><meta property="og:description" content="${say.words}">${existsSync(join(here, 'card.jpg')) ? `<meta property="og:image" content="${address}/card.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : ''}`;
let html = text(join(web, 'index.html'));
html = swap(html, '<html lang="en">', '<html lang="en" data-posts="own">');
html = swap(html, '<title>Unposted</title>', `<title>${SAY.title}</title>\n${head('', SAY)}`);
if (!hidden) html = swap(html, '<meta name="robots" content="noindex">\n', '');
html = swap(html, '<link rel="stylesheet" href="look.css">\n<link rel="stylesheet" href="app.css">\n<link rel="stylesheet" href="instagram.css">\n<link rel="stylesheet" href="devices.css">', `<link rel="stylesheet" href="${css}">\n<link rel="preload" as="image" href="demo/${begins(list)}" fetchpriority="high">`);
html = swap(html, '<span class="brand" id="brand"></span>', '<a class="brand" id="brand" href="about" aria-label="What Unposted does"></a>');
html = swap(html, 'src="app.js"', `src="${js}"`);
html = swap(html, '<script src="gsap.js"></script>', `${within(list)}<script src="gsap.js"></script>`);
put('index.html', html);
let about = text(join(here, 'about.html')).replaceAll('CREW', crew('#38BDF8')).replaceAll('ADDRESS', address);
about = hidden ? about.replaceAll(/href="GITHUB[^"]*"/g, 'href="#start" title="Leads to GitHub once it is public"') : about.replaceAll('GITHUB', github);
if (filmed) about = about.replaceAll(/<!--\/?FILM-->\n?/g, ''); else about = swap(about.replace(/<!--FILM-->[^]*<!--\/FILM-->\n*/, ''), '<a class="go second tint" href="#film">Watch the film</a>', '<a class="go second tint" href="#start">In your project</a>');
about = swap(about, '<title>Unposted</title>', `<title>${ABOUT.title}</title>\n${head('/about', ABOUT)}`);
if (!hidden) about = swap(about, '<meta name="robots" content="noindex">\n', '');
about = swap(about, '<script src="gsap.js" defer></script>', `${within(list)}<script src="gsap.js" defer></script>`);
about = about.replace(/demo\/([\w-]+)\.webp/g, (all, n) => (done.has(`${n}.png`) ? `demo/${done.get(`${n}.png`)}` : all));                     // where there is no cwebp they stayed what they were
about = about.replaceAll('href="#', 'href="about#');                                      // everything on the page goes by its <base>, also what is on the page itself
put('about/index.html', swap(swap(about, 'href="about.css"', `href="${aboutCss}"`), 'src="about.js"', `src="${aboutJs}"`));       // in a folder: /unposted/about is found on any host then
for (const f of ['phone.webp', 'yours.webp']) put(f === 'yours.webp' ? 'demo/yours.webp' : f, readFileSync(join(here, f)));
for (const d of [web, here]) for (const f of readdirSync(join(d, 'fonts'))) put(`fonts/${f}`, readFileSync(join(d, 'fonts', f)));
for (const f of ['icon.svg', 'icon-180.png', 'ship.svg']) put(f, readFileSync(join(web, f)));
put('strip.svg', readFileSync(join(here, 'strip.svg')));                                  // for the site's own pages, beside a link to this one
put('llms.txt', readFileSync(join(here, '../llms.txt')));                                // the page sends assistants there
if (existsSync(join(here, 'card.jpg'))) put('card.jpg', readFileSync(join(here, 'card.jpg')));
if (filmed) cpSync(join(here, 'film'), join(out, 'film'), { recursive: true });

/* ---- Nothing private in it? Every byte is looked through; the page's own address and the author's may be there ---- */
const extra = join(homedir(), '.config/unposted/private-words.txt');
const site_ = /https:\/\/([^)]+)/.exec(pack_.author)[1], me = userInfo().username.toLowerCase();
const never = [...(site_.startsWith(`${me}.`) ? [] : [me]), hostname().replace(/\..*$/, ''), '/Users/', '/home/', '.ts.net', '@gmail', ...(existsSync(extra) ? text(extra).split('\n').map((x) => x.trim()).filter(Boolean) : [])];
const mine = [host, site_, ...[/github\.com\/([\w-]+\/[\w-]+)/.exec(JSON.stringify(pack_.repository ?? ''))?.[1]].filter(Boolean)].map((x) => x.toLowerCase());
const all = readdirSync(out, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name)), found = [];
for (const f of all) { const t = mine.reduce((t, x) => t.replaceAll(x, ''), readFileSync(f).toString('latin1').toLowerCase()); for (const w of never) if (t.includes(w.toLowerCase())) found.push(`${relative(out, f)}: ${w}`); }
if (found.length) { console.error(`NOT DONE, there is something private in it:\n${found.join('\n')}`); rmSync(work, { recursive: true, force: true }); process.exit(1); }

const to = join(site, folder), size = (re) => `${Math.round(all.filter((f) => re.test(f)).reduce((n, f) => n + statSync(f).size, 0) / 1024)} KB`;
const says = `${to}: ${all.length} files. The tool's script ${size(/tool-.*\.js$/)}, the page's ${size(/about-.*\.js$/)}, Flick ${size(/flick.*\.js$/)}, styles ${size(/\.css$/)}, fonts ${size(/woff2$/)}, the demo ${size(/\/demo\//)}.`;
rmSync(to, { recursive: true, force: true });
try { renameSync(out, to); } catch { cpSync(out, to, { recursive: true }); }
rmSync(work, { recursive: true, force: true });
console.log(says);
