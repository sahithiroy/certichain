// Public verification (section 5 / requirement 6.6). No login. Never returns private data.
const crypto = require("crypto");
const config = require("../config");
const { query, one } = require("../db");
const chain = require("./chain");
const { normaliseCertId, isCertId } = require("./certId");
const { sha256Hex, metadataHash } = require("./hashing");

const MESSAGES = {
  valid: "This certificate exists in the institution's records and is active.",
  valid_pdf: "This certificate is active and the uploaded PDF exactly matches the registered original file.",
  hash_mismatch:
    "The uploaded PDF is different from the registered original file. This does not by itself prove fraud: " +
    "re-saving, compressing or printing-to-PDF a genuine file also changes it. Compare the official details " +
    "shown here, or ask the student for the original file or a share link.",
  revoked: "The institution has cancelled (revoked) this certificate.",
  superseded: "This certificate has been replaced by a newer certificate.",
  not_found: "No certificate with this ID exists in the institution's records.",
};

const PUBLIC_FIELD_MAP = {
  studentName: (c) => c.student_name,
  studentId: (c) => c.student_id,
  course: (c) => c.course,
  academicYear: (c) => c.academic_year,
  result: (c) => c.result,
  institution: (c) => c.institution,
  issueDate: (c) => c.issue_date,
};

function officialDetails(c, fields) {
  return Object.fromEntries(fields.filter((f) => PUBLIC_FIELD_MAP[f]).map((f) => [f, PUBLIC_FIELD_MAP[f](c)]));
}

/**
 * Records the check (requirement 6.13) and returns a random report token: whoever ran the check
 * can download a verification report for it (6.14). Only the token's SHA-256 is stored.
 */
async function logVerification({ certIdInput, certificateId, method, result, shareLinkId, pdfChecked }) {
  const reportToken = crypto.randomBytes(18).toString("base64url");
  await query(
    `INSERT INTO verification_logs (cert_id, certificate_id, share_link_id, method, result, pdf_checked, report_token_hash)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [String(certIdInput || "").slice(0, 64), certificateId, shareLinkId || null, method, result, pdfChecked ? 1 : 0,
      sha256Hex(Buffer.from(reportToken))]);
  return reportToken;
}

/**
 * @param certIdInput  ID typed / from QR / from link; optional when a PDF is given
 * @param method       'qr' | 'link' | 'id' | 'pdf_upload'
 * @param pdf          Buffer of an uploaded PDF, or null
 * @param fields       which official details may be shown (defaults to config.publicFields;
 *                     a share link passes the fields its student chose)
 * @param shareLinkId  set when the check came through a student's share link
 */
async function verify({ certIdInput, method, pdf = null, fields = config.publicFields, shareLinkId = null }) {
  const checkedAt = new Date();
  const uploadedHash = pdf ? sha256Hex(pdf) : null;
  let certId = certIdInput ? normaliseCertId(certIdInput) : null;

  let row = null;
  const ISSUED = "status IN ('issued','revoked','superseded')";
  if (certId && isCertId(certId)) {
    row = await one(`SELECT * FROM certificates WHERE cert_id = ? AND ${ISSUED}`, [certId]);
  } else if (!certId && uploadedHash) {
    // PDF uploaded without an ID: find the certificate whose registered file has this exact hash
    row = await one(`SELECT * FROM certificates WHERE pdf_hash = ? AND ${ISSUED}`, [uploadedHash]);
    certId = row?.cert_id || null;
  }

  const onChain = row ? await chain.get(row.cert_id) : { status: "none" };
  const base = { certId: certId || null, checkedAt, method };

  if (!row || onChain.status === "none") {
    const reportToken = await logVerification({
      certIdInput: certIdInput || "(pdf upload)", certificateId: null, method, result: "not_found", shareLinkId, pdfChecked: !!pdf,
    });
    return {
      ...base, result: "not_found", message: MESSAGES.not_found, reportToken,
      pdfCheck: pdf ? { performed: true, matches: false, uploadedHash } : { performed: false },
    };
  }

  // Off-chain record must match the fingerprint recorded on chain; otherwise do not show its details.
  const recordIntact = row.pdf_hash === onChain.pdfHash && metadataHash(row) === onChain.metadataHash;
  const pdfMatches = pdf ? uploadedHash === onChain.pdfHash : null;

  let result;
  if (onChain.status === "revoked") result = "revoked";
  else if (onChain.status === "superseded") result = "superseded";
  else if (pdf && !pdfMatches) result = "hash_mismatch";
  else result = "valid";

  const reportToken = await logVerification({
    certIdInput: row.cert_id, certificateId: row.id, method, result, shareLinkId, pdfChecked: !!pdf,
  });

  return {
    ...base,
    certId: row.cert_id,
    result,
    message: result === "valid" && pdf ? MESSAGES.valid_pdf : MESSAGES[result],
    status: onChain.status,
    officialDetails: recordIntact ? officialDetails(row, fields) : null,
    recordIntegrity: recordIntact ? "ok" : "mismatch",
    warnings: recordIntact ? [] : [
      "The institution's stored record does not match its blockchain fingerprint. Contact the institution before relying on this certificate.",
    ],
    blockchain: {
      recorded: true,
      issuer: onChain.issuer,
      issuedAt: onChain.issuedAt,
      statusChangedAt: onChain.statusChangedAt,
      registeredPdfHash: onChain.pdfHash,
    },
    replacedBy: onChain.replacedBy, // the revoke reason is internal and is not shown publicly
    pdfCheck: pdf ? { performed: true, matches: pdfMatches, uploadedHash } : { performed: false },
    verifyUrl: `${config.publicVerifyUrl}/${row.cert_id}`,
    reportToken,
  };
}

/** Looks up the logged check behind a report token, with what the report needs to show. */
async function findReport(token) {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{20,40}$/.test(token)) return null;
  return one(
    `SELECT v.id, v.cert_id, v.method, v.result, v.pdf_checked, v.created_at, c.cert_id AS official_cert_id,
            c.status AS current_status, c.replaced_by_id, n.cert_id AS replaced_by
     FROM verification_logs v
     LEFT JOIN certificates c ON c.id = v.certificate_id
     LEFT JOIN certificates n ON n.id = c.replaced_by_id
     WHERE v.report_token_hash = ?`,
    [sha256Hex(Buffer.from(token))]);
}

const FIELDS = Object.keys(PUBLIC_FIELD_MAP);

module.exports = { verify, findReport, MESSAGES, FIELDS };
