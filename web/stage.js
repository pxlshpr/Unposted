// What stands on the stage: one view, or two that are looked at together. The second comes out of the first, changes along with it, and goes back
// into it; and the one that is asked for by itself is the one that stays.

import { moves } from './move.js';
import { stand, View } from './view.js';

export class Stage {
  apart = false;

  /** a, b: two elements for the views. dress(view, side, state, how) puts a state's 'a' or 'b' into a view, and says what device that is (view.dev, view.framed). */
  constructor(a, b, dress) { this.one = new View(a); this.two = new View(b); this.dress = dress; }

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

  /** Stands them in a room of the stage: { x, y, w, h }. how: { gap, most, plain }, as for stand(). */
  fit(room, how = {}) {
    const { one, two } = this;
    if (!one.dev) return;
    clearTimeout(this.leaving);
    if (this.apart) return stand(one.side === 'a' ? [one, two] : [two, one], room, how);
    stand([one], room, how);
    if (two.root.hidden || !two.dev) return;
    [two.dev, two.framed] = [one.dev, one.framed];                                      // it goes back to where it came from, and isn't there any more
    stand([two], room, how);
    this.leaving = setTimeout(() => { if (!this.apart) two.root.hidden = true; }, moves() && !how.plain ? 560 : 0);
  }
}
