import { Router } from "express";
import * as c from "../controllers/courseController.js";
import { requireAuth } from "../middleware/auth.js";
import { idParam, validate } from "../middleware/validate.js";
import { asyncHandler as h } from "../utils/asyncHandler.js";

const r = Router();
r.get("/courses", requireAuth, h(c.list));
r.get("/videos/:id", requireAuth, validate({ params: idParam }), h(c.getVideo));
r.post("/videos/:id/complete", requireAuth, validate({ params: idParam }), h(c.completeVideo));
export default r;
