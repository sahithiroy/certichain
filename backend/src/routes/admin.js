const express = require("express");
const bcrypt = require("bcryptjs");
const { requireAuth, requireRole } = require("../middleware/auth");
const { upload, requireFile } = require("../services/files");
const certs = require("../services/certificates");
const { query } = require("../db");
const { badRequest, conflict, notFound } = require("../errors");
const { audit } = require("../services/audit");
const analytics = require("../services/analytics");
const reports = require("../services/reports");
const time = require("../services/time");

const router = express.Router();
router.use(requireAuth, requireRole("admin"));
const id = (req) => Number(req.params.id);

// ---------- certificates ----------

// Search and filters: status, course, risk (latest AI level), from/to (submitted, local dates), search text
router.get("/certificates", async (req, res) => {
  const { limit, offset } = req.query;
  res.json(await certs.list({ ...reports.certificateFilters(req.query), limit, offset }));
});

router.get("/certificates/:id", async (req, res) => {
  const c = await certs.details(id(req));
  if (c.status === "draft") throw notFound("Certificate not found"); // unfinished faculty drafts are private
  res.json(c);
});

// Admin may view the faculty's source upload (for review) and the final PDF ("as authorised")
router.get("/certificates/:id/file/:kind", async (req, res) => {
  if (!["source", "final"].includes(req.params.kind)) throw notFound();
  const f = await certs.readFile(id(req), req.params.kind);
  await audit(null, { userId: req.user.id, action: "file.viewed", entityType: "certificate", entityId: id(req), details: { kind: req.params.kind } });
  res.type(f.mime).set("Content-Disposition", `inline; filename="${f.name || "certificate"}"`).send(f.buffer);
});

router.post("/certificates/:id/approve", async (req, res) => res.json(await certs.approve(id(req), req.user)));

router.post("/certificates/:id/reject", async (req, res) => {
  await certs.reject(id(req), req.user, req.body?.reason);
  res.json({ status: "rejected" });
});

router.post("/certificates/:id/revoke", async (req, res) => {
  res.json({ status: "revoked", ...(await certs.revoke(id(req), req.user, req.body?.reason)) });
});

// Correction: creates a new submission (new ID on approval); a different admin must approve it
router.post("/certificates/:id/reissue", upload.single("file"), async (req, res) => {
  const type = req.file ? requireFile(req.file) : null;
  const newId = await certs.requestReissue(id(req), req.user, req.body, req.file || null, type);
  res.status(201).json({ id: newId, status: "pending_approval", message: "Correction submitted. A different admin must approve it." });
});

// ---------- user management ----------

router.get("/users", async (req, res) => {
  const where = [], params = [];
  if (req.query.status) { where.push("status = ?"); params.push(req.query.status); }
  if (req.query.role) { where.push("role = ?"); params.push(req.query.role); }
  res.json(await query(
    `SELECT id, name, email, role, status, student_id, last_login_at, created_at FROM users
     ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY id DESC`, params));
});

router.post("/users", async (req, res) => {
  const { name, email, password, role, studentId } = req.body || {};
  if (!["student", "faculty", "admin"].includes(role)) throw badRequest("Invalid role");
  if (!name || !email || typeof password !== "string" || password.length < 8) throw badRequest("Name, email and an 8+ character password are required");
  if (role === "student" && !studentId) throw badRequest("Student ID is required for student accounts");
  try {
    const r = await query(
      "INSERT INTO users (name, email, password_hash, role, status, student_id) VALUES (?, ?, ?, ?, 'active', ?)",
      [name.trim(), email.trim().toLowerCase(), await bcrypt.hash(password, 10), role, role === "student" ? studentId.trim() : null]);
    await audit(null, { userId: req.user.id, action: "user.created", entityType: "user", entityId: r.insertId, details: { role } });
    res.status(201).json({ id: r.insertId });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") throw conflict("An account with this email or student ID already exists");
    throw err;
  }
});

router.patch("/users/:id", async (req, res) => {
  const { status } = req.body || {};
  if (!["active", "disabled"].includes(status)) throw badRequest("Status must be active or disabled");
  if (id(req) === req.user.id) throw badRequest("You cannot change your own account status");
  const r = await query("UPDATE users SET status = ? WHERE id = ?", [status, id(req)]);
  if (!r.affectedRows) throw notFound("User not found");
  await audit(null, { userId: req.user.id, action: `user.${status === "active" ? "activated" : "disabled"}`, entityType: "user", entityId: id(req) });
  res.json({ status });
});

// ---------- history (full analytics come in a later phase) ----------

// ---------- history (6.13) ----------

// Filters: from, to (local dates), result, method, certId, course. Latest 500 matches.
router.get("/verification-logs", async (req, res) => res.json(await reports.verificationLogs(req.query, 500)));

// Filters: from, to, action (prefix, e.g. "certificate."), userId. Latest 500 matches.
router.get("/audit-logs", async (req, res) => res.json(await reports.auditLogs(req.query, 500)));

// ---------- dashboard and reports (6.12) ----------

// Course names for filter menus
router.get("/courses", async (_req, res) => {
  res.json((await query("SELECT DISTINCT course FROM certificates WHERE status <> 'draft' ORDER BY course")).map((r) => r.course));
});

// Totals, date-wise and course-wise summaries. from/to: local dates (default last 30 days); course optional.
router.get("/analytics", async (req, res) => {
  const { from, to, days, course } = req.query;
  res.json(await analytics.summary({ from, to, days, course }));
});

// CSV downloads: daily, courses, certificates, verifications, audit. Takes the same filters as the pages.
router.get("/reports/:kind.csv", async (req, res) => {
  const csv = await reports.csvReport(req.params.kind, req.query);
  await audit(null, {
    userId: req.user.id, action: "report.downloaded", entityType: "report", entityId: req.params.kind,
    details: Object.fromEntries(Object.entries(req.query).filter(([, v]) => typeof v === "string" && v).slice(0, 10)),
  });
  res.type("text/csv; charset=utf-8")
    .set("Content-Disposition", `attachment; filename="certichain-${req.params.kind}-${time.today()}.csv"`)
    .set("Cache-Control", "no-store")
    .send(csv);
});

module.exports = router;
