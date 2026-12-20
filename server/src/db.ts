import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types.js";

const url = process.env.SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;

// Fail at startup with a clear message instead of on the first request.
if (!url || !secretKey) {
  throw new Error("Missing SUPABASE_URL or SUPABASE_SECRET_KEY. Copy .env.example to .env and fill it in.");
}

// Passing <Database> makes every query typed from the generated schema.
// This is a server: no user session to store or refresh.
export const supabase = createClient<Database>(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Handy row types for route handlers.
export type SaveRow = Database["public"]["Tables"]["saves"]["Row"];
export type SaveInsert = Database["public"]["Tables"]["saves"]["Insert"];
export type SaveUpdate = Database["public"]["Tables"]["saves"]["Update"];
