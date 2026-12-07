import { Router } from "express";
import * as c from "../controllers/answerController.js";
import { requireAuth } from "../middleware/auth.js";
import { idParam, validate } from "../middleware/validate.js";
import { asyncHandler as h } from "../utils/asyncHandler.js";

const r = Router();
r.use("/answers", requireAuth);
r.post("/answers/:id/vote", validate({ params: idParam }), h(c.vote));
r.post("/answers/:id/accept", validate({ params: idParam }), h(c.accept));
r.post("/answers/:id/verify", validate({ params: idParam }), h(c.verify));
r.delete("/answers/:id", validate({ params: idParam }), h(c.remove));
export default r;
