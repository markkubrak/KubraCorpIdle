import { actions } from "../data/gameData";
import { levelFromXp } from "./levels";

// Rules for doing an action. Plain JS, no React, so the reducer and the UI
// share the exact same check.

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
