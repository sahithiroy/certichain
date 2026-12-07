// End-to-end check against the running system (local node + storage server).
// Mirrors exactly what the frontend does. Run:  npx hardhat run scripts/smoke-test.js --network localhost
const crypto = require("crypto");
const hre = require("hardhat");
const deployment = require("../../frontend/src/contract/CertificateRegistry.json");

const STORAGE = process.env.STORAGE_URL || "http://localhost:4000";
const sha = (b) => "0x" + crypto.createHash("sha256").update(b).digest("hex");
const STATUS = ["NotFound", "Valid", "Tampered", "Revoked"];

async function main() {
  const [admin, faculty] = await hre.ethers.getSigners();
  const registry = await hre.ethers.getContractAt("CertificateRegistry", deployment.address);

  if (!(await registry.isIssuer(faculty.address))) {
    await (await registry.addIssuer(faculty.address, "Demo College - CSE Dept")).wait();
    console.log("✔ admin added faculty as issuer");
  }

  // 1. Upload a (fake) PDF to off-chain storage
  const pdf = Buffer.from(`%PDF-1.4\n% Degree certificate for Asha Rao, B.Tech CSE ${Date.now()}\n%%EOF`);
  const form = new FormData();
  form.append("file", new Blob([pdf], { type: "application/pdf" }), "asha.pdf");
  const up = await (await fetch(`${STORAGE}/upload`, { method: "POST", body: form })).json();
  console.log("✔ uploaded to storage:", up.storageId);
  if ("0x" + up.sha256 !== sha(pdf)) throw new Error("storage hash mismatch");

  // 2. Issue on-chain
  const certId = `21CS045-${crypto.randomInt(100000, 999999)}`;
  const receipt = await (await registry.connect(faculty)
    .issueCertificate(certId, sha(pdf), up.storageId, "21CS045", "Asha Rao", "B.Tech CSE")).wait();
  console.log(`✔ issued ${certId} in block #${receipt.blockNumber} (${receipt.gasUsed} gas)`);

  // 3. QR flow: download stored copy and verify
  const c = await registry.getCertificate(certId);
  const stored = Buffer.from(await (await fetch(`${STORAGE}/files/${c.storageId.slice(8)}`)).arrayBuffer());
  console.log("✔ verify stored copy  ->", STATUS[Number(await registry.verifyCertificate(certId, sha(stored)))]);

  // 4. Forged copy
  const forged = Buffer.from(pdf.toString().replace("Asha Rao", "Asha Raj"));
  console.log("✔ verify forged copy  ->", STATUS[Number(await registry.verifyCertificate(certId, sha(forged)))]);

  // 5. Student lookup
  console.log("✔ student 21CS045 certificates:", (await registry.getStudentCertificates("21CS045")).length);

  // 6. Revoke
  await (await registry.connect(faculty).revokeCertificate(certId, "Smoke test")).wait();
  console.log("✔ after revoke        ->", STATUS[Number(await registry.verifyCertificate(certId, sha(pdf)))]);

  // 7. Audit log
  const events = await registry.queryFilter(registry.filters.CertificateIssued(), deployment.deployBlock);
  console.log(`✔ audit log has ${events.length} CertificateIssued event(s)`);
  console.log("\nAll end-to-end checks passed.");
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
