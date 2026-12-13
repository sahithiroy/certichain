// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title CertificateRegistry
/// @notice On-chain registry of issued academic certificates.
///
/// Privacy (requirement 6.3): NO student personal data is stored here. Each record holds
/// only the random certificate ID, the SHA-256 hash of the final PDF (which already
/// contains its QR code), a hash of the off-chain metadata, the issuing account, the issue
/// time and the current status. Student name, ID, marks and the PDF itself stay off-chain.
contract CertificateRegistry {
    enum Status { None, Active, Revoked, Superseded }

    struct Certificate {
        bytes32 pdfHash;        // SHA-256 of the final PDF (QR already embedded)
        bytes32 metadataHash;   // SHA-256 of the canonical off-chain metadata
        address issuer;         // institution account that recorded it
        uint64 issuedAt;        // block timestamp (UNIX seconds)
        uint64 statusChangedAt; // when it was revoked / superseded (0 if active)
        Status status;
        string replacedBy;      // new certificate ID when superseded
    }

    address public owner;
    string public institutionName;
    mapping(address => bool) public isIssuer;

    mapping(string => Certificate) private certs;
    uint256 public totalIssued;

    event IssuerAdded(address indexed account);
    event IssuerRemoved(address indexed account);
    event CertificateIssued(string certId, bytes32 pdfHash, bytes32 metadataHash, address indexed issuer, uint256 issuedAt);
    event CertificateRevoked(string certId, address indexed by, uint256 at);
    event CertificateSuperseded(string oldCertId, string newCertId, address indexed by, uint256 at);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }

    modifier onlyIssuer() {
        require(isIssuer[msg.sender], "Not an authorised issuer");
        _;
    }

    constructor(string memory _institutionName) {
        owner = msg.sender;
        institutionName = _institutionName;
        isIssuer[msg.sender] = true;
        emit IssuerAdded(msg.sender);
    }

    // ---------------- Authorised institution accounts ----------------

    function addIssuer(address account) external onlyOwner {
        require(account != address(0), "Zero address");
        isIssuer[account] = true;
        emit IssuerAdded(account);
    }

    function removeIssuer(address account) external onlyOwner {
        require(account != owner, "Cannot remove owner");
        isIssuer[account] = false;
        emit IssuerRemoved(account);
    }

    // ---------------- Issue / revoke / reissue ----------------

    function issueCertificate(string calldata certId, bytes32 pdfHash, bytes32 metadataHash) external onlyIssuer {
        _issue(certId, pdfHash, metadataHash);
    }

    function revokeCertificate(string calldata certId) external onlyIssuer {
        Certificate storage c = certs[certId];
        require(c.status != Status.None, "Certificate not found");
        require(c.status == Status.Active, "Certificate not active");
        c.status = Status.Revoked;
        c.statusChangedAt = uint64(block.timestamp);
        emit CertificateRevoked(certId, msg.sender, block.timestamp);
    }

    /// @notice Correct a certificate: issue a new one with a new ID and mark the old one
    ///         Superseded (linked to the new ID). The old record is kept, never overwritten.
    function reissueCertificate(
        string calldata oldCertId,
        string calldata newCertId,
        bytes32 pdfHash,
        bytes32 metadataHash
    ) external onlyIssuer {
        Certificate storage old = certs[oldCertId];
        require(old.status != Status.None, "Old certificate not found");
        require(old.status != Status.Superseded, "Old certificate already superseded");
        _issue(newCertId, pdfHash, metadataHash);
        old.status = Status.Superseded;
        old.statusChangedAt = uint64(block.timestamp);
        old.replacedBy = newCertId;
        emit CertificateSuperseded(oldCertId, newCertId, msg.sender, block.timestamp);
    }

    function _issue(string calldata certId, bytes32 pdfHash, bytes32 metadataHash) private {
        require(bytes(certId).length > 0, "Empty certId");
        require(pdfHash != bytes32(0), "Empty PDF hash");
        require(metadataHash != bytes32(0), "Empty metadata hash");
        require(certs[certId].status == Status.None, "Certificate ID already exists");
        certs[certId] = Certificate({
            pdfHash: pdfHash,
            metadataHash: metadataHash,
            issuer: msg.sender,
            issuedAt: uint64(block.timestamp),
            statusChangedAt: 0,
            status: Status.Active,
            replacedBy: ""
        });
        totalIssued++;
        emit CertificateIssued(certId, pdfHash, metadataHash, msg.sender, block.timestamp);
    }

    // ---------------- Read-only (free) ----------------

    function getCertificate(string calldata certId) external view returns (Certificate memory) {
        return certs[certId]; // status == None means not found
    }

    /// @return status current status, pdfMatches whether the given hash equals the registered one
    function verify(string calldata certId, bytes32 pdfHash) external view returns (Status status, bool pdfMatches) {
        Certificate storage c = certs[certId];
        return (c.status, c.status != Status.None && c.pdfHash == pdfHash);
    }
}
