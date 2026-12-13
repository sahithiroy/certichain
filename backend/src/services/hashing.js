const crypto = require("crypto");

const sha256Hex = (data) => crypto.createHash("sha256").update(data).digest("hex");
const toBytes32 = (hex) => "0x" + hex;
const fromBytes32 = (b32) => b32.replace(/^0x/, "").toLowerCase();

/**
 * Canonical metadata for the on-chain metadata hash. Keys are fixed and sorted, values are
 * trimmed strings, so the same record always produces the same hash (fixes the base paper's
 * "inconsistent data format" hash-mismatch problem).
 */
function canonicalMetadata(c) {
  const fields = {
    academicYear: c.academic_year,
    certId: c.cert_id,
    course: c.course,
    institution: c.institution,
    issueDate: c.issue_date,
    pdfHash: c.pdf_hash,
    result: c.result,
    studentId: c.student_id,
    studentName: c.student_name,
  };
  const sorted = Object.keys(fields).sort().map((k) => [k, String(fields[k] ?? "").trim()]);
  return JSON.stringify(Object.fromEntries(sorted));
}

const metadataHash = (c) => sha256Hex(Buffer.from(canonicalMetadata(c), "utf8"));

module.exports = { sha256Hex, toBytes32, fromBytes32, canonicalMetadata, metadataHash };
