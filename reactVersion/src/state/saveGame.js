import { initialState } from "./gameReducer";
import { isAction } from "../engine/actions";

// Saving and loading the game. Plain JS, no React.
//
// Save format (stored as JSON in localStorage):
//   { version, savedAt, state }
//
// version  - the save format. Bump SAVE_VERSION whenever the shape of the game
//            state changes, and add a migration for the old version.
// savedAt  - ms timestamp of the save. Not used yet (offline progress will use it).
// state    - the game state from gameReducer (ids and numbers only).

export const SAVE_KEY = "kubraCorpIdleSave";
export const SAVE_VERSION = 3;

// Migrations upgrade a saved state by one version: migrations[n] turns a
// version n state into a version n + 1 state. They only need to rearrange the
// data; values are validated afterwards by mergeOntoDefaults.
const migrations = {
  // v1 -> v2: `resources` became `inventory` (item ids), and `gathering`
  // changed from a resource id to an action id.
  1: (state) => {
    const old = isPlainObject(state.resources) ? state.resources : {};
    const oldGathering = { wood: "chopLogs", copper: "mineCopper", fish: "fishShrimp" };
    return {
      ...state,
      inventory: { logs: old.wood, copperOre: old.copper, shrimp: old.fish },
      gathering: Object.hasOwn(oldGathering, state.gathering)
        ? oldGathering[state.gathering]
        : null,
    };
  },

  // v2 -> v3: actions run on a timer. `gathering` (the last action clicked) is
  // replaced by `activeAction`; old saves start with nothing running. The new
  // progressMs and lastTick fields get their defaults when merged.
  2: (state) => ({ ...state, activeAction: null, progressMs: 0 }),
};

function getStorage() {
  // Accessing localStorage can throw (blocked site data, private windows).
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Builds a state with exactly the shape of `defaults`, taking values from
// `saved` only when they are valid. Missing keys get defaults (so adding a new
// item or skill later never breaks old saves); unknown keys are dropped.
function mergeOntoDefaults(defaults, saved) {
  const source = isPlainObject(saved) ? saved : {};
  const result = {};

  for (const [key, defaultValue] of Object.entries(defaults)) {
    const savedValue = source[key];

    if (isPlainObject(defaultValue)) {
      result[key] = mergeOntoDefaults(defaultValue, savedValue);
    } else if (typeof defaultValue === "number") {
      result[key] =
        Number.isFinite(savedValue) && savedValue >= 0 ? savedValue : defaultValue;
    } else if (defaultValue === null) {
      // Nullable id field (e.g. `gathering`): a string or null.
      result[key] = typeof savedValue === "string" ? savedValue : null;
    } else {
      result[key] = defaultValue;
    }
  }

  return result;
}

export function applyMigrations(
  version,
  state,
  table = migrations,
  target = SAVE_VERSION,
) {
  let current = state;
  for (let v = version; v < target; v++) {
    if (typeof table[v] !== "function") {
      throw new Error(`No migration from save version ${v}`);
    }
    current = table[v](current);
  }
  return current;
}

// The part of the game state that gets saved.
// `report` is a one-time message for the screen, not part of the save.
export function savedState(state) {
  const { report, ...saved } = state; // eslint-disable-line no-unused-vars
  return saved;
}

// Turns a game state into save text. Used for both localStorage and export files.
export function serializeSave(state, now = Date.now(), space) {
  return JSON.stringify({ version: SAVE_VERSION, savedAt: now, state: savedState(state) }, null, space);
}

// Turns the `state` of a cloud save (from our API) into a valid game state,
// or null. Cloud saves store only the state, so it is wrapped like a save file
// and checked by the same code as everything else.
export function parseCloudState(cloudState) {
  return parseSave(JSON.stringify({ version: SAVE_VERSION, savedAt: 0, state: cloudState }));
}

// Turns save text (from localStorage or an imported file) into a valid game
// state, or returns null if the text isn't a usable save. Never throws.
export function parseSave(raw) {
  try {
    const save = JSON.parse(raw);
    if (!isPlainObject(save) || !Number.isInteger(save.version)) return null;
    // A save from a newer version of the game can't be understood by this one.
    if (save.version > SAVE_VERSION || save.version < 1) return null;
    if (!isPlainObject(save.state)) return null;

    const migrated = applyMigrations(save.version, save.state);
    const state = mergeOntoDefaults(initialState, migrated);

    // `activeAction` must be an action that exists.
    if (state.activeAction !== null && !isAction(state.activeAction)) {
      state.activeAction = null;
      state.progressMs = 0;
    }
    return state;
  } catch {
    return null;
  }
}

export function saveGame(state, storage = getStorage(), now = Date.now()) {
  if (!storage) return false;
  try {
    storage.setItem(SAVE_KEY, serializeSave(state, now));
    return true;
  } catch {
    return false; // storage full or blocked; the game keeps running unsaved
  }
}

// Returns the saved game state, or a fresh game if there is no usable save.
// Never throws. Written to be passed straight to useReducer as its init function.
export function loadGame(storage = getStorage()) {
  if (!storage) return initialState;

  try {
    const raw = storage.getItem(SAVE_KEY);
    if (raw === null) return initialState;
    return parseSave(raw) ?? initialState;
  } catch {
    return initialState;
  }
}
