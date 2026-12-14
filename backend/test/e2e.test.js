// End-to-end tests against a real MySQL database and a local Hardhat blockchain.
// Prerequisites: MySQL running (the `certichain_test` database is created if missing), and `npx hardhat node` in blockchain/.
// Run: npm test   (the test database is wiped and recreated each run)
const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");

// ---- isolated test configuration (must be set before any src/ module loads) ----
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "certichain-test-"));
const HARDHAT_KEY0 = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"; // public test key
Object.assign(process.env, {
  DB_NAME: process.env.TEST_DB_NAME || "certichain_test",
  JWT_SECRET: "test-secret-" + crypto.randomBytes(8).toString("hex"),
  FILE_ENCRYPTION_KEY: crypto.randomBytes(32).toString("hex"),
  STORAGE_DIR: path.join(TMP, "storage"),
  CONTRACT_FILE: path.join(TMP, "CertificateRegistry.json"),
  INSTITUTION_PRIVATE_KEY: process.env.TEST_PRIVATE_KEY || HARDHAT_KEY0,
  INSTITUTION_NAME: "Test College of Engineering",
  STUDENT_ID_PATTERN: "^[0-9]{2}[A-Z]{2,4}[0-9]{3}$",
  INSTITUTION_TIMEZONE: "Asia/Kolkata",
  PUBLIC_VERIFY_URL: "http://verify.test/verify",
  RPC_URL: process.env.RPC_URL || "http://127.0.0.1:8545",
  SETUP_CODE: "test-setup-code",
  AUTH_RATE_LIMIT: "10000",
  VERIFY_RATE_LIMIT: "10000",
});

const { ethers } = require("ethers");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const { PDFDocument, StandardFonts } = require("pdf-lib");
const QRCode = require("qrcode");

const sha256 = (b) => crypto.createHash("sha256").update(b).digest("hex");
/** Renders page 1 of a PDF and reads the printed QR code from its pixels. */
async function readQr(pdf) {
  const { data, width, height } = await require("../src/services/ocr").renderFirstPage(pdf, 2);
  return require("jsqr")(data, width, height)?.data || null;
}
let server, base, db, registry;
const tokens = {};
const ids = {};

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
  return { status: res.status, data, headers: res.headers };
}

function certForm(fields, file, name = "certificate.pdf", mime = "application/pdf") {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  if (file) form.append("file", new Blob([file], { type: mime }), name);
  return form;
}

async function samplePdf(text = "Asha Rao - B.Tech Computer Science - First Class") {
  const doc = await PDFDocument.create();
  const page = doc.addPage([841.89, 595.28]);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  page.drawText("Certificate of Completion", { x: 220, y: 420, size: 32, font });
  page.drawText(text, { x: 160, y: 360, size: 18, font });
  return Buffer.from(await doc.save());
}

const ASHA = { studentId: "21CS045", studentName: "Asha Rao", course: "B.Tech Computer Science", academicYear: "2021-2025", result: "First Class (CGPA 8.9)" };

async function submitAs(who, fields = ASHA, file, name, mime) {
  return api("POST", "/api/faculty/certificates", { token: tokens[who], form: certForm(fields, file || (await samplePdf()), name, mime) });
}

// ---------- setup ----------

before(async () => {
  // Fresh database (created first if it does not exist yet)
  await require("../src/schema").ensureDatabase();
  const cfg = require("../src/config");
  const admin = await mysql.createConnection({ ...cfg.db, multipleStatements: true });
  const [tables] = await admin.query("SELECT table_name AS t FROM information_schema.tables WHERE table_schema = ?", [cfg.db.database]);
  await admin.query("SET FOREIGN_KEY_CHECKS = 0");
  for (const { t } of tables) await admin.query(`DROP TABLE \`${t}\``);
  await admin.query("SET FOREIGN_KEY_CHECKS = 1");
  await require("../src/schema").applySchema(admin);
  db = admin;

  // Fresh contract on the local chain
  const artifact = require("../../blockchain/artifacts/contracts/CertificateRegistry.sol/CertificateRegistry.json");
  const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
  const wallet = new ethers.Wallet(process.env.INSTITUTION_PRIVATE_KEY, provider);
  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, wallet);
  registry = await factory.deploy("Test College of Engineering");
  await registry.waitForDeployment();
  fs.writeFileSync(process.env.CONTRACT_FILE, JSON.stringify({ address: await registry.getAddress(), abi: artifact.abi }));

  // Accounts
  const users = [
    ["admin1", "admin", "active", null], ["admin2", "admin", "active", null],
    ["faculty1", "faculty", "active", null], ["faculty2", "faculty", "active", null],
    ["asha", "student", "active", "21CS045"], ["ravi", "student", "active", "22EC010"],
    ["pending", "student", "pending", "23ME001"],
  ];
  const { createApp } = require("../src/app");
  server = createApp().listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}`;

  // A new installation: the first admin is created through the website's first-run setup
  assert.deepEqual((await api("GET", "/api/auth/setup")).data, { needsSetup: true, codeRequired: true });
  const first = { name: "admin1", email: "admin1@test.edu", password: "Password-123" };
  assert.equal((await api("POST", "/api/auth/setup", { json: { ...first, setupCode: "wrong" } })).status, 403);
  const setup = await api("POST", "/api/auth/setup", { json: { ...first, setupCode: "test-setup-code" } });
  assert.equal(setup.status, 201, "first-run setup");
  assert.equal(setup.data.user.role, "admin");

  const hash = await bcrypt.hash("Password-123", 4);
  for (const [u, role, status, sid] of users.slice(1)) {
    await db.query("INSERT INTO users (name, email, password_hash, role, status, student_id) VALUES (?, ?, ?, ?, ?, ?)",
      [u, `${u}@test.edu`, hash, role, status, sid]);
  }

  for (const [u] of users.filter((x) => x[2] === "active")) {
    const r = await api("POST", "/api/auth/login", { json: { email: `${u}@test.edu`, password: "Password-123" } });
    assert.equal(r.status, 200, `login ${u}`);
    tokens[u] = r.data.token;
  }
});

after(async () => {
  await require("../src/services/bulk").idle();
  await require("../src/services/ocr").shutdown();
  server?.close();
  await db?.end();
  await require("../src/db").pool.end();
  fs.rmSync(TMP, { recursive: true, force: true });
});

// ---------- tests ----------

describe("Accounts and permissions", () => {
  it("first-run setup closes once an admin exists", async () => {
    assert.equal((await api("GET", "/api/auth/setup")).data.needsSetup, false);
    const r = await api("POST", "/api/auth/setup", { json: { name: "Intruder", email: "intruder@test.edu", password: "Password-123", setupCode: "test-setup-code" } });
    assert.equal(r.status, 409);
    const [[{ n }]] = await db.query("SELECT COUNT(*) AS n FROM users WHERE email = 'intruder@test.edu'");
    assert.equal(n, 0);
  });

  it("an admin creates further admin and faculty accounts on the website", async () => {
    const r = await api("POST", "/api/admin/users", { token: tokens.admin1, json: { role: "faculty", name: "Web Faculty", email: "webfac@test.edu", password: "Password-123" } });
    assert.equal(r.status, 201);
    assert.equal((await api("POST", "/api/auth/login", { json: { email: "webfac@test.edu", password: "Password-123" } })).status, 200);
    // only admins may create accounts
    assert.equal((await api("POST", "/api/admin/users", { token: tokens.faculty1, json: { role: "admin", name: "X", email: "x2@test.edu", password: "Password-123" } })).status, 403);
  });

  it("rejects wrong passwords and accounts awaiting activation", async () => {
    assert.equal((await api("POST", "/api/auth/login", { json: { email: "asha@test.edu", password: "nope-nope" } })).status, 401);
    const p = await api("POST", "/api/auth/login", { json: { email: "pending@test.edu", password: "Password-123" } });
    assert.equal(p.status, 403);
    assert.match(p.data.error, /awaiting activation/);
  });

  it("self-registration creates a pending account that an admin activates", async () => {
    const r = await api("POST", "/api/auth/register", { json: { name: "New Fac", email: "newfac@test.edu", password: "Password-123", role: "faculty" } });
    assert.equal(r.status, 201);
    assert.equal((await api("POST", "/api/auth/login", { json: { email: "newfac@test.edu", password: "Password-123" } })).status, 403);
    const [[u]] = await db.query("SELECT id FROM users WHERE email = 'newfac@test.edu'");
    assert.equal((await api("PATCH", `/api/admin/users/${u.id}`, { token: tokens.admin1, json: { status: "active" } })).status, 200);
    assert.equal((await api("POST", "/api/auth/login", { json: { email: "newfac@test.edu", password: "Password-123" } })).status, 200);
    // nobody can register as admin
    const a = await api("POST", "/api/auth/register", { json: { name: "X", email: "x@test.edu", password: "Password-123", role: "admin" } });
    assert.equal(a.status, 400);
  });

  it("enforces role permissions on the server", async () => {
    assert.equal((await api("GET", "/api/admin/certificates")).status, 401);
    assert.equal((await api("GET", "/api/admin/certificates", { token: tokens.faculty1 })).status, 403);
    assert.equal((await submitAs("asha")).status, 403); // students cannot upload
    assert.equal((await submitAs("admin1")).status, 403); // admins do not upload (roles table)
    assert.equal((await api("GET", "/api/student/certificates", { token: tokens.faculty1 })).status, 403);
  });
});

describe("Faculty submission", () => {
  it("rejects unsupported or unsafe file types, checked by content not name", async () => {
    const exe = Buffer.concat([Buffer.from("MZ"), crypto.randomBytes(200)]);
    let r = await submitAs("faculty1", ASHA, exe, "certificate.pdf", "application/pdf");
    assert.equal(r.status, 400);
    r = await submitAs("faculty1", ASHA, Buffer.from("<html><script>alert(1)</script></html>"), "c.pdf");
    assert.equal(r.status, 400);
    r = await submitAs("faculty1", ASHA, Buffer.from("%PDF-1.7 broken"), "c.pdf");
    assert.equal(r.status, 400);
    assert.match(r.data.error, /could not be read/);
  });

  it("validates certificate details", async () => {
    const r = await submitAs("faculty1", { ...ASHA, studentName: "", academicYear: "last year" });
    assert.equal(r.status, 400);
    assert.ok(r.data.details.studentName && r.data.details.academicYear);
  });

  it("stores a submission as pending approval", async () => {
    const r = await submitAs("faculty1");
    assert.equal(r.status, 201);
    assert.equal(r.data.status, "pending_approval");
    ids.first = r.data.id;
    const mine = await api("GET", "/api/faculty/certificates", { token: tokens.faculty1 });
    assert.ok(mine.data.some((c) => c.id === ids.first && c.status === "pending_approval" && c.cert_id === null));
    // another faculty member cannot see it
    assert.equal((await api("GET", `/api/faculty/certificates/${ids.first}`, { token: tokens.faculty2 })).status, 403);
  });

  it("stores all timestamps in UTC whatever the MySQL server's time zone", async () => {
    const d = await api("GET", `/api/faculty/certificates/${ids.first}`, { token: tokens.faculty1 });
    const submitted = new Date(d.data.submitted_at).getTime();        // written with UTC_TIMESTAMP()
    const history = new Date(d.data.history[0].created_at).getTime(); // column DEFAULT CURRENT_TIMESTAMP
    assert.ok(Math.abs(submitted - history) < 60_000, `history ${d.data.history[0].created_at} vs submitted ${d.data.submitted_at}`);
    assert.ok(Math.abs(Date.now() - submitted) < 5 * 60_000, "submitted_at is the real current time");
  });

  it("an unapproved certificate is not issued: no ID, not on student dashboard, not verifiable", async () => {
    const list = await api("GET", "/api/student/certificates", { token: tokens.asha });
    assert.equal(list.data.length, 0);
    const [[row]] = await db.query("SELECT cert_id, status FROM certificates WHERE id = ?", [ids.first]);
    assert.equal(row.cert_id, null);
    assert.equal(row.status, "pending_approval");
  });

  it("stored files are encrypted at rest", async () => {
    const files = fs.readdirSync(process.env.STORAGE_DIR);
    assert.ok(files.length >= 1);
    for (const f of files) {
      const raw = fs.readFileSync(path.join(process.env.STORAGE_DIR, f));
      assert.notEqual(raw.subarray(0, 5).toString(), "%PDF-");
      assert.ok(!raw.includes(Buffer.from("Asha Rao")));
      assert.match(f, /^[a-f0-9]{48}\.bin$/); // random name, no student details
    }
  });
});

describe("Admin approval (separate from faculty submission)", () => {
  it("faculty cannot approve, even their own submission", async () => {
    const r = await api("POST", `/api/admin/certificates/${ids.first}/approve`, { token: tokens.faculty1 });
    assert.equal(r.status, 403);
  });

  it("rejection requires a reason", async () => {
    const r2 = await submitAs("faculty2", { ...ASHA, course: "Minor in Data Science", academicYear: "2024" });
    ids.toReject = r2.data.id;
    assert.equal((await api("POST", `/api/admin/certificates/${ids.toReject}/reject`, { token: tokens.admin1, json: {} })).status, 400);
    const ok = await api("POST", `/api/admin/certificates/${ids.toReject}/reject`, { token: tokens.admin1, json: { reason: "Wrong course name" } });
    assert.equal(ok.status, 200);
    // a rejected certificate can never be issued
    assert.equal((await api("POST", `/api/admin/certificates/${ids.toReject}/approve`, { token: tokens.admin2 })).status, 409);
  });

  it("approval issues the certificate with a random ID that reveals no personal data", async () => {
    const r = await api("POST", `/api/admin/certificates/${ids.first}/approve`, { token: tokens.admin1 });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    ids.certA = r.data.certId;
    assert.match(ids.certA, /^CERT-[0-9A-HJKMNP-TV-Z]{4}(-[0-9A-HJKMNP-TV-Z]{4}){3}$/);
    assert.ok(!ids.certA.includes("21CS045") && !/ASHA/i.test(ids.certA));
    ids.pdfHashA = r.data.pdfHash;
    const onChain = await registry.getCertificate(ids.certA);
    assert.equal(onChain.status, 1n); // Active
    assert.equal(onChain.pdfHash, "0x" + r.data.pdfHash);
  });

  it("the same submission cannot be approved twice", async () => {
    assert.equal((await api("POST", `/api/admin/certificates/${ids.first}/approve`, { token: tokens.admin2 })).status, 409);
    const r = await submitAs("faculty1", { ...ASHA, course: "Certificate in Cloud Computing", academicYear: "2023" });
    const [a, b] = await Promise.all([
      api("POST", `/api/admin/certificates/${r.data.id}/approve`, { token: tokens.admin1 }),
      api("POST", `/api/admin/certificates/${r.data.id}/approve`, { token: tokens.admin2 }),
    ]);
    assert.deepEqual([a.status, b.status].sort(), [200, 409]);
    ids.cloud = (a.status === 200 ? a : b).data.certId;
  });
});

describe("Final PDF: QR embedded before hashing", () => {
  it("the downloaded PDF contains the QR / ID and its SHA-256 equals the blockchain hash", async () => {
    const dl = await api("GET", `/api/student/certificates/${ids.certA}/pdf`, { token: tokens.asha });
    assert.equal(dl.status, 200);
    assert.equal(dl.headers.get("content-type"), "application/pdf");
    ids.finalPdfA = dl.data;

    const onChain = await registry.getCertificate(ids.certA);
    assert.equal("0x" + sha256(dl.data), onChain.pdfHash); // hash is of the file WITH the QR

    const doc = await PDFDocument.load(dl.data);
    const keywords = doc.getKeywords();
    assert.ok(keywords.includes(ids.certA));
    assert.ok(keywords.includes(`http://verify.test/verify/${ids.certA}?src=qr`));
    assert.equal(doc.getPageCount(), 1);
    // the QR printed on the page (read back from the rendered pixels) links to this certificate,
    // and it is part of the bytes whose hash is on chain
    assert.equal(await readQr(dl.data), `http://verify.test/verify/${ids.certA}?src=qr`);

    // the original upload hashes differently from the final PDF
    assert.notEqual(sha256(await samplePdf()), sha256(dl.data));
  });

  it("works for PNG/JPG scans too (turned into a PDF, then QR, then hash)", async () => {
    const png = await QRCode.toBuffer("pretend this is a scanned certificate", { width: 600 });
    const r = await submitAs("faculty1", { ...ASHA, course: "Workshop on Robotics", academicYear: "2022" }, png, "scan.png", "image/png");
    assert.equal(r.status, 201);
    const ap = await api("POST", `/api/admin/certificates/${r.data.id}/approve`, { token: tokens.admin2 });
    assert.equal(ap.status, 200);
    const dl = await api("GET", `/api/student/certificates/${ap.data.certId}/pdf`, { token: tokens.asha });
    assert.equal(dl.data.subarray(0, 5).toString(), "%PDF-");
    assert.equal(sha256(dl.data), ap.data.pdfHash);
  });
});

describe("Student dashboard", () => {
  it("lists only the student's own issued certificates", async () => {
    const a = await api("GET", "/api/student/certificates", { token: tokens.asha });
    assert.ok(a.data.some((c) => c.cert_id === ids.certA && c.status === "issued"));
    assert.ok(a.data.every((c) => ["issued", "revoked", "superseded"].includes(c.status)));
    const r = await api("GET", "/api/student/certificates", { token: tokens.ravi });
    assert.equal(r.data.length, 0);
  });

  it("another student cannot download someone else's certificate", async () => {
    assert.equal((await api("GET", `/api/student/certificates/${ids.certA}/pdf`, { token: tokens.ravi })).status, 404);
  });

  it("the student is notified when a certificate is issued", async () => {
    const n = await api("GET", "/api/student/notifications", { token: tokens.asha });
    assert.ok(n.data.some((x) => x.type === "issued" && x.message.includes(ids.certA)));
  });
});

describe("Public verification (no login)", () => {
  it("QR link opens verification without login and shows only permitted details", async () => {
    const r = await api("GET", `/api/verify/${ids.certA}?src=qr`);
    assert.equal(r.status, 200);
    assert.equal(r.data.result, "valid");
    assert.equal(r.data.recordIntegrity, "ok");
    assert.equal(r.data.officialDetails.studentName, "Asha Rao");
    assert.equal(r.data.officialDetails.course, "B.Tech Computer Science");
    assert.equal(r.data.officialDetails.studentId, undefined); // private
    assert.equal(r.data.officialDetails.result, undefined);    // marks are private
    assert.ok(!JSON.stringify(r.data).includes("21CS045"));
  });

  it("accepts lower-case / spaced IDs typed by hand", async () => {
    const r = await api("GET", `/api/verify/${encodeURIComponent(" " + ids.certA.toLowerCase())}`);
    assert.equal(r.data.result, "valid");
  });

  it("the same original PDF matches; a changed PDF gives Hash mismatch", async () => {
    let r = await api("POST", "/api/verify/pdf", { form: certForm({ certId: ids.certA }, ids.finalPdfA) });
    assert.equal(r.data.result, "valid");
    assert.equal(r.data.pdfCheck.matches, true);

    // Re-save the genuine PDF with one metadata change: content looks the same, bytes differ
    const doc = await PDFDocument.load(ids.finalPdfA);
    doc.setTitle("edited");
    const changed = Buffer.from(await doc.save());
    r = await api("POST", "/api/verify/pdf", { form: certForm({ certId: ids.certA }, changed) });
    assert.equal(r.data.result, "hash_mismatch");
    assert.equal(r.data.pdfCheck.matches, false);
    assert.match(r.data.message, /does not by itself prove fraud/);
    assert.ok(r.data.officialDetails, "official record is still shown for comparison");
  });

  it("a PDF uploaded without an ID is found by its hash", async () => {
    const r = await api("POST", "/api/verify/pdf", { form: certForm({}, ids.finalPdfA) });
    assert.equal(r.data.result, "valid");
    assert.equal(r.data.certId, ids.certA);
  });

  it("PDF verification accepts PDFs only", async () => {
    const png = await QRCode.toBuffer("x");
    const r = await api("POST", "/api/verify/pdf", { form: certForm({ certId: ids.certA }, png, "x.png", "image/png") });
    assert.equal(r.status, 400);
  });

  it("unknown or malformed IDs are Not found", async () => {
    assert.equal((await api("GET", "/api/verify/CERT-0000-0000-0000-0000")).data.result, "not_found");
    assert.equal((await api("GET", "/api/verify/21CS045")).data.result, "not_found");
  });

  it("detects a tampered database record and hides its details", async () => {
    await db.query("UPDATE certificates SET student_name = 'Someone Else' WHERE cert_id = ?", [ids.certA]);
    const r = await api("GET", `/api/verify/${ids.certA}`);
    assert.equal(r.data.recordIntegrity, "mismatch");
    assert.equal(r.data.officialDetails, null);
    assert.ok(r.data.warnings.length);
    await db.query("UPDATE certificates SET student_name = 'Asha Rao' WHERE cert_id = ?", [ids.certA]);
    assert.equal((await api("GET", `/api/verify/${ids.certA}`)).data.recordIntegrity, "ok");
  });
});

describe("Correction (reissue) and revocation", () => {
  it("a correction gets a new ID via a different admin, and the old one becomes Superseded with history kept", async () => {
    const [[old]] = await db.query("SELECT id FROM certificates WHERE cert_id = ?", [ids.certA]);
    ids.oldDbId = old.id;
    assert.equal((await api("POST", `/api/admin/certificates/${old.id}/reissue`, { token: tokens.admin1, json: { result: "First Class with Distinction" } })).status, 400); // reason required

    const req = await api("POST", `/api/admin/certificates/${old.id}/reissue`, {
      token: tokens.admin1, json: { result: "First Class with Distinction (CGPA 9.1)", reason: "CGPA re-evaluated" },
    });
    assert.equal(req.status, 201, JSON.stringify(req.data));
    // only one pending correction at a time
    assert.equal((await api("POST", `/api/admin/certificates/${old.id}/reissue`, { token: tokens.admin2, json: { reason: "again" } })).status, 409);
    // the admin who requested the correction cannot approve it
    const self = await api("POST", `/api/admin/certificates/${req.data.id}/approve`, { token: tokens.admin1 });
    assert.equal(self.status, 403);
    assert.match(self.data.error, /different admin/);

    const ap = await api("POST", `/api/admin/certificates/${req.data.id}/approve`, { token: tokens.admin2 });
    assert.equal(ap.status, 200, JSON.stringify(ap.data));
    ids.certB = ap.data.certId;
    assert.notEqual(ids.certB, ids.certA);

    const oldV = await api("GET", `/api/verify/${ids.certA}`);
    assert.equal(oldV.data.result, "superseded");
    assert.equal(oldV.data.replacedBy, ids.certB);
    assert.equal((await api("GET", `/api/verify/${ids.certB}`)).data.result, "valid");

    // the old certificate's record and history remain available
    const d = await api("GET", `/api/admin/certificates/${old.id}`, { token: tokens.admin1 });
    assert.equal(d.data.status, "superseded");
    assert.equal(d.data.replacedBy.cert_id, ids.certB);
    assert.deepEqual(d.data.history.map((h) => h.action), ["submitted", "approved", "reissue_requested", "superseded"]);
    assert.equal(d.data.pdf_hash, ids.pdfHashA);
    // the student still sees both, and was notified
    const list = await api("GET", "/api/student/certificates", { token: tokens.asha });
    assert.ok(list.data.some((c) => c.cert_id === ids.certA && c.status === "superseded"));
    const n = await api("GET", "/api/student/notifications", { token: tokens.asha });
    assert.ok(n.data.some((x) => x.type === "reissued" && x.message.includes(ids.certB)));
  });

  it("a revoked certificate displays Revoked (revocation needs a reason)", async () => {
    const [[c]] = await db.query("SELECT id FROM certificates WHERE cert_id = ?", [ids.cloud]);
    assert.equal((await api("POST", `/api/admin/certificates/${c.id}/revoke`, { token: tokens.admin1, json: {} })).status, 400);
    assert.equal((await api("POST", `/api/admin/certificates/${c.id}/revoke`, { token: tokens.faculty1, json: { reason: "x" } })).status, 403);
    const r = await api("POST", `/api/admin/certificates/${c.id}/revoke`, { token: tokens.admin1, json: { reason: "Issued in error" } });
    assert.equal(r.status, 200);
    const v = await api("GET", `/api/verify/${ids.cloud}`);
    assert.equal(v.data.result, "revoked");
    assert.ok(!JSON.stringify(v.data).includes("Issued in error"), "internal reason is not public");
    assert.equal((await registry.getCertificate(ids.cloud)).status, 2n);
    // even a matching PDF of a revoked certificate is reported as Revoked
    const dl = await api("GET", `/api/student/certificates/${ids.cloud}/pdf`, { token: tokens.asha });
    const p = await api("POST", "/api/verify/pdf", { form: certForm({ certId: ids.cloud }, dl.data) });
    assert.equal(p.data.result, "revoked");
    assert.equal(p.data.pdfCheck.matches, true);
  });
});

describe("Verification history and audit log", () => {
  it("records each verification with its method and result", async () => {
    const r = await api("GET", "/api/admin/verification-logs", { token: tokens.admin1 });
    const methods = new Set(r.data.map((l) => l.method));
    for (const m of ["qr", "id", "pdf_upload"]) assert.ok(methods.has(m), `method ${m} logged`);
    const results = new Set(r.data.map((l) => l.result));
    for (const x of ["valid", "hash_mismatch", "revoked", "superseded", "not_found"]) assert.ok(results.has(x), `result ${x} logged`);
  });

  it("records admin actions with who performed them", async () => {
    const r = await api("GET", "/api/admin/audit-logs", { token: tokens.admin1 });
    const has = (action, user) => r.data.some((a) => a.action === action && a.user_name === user);
    assert.ok(has("certificate.approved", "admin1"));
    assert.ok(has("certificate.rejected", "admin1"));
    assert.ok(has("certificate.revoked", "admin1"));
    assert.ok(has("certificate.reissued", "admin2"));
    assert.ok(has("certificate.submitted", "faculty1"));
  });
});

// =====================================================================================
// Phase 3: OCR, AI risk check, bulk upload
// =====================================================================================

/** A certificate PDF with a real text layer, in the institution's usual wording. */
async function certPdf({ name, id, course, year, result, institution = "TEST COLLEGE OF ENGINEERING", extra = "" }) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([841.89, 595.28]);
  const b = await doc.embedFont(StandardFonts.TimesRomanBold);
  const r = await doc.embedFont(StandardFonts.TimesRoman);
  const lines = [
    institution && [institution, 26, b], ["This is to certify that", 16, r], [name, 30, b], [`Roll No: ${id}`, 14, r],
    ["has successfully completed the degree of", 16, r], [course, 22, b],
    [`with ${result} in the academic year ${year}`, 15, r], extra && [extra, 12, r],
  ].filter(Boolean);
  let y = 500;
  for (const [t, size, font] of lines) { page.drawText(t, { x: 90, y, size, font }); y -= size + 24; }
  return Buffer.from(await doc.save());
}

/** A PNG "scan" with printed text, for the Tesseract path. */
function scanPng() {
  const { createCanvas } = require("@napi-rs/canvas");
  const c = createCanvas(1600, 1000);
  const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, 1600, 1000);
  g.fillStyle = "#111";
  const rows = [["TEST COLLEGE OF ENGINEERING", 56], ["This is to certify that", 40], ["Meena Joshi", 60], ["Roll No: 24EE007", 36],
    ["has successfully completed the degree of", 40], ["B.Tech Electrical Engineering", 50], ["with First Class (CGPA 8.4) in the academic year 2020-2024", 34]];
  let y = 120;
  for (const [t, size] of rows) { g.font = `${size}px Arial`; g.fillText(t, 100, y); y += size + 50; }
  return c.toBuffer("image/png");
}

const KIRAN = { studentId: "23CS101", studentName: "Kiran Patel", course: "B.Tech Mechanical Engineering", academicYear: "2021-2025", result: "First Class (CGPA 8.1)" };
const kiranPdf = () => certPdf({ name: KIRAN.studentName, id: KIRAN.studentId, course: KIRAN.course, year: KIRAN.academicYear, result: KIRAN.result });

async function draft(file, name = "scan.pdf", mime = "application/pdf", who = "faculty1") {
  const form = new FormData();
  form.append("file", new Blob([file], { type: mime }), name);
  return api("POST", "/api/faculty/certificates/draft", { token: tokens[who], form });
}

describe("OCR data extraction (6.9)", () => {
  it("reads all five fields from a PDF with confidence", async () => {
    const r = await draft(await kiranPdf());
    assert.equal(r.status, 201, JSON.stringify(r.data));
    ids.kiranDraft = r.data.id;
    const f = r.data.ocr.fields;
    assert.equal(r.data.ocr.engine, "pdf-text");
    assert.equal(f.studentName.value, "Kiran Patel");
    assert.equal(f.studentId.value, "23CS101");
    assert.equal(f.course.value, "B.Tech Mechanical Engineering");
    assert.equal(f.academicYear.value, "2021-2025");
    assert.equal(f.result.value, "First Class (CGPA 8.1)");
    for (const k of Object.keys(f)) assert.ok(f[k].confidence > 0.7 && f[k].confidence <= 1, `${k} confidence ${f[k].confidence}`);
    assert.equal(r.data.ocr.signals.institutionNameFound, true);
  });

  it("reads a PNG scan with Tesseract OCR", async () => {
    const r = await draft(scanPng(), "scan.png", "image/png");
    assert.equal(r.status, 201, JSON.stringify(r.data));
    const f = r.data.ocr.fields;
    assert.equal(r.data.ocr.engine, "tesseract");
    assert.ok(r.data.ocr.meanConfidence > 60, `mean confidence ${r.data.ocr.meanConfidence}`);
    assert.match(f.studentName.value, /Meena Joshi/i);
    assert.equal(f.studentId.value, "24EE007");
    assert.match(f.course.value, /Electrical Engineering/);
    assert.equal(f.academicYear.value, "2020-2024");
    ids.scanDraft = r.data.id;
  });

  it("drafts are private to their faculty member and are not in the approval queue", async () => {
    assert.equal((await api("GET", `/api/admin/certificates/${ids.kiranDraft}`, { token: tokens.admin1 })).status, 404);
    const q = await api("GET", "/api/admin/certificates", { token: tokens.admin1 });
    assert.ok(!q.data.some((c) => c.id === ids.kiranDraft));
    assert.equal((await api("POST", `/api/faculty/certificates/${ids.kiranDraft}/submit`, { token: tokens.faculty2, json: KIRAN })).status, 404);
    assert.equal((await api("POST", `/api/admin/certificates/${ids.kiranDraft}/approve`, { token: tokens.admin1 })).status, 409);
  });

  it("faculty can correct OCR values before submission, and the corrections are recorded", async () => {
    const corrected = { ...KIRAN, result: "First Class with Distinction (CGPA 8.1)" };
    const r = await api("POST", `/api/faculty/certificates/${ids.kiranDraft}/submit`, { token: tokens.faculty1, json: corrected });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.status, "pending_approval");
    const d = await api("GET", `/api/admin/certificates/${ids.kiranDraft}`, { token: tokens.admin1 });
    assert.equal(d.data.result, "First Class with Distinction (CGPA 8.1)");
    assert.deepEqual(d.data.ocr.corrected.result, { read: "First Class (CGPA 8.1)", entered: "First Class with Distinction (CGPA 8.1)" });
    assert.equal(d.data.ocr.fields.studentName.value, "Kiran Patel"); // original OCR result kept for the admin
    assert.equal((await api("POST", `/api/faculty/certificates/${ids.kiranDraft}/submit`, { token: tokens.faculty1, json: corrected })).status, 409);
  });

  it("a draft can be discarded", async () => {
    assert.equal((await api("DELETE", `/api/faculty/certificates/${ids.scanDraft}`, { token: tokens.faculty1 })).status, 200);
    assert.equal((await api("GET", `/api/faculty/certificates/${ids.scanDraft}`, { token: tokens.faculty1 })).status, 404);
  });
});

describe("AI suspicious-certificate check (6.10)", () => {
  it("a consistent certificate gets low risk; the corrected result is flagged as differing from the document", async () => {
    const d = await api("GET", `/api/admin/certificates/${ids.kiranDraft}`, { token: tokens.admin1 });
    assert.equal(d.data.risk.advisory, true);
    assert.deepEqual(d.data.risk.reasons.map((r) => r.code), ["result_differs_from_document"]);
    // a clean copy for another student has no reasons at all
    const clean = { studentId: "23CS102", studentName: "Lata Menon", course: "B.Tech Civil Engineering", academicYear: "2021-2025", result: "Second Class (CGPA 7.2)" };
    const r = await draft(await certPdf({ name: clean.studentName, id: clean.studentId, course: clean.course, year: clean.academicYear, result: clean.result }));
    const pre = await api("POST", `/api/faculty/certificates/${r.data.id}/risk-check`, { token: tokens.faculty1, json: clean });
    assert.equal(pre.status, 200);
    assert.equal(pre.data.level, "low");
    assert.deepEqual(pre.data.reasons, []);
  });

  it("flags mismatched details, ID format and unusual dates with reasons", async () => {
    const r = await draft(await kiranPdf());
    const pre = await api("POST", `/api/faculty/certificates/${r.data.id}/risk-check`, {
      token: tokens.faculty1, json: { ...KIRAN, studentId: "23CS1010", studentName: "Kiran Pandey", academicYear: "2026-2029" }, // 4-digit number breaks the ID format
    });
    const codes = pre.data.reasons.map((x) => x.code);
    assert.equal(pre.data.level, "high");
    for (const c of ["studentName_differs_from_document", "studentId_differs_from_document", "student_id_format", "year_future"])
      assert.ok(codes.includes(c), `expected ${c} in ${codes}`);
    assert.ok(pre.data.reasons.every((x) => x.message && ["low", "medium", "high"].includes(x.severity)));
    ids.riskyDraft = r.data.id;
  });

  it("flags a student ID registered under a different name, and duplicates of a certificate or file", async () => {
    const r = await draft(await kiranPdf()); // same student, course and year as the Kiran certificate already submitted
    const pre = await api("POST", `/api/faculty/certificates/${r.data.id}/risk-check`, { token: tokens.faculty1, json: KIRAN });
    const codes = pre.data.reasons.map((x) => x.code);
    assert.ok(codes.includes("duplicate_certificate"), codes.join());

    const same = await submitAs("faculty2", { ...ASHA, studentName: "Priya Sharma", course: "Minor in AI", academicYear: "2024" }, ids.finalPdfA, "copy.pdf");
    const d = await api("GET", `/api/admin/certificates/${same.data.id}`, { token: tokens.admin1 });
    const c2 = d.data.risk.reasons.map((x) => x.code);
    assert.ok(c2.includes("student_name_mismatch"), c2.join());
    assert.ok(d.data.risk.reasons.find((x) => x.code === "student_name_mismatch").message.includes("Asha Rao"));
  });

  it("flags a certificate that does not follow the institution's format", async () => {
    const pdf = await certPdf({ name: "Om Prakash", id: "22ME050", course: "B.Tech Mechanical Engineering", year: "2022-2026", result: "CGPA 11.5", institution: "QUICK DEGREES INSTITUTE" });
    const r = await draft(pdf);
    const pre = await api("POST", `/api/faculty/certificates/${r.data.id}/risk-check`, {
      token: tokens.faculty1, json: { studentId: "22ME050", studentName: "Om Prakash", course: "B.Tech Mechanical Engineering", academicYear: "2022-2026", result: "CGPA 11.5" },
    });
    const codes = pre.data.reasons.map((x) => x.code);
    assert.ok(codes.includes("institution_missing"), codes.join());
    assert.ok(codes.includes("result_out_of_range"), codes.join());
  });

  it("an unreadable scan is flagged for manual checking", async () => {
    const blank = require("@napi-rs/canvas").createCanvas(800, 600);
    const g = blank.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 800, 600);
    const r = await draft(blank.toBuffer("image/png"), "blank.png", "image/png");
    const pre = await api("POST", `/api/faculty/certificates/${r.data.id}/risk-check`, { token: tokens.faculty1, json: { ...KIRAN, studentId: "25CS999", course: "B.Tech Chemistry" } });
    assert.ok(pre.data.reasons.some((x) => x.code === "unreadable"));
  });

  it("AI risk never rejects: a high-risk certificate is submitted and an admin can still approve it", async () => {
    const r = await api("POST", `/api/faculty/certificates/${ids.riskyDraft}/submit`, {
      token: tokens.faculty1, json: { ...KIRAN, studentId: "23CS103", studentName: "Kiran Pandey", course: "Diploma in Design", academicYear: "2024-2025" },
    });
    assert.equal(r.status, 200);
    assert.equal(r.data.status, "pending_approval");
    assert.equal(r.data.risk.level, "high");
    const q = await api("GET", "/api/admin/certificates?status=pending_approval", { token: tokens.admin1 });
    assert.equal(q.data.find((c) => c.id === ids.riskyDraft).risk_level, "high"); // visible in the approval queue
    const ap = await api("POST", `/api/admin/certificates/${ids.riskyDraft}/approve`, { token: tokens.admin1 });
    assert.equal(ap.status, 200, JSON.stringify(ap.data));
  });
});

describe("Bulk certificate upload (6.11)", () => {
  async function batchForm(files, csv) {
    const form = new FormData();
    for (const [name, buf, mime = "application/pdf"] of files) form.append("files", new Blob([buf], { type: mime }), name);
    if (csv != null) form.append("manifest", new Blob([csv], { type: "text/csv" }), "details.csv");
    return form;
  }
  const bulkIdle = () => require("../src/services/bulk").idle();
  const people = [
    ["30CS001", "Arjun Nair", "B.Tech Computer Science", "2022-2026", "First Class (CGPA 8.0)"],
    ["30CS002", "Bhavna Rao", "B.Tech Computer Science", "2022-2026", "First Class (CGPA 8.3)"],
    ["30CS003", "Chetan Das", "B.Tech Computer Science", "2022-2026", "Second Class (CGPA 6.9)"],
    ["30CS004", "Divya Iyer", "B.Tech Computer Science", "2021-2025", "First Class (CGPA 9.0)"],
  ];
  const pdfFor = (p) => certPdf({ id: p[0], name: p[1], course: p[2], year: p[3], result: p[4] });

  it("processes each certificate separately and reports each one's status and errors", async () => {
    const csv = [
      "file,student id,student name,course,academic year,result",
      `a.pdf,${people[0].join(",")}`,
      `b.pdf,30CS002,Bhavna Rao,B.Tech Computer Science,twenty-26,First Class (CGPA 8.3)`, // bad year
      `c.pdf,${people[2].join(",")}`,                                                     // file missing
    ].join("\n");
    const form = await batchForm([["a.pdf", await pdfFor(people[0])], ["b.pdf", await pdfFor(people[1])], ["d.pdf", await pdfFor(people[3])],
      ["e.pdf", Buffer.from("not a certificate at all")]], csv);
    const r = await api("POST", "/api/faculty/batches", { token: tokens.faculty1, form });
    assert.equal(r.status, 202, JSON.stringify(r.data));
    ids.batch = r.data.id;
    await bulkIdle();

    const b = await api("GET", `/api/faculty/batches/${ids.batch}`, { token: tokens.faculty1 });
    const byFile = Object.fromEntries(b.data.items.map((i) => [i.file_name, i]));
    assert.equal(b.data.total, 5);
    assert.equal(byFile["a.pdf"].status, "succeeded");
    assert.equal(byFile["a.pdf"].certificate_status, "pending_approval");
    assert.equal(byFile["b.pdf"].status, "failed");
    assert.match(byFile["b.pdf"].error, /Academic year/);
    assert.equal(byFile["c.pdf"].status, "failed");
    assert.match(byFile["c.pdf"].error, /was not uploaded/);
    assert.equal(byFile["d.pdf"].status, "succeeded", byFile["d.pdf"].error); // not in CSV: details read by OCR
    assert.equal(byFile["d.pdf"].fields.studentName, "Divya Iyer");
    assert.equal(byFile["e.pdf"].status, "failed");
    assert.match(byFile["e.pdf"].error, /Not a PDF/);
    assert.equal(b.data.status, "completed_with_errors");
    assert.equal(b.data.processed, 5);
    assert.equal(b.data.failed, 3);
    ids.bulkItems = byFile;
  });

  it("failed items can be retried with corrected details or the missing file", async () => {
    const it1 = ids.bulkItems["b.pdf"], it2 = ids.bulkItems["c.pdf"];
    let r = await api("POST", `/api/faculty/batches/${ids.batch}/items/${it1.id}/retry`, { token: tokens.faculty1, json: { academicYear: "2022-2026" } });
    assert.equal(r.status, 200);
    const form = new FormData();
    form.append("file", new Blob([await pdfFor(people[2])], { type: "application/pdf" }), "c.pdf");
    r = await api("POST", `/api/faculty/batches/${ids.batch}/items/${it2.id}/retry`, { token: tokens.faculty1, form });
    assert.equal(r.status, 200);
    // a succeeded item cannot be retried
    assert.equal((await api("POST", `/api/faculty/batches/${ids.batch}/items/${ids.bulkItems["a.pdf"].id}/retry`, { token: tokens.faculty1, json: {} })).status, 409);
    await bulkIdle();
    const b = await api("GET", `/api/faculty/batches/${ids.batch}`, { token: tokens.faculty1 });
    const byFile = Object.fromEntries(b.data.items.map((i) => [i.file_name, i]));
    assert.equal(byFile["b.pdf"].status, "succeeded", byFile["b.pdf"].error);
    assert.equal(byFile["b.pdf"].attempts, 2);
    assert.equal(byFile["c.pdf"].status, "succeeded", byFile["c.pdf"].error);
    assert.equal(b.data.failed, 1); // only the non-certificate file remains
  });

  it("every bulk certificate keeps its own approval", async () => {
    const b = await api("GET", `/api/faculty/batches/${ids.batch}`, { token: tokens.faculty1 });
    const done = b.data.items.filter((i) => i.certificate_id);
    assert.equal(done.length, 4);
    const ap = await api("POST", `/api/admin/certificates/${done[0].certificate_id}/approve`, { token: tokens.admin2 });
    assert.equal(ap.status, 200);
    const pending = await api("GET", "/api/admin/certificates?status=pending_approval", { token: tokens.admin2 });
    for (const i of done.slice(1)) assert.ok(pending.data.some((c) => c.id === i.certificate_id && c.batch_id === ids.batch));
  });

  it("checks the details file type and keeps batches private", async () => {
    const form = new FormData();
    form.append("files", new Blob([await pdfFor(people[0])], { type: "application/pdf" }), "x.pdf");
    form.append("manifest", new Blob(["x"], { type: "application/vnd.ms-excel" }), "details.xlsx");
    assert.equal((await api("POST", "/api/faculty/batches", { token: tokens.faculty1, form })).status, 400);
    assert.equal((await api("GET", `/api/faculty/batches/${ids.batch}`, { token: tokens.faculty2 })).status, 404);
    assert.equal((await api("POST", "/api/faculty/batches", { token: tokens.asha, form: await batchForm([["x.pdf", Buffer.from("%PDF")]]) })).status, 403);
  });
});

// ======================= Phase 4: share links, reports, analytics =======================

async function issue(fields, who = "faculty1", approver = "admin1") {
  const s = await submitAs(who, fields);
  assert.equal(s.status, 201, JSON.stringify(s.data));
  const a = await api("POST", `/api/admin/certificates/${s.data.id}/approve`, { token: tokens[approver] });
  assert.equal(a.status, 200, JSON.stringify(a.data));
  return { id: s.data.id, certId: a.data.certId };
}
const tokenOf = (url) => url.split("/").pop();
const pdfText = async (buf) => (await require("../src/services/ocr").extract(buf, "application/pdf")).lines.map((l) => l.text).join("\n");

describe("Share links (6.5)", () => {
  const DS = { ...ASHA, course: "M.Tech Data Science", academicYear: "2025-2027", result: "Distinction (CGPA 9.1)" };

  before(async () => { ids.share = await issue(DS); });

  it("the student chooses the visible details and expiry; the link shows only those", async () => {
    const r = await api("POST", `/api/student/certificates/${ids.share.certId}/share-links`, {
      token: tokens.asha, json: { fields: ["result", "studentName"], expiresInDays: 7 },
    });
    assert.equal(r.status, 201, JSON.stringify(r.data));
    assert.match(r.data.url, /^http:\/\/verify\.test\/share\/[A-Za-z0-9_-]{32}$/);
    assert.deepEqual(r.data.fields, ["studentName", "result"]);
    const days = (new Date(r.data.expiresAt) - Date.now()) / 86400000;
    assert.ok(days > 6.9 && days <= 7.01);
    ids.link = { id: r.data.id, token: tokenOf(r.data.url) };

    const v = await api("GET", `/api/verify/share/${ids.link.token}`); // public: no login
    assert.equal(v.status, 200);
    assert.equal(v.data.result, "valid");
    assert.equal(v.data.method, "link");
    assert.deepEqual(v.data.officialDetails, { studentName: "Asha Rao", result: "Distinction (CGPA 9.1)" });
    assert.ok(!JSON.stringify(v.data).includes("M.Tech Data Science")); // course was not chosen

    const [log] = (await db.query("SELECT method, share_link_id FROM verification_logs ORDER BY id DESC LIMIT 1"))[0];
    assert.deepEqual({ ...log }, { method: "link", share_link_id: ids.link.id });
    const [[row]] = await db.query("SELECT view_count FROM share_links WHERE id = ?", [ids.link.id]);
    assert.equal(row.view_count, 1);
  });

  it("the token is unguessable and is not stored in plain text", async () => {
    const [[row]] = await db.query("SELECT * FROM share_links WHERE id = ?", [ids.link.id]);
    assert.notEqual(row.token_hash, ids.link.token);
    assert.equal(row.token_hash, sha256(ids.link.token));
    assert.ok(!JSON.stringify(row).includes(ids.link.token));
    assert.equal((await api("GET", `/api/verify/share/${"A".repeat(32)}`)).status, 404);
  });

  it("the student sees their links with view counts", async () => {
    const r = await api("GET", "/api/student/share-links", { token: tokens.asha });
    const l = r.data.find((x) => x.id === ids.link.id);
    assert.equal(l.state, "active");
    assert.equal(l.viewCount, 1);
    assert.ok(l.lastViewedAt);
    assert.equal(tokenOf(l.url), ids.link.token); // can copy it again
    assert.equal((await api("GET", "/api/student/share-links", { token: tokens.ravi })).data.length, 0);
  });

  it("a PDF uploaded from the share page is compared and keeps the student's choice of details", async () => {
    const pdf = (await api("GET", `/api/student/certificates/${ids.share.certId}/pdf`, { token: tokens.asha })).data;
    const form = new FormData();
    form.append("file", new Blob([pdf], { type: "application/pdf" }), "c.pdf");
    form.append("shareToken", ids.link.token);
    const r = await api("POST", "/api/verify/pdf", { form });
    assert.equal(r.data.result, "valid");
    assert.equal(r.data.pdfCheck.matches, true);
    assert.deepEqual(Object.keys(r.data.officialDetails), ["studentName", "result"]);
  });

  it("checks the request and the owner", async () => {
    const url = `/api/student/certificates/${ids.share.certId}/share-links`;
    assert.equal((await api("POST", url, { token: tokens.asha, json: { fields: ["password"], expiresInDays: 7 } })).status, 400);
    assert.equal((await api("POST", url, { token: tokens.asha, json: { fields: ["course"], expiresInDays: 9999 } })).status, 400);
    assert.equal((await api("POST", url, { token: tokens.asha, json: { expiresInDays: 7 } })).status, 400);
    assert.equal((await api("POST", url, { token: tokens.ravi, json: { fields: ["course"], expiresInDays: 7 } })).status, 404);
    assert.equal((await api("POST", url, { token: tokens.faculty1, json: { fields: ["course"], expiresInDays: 7 } })).status, 403);
    assert.equal((await api("POST", url, { json: { fields: ["course"], expiresInDays: 7 } })).status, 401);
    const [[revoked]] = await db.query("SELECT cert_id FROM certificates WHERE student_id = '21CS045' AND status IN ('revoked','superseded') LIMIT 1");
    assert.ok(revoked, "an earlier test revoked or superseded one of Asha's certificates");
    const r = await api("POST", `/api/student/certificates/${revoked.cert_id}/share-links`, { token: tokens.asha, json: { fields: ["course"], expiresInDays: 7 } });
    assert.equal(r.status, 400);
  });

  it("the student can cancel a link; it then stops working", async () => {
    assert.equal((await api("POST", `/api/student/share-links/${ids.link.id}/cancel`, { token: tokens.ravi })).status, 404);
    assert.equal((await api("POST", `/api/student/share-links/${ids.link.id}/cancel`, { token: tokens.asha })).status, 200);
    const v = await api("GET", `/api/verify/share/${ids.link.token}`);
    assert.equal(v.status, 410);
    assert.match(v.data.error, /cancelled/);
    const form = new FormData();
    form.append("file", new Blob([await samplePdf()], { type: "application/pdf" }), "c.pdf");
    form.append("shareToken", ids.link.token);
    assert.equal((await api("POST", "/api/verify/pdf", { form })).status, 410);
    const l = (await api("GET", "/api/student/share-links", { token: tokens.asha })).data.find((x) => x.id === ids.link.id);
    assert.equal(l.state, "cancelled");
    assert.equal(l.url, null);
    const [[a]] = await db.query("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'share_link.cancelled'");
    assert.equal(a.n, 1);
  });

  it("an expired link stops working", async () => {
    const r = await api("POST", `/api/student/certificates/${ids.share.certId}/share-links`, { token: tokens.asha, json: { fields: ["course"], expiresInDays: 1 } });
    await db.query("UPDATE share_links SET expires_at = UTC_TIMESTAMP() - INTERVAL 1 MINUTE WHERE id = ?", [r.data.id]);
    const v = await api("GET", `/api/verify/share/${tokenOf(r.data.url)}`);
    assert.equal(v.status, 410);
    assert.match(v.data.error, /expired/);
    const l = (await api("GET", "/api/student/share-links", { token: tokens.asha })).data.find((x) => x.id === r.data.id);
    assert.equal(l.state, "expired");
  });
});

describe("Verification report (6.14)", () => {
  it("an employer can download a report with ID, result, time and a QR link to check again", async () => {
    const v = await api("GET", `/api/verify/${ids.share.certId}?src=qr`);
    assert.match(v.data.reportToken, /^[A-Za-z0-9_-]{24}$/);
    const r = await api("GET", `/api/verify/report/${v.data.reportToken}`); // no login
    assert.equal(r.status, 200);
    assert.equal(r.headers.get("content-type"), "application/pdf");
    assert.match(r.headers.get("content-disposition"), /attachment; filename="verification-report-CERT-/);
    const text = await pdfText(r.data);
    for (const s of [ids.share.certId, "VALID", "Verified at", "QR code scan", `http://verify.test/verify/${ids.share.certId}`, "Check again"]) {
      assert.ok(text.includes(s), `report should include "${s}"\n${text}`);
    }
    assert.ok(!text.includes("Asha Rao") && !text.includes("21CS045"), "no personal details");
    const doc = await PDFDocument.load(r.data);
    assert.ok(doc.getKeywords().includes(ids.share.certId));
  });

  it("the report records a hash mismatch and a not-found check", async () => {
    const form = new FormData();
    form.append("file", new Blob([await samplePdf("edited")], { type: "application/pdf" }), "x.pdf");
    form.append("certId", ids.share.certId);
    const m = await api("POST", "/api/verify/pdf", { form });
    const t1 = await pdfText((await api("GET", `/api/verify/report/${m.data.reportToken}`)).data);
    assert.ok(t1.includes("HASH MISMATCH") && t1.includes("did NOT match"), t1);

    const n = await api("GET", "/api/verify/CERT-0000-0000-0000-0000");
    const t2 = await pdfText((await api("GET", `/api/verify/report/${n.data.reportToken}`)).data);
    assert.ok(t2.includes("NOT FOUND") && t2.includes("CERT-0000-0000-0000-0000"), t2);
  });

  it("report tokens are unguessable and stored only as hashes", async () => {
    const v = await api("GET", `/api/verify/${ids.share.certId}`);
    const [[row]] = await db.query("SELECT report_token_hash FROM verification_logs ORDER BY id DESC LIMIT 1");
    assert.equal(row.report_token_hash, sha256(v.data.reportToken));
    assert.equal((await api("GET", `/api/verify/report/${"x".repeat(24)}`)).status, 404);
    assert.equal((await api("GET", "/api/verify/report/..%2F..%2Fetc")).status, 404);
  });
});

describe("Admin dashboard and analytics (6.12)", () => {
  const NEW_COURSE = "Diploma in Blockchain Analytics";
  const count = async (sql, p = []) => Number((await db.query(sql, p))[0][0].n);

  it("totals match the records", async () => {
    const a = await api("GET", "/api/admin/analytics", { token: tokens.admin1 });
    assert.equal(a.status, 200, JSON.stringify(a.data));
    const t = a.data.totals;
    assert.equal(t.issued, await count("SELECT COUNT(*) n FROM certificates WHERE issued_at IS NOT NULL"));
    assert.equal(t.active, await count("SELECT COUNT(*) n FROM certificates WHERE status = 'issued'"));
    assert.equal(t.revoked, await count("SELECT COUNT(*) n FROM certificates WHERE status = 'revoked'"));
    assert.equal(t.superseded, await count("SELECT COUNT(*) n FROM certificates WHERE status = 'superseded'"));
    assert.equal(t.pending, await count("SELECT COUNT(*) n FROM certificates WHERE status = 'pending_approval'"));
    assert.equal(t.rejected, await count("SELECT COUNT(*) n FROM certificates WHERE status = 'rejected'"));
    assert.equal(t.verifications, await count("SELECT COUNT(*) n FROM verification_logs"));
    assert.equal(t.mismatched, await count("SELECT COUNT(*) n FROM verification_logs WHERE result = 'hash_mismatch'"));
    assert.ok(t.pending > 0 && t.revoked > 0 && t.mismatched > 0, "earlier tests created each kind");
    assert.equal(a.data.daily.length, 30);
    // everything in these tests happened today, so the 30-day period equals the totals
    assert.equal(a.data.period.issued, t.issued);
    assert.equal(a.data.period.verifications, t.verifications);
    assert.equal(a.data.daily.reduce((s, d) => s + d.verifications, 0), t.verifications);
    assert.ok(a.data.courseOptions.includes("B.Tech Computer Science"));
  });

  it("issuing, verifying and revoking update the totals, the day and the course", async () => {
    const before = (await api("GET", "/api/admin/analytics", { token: tokens.admin1 })).data;
    const c = await issue({ ...ASHA, studentId: "22EC010", studentName: "Ravi Kumar", course: NEW_COURSE, academicYear: "2025" }, "faculty2", "admin2");
    await api("GET", `/api/verify/${c.certId}?src=qr`);
    const form = new FormData();
    form.append("file", new Blob([await samplePdf("forged")], { type: "application/pdf" }), "x.pdf");
    form.append("certId", c.certId);
    await api("POST", "/api/verify/pdf", { form });
    assert.equal((await api("POST", `/api/admin/certificates/${c.id}/revoke`, { token: tokens.admin1, json: { reason: "Test" } })).status, 200);
    ids.analyticsCert = c;

    const after = (await api("GET", "/api/admin/analytics", { token: tokens.admin1 })).data;
    assert.equal(after.totals.issued, before.totals.issued + 1);
    assert.equal(after.totals.revoked, before.totals.revoked + 1);
    assert.equal(after.totals.verifications, before.totals.verifications + 2);
    assert.equal(after.totals.mismatched, before.totals.mismatched + 1);
    const today = after.daily.at(-1), todayBefore = before.daily.at(-1);
    assert.equal(today.issued, todayBefore.issued + 1);
    assert.equal(today.revoked, todayBefore.revoked + 1);
    assert.equal(today.mismatched, todayBefore.mismatched + 1);
    assert.equal(after.period.methods.qr, before.period.methods.qr + 1);

    const course = after.courses.find((x) => x.course === NEW_COURSE);
    assert.deepEqual(
      { s: course.submitted, i: course.issued, r: course.revoked, v: course.verifications, m: course.mismatched, p: course.pending },
      { s: 1, i: 1, r: 1, v: 2, m: 1, p: 0 });

    const only = (await api("GET", `/api/admin/analytics?course=${encodeURIComponent(NEW_COURSE)}`, { token: tokens.admin1 })).data;
    assert.equal(only.totals.issued, 1);
    assert.equal(only.totals.verifications, 2);
    assert.deepEqual(only.courses.map((x) => x.course), [NEW_COURSE]);
  });

  it("days follow the institution's time zone (Asia/Kolkata)", async () => {
    // 20:00 UTC on 10 March 2025 is 01:30 on 11 March in India
    await db.query("INSERT INTO verification_logs (cert_id, method, result, created_at) VALUES ('CERT-TZ', 'id', 'not_found', '2025-03-10 20:00:00')");
    const on11 = (await api("GET", "/api/admin/analytics?from=2025-03-11&to=2025-03-11", { token: tokens.admin1 })).data;
    const on10 = (await api("GET", "/api/admin/analytics?from=2025-03-10&to=2025-03-10", { token: tokens.admin1 })).data;
    assert.equal(on11.period.verifications, 1);
    assert.equal(on11.daily[0].notFound, 1);
    assert.equal(on10.period.verifications, 0);
  });

  it("checks dates and permissions", async () => {
    assert.equal((await api("GET", "/api/admin/analytics?from=2025-02-10&to=2025-01-01", { token: tokens.admin1 })).status, 400);
    assert.equal((await api("GET", "/api/admin/analytics?from=10-02-2025", { token: tokens.admin1 })).status, 400);
    assert.equal((await api("GET", "/api/admin/analytics", { token: tokens.faculty1 })).status, 403);
    assert.equal((await api("GET", "/api/admin/analytics", { token: tokens.asha })).status, 403);
    assert.equal((await api("GET", "/api/admin/reports/audit.csv", { token: tokens.faculty1 })).status, 403);
    const week = await api("GET", "/api/admin/analytics?days=7", { token: tokens.admin1 });
    assert.equal(week.data.daily.length, 7);
    assert.equal(week.data.to, require("../src/services/time").today());
    assert.equal((await api("GET", "/api/admin/analytics?days=0", { token: tokens.admin1 })).status, 400);
    assert.equal((await api("GET", "/api/admin/analytics?days=abc", { token: tokens.admin1 })).status, 400);
    const courses = await api("GET", "/api/admin/courses", { token: tokens.admin1 });
    assert.ok(courses.data.includes(NEW_COURSE));
  });

  it("search and filters", async () => {
    const q = (u) => api("GET", u, { token: tokens.admin1 }).then((r) => r.data);
    const byCourse = await q(`/api/admin/certificates?course=${encodeURIComponent(NEW_COURSE)}&status=revoked`);
    assert.deepEqual(byCourse.map((c) => c.id), [ids.analyticsCert.id]);
    const high = await q("/api/admin/certificates?risk=high");
    assert.ok(high.length > 0 && high.every((c) => c.risk_level === "high"));
    assert.equal((await q("/api/admin/certificates?from=2020-01-01&to=2020-12-31")).length, 0);
    assert.equal((await api("GET", "/api/admin/certificates?status=bogus", { token: tokens.admin1 })).status, 400);

    const mism = await q("/api/admin/verification-logs?result=hash_mismatch");
    assert.ok(mism.length > 0 && mism.every((v) => v.result === "hash_mismatch"));
    const links = await q("/api/admin/verification-logs?method=link");
    assert.ok(links.length > 0 && links.every((v) => v.method === "link" && v.via_share_link === 1));
    const one = await q(`/api/admin/verification-logs?certId=${ids.analyticsCert.certId}`);
    assert.equal(one.length, 2);
    const audits = await q("/api/admin/audit-logs?action=certificate.");
    assert.ok(audits.length > 0 && audits.every((a) => a.action.startsWith("certificate.")));
    const shares = await q("/api/admin/audit-logs?action=share_link.");
    assert.ok(shares.length >= 2 && shares.every((a) => a.action.startsWith("share_link.")));
    assert.equal((await q("/api/admin/audit-logs?action=%25")).length, 0); // % is literal, not a wildcard
  });

  it("downloadable CSV reports", async () => {
    const r = await api("GET", `/api/admin/reports/certificates.csv?course=${encodeURIComponent(NEW_COURSE)}`, { token: tokens.admin1 });
    assert.equal(r.status, 200);
    assert.match(r.headers.get("content-type"), /^text\/csv/);
    assert.match(r.headers.get("content-disposition"), /certichain-certificates-\d{4}-\d{2}-\d{2}\.csv/);
    const lines = r.data.toString("utf8").replace(/^﻿/, "").trim().split("\r\n");
    assert.equal(lines.length, 2);
    assert.match(lines[0], /^Submission #,Certificate ID,Status,/);
    assert.ok(lines[1].includes(ids.analyticsCert.certId) && lines[1].includes("revoked"));

    const daily = (await api("GET", "/api/admin/reports/daily.csv?from=2025-03-01&to=2025-03-31", { token: tokens.admin1 })).data.toString();
    assert.equal(daily.trim().split("\r\n").length, 32); // header + 31 days
    const ver = (await api("GET", "/api/admin/reports/verifications.csv?result=hash_mismatch", { token: tokens.admin1 })).data.toString();
    assert.ok(ver.split("\r\n").slice(1).filter(Boolean).every((l) => l.includes("Hash mismatch")));
    for (const kind of ["courses", "audit"]) {
      assert.equal((await api("GET", `/api/admin/reports/${kind}.csv`, { token: tokens.admin1 })).status, 200);
    }
    assert.equal((await api("GET", "/api/admin/reports/passwords.csv", { token: tokens.admin1 })).status, 400);
    const [[a]] = await db.query("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'report.downloaded'");
    assert.ok(a.n >= 5);
  });

  it("CSV cells cannot run as spreadsheet formulas", () => {
    const { cell } = require("../src/services/reports");
    assert.equal(cell("=HYPERLINK(\"http://x\")"), "\"'=HYPERLINK(\"\"http://x\"\")\"");
    assert.equal(cell("+1"), "'+1");
    assert.equal(cell("@SUM(A1)"), "'@SUM(A1)");
    assert.equal(cell("Rao, Asha"), "\"Rao, Asha\"");
    assert.equal(cell(null), "");
  });
});
