// Shows badges on Google Meet participant tiles:
//   NEXT: the first participant who joined the call after you
//   LAST: the most recent participant who joined the call after you
// The same person can have both badges (for example when only one person has joined since you).
//
// How it works:
// 1. When the first participant tile appears (= you have joined the call), we wait
//    a short settle period and record every participant ID visible as "seen"
//    (you + people already in the call).
// 2. Every participant ID that appears afterwards and was never seen before is a
//    newcomer: the first one becomes NEXT, and each one becomes the new LAST.
// 3. Meet re-creates tiles on layout changes, so badges are re-applied on every
//    DOM mutation, keyed by participant ID (never by DOM element).
// 4. Some tiles are not people and never get a badge:
//    - recorder/notetaker bots (Claap, etc.), recognised by the name on their tile;
//    - screen-share tiles: Meet shows a presentation as its own tile with its own
//      participant ID, labelled e.g. "Alice (Presentation)".
//    That text can render after the tile, so NEXT/LAST are recomputed from the
//    ordered arrival list whenever such a tile is spotted.
// 5. State is kept in sessionStorage per meeting code, so a page reload
//    does not lose it (cleared when the tab closes).

const TILE_SELECTOR = '[data-participant-id]';
const SETTLE_MS = 3000; // time to let already-present participants render after joining
const BADGES_CLASS = 'meet-arrival-badges';
const BADGE_CLASS = 'meet-arrival-badge';
// Tile text matching this is a bot/recorder, not a person.
const BOT_NAME_PATTERN = /\b(claap|notetaker|note taker|fireflies|otter\.ai|fathom|tl;?dv|read\.ai)\b/i;
// Tile text matching this is a screen share (presentation), not a person.
// Covers the main Meet UI languages; add yours if the label differs.
const PRESENTATION_PATTERN = /\b(presentation|presenting|présentation|presentación|presentacion|präsentation|presentazione|apresentação|apresentacao|presentatie)/i;

const meetingCode = location.pathname.replace(/^\//, '').split(/[/?#]/)[0];
const storageKey = `meet-arrival:${meetingCode}`;

const state = {
  seen: null,    // Set of every participant ID seen since you joined (null = not joined yet)
  arrivals: [],  // participant IDs that joined after you, in arrival order
  ignored: new Set(), // arrivals that are not people (bots/recorders, screen shares)
  nextId: null,  // first person (non-bot) who joined after you
  lastId: null,  // most recent person (non-bot) who joined after you
};

function recompute() {
  const people = state.arrivals.filter((id) => !state.ignored.has(id));
  state.nextId = people[0] ?? null;
  state.lastId = people[people.length - 1] ?? null;
}

function tileText(tile) {
  const labels = [tile, ...tile.querySelectorAll('[aria-label]')]
    .map((el) => el.getAttribute('aria-label') || '');
  return [tile.textContent || '', ...labels].join(' ');
}

function isNonPersonTile(tile) {
  const text = tileText(tile);
  return BOT_NAME_PATTERN.test(text) || PRESENTATION_PATTERN.test(text);
}

let settling = false;

function visibleIds() {
  return new Set(
    [...document.querySelectorAll(TILE_SELECTOR)]
      .map((tile) => tile.getAttribute('data-participant-id'))
      .filter(Boolean)
  );
}

const isStringArray = (v) => Array.isArray(v) && v.every((id) => typeof id === 'string');

function load() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    // sessionStorage is shared with the page, so validate before trusting it.
    if (saved && isStringArray(saved.seen)) {
      state.seen = new Set(saved.seen);
      if (isStringArray(saved.arrivals)) state.arrivals = saved.arrivals;
      const ignored = saved.ignored ?? saved.bots; // "bots" = older saved format
      if (isStringArray(ignored)) state.ignored = new Set(ignored);
      recompute();
    }
  } catch (e) {
    console.warn('[meet-arrival] could not load state', e);
  }
}

function save() {
  try {
    sessionStorage.setItem(
      storageKey,
      JSON.stringify({ seen: [...state.seen], arrivals: state.arrivals, ignored: [...state.ignored] })
    );
  } catch (e) {
    console.warn('[meet-arrival] could not save state', e);
  }
}

function startBaseline() {
  settling = true;
  setTimeout(() => {
    state.seen = visibleIds();
    settling = false;
    save();
    update();
  }, SETTLE_MS);
}

function labelsFor(id) {
  const labels = [];
  if (id === state.nextId) labels.push('NEXT');
  if (id === state.lastId) labels.push('LAST');
  return labels;
}

function render() {
  for (const tile of document.querySelectorAll(TILE_SELECTOR)) {
    const labels = labelsFor(tile.getAttribute('data-participant-id'));
    const key = labels.join(',');
    let box = tile.querySelector(`:scope > .${BADGES_CLASS}`);

    if (!labels.length) {
      if (box) box.remove();
      continue;
    }
    if (box && box.dataset.labels === key) continue; // already up to date

    if (!box) {
      box = document.createElement('div');
      box.className = BADGES_CLASS;
      tile.appendChild(box);
    }
    box.dataset.labels = key;
    box.replaceChildren(
      ...labels.map((label) => {
        const el = document.createElement('span');
        el.className = `${BADGE_CLASS} ${BADGE_CLASS}--${label.toLowerCase()}`;
        el.textContent = label;
        return el;
      })
    );
  }
}

function update() {
  if (settling) return;

  const ids = visibleIds();

  if (!state.seen) {
    // First tile seen = we just joined the call.
    if (ids.size > 0) startBaseline();
    return;
  }

  let changed = false;
  for (const id of ids) {
    if (state.seen.has(id)) continue;
    state.seen.add(id);
    state.arrivals.push(id);
    changed = true;
  }

  // Bot names / presentation labels may render after the tile appears,
  // so keep checking arrivals' tiles.
  for (const tile of document.querySelectorAll(TILE_SELECTOR)) {
    const id = tile.getAttribute('data-participant-id');
    if (!id || state.ignored.has(id) || !state.arrivals.includes(id)) continue;
    if (isNonPersonTile(tile)) {
      state.ignored.add(id);
      changed = true;
    }
  }

  if (changed) {
    recompute();
    save();
  }

  render();
}

let scheduled = false;
function scheduleUpdate() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => {
    scheduled = false;
    update();
  });
}

(() => {
  if (!meetingCode) return;
  load();
  update();
  new MutationObserver(scheduleUpdate).observe(document.body, {
    childList: true,
    subtree: true,
  });
})();
