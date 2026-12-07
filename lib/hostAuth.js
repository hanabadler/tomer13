import { createHmac, timingSafeEqual, randomBytes, scryptSync } from "node:crypto";

const COOKIE = "host_session";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function trimEnv(name) {
  return (process.env[name] || "").trim();
}

export function editorUsername() {
  return trimEnv("EDITOR_USERNAME") || "host";
}

export function editorPasswordConfigured() {
  return Boolean(trimEnv("EDITOR_PASSWORD"));
}

function editorPassword() {
  // Local/dev only fallback — production must set EDITOR_PASSWORD (personal secret).
  return trimEnv("EDITOR_PASSWORD") || "changeme";
}

function sessionSecret() {
  const explicit = trimEnv("SESSION_SECRET");
  if (explicit) return explicit;
  // Derive a stable key from the editor password so we don't need a second secret locally.
  return scryptSync(editorPassword(), "event-invitation-host", 32).toString("hex");
}

function sign(payloadB64) {
  return createHmac("sha256", sessionSecret()).update(payloadB64).digest("base64url");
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

export function verifyCredentials(username, password) {
  const expectedUser = editorUsername();
  const expectedPass = editorPassword();
  const uOk =
    typeof username === "string" &&
    username.length === expectedUser.length &&
    timingSafeEqual(Buffer.from(username), Buffer.from(expectedUser));
  const pOk =
    typeof password === "string" &&
    password.length === expectedPass.length &&
    timingSafeEqual(Buffer.from(password), Buffer.from(expectedPass));
  return Boolean(uOk && pOk);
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
