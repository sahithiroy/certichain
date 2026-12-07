// Demonstrates the paper's model end-to-end. Run: node demo.js
const fs = require("fs");
const path = require("path");
const { CertificateChain } = require("./blockchain");

const DB = path.join(__dirname, "blockchain.json");
if (fs.existsSync(DB)) fs.unlinkSync(DB); // fresh start for the demo
const chain = new CertificateChain(DB);

const line = (t) => console.log(`\n=== ${t} ===`);

line("1. Faculty issues two certificates");
const certA = Buffer.from("CERTIFICATE | Asha Rao | B.Tech CSE | CGPA 8.9");
const certB = Buffer.from("CERTIFICATE | Ravi Kumar | B.Tech ECE | CGPA 7.6");
const a = chain.issue(certA, { studentId: "21CS045", studentName: "Asha Rao", course: "B.Tech CSE" });
const b = chain.issue(certB, { studentId: "21EC012", studentName: "Ravi Kumar", course: "B.Tech ECE" });
for (const blk of [a, b])
  console.log(`Block #${blk.index}  UID=${blk.data.uid}\n  certHash=${blk.data.certHash}\n  prevHash=${blk.previousHash.slice(0, 16)}…  hash=${blk.hash.slice(0, 16)}…`);

line("2. Employer verifies the genuine certificate");
console.log(`verify(${a.data.uid}, original) ->`, chain.verify(a.data.uid, certA));

line("3. Student edits the CGPA 8.9 -> 9.9 and submits it");
const forged = Buffer.from("CERTIFICATE | Asha Rao | B.Tech CSE | CGPA 9.9");
console.log(`verify(${a.data.uid}, forged)   ->`, chain.verify(a.data.uid, forged));

line("4. Unknown certificate ID");
console.log("verify(FAKE-000000, forged) ->", chain.verify("FAKE-000000", forged));

line("5. An insider edits blockchain.json directly");
const raw = JSON.parse(fs.readFileSync(DB, "utf8"));
raw[1].data.certHash = require("./blockchain").sha256(forged); // swap in the forged hash
fs.writeFileSync(DB, JSON.stringify(raw, null, 2));
const reloaded = new CertificateChain(DB);
console.log("Integrity check:", reloaded.isValid());
console.log(`verify(${a.data.uid}, forged)   ->`, reloaded.verify(a.data.uid, forged));

line("6. LIMITATION of this centralized version");
console.log(
  "A determined insider can recompute EVERY block hash after editing, and the file looks valid again.\n" +
  "Only a DISTRIBUTED blockchain (the Ethereum smart contract in ../blockchain), where thousands of\n" +
  "nodes hold copies and consensus decides, makes rewriting history practically impossible."
);
