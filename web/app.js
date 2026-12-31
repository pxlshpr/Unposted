// The page: one post, or two against each other, in the device and the screen that were asked for.

import { crew, icon, outline } from './art.js';
import { bleed, blob, HOWS, SHAPES, unpacked } from './bleed.js';
import { cropped, judge, light, marks } from './checks.js';
import { slide } from './cut.js';
import { DEVICES, device } from './devices.js';
import { safe, SCREENS } from './instagram.js';
import { again, atOnce, glide, LAST, later as after, moves, settle } from './move.js';
import { hand, SOON } from './hand.js';
import { patch } from './patch.js';
import { counted, edge, remarks, seam } from './seams.js';
import * as slides from './slides.js';
import { Stage } from './stage.js';
import { format, parse } from './state.js';
import { ahead, covered, hear, still } from './view.js';

const $ = (id) => document.getElementById(id), root = document.documentElement, TITLE = document.title;
const P = await ({ own: () => import('./own.js'), written: () => import('./written.js') }[root.dataset.posts] ?? (() => import('./folder.js')))(), { src } = P;      // where the posts come from
for (const [id, name] of [['compare', 'compare'], ['open', 'settings'], ['shut', 'close'], ['full', 'full'], ['star', 'star'], ['back', 'close'], ['far', 'close'], ['put', 'close'], ['prev', 'before'], ['next', 'after']]) $(id).innerHTML = icon(name);
$('brand').innerHTML = `${crew('#38BDF8')}<b>Unposted</b>`;

let L = { designs: [], pairs: [], account: {}, counts: {} }, S = parse(location.hash), dusk = false, first = true, eared = '', peek;
const finds = new Map(), lights = new Map();
const pair = new Stage($('a'), $('b'), (view, side, s, how) => { const now = S; S = s; show(view, find(S[side]), S.w, how, side); S = now; });

/* ---- What is there ---- */
const find = (id) => L.designs.find((d) => d.id === id), at = (screen) => SCREENS.find((s) => s.id === screen);
const kindOf = (screen = S.screen) => at(screen).shows, many = (screen = S.screen) => !!at(screen).many;          // many: all pictures of a post at once
const key = (d, kind = kindOf()) => `${d.id}/${kind}`;
const side = () => (S.side === 'both' ? 'a' : S.side);
const now = () => find(S[side()]);
/** Those that there is something to see of on a screen. A shirt has no place in the feed, and a post none beside the shirts. */
const here = (kind = kindOf(), all = many()) => L.designs.filter((d) => (kind === 'picture' ? d.picture : all ? d.post?.files.length > 1 && !d.post.files.some((f) => f.film) : d.post || d.story || d.reel));
const has = (kind) => L.designs.some((d) => d[kind]), can = (s) => (s.shows === 'reel' ? has('reel') || has('story') : here(s.shows, !!s.many).length > 0);
const screens = () => SCREENS.filter(can).map((s) => (s.id === 'picture' && L.pictures ? { ...s, name: L.pictures } : s));
/** What the star is for: a design, or by itself the shirt that goes with it. And that in words. */
const mark = (d) => (kindOf() === 'picture' ? key(d) : d?.id), marked = (p) => find(p.split('/')[0]), part = (p) => p.split('/')[1], called = (p) => marked(p).name + (!part(p) ? '' : ` (${Number(part(p)) ? `slide ${part(p)}` : L.pictures ?? at('picture').name})`);
const seen = () => $('panel').classList.contains('up') || innerWidth > 1080;             // the settings: always there in a wide window, beside the stage when asked for in a middling one, a sheet on a phone
const dark = () => S.dark ?? (dusk || matchMedia('(prefers-color-scheme: dark)').matches);

function where() {
  if (S.full || S.on === 'own') {
    const w = innerWidth, h = innerHeight, phone = w < 700;
    return { id: 'own', name: 'This screen', kind: phone ? 'phone' : w < 1200 ? 'tablet' : 'desktop', w, h, top: phone ? 8 : 0, corner: 0, edge: 0, short: phone && h / w < 1.9, ownTop: true };
  }
  return device(S.on);
}

/** An address may name a design that isn't there: then it is the first one, and that is said, or somebody looks at the wrong post and doesn't know. */
function known(aloud) {
  const { a, b } = S;
  if (!can(at(S.screen))) S.screen = here('post', false).length || !has('picture') ? 'home' : 'picture';
  if (find(a) && !here().includes(find(a))) S.screen = find(a).picture ? 'picture' : 'home';      // what was asked for, where there is something of it
  if (!find(a)) S.a = here()[0]?.id ?? '';
  if (b && !find(b)) { S.b = ''; S.side = 'a'; }
  fitting();
  if (aloud && ((a && a !== S.a) || b !== S.b)) say(`There is no design “${a && a !== S.a ? a : b}” here${a && a !== S.a ? `. This is “${find(S.a).name}”` : ' to compare with'}`);
}

/** On another screen there may be nothing of what was looked at: of two the other one stays, and when none is left it is the first that is there. */
function fitting() {
  const all = here(), left = [S.a, S.b].filter((id) => all.some((d) => d.id === id));
  if (all.length && left.length < (S.b ? 2 : 1)) Object.assign(S, { a: left[0] ?? all[0].id, b: '', side: 'a' });
}

async function load() {
  const l = await P.list();
  if (l.error) return say(l.error);
  if (l.account.picture) l.account.picture = src({ src: l.account.picture });
  L = l;
  const begins = first && L.designs.length > 0;                                        // a folder may be empty at first
  if (begins) {
    first = false;
    if (!location.hash && L.start) S = parse(L.start);
    const kept = JSON.parse(localStorage.getItem(`unposted:${L.title}`) ?? 'null');
    if (!S.picks.length) S.picks = kept?.picks ?? L.picks ?? [];
    if (!has('post') && S.screen === 'home') S.screen = has('reel') ? 'reel' : has('story') ? 'story' : 'picture';
  }
  known(begins);
  S.picks = S.picks.filter(marked);
  document.title = L.demo ? TITLE : `${L.title} · Unposted`;
  finds.clear();
  draw();
  panel();
  if (begins && S.full) ours();
  if (begins && moves()) pair.one.enter({ ship: shipAt() });
  setTimeout(() => inspect(wanted()), 250);
}

/* ---- The picture as it is to be shown, with its bleed ---- */
const picture = async (f) => { const i = new Image(); i.src = await slide({ ...f, src: src(f) }); return unpacked(i); };
const idOf = (files) => files.map((f) => (f.part ? `${f.src}#${f.part}` : f.src)).join('|');

/** What a design has for a kind of screen. When it has nothing of its own there, what Instagram makes of the rest: a post in a story stands in the middle, on its own colour. */
function itemOf(d, kind = kindOf()) {
  if (!d) return null;
  if (d[kind]) return { ...d[kind], makes: null };
  const other = kind === 'picture' ? null : kind === 'post' ? d.story ?? d.reel : kind === 'story' ? d.reel ?? d.post : d.story ?? d.post;
  if (!other || kind === 'post') return other && { ...other, makes: null };
  return { ...other, files: other.files.slice(0, 1), makes: other.w / other.h > 0.65 && !other.files[0].film ? { how: 'colour', to: '9:16' } : null };
}
/** The bleed it is shown with: what was set, on top of what the screen makes of it. */
const bleedOf = (d, kind = kindOf(), it = itemOf(d, kind)) => { const b = S.bleed[key(d, kind)]; return { room: 0, how: 'edge', x: 50, y: 50, to: '', ...it?.makes, ...b, ...(it?.makes && !b?.to ? { to: it.makes.to } : {}) }; };

/** A design's picture for a kind of screen: { w, h, files, bleed }. */
function shown(d, kind = kindOf()) {
  const it = itemOf(d, kind);
  if (!it) return null;
  const files = it.files.map((f) => ({ ...f, src: src(f) })), film = files.some((f) => f.film), b = film ? null : bleedOf(d, kind, it), shape = b && SHAPES.find((s) => s.id === b.to && s.w);
  if (b && (b.room || shape)) return { w: shape?.w ?? it.w, h: shape?.h ?? it.h, files, bleed: b };
  return { w: it.w, h: kind === 'post' ? it.w / Math.min(1.91, Math.max(film ? 0.8 : 0.75, it.w / it.h)) : it.h, files, bleed: null };   // the feed cuts what is taller or wider than it takes
}

/** Which of its pictures is seen of the one on a side, from 0. Two that are looked at together are at the same one, until they have been let go of each other. */
const ofSide = (side) => (side === 'b' && S.j != null ? 'j' : 'i'), nth = (d, i = S[ofSide(side())]) => Math.max(0, Math.min(i, (S.screen === 'grid' ? 1 : itemOf(d)?.files.length ?? 1) - 1));

/** The same for a view: what goes into the picture's place, and which of several is seen. In the grid only the first of them is. */
function faceOf(d, item = shown(d), i) {
  if (!item) return { id: 'none', files: [], at: 0, ratio: 0.8, alt: '', bleed: null };
  const files = S.screen === 'grid' && !(item.files[0].film) ? item.files.slice(0, 1) : item.files;
  return { id: idOf(files), files, at: Math.min(nth(d, i), files.length - 1), ratio: item.w / item.h, alt: d.name, bleed: item.bleed, little: () => [...$('strip').children].find((t) => t.dataset?.id === d.id)?.querySelector('video, img') };
}

/** A line about it: a shirt may have one of its own. */
const noteOf = (d) => (kindOf() === 'picture' && d?.picture?.note) || d?.note;
/** The words under it. */
const words = (d) => d.caption || (L.yours ? 'Your words go here' : d.name);

/* ---- Drawing ---- */
const alone = () => kindOf() === 'picture' || (!S.frame && !S.chrome && !S.full && !many());         // nothing but the picture

/** The room on the stage, and that for one of two. A strip goes from one edge of it to the other. */
function room() {
  const st = $('stage'), small = innerWidth < 900, sheet = small && !S.full && $('panel').classList.contains('up') ? st.getBoundingClientRect().bottom - (innerHeight - $('panel').offsetHeight - 24) : 0, bare = S.full || S.on === 'own', two = !!S.b && S.side === 'both';
  const x = S.screen === 'strip' || (bare && !many()) ? 0 : small ? 14 : 50, y = bare && !many() ? 0 : small ? 8 : 18, gap = many() ? (small ? 16 : 34) : small ? 12 : 56, w = Math.floor(st.clientWidth - x * 2), h = Math.floor(st.clientHeight - Math.max(0, sheet) - y * 2);
  return { x, y, w, h, gap, small, bare, each: two ? [{ w, h: Math.floor((h - gap) / 2) }, ...(S.screen === 'strip' ? [] : [{ w: Math.floor((w - gap) / 2), h }])] : [{ w, h }] };
}
/** How all pictures of a post lie there, on a strip or a sheet: as large as they can be. */
function formOf(item) {
  if (!many() || !item) return null;
  const all = room().each.map((r) => (S.screen === 'strip' ? slides.strip(r, item.w / item.h) : slides.sheet(item.files.length, r, item.w / item.h)));
  return all.sort((a, b) => b.wide - a.wide)[0];
}

function show(view, d, w, how, side) {
  const item = shown(d), form = formOf(item), lone = { id: 'alone', top: 0, kind: 'phone', corner: 0, edge: 0 };
  const dev = form ? { ...lone, w: form.w, h: form.h, air: true } : alone() ? { ...lone, w: 402, h: Math.round(item ? (402 * item.h) / item.w : 502) } : w;
  view.dev = dev;
  view.framed = S.frame && !S.full && dev.id !== 'own' && dev.id !== 'alone';
  view.show({
    device: dev, form, screen: alone() && S.screen !== 'picture' ? 'bare' : S.screen, dark: dark(), chrome: S.chrome || S.full, item: item && { w: item.w, h: item.h, files: item.files.map(() => 0) }, account: L.account, caption: words(d), counts: { ...L.counts, ...d.counts },
    ago: L.ago, sticker: d.sticker, time: '9:41', face: faceOf(d, item, S[ofSide(side)]),
    tiles: S.screen !== 'grid' ? [] : [d, ...L.designs.filter((x) => x !== d && x.post)].slice(0, 6).map((x) => { const i = shown(x, 'post'); return x === d ? { src: '', ours: true } : i?.files[0].film === false ? { src: tile(i) || (i.files[0].part ? NOTHING : i.files[0].src) } : null; }).filter(Boolean),
  }, how);
  marking(view, d, nth(d, S[ofSide(side)]));
  view.root.classList.toggle('cuts', S.marks && !!form);
  for (const b of view.root.querySelectorAll('.nth')) b.classList.toggle('on', S.picks.includes(`${d.id}/${b.dataset.nth}`));
}

/** Where Instagram's buttons and words lie on the picture that is seen: pink where that is worth a look. */
function marking(view, d, i) {
  const on = S.marks && !alone() && !view.dev.air, p = lights.get(`${key(d)}/${i}`), sig = `${view.sig}|${on}|${d.id}|${i}|${!!p}`;
  if (view.marked === sig) return;
  view.marked = sig;
  view.marks(on ? marks(view.layer.over, p, S.screen === 'home' && !i) : '');
}

let before = '';
/** Brings the page to what the state says. how: { way: [x, y], the side the next picture's pixels come from; ship: the ship shoots them; now: no movement for a bleed under a thumb }. */
function draw(how = {}) {
  const w = where(), both = !!S.b && S.side === 'both', st = $('stage'), stood = st.getBoundingClientRect();
  document.body.classList.toggle('full', S.full);
  $('back').hidden = !S.full;
  looking();
  $('empty').hidden = !!L.designs.length;
  document.body.classList.toggle('vacant', !L.designs.length);
  document.body.classList.toggle('unseen', L.checks === false);
  if (!L.designs.length) $('empty').innerHTML = `${crew('#D5CAEE', false)}<b>Nothing here yet</b><span>Put a post (4:5) or a story (9:16) into the folder, a picture or a film, and it shows by itself.</span>`;
  bars();
  if (how.ship) how = { ...how, ship: shipAt() };
  // the bars may have come or gone: what stands on the stage stays where it was
  const stands = st.getBoundingClientRect(), dx = stood.left - stands.left, dy = stood.top - stands.top;
  if (dx || dy) for (const v of pair.views) v.shift({ x: dx, y: dy });
  if (L.designs.length) {
    const what = [S.screen, w.id, S.frame].join();
    if (what !== before) { before = what; pair.far(); }                                 // another screen is seen whole first; another design at the same spot
    pair.loose = S.j != null;
    pair.show(both ? 'both' : side(), { ...S, w }, how);
    fit();
  }
  drawnFor = roomy();
  address();
}
let drawnFor = '';                                                                     // how large the stage was the last time
const roomy = () => `${innerWidth}x${innerHeight} ${stage.clientWidth}x${stage.clientHeight}`;

/** The address says what is seen, so that a link opens it. Safari takes a hundred changes of it in half a minute and no more: what comes quickly is written once. */
let wrote = -1e4, writes;
const link = () => location.pathname + location.search + format(S);                      // whole: by itself the end of it would belong to the page's <base>
function address() {
  clearTimeout(writes);
  const early = wrote + 400 - performance.now();
  if (early > 0) return void (writes = setTimeout(address, early));
  if (format(S) === location.hash) return;
  wrote = performance.now();
  try { history.replaceState(null, '', link()); } catch { wrote += 6000; writes = setTimeout(address, 6400); }
}

function fit(plain = false) {
  const { x, y, w, h, gap, small, bare } = room(), edge = bare ? 0 : small ? 8 : 18;
  pair.fit({ x, y, w, h }, { gap, most: many() ? 1 : small ? 1.4 : 1.15, plain, all: { x: edge, y: edge / 2, w: w + (x - edge) * 2, h: h + y * 2 - edge, c: bare ? 0 : 12 } });
}

/** Another picture of the same post is seen: a thumb has swiped to it, or a mouse has pulled it there. */
for (const v of pair.views) v.turned = (view, i) => {
  const k = ofSide(view.side);
  if (S[k] === i) return;
  S[k] = i;
  if (S.marks) marking(view, find(S[view.side]), i);
  about();
  soon();
  address();
};

/** What is likely to be asked for next is fetched while nothing else goes on. */
let later;
function soon() {
  clearTimeout(later);
  later = setTimeout(() => {
    const d = now(), two = !!S.b && S.side !== 'both', k = S.side === 'a' ? 'b' : 'a', o = S.b && find(S[k]), other = o && faceOf(o, shown(o), S[ofSide(k)]);
    if (d) ahead(faceOf(d), true);                                                      // every picture of it, the nearest first; and of the other one, which lies ready under it
    if (o) ahead(other, true);
    pair.one.beneath(two && flips() ? other : null);
    for (const d of [beside(1), beside(-1)]) if (d) ahead(faceOf(d));
    if (L.demo) inspect([d, o].filter((x) => x && !finds.has(x.id) && !line.includes(x.id) && looks !== x.id));
    if (d) for (const kind of ['post', 'story', 'reel']) if (itemOf(d, kind)) { const it = shown(d, kind); ahead({ ...faceOf(d, it), id: idOf(it.files), files: it.files, at: 0 }); }
  }, pair.one.pixels.on ? 760 : 300);
}

/* ---- The bars around it ---- */
function bars() {
  const d = now(), two = !!find(S.b), it = itemOf(d);
  if ($('name').textContent !== (d?.name ?? L.title)) {
    $('name').textContent = d?.name ?? L.title;
    if (moves() && !first) gsap.fromTo($('name'), { y: 9, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: 'power3.out', overwrite: true, clearProps: 'transform,opacity' });
  }
  if (two && $('ab').hidden && moves()) gsap.fromTo($('ab'), { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.34, delay: 0.05, ease: 'power2.out', overwrite: true, clearProps: 'opacity,transform' });
  $('ab').hidden = !two;
  if (two) {
    $('nameA').textContent = find(S.a).name;
    $('nameB').textContent = find(S.b).name;
    for (const b of $('ab').children) b.classList.toggle('on', b.dataset.side === S.side);
    const both = [S.a, S.b].every((id) => S.screen !== 'grid' && itemOf(find(id))?.files.length > 1), b = $('joined');
    b.hidden = !both || S.screen === 'sheet';
    if (b.ariaPressed !== `${S.j == null}` || !b.firstChild) { b.innerHTML = icon(S.j == null ? 'link' : 'apart', 1.5); b.ariaPressed = S.j == null; b.title = S.j == null ? 'Both are swiped together. Tap to let go' : 'Each is swiped by itself. Tap to go together again'; }
  }
  $('by').hidden = !S.full || two || here().length < 2;
  $('star').hidden = $('fav').hidden = L.designs.length < 2;
  $('fav').hidden ||= !S.full;
  $('compare').hidden = here().length < 2;
  $('compare').setAttribute('aria-pressed', two);
  $('screens').innerHTML = screens().map((s) => `<button data-s="${s.id}" class="${s.id === S.screen ? 'on' : ''}" title="${s.says}" ${s.id === S.screen ? 'aria-current="true"' : ''}>${safe(s.name)}</button>`).join('');
  glide($('screens'), 'at-line');
  const at = $('screens').querySelector('.on'), long = $('screens').scrollWidth > $('screens').clientWidth + 1;
  if (at && long) $('screens').scrollTo({ left: at.offsetLeft + at.offsetWidth / 2 - $('screens').clientWidth / 2, behavior: moves() && !first ? 'smooth' : 'auto' });
  if (two) glide($('ab'), 'at-pill');
  off();
  strip();
  soon();
  const f = kindOf() === 'picture' ? [] : finds.get(d?.id) ?? [];
  document.body.classList.toggle('sees', !!f.length);
  $('chip').hidden = !f.length;
  $('note').hidden = !!f.length && innerWidth < 900;
  about();
}

/** What is said about the one that is seen: which picture of how many, its line, and whether it is picked. */
function about() {
  const d = now(), it = itemOf(d), n = S.screen === 'grid' ? 1 : it?.files.length ?? 1, kind = kindOf(), size = it ? `${Math.round(it.w)} × ${Math.round(it.h)}` : '';
  const what = noteOf(d) || (d ? `${kind === 'picture' ? 'Picture' : kind === 'story' ? 'Story' : kind === 'reel' ? 'Reel' : 'Post'}${size && `, ${size}`}` : '');
  $('note').textContent = n > 1 ? `${nth(d) + 1} of ${n}${what && ` · ${what}`}` : what;
  const f = finds.get(d?.id)?.length;
  $('chip').textContent = n > 1 && innerWidth < 900 ? `${nth(d) + 1}/${n} · ${f} to look at` : f === 1 ? 'One thing to look at' : `${f} things to look at`;
  const picked = S.picks.includes(mark(d)) || (n > 1 && S.picks.includes(`${d.id}/${nth(d) + 1}`));
  for (const id of ['star', 'fav']) {
    if ($(id).ariaPressed === `${picked}` && $(id).firstChild) continue;
    $(id).innerHTML = icon(picked ? 'starred' : 'star');
    $(id).setAttribute('aria-pressed', picked);
  }
  $('byname').textContent = d?.name ?? '';
}

/* The row's little pictures, made once and one after the other: a phone needn't hold a dozen full ones for them. */
const little = new Map();
let making = Promise.resolve();
const tileId = (i) => `${idOf(i.files.slice(0, 1))}|${i.bleed ? JSON.stringify(i.bleed) : ''}`, NOTHING = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
function tile(item) {
  const f = item.files[0], id = tileId(item);
  if (!little.has(id)) {
    little.set(id, '');
    making = making.then(async () => {
      const i = new Image();
      i.src = await slide(f);
      await unpacked(i);
      little.set(id, URL.createObjectURL(await blob(() => bleed(i, item.bleed ?? {}, 420), 'image/jpeg', 0.88)));
      for (const t of $('strip').querySelectorAll('img')) if (t.dataset.of === id) { t.src = little.get(id); shows.set(t.closest('.thumb').dataset.id, t.src); }
      if (f.part && S.screen === 'grid') draw({ plain: true });                             // in the grid there was nothing of it until now
    }).catch(() => little.delete(id));
  }
  return little.get(id);
}

let rowSig = '', ship = null;
const shows = new Map();                                                               // what each little picture showed last: it stays until the next one is made
function strip() {
  const kind = kindOf(), row = $('strip'), all = here(), sig = JSON.stringify([kind, L.designs, S.bleed]), was = new Map();
  row.hidden = all.length < 2 && innerWidth < 900 && !P.own;
  if (sig !== rowSig) {
    rowSig = sig;
    for (const e of row.querySelectorAll('.shot')) { was.set(e.parentElement.dataset.id, e.offsetWidth); window.gsap?.killTweensOf(e); e.style.width = ''; }
    patch(row, (P.own ? `<button class="thumb mine" data-is="+" data-act="add"><span class="shot">${icon('plus')}<b>Yours</b></span><span class="label">Put in your own<small>Or drop them anywhere here</small></span></button>` : '') + all.map((d) => {
      const i = shown(d, kind), f = i?.files[0], id = f && !f.film ? tileId(i) : '', now = id && (tile(i) || shows.get(d.id));
      if (now) shows.set(d.id, now);
      const pic = !i ? '' : f.film ? `<video data-is="${safe(f.src)}" src="${safe(f.src.endsWith('/') ? f.src + 'plain.mp4' : f.src)}#t=0.5" muted playsinline preload="metadata"></video>` : `<img data-of="${safe(id)}" ${now ? `src="${now}"` : ''} alt="">`;
      return `<button class="thumb" data-id="${safe(d.id)}" data-is="${safe(d.id)}" aria-label="${safe(d.name)}"><span class="shot" style="--ratio:${i ? (i.w / i.h).toFixed(4) : 0.8}">${pic}</span><span class="label" dir="auto">${safe(d.name)}<small>${safe(noteOf(d))}</small></span><span class="tag" hidden></span><span class="star" hidden>${icon('starred', 1)}</span></button>`;
    }).join(''));
  }
  const both = S.b && S.side === 'both';
  for (const t of row.querySelectorAll('.thumb[data-id]')) {
    const id = t.dataset.id, tag = S.b && (id === S.a || id === S.b);
    t.classList.toggle('on', id === S[side()]);
    t.classList.toggle('on2', !!both && id === S.b);
    t.classList.toggle('flown', id === (both ? S.b : S[side()]));                       // the ship stands on the one that a tap in the row changes
    t.querySelector('.tag').hidden = !tag;
    t.querySelector('.tag').classList.toggle('b', id === S.b);
    if (tag) t.querySelector('.tag').textContent = id === S.a ? 'A' : 'B';
    t.querySelector('.star').hidden = !S.picks.some((p) => p === mark({ id }) || (p.startsWith(`${id}/`) && Number(part(p)) && kind === 'post'));
  }
  for (const e of row.querySelectorAll('.shot')) e.style.width = '';                    // some may still be growing: the mark goes to where the chosen one will be
  glide(row, 'at-ring');
  glide(row, 'at-ring', 'strip2', '.on2');
  ship = glide(row, 'at-ship', 'ship', '.flown', { html: '<img src="ship.svg" alt="" draggable="false">', draw: (e, a, v) => e.style.setProperty('--tilt', `${Math.max(-26, Math.min(26, ((innerWidth < 900 ? v.x : v.y) || 0) * 0.016)).toFixed(1)}deg`) });
  const on = row.querySelector('.thumb.flown');
  if (on) { const a = on.offsetLeft - 18, b = a + on.offsetWidth + 36; if (a < row.scrollLeft || b > row.scrollLeft + row.clientWidth) row.scrollTo({ left: a - 40, behavior: moves() ? 'smooth' : 'auto' }); }
  // another kind of screen has pictures of another shape: they grow into it, in step with the mark
  if (was.size && moves()) for (const e of row.querySelectorAll('.shot')) { const w = was.get(e.parentElement.dataset.id), to = e.offsetWidth; if (w && w !== to) gsap.fromTo(e, { width: w }, { width: to, duration: LAST, ease: settle, clearProps: 'width' }); }
}

/** Where the ship's nose is on the page, and where it will be when it has got to the one that is chosen: { from, to }. Null when there is no ship to be seen. */
function shipAt() {
  const pic = ship?.el.isConnected && ship.el.firstElementChild.getBoundingClientRect(), { at, to } = ship?.spring ?? {};
  if (!pic?.width) return null;
  const nose = innerWidth < 900 ? [pic.left + pic.width / 2, pic.top + 6] : [pic.right - 6, pic.top + pic.height / 2];
  return { from: nose, to: [nose[0] + (to.x + to.w / 2) - (at.x + at.w / 2), nose[1] + (innerWidth < 900 ? 0 : to.y - at.y)] };
}

/* ---- The settings ---- */
const row = (act, name, says, on) => `<button class="opt" role="switch" aria-checked="${on}" data-act="${act}"><span>${name}<small>${says}</small></span><span class="switch"></span></button>`;
const seg = (act, list, at) => `<div class="seg" role="group">${list.map((x) => `<button data-act="${act}" data-v="${x.id}" class="${x.id === at ? 'on' : ''}" title="${x.says ?? ''}">${x.name}</button>`).join('')}</div>`;

function panel() {
  const d = now(), kind = kindOf(), it = itemOf(d, kind), b = it && bleedOf(d, kind, it), film = it?.files.some((f) => f.film), all = many(), posted = kind !== 'picture', f = posted ? finds.get(d?.id) ?? [] : [], fresh = !$('inside').firstElementChild;
  const what = kind === 'post' ? 'post' : kind, pairs = posted ? L.pairs.map((p, i) => ({ ...p, i })).filter((p) => [p.a, p.b].every((id) => here().some((x) => x.id === id))) : [];      // what they ask is asked of posts
  patch($('inside'), `${all ? `<section data-is="strip">${S.screen === 'strip' ? row('marks', 'The cuts', 'A line where one picture ends and the next begins', S.marks) : ''}<p class="quiet">${S.screen === 'strip' ? 'Tap a picture to see it in the feed.' : 'Tap one to see it in the feed.'} Its star picks that one alone.</p></section>` : ''}${!posted || all ? '' : `<section data-is="device"><h2>Device</h2><div class="devices">${DEVICES.map((x) => `<button data-act="on" data-v="${x.id}" class="${x.id === S.on ? 'on' : ''}">${outline(x)}<span>${x.name}</span></button>`).join('')}</div>
  ${row('frame', 'The device around it', 'Off: only its screen', S.frame)}${row('chrome', 'Instagram’s screen', 'Off: only the picture, where it stands', S.chrome)}
  <div class="opt"><span>Instagram in${dusk ? '<small>Something on this device darkens pages. Turn it off for this page to see Light as it is.</small>' : ''}</span>${seg('dark', [{ id: 'light', name: 'Light' }, { id: 'dark', name: 'Dark' }], dark() ? 'dark' : 'light')}</div>
  ${L.checks === false ? '' : row('marks', 'What gets covered', 'Marks where Instagram’s buttons and words stand on the picture', S.marks)}</section>`}
  ${posted && d?.[kind] ? `<section data-is="off"><h2>To post it <span>${safe(d.name)}</span></h2>${offers(d, kind)}</section>` : ''}
  <section data-is="snap"><h2>As a picture <span>${S.b && S.side === 'both' ? 'Both of them' : 'The view'}, as a PNG</span></h2>
  <div class="two">${seg('ground', GROUNDS, ground)}</div>${maker('snap', 'Save this view')}</section>
  ${P.own ? yours(d) : ''}
  ${f.length ? `<section data-is="finds"><h2>To look at in “${safe(d.name)}”</h2><ul class="finds">${f.map((x, i) => `<li><button data-act="find" data-v="${i}"><span>${safe(x.says)}<small>${safe(x.at)}${x.pics ? `, ${which(x.pics, it?.files.length)}` : ''}</small></span></button></li>`).join('')}</ul></section>` : ''}
  ${posted && it && !film && !all ? `<section data-is="bleed"><h2>Bleed <span>${safe(d.name)}, ${what}</span></h2><p class="quiet">Carries the picture’s own edge outward, so what is in it sits further in.</p>
  <div class="slide"><span class="pull" style="--at:${b.room * 4}%;--n:${b.room / 25}"><img src="ship.svg" alt=""><input type="range" min="0" max="25" step="1" value="${b.room}" aria-label="Room at the edge" data-act="room"></span><output>${b.room} %</output></div>
  <div class="two">${seg('how', HOWS, b.how)}<div class="lean" role="group" aria-label="Where it leans to">${[0, 50, 100].map((y) => [0, 50, 100].map((x) => `<button data-act="lean" data-v="${x}:${y}" class="${b.x === x && b.y === y ? 'on' : ''}" aria-label="${['Left', 'Middle', 'Right'][x / 50]}, ${['top', 'middle', 'foot'][y / 50]}"></button>`).join('')).join('')}</div></div>
  <div class="two">${seg('to', SHAPES.map((s) => ({ id: s.id, name: s.name })), b.to ?? '')}</div>
  ${maker('save', it.files.length > 1 ? 'Save them with it' : 'Save it with this')}</section>` : ''}
  ${pairs.length ? `<section data-is="pairs"><h2>Put side by side</h2><ul class="finds pairs">${pairs.map((p) => `<li><button data-act="pair" data-v="${p.i}"><span>${safe(find(p.a).name)} or ${safe(find(p.b).name)}?<small>${safe(p.why ?? '')}</small></span></button></li>`).join('')}</ul></section>` : ''}
  <section data-is="picks">${S.picks.length ? `<h2>Picked</h2><p>${S.picks.map((p) => safe(called(p))).join(', ')}</p><button class="go second" data-act="copy-picks">Copy my picks</button>` : ''}
  ${L.yours ? '' : '<button class="go second" data-act="copy-link">Copy a link to this view</button>'}</section>
  <section data-is="foot"><p class="quiet">These screens are drawn by measuring. Instagram has nothing to do with them.${P.own ? ' <a href="about">What Unposted does</a>' : ''}</p></section>`);
  for (const [i, g] of [...$('inside').querySelectorAll('.seg')].entries()) glide(g, 'at-pill', `seg ${g.firstElementChild?.nextElementSibling?.dataset.act ?? i}`);
  const rail = $('inside').querySelector('.devices'), on = rail?.querySelector('.on');
  if (rail) glide(rail, 'at-device', 'devices');
  if (on && (fresh || on.offsetLeft < rail.scrollLeft || on.offsetLeft + on.offsetWidth > rail.scrollLeft + rail.clientWidth)) rail.scrollTo({ left: on.offsetLeft - rail.clientWidth / 2 + 43, behavior: fresh || !moves() ? 'auto' : 'smooth' });
}

// A button that makes a file says so while it does: on an old phone that is a few seconds.
let busy = '';
const maker = (act, words) => `<button class="go" data-act="${act}"${busy === act ? ' aria-busy="true"' : ''}>${icon('save')}${busy === act ? 'Making the picture…' : words}</button>`;
async function make(act, fn) {
  if (busy) return;
  busy = act;
  panel();
  await new Promise((r) => { requestAnimationFrame(() => setTimeout(r)); });                // seen before the work begins, which leaves no time for anything else
  try { await fn(); } catch (e) { say(e.message); }
  busy = '';
  panel();
}

// What lies behind the device in a picture of it.
const GROUNDS = [{ id: 'clear', name: 'Clear' }, { id: 'white', name: 'White' }, { id: 'black', name: 'Black' }, { id: 'own', name: 'Match', says: 'The colour at the picture’s edge' }];
let ground = 'clear';

/** On a website: what somebody puts in themselves, and what is said about it. */
function yours(d) {
  if (!L.yours) return `<section data-is="yours"><h2>Put in your own</h2><p class="quiet">This is a made-up bakery. What you put in stays in this browser: nothing is sent anywhere.</p><button class="go" data-act="add">${icon('plus')}Choose pictures or films</button></section>`;
  const posts = L.designs.filter((x) => x.post && !x.post.files[0].film), one = posts.length === 1 && posts[0].id === 'swipe', a = L.account;
  return `<section data-is="yours"><h2>Yours <span>Stays in this browser</span></h2>
  <label class="field"><span>What you call it</span><input data-said="name" maxlength="60" value="${safe(d.name)}" dir="auto"></label>
  <label class="field"><span>The words under it</span><textarea data-said="caption" rows="2" placeholder="Your words go here" dir="auto">${safe(d.caption ?? '')}</textarea></label>
  <div class="field myself"><button data-act="face" aria-label="Your picture">${a.picture ? `<img src="${safe(a.picture)}" alt="">` : crew('#38BDF8')}</button><label><span>Your name there</span><input data-said="account" maxlength="30" value="${safe(a.name)}" autocapitalize="none" autocorrect="off" spellcheck="false"></label></div>
  ${posts.length > 1 || one ? row('swipe', 'One post to swipe through', 'All of these pictures in one', one) : ''}
  <button class="go" data-act="add">${icon('plus')}Put in more</button>
  <div class="two"><button class="go second" data-act="remove">Take this out</button><button class="go second" data-act="clear">Take all out</button></div></section>`;
}

/** The settings. On a phone they come up as a sheet, and what stands on the stage makes room for it: what is changed there has to be seen. */
function up(on) {
  $('panel').classList.toggle('up', on);
  document.body.classList.toggle('sheet', on);
  $('open').setAttribute('aria-expanded', on);
  if (on) panel();
  fit();
  if (!on) closely();
}
/** On a phone the sheet goes once something has been asked for that is to be looked at. */
const tuck = () => { if (innerWidth < 900 && $('panel').classList.contains('up')) up(false); };

/* ---- What gets covered, looked at for every post while nothing else goes on ---- */
const WHERE = [['post', 'iphone', 'Opened from a link'], ['post', 'iphone-small', 'Opened from a link, on a small iPhone'], ['story', 'iphone', 'As a story'], ['story', 'iphone-small', 'As a story, on a small iPhone'], ['reel', 'iphone', 'As a reel']];
/** Of a post with several pictures, which of them that is said of. */
const which = (all, n) => (all.length === n ? 'every picture' : `picture${all.length > 1 ? 's' : ''} ${counted(all)}`);
/** Nothing is looked through while a hand is at it, or something still moves: that would be felt. */
let stirred = -1e4, held = false;
for (const n of ['pointerdown', 'pointermove', 'wheel', 'scroll', 'keydown']) addEventListener(n, (e) => { if (n !== 'pointermove' || e.buttons) stirred = performance.now(); }, { capture: true, passive: true });
for (const n of ['touchstart', 'touchend', 'touchcancel']) addEventListener(n, (e) => { held = e.touches.length > 0; stirred = performance.now(); }, { capture: true, passive: true });     // one that rests on it, half way to the next
const stirs = () => held || performance.now() - stirred < 500 || pair.views.some((v) => v.body.going), calm = async () => { do await new Promise((r) => setTimeout(r, stirs() ? 200 : 0)); while (stirs()); };
let line = [], looks = '';
/** Has these looked through, one after the other and before any that wait already. One that is being looked at just now is begun anew: something about it has changed. */
async function inspect(all) {
  if (L.checks === false && !P.asked) return;                                           // for somebody who chooses, and doesn't make them
  line = [...new Set([...all.map((d) => d.id), ...line])];
  if (looks) return;
  try {
    while (line.length) {
      const d = find((looks = line.shift())), out = d && (await look(d));
      if (out) await calm();
      if (!out || line.includes(d.id)) continue;
      finds.set(d.id, out);
      if (d.id !== S.a && d.id !== S.b) continue;
      bars();
      if (S.marks) { for (const v of pair.views) v.marked = ''; draw(); }
      if (seen()) panel();
    }
  } finally { looks = ''; }
}
/** On a website, of posts that are only an example, no more than what is looked at: a visitor's phone needn't fetch them all for this. */
const wanted = () => { const ones = [find(S.a), find(S.b)].filter(Boolean); return L.demo ? ones : [...ones, ...L.designs]; };

/** What there is to say about a design: [{ why, name, says, at, screen, on, i, pics }]. Null when it is to be looked at once more anyway. */
async function look(d) {
  const out = [], box = document.createElement('div'), el = document.createElement('div');
  box.style.cssText = 'position:fixed;left:-9999px;top:0;visibility:hidden;contain:strict;width:1px;height:1px';
  box.append(el);
  for (const kind of ['post', 'story', 'reel']) {
    const item = d[kind], b = S.bleed[key(d, kind)], many = item?.files.length > 1, found = new Map(), cuts = [];
    if (!item || item.files.some((f) => f.film) || (kind === 'reel' && item === d.story)) continue;
    // what lies on a picture lies on every one of a post: the screens are laid out once
    document.body.append(box);
    const places = WHERE.filter(([screen]) => kindOf(screen) === kind).map(([screen, id, at], n) => ({ screen, on: id, at, n, over: covered(still(el, { device: device(id), screen, dark: false, chrome: true, item: { w: item.w, h: item.h, files: item.files.map(() => 0) }, account: L.account, caption: words(d), counts: { ...L.counts, ...d.counts }, ago: L.ago, tiles: [], sticker: d.sticker })) }));
    box.remove();
    let last = null, ratio = 0;
    for (const [i, f] of item.files.entries()) {
      await calm();
      if (line.includes(d.id)) return null;
      const one = await picture(f).catch(() => null);
      if (!one) { last = null; continue; }
      const im = b && (b.room || b.to) ? bleed(one, b, 1080) : one, p = light(im), names = new Set();
      lights.set(`${key(d, kind)}/${i}`, p);
      for (const { over, n, ...where } of places) for (const j of judge(p, over)) {
        const id = `${n}|${j.name}|${j.why}`;
        if (names.has(j.name)) continue;                                                // on a small iPhone too, then
        names.add(j.name);
        if (found.has(id)) found.get(id).pics.push(i + 1); else found.set(id, { ...j, ...where, n, i, pics: [i + 1] });
      }
      if (!many) continue;
      const r = (im.naturalWidth || im.width) / (im.naturalHeight || im.height), [left, right] = [edge(im, 0), edge(im, 1)];
      if (i) cuts.push(last && Math.abs(r / ratio - 1) < 0.01 ? seam(last, left) : null);
      last = right;
      ratio = r;
    }
    out.push(...[...found.values()].sort((p, q) => p.n - q.n).map(({ n, i, pics, ...f }) => (many ? { ...f, i, pics } : f)));
    if (kind !== 'post') continue;
    const p = lights.get(`${key(d, 'post')}/0`), c = p && cropped(p);
    if (c?.side) out.push({ screen: 'grid', on: 'iphone', says: `The profile’s grid cuts into something ${c.side === 'both' ? 'on both sides' : `on the ${c.side}`}.`, at: 'On the profile' });
    out.push(...remarks(cuts).map((r) => ({ ...r, screen: 'strip', at: 'The cuts' })));
    if (item.files[0].part && !Number.isInteger(item.w)) out.push({ says: `The long picture can’t be cut into ${item.files.length} evenly. ${Math.round(item.w) * item.files.length} dots wide, it could.`, screen: 'strip', i: 0, at: 'The cuts' });
  }
  return line.includes(d.id) ? null : out;
}

/* ---- Doing things ---- */
function set(patch, again = true, how = {}) {
  undo?.();
  const was = S[side()];
  Object.assign(S, patch);
  fitting();
  const now = S[side()], at = (id) => L.designs.findIndex((d) => d.id === id);
  draw({ way: patch.screen ? [0, 1] : [at(now) >= at(was) ? 1 : -1, 0], ...how });
  if (again && seen()) panel();
  if (['a', 'b', 'side', 'screen', 'on'].some((k) => k in patch)) closely();
}
/** Said once, after somebody has changed what stands there and its words are too small to be read; and not to who has found out. */
let knows = !!localStorage.getItem('unposted:closer'), told = knows;
const CLOSER = 'Double-tap to look closer';
function closely() {
  if (told || (pair.k > 0.66 && kindOf() !== 'picture') || !matchMedia('(pointer: coarse)').matches || $('panel').classList.contains('up')) return;
  told = true;
  const now = () => { if ($('toast').classList.contains('up')) setTimeout(now, 600); else if (!pair.close) say(CLOSER); };
  setTimeout(now, 800);
}
function choose(id, how) {
  if (!S.b) return set({ a: id }, true, how);
  const s = S.side === 'both' ? 'b' : S.side, o = s === 'a' ? 'b' : 'a';
  if (S[o] === id) return S.side === 'both' ? null : set({ side: o }, true, how);            // the other one of the two: go to it
  set({ [s]: id }, true, how);
}
const beside = (n) => { const all = here(), i = all.findIndex((d) => d.id === S[side()]); return all[(i + n + all.length) % all.length]; };
const step = (n) => { const next = beside(n); if (next) set({ [side()]: next.id }, true, { way: [n, 0], ship: true }); };
/** From one of the two to the other. It is there at once, and nothing moves: so whatever changes is what differs. A film comes by pixels, as from anywhere. */
const flips = () => [S.a, S.b].every((id) => !itemOf(find(id))?.files.some((f) => f.film));
const flip = () => { const to = S.side === 'a' ? 'b' : 'a'; if (S.b) { if (flips()) atOnce(() => set({ side: to }, true, { flip: true })); else set({ side: to }, true, { way: [to === 'b' ? 1 : -1, 0], last: 0.34 }); } };
/** From one picture of a post to the one beside it. False when it has only one. */
function turn(n, v = S.side === 'both' ? pair.lead ?? pair.one : pair.one) {
  const d = find(S[v.side]), k = ofSide(v.side), most = (S.screen === 'grid' ? 1 : itemOf(d)?.files.length ?? 1) - 1, i = nth(d, S[k]), to = Math.max(0, Math.min(most, i + n));
  if (to !== i) set({ [k]: to }, false);
  return most > 0;
}
/** The two are swiped together, or each by itself. */
function join() {
  const { side: s } = S.side === 'both' ? pair.lead ?? pair.one : pair.one;
  set(S.j == null ? { j: S.i } : { i: S[ofSide(s)], j: null });
  say(S.j == null ? 'Both are swiped together' : 'Each is swiped by itself now');
}
function compare() {
  if (S.b) return set({ a: S[side()], b: '', side: 'a', i: S[ofSide(side())], j: null });
  const all = here(), pair = kindOf() !== 'picture' && L.pairs.find((p) => (p.a === S.a || p.b === S.a) && [p.a, p.b].every((id) => all.some((d) => d.id === id)));
  if (all.length < 2) return;
  set({ b: pair ? (pair.a === S.a ? pair.b : pair.a) : beside(1).id, side: innerWidth < 900 && !many() ? 'a' : 'both' });
  if (innerWidth < 900 && !many()) say('Tap the picture to go from one to the other');
}
let bleeding;
function bleedBy(patch, how) {
  const k = key(now()), b = { ...bleedOf(now()), ...patch };
  S.bleed = { ...S.bleed, [k]: b };
  draw(how);
  clearTimeout(bleeding);
  bleeding = setTimeout(() => inspect([find(k.split('/')[0])]), 700);
}
async function save() {
  const d = now(), kind = kindOf(), it = itemOf(d), b = bleedOf(d, kind, it), all = [];
  for (const [i, f] of it.files.entries()) all.push(new File([await blob(bleed(await picture(f), b))], `${d.id}-${kind}${it.files.length > 1 ? `-${i + 1}` : ''}${b.room ? `-bleed${b.room}` : ''}.png`, { type: 'image/png' }));
  give(all);
}
/* ---- To post it: its files as they are, all at once and in their order ---- */
/** How they can leave the page: 'share', a phone takes them; 'down', into the downloads; '' on a phone that lets no page do it unless its address is a safe one. */
const door = () => (!matchMedia('(pointer: coarse)').matches ? 'down' : navigator.canShare ? 'share' : isSecureContext ? 'down' : '');
const packs = new Map(), KINDS = { jpeg: 'jpg', quicktime: 'mov', 'svg+xml': 'svg' };
/** They are fetched before anybody taps: a phone takes them only straight from a tap. → { files, n, many, wrong }, n being how many are there, wrong what went wrong. */
function pack(d, kind) {
  const it = d[kind], id = `${key(d, kind)}|${idOf(it.files)}`;
  if (!packs.has(id)) {
    const p = { id, files: [], n: 0, many: it.files.length, wrong: '' }, from = Date.now() - p.many * 1000;
    if (packs.size > 1) packs.delete(packs.keys().next().value);
    packs.set(id, p);
    p.ready = Promise.all(it.files.map(async (f, i) => {
      const r = await fetch(await slide({ ...f, src: `${src(f)}${f.src.endsWith('/') ? 'plain.mp4' : ''}` }));
      if (!r.ok) throw new Error(`Picture ${i + 1} can’t be fetched`);
      const b = await r.blob(), type = b.type.split(';')[0], ext = f.part ? 'png' : /^(blob:|data:)/.test(f.src) ? KINDS[type.split('/')[1]] ?? type.split('/')[1] : f.src.endsWith('/') ? 'mp4' : /\.(\w+)(\?|$)/.exec(f.src)[1].toLowerCase();
      // named so that they sort, and each a second younger than the one before: so does a library that goes by the date
      p.files[i] = new File([b], `${d.id}${kind === 'post' ? '' : `-${kind}`}${p.many > 1 ? `-${String(i + 1).padStart(2, '0')}` : ''}.${ext}`, { type, lastModified: from + i * 1000 });
      p.n++;
      offered();
    })).catch((e) => { p.wrong = e.message; offered(); });
  }
  return packs.get(id);
}
/** The two buttons: all of its files, and its caption. The files are fetched when the buttons are seen, and until they are there the first one says how far it is. */
function offers(d, kind = kindOf(), here = seen()) {
  const { files } = d[kind], n = files.length, what = n > 1 ? `all ${n}` : files[0].film ? 'the film' : 'the picture', by = door(), p = here && by === 'share' && pack(d, kind), wait = p && p.n < p.many && !p.wrong;
  const save = by ? `<button class="go" data-act="off"${wait ? ' aria-busy="true"' : ''}>${icon('save')}${wait ? (n > 1 ? `${p.n} of ${n}` : 'One moment…') : `Save ${what}`}</button>` : '', caption = d.caption ? '<button class="go second" data-act="words">Copy caption</button>' : '';
  return `${by ? '' : `<p class="quiet">To save ${what}${n > 1 ? ' at once' : ''}, a phone wants an address that begins with https.</p>`}${save || caption ? `<div class="two">${save}${caption}</div>` : ''}`;
}
/** On a phone they are also under the sheet: that is the view from which a post goes on its way. */
function off() {
  const d = now(), on = S.screen === 'sheet' && innerWidth < 900 && !S.full && !!d?.post && !(S.b && S.side === 'both');
  $('off').hidden = !on;
  if (on) patch($('off'), offers(d, 'post', true));
}
const offered = () => { off(); if (seen()) panel(); };
async function handOver() {
  const p = pack(now(), kindOf()), share = door() === 'share';
  if (!share) await p.ready;
  if (p.wrong) { packs.delete(p.id); offered(); return say(`${p.wrong}. Tap once more`); }
  if (p.n < p.many) return;                                                              // the button says how far it is
  if (share && navigator.canShare({ files: p.files })) return navigator.share({ files: p.files }).catch((e) => { if (e.name !== 'AbortError') say('Your phone didn’t take them. Tap once more'); });
  for (const f of p.files) { down(f); await new Promise((r) => setTimeout(r, 120)); }      // a browser that is given ten at once leaves some out
  say(p.many > 1 ? `${p.many} files are in your downloads` : `Saved as ${p.files[0].name}`);
}
/** What stands on the stage, as a picture. */
async function shoot() {
  const { behind, snap } = await import('./snap.js'), views = pair.views.filter((v) => !v.root.hidden), c = await snap(views, { ground: behind(views, ground) });
  give([new File([await blob(c)], `${[now(), S.side === 'both' && find(S.b)].filter(Boolean).map((d) => d.id).join('-')}-${S.screen}${kindOf() === 'picture' || many() ? '' : `-${where().id}`}.png`, { type: 'image/png' })], c.at);
}
/** Files are handed over: into the downloads, or on a phone held up to be looked at first, and then to wherever the phone can send them. from: where on the page the picture comes from. */
let gives = [];
function give(files, from) {
  if (!matchMedia('(pointer: coarse)').matches) { files.forEach(down); return say(files.length > 1 ? `${files.length} pictures are in your downloads` : `Saved as ${files[0].name}`); }
  gives = files;
  const box = $('made'), can = !!navigator.canShare?.({ files });
  $('pics').innerHTML = files.map((f) => `<img src="${URL.createObjectURL(f)}" alt="${safe(f.name)}">`).join('');
  $('send').textContent = can ? 'Share or save it' : 'Download it';
  $('hint').textContent = can ? '' : 'Or press and hold the picture';
  box.showModal();
  const i = $('pics').firstElementChild;
  if (from && moves()) i.decode().then(() => { const r = i.getBoundingClientRect(); gsap.fromTo(i, { x: from.x + from.w / 2 - r.left - r.width / 2, y: from.y + from.h / 2 - r.top - r.height / 2, scale: from.w / r.width }, { x: 0, y: 0, scale: 1, duration: LAST, ease: settle, clearProps: 'transform' }); }, () => {});
}
function down(f) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(f);
  a.download = f.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
async function copy(text, done) {
  try { await navigator.clipboard.writeText(text); } catch {
    const t = document.createElement('textarea');
    t.value = text;
    t.style.cssText = 'position:fixed;opacity:0';
    document.body.append(t);
    t.select();
    document.execCommand('copy');
    t.remove();
  }
  say(done);
}
let sayAt;
/** or: { words, does }, a button in it for what may have been meant instead. */
function say(s, ms = Math.max(2400, s.length * 75), or) {
  const t = $('toast'), hide = () => t.classList.remove('up');
  t.textContent = s;
  if (or) t.append(Object.assign(document.createElement('button'), { textContent: or.words, onclick: () => { hide(); or.does(); } }));
  t.classList.add('up');
  clearTimeout(sayAt);
  sayAt = setTimeout(hide, or ? ms + 2600 : ms);
}
function picks(all) {
  S.picks = all;
  localStorage.setItem(`unposted:${L.title}`, JSON.stringify({ picks: S.picks }));
  if (L.keeps) P.keep(S.picks);
  set({});
}
/** The star is for the whole post. Of one with several pictures it can be for a single one: "slide 3 of this one, slide 5 of that one". */
function pick() {
  const d = now(), id = mark(d), one = `${d.id}/${nth(d) + 1}`, n = S.screen === 'grid' ? 1 : itemOf(d)?.files.length ?? 1, was = [id, n > 1 && one].filter((p) => S.picks.includes(p));
  if (was.length) { picks(S.picks.filter((p) => !was.includes(p))); return say('Taken off your picks'); }
  picks([...S.picks, id]);
  say(`Picked: ${called(id)}`, undefined, n > 1 && kindOf() !== 'picture' ? { words: `Only slide ${nth(d) + 1}`, does: () => { picks([...S.picks.filter((p) => p !== id && p !== one), one]); say(`Picked: ${called(one)}`); } } : null);
}
/** The star under one of them, on a strip or a sheet. */
function pickOne(id) { const on = S.picks.includes(id); picks(on ? S.picks.filter((p) => p !== id) : [...S.picks, id]); say(on ? 'Taken off your picks' : `Picked: ${called(id)}`); }
/** Pictures and films somebody has chosen, dropped or pasted: in they go, and the first of them is shot into place. */
async function take(files) {
  if (!files.length) return;
  hush();
  let n = 0, long = false;
  const on = setInterval(() => { long = true; say(files.length > 1 ? `Taking them in: ${n + 1} of ${files.length}` : 'Taking it in…', 6e4); }, 500);       // a big photo takes an old phone a second
  const { added, bad, brief } = await P.add(files, () => { n = Math.min(n + 1, files.length - 1); }).finally(() => { clearInterval(on); if (long) $('toast').classList.remove('up'); });
  if (brief.length) say(`${brief.length > 1 ? `${brief.length} of them are` : `${brief[0]} is`} too large to keep: gone when this page is closed`);
  if (bad.length) say(bad.length === 1 ? `${bad[0].name} ${bad[0].why.one}` : new Set(bad.map((b) => b.why)).size === 1 ? `${bad.length} files ${bad[0].why.all}` : `${bad.length} files can’t be shown: ${bad.map((b) => b.name).join(', ')}`);
  if (!added.length) return;
  await load();
  const d = find(added[0]);
  tuck();
  set({ a: d.id, b: '', side: 'a', marks: false, screen: d.post ? (kindOf() === 'post' ? S.screen : 'home') : d.reel?.files[0].film ? 'reel' : 'story' }, true, { ship: true });
}
/** Asks the browser for files; it calls back with what was chosen. */
function choosing(accept, many, then) {
  const i = Object.assign(document.createElement('input'), { type: 'file', accept, multiple: many });
  i.style.display = 'none';
  i.onchange = () => { then([...i.files]); i.remove(); };
  document.body.append(i);                                                             // Safari lets go of one that isn't on the page
  i.click();
}
/** A few words over a button, that point at it and do what it does. They stay until something else is touched. */
let hushed = false;
function tell(words, by) {
  const b = by.getBoundingClientRect(), s = $('says');
  s.textContent = words;
  s.onclick = () => { hush(); by.click(); };
  s.style.cssText = `bottom:${innerHeight - b.top + 14}px;--point:${b.left + b.width / 2 - 12}px`;
  s.hidden = false;
  if (moves()) gsap.fromTo(s, { opacity: 0, y: 10, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: 'back.out(1.6)', clearProps: 'transform,opacity' });
}
function hush() { $('says').hidden = true; hushed = true; }

/** The whole of this screen is Instagram's. What is ours (the way back, A and B) goes after a moment, and is there again at every touch. */
let hides;
function whole(on) { S.full = on; if (on) up(false); draw(); ours(); }
function ours() { document.body.classList.remove('hushed'); clearTimeout(hides); if (S.full) hides = setTimeout(() => document.body.classList.add('hushed'), 2600); }
for (const n of ['pointerdown', 'pointermove']) addEventListener(n, () => { if (S.full) ours(); }, true);
/** One step back: from closer to all of it, from the whole screen to the tool. */
const back = () => (pair.close ? pair.far() : S.full ? whole(false) : up(false));

const ACT = {
  on: (v) => set({ on: v }), frame: () => set({ frame: !S.frame }), chrome: () => set({ chrome: !S.chrome }), dark: (v) => set({ dark: v === 'dark' }), marks: () => set({ marks: !S.marks }),
  how: (v) => { bleedBy({ how: v }); panel(); }, lean: (v) => { const [x, y] = v.split(':').map(Number); bleedBy({ x, y }); panel(); }, to: (v) => { bleedBy({ to: v }); panel(); }, save: () => make('save', save), ground: (v) => { ground = v; panel(); }, snap: () => make('snap', shoot),
  find: (v) => { const f = finds.get(now().id)[v]; tuck(); set({ screen: f.screen, on: f.on ?? S.on, marks: true, chrome: true, ...(f.i != null && { [ofSide(side())]: f.i }) }); },
  pair: (v) => { const p = L.pairs[v]; tuck(); set({ a: p.a, b: p.b, side: innerWidth < 900 ? 'a' : 'both' }); },
  add: () => choosing('image/*,video/*', true, take), face: () => choosing('image/*', false, async ([f]) => { if (!f) return; await P.account({ picture: f }).catch(() => say('That picture can’t be shown in this browser')); await load(); }),
  swipe: async () => { const on = !L.designs.some((d) => d.id === 'swipe'); await P.swipe(on); S.b = ''; S.side = 'a'; await load(); if (on) set({ a: 'swipe' }, true, { ship: true }); else set({}); },
  remove: async () => { const d = now(), n = beside(1); if (S.b) Object.assign(S, { b: '', side: 'a' }); S.a = n.id; await P.remove(d); await load(); set({}, true, { ship: true }); },
  clear: async () => { await P.clear(); Object.assign(S, parse('')); await load(); set({}, true, { ship: true }); },
  off: () => handOver(), words: () => copy(now().caption, 'The caption is copied'),
  'copy-link': () => copy(location.origin + link(), 'The link is copied'), 'copy-picks': () => copy(`My picks: ${S.picks.map(called).join(', ')}\n${location.origin + link()}`, 'Your picks are copied'),
};
for (const id of ['inside', 'off']) $(id).addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && b.tagName === 'BUTTON') ACT[b.dataset.act]?.(b.dataset.v); });
$('inside').addEventListener('input', (e) => {
  const { said } = e.target.dataset, d = now();
  if (said === 'account') { P.account({ name: e.target.value.trim() || 'yourname' }); L.account.name = e.target.value.trim() || 'yourname'; return draw({ plain: true }); }
  if (said) { P.say(d, { [said]: e.target.value }); d[said] = e.target.value; rowSig = ''; return draw({ plain: true }); }
});
$('inside').addEventListener('input', (e) => { if (e.target.dataset.act !== 'room') return; const v = Number(e.target.value); const r = e.target.parentElement; r.style.setProperty('--at', `${v * 4}%`); r.style.setProperty('--n', v / 25); r.nextElementSibling.textContent = `${v} %`; bleedBy({ room: v }, { now: true }); });
$('screens').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) set({ screen: b.dataset.s }); });
$('strip').addEventListener('click', (e) => {
  const b = e.target.closest('[data-id]');
  if (b) choose(b.dataset.id, { ship: true });
  else if (e.target.closest('.mine')) ACT.add();
});
// The thumb can stay where it is: the one that is seen already is as good a place to tap as the other one. It answers the touch, not the lifting.
const aorb = (e) => { const s = e.target.closest('[data-side]')?.dataset.side; if (!s || s === S.side && s === 'both') return; if (s === 'both' || S.side === 'both') set({ side: s }); else flip(); };
$('ab').addEventListener('pointerdown', (e) => { if (!e.button) aorb(e); });
$('ab').addEventListener('click', (e) => { if (e.target.closest('#joined')) join(); else if (!e.detail) aorb(e); });            // no detail: from the keys
$('fav').addEventListener('click', pick);
// The sound of a film: a button of ours, since Instagram's own screens have none on the picture. It is there when the film that is seen has any.
function film() { return [...$('stage').querySelectorAll('.slot:not([hidden]) flick-video')].find((f) => !f.closest('.under')); }
function ear() {
  const f = film(), v = f?.shadowRoot?.querySelector('video'), has = !!v && v.readyState > 0 && (v.audioTracks ? v.audioTracks.length : v.mozHasAudio ?? v.webkitAudioDecodedByteCount) !== 0 && v.mozHasAudio !== false, on = has && !f.muted, sig = `${has}${on}`;
  if (sig === eared) return;
  eared = sig;
  Object.assign($('ear'), { hidden: !has, innerHTML: icon(on ? 'sound' : 'silent'), title: on ? 'Sound off (V)' : 'Sound on (V)', ariaPressed: on });
}
/** Whether a film has any sound is known a moment after it sets off, and nobody says when: it is looked at a few times. */
function looking(more = 12) { peek?.(); peek = null; ear(); if (more && $('ear').hidden && film()) peek = after(0.3, () => looking(more - 1)); }
function listen() { const f = film(), on = f?.muted; if ($('ear').hidden) return; hear(on); if (on && f.paused) f.play(); ear(); }
$('ear').addEventListener('click', listen);
for (const e of ['play', 'playing', 'volumechange']) $('stage').addEventListener(e, () => looking(), true);
$('by').addEventListener('click', (e) => { const n = Number(e.target.closest('[data-n]')?.dataset.n); if (n) set({ [side()]: beside(n).id }, true, { way: [n, 0] }); });
$('chip').addEventListener('click', () => { const f = finds.get(now().id); if (f.length === 1) ACT.find(0); else up(true); });
$('star').addEventListener('click', pick);
$('compare').addEventListener('click', compare);
$('open').addEventListener('click', () => up(!$('panel').classList.contains('up')));
$('shut').addEventListener('click', () => up(false));
$('full').addEventListener('click', () => whole(true));
$('back').addEventListener('click', back);
$('far').addEventListener('click', back);
$('put').addEventListener('click', () => $('made').close());
$('made').addEventListener('click', (e) => { if (e.target === $('made')) $('made').close(); });
$('made').addEventListener('close', () => { for (const i of $('pics').children) URL.revokeObjectURL(i.src); $('pics').replaceChildren(); });
$('send').addEventListener('click', () => (navigator.canShare?.({ files: gives }) ? navigator.share({ files: gives }).then(() => $('made').close(), () => {}) : gives.forEach(down)));

// The settings on a phone: pushed down by their head, they go.
let grip = null;
$('grip').addEventListener('pointerdown', (e) => { if (innerWidth >= 900 || e.target.closest('button')) return; grip = { y: e.clientY, t: e.timeStamp }; $('grip').setPointerCapture(e.pointerId); $('panel').classList.add('held'); });
$('grip').addEventListener('pointermove', (e) => { if (grip) { grip.by = Math.max(0, e.clientY - grip.y); $('panel').style.transform = `translateY(${grip.by}px)`; } });
for (const n of ['pointerup', 'pointercancel']) $('grip').addEventListener(n, (e) => {
  if (!grip) return;
  const { by = 0, t } = grip;
  grip = null;
  $('panel').classList.remove('held');
  $('panel').style.transform = '';
  if (by > 110 || by / Math.max(1, e.timeStamp - t) > 0.5) up(false);
});

// On the picture itself: a tap goes between the two; pushed aside, the next post comes in; and closer, and about in it (hand.js).
const stage = $('stage');
let undo = null;                                                                       // takes back what a tap has begun: a second one means something else
/** Something for a tap, once it is sure to be the only one. */
const once = (go, unless = () => {}) => { const off = after(SOON, () => { undo = null; go(); }); undo = () => { undo = null; off(); unless(); }; };
let flipped = 0, run = 0;                                                              // when a tap last went to the other one of two, and how many have done so in a row
const rhythm = () => performance.now() - flipped < 450;
const hands = hand(stage, pair, {
  tap(on, view) {
    const film = on.closest('flick-video'), s = on.closest('.swipe');
    if (many()) {                                                                       // one of all of them: that one in the feed
      const i = s ? [...s.children].indexOf(on) : -1;
      if (i >= 0 && i < s.many) once(() => set({ screen: 'home', [ofSide(view.side)]: i, ...(innerWidth < 900 ? { side: view.side } : {}) }));
    } else if (S.b && S.side !== 'both' && flips()) { flip(); run = rhythm() ? run + 1 : 1; flipped = performance.now(); }
    else if (S.b && S.side !== 'both') {                                                     // the other one begins to come at once, and comes when no second tap does
      const to = S.side === 'a' ? 'b' : 'a', way = [to === 'b' ? 1 : -1, 0], v = pair.one, begun = v.peek(faceOf(find(S[to])), way), p = { p: 0.06 }, comes = begun && gsap.to(p, { p: 0.2, duration: SOON, ease: 'none', onUpdate: () => v.pull(p.p) });
      once(() => { if (begun) v.let(true, 0.3); set({ side: to }, true, { way, last: 0.34 }); }, () => { if (begun) { comes.kill(); v.let(false); } });
    } else if (film?.paused) { film.play(); undo = () => { undo = null; film.pause(); }; } else if (film) once(() => film.toggle());
    if (!on.closest('.slot')) tuck();
  },
  twice: () => { undo?.(); if (performance.now() - flipped < 800) flip(); flipped = 0; },
  soon: () => (!S.b || S.side === 'both' || many() || !flips() ? SOON : run > 1 && rhythm() ? 0 : 0.17),              // back and forth as fast as one likes: whoever has begun with that goes on with it, and only two quick ones by themselves are two taps
  beside: (n) => { const d = S.side !== 'both' && L.designs.length > 1 && beside(n); return d ? { face: faceOf(d), take: (way) => set({ [side()]: d.id }, true, { way }) } : null; },
});
pair.seen = () => {
  const { close, views } = pair, p = views.filter((v) => !v.root.hidden && v.pane).map((v) => v.pane).sort((a, b) => a.y - b.y || a.x - b.x).at(-1);
  stage.classList.toggle('near', close);
  ear();
  $('far').hidden = !close || S.full;
  if (close && !knows) {
    told = knows = true;
    localStorage.setItem('unposted:closer', 1);
    if ($('toast').textContent === CLOSER) $('toast').classList.remove('up');            // done: nothing more to say
  }
  if (p) $('far').style.translate = `${p.x + p.w - 52}px ${p.y + p.h - 52}px`;
};

// On a website: what is dropped or pasted anywhere goes in, a folder too.
if (P.own) {
  const walk = async (e, at = '') => {
    if (!e) return [];
    if (e.isFile) return [await new Promise((yes, no) => e.file(yes, no)).then((f) => Object.assign(f, { path: at + f.name }))];
    const r = e.createReader(), all = [];
    for (let some; (some = await new Promise((yes, no) => r.readEntries(yes, no))).length; ) all.push(...some);
    return (await Promise.all(all.filter((x) => !x.name.startsWith('.')).map((x) => walk(x, `${at}${e.name}/`)))).flat();
  };
  addEventListener('dragover', (e) => { if (![...e.dataTransfer.types].includes('Files')) return; e.preventDefault(); document.body.classList.add('drop'); });
  addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('drop'); });
  addEventListener('drop', async (e) => {
    e.preventDefault();
    document.body.classList.remove('drop');
    const plain = [...e.dataTransfer.files], es = [...e.dataTransfer.items].map((i) => i.webkitGetAsEntry?.()).filter(Boolean);
    if (!es.some((x) => x.isDirectory)) return take(plain);
    const files = (await Promise.all(es.map((x) => walk(x)))).flat();
    if (es.length === 1) for (const f of files) f.path = f.path.slice(es[0].name.length + 1);   // the folder itself is the top, as on a computer
    take(files);
  });
  addEventListener('paste', (e) => { if (e.clipboardData?.files.length) take([...e.clipboardData.files]); });
}
// The arrows on a picture, and the stars under those of a strip or a sheet.
stage.addEventListener('click', (e) => {
  const a = e.target.closest('.arrow'), n = e.target.closest('.nth'), v = pair.views.find((v) => v.root.contains(e.target));
  if (a) { pair.leads(v); turn(Number(a.dataset.way), v); } else if (n) pickOne(`${S[v.side]}/${n.dataset.nth}`);
});
let tabbed = false;                                                                    // somebody goes from button to button with the keys: then Space is for the button
addEventListener('pointerdown', (e) => { tabbed = false; if (!e.target.closest('#says')) hush(); }, true);

addEventListener('keydown', (e) => {
  tabbed ||= e.key === 'Tab';
  if (e.target.matches('input, textarea') || e.metaKey || e.ctrlKey || e.altKey || (e.key === ' ' && tabbed && e.target.closest('button, a'))) return;
  const k = e.key.toLowerCase(), all = screens();
  if (k === 'arrowright') turn(1) || step(1);                                            // through the pictures of a post, when it has several; up and down it is always the next one
  else if (k === 'arrowleft') turn(-1) || step(-1);
  else if (k === 'arrowdown') step(1);
  else if (k === 'arrowup') step(-1);
  else if (k === ' ' && S.b) flip();
  else if (k === 'c') compare();
  else if (k === 'b' && S.b) set({ side: 'both' });
  else if (k === 'l' && S.b && !$('joined').hidden) join();
  else if (k === 'f') ACT.frame();
  else if (k === 'i') ACT.chrome();
  else if (k === 'd') set({ dark: !dark() });
  else if (k === 'm' && L.checks !== false) ACT.marks();
  else if (k === 's') pick();
  else if (k === 'v') listen();
  else if (k === 'z') { const { x, y, w, h } = pair.one.pane; hands.closer([x + w / 2, y + h / 2]); }
  else if (k === 'escape') back();
  else if (all[Number(k) - 1]) set({ screen: all[Number(k) - 1].id });
  else return;
  e.preventDefault();
});
addEventListener('hashchange', () => { clearTimeout(writes); S = parse(location.hash); known(L.designs.length > 0); draw(); panel(); });
let size = '', wide = 0;
new ResizeObserver(() => {
  const s = `${innerWidth}x${innerHeight}`, turned = size !== s;
  size = s;
  if (!L.designs.length || !(S.full || S.on === 'own' || many())) fit(turned); else if (drawnFor !== roomy()) draw(turned ? { plain: true } : {});      // these are as large as the stage is
  if (wide !== stage.clientWidth) again();
  wide = stage.clientWidth;
}).observe(stage);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { draw(); panel(); });

// Some browsers carry an extension that darkens every page. Then the tool goes dark by itself, and says that Light can't be shown.
function probe() {
  const white = (id) => getComputedStyle($(id)).backgroundColor === 'rgb(255, 255, 255)', is = !(white('probe') && white('probe2'));
  if (is === dusk) return;
  dusk = is;
  root.classList.toggle('dusk', is);
  draw();
  panel();
}
probe();
for (const t of [60, 400, 1500, 4000]) setTimeout(probe, t);

P.live(() => load());
import('./flick.js').catch(() => {});
load().then(() => {
  if (P.asked) return P.asked();
  const says = L.demo ? 'Put in your own: it stays on this device.' : L.hello;
  if (says && innerWidth < 900 && !$('strip').hidden) setTimeout(() => { if (!hushed && !$('panel').classList.contains('up')) tell(says, $('strip').children[L.demo ? 0 : 1]); }, 1900);
}).catch((e) => say(e.message));
Object.assign(window, { unposted: { get state() { return S; }, get list() { return L; }, get finds() { return finds; }, get views() { return pair.views; }, get pair() { return pair; }, set, whole, choose, step, turn, flip, join } });
