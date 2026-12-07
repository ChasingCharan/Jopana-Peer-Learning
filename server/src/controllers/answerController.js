import * as doubts from "../services/doubtService.js";

const ok = (res) => res.json({ ok: true });

export const vote = async (req, res) => ok(res, await doubts.toggleVote(req.scope, req.params.id));
export const accept = async (req, res) => ok(res, await doubts.acceptAnswer(req.scope, req.params.id));
export const verify = async (req, res) => ok(res, await doubts.verifyAnswer(req.scope, req.params.id));
export const remove = async (req, res) => ok(res, await doubts.removeAnswer(req.scope, req.params.id));
