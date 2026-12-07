import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  canAccept,
  canCreateDoubt,
  canModerate,
  canSeeDoubt,
  canVote,
  isUnresolved,
  reachedPosition,
  TRAINER_MAX_POSITION,
} from "../src/policies/visibility.js";
// Cohort A runs Wound Care as cc-A-wound; Cohort B runs the same course as cc-B-wound.
const student = {
  userId: "anita",
  role: "student",
  cohortIds: ["cohort-A"],
  courses: [{ cohortCourseId: "cc-A-wound", courseId: "wound", maxPosition: reachedPosition([1]), teaches: false }],
};
const trainer = {
  userId: "kavita",
  role: "trainer",
  cohortIds: ["cohort-A"],
  courses: [{ cohortCourseId: "cc-A-wound", courseId: "wound", maxPosition: TRAINER_MAX_POSITION, teaches: true }],
};
describe("reached", () => {
  it("video N is reached once videos 1..N-1 are completed", () => {
    assert.equal(reachedPosition([]), 1);
    assert.equal(reachedPosition([1]), 2);
    assert.equal(reachedPosition([1, 2]), 3);
  });
  it("a gap stops progress", () => {
    assert.equal(reachedPosition([1, 3]), 2);
  });
});
describe("visibility rules", () => {
  it("shows a doubt in my cohort on a video I have reached", () => {
    assert.equal(canSeeDoubt(student, { cohortCourseId: "cc-A-wound", videoPosition: 2, deletedAt: null }), true);
  });
  it("hides doubts on videos I have not reached yet", () => {
    assert.equal(canSeeDoubt(student, { cohortCourseId: "cc-A-wound", videoPosition: 3, deletedAt: null }), false);
  });
  it("hides doubts from another cohort taking the same course", () => {
    assert.equal(canSeeDoubt(student, { cohortCourseId: "cc-B-wound", videoPosition: 1, deletedAt: null }), false);
  });
  it("hides removed doubts", () => {
    assert.equal(canSeeDoubt(student, { cohortCourseId: "cc-A-wound", videoPosition: 1, deletedAt: "2026-12-06" }), false);
  });
  it("trainers see every video in courses they teach, and nothing else", () => {
    assert.equal(canSeeDoubt(trainer, { cohortCourseId: "cc-A-wound", videoPosition: 3, deletedAt: null }), true);
    assert.equal(canSeeDoubt(trainer, { cohortCourseId: "cc-B-wound", videoPosition: 1, deletedAt: null }), false);
  });
  it("students can only raise doubts on reached videos in their cohort", () => {
    assert.equal(canCreateDoubt(student, "cc-A-wound", 2), true);
    assert.equal(canCreateDoubt(student, "cc-A-wound", 3), false);
    assert.equal(canCreateDoubt(student, "cc-B-wound", 1), false);
    assert.equal(canCreateDoubt(trainer, "cc-A-wound", 1), false);
  });
});
describe("accept / verify flow", () => {
  const base = { userId: "anita", doubtAuthorId: "anita", doubtId: "d1", answerDoubtId: "d1", answerDeletedAt: null };
  it("the asker can accept an answer on their doubt", () => {
    assert.equal(canAccept(base), true);
  });
  it("nobody else can accept", () => {
    assert.equal(canAccept({ ...base, userId: "meera" }), false);
  });
  it("cannot accept an answer from a different doubt or a removed answer", () => {
    assert.equal(canAccept({ ...base, answerDoubtId: "d2" }), false);
    assert.equal(canAccept({ ...base, answerDeletedAt: "2026-12-06" }), false);
  });
  it("only the course's trainer can verify or remove", () => {
    assert.equal(canModerate(trainer, "cc-A-wound"), true);
    assert.equal(canModerate(trainer, "cc-B-wound"), false);
    assert.equal(canModerate(student, "cc-A-wound"), false);
  });
  it("users cannot upvote their own answers", () => {
    assert.equal(canVote("meera", "meera"), false);
    assert.equal(canVote("anita", "meera"), true);
  });
  it("a doubt is unresolved until an answer is accepted or verified", () => {
    assert.equal(isUnresolved({ acceptedAnswerId: null, answers: [] }), true);
    assert.equal(isUnresolved({ acceptedAnswerId: null, answers: [{ verifiedAt: null, deletedAt: null }] }), true);
    assert.equal(isUnresolved({ acceptedAnswerId: "a1", answers: [] }), false);
    assert.equal(isUnresolved({ acceptedAnswerId: null, answers: [{ verifiedAt: "x", deletedAt: null }] }), false);
    assert.equal(isUnresolved({ acceptedAnswerId: null, answers: [{ verifiedAt: "x", deletedAt: "y" }] }), true);
  });
});
