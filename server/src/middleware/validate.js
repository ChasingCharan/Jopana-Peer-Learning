import { z } from "zod";

// Seeded ids are not RFC-version UUIDs, so a hex pattern is used instead of z.string().uuid().
export const id = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, "Invalid id");

/** validate({ params, query, body }) — parses each part with its zod schema and replaces it. */
export const validate = (schemas) => (req, _res, next) => {
  try {
    if (schemas.params) req.params = schemas.params.parse(req.params);
    if (schemas.query) req.validQuery = schemas.query.parse(req.query);
    if (schemas.body) req.body = schemas.body.parse(req.body ?? {});
    next();
  } catch (e) {
    next(e);
  }
};

export const idParam = z.object({ id });
