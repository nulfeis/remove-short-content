import test from 'node:test';
import assert from 'node:assert/strict';
import '../extension/src/platforms.js';
import '../extension/src/shorts-url.js';
import '../extension/src/reels-url.js';

const { RSC } = globalThis;
const ID = 'abc_DEF-123';

test('only Shorts and Reels are hidden by default', () => {
  assert.deepEqual(RSC.defaults(), {
    'youtube.shorts': true,
    'youtube.thumbnails': false,
    'youtube.homeFeed': false,
    'youtube.related': false,
    'youtube.comments': false,
    'instagram.reels': true,
    'instagram.stories': false,
    'instagram.homeFeed': false,
    'instagram.explore': false,
  });
});

test('stored settings override the defaults', async () => {
  const storage = { get: async (defaults) => ({ ...defaults, 'youtube.shorts': false }) };
  const settings = await RSC.loadSettings(storage);
  assert.equal(settings['youtube.shorts'], false);
  assert.equal(settings['youtube.comments'], false);
});

test('defaults are used when storage fails', async () => {
  const storage = { get: async () => { throw new Error('unavailable'); } };
  assert.deepEqual(await RSC.loadSettings(storage), RSC.defaults());
});

test('Shorts URLs give their video ID', () => {
  for (const url of [
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/shorts/${ID}/`,
    `https://www.youtube.com/shorts/${ID}?feature=share`,
    `/shorts/${ID}`,
  ]) assert.equal(RSC.shortsId(url), ID, url);
});

test('other URLs give no ID', () => {
  for (const url of [
    `https://www.youtube.com/watch?v=${ID}`,
    'https://www.youtube.com/shorts/',
    'https://www.youtube.com/shorts/too-short',
    'https://www.youtube.com/@channel/shorts',
    `https://example.com/shorts/${ID}`,
    'http://[',
  ]) assert.equal(RSC.shortsId(url), null, url);
});

test('the Reels feeds lead to a page without them', () => {
  for (const [url, target] of [
    ['https://www.instagram.com/reels/', '/'],
    ['https://www.instagram.com/reels', '/'],
    ['https://www.instagram.com/reels/audio/28902130652781918/', '/'],
    [`https://www.instagram.com/reels/${ID}/?igsh=x`, `/reel/${ID}/`],
    ['https://www.instagram.com/some.user/reels/', '/some.user/'],
  ]) assert.equal(RSC.withoutReels(url), target, url);
});

test('other Instagram pages are left alone', () => {
  for (const url of [
    'https://www.instagram.com/',
    `https://www.instagram.com/reel/${ID}/`,
    `https://www.instagram.com/some.user/reel/${ID}/`,
    `https://www.instagram.com/p/${ID}/`,
    'https://www.instagram.com/some.user/',
    'https://www.instagram.com/explore/',
  ]) assert.equal(RSC.withoutReels(url), null, url);
});

test('the page that replaces a Reels feed is not replaced again', () => {
  for (const path of ['/reels/', `/reels/${ID}/`, '/some.user/reels/']) {
    const target = RSC.withoutReels(`https://www.instagram.com${path}`);
    assert.equal(RSC.withoutReels(`https://www.instagram.com${target}`), null, path);
  }
});
