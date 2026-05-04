const express = require("express");
const twilio = require("twilio");
const { VoiceResponse } = twilio.twiml;

const { intro, outro, questions } = require("../config/questions");
const db = require("../services/db");
const sessions = require("../services/sessions");

const router = express.Router();

// Helper: build TwiML that asks question N and gathers a spoken answer.
// When the caller stops speaking (or 5s of silence), Twilio POSTs to /voice/gather?index=N.
function askQuestion(twiml, index) {
  if (index === 0) twiml.say({ voice: "Polly.Joanna" }, intro);

  const gather = twiml.gather({
    input: "speech",
    speechTimeout: "auto",
    speechModel: "phone_call",
    action: `/voice/gather?index=${index}`,
    method: "POST",
    actionOnEmptyResult: true,
  });

  gather.say({ voice: "Polly.Joanna" }, questions[index]);
}

// Twilio hits this when the call connects. We greet and ask question 0.
router.post("/answer", (req, res) => {
  const twiml = new VoiceResponse();
  askQuestion(twiml, 0);
  res.type("text/xml").send(twiml.toString());
});

// Twilio hits this after each <Gather>. We save the answer and ask the next one.
router.post("/gather", async (req, res) => {
  const index = parseInt(req.query.index, 10);
  const callSid = req.body.CallSid;
  const speech = (req.body.SpeechResult || "").trim();
  const confidence = parseFloat(req.body.Confidence || "0");

  console.log(`[voice] callSid=${callSid} q${index} -> "${speech}" (conf=${confidence})`);

  try {
    await db.appendAnswer(callSid, {
      questionIndex: index,
      question: questions[index],
      answer: speech || "(no response)",
      confidence,
      capturedAt: new Date(),
    });
  } catch (err) {
    console.error("[voice] failed to save answer:", err);
  }

  const twiml = new VoiceResponse();
  const next = index + 1;

  if (next < questions.length) {
    askQuestion(twiml, next);
  } else {
    twiml.say({ voice: "Polly.Joanna" }, outro);
    twiml.hangup();
  }

  res.type("text/xml").send(twiml.toString());
});

// Twilio status callback fires for queued/ringing/in-progress/completed/failed/etc.
// We finalize the DB record and unblock the waiting REST request when the call ends.
router.post("/status", async (req, res) => {
  const callSid = req.body.CallSid;
  const callStatus = req.body.CallStatus;

  console.log(`[voice] status callSid=${callSid} status=${callStatus}`);

  const terminal = ["completed", "failed", "busy", "no-answer", "canceled"];
  if (terminal.includes(callStatus)) {
    try {
      await db.finalizeTranscript(callSid, callStatus);
      const transcript = await db.getTranscript(callSid);
      sessions.resolve(callSid, transcript);
    } catch (err) {
      console.error("[voice] status finalize error:", err);
      sessions.reject(callSid, err);
    }
  }

  res.sendStatus(200);
});

module.exports = router;
