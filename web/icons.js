// Icons of our own, on a grid of 24, drawn to read as the ones people know. None of them is taken from an app.

const line = (d, w = 2) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const solid = (d) => `<path d="${d}" fill="currentColor"/>`;
const dots = (...xy) => xy.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor"/>`).join('');

const HEART = 'M12 20.6C8.4 18 2.6 13.7 2.6 8.9 2.6 5.8 4.9 3.7 7.6 3.7c1.9 0 3.5 1 4.4 2.7.9-1.7 2.5-2.7 4.4-2.7 2.7 0 5 2.1 5 5.2 0 4.8-5.8 9.1-9.4 11.7z';

const ICONS = {
  heart: line(HEART),
  heartFull: solid(HEART),
  comment: line('M20.6 20.6l-1.5-4.4a8.9 8.9 0 1 0-3 3z'),
  repost: line('M5 13.8v-2.6a4 4 0 0 1 4-4h10.2M15.8 3.6l3.6 3.6-3.6 3.6M19 10.2v2.6a4 4 0 0 1-4 4H4.8M8.2 20.4l-3.6-3.6 3.6-3.6'),
  send: line('M20.4 3.9H3.9c-.7 0-1 .8-.5 1.3l5.9 5.4 2.2 8.9c.2.7 1.1.8 1.5.1l8.1-14.4c.3-.6-.1-1.3-.7-1.3zM9.5 10.6l5-2.9'),
  save: line('M5.4 3.4h13.2v17.2L12 14.4l-6.6 6.2z'),
  more: line('M4 8.6h16M4 15.4h10.5'),
  dots: dots([5, 12, 1.6], [12, 12, 1.6], [19, 12, 1.6]),
  dotsDown: dots([12, 5, 1.6], [12, 12, 1.6], [12, 19, 1.6]),
  plus: line('M12 3.2v17.6M3.2 12h17.6'),
  back: line('M15.2 3.6 6.8 12l8.4 8.4'),
  next: line('M8.8 3.6 17.2 12l-8.4 8.4'),
  close: line('M4 4l16 16M20 4 4 20'),
  search: line('M16.2 16.2 21 21M18.4 10.9a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0z'),
  home: line('M3.4 11.2c0-.6.3-1.2.8-1.6l6.6-5.4a1.9 1.9 0 0 1 2.4 0l6.6 5.4c.5.4.8 1 .8 1.6v8a1.4 1.4 0 0 1-1.4 1.4h-4.4v-5.2a2.8 2.8 0 0 0-5.6 0v5.2H4.8a1.4 1.4 0 0 1-1.4-1.4z'),
  homeFull: solid('M2.6 11.1c0-.8.4-1.6 1-2.1l6.8-5.6a2.5 2.5 0 0 1 3.2 0L20.4 9c.6.5 1 1.3 1 2.1v8.4c0 1.1-.9 2-2 2h-3.9v-5.8a3.5 3.5 0 0 0-7 0v5.8H4.6a2 2 0 0 1-2-2z'),
  reels: line('M7.6 3.2h8.8a4.4 4.4 0 0 1 4.4 4.4v8.8a4.4 4.4 0 0 1-4.4 4.4H7.6a4.4 4.4 0 0 1-4.4-4.4V7.6a4.4 4.4 0 0 1 4.4-4.4z') + line('M10 9.1c0-.4.5-.7.9-.5l4.6 2.8c.4.3.4.8 0 1.1l-4.6 2.9c-.4.2-.9 0-.9-.5z', 1.8),
  reelsFull: `<path fill="currentColor" fill-rule="evenodd" d="M7.6 2.4h8.8a5.2 5.2 0 0 1 5.2 5.2v8.8a5.2 5.2 0 0 1-5.2 5.2H7.6a5.2 5.2 0 0 1-5.2-5.2V7.6a5.2 5.2 0 0 1 5.2-5.2zM10 8.4v7.2c0 .5.6.8 1 .5l5.4-3.6c.4-.3.4-.8 0-1L11 7.9c-.4-.3-1 0-1 .5z"/>`,
  person: line('M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM15.2 9.9a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 0 1 6.4 0zM6.2 18.6c1-2.3 3.2-3.6 5.8-3.6s4.8 1.3 5.8 3.6', 1.9),
  sliders: line('M3 7.6h9.4M18.4 7.6H21M3 16.4h2.6M11.6 16.4H21M18.4 7.6a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM11.6 16.4a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', 1.9),
  down: line('M5 9l7 7 7-7'),
  grid: line('M3.4 3.4h17.2v17.2H3.4zM9.1 3.4v17.2M14.9 3.4v17.2M3.4 9.1h17.2M3.4 14.9h17.2', 1.8),
  tagged: line('M8.6 4.4 12 1.9l3.4 2.5h3.4a2 2 0 0 1 2 2v12.2a2 2 0 0 1-2 2H5.2a2 2 0 0 1-2-2V6.4a2 2 0 0 1 2-2zM14.7 10.6a2.7 2.7 0 1 1-5.4 0 2.7 2.7 0 0 1 5.4 0zM7 18.2c.8-2 2.7-3.1 5-3.1s4.2 1.1 5 3.1', 1.8),
  link: line('M10 14a4.4 4.4 0 0 0 6.3.3l3-3a4.4 4.4 0 0 0-6.2-6.2l-1.3 1.3M14 10a4.4 4.4 0 0 0-6.3-.3l-3 3a4.4 4.4 0 0 0 6.2 6.2l1.3-1.3', 1.9),
  note: line('M9 17.6V5.4l10.6-2v12M9 17.6a2.8 2.8 0 1 1-5.6 0 2.8 2.8 0 0 1 5.6 0zM19.6 15.4a2.8 2.8 0 1 1-5.6 0 2.8 2.8 0 0 1 5.6 0z'),
  stack: line('M7.4 7.4V5a2 2 0 0 1 2-2H19a2 2 0 0 1 2 2v9.6a2 2 0 0 1-2 2h-2.4') + solid('M5 7.2h9.6a2.2 2.2 0 0 1 2.2 2.2V19a2.2 2.2 0 0 1-2.2 2.2H5A2.2 2.2 0 0 1 2.8 19V9.4A2.2 2.2 0 0 1 5 7.2z'),
  play: solid('M7 4.6v14.8c0 1 1 1.5 1.8 1l11.6-7.4c.7-.5.7-1.5 0-2L8.8 3.6c-.8-.5-1.8 0-1.8 1z'),
  battery: `<rect x="1" y="6.7" width="20" height="10.6" rx="3.4" fill="none" stroke="currentColor" stroke-opacity=".4"/><rect x="2.6" y="8.3" width="16.8" height="7.4" rx="2" fill="currentColor"/><path d="M22.4 10.3v3.4c.8-.3 1.3-1 1.3-1.7s-.5-1.4-1.3-1.7z" fill="currentColor" fill-opacity=".5"/>`,
  signal: `<g fill="currentColor"><rect x="2" y="13.4" width="3.6" height="4.6" rx="1"/><rect x="7.3" y="11" width="3.6" height="7" rx="1"/><rect x="12.6" y="8.4" width="3.6" height="9.6" rx="1"/><rect x="17.9" y="5.6" width="3.6" height="12.4" rx="1"/></g>`,
  wifi: `<g fill="none" stroke="currentColor" stroke-width="2.5"><path d="M2.7 9.6a13.3 13.3 0 0 1 18.6 0"/><path d="M6.2 13.2a8.3 8.3 0 0 1 11.6 0"/></g><path fill="currentColor" d="M12 19.6l3.2-3.3a4.6 4.6 0 0 0-6.4 0z"/>`,
};

/** An icon as markup, `size` wide and high in the screen's points. `k`: what it is known by when one screen turns into another. */
export const icon = (name, size = 24, k = '') =>
  `<svg class="i" ${k ? `data-k="${k}"` : ''} viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${ICONS[name]}</svg>`;

export const names = Object.keys(ICONS);
