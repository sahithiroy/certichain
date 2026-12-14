// Student share links (requirement 6.5): the student chooses which details are visible, sets an
// expiry and can cancel the link. Tokens are random (192 bits); only their SHA-256 is used for
// lookup, plus an encrypted copy so the student can copy the link again later.
const crypto = require("crypto");
const config = require("../config");
const { query, one } = require("../db");
const { badRequest, notFound, HttpError } = require("../errors");
const { sha256Hex } = require("./hashing");
const { encrypt, decrypt } = require("./storage");
const { FIELDS } = require("./verification");
const { audit } = require("./audit");

const EXPIRY_DAYS = [1, 7, 30, 90, 180, 365];
const MAX_ACTIVE_PER_CERT = 20;

const hashToken = (t) => sha256Hex(Buffer.from(t));
const urlFor = (token) => `${config.publicShareUrl}/${token}`;

function state(link, now = new Date()) {
  if (link.cancelled_at) return "cancelled";
  if (link.expires_at && new Date(link.expires_at) <= now) return "expired";
  return "active";
}

function parseFields(fields) {
  const v = typeof fields === "string" ? JSON.parse(fields) : fields;
  return Array.isArray(v) ? v : [];
}

async function create(user, certId, { fields, expiresInDays } = {}) {
  const cert = await one(
    "SELECT id, cert_id, status FROM certificates WHERE cert_id = ? AND student_id = ? AND status IN ('issued','revoked','superseded')",
    [String(certId || ""), user.student_id]);
  if (!cert) throw notFound("Certificate not found"); // also for other students' certificates
  if (cert.status !== "issued") throw badRequest("Only active certificates can be shared. This certificate was " + cert.status + ".");

  if (!Array.isArray(fields)) throw badRequest("Choose which details the link shows", { fields: "Required" });
  const unknown = fields.filter((f) => !FIELDS.includes(f));
  if (unknown.length) throw badRequest(`Unknown detail: ${unknown.join(", ")}`, { fields: "Unknown detail" });
  const visible = FIELDS.filter((f) => fields.includes(f)); // fixed order, no duplicates

  const days = Number(expiresInDays);
  if (!EXPIRY_DAYS.includes(days)) {
    throw badRequest(`Choose an expiry of ${EXPIRY_DAYS.join(", ")} days`, { expiresInDays: "Choose an expiry" });
  }

  const { n } = await one(
    `SELECT COUNT(*) AS n FROM share_links
     WHERE certificate_id = ? AND cancelled_at IS NULL AND (expires_at IS NULL OR expires_at > UTC_TIMESTAMP())`, [cert.id]);
  if (n >= MAX_ACTIVE_PER_CERT) throw badRequest(`A certificate can have at most ${MAX_ACTIVE_PER_CERT} active links. Cancel one first.`);

  const token = crypto.randomBytes(24).toString("base64url");
  const expiresAt = new Date(Date.now() + days * 86400000);
  const res = await query(
    `INSERT INTO share_links (token_hash, token_enc, certificate_id, created_by, visible_fields, expires_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [hashToken(token), encrypt(Buffer.from(token)), cert.id, user.id, JSON.stringify(visible), expiresAt]);
  await audit(null, {
    userId: user.id, action: "share_link.created", entityType: "certificate", entityId: cert.id,
    details: { link: res.insertId, fields: visible.join(","), expiresInDays: days },
  });
  return { id: res.insertId, certId: cert.cert_id, url: urlFor(token), fields: visible, expiresAt, viewCount: 0, state: "active" };
}

async function listForStudent(user) {
  const rows = await query(
    `SELECT l.id, l.token_enc, l.visible_fields, l.expires_at, l.view_count, l.cancelled_at, l.created_at,
            c.cert_id, c.course,
            (SELECT MAX(v.created_at) FROM verification_logs v WHERE v.share_link_id = l.id) AS last_viewed_at
     FROM share_links l JOIN certificates c ON c.id = l.certificate_id
     WHERE c.student_id = ? ORDER BY l.id DESC`, [user.student_id]);
  return rows.map((l) => {
    const s = state(l);
    return {
      id: l.id, certId: l.cert_id, course: l.course, fields: parseFields(l.visible_fields),
      expiresAt: l.expires_at, createdAt: l.created_at, cancelledAt: l.cancelled_at,
      viewCount: l.view_count, lastViewedAt: l.last_viewed_at, state: s,
      // the link itself is only handed out while it works
      url: s === "active" && l.token_enc ? urlFor(decrypt(l.token_enc).toString()) : null,
    };
  });
}

async function cancel(user, id) {
  const link = await one(
    `SELECT l.id, l.certificate_id, l.cancelled_at FROM share_links l JOIN certificates c ON c.id = l.certificate_id
     WHERE l.id = ? AND c.student_id = ?`, [Number(id), user.student_id]);
  if (!link) throw notFound("Share link not found");
  if (!link.cancelled_at) {
    await query("UPDATE share_links SET cancelled_at = UTC_TIMESTAMP() WHERE id = ? AND cancelled_at IS NULL", [link.id]);
    await audit(null, { userId: user.id, action: "share_link.cancelled", entityType: "certificate", entityId: link.certificate_id, details: { link: link.id } });
  }
  return { ok: true };
}

/**
 * Finds the certificate behind a public share token. Throws 404 for an unknown token and 410 for
 * a cancelled or expired one. With countView, also adds one to the link's view count.
 */
async function resolve(token, { countView = false } = {}) {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{20,64}$/.test(token)) throw notFound("This share link does not exist.");
  const link = await one(
    `SELECT l.id, l.visible_fields, l.expires_at, l.cancelled_at, c.cert_id
     FROM share_links l JOIN certificates c ON c.id = l.certificate_id WHERE l.token_hash = ?`, [hashToken(token)]);
  if (!link) throw notFound("This share link does not exist.");
  const s = state(link);
  if (s === "cancelled") throw new HttpError(410, "This share link was cancelled by the student.", { state: s });
  if (s === "expired") throw new HttpError(410, "This share link has expired.", { state: s });
  if (countView) {
    const r = await query(
      `UPDATE share_links SET view_count = view_count + 1
       WHERE id = ? AND cancelled_at IS NULL AND (expires_at IS NULL OR expires_at > UTC_TIMESTAMP())`, [link.id]);
    if (!r.affectedRows) throw new HttpError(410, "This share link is no longer available.", { state: "expired" });
  }
  return { id: link.id, certId: link.cert_id, fields: parseFields(link.visible_fields), expiresAt: link.expires_at };
}

module.exports = { create, listForStudent, cancel, resolve, EXPIRY_DAYS };
