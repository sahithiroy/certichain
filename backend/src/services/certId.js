// Random, unguessable certificate IDs (requirement 6.7).
// Format: CERT-XXXX-XXXX-XXXX-XXXX using Crockford base32 (no I, L, O, U), 80 random bits.
// Nothing in the ID is derived from the student's roll number, name or other details.
const crypto = require("crypto");

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

function randomCertId() {
  const bytes = crypto.randomBytes(10); // 80 bits -> 16 base32 chars
  let bits = 0n;
  for (const b of bytes) bits = (bits << 8n) | BigInt(b);
  let out = "";
  for (let i = 0; i < 16; i++) {
    out = ALPHABET[Number(bits & 31n)] + out;
    bits >>= 5n;
  }
  return `CERT-${out.match(/.{4}/g).join("-")}`;
}

const CERT_ID_RE = /^CERT-[0-9A-HJKMNP-TV-Z]{4}(-[0-9A-HJKMNP-TV-Z]{4}){3}$/;

/** Normalises user input (case, spaces, look-alike letters) to the canonical form. */
function normaliseCertId(input) {
  return String(input || "").trim().toUpperCase().replace(/\s+/g, "")
    .replace(/[IL]/g, "1").replace(/O/g, "0"); // "CERT" itself has none of I, L, O
}

const isCertId = (s) => CERT_ID_RE.test(s);

module.exports = { randomCertId, normaliseCertId, isCertId };
