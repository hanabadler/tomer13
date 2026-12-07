/** Sanitize guest-supplied RSVP fields before Sheets / CSV. */

const CONTROL = /[\u0000-\u001F\u007F]/g;
/** Characters that make spreadsheet/CSV engines treat a cell as a formula. */
const FORMULA_LEAD = /^[=+\-@\t\r\n\\]/;

export function stripControls(value) {
  return String(value ?? "").replace(CONTROL, " ").trim();
}

/** Strip leading formula metacharacters repeatedly. */
export function neutralizeFormula(value) {
  let v = stripControls(value);
  while (FORMULA_LEAD.test(v)) {
    v = v.slice(1).trimStart();
  }
  // Also break DDE-style / tab-prefixed payloads
  v = v.replace(/^[\t\r\n]+/, "").trim();
  while (FORMULA_LEAD.test(v)) {
    v = v.slice(1).trimStart();
  }
  return v;
}

/**
 * Force a plain-text spreadsheet cell (Sheets treats a leading apostrophe as text).
 * Always applied to visitor-controlled fields written to Google Sheets.
 */
export function asSheetPlainText(value, maxLen = 200) {
  const cleaned = neutralizeFormula(value).slice(0, maxLen);
  if (!cleaned) return "";
  return `'${cleaned}`;
}

/** Safe for CSV download (Excel/Sheets formula injection). */
export function asCsvPlainText(value, maxLen = 200) {
  let v = neutralizeFormula(value).slice(0, maxLen);
  if (FORMULA_LEAD.test(v) || /^[=+\-@]/.test(v)) {
    v = `'${v}`;
  }
  return v;
}

export function sanitizeName(value, maxLen = 80) {
  let v = neutralizeFormula(value).slice(0, maxLen);
  v = v.replace(/[^\p{L}\p{M}\s'\-]/gu, "");
  return v.replace(/\s+/g, " ").trim();
}

export function sanitizePhone(value, maxLen = 40) {
  let v = neutralizeFormula(value).slice(0, maxLen);
  v = v.replace(/[^\d+\-\s().]/g, "").trim();
  return v || "-";
}

export function sanitizeEventId(value, maxLen = 120) {
  let v = neutralizeFormula(value).slice(0, maxLen);
  v = v.replace(/[^a-zA-Z0-9_\-.]/g, "");
  return v || "unknown";
}

export function sanitizeEventTitle(value, maxLen = 200) {
  let v = neutralizeFormula(value).slice(0, maxLen);
  v = v.replace(/[<>`]/g, "").replace(/\s+/g, " ").trim();
  return v;
}

export function sanitizeStatus(value) {
  const v = stripControls(value);
  const allowed = new Set(["מגיע/ה", "לא מגיע/ה", "attending", "not_attending"]);
  return allowed.has(v) ? v : "";
}
