import express from "express";
import cors from "cors";
import { corsOrigins } from "./corsOrigins.js";
import { requestLogger } from "./middleware/requestLogger.js";
import { errorHandler, notFound } from "./middleware/errorHandlers.js";
import { requireAuth } from "./middleware/requireAuth.js";
import { savesRouter } from "./routes/saves.js";

const app = express();

// Middleware runs top to bottom for every request.
app.use(requestLogger); // first, so it times and logs every request, preflights included

// CORS: only the sites in CORS_ORIGINS get the Access-Control-Allow-Origin
// header, so only they can read responses in a browser. It also answers the
// browser's OPTIONS "preflight" before any route (or, later, the token check) runs.
app.use(cors({ origin: corsOrigins }));

app.use(express.json()); // parses JSON bodies into req.body

// Health check: a quick way to see that the server is up. The allow list is
// not secret (browsers see it anyway), and showing it helps debug CORS errors.
app.get("/", (_req, res) => {
  res.json({ ok: true, message: "Kubra Corp Idle API", corsOrigins });
});

// GET /me: who does the API think you are? Needs a valid login token.
// requireAuth runs first; if the token is missing or bad, the handler never runs.
app.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// Every /saves route lives in routes/saves.ts.
app.use("/saves", savesRouter);

// These two go last: nothing matched, or something went wrong.
app.use(notFound);
app.use(errorHandler);

// Vercel imports the app and runs it for us, so only listen when running locally.
if (!process.env.VERCEL) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => {
    console.log(`API listening on http://localhost:${port}`);
  });
}

export default app;
