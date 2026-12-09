import { items } from "../data/gameData";

// Selling items for gold. Plain JS, no React, so the reducer and the UI share
// the same check.

// True if `quantity` is a whole number from 1 up to how many of the item the
// player owns.
export function canSell(state, itemId, quantity) {
  if (!Object.hasOwn(items, itemId)) return false;
  return (
    Number.isInteger(quantity) && quantity >= 1 && quantity <= state.inventory[itemId]
  );
}

// Gold earned for selling `quantity` of an item.
export function sellValue(itemId, quantity) {
  return items[itemId].sellPrice * quantity;
}

// Sells items and returns the new state, or the same state if the sale is invalid.
export function sellItem(state, itemId, quantity) {
  if (!canSell(state, itemId, quantity)) return state;

  return {
    ...state,
    gold: state.gold + sellValue(itemId, quantity),
    inventory: { ...state.inventory, [itemId]: state.inventory[itemId] - quantity },
  };
}
