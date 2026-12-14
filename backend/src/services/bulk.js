// Bulk certificate upload (requirement 6.11).
// A batch = many certificate files + an optional CSV with their details. Each file becomes an item that
// is processed separately (OCR -> details from CSV or OCR -> risk check -> pending submission). Failed
// items keep their error and file so they can be retried. Every certificate still needs its own approval.
const fs = require("fs/promises");
const path = require("path");
const { parse } = require("csv-parse/sync");
const config = require("../config");
const { query, one, tx } = require("../db");
const { badRequest, notFound, conflict, HttpError } = require("../errors");
const storage = require("./storage");
const certs = require("./certificates");
const ocrService = require("./ocr");
const { detectType } = require("./files");
const { audit } = require("./audit");

const FIELD_KEYS = ["studentId", "studentName", "course", "academicYear", "result"];
const HEADER_ALIASES = {
  file: ["file", "filename", "file name", "file_name", "certificate file"],
  studentId: ["studentid", "student id", "student_id", "roll no", "roll number", "register no", "reg no"],
  studentName: ["studentname", "student name", "student_name", "name"],
  course: ["course", "programme", "program", "degree"],
  academicYear: ["academicyear", "academic year", "academic_year", "year", "batch"],
  result: ["result", "grade", "class", "cgpa"],
};
const OCR_FILL_MIN_CONFIDENCE = 0.5;

const baseName = (n) => path.basename(String(n || "")).trim().toLowerCase();

/** Parses the CSV manifest into rows of { file, fields } with friendly header names. */
function parseManifest(buffer) {
  let records;
  try {
    records = parse(buffer, { columns: true, skip_empty_lines: true, trim: true, bom: true, relax_column_count: true });
  } catch (err) {
    throw badRequest(`The CSV file could not be read: ${err.message}`);
  }
  if (!records.length) return [];
  const headers = Object.keys(records[0]);
  const map = {};
  for (const [key, aliases] of Object.entries(HEADER_ALIASES)) {
    const h = headers.find((x) => aliases.includes(x.toLowerCase().replace(/\s+/g, " ")));
    if (h) map[key] = h;
  }
  if (!map.file) throw badRequest('The CSV needs a "file" column naming each certificate file');
  return records.map((r) => ({
    file: r[map.file],
    fields: Object.fromEntries(FIELD_KEYS.map((k) => [k, map[k] ? String(r[map[k]] ?? "").trim() : ""])),
  }));
}

/**
 * Creates a batch from uploaded files (+ optional manifest) and starts processing it.
 * @param files [{ originalname, buffer }] or [{ originalname, path }] (multer disk storage)
 */
async function createBatch({ user, files, manifest }) {
  if (!files.length) throw badRequest("Please choose the certificate files to upload");
  const rows = manifest ? parseManifest(manifest.buffer || (await fs.readFile(manifest.path))) : [];
  const byName = new Map(files.map((f) => [baseName(f.originalname), f]));
  if (byName.size !== files.length) throw badRequest("Two of the uploaded files have the same name");

  // One item per CSV row, plus one per file the CSV does not mention (details come from OCR)
  const items = rows.map((r) => ({ name: r.file, fields: r.fields, file: byName.get(baseName(r.file)) || null }));
  const mentioned = new Set(rows.map((r) => baseName(r.file)));
  for (const f of files) if (!mentioned.has(baseName(f.originalname))) items.push({ name: f.originalname, fields: {}, file: f });
  if (items.length > config.bulkMaxItems) throw badRequest(`A batch can have at most ${config.bulkMaxItems} certificates`);

  // Validate and store each file now (encrypted) so the request can return straight away
  const prepared = [];
  try {
    for (const it of items) {
      let status = "queued", error = null, key = null, mime = null;
      if (!it.file) { status = "failed"; error = `File "${it.name}" was not uploaded`; }
      else {
        const buffer = it.file.buffer || (await fs.readFile(it.file.path)); // one file in memory at a time
        const type = detectType(buffer);
        if (!type) { status = "failed"; error = "Not a PDF, PNG or JPG file"; }
        else { mime = type.mime; key = await storage.saveEncrypted(buffer); }
      }
      prepared.push({ ...it, status, error, key, mime });
    }
    const batchId = await tx(async (conn) => {
      const [b] = await conn.query("INSERT INTO batches (faculty_id, manifest_name, total) VALUES (?, ?, ?)",
        [user.id, manifest?.originalname || null, prepared.length]);
      let n = 0;
      for (const p of prepared) {
        await conn.query(
          `INSERT INTO batch_items (batch_id, row_no, file_name, fields, storage_key, mime_type, status, error)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [b.insertId, ++n, String(p.name).slice(0, 255), JSON.stringify(p.fields), p.key, p.mime, p.status, p.error]);
      }
      await audit(conn, { userId: user.id, action: "batch.created", entityType: "batch", entityId: b.insertId,
        details: { items: prepared.length, manifest: !!manifest } });
      return b.insertId;
    });
    enqueue(batchId);
    return batchId;
  } catch (err) {
    for (const p of prepared) if (p.key) await storage.remove(p.key);
    throw err;
  }
}

// ---------- processing: one batch at a time, one item at a time (OCR is CPU-heavy) ----------

let chainPromise = Promise.resolve();
const queued = new Set();

function enqueue(batchId) {
  if (queued.has(batchId)) return;
  queued.add(batchId);
  chainPromise = chainPromise
    .then(() => { queued.delete(batchId); return processBatch(batchId); })
    .catch((err) => console.error(`Batch ${batchId} processing error:`, err));
}

/** Resolves when all queued work is done (used by tests). */
const idle = () => chainPromise;

function errorText(err) {
  if (err instanceof HttpError && err.details && typeof err.details === "object")
    return `${err.message}: ${Object.values(err.details).join("; ")}`.slice(0, 500);
  return String(err.message || err).slice(0, 500);
}

async function processItem(batch, item, faculty) {
  await query("UPDATE batch_items SET status = 'processing', attempts = attempts + 1, error = NULL WHERE id = ?", [item.id]);
  try {
    const buffer = await storage.readDecrypted(item.storage_key);
    const type = { mime: item.mime_type };
    const ocr = await ocrService.extract(buffer, type.mime);
    // CSV values win; anything missing is filled from OCR when it was read confidently
    const given = item.fields || {};
    const body = Object.fromEntries(FIELD_KEYS.map((k) => {
      const read = ocr.fields[k];
      return [k, given[k] || (read?.found && read.confidence >= OCR_FILL_MIN_CONFIDENCE ? read.value : "")];
    }));
    const certificateId = await certs.submit({
      user: faculty, body, file: { buffer, originalname: item.file_name }, type, batchId: batch.id, ocr,
    });
    await query("UPDATE batch_items SET status = 'succeeded', certificate_id = ?, fields = ?, storage_key = NULL WHERE id = ?",
      [certificateId, JSON.stringify(body), item.id]);
    await storage.remove(item.storage_key); // the submission keeps its own encrypted copy
  } catch (err) {
    await query("UPDATE batch_items SET status = 'failed', error = ? WHERE id = ?", [errorText(err), item.id]);
  }
}

async function refreshCounts(batchId) {
  await query(
    `UPDATE batches b SET
       processed = (SELECT COUNT(*) FROM batch_items i WHERE i.batch_id = b.id AND i.status IN ('succeeded','failed')),
       failed    = (SELECT COUNT(*) FROM batch_items i WHERE i.batch_id = b.id AND i.status = 'failed'),
       status = CASE
         WHEN EXISTS (SELECT 1 FROM batch_items i WHERE i.batch_id = b.id AND i.status IN ('queued','processing')) THEN 'processing'
         WHEN EXISTS (SELECT 1 FROM batch_items i WHERE i.batch_id = b.id AND i.status = 'failed') THEN 'completed_with_errors'
         ELSE 'completed' END
     WHERE b.id = ?`, [batchId]);
}

async function processBatch(batchId) {
  const batch = await one("SELECT * FROM batches WHERE id = ?", [batchId]);
  if (!batch) return;
  const faculty = await one("SELECT id, role FROM users WHERE id = ?", [batch.faculty_id]);
  await refreshCounts(batchId);
  for (;;) {
    const item = await one("SELECT * FROM batch_items WHERE batch_id = ? AND status = 'queued' ORDER BY row_no LIMIT 1", [batchId]);
    if (!item) break;
    await processItem(batch, item, faculty);
    await refreshCounts(batchId);
  }
}

/** On server start: continue batches interrupted by a restart. */
async function resumeInterrupted() {
  await query("UPDATE batch_items SET status = 'queued' WHERE status = 'processing'");
  const rows = await query("SELECT DISTINCT batch_id FROM batch_items WHERE status = 'queued'");
  rows.forEach((r) => enqueue(r.batch_id));
}

// ---------- reading and retry ----------

async function loadOwnBatch(id, user) {
  const b = await one("SELECT * FROM batches WHERE id = ?", [id]);
  if (!b || b.faculty_id !== user.id) throw notFound("Batch not found");
  return b;
}

async function getBatch(id, user) {
  const batch = await loadOwnBatch(id, user);
  const items = await query(
    `SELECT i.id, i.row_no, i.file_name, i.fields, i.status, i.error, i.attempts, i.certificate_id,
            c.status AS certificate_status, c.cert_id,
            (SELECT r.risk_level FROM risk_assessments r WHERE r.certificate_id = c.id ORDER BY r.id DESC LIMIT 1) AS risk_level
     FROM batch_items i LEFT JOIN certificates c ON c.id = i.certificate_id
     WHERE i.batch_id = ? ORDER BY i.row_no`, [id]);
  return { ...batch, items };
}

const listBatches = (user) =>
  query("SELECT * FROM batches WHERE faculty_id = ? ORDER BY id DESC LIMIT 50", [user.id]);

/** Retries a failed item, optionally with corrected details and/or a replacement file. */
async function retryItem(batchId, itemId, user, body, file) {
  await loadOwnBatch(batchId, user);
  const item = await one("SELECT * FROM batch_items WHERE id = ? AND batch_id = ?", [itemId, batchId]);
  if (!item) throw notFound("Item not found");
  if (item.status !== "failed") throw conflict("Only failed items can be retried");

  const fields = { ...(item.fields || {}) };
  for (const k of FIELD_KEYS) if (body?.[k] != null && String(body[k]).trim() !== "") fields[k] = String(body[k]).trim();

  let key = item.storage_key, mime = item.mime_type;
  if (file) {
    const type = detectType(file.buffer);
    if (!type) throw badRequest("Only PDF, PNG or JPG files are accepted");
    key = await storage.saveEncrypted(file.buffer);
    mime = type.mime;
    if (item.storage_key) await storage.remove(item.storage_key);
  }
  if (!key) throw badRequest("This item has no file. Attach the certificate file to retry.");
  await query("UPDATE batch_items SET status = 'queued', error = NULL, fields = ?, storage_key = ?, mime_type = ?, file_name = ? WHERE id = ?",
    [JSON.stringify(fields), key, mime, file ? String(file.originalname).slice(0, 255) : item.file_name, item.id]);
  await audit(null, { userId: user.id, action: "batch.item_retried", entityType: "batch", entityId: batchId, details: { item: item.row_no } });
  await refreshCounts(batchId);
  enqueue(batchId);
}

module.exports = { createBatch, getBatch, listBatches, retryItem, resumeInterrupted, idle, parseManifest };
