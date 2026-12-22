# Kubra Corp Idle (React version)

Welcome to the React version!

An idle game inspired by Old School RuneScape and Melvor Idle, built with React and Vite for my modern web development class. This is the most up to date version of the project. The original vanilla HTML/CSS/JS version is kept in the `vanillaVersion` folder and is still live.

- **Play the latest version (with login and cloud saves, Project 5):** https://kubracorpidle-p5.vercel.app
- **Its API:** https://kubracorp-api-p5.vercel.app (code and docs in [`../server`](../server))
- Project 3 (with the Bestiary, no login): https://kubracorpidle-p3.netlify.app/
- Project 2 (without the Bestiary): https://kubracorp-r.netlify.app/
- Original vanilla version: https://kubracorpidle.netlify.app/

## What you can do

- **Gather:** pick an action (chop trees, mine ore, fish) and press Start. It repeats on its own every 3 seconds, with a progress bar, until you press Stop or Switch to another action.
- **Level up:** Woodcutting, Mining and Fishing each level up using an Old School RuneScape style XP curve, capped at level 99. Higher tiers (oak, iron, trout and so on) need a higher level and give more XP.
- **Inventory:** everything you gather is kept as items.
- **Shop:** sell items for gold, choosing a quantity or selling everything you have of one item. Gold only comes from selling.
- **Save, export, import and reset:** from the Settings section.
- **Bestiary:** look up monsters by name and see their stats, loaded live from the D&D 5e API.
- **Account:** sign up, log in and log out with email and password. The header shows who is logged in, and you stay logged in after a refresh.
- **Cloud saves (logged-in players only):** save your game under a name, then load, overwrite or delete it from any browser. Only you can see your saves.

## Login and cloud saves (Project 5)

Login uses **Supabase Auth** through `supabase-js`, set up in `src/services/supabase.js` with the **publishable** key (it is meant to be public; the database's Row Level Security decides what it can do).

- `src/components/AuthPanel.jsx`: the email and password form, shown only while nobody is logged in. Sign up, log in, and readable error messages. The password goes straight to Supabase, never to our API.
- `src/hooks/useAuth.js`: who is logged in. On page load `getSession()` restores the saved session, and `onAuthStateChange()` keeps the page in sync after logging in, logging out, or the automatic hourly token refresh.
- `src/components/Header.jsx`: "Logged in as ..." and the Log out button.

Cloud saves talk to **our own API** (address from `VITE_API_URL`), not to the database directly:

- `src/services/savesApi.js`: one function per API call. Each request gets the current access token from supabase-js and sends it as `Authorization: Bearer <token>`. Error answers from the API become readable messages.
- `src/hooks/useCloudSaves.js`: loads your list of saves, with `loading`, `error` and a `reload` function.
- `src/components/CloudSaves.jsx`: the panel. `App.jsx` only renders it when someone is logged in, so a visitor never sees it. Load, Overwrite and Delete ask for confirmation first. While the list loads it shows the loading spinner, and if it fails, an error message with **Try again**.
- `src/state/saveGame.js`: `savedState()` picks the part of the game state that gets uploaded, and `parseCloudState()` checks a downloaded save with the same code that checks imported save files, so a broken save can't break the game. Loading a cloud save doesn't grant offline progress for the time since it was saved.

How the API keeps each player's saves private is explained in [the repository README](../README.md#how-a-request-is-protected-code-walkthrough) and [the API's README](../server/README.md).

## The Bestiary and the API it uses (Project 3)

The Bestiary uses the **[D&D 5th Edition API](https://www.dnd5eapi.co/)** (`https://www.dnd5eapi.co/api/2014/monsters`). It is free, needs no key, and allows requests from the browser.

- One request loads the list of monster names. The search box filters that list in the browser, so typing never sends a request.
- Clicking a monster sends a second request for that monster's details.
- Both requests go through a custom hook, `useFetch(url)` in `src/hooks/useFetch.js`, which returns `data`, `loading`, `error` and a `retry` function. Every request shows a loading message, then either the data or an error message with a **Try again** button.

**To see the error state:** go to Settings > Developer and tick **Simulate network failure**. The Bestiary then requests an address that does not exist, the API answers 404, and both the list and the selected monster show their error messages. Untick it to load the real data again. This switch is not saved, so it is off after a page reload.

## Some features I wanted to explain

The game keeps gathering even when you close the screen. Try it out for yourself. When you come back, the game works out how much you gathered while you were away, and a small window shows you the progress you made. It is capped at 8 hours for balancing purposes.

Your game is also saved automatically in your browser's local storage (cloud saves are an extra, when you choose them). If you would like to see where it lives (Chrome), press F12 (Dev Tools) > Application (if you don't see Application, press >> and find it in the drop down menu) > Local Storage, and you will see the key `kubraCorpIdleSave`. Because it lives in your browser, each browser and device has its own save. Use **Export save** in Settings to download a backup file, and **Import save** to load one back.

You can set the XP curve yourself in `src/data/balance.js`. The math is the same as OSRS, scaled by `XP_SCALE`. By default the scale is 0.1, which puts level 99 at about 1.3 million XP, or roughly 30 to 110 hours of play for one skill. If you really want the OSRS experience, set it to 1 (13 million XP for level 99, roughly 300 to 1,100 hours for one skill depending on the action). Feel free to find a comfortable value between 0.1 and 1. The same file also holds the offline cap and the save and update timings.

## Run it locally

You need Node.js installed. Open a terminal in the **reactVersion** folder, not the repository root. Copy `.env.example` to `.env.local` and fill it in (see below), then:

```
npm install
npm run dev
```

Open the address it prints, usually http://localhost:5173.

### Environment variables

Set in `.env.local` locally and in the Vercel project's settings for the live site. Vite puts every `VITE_` value into the built JavaScript where anyone can read it, so only public values go here, **never the Supabase secret key**.

| Name | Value |
|---|---|
| `VITE_API_URL` | Our API's address, no slash at the end: the live API, or `http://localhost:3000` when running `server/` locally |
| `VITE_SUPABASE_URL` | The Supabase project address |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | The Supabase publishable key (`sb_publishable_...`) |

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
  services/    the Supabase client (login) and the calls to our API (cloud saves)
  hooks/       the game loop timer, the autosave, useFetch for the Bestiary, useAuth, useCloudSaves
  components/  the screen: account, status, inventory, shop, skills, bestiary, cloud saves, settings
```

The game rules in `engine/` and `state/` don't use React, so they can be tested on their own. The saved state only stores plain data (item ids, numbers and XP); levels are always calculated from XP. Saves have a version number, so older saves are upgraded automatically when the game changes.

Built with React 19 and Vite.

## Deployment

The Project 5 site is hosted on **Vercel**: from this folder, `npx vercel --prod` (the folder is linked to the Vercel project `kubracorpidle-p5`; `vercel.json` sets the Vite preset). Pushing to GitHub does not update it, and a changed environment variable needs a redeploy.

The Project 2 and 3 sites are hosted on Netlify from their own branches. Their build settings are in `netlify.toml`: the build command is `npm run build` and the publish directory is `dist`, with the Netlify base directory set to `reactVersion`.

## What's next

Crafting skills such as Smithing, equipment and tools, combat (Bestiary monsters could become enemies), and a visual polish pass.
