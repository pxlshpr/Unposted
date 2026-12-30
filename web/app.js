// The page: one post, or two against each other, in the device and the screen that were asked for.

import { bleed, blob, HOWS, SHAPES } from './bleed.js';
import { cropped, judge, light } from './checks.js';
import { DEVICES, device, outside } from './devices.js';
import { safe, SCREENS } from './instagram.js';
import { format, parse } from './state.js';
import { arrive, covered, render } from './view.js';

const $ = (id) => document.getElementById(id), root = document.documentElement;
const own = (d, w = 1.9) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const svg = (inner, n = 24) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" aria-hidden="true">${inner}</svg>`;
const STAR = 'M12 3.6l2.6 5.3 5.8.8-4.200 4.100 1 5.800L12 16.900l-5.200 2.700 1-5.800-4.200-4.100 5.800-.8z'.replace(/(\d\.\d)00/g, '$1');
const ICON = {
  star: svg(own(STAR)), starred: svg(`<path d="${STAR}" fill="currentColor"/>`),
  compare: svg(own('M4 5.500h6.500v13H4zM13.500 5.500H20v13h-6.500z'.replace(/(\d\.\d)00/g, '$1'))),
  settings: svg(own('M4 7.5h9M19 7.5h1M4 16.5h1M11 16.500h9M19 7.500a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM11 16.500a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'.replace(/(\d\.\d)00/g, '$1'))),
  close: svg(own('M6 6l12 12M18 6 6 18', 2)), full: svg(own('M4.500 9V4.500H9M19.500 9V4.500H15M4.500 15v4.500H9M19.500 15v4.500H15'.replace(/(\d\.\d)00/g, '$1'))),
};
for (const [id, i] of [['compare', 'compare'], ['open', 'settings'], ['shut', 'close'], ['full', 'full'], ['star', 'star'], ['back', 'close']]) $(id).innerHTML = ICON[i];

let L = { designs: [], pairs: [], account: {}, counts: {} }, S = parse(location.hash), dusk = false, full = false, first = true;
const finds = new Map(), bled = new Map(), lights = new Map(), drawn = { a: {}, b: {} };

/* ---- What is there ---- */
const find = (id) => L.designs.find((d) => d.id === id);
const kindOf = (screen = S.screen) => SCREENS.find((s) => s.id === screen).shows;
const src = (f) => `files/${f.src.split('/').map(encodeURIComponent).join('/')}${f.src.endsWith('/') ? '' : `?${f.v ?? ''}`}`;
const key = (d, kind = kindOf()) => `${d.id}/${kind}`;
const side = () => (S.side === 'both' ? 'a' : S.side);
const now = () => find(S[side()]);
const has = (kind) => L.designs.some((d) => d[kind]);
const dark = () => S.dark ?? (dusk || matchMedia('(prefers-color-scheme: dark)').matches);

function where() {
  if (full || S.on === 'own') {
    const w = innerWidth, h = innerHeight, phone = w < 700;
    return { id: 'own', name: 'This screen', kind: phone ? 'phone' : w < 1200 ? 'tablet' : 'desktop', w, h, top: phone ? 8 : 0, corner: 0, edge: 0, short: phone && h / w < 1.9, bareTop: true };
  }
  return device(S.on);
}

async function load() {
  const r = await fetch('list', { cache: 'no-store' }), l = await r.json();
  if (l.error) return say(l.error);
  if (l.account.picture && !/^(https?:|data:)/.test(l.account.picture)) l.account.picture = src({ src: l.account.picture });
  L = l;
  if (first) {
    first = false;
    if (!location.hash && L.start) S = parse(L.start);
    const kept = JSON.parse(localStorage.getItem(`unposted:${L.title}`) ?? 'null');
    if (!S.picks.length && kept?.picks) S.picks = kept.picks;
    if (!has('post') && S.screen === 'home') S.screen = has('reel') ? 'reel' : 'story';
  }
  if (!find(S.a)) S.a = L.designs[0]?.id ?? '';
  if (S.b && !find(S.b)) { S.b = ''; S.side = 'a'; }
  S.picks = S.picks.filter(find);
  document.title = `${L.title} · Unposted`;
  finds.clear();
  draw();
  panel();
  setTimeout(inspect, 250);
}

/* ---- The picture as it is to be shown, with its bleed ---- */
const picture = async (f) => { const i = new Image(); i.src = src(f); await i.decode(); return i; };

function shown(d, kind = kindOf()) {
  const item = d?.[kind] ?? (kind === 'post' ? d?.story : null) ?? null;
  if (!item) return null;
  const files = item.files.map((f) => ({ ...f, src: src(f) })), b = S.bleed[key(d, kind)];
  if (!b || (!b.room && !b.to)) return { ...item, files };
  const id = `${key(d, kind)}|${JSON.stringify(b)}|${item.files.map((f) => f.v).join()}`, done = bled.get(id);
  if (done) return done;
  if (!bled.has(id)) {
    bled.set(id, null);
    Promise.all(item.files.map(async (f) => (f.film ? { ...f, src: src(f) } : { ...f, src: URL.createObjectURL(await blob(bleed(await picture(f), b), 'image/jpeg', 0.94)) }))).then((fs) => {
      const shape = SHAPES.find((s) => s.id === b.to && s.w);
      bled.set(id, { w: shape?.w ?? item.w, h: shape?.h ?? item.h, files: fs });
      for (const [k, v] of bled) if (bled.size > 24 && v) { for (const f of v.files) if (f.src.startsWith('blob:')) URL.revokeObjectURL(f.src); bled.delete(k); break; }
      draw();
    });
  }
  return drawn.last?.[key(d, kind)] ?? { ...item, files };
}

/* ---- Drawing ---- */
function view(slot, d, w) {
  const el = $(slot).firstElementChild, item = shown(d);
  (drawn.last ??= {})[key(d)] = item;
  const alone = !S.frame && !S.chrome && !full, dev = alone && item ? { ...w, w: 402, h: Math.round((402 * item.h) / item.w), top: 0, kind: 'phone', strip: 0, corner: 0, wide: false, layout: '', cut: '' } : w;
  const o = {
    device: dev, screen: S.screen, dark: dark(), framed: S.frame && !full && dev.id !== 'own', chrome: S.chrome || full, item, account: L.account, caption: d.caption || d.name, counts: { ...L.counts, ...d.counts },
    ago: L.ago, sticker: d.sticker, time: '9:41',
    tiles: [d, ...L.designs.filter((x) => x !== d && x.post)].slice(0, 6).map((x) => { const i = shown(x, 'post'); return i?.files[0].film === false ? { src: i.files[0].src, ours: x === d, many: i.files.length > 1 } : null; }).filter(Boolean),
  };
  const sig = JSON.stringify([o, S.marks]);
  if (drawn[slot].sig === sig) return drawn[slot];
  const y = drawn[slot].place === `${S.screen}|${dev.id}` ? el.querySelector('.scroll')?.scrollTop : null;
  if (alone) {
    el.className = 'device plain';
    el.style.cssText = `width:${dev.w}px;height:${dev.h}px`;
    el.innerHTML = `<div class="screen" style="left:0;top:0;width:${dev.w}px;height:${dev.h}px"><div class="stage pic" style="position:absolute;inset:0">${item.files[0].film ? `<flick-video class="media" src="${safe(item.files[0].src)}" fill loop muted autoplay></flick-video>` : `<img class="media" src="${safe(item.files[0].src)}" alt="">`}</div></div>`;
    return (drawn[slot] = { sig, out: { w: dev.w, h: dev.h }, dev, place: 'alone' });
  }
  const r = render(el, o);
  if (y != null && r.scroller) r.scroller.scrollTop = y;
  else arrive(el, dev);
  if (S.marks) mark(el, d);
  return (drawn[slot] = { sig, out: r.out, dev, place: `${S.screen}|${dev.id}` });
}

/** The marks, over the picture, in shares of it. */
function mark(el, d) {
  const pic = el.querySelector('.card.ours .pic, .stage .pic, .story .pic, .box .pic');
  if (!pic) return;
  const l = document.createElement('div'), p = lights.get(key(d)), over = covered(el), bad = p ? judge(p, over) : [];
  l.className = 'marks';
  l.innerHTML = over.map((o) => `<i class="${bad.some((b) => b.name === o.name) ? 'bad' : ''}" style="left:${o.x * 100}%;top:${o.y * 100}%;width:${o.w * 100}%;height:${o.h * 100}%"></i>`).join('');
  if (S.screen === 'home' && p) {
    const c = cropped(p).cut * 100;
    if (c) l.innerHTML += `<i class="cut" style="left:0;top:0;bottom:0;width:${c}%"></i><i class="cut r" style="right:0;top:0;bottom:0;width:${c}%"></i>`;
  }
  pic.append(l);
}

function draw() {
  const list = L.designs, one = find(S.a), two = S.b ? find(S.b) : null, w = where();
  document.body.classList.toggle('full', full);
  $('back').hidden = !full;
  $('empty').hidden = !!list.length;
  if (!list.length) $('empty').textContent = 'No pictures or films here yet.\nPut a post (4:5) or a story (9:16) into the folder and it shows by itself.';
  $('a').hidden = !one;
  $('b').hidden = !two;
  if (one) view('a', one, w);
  if (two) view('b', two, w);
  $('a').classList.toggle('under', S.side === 'b');
  $('b').classList.toggle('under', S.side === 'a');
  if (S.b) $(side()).querySelector('flick-video')?.play?.()?.catch?.(() => {});             // one film at a time: the one that is looked at
  fit();
  bars();
  const hash = format(S);
  if (hash !== location.hash) history.replaceState(null, '', hash || location.pathname + location.search);
}

function fit() {
  const st = $('stage').getBoundingClientRect(), both = S.side === 'both' && S.b, out = drawn[both ? 'a' : side()].out;
  if (!out) return;
  const px = full || S.on === 'own' ? 0 : innerWidth < 900 ? 14 : 34, py = full || S.on === 'own' ? 0 : innerWidth < 900 ? 8 : 18, W = st.width - px * 2, H = st.height - py * 2, gap = innerWidth < 900 ? 12 : 56;
  const o2 = both ? drawn.b.out ?? out : out, side2 = both ? Math.min((W - gap) / (out.w + o2.w), H / Math.max(out.h, o2.h)) : 0, stack = both ? Math.min(W / Math.max(out.w, o2.w), (H - gap) / (out.h + o2.h)) : 0;
  const k = Math.min(both ? Math.max(side2, stack) : Math.min(W / out.w, H / out.h), innerWidth < 900 ? 1.4 : 1.15);
  const put = (el, o, x, y) => (el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) scale(${k})`);
  if (both && side2 >= stack) {
    const all = (out.w + o2.w) * k + gap, x = (st.width - all) / 2;
    put($('a'), out, x, (st.height - out.h * k) / 2);
    put($('b'), o2, x + out.w * k + gap, (st.height - o2.h * k) / 2);
  } else if (both) {
    const all = (out.h + o2.h) * k + gap, y = (st.height - all) / 2;
    put($('a'), out, (st.width - out.w * k) / 2, y);
    put($('b'), o2, (st.width - o2.w * k) / 2, y + out.h * k + gap);
  } else for (const s of ['a', 'b']) if (drawn[s].out) put($(s), drawn[s].out, (st.width - drawn[s].out.w * k) / 2, (st.height - drawn[s].out.h * k) / 2);
}

/* ---- The bars around it ---- */
function bars() {
  const d = now(), two = !!S.b;
  $('name').textContent = d?.name ?? L.title;
  $('note').textContent = d?.note || (d ? `${kindOf() === 'story' ? 'Story' : kindOf() === 'reel' ? 'Reel' : d.post?.files.length > 1 ? `Post, ${d.post.files.length} pictures` : 'Post'}${d[kindOf()] ? `, ${Math.round(d[kindOf()].w)} × ${Math.round(d[kindOf()].h)}` : ''}` : '');
  $('ab').hidden = !two;
  if (two) {
    $('nameA').textContent = find(S.a).name;
    $('nameB').textContent = find(S.b).name;
    for (const b of $('ab').children) b.classList.toggle('on', b.dataset.side === S.side);
  }
  const picked = S.picks.includes(d?.id);
  $('star').innerHTML = picked ? ICON.starred : ICON.star;
  $('star').setAttribute('aria-pressed', picked);
  $('star').hidden = L.designs.length < 2;
  $('compare').hidden = L.designs.length < 2;
  $('compare').setAttribute('aria-pressed', two);
  const screens = SCREENS.filter((s) => has(s.shows));
  $('screens').innerHTML = screens.map((s) => `<button data-s="${s.id}" class="${s.id === S.screen ? 'on' : ''}" title="${s.says}" ${s.id === S.screen ? 'aria-current="true"' : ''}>${s.name}</button>`).join('');
  strip();
  const f = finds.get(d?.id) ?? [];
  $('chip').hidden = !f.length;
  $('note').hidden = !!f.length && innerWidth < 900;
  $('chip').textContent = f.length === 1 ? 'One thing gets covered' : `${f.length} things to look at`;
}

/* The row's little pictures, made once and one after the other: a phone needn't hold a dozen full ones for them. */
const little = new Map();
let making = Promise.resolve();
function tile(u) {
  if (!little.has(u)) {
    little.set(u, '');
    making = making.then(async () => {
      const i = new Image();
      i.src = u;
      await i.decode();
      const c = document.createElement('canvas');
      c.height = 300;
      c.width = Math.round((300 * i.naturalWidth) / i.naturalHeight);
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(i, 0, 0, c.width, c.height);
      little.set(u, URL.createObjectURL(await blob(c, 'image/jpeg', 0.88)));
      for (const t of $('strip').querySelectorAll('img')) if (t.dataset.of === u) t.src = little.get(u);
    }).catch(() => little.delete(u));
  }
  return little.get(u);
}

let stripSig = '';
function strip() {
  const kind = kindOf(), sig = JSON.stringify([kind, L.designs, S.a, S.b, S.side, S.picks, S.bleed]);
  $('strip').hidden = L.designs.length < 2 && innerWidth < 900;
  if (sig === stripSig) return;
  stripSig = sig;
  $('strip').innerHTML = L.designs.map((d) => {
    const i = shown(d, kind) ?? shown(d, d.post ? 'post' : 'story'), on = d.id === S.a || d.id === S.b, tag = S.b && on ? (d.id === S.a ? 'A' : 'B') : '';
    const pic = !i ? '' : i.files[0].film ? `<video src="${safe(i.files[0].src.endsWith('/') ? i.files[0].src + 'plain.mp4' : i.files[0].src)}#t=0.5" muted playsinline preload="metadata"></video>` : `<img data-of="${safe(i.files[0].src)}" ${tile(i.files[0].src) ? `src="${tile(i.files[0].src)}"` : ''} alt="">`;
    return `<button class="thumb ${d.id === S[side()] || (S.side === 'both' && on) ? 'on' : ''}" data-id="${safe(d.id)}" aria-label="${safe(d.name)}"><span class="shot" style="--ratio:${i ? (i.w / i.h).toFixed(4) : 0.8}">${pic}</span><span class="label">${safe(d.name)}<small>${safe(d.note)}</small></span>${tag ? `<span class="tag">${tag}</span>` : ''}${S.picks.includes(d.id) ? `<span class="star">${svg(`<path d="${STAR}" fill="currentColor"/>`, 17)}</span>` : ''}</button>`;
  }).join('');
  const on = $('strip').querySelector('.thumb.on');
  if (on) { const s = $('strip'), a = on.offsetLeft - 18, b = a + on.offsetWidth + 36; if (a < s.scrollLeft || b > s.scrollLeft + s.clientWidth) s.scrollTo({ left: a - 40, behavior: 'smooth' }); }
}

/* ---- The settings ---- */
const row = (act, name, says, on) => `<button class="row" role="switch" aria-checked="${on}" data-act="${act}"><span>${name}<small>${says}</small></span><span class="switch"></span></button>`;
const seg = (act, list, at) => `<div class="seg" role="group">${list.map((x) => `<button data-act="${act}" data-v="${x.id}" class="${x.id === at ? 'on' : ''}" title="${x.says ?? ''}">${x.name}</button>`).join('')}</div>`;

function panel() {
  const d = now(), kind = kindOf(), b = d ? S.bleed[key(d)] ?? { room: 0, how: 'edge', x: 50, y: 50, to: '' } : null, film = d?.[kind]?.files.some((f) => f.film), f = finds.get(d?.id) ?? [], keep = $('inside').querySelector('.devices')?.scrollLeft;
  const what = kind === 'post' ? 'post' : kind;
  $('inside').innerHTML = `
  <section><h2>Device</h2><div class="devices">${[...DEVICES].map((x) => { const k = 62 / 1240, w = x.kind === 'desktop' ? 74 : Math.max(20, x.w * k * (x.kind === 'tablet' ? 0.95 : 1.12)), h = x.kind === 'desktop' ? 48 : Math.max(28, x.h * k * (x.kind === 'tablet' ? 0.95 : 1.12)); return `<button data-act="on" data-v="${x.id}" class="${x.id === S.on ? 'on' : ''}"><span class="shape"><i style="width:${w}px;height:${h}px;${x.fold === 'v' ? 'background:linear-gradient(90deg,transparent calc(50% - .75px),currentColor calc(50% - .75px) calc(50% + .75px),transparent calc(50% + .75px))' : x.fold ? 'background:linear-gradient(transparent calc(50% - .75px),currentColor calc(50% - .75px) calc(50% + .75px),transparent calc(50% + .75px))' : ''}"></i></span><span>${x.name}</span></button>`; }).join('')}</div>
  ${row('frame', 'The device around it', 'Off: only its screen', S.frame)}${row('chrome', 'Instagram’s screen', 'Off: only the picture, where it stands', S.chrome)}
  <div class="row"><span>Instagram in${dusk ? '<small>Something on this device darkens pages. Turn it off for this page to see Light as it is.</small>' : ''}</span>${seg('dark', [{ id: 'light', name: 'Light' }, { id: 'dark', name: 'Dark' }], dark() ? 'dark' : 'light')}</div>
  ${row('marks', 'What gets covered', 'Marks where Instagram’s buttons and words stand on the picture', S.marks)}</section>
  ${f.length ? `<section><h2>To look at in “${safe(d.name)}”</h2><ul class="finds">${f.map((x, i) => `<li><button data-act="find" data-v="${i}"><span>${safe(x.says)}<small>${safe(x.at)}</small></span></button></li>`).join('')}</ul></section>` : ''}
  ${d && d[kind] && !film ? `<section><h2>Bleed <span>${safe(d.name)}, ${what}</span></h2><p class="quiet">Carries the picture’s own edge outward, so what is in it sits further in.</p>
  <div class="slide"><input type="range" min="0" max="25" step="1" value="${b.room}" style="--at:${b.room * 4}%" aria-label="Room at the edge" data-act="room"><output>${b.room} %</output></div>
  <div class="two">${seg('how', HOWS, b.how)}<div class="lean" role="group" aria-label="Where it leans to">${[0, 50, 100].map((y) => [0, 50, 100].map((x) => `<button data-act="lean" data-v="${x}:${y}" class="${b.x === x && b.y === y ? 'on' : ''}" aria-label="${['Left', 'Middle', 'Right'][x / 50]}, ${['top', 'middle', 'foot'][y / 50]}"></button>`).join('')).join('')}</div></div>
  <div class="two">${seg('to', SHAPES.map((s) => ({ id: s.id, name: s.name })), b.to ?? '')}</div>
  <button class="wide" data-act="save">Save this picture</button></section>` : ''}
  ${L.pairs.length ? `<section><h2>Put side by side</h2><ul class="finds">${L.pairs.map((p, i) => `<li><button data-act="pair" data-v="${i}"><span>${safe(find(p.a).name)} or ${safe(find(p.b).name)}?<small>${safe(p.why ?? '')}</small></span></button></li>`).join('')}</ul></section>` : ''}
  <section>${S.picks.length ? `<h2>Picked</h2><p>${S.picks.map((p) => safe(find(p).name)).join(', ')}</p><button class="wide" data-act="copy-picks">Copy my picks</button>` : ''}
  <button class="wide" data-act="copy-link">Copy a link to this view</button></section>`;
  if (keep != null) $('inside').querySelector('.devices').scrollLeft = keep;
  else requestAnimationFrame(() => { const s = $('inside').querySelector('.devices'), on = s?.querySelector('.on'); if (on) s.scrollLeft = on.offsetLeft - s.clientWidth / 2 + 41; });
}

function up(on) {
  $('panel').classList.toggle('up', on);
  $('veil').classList.toggle('up', on);
  $('open').setAttribute('aria-expanded', on);
  if (on) panel();
}

/* ---- What gets covered, looked at for every post while nothing else goes on ---- */
const WHERE = [['post', 'iphone', 'Opened from a link'], ['post', 'iphone-small', 'Opened from a link, on a small iPhone'], ['story', 'iphone', 'As a story'], ['story', 'iphone-small', 'As a story, on a small iPhone'], ['reel', 'iphone', 'As a reel']];
let looking = 0;
async function inspect() {
  const turn = ++looking, box = document.createElement('div'), el = document.createElement('div');
  box.style.cssText = 'position:fixed;left:-9999px;top:0;visibility:hidden;contain:strict;width:1px;height:1px';
  box.append(el);
  document.body.append(box);
  for (const d of L.designs) {
    const out = [];
    for (const [screen, id, at] of WHERE) {
      const kind = kindOf(screen), item = d[kind];
      if (!item || item.files.some((f) => f.film) || (screen === 'reel' && item === d.story)) continue;
      const i = await picture(item.files[0]).catch(() => null);
      if (!i || turn !== looking) continue;
      const b = S.bleed[key(d, kind)], p = light(b && (b.room || b.to) ? bleed(i, b) : i);
      lights.set(key(d, kind), p);
      render(el, { device: device(id), screen, dark: false, framed: false, chrome: true, item: { ...item, files: [{ src: 'data:,', film: false }] }, account: L.account, caption: d.caption || d.name, counts: { ...L.counts, ...d.counts }, ago: L.ago, tiles: [], sticker: d.sticker });
      for (const j of judge(p, covered(el))) if (!out.some((o) => o.screen === screen && o.name === j.name)) out.push({ ...j, screen, on: id, at });
    }
    const p = lights.get(key(d, 'post')), c = p && cropped(p);
    if (c?.side) out.push({ screen: 'grid', on: 'iphone', says: `The profile’s grid cuts into something ${c.side === 'both' ? 'on both sides' : `on the ${c.side}`}.`, at: 'On the profile' });
    if (turn !== looking) break;
    finds.set(d.id, out);
    await new Promise((r) => setTimeout(r, 0));
  }
  box.remove();
  if (turn === looking) { bars(); if (S.marks) { drawn.a.sig = drawn.b.sig = ''; draw(); } if ($('panel').classList.contains('up') || innerWidth >= 900) panel(); }
}

/* ---- Doing things ---- */
function set(patch, again = true) {
  Object.assign(S, patch);
  draw();
  if (again && ($('panel').classList.contains('up') || innerWidth >= 900)) panel();
}
function choose(id) {
  if (!S.b) return set({ a: id });
  const s = S.side === 'both' ? 'b' : S.side, o = s === 'a' ? 'b' : 'a';
  if (S[o] === id) return S.side === 'both' ? null : set({ side: o });                       // the other one of the two: go to it
  set({ [s]: id });
}
const step = (n) => { const i = L.designs.findIndex((d) => d.id === S[side()]), next = L.designs[(i + n + L.designs.length) % L.designs.length]; if (next) set({ [side()]: next.id }); };
const flip = () => S.b && set({ side: S.side === 'a' ? 'b' : 'a' });
function compare() {
  if (S.b) return set({ a: S[side()], b: '', side: 'a' });
  const pair = L.pairs.find((p) => p.a === S.a || p.b === S.a), i = L.designs.findIndex((d) => d.id === S.a);
  set({ b: pair ? (pair.a === S.a ? pair.b : pair.a) : L.designs[(i + 1) % L.designs.length].id, side: innerWidth < 900 ? 'a' : 'both' });
  if (innerWidth < 900) say('Tap the picture to go from one to the other');
}
let bleeding;
function bleedBy(patch) {
  const k = key(now()), b = { room: 0, how: 'edge', x: 50, y: 50, to: '', ...S.bleed[k], ...patch };
  S.bleed = { ...S.bleed, [k]: b };
  draw();
  clearTimeout(bleeding);
  bleeding = setTimeout(inspect, 700);
}
async function save() {
  const d = now(), kind = kindOf(), b = S.bleed[key(d)] ?? {};
  for (const [i, f] of d[kind].files.entries()) {
    const c = bleed(await picture(f), b), a = document.createElement('a'), n = d[kind].files.length > 1 ? `-${i + 1}` : '';
    a.href = URL.createObjectURL(await blob(c));
    a.download = `${d.id}-${kind}${n}${b.room ? `-bleed${b.room}` : ''}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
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
function say(s) { $('toast').textContent = s; $('toast').classList.add('up'); clearTimeout(sayAt); sayAt = setTimeout(() => $('toast').classList.remove('up'), 2400); }
function pick() {
  const id = now().id, on = S.picks.includes(id);
  S.picks = on ? S.picks.filter((p) => p !== id) : [...S.picks, id];
  localStorage.setItem(`unposted:${L.title}`, JSON.stringify({ picks: S.picks }));
  if (L.keeps) fetch('picks', { method: 'POST', body: JSON.stringify({ picks: S.picks }) }).catch(() => {});
  set({});
  say(on ? 'Taken off your picks' : `Picked: ${now().name}`);
}
function whole(on) { full = on; if (on) up(false); drawn.a.sig = drawn.b.sig = ''; draw(); }

const ACT = {
  on: (v) => set({ on: v }), frame: () => set({ frame: !S.frame }), chrome: () => set({ chrome: !S.chrome }), dark: (v) => set({ dark: v === 'dark' }), marks: () => set({ marks: !S.marks }),
  how: (v) => { bleedBy({ how: v }); panel(); }, lean: (v) => { const [x, y] = v.split(':').map(Number); bleedBy({ x, y }); panel(); }, to: (v) => { bleedBy({ to: v }); panel(); }, save,
  find: (v) => { const f = finds.get(now().id)[v]; up(false); set({ screen: f.screen, on: f.on, marks: true, chrome: true }); },
  pair: (v) => { const p = L.pairs[v]; up(false); set({ a: p.a, b: p.b, side: innerWidth < 900 ? 'a' : 'both' }); },
  'copy-link': () => copy(location.href, 'The link is copied'), 'copy-picks': () => copy(`My picks: ${S.picks.map((p) => find(p).name).join(', ')}\n${location.href}`, 'Your picks are copied'),
};
$('inside').addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && b.tagName === 'BUTTON') ACT[b.dataset.act]?.(b.dataset.v); });
$('inside').addEventListener('input', (e) => { if (e.target.dataset.act !== 'room') return; const v = Number(e.target.value); e.target.style.setProperty('--at', `${v * 4}%`); e.target.parentElement.querySelector('output').textContent = `${v} %`; bleedBy({ room: v }); });
$('screens').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) set({ screen: b.dataset.s }); });
$('strip').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) choose(b.dataset.id); });
$('ab').addEventListener('click', (e) => { const b = e.target.closest('[data-side]'); if (b) set({ side: b.dataset.side }); });
$('chip').addEventListener('click', () => { const f = finds.get(now().id); if (f.length === 1) ACT.find(0); else up(true); });
$('star').addEventListener('click', pick);
$('compare').addEventListener('click', compare);
$('open').addEventListener('click', () => up(true));
$('shut').addEventListener('click', () => up(false));
$('veil').addEventListener('click', () => up(false));
$('full').addEventListener('click', () => whole(true));
$('back').addEventListener('click', () => whole(false));

// On the picture itself: a tap goes between the two, a swipe to the next post. Scrolling the feed stays the feed's.
let from = null;
const stage = $('stage');
stage.addEventListener('pointerdown', (e) => { from = e.target.closest('button') ? null : { x: e.clientX, y: e.clientY, t: e.timeStamp, swipe: !!e.target.closest('.swipe'), type: e.pointerType }; });
stage.addEventListener('pointercancel', () => (from = null));
stage.addEventListener('click', () => { if (from && from.moved !== true && S.b && S.side !== 'both') flip(); });
stage.addEventListener('touchend', (e) => {
  if (!from || from.swipe) return;
  const t = e.changedTouches[0], dx = t.clientX - from.x, dy = t.clientY - from.y;
  if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.8 && L.designs.length > 1) { from.moved = true; step(dx < 0 ? 1 : -1); }
}, { passive: true });

addEventListener('keydown', (e) => {
  if (e.target.matches('input') || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase(), screens = SCREENS.filter((s) => has(s.shows));
  if (k === 'arrowright' || k === 'arrowdown') step(1);
  else if (k === 'arrowleft' || k === 'arrowup') step(-1);
  else if (k === ' ' && S.b) flip();
  else if (k === 'c') compare();
  else if (k === 'b' && S.b) set({ side: 'both' });
  else if (k === 'f') ACT.frame();
  else if (k === 'i') ACT.chrome();
  else if (k === 'd') set({ dark: !dark() });
  else if (k === 'm') ACT.marks();
  else if (k === 's') pick();
  else if (k === 'escape') full ? whole(false) : up(false);
  else if (screens[Number(k) - 1]) set({ screen: screens[Number(k) - 1].id });
  else return;
  e.preventDefault();
});
addEventListener('hashchange', () => { S = parse(location.hash); if (!find(S.a)) S.a = L.designs[0]?.id ?? ''; if (S.b && !find(S.b)) S.b = ''; draw(); panel(); });
new ResizeObserver(() => { if (full || S.on === 'own') draw(); else fit(); }).observe(stage);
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

try { new EventSource('live').onmessage = () => load(); } catch { /* a copy without its server: nothing changes under it */ }
import('./flick.js').catch(() => {});
load().catch((e) => say(e.message));
Object.assign(window, { unposted: { get state() { return S; }, get list() { return L; }, get finds() { return finds; }, set, whole } });
