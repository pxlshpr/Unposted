// What stands on the stage: one view, or two that are looked at together. The second comes out of the first, changes along with it, and goes back
// into it; and the one that is asked for by itself is the one that stays. Either way it can be looked at more closely, and two of them together.

import { later, moves, Spring } from './move.js';
import { inside, read } from './near.js';
import { along, free, hold, index, put, step } from './slides.js';
import { stand, View } from './view.js';

const WHOLE = { z: 1, x: 0, y: 0 };

export class Stage {
  /** Whether there are two of them; whether each is swiped by itself then; and which one a finger was on last: the other one goes along with it. */
  apart = false; loose = false; lead = null;

  /** a, b: two elements for the views. dress(view, side, state, how) puts a state's 'a' or 'b' into a view, and says what device that is (view.dev, view.framed). */
  constructor(a, b, dress) {
    this.one = new View(a);
    this.two = new View(b);
    this.dress = dress;
    this.near = new Spring((n) => { for (const v of this.views) if (v.pane) v.see(n); });                         // how closely it is looked at (near.js)
    this.near.set(WHOLE);
    for (const v of this.views) v.moved = (v, rests) => this.#along(v, rests);
  }

  /** Both of them, the one that is looked at first. */
  get views() { return [this.one, this.two]; }

  /** which: 'a', 'b' or 'both'. state: whatever dress() goes by; its a and b are the two. how: as for View.show(). */
  show(which, state, how = {}) {
    const both = which === 'both', there = !this.two.root.hidden;
    if (both) this.one.side ??= 'a';
    else {
      if (this.apart && this.two.side === which && this.one.side !== which) [this.one, this.two] = [this.two, this.one];
      this.one.side = which;
    }
    const { one, two } = this;
    if (both) two.side = one.side === 'a' ? 'b' : 'a';
    if (both && !there && this.was) {                                                   // it begins as the first one was a moment ago, under it, and changes along with it
      two.root.hidden = false;
      this.dress(two, two.side, { ...this.was, a: state.a, b: state.b }, { plain: true });
      two.out(one);
    }
    this.dress(one, one.side, state, how);
    if (both) { two.root.hidden = false; this.dress(two, two.side, state, there ? how : {}); }
    one.root.hidden = false;
    one.root.style.zIndex = 2;
    two.root.style.zIndex = 1;
    one.play();                                                                         // one film at a time: the one that is looked at
    this.apart = both;
    this.was = state;
  }

  /** Stands them in a room of the stage: { x, y, w, h }. how: { gap, most, plain }, as for stand(); all: the room there is for looking closer, { x, y, w, h, c }. */
  fit(room, how = {}) {
    const { one, two } = this;
    if (!one.dev) return;
    this.leaving?.();
    const on = !this.apart ? [one] : one.side === 'a' ? [one, two] : [two, one], was = JSON.stringify([one.rest, one.pane, two.pane]), { w, h } = one.rest ?? {};
    this.k = stand(on, room, how);
    panes(on, how.all ?? room);
    if (!this.apart && !two.root.hidden && two.dev) {                                   // it goes back to where it came from, and isn't there any more
      [two.dev, two.framed, two.pane] = [one.dev, one.framed, one.pane];
      stand([two], room, how);
      this.leaving = later(moves() && !how.plain ? 0.56 : 0, () => { if (!this.apart) two.root.hidden = true; });
    }
    if (was === JSON.stringify([one.rest, one.pane, two.pane])) return;
    // the same spot, wherever that is now; and each one goes there by itself, along with its device
    const n = this.near.to, from = this.views.map((v) => ({ ...v.lens.at })), to = n.z === 1 ? WHOLE : inside(one, { z: n.z, x: (n.x * one.rest.w) / w, y: (n.y * one.rest.h) / h });
    this.near.set(to);
    if (!how.plain && moves()) this.views.forEach((v, i) => { if (v.pane && from[i].z !== 1) { const to = { ...v.lens.at }; v.lens.set(from[i]); v.lens.go(to); } });
    this.seen?.();
  }

  /** Of two that are looked at together what is done to the one the other does too, to the point: as far along as that one is. */
  #along(v, rests) {
    const o = v === this.one ? this.two : this.one, a = v.swipe, b = o.swipe;
    if (!this.apart || this.loose || !a || !b || v !== (this.lead ?? this.one) || a.meant != null || b.meant != null) return;
    if (!rests) { if (!b.follows) hold(b); b.follows = true; return put(b, Math.min(along(a), b.many - 1) * step(b)); }
    if (!b.follows) return;
    b.follows = false;
    o.face.at = index(b);
    free(b);
  }
  /** A finger is on this one: from now on the other one goes along with it. */
  leads(v) { const s = v.swipe; this.lead = v; if (s?.follows) { s.follows = false; free(s); } }

  /* ---- Looking closer ---- */

  /** Whether it is looked at more closely. `seen`, if it is given, is called whenever that changes, or where. */
  get close() { return this.near.to.z > 1; }

  /** near: { z, x, y }. how: { plain }: there at once, as under a finger. */
  look(near, how = {}) {
    const was = this.close;
    if (how.plain || !moves()) this.near.set(near); else this.near.go(near, () => { if (near.z === 1) this.near.set(WHOLE); this.sharp(); });
    if (was !== this.close) this.seen?.();
  }
  /** It stays like this for now. */
  sharp() { for (const v of this.views) v.sharp(); }
  /** All of it again; a strip at the place where it has been pushed to. */
  far() {
    if (this.near.to.z === 1 && !this.near.going) return;
    const [before, after] = this.one.more ?? [], s = this.one.swipe;
    this.look({ ...WHOLE, x: before == null ? 0 : before - Math.min(before + after, s.scrollLeft) });
    if (!moves()) this.near.set(WHOLE);
  }

  /** It stands still where it is at this moment, and that is how it is looked at: { z, x, y }. v: the one that has a finger on it. */
  hold(v = this.one) {
    const near = v.lens.going ? read(v, v.lens.at) : { ...this.near.at };
    this.near.set(near);
    return { ...near };
  }

  /** The one whose window has the point x, y of the stage in it. */
  under([x, y]) { return (this.apart && this.views.find(({ pane: p }) => p && x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h)) || this.one; }
}

/** Each one's window: its share of the room, up to the middle between the two. */
function panes([a, b], all, gap = 8) {
  if (!b) { a.pane = { c: 0, ...all }; return; }
  const [n, l] = a.rest.x + a.rest.w <= b.rest.x + 1 ? ['x', 'w'] : ['y', 'h'], mid = Math.round((a.rest[n] + a.rest[l] + b.rest[n]) / 2);
  a.pane = { c: 0, ...all, [l]: mid - gap / 2 - all[n] };
  b.pane = { c: 0, ...all, [n]: mid + gap / 2, [l]: all[n] + all[l] - mid - gap / 2 };
}
