const express = require("express");
const fs = require("fs");
const os = require("os");
const path = require("path");
const multer = require("multer");
const config = require("../config");
const { requireAuth, requireRole } = require("../middleware/auth");
const { upload, requireFile } = require("../services/files");
const certs = require("../services/certificates");
const bulk = require("../services/bulk");
const { forbidden, badRequest } = require("../errors");

const router = express.Router();
router.use(requireAuth, requireRole("faculty"));
const id = (req) => Number(req.params.id);

// ---------- single certificate ----------

// One-step submission: details + file (OCR and the risk check still run)
router.post("/certificates", upload.single("file"), async (req, res) => {
  const type = requireFile(req.file);
  const newId = await certs.submit({ user: req.user, body: req.body, file: req.file, type });
  res.status(201).json({ id: newId, status: "pending_approval", message: "Submitted for admin approval" });
});

// Guided submission. Step 1: upload the scan, OCR reads it -> draft with extracted values + confidence
router.post("/certificates/draft", upload.single("file"), async (req, res) => {
  const type = requireFile(req.file);
  res.status(201).json(await certs.createDraft({ user: req.user, file: req.file, type }));
});

// Step 2: advisory AI risk check on the reviewed / corrected details (not stored)
router.post("/certificates/:id/risk-check", async (req, res) => {
  res.json(await certs.previewRisk(id(req), req.user, req.body));
});

// Step 3: submit for admin approval (allowed at any risk level: the AI never decides)
router.post("/certificates/:id/submit", async (req, res) => {
  res.json({ status: "pending_approval", ...(await certs.submitDraft(id(req), req.user, req.body)) });
});

router.delete("/certificates/:id", async (req, res) => {
  await certs.deleteDraft(id(req), req.user);
  res.json({ deleted: true });
});

// Submission tracking: only this faculty member's own submissions (drafts included)
router.get("/certificates", async (req, res) => {
  res.json(await certs.list({ submittedBy: req.user.id, status: req.query.status, search: req.query.search, includeDrafts: true }));
});

router.get("/certificates/:id", async (req, res) => {
  const c = await certs.details(id(req));
  if (c.submitted_by !== req.user.id) throw forbidden();
  res.json(c);
});

// The faculty member's own uploaded scan, to check OCR values against it (not the issued certificate)
router.get("/certificates/:id/source", async (req, res) => {
  const c = await certs.details(id(req));
  if (c.submitted_by !== req.user.id) throw forbidden();
  const f = await certs.readFile(id(req), "source");
  res.type(f.mime).set("Content-Disposition", "inline").send(f.buffer);
});

// ---------- bulk upload ----------

const BULK_TMP = path.join(os.tmpdir(), "certichain-bulk");
fs.mkdirSync(BULK_TMP, { recursive: true });
const bulkUpload = multer({
  dest: BULK_TMP, // to disk, not memory: a batch can be large
  limits: { fileSize: config.maxUploadBytes, files: config.bulkMaxItems + 1 },
}).fields([{ name: "files", maxCount: config.bulkMaxItems }, { name: "manifest", maxCount: 1 }]);

router.post("/batches", bulkUpload, async (req, res) => {
  const temp = [...(req.files?.files || []), ...(req.files?.manifest || [])];
  try {
    const manifest = req.files?.manifest?.[0];
    if (manifest && !/\.csv$/i.test(manifest.originalname)) throw badRequest("The details file must be a .csv file");
    const batchId = await bulk.createBatch({ user: req.user, files: req.files?.files || [], manifest });
    res.status(202).json({ id: batchId, message: "Upload received. Certificates are being processed." });
  } finally {
    for (const f of temp) fs.rm(f.path, { force: true }, () => {});
  }
});

router.get("/batches", async (req, res) => res.json(await bulk.listBatches(req.user)));
router.get("/batches/:id", async (req, res) => res.json(await bulk.getBatch(id(req), req.user)));

router.post("/batches/:id/items/:itemId/retry", upload.single("file"), async (req, res) => {
  await bulk.retryItem(id(req), Number(req.params.itemId), req.user, req.body, req.file || null);
  res.json({ status: "queued" });
});

module.exports = router;
