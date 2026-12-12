#!/usr/bin/env node
/**
 * Mint a session JWT for local grading benchmarks (HS256, same shape as JwtService).
 * Usage: node scripts/mint-benchmark-jwt.js <backend/.env>
 */
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

function readEnv(envPath) {
  const text = fs.readFileSync(envPath, "utf8");
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[m[1]] = v;
  }
  return out;
}

function b64url(buf) {
  return Buffer.from(buf).toString("base64url");
}

function signJwt(secret, payload) {
  const header = { alg: "HS256", typ: "JWT" };
  const head = b64url(JSON.stringify(header));
  const body = b64url(JSON.stringify(payload));
  const data = `${head}.${body}`;
  const sig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  return `${data}.${sig}`;
}

const envPath = process.argv[2] || path.join(__dirname, "..", "backend", ".env");
const email = process.argv[3];
const name = process.argv[4] || "Benchmark";
const irn = process.argv[5] || "2331200000";
const roles = (process.argv[6] || "STUDENT").split(",").map((s) => s.trim());
const sessionVersion = Number(process.argv[7] || "0");

if (!email) {
  console.error(
    "Usage: node mint-benchmark-jwt.js [backend/.env] <email> [name] [irn] [roles] [sessionVersion]"
  );
  process.exit(1);
}

const env = readEnv(envPath);
const secret = env.JWT_SECRET;
if (!secret || secret.length < 32) {
  console.error("JWT_SECRET missing or < 32 bytes in", envPath);
  process.exit(1);
}

const validitySeconds = 86400;
const now = Math.floor(Date.now() / 1000);
const payload = {
  sub: email,
  email,
  name,
  domain: "local",
  roles,
  irn,
  sv: sessionVersion,
  iat: now,
  exp: now + validitySeconds,
};

process.stdout.write(signJwt(secret, payload));