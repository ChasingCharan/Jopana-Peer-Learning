import { CourseModel, EnrollmentModel, ProgressModel } from "../models/courseModel.js";
import { reachedPosition, TRAINER_MAX_POSITION } from "../policies/visibility.js";

/** Build the visibility scope for a user: which cohort courses they can see and how far. */
export async function loadScope(user) {
  if (user.role === "trainer") {
    const rows = await CourseModel.cohortCoursesForTrainer(user.id);
    return {
      userId: user.id,
      role: "trainer",
      cohortIds: [...new Set(rows.map((r) => r.cohort_id))],
      courses: rows.map((r) => ({ cohortCourseId: r.id, courseId: r.course_id, maxPosition: TRAINER_MAX_POSITION, teaches: true })),
    };
  }
  const enr = await EnrollmentModel.findByStudent(user.id);
  if (!enr) return { userId: user.id, role: "student", cohortIds: [], courses: [] };
  const [ccs, progress] = await Promise.all([CourseModel.cohortCoursesForCohort(enr.cohort_id), ProgressModel.completedPositions(user.id)]);
  const byCourse = new Map();
  for (const p of progress) byCourse.set(p.course_id, [...(byCourse.get(p.course_id) ?? []), p.position]);
  return {
    userId: user.id,
    role: "student",
    cohortIds: [enr.cohort_id],
    courses: ccs.map((cc) => ({
      cohortCourseId: cc.id,
      courseId: cc.course_id,
      maxPosition: reachedPosition(byCourse.get(cc.course_id) ?? []),
      teaches: false,
    })),
  };
}
