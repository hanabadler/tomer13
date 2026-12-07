/**
 * Persist RSVP rows to Google Sheets via an Apps Script web app.
 * When GOOGLE_SHEETS_WEBAPP_URL is unset, store sample rows in memory (local/mock).
 * Values must already be sanitized by the route layer; we re-neutralize formulas defensively.
 */

import { neutralizeFormula, sanitizeStatus } from "./sanitize.js";

const mockRows = [];

function trimEnv(name) {
  return (process.env[name] || "").trim();
}

function isAllowedWebAppUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && (
      u.hostname === "script.google.com" ||
      u.hostname.endsWith(".googleusercontent.com")
    );
  } catch {
    return false;
  }
}

export function sheetsMode() {
  const url = trimEnv("GOOGLE_SHEETS_WEBAPP_URL");
  return url && isAllowedWebAppUrl(url) ? "live" : "mock";
}

export function getMockRows() {
  return mockRows.slice();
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
  const webAppUrl = trimEnv("GOOGLE_SHEETS_WEBAPP_URL");
  const payload = {
    timestamp: String(row.submittedAt || new Date().toISOString()).slice(0, 40),
    eventId: neutralizeFormula(row.eventId).slice(0, 120),
    eventTitle: neutralizeFormula(row.eventTitle).slice(0, 200),
    firstName: neutralizeFormula(row.firstName).slice(0, 80),
    lastName: neutralizeFormula(row.lastName).slice(0, 80),
    phone: neutralizeFormula(row.phone).slice(0, 40),
    status: sanitizeStatus(row.status) || neutralizeFormula(row.status).slice(0, 40),
  };

  if (!webAppUrl || !isAllowedWebAppUrl(webAppUrl)) {
    const stored = { ...payload, id: `mock_${Date.now()}_${mockRows.length + 1}` };
    mockRows.unshift(stored);
    if (mockRows.length > 200) mockRows.length = 200;
    return { ok: true, mode: "mock", stored };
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
    parsed = { raw: text.slice(0, 200) };
  }

  if (!response.ok) {
    const err = new Error(`Sheets web app HTTP ${response.status}`);
    err.details = parsed;
    throw err;
  }

  return { ok: true, mode: "live", sheets: parsed };
}
