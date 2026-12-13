// Builds the FINAL certificate PDF with its QR code already embedded (requirement 6.2).
// The caller hashes the bytes returned here; nothing may change the PDF after that.
const { PDFDocument, StandardFonts, rgb } = require("pdf-lib");
const QRCode = require("qrcode");
const { badRequest } = require("../errors");

const A4 = [595.28, 841.89];

/** Checks at submission time that a PDF can be processed later (not encrypted, not corrupt). */
async function assertProcessablePdf(buffer) {
  try {
    const doc = await PDFDocument.load(buffer);
    if (doc.getPageCount() < 1) throw new Error("no pages");
  } catch (err) {
    throw badRequest(
      /encrypt/i.test(err.message)
        ? "This PDF is password-protected or encrypted. Please upload an unprotected PDF."
        : "This PDF could not be read. Please upload a valid PDF file."
    );
  }
}

/** Puts an uploaded PNG/JPG scan onto a single page sized to the image (A4 portrait or landscape). */
async function imageToPdf(buffer, mime) {
  const doc = await PDFDocument.create();
  const img = mime === "image/png" ? await doc.embedPng(buffer) : await doc.embedJpg(buffer);
  const [w, h] = img.width >= img.height ? [A4[1], A4[0]] : A4;
  const page = doc.addPage([w, h]);
  const scale = Math.min(w / img.width, h / img.height);
  const dw = img.width * scale, dh = img.height * scale;
  page.drawImage(img, { x: (w - dw) / 2, y: (h - dh) / 2, width: dw, height: dh });
  return doc;
}

/**
 * @param {Buffer} source     faculty's uploaded certificate (PDF, PNG or JPG)
 * @param {string} mime       detected type of source
 * @param {string} certId     the newly generated certificate ID
 * @param {string} verifyUrl  public verification URL encoded in the QR
 * @param {Date}   issuedAt   used for the PDF's dates so the file content is fixed
 * @returns {Promise<Buffer>} final PDF bytes
 */
async function buildFinalPdf({ source, mime, certId, verifyUrl, issuedAt, institution }) {
  const doc = mime === "application/pdf" ? await PDFDocument.load(source) : await imageToPdf(source, mime);
  const page = doc.getPage(0);
  const box = page.getMediaBox();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  // QR code (PNG) for the public verification page
  const qrPng = await QRCode.toBuffer(verifyUrl, { errorCorrectionLevel: "M", margin: 1, width: 300 });
  const qr = await doc.embedPng(qrPng);

  const size = Math.max(64, Math.min(96, box.width * 0.14));
  const pad = 6, margin = 14;
  const textW = Math.max(bold.widthOfTextAtSize(certId, 7.5), font.widthOfTextAtSize("Scan to verify", 7));
  const panelW = Math.max(size, textW) + pad * 2;
  const panelH = size + pad * 2 + 22;
  const x = box.x + box.width - panelW - margin; // bottom-right corner
  const y = box.y + margin;

  // White panel so the QR stays scannable over any certificate background
  page.drawRectangle({
    x, y, width: panelW, height: panelH,
    color: rgb(1, 1, 1),
    borderColor: rgb(0.75, 0.78, 0.82),
    borderWidth: 0.6,
  });
  const left = x + pad;
  page.drawImage(qr, { x: left, y: y + 22, width: size, height: size });
  page.drawText("Scan to verify", { x: left, y: y + 13, size: 7, font, color: rgb(0.3, 0.33, 0.38) });
  page.drawText(certId, { x: left, y: y + 4, size: 7.5, font: bold, color: rgb(0.1, 0.15, 0.25) });

  // Document info: lets anyone (and the tests) see the ID and link inside the hashed file
  doc.setTitle(`Certificate ${certId}`);
  doc.setSubject(`Verify at ${verifyUrl}`);
  doc.setKeywords(["certichain", certId, verifyUrl]);
  doc.setAuthor(institution);
  doc.setProducer("CertiChain");
  doc.setCreator("CertiChain");
  doc.setCreationDate(issuedAt);
  doc.setModificationDate(issuedAt);

  return Buffer.from(await doc.save());
}

module.exports = { buildFinalPdf, assertProcessablePdf };
