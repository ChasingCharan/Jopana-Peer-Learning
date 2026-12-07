import { DoubtModel } from "../models/doubtModel.js";
import { AnswerModel } from "../models/answerModel.js";
import { EnrollmentModel, ProgressModel } from "../models/courseModel.js";
import { NotificationModel } from "../models/notificationModel.js";

/** Decide who hears about an event. */
export async function recipientsFor(event, data) {
  const doubt = await DoubtModel.findById(data.doubtId);
  if (!doubt || doubt.deleted_at) return [];
  if (event === "doubt.answered") return doubt.author_id !== data.actorId ? [{ userId: doubt.author_id, type: event }] : [];
  if (event === "answer.accepted" || event === "answer.verified") {
    const a = data.answerId && (await AnswerModel.findById(data.answerId));
    return a && a.author_id !== data.actorId ? [{ userId: a.author_id, type: event }] : [];
  }
  // doubt.created: peers in the same cohort who already completed this video.
  const [done, members] = await Promise.all([ProgressModel.studentIdsWhoCompleted(doubt.video_id), EnrollmentModel.studentIdsInCohort(doubt.cohort_id)]);
  const inCohort = new Set(members);
  return done.filter((id) => inCohort.has(id) && id !== doubt.author_id).map((userId) => ({ userId, type: "doubt.created_on_completed" }));
}

/** Store in-app notifications for one delivery. Idempotent per (delivery, user). */
export async function processEvent(deliveryId, event, data) {
  const rec = await recipientsFor(event, data);
  await NotificationModel.createMany(rec.map((r) => ({ ...r, doubtId: data.doubtId, actorId: data.actorId, deliveryId })));
  return rec.length;
}

export async function listNotifications(userId) {
  return (await NotificationModel.listForUser(userId)).map((n) => ({
    id: n.id,
    type: n.type,
    createdAt: n.created_at,
    read: !!n.read_at,
    actorName: n.actor_name,
    doubt: n.doubt_id ? { id: n.doubt_id, courseTitle: n.course_title, videoPosition: n.video_position, timestampSec: n.timestamp_sec } : null,
  }));
}
