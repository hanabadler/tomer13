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

## Host login (editor)

Creating/editing invitations requires a simple username + password:

- `EDITOR_USERNAME` (personal secret, default `host` if unset)
- `EDITOR_PASSWORD` (personal secret; locally defaults to `changeme` if unset)

Guest invite links (`/?guest=1#invite=...`) stay **public** and do not need login. RSVP APIs are public. Opening `/` without `guest=1` redirects to `/login.html`.

## Publish visibility

Keep the Grok Build app **Public** so guest links work without Cursor login. Host editing is gated by the app password above (use a **personal** secret — public apps cannot use team secrets).
