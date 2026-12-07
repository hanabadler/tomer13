/**
 * Persist RSVPs in the app database (Postgres in production, PGlite locally).
 * No Google Sheets / no app secrets required for storage.
 */
import { sql, storageMode } from "./db.js";
import { sanitizeStatus } from "./sanitize.js";

export function rsvpStorageMode() {
  return storageMode();
}

/**
 * @param {{
 *   eventId: string,
 *   eventTitle: string,
 *   firstName: string,
 *   lastName: string,
 *   phone: string,
 *   status: string,
 * }} row
 */
export async function appendRsvp(row) {
  const status = sanitizeStatus(row.status);
  if (!status) {
    throw new Error("invalid status");
  }

  await sql(
    `insert into rsvps (event_id, event_title, first_name, last_name, phone, status)
     values ($1, $2, $3, $4, $5, $6)`,
    [
      row.eventId,
      row.eventTitle,
      row.firstName,
      row.lastName,
      row.phone,
      status,
    ],
  );

  return { ok: true, mode: storageMode() };
}

/** Counts only — never returns guest PII. */
export async function rsvpCountsForEvent(eventId) {
  const rows = await sql(
    `select status, count(*)::int as n
     from rsvps
     where event_id = $1
     group by status`,
    [eventId],
  );
  let attending = 0;
  let declined = 0;
  for (const r of rows) {
    if (r.status === "מגיע/ה" || r.status === "attending") attending += r.n;
    if (r.status === "לא מגיע/ה" || r.status === "not_attending") declined += r.n;
  }
  return { attending, declined, total: attending + declined };
}
