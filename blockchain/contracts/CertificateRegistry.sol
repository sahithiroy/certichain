// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title CertificateRegistry
/// @notice Stores SHA-256 fingerprints of academic certificates so anyone can verify them.
///         The certificate file itself lives off-chain (IPFS / storage server); only its
///         hash, storage ID (CID) and metadata are kept on-chain.
contract CertificateRegistry {
    struct Certificate {
        string certId;        // unique ID, e.g. "21CS045-483920"
        bytes32 fileHash;     // SHA-256 of the certificate file
        string storageId;     // IPFS CID or local storage key
        string studentId;
        string studentName;
        string course;
        string institution;   // name of the issuing institution
        uint256 issuedAt;     // block timestamp (UNIX seconds)
        address issuer;
        bool revoked;
        string revokeReason;
    }

    enum Status { NotFound, Valid, Tampered, Revoked }

    address public admin;
    mapping(address => bool) public isIssuer;
    mapping(address => string) public issuerName;

    mapping(string => Certificate) private certs;      // certId => certificate
    mapping(string => string[]) private studentCerts;  // studentId => certIds
    uint256 public totalCertificates;

    event IssuerAdded(address indexed issuer, string name);
    event IssuerRemoved(address indexed issuer);
    event CertificateIssued(string certId, string studentId, bytes32 fileHash, address indexed issuer, uint256 issuedAt);
    event CertificateRevoked(string certId, string reason, address indexed issuer, uint256 revokedAt);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin");
        _;
    }

    modifier onlyIssuer() {
        require(isIssuer[msg.sender], "Not an authorized issuer");
        _;
    }

    constructor(string memory adminInstitution) {
        admin = msg.sender;
        isIssuer[msg.sender] = true;
        issuerName[msg.sender] = adminInstitution;
        emit IssuerAdded(msg.sender, adminInstitution);
    }

    // ---------------- Issuer management ----------------

    function addIssuer(address account, string calldata name) external onlyAdmin {
        require(account != address(0), "Zero address");
        isIssuer[account] = true;
        issuerName[account] = name;
        emit IssuerAdded(account, name);
    }

    function removeIssuer(address account) external onlyAdmin {
        require(account != admin, "Cannot remove admin");
        isIssuer[account] = false;
        emit IssuerRemoved(account);
    }

    // ---------------- Certificates ----------------

    function issueCertificate(
        string calldata certId,
        bytes32 fileHash,
        string calldata storageId,
        string calldata studentId,
        string calldata studentName,
        string calldata course
    ) external onlyIssuer {
        require(bytes(certId).length > 0, "Empty certId");
        require(bytes(studentId).length > 0, "Empty studentId");
        require(fileHash != bytes32(0), "Empty hash");
        require(certs[certId].issuedAt == 0, "Certificate ID already exists");

        certs[certId] = Certificate({
            certId: certId,
            fileHash: fileHash,
            storageId: storageId,
            studentId: studentId,
            studentName: studentName,
            course: course,
            institution: issuerName[msg.sender],
            issuedAt: block.timestamp,
            issuer: msg.sender,
            revoked: false,
            revokeReason: ""
        });
        studentCerts[studentId].push(certId);
        totalCertificates++;

        emit CertificateIssued(certId, studentId, fileHash, msg.sender, block.timestamp);
    }

    function revokeCertificate(string calldata certId, string calldata reason) external {
        Certificate storage c = certs[certId];
        require(c.issuedAt != 0, "Certificate not found");
        require(msg.sender == c.issuer || msg.sender == admin, "Only issuer or admin");
        require(!c.revoked, "Already revoked");
        c.revoked = true;
        c.revokeReason = reason;
        emit CertificateRevoked(certId, reason, msg.sender, block.timestamp);
    }

    // ---------------- Verification (free, read-only) ----------------

    /// @notice Compare a file hash with the one recorded at issue time.
    function verifyCertificate(string calldata certId, bytes32 fileHash) external view returns (Status) {
        Certificate storage c = certs[certId];
        if (c.issuedAt == 0) return Status.NotFound;
        if (c.revoked) return Status.Revoked;
        return c.fileHash == fileHash ? Status.Valid : Status.Tampered;
    }

    function getCertificate(string calldata certId) external view returns (Certificate memory) {
        require(certs[certId].issuedAt != 0, "Certificate not found");
        return certs[certId];
    }

    function exists(string calldata certId) external view returns (bool) {
        return certs[certId].issuedAt != 0;
    }

    function getStudentCertificates(string calldata studentId) external view returns (string[] memory) {
        return studentCerts[studentId];
    }
}
