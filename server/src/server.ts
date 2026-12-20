import express from "express";

const app = express();

// Health check: a quick way to see that the server is up.
app.get("/", (_req, res) => {
  res.json({ ok: true, message: "Kubra Corp Idle API" });
});

// Vercel imports the app and runs it for us, so only listen when running locally.
if (!process.env.VERCEL) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => {
    console.log(`API listening on http://localhost:${port}`);
  });
}

export default app;
