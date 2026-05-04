require("dotenv").config();

const express = require("express");
const bodyParser = require("body-parser");

const db = require("./services/db");
const callRoutes = require("./routes/call");
const voiceRoutes = require("./routes/voice");

const app = express();

app.use(bodyParser.urlencoded({ extended: false })); // Twilio webhooks
app.use(bodyParser.json()); // REST clients

app.get("/health", (_, res) => res.json({ ok: true }));

app.use("/api", callRoutes);
app.use("/voice", voiceRoutes);

const PORT = parseInt(process.env.PORT || "3000", 10);

(async () => {
  try {
    await db.connectDB();
    app.listen(PORT, () => {
      console.log(`[server] listening on http://localhost:${PORT}`);
      console.log(`[server] PUBLIC_BASE_URL=${process.env.PUBLIC_BASE_URL || "(not set)"}`);
    });
  } catch (err) {
    console.error("[server] startup failed:", err);
    process.exit(1);
  }
})();
