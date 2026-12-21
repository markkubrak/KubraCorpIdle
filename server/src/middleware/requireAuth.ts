import type { Request, RequestHandler } from "express";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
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

const INVALID_LOGIN = "Your login is invalid or has expired. Log in again.";

// Put this in front of any route that needs a logged-in user.
//
// The site logs in with Supabase Auth and gets an access token: a JWT, signed
// by Supabase with its PRIVATE key. The site sends that token in every
// request: `Authorization: Bearer <token>`.
//
// getClaims(token) checks the token right here on our server: the signature
// against Supabase's PUBLIC key (fetched from Supabase once and cached for
// 10 minutes), and the expiry time. Only Supabase holds the private key, so a
// token that passes was really issued by Supabase and nobody changed it.
// (getUser(token) would instead send every token to Supabase to ask.)
//
// Valid: the request goes on with req.user and req.userDb set. Not valid: 401.
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token = bearerToken(req.get("Authorization"));
  if (!token) {
    throw new HttpError(401, "Log in first: send an 'Authorization: Bearer <token>' header.");
  }

  const userDb = clientForUser(token);

  let claims;
  try {
    const { data, error } = await userDb.auth.getClaims(token);
    if (error) throw error;
    claims = data?.claims;
  } catch (error) {
    // Supabase couldn't be reached to fetch its public key: our problem, a 500.
    if (isAuthRetryableFetchError(error)) throw error;
    // Anything else means the token is bad: made up, expired, a wrong
    // signature, or so mangled that the library itself threw. Always a 401,
    // never a 500, whatever an attacker sends.
    throw new HttpError(401, INVALID_LOGIN);
  }

  // A real login token is for the "authenticated" role and names its user in
  // `sub`. This turns away other signed tokens, such as an old anon key.
  if (!claims || claims.role !== "authenticated" || typeof claims.sub !== "string") {
    throw new HttpError(401, INVALID_LOGIN);
  }

  req.user = { id: claims.sub, email: typeof claims.email === "string" ? claims.email : undefined };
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
