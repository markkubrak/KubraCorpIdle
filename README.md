# Kubra Corp Idle

An idle game inspired by Old School RuneScape and Melvor Idle, built for CSC 436 (Full-Stack Web Development). You gather wood, ore and fish, level up skills, and sell what you gather. **Log in and your saves are kept in the cloud**, private to your account.

## Project 5: full-stack integration

| What | Where |
|---|---|
| **Live site** | https://kubracorpidle-p5.vercel.app |
| **Live API** | https://kubracorp-api-p5.vercel.app |
| Code | this repository, branch `project5`: the site in [`reactVersion/`](./reactVersion), the API in [`server/`](./server) |
| Track | **A** (Row Level Security), with the `getClaims()` bonus |
| Reading | **Private.** Every API route needs a login, and you only ever see your own saves. A visitor sees nothing, through the API or through Supabase directly. |

- **Sign up, log in, log out** with email and password (Supabase Auth). The header shows who is logged in, and a refresh keeps you logged in.
- **Cloud saves** (logged-in players only): save your game under a name, then load, overwrite or delete it from any browser.

More detail: [the site's README](./reactVersion/README.md) and [the API's README](./server/README.md), which documents every endpoint.

## How a request is protected (code walkthrough)

What happens when a logged-in player presses **Load** on a cloud save:

1. **Logging in.** The password goes from the login form (`reactVersion/src/components/AuthPanel.jsx`) **straight to Supabase Auth**, never to our API. Supabase checks it and gives the browser a **session**, which holds an **access token**: a JWT that says who you are, signed with Supabase's private key and valid for an hour. supabase-js keeps it in localStorage and refreshes it before it expires. `useAuth.js` restores it on page load (`getSession()`) and follows every change (`onAuthStateChange()`).
2. **Calling the API.** `reactVersion/src/services/savesApi.js` gets the current token from supabase-js and sends it with the request: `Authorization: Bearer <token>`. The API's address comes from `VITE_API_URL`.
3. **CORS.** The browser only lets the site read the answer because the API lists the site's address in its allow list (`server/src/corsOrigins.ts`, from `CORS_ORIGINS`). There is no wildcard.
4. **Checking the token.** Before any `/saves` route runs, `server/src/middleware/requireAuth.ts` checks the token with `getClaims()`: the signature against Supabase's **public** key, and the expiry time. Only Supabase has the private key, so a token that passes is genuine. No token, a made-up token, an expired one or a forged one gets **401** and the route never runs. A good token gives the route `req.user` (the user id comes from the token, never from the request body).
5. **Querying as the user.** The route talks to the database through a Supabase client built from the **publishable** key plus the user's token (`clientForUser` in `server/src/db.ts`). The API never uses the secret key, so it has no power to bypass security.
6. **Row Level Security.** In the database, the `user_saves` table has one policy for each of select, insert, update and delete, all requiring `user_id = auth.uid()`: the row must belong to the user named in the token (`server/sql/002_create_user_saves.sql`). Someone else's save is simply invisible, so the API answers **404** and nothing changes. The routes also filter on `user_id` as a second lock.
7. **Back in the game,** the save's state is checked by the same code that checks imported save files (`parseCloudState` in `reactVersion/src/state/saveGame.js`) before it replaces your progress.

### Proof: the attacker test

[`server/scripts/attackerTest.mjs`](./server/scripts/attackerTest.mjs) attacks the live API and Supabase's own data API (the "side door") and checks that every attempt fails:

- No token, a made-up token, the publishable key used as a token, and forged tokens: **401**.
- Account 2 reading, renaming or deleting account 1's save through the API: **404**, and the save is unchanged. Sending `user_id` in a body: **400**.
- Through the side door: a visitor gets **401**. Account 2 reading, renaming or deleting account 1's save gets `200 []` (no rows touched), and adding a save owned by account 1 gets **403**.

Last run against the live deployment (2026-12-21): **30 of 30 passed**. To run it, see [the API's README](./server/README.md#the-attacker-test).

## Run both ends locally

You need Node 24 and a Supabase project with [`server/sql/002_create_user_saves.sql`](./server/sql/002_create_user_saves.sql) run in its SQL Editor.

1. **API:** in `server/`, copy `.env.example` to `.env`, fill it in, then `npm install` and `npm run dev`. It runs at http://localhost:3000.
2. **Site:** in `reactVersion/`, copy `.env.example` to `.env.local`, fill it in (set `VITE_API_URL=http://localhost:3000` to use your local API), then `npm install` and `npm run dev`. It runs at http://localhost:5173.

### Environment variables (names only; values are never committed)

| Name | Used by | What it is |
|---|---|---|
| `VITE_API_URL` | site | The API's address, no slash at the end |
| `VITE_SUPABASE_URL` | site | The Supabase project address |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | site | Supabase's **publishable** key (safe to be public; RLS decides what it can do) |
| `SUPABASE_URL` | API | The Supabase project address, with no `/rest/v1` |
| `SUPABASE_PUBLISHABLE_KEY` | API | The publishable key, used together with each user's token |
| `CORS_ORIGINS` | API | Comma-separated sites allowed to call the API: the live site and `http://localhost:5173` |

The Supabase **secret** key is in none of these: not in a `VITE_` variable, not in the site, and not in this repository. The Project 5 API doesn't use it at all.

## Deploying

Two Vercel projects, each deployed from its own folder with `npx vercel --prod`: `reactVersion/` (the site) and `server/` (the API). Pushing to GitHub does **not** update them, and a changed environment variable needs a redeploy.

## Earlier projects in this repository

| Project | Branch | Live |
|---|---|---|
| Original vanilla HTML/CSS/JS game | [`vanillaVersion/`](./vanillaVersion) | https://kubracorpidle.netlify.app/ |
| 2: React game | `reactVersion` | https://kubracorp-r.netlify.app/ |
| 3: Async React (the Bestiary) | `project3` | https://kubracorpidle-p3.netlify.app/ |
| 4: Express + Supabase API, open CRUD | `project4` | https://kubracorp-api.vercel.app |
