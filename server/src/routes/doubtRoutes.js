import { Router } from "express";
import { z } from "zod";
import * as c from "../controllers/doubtController.js";
import { requireAuth } from "../middleware/auth.js";
import { id, idParam, validate } from "../middleware/validate.js";
import { asyncHandler as h } from "../utils/asyncHandler.js";

const r = Router();
r.use(["/doubts", "/trainer"], requireAuth);
r.get("/doubts", validate({ query: z.object({ courseId: id.optional(), videoId: id.optional() }) }), h(c.list));
r.post(
  "/doubts",
  validate({ body: z.object({ videoId: id, timestampSec: z.number().int().min(0).max(36000), body: z.string().trim().min(5).max(1000) }) }),
  h(c.create),
);
r.get("/doubts/:id", validate({ params: idParam }), h(c.get));
r.delete("/doubts/:id", validate({ params: idParam }), h(c.remove));
r.post("/doubts/:id/answers", validate({ params: idParam, body: z.object({ body: z.string().trim().min(2).max(2000) }) }), h(c.answer));
r.post("/doubts/:id/me-too", validate({ params: idParam }), h(c.meToo));
r.get("/trainer/inbox", h(c.trainerInbox));
export default r;
