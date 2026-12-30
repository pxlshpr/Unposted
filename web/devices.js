// Devices, drawn by us in code: a screen's size in points, what is cut out of it, and the body around it. None is a maker's picture.

// w, h: the screen in points, upright. top: the room its clock takes. corner: the screen's own rounding. edge: from the glass to the
// outside of the body. cut: what stands in the screen (an island, a camera hole). Sizes of the Duo are measured (docs/SCREENS.md).
export const DEVICES = [
  { id: 'iphone', name: 'iPhone', size: '6.3″', kind: 'phone', w: 402, h: 874, top: 62, corner: 62, edge: 15, cut: 'island' },
  { id: 'iphone-max', name: 'iPhone, large', size: '6.9″', kind: 'phone', w: 440, h: 956, top: 62, corner: 62, edge: 15, cut: 'island' },
  { id: 'iphone-small', name: 'iPhone, small', size: '4.7″', kind: 'phone', w: 375, h: 667, top: 20, corner: 0, edge: 24, cut: 'button', short: true },
  { id: 'android', name: 'Android', size: '6.3″', kind: 'phone', w: 412, h: 915, top: 44, corner: 44, edge: 13, cut: 'hole', android: true },
  { id: 'duo', name: 'iPhone Duo, closed', size: '5.5″', kind: 'phone', w: 466, h: 678, top: 0, corner: 34, edge: 13, cut: 'corner', strip: 84, layout: 'closed' },
  { id: 'duo-open', name: 'iPhone Duo, open', size: '7.8″', kind: 'phone', w: 951, h: 669, top: 0, corner: 34, edge: 13, strip: 84, layout: 'open-wide', wide: true, fold: 'v' },
  { id: 'duo-tall', name: 'iPhone Duo, open, upright', size: '7.8″', kind: 'phone', w: 669, h: 951, top: 48, corner: 34, edge: 13, layout: 'open-tall', fold: 'h' },
  { id: 'tablet', name: 'iPad', size: '11″', kind: 'tablet', w: 1210, h: 834, top: 26, corner: 26, edge: 30 },
  { id: 'tablet-tall', name: 'iPad, upright', size: '11″', kind: 'tablet', w: 834, h: 1210, top: 26, corner: 26, edge: 30 },
  { id: 'desktop', name: 'Desktop', size: '1440 × 900', kind: 'desktop', w: 1440, h: 900, top: 0, corner: 0, edge: 20, cut: 'browser' },
];

export const device = (id) => DEVICES.find((d) => d.id === id) ?? DEVICES[0];

const BAR = 52, FOOT = 92;                                                              // a browser's bar over its page; the stand of a screen on a desk

/** The outside of a device, in points: what a stage has to make room for, and where the screen lies in it. */
export function outside(d, framed) {
  if (!framed) return { w: d.w, h: d.h, x: 0, y: 0 };
  const e = d.edge;
  if (d.cut === 'browser') return { w: d.w + e * 2, h: d.h + BAR + e * 2 + FOOT, x: e, y: e + BAR };
  if (d.cut === 'button') return { w: d.w + e * 2, h: d.h + 208, x: e, y: 104 };
  return { w: d.w + e * 2 + 5, h: d.h + e * 2, x: e + 2.5, y: e };
}

/**
 * A device as numbers, so that one can turn into another: { long, on }. `long` is in points from the screen's top left: the screen (w, h, r), the
 * body around it (left, top, right, foot thick, R its corner), what stands in the screen or over it (cx, cy its middle, cw, ch, cr), five
 * keys (k0y its middle, k0h). `on` says how much of a part is there, 0 to 1; air is how much of it is no device at all, and throws no shadow. A part that a
 * device doesn't have still says where it would go.
 */
export function shape(d, framed) {
  const e = framed ? d.edge : 0, desk = framed && d.cut === 'browser', old = framed && d.cut === 'button', H = d.h + e * 2, mid = d.w / 2;
  const [cx, cy, cw, ch, cr = Math.min(cw, ch) / 2] = !framed ? (d.cut === 'corner' ? [d.w - 42, 39, 0, 0] : [mid, d.cut === 'hole' ? 26 : 32, 0, 0])
    : desk ? [mid, -BAR / 2, 420, 30, 8] : old ? [mid, -51, 60, 6] : d.kind === 'tablet' ? [mid, -e / 2, 9, 9]
    : d.cut === 'island' ? [mid, 32, 124, 36] : d.cut === 'hole' ? [mid, 26, 22, 22] : d.cut === 'corner' ? [d.w - 42, 39, 38, 38] : [d.w - 42, 39, 0, 0];
  // The keys, two on the right first: as shares of the height, or in points.
  const keys = !framed || desk || old || d.kind === 'tablet' ? [] : d.layout ? [[H * 0.255, H * 0.11]] : d.android ? [[H * 0.23 + 29, 58], [H * 0.32 + 56, 112]]
    : [[H * 0.285 + 51, 102], null, [H * 0.185 + 16, 32], [H * 0.25 + 31, 62], [H * 0.335 + 31, 62]];
  const long = { w: d.w, h: d.h, r: framed ? d.corner : d.kind === 'phone' ? Math.min(d.corner, 44) : 0,
    left: e, top: old ? 104 : desk ? e + BAR : e, right: e, foot: old ? 104 : e, R: !framed ? 0 : old ? 54 : desk ? 24 : d.corner + e, cx, cy, cw, ch, cr };
  if (!framed) long.R = long.r;
  const on = { body: framed ? 1 : 0, hair: framed || d.air ? 0 : 1, air: d.air ? 1 : 0, desk: desk ? 1 : 0, press: old ? 1 : 0, foldv: framed && d.fold === 'v' ? 1 : 0, foldh: framed && d.fold === 'h' ? 1 : 0 };
  for (let i = 0; i < 5; i++) {
    const k = keys[i];
    if (k) { long[`k${i}y`] = k[0] - e; long[`k${i}h`] = k[1]; }
    else { long[`k${i}y`] = H * [0.34, 0.38, 0.2, 0.28, 0.37][i] - e; long[`k${i}h`] = [60, 60, 30, 50, 50][i]; }
    on[`k${i}`] = k ? 1 : 0;
  }
  return { long, on };
}
