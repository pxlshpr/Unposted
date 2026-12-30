// Makes the film: node make.mjs OUT.mp4 [--scale 3] [--from 0 --to 60] [--at-once 3]     scale 3 is 1080 by 1920; from and to in seconds
//                 node make.mjs OUT.png --still 12.5                                       one picture of it
// Needs ffmpeg for the bakery's own film, and npm install in this folder. CHROME: a Chrome of your own; without it Remotion fetches one.
import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { read } from '../lib/read.mjs';

const { values: o, positionals: [out] } = parseArgs({ allowPositionals: true, options: { scale: { type: 'string', default: '3' }, from: { type: 'string' }, to: { type: 'string' }, still: { type: 'string' }, 'at-once': { type: 'string', default: '3' } } });
if (!out) { console.error('node make.mjs OUT.mp4 [--scale 3] [--from 0 --to 60] [--at-once 3], or OUT.png --still 12.5'); process.exit(2); }

const here = fileURLToPath(new URL('.', import.meta.url)), bakery = join(here, '../examples/bakery'), work = mkdtempSync(join(tmpdir(), 'unposted-film-')), files = join(work, 'public');
cpSync(bakery, files, { recursive: true });
copyFileSync(join(here, '../web/ship.svg'), join(files, 'ship.svg'));
mkdirSync(join(files, 'reel'));
execFileSync('ffmpeg', ['-v', 'error', '-i', join(bakery, 'waves-reel.mp4'), '-frames:v', '120', '-q:v', '2', join(files, 'reel/%03d.jpg')]);      // the film in the film, as pictures

const { root: _, left: __, ...list } = await read([bakery]), inputProps = { list, reel: { fps: 30, pics: readdirSync(join(files, 'reel')).sort().map((f) => `reel/${f}`) } };
const same = { inputProps, browserExecutable: process.env.CHROME || null, chromiumOptions: { gl: 'angle' }, logLevel: 'error' };
const serveUrl = await bundle({ entryPoint: join(here, 'index.jsx'), publicDir: files, outDir: join(work, 'site'), onProgress: () => {} });
const composition = await selectComposition({ serveUrl, id: 'film', ...same }), fps = composition.fps, scale = Number(o.scale), started = Date.now();
if (o.still != null) await renderStill({ serveUrl, composition, output: resolve(out), frame: Math.round(Number(o.still) * fps), scale, ...same });
else {
  const range = o.from != null || o.to != null ? [Math.round(Number(o.from ?? 0) * fps), Math.min(composition.durationInFrames, Math.round(Number(o.to ?? 1e6) * fps)) - 1] : null;
  let said = 0;
  await renderMedia({ serveUrl, composition, outputLocation: resolve(out), codec: 'h264', pixelFormat: 'yuv420p', colorSpace: 'bt709', crf: 14, imageFormat: 'jpeg', jpegQuality: 96, muted: true, scale, frameRange: range, concurrency: Number(o['at-once']), ...same,
    onProgress: ({ progress }) => { if (progress - said >= 0.1) { said = progress; console.log(`${Math.round(progress * 100)} %, ${Math.round((Date.now() - started) / 1000)} s`); } } });
}
rmSync(work, { recursive: true, force: true });
console.log(`${resolve(out)}, in ${Math.round((Date.now() - started) / 1000)} s`);
