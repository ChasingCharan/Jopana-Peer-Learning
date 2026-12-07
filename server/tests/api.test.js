// End-to-end API tests against a real PostgreSQL database.
// Run with: DATABASE_URL=postgres://... JWT_SECRET=x WEBHOOK_SIGNING_SECRET=y npm test
// The database is reset with db/schema.sql + db/seed.sql. Skipped when DATABASE_URL is not set.
import { before, after, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const enabled = !!process.env.DATABASE_URL;
const ANITA = "d0000000-0000-0000-0000-000000000001"; // Pune student
const MEERA = "d0000000-0000-0000-0000-000000000002"; // Pune student
const NEHA = "d0000000-0000-0000-0000-000000000201"; // Delhi student (other cohort)
const KAVITA = "d0000000-0000-0000-0000-000000000101"; // trainer

describe("REST API", { skip: !enabled && "DATABASE_URL not set" }, () => {
  let server, base, pool;
  const tokens = {};

  async function call(method, path, user, body) {
    const res = await fetch(base + path, {
      method,
      headers: { "content-type": "application/json", ...(user ? { authorization: `Bearer ${tokens[user]}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  }

  before(async () => {
    ({ pool } = await import("../src/config/db.js"));
    await pool.query(fs.readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));
    await pool.query(fs.readFileSync(new URL("../db/seed.sql", import.meta.url), "utf8"));
    const { createApp } = await import("../src/app.js");
    server = createApp().listen(0);
    base = `http://127.0.0.1:${server.address().port}/api/v1`;
    process.env.PUBLIC_API_URL = `http://127.0.0.1:${server.address().port}`;
    for (const u of [ANITA, MEERA, NEHA, KAVITA]) tokens[u] = (await call("POST", "/session", null, { userId: u })).body.token;
  });
  after(async () => {
    server?.close();
    await pool?.end();
  });

  it("requires a user token", async () => {
    assert.equal((await call("GET", "/courses")).status, 401);
  });

  it("hides doubts from another cohort (404, not 403)", async () => {
    const mine = (await call("GET", "/doubts", ANITA)).body;
    assert.ok(mine.length > 0);
    const r = await call("GET", `/doubts/${mine[0].id}`, NEHA);
    assert.equal(r.status, 404);
  });

  it("only the asker can accept an answer, and the answerer is notified", async () => {
    const { body: doubt } = await call("POST", "/doubts", ANITA, {
      videoId: "b0000000-0000-0000-0001-000000000001",
      timestampSec: 30,
      body: "How tight should the BP cuff be?",
    });
    const { body: ans } = await call("POST", `/doubts/${doubt.id}/answers`, MEERA, { body: "Two fingers should fit under it." });

    assert.equal((await call("POST", `/answers/${ans.id}/accept`, MEERA)).status, 403);
    assert.equal((await call("POST", `/answers/${ans.id}/accept`, KAVITA)).status, 403);
    assert.equal((await call("POST", `/answers/${ans.id}/accept`, ANITA)).status, 200);

    const detail = (await call("GET", `/doubts/${doubt.id}`, ANITA)).body;
    assert.equal(detail.accepted, true);
    assert.equal(detail.answers[0].accepted, true);

    const notes = (await call("GET", "/notifications", MEERA)).body;
    assert.ok(notes.some((n) => n.type === "answer.accepted" && n.doubt?.id === doubt.id));
  });

  it("only the course trainer can verify, and verified doubts leave the inbox", async () => {
    const { body: doubt } = await call("POST", "/doubts", ANITA, {
      videoId: "b0000000-0000-0000-0001-000000000001",
      timestampSec: 60,
      body: "Should the arm be at heart level?",
    });
    const { body: ans } = await call("POST", `/doubts/${doubt.id}/answers`, MEERA, { body: "Yes, support it at heart level." });

    assert.ok((await call("GET", "/trainer/inbox", KAVITA)).body.some((d) => d.id === doubt.id));
    assert.equal((await call("POST", `/answers/${ans.id}/verify`, ANITA)).status, 403);
    assert.equal((await call("POST", `/answers/${ans.id}/verify`, KAVITA)).status, 200);

    const detail = (await call("GET", `/doubts/${doubt.id}`, ANITA)).body;
    assert.equal(detail.answers[0].verified, true);
    assert.ok(!(await call("GET", "/trainer/inbox", KAVITA)).body.some((d) => d.id === doubt.id));
  });

  it("users cannot upvote their own answer", async () => {
    const d = (await call("GET", "/doubts", ANITA)).body.find((x) => x.answerCount > 0);
    const detail = (await call("GET", `/doubts/${d.id}`, ANITA)).body;
    const a = detail.answers[0];
    const owner = a.author.id;
    if (!tokens[owner]) tokens[owner] = (await call("POST", "/session", null, { userId: owner })).body.token;
    assert.equal((await call("POST", `/answers/${a.id}/vote`, owner)).status, 403);
  });
});
