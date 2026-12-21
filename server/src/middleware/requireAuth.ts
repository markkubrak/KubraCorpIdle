import type { RequestHandler } from "express";
import { createClient, isAuthApiError, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../database.types.js";
import { HttpError } from "../httpError.js";

// Who sent this request, once their token has been checked.
export type AuthUser = { id: string; email: string | undefined };

// Let TypeScript know that requests which passed requireAuth carry these.
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      // A Supabase client that acts AS this user: the database sees their
      // token, so Row Level Security only lets them touch their own rows.
      userDb?: SupabaseClient<Database>;
    }
  }
}

const url = process.env.SUPABASE_URL;
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;

if (!url || !publishableKey) {
  throw new Error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY. Copy .env.example to .env and fill it in.");
}

// "Bearer eyJhbGci..." -> "eyJhbGci...". Anything else -> undefined.
function bearerToken(header: string | undefined): string | undefined {
  const match = header?.match(/^Bearer\s+(\S+)$/i);
  return match?.[1];
}

// Put this in front of any route that needs a logged-in user.
//
// The site logs in with Supabase Auth and gets an access token (a signed JWT).
// It sends that token in every request: `Authorization: Bearer <token>`.
// Here we ask Supabase whether the token is genuine and not expired. If it is,
// the request goes on with req.user and req.userDb set; if not, it stops with 401.
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token = bearerToken(req.get("Authorization"));
  if (!token) {
    throw new HttpError(401, "Log in first: send an 'Authorization: Bearer <token>' header.");
  }

  // A fresh client per request, carrying the user's token on every database
  // call. It uses the PUBLISHABLE key (not the secret one), so it has no
  // special powers: it can only do what RLS allows this user to do.
  const userDb = createClient<Database>(url, publishableKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  // getUser(token) sends the token to Supabase Auth, which checks its
  // signature and expiry and returns the user it belongs to.
  const { data, error } = await userDb.auth.getUser(token);

  if (error) {
    // Supabase looked at the token and said no (made up, expired, the
    // publishable key pasted in as a token, ...): that is the caller's fault.
    if (isAuthApiError(error)) {
      throw new HttpError(401, "Your login is invalid or has expired. Log in again.");
    }
    // Anything else (Supabase unreachable, ...) is our problem: let it be a 500.
    throw error;
  }

  req.user = { id: data.user.id, email: data.user.email };
  req.userDb = userDb;
  next();
};
