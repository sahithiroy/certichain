# CertiChain: Blockchain-Based Academic Certificate Verification

A final-year project based on the paper *"An Efficient Blockchain based approach to educational credential
verification"* (ICETEMS 2026, IEEE, DOI 10.1109/ICETEMS66917.2026.11469622).

Colleges issue certificates whose **SHA-256 fingerprint is stored in an Ethereum smart contract**. The file itself
is kept off-chain, on **IPFS** or a storage server. Anyone can verify a certificate by scanning its **QR code** or
uploading the file. The system recomputes the hash and compares it on-chain, then reports **Valid**,
**Tampered**, **Revoked** or **Not found**.

## What this project adds beyond the paper

| | Paper | This project |
|---|---|---|
| Blockchain | Hash-linked `Blockchain.JSON` on one server (see `mini-blockchain/`) | Real Ethereum smart contract, deployable to the Sepolia testnet |
| Who can issue | Faculty login | On-chain role control: the admin authorizes issuer wallets |
| File storage | Local or cloud | IPFS through Pinata, with local disk as a fallback |
| Revocation | Mentioned only | Implemented, with a recorded reason |
| Audit trail | Not shown | Public log built from blockchain events |
| Hash formula | Issue hashes `file+metadata` but verification hashes `file` only, so they can't match | Consistent: the file hash is stored, and the metadata is protected by the chain itself |
| Results | Percentages without a stated method | Measured by `npm run benchmark` and automated tests |

## Project structure

```
certichain/
├── blockchain/          Solidity contract, tests, deploy/benchmark/smoke-test scripts (Hardhat)
│   ├── contracts/CertificateRegistry.sol
│   ├── test/CertificateRegistry.test.js
│   └── scripts/ deploy.js · benchmark.js · smoke-test.js
├── storage-server/      Express server: uploads files to IPFS (Pinata) or local disk
├── frontend/            React + ethers.js app (Verify, Student, Issue, Manage, Audit pages)
└── mini-blockchain/     The paper's own hash-linked JSON chain, for learning (node demo.js)
```

## Architecture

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

## Requirements

- **Node.js 22 LTS** is recommended. Node 20 also works but Hardhat prints a warning.
- The **MetaMask** browser extension, for faculty and admin only. Verifiers don't need it.

## Running it locally (4 terminals)

```bash
# Terminal 1: local blockchain (keep it running)
cd blockchain
npm install
npx hardhat node

# Terminal 2: deploy the contract (writes the address + ABI into frontend/src/contract/)
cd blockchain
npm run deploy:local

# Terminal 3: storage server
cd storage-server
npm install
npm start

# Terminal 4: frontend
cd frontend
npm install
npm run dev          # open http://localhost:5173
```

### Setting up MetaMask for local testing

1. `npx hardhat node` prints 20 test accounts with their private keys. **These are public test keys. Never send real money to them.**
2. In MetaMask, choose **Import account** and paste the private key of **Account #0**. That account is the **admin**, because it deployed the contract.
3. Open the app and click **Connect MetaMask**. The app adds and switches to the "Hardhat Localhost" network (chain 31337).
4. To act as a separate faculty member, import **Account #1**. As the admin, open **Manage** and add Account #1's address as an issuer, then switch to Account #1 in MetaMask.
5. Each time you restart `hardhat node`, run `npm run deploy:local` again. Then in MetaMask go to **Settings → Advanced → Clear activity tab data**, which resets the nonce.

### Demo script (for the viva)

1. **Issue**: upload a certificate PDF for student `21CS045`. Show the transaction hash, block number and QR code.
2. **Student**: search `21CS045`. The certificate appears with its QR code and download link.
3. **Verify (genuine)**: scan the QR code with a phone or open the link. The result is ✅ **Valid**.
4. **Verify (forged)**: edit the PDF (change the grade), upload it on the Verify page with the same ID. The result is ❌ **Tampered**.
5. **Manage → Revoke**: revoke the certificate and verify again. The result is ⚠️ **Revoked**.
6. **Audit log**: every action appears with its block number and transaction hash.
7. Run `node mini-blockchain/demo.js` to show the paper's JSON-chain approach and why a distributed chain is better.

> To scan the QR code from a phone, both devices must be on the same Wi-Fi. Open the app using your laptop's IP
> address (Vite prints it as `Network: http://192.168.x.x:5173`) and set `VITE_RPC_URL` and `VITE_STORAGE_URL` in
> `frontend/.env` to that IP. Restart `npx hardhat node --hostname 0.0.0.0` so the phone can reach it.

## Testing and results

```bash
cd blockchain
npm test                                                   # 11 unit tests
npm run benchmark                                          # measured numbers for your report
npx hardhat run scripts/smoke-test.js --network localhost  # end-to-end check (node + storage running)
```

Measured on a laptop (Hardhat local network):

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

## Using real IPFS (optional)

1. Create a free account at <https://app.pinata.cloud> and go to **API Keys → New key** to create a JWT.
2. Copy `storage-server/.env.example` to `storage-server/.env` and set `PINATA_JWT=...`.
3. Restart the storage server. It prints `mode: IPFS via Pinata`, and new certificates get `ipfs://<CID>` IDs.

## Deploying to the public Sepolia testnet (optional)

1. Create a **new** MetaMask account used only for testing, and get free Sepolia ETH from a faucet
   (for example the Google Cloud Web3 faucet or the Alchemy faucet).
2. Get a Sepolia RPC URL from Alchemy or Infura.
3. Copy `blockchain/.env.example` to `blockchain/.env` and fill in `SEPOLIA_RPC_URL`, `PRIVATE_KEY` and `INSTITUTION_NAME`.
4. Run `npm run deploy:sepolia`.
5. In `frontend/.env`, set `VITE_RPC_URL` to the same Sepolia RPC URL.
6. Deploy the frontend with `npm run build` and upload `dist/` to Vercel or Netlify (`vercel.json` is included).
   Host the storage server on Render or Railway, or use Pinata so the files are on IPFS.

## Limitations (discuss these in the report)

- **Privacy**: student names and IDs are stored on-chain in plain text, so anyone can read them. Future work: store only
  hashes of personal data, or use W3C Verifiable Credentials with selective disclosure.
- **Gas cost** on public mainnets. Batching with a Merkle root (one transaction for many certificates) would cut costs.
- **Key management**: if an issuer's private key is stolen, the admin must remove that issuer. Multi-sig wallets would help.
- **Hash-based verification proves the file is identical**. A re-scanned paper copy gets a different hash. QR-code
  verification of the stored original handles this case.
- Verification relies on the off-chain file staying available. IPFS pinning or institutional backups address this.

## Suggested report chapters

1. Introduction (problem, objectives, scope)
2. Literature survey (the 20 papers reviewed in the base paper, plus the gaps you identified)
3. System analysis (existing vs proposed system, feasibility, SRS)
4. System design (architecture, use-case, sequence, activity and class diagrams, contract data model)
5. Implementation (smart contract, storage, frontend, hashing, QR)
6. Testing (unit tests, smoke test, tamper tests, test-case table)
7. Results and discussion (benchmark tables and graphs, comparison with the base paper)
8. Conclusion and future scope (Merkle batching, Verifiable Credentials, Polygon, mobile app, DigiLocker integration)
