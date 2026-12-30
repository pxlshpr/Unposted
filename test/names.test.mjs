// The tool's own look and Instagram's screens live on one page: a class of the one that the other uses too would dress it wrongly.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const file = (f) => readFileSync(new URL(`../web/${f}`, import.meta.url), 'utf8');
const inStyles = (css) => [...css.replace(/\/\*[\s\S]*?\*\/|url\([^)]*\)|\{[^{}]*\}/g, ' ').matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]);
const inMarkup = (js) => [...js.matchAll(/class(?:Name)?=["'`]([^"'`]*)["'`]/g)].flatMap((m) => m[1].replace(/\$\{[^}]*\}/g, ' ').split(/\s+/)).filter((c) => /^[a-zA-Z][\w-]*$/.test(c));
const TOGETHER = new Set(['slot', 'dusk', 'full', 'on', 'r', 'dark', 'light']);                          // what both mean the same by

const theirs = new Set([...inStyles(file('instagram.css')), ...inMarkup(file('instagram.js')), ...inStyles(file('devices.css'))]), look = inStyles(file('look.css'));

test('no class of the tool’s is one of the screens’', () => {
  const ours = new Set([...look, ...inStyles(file('app.css')), ...inMarkup(file('app.js')), ...inMarkup(file('index.html'))]);
  assert.ok(theirs.size > 40 && ours.size > 40, `${theirs.size} and ${ours.size} found`);
  assert.deepEqual([...ours].filter((c) => theirs.has(c) && !TOGETHER.has(c)), []);
});

test('nor one of the page’s that explains it, and none of those means something in the look already', () => {
  const page = new Set([...inStyles(file('../demo/about.css')), ...inMarkup(file('../demo/about.html')), ...inMarkup(file('../demo/about.js'))]);
  assert.ok(page.size > 40, `${page.size} found`);
  assert.deepEqual([...page].filter((c) => theirs.has(c) && !TOGETHER.has(c)), []);
  const SHARED = new Set(['slot', 'dusk', 'on', 'bad', 'go', 'second', 'devices', 'screens', 'ab', 'slide', 'pull', 'crew', 'shape', 'at-device', 'at-line', 'at-pill']);        // the controls themselves
  assert.deepEqual([...page].filter((c) => look.includes(c) && !SHARED.has(c)), []);
});
