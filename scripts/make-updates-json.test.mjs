import test from 'node:test';
import assert from 'node:assert/strict';
import { buildUpdatesJson } from './make-updates-json.mjs';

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
