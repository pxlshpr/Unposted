// Where the posts come from when the tool runs on a computer: the folder it was started with, through its own little server.

export const own = false;
export const src = (f) => (/^(blob:|data:|https?:)/.test(f.src) ? f.src : `files/${f.src.split('/').map(encodeURIComponent).join('/')}${f.src.endsWith('/') ? '' : `?${f.v ?? ''}`}`);
export const list = async () => (await fetch('list', { cache: 'no-store' })).json();
/** fn: called each time something in the folder has changed. */
export const live = (fn) => { try { new EventSource('live').onmessage = fn; } catch { /* a copy without its server: nothing changes under it */ } };
/** The command line has opened it, out of sight, and wants pictures of some views (--picture). */
export const asked = location.search === '?picture' && (() => import('./picture.js'));
export const keep = (picks) => fetch('picks', { method: 'POST', body: JSON.stringify({ picks }) }).catch(() => {});
