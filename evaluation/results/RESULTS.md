# CertiChain evaluation results

Generated 2026-12-13T18:26:57.396Z by `npm run evaluate`. Every number below was measured in this run; nothing is estimated.

**Environment:** OS: Windows_NT 10.0.26300 · CPU: 13th Gen Intel(R) Core(TM) i5-1335U (12 threads) · RAM: 15.7 GB · Node: v22.24.0 · MySQL: 8.4.13 · Blockchain: Hardhat local node

Times are in milliseconds and include the full HTTP round trip through the API (validation, OCR, database, encryption and blockchain). Latency columns read p50 / p95 / max. The blockchain is a local Hardhat node, so transaction times are lower than on a public network.

## Summary

| Check | Result |
|---|---|
| Genuine certificates verified as Valid (by QR/ID and by PDF upload) | 30/30 by ID, 30/30 by PDF |
| QR printed on the final PDF decodes to its verification link, and the file's SHA-256 equals the on-chain hash | 30/30 |
| Modified PDFs detected as Hash mismatch | 90/90 (100%) |
| Unchanged copies accepted as Valid | 10/10 |
| Large certificates (up to ~9 MB) issued and verified | 3/3; 11 MB file rejected with HTTP 400 |
| Bulk batch processed, approved and verified | 50/50 processed, 50 approved, 50 Valid |
| Concurrent verification (300 requests, 25 at a time) | 120.4 requests/s, 0 errors |
| Status and integrity cases as expected | 7/7 |
| Blockchain transactions containing student names or IDs | 0 of 85 |
| Automated test suite | 61/61 passed |

## E1. Genuine certificates

30 certificates: 20 PDFs with a text layer and 10 scanned images (5 PNG, 5 JPG). Each was submitted by faculty (with OCR and the AI check), approved by an admin (final PDF with QR, SHA-256, encryption, blockchain record), downloaded by the student and verified. For every final PDF, page 1 was rendered and the printed QR code decoded from the pixels: 30/30 decoded to the certificate's own verification link and hashed to exactly the value recorded on chain, which shows the QR was in the file before it was hashed.

| Type | n | Submit (OCR + AI check) | Approve (PDF + hash + chain) | Verify by ID | Verify by PDF upload | Valid |
|---|---|---|---|---|---|---|
| PDF | 20 | 62.3 / 111.7 / 512.5 | 337.6 / 404.2 / 733.1 | 36 / 44.3 / 53 | 45.7 / 52.2 / 52.7 | 20/20 |
| PNG | 5 | 872.5 / 2452.5 / 2452.5 | 717.9 / 809.1 / 809.1 | 35.1 / 43.7 / 43.7 | 48.5 / 55.2 / 55.2 | 5/5 |
| JPG | 5 | 883.3 / 979.9 / 979.9 | 330.9 / 437.5 / 437.5 | 36.7 / 40.2 / 40.2 | 41.8 / 44.9 / 44.9 | 5/5 |

## E2. Modified certificates

The final PDFs of 10 genuine certificates were each changed in 9 ways and uploaded for verification against their certificate ID. "Official record" shows how often a lookup by ID still returned the valid official record, which is the second verification route the requirements ask for.

| Modification | n | Expected | Outcome | Correct | Verify time | Official record by ID |
|---|---|---|---|---|---|---|
| Unchanged copy (control) | 10 | valid | valid: 10 | 10/10 | 43.7 / 51.1 / 51.1 | valid 10/10 |
| One bit flipped | 10 | hash_mismatch | hash_mismatch: 10 | 10/10 | 48 / 64.6 / 64.6 | valid 10/10 |
| Visible text added (e.g. grade changed) | 10 | hash_mismatch | hash_mismatch: 10 | 10/10 | 41.6 / 59.7 / 59.7 | valid 10/10 |
| Re-saved without changes | 10 | hash_mismatch | hash_mismatch: 10 | 10/10 | 41.9 / 59.7 / 59.7 | valid 10/10 |
| Metadata only (title changed) | 10 | hash_mismatch | hash_mismatch: 10 | 10/10 | 42.8 / 55.8 / 55.8 | valid 10/10 |
| Bytes appended after end of file | 10 | hash_mismatch | hash_mismatch: 10 | 10/10 | 35.3 / 47.5 / 47.5 | valid 10/10 |
| Extra page added | 10 | hash_mismatch | hash_mismatch: 10 | 10/10 | 43.9 / 48.9 / 48.9 | valid 10/10 |
| QR code covered | 10 | hash_mismatch | hash_mismatch: 10 | 10/10 | 41.3 / 59.8 / 59.8 | valid 10/10 |
| Truncated (last 1 KB missing) | 10 | hash_mismatch | hash_mismatch: 10 | 10/10 | 46 / 72 / 72 | valid 10/10 |
| A different genuine certificate | 10 | hash_mismatch | hash_mismatch: 10 | 10/10 | 34.8 / 46.3 / 46.3 | valid 10/10 |

Every modification, including a re-save with no visible change, was reported as Hash mismatch. This is the expected behaviour of byte-level hashing; the page explains that a mismatch is not by itself proof of fraud, and the ID lookup still shows the official record for comparison.

## E3. Large certificates

| Target | Upload | Final PDF | Pages | SHA-256 (ms) | Submit (ms) | Approve (ms) | Download (ms) | Verify by PDF (ms) | Genuine | 1 bit changed |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 MB | 0.98 MB | 0.99 MB | 2 | 1.07 | 108.9 | 364.9 | 56.9 | 65.9 | valid | hash_mismatch |
| 4 MB | 3.92 MB | 3.93 MB | 4 | 4.98 | 206.4 | 444.9 | 94.9 | 132.4 | valid | hash_mismatch |
| 9 MB | 8.83 MB | 8.83 MB | 6 | 8.96 | 269.7 | 489.4 | 174.6 | 154.4 | valid | hash_mismatch |

An upload of 11 MB (over the 10 MB limit) was refused with HTTP 400: "File is too large (max 10 MB)".

## E4. Multiple certificates

| Measure | Value |
|---|---|
| Certificates in one bulk batch (files + CSV) | 50 |
| Batch result | completed: 50 submitted, 0 failed |
| Upload request | 1049 ms |
| Upload to last certificate processed | 5176.9 ms (103.5 ms per certificate) |
| Admin approval of each certificate (p50 / p95 / max) | 321 / 370 / 410.1 ms |
| Certificates verified Valid by QR | 50/50 |
| Verification load: 300 QR checks, 25 concurrent | 2492 ms total, 120.4 requests/s |
| Verification latency under load (p50 / p95 / max) | 204.6 / 251.9 / 279.9 ms |
| Errors under load | 0 (all results Valid: yes) |

## E5. Status, integrity and privacy

| Case | Expected | Result | Pass | Note |
|---|---|---|---|---|
| Revoked certificate, checked by QR | revoked | revoked | yes |  |
| Revoked certificate, original PDF uploaded | revoked | revoked | yes |  |
| Corrected certificate: old ID | superseded | superseded | yes | replaced by CERT-30WF-23A6-F4P6-79JB |
| Corrected certificate: new ID | valid | valid | yes | new ID issued |
| Database record edited directly (marks changed) | integrity mismatch detected | integrity mismatch detected | yes | details hidden |
| Random well-formed ID that was never issued | not_found | not_found | yes |  |
| Malformed ID | not_found | not_found | yes |  |

Every one of the 85 transactions sent to the contract was decoded, and its input and event data searched for the students' names and IDs: 0 contained any. The chain holds only certificate IDs, hashes, the issuer, times and status.

| Contract function | Calls | Gas used (p50 / p95 / max) |
|---|---|---|
| issueCertificate | 83 | 125260 / 125260 / 142348 |
| revokeCertificate | 1 | 31920 / 31920 / 31920 |
| reissueCertificate | 1 | 157352 / 157352 / 157352 |

## Section 11 testing requirements

Each requirement is confirmed by the automated tests named here (results from this run: 61/61 passed), and where noted by the experiments above.

| Requirement | Automated tests | Result | Experiment |
|---|---|---|---|
| Faculty cannot approve their own certificate submission | ✔ faculty cannot approve, even their own submission<br>✔ enforces role permissions on the server | Pass |  |
| An unapproved certificate cannot be issued | ✔ an unapproved certificate is not issued: no ID, not on student dashboard, not verifiable<br>✔ rejection requires a reason | Pass |  |
| QR is embedded before the final PDF hash is generated | ✔ the downloaded PDF contains the QR / ID and its SHA-256 equals the blockchain hash<br>✔ works for PNG/JPG scans too (turned into a PDF, then QR, then hash) | Pass | E1 |
| The same original PDF matches and a changed PDF gives a hash mismatch | ✔ the same original PDF matches; a changed PDF gives Hash mismatch | Pass | E2, E3 |
| Scanning QR opens public verification without login | ✔ QR link opens verification without login and shows only permitted details | Pass | E1, E4 |
| A revoked certificate displays Revoked | ✔ a revoked certificate displays Revoked (revocation needs a reason) | Pass | E5 |
| A corrected certificate receives a new ID and old history remains available | ✔ a correction gets a new ID via a different admin, and the old one becomes Superseded with history kept | Pass | E5 |
| OCR results can be corrected before approval | ✔ faculty can correct OCR values before submission, and the corrections are recorded<br>✔ reads all five fields from a PDF with confidence<br>✔ reads a PNG scan with Tesseract OCR | Pass |  |
| AI risk results show reasons and do not automatically reject a certificate | ✔ flags mismatched details, ID format and unusual dates with reasons<br>✔ AI risk never rejects: a high-risk certificate is submitted and an admin can still approve it | Pass |  |
| Bulk upload reports each certificate's status and errors | ✔ processes each certificate separately and reports each one's status and errors<br>✔ failed items can be retried with corrected details or the missing file | Pass | E4 |
| Students can create and cancel share links | ✔ the student chooses the visible details and expiry; the link shows only those<br>✔ the student can cancel a link; it then stops working<br>✔ an expired link stops working | Pass |  |
| Admin dashboard totals and verification history are correct | ✔ totals match the records<br>✔ issuing, verifying and revoking update the totals, the day and the course<br>✔ records each verification with its method and result | Pass |  |

## Notes and limits

- The blockchain is a local Hardhat development node. Gas figures are exact for this contract; times on a public network would be dominated by block confirmation.
- OCR times depend on the CPU. Scanned images go through Tesseract; PDFs with a text layer are read directly, which is why they are much faster.
- The verification load test runs the client and server on the same machine, so it measures the server's throughput, not network latency.
- Sample sizes are small enough to run in a few minutes. Increase them in `scripts/evaluate.js` (`N`) for a longer run.
