# CertiChain: Blockchain-Based Educational Certificate Verification

An institution issues academic certificates and anyone can check them. Faculty submit certificates, a
different admin approves them, and on approval the system produces the final PDF **with its QR code already
embedded**, takes the SHA-256 hash of that exact file and records the hash on an Ethereum smart contract.
Students download and share their certificates. Employers scan the QR code, open a share link or type the
certificate ID to see the official record, and can upload a PDF to check that it is the registered original.

Based on the paper *"An Efficient Blockchain based approach to educational credential verification"* (ICETEMS
2026, IEEE, DOI 10.1109/ICETEMS66917.2026.11469622), rebuilt to the project's development requirements.

## Contents

1. [Features](#1-features)
2. [What you need](#2-what-you-need)
3. [Set up and run](#3-set-up-and-run)
4. [Using the system](#4-using-the-system)
5. [Tests and evaluation](#5-tests-and-evaluation)
6. [How it works](#6-how-it-works)
7. [Project structure](#7-project-structure)
8. [Troubleshooting](#8-troubleshooting)
9. [Limitations and future work](#9-limitations-and-future-work)

---

## 1. Features

| Requirement | What the system does |
|---|---|
| Separate submission and approval (6.1) | Faculty submit; a **different** admin approves or rejects (a reason is required). Nobody approves their own submission. |
| QR before hash (6.2) | Random ID → QR link → QR stamped on the final PDF → SHA-256 of that file. Nothing changes the PDF afterwards. |
| Privacy (6.3) | Names, student IDs, marks and PDFs stay off-chain. PDFs are encrypted (AES-256-GCM) under random file names. |
| Blockchain record (6.4) | Certificate ID, final-PDF hash, metadata hash, issuer, time and status. Only authorised institution accounts can write. |
| Student dashboard and share links (6.5) | Download the PDF; create share links with chosen details and an expiry; cancel them; see how often they were opened. |
| Public verification (6.6) | No login. Verify by QR, link or ID; optionally upload a PDF for a hash comparison. |
| Random certificate ID (6.7) | `CERT-XXXX-XXXX-XXXX-XXXX`, 80 random bits, never derived from student data. |
| Revocation and reissue (6.8) | Revoke with a reason; a correction gets a new ID and the old certificate becomes Superseded, with history kept. |
| OCR (6.9) | Reads name, ID, course, year and result from PDFs and scans, with a confidence for each; faculty correct them before submitting. |
| AI suspicious-certificate check (6.10) | Risk level with reasons (mismatches, duplicates, unusual dates, missing fields, format). Advisory only: it never decides. |
| Bulk upload (6.11) | Many files plus a CSV; each certificate processed and approved separately; failed rows can be fixed and retried. |
| Admin dashboard (6.12) | Totals, date-wise and course-wise summaries, search, filters and CSV reports. |
| History and audit (6.13) | Every verification (ID, time, method, result) and every admin action (who, what, when). |
| Notifications and report (6.14) | Students are notified of issue, revocation and reissue; employers download a PDF verification report with a QR to check again. |

## 2. What you need

| Software | Version | Check |
|---|---|---|
| [Node.js](https://nodejs.org) | **22.13 or later** (22 LTS). Node 20 is not supported: the PDF reader used by OCR needs Node 22. | `node -v` |
| [MySQL](https://dev.mysql.com/downloads/mysql/) | 8.0 or 8.4 | `mysql --version` |
| Git | any | `git --version` |
| A browser | Chrome, Edge or Firefox | |

No wallet, cryptocurrency or internet blockchain is needed: development runs on a local Hardhat chain, and the
backend signs blockchain transactions with the institution's key. MySQL can also run with
`docker compose up -d` from this folder if Docker is available.

## 3. Set up and run

### 3.1 Install

```bash
git clone <repository-url> certichain
cd certichain
cd blockchain && npm install && cd ..
cd backend    && npm install && cd ..
cd frontend   && npm install && cd ..
```

### 3.2 Create the databases

In MySQL (as root), create a database for the app and one for the tests, and a user for both:

```sql
CREATE DATABASE certichain      CHARACTER SET utf8mb4;
CREATE DATABASE certichain_test CHARACTER SET utf8mb4;
CREATE USER 'certichain'@'localhost' IDENTIFIED BY 'choose-a-password';
GRANT ALL ON certichain.*      TO 'certichain'@'localhost';
GRANT ALL ON certichain_test.* TO 'certichain'@'localhost';
```

### 3.3 Configure the backend

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

- `DB_PASSWORD`: the password from 3.2.
- `DB_SSL_CA`: MySQL 8.4 only accepts passwords over TLS. For a local server, point this at `<mysql data folder>/ca.pem`.
- `JWT_SECRET` and `FILE_ENCRYPTION_KEY`: generate each with
  `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
  **Keep `FILE_ENCRYPTION_KEY` safe: stored certificates cannot be decrypted without it.**
- `INSTITUTION_NAME`, `INSTITUTION_TIMEZONE` (for example `Asia/Kolkata`) and, optionally, `STUDENT_ID_PATTERN`.

The other settings have working defaults for local development (see the comments in `.env.example`).

### 3.4 Start everything (three terminals)

```bash
# Terminal 1: local blockchain (keep it open)
cd blockchain && npx hardhat node

# Terminal 2: deploy the contract, create the tables and the first accounts, start the API
cd blockchain && npm run deploy:local
cd ../backend
npm run db:init
npm run create-user -- --role admin   --name "Admin One"   --email admin1@college.edu  --password "change-me-1"
npm run create-user -- --role admin   --name "Admin Two"   --email admin2@college.edu  --password "change-me-2"
npm run create-user -- --role faculty --name "Dr. Faculty" --email faculty@college.edu --password "change-me-3"
npm start                                  # http://localhost:5000

# Terminal 3: the website
cd frontend && npm run dev                 # open http://localhost:5173
```

Create **two** admins: the admin who requests a correction cannot also approve it. Students can register
themselves on the website; an admin activates them under **Users**. To create a student directly, add
`--role student --student-id 21CS045`.

**Each time you restart the Hardhat node** its chain starts empty, so run `npm run deploy:local` again and
reset the database (`DROP` and re-create the `certichain` database, then `npm run db:init` and the users).
Otherwise old certificates in the database no longer exist on chain and verify as Not found.

## 4. Using the system

| Role | Pages | What they do |
|---|---|---|
| **Faculty** | Submit & track | Upload one certificate (OCR fills the form, faculty check it, run the AI check, submit) or many at once with a CSV; follow each submission. |
| **Admin** | Dashboard, Approvals, Certificates, Users, History | Review details, the uploaded file, OCR readings and AI risk reasons; approve or reject; revoke or correct; manage accounts; view analytics, history and reports. |
| **Student** | My certificates | Download PDFs, copy the verification link, create and cancel share links, read notifications. |
| **Employer / anyone** | Verify (no login) | Scan the QR, open a share link or enter the ID; optionally upload the PDF; download a verification report. |

Verification results: **Valid**, **Hash mismatch** (the uploaded file is not byte-for-byte the registered
original, which is not by itself proof of fraud), **Revoked**, **Superseded** (replaced by a corrected
certificate) and **Not found**. The public page only shows the details in `PUBLIC_FIELDS`. Student ID and marks
are hidden unless the student shares them through a share link.

The full API is listed in [backend/README.md](backend/README.md).

## 5. Tests and evaluation

```bash
cd blockchain && npx hardhat test     # smart contract: 11 tests
cd backend    && npm test             # end-to-end API tests: 61 tests (needs MySQL + the Hardhat node; wipes certichain_test)
cd backend    && npm run evaluate     # evaluation with genuine, modified, large and multiple certificates
```

`npm run evaluate` runs the whole system through its API and writes the measured results to
[evaluation/results/RESULTS.md](evaluation/results/RESULTS.md). It covers:

- genuine PDFs and scans, issued and verified, with the printed QR decoded from each final PDF;
- nine kinds of modified PDF;
- files up to the 10 MB limit;
- a bulk batch with concurrent verification load;
- revocation, correction and a tampered database record;
- a scan of every blockchain transaction for personal data;
- gas per operation;
- a table mapping each section 11 testing requirement to the automated tests that confirm it.

See [evaluation/README.md](evaluation/README.md).

## 6. How it works

```
 Faculty ──upload──► Backend API (Express) ──► OCR (pdf.js / Tesseract) + AI risk rules
                         │
 Admin ──approve──►  1. random certificate ID       2. QR link  ─┐
                     3. QR stamped on the final PDF  ◄───────────┘
                     4. SHA-256(final PDF) + metadata hash
                     5. PDF encrypted (AES-256-GCM) ──► file storage
                     6. issueCertificate(id, pdfHash, metadataHash) ──► Smart contract (Ethereum)
                     7. MySQL record marked issued, student notified
                         │
 Student ◄── dashboard, download, share links
 Employer ── QR / link / ID ──► official record from MySQL, checked against the chain's metadata hash
          └─ optional PDF upload ──► SHA-256 compared with the on-chain PDF hash ──► result + report
```

- **The QR is part of the hashed file.** Hashing the final PDF, QR included, means verification hashes exactly the
  file the student received. This fixes the base paper's mismatch, where issue and verification hashed different
  data.
- **Two verification routes.** Looking up the ID shows the official record and status. Uploading a PDF proves
  byte-level identity. A re-saved or re-scanned genuine file fails the second route but passes the first.
- **Database tampering is detected.** The chain stores a hash of the canonical certificate record. If someone edits
  the database, the public page reports a record-integrity mismatch and hides the details.
- **Off-chain privacy.** The chain stores only the ID, hashes, issuer, times and status (see 6.3).

## 7. Project structure

```
certichain/
├── blockchain/
│   ├── contracts/CertificateRegistry.sol   issuer roles, issue / revoke / reissue (supersede), verify
│   ├── test/                               contract tests
│   └── scripts/deploy.js · benchmark.js    deployment; raw contract benchmark
├── backend/
│   ├── src/routes/                         auth, faculty, admin, student, public verify
│   ├── src/services/                       certificates, pdf (QR), hashing, chain, storage (encryption),
│   │                                       ocr, fieldParser, risk, bulk, shareLinks, report, analytics, reports
│   ├── sql/schema.sql · sql/migrations/    MySQL schema and upgrades
│   ├── test/e2e.test.js                    end-to-end tests
│   └── scripts/                            init-db, create-user, evaluate
├── frontend/src/                           React app: pages for each role, public verify and share pages
├── evaluation/                             evaluation method and generated results
├── docker-compose.yml                      optional MySQL container
├── storage-server/                         version 1 file server (not used by version 2)
└── mini-blockchain/                        the base paper's hash-linked JSON chain, kept for comparison
```

## 8. Troubleshooting

| Problem | Fix |
|---|---|
| `Missing required environment variable` | Copy `backend/.env.example` to `backend/.env` and fill it in (3.3). |
| `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` or `ER_ACCESS_DENIED` from MySQL | Set `DB_SSL_CA` to the server's `ca.pem` (or `DB_SSL=true` for a managed database), and check the user and password. |
| `Contract file not found` or the health check shows a blockchain error | Start `npx hardhat node`, then `npm run deploy:local`, then restart the backend. |
| Every certificate verifies as Not found after a restart | The Hardhat chain was reset. Redeploy and reset the database (3.4). |
| `Promise.withResolvers is not a function` or OCR fails to start | You are on Node 20. Install Node 22.13 or later. |
| Times are shifted by several hours | The backend stores UTC; set `INSTITUTION_TIMEZONE` for issue dates and the dashboard. |
| `Too many requests` | Rate limits protect login and verification; wait 15 minutes, or raise `AUTH_RATE_LIMIT` / `VERIFY_RATE_LIMIT` for testing. |

Check the backend with <http://localhost:5000/api/health>.

## 9. Limitations and future work

- **Byte-level hashing.** Any change to the file, even a harmless re-save, gives Hash mismatch. The official-record
  route and the explanation on the page handle this; perceptual or content-based comparison is future work.
- **The AI check is a rule-based expert system with fuzzy matching**, not a trained model. Its value is in clear
  reasons; a learned model would need a labelled dataset of genuine and forged certificates.
- **Key management.** The institution's signing key is in the backend's environment. Production use needs a
  hardware security module or a cloud key service, and a multi-signature owner for the contract.
- **Gas on public networks.** About 125,000 gas per issue (see the evaluation results) is cheap on Polygon or a
  Layer-2 network, but noticeable on the Ethereum mainnet. Batching certificates under a Merkle root would cut this.
- **OCR accuracy** depends on scan quality. Faculty always review the values, and low-confidence fields are flagged.
- **Deployment.** For a public network, deploy the contract with `npm run deploy:sepolia` (see
  `blockchain/.env.example`), point `RPC_URL` and `INSTITUTION_PRIVATE_KEY` at it, and host the API, MySQL and
  the built frontend (`npm run build`) on a server with HTTPS.
