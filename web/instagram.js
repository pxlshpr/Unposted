// Instagram's screens, drawn by us: what stands around a post, a story or a reel, and over it.
//
// Every length is in points (CSS pixels at the device's own size), measured from Instagram's own pictures in the App Store
// (version 460, 22 December 2026), its pictures of the iPhone Duo, and a screenshot of an opened post. docs/SCREENS.md says
// which number comes from where, and what is a guess. No logo, icon or picture of theirs is in here.

import { icon } from './icons.js';

export const SCREENS = [
  { id: 'home', name: 'Feed', shows: 'post', says: 'In the home feed' },
  { id: 'post', name: 'Opened', shows: 'post', says: 'Opened from a link, a message or the grid' },
  { id: 'story', name: 'Story', shows: 'story', says: 'As a story' },
  { id: 'grid', name: 'Grid', shows: 'post', says: 'On the profile, cut to 3 by 4' },
  { id: 'reel', name: 'Reel', shows: 'reel', says: 'As a reel' },
];

export const safe = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** 1234 as "1,234", 12345 as "12.3K", the way the counts are written. */
export function short(n) {
  if (n == null || n === '') return '';
  if (typeof n === 'string') return safe(n);
  if (n < 10000) return n.toLocaleString('en-US');
  const [d, u] = n < 1e6 ? [1e3, 'K'] : [1e6, 'M'];
  return `${(Math.floor((n / d) * 10) / 10).toString()}${u}`;
}

// The words of a caption: #tags and @names stand out, lines stay lines.
const words = (s) => safe(s).replace(/(^|\s)([#@][\p{L}\p{N}_.]+)/gu, '$1<b class="hash">$2</b>').replace(/\n/g, '<br>');

// In the feed a caption is cut after its first lines, with a word to read on.
const brief = (s) => { const [first, ...rest] = s.trim().split(/\n+/); return `${words(first)}${rest.length ? ' <span class="more">… more</span>' : ''}`; };

// People and pictures around the post: made up, soft and out of focus, so nothing takes the eye from the post.
const SOFT = [
  ['#f7b267', '#f25c54', '#5a2a4d'], ['#8ecae6', '#3a7ca5', '#16425b'], ['#b5c99a', '#6a994e', '#31572c'],
  ['#e0b1cb', '#9f86c0', '#231942'], ['#ffd6a5', '#d08c60', '#6f4e37'], ['#a8dadc', '#457b9d', '#1d3557'],
  ['#f2cc8f', '#81b29a', '#3d405b'], ['#cdb4db', '#ffafcc', '#a2466b'], ['#dda15e', '#606c38', '#283618'],
];
const soft = (i) => {
  const [a, b, c] = SOFT[i % SOFT.length], x = 20 + ((i * 37) % 60), y = 15 + ((i * 53) % 50);
  return `background:radial-gradient(60% 45% at ${x}% ${y}%,${a},transparent 70%),radial-gradient(70% 60% at ${100 - x}% ${95 - y / 2}%,${c},transparent 75%),linear-gradient(${130 + i * 40}deg,${b},${c})`;
};
const NAMES = ['maya.k', 'jonas_b', 'the.corner.cafe', 'lena.sails', 'omar.draws', 'studio.nine', 'ines_m', 'bread.and.co', 'kofi.a'];

const face = (who, size, cls = '') =>
  who.picture
    ? `<span class="face ${cls}" style="--s:${size}px"><img src="${safe(who.picture)}" alt=""></span>`
    : `<span class="face ${cls}" style="--s:${size}px"><i class="letter">${safe((who.title || who.name || '?')[0].toUpperCase())}</i></span>`;
const blurFace = (i, size, cls = '') => `<span class="face ${cls}" style="--s:${size}px"><i style="${soft(i)}"></i></span>`;

/* ---- The bar at the top of the phone ---- */
export function status(c, over = false) {
  if (c.kind === 'desktop' || c.strip || !c.top) return '';
  return `<div class="status ${over ? 'over' : ''} ${c.android ? 'android' : ''}" style="height:${c.top}px"><b>${c.time}</b><span>${icon('signal', 19)}${icon('wifi', 18)}${icon('battery', 27)}</span></div>`;
}

const TABS = ['home', 'reels', 'send', 'search', 'person'];
const tabs = (c, on) =>
  `<nav class="tabs" data-over="the tab bar">${TABS.map((t) => `<span class="${t === on ? 'on' : ''}">${icon(t === on && (t === 'home' || t === 'reels') ? t + 'Full' : t, 25)}</span>`).join('')}</nav>`;

/* ---- The Duo's strip down the right side: the clock, and the app's bars under it ---- */
const strip = (c, on, more = ['plus', 'heart']) =>
  !c.strip ? '' : `<aside class="strip" style="width:${c.strip}px"><b>${c.time}</b><span class="round">${icon('wifi', 20)}</span>
  ${more.length ? `<span class="pill">${more.map((m) => icon(m, 25)).join('')}</span>` : ''}
  <span class="pill low">${TABS.map((t) => `<i class="${t === on ? 'on' : ''}">${icon(t === on && (t === 'home' || t === 'reels') ? t + 'Full' : t, 25)}</i>`).join('')}</span></aside>`;

/* ---- A post in the feed ---- */
const count = (n) => (n ? `<em>${short(n)}</em>` : '');
const actions = (n) =>
  `<div class="acts"><span>${icon('heart', 25)}${count(n.likes)}</span><span>${icon('comment', 25)}${count(n.comments)}</span><span>${icon('repost', 25)}${count(n.reposts)}</span><span>${icon('send', 25)}${count(n.sends)}</span><span class="end">${icon('save', 25)}</span></div>`;

function card(c) {
  const a = c.account;
  return `<article class="card ours"><div class="head">${face(a, 32, 'ring')}<div class="who"><b>${safe(a.name)}</b>${a.place ? `<span>${safe(a.place)}</span>` : ''}</div>${a.followed ? '' : '<span class="btn">Follow</span>'}${icon('more', 24)}</div>
  <div class="pic" style="aspect-ratio:${c.media.ratio}">${c.media.html}${c.media.badge ?? ''}</div>
  ${c.media.dots ?? ''}${actions(c.counts)}
  <p class="cap"><b>${safe(a.name)}</b> ${brief(c.caption)}</p><p class="ago">${safe(c.ago)}</p></article>`;
}

function other(c, i, ratio = '4 / 5') {
  return `<article class="card"><div class="head">${blurFace(i, 32, 'ring')}<div class="who"><b>${NAMES[i % NAMES.length]}</b></div>${icon('more', 24)}</div>
  <div class="pic" style="aspect-ratio:${ratio};${soft(i)}"></div>${actions({ likes: 412 + i * 97, comments: 18 + i * 3, sends: 6 + i })}
  <p class="cap"><b>${NAMES[i % NAMES.length]}</b> …</p><p class="ago">3 hours ago</p></article>`;
}

const tray = (c, n) =>
  `<div class="tray"><span class="bubble you"><span class="face" style="--s:78px"><i style="${soft(5)}"></i></span><i class="add">${icon('plus', 12)}</i><small>Your story</small></span>${Array.from({ length: n }, (_, i) => (i === 0 ? `<span class="bubble">${face(c.account, 78, 'ring')}<small>${safe(c.account.name)}</small></span>` : `<span class="bubble">${blurFace(i, 78, 'ring')}<small>${NAMES[i]}</small></span>`)).join('')}</div>`;

export function home(c) {
  const bubbles = Math.ceil(c.w / 104) + 2;
  const feed = `<div class="feed">${card(c)}${other(c, 1)}${other(c, 2, '1 / 1')}</div>`;
  if (c.kind === 'desktop')
    return `<div class="ig home desktop">${rail(c, 'home')}<div class="scroll"><main>${tray(c, 6)}${feed}</main></div>${aside(c)}</div>`;
  if (c.kind === 'tablet')
    return `<div class="ig home tablet">${status(c)}${rail(c, 'home')}<div class="scroll"><header class="bar"><strong class="word">Instagram</strong></header>${tray(c, 6)}${feed}</div></div>`;
  return `<div class="ig home ${c.strip ? 'duo' : ''}">${status(c)}<div class="scroll" style="padding-top:${c.top}px;margin-right:${c.wide ? 0 : c.strip || 0}px">
  <header class="bar">${c.strip ? '' : icon('plus', 25)}<strong class="word">Instagram</strong>${c.strip ? '' : icon('heart', 26)}</header>${tray(c, bubbles)}${feed}</div>${c.strip ? strip(c, 'home') : tabs(c, 'home')}</div>`;
}

/* ---- A post or a reel opened: the whole screen, buttons down the right ---- */
const column = (c, kind) => {
  const n = c.counts, one = (i, name, k) => `<span data-over="${name}">${icon(i, 27)}${k ? `<em>${short(k)}</em>` : ''}</span>`;
  return `<div class="col">${one('heart', 'the heart', n.likes)}${one('comment', 'the comment button', n.comments)}${one('repost', 'the repost button', n.reposts)}${one('send', 'the send button', n.sends)}${one('save', 'the save button', 0)}${one('more', 'the two lines for more', 0)}</div>`;
};
const info = (c) => {
  const a = c.account;
  return `<div class="info"><div class="who2" data-over="the name">${face(a, 36)}<b>${safe(a.name)}</b>${a.followed ? '' : '<span class="follow">Follow</span>'}</div>
  <p class="line" data-over="the caption">${words(c.caption.split('\n')[0])}</p>
  <p class="by" data-over="who follows you">${blurFace(4, 18)}<span>Followed by <b>${NAMES[0]}</b></span></p></div>`;
};
const field = (c, says = 'Add comment…') => `<div class="say"><span>${says}</span></div>`;

export function opened(c, kind = 'post') {
  const ratio = c.media.ratio;
  if (c.kind === 'desktop')
    return `<div class="ig opened desktop">${rail(c, 'home')}<div class="page"><div class="box"><div class="pic" style="aspect-ratio:${ratio}">${c.media.html}${c.media.badge ?? ''}</div>
    <div class="talk"><div class="head">${face(c.account, 32)}<div class="who"><b>${safe(c.account.name)}</b>${c.account.place ? `<span>${safe(c.account.place)}</span>` : ''}</div>${c.account.followed ? '' : '<b class="text">Follow</b>'}${icon('dots', 24)}</div>
    <div class="said"><p>${face(c.account, 32)}<span><b>${safe(c.account.name)}</b> ${words(c.caption)}</span></p></div>${actions(c.counts)}<p class="ago">${safe(c.ago)}</p>${field(c, 'Add a comment…')}</div></div></div></div>`;
  const sheet = `<div class="stage"><div class="pic" style="aspect-ratio:${ratio}">${c.media.html}</div></div>`;
  if (c.kind === 'tablet')
    return `<div class="ig opened tablet ${kind}">${status(c, true)}${rail(c, kind === 'reel' ? 'reels' : 'home')}${sheet}<div class="beside">${column(c, kind)}</div>${info(c)}</div>`;
  if (c.wide)
    return `<div class="ig opened wide ${kind}">${sheet}<div class="left">${info(c)}${actions(c.counts)}</div>${strip(c, 'reels', ['back', 'search'])}</div>`;
  return `<div class="ig opened ${kind} ${c.strip ? 'duo' : ''}">${sheet}<div class="shade"></div>${status(c, true)}
  ${c.strip ? '' : `<div class="nav" style="top:${c.top}px"><span data-over="the way back">${icon('back', 26)}</span><span data-over="search">${icon('search', 26)}</span></div>`}
  ${c.strip ? `${info(c)}${actions(c.counts)}${strip(c, 'reels', ['back', 'search'])}` : `${column(c, kind)}${info(c)}<div class="foot">${field(c)}</div>`}</div>`;
}

/* ---- A story ---- */
export function story(c) {
  const a = c.account;
  const over = `<div class="over"><div class="bars"><i class="now"></i>${c.parts > 1 ? '<i></i>'.repeat(c.parts - 1) : ''}</div>
  <div class="who3" data-over="the name">${face(a, 32)}<b>${safe(a.name)}</b><span>${safe(c.ago.replace(/ (hour|minute|day)s? ago/, (_, u) => u[0]))}</span></div>
  <div class="tools" data-over="more and close">${icon('dots', 24)}${icon('close', 22)}</div></div>`;
  const reply = `<div class="reply" data-over="the message field"><span>${c.kind === 'desktop' || c.kind === 'tablet' ? `Reply to ${safe(a.name)}…` : 'Send message'}</span>${icon('heart', 27)}${icon('send', 27)}</div>`;
  const pic = `<div class="pic" style="aspect-ratio:9 / 16">${c.media.html}${c.sticker?.text ? `<span class="sticker" data-over="the link sticker" style="left:${c.sticker.x * 100}%;top:${c.sticker.y * 100}%">${icon('link', 15)}${safe(c.sticker.text)}</span>` : ''}${over}</div>`;
  const beside = (i, cls) => `<div class="next ${cls}" style="${soft(i)}">${blurFace(i, 56, 'ring')}<b>${NAMES[i]}</b></div>`;
  if (c.kind === 'desktop') return `<div class="ig story desktop"><strong class="word">Instagram</strong>${icon('close', 30, 'shut')}<div class="row">${beside(3, 'l')}<div class="mid">${pic}${reply}</div>${beside(6, 'r')}</div></div>`;
  if (c.kind === 'tablet') return `<div class="ig story tablet">${status(c, true)}<div class="row">${beside(3, 'l')}<div class="mid">${pic}${reply}</div>${beside(6, 'r')}</div></div>`;
  if (c.wide) return `<div class="ig story wide">${pic}<div class="left"></div>${reply}${strip(c, 'home', ['close'])}</div>`;
  return `<div class="ig story ${c.strip ? 'duo' : ''}">${status(c, true)}${pic}${reply}${strip(c, 'home', ['close'])}</div>`;
}

/* ---- The profile, where the grid cuts every picture to 3 by 4 ---- */
export function grid(c) {
  const a = c.account;
  const tiles = c.tiles.map((t) => `<span class="tile ${t.ours ? 'ours' : ''}">${t.html}</span>`).join('') + Array.from({ length: 14 }, (_, i) => `<span class="tile" style="${soft(i + 1)}"></span>`).join('');
  const head = `<div class="prof"><div class="row">${face(a, 86, 'ring')}<div class="nums"><b class="full">${safe(a.title || a.name)}</b><div><span><b>${short(a.posts ?? 24)}</b>posts</span><span><b>${short(a.followers ?? 1204)}</b>followers</span><span><b>${short(a.following ?? 310)}</b>following</span></div></div></div>
  ${a.bio ? `<p class="bio">${words(a.bio)}</p>` : ''}${a.link ? `<p class="lnk">${icon('link', 14)}<b>${safe(a.link)}</b></p>` : ''}
  <div class="btns"><span class="btn blue">Follow</span><span class="btn">Message</span><span class="btn">Contact</span></div></div>
  <div class="kinds"><span class="on">${icon('grid', 24)}</span><span>${icon('reels', 24)}</span><span>${icon('repost', 24)}</span><span>${icon('tagged', 24)}</span></div>`;
  if (c.kind === 'desktop') return `<div class="ig grid desktop">${rail(c, 'person')}<div class="scroll"><main>${head}<div class="tiles">${tiles}</div></main></div></div>`;
  if (c.kind === 'tablet') return `<div class="ig grid tablet">${status(c)}${rail(c, 'person')}<div class="scroll"><main>${head}<div class="tiles">${tiles}</div></main></div></div>`;
  return `<div class="ig grid ${c.strip ? 'duo' : ''}">${status(c)}<div class="scroll" style="padding-top:${c.top}px;margin-right:${c.strip || 0}px"><header class="bar">${icon('back', 24)}<strong>${safe(a.name)}</strong>${icon('more', 24)}</header>${head}<div class="tiles">${tiles}</div></div>${c.strip ? strip(c, 'search', ['back', 'more']) : tabs(c, 'search')}</div>`;
}

/* ---- Large screens: the rail down the left, and who to follow on the right ---- */
function rail(c, on) {
  const list = ['home', 'reels', 'send', 'search', 'heart', 'plus', 'person'];
  return `<nav class="rail">${c.kind === 'desktop' ? '<strong class="word">I</strong>' : ''}<div>${list.map((t) => `<span class="${t === on ? 'on' : ''}">${icon(t === on && (t === 'home' || t === 'reels') ? t + 'Full' : t, 25)}</span>`).join('')}</div></nav>`;
}
const aside = (c) =>
  `<aside class="aside"><div>${blurFace(5, 44)}<span><b>you</b><small>Your name</small></span></div><h6>Suggested for you</h6>${[1, 2, 4, 6].map((i) => `<div>${blurFace(i, 44)}<span><b>${NAMES[i]}</b><small>Suggested for you</small></span><em>Follow</em></div>`).join('')}</aside>`;

export function draw(screen, c) {
  if (screen === 'home') return home(c);
  if (screen === 'grid') return grid(c);
  if (screen === 'story') return story(c);
  return opened(c, screen);
}
