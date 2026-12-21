// The address of our own API (the Express + Supabase server in /server).
//
// It comes from the VITE_API_URL environment variable, never a hard-coded URL:
// locally from reactVersion/.env.local, on Vercel from the project's settings.
// Vite pastes VITE_ values into the JavaScript at build time, so anyone can
// read them in DevTools. That is fine for an address; never put a secret here.
//
// A slash at the end is dropped so `${API_URL}/saves` never becomes "//saves".
// null means the variable is missing, and the site says so instead of guessing.
export const API_URL = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "") || null;
