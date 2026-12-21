# Kubra Corp Idle API

A REST API for **cloud save slots** for [Kubra Corp Idle](../reactVersion). Each save has a name and a full game state. Built for CSC 436 Project 4 with Express 5, TypeScript and Supabase (Postgres), and deployed on Vercel.

- **Production base URL:** https://kubracorp-api.vercel.app
- **Code:** this `server/` folder, on the `project4` branch

Try it (works in any terminal, including PowerShell):

```
curl https://kubracorp-api.vercel.app/saves
```

## Endpoints

All request and response bodies are JSON. Send `Content-Type: application/json` with every POST and PATCH.

| Method | Path | What it does | Success |
|---|---|---|---|
| GET | `/` | Health check | 200 |
| GET | `/saves` | List saves (filter and sort with query parameters) | 200 |
| GET | `/saves/:id` | Get one save, including its game state | 200 |
| POST | `/saves` | Create a save | 201 |
| PATCH | `/saves/:id` | Change a save's name, state, or both | 200 |
| DELETE | `/saves/:id` | Delete a save | 200 |

### The save object

```json
{
  "id": 11,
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
- `state` is the game state the game keeps in its save: gold, the running action, progress, the last tick, and per-item and per-skill amounts.

### GET `/saves`

Lists saves **without** `state`, to keep the list small. All query parameters are optional:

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

Returns **200** with the full save object shown above. It returns **404** `{"error": "Save 11 not found."}` if no save has that id, and **400** if the id is not a positive whole number (`/saves/abc`).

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

It returns **201** with the full save object (every amount filled in) and a `Location: /saves/11` header.

### PATCH `/saves/:id`

Send `name`, `state`, or both, with the same rules as POST. A `state` you send **replaces** the whole stored state; it is not merged into it. Example body: `{"name": "Woodcutting run 2"}`.

It returns **200** with the updated save, **404** if the save doesn't exist, and **400** for a bad id or body. An empty body `{}` is also a 400 ("Nothing to change").

### DELETE `/saves/:id`

Returns **200** with the save that was deleted, so a client could offer an undo. It returns **404** if the save doesn't exist and **400** for a bad id.

### Errors

Every error is JSON with an `error` message. Validation errors also list every problem in `details`:

```json
{
  "error": "The save is not valid.",
  "details": [
    "name must be 1 to 50 characters after trimming spaces (got 0).",
    "state.gold must be a number that is 0 or more.",
    "state.activeAction must be null or one of: chopLogs, chopOak, chopWillow, mineCopper, mineTin, mineIron, mineCoal, fishShrimp, fishTrout, fishSalmon."
  ]
}
```

| Status | When |
|---|---|
| 400 | Bad id, bad query parameter, body that isn't valid JSON, or a body that fails validation |
| 404 | No save with that id, or no route for that method and path |
| 413 | Body over 100 KB |
| 500 | Something failed on the server or in the database. The details go to the server log, not to the client. |

## Example requests

Create a save, then read the list. In bash (Git Bash, macOS, Linux):

```bash
curl -X POST https://kubracorp-api.vercel.app/saves \
  -H "Content-Type: application/json" \
  -d '{"name": "My first run", "state": {}}'

curl "https://kubracorp-api.vercel.app/saves?sort=name&order=asc"
```

In PowerShell:

```powershell
Invoke-RestMethod -Method Post -Uri https://kubracorp-api.vercel.app/saves -ContentType "application/json" -Body '{"name": "My first run", "state": {}}'
```

```powershell
Invoke-RestMethod "https://kubracorp-api.vercel.app/saves?sort=name&order=asc"
```

## Run it locally

You need Node 24 and a Supabase project.

1. Create the table: in the Supabase dashboard, open SQL Editor, paste [`sql/001_create_saves.sql`](sql/001_create_saves.sql), and run it.
2. Copy `.env.example` to `.env` and fill in both values.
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

### Environment variables

| Name | Value |
|---|---|
| `SUPABASE_URL` | The project address, like `https://<ref>.supabase.co`, with no `/rest/v1` at the end |
| `SUPABASE_SECRET_KEY` | The Supabase **secret** key (`sb_secret_...`). Server only: never commit it or send it to a browser. |

On Vercel these are set in the project's environment variables, not in a file. `.env` is listed in both `.gitignore` and `.vercelignore`.

### Deploy

From this folder: `npx vercel --prod`. Pushing to GitHub does **not** update the live API, and a change to an environment variable needs a redeploy.

## How the code works

```
src/
  server.ts              app setup: middleware order, routes, listen locally only
  db.ts                  the one Supabase client, typed with the generated types
  database.types.ts      generated by `supabase gen types` (don't edit by hand)
  httpError.ts           an Error with an HTTP status (and optional details)
  middleware/
    requestLogger.ts     logs "METHOD /path status time" once each response is sent
    errorHandlers.ts     JSON 404 for unknown routes, and the central error handler
  routes/saves.ts        the five /saves routes
  validation/saveBody.ts checks POST and PATCH bodies
  game/gameData.ts       copy of the game's item, skill and action ids
sql/001_create_saves.sql the table, its name check, the updated_at trigger, and RLS
```

What happens to a request, in order:

1. **`requestLogger`** starts a timer and logs one line when the response finishes. On Vercel these lines appear in the project's Logs tab.
2. **`express.json()`** parses the body. Invalid JSON goes straight to the error handler as a 400.
3. **The route** in `routes/saves.ts` checks the id (`parseId`) and the body (`parseNewSave` / `parseSaveChanges`). A bad request is rejected **before** touching the database, by throwing an `HttpError(400, ...)`.
4. **Supabase** runs the query. The client is created with `createClient<Database>`, so column names and row shapes are checked by TypeScript. Handlers declare what they send, for example `Response<SaveRow>`.
5. **Not found:** reads, updates and deletes use `.maybeSingle()`, which returns `null` instead of an error when no row matches. That `null` becomes a 404.
6. **`errorHandler`** turns anything thrown into JSON. In Express 5, errors thrown inside `async` handlers reach it automatically, so the routes need no `try/catch`. Unexpected errors become a generic 500, and the real error is logged on the server only.

Design choices:

- **Strict validation.** The game's own save loader quietly repairs a broken save. The API rejects it instead and lists every problem, so the caller knows what to fix.
- **Two layers of checks.** The database also enforces the 1 to 50 character name rule, as a backup to the API's validation.
- **Row Level Security** is on, with no policies. Supabase's public data API returns nothing from this table. This API uses the secret key, which bypasses RLS on the server.
- **Vercel.** `server.ts` ends with `export default app`, and only calls `app.listen` when `process.env.VERCEL` is not set, because Vercel runs the app itself.
- **TypeScript 6.** TypeScript is pinned to 6.x because Vercel's build could not find the Node types when compiling with TypeScript 7's new native compiler.
