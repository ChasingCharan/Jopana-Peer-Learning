// HMAC-SHA256 webhook signatures: header "t=<unix seconds>,v1=<hex>" over "<t>.<raw body>".
import crypto from "node:crypto";

const hmacHex = (secret, message) => crypto.createHmac("sha256", secret).update(message).digest("hex");

export function signPayload(secret, body, nowSec = Math.floor(Date.now() / 1000)) {
  return `t=${nowSec},v1=${hmacHex(secret, `${nowSec}.${body}`)}`;
}

export function verifySignature(secret, body, header, nowSec = Math.floor(Date.now() / 1000), toleranceSec = 300) {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=")));
  const t = Number(parts.t);
  const v1 = parts.v1;
  if (!Number.isFinite(t) || !v1 || Math.abs(nowSec - t) > toleranceSec) return false;
  const expected = Buffer.from(hmacHex(secret, `${t}.${body}`));
  const given = Buffer.from(v1);
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}
