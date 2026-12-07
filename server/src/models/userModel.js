import { query, queryOne } from "../config/db.js";

export const UserModel = {
  findById: (id) => queryOne("SELECT * FROM app_users WHERE id = $1", [id]),
  listAll: () => query("SELECT * FROM app_users ORDER BY role DESC, name"),
  updateLanguage: (id, language) => query("UPDATE app_users SET preferred_language = $2 WHERE id = $1", [id, language]),
};

export function toUserDTO(r) {
  return {
    id: r.id,
    name: r.name,
    role: r.role === "trainer" ? "trainer" : "student",
    preferredLanguage: r.preferred_language,
    headline: r.headline,
  };
}
