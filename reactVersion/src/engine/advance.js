import { actions, items, skills } from "../data/gameData";
import { AWAY_REPORT_MIN_MS, OFFLINE_CAP_MS } from "../data/balance";
import { canPerform, isAction, performOnce } from "./actions";
import { levelFromXp } from "./levels";

// Moves the game forward in time. Plain JS, no React.
// The same code runs for live play (a few hundred ms at a time) and for
// catching up after the player was away (up to OFFLINE_CAP_MS at once).

// Runs the active action for `elapsedMs` and returns the new state.
// Does not touch lastTick; see advanceTo.
export function advance(state, elapsedMs) {
  if (state.activeAction === null || !isAction(state.activeAction)) return state;

  const id = state.activeAction;
  const duration = actions[id].durationMs;

  const time = Math.min(Math.max(elapsedMs, 0), OFFLINE_CAP_MS);
  // progressMs should always be below one duration; clamp in case a save was edited.
  const progress = Math.min(state.progressMs, duration) + time;
  const completions = Math.floor(progress / duration);

  let current = state;
  let done = 0;
  while (done < completions && canPerform(current, id)) {
    current = performOnce(current, id);
    done++;
  }

  // If the action can't continue (e.g. a recipe ran out of inputs), it stops.
  if (done < completions) {
    return { ...current, activeAction: null, progressMs: 0 };
  }
  return { ...current, progressMs: progress - completions * duration };
}

// Summary of what changed between two states, for the "while you were away"
// card. Returns null if nothing was gained.
export function buildReport(before, after, elapsedMs) {
  const gained = {};
  for (const id of Object.keys(items)) {
    const diff = after.inventory[id] - before.inventory[id];
    if (diff > 0) gained[id] = diff;
  }

  const xp = {};
  const levelUps = {};
  for (const id of Object.keys(skills)) {
    const diff = after.xp[id] - before.xp[id];
    if (diff > 0) xp[id] = diff;

    const from = levelFromXp(before.xp[id]);
    const to = levelFromXp(after.xp[id]);
    if (to > from) levelUps[id] = { from, to };
  }

  if (Object.keys(gained).length === 0 && Object.keys(xp).length === 0) return null;

  return {
    elapsedMs: Math.min(elapsedMs, OFFLINE_CAP_MS),
    capped: elapsedMs > OFFLINE_CAP_MS,
    items: gained,
    xp,
    levelUps,
  };
}

// Brings the state up to the time `now` (ms timestamp) and records it as lastTick.
// A lastTick of 0 means "never ticked" (new game), so nothing is credited.
export function advanceTo(state, now) {
  if (state.lastTick === 0) return { ...state, lastTick: now };

  const elapsed = Math.max(0, now - state.lastTick);
  const advanced = advance(state, elapsed);

  let report = state.report;
  if (state.activeAction !== null && elapsed >= AWAY_REPORT_MIN_MS) {
    report = buildReport(state, advanced, elapsed) ?? report;
  }

  return { ...advanced, lastTick: now, report };
}
