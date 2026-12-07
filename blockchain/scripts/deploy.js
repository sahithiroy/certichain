// Deploys CertificateRegistry and writes its address + ABI into the frontend.
const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const institution = process.env.INSTITUTION_NAME || "Demo College of Engineering";
  const [deployer] = await hre.ethers.getSigners();
  console.log(`Deploying with account: ${deployer.address}`);

  const Registry = await hre.ethers.getContractFactory("CertificateRegistry");
  const registry = await Registry.deploy(institution);
  const receipt = await registry.deploymentTransaction().wait();
  const address = await registry.getAddress();
  console.log(`CertificateRegistry deployed to: ${address}`);

  const { chainId } = await hre.ethers.provider.getNetwork();
  const artifact = await hre.artifacts.readArtifact("CertificateRegistry");

  const outDir = path.join(__dirname, "..", "..", "frontend", "src", "contract");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, "CertificateRegistry.json"),
    JSON.stringify(
      {
        address,
        chainId: Number(chainId),
        network: hre.network.name,
        deployBlock: receipt.blockNumber,
        abi: artifact.abi,
      },
      null,
      2
    )
  );
  console.log(`Wrote address + ABI to frontend/src/contract/CertificateRegistry.json`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
