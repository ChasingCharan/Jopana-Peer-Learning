import { UserModel, toUserDTO } from "../models/userModel.js";
import { NotificationModel } from "../models/notificationModel.js";
import { signToken } from "../middleware/auth.js";
import { HttpError } from "../utils/httpError.js";

export async function getSession(req, res) {
  if (!req.user) return res.json({ user: null, unread: 0 });
  res.json({ user: req.user, unread: await NotificationModel.unreadCount(req.user.id) });
}

/** Demo user switcher: returns a signed token for the chosen mock user. */
export async function switchUser(req, res) {
  const row = await UserModel.findById(req.body.userId);
  if (!row) throw new HttpError(404, "Unknown user.");
  res.json({ token: signToken(row.id), user: toUserDTO(row) });
}

export async function listUsers(_req, res) {
  res.json((await UserModel.listAll()).map(toUserDTO));
}

export async function setLanguage(req, res) {
  await UserModel.updateLanguage(req.user.id, req.body.language);
  res.json({ ok: true });
}
