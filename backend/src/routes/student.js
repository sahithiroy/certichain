const express = require("express");
const { requireAuth, requireRole } = require("../middleware/auth");
const certs = require("../services/certificates");
const { query, one } = require("../db");
const { notFound } = require("../errors");
const { audit } = require("../services/audit");
const config = require("../config");
const shareLinks = require("../services/shareLinks");

const router = express.Router();
router.use(requireAuth, requireRole("student"));

// Only certificates that were approved and issued (incl. their revoked/superseded history)
router.get("/certificates", async (req, res) => {
  const rows = await query(
    `SELECT id, cert_id, course, academic_year, result, status, issue_date, revoke_reason, replaced_by_id, replaces_id
     FROM certificates WHERE student_id = ? AND status IN ('issued','revoked','superseded') ORDER BY issued_at DESC`,
    [req.user.student_id]);
  res.json(rows.map((r) => ({ ...r, verifyUrl: `${config.publicVerifyUrl}/${r.cert_id}` })));
});

router.get("/certificates/:certId/pdf", async (req, res) => {
  const c = await one(
    "SELECT id, cert_id FROM certificates WHERE cert_id = ? AND student_id = ? AND status IN ('issued','revoked','superseded')",
    [req.params.certId, req.user.student_id]);
  if (!c) throw notFound("Certificate not found"); // also for other students' certificates
  const f = await certs.readFile(c.id, "final");
  await audit(null, { userId: req.user.id, action: "certificate.downloaded", entityType: "certificate", entityId: c.id });
  res.type("application/pdf").set("Content-Disposition", `attachment; filename="${c.cert_id}.pdf"`).send(f.buffer);
});

router.get("/notifications", async (req, res) => {
  res.json(await query(
    "SELECT id, type, message, certificate_id, read_at, created_at FROM notifications WHERE student_id = ? ORDER BY id DESC LIMIT 100",
    [req.user.student_id]));
});

router.post("/notifications/:id/read", async (req, res) => {
  await query("UPDATE notifications SET read_at = UTC_TIMESTAMP() WHERE id = ? AND student_id = ? AND read_at IS NULL",
    [Number(req.params.id), req.user.student_id]);
  res.json({ ok: true });
});

// ---------- share links (requirement 6.5) ----------

router.get("/share-links", async (req, res) => res.json(await shareLinks.listForStudent(req.user)));

// body: { fields: ["studentName", "course", ...], expiresInDays: 1 | 7 | 30 | 90 | 180 | 365 }
router.post("/certificates/:certId/share-links", async (req, res) => {
  res.status(201).json(await shareLinks.create(req.user, req.params.certId, req.body || {}));
});

router.post("/share-links/:id/cancel", async (req, res) => res.json(await shareLinks.cancel(req.user, req.params.id)));

module.exports = router;
