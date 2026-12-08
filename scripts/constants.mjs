import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const firefoxManifest = JSON.parse(
  readFileSync(join(ROOT, 'manifest.firefox.json'), 'utf8'),
);
const gecko = firefoxManifest.browser_specific_settings.gecko;

// Derived from manifest.firefox.json so the add-on id and update_url can never
// drift from the signed manifest that updates.json must key on.
export const GECKO_ID = gecko.id;
export const UPDATE_URL = gecko.update_url;
export const STRICT_MIN_VERSION = gecko.strict_min_version;

export const xpiAssetName = (version) => `meet-next-arrival-ext-${version}.xpi`;
export const chromeZipName = (version) => `meet-next-arrival-ext-chrome-${version}.zip`;

// Built from xpiAssetName so the baked update_link and the attached release
// asset share one name.
export const releaseAssetUrl = (version) =>
  `https://github.com/cloudi-fi/meet-next-arrival-ext/releases/download/v${version}/${xpiAssetName(version)}`;
