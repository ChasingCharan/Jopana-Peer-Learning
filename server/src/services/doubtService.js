import { DoubtModel } from "../models/doubtModel.js";
import { AnswerModel } from "../models/answerModel.js";
import { VideoModel } from "../models/courseModel.js";
import { canAccept, canCreateDoubt, canModerate, canSeeDoubt, canVote, isUnresolved } from "../policies/visibility.js";
import { HttpError } from "../utils/httpError.js";
import { emitEvent } from "./webhookService.js";

const visible = (scope, r) =>
  canSeeDoubt(scope, { cohortCourseId: r.cohort_course_id, videoPosition: r.video_position, deletedAt: r.deleted_at });

function toSummary(scope, r, answers, meToo) {
  const top = [...answers].sort((a, b) => b.votes - a.votes)[0];
  return {
    id: r.id,
    body: r.body,
    language: r.language,
    timestampSec: r.timestamp_sec,
    createdAt: r.created_at,
    author: { id: r.author_id, name: r.author_name },
    course: { id: r.course_id, title: r.course_title },
    video: { id: r.video_id, title: r.video_title, position: r.video_position },
    answerCount: answers.length,
    hasVerified: answers.some((a) => a.verified_at),
    accepted: !!r.accepted_answer_id,
    meTooCount: meToo.length,
    iMeToo: meToo.some((m) => m.user_id === scope.userId),
    mine: r.author_id === scope.userId,
    topAnswer: top ? { body: top.body, votes: top.votes } : null,
  };
}

async function summarize(scope, rows) {
  const ids = rows.map((r) => r.id);
  if (!ids.length) return [];
  const [answers, meToo] = await Promise.all([DoubtModel.answerStats(ids), DoubtModel.meToo(ids)]);
  return rows.map((r) =>
    toSummary(
      scope,
      r,
      answers.filter((a) => a.doubt_id === r.id),
      meToo.filter((m) => m.doubt_id === r.id),
    ),
  );
}

/** Every doubt list goes through here: SQL pre-filter by cohort scope, then the visibility gate. */
export async function listVisibleDoubts(scope, f = {}) {
  const courses = f.teachingOnly ? scope.courses.filter((c) => c.teaches) : scope.courses;
  const ids = courses.filter((c) => !f.courseId || c.courseId === f.courseId).map((c) => c.cohortCourseId);
  if (!ids.length) return [];
  const rows = (await DoubtModel.listByCohortCourses(ids, f.videoId ?? null)).filter((r) => visible(scope, r));
  const list = await summarize(scope, rows);
  if (!f.unresolvedOnly) return list;
  return list.filter((d) => isUnresolved({ acceptedAnswerId: d.accepted ? "x" : null, answers: d.hasVerified ? [{ verifiedAt: "x" }] : [] }));
}

/** Loads a doubt only if the scope may see it; otherwise 404 (existence is not revealed). */
export async function requireVisibleDoubt(scope, doubtId) {
  const r = await DoubtModel.findById(doubtId);
  if (!r || !visible(scope, r)) throw new HttpError(404, "Doubt not found.");
  return r;
}

export async function getDoubtDetail(scope, doubtId) {
  const r = await requireVisibleDoubt(scope, doubtId);
  const [summary] = await summarize(scope, [r]);
  const answers = (await AnswerModel.listForDoubt(doubtId)).map((a) => ({
    id: a.id,
    body: a.body,
    language: a.language,
    createdAt: a.created_at,
    author: { id: a.author_id, name: a.author_name, role: a.author_role === "trainer" ? "trainer" : "student" },
    votes: a.voter_ids.length,
    iVoted: a.voter_ids.includes(scope.userId),
    verified: !!a.verified_at,
    verifiedByName: a.verifier_name ?? null,
    accepted: r.accepted_answer_id === a.id,
    mine: a.author_id === scope.userId,
  }));
  // Accepted first, then verified, then votes.
  answers.sort((x, y) => Number(y.accepted) - Number(x.accepted) || Number(y.verified) - Number(x.verified) || y.votes - x.votes);
  const moderator = canModerate(scope, r.cohort_course_id);
  return { ...summary, answers, canAccept: r.author_id === scope.userId, canModerate: moderator, canAnswer: scope.role === "student" || moderator };
}

export async function createDoubt(scope, input) {
  const video = await VideoModel.findById(input.videoId);
  if (!video) throw new HttpError(404, "Video not found.");
  const sc = scope.courses.find((c) => c.courseId === video.course_id);
  if (!sc || !canCreateDoubt(scope, sc.cohortCourseId, video.position)) throw new HttpError(403, "You can only ask about videos you have reached.");
  const id = await DoubtModel.create({
    cohortCourseId: sc.cohortCourseId,
    videoId: video.id,
    authorId: scope.userId,
    timestampSec: Math.min(input.timestampSec, video.duration_sec),
    body: input.body,
    language: input.language,
  });
  await emitEvent("doubt.created", { doubtId: id, videoId: video.id, actorId: scope.userId });
  return id;
}

export async function createAnswer(scope, input) {
  const r = await requireVisibleDoubt(scope, input.doubtId);
  if (scope.role === "trainer" && !canModerate(scope, r.cohort_course_id)) throw new HttpError(403, "Not your course.");
  const id = await AnswerModel.create({ doubtId: r.id, authorId: scope.userId, body: input.body, language: input.language });
  await emitEvent("doubt.answered", { doubtId: r.id, answerId: id, actorId: scope.userId });
  return id;
}

async function loadLiveAnswer(answerId) {
  const a = await AnswerModel.findById(answerId);
  if (!a || a.deleted_at) throw new HttpError(404, "Answer not found.");
  return a;
}

export async function toggleVote(scope, answerId) {
  const a = await loadLiveAnswer(answerId);
  await requireVisibleDoubt(scope, a.doubt_id);
  if (!canVote(scope.userId, a.author_id)) throw new HttpError(403, "You cannot upvote your own answer.");
  await AnswerModel.toggleVote(answerId, scope.userId);
}

export async function toggleMeToo(scope, doubtId) {
  const r = await requireVisibleDoubt(scope, doubtId);
  if (r.author_id === scope.userId) throw new HttpError(400, "This is your own doubt.");
  await DoubtModel.toggleMeToo(doubtId, scope.userId);
}

export async function acceptAnswer(scope, answerId) {
  const a = await AnswerModel.findById(answerId);
  if (!a) throw new HttpError(404, "Answer not found.");
  const r = await requireVisibleDoubt(scope, a.doubt_id);
  const ok = canAccept({ userId: scope.userId, doubtAuthorId: r.author_id, doubtId: r.id, answerDoubtId: a.doubt_id, answerDeletedAt: a.deleted_at });
  if (!ok) throw new HttpError(403, "Only the student who asked can accept an answer.");
  const next = r.accepted_answer_id === answerId ? null : answerId;
  await DoubtModel.setAccepted(r.id, next);
  if (next) await emitEvent("answer.accepted", { doubtId: r.id, answerId, actorId: scope.userId });
}

export async function verifyAnswer(scope, answerId) {
  const a = await loadLiveAnswer(answerId);
  const r = await requireVisibleDoubt(scope, a.doubt_id);
  if (!canModerate(scope, r.cohort_course_id)) throw new HttpError(403, "Only the course trainer can verify answers.");
  const verifying = !a.verified_at;
  await AnswerModel.setVerified(answerId, verifying ? scope.userId : null);
  if (verifying) await emitEvent("answer.verified", { doubtId: r.id, answerId, actorId: scope.userId });
}

export async function removeAnswer(scope, answerId) {
  const a = await loadLiveAnswer(answerId);
  const r = await requireVisibleDoubt(scope, a.doubt_id);
  if (!canModerate(scope, r.cohort_course_id)) throw new HttpError(403, "Only the course trainer can remove content.");
  await AnswerModel.softDelete(answerId, scope.userId);
  if (r.accepted_answer_id === answerId) await DoubtModel.setAccepted(r.id, null);
}

export async function removeDoubt(scope, doubtId) {
  const r = await requireVisibleDoubt(scope, doubtId);
  if (!canModerate(scope, r.cohort_course_id)) throw new HttpError(403, "Only the course trainer can remove content.");
  await DoubtModel.softDelete(doubtId, scope.userId);
}
