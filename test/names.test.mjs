// The tool's own look and Instagram's screens live on one page: a class of the one that the other uses too would dress it wrongly.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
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

test('what one file has from another it has asked for: a name that is forgotten may be the browser’s own, and does something else', () => {
  const files = readdirSync(new URL('../web/', import.meta.url)).filter((f) => f.endsWith('.js') && f !== 'flick.js'), bare = (s) => s.replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, ' ');
  const code = new Map(files.map((f) => [f, bare(file(f))])), given = new Set([...code.values()].flatMap((s) => [...s.matchAll(/^export (?:async )?(?:function\*?|const|let|class) ([\w$]+)/gm)].map((m) => m[1])));
  assert.ok(given.size > 60, `${given.size} found`);
  for (const [f, s] of code) {
    const asked = new Set([...s.matchAll(/import \{([^}]*)\}/g)].flatMap((m) => m[1].split(',').map((n) => n.trim().split(/ as /).at(-1))));
    const missing = [...given].filter((n) => !asked.has(n) && new RegExp(`(?<![.\\w$'"\`])${n}\\(`).test(s) && !new RegExp(`(?:function\\*? |const |let |var |class |[{,(]\\s*)${n}\\b(?!\\()|\\b${n} = |(?:function\\*?|get|set) ${n}\\b|^\\s*(?:static |async |#)*${n}\\([^)]*\\) \\{`, 'm').test(s));
    assert.deepEqual(missing, [], f);
  }
});
