// Central configuration, read from environment variables (see .env.example).
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });

function required(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required environment variable ${name} (see backend/.env.example)`);
  return v;
}

// TLS to MySQL. DB_SSL_CA pins the server's CA certificate (for a local MySQL 8.4 this is
// <datadir>/ca.pem). Auto-generated server certificates don't carry the host name, so only the
// CA chain is checked. Without TLS the MySQL driver refuses to send the password.
function dbSsl() {
  if (process.env.DB_SSL_CA) {
    const fs = require("fs");
    return { ca: fs.readFileSync(process.env.DB_SSL_CA), checkServerIdentity: () => undefined };
  }
  if (process.env.DB_SSL === "true") return {};
  return undefined;
}

const config = {
  port: Number(process.env.PORT || 5000),
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  db: {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "certichain",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "certichain",
    ssl: dbSsl(),
  },
  jwtSecret: required("JWT_SECRET"),
  // Optional code that must be entered on the website's first-run page to create the first admin
  setupCode: process.env.SETUP_CODE || "",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "8h",
  // 32-byte key as 64 hex chars, used for AES-256-GCM encryption of stored certificate files
  fileKey: Buffer.from(required("FILE_ENCRYPTION_KEY"), "hex"),
  storageDir: path.resolve(__dirname, "..", process.env.STORAGE_DIR || "storage"),
  maxUploadBytes: Number(process.env.MAX_UPLOAD_MB || 10) * 1024 * 1024,
  // QR codes point here: `${publicVerifyUrl}/<certId>?src=qr`
  publicVerifyUrl: (process.env.PUBLIC_VERIFY_URL || "http://localhost:5173/verify").replace(/\/+$/, ""),
  // Student share links: `${publicShareUrl}/<token>`. Defaults to the verify URL with /verify -> /share.
  publicShareUrl: (process.env.PUBLIC_SHARE_URL || "").replace(/\/+$/, "") || null,
  institutionName: process.env.INSTITUTION_NAME || "Demo College of Engineering",
  // Time zone used for the certificate's issue date (e.g. Asia/Kolkata); defaults to this server's zone
  timeZone: process.env.INSTITUTION_TIMEZONE || Intl.DateTimeFormat().resolvedOptions().timeZone,
  chain: {
    rpcUrl: process.env.RPC_URL || "http://127.0.0.1:8545",
    privateKey: required("INSTITUTION_PRIVATE_KEY"),
    contractFile: path.resolve(__dirname, "..", process.env.CONTRACT_FILE || "contract/CertificateRegistry.json"),
  },
  // Optional regex the institution's student IDs follow (used by the risk check), e.g. ^\d{2}[A-Z]{2,4}\d{3}$
  studentIdPattern: process.env.STUDENT_ID_PATTERN ? new RegExp(process.env.STUDENT_ID_PATTERN) : null,
  ocr: {
    // Offline English model shipped by @tesseract.js-data/eng (no download at run time)
    langPath: path.join(path.dirname(require.resolve("@tesseract.js-data/eng/package.json")), "4.0.0_best_int"),
    timeoutMs: Number(process.env.OCR_TIMEOUT_MS || 90000),
  },
  bulkMaxItems: Number(process.env.BULK_MAX_ITEMS || 200),
  // Official details shown on the public verification page. Student ID and marks/result are
  // private by default (security rule: public QR verification must not reveal private data).
  publicFields: (process.env.PUBLIC_FIELDS || "studentName,course,academicYear,institution,issueDate")
    .split(",").map((s) => s.trim()).filter(Boolean),
};

if (!config.publicShareUrl) {
  config.publicShareUrl = /\/verify$/.test(config.publicVerifyUrl)
    ? config.publicVerifyUrl.replace(/\/verify$/, "/share")
    : `${config.publicVerifyUrl}/share`;
}

if (config.fileKey.length !== 32) throw new Error("FILE_ENCRYPTION_KEY must be 64 hex characters (32 bytes)");

module.exports = config;
