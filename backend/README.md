# CertiChain backend (v2)

Express + MySQL API for the revised requirements: accounts and roles, faculty submission →
separate admin approval, final PDF with QR **before** SHA-256 hashing, encrypted file storage,
blockchain records without personal data, public verification, revocation and reissue,
OCR data extraction, an advisory AI suspicious-certificate check, bulk upload, student share
links, an admin dashboard with reports, downloadable verification reports, verification history
and audit log.

## Run locally

You need **Node 22.13+** (the PDF renderer used by OCR, pdfjs-dist 6, does not run on Node 20),
MySQL 8 and the local Hardhat chain. OCR runs offline: the English language data comes from the
`@tesseract.js-data/eng` package, so nothing is downloaded at run time.

```bash
# 1. MySQL: either `docker compose up -d` in the project root, or your own MySQL 8 with
#    databases `certichain` and `certichain_test` and a user that can use both.

# 2. Blockchain (new terminal; keep it running)
cd blockchain && npm install && npx hardhat node
# 3. Deploy the contract (writes backend/contract/CertificateRegistry.json)
cd blockchain && npm run deploy:local

# 4. Backend
cd backend && npm install
cp .env.example .env        # then set JWT_SECRET, FILE_ENCRYPTION_KEY, DB_* (and DB_SSL_CA, see below)
npm start                   # creates the database + tables if needed, then http://localhost:5000

# 5. Frontend (new terminal)
cd frontend && npm install && npm run dev   # http://localhost:5173 (proxies /api to the backend)
```

Pages: `/verify` (public, also reached by QR), `/share/<token>` (public share link), `/login`,
`/register`, `/account`, `/student`, `/faculty`, and for admins `/admin/dashboard`, `/admin`
(approvals), `/admin/certificates`, `/admin/users`, `/admin/history`. Self-registered accounts wait for an admin to activate them under **Users**.

**Accounts:** a new installation has no accounts. While no admin exists, the website's login page opens
`/setup`, which creates the first admin (and needs `SETUP_CODE` if that is set in `.env`); the route closes
for good once an admin exists. That admin creates further admin and faculty accounts on **Users**; faculty and
students can also self-register. `npm run create-user` remains for scripts. `npm run db:reset -- --yes` empties
the database (use it after restarting the Hardhat node).

The Hardhat node keeps everything in memory. Each time you restart it, deploy the contract again
and clear the database tables, because old certificates will no longer exist on chain.

**MySQL TLS:** MySQL 8.4 only accepts passwords over TLS by default. Set `DB_SSL_CA` to the
server's CA certificate (`<mysql datadir>/ca.pem` for a local install), or `DB_SSL=true` for a
managed database whose certificate is publicly trusted.

**Database changes:** `sql/schema.sql` is the base schema; later changes live in
`sql/migrations/NNN_*.sql`. The backend at start-up (and `npm run db:init`, and the test setup) creates the database if it is missing and applies each migration once and
records it in `schema_migrations`, so an existing database is upgraded in place.

**Other settings:** `INSTITUTION_TIMEZONE` (issue dates, e.g. `Asia/Kolkata`; timestamps are stored
in UTC), `STUDENT_ID_PATTERN` (regex the AI check uses for student ID format), `OCR_TIMEOUT_MS`.

## OCR and the AI check (requirements 6.9, 6.10)

- **OCR:** PDFs with a text layer are read directly; scanned PDFs (page 1) and PNG/JPG images go
  through Tesseract. The parser returns each field with a 0–1 confidence. The faculty form is
  prefilled from it, and any field the faculty changed is stored as a correction.
- **AI check:** a rule-based expert system with fuzzy text matching. It compares the entered
  details with the OCR reading and looks for duplicate certificates or files, impossible or
  unusual years, missing institution or wording, an unexpected page count and a malformed student
  ID. The result is a risk level (low / medium / high) with reasons. It is **advisory only**:
  it never approves or rejects; admins see it on the review page.

## Bulk upload (requirement 6.11)

Faculty upload several PDF/PNG/JPG files plus an optional CSV (`file, student_id, student_name,
course, academic_year, result`). Each file is processed separately in a background queue: CSV
values win, and OCR fills missing fields when its confidence is at least 0.5. Each valid file
becomes its own submission in the approval queue; a failed row shows its reason and can be fixed
and retried. Batches interrupted by a restart resume when the server starts.

## Tests

```bash
npx hardhat test   # in blockchain/: contract tests
npm test           # in backend/: end-to-end tests (needs MySQL + `npx hardhat node`; wipes certichain_test)
```

## Issue order (requirement 6.2)

When an admin approves a submission, the backend:

1. generates a random certificate ID (`CERT-XXXX-XXXX-XXXX-XXXX`, 80 random bits, never derived from student data)
2. builds the QR link `PUBLIC_VERIFY_URL/<id>?src=qr`
3. stamps the QR and ID onto the faculty's PDF, or onto a PNG/JPG scan turned into a PDF, and saves the **final** PDF
4. computes SHA-256 of those exact bytes, plus a metadata hash of the canonical certificate record
5. encrypts the PDF (AES-256-GCM) and stores it under a random file name
6. records `certId, pdfHash, metadataHash, issuer, time, status` on chain
7. marks the certificate issued and notifies the student

Nothing modifies the PDF after step 4. Downloads are decrypted, and their hash is checked again before
they are sent.

## Share links, reports and the dashboard (requirements 6.5, 6.12, 6.14)

- **Share links:** a student picks which details a link shows and an expiry (1 day to 1 year),
  and can cancel it. Tokens are 192 random bits. The database keeps the token's SHA-256 for
  lookup and an AES-GCM encrypted copy, so the student can copy the link again; the plain token is
  never stored. Each opening counts as a view and is logged as a `link` verification.
- **Verification report:** every check returns a random report token. `GET /api/verify/report/<token>`
  gives a PDF with the certificate ID, result, verification time, method and a QR code to check
  again. It contains no personal student details.
- **Dashboard:** all-time totals (issued, verified, revoked, hash mismatches, pending approval),
  plus date-wise and course-wise summaries for a period. Days follow `INSTITUTION_TIMEZONE`.
  CSV reports (`daily`, `courses`, `certificates`, `verifications`, `audit`) take the same
  filters; cells that could run as spreadsheet formulas are neutralised, and each download is
  written to the audit log.

## API

| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | anyone | student/faculty sign-up (account starts **pending**) |
| GET | `/api/auth/setup` | anyone | `{ needsSetup, codeRequired }`: true while no admin exists |
| POST | `/api/auth/setup` | anyone, **only while no admin exists** | `{ name, email, password, setupCode? }`: creates the first admin, returns JWT |
| POST | `/api/auth/login` | anyone | returns JWT |
| GET | `/api/auth/me` · POST `/api/auth/change-password` | logged in | account |
| POST | `/api/faculty/certificates` | faculty | multipart: `file` + `studentId, studentName, course, academicYear, result` |
| POST | `/api/faculty/certificates/draft` | faculty | multipart `file`: OCR the file and return a draft with prefilled fields |
| POST | `/api/faculty/certificates/:id/risk-check` | faculty | run the AI check on the draft's current details |
| POST | `/api/faculty/certificates/:id/submit` · DELETE `/:id` | faculty | submit or discard a draft |
| GET | `/api/faculty/certificates[/:id]` · `/:id/source` | faculty | own submissions (drafts included), status, uploaded file |
| POST | `/api/faculty/batches` | faculty | multipart `files[]` + optional `manifest` (CSV): bulk upload |
| GET | `/api/faculty/batches[/:id]` | faculty | batch progress and per-row results |
| POST | `/api/faculty/batches/:id/items/:itemId/retry` | faculty | corrected fields (+ optional `file`) for a failed row |
| GET | `/api/admin/certificates?status=&course=&risk=&from=&to=&search=` | admin | list / search / filter (dates: submitted, local) |
| GET | `/api/admin/certificates/:id` | admin | details, approval history, files, linked certificates, OCR reading, AI risk |
| GET | `/api/admin/certificates/:id/file/source\|final` | admin | view uploaded / issued file |
| POST | `/api/admin/certificates/:id/approve` | admin ≠ submitter | issue (steps above) |
| POST | `/api/admin/certificates/:id/reject` | admin ≠ submitter | `{ reason }` required |
| POST | `/api/admin/certificates/:id/revoke` | admin | `{ reason }` required |
| POST | `/api/admin/certificates/:id/reissue` | admin | corrected fields + `reason` (+ optional `file`) → new submission; a **different** admin approves; old becomes Superseded |
| GET/POST/PATCH | `/api/admin/users` | admin | list, create, activate/disable accounts |
| GET | `/api/admin/verification-logs?from=&to=&result=&method=&certId=&course=` | admin | verification history |
| GET | `/api/admin/audit-logs?from=&to=&action=&userId=` | admin | audit log (`action` is a prefix, e.g. `certificate.`) |
| GET | `/api/admin/analytics?from=&to=` or `?days=30`, `&course=` | admin | dashboard totals, daily and course summaries |
| GET | `/api/admin/reports/<kind>.csv` | admin | CSV: `daily`, `courses`, `certificates`, `verifications`, `audit` (same filters) |
| GET | `/api/admin/courses` | admin | course names for filters |
| GET | `/api/student/certificates` | student | own issued certificates |
| GET | `/api/student/certificates/:certId/pdf` | student (owner) | download final PDF |
| GET | `/api/student/notifications` | student | issued / revoked / reissued notices |
| POST | `/api/student/certificates/:certId/share-links` | student (owner) | `{ fields: [...], expiresInDays }` → new share link |
| GET | `/api/student/share-links` · POST `/:id/cancel` | student | own links with state and view count · cancel |
| GET | `/api/verify/:certId?src=qr\|link` | **public** | official record and status |
| POST | `/api/verify/pdf` | **public** | multipart `file` (+ optional `certId` or `shareToken`): hash comparison |
| GET | `/api/verify/share/:token` | **public** | open a share link: status + the details the student chose |
| GET | `/api/verify/report/:token` | **public** | PDF verification report for an earlier check |

Verification results: `valid`, `hash_mismatch`, `revoked`, `superseded`, `not_found`. The public
response only includes the fields in `PUBLIC_FIELDS`. Student ID and result/marks are hidden by
default. If the database record no longer matches its on-chain metadata hash, the response
reports `recordIntegrity: "mismatch"` and hides the details.
