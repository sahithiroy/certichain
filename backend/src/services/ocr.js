// OCR (requirement 6.9). Runs entirely on this server: no certificate image leaves it.
//  - PDF with a text layer  -> text read directly with pdf.js (exact, confidence 99)
//  - scanned PDF            -> page 1 rendered with pdf.js, then Tesseract
//  - PNG / JPG scan         -> Tesseract
// Result: text lines with confidence, the five certificate fields, and format signals for the risk check.
const path = require("path");
const config = require("../config");
const { parseFields } = require("./fieldParser");

let pdfjsPromise;
let workerPromise;
const STANDARD_FONTS = path.join(path.dirname(require.resolve("pdfjs-dist/package.json")), "standard_fonts").replace(/\\/g, "/") + "/";

const pdfjs = () => (pdfjsPromise ||= import("pdfjs-dist/legacy/build/pdf.mjs"));

/** One shared Tesseract worker; it handles jobs one at a time. */
function worker() {
  workerPromise ||= (async () => {
    const { createWorker } = await import("tesseract.js");
    return createWorker("eng", 1, { langPath: config.ocr.langPath, gzip: true, cacheMethod: "none" });
  })().catch((err) => { workerPromise = null; throw err; });
  return workerPromise;
}

async function tesseractLines(image) {
  const w = await worker();
  const { data } = await w.recognize(image, {}, { text: true, blocks: true });
  const lines = (data.blocks || [])
    .flatMap((b) => b.paragraphs.flatMap((p) => p.lines))
    .map((l) => ({ text: l.text.replace(/\s+/g, " ").trim(), confidence: Math.round(l.confidence) }))
    .filter((l) => l.text);
  return lines;
}

/** Groups pdf.js text items into lines by their vertical position. */
function textItemsToLines(items) {
  const rows = [];
  for (const it of items) {
    if (!it.str || !it.str.trim()) continue;
    const y = it.transform[5], x = it.transform[4];
    let row = rows.find((r) => Math.abs(r.y - y) < 3);
    if (!row) rows.push((row = { y, parts: [] }));
    row.parts.push({ x, str: it.str });
  }
  return rows
    .sort((a, b) => b.y - a.y)
    .map((r) => ({ text: r.parts.sort((a, b) => a.x - b.x).map((p) => p.str).join(" ").replace(/\s+/g, " ").trim(), confidence: 99 }))
    .filter((l) => l.text);
}

async function openPdf(buffer) {
  const lib = await pdfjs();
  return lib.getDocument({
    data: new Uint8Array(buffer),
    isEvalSupported: false,   // never evaluate code from an uploaded PDF
    disableFontFace: true,
    useSystemFonts: false,
    standardFontDataUrl: STANDARD_FONTS,
    verbosity: 0,
  });
}

/** Renders page 1 of a PDF to RGBA pixels, e.g. to read the printed QR code back. */
async function renderFirstPage(buffer, scale = 2) {
  const task = await openPdf(buffer);
  const doc = await task.promise;
  try {
    const page = await doc.getPage(1);
    const viewport = page.getViewport({ scale });
    const { canvas, context } = doc.canvasFactory.create(viewport.width, viewport.height);
    await page.render({ canvasContext: context, viewport, canvas }).promise;
    const img = context.getImageData(0, 0, canvas.width, canvas.height);
    return { data: img.data, width: canvas.width, height: canvas.height };
  } finally {
    await task.destroy();
  }
}

async function pdfLines(buffer) {
  const task = await openPdf(buffer);
  const doc = await task.promise;
  try {
    const page = await doc.getPage(1);
    const text = textItemsToLines((await page.getTextContent()).items);
    if (text.map((l) => l.text).join("").length >= 20) return { engine: "pdf-text", lines: text, pageCount: doc.numPages };
    // Scanned PDF: render page 1 at 2x and OCR it
    const viewport = page.getViewport({ scale: 2 });
    const { canvas, context } = doc.canvasFactory.create(viewport.width, viewport.height);
    await page.render({ canvasContext: context, viewport, canvas }).promise;
    return { engine: "tesseract", lines: await tesseractLines(canvas.toBuffer("image/png")), pageCount: doc.numPages };
  } finally {
    await task.destroy();
  }
}

function withTimeout(promise, ms) {
  let t;
  return Promise.race([promise, new Promise((_, rej) => { t = setTimeout(() => rej(new Error("OCR timed out")), ms); })])
    .finally(() => clearTimeout(t));
}

const normalise = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * @returns {{engine, lines, meanConfidence, pageCount, fields, signals, error?}}
 * Never throws: an unreadable file gives engine "failed" so the risk check can flag it.
 */
async function extract(buffer, mime) {
  let raw;
  try {
    raw = await withTimeout(
      mime === "application/pdf" ? pdfLines(buffer) : tesseractLines(buffer).then((lines) => ({ engine: "tesseract", lines, pageCount: 1 })),
      config.ocr.timeoutMs
    );
  } catch (err) {
    console.error("OCR failed:", err.message);
    raw = { engine: "failed", lines: [], pageCount: null, error: err.message };
  }
  const { lines } = raw;
  const meanConfidence = lines.length ? Math.round(lines.reduce((a, l) => a + l.confidence, 0) / lines.length) : 0;
  const text = normalise(lines.map((l) => l.text).join(" "));
  const instWords = normalise(config.institutionName).split(" ").filter((w) => w.length > 2 && !["the", "and"].includes(w));
  return {
    ...raw,
    meanConfidence,
    fields: parseFields(lines),
    signals: {
      hasText: text.length > 0,
      institutionNameFound: instWords.length > 0 && instWords.every((w) => text.includes(w)),
      certifyWordingFound: /\bcertif/.test(text),
      pageCount: raw.pageCount,
    },
  };
}

/** Stops the OCR worker (tests, shutdown). */
async function shutdown() {
  if (workerPromise) {
    const w = await workerPromise.catch(() => null);
    workerPromise = null;
    await w?.terminate();
  }
}

module.exports = { extract, shutdown, renderFirstPage };
