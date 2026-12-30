// Where the posts come from when the tool has written its page into a folder of plain files (--out): out of that folder. Their list stands in the page.

export const own = false;
export const src = (f) => (/^(blob:|data:|https?:)/.test(f.src) ? f.src : `files/${f.src}`);
export const list = async () => JSON.parse(document.getElementById('list').textContent);
export const live = () => {};
export const asked = null;
export const keep = () => {};
