import { CourseModel, ProgressModel, VideoModel } from "../models/courseModel.js";
import { HttpError } from "../utils/httpError.js";
import { youtubeIdFrom } from "../utils/youtube.js";

/** Courses the user can access, with each video's lock state. Locked videos hide their URL. */
export async function listCourses(scope) {
  const ids = scope.courses.map((c) => c.cohortCourseId);
  if (!ids.length) return [];
  const ccs = await CourseModel.cohortCoursesByIds(ids);
  const [videos, done] = await Promise.all([
    CourseModel.videosForCourses([...new Set(ccs.map((c) => c.course_id))]),
    ProgressModel.completedVideoIds(scope.userId),
  ]);
  const doneSet = new Set(done);
  return ccs
    .map((cc) => {
      const sc = scope.courses.find((c) => c.cohortCourseId === cc.id);
      return {
        id: cc.course_id,
        cohortCourseId: cc.id,
        title: cc.title,
        description: cc.description,
        trainerName: cc.trainer_name,
        teaches: sc.teaches,
        videos: videos
          .filter((v) => v.course_id === cc.course_id)
          .map((v) => {
            const locked = v.position > sc.maxPosition;
            return {
              id: v.id,
              title: v.title,
              position: v.position,
              url: locked ? "" : v.url,
              youtubeId: locked ? null : youtubeIdFrom(v.url),
              durationSec: v.duration_sec,
              completed: doneSet.has(v.id),
              locked,
            };
          }),
      };
    })
    .sort((a, b) => a.title.localeCompare(b.title));
}

export async function completeVideo(scope, videoId) {
  if (scope.role !== "student") throw new HttpError(403, "Only students track progress.");
  const v = await VideoModel.findById(videoId);
  const sc = v && scope.courses.find((c) => c.courseId === v.course_id);
  if (!v || !sc || v.position > sc.maxPosition) throw new HttpError(403, "This video is locked.");
  await ProgressModel.markComplete(scope.userId, videoId);
}
