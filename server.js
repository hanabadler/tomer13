import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { appendRsvp, getMockRows, sheetsMode } from "./lib/sheets.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));

function cleanText(value, maxLen) {
  return String(value ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, maxLen);
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, sheets: sheetsMode() });
});

app.get("/api/rsvp/sample", (_req, res) => {
  if (sheetsMode() !== "mock") {
    res.status(404).json({
      ok: false,
      error: "Sample RSVP list is only available in local mock mode.",
    });
    return;
  }
  res.json({ ok: true, mode: "mock", rows: getMockRows() });
});

app.post("/api/rsvp", async (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const firstName = cleanText(body.firstName, 80);
    const lastName = cleanText(body.lastName, 80);
    const phone = cleanText(body.phone, 40) || "-";
    const status = cleanText(body.status, 40);
    const eventId = cleanText(body.eventId, 120) || "unknown";
    const eventTitle = cleanText(body.eventTitle, 200) || "";

    const allowedStatuses = new Set(["מגיע/ה", "לא מגיע/ה", "attending", "not_attending"]);
    if (!firstName || !lastName) {
      res.status(400).json({ ok: false, error: "firstName and lastName are required" });
      return;
    }
    if (!allowedStatuses.has(status)) {
      res.status(400).json({ ok: false, error: "invalid status" });
      return;
    }

    const result = await appendRsvp({
      eventId,
      eventTitle,
      firstName,
      lastName,
      phone,
      status,
      submittedAt: new Date().toISOString(),
    });

    res.status(201).json({
      ok: true,
      mode: result.mode,
      message:
        result.mode === "mock"
          ? "Saved to sample store (GOOGLE_SHEETS_WEBAPP_URL not set)."
          : "Saved to Google Sheets.",
    });
  } catch (err) {
    console.error("RSVP append failed:", err && err.message ? err.message : err);
    res.status(502).json({
      ok: false,
      error: "Could not save RSVP to Google Sheets.",
    });
  }
});

app.use(express.static(__dirname, {
  index: "index.html",
  extensions: ["html"],
}));

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Event invitation listening on http://127.0.0.1:${PORT} (sheets=${sheetsMode()})`);
});
