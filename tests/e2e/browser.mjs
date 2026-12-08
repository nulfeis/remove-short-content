// Loads the extension in a temporary browser profile, for the live checks.
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const extensionPath = fileURLToPath(new URL('../../extension', import.meta.url));
const profile = await mkdtemp(join(tmpdir(), 'rsc-e2e-'));
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failures = 0;

export function check(name, ok, detail = '') {
  if (!ok) failures += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || !detail ? '' : ` (${detail})`}`);
}

export async function launch() {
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
    // Sites pick their layout by width, so do not depend on the real window.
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

export const count = (selector) => `document.querySelectorAll(${JSON.stringify(selector)}).length`;
export const visible = (selector) =>
  `[...document.querySelectorAll(${JSON.stringify(selector)})]` +
  `.filter((e) => e.checkVisibility({ visibilityProperty: true }) && e.getClientRects().length).length`;

export async function expectHidden(page, name, selector) {
  const found = await page.until(`${count(selector)} > 0`);
  check(`${name}: present in the page`, found, 'not served, nothing to verify');
  check(`${name}: hidden`, await page.until(`${visible(selector)} === 0`, 3000));
}

// Removes the profile and reports the result.
export async function finish() {
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  console.log(failures ? `\n${failures} checks failed` : '\nAll checks passed');
  process.exitCode = failures ? 1 : 0;
}
