import { listNotifications } from "../services/notificationService.js";
import { NotificationModel, WebhookDeliveryModel } from "../models/notificationModel.js";
import { processEvent } from "../services/notificationService.js";
import { verifySignature } from "../utils/signature.js";
import { env } from "../config/env.js";
import { z } from "zod";
import { id } from "../middleware/validate.js";

export async function list(req, res) {
  res.json(await listNotifications(req.user.id));
}

export async function markRead(req, res) {
  await NotificationModel.markAllRead(req.user.id);
  res.json({ ok: true });
}

const payloadSchema = z.object({
  id,
  event: z.enum(["doubt.created", "doubt.answered", "answer.accepted", "answer.verified"]),
  data: z.object({ doubtId: id, actorId: id, videoId: id.optional(), answerId: id.optional() }),
});

/** Webhook receiver: verifies the HMAC signature over the raw body, then creates notifications. */
export async function webhook(req, res) {
  const raw = req.rawBody ?? "";
  if (!verifySignature(env.webhookSecret, raw, req.get("x-jopana-signature"))) return res.status(401).json({ error: "invalid signature" });
  const parsed = payloadSchema.safeParse(JSON.parse(raw || "{}"));
  if (!parsed.success) return res.status(400).json({ error: "invalid payload" });
  const { id: deliveryId, event, data } = parsed.data;
  const count = await processEvent(deliveryId, event, data);
  await WebhookDeliveryModel.markProcessed(deliveryId);
  res.json({ ok: true, notified: count });
}
