const STORAGE_URL = import.meta.env.VITE_STORAGE_URL || "http://localhost:4000";
const IPFS_GATEWAY = import.meta.env.VITE_IPFS_GATEWAY || "https://gateway.pinata.cloud";

/** SHA-256 of a File/Blob, as a 0x-prefixed bytes32 hex string (same format the contract stores). */
export async function sha256File(file) {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return "0x" + [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Upload a certificate file to the storage server (IPFS or local disk). */
export async function uploadFile(file) {
  const form = new FormData();
  form.append("file", file);
  let res;
  try {
    res = await fetch(`${STORAGE_URL}/upload`, { method: "POST", body: form });
  } catch {
    throw new Error(`Cannot reach storage server at ${STORAGE_URL}. Is it running?`);
  }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Upload failed");
  return data; // { storageId, sha256 }
}

/** Public URL for a stored certificate file. */
export function fileUrl(storageId) {
  if (!storageId) return null;
  if (storageId.startsWith("ipfs://")) return `${IPFS_GATEWAY}/ipfs/${storageId.slice(7)}`;
  if (storageId.startsWith("local://")) return `${STORAGE_URL}/files/${storageId.slice(8)}`;
  return null;
}

/** Download the stored copy of a certificate (used for QR-code verification). */
export async function fetchStoredFile(storageId) {
  const url = fileUrl(storageId);
  if (!url) throw new Error("No stored file for this certificate");
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not download stored file (${res.status})`);
  return res.blob();
}

export const verifyLink = (certId) => `${window.location.origin}/verify?id=${encodeURIComponent(certId)}`;
