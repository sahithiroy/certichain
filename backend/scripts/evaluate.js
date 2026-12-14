#!/usr/bin/env node
// Evaluation run (requirements sections 11 and 12): tests the system with genuine, modified, large
// and multiple certificates through the real API, and writes the measured results to
// evaluation/results/ (results.json + RESULTS.md).
//
//   npm run evaluate                  (needs MySQL + `npx hardhat node`; WIPES the test database)
//   npm run evaluate -- --quick       (smaller sample sizes, for a fast check)
//
// Everything runs in this process against a freshly deployed contract and the TEST database
// (certichain_test by default), never the development database.
const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");

const QUICK = process.argv.includes("--quick");
const N = QUICK
  ? { genuineText: 6, scans: 2, modifiedBase: 3, bulk: 10, load: 60, loadConcurrency: 10 }
  : { genuineText: 20, scans: 5, modifiedBase: 10, bulk: 50, load: 300, loadConcurrency: 25 };

// ---- isolated configuration (must be set before any src/ module loads) ----
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "certichain-eval-"));
const HARDHAT_KEY0 = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"; // public test key
const DB_NAME = process.env.EVAL_DB_NAME || "certichain_test";
if (!/_test$|_eval$/.test(DB_NAME)) {
  console.error(`Refusing to run: ${DB_NAME} does not end in _test or _eval, and this run wipes the database.`);
  process.exit(1);
}
Object.assign(process.env, {
  DB_NAME,
  JWT_SECRET: "eval-" + crypto.randomBytes(8).toString("hex"),
  FILE_ENCRYPTION_KEY: crypto.randomBytes(32).toString("hex"),
  STORAGE_DIR: path.join(TMP, "storage"),
  CONTRACT_FILE: path.join(TMP, "CertificateRegistry.json"),
  INSTITUTION_PRIVATE_KEY: process.env.EVAL_PRIVATE_KEY || HARDHAT_KEY0,
  INSTITUTION_NAME: "Evaluation College of Engineering",
  STUDENT_ID_PATTERN: "^[0-9]{2}[A-Z]{2,4}[0-9]{3}$",
  PUBLIC_VERIFY_URL: "http://verify.eval/verify",
  RPC_URL: process.env.RPC_URL || "http://127.0.0.1:8545",
  AUTH_RATE_LIMIT: "100000",
  VERIFY_RATE_LIMIT: "100000",
  MAX_UPLOAD_MB: "10",
});

const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const { ethers } = require("ethers");
const { PDFDocument, StandardFonts, rgb } = require("pdf-lib");
const { createCanvas } = require("@napi-rs/canvas");

const ROOT = path.join(__dirname, "..", "..");
const OUT_DIR = path.join(ROOT, "evaluation", "results");
const sha256 = (b) => crypto.createHash("sha256").update(b).digest("hex");
const ms = (t0) => performance.now() - t0;
/** Renders page 1 of a PDF and reads the printed QR code from its pixels. */
async function readQr(pdf) {
  const { data, width, height } = await require("../src/services/ocr").renderFirstPage(pdf, 2);
  return require("jsqr")(data, width, height)?.data || null;
}
const round = (x, d = 1) => Math.round(x * 10 ** d) / 10 ** d;

let base, db, registry, provider;
const tokens = {};

// ---------- helpers ----------

async function api(method, url, { token, json, form } = {}) {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  let body;
  if (json) { headers["content-type"] = "application/json"; body = JSON.stringify(json); }
  if (form) body = form;
  const res = await fetch(base + url, { method, headers, body });
  const type = res.headers.get("content-type") || "";
  const data = type.includes("json") ? await res.json() : Buffer.from(await res.arrayBuffer());
  return { status: res.status, data };
}

function form(fields, files) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields || {})) f.append(k, v);
  for (const [field, buf, name, mime] of files || []) f.append(field, new Blob([buf], { type: mime }), name);
  return f;
}

function stats(values) {
  const v = [...values].sort((a, b) => a - b);
  if (!v.length) return null;
  const at = (p) => v[Math.min(v.length - 1, Math.ceil((p / 100) * v.length) - 1)];
  return { n: v.length, mean: round(v.reduce((s, x) => s + x, 0) / v.length), p50: round(at(50)), p95: round(at(95)), max: round(v.at(-1)) };
}

const FIRST = ["Asha", "Ravi", "Meena", "Arjun", "Bhavna", "Chetan", "Divya", "Farhan", "Gita", "Harish", "Isha", "Jatin", "Kavya", "Lokesh", "Nisha", "Om", "Priya", "Rahul", "Sana", "Tarun"];
const LAST = ["Rao", "Kumar", "Joshi", "Nair", "Iyer", "Das", "Patel", "Reddy", "Shah", "Menon"];
const COURSES = ["B.Tech Computer Science", "B.Tech Electronics", "B.Tech Mechanical Engineering", "M.Tech Data Science", "MBA Finance"];
const RESULTS = ["First Class (CGPA 8.4)", "First Class with Distinction (CGPA 9.1)", "Second Class (CGPA 6.9)", "First Class (CGPA 7.8)"];

let personNo = 0;
function person() {
  const i = personNo++;
  const branch = ["CS", "EC", "ME", "DS", "MB"][i % 5];
  const year = 20 + (i % 5);
  return {
    studentId: `${year}${branch}${String(100 + i).padStart(3, "0")}`,
    studentName: `${FIRST[i % FIRST.length]} ${LAST[Math.floor(i / FIRST.length) % LAST.length]}`,
    course: COURSES[i % COURSES.length],
    academicYear: `${2000 + year}-${2000 + year + 4}`,
    result: RESULTS[i % RESULTS.length],
  };
}

/** A certificate page in the institution's format (text layer, so OCR reads it directly). */
async function certificatePdf(p, { extraPages = [] } = {}) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([841.89, 595.28]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const line = (t, y, size = 16, f = font) => page.drawText(t, { x: 90, y, size, font: f, color: rgb(0.1, 0.1, 0.2) });
  line("EVALUATION COLLEGE OF ENGINEERING", 500, 22, bold);
  line("This is to certify that", 440);
  line(p.studentName, 410, 24, bold);
  line(`Student ID: ${p.studentId}`, 375);
  line(`has completed the course of ${p.course}`, 345);
  line(`Academic year ${p.academicYear} with ${p.result}`, 315);
  for (const img of extraPages) {
    const png = await doc.embedPng(img);
    const pg = doc.addPage([png.width / 2, png.height / 2]);
    pg.drawImage(png, { x: 0, y: 0, width: png.width / 2, height: png.height / 2 });
  }
  return Buffer.from(await doc.save());
}

/** A scanned certificate as an image (PNG or JPG), read by Tesseract OCR. */
async function certificateScan(p, type) {
  const c = createCanvas(1600, 1130);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fbf8ef";
  ctx.fillRect(0, 0, 1600, 1130);
  ctx.fillStyle = "#1a1a2e";
  const text = (t, y, size, weight = "") => { ctx.font = `${weight} ${size}px sans-serif`; ctx.fillText(t, 140, y); };
  text("EVALUATION COLLEGE OF ENGINEERING", 180, 54, "bold");
  text("This is to certify that", 320, 38);
  text(p.studentName, 400, 56, "bold");
  text(`Student ID: ${p.studentId}`, 480, 38);
  text(`has completed the course of ${p.course}`, 560, 38);
  text(`Academic year ${p.academicYear} with ${p.result}`, 640, 38);
  return type === "png" ? c.encode("png") : c.encode("jpeg", 90);
}

/** Random-noise image: does not compress, so it makes a PDF the size we ask for. */
async function noisePng(px) {
  const c = createCanvas(px, px);
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(px, px);
  crypto.randomFillSync(img.data);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
  ctx.putImageData(img, 0, 0);
  return c.encode("png");
}

// pdf-lib stores an image as its raw RGB pixels (noise does not compress), so the PDF grows by
// about width x height x 3 bytes per page.
async function largePdf(p, targetMb) {
  const target = targetMb * 1024 * 1024 * 0.98;
  const pages = [];
  let size = 0;
  while (target - size > 64 * 64 * 3) {
    const px = Math.min(800, Math.floor(Math.sqrt((target - size) / 3)));
    pages.push(await noisePng(px));
    size += px * px * 3;
  }
  return certificatePdf(p, { extraPages: pages });
}

async function submit(p, file, name, mime) {
  const t0 = performance.now();
  const r = await api("POST", "/api/faculty/certificates", { token: tokens.faculty, form: form(p, [["file", file, name, mime]]) });
  return { r, ms: ms(t0) };
}

async function approve(id, who = "admin1") {
  const t0 = performance.now();
  const r = await api("POST", `/api/admin/certificates/${id}/approve`, { token: tokens[who] });
  return { r, ms: ms(t0) };
}

async function verifyPdf(buf, certId) {
  const t0 = performance.now();
  const fields = certId ? { certId } : {};
  const r = await api("POST", "/api/verify/pdf", { form: form(fields, [["file", buf, "upload.pdf", "application/pdf"]]) });
  return { r, ms: ms(t0) };
}

async function verifyId(certId, src = "qr") {
  const t0 = performance.now();
  const r = await api("GET", `/api/verify/${certId}?src=${src}`);
  return { r, ms: ms(t0) };
}

async function downloadFinal(certId) {
  const r = await api("GET", `/api/student/certificates/${certId}/pdf`, { token: tokens.student });
  return r.data;
}

async function issueOne(p, file, name, mime) {
  const s = await submit(p, file, name, mime);
  if (s.r.status !== 201) throw new Error(`submit failed: ${JSON.stringify(s.r.data)}`);
  const a = await approve(s.r.data.id);
  if (a.r.status !== 200) throw new Error(`approve failed: ${JSON.stringify(a.r.data)}`);
  return { id: s.r.data.id, certId: a.r.data.certId, pdfHash: a.r.data.pdfHash, submitMs: s.ms, approveMs: a.ms };
}

async function poolMap(items, concurrency, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); }
  }));
  return out;
}

// All issued certificates belong to one demo student login so their final PDFs can be downloaded.
async function linkToStudent(studentId) {
  await db.query("UPDATE users SET student_id = ? WHERE email = 'student@eval.edu'", [studentId]);
}

// ---------- setup ----------

async function setup() {
  const cfg = require("../src/config");
  db = await mysql.createConnection({ ...cfg.db, multipleStatements: true });
  const [tables] = await db.query("SELECT table_name AS t FROM information_schema.tables WHERE table_schema = ?", [cfg.db.database]);
  await db.query("SET FOREIGN_KEY_CHECKS = 0");
  for (const { t } of tables) await db.query(`DROP TABLE \`${t}\``);
  await db.query("SET FOREIGN_KEY_CHECKS = 1");
  await require("../src/schema").applySchema(db);

  const artifact = require("../../blockchain/artifacts/contracts/CertificateRegistry.sol/CertificateRegistry.json");
  provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
  const wallet = new ethers.Wallet(process.env.INSTITUTION_PRIVATE_KEY, provider);
  registry = await new ethers.ContractFactory(artifact.abi, artifact.bytecode, wallet).deploy("Evaluation College of Engineering");
  await registry.waitForDeployment();
  fs.writeFileSync(process.env.CONTRACT_FILE, JSON.stringify({ address: await registry.getAddress(), abi: artifact.abi }));

  const hash = await bcrypt.hash("Eval-pass-123", 4);
  for (const [u, role] of [["admin1", "admin"], ["admin2", "admin"], ["faculty", "faculty"], ["student", "student"]]) {
    await db.query("INSERT INTO users (name, email, password_hash, role, status, student_id) VALUES (?, ?, ?, ?, 'active', ?)",
      [u, `${u}@eval.edu`, hash, role, role === "student" ? "00XX000" : null]);
  }
  const { createApp } = require("../src/app");
  const server = createApp().listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}`;
  for (const u of ["admin1", "admin2", "faculty", "student"]) {
    tokens[u] = (await api("POST", "/api/auth/login", { json: { email: `${u}@eval.edu`, password: "Eval-pass-123" } })).data.token;
  }
  return server;
}

// ---------- experiments ----------

/** E1: genuine certificates (text PDFs and PNG/JPG scans) are issued and verify as Valid. */
async function genuine() {
  const rows = [];
  const kinds = [
    ...Array(N.genuineText).fill("pdf"), ...Array(N.scans).fill("png"), ...Array(N.scans).fill("jpg"),
  ];
  for (const kind of kinds) {
    const p = person();
    const file = kind === "pdf" ? await certificatePdf(p) : await certificateScan(p, kind);
    const mime = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg" }[kind];
    const c = await issueOne(p, file, `cert.${kind}`, mime);
    await linkToStudent(p.studentId);
    const final = await downloadFinal(c.certId);
    const onChain = await registry.getCertificate(c.certId);
    const finalDoc = await PDFDocument.load(final);
    const byId = await verifyId(c.certId);
    const byPdf = await verifyPdf(final, c.certId);
    rows.push({
      kind, certId: c.certId, ...p, final, submitMs: c.submitMs, approveMs: c.approveMs,
      qrInFinalPdf: finalDoc.getKeywords().includes(`http://verify.eval/verify/${c.certId}`) &&
        (await readQr(final)) === `http://verify.eval/verify/${c.certId}?src=qr`,
      hashMatchesChain: "0x" + sha256(final) === onChain.pdfHash,
      byId: byId.r.data.result, byIdMs: byId.ms, byPdf: byPdf.r.data.result, byPdfMs: byPdf.ms,
    });
    process.stdout.write(".");
  }
  return rows;
}

const MODIFICATIONS = {
  "Unchanged copy (control)": async (b) => Buffer.from(b),
  "One bit flipped": async (b) => { const x = Buffer.from(b); x[Math.floor(x.length / 2)] ^= 0x01; return x; },
  "Visible text added (e.g. grade changed)": async (b) => {
    const d = await PDFDocument.load(b);
    const f = await d.embedFont(StandardFonts.HelveticaBold);
    d.getPage(0).drawText("Grade: O (CGPA 10.0)", { x: 90, y: 280, size: 16, font: f });
    return Buffer.from(await d.save());
  },
  "Re-saved without changes": async (b) => Buffer.from(await (await PDFDocument.load(b)).save()),
  "Metadata only (title changed)": async (b) => {
    const d = await PDFDocument.load(b);
    d.setTitle("Edited certificate");
    return Buffer.from(await d.save());
  },
  "Bytes appended after end of file": async (b) => Buffer.concat([b, Buffer.from("\n% appended\n")]),
  "Extra page added": async (b) => { const d = await PDFDocument.load(b); d.addPage(); return Buffer.from(await d.save()); },
  "QR code covered": async (b) => {
    const d = await PDFDocument.load(b);
    const pg = d.getPage(0);
    const { width } = pg.getSize();
    pg.drawRectangle({ x: width - 160, y: 0, width: 160, height: 160, color: rgb(1, 1, 1) });
    return Buffer.from(await d.save());
  },
  "Truncated (last 1 KB missing)": async (b) => b.subarray(0, b.length - 1024),
  "A different genuine certificate": null, // filled per row: another student's real final PDF
};

/** E2: each genuine final PDF is modified in several ways and checked by upload. */
async function modified(genuineRows) {
  const base = genuineRows.filter((r) => r.kind === "pdf").slice(0, N.modifiedBase);
  const results = {};
  for (const [i, row] of base.entries()) {
    for (const [name, make] of Object.entries(MODIFICATIONS)) {
      const file = make ? await make(row.final) : base[(i + 1) % base.length].final;
      const v = await verifyPdf(file, row.certId);
      const ofId = await verifyId(row.certId, "id");
      (results[name] ??= { expected: make && name.includes("control") ? "valid" : "hash_mismatch", outcomes: {}, ms: [], recordStillValid: 0, n: 0 });
      const r = results[name];
      r.n++;
      r.outcomes[v.r.data.result || `HTTP ${v.r.status}`] = (r.outcomes[v.r.data.result || `HTTP ${v.r.status}`] || 0) + 1;
      r.ms.push(v.ms);
      if (ofId.r.data.result === "valid") r.recordStillValid++;
    }
    process.stdout.write(".");
  }
  return Object.entries(results).map(([name, r]) => ({
    modification: name, n: r.n, expected: r.expected, outcomes: r.outcomes,
    correct: r.outcomes[r.expected] || 0, verifyMs: stats(r.ms), recordStillValid: r.recordStillValid,
  }));
}

/** E3: large certificates near the upload limit, and one over it. */
async function large() {
  const rows = [];
  for (const mb of [1, 4, 9]) {
    const p = person();
    const file = await largePdf(p, mb);
    const t0 = performance.now();
    for (let i = 0; i < 5; i++) sha256(file);
    const hashMs = ms(t0) / 5;
    const c = await issueOne(p, file, "large.pdf", "application/pdf");
    await linkToStudent(p.studentId);
    const tD = performance.now();
    const final = await downloadFinal(c.certId);
    const downloadMs = ms(tD);
    const byPdf = await verifyPdf(final, c.certId);
    const tampered = Buffer.from(final);
    tampered[tampered.length - 5000] ^= 0x01;
    const bad = await verifyPdf(tampered, c.certId);
    rows.push({
      targetMb: mb, uploadMb: round(file.length / 1048576, 2), finalMb: round(final.length / 1048576, 2), pages: (await PDFDocument.load(final)).getPageCount(),
      sha256Ms: round(hashMs, 2), submitMs: round(c.submitMs), approveMs: round(c.approveMs), downloadMs: round(downloadMs),
      verifyPdfMs: round(byPdf.ms), genuineResult: byPdf.r.data.result, tamperedResult: bad.r.data.result,
    });
    process.stdout.write(".");
  }
  const tooBig = Buffer.concat([await certificatePdf(person()), crypto.randomBytes(11 * 1024 * 1024)]);
  const over = await submit(person(), tooBig, "too-big.pdf", "application/pdf");
  return { rows, overLimit: { sizeMb: round(tooBig.length / 1048576, 2), status: over.r.status, error: over.r.data.error } };
}

/** E4: many certificates: one bulk batch, every item approved, then concurrent verification load. */
async function multiple() {
  const people = Array.from({ length: N.bulk }, () => person());
  const files = await Promise.all(people.map((p) => certificatePdf(p)));
  const csv = ["file,student_id,student_name,course,academic_year,result",
    ...people.map((p, i) => [`cert-${i}.pdf`, p.studentId, p.studentName, p.course, p.academicYear, p.result].map((v) => `"${v}"`).join(","))].join("\n");
  const f = form({}, [...files.map((b, i) => ["files", b, `cert-${i}.pdf`, "application/pdf"]), ["manifest", Buffer.from(csv), "details.csv", "text/csv"]]);
  const t0 = performance.now();
  const up = await api("POST", "/api/faculty/batches", { token: tokens.faculty, form: f });
  if (up.status !== 202) throw new Error(`batch upload failed: ${JSON.stringify(up.data)}`);
  const uploadMs = ms(t0);
  let batch;
  for (;;) {
    batch = (await api("GET", `/api/faculty/batches/${up.data.id}`, { token: tokens.faculty })).data;
    if (batch.status !== "processing") break;
    await new Promise((r) => setTimeout(r, 250));
  }
  const processMs = ms(t0);
  const ids = batch.items.filter((i) => i.certificate_id).map((i) => i.certificate_id);

  const approveTimes = [];
  const certIds = [];
  for (const id of ids) {
    const a = await approve(id, "admin2");
    approveTimes.push(a.ms);
    if (a.r.status === 200) certIds.push(a.r.data.certId);
  }
  const each = await poolMap(certIds, 10, async (c) => verifyId(c, "qr"));

  // Load: many verifications at once (QR scans of random certificates)
  const targets = Array.from({ length: N.load }, (_, i) => certIds[i % certIds.length]);
  const tL = performance.now();
  const load = await poolMap(targets, N.loadConcurrency, async (c) => verifyId(c, "qr"));
  const loadMs = ms(tL);
  return {
    certificates: N.bulk, batchStatus: batch.status, succeeded: batch.items.filter((i) => i.status === "succeeded").length,
    failed: batch.items.filter((i) => i.status === "failed").map((i) => ({ file: i.file_name, error: i.error })),
    uploadMs: round(uploadMs), processingMs: round(processMs), perCertificateMs: round(processMs / N.bulk),
    approved: certIds.length, approveMs: stats(approveTimes),
    verifiedValid: each.filter((v) => v.r.data.result === "valid").length,
    load: {
      requests: N.load, concurrency: N.loadConcurrency, totalMs: round(loadMs), perSecond: round(N.load / (loadMs / 1000)),
      latencyMs: stats(load.map((v) => v.ms)), allValid: load.every((v) => v.r.data.result === "valid"),
      errors: load.filter((v) => v.r.status !== 200).length,
    },
  };
}

/** E5: status changes, tampered database record, unknown IDs, and what is on chain. */
async function statusAndPrivacy(genuineRows) {
  const out = [];
  const [a, b, c] = genuineRows.filter((r) => r.kind === "pdf").slice(-3);
  const idOf = async (certId) => (await db.query("SELECT id FROM certificates WHERE cert_id = ?", [certId]))[0][0].id;

  // Revocation
  await api("POST", `/api/admin/certificates/${await idOf(a.certId)}/revoke`, { token: tokens.admin1, json: { reason: "Evaluation" } });
  out.push({ case: "Revoked certificate, checked by QR", expected: "revoked", got: (await verifyId(a.certId)).r.data.result });
  out.push({ case: "Revoked certificate, original PDF uploaded", expected: "revoked", got: (await verifyPdf(a.final, a.certId)).r.data.result });

  // Correction (reissue): new ID, old one superseded, history kept
  const re = await api("POST", `/api/admin/certificates/${await idOf(b.certId)}/reissue`, { token: tokens.admin1, json: { result: "First Class (CGPA 8.6)", reason: "Marks corrected" } });
  const ap = await approve(re.data.id, "admin2");
  const old = (await verifyId(b.certId)).r.data;
  out.push({ case: "Corrected certificate: old ID", expected: "superseded", got: old.result, note: `replaced by ${old.replacedBy}` });
  out.push({ case: "Corrected certificate: new ID", expected: "valid", got: (await verifyId(ap.r.data.certId)).r.data.result, note: ap.r.data.certId !== b.certId ? "new ID issued" : "SAME ID" });

  // Database record changed behind the system's back
  await db.query("UPDATE certificates SET result = 'First Class with Distinction (CGPA 9.9)' WHERE cert_id = ?", [c.certId]);
  const t = (await verifyId(c.certId)).r.data;
  out.push({ case: "Database record edited directly (marks changed)", expected: "integrity mismatch detected", got: t.recordIntegrity === "mismatch" ? "integrity mismatch detected" : `recordIntegrity=${t.recordIntegrity}`, note: t.officialDetails ? "details shown" : "details hidden" });

  // Unknown and malformed IDs
  out.push({ case: "Random well-formed ID that was never issued", expected: "not_found", got: (await verifyId("CERT-ZZZZ-ZZZZ-ZZZZ-ZZZZ", "id")).r.data.result });
  out.push({ case: "Malformed ID", expected: "not_found", got: (await verifyId("21CS045", "id")).r.data.result });

  // Privacy: scan every transaction sent to the chain for personal data
  const latest = await provider.getBlockNumber();
  const iface = registry.interface;
  const gas = {};
  let leaks = 0, txCount = 0;
  const personal = genuineRows.flatMap((r) => [r.studentName, r.studentId]);
  for (let n = 0; n <= latest; n++) {
    const block = await provider.getBlock(n, true);
    for (const tx of block?.prefetchedTransactions || []) {
      if (!tx.to || tx.to.toLowerCase() !== (await registry.getAddress()).toLowerCase()) continue;
      txCount++;
      const receipt = await provider.getTransactionReceipt(tx.hash);
      const fn = iface.parseTransaction({ data: tx.data })?.name || "unknown";
      (gas[fn] ??= []).push(Number(receipt.gasUsed));
      const raw = Buffer.from(tx.data.slice(2), "hex").toString("latin1") +
        receipt.logs.map((l) => Buffer.from(l.data.slice(2), "hex").toString("latin1")).join("");
      if (personal.some((s) => raw.includes(s))) leaks++;
    }
  }
  return {
    cases: out.map((r) => ({ ...r, pass: r.expected === r.got })),
    chain: {
      transactionsScanned: txCount, transactionsWithPersonalData: leaks,
      gasPerOperation: Object.fromEntries(Object.entries(gas).map(([k, v]) => [k, stats(v)])),
    },
  };
}

/** Runs the automated test suite and records the result of every test (section 11 evidence). */
function runTestSuite() {
  return new Promise((resolve) => {
    const env = { ...process.env, TEST_DB_NAME: DB_NAME };
    delete env.DB_NAME; // the test file sets its own configuration
    const child = spawn(process.execPath, ["--test", "--test-concurrency=1", "--test-reporter=tap", "test/e2e.test.js"],
      { cwd: path.join(__dirname, ".."), env });
    let out = "";
    child.stdout.on("data", (d) => { out += d; });
    child.stderr.on("data", () => {});
    child.on("close", (code) => {
      const tests = {};
      for (const m of out.matchAll(/^ {4}(not ok|ok) \d+ - (.+)$/gm)) tests[m[2].trim()] = m[1] === "ok";
      const num = (k) => Number((out.match(new RegExp(`^# ${k} (\\d+)`, "m")) || [])[1] || 0);
      resolve({ exitCode: code, total: num("tests"), passed: num("pass"), failed: num("fail"), tests });
    });
  });
}

// Section 11 testing requirements -> the automated tests that confirm them, plus evaluation experiments.
const SECTION_11 = [
  ["Faculty cannot approve their own certificate submission", ["faculty cannot approve, even their own submission", "enforces role permissions on the server"]],
  ["An unapproved certificate cannot be issued", ["an unapproved certificate is not issued: no ID, not on student dashboard, not verifiable", "rejection requires a reason"]],
  ["QR is embedded before the final PDF hash is generated", ["the downloaded PDF contains the QR / ID and its SHA-256 equals the blockchain hash", "works for PNG/JPG scans too (turned into a PDF, then QR, then hash)"], "E1"],
  ["The same original PDF matches and a changed PDF gives a hash mismatch", ["the same original PDF matches; a changed PDF gives Hash mismatch"], "E2, E3"],
  ["Scanning QR opens public verification without login", ["QR link opens verification without login and shows only permitted details"], "E1, E4"],
  ["A revoked certificate displays Revoked", ["a revoked certificate displays Revoked (revocation needs a reason)"], "E5"],
  ["A corrected certificate receives a new ID and old history remains available", ["a correction gets a new ID via a different admin, and the old one becomes Superseded with history kept"], "E5"],
  ["OCR results can be corrected before approval", ["faculty can correct OCR values before submission, and the corrections are recorded", "reads all five fields from a PDF with confidence", "reads a PNG scan with Tesseract OCR"]],
  ["AI risk results show reasons and do not automatically reject a certificate", ["flags mismatched details, ID format and unusual dates with reasons", "AI risk never rejects: a high-risk certificate is submitted and an admin can still approve it"]],
  ["Bulk upload reports each certificate's status and errors", ["processes each certificate separately and reports each one's status and errors", "failed items can be retried with corrected details or the missing file"], "E4"],
  ["Students can create and cancel share links", ["the student chooses the visible details and expiry; the link shows only those", "the student can cancel a link; it then stops working", "an expired link stops working"]],
  ["Admin dashboard totals and verification history are correct", ["totals match the records", "issuing, verifying and revoking update the totals, the day and the course", "records each verification with its method and result"]],
];

// ---------- report ----------

function markdown(r) {
  const L = [];
  const t = (head, rows) => {
    L.push(`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`);
    for (const row of rows) L.push(`| ${row.map((c) => String(c ?? "").replace(/\|/g, "\\|")).join(" | ")} |`);
    L.push("");
  };
  const s = (x) => (x ? `${x.p50} / ${x.p95} / ${x.max}` : "");
  const pct = (a, b) => (b ? `${round((a / b) * 100)}%` : "-");

  L.push("# CertiChain evaluation results", "");
  L.push(`Generated ${r.generatedAt} by \`npm run evaluate${r.quick ? " -- --quick" : ""}\`. Every number below was measured in this run; nothing is estimated.`, "");
  L.push("**Environment:** " + Object.entries(r.environment).map(([k, v]) => `${k}: ${v}`).join(" · "), "");
  L.push("Times are in milliseconds and include the full HTTP round trip through the API (validation, OCR, database, encryption and blockchain). " +
    "Latency columns read p50 / p95 / max. The blockchain is a local Hardhat node, so transaction times are lower than on a public network.", "");

  L.push("## Summary", "");
  const g = r.genuine;
  const modWrong = r.modified.filter((m) => m.correct !== m.n);
  t(["Check", "Result"], [
    ["Genuine certificates verified as Valid (by QR/ID and by PDF upload)", `${g.validById}/${g.n} by ID, ${g.validByPdf}/${g.n} by PDF`],
    ["QR printed on the final PDF decodes to its verification link, and the file's SHA-256 equals the on-chain hash", `${g.qrAndHashOk}/${g.n}`],
    ["Modified PDFs detected as Hash mismatch", `${r.modifiedDetected}/${r.modifiedTotal} (${pct(r.modifiedDetected, r.modifiedTotal)})`],
    ["Unchanged copies accepted as Valid", `${r.controlValid}/${r.controlTotal}`],
    ["Large certificates (up to ~9 MB) issued and verified", `${r.large.rows.filter((x) => x.genuineResult === "valid" && x.tamperedResult === "hash_mismatch").length}/${r.large.rows.length}; ${r.large.overLimit.sizeMb} MB file rejected with HTTP ${r.large.overLimit.status}`],
    ["Bulk batch processed, approved and verified", `${r.multiple.succeeded}/${r.multiple.certificates} processed, ${r.multiple.approved} approved, ${r.multiple.verifiedValid} Valid`],
    [`Concurrent verification (${r.multiple.load.requests} requests, ${r.multiple.load.concurrency} at a time)`, `${r.multiple.load.perSecond} requests/s, ${r.multiple.load.errors} errors`],
    ["Status and integrity cases as expected", `${r.status.cases.filter((c) => c.pass).length}/${r.status.cases.length}`],
    ["Blockchain transactions containing student names or IDs", `${r.status.chain.transactionsWithPersonalData} of ${r.status.chain.transactionsScanned}`],
    ["Automated test suite", `${r.suite.passed}/${r.suite.total} passed`],
  ]);

  L.push("## E1. Genuine certificates", "");
  L.push(`${g.n} certificates: ${g.byKind.pdf.n} PDFs with a text layer and ${g.byKind.png.n + g.byKind.jpg.n} scanned images (${g.byKind.png.n} PNG, ${g.byKind.jpg.n} JPG). ` +
    "Each was submitted by faculty (with OCR and the AI check), approved by an admin (final PDF with QR, SHA-256, encryption, blockchain record), downloaded by the student and verified. " +
    "For every final PDF, page 1 was rendered and the printed QR code decoded from the pixels: " +
    `${g.qrAndHashOk}/${g.n} decoded to the certificate's own verification link and hashed to exactly the value recorded on chain, which shows the QR was in the file before it was hashed.`, "");
  t(["Type", "n", "Submit (OCR + AI check)", "Approve (PDF + hash + chain)", "Verify by ID", "Verify by PDF upload", "Valid"],
    Object.entries(g.byKind).map(([k, v]) => [k.toUpperCase(), v.n, s(v.submitMs), s(v.approveMs), s(v.byIdMs), s(v.byPdfMs), `${v.valid}/${v.n}`]));

  L.push("## E2. Modified certificates", "");
  L.push(`The final PDFs of ${r.modified[0]?.n} genuine certificates were each changed in ${r.modified.length - 1} ways and uploaded for verification against their certificate ID. ` +
    "\"Official record\" shows how often a lookup by ID still returned the valid official record, which is the second verification route the requirements ask for.", "");
  t(["Modification", "n", "Expected", "Outcome", "Correct", "Verify time", "Official record by ID"],
    r.modified.map((m) => [m.modification, m.n, m.expected, Object.entries(m.outcomes).map(([k, v]) => `${k}: ${v}`).join(", "), `${m.correct}/${m.n}`, s(m.verifyMs), `valid ${m.recordStillValid}/${m.n}`]));
  L.push(modWrong.length ? `**Not as expected:** ${modWrong.map((m) => m.modification).join(", ")}.` :
    "Every modification, including a re-save with no visible change, was reported as Hash mismatch. This is the expected behaviour of byte-level hashing; " +
    "the page explains that a mismatch is not by itself proof of fraud, and the ID lookup still shows the official record for comparison.", "");

  L.push("## E3. Large certificates", "");
  t(["Target", "Upload", "Final PDF", "Pages", "SHA-256 (ms)", "Submit (ms)", "Approve (ms)", "Download (ms)", "Verify by PDF (ms)", "Genuine", "1 bit changed"],
    r.large.rows.map((x) => [`${x.targetMb} MB`, `${x.uploadMb} MB`, `${x.finalMb} MB`, x.pages, x.sha256Ms, x.submitMs, x.approveMs, x.downloadMs, x.verifyPdfMs, x.genuineResult, x.tamperedResult]));
  L.push(`An upload of ${r.large.overLimit.sizeMb} MB (over the 10 MB limit) was refused with HTTP ${r.large.overLimit.status}: "${r.large.overLimit.error}".`, "");

  const m = r.multiple;
  L.push("## E4. Multiple certificates", "");
  t(["Measure", "Value"], [
    ["Certificates in one bulk batch (files + CSV)", m.certificates],
    ["Batch result", `${m.batchStatus}: ${m.succeeded} submitted, ${m.failed.length} failed`],
    ["Upload request", `${m.uploadMs} ms`],
    ["Upload to last certificate processed", `${m.processingMs} ms (${m.perCertificateMs} ms per certificate)`],
    ["Admin approval of each certificate (p50 / p95 / max)", `${s(m.approveMs)} ms`],
    ["Certificates verified Valid by QR", `${m.verifiedValid}/${m.approved}`],
    [`Verification load: ${m.load.requests} QR checks, ${m.load.concurrency} concurrent`, `${m.load.totalMs} ms total, ${m.load.perSecond} requests/s`],
    ["Verification latency under load (p50 / p95 / max)", `${s(m.load.latencyMs)} ms`],
    ["Errors under load", `${m.load.errors} (all results Valid: ${m.load.allValid ? "yes" : "no"})`],
  ]);
  if (m.failed.length) L.push("Failed items: " + m.failed.map((f) => `${f.file} (${f.error})`).join("; "), "");

  L.push("## E5. Status, integrity and privacy", "");
  t(["Case", "Expected", "Result", "Pass", "Note"], r.status.cases.map((c) => [c.case, c.expected, c.got, c.pass ? "yes" : "NO", c.note || ""]));
  L.push(`Every one of the ${r.status.chain.transactionsScanned} transactions sent to the contract was decoded, and its input and event data searched for the students' names and IDs: ` +
    `${r.status.chain.transactionsWithPersonalData} contained any. The chain holds only certificate IDs, hashes, the issuer, times and status.`, "");
  t(["Contract function", "Calls", "Gas used (p50 / p95 / max)"],
    Object.entries(r.status.chain.gasPerOperation).map(([k, v]) => [k, v.n, `${v.p50} / ${v.p95} / ${v.max}`]));

  L.push("## Section 11 testing requirements", "");
  L.push(`Each requirement is confirmed by the automated tests named here (results from this run: ${r.suite.passed}/${r.suite.total} passed), and where noted by the experiments above.`, "");
  t(["Requirement", "Automated tests", "Result", "Experiment"], r.section11.map((x) => [
    x.requirement, x.tests.map((n) => `${x.results[n] === true ? "✔" : x.results[n] === false ? "✘" : "?"} ${n}`).join("<br>"),
    x.pass ? "Pass" : "FAIL", x.experiment || "",
  ]));

  L.push("## Notes and limits", "",
    "- The blockchain is a local Hardhat development node. Gas figures are exact for this contract; times on a public network would be dominated by block confirmation.",
    "- OCR times depend on the CPU. Scanned images go through Tesseract; PDFs with a text layer are read directly, which is why they are much faster.",
    "- The verification load test runs the client and server on the same machine, so it measures the server's throughput, not network latency.",
    "- Sample sizes are small enough to run in a few minutes. Increase them in `scripts/evaluate.js` (`N`) for a longer run.", "");
  return L.join("\n");
}

// ---------- main ----------

async function main() {
  console.log(`CertiChain evaluation${QUICK ? " (quick)" : ""}: database ${DB_NAME}`);
  const server = await setup();
  const t0 = performance.now();
  const step = async (name, fn) => { process.stdout.write(`${name} `); const s = performance.now(); const v = await fn(); console.log(` ${round(ms(s) / 1000)} s`); return v; };

  const genuineRows = await step("E1 genuine", genuine);
  const modifiedRows = await step("E2 modified", () => modified(genuineRows));
  const largeRes = await step("E3 large", large);
  const multipleRes = await step("E4 multiple", multiple);
  const statusRes = await step("E5 status/privacy", () => statusAndPrivacy(genuineRows));

  await require("../src/services/bulk").idle();
  await require("../src/services/ocr").shutdown();
  server.close();
  await db.end();
  await require("../src/db").pool.end();

  const suite = await step("Test suite", runTestSuite);

  const byKind = {};
  for (const r of genuineRows) {
    const k = (byKind[r.kind] ??= { n: 0, valid: 0, submit: [], approve: [], byId: [], byPdf: [] });
    k.n++;
    if (r.byId === "valid" && r.byPdf === "valid") k.valid++;
    k.submit.push(r.submitMs); k.approve.push(r.approveMs); k.byId.push(r.byIdMs); k.byPdf.push(r.byPdfMs);
  }
  const cpu = os.cpus()[0]?.model?.trim() || "unknown";
  const control = modifiedRows.find((m) => m.expected === "valid");
  const tampered = modifiedRows.filter((m) => m.expected !== "valid");
  const result = {
    generatedAt: new Date().toISOString(), quick: QUICK, durationS: round(ms(t0) / 1000),
    environment: {
      OS: `${os.type()} ${os.release()}`, CPU: `${cpu} (${os.cpus().length} threads)`, RAM: `${round(os.totalmem() / 2 ** 30)} GB`,
      Node: process.version, MySQL: await (async () => {
        const c = await mysql.createConnection(require("../src/config").db);
        const [[v]] = await c.query("SELECT VERSION() AS v");
        await c.end();
        return v.v;
      })(), Blockchain: "Hardhat local node",
    },
    genuine: {
      n: genuineRows.length,
      validById: genuineRows.filter((r) => r.byId === "valid").length,
      validByPdf: genuineRows.filter((r) => r.byPdf === "valid").length,
      qrAndHashOk: genuineRows.filter((r) => r.qrInFinalPdf && r.hashMatchesChain).length,
      byKind: Object.fromEntries(Object.entries(byKind).map(([k, v]) => [k, {
        n: v.n, valid: v.valid, submitMs: stats(v.submit), approveMs: stats(v.approve), byIdMs: stats(v.byId), byPdfMs: stats(v.byPdf),
      }])),
    },
    modified: modifiedRows,
    modifiedDetected: tampered.reduce((s, m) => s + m.correct, 0), modifiedTotal: tampered.reduce((s, m) => s + m.n, 0),
    controlValid: control?.correct || 0, controlTotal: control?.n || 0,
    large: largeRes, multiple: multipleRes, status: statusRes,
    suite: { total: suite.total, passed: suite.passed, failed: suite.failed },
    section11: SECTION_11.map(([requirement, tests, experiment]) => ({
      requirement, tests, experiment, results: Object.fromEntries(tests.map((n) => [n, suite.tests[n]])),
      pass: tests.every((n) => suite.tests[n] === true),
    })),
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, "results.json"), JSON.stringify(result, null, 2));
  fs.writeFileSync(path.join(OUT_DIR, "RESULTS.md"), markdown(result));
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`\nDone in ${result.durationS} s. Wrote evaluation/results/RESULTS.md and results.json`);
  const problems = [
    result.genuine.validByPdf !== result.genuine.n && "genuine certificates not all valid",
    result.modifiedDetected !== result.modifiedTotal && "some modified PDFs were not detected",
    result.status.cases.some((c) => !c.pass) && "a status/integrity case failed",
    result.status.chain.transactionsWithPersonalData > 0 && "personal data found on chain",
    result.suite.failed > 0 && "test suite failures",
    result.section11.some((x) => !x.pass) && "a section 11 requirement is not confirmed",
  ].filter(Boolean);
  if (problems.length) { console.log("PROBLEMS: " + problems.join("; ")); process.exitCode = 1; }
}

main().catch((err) => { console.error(err); process.exit(1); });
