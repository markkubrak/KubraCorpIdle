import { items, skills } from "../data/gameData";
import { canPerform } from "../engine/actions";
import { advanceTo } from "../engine/advance";
import { sellItem } from "../engine/shop";

function zeroed(table) {
  return Object.fromEntries(Object.keys(table).map((id) => [id, 0]));
}

// State is plain data (ids and numbers only) so it can be saved as JSON.
// Levels are NOT stored; they are derived from xp.
export const initialState = {
  gold: 0,
  activeAction: null, // id of the running action, or null
  progressMs: 0, // time spent on the current repetition
  lastTick: 0, // ms timestamp of the last update (0 = never)
  inventory: zeroed(items), // itemId -> quantity
  xp: zeroed(skills), // skillId -> total xp
  report: null, // "while you were away" summary; shown once, never saved
};

// Time always comes in on the action (`now`) so the reducer stays pure.
export function gameReducer(state, action) {
  switch (action.type) {
    case "tick":
      return advanceTo(state, action.now);

    case "start": {
      // Credit the time up to now to whatever was running before switching.
      const current = advanceTo(state, action.now);
      if (current.activeAction === action.actionId) return current;
      if (!canPerform(current, action.actionId)) return current;
      return { ...current, activeAction: action.actionId, progressMs: 0 };
    }

    case "stop": {
      const current = advanceTo(state, action.now);
      return { ...current, activeAction: null, progressMs: 0 };
    }

    case "sell":
      return sellItem(state, action.itemId, action.quantity);

    case "dismissReport":
      return { ...state, report: null };

    case "reset":
      return initialState;

    // Replace the whole state, e.g. from an imported save. The caller must pass
    // a state that already went through parseSave. Time restarts from `now`,
    // so importing a file can't pay out the time since it was exported.
    case "load":
      return { ...action.state, lastTick: action.now ?? action.state.lastTick };

    default:
      return state;
  }
}
