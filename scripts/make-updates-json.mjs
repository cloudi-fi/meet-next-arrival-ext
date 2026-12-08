import { writeFileSync, mkdirSync } from 'node:fs';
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
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(buildUpdatesJson(version), null, 2) + '\n');
  console.log(`Wrote ${out} for v${version}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main();
}
