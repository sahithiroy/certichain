// Blockchain access. The backend signs with the institution's authorised account
// (requirement 6.4: only authorised institution accounts can issue or revoke).
const fs = require("fs");
const { ethers } = require("ethers");
const config = require("../config");
const { toBytes32, fromBytes32 } = require("./hashing");

const STATUS = ["none", "active", "revoked", "superseded"];
let cached;

function contract() {
  if (cached) return cached;
  if (!fs.existsSync(config.chain.contractFile))
    throw new Error(`Contract file not found at ${config.chain.contractFile}. Deploy the contract first (blockchain: npm run deploy:local).`);
  const { address, abi } = JSON.parse(fs.readFileSync(config.chain.contractFile, "utf8"));
  const provider = new ethers.JsonRpcProvider(config.chain.rpcUrl);
  provider.pollingInterval = 500;
  // NonceManager keeps nonces in order when several certificates are issued at once (bulk upload)
  const signer = new ethers.NonceManager(new ethers.Wallet(config.chain.privateKey, provider));
  cached = { registry: new ethers.Contract(address, abi, signer), address, signer };
  return cached;
}

async function send(fn) {
  const tx = await fn(contract().registry);
  const receipt = await tx.wait();
  if (receipt.status !== 1) throw new Error("Blockchain transaction failed");
  return receipt.hash;
}

const issue = (certId, pdfHash, metaHash) =>
  send((r) => r.issueCertificate(certId, toBytes32(pdfHash), toBytes32(metaHash)));

const reissue = (oldCertId, newCertId, pdfHash, metaHash) =>
  send((r) => r.reissueCertificate(oldCertId, newCertId, toBytes32(pdfHash), toBytes32(metaHash)));

const revoke = (certId) => send((r) => r.revokeCertificate(certId));

/** On-chain record, or { status: 'none' } if the ID was never recorded. */
async function get(certId) {
  const c = await contract().registry.getCertificate(certId);
  const status = STATUS[Number(c.status)];
  if (status === "none") return { status };
  return {
    status,
    pdfHash: fromBytes32(c.pdfHash),
    metadataHash: fromBytes32(c.metadataHash),
    issuer: c.issuer,
    issuedAt: new Date(Number(c.issuedAt) * 1000),
    statusChangedAt: Number(c.statusChangedAt) ? new Date(Number(c.statusChangedAt) * 1000) : null,
    replacedBy: c.replacedBy || null,
  };
}

async function info() {
  const { registry, address, signer } = contract();
  const account = await signer.getAddress();
  return { address, account, authorised: await registry.isIssuer(account) };
}

module.exports = { issue, reissue, revoke, get, info };
