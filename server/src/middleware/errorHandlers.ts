import type { ErrorRequestHandler, RequestHandler } from "express";
import { HttpError } from "../httpError.js";

// Runs when no route matched: a JSON 404 instead of Express's HTML page.
export const notFound: RequestHandler = (req, _res, next) => {
  next(new HttpError(404, `No route for ${req.method} ${req.path}`));
};

// The one place that turns errors into responses. Express knows this is an
// error handler because it takes four arguments. In Express 5, errors thrown
// inside async route handlers also end up here, so routes need no try/catch.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  // Errors thrown on purpose (400, 404, ...): their message is safe to show.
  // `details` lists every problem found, for example in a POST body.
  if (err instanceof HttpError) {
    res.status(err.status).json(err.details ? { error: err.message, details: err.details } : { error: err.message });
    return;
  }

  // express.json() could not parse the body.
  if (err?.type === "entity.parse.failed") {
    res.status(400).json({ error: "Request body is not valid JSON." });
    return;
  }

  // Other client mistakes express.json() reports itself, such as a body over
  // its 100 KB limit (413). It marks these `expose` when the message is safe.
  if (err?.expose && err.status >= 400 && err.status < 500) {
    res.status(err.status).json({ error: err.message });
    return;
  }

  // Anything else is a bug or an outage: log the details, but don't leak them.
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server." });
};
