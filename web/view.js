// One view: a device (or only its screen) with a post, a story or a reel in Instagram's screens. The page has one or two of these.

import { draw, safe } from './instagram.js';
import { body, outside } from './devices.js';

/** What stands in the picture's place: a picture, several to swipe through, or a film. */
export function media(item, alt = '') {
  if (!item) return { html: '<span class="media none">No picture for this one</span>', ratio: '4 / 5' };
  const ratio = `${item.w} / ${item.h}`, one = (f) =>
    f.film ? `<flick-video class="media" src="${safe(f.src)}" fill loop muted autoplay></flick-video>` : `<img class="media" src="${safe(f.src)}" alt="${safe(alt)}" draggable="false">`;
  if (item.files.length < 2) return { html: one(item.files[0]), ratio };
  return {
    html: `<div class="swipe">${item.files.map(one).join('')}</div>`, ratio,
    badge: `<span class="badge" data-over="the count of pictures">1/${item.files.length}</span>`,
    dots: `<div class="dots">${item.files.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>`,
  };
}

/**
 * Draws a view into `el`.
 * o: { device, screen, dark, framed, chrome, item, tiles, account, caption, counts, ago, sticker, time }
 * item: { w, h, files: [{ src, film }] } the picture as it is to be shown, bleed and all.
 */
export function render(el, o) {
  const d = o.device, out = outside(d, o.framed);
  const phone = d.kind === 'phone', short = !!d.short, tall916 = (d.w - (d.wide ? 0 : d.strip || 0)) * (16 / 9);
  const storyTop = d.kind !== 'phone' ? 0 : short || d.strip ? 0 : d.top + Math.max(0, Math.min(6, d.h - d.top - tall916 - 96.4));
  const foot = short ? 64 : d.android ? 88 : 83;
  const m = media(o.item, o.caption.split('\n')[0]);
  const dark = o.dark || o.screen === 'story' || (o.screen !== 'home' && o.screen !== 'grid' && d.kind !== 'desktop');
  const html = draw(o.screen, {
    kind: d.kind, w: d.w, h: d.h, top: d.top, strip: d.strip, wide: d.wide, android: d.android, dark, media: m, time: o.time ?? '9:41',
    account: o.account, caption: o.caption, counts: o.counts, ago: o.ago, sticker: o.sticker, parts: o.parts ?? 1,
    tiles: (o.tiles ?? []).map((t) => ({ ours: t.ours, html: `<img class="media" src="${safe(t.src)}" alt="" draggable="false">${t.many ? '' : ''}` })),
  });
  el.className = `device ${o.framed ? 'framed' : 'plain'} ${o.dark ? 'dark' : 'light'} ${d.cut === 'browser' ? 'browser' : ''} ${d.layout ?? ''} ${short ? 'short' : ''} ${d.android ? 'android-ui' : ''} ${o.chrome ? '' : 'bare'}`;
  el.style.cssText = `width:${out.w}px;height:${out.h}px;`;
  el.innerHTML = `<div class="screen" style="left:${out.x}px;top:${out.y}px;width:${d.w}px;height:${d.h}px;--corner:${o.framed || phone ? (o.framed ? d.corner : Math.min(d.corner, 44)) : 0}px;--foot:${foot}px;--story-top:${storyTop}px;--status-side:${d.w > 380 && phone ? 34 : 14}px;--status-dip:${d.cut === 'island' ? 3 : 0}px">${html}</div>${o.framed ? `<div class="around" style="position:absolute;left:${out.x}px;top:${out.y}px;width:${d.w}px;height:${d.h}px;pointer-events:none">${body(d)}</div>` : ''}`;
  const ig = el.querySelector('.ig');
  ig.classList.toggle('dark', !!o.dark);
  if (d.cut === 'button' && o.framed) el.querySelector('.around').style.zIndex = -1;
  // On a tablet the buttons stand beside the picture, wherever its edge is.
  if (o.screen === 'post' || o.screen === 'reel') {
    const pic = el.querySelector('.stage .pic');
    if (d.kind === 'tablet' && pic) ig.style.setProperty('--half', `${pic.offsetWidth / 2}px`);
  }
  for (const s of el.querySelectorAll('.swipe')) {
    const at = () => {
      const i = Math.round(s.scrollLeft / s.clientWidth), n = s.children.length;
      const b = s.parentElement.querySelector('.badge'), dots = s.closest('.card')?.querySelectorAll('.dots i');
      if (b) b.textContent = `${i + 1}/${n}`;
      dots?.forEach((e, k) => e.classList.toggle('on', k === i));
    };
    s.addEventListener('scroll', at, { passive: true });
  }
  return { out, scroller: el.querySelector('.scroll') };
}

/** Puts the feed where the post has just come into view: the first of the top, the stories and the post's own head that leaves all of it to be seen. */
export function arrive(el, d) {
  const s = el.querySelector('.home .scroll'), card = el.querySelector('.card.ours');
  if (!s || !card || d.kind === 'desktop') return;
  const y = (e) => { let n = 0; for (; e && e !== s; e = e.offsetParent) n += e.offsetTop; return n; };
  const top = d.strip ? 0 : d.top, foot = d.strip || d.kind === 'tablet' ? 0 : d.short ? 50 : d.android ? 72 : 84, acts = card.querySelector('.acts'), end = y(acts) + acts.offsetHeight;
  const tray = el.querySelector('.home .tray');
  s.scrollTop = [0, tray ? y(tray) - top : 0, y(card) - top].find((at) => end - at <= d.h - foot) ?? y(card) - top;
}

/**
 * What of Instagram's stands over the picture, read off the page itself: [{ name, x, y, w, h }] in shares of the picture.
 */
export function covered(el) {
  const pic = el.querySelector('.card.ours .pic, .stage .pic, .story .pic, .box .pic');
  if (!pic) return [];
  const p = pic.getBoundingClientRect(), found = [];
  for (const e of el.querySelectorAll('[data-over]')) {
    const r = around(e);
    const x0 = Math.max(p.left, r.left), x1 = Math.min(p.right, r.right), y0 = Math.max(p.top, r.top), y1 = Math.min(p.bottom, r.bottom);
    if (x1 - x0 < 1 || y1 - y0 < 1) continue;
    found.push({ name: e.dataset.over, x: (x0 - p.left) / p.width, y: (y0 - p.top) / p.height, w: (x1 - x0) / p.width, h: (y1 - y0) / p.height });
  }
  return found;
}

// What is drawn of a button, without the empty room it keeps around itself.
function around(e) {
  const all = [...e.querySelectorAll('svg, em, b, img, i, span')].map((x) => x.getBoundingClientRect()).filter((r) => r.width);
  if (!all.length) return e.getBoundingClientRect();
  const left = Math.min(...all.map((r) => r.left)), top = Math.min(...all.map((r) => r.top)), right = Math.max(...all.map((r) => r.right)), bottom = Math.max(...all.map((r) => r.bottom));
  return { left, top, right, bottom };
}
