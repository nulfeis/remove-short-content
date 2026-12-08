import test from 'node:test';
import assert from 'node:assert/strict';
import '../extension/src/platforms.js';
import '../extension/src/shorts-url.js';

const { RSC } = globalThis;
const ID = 'abc_DEF-123';
const WATCH = `https://www.youtube.com/watch?v=${ID}`;

test('only Shorts is hidden by default', () => {
  assert.deepEqual(RSC.defaults(), {
    'youtube.shorts': true,
    'youtube.thumbnails': false,
    'youtube.homeFeed': false,
    'youtube.related': false,
    'youtube.comments': false,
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

test('Shorts URLs become watch URLs', () => {
  for (const url of [
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/shorts/${ID}/`,
    `https://www.youtube.com/shorts/${ID}?feature=share`,
    `/shorts/${ID}`,
  ]) assert.equal(RSC.shortsToWatch(url), WATCH, url);
});

test('other URLs are left alone', () => {
  for (const url of [
    WATCH,
    'https://www.youtube.com/shorts/',
    'https://www.youtube.com/shorts/too-short',
    'https://www.youtube.com/@channel/shorts',
    `https://example.com/shorts/${ID}`,
    'http://[',
  ]) assert.equal(RSC.shortsToWatch(url), null, url);
});
