// Public verification endpoints: no login required (requirements 6.6, 6.5, 6.14).
const express = require("express");
const { upload, requireFile } = require("../services/files");
const { verify, findReport } = require("../services/verification");
const shareLinks = require("../services/shareLinks");
const { buildReport } = require("../services/report");
const { notFound } = require("../errors");

const router = express.Router();
const METHODS = { qr: "qr", link: "link", id: "id" };

// A student's share link: shows only the details the student chose. Counts one view.
router.get("/share/:token", async (req, res) => {
  const link = await shareLinks.resolve(req.params.token, { countView: true });
  const r = await verify({ certIdInput: link.certId, method: "link", fields: link.fields, shareLinkId: link.id });
  res.json({ ...r, shareLink: { expiresAt: link.expiresAt, fields: link.fields } });
});

// Downloadable verification report for one earlier check (token returned by that check)
router.get("/report/:token", async (req, res) => {
  const log = await findReport(req.params.token);
  if (!log) throw notFound("Report not found");
  const pdf = await buildReport(log);
  const name = `verification-report-${log.official_cert_id || "not-found"}-VR${log.id}.pdf`;
  res.type("application/pdf").set("Content-Disposition", `attachment; filename="${name}"`).set("Cache-Control", "no-store").send(pdf);
});

// Verify by certificate ID. ?src=qr when opened from the QR code, ?src=link from a shared link.
router.get("/:certId", async (req, res) => {
  res.json(await verify({ certIdInput: req.params.certId, method: METHODS[req.query.src] || "id" }));
});

// Separate, optional PDF hash comparison. certId is optional: without it the file's hash is looked up.
// From a share-link page, shareToken limits the details shown to the ones the student chose.
router.post("/pdf", upload.single("file"), async (req, res) => {
  requireFile(req.file, { pdfOnly: true });
  if (req.body?.shareToken) {
    const link = await shareLinks.resolve(req.body.shareToken);
    return res.json(await verify({
      certIdInput: link.certId, method: "pdf_upload", pdf: req.file.buffer, fields: link.fields, shareLinkId: link.id,
    }));
  }
  res.json(await verify({ certIdInput: req.body?.certId || null, method: "pdf_upload", pdf: req.file.buffer }));
});

module.exports = router;
