// The rules that make posts out of files: the same ones for a folder on a computer and for what is put into the page in a browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { slug, sort } from '../web/sort.js';

const POST = [1080, 1350], STORY = [1080, 1920];
const f = (path, [w, h] = POST) => ({ path, src: path, w, h, film: /\.(mp4|mov)$|\/$/.test(path), v: 1 });
const said = (files, whole) => sort(files, whole).map((d) => [d.id, d.name, ...['post', 'story', 'reel'].map((k) => d[k]?.files.map((x) => x.src).join(' + ') ?? '')]);

test('its shape says what a picture is; a film that stands is a reel, and a story too', () => {
  assert.deepEqual(said([f('loaf.png'), f('sea.png', STORY), f('waves.mp4', STORY), f('low.jpg', [1200, 628])]), [
    ['loaf', 'Loaf', 'loaf.png', '', ''], ['low', 'Low', 'low.jpg', '', ''], ['sea', 'Sea', '', 'sea.png', ''], ['waves', 'Waves', '', 'waves.mp4', 'waves.mp4'],
  ]);
});

test('names that belong together are one design, and a number behind the kind makes it one to swipe through', () => {
  assert.deepEqual(said([f('loop-story.png', STORY), f('loop-post.png'), f('bib-post-2.png'), f('bib-post-10.png'), f('bib-post-1.png')]), [
    ['bib', 'Bib', 'bib-post-1.png + bib-post-2.png + bib-post-10.png', '', ''], ['loop', 'Loop', 'loop-post.png', 'loop-story.png', ''],
  ]);
});

test('without a kind a number is a part of the name', () => {
  assert.deepEqual(said([f('loaf 1.png'), f('loaf 2.png')]).map(([id]) => id), ['loaf-1', 'loaf-2']);
});

test('a folder is one design, whatever its files are called', () => {
  assert.deepEqual(said([f('two loaves/1.png'), f('two loaves/2.png'), f('two loaves/tall.png', STORY)]), [['two-loaves', 'Two loaves', 'two loaves/1.png + two loaves/2.png', 'two loaves/tall.png', '']]);
});

test('of several versions only the newest is shown', () => {
  assert.deepEqual(said([f('loaf-v2.png'), f('loaf-v10.png'), f('loaf.png')]), [['loaf', 'Loaf', 'loaf-v10.png', '', '']]);
});

test('a film that Flick has turned into a folder is one file', () => {
  assert.deepEqual(said([f('waves/', STORY), f('sea/waves/', STORY)]), [['sea', 'Sea', '', 'sea/waves/', 'sea/waves/'], ['waves', 'Waves', '', 'waves/', 'waves/']]);
});

test('the account’s own face, a logo, and what is too small to be a post are left out', () => {
  assert.deepEqual(said([f('avatar.png', [400, 400]), f('logo-dark.png', [900, 900]), f('dot.png', [32, 32]), f('loaf.png')]).map(([id]) => id), ['loaf']);
});

test('a file with nothing but its kind for a name is called as its folder is', () => {
  assert.deepEqual(said([f('post.png'), f('story.png', STORY)], 'Low tide'), [['low-tide', 'Low tide', 'post.png', 'story.png', '']]);
});

test('of several kinds in a name the last one counts', () => {
  assert.deepEqual(said([f('feed-loaf-story.png', STORY), f('feed-loaf-post.png')]), [['feed-loaf', 'Feed loaf', 'feed-loaf-post.png', 'feed-loaf-story.png', '']]);
});

test('an address can be made of any name', () => {
  assert.equal(slug('Crème brûlée, №2!'), 'creme-brulee-no2');
  assert.equal(slug('خبز البحر'), 'خبز-البحر');
  assert.equal(slug('ހަފްތާ 7'), 'ހަފްތާ-7');
  assert.equal(slug('!!!'), 'post');
});
