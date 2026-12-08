import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { GECKO_ID, releaseAssetUrl } from './constants.mjs';

export function buildUpdatesJson(version) {
  return {
    addons: {
      [GECKO_ID]: {
        updates: [{ version, update_link: releaseAssetUrl(version) }],
      },
    },
  };
}

export function semverCompare(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i += 1) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  }
  return 0;
}

// The published pointer must never move backwards: an out-of-order finalize for
// an older version keeps whatever higher version is already published.
export function latestVersion(existing, version) {
  const current = existing?.addons?.[GECKO_ID]?.updates?.[0]?.version;
  return current && semverCompare(current, version) > 0 ? current : version;
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 2) {
    args[argv[i].replace(/^--/, '')] = argv[i + 1];
  }
  return args;
}

function main() {
  const { version, out = 'docs/updates.json' } = parseArgs(process.argv.slice(2));
  if (!version) {
    console.error('Usage: make-updates-json.mjs --version <x.y.z> --out <path>');
    process.exit(1);
  }
  let existing = null;
  if (existsSync(out)) {
    try {
      existing = JSON.parse(readFileSync(out, 'utf8'));
    } catch {
      existing = null;
    }
  }
  const winner = latestVersion(existing, version);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(buildUpdatesJson(winner), null, 2) + '\n');
  console.log(`Wrote ${out} for v${winner}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main();
}
