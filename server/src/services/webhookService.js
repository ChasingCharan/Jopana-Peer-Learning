import { env } from "../config/env.js";
import { WebhookDeliveryModel } from "../models/notificationModel.js";
import { signPayload } from "../utils/signature.js";
import { processEvent } from "./notificationService.js";

export const WEBHOOK_PATH = "/api/v1/webhooks/notifications";

/**
 * Outbound webhook dispatcher. Each domain event is stored in webhook_deliveries, signed with
 * HMAC-SHA256 and POSTed to the notification webhook receiver, which verifies the signature and
 * creates in-app notifications. If delivery fails, the event is processed inline so no
 * notification is lost.
 */
export async function emitEvent(event, data) {
  const row = await WebhookDeliveryModel.create(event, data);
  const body = JSON.stringify({ id: row.id, event, data, created_at: row.created_at });
  let status = 0;
  try {
    const res = await fetch(new URL(WEBHOOK_PATH, env.publicApiUrl), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-jopana-event": event,
        "x-jopana-delivery": row.id,
        "x-jopana-signature": signPayload(env.webhookSecret, body),
      },
      body,
      signal: AbortSignal.timeout(5000),
    });
    status = res.status;
  } catch (e) {
    console.warn("[webhook] delivery failed, processing inline:", e.message);
  }
  if (status >= 200 && status < 300) return WebhookDeliveryModel.markDelivered(row.id, status);
  await processEvent(row.id, event, data);
  await WebhookDeliveryModel.markInline(row.id, status || null);
}
