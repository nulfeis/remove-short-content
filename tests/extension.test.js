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
    ...Object.values(m.icons),
    ...Object.values(m.action.default_icon),
    ...m.content_scripts.flatMap((c) => [...c.js, ...(c.css ?? [])]),
    ...m.declarative_net_request.rule_resources.map((r) => r.path),
  ];
  for (const file of files) assert.ok(existsSync(path(file)), file);
});

test('the extension only has access to YouTube and Instagram', () => {
  const m = json('manifest.json');
  const sites = RSC.platforms.map((p) => `${p.origin}/*`);
  assert.deepEqual(sites, ['https://www.youtube.com/*', 'https://www.instagram.com/*']);
  assert.deepEqual(m.host_permissions, sites);
  assert.deepEqual([...new Set(m.content_scripts.flatMap((c) => c.matches))], sites);
  assert.deepEqual(m.permissions.toSorted(), ['declarativeNetRequestWithHostAccess', 'storage']);
});

test('the popup loads nothing from the internet', () => {
  for (const file of ['popup.html', 'popup.css', 'popup.js', 'theme.js']) {
    assert.doesNotMatch(readFileSync(path(`popup/${file}`), 'utf8'), /https?:\/\//, file);
  }
});

test('the redirect rule finds the same video ID as the scripts', () => {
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
    assert.equal(url.match(regex)?.[1] ?? null, RSC.shortsId(url), url);
  }
});

test('a Short that YouTube sends back is not redirected again', () => {
  const [redirect, allow] = json('rules/youtube-shorts.json');
  assert.match(redirect.action.redirect.regexSubstitution, /&app=desktop$/);
  assert.equal(allow.action.type, 'allow');
  assert.ok(allow.priority > redirect.priority);
  const regex = new RegExp(allow.condition.regexFilter);
  const short = 'https://www.youtube.com/shorts/abc_DEF-123';
  assert.match(`${short}?app=desktop`, regex);
  assert.match(`${short}?feature=share&app=desktop`, regex);
  assert.doesNotMatch(short, regex);
  assert.doesNotMatch(`${short}?feature=share`, regex);
});

test('both languages translate every text', () => {
  const en = json('_locales/en/messages.json');
  const es = json('_locales/es/messages.json');
  assert.deepEqual(Object.keys(en).toSorted(), Object.keys(es).toSorted());
  const used = RSC.platforms.flatMap((p) => [p.nameKey, ...p.options.flatMap((o) => [o.labelKey, o.noteKey])]);
  const popup = readFileSync(path('popup/popup.js'), 'utf8');
  for (const [, key] of popup.matchAll(/\b(?:text\(|translated\('\w+', )'(\w+)'/g)) used.push(key);
  const html = readFileSync(path('popup/popup.html'), 'utf8');
  for (const [, key] of html.matchAll(/data-(?:text|label)="(\w+)"/g)) used.push(key);
  for (const key of [...used, 'extensionName', 'extensionDescription']) {
    assert.ok(en[key]?.message && es[key]?.message, key);
  }
});
