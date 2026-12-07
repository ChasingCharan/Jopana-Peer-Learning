import { query, queryOne } from "../config/db.js";

export const CourseModel = {
  cohortCoursesForTrainer: (trainerId) =>
    query("SELECT id, course_id, cohort_id FROM cohort_courses WHERE trainer_id = $1", [trainerId]),

  cohortCoursesForCohort: (cohortId) => query("SELECT id, course_id FROM cohort_courses WHERE cohort_id = $1", [cohortId]),

  /** Cohort courses with course details and trainer name. */
  cohortCoursesByIds: (ids) =>
    query(
      `SELECT cc.id, c.id AS course_id, c.title, c.description, u.name AS trainer_name
         FROM cohort_courses cc
         JOIN courses c ON c.id = cc.course_id
         JOIN app_users u ON u.id = cc.trainer_id
        WHERE cc.id = ANY($1::uuid[])`,
      [ids],
    ),

  videosForCourses: (courseIds) =>
    query("SELECT * FROM videos WHERE course_id = ANY($1::uuid[]) ORDER BY course_id, position", [courseIds]),
};

export const VideoModel = {
  findById: (id) => queryOne("SELECT * FROM videos WHERE id = $1", [id]),
};

export const EnrollmentModel = {
  findByStudent: (studentId) => queryOne("SELECT cohort_id FROM enrollments WHERE student_id = $1", [studentId]),
  studentIdsInCohort: async (cohortId) =>
    (await query("SELECT student_id FROM enrollments WHERE cohort_id = $1", [cohortId])).map((r) => r.student_id),
};

export const ProgressModel = {
  /** [{ course_id, position }] for every video the student completed. */
  completedPositions: (studentId) =>
    query(
      `SELECT v.course_id, v.position FROM video_progress p JOIN videos v ON v.id = p.video_id WHERE p.student_id = $1`,
      [studentId],
    ),
  completedVideoIds: async (studentId) =>
    (await query("SELECT video_id FROM video_progress WHERE student_id = $1", [studentId])).map((r) => r.video_id),
  studentIdsWhoCompleted: async (videoId) =>
    (await query("SELECT student_id FROM video_progress WHERE video_id = $1", [videoId])).map((r) => r.student_id),
  markComplete: (studentId, videoId) =>
    query("INSERT INTO video_progress (student_id, video_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [studentId, videoId]),
};
