# CertiChain: Blockchain-Based Educational Certificate Verification

An institution issues academic certificates and anyone can check them. Faculty submit certificates, a
different admin approves them, and on approval the system produces the final PDF **with its QR code already
embedded**, takes the SHA-256 hash of that exact file and records the hash on an Ethereum smart contract.
Students download and share their certificates. Employers scan the QR code, open a share link or type the
certificate ID to see the official record, and can upload a PDF to check that it is the registered original.

Based on the paper *"An Efficient Blockchain based approach to educational credential verification"* (ICETEMS
2026, IEEE, DOI 10.1109/ICETEMS66917.2026.11469622), rebuilt to the project's development requirements.

**Quick start:** set up once ([section 3, Part A](#part-a-one-time-setup)), start the project
([Part B](#part-b-start-the-project-every-time)), then register the first admin at
**<http://localhost:5173/setup>** ([Part C](#part-c-register-as-the-admin-first-account)).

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

| Software | Version |
|---|---|
| Node.js | **22.13 or later** (Node 20 does not work: the OCR needs 22) |
| Git | any |
| MySQL Server | 8.4, installed directly or through Docker |
| A browser | Chrome, Edge or Firefox |

You do **not** need MetaMask, a crypto wallet or an internet blockchain. In development the project runs its
own local blockchain (Hardhat) and the backend signs transactions with a built-in test key. Installation
details are in [Part A of section 3](#part-a-one-time-setup).

## 3. Set up and run (step by step)

Follow the parts **in order**. Part A is done once per computer (about 20 minutes). Part B is done every time
you want to use the project (about 3 minutes). You never type SQL and never create accounts in the terminal:
the backend creates its own database, and every account is created on the website.

When everything is running you have these windows open:

| Window | Runs | Address | Must stay open |
|---|---|---|---|
| MySQL | Database | 127.0.0.1:3306 | only if you started MySQL by hand; a MySQL service or Docker runs by itself |
| 1 | Local blockchain (Hardhat) | http://127.0.0.1:8545 | yes |
| 2 | Backend API (Express) | http://localhost:5000 | yes |
| 3 | Website (React + Vite) | **http://localhost:5173** | yes |

The commands below are for **Windows PowerShell**. On macOS or Linux use the Terminal; the commands are the
same except where a separate line is given.

---

### Part A: One-time setup

#### Step A1: Install the software

| Software | Version | Download | Check (in a **new** PowerShell window) |
|---|---|---|---|
| Node.js | **22 LTS** (22.13 or later) | <https://nodejs.org> | `node -v` shows `v22.` or higher |
| Git | any | <https://git-scm.com/downloads> | `git --version` |
| MySQL Server | **8.4** | <https://dev.mysql.com/downloads/mysql/> (Windows: "MySQL Installer", choose *Server only*) | see Step A5 |

- **Node 20 does not work.** The OCR's PDF reader needs Node 22.13+. With Node 20 every upload says
  *"The certificate could not be read automatically"*. If `node -v` still shows v20 after installing, close
  every terminal and VS Code, then open them again.
- While installing MySQL, choose a **root password** and write it down, and leave **"Configure MySQL Server
  as a Windows Service"** and **"Start the MySQL Server at System Startup"** ticked. MySQL then starts by
  itself every time the computer starts.
- Docker is an alternative to installing MySQL (Step A5, option A).

#### Step A2: Allow npm to run in PowerShell

Windows blocks the `npm` and `npx` scripts by default (*"running scripts is disabled on this system"*).
Run this **once**:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

Answer `Y` if asked. If your organisation does not allow this, run
`Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` at the start of **every** PowerShell window
instead, or type `npm.cmd` / `npx.cmd` instead of `npm` / `npx`.

#### Step A3: Download the project

```powershell
cd $HOME
git clone https://github.com/sahithiroy/certichain.git
cd certichain
```

The project is now in `C:\Users\<you>\certichain`. All later steps start from this folder.

#### Step A4: Install the packages

The project has three parts, each with its own packages (1–3 minutes each):

```powershell
cd $HOME\certichain\blockchain
npm install
cd $HOME\certichain\backend
npm install
cd $HOME\certichain\frontend
npm install
```

Warnings are normal. A line starting with `npm error` is not: see [Troubleshooting](#8-troubleshooting).

#### Step A5: Prepare MySQL

You only need MySQL **running** and its certificate file. Choose **one** option.

**Option B (MySQL installed in Step A1, recommended on Windows)**

1. Check that it runs: open **Services** (Windows key, type *Services*), find **MySQL84** and check that the
   status is *Running*. If not, right-click it → **Start**.
2. Its certificate file is `C:/ProgramData/MySQL/MySQL Server 8.4/Data/ca.pem` (`ProgramData` is a hidden
   folder). You need this path in Step A6. On macOS (Homebrew) it is `/opt/homebrew/var/mysql/ca.pem`, on
   Linux `/var/lib/mysql/ca.pem`.

**Option A (Docker)**

1. Install and start [Docker Desktop](https://www.docker.com/products/docker-desktop/). It must not run
   while another MySQL already uses port 3306.
2. In the `certichain` folder:

   ```powershell
   cd $HOME\certichain
   docker compose up -d
   ```

3. Wait about 30 seconds, then copy MySQL's certificate into the backend folder:

   ```powershell
   docker cp certichain-mysql:/var/lib/mysql/ca.pem backend/mysql-ca.pem
   ```

   If it says the file does not exist, wait 30 seconds more and repeat.

#### Step A6: Configure the backend (`backend\.env`)

1. Create the settings file and open it:

   ```powershell
   cd $HOME\certichain\backend
   copy .env.example .env
   notepad .env
   ```

   (macOS/Linux: `cp .env.example .env` and open it in any editor.)

2. Generate two secret keys. Run each command and copy its output:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. Change these lines in `.env`, then save:

   | Setting | Option B (MySQL installed) | Option A (Docker) |
   |---|---|---|
   | `DB_USER` | `root` | leave `certichain` |
   | `DB_PASSWORD` | your MySQL root password | leave as it is |
   | `DB_SSL_CA` | `C:/ProgramData/MySQL/MySQL Server 8.4/Data/ca.pem` | `mysql-ca.pem` |
   | `JWT_SECRET` | the first generated key | the first generated key |
   | `FILE_ENCRYPTION_KEY` | the second generated key (64 characters) | the second generated key |
   | `INSTITUTION_NAME` | your college's name **exactly as printed on its certificates** | same |
   | `STUDENT_ID_PATTERN` | the format of your roll numbers, e.g. `^[0-9]{2}[0-9A-Z]{8}$` for IDs like `20191A0536`; leave empty to skip this check | same |

   - **Never leave `DB_SSL_CA` empty.** MySQL 8.4 only accepts the password over an encrypted connection;
     without it the backend stops with *"caching_sha2_password ... RSA public key"*. Use forward slashes `/`.
   - **Keep `FILE_ENCRYPTION_KEY` safe and never change it** once certificates exist: stored PDFs cannot be
     opened without it.
   - `.env` holds secrets and is never committed to Git.
   - Leave everything else as it is. To scan QR codes with a phone, see Part F.

Part A is finished. You do not repeat it.

---

### Part B: Start the project (every time)

**The order matters: MySQL → blockchain → contract → backend → website.** Use three PowerShell windows. Start
**each** window with these lines:

```powershell
cd $HOME\certichain
node -v
```

`node -v` must show `v22.` or higher. (If you skipped Step A2, also run
`Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` in each window.)

#### Step B1: Check MySQL is running

- Option B: it starts with Windows. If the computer was just switched on, it is already running.
- Option A: start Docker Desktop, then `docker compose up -d` in the `certichain` folder.

#### Step B2: Window 1, start the blockchain

```powershell
cd $HOME\certichain\blockchain
npx hardhat node
```

Wait for `Started HTTP and WebSocket JSON-RPC server at http://127.0.0.1:8545/`, followed by a list of test
accounts. **Leave this window open for as long as you use the project.** Closing it erases the blockchain.

#### Step B3: Window 2, deploy the contract and start the backend

```powershell
cd $HOME\certichain\blockchain
npm run deploy:local
```

Wait for `Wrote address + ABI to ...CertificateRegistry.json`. Then:

```powershell
cd $HOME\certichain\backend
npm run db:reset -- --yes
npm start
```

- `deploy:local` puts the certificate contract on the new blockchain from Step B2. It only works in the
  `blockchain` folder and while window 1 is running.
- `db:reset -- --yes` empties the database so that it matches the new, empty blockchain (see Part F for why).
  It deletes all accounts and certificates.
- `npm start` creates the database and its tables, then starts the API. Wait for:

  ```
  Database "certichain" is ready
  CertiChain API on http://localhost:5000
  ```

**Leave this window open.** To check it, open <http://localhost:5000/api/health>: it shows `"ok": true` and
the blockchain details without an `error`.

#### Step B4: Window 3, start the website

```powershell
cd $HOME\certichain\frontend
npm run dev
```

Wait for `Local: http://localhost:5173/`. **Leave this window open.**

The project is running. Open **<http://localhost:5173>** in the browser.

---

### Part C: Register as the admin (first account)

A freshly started project has no accounts. The first account is the administrator, and you create it on the
website:

**Admin registration link: <http://localhost:5173/setup>**

(Clicking **Log in** on the home page also takes you there while no admin exists.)

1. Open <http://localhost:5173/setup>. The page **Welcome to CertiChain** appears.
2. Fill in **Name**, **Email** (for example `admin1@college.edu`), **Password** (8 characters or more) and
   **Confirm password**.
3. Leave **Setup code** empty. (It is only shown if you set `SETUP_CODE` in `backend\.env`, which is useful
   when other people can reach your website before you finish this step.)
4. Click **Create administrator account**. You are logged in as the admin and taken to the **Users** page.

**Write the email and password down.** The setup page works only once: as soon as an admin exists it shows
*"Setup is complete"*, so nobody else can make themselves admin. From then on the admin logs in at
<http://localhost:5173/login>.

Nobody can sign up as an admin on the normal registration page. Further admins are created by an admin
(Part D).

---

### Part D: Create the other accounts (website)

**As the admin**, open **Users** and use the **Create account** form. Choose the role, fill in the details
and a temporary password, and click **Create account**. The account works at once. Create:

| Account | Role | Notes |
|---|---|---|
| A second admin, e.g. `admin2@college.edu` | Admin | Needed because a correction (reissue) must be approved by a different admin than the one who requested it |
| Faculty, e.g. `faculty@college.edu` | Faculty | Uploads certificates |
| Student, e.g. `student@college.edu` | Student | Enter the **Student ID** (roll number). The student sees every certificate issued to this ID, so it must match the ID faculty type when uploading |

Users change their temporary password by clicking their name at the top right → **Change password**.

**Faculty and students can also sign up themselves**: **Log in → Create an account**, choose Student or
Faculty member and register. They cannot log in until an admin opens **Users**, sets the filter to
**Awaiting activation** and clicks **Activate**.

---

### Part E: Try the whole workflow

1. **Faculty:** log in, open **Submit & track → New certificate** and upload a certificate (PDF, PNG or JPG).
   OCR reads the student ID, name, course, academic year and result (a scan takes 15–45 seconds). Check and
   correct the values, click **Run AI check**, then **Submit for approval**. An impossible value, such as an
   academic year that ends before it starts, is refused with a popup. **Bulk upload** takes many files and an
   optional CSV.
2. **Admin:** log in, open **Approvals → Review**. Check the file, the OCR reading and the AI warnings, then
   **Approve and issue** (or reject with a reason). The final PDF with its QR code is created, hashed and
   recorded on the blockchain.
3. **Student:** log in, open **My certificates**, download the PDF and create a share link.
4. **Employer (no login):** open **Verify**, enter the certificate ID: **Valid**. Upload the downloaded PDF
   under **Compare PDF**: **Valid**. Upload any other PDF: **Hash mismatch**. Download the verification report.
5. **Admin:** revoke the certificate and verify again (**Revoked**), or use **Start a correction** to reissue
   it and approve the correction as the second admin: the old certificate shows **Superseded**. See the
   **Dashboard** and **History** pages.

---

### Part F: Keep it running without interruptions

**1. The blockchain forgets everything when window 1 stops; the database does not.** If the two disagree,
certificates verify as *Not found* and approving fails. So:

| What stopped | What to do |
|---|---|
| Only the website (window 3) | `npm run dev` again. Nothing is lost. |
| Only the backend (window 2) | `npm start` again. Nothing is lost. **Do not** reset or deploy. |
| The blockchain (window 1), or the computer was restarted | All of Part B again, **including** `deploy:local` and `db:reset -- --yes`, then Part C (admin at <http://localhost:5173/setup>) and Part D again. |

For a demo or review: start everything, create the accounts, and **do not close window 1** until you are done.

**2. Common interruptions and their fixes**

| You see | Cause | Fix |
|---|---|---|
| `running scripts is disabled on this system` | PowerShell blocks npm | Step A2 |
| `Missing script: "deploy:local"` | Wrong folder | `cd $HOME\certichain\blockchain` first |
| `Could not start: connect ECONNREFUSED 127.0.0.1:3306` | MySQL is not running | Step B1 |
| `Could not start: ... caching_sha2_password ... RSA public key` | `DB_SSL_CA` is empty or wrong in `backend\.env` | Step A6 |
| The website shows *Request failed (500)* or `ECONNREFUSED` errors in window 3 | The backend (window 2) is not running or crashed | Read the error in window 2 and fix it (rows above), then `npm start` |
| *"The certificate could not be read automatically"* for every upload | The backend runs on Node 20 | Install Node 22 (Step A1), open a new window, `npm start` |
| The setup page says *"Setup is complete"* | An admin already exists | Log in at <http://localhost:5173/login>. Forgot the password? `npm run db:reset -- --yes` in `backend`, restart the backend, and register again at <http://localhost:5173/setup> |
| Approving fails with a blockchain or contract error | The blockchain was restarted without deploying | Follow the "blockchain" row of the table in point 1 |

**3. Scanning the QR code with a phone.** The QR code holds `PUBLIC_VERIFY_URL`, which is
`http://localhost:5173/verify` by default. On a phone, *localhost* means the phone itself, so nothing opens.
To make it work:

1. Connect the phone to the **same Wi-Fi** as the computer, and find the computer's address with `ipconfig`
   ("IPv4 Address" under *Wi-Fi*, for example `172.16.0.109`).
2. In `backend\.env` set `PUBLIC_VERIFY_URL=http://172.16.0.109:5173/verify` (your address), and restart the
   backend (window 2: Ctrl + C, `npm start`).
3. On the phone, open `http://172.16.0.109:5173`. If it does not load, allow the port in Windows Firewall
   (PowerShell **as Administrator**):
   `New-NetFirewallRule -DisplayName "CertiChain website" -Direction Inbound -Protocol TCP -LocalPort 5173 -Action Allow`.
   College and office Wi-Fi often blocks phone-to-laptop connections: then turn on the laptop's **Mobile
   hotspot**, connect the phone to it, and use `192.168.137.1` as the address.
4. Issue a **new** certificate. QR codes already issued keep the old address, because the QR code is part of
   the PDF whose hash is on the blockchain.

The computer's Wi-Fi address can change on another network (for example at a review venue): check `ipconfig`
before a demo and repeat these steps if it changed.

---

### Quick reference

| What | Where | Command or link |
|---|---|---|
| Start blockchain | window 1, `blockchain` folder | `npx hardhat node` |
| Deploy contract | window 2, `blockchain` folder | `npm run deploy:local` |
| Empty the database | window 2, `backend` folder | `npm run db:reset -- --yes` |
| Start backend | window 2, `backend` folder | `npm start` |
| Start website | window 3, `frontend` folder | `npm run dev` |
| Website | browser | <http://localhost:5173> |
| **Register the first admin** | browser | **<http://localhost:5173/setup>** (only while no admin exists) |
| Log in | browser | <http://localhost:5173/login> |
| Other accounts | browser | admin: **Users → Create account**; others: **Create an account**, then an admin activates them |
| Public verification | browser | <http://localhost:5173/verify> |
| Backend health check | browser | <http://localhost:5000/api/health> |
| Stop a window | that window | Ctrl + C |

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
cd backend    && npm test             # end-to-end API tests: 63 tests (needs MySQL + the Hardhat node; wipes certichain_test)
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
| `Missing required environment variable` | Copy `backend/.env.example` to `backend/.env` and fill it in (section 3, Step A6). Run backend commands from the `backend` folder. |
| `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` or `ER_ACCESS_DENIED` from MySQL | Set `DB_SSL_CA` to the server's `ca.pem` (or `DB_SSL=true` for a managed database), and check the user and password. |
| `Contract file not found` or the health check shows a blockchain error | Start `npx hardhat node`, then `npm run deploy:local`, then restart the backend. |
| Every certificate verifies as Not found after a restart | The Hardhat chain was reset. See section 3, Part F, point 1. |
| `ENOENT ... ca.pem` | The `DB_SSL_CA` path is wrong. Option A: run the `docker cp` command in Step A5 again. Option B: check the full path, with forward slashes. |
| `ECONNREFUSED 127.0.0.1:3306` | MySQL is not running: start the MySQL84 service (option B) or `docker compose up -d` (option A). |
| `EADDRINUSE` (port 5000, 5173 or 8545 already in use) | That part is already running in another terminal; close the old one first. |
| The setup page says "Setup is complete" | An admin already exists: log in at <http://localhost:5173/login>. Lost the password? Run `npm run db:reset -- --yes` in `backend` (deletes everything), restart the backend and register again at <http://localhost:5173/setup>. |
| "Your account is awaiting activation" | An admin must activate the account under **Users → Awaiting activation**. |
| `ER_DBACCESS_DENIED_ERROR` or `Unknown database` when the backend starts | The MySQL user may not create the database. Option B: use `DB_USER=root`. Option A: run `docker compose up -d` again. |
| `Promise.withResolvers is not a function`, or every upload says "could not be read automatically" | The backend runs on Node 20. Install Node 22.13 or later, open a new window and `npm start`. |
| `running scripts is disabled on this system` | See section 3, Step A2. |
| `Missing script: "deploy:local"` | Run it in the `blockchain` folder. |
| `caching_sha2_password ... RSA public key` | `DB_SSL_CA` in `backend/.env` is empty: see Step A6. |
| The phone does not open the QR code's link | See section 3, Part F, point 3. |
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
