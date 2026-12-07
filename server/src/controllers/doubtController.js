import * as doubts from "../services/doubtService.js";
import { HttpError } from "../utils/httpError.js";

export async function list(req, res) {
  res.json(await doubts.listVisibleDoubts(req.scope, req.validQuery));
}
export async function get(req, res) {
  res.json(await doubts.getDoubtDetail(req.scope, req.params.id));
}
export async function create(req, res) {
  const id = await doubts.createDoubt(req.scope, { ...req.body, language: req.user.preferredLanguage });
  res.status(201).json({ id });
}
export async function remove(req, res) {
  await doubts.removeDoubt(req.scope, req.params.id);
  res.json({ ok: true });
}
export async function answer(req, res) {
  const id = await doubts.createAnswer(req.scope, { doubtId: req.params.id, body: req.body.body, language: req.user.preferredLanguage });
  res.status(201).json({ id });
}
export async function meToo(req, res) {
  await doubts.toggleMeToo(req.scope, req.params.id);
  res.json({ ok: true });
}
export async function trainerInbox(req, res) {
  if (req.scope.role !== "trainer") throw new HttpError(403, "Trainers only.");
  res.json(await doubts.listVisibleDoubts(req.scope, { unresolvedOnly: true, teachingOnly: true }));
}
