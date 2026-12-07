import { Router } from "express";
import { z } from "zod";
import * as n from "../controllers/notificationController.js";
import { translate } from "../controllers/translateController.js";
import { requireAuth } from "../middleware/auth.js";
import { id, validate } from "../middleware/validate.js";
import { asyncHandler as h } from "../utils/asyncHandler.js";

const r = Router();
// Public: authenticated by HMAC signature, not by user token.
r.post("/webhooks/notifications", h(n.webhook));
r.get("/notifications", requireAuth, h(n.list));
r.post("/notifications/read", requireAuth, h(n.markRead));
r.post("/translate", requireAuth, validate({ body: z.object({ kind: z.enum(["doubt", "answer"]), id }) }), h(translate));
export default r;
