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
