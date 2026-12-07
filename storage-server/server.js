// Off-chain storage for certificate files.
//  - If PINATA_JWT is set: files are pinned to IPFS through Pinata -> storageId "ipfs://<CID>"
//  - Otherwise: files are saved to ./uploads on this machine     -> storageId "local://<sha256>"
// Only the file's SHA-256 hash and this storageId are written to the blockchain.
require("dotenv").config();
const express = require("express");
const multer = require("multer");
const cors = require("cors");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 4000;
const PINATA_JWT = process.env.PINATA_JWT;
const PINATA_GATEWAY = process.env.PINATA_GATEWAY || "https://gateway.pinata.cloud";
const UPLOAD_DIR = path.join(__dirname, "uploads");
const MAX_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED = ["application/pdf", "image/png", "image/jpeg"];

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const app = express();
app.use(cors());
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_SIZE } });

app.get("/health", (_req, res) => res.json({ ok: true, mode: PINATA_JWT ? "ipfs" : "local" }));

app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });
    if (!ALLOWED.includes(req.file.mimetype))
      return res.status(400).json({ error: "Only PDF, PNG or JPG allowed" });

    const hash = crypto.createHash("sha256").update(req.file.buffer).digest("hex");

    if (PINATA_JWT) {
      const form = new FormData();
      form.append("file", new Blob([req.file.buffer], { type: req.file.mimetype }), req.file.originalname);
      form.append("pinataMetadata", JSON.stringify({ name: `certificate-${hash.slice(0, 12)}` }));
      const r = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
        method: "POST",
        headers: { Authorization: `Bearer ${PINATA_JWT}` },
        body: form,
      });
      if (!r.ok) throw new Error(`Pinata error ${r.status}: ${await r.text()}`);
      const { IpfsHash } = await r.json();
      return res.json({ storageId: `ipfs://${IpfsHash}`, sha256: hash });
    }

    const ext = { "application/pdf": ".pdf", "image/png": ".png", "image/jpeg": ".jpg" }[req.file.mimetype];
    fs.writeFileSync(path.join(UPLOAD_DIR, hash + ext), req.file.buffer);
    res.json({ storageId: `local://${hash}${ext}`, sha256: hash });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Serve a stored file. For IPFS, redirect to the gateway.
app.get("/files/:id", (req, res) => {
  const id = path.basename(req.params.id); // prevent path traversal
  const file = path.join(UPLOAD_DIR, id);
  if (!fs.existsSync(file)) return res.status(404).json({ error: "File not found" });
  res.sendFile(file);
});

app.get("/ipfs/:cid", (req, res) => res.redirect(`${PINATA_GATEWAY}/ipfs/${encodeURIComponent(req.params.cid)}`));

app.use((err, _req, res, _next) => res.status(400).json({ error: err.message }));

app.listen(PORT, () =>
  console.log(`Storage server on http://localhost:${PORT}  (mode: ${PINATA_JWT ? "IPFS via Pinata" : "local disk"})`)
);
