# CertiChain: Blockchain-Based Academic Certificate Verification

A final-year project based on the paper *"An Efficient Blockchain based approach to educational credential
verification"* (ICETEMS 2026, IEEE, DOI 10.1109/ICETEMS66917.2026.11469622).

Colleges issue certificates whose **SHA-256 fingerprint is stored in an Ethereum smart contract**. The file itself
is kept off-chain, on **IPFS** or a storage server. Anyone can verify a certificate by scanning its **QR code** or
uploading the file. The system recomputes the hash and compares it on-chain, then reports **Valid**,
**Tampered**, **Revoked** or **Not found**.

---

## Contents

1. [What you need to install](#1-what-you-need-to-install)
2. [Download the project (git clone)](#2-download-the-project-git-clone)
3. [Install the project's packages](#3-install-the-projects-packages)
4. [Start the project (3 terminals)](#4-start-the-project-3-terminals)
5. [Private keys: what they are and where to get them](#5-private-keys-what-they-are-and-where-to-get-them)
6. [Set up MetaMask](#6-set-up-metamask)
7. [Add an issuer (faculty)](#7-add-an-issuer-faculty)
8. [Issue a certificate](#8-issue-a-certificate)
9. [Verify, revoke and check the audit log](#9-verify-revoke-and-check-the-audit-log)
10. [Every time you start again](#10-every-time-you-start-again)
11. [Troubleshooting](#11-troubleshooting)
12. [Tests and benchmark](#12-tests-and-benchmark)
13. [About the project](#13-about-the-project) (architecture, results, limitations, report outline)

---

## 1. What you need to install

| Software | Why | Download | Check it is installed |
|---|---|---|---|
| **Git** | To download the code | <https://git-scm.com/downloads> | `git --version` |
| **Node.js 22 LTS** (Node 20 also works) | Runs the blockchain, server and website | <https://nodejs.org> (choose the **LTS** version) | `node -v` (should print v20 or v22) |
| **Google Chrome** or **Microsoft Edge** | To open the website | — | — |
| **MetaMask** browser extension | The wallet that signs blockchain transactions | <https://metamask.io/download> | A 🦊 fox icon appears in the browser toolbar |
| **VS Code** (optional) | Code editor with built-in terminals | <https://code.visualstudio.com> | — |

You do **not** need real money, crypto, or an internet blockchain. Everything runs on a local test blockchain on
your own computer.

> On Node 20, Hardhat prints `WARNING: You are currently using Node.js v20... not supported`. It is only a warning
> and everything still works. Install Node 22 to remove it.

---

## 2. Download the project (git clone)

Open a terminal (**PowerShell** on Windows, **Terminal** on Mac/Linux, or **Terminal → New Terminal** in VS Code) and run:

```bash
cd Desktop
git clone https://github.com/sahithiroy/certichain.git
cd certichain
```

You now have this folder structure:

```
certichain/
├── blockchain/        Smart contract (Solidity) + local blockchain (Hardhat) + tests
├── storage-server/    Small server that stores the certificate files (port 4000)
├── frontend/          The website (React), opened at http://localhost:5173
└── mini-blockchain/   The base paper's simple JSON chain, for the demo only
```

---

## 3. Install the project's packages

Each of the 3 main folders has its own packages. Run these **once**, from the `certichain` folder:

```bash
cd blockchain
npm install
cd ../storage-server
npm install
cd ../frontend
npm install
cd ..
```

Each `npm install` takes 1–3 minutes and creates a `node_modules` folder.

**Warnings you can ignore:**
- `npm warn EBADENGINE Unsupported engine ... required: { node: '>= 22' }`: you are on Node 20. It still works.
- `50 vulnerabilities (22 low, 15 moderate, 13 high)`: these are in development tools only, not in your contract or website.
  **Do not run `npm audit fix --force`.** It installs breaking upgrades and stops Hardhat from working.

**You do not need any `.env` files** for local running. The defaults already point to your own computer.
(`.env` files are only for the optional IPFS and Sepolia setups described at the end.)

---

## 4. Start the project (3 terminals)

The project has 3 programs that must **all run at the same time**, each in its own terminal window.
In VS Code, click the **+** in the terminal panel to open a new terminal.

> Windows path example: if you cloned into Desktop, the project is at `C:\Users\<your-name>\Desktop\certichain`.

### Terminal 1: local blockchain (keep it open)

```bash
cd certichain/blockchain
npx hardhat node
```

The first time, it may ask *"Help us improve Hardhat with anonymous crash reports?"*. Type `y` or `n` and press Enter.

You will see:

```
Started HTTP and WebSocket JSON-RPC server at http://127.0.0.1:8545/

Accounts
========
Account #0: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 (10000 ETH)
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

Account #1: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 (10000 ETH)
Private Key: 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
...
```

These are **20 test accounts**, each with 10000 fake ETH. [Section 5](#5-private-keys-what-they-are-and-where-to-get-them)
explains them. **Leave this terminal running.** If you close it, the blockchain stops.

> If you see `Error: listen EADDRINUSE: address already in use 127.0.0.1:8545`, a blockchain is **already running**
> (probably in another terminal you forgot). Either use that one, or close it first. See [Troubleshooting](#11-troubleshooting).

### Terminal 2: deploy the smart contract, then run the storage server

In a **new** terminal:

```bash
cd certichain/blockchain
npm run deploy:local
```

Expected output:

```
Deploying with account: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
CertificateRegistry deployed to: 0x5FbDB2315678afecb367f032d93F642f64180aa3
Wrote address + ABI to frontend/src/contract/CertificateRegistry.json
```

This puts the smart contract on your local blockchain and tells the website where to find it.
**Account #0 deployed it, so Account #0 is the Admin.**

Now, in the same terminal, start the storage server:

```bash
cd ../storage-server
npm start
```

Expected output: `Storage server on http://localhost:4000  (mode: local disk)`. **Leave it running.**

### Terminal 3: the website

In a **new** terminal:

```bash
cd certichain/frontend
npm run dev
```

Expected output: `Local: http://localhost:5173/`. **Leave it running.**

Open **<http://localhost:5173>** in Chrome or Edge.

✅ **Check:** the website opens, and the footer at the bottom shows `Network: localhost (chain 31337) · Contract: 0x…`.

---

## 5. Private keys: what they are and where to get them

**This is the most important section. Read it before touching MetaMask.**

### Address vs private key

Every blockchain account has **two** values:

| | Like a… | Length | Starts with | Who may see it | Where you paste it |
|---|---|---|---|---|---|
| **Address** | Bank account number | 42 characters | `0x` | Anyone, safe to share | The website's **Manage** page (to add an issuer) |
| **Private key** | Password / PIN | 66 characters | `0x` | **Only you.** Whoever has it controls the account | **MetaMask → Import account** (only there) |

Both start with `0x`, so they are easy to mix up. **The private key is the longer one.**

### Where the private keys come from

When you run `npx hardhat node` (Terminal 1), Hardhat creates 20 test accounts and prints, for each one:

```
Account #0: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 (10000 ETH)        ← ADDRESS (42 chars)
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80   ← PRIVATE KEY (66 chars)
```

Scroll up to the top of Terminal 1 to see them. **Hardhat always generates exactly the same 20 accounts**, on every
computer, every time. So if you cannot see the terminal output, you can copy them from this table:

| Use in this project as | Hardhat account | Address (paste on the website) | Private key (paste into MetaMask) |
|---|---|---|---|
| **Admin** | Account #0 | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` |
| **Faculty (issuer)** | Account #1 | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` |
| Second faculty (optional) | Account #2 | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a` |

### Why Account #0 is the Admin

`npm run deploy:local` deploys the contract with **Account #0**. The contract makes whoever deploys it the
**admin**, and only the admin can add or remove issuers.

### ⚠️ Safety rules

- These Hardhat keys are **public**: they are printed in Hardhat's documentation and known to everyone. That is fine
  for a local test blockchain, where the ETH is fake.
- **Never send real money** to these addresses, and never use them on Ethereum mainnet.
- **Never paste a private key into the terminal, the website, a chat, or GitHub.** It goes only into MetaMask.
- Never put the private key of your **own** MetaMask wallet anywhere.

### Common mistakes

| Mistake | What happens | Fix |
|---|---|---|
| Pasted the **address** into MetaMask's Import account | `Cannot import invalid private key.` | Paste the 66-character **private key** instead |
| Pasted an address or `Account #0 …` into the terminal | `The term 'Account' is not recognized…` | The terminal is only for commands (`cd`, `npm`, `npx`) |
| Used your own MetaMask account | Shows 0 ETH, `Not authorized` on the Issue page | Import and select the Admin account |

---

## 6. Set up MetaMask

### 6.1 Install MetaMask and create a wallet (first time only)

1. Go to <https://metamask.io/download> → **Install MetaMask for Chrome/Edge** → **Add extension**.
2. Click the 🧩 puzzle icon in the toolbar and **pin** MetaMask so the 🦊 icon is always visible.
3. Open MetaMask → **Create a new wallet** → set a password → save the recovery phrase somewhere safe.

### 6.2 Import the Admin account (using its private key)

1. Click the 🦊 icon.
2. Click the **account name** at the top (e.g. "Account 1 ▾"). A list of accounts opens.
3. Click **+ Add account or hardware wallet** (older versions: **Add account**).
4. Click **Import account**. Make sure the **Private key** tab is selected, not "JSON file".
5. Paste the **Admin private key**:
   ```
   0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
   ```
6. Click **Import**.
7. Optional: click **⋮ → Account details → ✏️** and rename the account to `Admin`.

✅ **Check:** MetaMask shows an account whose address starts with `0xf39F…2266`.

### 6.3 Import the Faculty account

Repeat 6.2 with the **Faculty private key**, and rename it `Faculty`:
```
0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
```

✅ **Check:** MetaMask shows an account starting with `0x7099…79C8`.

> MetaMask may say *"Imported private keys are backed up to your account"*. That is fine for these public test keys.

### 6.4 Connect MetaMask to the website

1. In MetaMask, select the **Admin** account.
2. On <http://localhost:5173>, click **Connect MetaMask** (top right).
3. MetaMask opens one popup after another. Approve each one:
   - **Connect this website** → tick **both Admin and Faculty** → **Connect**
   - **Add network "Hardhat Localhost"** → **Approve**
   - **Switch network** → **Switch network**

✅ **Check:**
- MetaMask's network (top-left) shows **Hardhat Localhost**, and Admin has about **9999.99 ETH**.
- The website's top-right badge shows **`Admin · 0xf39f…2266`**.

> If the MetaMask popup does not appear, click the 🦊 icon: a pending request is waiting there.

### 6.5 If the network was not added automatically

MetaMask → network selector (top-left) → **Add a custom network** → fill in:

| Field | Value |
|---|---|
| Network name | `Hardhat Localhost` |
| Default RPC URL | `http://127.0.0.1:8545` |
| Chain ID | `31337` |
| Currency symbol | `ETH` |

Click **Save** and select the network. If MetaMask says the chain ID already exists (e.g. "Localhost 8545"),
select that existing network instead.

---

## 7. Add an issuer (faculty)

Only the Admin can do this. It gives a wallet permission to issue certificates.

1. MetaMask → select **Admin**.
2. Website → **Manage** tab.
3. Under **Authorized issuers**, fill in:
   - **Wallet address:** the Faculty **address** (not the private key!):
     `0x70997970C51812dc3A010C7d01b50e0d17dc79C8`
   - **Institution / department name:** e.g. `JNTUA College of Engineering – CSE`
4. Click **Add issuer**. MetaMask opens → **Confirm**.

✅ **Check (any of these):**
- A green message appears: **"Added JNTUA College of Engineering – CSE as an issuer."**
- **Audit log** tab → **Refresh** → a row appears: **Issuer added**.
- Switch MetaMask to **Faculty**. The website badge changes to **`Issuer · 0x7099…79c8`**.

The Admin is also an issuer automatically, so it can issue certificates too.

---

## 8. Issue a certificate

1. MetaMask → select **Faculty** (or Admin).
2. Website → **Issue** tab. It says *"Issuing as JNTUA College of Engineering – CSE"*.
3. Fill in:
   - **Student ID / Roll no.:** e.g. `21CS045`
   - **Student name:** e.g. `Asha Rao`
   - **Course / Degree:** e.g. `B.Tech CSE 2021–2025`
   - **Certificate file:** a PDF, PNG or JPG (max 10 MB)
4. Click **Issue on blockchain**. The progress shows:
   `1/4 Computing SHA-256` → `2/4 Uploading file` → `3/4 Confirm in MetaMask` → `4/4 Waiting for the block`
5. MetaMask opens → **Confirm**.

✅ **Check:**
- The page shows the **Certificate ID** (e.g. `21CS045-483920`), the **transaction hash**, the **block number**, the
  **gas used** and a **QR code**. **Copy the Certificate ID.** You need it to verify and revoke.
- **Student** tab → enter `21CS045` → **Show certificates** → the certificate appears with its QR code.
- **Audit log** → **Refresh** → a row appears: **Issued**.

---

## 9. Verify, revoke and check the audit log

### Verify (anyone, no MetaMask needed)

**Verify** tab → enter the Certificate ID → upload the file → **Verify**.

| What you upload | Result |
|---|---|
| The **same** file that was issued | ✅ **Valid** |
| A modified file (change even one character) | ❌ **Tampered** |
| An ID that does not exist | **Not found** |
| A certificate that was revoked | ⚠️ **Revoked** (with the reason) |

You can also scan the QR code, which opens the Verify page with the ID filled in.

### Revoke a certificate (Admin or an issuer)

**Manage** tab → **Revoke a certificate** → enter the Certificate ID and a reason (e.g. `Issued with wrong grade`)
→ **Revoke** → MetaMask **Confirm**.
✅ **Check:** verifying that certificate now shows ⚠️ **Revoked**.

### Remove an issuer (Admin only)

**Manage** tab → **Remove issuer (address)** → paste the Faculty address → **Remove issuer** → **Confirm**.
✅ **Check:** with MetaMask on Faculty, the badge shows **`Viewer`** and the Issue page says *Not authorized*.
Certificates that issuer already issued stay valid. The Admin cannot be removed.

### Audit log

The **Audit log** tab lists every *Issuer added*, *Issued* and *Revoked* event, with the block number and
transaction hash. Click **Refresh** after each action.

### Who can do what

| Action | Admin | Issuer (Faculty) | Anyone |
|---|:-:|:-:|:-:|
| Verify, Student, Audit log pages | ✅ | ✅ | ✅ |
| Issue a certificate | ✅ | ✅ | ❌ |
| Revoke a certificate | ✅ | ✅ (their own) | ❌ |
| Add / remove issuers | ✅ | ❌ | ❌ |

---

## 10. Every time you start again

The local blockchain lives **only in memory**. When you close Terminal 1 (or restart the computer), **all
certificates, issuers and the contract are erased.** To start again:

1. Terminal 1: `cd certichain/blockchain` → `npx hardhat node`
2. Terminal 2: `cd certichain/blockchain` → `npm run deploy:local` → `cd ../storage-server` → `npm start`
3. Terminal 3: `cd certichain/frontend` → `npm run dev`
4. **Reset MetaMask's cache:** 🦊 → **☰ menu → Settings → Advanced → Clear activity tab data** → **Clear**.
   (Your accounts are kept. This stops "nonce too high" errors, because the new blockchain starts from zero.)
5. Reload the website and repeat [Section 7](#7-add-an-issuer-faculty) (add the Faculty issuer again).

You do **not** need to run `npm install` or import the private keys again.

---

## 11. Troubleshooting

| Error / problem | Cause | Fix |
|---|---|---|
| `EADDRINUSE: address already in use 127.0.0.1:8545` | A Hardhat node is already running | Use the running one (skip Terminal 1), or stop it: Windows `Get-Process node \| Stop-Process` / Mac-Linux `pkill -f "hardhat node"`, then start again |
| `Cannot import invalid private key.` (MetaMask) | You pasted the **address** | Paste the 66-character **private key** ([Section 5](#5-private-keys-what-they-are-and-where-to-get-them)) |
| `The term 'Account' is not recognized…` | You pasted account text into the terminal | Private keys go into MetaMask, not the terminal |
| `The requested account and/or method has not been authorized by the user.` | The selected MetaMask account is not connected to the site | 🦊 → site connection icon (top-left) or **☰ → All permissions → localhost:5173** → tick the account → **Connect**. Reload the page |
| `Request of type 'wallet_addEthereumChain' already pending` | A MetaMask popup is waiting | Click the 🦊 icon and approve or reject the waiting request |
| `could not coalesce error` / `nonce too high` / transaction stuck | MetaMask remembers an old blockchain | **Settings → Advanced → Clear activity tab data**, then reload |
| Badge shows **Viewer**, or the Issue page says *Not authorized* | That account is not an issuer | Switch to Admin and add it on the **Manage** page |
| `Only admin` | You are on the Faculty account | Switch MetaMask to Admin |
| Admin shows **0 ETH** | MetaMask is on the wrong network | Select **Hardhat Localhost** ([Section 6.5](#65-if-the-network-was-not-added-automatically)) |
| Upload fails / `Failed to fetch` at step 2/4 | Storage server is not running | Run `npm start` in `storage-server` |
| Website says the contract is not deployed, or everything disappeared | The blockchain was restarted | Run `npm run deploy:local` again ([Section 10](#10-every-time-you-start-again)) |
| `npm test` fails with `Invalid Chai property: emit` (Windows) | The terminal path uses `c:\` instead of `C:\` | Open the terminal at `C:\…` (capital C) and run again |

---

## 12. Tests and benchmark

```bash
cd certichain/blockchain
npm test                                                   # 11 automated tests (all should pass)
npm run benchmark                                          # measured numbers for your report
npx hardhat run scripts/smoke-test.js --network localhost  # end-to-end check (blockchain + storage server running)
node ../mini-blockchain/demo.js                            # the base paper's JSON-chain approach
```

### Demo script (for the viva)

1. **Issue:** upload a certificate PDF for student `21CS045`. Show the transaction hash, block number and QR code.
2. **Student:** search `21CS045`. The certificate appears with its QR code and download link.
3. **Verify (genuine):** scan the QR code with a phone or open the link. The result is ✅ **Valid**.
4. **Verify (forged):** edit the PDF (change the grade) and upload it on the Verify page with the same ID. The result is ❌ **Tampered**.
5. **Manage → Revoke:** revoke the certificate and verify again. The result is ⚠️ **Revoked**.
6. **Audit log:** every action appears with its block number and transaction hash.
7. Run `node mini-blockchain/demo.js` to show the paper's JSON-chain approach and why a distributed chain is better.

> **Scanning the QR code from a phone:** both devices must be on the same Wi-Fi. Start the blockchain with
> `npx hardhat node --hostname 0.0.0.0`, create `frontend/.env` with `VITE_RPC_URL=http://<laptop-IP>:8545` and
> `VITE_STORAGE_URL=http://<laptop-IP>:4000`, restart `npm run dev`, and open the `Network: http://192.168.x.x:5173`
> address that Vite prints.

---

## 13. About the project

### What this project adds beyond the paper

| | Paper | This project |
|---|---|---|
| Blockchain | Hash-linked `Blockchain.JSON` on one server (see `mini-blockchain/`) | Real Ethereum smart contract, deployable to the Sepolia testnet |
| Who can issue | Faculty login | On-chain role control: the admin authorizes issuer wallets |
| File storage | Local or cloud | IPFS through Pinata, with local disk as a fallback |
| Revocation | Mentioned only | Implemented, with a recorded reason |
| Audit trail | Not shown | Public log built from blockchain events |
| Hash formula | Issue hashes `file+metadata` but verification hashes `file` only, so they can't match | Consistent: the file hash is stored, and the metadata is protected by the chain itself |
| Results | Percentages without a stated method | Measured by `npm run benchmark` and automated tests |

### Architecture

```
Faculty (browser + MetaMask)
   │ 1. SHA-256(file) in browser
   │ 2. upload file ───────────────► storage-server ──► IPFS / disk  → storageId
   │ 3. issueCertificate(id, hash, storageId, student…) ──► Smart contract (Ethereum)
   ▼
Student page ── getStudentCertificates(studentId) ── shows certificates + QR codes
Verifier ── scan QR / upload file ── SHA-256 ── verifyCertificate(id, hash) ── VALID / TAMPERED / REVOKED
Audit page ── reads CertificateIssued / CertificateRevoked events
```

### Project files

```
certichain/
├── blockchain/
│   ├── contracts/CertificateRegistry.sol     The smart contract
│   ├── test/CertificateRegistry.test.js      11 unit tests
│   └── scripts/ deploy.js · benchmark.js · smoke-test.js
├── storage-server/server.js                  Express server: uploads files to IPFS (Pinata) or local disk
├── frontend/src/                             React + ethers.js app (Verify, Student, Issue, Manage, Audit pages)
└── mini-blockchain/                          The paper's own hash-linked JSON chain (node demo.js)
```

### Measured results (Hardhat local network, laptop)

| Metric | Result |
|---|---|
| Tamper detection (200 certificates, 1 random bit flipped in each) | **200/200 = 100%** |
| Genuine certificates accepted | **200/200 = 100%** |
| Gas to issue a certificate | ~307,000 gas (~375,000 with long strings and storage IDs) |
| Gas to revoke | ~56,000 gas |
| Verification cost / latency | **Free** (read-only call), ~1.6 ms on a local node |
| SHA-256 time: 1 MB / 5 MB / 10 MB file | ~1.2 ms / ~5 ms / ~11 ms |

Gas cost depends on the network. Issuing on the Ethereum mainnet costs several dollars per certificate, while
Polygon or a Layer-2 network costs well under ₹1. Report this honestly as a trade-off.

### Optional: real IPFS storage (Pinata)

1. Create a free account at <https://app.pinata.cloud> and go to **API Keys → New key** to create a JWT.
2. Copy `storage-server/.env.example` to `storage-server/.env` and set `PINATA_JWT=...`.
3. Restart the storage server. It prints `mode: IPFS via Pinata`, and new certificates get `ipfs://<CID>` IDs.

### Optional: deploy to the public Sepolia testnet

Here you use a **real** private key, so be careful:

1. In MetaMask, create a **new account used only for testing**. Never use a wallet that holds real money.
   Get free Sepolia test ETH from a faucet (e.g. the Google Cloud Web3 faucet or the Alchemy faucet).
2. Get a Sepolia RPC URL from <https://www.alchemy.com> or <https://www.infura.io>.
3. Copy `blockchain/.env.example` to `blockchain/.env` and fill in `SEPOLIA_RPC_URL`, `PRIVATE_KEY` (MetaMask →
   ⋮ → Account details → **Show private key**) and `INSTITUTION_NAME`.
   **`.env` is listed in `.gitignore`. Never commit it or share your private key.**
4. Run `npm run deploy:sepolia`.
5. In `frontend/.env`, set `VITE_RPC_URL` to the same Sepolia RPC URL.
6. Build the frontend with `npm run build` and upload `dist/` to Vercel or Netlify (`vercel.json` is included).
   Host the storage server on Render or Railway, or use Pinata so the files are on IPFS.

### Limitations (discuss these in the report)

- **Privacy:** student names and IDs are stored on-chain in plain text, so anyone can read them. Future work: store only
  hashes of personal data, or use W3C Verifiable Credentials with selective disclosure.
- **Gas cost** on public mainnets. Batching with a Merkle root (one transaction for many certificates) would cut costs.
- **Key management:** if an issuer's private key is stolen, the admin must remove that issuer. Multi-sig wallets would help.
- **Hash-based verification proves the file is identical.** A re-scanned paper copy gets a different hash. QR-code
  verification of the stored original handles this case.
- Verification relies on the off-chain file staying available. IPFS pinning or institutional backups address this.

### Suggested report chapters

1. Introduction (problem, objectives, scope)
2. Literature survey (the 20 papers reviewed in the base paper, plus the gaps you identified)
3. System analysis (existing vs proposed system, feasibility, SRS)
4. System design (architecture, use-case, sequence, activity and class diagrams, contract data model)
5. Implementation (smart contract, storage, frontend, hashing, QR)
6. Testing (unit tests, smoke test, tamper tests, test-case table)
7. Results and discussion (benchmark tables and graphs, comparison with the base paper)
8. Conclusion and future scope (Merkle batching, Verifiable Credentials, Polygon, mobile app, DigiLocker integration)
