import crypto from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { GECKO_ID } from './constants.mjs';

const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');

export function buildJwt(issuer, secret, now = Math.floor(Date.now() / 1000)) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = { iss: issuer, jti: crypto.randomUUID(), iat: now, exp: now + 60 };
  const data = `${b64(header)}.${b64(payload)}`;
  const sig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  return `${data}.${sig}`;
}

async function fetchSignedXpi(issuer, secret, version, out) {
  const auth = () => ({ Authorization: `JWT ${buildJwt(issuer, secret)}` });
  const url =
    `https://addons.mozilla.org/api/v5/addons/addon/${encodeURIComponent(GECKO_ID)}` +
    `/versions/?filter=all_with_unlisted`;
  const res = await fetch(url, { headers: auth() });
  if (!res.ok) throw new Error(`AMO versions query failed: ${res.status} ${res.statusText}`);
  const { results } = await res.json();
  const v = (results || []).find((r) => r.version === version);
  if (!v) throw new Error(`Version ${version} not found on AMO for ${GECKO_ID}`);
  const file = v.file || (v.files && v.files[0]);
  if (!file || !file.url || (file.status && file.status !== 'public')) {
    throw new Error(`Version ${version} is not signed yet (status: ${file?.status ?? 'unknown'})`);
  }
  const dl = await fetch(file.url, { headers: auth() });
  if (!dl.ok) throw new Error(`Download failed: ${dl.status} ${dl.statusText}`);
  writeFileSync(out, Buffer.from(await dl.arrayBuffer()));
  console.log(`Downloaded ${out}`);
}

async function main() {
  const { AMO_JWT_ISSUER, AMO_JWT_SECRET, VERSION, OUT } = process.env;
  if (!AMO_JWT_ISSUER || !AMO_JWT_SECRET || !VERSION || !OUT) {
    console.error('Env required: AMO_JWT_ISSUER, AMO_JWT_SECRET, VERSION, OUT');
    process.exit(1);
  }
  await fetchSignedXpi(AMO_JWT_ISSUER, AMO_JWT_SECRET, VERSION, OUT);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
