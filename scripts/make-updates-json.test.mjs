import test from 'node:test';
import assert from 'node:assert/strict';
import { buildUpdatesJson, semverCompare, latestVersion } from './make-updates-json.mjs';

test('buildUpdatesJson keys on the gecko id and points at the release asset', () => {
  const u = buildUpdatesJson('0.1.2');
  const entry = u.addons['meet-next-arrival@extensions.local'].updates[0];
  assert.equal(entry.version, '0.1.2');
  assert.equal(
    entry.update_link,
    'https://github.com/cloudi-fi/meet-next-arrival-ext/releases/download/v0.1.2/meet-next-arrival-ext-0.1.2.xpi',
  );
});

test('buildUpdatesJson lists exactly one update for the given version', () => {
  const updates = buildUpdatesJson('1.2.3').addons['meet-next-arrival@extensions.local'].updates;
  assert.equal(updates.length, 1);
  assert.equal(updates[0].version, '1.2.3');
});

test('semverCompare orders versions numerically, not lexically', () => {
  assert.ok(semverCompare('0.1.3', '0.1.2') > 0);
  assert.ok(semverCompare('0.1.2', '0.1.10') < 0);
  assert.equal(semverCompare('1.2.3', '1.2.3'), 0);
  assert.ok(semverCompare('1.0.0', '0.9.9') > 0);
});

test('latestVersion keeps the highest, so a late finalize cannot downgrade the pointer', () => {
  const existing = buildUpdatesJson('0.1.3');
  assert.equal(latestVersion(existing, '0.1.2'), '0.1.3'); // out-of-order finalize
  assert.equal(latestVersion(existing, '0.1.4'), '0.1.4'); // normal forward release
});

test('latestVersion returns the given version when there is no existing entry', () => {
  const empty = { addons: { 'meet-next-arrival@extensions.local': { updates: [] } } };
  assert.equal(latestVersion(empty, '0.1.2'), '0.1.2');
  assert.equal(latestVersion(null, '0.1.2'), '0.1.2');
});
