// Which websites may read this API's responses in a browser (CORS).
//
// The list comes from the CORS_ORIGINS environment variable, comma-separated:
//   CORS_ORIGINS=http://localhost:5173,https://my-site.vercel.app
// On your laptop it comes from .env; on Vercel from the project's settings.
// There is deliberately no wildcard: a site not on this list cannot read our
// responses from a browser.

const DEFAULT_ORIGINS = "http://localhost:5173";

export const corsOrigins: string[] = (process.env.CORS_ORIGINS ?? DEFAULT_ORIGINS)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean)
  // A browser's Origin header never ends with a slash, so
  // "https://my-site.vercel.app/" would never match. Drop it.
  .map((origin) => origin.replace(/\/+$/, ""));

if (corsOrigins.includes("*")) {
  throw new Error("CORS_ORIGINS must list real site addresses, not '*'.");
}
