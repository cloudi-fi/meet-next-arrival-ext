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

// Accept the file as soon as AMO exposes a download url: for unlisted add-ons
// the signed file's status is not necessarily "public", so gating on status
// would wrongly reject a genuinely signed version.
export function findSignedFile(results, version) {
  const v = (results || []).find((r) => r.version === version);
  if (!v) throw new Error(`Version ${version} not found on AMO for ${GECKO_ID}`);
  const file = v.file || (v.files && v.files[0]);
  if (!file || !file.url) {
    throw new Error(
      `Version ${version} is not signed yet (no download url; status: ${file?.status ?? 'unknown'})`,
    );
  }
  return file;
}

async function fetchSignedXpi(issuer, secret, version, out) {
  const auth = () => ({ Authorization: `JWT ${buildJwt(issuer, secret)}` });
  let url =
    `https://addons.mozilla.org/api/v5/addons/addon/${encodeURIComponent(GECKO_ID)}` +
    `/versions/?filter=all_with_unlisted`;
  let file = null;
  while (url && !file) {
    const res = await fetch(url, { headers: auth() });
    if (!res.ok) throw new Error(`AMO versions query failed: ${res.status} ${res.statusText}`);
    const page = await res.json();
    try {
      file = findSignedFile(page.results, version);
    } catch (e) {
      if (/not found/i.test(e.message) && page.next) {
        url = page.next;
        continue;
      }
      throw e;
    }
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
