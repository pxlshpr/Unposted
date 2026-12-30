// The width and height of a picture or a film, read from its first bytes. No dependencies. And a word in the pictures that Unposted makes itself, so
// that one that lies among the posts isn't taken for a post.

import { open } from 'node:fs/promises';

const WORD = Buffer.from('Software\0Unposted');
const own = (b) => b.subarray(0, 4096).includes(WORD);
/** A PNG or a JPEG that says who made it, right behind its beginning. */
export function signed(b) {
  if (b[0] === 0xff) { const at = 4 + b.readUInt16BE(4); return Buffer.concat([b.subarray(0, at), Buffer.from([0xff, 0xfe, 0, WORD.length + 2]), WORD, b.subarray(at)]); }
  const chunk = Buffer.concat([Buffer.alloc(4), Buffer.from('tEXt'), WORD, Buffer.alloc(4)]), at = 33;                         // behind the PNG's name and its head
  chunk.writeUInt32BE(WORD.length, 0);
  let crc = -1;
  for (const x of chunk.subarray(4, 8 + WORD.length)) { crc ^= x; for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0); }
  chunk.writeUInt32BE((crc ^ -1) >>> 0, 8 + WORD.length);
  return Buffer.concat([b.subarray(0, at), chunk, b.subarray(at)]);
}

/** { w, h }, or { own: true } for a picture that Unposted has made, or null when it can't be read. */
export async function size(file) {
  const f = await open(file, 'r');
  try {
    const stat = await f.stat(), head = Buffer.alloc(Math.min(stat.size, 65536));
    await f.read(head, 0, head.length, 0);
    if (own(head)) return { own: true };
    return png(head) ?? gif(head) ?? webp(head) ?? svg(head) ?? (await jpeg(f, stat.size, head)) ?? (await mp4(f, stat.size, head)) ?? avif(head);
  } finally {
    await f.close();
  }
}

const png = (b) => (b.length > 24 && b.readUInt32BE(0) === 0x89504e47 ? { w: b.readUInt32BE(16), h: b.readUInt32BE(20) } : null);
const gif = (b) => (b.toString('latin1', 0, 3) === 'GIF' ? { w: b.readUInt16LE(6), h: b.readUInt16LE(8) } : null);

function webp(b) {
  if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return null;
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  if (kind === 'VP8L') {
    const n = b.readUInt32LE(21);
    return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 };
  }
  return null;
}

function svg(b) {
  const s = b.toString('utf8', 0, 4096), tag = s.match(/<svg\b[^>]*>/i)?.[0];
  if (!tag) return null;
  const n = (k) => Number(tag.match(new RegExp(`\\s${k}=["']([\\d.]+)(?:px)?["']`))?.[1]);
  const box = tag.match(/viewBox=["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/);
  if (n('width') && n('height')) return { w: n('width'), h: n('height') };
  return box ? { w: Number(box[1]), h: Number(box[2]) } : null;
}

// A JPEG says its size somewhere behind its other parts, and turned on its side when a phone took it.
async function jpeg(f, end, head) {
  if (head[0] !== 0xff || head[1] !== 0xd8) return null;
  let at = 2, turned = false;
  const b = Buffer.alloc(4096);
  while (at < end) {
    const { bytesRead } = await f.read(b, 0, b.length, at);
    if (bytesRead < 9 || b[0] !== 0xff) return null;
    const mark = b[1], len = b.readUInt16BE(2);
    if (mark === 0xe1 && b.toString('latin1', 4, 8) === 'Exif') turned = sideways(b.subarray(10, bytesRead));
    if (mark >= 0xc0 && mark <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mark)) {
      const h = b.readUInt16BE(5), w = b.readUInt16BE(7);
      return turned ? { w: h, h: w } : { w, h };
    }
    at += 2 + len;
  }
  return null;
}
function sideways(t) {
  try {
    const le = t.toString('latin1', 0, 2) === 'II', u16 = (i) => (le ? t.readUInt16LE(i) : t.readUInt16BE(i)), u32 = (i) => (le ? t.readUInt32LE(i) : t.readUInt32BE(i));
    const at = u32(4), n = u16(at);
    for (let i = 0; i < n; i++) if (u16(at + 2 + i * 12) === 0x112) return u16(at + 10 + i * 12) >= 5;
  } catch {}
  return false;
}

// MP4 and MOV: the largest picture track in `moov`, turned as its matrix says.
async function mp4(f, end, head) {
  if (head.toString('latin1', 4, 8) !== 'ftyp') return null;
  let at = 0;
  const b = Buffer.alloc(16);
  while (at < end) {
    if ((await f.read(b, 0, 16, at)).bytesRead < 8) return null;
    let len = b.readUInt32BE(0);
    if (len === 1) len = Number(b.readBigUInt64BE(8));
    if (len === 0) len = end - at;
    if (b.toString('latin1', 4, 8) === 'moov') {
      const m = Buffer.alloc(Math.min(len, 16e6));
      await f.read(m, 0, m.length, at);
      let best = null;
      for (let i = m.indexOf('tkhd'); i > 0; i = m.indexOf('tkhd', i + 4)) {
        const v = m[i + 4], q = i + 4 + (v === 1 ? 88 : 76), w = m.readUInt32BE(q) / 65536, h = m.readUInt32BE(q + 4) / 65536;
        const side = Math.abs(m.readInt32BE(q - 32)) > 0;          // the matrix's b: not 0 when the film lies on its side
        if (w && h && w * h > (best ? best.w * best.h : 0)) best = side ? { w: h, h: w } : { w, h };
      }
      return best;
    }
    if (len < 8) return null;
    at += len;
  }
  return null;
}

function avif(b) {
  const i = b.indexOf('ispe');
  return i > 0 ? { w: b.readUInt32BE(i + 8), h: b.readUInt32BE(i + 12) } : null;
}
