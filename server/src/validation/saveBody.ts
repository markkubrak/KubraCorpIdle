import { actions, items, skills } from "../game/gameData.js";
import { HttpError } from "../httpError.js";

// Checks request bodies for the /saves routes. Each check pushes a readable
// message onto `problems`, so one 400 response can list every mistake at once.
//
// The game state rules match the game's own save loader
// (reactVersion/src/state/saveGame.js): known ids only, numbers that are finite
// and not negative. Unlike the game, which quietly repairs a broken save, the
// API rejects it, so the caller learns what was wrong.

export const NAME_MAX = 50;

// The game state as the game saves it: ids and numbers only.
export type GameState = {
  gold: number;
  activeAction: string | null;
  progressMs: number;
  lastTick: number;
  inventory: Record<string, number>;
  xp: Record<string, number>;
};

// What a valid POST body turns into.
export type NewSave = { name: string; state: GameState };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function zeroed(table: object): Record<string, number> {
  return Object.fromEntries(Object.keys(table).map((id) => [id, 0]));
}

// Checks that `body` is an object with only the allowed keys.
function checkKeys(body: unknown, allowed: string[], what: string, problems: string[]): body is Record<string, unknown> {
  if (!isPlainObject(body)) {
    problems.push(`${what} must be a JSON object.`);
    return false;
  }
  for (const key of Object.keys(body)) {
    if (key === "user_id") {
      // The owner always comes from the login token, so nobody can save as someone else.
      problems.push(`${what}: do not send "user_id". The owner is taken from your login token.`);
    } else if (!allowed.includes(key)) {
      problems.push(`${what}: unknown field "${key}". Allowed fields: ${allowed.join(", ")}.`);
    }
  }
  return true;
}

export function checkName(value: unknown, problems: string[]): string {
  if (typeof value !== "string") {
    problems.push(`name is required and must be a string (1 to ${NAME_MAX} characters).`);
    return "";
  }
  const name = value.trim();
  if (name.length < 1 || name.length > NAME_MAX) {
    problems.push(`name must be 1 to ${NAME_MAX} characters after trimming spaces (got ${name.length}).`);
  }
  return name;
}

// Checks a { id: number } table such as inventory or xp. Missing ids count as 0,
// so a save from before an item existed is still valid.
function checkTable(
  value: unknown,
  known: object,
  field: string,
  problems: string[],
): Record<string, number> {
  const result = zeroed(known);
  if (value === undefined) return result;
  if (!isPlainObject(value)) {
    problems.push(`state.${field} must be an object of { id: number }.`);
    return result;
  }
  for (const [id, amount] of Object.entries(value)) {
    if (!Object.hasOwn(known, id)) {
      problems.push(`state.${field}: "${id}" is not a known id. Known ids: ${Object.keys(known).join(", ")}.`);
    } else if (!isCount(amount)) {
      problems.push(`state.${field}.${id} must be a number that is 0 or more.`);
    } else {
      result[id] = amount;
    }
  }
  return result;
}

// Checks a game state and returns it with every field filled in.
// An empty object {} is a valid brand-new game.
export function checkState(value: unknown, problems: string[]): GameState {
  const state: GameState = {
    gold: 0,
    activeAction: null,
    progressMs: 0,
    lastTick: 0,
    inventory: zeroed(items),
    xp: zeroed(skills),
  };

  if (value === undefined) {
    problems.push("state is required: the game state as an object ({} starts a new game).");
    return state;
  }
  // `report` is the game's one-time "while you were away" message. The game never
  // saves it, so it is allowed here and then dropped.
  if (!checkKeys(value, [...Object.keys(state), "report"], "state", problems)) return state;

  for (const field of ["gold", "progressMs", "lastTick"] as const) {
    const amount = value[field];
    if (amount === undefined) continue;
    if (isCount(amount)) state[field] = amount;
    else problems.push(`state.${field} must be a number that is 0 or more.`);
  }

  const active = value.activeAction;
  if (active === null || active === undefined) {
    state.activeAction = null;
  } else if (typeof active === "string" && Object.hasOwn(actions, active)) {
    state.activeAction = active;
  } else {
    problems.push(`state.activeAction must be null or one of: ${Object.keys(actions).join(", ")}.`);
  }

  state.inventory = checkTable(value.inventory, items, "inventory", problems);
  state.xp = checkTable(value.xp, skills, "xp", problems);
  return state;
}

// POST /saves body: { "name": "...", "state": { ... } }
// Returns the cleaned save, or throws a 400 that lists every problem.
export function parseNewSave(body: unknown): NewSave {
  const problems: string[] = [];
  if (!checkKeys(body, ["name", "state"], "Request body", problems)) {
    throw new HttpError(400, 'Send Content-Type: application/json with a body like {"name": "My run", "state": {}}.', problems);
  }
  const name = checkName(body.name, problems);
  const state = checkState(body.state, problems);
  if (problems.length > 0) throw new HttpError(400, "The save is not valid.", problems);
  return { name, state };
}

// PATCH /saves/:id body: { "name"?: "...", "state"?: { ... } }, at least one.
// `state`, when sent, replaces the whole stored game state (a save is one
// snapshot, so there is nothing to merge). Throws a 400 listing every problem.
export function parseSaveChanges(body: unknown): Partial<NewSave> {
  const problems: string[] = [];
  if (!checkKeys(body, ["name", "state"], "Request body", problems)) {
    throw new HttpError(400, 'Send Content-Type: application/json with a body like {"name": "New name"}.', problems);
  }
  if (body.name === undefined && body.state === undefined) {
    throw new HttpError(400, "Nothing to change: send name, state, or both.");
  }

  const changes: Partial<NewSave> = {};
  if (body.name !== undefined) changes.name = checkName(body.name, problems);
  if (body.state !== undefined) changes.state = checkState(body.state, problems);
  if (problems.length > 0) throw new HttpError(400, "The changes are not valid.", problems);
  return changes;
}
