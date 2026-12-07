const { expect } = require("chai");
const { ethers } = require("hardhat");
const crypto = require("crypto");

const sha256 = (data) => "0x" + crypto.createHash("sha256").update(data).digest("hex");
const Status = { NotFound: 0n, Valid: 1n, Tampered: 2n, Revoked: 3n };

describe("CertificateRegistry", function () {
  let registry, admin, faculty, outsider;
  const original = Buffer.from("%PDF-1.4 Certificate: Asha Rao, B.Tech CSE, CGPA 8.9");
  const tampered = Buffer.from("%PDF-1.4 Certificate: Asha Rao, B.Tech CSE, CGPA 9.9");

  beforeEach(async function () {
    [admin, faculty, outsider] = await ethers.getSigners();
    const Registry = await ethers.getContractFactory("CertificateRegistry");
    registry = await Registry.deploy("Demo College");
    await registry.addIssuer(faculty.address, "Demo College - CSE Dept");
  });

  async function issue(certId = "21CS045-100001", file = original, signer = faculty) {
    return registry
      .connect(signer)
      .issueCertificate(certId, sha256(file), "local://abc", "21CS045", "Asha Rao", "B.Tech CSE");
  }

  describe("Issuing", function () {
    it("lets an authorized issuer issue a certificate", async function () {
      await expect(issue()).to.emit(registry, "CertificateIssued");
      const c = await registry.getCertificate("21CS045-100001");
      expect(c.studentName).to.equal("Asha Rao");
      expect(c.institution).to.equal("Demo College - CSE Dept");
      expect(c.issuer).to.equal(faculty.address);
      expect(await registry.totalCertificates()).to.equal(1n);
    });

    it("rejects unauthorized issuers", async function () {
      await expect(issue("X-1", original, outsider)).to.be.revertedWith("Not an authorized issuer");
    });

    it("rejects duplicate certificate IDs", async function () {
      await issue();
      await expect(issue()).to.be.revertedWith("Certificate ID already exists");
    });

    it("lists all certificates of a student", async function () {
      await issue("21CS045-1");
      await issue("21CS045-2");
      expect(await registry.getStudentCertificates("21CS045")).to.deep.equal(["21CS045-1", "21CS045-2"]);
    });
  });

  describe("Verification", function () {
    beforeEach(async () => issue());

    it("returns Valid for the original file", async function () {
      expect(await registry.verifyCertificate("21CS045-100001", sha256(original))).to.equal(Status.Valid);
    });

    it("returns Tampered when even one character changes", async function () {
      expect(await registry.verifyCertificate("21CS045-100001", sha256(tampered))).to.equal(Status.Tampered);
    });

    it("returns NotFound for unknown IDs", async function () {
      expect(await registry.verifyCertificate("FAKE-1", sha256(original))).to.equal(Status.NotFound);
    });

    it("detects 100/100 random single-byte modifications", async function () {
      const ids = [];
      for (let i = 0; i < 100; i++) {
        const file = crypto.randomBytes(2048);
        const id = `BULK-${i}`;
        await issue(id, file);
        const copy = Buffer.from(file);
        const pos = crypto.randomInt(copy.length);
        copy[pos] = copy[pos] ^ 0x01; // flip a single bit
        ids.push([id, file, copy]);
      }
      let detected = 0, validOk = 0;
      for (const [id, file, copy] of ids) {
        if ((await registry.verifyCertificate(id, sha256(copy))) === Status.Tampered) detected++;
        if ((await registry.verifyCertificate(id, sha256(file))) === Status.Valid) validOk++;
      }
      expect(detected).to.equal(100);
      expect(validOk).to.equal(100);
    });
  });

  describe("Revocation & admin", function () {
    beforeEach(async () => issue());

    it("lets the issuer revoke, after which verification reports Revoked", async function () {
      await expect(registry.connect(faculty).revokeCertificate("21CS045-100001", "Issued in error"))
        .to.emit(registry, "CertificateRevoked");
      expect(await registry.verifyCertificate("21CS045-100001", sha256(original))).to.equal(Status.Revoked);
      expect((await registry.getCertificate("21CS045-100001")).revokeReason).to.equal("Issued in error");
    });

    it("prevents outsiders from revoking", async function () {
      await expect(registry.connect(outsider).revokeCertificate("21CS045-100001", "x"))
        .to.be.revertedWith("Only issuer or admin");
    });

    it("only admin can add/remove issuers; removed issuers cannot issue", async function () {
      await expect(registry.connect(faculty).addIssuer(outsider.address, "X")).to.be.revertedWith("Only admin");
      await registry.removeIssuer(faculty.address);
      await expect(issue("NEW-1")).to.be.revertedWith("Not an authorized issuer");
    });
  });
});
