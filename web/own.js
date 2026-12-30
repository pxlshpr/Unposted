// Where the posts come from on a website: the demo's, until somebody puts in their own. Those stay where they are: this file reads them in the
// browser, keeps them in the browser's own store so that a reload doesn't lose them, and has no way of sending them anywhere.

import { blob, unpacked } from './bleed.js';
import { kindOf, slides, sort } from './sort.js';

const MOST = 2160;                                                                     // a phone's photo is far larger than Instagram shows it, and too much for a phone to hold several of
const HEAVY = 180e6;                                                                   // a film larger than this is shown, and not kept for the next time
const PLAIN = 40e6;                                                                    // up to here a file can be kept as plain bytes, which a private window in Safari takes and a file it doesn't
const CAMERA = /^(img|image|imagen|photo|foto|dsc\w?|dscf|pxl|mvimg|vid|video|screenshot|screen shot|screen recording|bildschirmfoto|captura|whatsapp|signal|fullsizerender|rpreplay|unnamed|untitled|download|[\d_\-. ()]+$|[0-9a-f]{8}-?[0-9a-f]{4})/i;

export const own = true;

/* ---- The browser's store: files, and what is said about them ---- */
const base = new Promise((yes) => {
  try {
    const q = indexedDB.open('unposted', 1);
    q.onupgradeneeded = () => { q.result.createObjectStore('files', { keyPath: 'id' }); q.result.createObjectStore('said'); };
    q.onsuccess = () => yes(q.result);
    q.onerror = q.onblocked = () => yes(null);
  } catch { yes(null); }                                                               // a private window may have none: then it is all forgotten at the end
});
const ask = async (store, mode, fn) => {
  const db = await base;
  if (!db) return null;
  return new Promise((yes) => { try { const t = db.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => yes(q?.result ?? null); t.onerror = t.onabort = () => yes(null); } catch { yes(null); } });
};
const put = (store, value, key) => ask(store, 'readwrite', (s) => (key ? s.put(value, key) : s.put(value)));
/** Keeps one of them. → whether it could. */
async function store({ blob, ...f }) {
  if (blob.size > HEAVY) return false;
  if (f.film && (await put('files', { ...f, blob })) != null) return true;
  return blob.size <= PLAIN && (await put('files', { ...f, type: blob.type, bytes: await blob.arrayBuffer() })) != null;
}

let files = null, said = { account: {}, designs: {} };
const ready = Promise.all([ask('files', 'readonly', (s) => s.getAll()), ask('said', 'readonly', (s) => s.get('said'))]).then(([f, s]) => {
  files = (f ?? []).map(({ bytes, type, ...f }) => (bytes ? { ...f, blob: new Blob([bytes], { type }) } : f)).sort((a, b) => a.at - b.at);
  if (s) { const { face, ...account } = s.account; said = { ...said, ...s, account: { ...account, ...(face ? { picture: new Blob([face.bytes], { type: face.type }) } : {}) } }; }
});
const keepSaid = async () => { const { picture: p, ...account } = said.account; await put('said', { ...said, account: { ...account, ...(p ? { face: { type: p.type, bytes: await p.arrayBuffer() } } : {}) } }, 'said'); };

const urls = new Map();
const url = (id, blob) => { if (!urls.has(id)) urls.set(id, URL.createObjectURL(blob)); return urls.get(id); };
const forget = (id) => { const u = urls.get(id); urls.delete(id); if (u) setTimeout(() => URL.revokeObjectURL(u), 20000); };     // not at once: what shows it is still on its way out, and may ask for it again

/* ---- What the page asks for ---- */
export const src = (f) => (/^(blob:|data:|https?:)/.test(f.src) ? f.src : `demo/${f.src}`);
export const live = () => {};
export const keep = () => {};

export async function list() {
  await ready;
  if (!files.length) return { ...JSON.parse(document.getElementById('list').textContent), demo: true };       // the demo's list stands in the page itself (demo/publish.mjs)
  const all = sort(files.map((f) => ({ path: f.path, src: url(f.id, f.blob), film: f.film, w: f.w, h: f.h, v: f.id })), 'Yours');
  const when = (d) => Math.min(...['post', 'story', 'reel'].flatMap((k) => d[k]?.files.map((x) => files.find((f) => f.id === x.v).at) ?? []));
  const { picture, ...a } = said.account;
  return {
    title: 'Yours', yours: true, designs: all.sort((x, y) => when(x) - when(y)).map((d) => ({ ...d, ...said.designs[d.id] })), pairs: [], picks: [], start: '',
    account: { name: 'yourname', title: a.name ?? 'Your name', posts: 48, followers: 1204, following: 87, ...a, ...(picture ? { picture: url('face', picture) } : {}) },
    counts: { likes: 214, comments: 18, reposts: 31, sends: 46 }, ago: '2 hours ago', caption: '',
  };
}

/* ---- Putting them in ---- */
const picture = async (file) => {
  const u = URL.createObjectURL(file);
  try {
    const i = new Image();
    i.src = u;
    await unpacked(i);
    const [w, h] = [i.naturalWidth || 1080, i.naturalHeight || 1080], k = Math.min(1, (MOST * slides({ w, h })) / w);       // a long one is several
    if (k === 1) return { blob: file, w, h };
    const to = { width: Math.round(w * k), height: Math.round(h * k) }, draw = () => { const c = Object.assign(document.createElement('canvas'), to), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); return c; };
    return { blob: await blob(draw, 'image/jpeg', 0.92), w: to.width, h: to.height };
  } finally { URL.revokeObjectURL(u); }
};
const film = (file) => new Promise((yes, no) => {
  const v = document.createElement('video'), u = URL.createObjectURL(file), end = (fn, x) => { clearTimeout(late); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(u); fn(x); }, late = setTimeout(() => end(no, new Error('It took too long to open')), 12000);
  Object.assign(v, { muted: true, playsInline: true, preload: 'metadata' });
  v.onloadedmetadata = () => (v.videoWidth ? end(yes, { blob: file, w: v.videoWidth, h: v.videoHeight }) : end(no, new Error('no picture in it')));
  v.onerror = () => end(no, v.error);
  v.src = u;
});

// Why something couldn't be shown, as far as anybody can tell: { one: said of a file, all: said of several }.
const NEITHER = { one: 'is no picture or film', all: 'are no pictures or films' }, APPLES = { one: 'is of a kind that only Safari shows: save it as a JPEG first', all: 'are of a kind that only Safari shows: save them as JPEGs first' };
const TORN = { one: 'can’t be opened: it may be damaged', all: 'can’t be opened: they may be damaged' }, FOREIGN = { one: 'is of a kind this browser can’t play: an MP4 (H.264) works everywhere', all: 'are of a kind this browser can’t play: an MP4 (H.264) works everywhere' };

/** given: files, each maybe with a `path` of its own (from a folder that was dropped). next(): one of them is done. → { added: ids of the designs, bad: [{ name, why }] for what this browser can't show, brief: names of what it can't keep for the next time } */
export async function add(given, next = () => {}) {
  await ready;
  const bad = [], fresh = [], names = new Set(files.map((f) => f.path)), had = new Set(files.map((f) => f.id));
  let n = files.length, at = Date.now();
  for (const file of given) {
    const isFilm = file.type.startsWith('video/') || /\.(mp4|mov|m4v|webm)$/i.test(file.name);
    if (!isFilm && !file.type.startsWith('image/') && !/\.(png|jpe?g|webp|gif|avif|heic|svg)$/i.test(file.name)) { if (!file.name.startsWith('.')) bad.push({ name: file.name, why: NEITHER }); continue; }
    try {
      const got = await (isFilm ? film(file) : picture(file));
      n += 1;
      let path = (file.path ?? file.name).replace(/^\/+/, '');
      if (!path.includes('/') && CAMERA.test(path)) path = `${isFilm ? 'Film' : 'Picture'} ${n}.${isFilm ? 'mp4' : 'jpg'}`;
      for (let i = 2, first = path; names.has(path); i++) path = first.replace(/(\.[^./]*)?$/, (end) => ` (${i})${end}`);
      names.add(path);
      fresh.push({ id: `${(at += 1).toString(36)}${Math.random().toString(36).slice(2, 7)}`, path, film: isFilm, w: got.w, h: got.h, blob: got.blob, at });
    } catch (e) { bad.push({ name: file.name, why: isFilm ? (e?.code === 4 ? FOREIGN : TORN) : /\.(heic|heif)$/i.test(file.name) || /hei[cf]/.test(file.type) ? APPLES : TORN }); }
    next();
  }
  files.push(...fresh);
  const brief = [];
  for (const f of fresh) if (!(await store(f))) brief.push(f.path.replace(/^.*\//, ''));
  if (fresh.length) navigator.storage?.persist?.().catch(() => {});
  const l = await list();
  return { bad, brief, added: l.demo ? [] : l.designs.filter((d) => ['post', 'story', 'reel'].some((k) => d[k]?.files.some((x) => !had.has(x.v)))).map((d) => d.id) };
}

/* ---- Changing them ---- */
const of = (d) => new Set(['post', 'story', 'reel'].flatMap((k) => d[k]?.files.map((x) => x.v) ?? []));
export async function remove(d) {
  const ids = of(d);
  for (const id of ids) { forget(id); await ask('files', 'readwrite', (s) => s.delete(id)); }
  files = files.filter((f) => !ids.has(f.id));
  delete said.designs[d.id];
  await keepSaid();
}
export async function clear() {
  for (const f of files) forget(f.id);
  forget('face');
  files = [];
  said = { account: {}, designs: {} };
  await ask('files', 'readwrite', (s) => s.clear());
  await ask('said', 'readwrite', (s) => s.clear());
}
export const say = (d, what) => { said.designs[d.id] = { ...said.designs[d.id], ...what }; keepSaid(); };
export async function account(what) {
  if (what.picture) { const { blob } = await picture(what.picture); forget('face'); what = { ...what, picture: new Blob([await blob.arrayBuffer()], { type: blob.type }) }; }
  said.account = { ...said.account, ...what };
  await keepSaid();
}

/** The pictures of one shape as one post to swipe through, or each by itself again. */
export async function swipe(on) {
  const posts = files.filter((f) => !f.film && kindOf(f) === 'post');
  if (on) posts.forEach((f, i) => { f.was ??= f.path; f.path = `Swipe/${String(i + 1).padStart(2, '0')}.jpg`; });
  else for (const f of posts) if (f.was) { f.path = f.was; delete f.was; }
  for (const f of posts) await store(f);
}
