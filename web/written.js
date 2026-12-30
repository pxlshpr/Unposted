// Where the posts come from when the tool has written its page into a folder of plain files (--out): out of that folder.

export const own = false;
export const src = (f) => (/^(blob:|data:|https?:)/.test(f.src) ? f.src : `files/${f.src}`);
export const list = async () => (await fetch('list.json', { cache: 'no-cache' })).json();
export const live = () => {};
export const asked = null;
export const keep = () => {};
