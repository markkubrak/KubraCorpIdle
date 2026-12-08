import { actions, items, skills } from "../data/gameData";
import { canPerform } from "../engine/actions";

function zeroed(table) {
  return Object.fromEntries(Object.keys(table).map((id) => [id, 0]));
}

// State is plain data (ids and numbers only) so it can be saved as JSON.
// Levels are NOT stored; they are derived from xp.
export const initialState = {
  gold: 0,
  gathering: null, // id of the last action performed, or null
  inventory: zeroed(items), // itemId -> quantity
  xp: zeroed(skills), // skillId -> total xp
};

export function gameReducer(state, action) {
  switch (action.type) {
    case "perform": {
      if (!canPerform(state, action.actionId)) return state;
      const def = actions[action.actionId];

      const inventory = { ...state.inventory };
      for (const [itemId, quantity] of Object.entries(def.inputs ?? {})) {
        inventory[itemId] -= quantity;
      }
      inventory[def.output] += 1;

      return {
        ...state,
        // Placeholder: +1 gold per action. Replaced by selling items in the gold step.
        gold: state.gold + 1,
        gathering: action.actionId,
        inventory,
        xp: { ...state.xp, [def.skill]: state.xp[def.skill] + def.xp },
      };
    }

    case "reset":
      return initialState;

    // Replace the whole state, e.g. from an imported save. The caller must pass
    // a state that already went through parseSave.
    case "load":
      return action.state;

    default:
      return state;
  }
}
