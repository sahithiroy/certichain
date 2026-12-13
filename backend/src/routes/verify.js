// Public verification endpoints: no login required (requirement 6.6).
const express = require("express");
const { upload, requireFile } = require("../services/files");
const { verify } = require("../services/verification");

const router = express.Router();
const METHODS = { qr: "qr", link: "link", id: "id" };

// Verify by certificate ID. ?src=qr when opened from the QR code, ?src=link from a shared link.
router.get("/:certId", async (req, res) => {
  res.json(await verify({ certIdInput: req.params.certId, method: METHODS[req.query.src] || "id" }));
});

// Separate, optional PDF hash comparison. certId is optional: without it the file's hash is looked up.
router.post("/pdf", upload.single("file"), async (req, res) => {
  requireFile(req.file, { pdfOnly: true });
  res.json(await verify({ certIdInput: req.body?.certId || null, method: "pdf_upload", pdf: req.file.buffer }));
});

module.exports = router;
