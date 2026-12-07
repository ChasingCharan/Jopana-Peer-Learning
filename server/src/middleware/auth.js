import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { UserModel, toUserDTO } from "../models/userModel.js";
import { loadScope } from "../services/scopeService.js";
import { HttpError } from "../utils/httpError.js";

export const signToken = (userId) => jwt.sign({ sub: userId }, env.jwtSecret, { expiresIn: "14d" });

/** Reads the Bearer token if present and sets req.user (or null). Never trusts user ids from the body. */
export async function optionalAuth(req, _res, next) {
  try {
    req.user = null;
    const h = req.headers.authorization || "";
    if (h.startsWith("Bearer ")) {
      const { sub } = jwt.verify(h.slice(7), env.jwtSecret);
      const row = await UserModel.findById(sub);
      if (row) req.user = toUserDTO(row);
    }
    next();
  } catch {
    req.user = null;
    next();
  }
}

/** Requires a signed-in user and attaches their visibility scope. */
export async function requireAuth(req, _res, next) {
  try {
    await new Promise((r) => optionalAuth(req, null, r));
    if (!req.user) throw new HttpError(401, "Please choose a user to continue.");
    req.scope = await loadScope(req.user);
    next();
  } catch (e) {
    next(e);
  }
}
