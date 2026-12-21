import { createClient } from "@supabase/supabase-js";

// The site's one Supabase client, used only for logging in (Supabase Auth).
// Game data goes through our own API, never straight to the database.
//
// It uses the PUBLISHABLE key, which is meant to be public: Vite pastes VITE_
// values into the built JavaScript. On its own it can do nothing private,
// because Row Level Security decides what each request may touch.
// The secret key must never appear anywhere in the site.
const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !publishableKey) {
  throw new Error("Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY. See reactVersion/.env.example.");
}

// By default supabase-js keeps the session in localStorage and refreshes the
// token before it expires, which is what lets a login survive a page refresh.
export const supabase = createClient(url, publishableKey);
