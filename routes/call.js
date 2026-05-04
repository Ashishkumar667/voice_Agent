const express = require("express");
const twilio = require("twilio");

const db = require("../services/db");
const sessions = require("../services/sessions");

const router = express.Router();

const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

// POST /api/call
// Body: { "to": "+15551234567" }
// Triggers an outbound Twilio call, runs the question script,
// waits until the call ends, then returns the saved transcript.
router.post("/call", async (req, res) => {
  const to = req.body && req.body.to;
  if (!to) {
    return res.status(400).json({ error: "Missing 'to' phone number in request body" });
  }

  const baseUrl = process.env.PUBLIC_BASE_URL;
  if (!baseUrl) {
    return res
      .status(500)
      .json({ error: "PUBLIC_BASE_URL is not configured (need ngrok / public URL for Twilio webhooks)" });
  }

  const from = process.env.TWILIO_FROM_NUMBER;
  if (!from) {
    return res.status(500).json({ error: "TWILIO_FROM_NUMBER is not configured" });
  }

  let call;
  try {
    call = await client.calls.create({
      to,
      from,
      url: `${baseUrl}/voice/answer`,
      method: "POST",
      statusCallback: `${baseUrl}/voice/status`,
      statusCallbackMethod: "POST",
      statusCallbackEvent: ["initiated", "ringing", "answered", "completed"],
    });
  } catch (err) {
    console.error("[call] twilio create failed:", err);
    return res.status(502).json({ error: "Failed to place call", details: err.message });
  }

  console.log(`[call] placed callSid=${call.sid} to=${to}`);

  try {
    await db.createTranscript({
      callSid: call.sid,
      to,
      from,
    });
  } catch (err) {
    console.error("[call] db.createTranscript failed:", err);
    return res.status(500).json({ error: "DB write failed", details: err.message });
  }

  const timeoutMs = parseInt(process.env.CALL_TIMEOUT_MS || "300000", 10);

  try {
    const transcript = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        sessions.reject(
          call.sid,
          new Error(`Timed out after ${timeoutMs}ms waiting for call to complete`)
        );
      }, timeoutMs);
      sessions.register(call.sid, { resolve, reject, timeout });
    });

    return res.json({
      callSid: call.sid,
      to,
      from,
      status: transcript.status,
      transcript: transcript.answers,
      raw: transcript,
    });
  } catch (err) {
    console.error("[call] wait failed:", err);
    const partial = await db.getTranscript(call.sid).catch(() => null);
    return res.status(504).json({
      error: err.message,
      callSid: call.sid,
      partialTranscript: partial ? partial.answers : [],
    });
  }
});

// GET /api/transcripts/:callSid - fetch a saved transcript on demand.
router.get("/transcripts/:callSid", async (req, res) => {
  try {
    const t = await db.getTranscript(req.params.callSid);
    if (!t) return res.status(404).json({ error: "Not found" });
    res.json(t);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
