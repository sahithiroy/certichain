const { expect } = require("chai");
const { ethers } = require("hardhat");
const crypto = require("crypto");

const sha256 = (data) => "0x" + crypto.createHash("sha256").update(data).digest("hex");
const Status = { None: 0n, Active: 1n, Revoked: 2n, Superseded: 3n };

describe("CertificateRegistry", function () {
  let registry, owner, issuer, outsider;
  const pdf = Buffer.from("%PDF-1.7 final certificate with QR");
  const changedPdf = Buffer.from("%PDF-1.7 final certificate with QR (edited)");
  const meta = sha256("{\"certId\":\"CERT-A\"}");

  beforeEach(async function () {
    [owner, issuer, outsider] = await ethers.getSigners();
    registry = await (await ethers.getContractFactory("CertificateRegistry")).deploy("Demo College");
    await registry.addIssuer(issuer.address);
  });

  const issue = (id = "CERT-A", signer = issuer) =>
    registry.connect(signer).issueCertificate(id, sha256(pdf), meta);

  describe("Issuing", function () {
    it("lets an authorised issuer record a certificate", async function () {
      await expect(issue()).to.emit(registry, "CertificateIssued");
      const c = await registry.getCertificate("CERT-A");
      expect(c.status).to.equal(Status.Active);
      expect(c.pdfHash).to.equal(sha256(pdf));
      expect(c.metadataHash).to.equal(meta);
      expect(c.issuer).to.equal(issuer.address);
      expect(await registry.totalIssued()).to.equal(1n);
    });

    it("stores no student personal data (struct has only hashes, issuer, times, status)", async function () {
      await issue();
      const c = await registry.getCertificate("CERT-A");
      expect(Object.keys(c.toObject())).to.have.members([
        "pdfHash", "metadataHash", "issuer", "issuedAt", "statusChangedAt", "status", "replacedBy",
      ]);
    });

    it("rejects unauthorised accounts", async function () {
      await expect(issue("CERT-A", outsider)).to.be.revertedWith("Not an authorised issuer");
    });

    it("rejects duplicate certificate IDs", async function () {
      await issue();
      await expect(issue()).to.be.revertedWith("Certificate ID already exists");
    });

    it("rejects empty hashes", async function () {
      await expect(registry.connect(issuer).issueCertificate("X", ethers.ZeroHash, meta)).to.be.revertedWith("Empty PDF hash");
      await expect(registry.connect(issuer).issueCertificate("X", sha256(pdf), ethers.ZeroHash)).to.be.revertedWith("Empty metadata hash");
    });

    it("only the owner manages issuers, and removed issuers lose access", async function () {
      await expect(registry.connect(outsider).addIssuer(outsider.address)).to.be.revertedWith("Only owner");
      await registry.removeIssuer(issuer.address);
      await expect(issue()).to.be.revertedWith("Not an authorised issuer");
    });
  });

  describe("Verification", function () {
    it("matches the same PDF and reports a mismatch for a changed PDF", async function () {
      await issue();
      let [status, match] = await registry.verify("CERT-A", sha256(pdf));
      expect(status).to.equal(Status.Active);
      expect(match).to.equal(true);
      [status, match] = await registry.verify("CERT-A", sha256(changedPdf));
      expect(match).to.equal(false);
    });

    it("reports None for unknown IDs", async function () {
      const [status, match] = await registry.verify("NOPE", sha256(pdf));
      expect(status).to.equal(Status.None);
      expect(match).to.equal(false);
    });
  });

  describe("Revocation and reissue", function () {
    it("revokes an active certificate", async function () {
      await issue();
      await expect(registry.connect(issuer).revokeCertificate("CERT-A")).to.emit(registry, "CertificateRevoked");
      expect((await registry.getCertificate("CERT-A")).status).to.equal(Status.Revoked);
      await expect(registry.connect(issuer).revokeCertificate("CERT-A")).to.be.revertedWith("Certificate not active");
    });

    it("blocks unauthorised revocation", async function () {
      await issue();
      await expect(registry.connect(outsider).revokeCertificate("CERT-A")).to.be.revertedWith("Not an authorised issuer");
    });

    it("reissue creates a new ID and marks the old one Superseded, keeping its history", async function () {
      await issue();
      const newPdf = Buffer.from("%PDF corrected");
      await expect(registry.connect(issuer).reissueCertificate("CERT-A", "CERT-B", sha256(newPdf), meta))
        .to.emit(registry, "CertificateSuperseded").withArgs("CERT-A", "CERT-B", issuer.address, anyUint());
      const old = await registry.getCertificate("CERT-A");
      expect(old.status).to.equal(Status.Superseded);
      expect(old.replacedBy).to.equal("CERT-B");
      expect(old.pdfHash).to.equal(sha256(pdf)); // original record preserved
      expect((await registry.getCertificate("CERT-B")).status).to.equal(Status.Active);
      await expect(registry.connect(issuer).reissueCertificate("CERT-A", "CERT-C", sha256(newPdf), meta))
        .to.be.revertedWith("Old certificate already superseded");
    });
  });
});

function anyUint() {
  return require("@nomicfoundation/hardhat-chai-matchers/withArgs").anyUint;
}
