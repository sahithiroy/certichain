// Upload validation (security rule: reject unsupported or unsafe file types).
// The real file type is decided from its leading bytes, never from the name or browser MIME type.
const multer = require("multer");
const config = require("../config");
const { badRequest } = require("../errors");

const SIGNATURES = [
  { mime: "application/pdf", ext: "pdf", test: (b) => b.subarray(0, 5).toString("latin1") === "%PDF-" },
  { mime: "image/png", ext: "png", test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { mime: "image/jpeg", ext: "jpg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
];

function detectType(buffer) {
  return SIGNATURES.find((s) => buffer.length > 8 && s.test(buffer)) || null;
}

/** multer instance that keeps uploads in memory with a size limit. */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxUploadBytes, files: 1 },
});

/** Ensures req.file exists and is an allowed type. pdfOnly limits it to PDF. */
function requireFile(file, { pdfOnly = false } = {}) {
  if (!file) throw badRequest("Please attach a file");
  const type = detectType(file.buffer);
  const allowed = pdfOnly ? ["application/pdf"] : SIGNATURES.map((s) => s.mime);
  if (!type || !allowed.includes(type.mime))
    throw badRequest(pdfOnly ? "Only PDF files are accepted" : "Only PDF, PNG or JPG files are accepted");
  return type;
}

module.exports = { upload, requireFile, detectType };
