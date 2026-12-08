import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { buildJwt, findSignedFile } from './amo-download.mjs';

test('buildJwt produces a verifiable HS256 token with issuer and expiry', () => {
  const now = 1000;
  const token = buildJwt('issuer-x', 'secret-y', now);
  const [h, p, sig] = token.split('.');
  const header = JSON.parse(Buffer.from(h, 'base64url'));
  const payload = JSON.parse(Buffer.from(p, 'base64url'));
  assert.equal(header.alg, 'HS256');
  assert.equal(header.typ, 'JWT');
  assert.equal(payload.iss, 'issuer-x');
  assert.equal(payload.iat, 1000);
  assert.ok(payload.exp > payload.iat, 'exp must be after iat');
  const expected = crypto
    .createHmac('sha256', 'secret-y')
    .update(`${h}.${p}`)
    .digest('base64url');
  assert.equal(sig, expected, 'signature must verify with the secret');
});

test('findSignedFile returns the signed file regardless of a non-public status (unlisted)', () => {
  const results = [
    { version: '0.1.1', file: { url: 'https://amo/0.1.1.xpi', status: 'public' } },
    { version: '0.1.2', file: { url: 'https://amo/0.1.2.xpi', status: 'unreviewed' } },
  ];
  const file = findSignedFile(results, '0.1.2');
  assert.equal(file.url, 'https://amo/0.1.2.xpi');
});

test('findSignedFile supports the legacy files[] array shape', () => {
  const results = [{ version: '0.1.2', files: [{ url: 'https://amo/legacy.xpi' }] }];
  assert.equal(findSignedFile(results, '0.1.2').url, 'https://amo/legacy.xpi');
});

test('findSignedFile throws a not-found error when the version is absent', () => {
  assert.throws(() => findSignedFile([{ version: '0.1.1', file: { url: 'u' } }], '0.1.2'), /not found/i);
});

test('findSignedFile throws a not-signed error when the file has no download url', () => {
  assert.throws(
    () => findSignedFile([{ version: '0.1.2', file: { status: 'nominated' } }], '0.1.2'),
    /not signed/i,
  );
});
