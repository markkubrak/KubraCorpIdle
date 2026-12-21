import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types.js";

const url = process.env.SUPABASE_URL ?? "";
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY ?? "";

// Fail at startup with a clear message instead of on the first request.
if (!url || !publishableKey) {
  throw new Error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY. Copy .env.example to .env and fill it in.");
}

// A Supabase client that acts AS one logged-in user.
//
// It uses the PUBLISHABLE key, which has no special powers, plus the user's
// own login token on every request. The database reads the user id from that
// token (auth.uid()), and the Row Level Security policies on user_saves only
// let a user see and change rows where user_id = auth.uid().
//
// The API never uses the secret key: even a bug in a route cannot reach
// another player's saves, because the database itself refuses.
//
// Passing <Database> makes every query typed from the generated schema.
// This is a server: no session to store or refresh.
export function clientForUser(token: string) {
  return createClient<Database>(url, publishableKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export type UserDb = ReturnType<typeof clientForUser>;

// Handy row types for route handlers.
export type UserSaveRow = Database["public"]["Tables"]["user_saves"]["Row"];
