import { query, queryOne } from "../config/db.js";

const DOUBT_SELECT = `
  SELECT d.*, v.title AS video_title, v.position AS video_position, v.course_id,
         c.title AS course_title, cc.cohort_id, u.name AS author_name
    FROM doubts d
    JOIN videos v ON v.id = d.video_id
    JOIN cohort_courses cc ON cc.id = d.cohort_course_id
    JOIN courses c ON c.id = cc.course_id
    JOIN app_users u ON u.id = d.author_id`;

export const DoubtModel = {
  listByCohortCourses: (ccIds, videoId = null) =>
    query(
      `${DOUBT_SELECT}
        WHERE d.cohort_course_id = ANY($1::uuid[]) AND d.deleted_at IS NULL AND ($2::uuid IS NULL OR d.video_id = $2)
        ORDER BY d.created_at DESC`,
      [ccIds, videoId],
    ),

  findById: (id) => queryOne(`${DOUBT_SELECT} WHERE d.id = $1`, [id]),

  /** Live answers (with vote counts) for a set of doubts, used for list summaries. */
  answerStats: (doubtIds) =>
    query(
      `SELECT a.id, a.doubt_id, a.body, a.verified_at, COUNT(av.user_id)::int AS votes
         FROM answers a LEFT JOIN answer_votes av ON av.answer_id = a.id
        WHERE a.doubt_id = ANY($1::uuid[]) AND a.deleted_at IS NULL
        GROUP BY a.id`,
      [doubtIds],
    ),

  meToo: (doubtIds) => query("SELECT doubt_id, user_id FROM doubt_me_too WHERE doubt_id = ANY($1::uuid[])", [doubtIds]),

  create: async (d) =>
    (
      await queryOne(
        `INSERT INTO doubts (cohort_course_id, video_id, author_id, timestamp_sec, body, language)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [d.cohortCourseId, d.videoId, d.authorId, d.timestampSec, d.body, d.language],
      )
    ).id,

  setAccepted: (id, answerId) => query("UPDATE doubts SET accepted_answer_id = $2 WHERE id = $1", [id, answerId]),

  softDelete: (id, by) => query("UPDATE doubts SET deleted_at = now(), deleted_by = $2 WHERE id = $1", [id, by]),

  /** Adds or removes the user's "Me too". */
  toggleMeToo: async (doubtId, userId) => {
    const removed = await query("DELETE FROM doubt_me_too WHERE doubt_id = $1 AND user_id = $2 RETURNING doubt_id", [doubtId, userId]);
    if (!removed.length) await query("INSERT INTO doubt_me_too (doubt_id, user_id) VALUES ($1, $2)", [doubtId, userId]);
  },
};
