// What a hand does on the stage, and one finger is enough for all of it. A tap is for whoever asks. Pushed aside, the next one comes in as far as it is
// pushed. Two taps bring what they touched closer, or all of it back; then a finger moves it about, and it runs on when it is let go. Two taps with
// the finger left there take it to any size: pushed up it comes closer, pulled down it goes away, as on Apple's maps. Two fingers pinch, and a wheel
// or a trackpad does what it does elsewhere. Scrolling a feed stays the feed's own, until it is looked at closely; and so does swiping from one picture
// of a post to the next, which only a mouse can't do by itself.

import { moves } from './move.js';
import { coast, give, inside, limits, spot } from './near.js';
import { far as end, hold, index, put, rein, step, stop } from './slides.js';

/** For how long after a tap a second one belongs to it, in seconds. */
export const SOON = 0.26;
const BESIDE = 44, SLOP = 8, SPAN = 260, RUN = 0.36;                                   // how far from the first tap the second may be; how far a finger goes before it moves something; and from the smallest size to the largest; how long a strip runs on

/**
 * pair: the Stage. does: { tap(element, view), a single tap; twice(), a second one followed and what the first began is to be undone;
 * beside(n), the next one to that side, as { face, take(way) }, or null; soon(), if a second tap is to come sooner than usual, in seconds }.
 */
export function hand(stage, pair, does) {
  const fingers = new Map(), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), pinch = () => { const [a, b] = fingers.values(); return { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], span: Math.max(20, far(a, b)) }; };
  let box = null, h = null, tapped = null, runs = null;                                // where the stage is; what the hand is doing; the last tap; what was let go and still runs
  const on = (e) => [e.clientX - box.left, e.clientY - box.top], ours = (e) => !!e.target.closest('button'), most = () => limits(pair.k).most;
  const again = (t) => !!tapped && t - tapped.t < (does.soon?.() ?? SOON) * 1000;
  const begin = (what, p) => Object.assign(h, { does: what, p, from: pair.hold(h.v), path: [] }), goes = (near) => pair.look(inside(h.v, near, true), { plain: true });

  /** Nothing holds it any more, and it was moving at so many points a second: it goes to where it can stay. */
  function rest(v, speed = [0, 0]) {
    const near = { ...pair.near.at }, z = Math.min(near.z, most()), still = () => { pair.look(inside(v, pair.near.at), { plain: true }); pair.sharp(); };
    if (near.z < 1.12) return pair.far();
    if (near.z > z) return pair.look(inside(v, spot(v, near, z, [v.pane.x + v.pane.w / 2, v.pane.y + v.pane.h / 2])));
    if (!moves()) return still();
    const run = coast(v, near, speed);
    runs = gsap.to({ t: 0 }, { t: run.last, duration: run.last, ease: 'none', onUpdate() { pair.look(run.at(this.targets()[0].t), { plain: true }); }, onComplete: still });
  }
  /** The spot p of the stage, closer; or all of it again. A post that fits into the window comes to its middle, and needn't be pulled there. */
  function closer(p, v = pair.under(p)) {
    if (pair.close) return pair.far();
    const from = pair.hold(v), z = limits(pair.k).tap, s = stage.getBoundingClientRect(), r = v.flight.getBoundingClientRect(), { x, y, w, h } = v.pane, at = [...p], to = [...p];
    const post = [[r.left - s.left, r.width, x, w], [r.top - s.top, r.height, y, h]], on = post.every(([a, l], i) => p[i] >= a && p[i] <= a + l);
    if (on) post.forEach(([a, l, b, room], i) => { if ((l * z) / from.z <= room) { at[i] = a + l / 2; to[i] = b + room / 2; } });
    pair.look(inside(v, spot(v, from, z, at, to)));
  }

  stage.addEventListener('pointerdown', (e) => {
    if (e.button || ours(e)) return;
    if (e.isPrimary) { fingers.clear(); h = null; }                                     // the first finger, whatever became of the last ones
    if (!fingers.size) box = stage.getBoundingClientRect();
    const p = on(e), t = e.timeStamp, ran = !!runs?.isActive();
    fingers.set(e.pointerId, p);
    if (fingers.size > 2) return;
    runs?.kill();
    if (fingers.size === 2) {
      if (h?.does === 'push') h.view.let(false);
      tapped = null;
      h = { v: h?.v ?? pair.under(p) };
      return Object.assign(begin('pinch'), pinch());
    }
    const twice = again(t) && far(p, tapped.p) < BESIDE;
    tapped = null;
    h = { p, t, twice, ran, v: pair.under(p), own: e.target.closest('.swipe'), mouse: e.pointerType === 'mouse' };
    pair.leads(h.v);
    if (h.own && !h.mouse) { stop(h.own); rein(h.own, true); }
    if (twice) does.twice();
  });

  stage.addEventListener('pointermove', (e) => {
    if (!h || !fingers.has(e.pointerId)) return;
    const p = on(e), t = e.timeStamp;
    fingers.set(e.pointerId, p);
    if (h.does === 'pinch') { const { at, span } = pinch(); return goes(spot(h.v, h.from, give((h.from.z * span) / h.span, most()), h.at, at)); }
    if (!h.does) {
      const dx = p[0] - h.p[0], dy = p[1] - h.p[1];
      if (h.twice) { if (far(p, h.p) < SLOP) return; h.spot = h.p; begin('size', p); }
      else if (pair.close) { if (far(p, h.p) < SLOP / 2) return; begin('look', p); }
      else {
        if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) return void (h = null);
        if (h.own && h.mouse && h.own.meant == null && Math.abs(dx) > 3) { hold(h.own); h.v.there(); Object.assign(h, { does: 'slide', x: h.own.scrollLeft, at: index(h.own), k: h.v.scale, path: [] }); }
        else if (h.own || Math.abs(dx) < 12) return;
      }
      if (!h.does) {
        const n = dx < 0 ? 1 : -1, next = does.beside(n);
        if (!next) return void (h = null);
        Object.assign(h, { does: 'push', n, next, view: pair.one, pulls: pair.one.peek(next.face, [n, 0]), from: h.p[0] - 12 * n, last: [p[0], t], fast: 0 });
      }
      try { stage.setPointerCapture(e.pointerId); } catch { /* the pointer is gone already */ }
    }
    if (h.does === 'slide') {
      const x = h.x - (p[0] - h.p[0]) / h.k, over = x - Math.min(end(h.own), Math.max(0, x));
      h.path = [...h.path.filter((q) => t - q.t < 90), { p, t }];
      put(h.own, x - over * 0.62);
    } else if (h.does === 'size') goes(spot(h.v, h.from, give(h.from.z * most() ** ((h.p[1] - p[1]) / SPAN), most()), h.spot));
    else if (h.does === 'look') { h.path = [...h.path.filter((q) => t - q.t < 90), { p, t }]; goes({ z: h.from.z, x: h.from.x + p[0] - h.p[0], y: h.from.y + p[1] - h.p[1] }); }
    else {
      const [x, was] = h.last;
      if (t - was > 8) { h.fast = h.fast * 0.4 + ((p[0] - x) / (t - was)) * 0.6; h.last = [p[0], t]; }
      h.far = Math.max(0, (-(p[0] - h.from) * h.n) / Math.min(stage.clientWidth * 0.86, 420));
      if (h.pulls) h.view.pull(h.far);
    }
  });

  const up = (e) => {
    if (!fingers.delete(e.pointerId) || !h) return;
    const g = h, ok = e.type === 'pointerup', t = e.timeStamp;
    h = null;
    if (g.does === 'pinch' && fingers.size) { h = { v: g.v }; begin('look', [...fingers.values()][0]); }              // the other finger goes on with it
    else if (g.does === 'push') {
      const go = ok && (g.far > 0.36 || (-g.fast * g.n > 0.35 && g.far > 0.04));
      if (g.pulls) g.view.let(go);
      if (go) g.next.take([g.n, 0]);
    } else if (g.does === 'look' || g.does === 'slide') {
      const [a, b] = [g.path[0], g.path.at(-1)], s = (b?.t - a?.t) / 1000, speed = ok && s > 0.01 && t - b.t < 50 ? [0, 1].map((i) => (b.p[i] - a.p[i]) / s) : [0, 0];
      if (g.does === 'look') return rest(g.v, speed);
      const x = g.own.scrollLeft, v = -speed[0] / g.k, by = Math.abs(v) > 260 ? Math.sign(v) : Math.round((x - g.at * step(g.own)) / step(g.own) * 1.3);          // one at a time, however hard it is thrown
      g.v.throw(g.own.form ? Math.min(end(g.own), Math.max(0, x + v * RUN)) : Math.min(g.own.many - 1, Math.max(0, g.at + Math.min(1, Math.max(-1, by)))) * step(g.own), v);
    } else if (g.does) rest(g.v);
    else if (!ok || t - g.t > 600) return;                                              // a scroll; or it rested there
    else if (g.twice) closer(g.p, g.v);
    else { tapped = { p: g.p, t }; if (!g.ran) does.tap(e.target, g.v); }                // one that stopped what was still running is no tap of its own, but it may be the first of two
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);

  // What the fingers do here is no scrolling and no pinching of the page; and a tap that is looked after here is no click for a film or a link in it.
  for (const n of ['touchstart', 'touchmove']) stage.addEventListener(n, (e) => { if (e.cancelable && !ours(e) && (pair.close || h?.twice || again(e.timeStamp) || e.touches.length > 1)) e.preventDefault(); }, { passive: false });
  stage.addEventListener('click', (e) => { if (!ours(e)) e.stopPropagation(); }, true);

  // On a computer: a wheel with Ctrl, which is also what most browsers make of a pinch on a trackpad; and Safari, which has events of its own for that.
  let soon, pinched = null;
  const nears = (e, z, by = [0, 0]) => {
    e.preventDefault();
    box = stage.getBoundingClientRect();
    runs?.kill();
    const p = on(e), v = pair.under(p), n = pair.hold(v);
    pair.leads(v);
    pair.look(inside(v, z ? spot(v, n, Math.min(most(), Math.max(1, z(n.z))), p) : { ...n, x: n.x - by[0], y: n.y - by[1] }), { plain: true });
    clearTimeout(soon);
    soon = setTimeout(() => { if (!fingers.size) rest(v); }, 160);
  };
  stage.addEventListener('wheel', (e) => {
    const by = e.deltaMode ? 16 : 1;
    if (!e.ctrlKey && !pair.close && e.target.closest('.swipe')) { box = stage.getBoundingClientRect(); stop(e.target.closest('.swipe')); pair.leads(pair.under(on(e))); }
    if (e.ctrlKey) nears(e, (z) => z * Math.exp(-Math.max(-30, Math.min(30, e.deltaY * by)) * 0.012)); else if (pair.close) nears(e, null, [e.deltaX * by, e.deltaY * by]);
  }, { passive: false });
  for (const n of ['gesturestart', 'gesturechange', 'gestureend']) stage.addEventListener(n, (e) => {
    e.preventDefault();
    if (fingers.size) return;                                                           // on an iPhone the fingers have said it themselves
    if (n === 'gesturestart') pinched = pair.near.at.z; else if (pinched) nears(e, () => pinched * e.scale);
  });

  return { closer };
}
