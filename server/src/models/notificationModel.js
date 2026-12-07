import { query, queryOne } from "../config/db.js";

export const NotificationModel = {
  createMany: async (rows) => {
    for (const r of rows) {
      await query(
        `INSERT INTO notifications (user_id, type, doubt_id, actor_id, delivery_id)
         VALUES ($1, $2, $3, $4, $5) ON CONFLICT (delivery_id, user_id) DO NOTHING`,
        [r.userId, r.type, r.doubtId, r.actorId, r.deliveryId],
      );
    }
  },

  listForUser: (userId) =>
    query(
      `SELECT n.id, n.type, n.created_at, n.read_at, a.name AS actor_name,
              d.id AS doubt_id, d.timestamp_sec, v.position AS video_position, c.title AS course_title
         FROM notifications n
         LEFT JOIN app_users a ON a.id = n.actor_id
         LEFT JOIN doubts d ON d.id = n.doubt_id
         LEFT JOIN videos v ON v.id = d.video_id
         LEFT JOIN cohort_courses cc ON cc.id = d.cohort_course_id
         LEFT JOIN courses c ON c.id = cc.course_id
        WHERE n.user_id = $1 AND d.deleted_at IS NULL
        ORDER BY n.created_at DESC LIMIT 50`,
      [userId],
    ),

  unreadCount: async (userId) =>
    (await queryOne("SELECT COUNT(*)::int AS n FROM notifications WHERE user_id = $1 AND read_at IS NULL", [userId])).n,

  markAllRead: (userId) => query("UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL", [userId]),
};

export const WebhookDeliveryModel = {
  create: (event, payload) =>
    queryOne("INSERT INTO webhook_deliveries (event, payload) VALUES ($1, $2) RETURNING id, created_at", [event, payload]),
  markDelivered: (id, code) => query("UPDATE webhook_deliveries SET attempts = 1, response_code = $2, status = 'delivered' WHERE id = $1", [id, code]),
  markInline: (id, code) =>
    query(
      "UPDATE webhook_deliveries SET attempts = 1, response_code = $2, status = 'processed_inline', processed_at = now() WHERE id = $1",
      [id, code],
    ),
  markProcessed: (id) => query("UPDATE webhook_deliveries SET processed_at = now() WHERE id = $1", [id]),
};

export const TranslationModel = {
  get: async (hash, lang) => (await queryOne("SELECT text FROM translations WHERE source_hash = $1 AND target_lang = $2", [hash, lang]))?.text ?? null,
  put: (hash, lang, text) =>
    query("INSERT INTO translations (source_hash, target_lang, text) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING", [hash, lang, text]),
};
