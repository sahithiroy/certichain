// Encrypted off-chain file storage (requirement 6.3).
// Each file is written as: 12-byte IV | 16-byte GCM auth tag | AES-256-GCM ciphertext,
// under a random name that reveals nothing about the student or certificate.
const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const config = require("../config");

function encrypt(plain) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", config.fileKey, iv);
  const body = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]);
}

function decrypt(blob) {
  const iv = blob.subarray(0, 12);
  const tag = blob.subarray(12, 28);
  const decipher = crypto.createDecipheriv("aes-256-gcm", config.fileKey, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(blob.subarray(28)), decipher.final()]);
}

const keyPath = (key) => {
  if (!/^[a-f0-9]{48}\.bin$/.test(key)) throw new Error("Invalid storage key");
  return path.join(config.storageDir, key);
};

/** Encrypts and saves a buffer. Returns the random storage key. */
async function saveEncrypted(plain) {
  await fs.mkdir(config.storageDir, { recursive: true });
  const key = crypto.randomBytes(24).toString("hex") + ".bin";
  await fs.writeFile(keyPath(key), encrypt(plain), { flag: "wx" });
  return key;
}

async function readDecrypted(key) {
  return decrypt(await fs.readFile(keyPath(key)));
}

async function remove(key) {
  await fs.rm(keyPath(key), { force: true });
}

module.exports = { saveEncrypted, readDecrypted, remove, encrypt, decrypt };
