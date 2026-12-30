// The tool's own look and Instagram's screens live on one page: a class of the one that the other uses too would dress it wrongly.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const file = (f) => readFileSync(new URL(`../web/${f}`, import.meta.url), 'utf8');
const inStyles = (css) => [...css.replace(/\/\*[\s\S]*?\*\/|url\([^)]*\)|\{[^{}]*\}/g, ' ').matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]);
const inMarkup = (js) => [...js.matchAll(/class(?:Name)?=["'`]([^"'`]*)["'`]/g)].flatMap((m) => m[1].replace(/\$\{[^}]*\}/g, ' ').split(/\s+/)).filter((c) => /^[a-zA-Z][\w-]*$/.test(c));
const TOGETHER = new Set(['slot', 'dusk', 'full', 'on', 'r', 'dark', 'light']);                          // what both mean the same by

test('no class of the tool’s is one of the screens’', () => {
  const theirs = new Set([...inStyles(file('instagram.css')), ...inMarkup(file('instagram.js')), ...inStyles(file('devices.css'))]);
  const ours = new Set([...inStyles(file('look.css')), ...inStyles(file('app.css')), ...inMarkup(file('app.js')), ...inMarkup(file('index.html'))]);
  assert.ok(theirs.size > 40 && ours.size > 40, `${theirs.size} and ${ours.size} found`);
  assert.deepEqual([...ours].filter((c) => theirs.has(c) && !TOGETHER.has(c)), []);
});
