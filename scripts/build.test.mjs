import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { composeManifest } from './build.mjs';

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url)));
const base = read('manifest.base.json');
const chrome = read('manifest.chrome.json');
const firefox = read('manifest.firefox.json');

test('composeManifest injects version and keeps the Firefox gecko block', () => {
  const m = composeManifest(base, firefox, '0.1.2');
  assert.equal(m.version, '0.1.2');
  assert.equal(m.manifest_version, 3);
  assert.equal(m.browser_specific_settings.gecko.id, 'meet-next-arrival@extensions.local');
  assert.equal(
    m.browser_specific_settings.gecko.update_url,
    'https://cloudi-fi.github.io/meet-next-arrival-ext/updates.json',
  );
  assert.equal(m.browser_specific_settings.gecko.strict_min_version, '140.0');
  assert.deepEqual(m.browser_specific_settings.gecko.data_collection_permissions, {
    required: ['none'],
  });
  assert.deepEqual(m.content_scripts[0].matches, ['https://meet.google.com/*']);
});

test('composeManifest for Chrome has no gecko block', () => {
  const c = composeManifest(base, chrome, '0.1.2');
  assert.equal(c.version, '0.1.2');
  assert.equal(c.browser_specific_settings, undefined);
});

test('composeManifest does not mutate the base fragment', () => {
  composeManifest(base, firefox, '0.1.2');
  assert.equal(base.version, undefined);
});
