# Evaluation

Section 12 of the requirements asks for the system to be "tested with genuine, modified, large and multiple
certificates" and for the actual results to be reported. Section 11 lists the behaviours that testing must
confirm. This folder holds the method and the results.

## How to run

```bash
# MySQL running, and in another terminal: cd blockchain && npx hardhat node
cd backend
npm run evaluate              # full run, a few minutes
npm run evaluate -- --quick   # smaller samples, under a minute
```

The run uses the **test** database (`certichain_test`, or `EVAL_DB_NAME`) and **wipes it**. It refuses to run
against a database whose name does not end in `_test` or `_eval`. It deploys a fresh contract on the local
chain and drives the real API in-process, so every timing includes validation, OCR, the database, encryption
and the blockchain. It writes:

- `results/RESULTS.md`: the report, with tables ready to copy into a project report;
- `results/results.json`: the same data, machine-readable.

The exit code is non-zero if any expected outcome was not met.

## What it measures

| Experiment | Method | Shows |
|---|---|---|
| **E1 Genuine** | 20 PDFs with a text layer, 5 PNG and 5 JPG scans: submitted by faculty, approved by an admin, downloaded by the student, then verified by ID and by PDF upload. Page 1 of every final PDF is rendered and the printed QR code is decoded from the pixels. | Genuine certificates verify as Valid; the QR on the page links to the certificate and is inside the bytes whose hash is on chain (QR before hash); time for each stage. |
| **E2 Modified** | The final PDFs of 10 certificates, each changed 9 ways: one bit flipped, visible text added, re-saved unchanged, metadata edited, bytes appended, a page added, QR covered, truncated, swapped for another genuine certificate. Plus an unchanged copy as a control. | Detection rate per kind of change; the control stays Valid; the official record by ID is still available for comparison. |
| **E3 Large** | Certificates of about 1, 4 and 9 MB (multi-page, incompressible images), and an 11 MB file over the limit. | Issue and verification times and SHA-256 time as size grows; a bit flip in a large file is still detected; oversize uploads are refused. |
| **E4 Multiple** | One bulk batch of 50 certificates with a CSV, each approved separately, then 300 QR verifications with 25 at a time. | Batch processing time per certificate; every certificate keeps its own approval; throughput and latency under load. |
| **E5 Status and privacy** | Revocation, a correction (reissue), a database record edited directly, unknown and malformed IDs; then every contract transaction is decoded and searched for student names and IDs. | Revoked, Superseded and Not found are reported correctly; database tampering is detected; no personal data on chain; gas per operation. |
| **Section 11** | Runs the automated test suite and maps each section 11 requirement to the tests that confirm it. | Pass or fail per requirement, from that run. |

## Reading the results

- Times are milliseconds for the full HTTP round trip on the machine named in the report. Latency is given as
  p50 / p95 / max.
- The chain is a local Hardhat node, which mines instantly. On a public network, approval would also wait for
  block confirmation (seconds); gas figures do not change.
- A **re-saved PDF gives Hash mismatch**. That is correct for byte-level hashing and is the reason the system
  also offers lookup by ID, which shows the official record to compare against.
- The load test runs the client on the same machine as the server, so it measures server throughput, not
  network latency.
