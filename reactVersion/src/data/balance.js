// Tuning numbers. Change these to rebalance the game; no other code needs to change.

// Highest level a skill can reach.
export const MAX_LEVEL = 99;

// Multiplies every XP requirement in the level curve.
//   1    = the real Old School RuneScape curve (level 99 = 13,034,431 XP)
//   0.1  = every level needs a tenth of the XP, so 99 takes a tenth of the time
// The curve keeps its OSRS shape at any value. This is a placeholder until timed
// actions exist (step 5), when we can measure real XP per hour and tune it.
export const XP_SCALE = 0.1;
