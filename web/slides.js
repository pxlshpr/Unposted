// Several pictures in one post: which of them is seen, Instagram's dots under them, and all of them at once, as one long strip or small on a sheet.
//
// What moves them is the browser's own scrolling. A thumb's swipe is never taken over: the page only looks where it is, and goes along with what follows
// from that. Moved by us is only what no thumb does: the keys, the arrows, a mouse that pulls, and a second post that keeps step with the first.
//
// s is always the element they lie in. It knows how many there are (s.many), and on a sheet, where nothing is scrolled, which one is meant (s.meant).

import { icon } from './art.js';
import { moves, Spring } from './move.js';

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/* ---- Where it stands ---- */

/** How far it can be moved, and how far it is from one to the next, in the screen's points. */
export const far = (s) => s.scrollWidth - s.clientWidth;
export const step = (s) => far(s) / Math.max(1, s.many - 1) || 1;
/** How far it has been moved: 2.5 is half way from the third to the fourth. */
export const along = (s) => s.meant ?? s.scrollLeft / step(s);
/** The one that is seen, from 0. */
export const index = (s) => clamp(Math.round(along(s)), 0, s.many - 1);
/** What a view shows, when that is something to swipe through. */
export const several = (e) => (e?.many > 1 ? e : null);

/* ---- Moved by us. While that lasts the browser doesn't snap to the next one by itself: it would do so at every step ---- */

/** Puts it x points along. Beyond its ends there is nothing: there it is pushed aside itself. */
export function put(s, x) {
  const to = clamp(x, 0, far(s));
  s.scrollLeft = to;
  s.style.translate = Math.abs(x - to) > 0.3 ? `${to - x}px` : '';
}
const loose = (s, on) => s.classList.toggle('led', on);

/** It is held by something other than a thumb: a mouse, or the other one of two. */
export function hold(s) { s.spring?.tween?.kill(); s.goes = null; loose(s, true); }
/** And let go again: from here on it is the browser's. */
export function free(s) { s.spring?.tween?.kill(); s.goes = null; s.style.translate = ''; loose(s, false); }

/** A thumb takes it while it is still on its way: then it is where it was going. */
export function stop(s) { if (s.goes != null) { put(s, s.to); free(s); } }

/**
 * Chrome lets a very hard flick run past the one it should stop at (measured: `scroll-snap-stop` holds for one of 3000 points a second, and no more for one of
 * 6000). There only the two beside it are places to stop, from when a finger is on it until it rests. Safari keeps to it by itself, and isn't touched.
 */
export function rein(s, on) {
  if (!navigator.userAgentData || s.form || (!on && !s.reined)) return;
  const x = along(s), i = s.reined && x !== s.reined.x ? (x > s.reined.x ? Math.ceil(x - 0.05) : Math.floor(x + 0.05)) : Math.round(x);      // still on its way: from where it is going
  s.reined = on && { x };
  for (let k = 0; k < s.many; k++) s.children[k].style.scrollSnapAlign = on && Math.abs(k - i) > 1 ? 'none' : '';
}
/** Sends it x points along by itself, from where it is and at so many points a second. s.goes: the one it is on its way to. */
export function send(s, x, { speed = 0, plain = false } = {}) {
  const spring = (s.spring ??= new Spring((a) => put(s, a.x)));
  if (s.goes == null) spring.set({ x: s.scrollLeft - (parseFloat(s.style.translate) || 0) });
  hold(s);
  s.to = x;
  s.goes = clamp(Math.round(x / step(s)), 0, s.many - 1);
  if (plain || !moves()) { put(s, x); return free(s); }
  if (speed) spring.speed = { x: speed };
  spring.go({ x }, () => free(s));
}
/** To the one numbered i. */
export function turn(s, i, how) {
  if (s.meant != null) { s.meant = i; return; }
  if (s.goes === i || (s.goes == null && Math.abs(s.scrollLeft - i * step(s)) < 1)) return;
  send(s, i * step(s), how);
}

/* ---- Instagram's dots ---- */

/**
 * Up to five are all as large. Of more there are three large ones, and two on either side that get smaller; the rest isn't seen. from: the first of the
 * three, as it was. → { from, sizes: how large each is, 0 to 1, mid: the middle of those that are seen, counted in dots }
 */
export function dots(n, i, from = 0) {
  if (n <= 5) return { from: 0, sizes: Array(n).fill(1), mid: (n - 1) / 2 };
  const f = clamp(clamp(from, i - 2, i), 0, n - 3), sizes = Array.from({ length: n }, (_, k) => [1, 0.66, 0.33][Math.max(f - k, k - f - 2, 0)] ?? 0);
  return { from: f, sizes, mid: (Math.max(0, f - 2) + Math.min(n - 1, f + 4)) / 2 };
}

/* ---- All of them at once ---- */

/** Under each stands its number, so many points high; and on a sheet there is so much room between two. */
export const UNDER = 30, GAP = 8;

/** As a strip in a room of w by h: as wide as that, and no taller than leaves more than one and a half of them to be seen. ratio: of one of them. */
export function strip({ w, h }, ratio) {
  const wide = Math.floor(Math.max(40, Math.min((h - UNDER) * ratio, w / 1.75))), tall = wide / ratio;         // whole points, or a line of nothing would show between two
  return { kind: 'strip', w, h: Math.ceil(tall) + UNDER, wide, tall };
}

/** As a sheet: with so many beside each other as leave them largest. */
export function sheet(n, { w, h }, ratio) {
  let best = null;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols), wide = Math.min((w - (cols - 1) * GAP) / cols, ((h - (rows - 1) * GAP) / rows - UNDER) * ratio);
    if (!best || wide > best.wide + 0.5) best = { cols, rows, wide };
  }
  const { cols, rows } = best, wide = Math.max(20, Math.floor(best.wide)), tall = wide / ratio;
  return { kind: 'sheet', w: cols * wide + (cols - 1) * GAP, h: Math.ceil(rows * (tall + UNDER) + (rows - 1) * GAP), wide, tall, cols };
}

/** Where the one numbered i lies in a form: { x, y, w, h }, from where all of it begins. */
export const box = (f, i) => ({ x: f.kind === 'strip' ? (f.w - f.wide) / 2 + i * f.wide : (i % f.cols) * (f.wide + GAP), y: f.kind === 'strip' ? 0 : Math.floor(i / f.cols) * (f.tall + UNDER + GAP), w: f.wide, h: f.tall });

/** Lays them out: as a strip, as a sheet, or (null) one after the other, each as large as its place. Under each its number, with a star to pick it by; and a line for every cut. */
export function lay(s, form) {
  const { many: n } = s;
  s.form = form;
  s.meant = form?.kind === 'sheet' ? s.meant ?? 0 : null;
  for (const k of ['strip', 'sheet']) s.classList.toggle(`as-${k}`, form?.kind === k);
  if (form && s.children.length === n) s.insertAdjacentHTML('beforeend', `${Array.from({ length: n }, (_, i) => `<button class="nth" data-nth="${i + 1}" aria-label="Pick slide ${i + 1}">${i + 1}${icon('star', 1)}${icon('starred', 1)}</button>`).join('')}${'<i class="seam"></i>'.repeat(n - 1)}<i class="end"></i>`);
  for (let i = 0; i < n; i++) {
    const b = form && box(form, i), at = b && `position:absolute;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:`;
    s.children[i].style.cssText = b ? `${at}${b.h}px` : '';
    if (!s.children[n + i]) continue;
    s.children[n + i].style.cssText = b ? `${at.replace(`top:${b.y}`, `top:${b.y + b.h}`)}${UNDER}px` : '';
    if (i) s.children[n * 2 + i - 1].style.cssText = b ? `left:${b.x}px;top:${b.y}px;height:${b.h}px` : '';
  }
  if (form) s.lastElementChild.style.left = `${form.w - form.wide + n * form.wide - 1}px`;                       // so much of it there is, whatever a browser makes of the room at an end
}

/** What is seen of a strip or a sheet, drawn w by h dots large. */
export function drawn(s, w, h) {
  const c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) }), g = c.getContext('2d'), r = s.getBoundingClientRect(), k = c.width / (r.width || 1);
  g.imageSmoothingQuality = 'high';
  for (let i = 0; i < s.many; i++) {
    const e = s.children[i], b = e.getBoundingClientRect();
    if (b.right <= r.left || b.left >= r.right || !(e.tagName === 'CANVAS' ? e.width > 1 : e.complete && e.naturalWidth)) continue;
    g.drawImage(e, (b.left - r.left) * k, (b.top - r.top) * k, b.width * k, b.height * k);
  }
  return c;
}
