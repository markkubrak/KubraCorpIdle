import { actions } from "../data/gameData";
import { levelFromXp } from "./levels";

// Rules for doing an action. Plain JS, no React, so the reducer, the timer
// logic and the UI all share the exact same checks.

export function isAction(actionId) {
  return Object.hasOwn(actions, actionId);
}

// True if the player has the level and the input items for this action.
export function canPerform(state, actionId) {
  if (!isAction(actionId)) return false;
  const action = actions[actionId];

  if (levelFromXp(state.xp[action.skill]) < action.levelReq) return false;

  return Object.entries(action.inputs ?? {}).every(
    ([itemId, quantity]) => state.inventory[itemId] >= quantity,
  );
}

// Completes one repetition of an action and returns the new state.
// The caller must check canPerform first.
export function performOnce(state, actionId) {
  const def = actions[actionId];

  const inventory = { ...state.inventory };
  for (const [itemId, quantity] of Object.entries(def.inputs ?? {})) {
    inventory[itemId] -= quantity;
  }
  inventory[def.output] += 1;

  return {
    ...state,
    // Placeholder: +1 gold per repetition. Replaced by selling items in the gold step.
    gold: state.gold + 1,
    inventory,
    xp: { ...state.xp, [def.skill]: state.xp[def.skill] + def.xp },
  };
}
