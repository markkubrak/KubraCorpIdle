// Tuning numbers. Change these to rebalance the game; no other code needs to change.

// Highest level a skill can reach.
export const MAX_LEVEL = 99;

// Multiplies every XP requirement in the level curve.
//   1    = the real Old School RuneScape curve (level 99 = 13,034,431 XP)
//   0.1  = every level needs a tenth of the XP, so 99 takes a tenth of the time
// The curve keeps its OSRS shape at any value. This is a placeholder until timed
// actions exist (step 5), when we can measure real XP per hour and tune it.
export const XP_SCALE = 0.1;

// Longest stretch of time that gets credited at once, so a long absence (or a
// forgotten tab) can't pay out unlimited progress. 8 hours.
export const OFFLINE_CAP_MS = 8 * 60 * 60 * 1000;

// How often the game updates while the page is open.
export const TICK_MS = 250;

// Only show the "while you were away" card for gaps at least this long.
export const AWAY_REPORT_MIN_MS = 60 * 1000;

// How often the game saves while the page is open.
export const SAVE_INTERVAL_MS = 5000;
