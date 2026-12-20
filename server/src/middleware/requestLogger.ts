import type { RequestHandler } from "express";

// Logs one line per request once the response is sent, for example:
//   GET /saves?sort=name 200 34ms
// On Vercel these lines show up in the project's Logs tab.
export const requestLogger: RequestHandler = (req, res, next) => {
  const start = performance.now();

  res.on("finish", () => {
    const ms = Math.round(performance.now() - start);
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`);
  });

  next();
};
