// Certificate workflow: submit -> (different) admin approves/rejects -> issue -> revoke / reissue.
const config = require("../config");
const { pool, query, one, tx } = require("../db");
const { HttpError, badRequest, forbidden, notFound, conflict } = require("../errors");
const storage = require("./storage");
const chain = require("./chain");
const { buildFinalPdf, assertProcessablePdf } = require("./pdf");
const { randomCertId } = require("./certId");
const { sha256Hex, metadataHash } = require("./hashing");
const { audit, notifyStudent } = require("./audit");

// ---------------- validation ----------------

const FIELD_RULES = {
  studentId: { re: /^[A-Za-z0-9][A-Za-z0-9\-\/]{0,39}$/, msg: "Student ID: letters, digits, - or /, up to 40 characters" },
  studentName: { re: /^[\p{L}][\p{L} .'\-]{1,119}$/u, msg: "Student name: 2-120 letters" },
  course: { re: /^.{2,160}$/, msg: "Course: 2-160 characters" },
  academicYear: { re: /^(19|20)\d{2}([-\/](19|20)?\d{2})?$/, msg: "Academic year: e.g. 2024 or 2023-2024" },
  result: { re: /^.{1,60}$/, msg: "Result: 1-60 characters (e.g. First Class, CGPA 8.4)" },
};

function validateFields(body) {
  const fields = {};
  const errors = {};
  for (const [key, rule] of Object.entries(FIELD_RULES)) {
    const v = String(body?.[key] ?? "").trim().replace(/\s+/g, " ");
    if (!rule.re.test(v)) errors[key] = rule.msg;
    fields[key] = v;
  }
  // Impossible values are refused outright; doubtful ones are left to the advisory AI check
  const years = !errors.academicYear && require("./risk").parseYears(fields.academicYear);
  if (years && years.end < years.start)
    errors.academicYear = `Academic year: the end year (${years.end}) is before the start year (${years.start})`;
  const messages = Object.values(errors);
  if (messages.length === 1) throw badRequest(messages[0], errors);
  if (messages.length) throw badRequest("Please correct the highlighted fields", errors);
  return fields;
}

function requireReason(reason, what) {
  const r = String(reason ?? "").trim();
  if (r.length < 3) throw badRequest(`A reason is required to ${what}`);
  if (r.length > 500) throw badRequest("Reason must be 500 characters or fewer");
  return r;
}

// ---------------- OCR / risk storage ----------------

const ocrService = require("./ocr");
const risk = require("./risk");

async function saveOcr(conn, certificateId, ocr) {
  await conn.query(
    `INSERT INTO ocr_results (certificate_id, extracted_fields, signals, engine, mean_confidence) VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE extracted_fields = VALUES(extracted_fields), signals = VALUES(signals),
       engine = VALUES(engine), mean_confidence = VALUES(mean_confidence), corrected_fields = NULL`,
    [certificateId, JSON.stringify(ocr.fields), JSON.stringify(ocr.signals), ocr.engine, ocr.meanConfidence]
  );
}

async function loadOcr(certificateId) {
  const r = await one("SELECT * FROM ocr_results WHERE certificate_id = ?", [certificateId]);
  return r && { fields: r.extracted_fields, corrected: r.corrected_fields, signals: r.signals, engine: r.engine,
    meanConfidence: r.mean_confidence == null ? null : Number(r.mean_confidence) };
}

/** Fields the faculty changed from what OCR read: { field: { read, entered } } */
function correctionsFrom(ocr, f) {
  const out = {};
  for (const [k, v] of Object.entries(f)) {
    const read = ocr?.fields?.[k];
    if (read?.found && read.value !== v) out[k] = { read: read.value, entered: v };
  }
  return out;
}

async function sourceSha(certificateId) {
  return (await one("SELECT sha256 FROM certificate_files WHERE certificate_id = ? AND kind = 'source'", [certificateId]))?.sha256;
}

/** Runs the advisory AI risk check and stores the result. Never blocks the submission. */
async function assessAndStore(certificateId, f, ocr, replacesId) {
  const result = await risk.assess({ fields: f, ocr, certificateId, sourceSha: await sourceSha(certificateId), replacesId });
  await query("INSERT INTO risk_assessments (certificate_id, risk_level, reasons) VALUES (?, ?, ?)",
    [certificateId, result.level, JSON.stringify(result.reasons)]);
  return result;
}

async function upsertStudent(conn, f) {
  await conn.query(
    `INSERT INTO students (student_id, name) VALUES (?, ?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
    [f.studentId, f.studentName]
  );
  const [[{ id }]] = await conn.query("SELECT LAST_INSERT_ID() AS id");
  return id;
}

const fileRow = (conn, id, storageKey, type, file) => conn.query(
  `INSERT INTO certificate_files (certificate_id, kind, storage_key, mime_type, original_name, size_bytes, sha256, access_policy)
   VALUES (?, 'source', ?, ?, ?, ?, ?, 'submitter,admin')`,
  [id, storageKey, type.mime, String(file.originalname || "").slice(0, 255), file.buffer.length, sha256Hex(file.buffer)]
);

// ---------------- submit ----------------

/**
 * Stores a complete submission in one step (status pending_approval): used for corrections and
 * bulk upload. OCR runs on the file (unless already done) so the risk check can compare.
 * @param file { buffer, originalname } already type-checked; type = { mime }
 */
async function submit({ user, body, file, type, replacesId = null, correctionReason = null, batchId = null, ocr = null }) {
  const f = validateFields(body);
  if (type.mime === "application/pdf") await assertProcessablePdf(file.buffer);
  ocr ||= await ocrService.extract(file.buffer, type.mime);

  const storageKey = await storage.saveEncrypted(file.buffer);
  let id;
  try {
    id = await tx(async (conn) => {
      const studentRef = await upsertStudent(conn, f);
      const [ins] = await conn.query(
        `INSERT INTO certificates
           (student_ref, student_id, student_name, course, academic_year, result, status,
            submitted_by, submitted_at, replaces_id, correction_reason, batch_id)
         VALUES (?, ?, ?, ?, ?, ?, 'pending_approval', ?, UTC_TIMESTAMP(), ?, ?, ?)`,
        [studentRef, f.studentId, f.studentName, f.course, f.academicYear, f.result,
         user.id, replacesId, correctionReason, batchId]
      );
      const newId = ins.insertId;
      await fileRow(conn, newId, storageKey, type, file);
      await saveOcr(conn, newId, ocr);
      const corrected = correctionsFrom(ocr, f);
      if (Object.keys(corrected).length)
        await conn.query("UPDATE ocr_results SET corrected_fields = ? WHERE certificate_id = ?", [JSON.stringify(corrected), newId]);
      await conn.query(
        "INSERT INTO approval_history (certificate_id, action, actor_id, reason) VALUES (?, 'submitted', ?, ?)",
        [newId, user.id, correctionReason]
      );
      await audit(conn, { userId: user.id, action: "certificate.submitted", entityType: "certificate", entityId: newId,
        details: { studentId: f.studentId, replacesId, batchId } });
      return newId;
    });
  } catch (err) {
    await storage.remove(storageKey);
    throw err;
  }
  await assessAndStore(id, f, ocr, replacesId);
  return id;
}

// ---------------- draft -> review OCR -> risk check -> submit (requirements 6.9, 6.10) ----------------

const publicOcr = (ocr) => ocr && { fields: ocr.fields, engine: ocr.engine, meanConfidence: ocr.meanConfidence, signals: ocr.signals };

/** Step 1: faculty uploads a scan; OCR reads it. Nothing is submitted yet. */
async function createDraft({ user, file, type }) {
  if (type.mime === "application/pdf") await assertProcessablePdf(file.buffer);
  const ocr = await ocrService.extract(file.buffer, type.mime);
  const storageKey = await storage.saveEncrypted(file.buffer);
  try {
    const id = await tx(async (conn) => {
      const [ins] = await conn.query(
        `INSERT INTO certificates (student_ref, student_id, student_name, course, academic_year, result, status, submitted_by)
         VALUES (NULL, '', '', '', '', '', 'draft', ?)`, [user.id]);
      await fileRow(conn, ins.insertId, storageKey, type, file);
      await saveOcr(conn, ins.insertId, ocr);
      await audit(conn, { userId: user.id, action: "certificate.draft_created", entityType: "certificate", entityId: ins.insertId,
        details: { engine: ocr.engine, meanConfidence: ocr.meanConfidence } });
      return ins.insertId;
    });
    return { id, ocr: publicOcr(ocr) };
  } catch (err) {
    await storage.remove(storageKey);
    throw err;
  }
}

async function loadOwnDraft(id, user) {
  const c = await one("SELECT * FROM certificates WHERE id = ?", [id]);
  if (!c || c.submitted_by !== user.id) throw notFound("Draft not found");
  if (c.status !== "draft") throw conflict("This certificate has already been submitted");
  return c;
}

/** Step 2 (optional, repeatable): advisory risk check on the corrected details. Not stored. */
async function previewRisk(id, user, body) {
  await loadOwnDraft(id, user);
  const f = validateFields(body);
  return risk.assess({ fields: f, ocr: await loadOcr(id), certificateId: id, sourceSha: await sourceSha(id) });
}

/** Step 3: submit the reviewed details for admin approval, whatever the risk level. */
async function submitDraft(id, user, body) {
  await loadOwnDraft(id, user);
  const f = validateFields(body);
  const ocr = await loadOcr(id);
  await tx(async (conn) => {
    const studentRef = await upsertStudent(conn, f);
    const [u] = await conn.query(
      `UPDATE certificates SET student_ref = ?, student_id = ?, student_name = ?, course = ?, academic_year = ?, result = ?,
         status = 'pending_approval', submitted_at = UTC_TIMESTAMP() WHERE id = ? AND status = 'draft'`,
      [studentRef, f.studentId, f.studentName, f.course, f.academicYear, f.result, id]);
    if (u.affectedRows !== 1) throw conflict("This certificate has already been submitted");
    await conn.query("UPDATE ocr_results SET corrected_fields = ? WHERE certificate_id = ?", [JSON.stringify(correctionsFrom(ocr, f)), id]);
    await conn.query("INSERT INTO approval_history (certificate_id, action, actor_id) VALUES (?, 'submitted', ?)", [id, user.id]);
    await audit(conn, { userId: user.id, action: "certificate.submitted", entityType: "certificate", entityId: id,
      details: { studentId: f.studentId, corrected: Object.keys(correctionsFrom(ocr, f)) } });
  });
  return { id, risk: await assessAndStore(id, f, ocr, null) };
}

async function deleteDraft(id, user) {
  await loadOwnDraft(id, user);
  const src = await one("SELECT storage_key FROM certificate_files WHERE certificate_id = ?", [id]);
  await tx(async (conn) => {
    await conn.query("DELETE FROM ocr_results WHERE certificate_id = ?", [id]);
    await conn.query("DELETE FROM risk_assessments WHERE certificate_id = ?", [id]);
    await conn.query("DELETE FROM certificate_files WHERE certificate_id = ?", [id]);
    await conn.query("DELETE FROM certificates WHERE id = ? AND status = 'draft'", [id]);
    await audit(conn, { userId: user.id, action: "certificate.draft_deleted", entityType: "certificate", entityId: id });
  });
  if (src) await storage.remove(src.storage_key);
}

// ---------------- approve -> issue ----------------

async function loadForDecision(id) {
  const c = await one("SELECT * FROM certificates WHERE id = ?", [id]);
  if (!c) throw notFound("Certificate submission not found");
  return c;
}

/** Requirement 6.1: the same person must not submit and decide on the same certificate. */
function assertNotSubmitter(c, admin) {
  if (c.submitted_by === admin.id)
    throw forbidden("You submitted this certificate, so a different admin must review it");
}

async function newUniqueCertId() {
  for (let i = 0; i < 5; i++) {
    const id = randomCertId();
    const taken = await one("SELECT 1 FROM certificates WHERE cert_id = ?", [id]);
    if (!taken && (await chain.get(id)).status === "none") return id;
  }
  throw new Error("Could not generate a unique certificate ID");
}

/**
 * Approves and issues a certificate. Order (requirement 6.2 / section 4):
 *   unique ID -> QR link -> final PDF with QR -> SHA-256 of final PDF -> encrypt + store ->
 *   record hash + status on blockchain -> issue to student dashboard.
 */
async function approve(id, admin) {
  const c = await loadForDecision(id);
  assertNotSubmitter(c, admin);
  if (c.status !== "pending_approval") throw conflict(`Only pending certificates can be approved (current status: ${c.status})`);

  let old = null;
  if (c.replaces_id) {
    old = await one("SELECT * FROM certificates WHERE id = ?", [c.replaces_id]);
    if (!old || !["issued", "revoked"].includes(old.status))
      throw conflict("The certificate being corrected is no longer issued or revoked");
  }

  // Claim the row so two admins cannot issue it twice
  const [claim] = await pool.query(
    "UPDATE certificates SET status = 'issuing', decided_by = ? WHERE id = ? AND status = 'pending_approval'",
    [admin.id, id]
  );
  if (claim.affectedRows !== 1) throw conflict("This certificate is already being processed");

  let finalKey = null;
  let txHash = null;
  try {
    // 1. Unique random certificate ID
    const certId = await newUniqueCertId();
    await query("UPDATE certificates SET cert_id = ? WHERE id = ?", [certId, id]);

    // 2. QR link and 3. final PDF with the QR already embedded
    const issuedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
    const issueDate = issuedAt.toLocaleDateString("en-CA", { timeZone: config.timeZone }); // YYYY-MM-DD, local date
    const verifyUrl = `${config.publicVerifyUrl}/${certId}?src=qr`;
    const src = await one("SELECT * FROM certificate_files WHERE certificate_id = ? AND kind = 'source'", [id]);
    const source = await storage.readDecrypted(src.storage_key);
    const finalPdf = await buildFinalPdf({
      source, mime: src.mime_type, certId, verifyUrl, issuedAt, institution: config.institutionName,
    });

    // 4. SHA-256 of the exact final bytes (nothing changes the PDF after this point)
    const pdfHash = sha256Hex(finalPdf);
    const record = { ...c, cert_id: certId, issue_date: issueDate, pdf_hash: pdfHash, institution: config.institutionName };
    const metaHash = metadataHash(record);

    // 5. Encrypt and store
    finalKey = await storage.saveEncrypted(finalPdf);

    // 6. Record on blockchain
    txHash = old ? await chain.reissue(old.cert_id, certId, pdfHash, metaHash) : await chain.issue(certId, pdfHash, metaHash);

    // 7. Issue to the student dashboard
    await tx(async (conn) => {
      await conn.query(
        `UPDATE certificates SET status = 'issued', decided_at = UTC_TIMESTAMP(), pdf_hash = ?, metadata_hash = ?,
           issue_date = ?, issued_at = ?, chain_tx_hash = ?, institution = ? WHERE id = ?`,
        [pdfHash, metaHash, issueDate, issuedAt, txHash, config.institutionName, id]
      );
      await conn.query(
        `INSERT INTO certificate_files (certificate_id, kind, storage_key, mime_type, original_name, size_bytes, sha256, access_policy)
         VALUES (?, 'final', ?, 'application/pdf', ?, ?, ?, 'owner-student,admin')`,
        [id, finalKey, `${certId}.pdf`, finalPdf.length, pdfHash]
      );
      await conn.query("INSERT INTO approval_history (certificate_id, action, actor_id) VALUES (?, 'approved', ?)", [id, admin.id]);
      if (old) {
        await conn.query("UPDATE certificates SET status = 'superseded', replaced_by_id = ? WHERE id = ?", [id, old.id]);
        await conn.query(
          "INSERT INTO approval_history (certificate_id, action, actor_id, reason) VALUES (?, 'superseded', ?, ?)",
          [old.id, admin.id, `Replaced by ${certId}`]
        );
        await notifyStudent(conn, { studentId: c.student_id, type: "reissued", certificateId: id,
          message: `Your certificate ${old.cert_id} was corrected and reissued as ${certId}.` });
      } else {
        await notifyStudent(conn, { studentId: c.student_id, type: "issued", certificateId: id,
          message: `Your certificate for ${c.course} (${certId}) has been issued.` });
      }
      await audit(conn, { userId: admin.id, action: old ? "certificate.reissued" : "certificate.approved",
        entityType: "certificate", entityId: id, details: { certId, txHash, replaces: old?.cert_id || null } });
    });

    return { id, certId, pdfHash, metadataHash: metaHash, txHash, verifyUrl };
  } catch (err) {
    if (txHash) {
      // Recorded on chain but the database update failed: keep 'issuing' so it is not issued twice.
      console.error(`CRITICAL: certificate ${id} recorded on chain (tx ${txHash}) but DB update failed`, err);
      throw new HttpError(500, "Certificate was recorded on blockchain but saving failed. Contact the system administrator.");
    }
    if (finalKey) await storage.remove(finalKey);
    await query("UPDATE certificates SET status = 'pending_approval', cert_id = NULL, decided_by = NULL WHERE id = ?", [id]);
    if (err instanceof HttpError) throw err;
    console.error("Issue failed:", err);
    throw new HttpError(502, `Issuing failed, certificate is still pending: ${err.shortMessage || err.message}`);
  }
}

async function reject(id, admin, reason) {
  const r = requireReason(reason, "reject a certificate");
  const c = await loadForDecision(id);
  assertNotSubmitter(c, admin);
  if (c.status !== "pending_approval") throw conflict(`Only pending certificates can be rejected (current status: ${c.status})`);
  await tx(async (conn) => {
    const [u] = await conn.query(
      `UPDATE certificates SET status = 'rejected', decided_by = ?, decided_at = UTC_TIMESTAMP(), rejection_reason = ?
       WHERE id = ? AND status = 'pending_approval'`,
      [admin.id, r, id]
    );
    if (u.affectedRows !== 1) throw conflict("This certificate is already being processed");
    await conn.query("INSERT INTO approval_history (certificate_id, action, actor_id, reason) VALUES (?, 'rejected', ?, ?)", [id, admin.id, r]);
    await audit(conn, { userId: admin.id, action: "certificate.rejected", entityType: "certificate", entityId: id, details: { reason: r } });
  });
}

// ---------------- revoke / reissue ----------------

async function revoke(id, admin, reason) {
  const r = requireReason(reason, "revoke a certificate");
  const c = await loadForDecision(id);
  if (c.status !== "issued") throw conflict(`Only issued certificates can be revoked (current status: ${c.status})`);
  const txHash = await chain.revoke(c.cert_id);
  await tx(async (conn) => {
    await conn.query(
      "UPDATE certificates SET status = 'revoked', revoked_by = ?, revoked_at = UTC_TIMESTAMP(), revoke_reason = ? WHERE id = ?",
      [admin.id, r, id]
    );
    await conn.query("INSERT INTO approval_history (certificate_id, action, actor_id, reason) VALUES (?, 'revoked', ?, ?)", [id, admin.id, r]);
    await notifyStudent(conn, { studentId: c.student_id, type: "revoked", certificateId: id,
      message: `Your certificate ${c.cert_id} has been revoked. Reason: ${r}` });
    await audit(conn, { userId: admin.id, action: "certificate.revoked", entityType: "certificate", entityId: id,
      details: { certId: c.cert_id, reason: r, txHash } });
  });
  return { txHash };
}

/**
 * Requirement 6.8: corrections are issued as a NEW certificate with a new ID. This creates the
 * corrected submission; a different admin approves it, which supersedes the old one on chain.
 * The faculty's original scan is reused unless a new file is attached.
 */
async function requestReissue(oldId, admin, body, file, type) {
  const reason = requireReason(body?.reason, "correct a certificate");
  const old = await loadForDecision(oldId);
  if (!["issued", "revoked"].includes(old.status))
    throw conflict(`Only issued or revoked certificates can be corrected (current status: ${old.status})`);
  const pending = await one(
    "SELECT id FROM certificates WHERE replaces_id = ? AND status IN ('pending_approval','issuing')", [oldId]);
  if (pending) throw conflict(`A correction for this certificate is already awaiting approval (submission #${pending.id})`);

  const merged = {
    studentId: old.student_id, studentName: old.student_name, course: old.course,
    academicYear: old.academic_year, result: old.result,
    ...Object.fromEntries(Object.keys(FIELD_RULES).filter((k) => body?.[k] != null && body[k] !== "").map((k) => [k, body[k]])),
  };
  if (!file) {
    const src = await one("SELECT * FROM certificate_files WHERE certificate_id = ? AND kind = 'source'", [oldId]);
    file = { buffer: await storage.readDecrypted(src.storage_key), originalname: src.original_name };
    type = { mime: src.mime_type };
  }
  const newId = await submit({ user: admin, body: merged, file, type, replacesId: oldId, correctionReason: reason });
  await query("INSERT INTO approval_history (certificate_id, action, actor_id, reason) VALUES (?, 'reissue_requested', ?, ?)",
    [oldId, admin.id, `${reason} (new submission #${newId})`]);
  return newId;
}

// ---------------- reading ----------------

const LIST_COLUMNS = `c.id, c.cert_id, c.student_id, c.student_name, c.course, c.academic_year, c.result, c.status,
  c.submitted_at, c.decided_at, c.issue_date, c.rejection_reason, c.revoke_reason, c.replaces_id, c.replaced_by_id,
  c.correction_reason, c.batch_id, s.name AS submitted_by_name, d.name AS decided_by_name,
  (SELECT r.risk_level FROM risk_assessments r WHERE r.certificate_id = c.id ORDER BY r.id DESC LIMIT 1) AS risk_level`;

async function list({
  status, submittedBy, studentId, search, course, risk, from, to, days,
  limit = 100, offset = 0, maxLimit = 500, includeDrafts = false,
} = {}) {
  const where = includeDrafts ? [] : ["c.status <> 'draft'"];
  const params = [];
  if (status) { where.push("c.status = ?"); params.push(status); }
  if (course) { where.push("c.course = ?"); params.push(course); }
  if (risk) {
    where.push("(SELECT r.risk_level FROM risk_assessments r WHERE r.certificate_id = c.id ORDER BY r.id DESC LIMIT 1) = ?");
    params.push(risk);
  }
  if (from || to || days) { // submitted between these local dates, or in the last N days
    const r = require("./time").range({ from, to, days });
    where.push("c.submitted_at >= ? AND c.submitted_at < ?");
    params.push(r.start, r.end);
  }
  if (submittedBy) { where.push("c.submitted_by = ?"); params.push(submittedBy); }
  if (studentId) { where.push("c.student_id = ?"); params.push(studentId); }
  if (search) {
    where.push("(c.cert_id LIKE ? OR c.student_id LIKE ? OR c.student_name LIKE ? OR c.course LIKE ?)");
    params.push(...Array(4).fill(`%${search}%`));
  }
  return query(
    `SELECT ${LIST_COLUMNS} FROM certificates c
     JOIN users s ON s.id = c.submitted_by LEFT JOIN users d ON d.id = c.decided_by
     ${where.length ? "WHERE " + where.join(" AND ") : ""}
     ORDER BY c.id DESC LIMIT ? OFFSET ?`,
    [...params, Math.min(Number(limit) || 100, maxLimit), Number(offset) || 0]
  );
}

async function details(id) {
  const c = await one(
    `SELECT c.*, s.name AS submitted_by_name, d.name AS decided_by_name FROM certificates c
     JOIN users s ON s.id = c.submitted_by LEFT JOIN users d ON d.id = c.decided_by WHERE c.id = ?`, [id]);
  if (!c) throw notFound("Certificate not found");
  const [history, files, replaces, replacedBy, ocr, riskRow] = await Promise.all([
    query(`SELECT h.action, h.reason, h.created_at, u.name AS actor_name, u.role AS actor_role
           FROM approval_history h JOIN users u ON u.id = h.actor_id WHERE h.certificate_id = ? ORDER BY h.id`, [id]),
    query("SELECT kind, mime_type, original_name, size_bytes, sha256, encryption, created_at FROM certificate_files WHERE certificate_id = ?", [id]),
    c.replaces_id ? one("SELECT id, cert_id, status FROM certificates WHERE id = ?", [c.replaces_id]) : null,
    c.replaced_by_id ? one("SELECT id, cert_id, status FROM certificates WHERE id = ?", [c.replaced_by_id]) : null,
    loadOcr(id),
    one("SELECT risk_level, reasons, created_at FROM risk_assessments WHERE certificate_id = ? ORDER BY id DESC LIMIT 1", [id]),
  ]);
  const riskResult = riskRow && { level: riskRow.risk_level, reasons: riskRow.reasons, checkedAt: riskRow.created_at, advisory: true };
  return { ...c, history, files, replaces, replacedBy, ocr, risk: riskResult };
}

/** Decrypts a stored file. For the final PDF, re-checks its hash before releasing it. */
async function readFile(id, kind) {
  const f = await one("SELECT * FROM certificate_files WHERE certificate_id = ? AND kind = ?", [id, kind]);
  if (!f) throw notFound("File not found");
  const buf = await storage.readDecrypted(f.storage_key);
  if (sha256Hex(buf) !== f.sha256) throw new HttpError(500, "Stored file failed its integrity check");
  return { buffer: buf, mime: f.mime_type, name: f.original_name };
}

module.exports = {
  submit, createDraft, previewRisk, submitDraft, deleteDraft,
  approve, reject, revoke, requestReissue, list, details, readFile, validateFields,
};
