# Event invitation + RSVP

Hebrew invitation builder with two modes:

1. **Host (editor)** — edit the invitation, preview it, manage local RSVP rows, copy a guest link.
2. **Guest (published)** — open the finished invite from a shareable URL and reply attending / not attending.

## Storage

Guest RSVPs are stored in the **app’s own Postgres database** (provided by Grok Build hosting). Locally, the same code uses an in-memory PGlite database — no Google Sheets and **no app secrets** required for RSVP storage.

A plain file on the server is not used: hosted apps have an ephemeral filesystem and multiple instances, so a file would be insecure and lose data. Postgres is the durable, server-side store.

There is **no** public API that lists guest names or phone numbers. `GET /api/rsvp/counts?eventId=…` returns counts only.

## Host flow

1. Open the app root URL (editor).
2. Fill title, description, date, time, place, theme.
3. Click **העתק קישור הזמנה** — copies:

   `https://<your-app>/?guest=1#invite=<base64-payload>`

4. Send that link to guests.

## Guest RSVP fields

- **Attending:** first name, last name, phone  
- **Not attending:** first name, last name (optional)

## Local development

```bash
npm install
npm start
```

Open `http://127.0.0.1:3000`.

## Publish visibility

For guests without Cursor login, set the app to **Public** in Access / Publish Settings. This setup does not need a team spreadsheet secret.
