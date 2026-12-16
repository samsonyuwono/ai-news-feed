import express from "express";

const app = express();

app.get("/api/health", (request, response) => {
  response.json({ ok: true });
});

export default app;
