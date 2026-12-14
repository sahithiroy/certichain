// Filtered history queries and downloadable CSV reports (requirements 6.12, 6.13).
const { query } = require("../db");
const { badRequest } = require("../errors");
const time = require("./time");
const certs = require("./certificates");
const analytics = require("./analytics");
const config = require("../config");

const tz = () => `(${config.timeZone})`;

const RESULTS = ["valid", "hash_mismatch", "revoked", "superseded", "not_found"];
const METHODS = ["qr", "link", "id", "pdf_upload"];
const STATUSES = ["pending_approval", "rejected", "issuing", "issued", "revoked", "superseded"];
const RISKS = ["low", "medium", "high"];

function oneOf(value, allowed, name) {
  if (value == null || value === "") return null;
  if (!allowed.includes(value)) throw badRequest(`${name} must be one of: ${allowed.join(", ")}`);
  return value;
}

/** Verification history (6.13) with optional filters. */
async function verificationLogs(f = {}, limit = 500) {
  const r = time.range(f);
  const where = [], params = [];
  if (r.start) { where.push("v.created_at >= ? AND v.created_at < ?"); params.push(r.start, r.end); }
  if (oneOf(f.result, RESULTS, "result")) { where.push("v.result = ?"); params.push(f.result); }
  if (oneOf(f.method, METHODS, "method")) { where.push("v.method = ?"); params.push(f.method); }
  if (f.certId) { where.push("v.cert_id LIKE ?"); params.push(`%${String(f.certId).trim()}%`); }
  if (f.course) { where.push("c.course = ?"); params.push(f.course); }
  return query(
    `SELECT v.id, v.cert_id, v.method, v.result, v.pdf_checked, v.share_link_id IS NOT NULL AS via_share_link,
            v.created_at, c.id AS certificate_id, c.course
     FROM verification_logs v LEFT JOIN certificates c ON c.id = v.certificate_id
     ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY v.id DESC LIMIT ?`,
    [...params, limit]);
}

/** Audit log (6.13) with optional filters. `action` matches a prefix such as "certificate." */
async function auditLogs(f = {}, limit = 500) {
  const r = time.range(f);
  const where = [], params = [];
  if (r.start) { where.push("a.created_at >= ? AND a.created_at < ?"); params.push(r.start, r.end); }
  if (f.action) { where.push("a.action LIKE ?"); params.push(`${String(f.action).replace(/[\\%_]/g, (m) => "\\" + m)}%`); } // literal prefix
  if (f.userId) { where.push("a.user_id = ?"); params.push(Number(f.userId)); }
  return query(
    `SELECT a.id, a.action, a.entity_type, a.entity_id, a.details, a.created_at, u.name AS user_name, u.role AS user_role, u.email AS user_email
     FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id
     ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY a.id DESC LIMIT ?`,
    [...params, limit]);
}

/** Certificate search for admins: status, course, risk, submitted between dates, free text. */
function certificateFilters(q = {}) {
  return {
    status: oneOf(q.status, STATUSES, "status"),
    risk: oneOf(q.risk, RISKS, "risk"),
    course: q.course || null,
    search: q.search || null,
    from: q.from || null,
    to: q.to || null,
    days: q.days || null,
  };
}

// ---------- CSV ----------

// Cells starting with = + - @ (or tab / CR) are prefixed with ' so spreadsheet apps do not run them as formulas.
function cell(v) {
  if (v == null) return "";
  let s = v instanceof Date ? time.localDateTime(v) : typeof v === "object" ? JSON.stringify(v) : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) || s !== s.trim() ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(columns, rows) {
  const lines = [columns.map(([h]) => cell(h)).join(",")];
  for (const row of rows) lines.push(columns.map(([, get]) => cell(get(row))).join(","));
  return "﻿" + lines.join("\r\n") + "\r\n"; // BOM so Excel reads UTF-8 names correctly
}

const RESULT_LABEL = { valid: "Valid", hash_mismatch: "Hash mismatch", revoked: "Revoked", superseded: "Superseded", not_found: "Not found" };
const METHOD_LABEL = { qr: "QR", link: "Link", id: "Certificate ID", pdf_upload: "PDF upload" };

const REPORTS = {
  async daily(q) {
    const s = await analytics.summary(q);
    return toCsv([
      ["Date", (d) => d.date], ["Submitted", (d) => d.submitted], ["Issued", (d) => d.issued],
      ["Reissued (corrections)", (d) => d.reissued], ["Revoked", (d) => d.revoked], ["Rejected", (d) => d.rejected],
      ["Verifications", (d) => d.verifications], ["Valid", (d) => d.valid], ["Hash mismatch", (d) => d.mismatched],
      ["Not found", (d) => d.notFound],
    ], s.daily);
  },
  async courses(q) {
    const s = await analytics.summary(q);
    return toCsv([
      ["Course", (c) => c.course], ["Submitted", (c) => c.submitted], ["Issued", (c) => c.issued],
      ["Reissued (corrections)", (c) => c.reissued], ["Revoked", (c) => c.revoked], ["Rejected", (c) => c.rejected],
      ["Pending approval (now)", (c) => c.pending], ["Verifications", (c) => c.verifications], ["Hash mismatch", (c) => c.mismatched],
    ], s.courses);
  },
  async certificates(q) {
    const rows = await certs.list({ ...certificateFilters(q), limit: 20000, maxLimit: 20000 });
    return toCsv([
      ["Submission #", (c) => c.id], ["Certificate ID", (c) => c.cert_id], ["Status", (c) => c.status],
      ["Student ID", (c) => c.student_id], ["Student name", (c) => c.student_name], ["Course", (c) => c.course],
      ["Academic year", (c) => c.academic_year], ["Result", (c) => c.result], ["AI risk", (c) => c.risk_level],
      ["Batch", (c) => c.batch_id], ["Submitted by", (c) => c.submitted_by_name], [`Submitted at ${tz()}`, (c) => c.submitted_at],
      ["Decided by", (c) => c.decided_by_name], [`Decided at ${tz()}`, (c) => c.decided_at], ["Issue date", (c) => c.issue_date],
      ["Rejection reason", (c) => c.rejection_reason], ["Revoke reason", (c) => c.revoke_reason],
      ["Correction reason", (c) => c.correction_reason],
    ], rows);
  },
  async verifications(q) {
    const rows = await verificationLogs(q, 100000);
    return toCsv([
      [`Time ${tz()}`, (v) => v.created_at], ["Certificate ID", (v) => v.cert_id], ["Course", (v) => v.course],
      ["Method", (v) => METHOD_LABEL[v.method]], ["Via share link", (v) => (v.via_share_link ? "yes" : "no")],
      ["PDF compared", (v) => (v.pdf_checked ? "yes" : "no")], ["Result", (v) => RESULT_LABEL[v.result]],
    ], rows);
  },
  async audit(q) {
    const rows = await auditLogs(q, 100000);
    return toCsv([
      [`Time ${tz()}`, (a) => a.created_at], ["User", (a) => a.user_name], ["Role", (a) => a.user_role], ["Email", (a) => a.user_email],
      ["Action", (a) => a.action], ["Record type", (a) => a.entity_type], ["Record", (a) => a.entity_id], ["Details", (a) => a.details],
    ], rows);
  },
};

async function csvReport(kind, q) {
  if (!REPORTS[kind]) throw badRequest(`Unknown report. Available: ${Object.keys(REPORTS).join(", ")}`);
  return REPORTS[kind](q);
}

module.exports = { verificationLogs, auditLogs, certificateFilters, csvReport, REPORT_KINDS: Object.keys(REPORTS), cell };
