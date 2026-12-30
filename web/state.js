// What the page shows, and the same as an address: a link opens exactly the same view.

import { DEVICES } from './devices.js';
import { SCREENS } from './instagram.js';

export const FRESH = { a: '', b: '', side: 'a', screen: 'home', on: 'iphone', dark: null, frame: true, chrome: true, marks: false, bleed: {}, picks: [] };

const yes = (v, d) => (v == null ? d : v !== '0');

/** "#a=tide&b=seven&v=both&s=post&on=duo&t=dark&frame=0&insta=0&marks=1&bleed=tide/post:8:edge:50:50:9_16&picks=tide,seven" → the state. */
export function parse(hash) {
  const q = new URLSearchParams(hash.replace(/^#/, '')), s = structuredClone(FRESH);
  s.a = q.get('a') ?? '';
  s.b = q.get('b') ?? '';
  s.side = ['a', 'b', 'both'].includes(q.get('v')) && s.b ? q.get('v') : 'a';
  s.screen = SCREENS.some((x) => x.id === q.get('s')) ? q.get('s') : s.screen;
  s.on = q.get('on') === 'own' || DEVICES.some((x) => x.id === q.get('on')) ? q.get('on') : s.on;
  s.dark = q.has('t') ? q.get('t') === 'dark' : null;
  s.frame = yes(q.get('frame'), true);
  s.chrome = yes(q.get('insta'), true);
  s.marks = q.get('marks') === '1';
  for (const part of (q.get('bleed') ?? '').split(',').filter(Boolean)) {
    const [key, room, how, x, y, to] = part.split(':'), n = Number(room);
    if (!key || !(n >= 0 && n <= 40)) continue;
    s.bleed[key] = { room: n, how: ['edge', 'mirror', 'colour', 'blur'].includes(how) ? how : 'edge', x: num(x, 50), y: num(y, 50), to: (to ?? '').replace('_', ':') };
  }
  s.picks = (q.get('picks') ?? '').split(',').filter(Boolean);
  return s;
}
const num = (v, d) => (v === undefined || v === '' || !(Number(v) >= 0 && Number(v) <= 100) ? d : Number(v));

/** Only what differs from a fresh page is written, so a plain link stays short. */
export function format(s) {
  const q = [];
  const put = (k, v) => q.push(`${k}=${encodeURIComponent(v).replace(/%2F/g, '/').replace(/%3A/g, ':').replace(/%2C/g, ',')}`);
  if (s.a) put('a', s.a);
  if (s.b) put('b', s.b);
  if (s.b && s.side !== 'a') put('v', s.side);
  if (s.screen !== FRESH.screen) put('s', s.screen);
  if (s.on !== FRESH.on) put('on', s.on);
  if (s.dark != null) put('t', s.dark ? 'dark' : 'light');
  if (!s.frame) put('frame', 0);
  if (!s.chrome) put('insta', 0);
  if (s.marks) put('marks', 1);
  const b = Object.entries(s.bleed).filter(([, v]) => v.room > 0 || v.to);
  if (b.length) put('bleed', b.map(([k, v]) => [k, v.room, v.how, v.x, v.y, (v.to ?? '').replace(':', '_')].join(':').replace(/(:50:50)?:$/, '')).join(','));
  if (s.picks.length) put('picks', s.picks.join(','));
  return q.length ? '#' + q.join('&') : '';
}
