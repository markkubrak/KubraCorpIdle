// COPY of reactVersion/src/data/gameData.js (the server deploys on its own and
// can't import from the game's folder). If you add items, skills or actions to
// the game, copy that file over this one so the API accepts the new ids.

// Static game definitions. Pure data: no functions, no React.
// Keys are ids; they are what gets stored in state and in saves.

// Everything the player can own. `sellPrice` is unused until the gold/shop step.
export const items = {
  logs: { label: "Logs", sellPrice: 1 },
  oakLogs: { label: "Oak logs", sellPrice: 3 },
  willowLogs: { label: "Willow logs", sellPrice: 6 },

  copperOre: { label: "Copper ore", sellPrice: 2 },
  tinOre: { label: "Tin ore", sellPrice: 2 },
  ironOre: { label: "Iron ore", sellPrice: 5 },
  coal: { label: "Coal", sellPrice: 8 },

  shrimp: { label: "Shrimp", sellPrice: 1 },
  trout: { label: "Trout", sellPrice: 4 },
  salmon: { label: "Salmon", sellPrice: 7 },
};

export const skills = {
  woodcutting: { label: "Woodcutting", flavor: "The trees speak your name..." },
  mining: { label: "Mining", flavor: "The mines, you yearn for them." },
  fishing: { label: "Fishing", flavor: "White whale, holy grail." },
};

// Things the player can do. Adding content = adding a row here, no new code.
//   skill    - which skill gets the XP and sets the level requirement
//   levelReq - skill level needed to do it
//   durationMs - how long one repetition takes
//   xp       - XP gained each time
//   output   - item id gained (1 each time)
//   inputs   - optional { itemId: quantity } consumed each time. Gathering has
//              none; crafting recipes (smithing etc.) will use it, e.g.
//              { skill: "smithing", inputs: { copperOre: 1, tinOre: 1 }, output: "bronzeBar", ... }
export const actions = {
  chopLogs: { label: "Chop logs", skill: "woodcutting", levelReq: 1, xp: 10, durationMs: 3000, output: "logs" },
  chopOak: { label: "Chop oak", skill: "woodcutting", levelReq: 15, xp: 20, durationMs: 3000, output: "oakLogs" },
  chopWillow: { label: "Chop willow", skill: "woodcutting", levelReq: 30, xp: 30, durationMs: 3000, output: "willowLogs" },

  mineCopper: { label: "Mine copper", skill: "mining", levelReq: 1, xp: 10, durationMs: 3000, output: "copperOre" },
  mineTin: { label: "Mine tin", skill: "mining", levelReq: 1, xp: 10, durationMs: 3000, output: "tinOre" },
  mineIron: { label: "Mine iron", skill: "mining", levelReq: 15, xp: 20, durationMs: 3000, output: "ironOre" },
  mineCoal: { label: "Mine coal", skill: "mining", levelReq: 30, xp: 30, durationMs: 3000, output: "coal" },

  fishShrimp: { label: "Fish shrimp", skill: "fishing", levelReq: 1, xp: 10, durationMs: 3000, output: "shrimp" },
  fishTrout: { label: "Fish trout", skill: "fishing", levelReq: 20, xp: 25, durationMs: 3000, output: "trout" },
  fishSalmon: { label: "Fish salmon", skill: "fishing", levelReq: 30, xp: 35, durationMs: 3000, output: "salmon" },
};
