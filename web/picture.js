// For the command line, that has opened the page out of sight: pictures of views, one after the other (--picture), or what gets covered in words (--check).
// Each is handed over to the server that asked for it.

import { blob } from './bleed.js';
import { seen } from './pixels.js';
import { slide } from './cut.js';
import { src } from './folder.js';
import { behind, snap } from './snap.js';
import { parse } from './state.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (what, ms) => { for (const t = performance.now(); performance.now() - t < ms; await wait(25)) if (what()) return true; return false; };
const shown = () => window.unposted.views.filter((v) => !v.root.hidden);

/** Every design has been looked through: only then is it known what is covered. */
const checked = () => until(() => unposted.finds.size >= unposted.list.designs.length, 60000);

/** A view with everything in it: its pictures are there, and a film stands where it was asked to. */
async function view(words, at) {
  unposted.set(parse(words));
  await document.fonts.ready;
  if (unposted.state.marks) await checked();
  if (!(await until(() => shown().every((v) => v.layers.length === 1 && !v.body.going && seen(v.m.firstElementChild)), 15000))) throw new Error('its picture doesn’t open in this browser');
  await until(() => shown().every((v) => [...v.root.querySelectorAll('img')].every((i) => i.complete && (i.naturalWidth > 1 || (!i.cuts && !i.src.startsWith('data:image/gif'))))), 15000);     // one dot is the place of a little picture that is still being made
  for (const f of document.querySelectorAll('.slot flick-video')) {
    f.pause();
    const v = f.shadowRoot.querySelector('video'), to = Math.min(at, Math.max(0, (v.duration || at) - 0.05));
    await new Promise((yes) => { v.addEventListener('seeked', yes, { once: true }); setTimeout(yes, 4000); v.currentTime = to; });
    await until(() => v.readyState >= 2 && !v.seeking, 4000);
  }
  // the page may still be making room for a bar that has come: nothing is taken before all of it stands
  let was = '', same = 0;
  await until(() => { const now = shown().map((v) => [v.body.at.x, v.body.at.y, v.body.at.w]).join(); same = now === was ? same + 1 : 0; was = now; return same > 3; }, 3000);
  return shown();
}

/** Three phones next to each other, the middle one in front: what a chat shows of an address. */
async function card(views, ground) {
  const c = Object.assign(document.createElement('canvas'), { width: 1200, height: 630 }), g = c.getContext('2d'), all = [];
  for (const w of views) all.push(await snap(await view(w, 1), { dots: 2, pad: 30 }));
  g.fillStyle = ground;
  g.fillRect(0, 0, 1200, 630);
  g.imageSmoothingQuality = 'high';
  const stand = all.length > 2 ? [[1, 222, 110, 0.7], [2, 978, 110, 0.7], [0, 600, 34, 0.82]] : all.length > 1 ? [[0, 390, 46, 0.8], [1, 810, 46, 0.8]] : [[0, 600, 34, 0.82]];
  for (const [i, x, y, k] of stand) { const p = all[i], w = (p.width / 2) * k, h = (p.height / 2) * k; g.drawImage(p, x - w / 2, y - 30 * k, w, h); }
  return c;
}

for (const [n, o] of (await (await fetch('wants')).json()).entries()) {
  let body, trouble = '';
  try {
    let c;
    if (o.check) { await checked(); body = JSON.stringify(Object.fromEntries([...unposted.finds].map(([id, all]) => [id, all.map(({ why, name, says, at, screen, on, i, pics }) => ({ why, name, says, at, screen, on, i, pics }))]))); }
    else if (o.slide) { const f = unposted.list.designs.find((d) => d.id === o.slide[0]).post.files[o.slide[1]]; body = await (await fetch(await slide({ ...f, src: src(f) }))).blob(); }
    else if (o.card) c = await card(o.card, o.ground);
    else { const v = await view(o.view, o.at); c = await snap(v, { ground: behind(v, o.ground) }); }
    body ??= await blob(c, o.type, 0.92);
  } catch (e) { trouble = e.message; }
  await fetch(`made?n=${n}${trouble ? `&trouble=${encodeURIComponent(trouble)}` : ''}`, { method: 'POST', body: body ?? '' });
}
