// Creates all tables and loads the mock data: npm run db:setup
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "../src/config/db.js";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "db");
for (const file of ["schema.sql", "seed.sql"]) {
  await pool.query(fs.readFileSync(path.join(dir, file), "utf8"));
  console.log(`applied ${file}`);
}
await pool.end();
