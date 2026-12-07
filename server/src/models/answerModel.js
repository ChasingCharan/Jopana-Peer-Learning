import { query, queryOne } from "../config/db.js";

export const AnswerModel = {
  findById: (id) => queryOne("SELECT * FROM answers WHERE id = $1", [id]),

  listForDoubt: (doubtId) =>
    query(
      `SELECT a.*, u.name AS author_name, u.role AS author_role, vu.name AS verifier_name,
              COALESCE(array_agg(av.user_id) FILTER (WHERE av.user_id IS NOT NULL), '{}') AS voter_ids
         FROM answers a
         JOIN app_users u ON u.id = a.author_id
         LEFT JOIN app_users vu ON vu.id = a.verified_by
         LEFT JOIN answer_votes av ON av.answer_id = a.id
        WHERE a.doubt_id = $1 AND a.deleted_at IS NULL
        GROUP BY a.id, u.name, u.role, vu.name
        ORDER BY a.created_at`,
      [doubtId],
    ),

  create: async (a) =>
    (
      await queryOne("INSERT INTO answers (doubt_id, author_id, body, language) VALUES ($1, $2, $3, $4) RETURNING id", [
        a.doubtId,
        a.authorId,
        a.body,
        a.language,
      ])
    ).id,

  setVerified: (id, by) =>
    by
      ? query("UPDATE answers SET verified_by = $2, verified_at = now() WHERE id = $1", [id, by])
      : query("UPDATE answers SET verified_by = NULL, verified_at = NULL WHERE id = $1", [id]),

  softDelete: (id, by) =>
    query("UPDATE answers SET deleted_at = now(), deleted_by = $2, verified_at = NULL, verified_by = NULL WHERE id = $1", [id, by]),

  toggleVote: async (answerId, userId) => {
    const removed = await query("DELETE FROM answer_votes WHERE answer_id = $1 AND user_id = $2 RETURNING answer_id", [answerId, userId]);
    if (!removed.length) await query("INSERT INTO answer_votes (answer_id, user_id) VALUES ($1, $2)", [answerId, userId]);
  },
};
