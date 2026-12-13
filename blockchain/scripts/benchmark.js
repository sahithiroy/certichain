// Produces REAL numbers for the "Results" chapter of the report:
// gas per operation, tamper-detection rate, and hashing time vs file size.
// Run:  npm run benchmark
const crypto = require("crypto");
const hre = require("hardhat");

const sha256 = (b) => "0x" + crypto.createHash("sha256").update(b).digest("hex");

async function main() {
  const [admin] = await hre.ethers.getSigners();
  const registry = await (await hre.ethers.getContractFactory("CertificateRegistry")).deploy("Benchmark College");
  await registry.waitForDeployment();

  // 1. Gas cost of issuing / revoking
  const file = crypto.randomBytes(200 * 1024);
  const meta = sha256(Buffer.from("metadata"));
  const tx = await registry.issueCertificate("B-1", sha256(file), meta);
  const issueGas = (await tx.wait()).gasUsed;
  const stx = await registry.reissueCertificate("B-1", "B-2", sha256(crypto.randomBytes(1024)), meta);
  const reissueGas = (await stx.wait()).gasUsed;
  const rtx = await registry.revokeCertificate("B-2");
  const revokeGas = (await rtx.wait()).gasUsed;

  // 2. Tamper detection over N certificates
  const N = 200;
  let detected = 0, valid = 0;
  for (let i = 0; i < N; i++) {
    const f = crypto.randomBytes(4096);
    await registry.issueCertificate(`T-${i}`, sha256(f), meta);
    const t = Buffer.from(f);
    t[crypto.randomInt(t.length)] ^= 0x01;
    if (!(await registry.verify(`T-${i}`, sha256(t)))[1]) detected++;
    if ((await registry.verify(`T-${i}`, sha256(f)))[1]) valid++;
  }

  // 3. Verification latency (read call)
  const t0 = performance.now();
  for (let i = 0; i < 100; i++) await registry.verify(`T-${i}`, sha256(Buffer.from("x")));
  const verifyMs = (performance.now() - t0) / 100;

  // 4. SHA-256 time vs file size
  const sizes = [100 * 1024, 1024 * 1024, 5 * 1024 * 1024, 10 * 1024 * 1024];
  const hashTimes = sizes.map((s) => {
    const b = crypto.randomBytes(s);
    const s0 = performance.now();
    for (let i = 0; i < 10; i++) sha256(b);
    return { size: `${(s / 1024 / 1024).toFixed(2)} MB`, ms: ((performance.now() - s0) / 10).toFixed(2) };
  });

  // Rough cost estimate: gas * gasPrice(gwei) * ETH price
  const gwei = 10, ethUsd = 3000;
  const cost = (g) => ((Number(g) * gwei * 1e-9) * ethUsd).toFixed(2);

  console.log("\n===== CertiChain Benchmark =====");
  console.table([
    { operation: "issueCertificate", gas: issueGas.toString(), est_usd_mainnet_10gwei: cost(issueGas) },
    { operation: "reissueCertificate", gas: reissueGas.toString(), est_usd_mainnet_10gwei: cost(reissueGas) },
    { operation: "revokeCertificate", gas: revokeGas.toString(), est_usd_mainnet_10gwei: cost(revokeGas) },
    { operation: "verify (view)", gas: "0 (free read)", est_usd_mainnet_10gwei: "0.00" },
  ]);
  console.log(`Tamper detection : ${detected}/${N} = ${((detected / N) * 100).toFixed(1)}%`);
  console.log(`Genuine accepted : ${valid}/${N} = ${((valid / N) * 100).toFixed(1)}%`);
  console.log(`Avg verify latency (local node): ${verifyMs.toFixed(2)} ms`);
  console.log("SHA-256 hashing time vs file size:");
  console.table(hashTimes);
  console.log("(On Polygon / L2 networks the cost is typically < $0.01 per certificate.)");
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
