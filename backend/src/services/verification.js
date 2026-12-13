// Public verification (section 5 / requirement 6.6). No login. Never returns private data.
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

async function logVerification(certIdInput, certificateId, method, result) {
  await query("INSERT INTO verification_logs (cert_id, certificate_id, method, result) VALUES (?, ?, ?, ?)",
    [String(certIdInput || "").slice(0, 64), certificateId, method, result]);
}

/**
 * @param certIdInput  ID typed / from QR / from link; optional when a PDF is given
 * @param method       'qr' | 'link' | 'id' | 'pdf_upload'
 * @param pdf          Buffer of an uploaded PDF, or null
 * @param fields       which official details may be shown (defaults to config.publicFields)
 */
async function verify({ certIdInput, method, pdf = null, fields = config.publicFields }) {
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
    await logVerification(certIdInput || "(pdf upload)", null, method, "not_found");
    return {
      ...base, result: "not_found", message: MESSAGES.not_found,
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

  await logVerification(row.cert_id, row.id, method, result);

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
  };
}

module.exports = { verify, MESSAGES };
