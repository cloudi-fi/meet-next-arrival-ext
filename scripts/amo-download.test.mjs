import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { buildJwt } from './amo-download.mjs';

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
