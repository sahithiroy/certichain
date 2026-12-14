// Deploys CertificateRegistry and writes its address + ABI for the backend.
// The backend's institution wallet is authorised as an issuer if INSTITUTION_ISSUER_ADDRESS is set
// (otherwise the deployer account itself is the issuer).
const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const institution = process.env.INSTITUTION_NAME || "Demo College of Engineering";
  const [deployer] = await hre.ethers.getSigners();
  console.log(`Deploying with account: ${deployer.address}`);

  const registry = await (await hre.ethers.getContractFactory("CertificateRegistry")).deploy(institution);
  const receipt = await registry.deploymentTransaction().wait();
  const address = await registry.getAddress();
  console.log(`CertificateRegistry deployed to: ${address}`);

  const issuer = process.env.INSTITUTION_ISSUER_ADDRESS;
  if (issuer && issuer.toLowerCase() !== deployer.address.toLowerCase()) {
    await (await registry.addIssuer(issuer)).wait();
    console.log(`Authorised issuer: ${issuer}`);
  }

  const { chainId } = await hre.ethers.provider.getNetwork();
  const artifact = await hre.artifacts.readArtifact("CertificateRegistry");
  const out = path.join(__dirname, "..", "..", "backend", "contract", "CertificateRegistry.json");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(
    out,
    JSON.stringify(
      { address, chainId: Number(chainId), network: hre.network.name, deployBlock: receipt.blockNumber, abi: artifact.abi },
      null,
      2
    )
  );
  console.log(`Wrote address + ABI to backend/contract/CertificateRegistry.json`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
