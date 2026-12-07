/**
 * Persist RSVP rows to Google Sheets via an Apps Script web app.
 * When GOOGLE_SHEETS_WEBAPP_URL is unset, store sample rows in memory (local/mock).
 */

const mockRows = [];

function trimEnv(name) {
  return (process.env[name] || "").trim();
}

export function sheetsMode() {
  return trimEnv("GOOGLE_SHEETS_WEBAPP_URL") ? "live" : "mock";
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
    timestamp: row.submittedAt,
    eventId: row.eventId,
    eventTitle: row.eventTitle,
    firstName: row.firstName,
    lastName: row.lastName,
    phone: row.phone,
    status: row.status,
  };

  if (!webAppUrl) {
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
    parsed = { raw: text.slice(0, 500) };
  }

  if (!response.ok) {
    const err = new Error(`Sheets web app HTTP ${response.status}`);
    err.details = parsed;
    throw err;
  }

  return { ok: true, mode: "live", sheets: parsed };
}
