import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

const isPlainObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

function deepMerge(a, b) {
  const out = structuredClone(a);
  for (const [key, value] of Object.entries(b)) {
    out[key] =
      isPlainObject(value) && isPlainObject(out[key])
        ? deepMerge(out[key], value)
        : structuredClone(value);
  }
  return out;
}

export function composeManifest(base, override, version) {
  const manifest = deepMerge(base, override);
  manifest.version = version;
  return manifest;
}

const OVERRIDES = { chrome: 'manifest.chrome.json', firefox: 'manifest.firefox.json' };
const SOURCE_FILES = ['content.js', 'styles.css'];

function readJson(name) {
  return JSON.parse(readFileSync(join(ROOT, name), 'utf8'));
}

function buildTarget(target, version, outDir) {
  const base = readJson('manifest.base.json');
  const override = readJson(OVERRIDES[target]);
  const manifest = composeManifest(base, override, version);
  const dir = join(outDir, target);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  for (const file of SOURCE_FILES) {
    copyFileSync(join(ROOT, 'src', file), join(dir, file));
  }
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 2) {
    args[argv[i].replace(/^--/, '')] = argv[i + 1];
  }
  return args;
}

function main() {
  const { target = 'all', version, out = 'dist' } = parseArgs(process.argv.slice(2));
  if (!version) {
    console.error('Usage: build.mjs --target <chrome|firefox|all> --version <x.y.z> --out <dir>');
    process.exit(1);
  }
  const targets = target === 'all' ? ['chrome', 'firefox'] : [target];
  for (const t of targets) buildTarget(t, version, join(ROOT, out));
  console.log(`Built ${targets.join(', ')} v${version} into ${out}/`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main();
}
