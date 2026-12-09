# Meet Next Arrival

A browser extension for Google Meet that adds badges to participant tiles:

- **NEXT** (blue): the first person who joined the call after you
- **LAST** (red): the most recent person who joined the call after you

Recorder/notetaker bots (Claap, Fireflies, Otter, Fathom, tl;dv, Read.ai, anything named "Notetaker") are ignored and never get a badge. Screen shares are ignored too: Meet shows a presentation as its own tile, recognised by its label (e.g. "Alice (Presentation)"); if your Meet language isn't covered, add its word to `PRESENTATION_PATTERN` in `src/content.js`.

Everything runs locally in your browser: no permissions, no data sent anywhere.

Available for **Chrome** and **Firefox** from the same source. Grab the latest build from the releases page:

👉 **https://github.com/cloudi-fi/meet-next-arrival-ext/releases/latest**

## Install — Firefox

1. Download `meet-next-arrival-ext-<version>.xpi` from the latest release.
2. Open it in Firefox (double-click, or `about:addons` → gear → **Install Add-on From File**).
3. Accept the prompt. Done.

Firefox then **updates itself automatically** for every future release.

> **Already running an older build (0.1.1)?** The very first signed build did not
> carry the auto-update setting, so it never updates on its own. Install the
> latest `.xpi` **once, manually**, as above — from then on updates are automatic.

## Install — Chrome

Chrome only auto-installs from the Web Store, which we don't use, so installation is manual:

1. Download `meet-next-arrival-ext-chrome-<version>.zip` from the latest release and unzip it (**keep the folder** — Chrome loads the extension from it).
2. Open `chrome://extensions`.
3. Turn on **Developer mode** (top-right).
4. Click **Load unpacked** and select the unzipped folder.

Chrome has **no auto-update** for this method: to update, download the new zip and repeat (or replace the folder contents and click the reload icon on the extension card). Chrome may show a "disable developer mode extensions" banner at startup — that's inherent to unpacked installs.

## Develop & release

Source lives in `src/` with per-browser manifest fragments (`manifest.base.json`, `manifest.chrome.json`, `manifest.firefox.json`); `scripts/build.mjs` composes `dist/chrome` and `dist/firefox`. Tests: `npm test`.

A release is cut by dispatching the **release** workflow (`.github/workflows/release.yml`) with a semver bump (major / minor / patch): it bumps the version, builds both targets, signs Firefox on AMO, publishes a GitHub Release with both artifacts, updates `docs/updates.json` (Firefox auto-update), and posts to Slack.
