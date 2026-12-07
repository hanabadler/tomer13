# Event invitation + RSVP (Google Sheets)

Hebrew invitation builder with two modes:

1. **Host (editor)** — edit the invitation, preview it, manage local RSVP rows, copy a guest link.
2. **Guest (published)** — open the finished invite from a shareable URL and reply attending / not attending.

## Host flow

1. Open the app root URL (editor).
2. Fill title, description, date, time, place, theme.
3. Click **העתק קישור הזמנה** (top bar or view mode). That copies a guest URL shaped like:

   `https://<your-app>/?guest=1#invite=<base64-payload>`

4. Send that link to guests. Guests see only the invitation + RSVP (no editor chrome).
5. Guest replies are posted to `/api/rsvp` and appended to your Google Sheet (or rejected with 503 if storage is not configured).

## Guest RSVP fields

- **Attending:** first name, last name, phone  
- **Not attending:** first name, last name (optional; defaults applied)

## Connect Google Sheets (one-time)

Preferred path: **Apps Script web app** (no service-account JSON in the app).

### 1. Create a Sheet

Create a spreadsheet with a header row:

| A | B | C | D | E | F | G |
|---|---|---|---|---|---|---|
| Timestamp | Event ID | Event Title | First Name | Last Name | Phone | Status |

### 2. Apps Script

In the Sheet: **Extensions → Apps Script**. Paste:

```javascript
function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var data = {};
  try {
    data = JSON.parse(e.postData.contents || "{}");
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: "bad_json" }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  sheet.appendRow([
    data.timestamp || new Date().toISOString(),
    data.eventId || "",
    data.eventTitle || "",
    data.firstName || "",
    data.lastName || "",
    data.phone || "",
    data.status || ""
  ]);

  return ContentService
    .createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

Deploy: **Deploy → New deployment → Web app**

- Execute as: **Me**
- Who has access: **Anyone**

Copy the web app URL (`https://script.google.com/macros/s/.../exec`).

### 3. Bind the secret in Cursor Apps

In Grok Build / Cursor Apps secrets for this app, set a **personal** secret:

- `SHEETS_WEBAPP_URL` = the Apps Script web app URL

**Public apps cannot carry team secrets.** Use a personal secret only. Do **not** paste the URL into chat. Remove any old `GOOGLE_SHEETS_WEBAPP_URL` team binding from this app if it is still attached.

### Columns written

Each RSVP POST writes one row:

1. `timestamp` (ISO)
2. `eventId`
3. `eventTitle`
4. `firstName`
5. `lastName`
6. `phone`
7. `status` (`מגיע/ה` or `לא מגיע/ה`)

## Local development

```bash
npm install
npm start
```

`npm start` builds self-hosted Tailwind CSS into `public/styles.css`, then serves only the `public/` folder (app source under `server.js` / `lib/` is not exposed).

Open `http://127.0.0.1:3000`. Production requires `SHEETS_WEBAPP_URL`. For local testing without Sheets, set `ALLOW_MOCK_RSVP=1` (there is **no** public endpoint that lists guest PII).

RSVP posts require a short-lived same-origin token (`GET /api/rsvp/token`), are rate-limited per TCP peer, reject cross-origin callers, drop honeypot fills, and write formula-safe plain-text cells to Sheets.

## Publish visibility

Guests must open the app **without** Cursor/Grok login. In Grok Build Apps → **event-invitation** → Access / Publish Settings, set **Public** (after a personal Sheets secret is bound).
