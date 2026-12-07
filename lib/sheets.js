/**
 * Persist RSVP rows to Google Sheets via an Apps Script web app.
 * Production requires SHEETS_WEBAPP_URL (personal secret — public apps cannot use team secrets).
 * Local mock only when ALLOW_MOCK_RSVP=1.
 * Mock never exposes a public list of guest PII.
 */

import { asSheetPlainText, sanitizeStatus } from "./sanitize.js";

function trimEnv(name) {
  return (process.env[name] || "").trim();
}

function isAllowedWebAppUrl(url) {
  try {
    const u = new URL(url);
    return (
      u.protocol === "https:" &&
      (u.hostname === "script.google.com" || u.hostname.endsWith(".googleusercontent.com"))
    );
  } catch {
    return false;
  }
}

export function sheetsConfigured() {
  const url = trimEnv("SHEETS_WEBAPP_URL");
  return Boolean(url && isAllowedWebAppUrl(url));
}

export function allowMockRsvp() {
  return trimEnv("ALLOW_MOCK_RSVP") === "1" || trimEnv("ALLOW_MOCK_RSVP").toLowerCase() === "true";
}

export function sheetsMode() {
  if (sheetsConfigured()) return "live";
  if (allowMockRsvp()) return "mock";
  return "unconfigured";
}

/**
 * @param {{
 *   eventId: string,
 *   eventTitle: string,
 *   firstName: string,
 *   lastName: string,
 *   phone: string,
 *   status: string,
 *   submittedAt: string
 * }} row
 */
export async function appendRsvp(row) {
  const status = sanitizeStatus(row.status);
  if (!status) {
    throw new Error("invalid status");
  }

  // Apostrophe-prefixed plain text for every visitor field written to Sheets
  const payload = {
    timestamp: String(row.submittedAt || new Date().toISOString()).slice(0, 40),
    eventId: asSheetPlainText(row.eventId, 120),
    eventTitle: asSheetPlainText(row.eventTitle, 200),
    firstName: asSheetPlainText(row.firstName, 80),
    lastName: asSheetPlainText(row.lastName, 80),
    phone: asSheetPlainText(row.phone, 40),
    status: asSheetPlainText(status, 40),
  };

  const webAppUrl = trimEnv("SHEETS_WEBAPP_URL");

  if (!sheetsConfigured()) {
    if (!allowMockRsvp()) {
      const err = new Error("SHEETS_WEBAPP_URL is not configured");
      err.code = "STORAGE_UNCONFIGURED";
      throw err;
    }
    // Local-only: accept without retaining a publicly readable guest list
    return { ok: true, mode: "mock" };
  }

  const response = await fetch(webAppUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    redirect: "follow",
  });

  const text = await response.text();
  let parsed = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }

  if (!response.ok) {
    const err = new Error(`Sheets web app HTTP ${response.status}`);
    err.details = parsed;
    throw err;
  }

  return { ok: true, mode: "live" };
}
