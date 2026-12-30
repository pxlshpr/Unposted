// Movement. All of it goes by one clock, GSAP's (gsap.com). When that isn't there, or somebody has asked their device for less movement,
// every change is a plain one: nothing on the page needs it to work.

const less = matchMedia('(prefers-reduced-motion: reduce)');

/** Whether things move at the moment. */
export const moves = () => !!window.gsap && !less.matches && document.visibilityState === 'visible' && !once;
let once = false;
/** Whatever this changes is there at once, all of it: for somebody who goes back and forth between two and wants to see nothing but what differs. */
export function atOnce(go) { once = true; try { return go(); } finally { once = false; } }

/** Something in so many seconds, by the same clock when there is one. Returns what calls it off. */
export function later(seconds, go) {
  if (window.gsap && seconds) { const c = gsap.delayedCall(seconds, go); return () => c.kill(); }
  const t = setTimeout(go, seconds * 1000);
  return () => clearTimeout(t);
}

/* ---- A spring: it is sent somewhere, goes there from wherever it is and however fast it is going, and can be sent elsewhere at any time ---- */
const SWING = 0.86, PACE = 15;                                                         // how little it swings past its end, and how quick it is
export const LAST = 7 / (SWING * PACE);                                                // seconds until there is nothing left of it to see

// Where a spring is after t seconds, and how fast it goes, when it began d away from its end at the speed v.
function swing(d, v, t) {
  const a = SWING * PACE, w = PACE * Math.sqrt(1 - SWING * SWING), b = (v + a * d) / w, e = Math.exp(-a * t), c = Math.cos(w * t), s = Math.sin(w * t);
  return [e * (d * c + b * s), e * ((b * w - a * d) * c - (d * w + a * b) * s)];
}

/** The same movement as an ease, so that what GSAP moves by itself keeps step with a spring. */
export const settle = (p) => (p >= 1 ? 1 : 1 - swing(1, 0, p * LAST)[0]);

/** A set of numbers on one spring. `draw` gets them each time they have changed. */
export class Spring {
  at = {}; speed = {}; t = LAST;
  constructor(draw) { this.draw = draw; }

  /** There at once. */
  set(to) {
    this.tween?.kill();
    this.t = LAST;
    this.speed = {};
    this.to = Object.assign(this.at, to);
    this.draw(this.at);
  }

  /** There by itself. What hasn't been anywhere yet begins at its end. */
  go(to, done) {
    this.read();
    for (const k in to) this.at[k] ??= to[k];
    this.from = { ...this.at };
    this.fast = { ...this.speed };
    this.to = { ...this.at, ...this.to, ...to };
    this.t = 0;
    this.tween?.kill();
    this.tween = gsap.to(this, { t: LAST, duration: LAST, ease: 'none', onUpdate: () => { this.read(); this.draw(this.at); }, onComplete: () => { this.set(this.to); done?.(); } });
    this.draw(this.at);
  }

  get going() { return !!this.tween?.isActive() || (this.t < LAST && !!this.from); }

  /** What it stands on has moved, it hasn't: the same place in other numbers. */
  shift(by) {
    this.read();
    for (const k in by) { if (!(k in this.at)) continue; this.at[k] += by[k]; if (this.from) this.from[k] += by[k]; if (this.to && this.to !== this.at) this.to[k] += by[k]; }
  }

  read() {
    if (!this.from || this.t >= LAST) return;
    for (const k in this.from) {
      const d = this.from[k] - this.to[k], v = this.fast[k] ?? 0;
      if (!d && !v) { this.at[k] = this.to[k]; this.speed[k] = 0; continue; }
      const [x, s] = swing(d, v, this.t);
      this.at[k] = this.to[k] + x;
      this.speed[k] = s;
    }
  }
}

/* ---- What is chosen in a row of buttons: one mark that goes from the last one to the next ---- */
const marks = new Map();

/**
 * `box` holds buttons, one with .on (or `which`). A mark of the class `cls` lies with it, coming from where it lay the last time, also when the row has been
 * written anew. `more`: { html, draw(el, at, speed) }, for a mark that is more than a shape. Returns { el, spring }, or null when there is nothing to mark.
 */
export function glide(box, cls, name = box.id, which = '.on', more = {}) {
  const on = box.querySelector(which);
  let m = marks.get(name);
  if (!m) {
    const el = document.createElement('i');
    el.dataset.keep = 1;
    el.innerHTML = more.html ?? '';
    m = { el, spring: new Spring((a) => { el.style.cssText = `transform:translate3d(${a.x}px,${a.y}px,0);width:${a.w}px;height:${a.h}px`; more.draw?.(el, a, m.spring.speed); }) };
    marks.set(name, m);
  }
  Object.assign(m, { box, which });
  if (!on || !on.offsetWidth) { m.el.remove(); m.spring.at = {}; return null; }
  const to = lies(on), there = m.el.isConnected || 'x' in m.spring.at;
  m.el.className = cls;
  if (m.el.parentElement !== box) box.prepend(m.el);
  if (there && moves()) { if (['x', 'y', 'w', 'h'].some((k) => to[k] !== m.spring.to?.[k])) m.spring.go(to); else m.spring.draw(m.spring.at); }
  else m.spring.set(to);
  return m;
}
const lies = (e) => ({ x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight });

/** The rows have another width: every mark is where its button is now, at once. */
export function again() {
  const to = [...marks.values()].filter((m) => m.el.isConnected).map((m) => [m, m.box.querySelector(m.which)]).filter(([, on]) => on?.offsetWidth).map(([m, on]) => [m, lies(on)]);
  for (const [m, at] of to) if (['x', 'y', 'w', 'h'].some((k) => at[k] !== m.spring.to?.[k])) m.spring.set(at);
}
