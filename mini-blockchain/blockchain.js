// ------------------------------------------------------------------
// The paper's version: a simple hash-linked chain stored in a JSON file.
// It implements the paper's six formulas exactly, so you can study the
// concepts before using the real Ethereum smart contract.
//
//   node demo.js        -> issue, verify, tamper and integrity-check demo
// ------------------------------------------------------------------
const crypto = require("crypto");
const fs = require("fs");

const sha256 = (data) => crypto.createHash("sha256").update(data).digest("hex");

class Block {
  constructor(index, data, previousHash, timestamp = Math.floor(Date.now() / 1000)) {
    this.index = index;
    this.timestamp = timestamp;            // Formula 3: T = time()  (UNIX seconds)
    this.data = data;                      // certificate record
    this.previousHash = previousHash;
    this.hash = this.computeHash();        // Formula 2: CurrentHash = SHA256(blockData)
  }

  computeHash() {
    return sha256(this.index + this.timestamp + JSON.stringify(this.data) + this.previousHash);
  }
}

class CertificateChain {
  constructor(file = "blockchain.json") {
    this.file = file;
    this.chain = fs.existsSync(file) ? this.load() : [new Block(0, { genesis: true }, "0", 0)];
  }

  load() {
    return JSON.parse(fs.readFileSync(this.file, "utf8")).map((b) => Object.assign(Object.create(Block.prototype), b));
  }

  save() {
    fs.writeFileSync(this.file, JSON.stringify(this.chain, null, 2));
  }

  latest() {
    return this.chain[this.chain.length - 1];
  }

  /** Formula 1: H = SHA256(file). (Metadata is stored in the block, which has its own hash.) */
  static certificateHash(fileBuffer) {
    return sha256(fileBuffer);
  }

  /** Formula 4: UID = studentID + "-" + randomNumber */
  makeUID(studentId) {
    let uid;
    do uid = `${studentId}-${crypto.randomInt(100000, 999999)}`;
    while (this.find(uid));
    return uid;
  }

  issue(fileBuffer, { studentId, studentName, course }) {
    const uid = this.makeUID(studentId);
    const record = { uid, studentId, studentName, course, certHash: CertificateChain.certificateHash(fileBuffer) };
    const block = new Block(this.chain.length, record, this.latest().hash);
    this.chain.push(block);
    this.save();
    return block;
  }

  find(uid) {
    return this.chain.find((b) => b.data.uid === uid);
  }

  /** Formula 5: Hnew = SHA256(reuploadedFile); compare it with the stored hash. */
  verify(uid, fileBuffer) {
    const block = this.find(uid);
    if (!block) return "NOT_FOUND";
    if (!this.isValid().valid) return "CHAIN_CORRUPTED";
    return CertificateChain.certificateHash(fileBuffer) === block.data.certHash ? "VALID" : "TAMPERED";
  }

  /** Formula 6: SHA256(block[n-1]) == block[n].previousHash, and each block's own hash is correct. */
  isValid() {
    for (let i = 1; i < this.chain.length; i++) {
      const cur = this.chain[i], prev = this.chain[i - 1];
      if (cur.hash !== cur.computeHash()) return { valid: false, badBlock: i, reason: "block data was modified" };
      if (cur.previousHash !== prev.hash) return { valid: false, badBlock: i, reason: "link to previous block broken" };
    }
    return { valid: true };
  }
}

module.exports = { CertificateChain, Block, sha256 };
