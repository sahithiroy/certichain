const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const multer = require("multer");
const config = require("./config");
const { HttpError } = require("./errors");

function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin.split(",").map((s) => s.trim()) }));
  app.use(express.json({ limit: "100kb" }));

  const limit = (max) => rateLimit({ windowMs: 15 * 60 * 1000, limit: max, standardHeaders: "draft-7", legacyHeaders: false });

  app.get("/api/health", async (_req, res) => {
    const chain = require("./services/chain");
    let blockchain;
    try { blockchain = await chain.info(); } catch (e) { blockchain = { error: e.message }; }
    res.json({ ok: true, blockchain });
  });

  app.use("/api/auth", limit(Number(process.env.AUTH_RATE_LIMIT || 50)), require("./routes/auth"));
  app.use("/api/verify", limit(Number(process.env.VERIFY_RATE_LIMIT || 300)), require("./routes/verify"));
  app.use("/api/faculty", require("./routes/faculty"));
  app.use("/api/admin", require("./routes/admin"));
  app.use("/api/student", require("./routes/student"));

  app.use((_req, _res, next) => next(new HttpError(404, "Not found")));

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError) {
      const msg = err.code === "LIMIT_FILE_SIZE" ? `File is too large (max ${config.maxUploadBytes / 1024 / 1024} MB)` : err.message;
      return res.status(400).json({ error: msg });
    }
    if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON" });
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, details: err.details });
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}

module.exports = { createApp };
