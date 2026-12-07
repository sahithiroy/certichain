import { ethers } from "ethers";
import deployment from "../contract/CertificateRegistry.json";

export const STATUS = ["NotFound", "Valid", "Tampered", "Revoked"];
export const isDeployed = () => !!deployment.address && deployment.abi.length > 0;
export const deploymentInfo = deployment;

const RPC_URL = import.meta.env.VITE_RPC_URL || "http://127.0.0.1:8545";

/** Read-only contract: verification and lookups work without a wallet. */
export function getReadContract() {
  const provider = new ethers.JsonRpcProvider(RPC_URL);
  return new ethers.Contract(deployment.address, deployment.abi, provider);
}

/** Connect MetaMask, switch to the right network, and return the signer's address. */
export async function connectWallet() {
  if (!window.ethereum) throw new Error("MetaMask is not installed. Get it from https://metamask.io");
  const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
  await ensureNetwork();
  return accounts[0];
}

async function ensureNetwork() {
  const hexId = "0x" + deployment.chainId.toString(16);
  try {
    await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: hexId }] });
  } catch (err) {
    if (err.code === 4902 && deployment.chainId === 31337) {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [{
          chainId: hexId,
          chainName: "Hardhat Localhost",
          rpcUrls: [RPC_URL],
          nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
        }],
      });
    } else {
      throw err;
    }
  }
}

/** Contract connected to the MetaMask signer, for transactions. */
export async function getWriteContract() {
  await ensureNetwork();
  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  return new ethers.Contract(deployment.address, deployment.abi, signer);
}

/** Turn ethers / MetaMask errors into a readable message. */
export function errorMessage(err) {
  if (err?.code === "ACTION_REJECTED" || err?.code === 4001) return "Transaction rejected in MetaMask.";
  // "could not coalesce error" hides the real MetaMask / node error inside err.error or err.info.error
  const inner = err?.error?.data?.message || err?.error?.message || err?.info?.error?.data?.message || err?.info?.error?.message;
  if (err?.code === "UNKNOWN_ERROR" && inner) return inner;
  return err?.reason || err?.revert?.args?.[0] || inner || err?.shortMessage || err?.message || String(err);
}

/** Convert the struct returned by getCertificate into a plain object. */
export function toCert(c) {
  return {
    certId: c.certId,
    fileHash: c.fileHash,
    storageId: c.storageId,
    studentId: c.studentId,
    studentName: c.studentName,
    course: c.course,
    institution: c.institution,
    issuedAt: new Date(Number(c.issuedAt) * 1000),
    issuer: c.issuer,
    revoked: c.revoked,
    revokeReason: c.revokeReason,
  };
}

export const shortAddr = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "");
