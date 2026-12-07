import { Router } from "express";
import { z } from "zod";
import * as c from "../controllers/sessionController.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { id, validate } from "../middleware/validate.js";
import { asyncHandler as h } from "../utils/asyncHandler.js";
import { LANGUAGE_CODES } from "../utils/languages.js";

const r = Router();
r.get("/session", optionalAuth, h(c.getSession));
r.post("/session", validate({ body: z.object({ userId: id }) }), h(c.switchUser));
r.get("/users", h(c.listUsers));
r.patch("/me/language", requireAuth, validate({ body: z.object({ language: z.enum(LANGUAGE_CODES) }) }), h(c.setLanguage));
export default r;
