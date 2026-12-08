# Remove Short Content Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a browser extension that removes YouTube Shorts, with per-platform settings in a popup.

**Architecture:** A shared registry defines every option. The popup writes to `chrome.storage.local`; a service worker toggles a network redirect and a content script mirrors the settings as attributes on `<html>`, which the CSS uses to hide elements.

**Tech Stack:** Manifest V3, plain JavaScript/CSS/HTML, `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-08-remove-short-content-design.md`

## Global Constraints

- No runtime dependencies and no build step. Everything the browser loads lives in `extension/`.
- Access only to `https://www.youtube.com/*`. No analytics, servers or remote code.
- Only `youtube.shorts` is on by default.
- Changes apply with one click and without reloading YouTube.
- Instagram appears as "coming soon", without switches.
- Popup in English and Spanish, with English as fallback.
- Commits use the repository's configured `noreply` address.

## Selector evidence

Observed on live, signed-out YouTube on 2026-12-08: `ytd-rich-shelf-renderer[is-shorts]` (home), `grid-shelf-view-model` with `ytm-shorts-lockup-view-model` (search), `yt-tab-shape[tab-title="Shorts"]` (channel), `a[title="Shorts"]` (side menu). The search chip has no identifying attribute, so it is matched by text. `ytd-reel-shelf-renderer`, the mini guide and the older `ytd-*-video-renderer` selectors cover layouts not seen in that session.

## Changes made during implementation

The code blocks below are the original plan. The repository is the source of truth. Checks on live YouTube led to these changes:

- Some sessions answer `/watch` with a redirect back to the Short, which caused a redirect loop. The redirect now adds `app=desktop`, a second rule lets the returned URL through, and `extension/src/youtube-page.js` opens the video with YouTube's internal navigation.
- `RSC.shortsToWatch` became `RSC.shortsId`, because callers need the ID.
- The back button skips Shorts.
- The compact side menu is matched through its link.

---

### Task 1: Settings registry and URL conversion

**Files:**
- Create: `package.json`, `.gitignore`, `extension/src/platforms.js`, `extension/src/shorts-url.js`
- Test: `tests/core.test.js`

**Interfaces:**
- Produces: `RSC.platforms: {id, nameKey, options: {key, labelKey, default}[]}[]`, `RSC.defaults(): Record<string, boolean>`, `RSC.loadSettings(storageArea): Promise<Record<string, boolean>>`, `RSC.shortsToWatch(href: string): string | null`. All hang from `globalThis.RSC` because content scripts cannot be ES modules.

- [ ] **Step 1: Write the failing test**

```json file=package.json
{
  "name": "remove-short-content",
  "version": "1.0.0",
  "private": true,
  "description": "Browser extension that removes short-form content from YouTube",
  "license": "MIT",
  "type": "module",
  "scripts": {
    "test": "node --test tests/*.test.js",
    "test:e2e": "node tests/e2e/youtube.mjs"
  }
}
```

```text file=.gitignore
node_modules/
*.zip
```

```js file=tests/core.test.js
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
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL with `ERR_MODULE_NOT_FOUND`.

- [ ] **Step 3: Write the implementation**

```js file=extension/src/platforms.js
// Single source of truth for platforms and options. The popup is built from it.
globalThis.RSC ??= {};

RSC.platforms = [
  {
    id: 'youtube',
    nameKey: 'platformYoutube',
    options: [
      { key: 'youtube.shorts', labelKey: 'youtubeShorts', default: true },
      { key: 'youtube.thumbnails', labelKey: 'youtubeThumbnails', default: false },
      { key: 'youtube.homeFeed', labelKey: 'youtubeHomeFeed', default: false },
      { key: 'youtube.related', labelKey: 'youtubeRelated', default: false },
      { key: 'youtube.comments', labelKey: 'youtubeComments', default: false },
    ],
  },
  // A platform without options is shown as "coming soon".
  { id: 'instagram', nameKey: 'platformInstagram', options: [] },
];

RSC.defaults = () =>
  Object.fromEntries(
    RSC.platforms.flatMap(({ options }) => options.map((o) => [o.key, o.default])),
  );

RSC.loadSettings = async (storageArea) => {
  try {
    return await storageArea.get(RSC.defaults());
  } catch {
    return RSC.defaults();
  }
};
```

```js file=extension/src/shorts-url.js
globalThis.RSC ??= {};

// Returns the regular player URL for a Short, or null if it is not a Short.
RSC.shortsToWatch = (href) => {
  const origin = 'https://www.youtube.com';
  if (!URL.canParse(href, origin)) return null;
  const url = new URL(href, origin);
  const id = url.pathname.match(/^\/shorts\/([\w-]{11})\/?$/)?.[1];
  return url.origin === origin && id ? `${origin}/watch?v=${id}` : null;
};
```

- [ ] **Step 4: Run `npm test`.** Expected: 5 tests PASS.
- [ ] **Step 5: Commit** with `feat: add settings registry and Shorts URL conversion`.

### Task 2: Extension, YouTube behavior and popup

**Files:**
- Create: `extension/manifest.json`, `extension/rules/youtube-shorts.json`, `extension/src/background.js`, `extension/src/youtube.js`, `extension/src/youtube.css`, `extension/popup/popup.{html,css,js}`, `extension/_locales/{en,es}/messages.json`
- Test: `tests/extension.test.js`

**Interfaces:**
- Consumes: everything Task 1 produces.
- Produces: ruleset id `youtube-shorts`; attributes `data-rsc-{shorts,thumbnails,home-feed,related,comments}="on|off"` on `<html>`; popup checkboxes whose `name` is the option key.

- [ ] **Step 1: Write the failing test**

```js file=tests/extension.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import '../extension/src/platforms.js';
import '../extension/src/shorts-url.js';

const { RSC } = globalThis;
const path = (file) => new URL(`../extension/${file}`, import.meta.url);
const json = (file) => JSON.parse(readFileSync(path(file), 'utf8'));

test('every file named in the manifest exists', () => {
  const m = json('manifest.json');
  const files = [
    m.background.service_worker,
    m.action.default_popup,
    ...m.content_scripts.flatMap((c) => [...c.js, ...c.css]),
    ...m.declarative_net_request.rule_resources.map((r) => r.path),
  ];
  for (const file of files) assert.ok(existsSync(path(file)), file);
});

test('the extension only has access to YouTube', () => {
  const m = json('manifest.json');
  assert.deepEqual(m.host_permissions, ['https://www.youtube.com/*']);
  assert.deepEqual(m.permissions.toSorted(), ['declarativeNetRequestWithHostAccess', 'storage']);
});

test('the network rule agrees with the URL conversion', () => {
  const [rule] = json('rules/youtube-shorts.json');
  const regex = new RegExp(rule.condition.regexFilter);
  const base = 'https://www.youtube.com';
  for (const url of [
    `${base}/shorts/abc_DEF-123`,
    `${base}/shorts/abc_DEF-123/`,
    `${base}/shorts/abc_DEF-123?feature=share`,
    `${base}/shorts/`,
    `${base}/shorts/too-short`,
    `${base}/@channel/shorts`,
    `${base}/watch?v=abc_DEF-123`,
  ]) {
    const id = url.match(regex)?.[1];
    const target = id ? rule.action.redirect.regexSubstitution.replace('\\1', id) : null;
    assert.equal(target, RSC.shortsToWatch(url), url);
  }
});

test('both languages translate every text', () => {
  const en = json('_locales/en/messages.json');
  const es = json('_locales/es/messages.json');
  assert.deepEqual(Object.keys(en).toSorted(), Object.keys(es).toSorted());
  const used = RSC.platforms.flatMap((p) => [p.nameKey, ...p.options.map((o) => o.labelKey)]);
  for (const key of [...used, 'comingSoon', 'extensionName', 'extensionDescription']) {
    assert.ok(en[key]?.message && es[key]?.message, key);
  }
});
```

- [ ] **Step 2: Run `npm test`.** Expected: the 4 new tests FAIL with `ENOENT`.

- [ ] **Step 3: Write the implementation**

```json file=extension/manifest.json
{
  "manifest_version": 3,
  "name": "__MSG_extensionName__",
  "description": "__MSG_extensionDescription__",
  "version": "1.0.0",
  "default_locale": "en",
  "minimum_chrome_version": "120",
  "permissions": ["storage", "declarativeNetRequestWithHostAccess"],
  "host_permissions": ["https://www.youtube.com/*"],
  "background": { "service_worker": "src/background.js" },
  "action": { "default_popup": "popup/popup.html" },
  "declarative_net_request": {
    "rule_resources": [
      { "id": "youtube-shorts", "enabled": true, "path": "rules/youtube-shorts.json" }
    ]
  },
  "content_scripts": [
    {
      "matches": ["https://www.youtube.com/*"],
      "js": ["src/platforms.js", "src/shorts-url.js", "src/youtube.js"],
      "css": ["src/youtube.css"],
      "run_at": "document_start"
    }
  ]
}
```

```json file=extension/rules/youtube-shorts.json
[
  {
    "id": 1,
    "priority": 1,
    "action": {
      "type": "redirect",
      "redirect": { "regexSubstitution": "https://www.youtube.com/watch?v=\\1" }
    },
    "condition": {
      "regexFilter": "^https://www\\.youtube\\.com/shorts/([A-Za-z0-9_-]{11})/?(?:[?#].*)?$",
      "resourceTypes": ["main_frame"]
    }
  }
]
```

```js file=extension/src/background.js
importScripts('platforms.js');

const RULESET = ['youtube-shorts'];
let pending = Promise.resolve();

// Runs one at a time so that quick toggles cannot finish out of order.
function syncRedirect() {
  pending = pending
    .then(async () => {
      const settings = await RSC.loadSettings(chrome.storage.local);
      await chrome.declarativeNetRequest.updateEnabledRulesets(
        settings['youtube.shorts']
          ? { enableRulesetIds: RULESET }
          : { disableRulesetIds: RULESET },
      );
    })
    .catch((error) => console.error('Could not update the Shorts redirect', error));
}

// Enabled rulesets are reset when the extension is updated.
chrome.runtime.onInstalled.addListener(syncRedirect);
chrome.runtime.onStartup.addListener(syncRedirect);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes['youtube.shorts']) syncRedirect();
});
```

```js file=extension/src/youtube.js
(() => {
  const PREFIX = 'youtube.';
  let settings = null; // Unknown until storage answers.

  function redirectIfShort() {
    const target = settings?.['youtube.shorts'] && RSC.shortsToWatch(location.href);
    if (target) location.replace(target);
  }

  // youtube.homeFeed -> <html data-rsc-home-feed="on|off">, which youtube.css reads.
  function apply() {
    for (const [key, enabled] of Object.entries(settings)) {
      if (!key.startsWith(PREFIX)) continue;
      const name = key.slice(PREFIX.length);
      const dataKey = `rsc${name[0].toUpperCase()}${name.slice(1)}`;
      document.documentElement.dataset[dataKey] = enabled ? 'on' : 'off';
    }
    redirectIfShort();
  }

  async function refresh() {
    settings = await RSC.loadSettings(chrome.storage.local);
    apply();
  }

  // The search filter has no attribute that identifies it, only its text.
  function markShortsChips() {
    for (const chip of document.querySelectorAll('yt-chip-cloud-chip-renderer')) {
      chip.toggleAttribute('data-rsc-shorts-chip', chip.textContent.trim() === 'Shorts');
    }
  }

  let scheduled = false;
  new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => {
      scheduled = false;
      markShortsChips();
    }, 100);
  }).observe(document, { childList: true, characterData: true, subtree: true });

  // YouTube changes pages without a network navigation, so the redirect rule
  // never sees these clicks. Modified clicks open a new tab, which it does see.
  document.addEventListener(
    'click',
    (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element && event.target.closest('a[href]');
      const target = link && settings?.['youtube.shorts'] && RSC.shortsToWatch(link.href);
      if (!target) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      location.assign(target);
    },
    true,
  );

  // Covers internal navigations that did not start with a click on a link.
  document.addEventListener('yt-navigate-finish', redirectIfShort);

  chrome.storage.onChanged.addListener((_changes, area) => {
    if (area === 'local') refresh();
  });
  refresh();
})();
```

```css file=extension/src/youtube.css
/* Shorts: hidden unless turned off, so nothing flashes while settings load. */
html:not([data-rsc-shorts='off']) :is(
  ytd-rich-shelf-renderer[is-shorts],
  ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts]),
  ytd-reel-shelf-renderer,
  grid-shelf-view-model:has(ytm-shorts-lockup-view-model),
  ytd-rich-item-renderer:has(ytm-shorts-lockup-view-model, a#thumbnail[href^='/shorts/']),
  ytm-shorts-lockup-view-model,
  yt-lockup-view-model:has(a[href^='/shorts/']),
  ytd-video-renderer:has(a#thumbnail[href^='/shorts/']),
  ytd-grid-video-renderer:has(a#thumbnail[href^='/shorts/']),
  ytd-compact-video-renderer:has(a#thumbnail[href^='/shorts/']),
  ytd-guide-entry-renderer:has(a[title='Shorts']),
  ytd-mini-guide-entry-renderer:has(a[title='Shorts']),
  yt-tab-shape[tab-title='Shorts'],
  [data-rsc-shorts-chip]
) {
  display: none !important;
}

/* Thumbnails: the space stays so the layout and the click area do not change. */
html[data-rsc-thumbnails='on'] :is(ytd-thumbnail, yt-thumbnail-view-model) img {
  visibility: hidden !important;
}
html[data-rsc-thumbnails='on'] ytd-video-preview {
  display: none !important;
}

html[data-rsc-home-feed='on'] ytd-browse[page-subtype='home'] ytd-rich-grid-renderer,
html[data-rsc-related='on'] ytd-watch-flexy #related,
html[data-rsc-comments='on'] ytd-watch-flexy ytd-comments,
html[data-rsc-comments='on'] ytd-engagement-panel-section-list-renderer[target-id='engagement-panel-comments-section'] {
  display: none !important;
}
```

```html file=extension/popup/popup.html
<!doctype html>
<html>
  <head>
    <meta charset="utf-8">
    <title>Remove Short Content</title>
    <link rel="stylesheet" href="popup.css">
  </head>
  <body>
    <h1>Remove Short Content</h1>
    <main id="platforms"></main>
    <script src="../src/platforms.js"></script>
    <script src="popup.js"></script>
  </body>
</html>
```

```css file=extension/popup/popup.css
:root {
  color-scheme: light dark;
  --text: light-dark(#1d2521, #e8eeea);
  --muted: light-dark(#5d6a63, #9aa8a0);
  --surface: light-dark(#ffffff, #18201c);
  --line: light-dark(#dbe3de, #2f3a34);
  --track: light-dark(#87938c, #66736b);
  --accent: light-dark(#1f7a4d, #37a06b);
}

body {
  width: 300px;
  margin: 0;
  padding: 16px;
  box-sizing: border-box;
  background: var(--surface);
  color: var(--text);
  font: 14px/1.4 system-ui, sans-serif;
}

h1 {
  margin: 0 0 12px;
  font-size: 15px;
}

.platform {
  border-top: 1px solid var(--line);
}

.platform > summary,
.platform > .heading {
  padding: 12px 0;
  font-weight: 600;
}

.platform > summary {
  cursor: pointer;
}

.platform > .heading {
  display: flex;
  justify-content: space-between;
  color: var(--muted);
}

.soon {
  font-weight: 400;
}

.option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 0 8px 16px;
  cursor: pointer;
}

.option:last-child {
  margin-bottom: 8px;
}

.option input {
  appearance: none;
  flex: none;
  width: 36px;
  height: 20px;
  margin: 0;
  border-radius: 10px;
  background: var(--track);
  cursor: pointer;
  transition: background 120ms;
}

.option input::before {
  content: '';
  display: block;
  width: 16px;
  height: 16px;
  margin: 2px;
  border-radius: 50%;
  background: #fff;
  transition: translate 120ms;
}

.option input:checked {
  background: var(--accent);
}

.option input:checked::before {
  translate: 16px;
}

:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .option input,
  .option input::before {
    transition: none;
  }
}
```

```js file=extension/popup/popup.js
const text = (key) => chrome.i18n.getMessage(key);

function element(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function optionRow({ key, labelKey }, enabled) {
  const input = element('input', { type: 'checkbox', name: key, checked: enabled });
  input.setAttribute('role', 'switch');
  input.addEventListener('change', async () => {
    const value = input.checked;
    try {
      await chrome.storage.local.set({ [key]: value });
    } catch (error) {
      input.checked = !value; // Keep showing what is really stored.
      console.error('Could not save the setting', error);
    }
  });
  return element('label', { className: 'option' }, text(labelKey), input);
}

function platformSection({ nameKey, options }, settings) {
  if (options.length === 0) {
    const soon = element('span', { className: 'soon' }, text('comingSoon'));
    const heading = element('div', { className: 'heading' }, text(nameKey), soon);
    return element('section', { className: 'platform' }, heading);
  }
  return element(
    'details',
    { className: 'platform', open: true },
    element('summary', {}, text(nameKey)),
    ...options.map((option) => optionRow(option, settings[option.key])),
  );
}

document.documentElement.lang = chrome.i18n.getUILanguage();
RSC.loadSettings(chrome.storage.local).then((settings) => {
  document
    .querySelector('#platforms')
    .append(...RSC.platforms.map((platform) => platformSection(platform, settings)));
});
```

```json file=extension/_locales/en/messages.json
{
  "extensionName": { "message": "Remove Short Content" },
  "extensionDescription": { "message": "Take back your attention: removes Shorts and other distractions from YouTube." },
  "comingSoon": { "message": "Coming soon" },
  "platformYoutube": { "message": "YouTube" },
  "platformInstagram": { "message": "Instagram" },
  "youtubeShorts": { "message": "Hide Shorts" },
  "youtubeThumbnails": { "message": "Hide thumbnails" },
  "youtubeHomeFeed": { "message": "Hide home feed" },
  "youtubeRelated": { "message": "Hide related videos" },
  "youtubeComments": { "message": "Hide comments" }
}
```

```json file=extension/_locales/es/messages.json
{
  "extensionName": { "message": "Remove Short Content" },
  "extensionDescription": { "message": "Recupera tu atención: elimina los Shorts y otras distracciones de YouTube." },
  "comingSoon": { "message": "Próximamente" },
  "platformYoutube": { "message": "YouTube" },
  "platformInstagram": { "message": "Instagram" },
  "youtubeShorts": { "message": "Ocultar Shorts" },
  "youtubeThumbnails": { "message": "Ocultar miniaturas" },
  "youtubeHomeFeed": { "message": "Ocultar feed de inicio" },
  "youtubeRelated": { "message": "Ocultar recomendados" },
  "youtubeComments": { "message": "Ocultar comentarios" }
}
```

- [ ] **Step 4: Run `npm test`.** Expected: 9 tests PASS.
- [ ] **Step 5: Commit** with `feat: add YouTube extension and settings popup`.

### Task 3: Verification on live YouTube

**Files:**
- Create: `tests/e2e/youtube.mjs`

**Interfaces:**
- Consumes: the popup checkbox names and the unpacked `extension/` folder.
- Produces: `npm run test:e2e`, which uses `BROWSER_BIN` (default `brave`) and a temporary profile, and exits with code 1 if a check fails.

- [ ] **Step 1: Write the check**

```js file=tests/e2e/youtube.mjs
// Loads the extension in a temporary browser profile and checks live YouTube.
// Usage: BROWSER_BIN=chromium npm run test:e2e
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
      '--headless=new', '--no-first-run', '--lang=en-US', '--window-size=1400,1400',
      '--remote-debugging-pipe', '--enable-unsafe-extension-debugging',
      `--user-data-dir=${profile}`, 'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
  );
  const exited = new Promise((resolve) => browser.once('exit', resolve));
  const waiting = new Map();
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

  async function open(url) {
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
    await page.goto(url);
    return page;
  }

  const { id } = await send('Extensions.loadUnpacked', { path: extensionPath });
  const popup = await open(`chrome-extension://${id}/popup/popup.html`);
  await popup.until(`document.querySelector('input')`);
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

const SHORT = 'a[href^="/shorts/"]';
const CHIP = '[data-rsc-shorts-chip]';
const SEARCH = 'https://www.youtube.com/results?search_query=cooking+shorts';

async function expectHidden(page, name, selector) {
  const found = await page.until(`${count(selector)} > 0`);
  check(`${name}: present in the page`, found, 'not served, nothing to verify');
  check(`${name}: hidden`, await page.until(`${visible(selector)} === 0`, 3000));
}

let browser = await launch();
try {
  const search = await browser.open(SEARCH);
  await expectHidden(search, 'search results', SHORT);
  await expectHidden(search, 'search filter', CHIP);
  await expectHidden(search, 'side menu', 'a[title="Shorts"]');
  const short = await search.run(`document.querySelector('${SHORT}').pathname`);

  const home = await browser.open('https://www.youtube.com/');
  await expectHidden(home, 'home', SHORT);
  const channel = await browser.open('https://www.youtube.com/@MrBeast/shorts');
  await expectHidden(channel, 'channel videos', SHORT);
  await expectHidden(channel, 'channel tab', 'yt-tab-shape[tab-title="Shorts"]');

  const direct = await browser.open(`https://www.youtube.com${short}`);
  check('direct link opens the regular player', await direct.until(`location.pathname === '/watch'`));
  await search.run(`document.querySelector('${SHORT}').click()`);
  check('internal link opens the regular player', await search.until(`location.pathname === '/watch'`));

  await search.goto(SEARCH);
  await search.until(`${count(SHORT)} > 0`);
  await browser.toggle('youtube.shorts');
  check('Shorts return without reloading', await search.until(`${visible(SHORT)} > 0`, 5000));
  await direct.goto(`https://www.youtube.com${short}`);
  await sleep(5000);
  check('Shorts links work when turned off', await direct.run(`location.pathname.startsWith('/shorts/')`));
  await browser.toggle('youtube.shorts');
  check('Shorts hide again without reloading', await search.until(`${visible(SHORT)} === 0`, 5000));
  check('an open Short is redirected', await direct.until(`location.pathname === '/watch'`));

  const watch = await browser.open('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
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

  if (process.env.SCREENSHOT) await browser.popup.screenshot(process.env.SCREENSHOT);

  await browser.toggle('youtube.comments');
  await sleep(1000);
  await browser.close();
  browser = await launch();
  const state = await browser.popup.run(
    `[...document.querySelectorAll('input:checked')].map((i) => i.name).join()`,
  );
  check('settings survive a restart', state === 'youtube.shorts,youtube.comments', state);
} finally {
  await browser.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

console.log(failures ? `\n${failures} checks failed` : '\nAll checks passed');
process.exitCode = failures ? 1 : 0;
```

- [ ] **Step 2: Run `npm run test:e2e`.** Expected: `All checks passed`. Investigate each failure on the live page before changing a selector or a check.
- [ ] **Step 3: Prove the check can fail.** Temporarily remove `"css": ["src/youtube.css"],` from the manifest, run it again and expect `FAIL` on the "hidden" checks. Restore the line.
- [ ] **Step 4: Commit** with `test: verify the extension on live YouTube`.

### Task 4: Documentation and publication

**Files:**
- Create: `README.md`, `README.es.md`, `LICENSE`

- [ ] **Step 1: Write both READMEs** with: purpose, options table with defaults, the spec's installation and update steps, what counts as a Short, privacy and permissions, limitations, development commands (`npm test`, `npm run test:e2e`), Instagram roadmap and license. Each links to the other. `LICENSE` is the standard MIT text, copyright 2026 nulfeis.
- [ ] **Step 2: Run `npm test`** and scan tracked files and commit metadata for personal email addresses. Expected: 9 tests PASS and no matches.
- [ ] **Step 3: Commit** with `docs: add README and license`.
- [ ] **Step 4: Publish**

```bash
gh repo create nulfeis/remove-short-content --public --source=. --remote=origin --push \
  --description "Browser extension that removes YouTube Shorts and other distractions. Take back your attention."
gh repo edit nulfeis/remove-short-content --add-topic browser-extension,youtube,youtube-shorts,digital-wellbeing,attention
gh repo view nulfeis/remove-short-content --json visibility,url,licenseInfo
```

Expected: `PUBLIC`, MIT license and the repository URL.
