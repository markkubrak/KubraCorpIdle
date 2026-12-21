import type { Request, RequestHandler } from "express";
import { isAuthApiError } from "@supabase/supabase-js";
import { clientForUser, type UserDb } from "../db.js";
import { HttpError } from "../httpError.js";

// Who sent this request, once their token has been checked.
export type AuthUser = { id: string; email: string | undefined };

// Let TypeScript know that requests which passed requireAuth carry these.
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      // A Supabase client that acts AS this user (see clientForUser in db.ts).
      userDb?: UserDb;
    }
  }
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

  const userDb = clientForUser(token);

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

// For route handlers behind requireAuth: the user and their database client.
// Throws (a 500) if a route forgot requireAuth, instead of running without a user.
export function authOf(req: Request): { user: AuthUser; db: UserDb } {
  if (!req.user || !req.userDb) {
    throw new Error("authOf() used on a route without requireAuth.");
  }
  return { user: req.user, db: req.userDb };
}
