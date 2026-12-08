// Loads the extension in a temporary browser profile and checks live YouTube.
// Usage: BROWSER_BIN=chromium npm run test:e2e (HEADED=1 shows the window)
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const extensionPath = fileURLToPath(new URL('../../extension', import.meta.url));
const profile = await mkdtemp(join(tmpdir(), 'rsc-e2e-'));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failures = 0;

function check(name, ok, detail = '') {
  if (!ok) failures += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || !detail ? '' : ` (${detail})`}`);
}

async function launch() {
  const browser = spawn(
    process.env.BROWSER_BIN ?? 'brave',
    [
      ...(process.env.HEADED ? [] : ['--headless=new']),
      '--no-first-run', '--mute-audio', '--lang=en-US', '--window-size=1400,1400',
      '--remote-debugging-pipe', '--enable-unsafe-extension-debugging',
      `--user-data-dir=${profile}`, 'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
  );
  const waiting = new Map();
  const exited = new Promise((resolve) => {
    browser.once('exit', (code, signal) => {
      for (const settle of waiting.values()) {
        settle({ error: { message: `browser exited (${signal ?? code})` } });
      }
      resolve();
    });
  });
  // Closing the browser resets its pipes; the exit handler reports real failures.
  for (const pipe of [browser.stdio[3], browser.stdio[4]]) pipe.on('error', () => {});
  let nextId = 0;
  let buffer = '';
  browser.stdio[4].setEncoding('utf8').on('data', (chunk) => {
    const messages = (buffer + chunk).split('\0');
    buffer = messages.pop();
    for (const raw of messages) {
      const message = JSON.parse(raw);
      waiting.get(message.id)?.(message);
      waiting.delete(message.id);
    }
  });
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = ++nextId;
      const timer = setTimeout(() => reject(new Error(`${method} timed out`)), 30_000);
      waiting.set(id, ({ result, error }) => {
        clearTimeout(timer);
        if (error) reject(new Error(`${method}: ${error.message}`));
        else resolve(result);
      });
      browser.stdio[3].write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
    });

  async function open(url, width = 1400) {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const page = {
      goto: (to) => send('Page.navigate', { url: to }, sessionId),
      async run(expression) {
        const { result, exceptionDetails } = await send(
          'Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId,
        );
        if (exceptionDetails) throw new Error(exceptionDetails.exception?.description);
        return result.value;
      },
      async until(expression, ms = 20_000) {
        for (const end = Date.now() + ms; Date.now() < end; await sleep(250)) {
          if (await page.run(expression).catch(() => false)) return true;
        }
        return false;
      },
      async screenshot(file) {
        const { data } = await send('Page.captureScreenshot', {}, sessionId);
        await writeFile(file, data, 'base64');
      },
    };
    // YouTube picks its layout by width, so do not depend on the real window.
    await send(
      'Emulation.setDeviceMetricsOverride',
      { width, height: 1000, deviceScaleFactor: 1, mobile: false }, sessionId,
    );
    await page.goto(url);
    return page;
  }

  const { id } = await send('Extensions.loadUnpacked', { path: extensionPath });
  const popup = await open(`chrome-extension://${id}/popup/popup.html`);
  await popup.until(`document.querySelector('#platforms input')`);
  return {
    open,
    popup,
    toggle: (key) => popup.run(`document.querySelector('input[name="${key}"]').click()`),
    async close() {
      await send('Browser.close').catch(() => {});
      await exited;
    },
  };
}

const count = (selector) => `document.querySelectorAll(${JSON.stringify(selector)}).length`;
const visible = (selector) =>
  `[...document.querySelectorAll(${JSON.stringify(selector)})]` +
  `.filter((e) => e.checkVisibility({ visibilityProperty: true }) && e.getClientRects().length).length`;

const SHORT = 'a[href^="/shorts/"]:not([href="/shorts/"])'; // Videos, not the menu link.
const CHIP = '[data-rsc-shorts-chip]';
const SEARCH = 'https://www.youtube.com/results?search_query=cooking+shorts';

async function expectHidden(page, name, selector) {
  const found = await page.until(`${count(selector)} > 0`);
  check(`${name}: present in the page`, found, 'not served, nothing to verify');
  check(`${name}: hidden`, await page.until(`${visible(selector)} === 0`, 3000));
}

async function expectPlayer(page, name, link) {
  const ok = await page.until(`location.pathname === '/watch'`);
  const state = `[location.href, document.readyState, document.title].join(' | ')`;
  check(name, ok, ok ? '' : `${link} ended at ${await page.run(state).catch(String)}`);
}

const summary = `document.querySelector('#summary').textContent.trim()`;
const ground = `getComputedStyle(document.body).backgroundColor`;

let browser = await launch();
try {
  const { popup } = browser;
  const light = await popup.run(ground);
  check('popup counts what is hidden', (await popup.run(summary)) === '1 of 5 hidden', await popup.run(summary));
  await popup.run(`document.querySelector('#settings-button').click()`);
  check('the gear opens the settings', await popup.run(`document.querySelector('#settings').matches(':popover-open')`));
  await popup.run(`document.querySelector('#dark').click()`);
  check('dark mode applies', await popup.until(`${ground} !== '${light}'`, 3000));
  await popup.run(`document.querySelector('#english').click()`);
  check('the popup changes to Spanish', await popup.until(`${summary} === '1 de 5 ocultos'`, 3000));

  const search = await browser.open(SEARCH);
  await expectHidden(search, 'search results', SHORT);
  await expectHidden(search, 'search filter', CHIP);
  await expectHidden(search, 'side menu', 'ytd-guide-entry-renderer a[title="Shorts"]');
  const narrow = await browser.open('https://www.youtube.com/', 1000);
  await expectHidden(narrow, 'compact side menu', 'ytd-mini-guide-entry-renderer a[title="Shorts"]');
  const short = await search.run(`document.querySelector(${JSON.stringify(SHORT)}).pathname`);

  const channel = await browser.open('https://www.youtube.com/@MrBeast/shorts');
  await expectHidden(channel, 'channel videos', SHORT);
  await expectHidden(channel, 'channel tab', 'yt-tab-shape[tab-title="Shorts"]');

  const direct = await browser.open(`https://www.youtube.com${short}`);
  await expectPlayer(direct, 'direct link opens the regular player', short);
  // In some sessions YouTube answers /watch with a redirect back to the Short,
  // keeping app=desktop. Opening that URL reproduces it in any session.
  const returned = await browser.open('https://www.youtube.com/');
  await returned.until(`${count('ytd-app')} > 0`);
  await returned.goto(`https://www.youtube.com${short}?app=desktop`);
  await expectPlayer(returned, 'a Short sent back by YouTube opens the regular player', short);
  await sleep(2000);
  await returned.run('history.back()');
  await sleep(4000);
  const path = await returned.run('location.pathname');
  const atHome = await returned.run(`${visible('ytd-browse[page-subtype="home"]')} > 0`);
  check('going back shows the home page', path === '/' && atHome, `${path}, home visible: ${atHome}`);
  await search.run(`document.querySelector(${JSON.stringify(SHORT)}).click()`);
  await expectPlayer(search, 'internal link opens the regular player', short);

  await sleep(9000);
  check('the player stays open', await search.run(`location.pathname === '/watch'`));

  await search.goto(SEARCH);
  await search.until(`${count(SHORT)} > 0`);
  await browser.toggle('youtube.shorts');
  check('Shorts return without reloading', await search.until(`${visible(SHORT)} > 0`, 5000));
  await direct.goto(`https://www.youtube.com${short}`);
  await sleep(5000);
  check('Shorts links work when turned off', await direct.run(`location.pathname.startsWith('/shorts/')`));
  await browser.toggle('youtube.shorts');
  check('Shorts hide again without reloading', await search.until(`${visible(SHORT)} === 0`, 5000));
  await expectPlayer(direct, 'an open Short is redirected', short);

  const watch = await browser.open('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  await watch.until(`${count('#related yt-lockup-view-model')} > 0`);
  await sleep(5000);

  // A new profile gets an empty home page until it has watched something, and
  // the Shorts shelf is only rendered after scrolling.
  const home = await browser.open('https://www.youtube.com/');
  // YouTube does not include it in every response, so try a few times.
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    await home.until(`${count('ytd-rich-item-renderer')} > 0`);
    if (await home.until(`(scrollBy(0, 500), ${count(SHORT)} > 0)`, 10_000)) break;
    if (attempt < 4) await home.goto('https://www.youtube.com/');
  }
  await expectHidden(home, 'home', SHORT);
  if (process.env.SCREENSHOT) await home.screenshot(`${process.env.SCREENSHOT}-home.png`);

  for (const [key, page, selector] of [
    ['youtube.homeFeed', home, 'ytd-browse[page-subtype="home"] ytd-rich-grid-renderer'],
    ['youtube.thumbnails', watch, '#related yt-thumbnail-view-model img'],
    ['youtube.related', watch, 'ytd-watch-flexy #related'],
    ['youtube.comments', watch, 'ytd-watch-flexy ytd-comments'],
  ]) {
    check(`${key}: visible by default`, await page.until(`${visible(selector)} > 0`));
    await browser.toggle(key);
    check(`${key}: hides`, await page.until(`${visible(selector)} === 0`, 5000));
    await browser.toggle(key);
    check(`${key}: returns`, await page.until(`${visible(selector)} > 0`, 5000));
  }

  const videos = await browser.open('https://www.youtube.com/@MrBeast/videos');
  const CARD = 'ytd-rich-item-renderer:has(yt-lockup-view-model)';
  const cards = `[...document.querySelectorAll('${CARD}')].slice(0, 6).map((e) => e.getBoundingClientRect())`;
  const columns = `new Set(${cards}.map((r) => Math.round(r.x))).size`;
  await videos.until(`${count(CARD)} > 5 && ${columns} > 1`);
  const before = await videos.run(`${cards}[0].height`);
  await browser.toggle('youtube.thumbnails');
  check('without thumbnails, videos are a list', await videos.until(`${columns} === 1`, 5000));
  const after = await videos.run(`${cards}[0].height`);
  check('without thumbnails, cards shrink', after > 0 && after < before / 2, `${before} -> ${after}`);
  check('without thumbnails, durations stay', await videos.until(`${visible(`${CARD} badge-shape`)} > 5`, 5000));
  check('without thumbnails, the player stays', (await watch.run(visible('#movie_player'))) === 1);
  await browser.toggle('youtube.thumbnails');

  if (process.env.SCREENSHOT) await browser.popup.screenshot(`${process.env.SCREENSHOT}-popup.png`);

  await browser.toggle('youtube.comments');
  await sleep(1000);
  await browser.close();
  browser = await launch();
  const state = await browser.popup.run(
    `[...document.querySelectorAll('#platforms input:checked')].map((i) => i.name).join()`,
  );
  check('settings survive a restart', state === 'youtube.shorts,youtube.comments', state);
  check('the counter survives a restart', (await browser.popup.run(summary)) === '2 de 5 ocultos');
  check('the language survives a restart', (await browser.popup.run(`document.documentElement.lang`)) === 'es');
  await browser.popup.run(`document.querySelector('#english').click()`);
  check('dark mode survives a restart', (await browser.popup.run(ground)) !== light);
  for (const key of ['youtube.thumbnails', 'youtube.homeFeed', 'youtube.related']) await browser.toggle(key);
  check('popup says when everything is hidden', await browser.popup.until(`${summary} === 'All quiet'`, 3000));
} finally {
  await browser.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

console.log(failures ? `\n${failures} checks failed` : '\nAll checks passed');
process.exitCode = failures ? 1 : 0;
