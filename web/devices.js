// Devices, drawn by us in code: a screen's size in points, what is cut out of it, and the body around it. None is a maker's picture.

import { icon } from './icons.js';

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
  { id: 'desktop', name: 'Desktop', size: '1440 × 900', kind: 'desktop', w: 1440, h: 900, top: 0, corner: 10, edge: 0, cut: 'browser' },
];

export const device = (id) => DEVICES.find((d) => d.id === id) ?? DEVICES[0];

/** The outside of a device, in points: what a stage has to make room for. */
export function outside(d, framed) {
  if (!framed) return { w: d.w, h: d.h, x: 0, y: 0 };
  if (d.cut === 'browser') return { w: d.w + 2, h: d.h + 53, x: 1, y: 52 };
  if (d.cut === 'button') return { w: d.w + d.edge * 2, h: d.h + 208, x: d.edge, y: 104 };
  return { w: d.w + d.edge * 2 + 5, h: d.h + d.edge * 2, x: d.edge + 2.5, y: d.edge };
}

/** What lies over or around the screen: drawn once, never touched. */
export function body(d) {
  const e = d.edge, W = d.w + e * 2, H = d.h + e * 2, r = d.corner + e;
  if (d.cut === 'browser')
    return `<div class="win"><i></i><i></i><i></i><span>${icon('back', 13)}</span><b>instagram.com</b></div>`;
  if (d.cut === 'button')
    return `<div class="shell old" style="left:${-e}px;top:-104px;width:${W}px;height:${d.h + 208}px"><i class="ear"></i><i class="press"></i></div>`;
  const keys = d.kind === 'tablet' ? '' : d.layout ? `<i class="key r" style="top:${H * 0.2}px;height:${H * 0.11}px"></i>`
    : d.android ? `<i class="key r" style="top:${H * 0.23}px;height:58px"></i><i class="key r" style="top:${H * 0.32}px;height:112px"></i>`
    : `<i class="key l" style="top:${H * 0.185}px;height:32px"></i><i class="key l" style="top:${H * 0.25}px;height:62px"></i><i class="key l" style="top:${H * 0.335}px;height:62px"></i><i class="key r" style="top:${H * 0.285}px;height:102px"></i>`;
  const cut = d.cut === 'island' ? '<i class="island"></i>' : d.cut === 'hole' ? '<i class="hole"></i>' : d.cut === 'corner' ? '<i class="hole corner"></i>' : '';
  const fold = d.fold ? `<i class="fold ${d.fold}"></i>` : '';
  return `<div class="shell" style="left:${-e}px;top:${-e}px;width:${W}px;height:${H}px;--r:${r}px;--e:${e}px">${keys}<i class="rim"></i></div>${cut}${fold}`;
}
