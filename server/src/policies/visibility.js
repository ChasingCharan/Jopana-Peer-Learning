/**
 * The single visibility gate. Every server read and write passes through these
 * pure functions, so the rules live in one place and are unit-tested.
 *
 * Definitions (see README "Assumptions"):
 * - Reached: video N of a course is reached once videos 1..N-1 are completed.
 *   A student who completed videos 1..k therefore sees doubts on videos 1..k+1.
 * - Unresolved: a doubt with no accepted answer and no trainer-verified answer.
 */
export const TRAINER_MAX_POSITION = 10_000;
/** Video position reached, given the positions the student has completed. */
export function reachedPosition(completedPositions) {
  const done = new Set(completedPositions);
  let n = 0;
  while (done.has(n + 1)) n += 1;
  return n + 1;
}
export function findScopeCourse(scope, cohortCourseId) {
  return scope.courses.find((c) => c.cohortCourseId === cohortCourseId);
}
export function canSeeVideo(scope, cohortCourseId, position) {
  const c = findScopeCourse(scope, cohortCourseId);
  return !!c && position <= c.maxPosition;
}
export function canSeeDoubt(scope, d) {
  if (d.deletedAt) return false;
  return canSeeVideo(scope, d.cohortCourseId, d.videoPosition);
}
/** Only students raise doubts, and only on videos they have reached in their own cohort. */
export function canCreateDoubt(scope, cohortCourseId, position) {
  return scope.role === "student" && canSeeVideo(scope, cohortCourseId, position);
}
export function canModerate(scope, cohortCourseId) {
  const c = findScopeCourse(scope, cohortCourseId);
  return scope.role === "trainer" && !!c && c.teaches;
}
/** Only the student who asked can accept, and only a live answer on that same doubt. */
export function canAccept(i) {
  return i.userId === i.doubtAuthorId && i.answerDoubtId === i.doubtId && !i.answerDeletedAt;
}
/** Users cannot upvote their own answer. */
export function canVote(userId, answerAuthorId) {
  return userId !== answerAuthorId;
}
export function isUnresolved(d) {
  if (d.acceptedAnswerId) return false;
  return !d.answers.some((a) => !a.deletedAt && a.verifiedAt);
}
