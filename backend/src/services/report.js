// Downloadable verification report (requirement 6.14): certificate ID, result, verification time
// and a QR link to check again. It contains no personal student details, so it is safe to forward.
const { PDFDocument, StandardFonts, rgb } = require("pdf-lib");
const QRCode = require("qrcode");
const config = require("../config");
const { MESSAGES } = require("./verification");
const { isCertId } = require("./certId");
const { localDateTime } = require("./time");

const RESULT_LABEL = {
  valid: "VALID", hash_mismatch: "HASH MISMATCH", revoked: "REVOKED", superseded: "SUPERSEDED", not_found: "NOT FOUND",
};
const RESULT_COLOUR = {
  valid: [0.05, 0.5, 0.3], hash_mismatch: [0.75, 0.15, 0.15], revoked: [0.75, 0.45, 0.05],
  superseded: [0.75, 0.45, 0.05], not_found: [0.35, 0.38, 0.42],
};
const METHOD_LABEL = { qr: "QR code scan", link: "Shared link", id: "Certificate ID entered", pdf_upload: "PDF upload (file hash comparison)" };

// The standard PDF fonts only cover Latin-1; replace anything else so the report always renders.
const safe = (t) => String(t ?? "").normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^\x20-\x7E]/g, "?");

function wrap(text, font, size, width) {
  const lines = [];
  let line = "";
  for (const word of safe(text).split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > width && line) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** @param log a row from verification.findReport */
async function buildReport(log) {
  const certId = log.official_cert_id || (isCertId(log.cert_id) ? log.cert_id : null);
  const checkUrl = certId ? `${config.publicVerifyUrl}/${certId}` : config.publicVerifyUrl;
  // The report carries no official details, so drop the web page's advice to compare them
  const message = (log.result === "valid" && log.pdf_checked ? MESSAGES.valid_pdf : MESSAGES[log.result])
    .replace(/ Compare the official details.*$/, "");
  const checkedAt = new Date(log.created_at);

  const doc = await PDFDocument.create();
  doc.setTitle(`Verification report ${certId || ""}`.trim());
  doc.setAuthor(safe(config.institutionName));
  doc.setProducer("CertiChain");
  doc.setCreator("CertiChain");
  doc.setKeywords(["certichain", "verification-report", certId || "not-found"]);

  const page = doc.addPage([595.28, 841.89]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.1, 0.13, 0.2), muted = rgb(0.38, 0.42, 0.48), line = rgb(0.85, 0.87, 0.9);
  const L = 56, W = 595.28 - 2 * L;
  let y = 780;

  page.drawText(safe(config.institutionName), { x: L, y, size: 11, font, color: muted });
  y -= 26;
  page.drawText("Certificate verification report", { x: L, y, size: 22, font: bold, color: ink });
  y -= 30;

  // Result banner
  const colour = rgb(...RESULT_COLOUR[log.result]);
  const msgLines = wrap(message, font, 10, W - 28);
  const bannerH = 44 + msgLines.length * 14;
  page.drawRectangle({ x: L, y: y - bannerH, width: W, height: bannerH, color: rgb(0.97, 0.98, 0.99), borderColor: colour, borderWidth: 1.5 });
  page.drawText(RESULT_LABEL[log.result], { x: L + 14, y: y - 28, size: 18, font: bold, color: colour });
  msgLines.forEach((t, i) => page.drawText(t, { x: L + 14, y: y - 48 - i * 14, size: 10, font, color: ink }));
  y -= bannerH + 28;

  // Details
  const rows = [
    ["Certificate ID", certId || safe(log.cert_id) || "-"],
    ["Result", RESULT_LABEL[log.result]],
    ["Verified at", `${localDateTime(checkedAt)} (${config.timeZone})`],
    ["", `${checkedAt.toISOString().replace("T", " ").slice(0, 19)} UTC`],
    ["Method", METHOD_LABEL[log.method] || log.method],
    ["PDF file check", log.pdf_checked
      ? (log.result === "hash_mismatch" ? "Performed: the uploaded file did NOT match the registered original"
        : log.result === "not_found" ? "Performed: no registered certificate has this file"
          : "Performed: the uploaded file matched the registered original")
      : "Not performed (official record checked only)"],
  ];
  if (log.result === "superseded" && log.replaced_by) rows.push(["Replaced by", log.replaced_by]);
  rows.push(["Report reference", `VR-${String(log.id).padStart(6, "0")}`]);

  rows.forEach(([k, v], i) => {
    const vLines = wrap(v, k === "Certificate ID" ? bold : font, 10.5, W - 150);
    page.drawText(k, { x: L, y, size: 10.5, font: bold, color: muted });
    vLines.forEach((t, i) => page.drawText(t, { x: L + 150, y: y - i * 14, size: 10.5, font: k === "Certificate ID" ? bold : font, color: ink }));
    y -= 14 * vLines.length + 8;
    // no divider before a continuation line (a row without its own label)
    if (rows[i + 1]?.[0] !== "") page.drawLine({ start: { x: L, y: y + 3 }, end: { x: L + W, y: y + 3 }, thickness: 0.5, color: line });
    y -= 6;
  });

  // QR to check again: always shows the certificate's current status
  y -= 14;
  const qrSize = 120;
  const qr = await doc.embedPng(await QRCode.toBuffer(`${checkUrl}${certId ? "?src=qr" : ""}`, { errorCorrectionLevel: "M", margin: 1, width: 360 }));
  page.drawImage(qr, { x: L, y: y - qrSize, width: qrSize, height: qrSize });
  const tx = L + qrSize + 20;
  page.drawText("Check again", { x: tx, y: y - 16, size: 13, font: bold, color: ink });
  const notes = [
    "Scan this QR code, or open the link below, to see the certificate's current status in the institution's records.",
  ];
  let ty = y - 34;
  for (const n of notes) for (const t of wrap(n, font, 10, W - qrSize - 20)) { page.drawText(t, { x: tx, y: ty, size: 10, font, color: ink }); ty -= 14; }
  for (const t of wrap(checkUrl, font, 9, W - qrSize - 20)) { page.drawText(t, { x: tx, y: ty - 4, size: 9, font, color: rgb(0.15, 0.3, 0.75) }); ty -= 12; }
  y -= qrSize + 34;

  const footer = [
    "This report records the result at the time shown above. A certificate's status can change later, for example if the institution revokes it, so check again before relying on an old report.",
    "A hash mismatch means the uploaded file is not byte-for-byte identical to the registered original. It does not by itself prove fraud: re-saving or compressing a genuine PDF also changes it.",
    "For privacy, this report does not include the student's personal details.",
  ];
  for (const f of footer) {
    for (const t of wrap(f, font, 8.5, W)) { page.drawText(t, { x: L, y, size: 8.5, font, color: muted }); y -= 11; }
    y -= 5;
  }

  return Buffer.from(await doc.save());
}

module.exports = { buildReport };
