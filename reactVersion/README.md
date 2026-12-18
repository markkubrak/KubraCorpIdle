# Kubra Corp Idle (React version)

Welcome to the React version!

An idle game inspired by Old School RuneScape and Melvor Idle, built with React and Vite for my modern web development class. This is the most up to date version of the project. The original vanilla HTML/CSS/JS version is kept in the `vanillaVersion` folder and is still live.

- **Play the React version (with the Bestiary, Project 3):** https://kubracorpidle-p3.netlify.app/
- **React version without the Bestiary (Project 2):** https://kubracorp-r.netlify.app/
- **Original vanilla version:** https://kubracorpidle.netlify.app/

## What you can do

- **Gather:** pick an action (chop trees, mine ore, fish) and press Start. It repeats on its own every 3 seconds, with a progress bar, until you press Stop or Switch to another action.
- **Level up:** Woodcutting, Mining and Fishing each level up using an Old School RuneScape style XP curve, capped at level 99. Higher tiers (oak, iron, trout and so on) need a higher level and give more XP.
- **Inventory:** everything you gather is kept as items.
- **Shop:** sell items for gold, choosing a quantity or selling everything you have of one item. Gold only comes from selling.
- **Save, export, import and reset:** from the Settings section.
- **Bestiary:** look up monsters by name and see their stats, loaded live from the D&D 5e API.

## The Bestiary and the API it uses (Project 3)

The Bestiary uses the **[D&D 5th Edition API](https://www.dnd5eapi.co/)** (`https://www.dnd5eapi.co/api/2014/monsters`). It is free, needs no key, and allows requests from the browser.

- One request loads the list of monster names. The search box filters that list in the browser, so typing never sends a request.
- Clicking a monster sends a second request for that monster's details.
- Both requests go through a custom hook, `useFetch(url)` in `src/hooks/useFetch.js`, which returns `data`, `loading`, `error` and a `retry` function. Every request shows a loading message, then either the data or an error message with a **Try again** button.

**To see the error state:** go to Settings > Developer and tick **Simulate network failure**. The Bestiary then requests an address that does not exist, the API answers 404, and both the list and the selected monster show their error messages. Untick it to load the real data again. This switch is not saved, so it is off after a page reload.

## Some features I wanted to explain

The game keeps gathering even when you close the screen. Try it out for yourself. When you come back, the game works out how much you gathered while you were away, and a small window shows you the progress you made. It is capped at 8 hours for balancing purposes.

At the moment your save is stored in your browser's local storage. If you would like to see where it lives (Chrome), press F12 (Dev Tools) > Application (if you don't see Application, press >> and find it in the drop down menu) > Local Storage, and you will see the key `kubraCorpIdleSave`. Because it lives in your browser, each browser and device has its own save. Use **Export save** in Settings to download a backup file, and **Import save** to load one back.

You can set the XP curve yourself in `src/data/balance.js`. The math is the same as OSRS, scaled by `XP_SCALE`. By default the scale is 0.1, which puts level 99 at about 1.3 million XP, or roughly 30 to 110 hours of play for one skill. If you really want the OSRS experience, set it to 1 (13 million XP for level 99, roughly 300 to 1,100 hours for one skill depending on the action). Feel free to find a comfortable value between 0.1 and 1. The same file also holds the offline cap and the save and update timings.

## Run it locally

You need Node.js installed (the Netlify build uses Node 22). Open a terminal in the **reactVersion** folder, not the repository root, then:

```
npm install
npm run dev
```

Open the address it prints, usually http://localhost:5173.

Other commands:

- `npm run build` builds the site into `dist`
- `npm run preview` serves the built site locally
- `npm run lint` checks the code with ESLint

## How it is organized

```
src/
  data/        game content and tuning: items, skills, actions, balance numbers
  engine/      game rules in plain JavaScript (no React): levels, actions, time, shop
  state/       the reducer that holds the game state, and saving/loading
  hooks/       the game loop timer, the autosave, and useFetch for the Bestiary
  components/  the screen: status, inventory, shop, skills, bestiary, settings, away report
```

The game rules in `engine/` and `state/` don't use React, so they can be tested on their own. The saved state only stores plain data (item ids, numbers and XP); levels are always calculated from XP. Saves have a version number, so older saves are upgraded automatically when the game changes.

Built with React 19 and Vite.

## Deployment

The React version is hosted on Netlify. The build settings are in `netlify.toml`: the build command is `npm run build` and the publish directory is `dist`, with the Netlify base directory set to `reactVersion`.

## What's next

Crafting skills such as Smithing, equipment and tools, combat (Bestiary monsters could become enemies), and a visual polish pass.
