import { createHmac, timingSafeEqual, randomBytes, scryptSync } from "node:crypto";
import { sql } from "./db.js";

const COOKIE = "host_session";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function trimEnv(name) {
  return (process.env[name] || "").trim();
}

export function sessionSecretConfigured() {
  return trimEnv("SESSION_SECRET").length >= 16;
}

export function bootstrapCredentialsConfigured() {
  return Boolean(trimEnv("EDITOR_USERNAME") && trimEnv("EDITOR_PASSWORD"));
}

function requireSessionSecret() {
  const secret = trimEnv("SESSION_SECRET");
  if (secret.length < 16) {
    const err = new Error("SESSION_SECRET is required (min 16 characters)");
    err.code = "AUTH_MISCONFIGURED";
    throw err;
  }
  return secret;
}

function hashPassword(password, salt) {
  const s = salt || randomBytes(16).toString("base64url");
  const hash = scryptSync(password, s, 32, SCRYPT_PARAMS).toString("base64url");
  return `scrypt$${s}$${hash}`;
}

function verifyPasswordHash(password, stored) {
  if (!stored || typeof stored !== "string") return false;
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, expected] = parts;
  const actual = scryptSync(password, salt, 32, SCRYPT_PARAMS).toString("base64url");
  const a = Buffer.from(actual);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** Seed host user from env into Postgres once when the table is empty. */
export async function ensureHostUserSeeded() {
  const rows = await sql("select count(*)::int as n from host_users");
  const count = rows[0]?.n ?? 0;
  if (count > 0) return { seeded: false, count };

  const username = trimEnv("EDITOR_USERNAME");
  const password = trimEnv("EDITOR_PASSWORD");
  if (!username || !password) {
    return { seeded: false, count: 0, missingBootstrap: true };
  }

  const passwordHash = hashPassword(password);
  await sql(
    `insert into host_users (username, password_hash)
     values ($1, $2)
     on conflict (username) do nothing`,
    [username, passwordHash],
  );
  return { seeded: true, count: 1 };
}

export async function authConfigured() {
  if (!sessionSecretConfigured()) return false;
  const rows = await sql("select count(*)::int as n from host_users");
  return (rows[0]?.n ?? 0) > 0;
}

function sign(payloadB64) {
  return createHmac("sha256", requireSessionSecret()).update(payloadB64).digest("base64url");
}

export function createSessionToken(username) {
  const payload = Buffer.from(
    JSON.stringify({
      u: username,
      exp: Date.now() + MAX_AGE_MS,
      n: randomBytes(8).toString("hex"),
    }),
    "utf8",
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  try {
    requireSessionSecret();
  } catch {
    return null;
  }
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data || typeof data.exp !== "number" || data.exp < Date.now()) return null;
    if (typeof data.u !== "string" || !data.u) return null;
    return data;
  } catch {
    return null;
  }
}

/** Verify against hashed credentials in Postgres (no hardcoded passwords). */
export async function verifyCredentials(username, password) {
  if (typeof username !== "string" || typeof password !== "string") return null;
  if (!username || !password) return null;

  const rows = await sql(
    "select username, password_hash from host_users where username = $1 limit 1",
    [username],
  );
  const row = rows[0];
  if (!row) {
    // Consume similar work to reduce timing oracle on missing users.
    hashPassword(password, "missing-user-salt------------");
    return null;
  }
  if (!verifyPasswordHash(password, row.password_hash)) return null;
  return { username: row.username };
}

export function readSessionFromRequest(req) {
  const raw = req.headers.cookie || "";
  const parts = raw.split(";").map((p) => p.trim());
  for (const part of parts) {
    if (part.startsWith(`${COOKIE}=`)) {
      return verifySessionToken(decodeURIComponent(part.slice(COOKIE.length + 1)));
    }
  }
  return null;
}

export function sessionCookieHeader(token) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(MAX_AGE_MS / 1000)}${secure}`;
}

export function clearSessionCookieHeader() {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export { COOKIE };
