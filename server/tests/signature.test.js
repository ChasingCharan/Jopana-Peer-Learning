import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { signPayload, verifySignature } from "../src/utils/signature.js";
describe("notification webhook signatures", () => {
  const secret = "test-secret";
  const body = JSON.stringify({ id: "1", event: "doubt.answered" });
  it("accepts a correctly signed payload", async () => {
    const header = await signPayload(secret, body, 1000);
    assert.equal(await verifySignature(secret, body, header, 1010), true);
  });
  it("rejects a tampered body, a wrong secret, a stale timestamp or no header", async () => {
    const header = await signPayload(secret, body, 1000);
    assert.equal(await verifySignature(secret, body + " ", header, 1010), false);
    assert.equal(await verifySignature("other", body, header, 1010), false);
    assert.equal(await verifySignature(secret, body, header, 2000), false);
    assert.equal(await verifySignature(secret, body, null, 1010), false);
  });
});
