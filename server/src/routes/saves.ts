import { Router, type Request, type Response } from "express";
import { supabase, type SaveRow } from "../db.js";
import { HttpError } from "../httpError.js";
import { parseNewSave, parseSaveChanges } from "../validation/saveBody.js";

export const savesRouter = Router();

// The list leaves out `state` (a whole game save each) to keep it small.
// GET /saves/:id returns the full row, state included.
type SaveSummary = Pick<SaveRow, "id" | "name" | "created_at" | "updated_at">;
const SUMMARY_COLUMNS = "id, name, created_at, updated_at";

// Only these columns can be sorted on. Typing them as keys of SaveRow means
// TypeScript complains if a column is renamed in the database.
const SORTABLE: (keyof SaveSummary)[] = ["id", "name", "created_at", "updated_at"];

// Reads a query parameter as a single string (Express allows ?a=1&a=2 too).
function queryString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

// Turns the :id path segment into a positive whole number, or answers 400.
export function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) {
    throw new HttpError(400, `Save id must be a positive whole number, got "${raw}".`);
  }
  return id;
}

// GET /saves
//   ?name=wood        only saves whose name contains "wood" (case-insensitive)
//   ?sort=name        sort by id, name, created_at or updated_at (default updated_at)
//   ?order=asc        asc or desc (default desc, newest first)
savesRouter.get("/", async (req: Request, res: Response<SaveSummary[]>) => {
  const name = queryString(req.query.name);
  const sort = queryString(req.query.sort) ?? "updated_at";
  const order = queryString(req.query.order) ?? "desc";

  if (!SORTABLE.includes(sort as keyof SaveSummary)) {
    throw new HttpError(400, `sort must be one of: ${SORTABLE.join(", ")}.`);
  }
  if (order !== "asc" && order !== "desc") {
    throw new HttpError(400, "order must be asc or desc.");
  }

  let query = supabase
    .from("saves")
    .select(SUMMARY_COLUMNS)
    .order(sort, { ascending: order === "asc" });

  if (name) {
    // % and _ are wildcards in ILIKE; escape them so they match literally.
    const escaped = name.replace(/[\\%_]/g, (c) => `\\${c}`);
    query = query.ilike("name", `%${escaped}%`);
  }

  const { data, error } = await query;
  if (error) throw error; // the error handler logs it and answers 500

  res.json(data);
});

// GET /saves/:id  ->  the full save, or 404
savesRouter.get("/:id", async (req: Request<{ id: string }>, res: Response<SaveRow>) => {
  const id = parseId(req.params.id);

  const { data, error } = await supabase.from("saves").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, `Save ${id} not found.`);

  res.json(data);
});

// POST /saves  body: { "name": "My run", "state": { ...game state... } }
//   201 with the new save (and a Location header pointing at it), or 400.
savesRouter.post("/", async (req: Request, res: Response<SaveRow>) => {
  const newSave = parseNewSave(req.body); // throws a 400 listing the problems

  const { data, error } = await supabase.from("saves").insert(newSave).select().single();
  if (error) throw error;

  res.status(201).location(`/saves/${data.id}`).json(data);
});

// PATCH /saves/:id  body: { "name"?: "...", "state"?: { ... } }
//   200 with the updated save, 400 for a bad id or body, 404 if it doesn't exist.
savesRouter.patch("/:id", async (req: Request<{ id: string }>, res: Response<SaveRow>) => {
  const id = parseId(req.params.id);
  const changes = parseSaveChanges(req.body);

  // .select() returns the changed row; no row back means no save had that id.
  const { data, error } = await supabase.from("saves").update(changes).eq("id", id).select().maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, `Save ${id} not found.`);

  res.json(data); // updated_at was set by the database trigger
});

// DELETE /saves/:id
//   200 with the save that was deleted (so a client could offer "undo"), or 404.
savesRouter.delete("/:id", async (req: Request<{ id: string }>, res: Response<SaveRow>) => {
  const id = parseId(req.params.id);

  const { data, error } = await supabase.from("saves").delete().eq("id", id).select().maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, `Save ${id} not found.`);

  res.json(data);
});
