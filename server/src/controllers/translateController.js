import { requireVisibleDoubt } from "../services/doubtService.js";
import { AnswerModel } from "../models/answerModel.js";
import { translateText } from "../services/translateService.js";
import { HttpError } from "../utils/httpError.js";

export async function translate(req, res) {
  const { kind, id } = req.body;
  let text;
  if (kind === "doubt") {
    text = (await requireVisibleDoubt(req.scope, id)).body;
  } else {
    const a = await AnswerModel.findById(id);
    if (!a || a.deleted_at) throw new HttpError(404, "Answer not found.");
    await requireVisibleDoubt(req.scope, a.doubt_id); // same gate as the doubt
    text = a.body;
  }
  res.json(await translateText(text, req.user.preferredLanguage));
}
