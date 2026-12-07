import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import api from "./routes/index.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

export function createApp() {
  const app = express();
  // A configured "*" means "any site may call this API". The cors package only
  // treats a bare "*" as a wildcard, not "*" sitting inside a list.
  const corsOrigin = env.corsOrigin.includes("*") ? true : env.corsOrigin;
  app.use(cors({ origin: corsOrigin, allowedHeaders: ["Content-Type", "Authorization"] }));
  // Keep the raw body so the webhook receiver can verify its HMAC signature.
  app.use(express.json({ limit: "100kb", verify: (req, _res, buf) => { req.rawBody = buf.toString("utf8"); } }));
  app.get("/health", (_req, res) => res.json({ ok: true }));
  app.use("/api/v1", api);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
