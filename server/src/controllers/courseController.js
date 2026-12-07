import * as courses from "../services/courseService.js";
import { listVisibleDoubts } from "../services/doubtService.js";
import { HttpError } from "../utils/httpError.js";

export async function list(req, res) {
  res.json(await courses.listCourses(req.scope));
}

export async function getVideo(req, res) {
  const all = await courses.listCourses(req.scope);
  const course = all.find((c) => c.videos.some((v) => v.id === req.params.id));
  const video = course?.videos.find((v) => v.id === req.params.id);
  if (!course || !video) throw new HttpError(404, "Video not found.");
  const doubts = video.locked ? [] : await listVisibleDoubts(req.scope, { videoId: video.id });
  res.json({ course, video, doubts });
}

export async function completeVideo(req, res) {
  await courses.completeVideo(req.scope, req.params.id);
  res.json({ ok: true });
}
