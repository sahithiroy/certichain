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
3. [Set up and run (step by step)](#3-set-up-and-run-step-by-step)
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

Install these once. The commands in the last column check that each one works: run them in a terminal
(Windows: **PowerShell**; macOS/Linux: **Terminal**).

| Software | Version | Where to get it | Check |
|---|---|---|---|
| Node.js | **22.13 or later** (choose the "22 LTS" or newer installer) | <https://nodejs.org> | `node -v` prints `v22.x.x` or higher |
| Git | any | <https://git-scm.com/downloads> | `git --version` |
| MySQL 8.4 | **either** through Docker (option A, easiest) **or** installed directly (option B) | A: [Docker Desktop](https://www.docker.com/products/docker-desktop/) · B: [MySQL Installer](https://dev.mysql.com/downloads/mysql/) | A: `docker --version` · B: `mysql --version` |
| A browser | Chrome, Edge or Firefox | | |

> **Node 20 will not work.** The PDF reader used by OCR needs Node 22.13+. If `node -v` shows v20 or
> older, install Node 22 and open a **new** terminal.

You do **not** need MetaMask, a crypto wallet or an internet blockchain. In development the project runs its
own local blockchain (Hardhat) and the backend signs transactions with a built-in test key.

## 3. Set up and run (step by step)

The first-time setup takes about 15 minutes, and you never have to type SQL or create accounts in the terminal. You will end up with **three terminals open**:

| Terminal | Runs | Address |
|---|---|---|
| 1 | Local blockchain (Hardhat) | http://127.0.0.1:8545 |
| 2 | Backend API (Express) | http://localhost:5000 |
| 3 | Website (React + Vite) | http://localhost:5173 |

Plus MySQL running in the background (Docker or a Windows service).

### Step 1: Download the project

```bash
git clone https://github.com/sahithiroy/certichain.git
cd certichain
```

### Step 2: Install the packages

The project has three parts, each with its own packages. Run these one at a time from the `certichain` folder
(each takes 1–3 minutes):

```bash
cd blockchain
npm install
cd ../backend
npm install
cd ../frontend
npm install
cd ..
```

Warnings during `npm install` are normal. A line starting with `npm error` is not: see
[Troubleshooting](#8-troubleshooting).

### Step 3: Start MySQL

You only need MySQL **running**. You do not create databases, tables or accounts by hand: the backend creates
the database and its tables itself when it starts (Step 7), and all accounts are created on the website
(Steps 9 and 10). Choose **one** option.

#### Option A: Docker (recommended)

1. Start Docker Desktop and wait until it says it is running.
2. In the `certichain` folder run:

   ```bash
   docker compose up -d
   ```

   The first time, this downloads MySQL 8.4 and prepares a MySQL login for the app (user `certichain`, password
   `certichain_dev_password`, already filled in `backend/.env.example`).
3. Wait about 30 seconds, then check it is ready:

   ```bash
   docker logs certichain-mysql 2>&1 | grep "ready for connections"
   ```

   (PowerShell: `docker logs certichain-mysql 2>&1 | Select-String "ready for connections"`.) Repeat until a
   line appears.
4. Copy MySQL's TLS certificate into the backend folder. MySQL 8.4 only accepts passwords over an encrypted
   connection, and the backend uses this file to trust it:

   ```bash
   docker cp certichain-mysql:/var/lib/mysql/ca.pem backend/mysql-ca.pem
   ```

In Step 4 you will set `DB_SSL_CA=mysql-ca.pem`.

#### Option B: MySQL installed on your computer

1. Install MySQL Server 8.4 (on Windows use the MySQL Installer, "Server only"). Remember the **root
   password** you choose during installation: the backend will use it.
2. Make sure MySQL is running (on Windows it runs as the service "MySQL84" and starts automatically).
3. Find MySQL's certificate file `ca.pem` in its data folder. Usual places:
   - Windows: `C:/ProgramData/MySQL/MySQL Server 8.4/Data/ca.pem` (`ProgramData` is a hidden folder)
   - macOS (Homebrew): `/opt/homebrew/var/mysql/ca.pem`
   - Linux: `/var/lib/mysql/ca.pem`

In Step 4 you will set `DB_USER=root`, `DB_PASSWORD` to your root password, and `DB_SSL_CA` to the full path
of `ca.pem` (use forward slashes `/`, even on Windows).

### Step 4: Configure the backend (`backend/.env`)

1. Create the settings file from the example:

   ```bash
   cd backend
   cp .env.example .env
   ```

2. Generate two secret keys. Run this command **twice** and copy each output:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. Open `backend/.env` in an editor and set:

   | Setting | What to put |
   |---|---|
   | `JWT_SECRET` | the first generated key (signs login sessions) |
   | `FILE_ENCRYPTION_KEY` | the second generated key (encrypts stored certificate PDFs). **Keep it safe: stored certificates cannot be opened without it.** |
   | `DB_SSL_CA` | Option A: `mysql-ca.pem` · Option B: the full path of `ca.pem` from Step 3 |
   | `DB_USER`, `DB_PASSWORD` | Option A: leave as they are · Option B: `root` and your MySQL root password |
   | `INSTITUTION_NAME` | your college's name (printed on certificates) |
   | `INSTITUTION_TIMEZONE` | e.g. `Asia/Kolkata` |
   | `SETUP_CODE` | optional; see Step 9. Leave empty on your own computer. |

   Leave everything else as it is. The defaults (ports, blockchain address, Hardhat test key) work for local
   development. `.env` is never committed to Git.

4. Go back to the project folder: `cd ..`

### Step 5: Start the local blockchain (Terminal 1)

```bash
cd blockchain
npx hardhat node
```

It prints `Started HTTP and WebSocket JSON-RPC server at http://127.0.0.1:8545/` and a list of 20 test
accounts. **Leave this terminal open.** Closing it stops the blockchain.

### Step 6: Deploy the smart contract (Terminal 2)

Open a **second** terminal in the `certichain` folder:

```bash
cd blockchain
npm run deploy:local
```

Expected output ends with `Wrote address + ABI to backend/contract/CertificateRegistry.json`. The backend reads
the contract's address from that file.

### Step 7: Start the backend (Terminal 2)

```bash
cd ../backend
npm start
```

On its first start the backend creates the database and all its tables, then starts the API:

```
Created database "certichain"
Applied migration 002_ocr_risk_bulk.sql
Applied migration 003_share_links_reports.sql
Database "certichain" is ready
CertiChain API on http://localhost:5000
```

(With Docker the database already exists, so the first line is missing.) On later starts it only prints the
last two lines, and adds any new tables after you update the project. **Leave it running.**

Check it: open <http://localhost:5000/api/health> in the browser. It should show `"ok": true` and blockchain
details without an `error`.

### Step 8: Start the website (Terminal 3)

Open a **third** terminal in the `certichain` folder:

```bash
cd frontend
npm run dev
```

Open <http://localhost:5173>.

### Step 9: Create the first admin account (website)

A new installation has no accounts. Click **Log in**: because there is no admin yet, the website opens the
**Welcome to CertiChain** setup page (you can also go straight to <http://localhost:5173/setup>).

1. Enter your name, email and a password (8 characters or more), for example `admin1@college.edu`.
2. If you set `SETUP_CODE` in `.env`, type it in the **Setup code** box.
3. Click **Create administrator account**. You are logged in as the admin and taken to the **Users** page.

This page works **only once**. As soon as an admin exists it closes, so nobody else can make themselves admin.
If other people can reach your website before you finish this step (for example on a hosted server), set
`SETUP_CODE` in `.env` first.

### Step 10: Create the other accounts (website)

**Admin and faculty accounts: created by an admin.** On **Users**, use the **Create account** form on the
right: choose the role, enter the name, email and a temporary password, and click **Create account**. The
account is active at once. Create:

- a **second admin** (for example `admin2@college.edu`). A correction (reissue) must be approved by a different
  admin than the one who requested it, so you need two.
- one or more **faculty** accounts (for example `faculty@college.edu`).

Tell each person their temporary password. They can change it under **Account** after logging in.

**Faculty and students can also sign up themselves.** On the website, **Log in → Create an account**, choose
Student (with student ID, for example `21CS045`) or Faculty, and register. The account waits for approval: an
admin opens **Users → Awaiting activation** and clicks **Activate**. (Check that a student ID really belongs
to that student before activating: an active student can download every certificate issued to that ID.)
Nobody can sign up as an admin.

### Step 11: Try the whole workflow

1. **Faculty:** log in as the faculty account, open **Submit & track**, upload a certificate PDF (or PNG/JPG
   scan) for student ID `21CS045`. OCR fills the form: check and correct it, run the AI check, and submit.
2. **Admin:** log out, log in as the first admin, open **Approvals**, review the details, the OCR reading and
   the AI risk reasons, and **Approve**. The final PDF with the QR is created, hashed and recorded on the
   blockchain.
3. **Student:** log in as the student with ID `21CS045`, open **My certificates**, download the PDF and create
   a share link.
4. **Employer:** log out and open **Verify** (no login). Enter the certificate ID: **Valid**. Upload the
   downloaded PDF: **Valid**. Upload any other PDF: **Hash mismatch**. Download the verification report.
   Scanning the QR on the PDF with a phone opens the same page (the phone must be able to reach your computer;
   see `PUBLIC_VERIFY_URL` in `.env`).
5. **Admin:** revoke the certificate and verify again (**Revoked**); or use **Reissue** to correct one, approve
   the correction as the second admin, and the old certificate shows **Superseded**. See the **Dashboard** and
   **History** pages.

### Stopping, and starting again next time

Stop the backend, website and blockchain with **Ctrl + C** in each terminal. Docker's MySQL keeps running
(stop it with `docker compose stop`; start it with `docker compose up -d`).

The local blockchain keeps nothing when it stops, **but the database does**. So each time you start
`npx hardhat node` again, the certificates in the database no longer exist on the chain and would verify as
**Not found**. To start fresh each session:

1. Terminal 1: `cd blockchain` → `npx hardhat node`
2. Terminal 2: `cd blockchain` → `npm run deploy:local`
3. Terminal 2: `cd ../backend` → `npm run db:reset -- --yes` (empties the database: all accounts and
   certificates are deleted) → `npm start` (creates the tables again)
4. Terminal 3: `cd frontend` → `npm run dev`
5. Website: create the first admin again (Step 9) and the other accounts (Step 10).

### Quick reference

| What | Folder | Command |
|---|---|---|
| Start MySQL (Docker) | `certichain` | `docker compose up -d` |
| Start blockchain | `blockchain` | `npx hardhat node` |
| Deploy contract | `blockchain` | `npm run deploy:local` |
| Start backend (also creates / upgrades the database) | `backend` | `npm start` (or `npm run dev` to restart on code changes) |
| Start website | `frontend` | `npm run dev` |
| First admin account | browser | <http://localhost:5173/setup> (only while no admin exists) |
| Other accounts | browser | admin: **Users → Create account**; everyone else: **Create an account** + admin activates |
| Empty the database | `backend` | `npm run db:reset -- --yes` |
| Health check | browser | <http://localhost:5000/api/health> |

For scripts and automation, accounts can still be created from the command line with
`npm run create-user -- --role admin|faculty|student --name "..." --email ... --password "..." [--student-id ...]`
in `backend`.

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
│   └── scripts/                            init-db, reset-db, create-user, evaluate
├── frontend/src/                           React app: pages for each role, public verify and share pages
├── evaluation/                             evaluation method and generated results
├── docker-compose.yml                      optional MySQL container
└── mini-blockchain/                        the base paper's hash-linked JSON chain, kept for comparison
```

## 8. Troubleshooting

| Problem | Fix |
|---|---|
| `Missing required environment variable` | Copy `backend/.env.example` to `backend/.env` and fill it in (Step 4). Run backend commands from the `backend` folder. |
| `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` or `ER_ACCESS_DENIED` from MySQL | Set `DB_SSL_CA` to the server's `ca.pem` (or `DB_SSL=true` for a managed database), and check the user and password. |
| `Contract file not found` or the health check shows a blockchain error | Start `npx hardhat node`, then `npm run deploy:local`, then restart the backend. |
| Every certificate verifies as Not found after a restart | The Hardhat chain was reset. Follow "Stopping, and starting again next time" in section 3. |
| `ENOENT ... ca.pem` | The `DB_SSL_CA` path is wrong. Option A: run the `docker cp` command in Step 3 again. Option B: check the full path, with forward slashes. |
| `ECONNREFUSED 127.0.0.1:3306` | MySQL is not running: `docker compose up -d` (option A) or start the MySQL service (option B). |
| `EADDRINUSE` (port 5000, 5173 or 8545 already in use) | That part is already running in another terminal; close the old one first. |
| The setup page says "Setup is complete" | An admin already exists: log in with it. Lost the password? Run `npm run db:reset -- --yes` in `backend` (deletes everything) and start again. |
| "Your account is awaiting activation" | An admin must activate the account under **Users → Awaiting activation**. |
| `ER_DBACCESS_DENIED_ERROR` or `Unknown database` when the backend starts | The MySQL user may not create the database. Option B: use `DB_USER=root`. Option A: run `docker compose up -d` again. |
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
