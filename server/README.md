# Kubra Corp Idle API

A REST API for **private cloud save slots** for [Kubra Corp Idle](../reactVersion). Each save belongs to one logged-in player and holds a name and a full game state. Built with Express 5, TypeScript and Supabase (Postgres and Auth), and deployed on Vercel.

- **Production base URL:** https://kubracorp-api-p5.vercel.app
- **Used by:** the game site, https://kubracorpidle-p5.vercel.app
- **Code:** this `server/` folder, on the `project5` branch
- **Security:** Track A. Every `/saves` route needs a login token, and Row Level Security in the database lets each player touch only their own saves. **Reading is private**: nobody can list or read another player's saves.

The Project 4 version (open CRUD, no login) is a separate deployment at https://kubracorp-api.vercel.app, built from the `project4` branch.

## Logging in: the token

The API does not handle passwords. Players log in on the site with Supabase Auth, and the site sends the **access token** Supabase gave it with every request:

```
Authorization: Bearer <access token>
```

To try the API by hand, log in on the site, open the browser console (F12) and copy your token:

```js
copy(JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.startsWith('sb-') && k.endsWith('-auth-token')))).access_token)
```

A token lasts one hour. Then, in PowerShell:

```powershell
$t = Get-Clipboard
Invoke-RestMethod https://kubracorp-api-p5.vercel.app/saves -Headers @{ Authorization = "Bearer $t" }
```

Or in bash (Git Bash, macOS, Linux), with the token in `$TOKEN`:

```bash
curl https://kubracorp-api-p5.vercel.app/saves -H "Authorization: Bearer $TOKEN"
```

## Endpoints

All request and response bodies are JSON. Send `Content-Type: application/json` with every POST and PATCH.

| Method | Path | Login | What it does | Success |
|---|---|---|---|---|
| GET | `/` | no | Health check (also shows the CORS allow list) | 200 |
| GET | `/me` | yes | Who the API thinks you are: `{"user": {"id", "email"}}` | 200 |
| GET | `/saves` | yes | List **your** saves (filter and sort with query parameters) | 200 |
| GET | `/saves/:id` | yes | Get one of your saves, including its game state | 200 |
| POST | `/saves` | yes | Create a save, owned by you | 201 |
| PATCH | `/saves/:id` | yes | Change your save's name, state, or both | 200 |
| DELETE | `/saves/:id` | yes | Delete your save | 200 |

Every route marked "yes" answers **401** without a valid token (see [Errors](#errors)). There is no PUT.

### The save object

```json
{
  "id": 11,
  "user_id": "3f8a2c1e-5b7d-4e9a-8c6f-1d2e3f4a5b6c",
  "name": "Woodcutting run",
  "state": {
    "xp": { "mining": 0, "fishing": 0, "woodcutting": 2500 },
    "gold": 120,
    "lastTick": 0,
    "inventory": {
      "coal": 0, "logs": 40, "trout": 0, "salmon": 0, "shrimp": 0,
      "tinOre": 0, "ironOre": 0, "oakLogs": 3, "copperOre": 0, "willowLogs": 0
    },
    "progressMs": 0,
    "activeAction": "chopOak"
  },
  "created_at": "2026-12-21T02:09:58.148133+00:00",
  "updated_at": "2026-12-21T02:09:58.148133+00:00"
}
```

- `id`, `created_at` and `updated_at` are set by the database. `updated_at` changes on every edit.
- `user_id` is the owner, **always taken from the verified token**. A request body may not contain it.
- `state` is the game state the game keeps in its save: gold, the running action, progress, the last tick, and per-item and per-skill amounts.

### GET `/saves`

Lists **your** saves **without** `state`, to keep the list small. All query parameters are optional:

| Parameter | Values | Default | Example |
|---|---|---|---|
| `name` | text the name must contain (ignores case) | none | `?name=wood` |
| `sort` | `id`, `name`, `created_at`, `updated_at` | `updated_at` | `?sort=name` |
| `order` | `asc`, `desc` | `desc` (newest first) | `?order=asc` |

`GET /saves?name=wood&sort=name&order=asc` returns **200**:

```json
[
  {
    "id": 11,
    "name": "Woodcutting run",
    "created_at": "2026-12-21T02:09:58.148133+00:00",
    "updated_at": "2026-12-21T02:09:58.148133+00:00"
  }
]
```

No matches gives `[]`. A `sort` or `order` that isn't in the list gives **400**, for example `{"error": "sort must be one of: id, name, created_at, updated_at."}`.

### GET `/saves/:id`

Returns **200** with the full save object shown above. It returns **404** `{"error": "Save 11 not found."}` if you have no save with that id, **including when the save belongs to someone else**: another player's save looks exactly like one that doesn't exist. It returns **400** if the id is not a positive whole number (`/saves/abc`).

### POST `/saves`

Body:

```json
{
  "name": "Woodcutting run",
  "state": {
    "gold": 120,
    "activeAction": "chopOak",
    "inventory": { "logs": 40, "oakLogs": 3 },
    "xp": { "woodcutting": 2500 }
  }
}
```

- `name` (required): a string, 1 to 50 characters after trimming spaces.
- `state` (required): an object. Every field in it is optional, and missing amounts count as 0, so `"state": {}` is a brand-new game.
  - `gold`, `progressMs`, `lastTick`: numbers, 0 or more.
  - `activeAction`: `null`, or an action id: `chopLogs`, `chopOak`, `chopWillow`, `mineCopper`, `mineTin`, `mineIron`, `mineCoal`, `fishShrimp`, `fishTrout`, `fishSalmon`.
  - `inventory`: `{ itemId: amount }` using the item ids `logs`, `oakLogs`, `willowLogs`, `copperOre`, `tinOre`, `ironOre`, `coal`, `shrimp`, `trout`, `salmon`.
  - `xp`: `{ skillId: amount }` using the skill ids `woodcutting`, `mining`, `fishing`.
- `user_id` is **not allowed**: it gives **400** `The owner is taken from your login token.`

It returns **201** with the full save object (every amount filled in, `user_id` set to you) and a `Location: /saves/11` header.

### PATCH `/saves/:id`

Send `name`, `state`, or both, with the same rules as POST. A `state` you send **replaces** the whole stored state; it is not merged into it. Example body: `{"name": "Woodcutting run 2"}`.

It returns **200** with the updated save, **404** if you have no save with that id (nothing is changed), and **400** for a bad id or body. An empty body `{}` is also a 400 ("Nothing to change").

### DELETE `/saves/:id`

Returns **200** with the save that was deleted, so a client could offer an undo. It returns **404** if you have no save with that id (nothing is deleted) and **400** for a bad id.

### Errors

Every error is JSON with an `error` message. Validation errors also list every problem in `details`:

```json
{
  "error": "The save is not valid.",
  "details": [
    "name must be 1 to 50 characters after trimming spaces (got 0).",
    "state.gold must be a number that is 0 or more.",
    "Request body: do not send \"user_id\". The owner is taken from your login token."
  ]
}
```

| Status | When |
|---|---|
| 400 | Bad id, bad query parameter, body that isn't valid JSON, a body that fails validation, or `user_id` in a body |
| 401 | No `Authorization: Bearer` header, or a token that is made up, forged, expired or not a login token (such as the publishable key) |
| 404 | You have no save with that id (it doesn't exist, or it isn't yours), or no route for that method and path |
| 413 | Body over 100 KB |
| 500 | Something failed on the server, in the database, or reaching Supabase. The details go to the server log, not to the client. |

A browser on a site that isn't in the CORS allow list can't read any of these answers.

## Example requests

With a token in `$t` (see [Logging in](#logging-in-the-token)). In PowerShell:

```powershell
Invoke-RestMethod -Method Post -Uri https://kubracorp-api-p5.vercel.app/saves -Headers @{ Authorization = "Bearer $t" } -ContentType "application/json" -Body '{"name": "My first run", "state": {}}'
```

```powershell
Invoke-RestMethod "https://kubracorp-api-p5.vercel.app/saves?sort=name&order=asc" -Headers @{ Authorization = "Bearer $t" }
```

In bash:

```bash
curl -X POST https://kubracorp-api-p5.vercel.app/saves \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "My first run", "state": {}}'
```

Without a token, every `/saves` request gets 401:

```bash
curl https://kubracorp-api-p5.vercel.app/saves
# {"error":"Log in first: send an 'Authorization: Bearer <token>' header."}
```

## The attacker test

[`scripts/attackerTest.mjs`](scripts/attackerTest.mjs) tries to get at saves without permission, through this API and through Supabase's own data API (`/rest/v1/user_saves`, the "side door" anyone with the publishable key can call), and checks that every attempt fails. It makes one throwaway save and deletes it at the end.

```powershell
npm run attack-test
```

That runs the checks that need no login. For the full test, first put the tokens of **two different accounts** in `T1` and `T2` (copy each token as shown above, then `$env:T1 = Get-Clipboard`, and the same for `T2`). It tests the live API unless `API_URL` is set (for example to `http://localhost:3000`).

| Attack | Expected |
|---|---|
| API: no token, made-up token, publishable key as the token, forged tokens (ES256, RS256, PS256, `none`) | 401 |
| API: account 2 reads, renames or deletes account 1's save | 404, save unchanged |
| API: account 2's list | doesn't include account 1's save |
| API: `user_id` in the body | 400 |
| Side door: visitor (no token) reads, adds, deletes; made-up token reads | 401 |
| Side door: account 2 reads, renames or deletes account 1's save | 200 `[]` (no rows touched) |
| Side door: account 2 adds a save owned by account 1 | 403 |

Last full run against the live deployment (2026-12-21): **30 of 30 passed**.

## Run it locally

You need Node 24 and a Supabase project.

1. Create the table: in the Supabase dashboard, open SQL Editor, paste [`sql/002_create_user_saves.sql`](sql/002_create_user_saves.sql), and run it. It ends by listing the four policies it made.
2. Copy `.env.example` to `.env` and fill in the values.
3. Install and start:

   ```
   npm install
   npm run dev
   ```

   The API runs at http://localhost:3000 and restarts when you save a file.

| Script | What it does |
|---|---|
| `npm run dev` | Run with auto-restart, loading `.env` |
| `npm start` | Run once, loading `.env` |
| `npm run typecheck` | Check the TypeScript types |
| `npm run gen:types` | Regenerate `src/database.types.ts` from the database (needs `npx supabase login` first) |
| `npm run attack-test` | Run [the attacker test](#the-attacker-test) |

### Environment variables

| Name | Value |
|---|---|
| `SUPABASE_URL` | The project address, like `https://<ref>.supabase.co`, with no `/rest/v1` at the end |
| `SUPABASE_PUBLISHABLE_KEY` | The Supabase **publishable** key (`sb_publishable_...`). The API combines it with each player's token, so the database treats every query as that player. |
| `CORS_ORIGINS` | Sites allowed to call the API from a browser, comma-separated, no slash at the end: `http://localhost:5173,https://kubracorpidle-p5.vercel.app`. A `*` is refused at startup. |

The Supabase **secret** key is not needed: this API never uses it, so no code path can bypass Row Level Security. On Vercel these are set in the project's environment variables, not in a file. `.env` is listed in both `.gitignore` and `.vercelignore`.

### Deploy

From this folder: `npx vercel --prod` (the folder is linked to the Vercel project `kubracorp-api-p5`). Pushing to GitHub does **not** update the live API, and a change to an environment variable needs a redeploy. `vercel.json` sets the Express framework preset.

## How the code works

```
src/
  server.ts               app setup: middleware order, routes, listen locally only
  corsOrigins.ts          the CORS allow list, read from CORS_ORIGINS
  db.ts                   clientForUser(token): a Supabase client that acts as one player
  database.types.ts       generated by `supabase gen types` (don't edit by hand)
  httpError.ts            an Error with an HTTP status (and optional details)
  middleware/
    requestLogger.ts      logs "METHOD /path status time" once each response is sent
    requireAuth.ts        checks the Bearer token, sets req.user and req.userDb
    errorHandlers.ts      JSON 404 for unknown routes, and the central error handler
  routes/saves.ts         the five /saves routes, all behind requireAuth
  validation/saveBody.ts  checks POST and PATCH bodies
  game/gameData.ts        copy of the game's item, skill and action ids
scripts/attackerTest.mjs  the attacker test
sql/
  001_create_saves.sql       the Project 4 table (used by the Project 4 deployment only)
  002_create_user_saves.sql  the Project 5 table, its owner column, and its RLS policies
```

What happens to a request, in order:

1. **`requestLogger`** starts a timer and logs one line when the response finishes. On Vercel these lines appear in the project's Logs tab.
2. **`cors`** adds `Access-Control-Allow-Origin` only for sites in `CORS_ORIGINS`, and answers the browser's preflight (`OPTIONS`) request before anything else runs.
3. **`express.json()`** parses the body. Invalid JSON goes straight to the error handler as a 400.
4. **`requireAuth`** (in front of every `/saves` route and `/me`) reads `Authorization: Bearer <token>` and checks the token with **`getClaims()`** (see below). A missing or bad token stops the request with **401**. A good one sets `req.user` (the id from the token's `sub` claim) and `req.userDb`, a Supabase client made from the publishable key **plus this token**.
5. **The route** in `routes/saves.ts` gets the user and their client with `authOf(req)`, then checks the id (`parseId`) and the body (`parseNewSave` / `parseSaveChanges`). A bad request is rejected **before** touching the database, by throwing an `HttpError(400, ...)`.
6. **Supabase** runs the query **as the player**. Postgres reads the user id from the token (`auth.uid()`), and the RLS policies on `user_saves` only let a query see and change rows where `user_id = auth.uid()`. The routes also add `.eq("user_id", user.id)` themselves, and POST sets `user_id` from the token. Column names and row shapes are checked by TypeScript (`createClient<Database>`, `Response<UserSaveRow>`).
7. **Not found:** reads, updates and deletes use `.maybeSingle()`, which returns `null` when no row matches. Someone else's save is hidden by RLS, so it matches nothing either. That `null` becomes a 404.
8. **`errorHandler`** turns anything thrown into JSON. In Express 5, errors thrown inside `async` handlers and middleware reach it automatically, so the code needs no `try/catch` for that. Unexpected errors become a generic 500, and the real error is logged on the server only.

### `getClaims()` instead of `getUser()`

A Supabase access token is a JWT: a JSON payload (user id, role, expiry time) plus a signature made with Supabase's **private** key. This project signs tokens with an asymmetric ES256 key, so anyone can check a signature with the matching **public** key, which Supabase publishes at `/auth/v1/.well-known/jwks.json`.

- **`getUser(token)`** sends the token to Supabase Auth on **every request** and gets the user back. It is always up to date: a player who logged out or was deleted is turned away at once. It costs a network round trip per request and depends on Supabase Auth being reachable.
- **`getClaims(token)`**, which this API uses, checks the signature and the expiry time **right here**, with the public key. supabase-js fetches that key once and keeps it for 10 minutes. It is faster and needs no call to Supabase for most requests. The trade-off: a token that was valid stays valid until it expires (at most an hour), even if the player logs out somewhere else in the meantime.

For game saves, that trade-off is fine. Two details in `requireAuth.ts`:

- The token must also have `role: "authenticated"` and a user id in `sub`, so other signed tokens (such as an old-style anon key) are refused.
- For some forged tokens, such as one naming Supabase's real key id with the unsupported algorithm `PS256`, `getClaims` **throws** instead of returning an error. Without a `try/catch` that would be a 500. The middleware turns every failure into a 401, except "couldn't reach Supabase to fetch the key", which really is a server problem and stays a 500. The attacker test sends these forged tokens.

### Design choices

- **Private reading.** Saves are personal game progress, so nobody else needs to see them. The `user_saves` table gives the visitor role (`anon`) no privileges at all.
- **Two locks.** RLS in the database is the real guarantee; the routes' own `user_id` filter is a second lock in case RLS were ever switched off by mistake. The same idea applies to names: the database also enforces the 1 to 50 character rule, as a backup to validation.
- **No secret key.** Queries run with the publishable key and the player's token, so a bug in a route still can't reach another player's saves.
- **404, not 403, for someone else's save.** Answering "forbidden" would confirm the save exists; "not found" tells an attacker nothing.
- **Strict validation.** The game's own save loader quietly repairs a broken save. The API rejects it instead and lists every problem, so the caller knows what to fix.
- **Vercel.** `server.ts` ends with `export default app`, and only calls `app.listen` when `process.env.VERCEL` is not set, because Vercel runs the app itself.
- **TypeScript 6.** TypeScript is pinned to 6.x because Vercel's build could not find the Node types when compiling with TypeScript 7's new native compiler.
