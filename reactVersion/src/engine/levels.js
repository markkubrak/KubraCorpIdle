import { MAX_LEVEL, XP_SCALE } from "../data/balance";

// Leveling rules, using the Old School RuneScape XP curve.
// Only XP is ever stored; level is always calculated from it.

// Builds the table of XP needed to reach each level.
//   table[level] = total XP required to be that level (table[1] = 0).
// At scale 1 this is exactly the OSRS table (level 99 = 13,034,431 XP).
export function buildXpTable(scale = XP_SCALE) {
  const table = [0, 0]; // index 0 is unused so that table[level] reads naturally
  let points = 0;

  for (let level = 1; level < MAX_LEVEL; level++) {
    points += Math.floor(level + 300 * 2 ** (level / 7));
    const required = Math.floor((points / 4) * scale);
    // Small scales can make early levels collide; keep every level at least 1 XP apart.
    table[level + 1] = Math.max(required, table[level] + 1);
  }

  return table;
}

const XP_TABLE = buildXpTable();

export function levelFromXp(xp, table = XP_TABLE) {
  let level = 1;
  while (level < MAX_LEVEL && xp >= table[level + 1]) level++;
  return level;
}

// XP still needed for the next level, or 0 at max level.
export function xpToNextLevel(xp, table = XP_TABLE) {
  const level = levelFromXp(xp, table);
  return level >= MAX_LEVEL ? 0 : table[level + 1] - xp;
}
