const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { pool, query, one } = require("../db");
const config = require("../config");
const { signToken, requireAuth } = require("../middleware/auth");
const { HttpError, badRequest, conflict } = require("../errors");
const { audit } = require("../services/audit");

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STUDENT_ID_RE = /^[A-Za-z0-9][A-Za-z0-9\-\/]{0,39}$/;

function checkPassword(pw) {
  if (typeof pw !== "string" || pw.length < 8 || pw.length > 128) throw badRequest("Password must be 8-128 characters");
}

// Self-registration for students and faculty. Accounts start 'pending' until an admin activates
// them, so nobody can claim another student's ID and see their certificates.
router.post("/register", async (req, res) => {
  const { name, email, password, role, studentId } = req.body || {};
  if (!["student", "faculty"].includes(role)) throw badRequest("Role must be student or faculty");
  if (!name || String(name).trim().length < 2) throw badRequest("Please enter your name");
  if (!EMAIL_RE.test(String(email || ""))) throw badRequest("Please enter a valid email");
  checkPassword(password);
  if (role === "student" && !STUDENT_ID_RE.test(String(studentId || ""))) throw badRequest("Please enter your student ID");

  const hash = await bcrypt.hash(password, 10);
  try {
    const r = await query(
      "INSERT INTO users (name, email, password_hash, role, status, student_id) VALUES (?, ?, ?, ?, 'pending', ?)",
      [String(name).trim(), String(email).trim().toLowerCase(), hash, role, role === "student" ? String(studentId).trim() : null]
    );
    await audit(null, { userId: r.insertId, action: "user.registered", entityType: "user", entityId: r.insertId, details: { role } });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") throw conflict("An account with this email or student ID already exists");
    throw err;
  }
  res.status(201).json({ message: "Account created. An administrator must activate it before you can log in." });
});

// ---------- first-run setup ----------
// A new installation has no admin, and admins cannot sign themselves up. While no admin exists the
// website shows a setup page that creates the first one; after that this route is closed for good.
// Further admins and faculty are created by an admin on the Users page.

const hasAdmin = async () => !!(await one("SELECT id FROM users WHERE role = 'admin' LIMIT 1"));

router.get("/setup", async (_req, res) => {
  res.json({ needsSetup: !(await hasAdmin()), codeRequired: !!config.setupCode });
});

router.post("/setup", async (req, res) => {
  const { name, email, password, setupCode } = req.body || {};
  if (config.setupCode) {
    const given = crypto.createHash("sha256").update(String(setupCode || "")).digest();
    const expected = crypto.createHash("sha256").update(config.setupCode).digest();
    if (!crypto.timingSafeEqual(given, expected)) throw new HttpError(403, "The setup code is not correct");
  }
  if (!name || String(name).trim().length < 2) throw badRequest("Please enter your name");
  if (!EMAIL_RE.test(String(email || ""))) throw badRequest("Please enter a valid email");
  checkPassword(password);

  // A named lock makes two simultaneous setup requests create only one admin
  const conn = await pool.getConnection();
  let user;
  try {
    const [[lock]] = await conn.query("SELECT GET_LOCK('certichain_setup', 10) AS got");
    if (!lock.got) throw new HttpError(503, "Setup is busy, please try again");
    try {
      const [[existing]] = await conn.query("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
      if (existing) throw conflict("Setup is already complete. Log in, or ask an administrator to create your account.");
      const clean = { name: String(name).trim(), email: String(email).trim().toLowerCase() };
      const [r] = await conn.query(
        "INSERT INTO users (name, email, password_hash, role, status) VALUES (?, ?, ?, 'admin', 'active')",
        [clean.name, clean.email, await bcrypt.hash(password, 10)]);
      user = { id: r.insertId, name: clean.name, email: clean.email, role: "admin", student_id: null };
    } catch (err) {
      if (err.code === "ER_DUP_ENTRY") throw conflict("An account with this email already exists");
      throw err;
    } finally {
      await conn.query("DO RELEASE_LOCK('certichain_setup')");
    }
  } finally {
    conn.release();
  }
  await audit(null, { userId: user.id, action: "user.setup_admin", entityType: "user", entityId: user.id });
  res.status(201).json({
    token: signToken(user),
    user: { id: user.id, name: user.name, email: user.email, role: user.role, studentId: null },
  });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  const user = await one("SELECT * FROM users WHERE email = ?", [String(email || "").trim().toLowerCase()]);
  const ok = user && (await bcrypt.compare(String(password || ""), user.password_hash));
  if (!ok) throw new HttpError(401, "Invalid email or password");
  if (user.status === "pending") throw new HttpError(403, "Your account is awaiting activation by an administrator");
  if (user.status !== "active") throw new HttpError(403, "Your account is disabled");
  await query("UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?", [user.id]);
  await audit(null, { userId: user.id, action: "user.login", entityType: "user", entityId: user.id });
  res.json({
    token: signToken(user),
    user: { id: user.id, name: user.name, email: user.email, role: user.role, studentId: user.student_id },
  });
});

router.get("/me", requireAuth, (req, res) => {
  const u = req.user;
  res.json({ id: u.id, name: u.name, email: u.email, role: u.role, studentId: u.student_id });
});

router.post("/change-password", requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  const user = await one("SELECT password_hash FROM users WHERE id = ?", [req.user.id]);
  if (!(await bcrypt.compare(String(currentPassword || ""), user.password_hash)))
    throw badRequest("Current password is incorrect");
  checkPassword(newPassword);
  await query("UPDATE users SET password_hash = ? WHERE id = ?", [await bcrypt.hash(newPassword, 10), req.user.id]);
  await audit(null, { userId: req.user.id, action: "user.password_changed", entityType: "user", entityId: req.user.id });
  res.json({ message: "Password changed" });
});

module.exports = router;
