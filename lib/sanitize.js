/** Sanitize guest-supplied RSVP fields before they reach Sheets. */

const CONTROL = /[\u0000-\u001F\u007F]/g;
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function stripControls(value) {
  return String(value ?? "").replace(CONTROL, " ").trim();
}

/** Neutralize spreadsheet formula injection. */
export function neutralizeFormula(value) {
  let v = stripControls(value);
  while (FORMULA_PREFIX.test(v)) {
    v = v.slice(1).trim();
  }
  return v;
}

export function sanitizeName(value, maxLen = 80) {
  let v = neutralizeFormula(value).slice(0, maxLen);
  // Letters (incl. Hebrew), marks, spaces, hyphen, apostrophe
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
  // No angle brackets / tags; keep letters, numbers, punctuation common in titles
  v = v.replace(/[<>`]/g, "").replace(/\s+/g, " ").trim();
  return v;
}

export function sanitizeStatus(value) {
  const v = stripControls(value);
  const allowed = new Set(["מגיע/ה", "לא מגיע/ה", "attending", "not_attending"]);
  return allowed.has(v) ? v : "";
}
