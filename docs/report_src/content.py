"""All report text, shared by build_docx.py and build_pdf.py.

Inline markup: **bold**, *italic*. Placeholders the student must fill are written in [SQUARE BRACKETS].
Block types:
  ("chapter", number, title)       ("h2", "1.1 Title")        ("h3", "Title")
  ("p", text)                      ("bullets", [..])          ("numbers", [..])
  ("table", caption, headers, rows, col_fractions)
  ("fig", file, caption, width_fraction)
  ("code", text)                   ("eq", text)               ("note", text)
"""

TITLE_SHORT = "CertiChain: Blockchain-Based Academic Certificate Verification Using Smart Contracts"

META = {
    "title": "CERTICHAIN: BLOCKCHAIN-BASED ACADEMIC CERTIFICATE VERIFICATION USING SMART CONTRACTS",
    "degree": "BACHELOR OF TECHNOLOGY",
    "branch": "COMPUTER SCIENCE AND ENGINEERING",
    "students": ["[STUDENT NAME 1]  ([ROLL NUMBER])", "[STUDENT NAME 2]  ([ROLL NUMBER])",
                 "[STUDENT NAME 3]  ([ROLL NUMBER])"],
    "guide": "[GUIDE NAME], [DESIGNATION]",
    "hod": "[HEAD OF DEPARTMENT NAME]",
    "department": "DEPARTMENT OF COMPUTER SCIENCE AND ENGINEERING",
    "college": "[COLLEGE NAME]",
    "university": "[AFFILIATED UNIVERSITY]",
    "place": "[CITY]",
    "year": "[MONTH YEAR]",
    "academic_year": "[2025–2026]",
}

BONAFIDE = [
    "This is to certify that the project report entitled **“CertiChain: Blockchain-Based Academic Certificate "
    "Verification Using Smart Contracts”** is the bonafide work of **[STUDENT NAME 1] ([ROLL NUMBER]), "
    "[STUDENT NAME 2] ([ROLL NUMBER]) and [STUDENT NAME 3] ([ROLL NUMBER])**, who carried out the project "
    "under my supervision in partial fulfilment of the requirements for the award of the degree of Bachelor of "
    "Technology in Computer Science and Engineering of [AFFILIATED UNIVERSITY] during the academic year "
    "[2025–2026].",
    "Certified further that, to the best of my knowledge, the work reported herein does not form part of any "
    "other project report or dissertation on the basis of which a degree or award was conferred on an earlier "
    "occasion on this or any other candidate.",
]

DECLARATION = [
    "We hereby declare that the project report entitled **“CertiChain: Blockchain-Based Academic Certificate "
    "Verification Using Smart Contracts”**, submitted to [COLLEGE NAME], affiliated to [AFFILIATED UNIVERSITY], "
    "in partial fulfilment of the requirements for the award of the degree of Bachelor of Technology in Computer "
    "Science and Engineering, is a record of original work carried out by us under the guidance of "
    "[GUIDE NAME], [DESIGNATION], Department of Computer Science and Engineering.",
    "The verification method implemented in this project builds on the published study “An Efficient "
    "Blockchain based approach to educational credential verification” (ICETEMS 2026, IEEE), which is "
    "acknowledged and cited throughout. The results embodied in this report have not been submitted to any "
    "other university or institute for the award of any degree or diploma.",
]

ACKNOWLEDGEMENT = [
    "We express our sincere gratitude to [PRINCIPAL NAME], Principal, [COLLEGE NAME], for providing the "
    "facilities and a supportive environment to carry out this project.",
    "We are thankful to [HEAD OF DEPARTMENT NAME], Head of the Department of Computer Science and Engineering, "
    "for constant encouragement and for the resources made available to us.",
    "We are deeply indebted to our project guide, [GUIDE NAME], [DESIGNATION], for valuable guidance, "
    "timely suggestions and patient review of our work at every stage of the project.",
    "We thank our project coordinator, [COORDINATOR NAME], and all the faculty members and laboratory staff of "
    "the department for their help. We also thank the open-source communities behind Ethereum, Solidity, "
    "Hardhat, ethers.js, React and IPFS, whose tools made this project possible.",
    "Finally, we thank our parents and friends for their support and encouragement throughout the course of "
    "this work.",
]

ABSTRACT = [
    "Academic certificates are among the most frequently forged documents. Employers, universities and "
    "government agencies still verify them by writing to the issuing institution, a process that takes days or "
    "weeks, costs money and depends on staff being available. Fake degree certificates, edited mark sheets and "
    "certificates from non-existent institutions continue to be reported every year. This project, "
    "**CertiChain**, implements a decentralised application (DApp) that lets anyone verify an academic "
    "certificate in seconds, without contacting the institution, and detects any change made to the "
    "certificate file.",
    "Following the approach of the base paper “An Efficient Blockchain based approach to educational "
    "credential verification” (ICETEMS 2026), each certificate is fingerprinted with the **SHA-256** "
    "cryptographic hash function. Where the base paper keeps its hash chain in a JSON file on a single server, "
    "CertiChain records the fingerprint, the student details and a storage reference in a **Solidity smart "
    "contract on the Ethereum blockchain**, so that no single party, including the institution’s own staff, "
    "can alter the record later. The certificate file itself is stored off-chain on **IPFS** through Pinata, "
    "with a local storage server as a fallback. Only authorised issuers (faculty accounts approved by an "
    "admin) can issue certificates; issued certificates can be revoked with a reason; every action is recorded "
    "as a blockchain event that forms a public audit trail; and each certificate carries a **QR code** that "
    "opens its verification page directly.",
    "The system was implemented with Solidity 0.8.24 and Hardhat, a React and Vite web front end using "
    "ethers.js v6 and MetaMask, and an Express storage server. All 11 automated contract tests pass and the "
    "end-to-end test covering upload, issue, verify, tamper detection, revocation and audit passes. In the "
    "evaluation, **200 out of 200 tampered files (100 %) were detected** and 200 out of 200 genuine files "
    "were accepted, with an average verification time of 2.11 ms on the local node. Issuing a certificate "
    "costs about 307,000 gas (about US $9 on Ethereum mainnet at 10 gwei, and under one cent on a layer-2 "
    "network such as Polygon); verification is a read-only call and is free.",
    "**Keywords:** blockchain, Ethereum, smart contract, Solidity, academic certificate verification, SHA-256, "
    "IPFS, decentralised application, QR code, credential fraud.",
]

ABBREVIATIONS = [
    ("ABI", "Application Binary Interface"), ("API", "Application Programming Interface"),
    ("CID", "Content Identifier (IPFS)"), ("CORS", "Cross-Origin Resource Sharing"),
    ("CSS", "Cascading Style Sheets"), ("DApp", "Decentralised Application"),
    ("DFD", "Data Flow Diagram"), ("DLT", "Distributed Ledger Technology"),
    ("ECDSA", "Elliptic Curve Digital Signature Algorithm"),
    ("EIP", "Ethereum Improvement Proposal"), ("ETH", "Ether (Ethereum’s currency)"),
    ("EVM", "Ethereum Virtual Machine"), ("gwei", "10⁻⁹ ETH, the unit of gas price"),
    ("HTML", "HyperText Markup Language"), ("HTTP", "HyperText Transfer Protocol"),
    ("IPFS", "InterPlanetary File System"), ("JSON", "JavaScript Object Notation"),
    ("JSON-RPC", "JSON Remote Procedure Call"), ("JWT", "JSON Web Token"),
    ("L2", "Layer-2 (network built on top of Ethereum)"), ("PDF", "Portable Document Format"),
    ("PoS", "Proof of Stake"), ("PoW", "Proof of Work"), ("QR", "Quick Response (code)"),
    ("RAM", "Random Access Memory"), ("RPC", "Remote Procedure Call"),
    ("SHA-256", "Secure Hash Algorithm, 256-bit"), ("UI", "User Interface"),
    ("UID", "Unique Identifier"), ("UML", "Unified Modeling Language"),
    ("URL", "Uniform Resource Locator"), ("VC", "Verifiable Credential (W3C)"),
]

CHAPTERS = [
    # =================================================================== CHAPTER 1
    ("chapter", "1", "INTRODUCTION"),
    ("h2", "1.1 Background"),
    ("p", "A degree certificate is the main evidence a graduate has of years of study. It is checked when the "
          "graduate applies for a job, for higher studies, for a visa or for a professional licence. Each of "
          "these checks needs the same answer: was this certificate really issued by this institution to this "
          "person, and is it still the same document that was issued?"),
    ("p", "Today that answer is usually obtained by writing to the university. The verifier sends a scanned "
          "copy, the examination branch searches its records, and a reply is sent back by post or e-mail. The "
          "process can take from a few days to several weeks, often carries a fee, and fails completely when "
          "the institution has closed or its records are incomplete. Because the check is slow and expensive, "
          "many verifiers simply skip it, which is exactly what makes forged certificates profitable."),
    ("h2", "1.2 Academic Credentials and Certificate Fraud"),
    ("p", "Certificate fraud takes several forms. A genuine certificate may be **edited**, for example to "
          "raise a CGPA from 6.9 to 8.9 or to change the year of passing. A certificate may be **fabricated** "
          "in the name of a real institution. Certificates may be sold by **diploma mills**, organisations that "
          "call themselves universities but provide no education. Finally, a certificate that was legitimately "
          "issued may later be **withdrawn** by the institution, for instance after malpractice is proven, "
          "while the holder continues to use the paper copy."),
    ("p", "Modern editing and printing tools make the first two forms very easy and hard to detect by eye. A "
          "PDF can be changed in minutes, and a printed copy with the correct logo, seal and signature looks "
          "authentic. What is needed is a check that does not depend on how the document looks, but on "
          "whether its exact content matches a record that the forger cannot change."),
    ("h2", "1.3 Role of Blockchain"),
    ("p", "A blockchain is a ledger that is replicated across many computers. Records are grouped into blocks, "
          "and each block contains the cryptographic hash of the previous block, so changing any old record "
          "would change every later hash and would be rejected by the other copies of the ledger [1]. Once a "
          "record has been accepted, it cannot be modified or deleted by any single party, including the party "
          "that wrote it."),
    ("p", "Ethereum extends this idea with **smart contracts**: programs whose code and data live on the "
          "blockchain and are executed identically by every node [2]. A smart contract can therefore enforce "
          "rules such as “only an approved faculty account may issue a certificate” or “a certificate ID "
          "cannot be reused”, and anyone can read its data without asking permission. These properties, "
          "tamper-resistance, transparency and rules enforced by code, match the requirements of certificate "
          "verification closely [3]."),
    ("h2", "1.4 Cryptographic Hashing and QR-Based Verification"),
    ("p", "Storing whole certificate files on a blockchain would be very expensive. Instead, CertiChain stores "
          "a **fingerprint** of the file computed with the SHA-256 hash function [4]. SHA-256 maps a file of "
          "any size to a 256-bit value. Changing even a single bit of the file produces a completely different "
          "hash, and it is computationally infeasible to construct a different file with the same hash. "
          "Comparing the hash of the file a verifier holds with the hash recorded on the blockchain therefore "
          "proves whether the file is byte-for-byte identical to the one that was issued."),
    ("p", "To make the check convenient, every certificate is linked to a **QR code** that encodes the address "
          "of its verification page. A verifier scans the code with a phone camera and immediately sees the "
          "on-chain record and its status, without typing the certificate ID."),
    ("h2", "1.5 Problem Statement"),
    ("p", "To design and implement a system that allows any third party to verify, instantly and without "
          "contacting the issuing institution, that an academic certificate was issued by an authorised "
          "issuer, that it has not been altered in any way, and that it has not been revoked; while ensuring "
          "that the issuance records themselves cannot be altered by any single party, including insiders at "
          "the institution."),
    ("h2", "1.6 Motivation"),
    ("p", "The base paper for this project [5] demonstrates that SHA-256 fingerprints and a hash-linked chain "
          "can detect tampered certificates. However, its chain is stored as a JSON file on one server. Anyone "
          "with access to that server, such as an administrator or an attacker who compromises it, can edit a "
          "record and recompute every subsequent hash, and the chain will still appear valid. The paper also "
          "mentions revocation without implementing it and provides no audit trail. We were motivated to keep "
          "the simple and effective hash-based idea, and to move the record to a public blockchain where these "
          "weaknesses disappear."),
    ("h2", "1.7 Objectives"),
    ("numbers", [
        "To implement a Solidity smart contract that records certificate fingerprints and details, and "
        "returns one of four statuses on verification: Valid, Tampered, Revoked or Not Found.",
        "To restrict issuing to authorised issuer accounts managed by an admin, enforced by the contract.",
        "To store certificate files off-chain on IPFS, with a local storage fallback, keeping only the hash and "
        "storage reference on-chain.",
        "To support revocation of a certificate with a recorded reason, and a public, event-based audit log.",
        "To build a web application for issuers, students and verifiers, including QR-code verification.",
        "To reproduce the base paper’s method as a baseline and to evaluate both quantitatively: tamper "
        "detection rate, verification time, hashing time and transaction cost.",
    ]),
    ("h2", "1.8 Scope of the Project"),
    ("p", "The project covers the complete life cycle of a digital academic certificate: issuer onboarding, "
          "issuing, storage, distribution to the student, verification by a third party, revocation and "
          "auditing. It is implemented and tested on a local Ethereum network (Hardhat) and can be deployed "
          "unchanged to the public Sepolia test network or any Ethereum-compatible network. Certificates are "
          "accepted as PDF, PNG or JPG files up to 10 MB."),
    ("p", "The project does not attempt to verify paper certificates that have been printed and re-scanned, "
          "because a scan is a different file with a different hash. It also does not cover the integration of "
          "CertiChain with a university’s existing examination software, which is left as future work."),
    ("h2", "1.9 Organisation of the Report"),
    ("p", "Chapter 2 surveys related work on blockchain-based credentials. Chapter 3 describes the existing "
          "system and the base paper, and their limitations. Chapter 4 presents the proposed system. Chapter 5 "
          "gives the system design with architecture, data-flow, UML and data-model diagrams. Chapter 6 "
          "explains the methodology, and Chapter 7 the implementation. Chapter 8 reports the experimental "
          "results. Chapter 9 walks through the application’s user interface, and Chapter 10 concludes the "
          "report with limitations and future scope."),

    # =================================================================== CHAPTER 2
    ("chapter", "2", "LITERATURE SURVEY"),
    ("h2", "2.1 Introduction"),
    ("p", "This chapter reviews the foundations on which CertiChain is built, blockchain and smart contracts, "
          "and the main systems and studies that have applied them to educational credentials. The aim is to "
          "identify what each contributes and what gap remains for this project to address."),
    ("h2", "2.2 Review of Related Work"),
    ("h3", "Bitcoin: A Peer-to-Peer Electronic Cash System (Nakamoto, 2008)"),
    ("p", "Nakamoto introduced the blockchain as a chain of hash-linked blocks agreed upon by proof-of-work "
          "consensus among untrusting peers [1]. The paper showed that a public, append-only ledger can be "
          "maintained without a central authority. Every blockchain-based credential system, including this "
          "one, relies on this property to make issued records immutable."),
    ("h3", "Ethereum: A Secure Decentralised Generalised Transaction Ledger (Wood, 2014)"),
    ("p", "The Ethereum yellow paper specifies a blockchain with a Turing-complete virtual machine, the EVM, "
          "that runs smart contracts [2]. Contract storage, events and gas-metered execution, which CertiChain "
          "uses directly, are defined here. Ethereum’s move to proof-of-stake in 2022 greatly reduced its "
          "energy use, which removed one of the common objections to using it for public-sector records."),
    ("h3", "Blockchain in Education (Grech and Camilleri, 2017)"),
    ("p", "This European Commission Joint Research Centre report studied how blockchain could be applied to "
          "education [3]. It identified certificate verification as the most mature use case, argued that "
          "storing only hashes on-chain is essential for privacy, and highlighted issuer identity and "
          "revocation as open problems. CertiChain follows its recommendation to keep files off-chain and "
          "addresses both open problems explicitly."),
    ("h3", "Blockcerts (MIT Media Lab and Learning Machine, 2016)"),
    ("p", "Blockcerts is an open standard for blockchain certificates [6]. An issuer signs a JSON certificate, "
          "anchors a Merkle root of a batch of certificates in a Bitcoin or Ethereum transaction, and gives the "
          "student the file with a Merkle proof. Verification checks the proof, the issuer’s key and a "
          "revocation list hosted by the issuer. Blockcerts is efficient because many certificates share one "
          "transaction, but its revocation list and issuer profile are hosted on the issuer’s web server, so "
          "they disappear if that server does."),
    ("h3", "EduCTX (Turkanović et al., 2018)"),
    ("p", "EduCTX proposes a global higher-education credit platform based on the Ark blockchain, in which "
          "institutions award ECTS-like credits to students as tokens [7]. It shows that a blockchain can serve "
          "as a shared record across many institutions, but it focuses on course credits rather than on "
          "verifying a specific certificate document, and requires a dedicated blockchain network."),
    ("h3", "ECBC: Education Certificate Blockchain (Xu et al., 2017)"),
    ("p", "Xu et al. designed a blockchain model for education certificates with a custom data structure "
          "that supports fast queries [8]. Their work demonstrated that certificate lookups on a blockchain "
          "can be made efficient, but it relies on a purpose-built chain operated by a consortium."),
    ("h3", "Blockchain and the Future of Digital Learning Credentials (Jirgensons and Kapenieks, 2018)"),
    ("p", "This study discussed how blockchain credentials could support lifelong learning and "
          "micro-credentials, and analysed barriers to adoption such as institutional trust, key management "
          "and standardisation [9]. It stresses that the usability of the verification step decides whether "
          "such systems are adopted, which motivated our QR-code verification."),
    ("h3", "W3C Verifiable Credentials Data Model (2019, v2.0 2025)"),
    ("p", "The W3C standard defines a common data model for digitally signed claims, such as a degree, "
          "issued by an issuer to a holder and checked by a verifier [10]. It is independent of any "
          "blockchain and is being adopted by governments and wallets. It is the natural target format for "
          "future versions of CertiChain."),
    ("h3", "An Efficient Blockchain Based Approach to Educational Credential Verification (ICETEMS 2026)"),
    ("p", "The base paper of this project [5] proposes a system in which faculty upload certificates, a SHA-256 "
          "hash of each certificate is stored in a block of a hash-linked chain, and verifiers re-upload a "
          "certificate to compare its hash with the stored one. The paper defines six formulas for hashing, "
          "block linking, timestamps, unique IDs, re-verification and chain integrity, and reports fast "
          "verification. The chain, however, is held in a JSON file on a single server, revocation is only "
          "mentioned, and the method used to obtain the reported results is not described."),
    ("h2", "2.3 Comparative Analysis"),
    ("table", "Comparison of related work",
     ["Work", "Ledger", "Files", "Revocation", "Limitation"],
     [["Nakamoto [1]", "Bitcoin (PoW)", "–", "–", "Payments only; no programmable rules"],
      ["Wood [2]", "Ethereum (EVM)", "–", "–", "General platform; no credential design"],
      ["Grech & Camilleri [3]", "Survey", "Hash on-chain", "Open problem", "No implementation"],
      ["Blockcerts [6]", "Bitcoin / Ethereum", "Held by student", "Issuer-hosted list", "Revocation and issuer profile depend on issuer’s server"],
      ["EduCTX [7]", "Ark (dedicated)", "–", "–", "Credits, not documents; own network"],
      ["ECBC [8]", "Consortium chain", "Off-chain", "Partial", "Purpose-built chain"],
      ["Base paper [5]", "JSON file, one server", "Local / cloud", "Mentioned only", "Insider can rewrite the chain"],
      ["**CertiChain**", "Ethereum smart contract", "IPFS + local fallback", "On-chain with reason", "Gas cost on mainnet"]],
     [0.17, 0.18, 0.17, 0.17, 0.31]),
    ("h2", "2.4 Research Gap"),
    ("bullets", [
        "Simple hash-based systems such as the base paper are easy to use but keep their record in one place "
        "that an insider can change, so the integrity guarantee is weaker than it appears.",
        "Standards such as Blockcerts solve integrity but leave revocation and issuer identity on the "
        "issuer’s own web server.",
        "Few systems implement revocation with a recorded reason and a public audit trail in the same "
        "tamper-proof ledger as the certificates themselves.",
        "Published results are often given without the method used to measure them, so they cannot be "
        "reproduced.",
    ]),
    ("h2", "2.5 Summary"),
    ("p", "The literature agrees that blockchain is well suited to certificate verification, that only hashes "
          "should be stored on-chain, and that issuer identity and revocation are the hard parts. CertiChain "
          "takes the simple hash-matching method of the base paper and implements it as an Ethereum smart "
          "contract in which issuer authorisation, revocation and the audit trail are all part of the same "
          "immutable record, and reports results with a reproducible method."),

    # =================================================================== CHAPTER 3
    ("chapter", "3", "EXISTING SYSTEM"),
    ("h2", "3.1 Manual Verification"),
    ("p", "In the conventional process, shown in the figure below, a verifier who receives a certificate "
          "contacts the issuing institution, usually by e-mail or post with a scanned copy and an "
          "authorisation letter from the candidate. A clerk searches the institution’s records, compares the "
          "details, and sends a confirmation."),
    ("fig", "fig_3_1_existing_process.png", "Conventional manual certificate verification process", 0.9),
    ("p", "The process has several weaknesses:"),
    ("bullets", [
        "**Slow:** a reply takes days or weeks, and longer during admission and recruitment seasons.",
        "**Costly:** institutions often charge a fee and need staff dedicated to verification requests.",
        "**Unreliable:** the clerk compares the visible details, so a well-made forgery with correct details "
        "can pass, and records may be missing for older batches or closed institutions.",
        "**Not scalable:** a recruiter screening hundreds of candidates cannot verify every certificate.",
        "**No revocation signal:** a certificate withdrawn by the institution remains in circulation.",
    ]),
    ("h2", "3.2 Centralised Digital Repositories"),
    ("p", "Government repositories such as DigiLocker and the National Academic Depository allow institutions "
          "to upload certificates that verifiers can then fetch online. They greatly speed up verification, "
          "but they are centralised: the operator of the database can change or delete records, the service "
          "must be available at the moment of verification, and coverage depends on each institution joining "
          "and uploading its records."),
    ("h2", "3.3 Base Paper System"),
    ("p", "The base paper [5] replaces manual checks with a hash-based system. A faculty member logs in and "
          "uploads a certificate. The system computes its SHA-256 hash, creates a block containing the hash, "
          "the student’s details, a timestamp, a unique certificate ID and the hash of the previous block, and "
          "appends the block to a chain stored as a JSON file on the server. To verify, a user uploads the "
          "certificate again; the system recomputes the hash and compares it with the stored one. The paper’s "
          "six formulas are reproduced in Chapter 6, and we implemented the system in full as a baseline "
          "(the *mini-blockchain* module of this project)."),
    ("h2", "3.4 Limitations of the Base Paper System"),
    ("bullets", [
        "**Single point of control:** the chain is a file on one server. An administrator or an attacker with "
        "server access can edit a block and recompute every later hash; the chain-integrity check (Formula 6) "
        "then still passes. We demonstrate this attack in Section 8.7.",
        "**Single point of failure:** if the server is down, no certificate can be verified.",
        "**Weak issuer control:** issuer permission is a login check in the application, not a rule that "
        "verifiers can inspect.",
        "**No revocation:** revocation is mentioned but not implemented, so a withdrawn certificate still "
        "verifies as genuine.",
        "**No audit trail:** there is no record of who issued or changed what, and when.",
        "**Inconsistent hashing:** at issue time the hash covers the file and metadata, but at verification "
        "time only the file is hashed, so the two cannot match as written.",
        "**Unreproducible results:** the reported results do not state how they were measured.",
    ]),
    ("h2", "3.5 Summary"),
    ("p", "Manual verification is slow and easy to defeat, centralised repositories depend on a trusted "
          "operator, and the base paper’s hash chain detects tampering only as long as its single server is "
          "trustworthy. These limitations lead directly to the requirements of the proposed system."),

    # =================================================================== CHAPTER 4
    ("chapter", "4", "PROPOSED SYSTEM"),
    ("h2", "4.1 Overview"),
    ("p", "CertiChain is a decentralised application with three parts: a **smart contract** on an Ethereum "
          "network that holds the authoritative record, an **off-chain storage** service that keeps the "
          "certificate files, and a **web application** through which issuers, students and verifiers interact "
          "with both. No CertiChain server is needed for verification: the web page reads the contract "
          "directly from the blockchain."),
    ("fig", "fig_4_1_architecture.png", "High-level architecture of CertiChain", 0.95),
    ("h2", "4.2 Actors and Roles"),
    ("table", "Actors and their permissions",
     ["Actor", "How identified", "Can do"],
     [["Admin", "Account that deployed the contract", "Add and remove issuers; issue; revoke any certificate"],
      ["Issuer (faculty)", "Account approved by the admin", "Issue certificates; revoke certificates it issued"],
      ["Student", "Student ID / roll number", "View and download own certificates and QR codes"],
      ["Verifier (anyone)", "No account needed", "Verify a certificate; view the audit log"]],
     [0.2, 0.32, 0.48]),
    ("p", "Roles are enforced by the contract itself. An account that is not on the issuer list cannot issue a "
          "certificate even if it uses a modified copy of the web application, because the transaction is "
          "rejected by every node of the network."),
    ("h2", "4.3 Workflow"),
    ("fig", "fig_4_2_workflow.png", "End-to-end workflow of CertiChain", 0.95),
    ("numbers", [
        "The admin approves a faculty account as an issuer, recording the institution’s name.",
        "The issuer fills in the student ID, name and course, and selects the certificate file.",
        "The browser computes the file’s SHA-256 hash; the file is uploaded to IPFS (or the local store), "
        "which returns a storage ID. The browser checks that the storage server computed the same hash.",
        "The issuer signs a transaction in MetaMask that calls issueCertificate. The contract stores the "
        "record and emits a CertificateIssued event. The page shows the certificate ID and a QR code.",
        "The student retrieves the certificate and QR code from the Student page using their student ID.",
        "A verifier scans the QR code or enters the certificate ID, optionally uploads the copy received, and "
        "the page reports Valid, Tampered, Revoked or Not Found.",
        "If needed, the issuer or admin revokes the certificate with a reason; later verifications report "
        "Revoked and show the reason.",
    ]),
    ("h2", "4.4 Hash-Based Fingerprinting"),
    ("p", "The figure below shows the property on which the system relies. The original certificate (CGPA 8.9) "
          "and a copy edited to show CGPA 9.9 differ by one character, yet their SHA-256 hashes, computed by "
          "the implemented system, share no visible pattern. The contract stores only the 32-byte hash; the "
          "file is never needed on-chain."),
    ("fig", "fig_4_3_hashing.png", "SHA-256 fingerprints of an original and a tampered certificate", 0.95),
    ("h2", "4.5 Verification Decision"),
    ("p", "The contract’s verifyCertificate function returns one of four statuses using the decision in the "
          "figure below. Revocation is checked before the hash, so a revoked certificate is reported as revoked "
          "even if the file is genuine."),
    ("fig", "fig_4_4_verify_decision.png", "Verification decision logic", 0.8),
    ("h2", "4.6 Off-Chain Storage"),
    ("p", "Certificate files are stored on the **InterPlanetary File System (IPFS)** through the Pinata pinning "
          "service. IPFS addresses a file by a content identifier (CID) derived from its content, so the "
          "address itself changes if the file changes. If no Pinata key is configured, the storage server saves "
          "the file to its local disk under its SHA-256 hash. In both cases the contract stores only the "
          "storage ID (ipfs://CID or local://hash.ext). Because verification compares hashes, a file returned "
          "by any storage can always be checked against the blockchain."),
    ("h2", "4.7 Revocation and Audit Trail"),
    ("p", "A certificate can be revoked by its issuer or by the admin, with a written reason. Revocation sets a "
          "flag on the record; the record itself is never deleted, so the history remains visible. Every "
          "change, adding or removing an issuer, issuing and revoking, emits a blockchain event. The Audit page "
          "reads these events directly from the chain, giving a public, time-ordered log that nobody can edit."),
    ("h2", "4.8 Comparison with the Base Paper"),
    ("table", "Base paper system vs proposed system",
     ["Aspect", "Base paper [5]", "CertiChain (proposed)"],
     [["Ledger", "JSON hash chain on one server", "Ethereum smart contract (local, Sepolia or any EVM network)"],
      ["Who can alter records", "Anyone with server access", "Nobody; only new transactions can be added"],
      ["Issuer control", "Faculty login in the application", "On-chain issuer list managed by the admin"],
      ["File storage", "Local or cloud", "IPFS via Pinata, local fallback"],
      ["Revocation", "Mentioned only", "Implemented, with reason"],
      ["Audit trail", "None", "Event-based, public"],
      ["Verification", "Re-upload and compare", "Re-upload or fetch stored copy; QR code"],
      ["Hash formula", "Issue and verify hash different data", "Same SHA-256 of the file in both"],
      ["Availability", "Depends on one server", "Any Ethereum node can answer"],
      ["Results", "No method stated", "Measured with published scripts"]],
     [0.22, 0.34, 0.44]),
    ("h2", "4.9 Advantages of the Proposed System"),
    ("bullets", [
        "Verification takes seconds, is free, and needs no account and no contact with the institution.",
        "Any change to a certificate file, even a single byte, is detected.",
        "Issued records cannot be altered or deleted, even by the institution’s own administrators.",
        "Issuer authorisation, revocation and the audit trail are part of the same tamper-proof record.",
        "Verification keeps working even if the institution’s web servers are offline, as long as the file is "
        "available from the student or IPFS.",
    ]),

    # =================================================================== CHAPTER 5
    ("chapter", "5", "SYSTEM DESIGN"),
    ("h2", "5.1 System Architecture"),
    ("p", "The system is organised in three tiers. The **presentation tier** is a React single-page "
          "application served as static files. The **logic and data tier** is the CertificateRegistry smart "
          "contract, reached through MetaMask for transactions and a JSON-RPC endpoint for read-only calls. "
          "The **storage tier** is the storage server, which pins files to IPFS or stores them locally."),
    ("fig", "fig_5_1_system_architecture.png", "Detailed system architecture", 0.95),
    ("h2", "5.2 Data Flow Diagrams"),
    ("p", "The context diagram (level 0) shows CertiChain as a single process exchanging data with its three "
          "external entities."),
    ("fig", "fig_5_2_dfd0.png", "Data flow diagram – level 0 (context diagram)", 0.85),
    ("p", "The level-1 diagram breaks the system into its main processes and shows the two data stores: the "
          "on-chain registry and the off-chain file store."),
    ("fig", "fig_5_3_dfd1.png", "Data flow diagram – level 1", 0.95),
    ("h2", "5.3 Use Case Diagram"),
    ("fig", "fig_5_4_use_case.png", "Use case diagram", 0.85),
    ("h2", "5.4 Activity Diagram"),
    ("p", "The activity diagram follows a certificate from issue to verification, including the checks that "
          "can stop the process."),
    ("fig", "fig_5_5_activity.png", "Activity diagram for issuing and verifying a certificate", 0.7),
    ("h2", "5.5 Sequence Diagrams"),
    ("fig", "fig_5_6_sequence_issue.png", "Sequence diagram – issuing a certificate", 0.95),
    ("fig", "fig_5_7_sequence_verify.png", "Sequence diagram – verifying a certificate", 0.95),
    ("h2", "5.6 Data Model"),
    ("p", "All on-chain data is held in the contract’s storage. The main structure is the Certificate record, "
          "kept in a mapping from certificate ID to record. A second mapping lists each student’s certificate "
          "IDs, and two mappings hold the issuer list and issuer names."),
    ("fig", "fig_5_8_data_model.png", "On-chain data model", 0.9),
    ("table", "Fields of the on-chain Certificate record",
     ["Field", "Type", "Description"],
     [["certId", "string", "Unique ID, student ID + “-” + 6-digit random number"],
      ["fileHash", "bytes32", "SHA-256 hash of the certificate file"],
      ["storageId", "string", "ipfs://CID or local://sha256.ext"],
      ["studentId", "string", "Roll number, stored in upper case"],
      ["studentName", "string", "Name of the student"],
      ["course", "string", "Course or degree"],
      ["institution", "string", "Name of the issuer, copied from the issuer list"],
      ["issuedAt", "uint256", "Block timestamp (UNIX seconds); 0 means not found"],
      ["issuer", "address", "Account that issued the certificate"],
      ["revoked", "bool", "True once revoked"],
      ["revokeReason", "string", "Reason given at revocation"]],
     [0.2, 0.15, 0.65]),
    ("h2", "5.7 Module Design"),
    ("table", "Modules of the system",
     ["Module", "Location", "Responsibility"],
     [["Smart contract", "blockchain/contracts", "Roles, issuing, revocation, verification, events"],
      ["Deployment scripts", "blockchain/scripts", "Deploy contract, export ABI and address to the front end, smoke test, benchmark"],
      ["Contract tests", "blockchain/test", "11 automated tests of all contract rules"],
      ["Storage server", "storage-server", "Upload, type and size checks, IPFS pinning or local storage, file serving"],
      ["Web application", "frontend/src", "Six pages, wallet connection, hashing, QR codes"],
      ["Baseline", "mini-blockchain", "Base paper’s JSON hash chain with Formulas 1–6"]],
     [0.2, 0.25, 0.55]),
    ("h2", "5.8 Interface Design"),
    ("table", "Pages of the web application",
     ["Page", "Users", "Purpose"],
     [["Home", "Everyone", "Explains the system; shows network and certificate count"],
      ["Verify", "Verifiers", "Check a certificate by ID (and optional file); opened by QR code"],
      ["Student", "Students", "List a student’s certificates, download files and QR codes"],
      ["Issue", "Issuers", "Upload and issue a certificate; shows ID, transaction and QR code"],
      ["Manage", "Admin, issuers", "Add or remove issuers; revoke certificates"],
      ["Audit", "Everyone", "Time-ordered log of all on-chain events"]],
     [0.15, 0.2, 0.65]),

    # =================================================================== CHAPTER 6
    ("chapter", "6", "METHODOLOGY"),
    ("h2", "6.1 Overview"),
    ("p", "The methodology has five steps: authorise issuers, fingerprint and store the certificate, record it "
          "on the blockchain, verify it, and revoke it when necessary. Each step is described below, followed "
          "by the baseline implementation of the base paper’s method."),
    ("h2", "6.2 Hashing"),
    ("p", "The fingerprint of a certificate file F is its SHA-256 digest:"),
    ("eq", "H = SHA-256(F),     |H| = 256 bits"),
    ("p", "The hash is computed in the browser with the Web Crypto API (crypto.subtle.digest) and, "
          "independently, by the storage server with Node’s crypto module. The issue step stops if the two "
          "values differ, which protects against a corrupted upload. The same function is used at issue time "
          "and at verification time, which removes the inconsistency noted in the base paper."),
    ("h2", "6.3 Role-Based Access Control"),
    ("fig", "fig_6_1_roles.png", "Role-based access control in the smart contract", 0.85),
    ("p", "The account that deploys the contract becomes the admin and is also registered as the first issuer. "
          "Two modifiers enforce the rules: onlyAdmin for addIssuer and removeIssuer, and onlyIssuer for "
          "issueCertificate. Revocation is allowed to the original issuer or the admin. The admin cannot be "
          "removed from the issuer list."),
    ("h2", "6.4 Certificate Identifier"),
    ("p", "Following Formula 4 of the base paper, the certificate ID is the student ID in upper case, a hyphen "
          "and a random six-digit number, for example 21CS045-955654. The contract rejects an ID that already "
          "exists, so a collision is detected rather than silently overwriting a record."),
    ("eq", "UID = upper(studentID) + \"-\" + random(100000 … 999999)"),
    ("h2", "6.5 Issuing Procedure"),
    ("numbers", [
        "Validate the form: student ID, name, course and a PDF/PNG/JPG file up to 10 MB.",
        "Compute H = SHA-256(F) in the browser.",
        "Upload F to the storage server, which returns (storageId, H′); stop if H′ ≠ H.",
        "Generate the certificate ID.",
        "Call issueCertificate(certId, H, storageId, studentId, studentName, course) from the issuer’s "
        "account. The contract checks that the caller is an issuer, the fields are non-empty and the ID is "
        "new, then stores the record with institution = issuerName[caller] and issuedAt = block timestamp.",
        "Wait for the transaction receipt and display the certificate ID, transaction hash, block number, gas "
        "used and QR code.",
    ]),
    ("h2", "6.6 Verification Procedure"),
    ("numbers", [
        "Read the certificate ID from the form or from the QR code URL (/verify?id=…).",
        "Read the record with getCertificate; if it does not exist, report Not Found.",
        "Take the file the verifier uploaded or, if none, download the stored copy using its storage ID.",
        "Compute H″ = SHA-256 of that file and call verifyCertificate(certId, H″).",
        "Display the status and the on-chain details: student, course, institution, issuer, date and, if "
        "revoked, the reason.",
    ]),
    ("p", "verifyCertificate is a view function: it is executed by a single node without a transaction, so it "
          "costs no gas and needs no wallet. The verifier therefore needs only a browser."),
    ("h2", "6.7 Revocation Procedure"),
    ("p", "The issuer or admin enters the certificate ID and a reason. The contract checks that the record "
          "exists, that the caller is its issuer or the admin, and that it is not already revoked, then sets "
          "revoked = true, stores the reason and emits CertificateRevoked."),
    ("h2", "6.8 Baseline: The Base Paper’s Hash Chain"),
    ("p", "To compare against the base paper, we implemented its method exactly in the mini-blockchain module. "
          "Each block holds the certificate hash, student details, a timestamp, a unique ID, the previous "
          "block’s hash and its own hash; the chain is saved in a JSON file."),
    ("fig", "fig_6_2_hash_chain.png", "The base paper’s hash-linked chain of certificate blocks", 0.95),
    ("table", "Formulas of the base paper as implemented in the baseline",
     ["No.", "Formula", "Purpose"],
     [["F1", "H = SHA256(certificate file)", "Fingerprint of the certificate"],
      ["F2", "CurrentHash = SHA256(index ‖ H ‖ details ‖ T ‖ UID ‖ PreviousHash)", "Hash of the block"],
      ["F3", "T = time()", "Timestamp of issue"],
      ["F4", "UID = studentID − random", "Unique certificate ID"],
      ["F5", "Hnew = SHA256(re-uploaded file); valid if Hnew = H", "Verification"],
      ["F6", "block[n].PreviousHash = block[n−1].CurrentHash for all n", "Chain integrity"]],
     [0.08, 0.55, 0.37]),
    ("p", "In the baseline we hash the file alone in both F1 and F5, so that genuine certificates can verify. "
          "The baseline is used in Chapter 8 to show both what the method achieves and where it fails."),
    ("h2", "6.9 Evaluation Method"),
    ("bullets", [
        "**Functional correctness:** 11 automated Mocha/Chai tests of the contract, and an end-to-end script "
        "that exercises the storage server and contract together.",
        "**Tamper detection:** 200 certificates are issued; for each, one random byte of the file is changed "
        "and the modified file is verified. The genuine files are also verified, to measure false rejections.",
        "**Latency:** wall-clock time of verifyCertificate calls from a client to the local node, averaged.",
        "**Hashing time:** SHA-256 time for files of 0.1, 1, 5 and 10 MB.",
        "**Cost:** gas used by each transaction, converted to US dollars at 10 gwei and US $3,000 per ETH.",
    ]),

    # =================================================================== CHAPTER 7
    ("chapter", "7", "IMPLEMENTATION"),
    ("h2", "7.1 Software Requirements"),
    ("table", "Software requirements",
     ["Component", "Technology / version"],
     [["Operating system", "Windows 10/11, macOS or Linux"],
      ["Runtime", "Node.js 20 or 22 LTS, npm"],
      ["Smart contract", "Solidity 0.8.24 (optimiser on, 200 runs, viaIR)"],
      ["Development network", "Hardhat 2 (local chain ID 31337), Hardhat Toolbox 5"],
      ["Blockchain library", "ethers.js 6.13"],
      ["Wallet", "MetaMask browser extension (EIP-1193 provider)"],
      ["Front end", "React 18.3, Vite 5.4, react-router-dom, qrcode.react"],
      ["Storage server", "Express 4.21, multer, cors, dotenv"],
      ["File storage", "IPFS via Pinata, or local disk"],
      ["Testing", "Mocha, Chai (via Hardhat Toolbox)"],
      ["Browser", "Chrome, Edge, Brave or Firefox with MetaMask"],
      ["Editor", "Visual Studio Code"]],
     [0.32, 0.68]),
    ("h2", "7.2 Hardware Requirements"),
    ("table", "Hardware requirements",
     ["Component", "Minimum", "Used in this project"],
     [["Processor", "Dual-core 64-bit", "[PROCESSOR]"],
      ["RAM", "4 GB", "[RAM]"],
      ["Storage", "2 GB free", "[STORAGE]"],
      ["Network", "Internet for npm, IPFS and testnet", "Broadband"]],
     [0.25, 0.35, 0.4]),
    ("h2", "7.3 Project Structure"),
    ("code", "certichain/\n"
             "├── blockchain/        Hardhat project\n"
             "│   ├── contracts/CertificateRegistry.sol\n"
             "│   ├── scripts/       deploy.js, smoke-test.js, benchmark.js\n"
             "│   └── test/          CertificateRegistry tests\n"
             "├── storage-server/    Express + multer, IPFS / local storage\n"
             "├── frontend/          React + Vite web application\n"
             "│   └── src/pages/     Home, Verify, Student, Issue, Manage, Audit\n"
             "└── mini-blockchain/   base paper baseline (JSON hash chain)"),
    ("h2", "7.4 Smart Contract"),
    ("p", "The contract is about 140 lines of Solidity. Its core is the issue function, which checks the "
          "inputs, rejects duplicate IDs and stores the record:"),
    ("code", "function issueCertificate(string calldata certId, bytes32 fileHash,\n"
             "        string calldata storageId, string calldata studentId,\n"
             "        string calldata studentName, string calldata course) external onlyIssuer {\n"
             "    require(bytes(certId).length > 0, \"Empty certId\");\n"
             "    require(fileHash != bytes32(0), \"Empty hash\");\n"
             "    require(certs[certId].issuedAt == 0, \"Certificate ID already exists\");\n"
             "    certs[certId] = Certificate({ certId: certId, fileHash: fileHash, ...,\n"
             "        institution: issuerName[msg.sender], issuedAt: block.timestamp,\n"
             "        issuer: msg.sender, revoked: false, revokeReason: \"\" });\n"
             "    studentCerts[studentId].push(certId);\n"
             "    totalCertificates++;\n"
             "    emit CertificateIssued(certId, studentId, fileHash, msg.sender, block.timestamp);\n"
             "}"),
    ("p", "Verification is a read-only function implementing the decision of Section 4.5:"),
    ("code", "function verifyCertificate(string calldata certId, bytes32 fileHash)\n"
             "        external view returns (Status) {\n"
             "    Certificate storage c = certs[certId];\n"
             "    if (c.issuedAt == 0) return Status.NotFound;\n"
             "    if (c.revoked) return Status.Revoked;\n"
             "    return c.fileHash == fileHash ? Status.Valid : Status.Tampered;\n"
             "}"),
    ("p", "The contract also provides getCertificate, exists and getStudentCertificates for reading, and emits "
          "four events, IssuerAdded, IssuerRemoved, CertificateIssued and CertificateRevoked, that form the "
          "audit trail."),
    ("h2", "7.5 Storage Server"),
    ("p", "The storage server is a small Express application. Its /upload endpoint accepts one file through "
          "multer, rejects files over 10 MB or of a type other than PDF, PNG or JPG, computes the SHA-256 hash "
          "and then either pins the file to IPFS through the Pinata API, when a PINATA_JWT key is configured, "
          "or writes it to the uploads folder named by its hash. It returns the storage ID and the hash. The "
          "/files/:id endpoint serves stored files and strips any directory part of the name to prevent path "
          "traversal."),
    ("code", "const hash = crypto.createHash(\"sha256\").update(req.file.buffer).digest(\"hex\");\n"
             "if (PINATA_JWT) {               // IPFS via Pinata\n"
             "  ... pinFileToIPFS ...\n"
             "  return res.json({ storageId: `ipfs://${IpfsHash}`, sha256: hash });\n"
             "}\n"
             "fs.writeFileSync(path.join(UPLOAD_DIR, hash + ext), req.file.buffer);\n"
             "res.json({ storageId: `local://${hash}${ext}`, sha256: hash });"),
    ("h2", "7.6 Web Application"),
    ("p", "The front end is a React application built with Vite. The chain.js module connects to the "
          "blockchain in two ways: a read-only JSON-RPC provider, used by the Verify, Student and Audit pages so "
          "that verifiers need no wallet, and a MetaMask signer, used by the Issue and Manage pages. When the "
          "user connects, the module asks MetaMask to switch to, or add, the configured network. The storage.js "
          "module hashes files with the Web Crypto API and talks to the storage server. The CertQR component "
          "draws a QR code for the URL /verify?id=<certId> with qrcode.react and lets the user download it as "
          "an image."),
    ("p", "Errors from MetaMask and the contract are translated into readable messages; for example, a "
          "rejected signature is reported as “Transaction rejected in MetaMask” and a contract rule failure "
          "shows the rule’s own message, such as “Not an authorized issuer”."),
    ("h2", "7.7 Deployment"),
    ("p", "For development the system runs on a local Hardhat node, which provides 20 pre-funded test "
          "accounts. The deploy script deploys the contract, registers the deployer as admin, and writes the "
          "contract address and ABI into the front end. The same script deploys to the Sepolia test network "
          "when given an RPC URL and a funded deployer key in a .env file, and the front end can be hosted as a "
          "static site (a vercel.json configuration is included)."),
    ("table", "Running the system locally",
     ["Terminal", "Folder", "Command", "Result"],
     [["1", "blockchain", "npx hardhat node", "Local chain on port 8545"],
      ["2", "blockchain", "npx hardhat run scripts/deploy.js --network localhost", "Contract deployed, front end configured"],
      ["2", "storage-server", "npm start", "Storage server on port 4000"],
      ["3", "frontend", "npm run dev", "Web application on port 5173"]],
     [0.12, 0.18, 0.42, 0.28]),
    ("p", "To use the Issue and Manage pages, the user adds the local network (RPC http://127.0.0.1:8545, chain "
          "ID 31337) to MetaMask and imports Hardhat account #0, the admin, by its private key. Further faculty "
          "accounts are imported the same way and approved on the Manage page."),

    # =================================================================== CHAPTER 8
    ("chapter", "8", "RESULTS AND EVALUATION"),
    ("h2", "8.1 Experimental Setup"),
    ("p", "All experiments were run on a local Hardhat network on [PROCESSOR, RAM], with the contract compiled "
          "by Solidity 0.8.24 with the optimiser enabled. The benchmark and test scripts are part of the "
          "project, so every number in this chapter can be reproduced with a single command."),
    ("h2", "8.2 Functional Testing"),
    ("p", "The contract test suite covers issuing, verification, revocation and administration. All 11 tests "
          "pass."),
    ("table", "Automated contract tests",
     ["#", "Test", "Expected", "Result"],
     [["1", "Authorised issuer issues a certificate", "Stored, event emitted", "Pass"],
      ["2", "Unauthorised account tries to issue", "Rejected", "Pass"],
      ["3", "Duplicate certificate ID", "Rejected", "Pass"],
      ["4", "List a student’s certificates", "All IDs returned", "Pass"],
      ["5", "Verify the original file", "Valid", "Pass"],
      ["6", "Verify a file with one character changed", "Tampered", "Pass"],
      ["7", "Verify an unknown certificate ID", "NotFound", "Pass"],
      ["8", "100 random single-byte edits", "100 / 100 Tampered", "Pass"],
      ["9", "Revoke, then verify", "Revoked, reason stored", "Pass"],
      ["10", "Outsider tries to revoke", "Rejected", "Pass"],
      ["11", "Only admin can add or remove issuers", "Others rejected", "Pass"]],
     [0.06, 0.46, 0.3, 0.18]),
    ("h2", "8.3 End-to-End Test"),
    ("p", "The smoke-test script exercises the running storage server and contract together. Its output from "
          "the final run is reproduced below; every check passed."),
    ("code", "[ok] uploaded to storage: local://2030c627bed8ba75…e36649.pdf\n"
             "[ok] issued 21CS045-179213 in block #12 (389329 gas)\n"
             "[ok] verify stored copy  -> Valid\n"
             "[ok] verify forged copy  -> Tampered\n"
             "[ok] student 21CS045 certificates: 3\n"
             "[ok] after revoke        -> Revoked\n"
             "[ok] audit log has 4 CertificateIssued event(s)\n"
             "All end-to-end checks passed."),
    ("h2", "8.4 Transaction Cost"),
    ("p", "Gas is the unit in which Ethereum charges for computation and storage. The table and figure below "
          "give the gas used by each operation in the benchmark, and the corresponding cost on Ethereum "
          "mainnet at a gas price of 10 gwei and an ETH price of US $3,000."),
    ("table", "Gas cost of contract operations",
     ["Operation", "Gas used", "Cost on mainnet (US $)", "Who pays"],
     [["issueCertificate", "306,946", "≈ 9.21", "Issuer"],
      ["revokeCertificate", "55,797", "≈ 1.67", "Issuer / admin"],
      ["verifyCertificate", "0 (view call)", "Free", "Nobody"]],
     [0.3, 0.2, 0.3, 0.2]),
    ("fig", "fig_8_1_gas.png", "Gas used by each contract operation", 0.8),
    ("p", "The gas for issuing depends on the length of the text fields, because each is stored on-chain. "
          "With the longer course names used in the interface tests, issuing used 389,329 to 402,638 gas. Most "
          "of this cost is the storage of the strings. On a layer-2 network such as Polygon or an Ethereum "
          "rollup the same transaction costs less than US $0.01, and verification is free on every network."),
    ("h2", "8.5 Tamper Detection"),
    ("p", "Two hundred certificates were issued. Each genuine file was verified, and each file was then "
          "modified by changing one randomly chosen byte and verified again."),
    ("table", "Tamper detection results",
     ["Test set", "Files", "Correct status", "Rate"],
     [["Genuine files", "200", "200 Valid", "100 %"],
      ["Single-byte modified files", "200", "200 Tampered", "100 %"],
      ["False acceptances", "–", "0", "0 %"],
      ["False rejections", "–", "0", "0 %"]],
     [0.36, 0.14, 0.3, 0.2]),
    ("fig", "fig_8_3_detection.png", "Tamper detection: genuine and modified certificates", 0.75),
    ("p", "This result is expected from the properties of SHA-256: a one-byte change produces an unrelated "
          "hash, so the chance of a modified file matching the stored hash is about 1 in 2²⁵⁶."),
    ("h2", "8.6 Performance"),
    ("p", "The average time of a verifyCertificate call on the local node was **2.11 ms**. On a public network "
          "the time is dominated by the round trip to the RPC provider, typically a few hundred milliseconds, "
          "which is still effectively instant for a user. Issuing takes as long as the network needs to include "
          "the transaction in a block: immediately on the local node and about 12 seconds on Ethereum."),
    ("p", "Hashing runs in the user’s browser or on the server before any blockchain call. Its time grows "
          "linearly with file size and stays well below the time a user notices."),
    ("table", "SHA-256 hashing time by file size",
     ["File size", "Hashing time (ms)"],
     [["0.1 MB", "0.21"], ["1 MB", "1.78"], ["5 MB", "7.06"], ["10 MB (maximum)", "11.46"]],
     [0.5, 0.5]),
    ("fig", "fig_8_2_hash_time.png", "SHA-256 hashing time against file size", 0.75),
    ("h2", "8.7 Comparison with the Base Paper Baseline"),
    ("p", "The baseline implementation of the base paper’s method was run on the same scenario: issue a "
          "certificate, verify it, verify a copy with the CGPA changed from 8.9 to 9.9, and verify an unknown "
          "ID. It then simulated an insider attack: the CGPA in a stored block was changed and all subsequent "
          "hashes were recomputed."),
    ("table", "Baseline (base paper) vs CertiChain on the same scenarios",
     ["Scenario", "Baseline (JSON chain)", "CertiChain"],
     [["Genuine certificate", "VALID", "Valid"],
      ["CGPA edited 8.9 → 9.9", "TAMPERED", "Tampered"],
      ["Unknown certificate ID", "NOT_FOUND", "NotFound"],
      ["Insider edits a block only", "CHAIN_CORRUPTED (detected)", "Not possible: no write access to past state"],
      ["Insider edits a block and recomputes all hashes", "Passes the integrity check (not detected)", "Not possible: blocks are agreed by the network"],
      ["Revoked certificate", "Not supported", "Revoked, with reason"],
      ["Who issued it and when", "Not recorded reliably", "Issuer address and block time in audit log"]],
     [0.34, 0.33, 0.33]),
    ("p", "Both systems detect a tampered file, which confirms the base paper’s central idea. The difference "
          "is in who can be trusted: the baseline is only as trustworthy as the server that holds its JSON "
          "file, whereas the CertiChain record is maintained by the network and cannot be rewritten by the "
          "institution or an attacker."),
    ("h2", "8.8 Test Cases"),
    ("table", "System test cases through the user interface",
     ["ID", "Test case", "Input", "Expected output", "Status"],
     [["TC1", "Issue as admin", "Valid form and PDF", "Certificate ID, block, gas, QR", "Pass"],
      ["TC2", "Issue from non-issuer account", "Valid form", "“Not an authorized issuer”", "Pass"],
      ["TC3", "Upload unsupported type", "Plain-text file", "“Only PDF, PNG or JPG allowed”", "Pass"],
      ["TC4", "Verify genuine copy", "ID + original PDF", "Valid", "Pass"],
      ["TC5", "Verify edited copy", "ID + edited PDF", "Tampered", "Pass"],
      ["TC6", "Verify without file", "ID only", "Stored copy fetched and Valid", "Pass"],
      ["TC7", "Verify by QR", "Scan QR code", "Verify page opens with result", "Pass"],
      ["TC8", "Unknown ID", "XYZ-000000", "Not Found", "Pass"],
      ["TC9", "Revoke", "ID + reason", "Revoked, reason shown", "Pass"],
      ["TC10", "Add issuer", "Address + name", "Issuer listed; can issue", "Pass"],
      ["TC11", "Student lookup", "Student ID", "All certificates with QR codes", "Pass"],
      ["TC12", "Audit log", "Open Audit page", "All events in order", "Pass"]],
     [0.08, 0.24, 0.2, 0.36, 0.12]),
    ("h2", "8.9 Discussion"),
    ("p", "The evaluation shows that CertiChain meets its objectives. Tampering is detected without error, "
          "verification is free and effectively instant, and the contract rules for issuers and revocation "
          "hold in every test. The main cost is the gas for issuing on Ethereum mainnet, about US $9 per "
          "certificate, which is reasonable for a degree but high for routine documents; deployment on a "
          "layer-2 network or batching certificates under one Merkle root would reduce it to a fraction of a "
          "cent. The measured verification time on the local node is a lower bound; on public networks the "
          "network round trip dominates."),

    # =================================================================== CHAPTER 9
    ("chapter", "9", "APPLICATION AND USER INTERFACE"),
    ("h2", "9.1 Home Page"),
    ("p", "The home page explains the three steps of the system, issue, store and verify, and shows the network "
          "the application is connected to and the number of certificates recorded on the contract."),
    ("fig", "ui_home.png", "Home page", 0.95),
    ("h2", "9.2 Issuing a Certificate"),
    ("p", "An issuer connects MetaMask, fills in the student ID, name and course, and selects the certificate "
          "file. The page shows the progress of each step: hashing, uploading, waiting for the signature and "
          "waiting for the block."),
    ("fig", "ui_issue_form.png", "Issue page with the certificate form", 0.95),
    ("p", "After the transaction is mined, the page shows the certificate ID, the file hash, the storage ID, the "
          "transaction hash, the block number and the gas used, together with a QR code that can be downloaded "
          "and printed on the certificate."),
    ("fig", "ui_issue_result.png", "Certificate issued, with its QR code", 0.95),
    ("h2", "9.3 Managing Issuers and Revocation"),
    ("p", "The Manage page lets the admin add and remove issuer accounts, and lets the admin or an issuer "
          "revoke a certificate with a reason. The screenshot shows a certificate revoked because it was issued "
          "with the wrong course name."),
    ("fig", "ui_manage.png", "Manage page: issuers and revocation", 0.95),
    ("h2", "9.4 Verifying a Certificate"),
    ("p", "The verifier enters the certificate ID and optionally uploads the file they received. The four "
          "possible outcomes are shown below."),
    ("fig", "ui_verify_valid.png", "Verification result – Valid (original file)", 0.95),
    ("fig", "ui_verify_tampered.png", "Verification result – Tampered (CGPA changed from 8.9 to 9.9)", 0.95),
    ("fig", "ui_verify_revoked.png", "Verification result – Revoked, with the reason", 0.95),
    ("fig", "ui_verify_notfound.png", "Verification result – Not Found", 0.95),
    ("p", "Scanning the QR code opens the Verify page with the certificate ID filled in. The page fetches the "
          "stored copy, hashes it and verifies it automatically."),
    ("fig", "ui_verify_qr.png", "Automatic verification opened from a QR code", 0.95),
    ("h2", "9.5 Student Portal"),
    ("p", "A student enters their student ID to see all certificates issued to them, each with its status, a "
          "download link and a QR code to share with employers."),
    ("fig", "ui_student.png", "Student page listing an active and a revoked certificate", 0.95),
    ("h2", "9.6 Audit Log"),
    ("p", "The Audit page reads the contract’s events from the blockchain and lists every issuer change, "
          "issue and revocation with its time, account and transaction. Because the events are part of the "
          "blockchain, this log cannot be edited."),
    ("fig", "ui_audit.png", "Audit log of on-chain events", 0.95),

    # =================================================================== CHAPTER 10
    ("chapter", "10", "CONCLUSION AND FUTURE SCOPE"),
    ("h2", "10.1 Conclusion"),
    ("p", "This project designed, implemented and evaluated CertiChain, a blockchain-based system for issuing "
          "and verifying academic certificates. Building on the hash-based method of the base paper, it moves "
          "the certificate record from a JSON file on one server to an Ethereum smart contract, so that issued "
          "records cannot be altered by anyone, including insiders. The contract enforces who may issue, "
          "supports revocation with a reason and provides a public audit trail; files are kept off-chain on "
          "IPFS; and a web application with QR codes makes verification a matter of seconds for anyone with a "
          "browser."),
    ("p", "All 11 contract tests and the end-to-end test pass. In the evaluation, 100 % of 200 tampered files "
          "were detected with no false rejections of genuine files, verification took 2.11 ms on average on "
          "the local node and costs nothing, and issuing costs about 307,000 gas. A side-by-side run of the "
          "base paper’s method confirmed its tamper detection and demonstrated the insider attack that "
          "CertiChain prevents."),
    ("h2", "10.2 Contributions"),
    ("bullets", [
        "A working Ethereum smart contract for certificate issuing, verification, revocation and issuer "
        "management, with 11 automated tests.",
        "A complete DApp with six pages for issuers, students and verifiers, including QR-code verification "
        "and an on-chain audit log.",
        "IPFS storage with a local fallback, with hash cross-checking between browser and server.",
        "A faithful implementation of the base paper’s method as a baseline, and a correction of its "
        "inconsistent hashing formula.",
        "A reproducible evaluation of tamper detection, latency, hashing time and cost.",
    ]),
    ("h2", "10.3 Limitations"),
    ("bullets", [
        "**Privacy:** student names and courses are stored in plain text on-chain, which is public on a public "
        "network. A production system should store only hashes or encrypted details.",
        "**Cost:** issuing on Ethereum mainnet costs several US dollars per certificate.",
        "**Key management:** an issuer’s private key is its identity; a lost or stolen key must be removed "
        "by the admin, and the admin key itself is a single point of control.",
        "**Exact-file matching:** a printed and re-scanned certificate is a different file and will not "
        "verify; the digital file or the QR code must be used.",
        "**Off-chain availability:** if a file is not pinned on IPFS and the verifier has no copy, only the "
        "record, not the file, can be checked.",
    ]),
    ("h2", "10.4 Future Scope"),
    ("bullets", [
        "Batch many certificates under one Merkle root to issue a whole graduating class in one transaction.",
        "Issue certificates as W3C Verifiable Credentials so they work with standard digital wallets.",
        "Deploy on a layer-2 network such as Polygon to reduce the cost of issuing below one cent.",
        "Store only hashed or encrypted personal details on-chain to protect student privacy.",
        "Require several officials to approve admin actions through a multi-signature wallet.",
        "Integrate with DigiLocker and the National Academic Depository, and build a mobile verifier app.",
    ]),
]

REFERENCES = [
    "S. Nakamoto, “Bitcoin: A peer-to-peer electronic cash system,” 2008. [Online]. Available: "
    "https://bitcoin.org/bitcoin.pdf",
    "G. Wood, “Ethereum: A secure decentralised generalised transaction ledger,” Ethereum Project Yellow "
    "Paper, 2014.",
    "A. Grech and A. F. Camilleri, *Blockchain in Education*. Luxembourg: Publications Office of the European "
    "Union, JRC Science for Policy Report, 2017.",
    "National Institute of Standards and Technology, “Secure Hash Standard (SHS),” FIPS PUB 180-4, 2015.",
    "[AUTHOR NAMES], “An Efficient Blockchain based approach to educational credential verification,” in "
    "*Proc. Int. Conf. on Emerging Technologies in Engineering, Management and Sciences (ICETEMS)*, IEEE, "
    "2026, doi: 10.1109/ICETEMS66917.2026.11469622.",
    "Blockcerts, “Blockcerts: The open standard for blockchain credentials,” MIT Media Lab and Learning "
    "Machine, 2016. [Online]. Available: https://www.blockcerts.org",
    "M. Turkanović, M. Hölbl, K. Košič, M. Heričko and A. Kamišalić, “EduCTX: A blockchain-based higher "
    "education credit platform,” *IEEE Access*, vol. 6, pp. 5112–5127, 2018.",
    "Y. Xu, S. Zhao, L. Kong, Y. Zheng, S. Zhang and Q. Li, “ECBC: A high performance educational certificate "
    "blockchain with efficient query,” in *Proc. Int. Colloquium on Theoretical Aspects of Computing (ICTAC)*, "
    "Springer LNCS 10580, 2017, pp. 288–304.",
    "M. Jirgensons and J. Kapenieks, “Blockchain and the future of digital learning credential assessment and "
    "management,” *Journal of Teacher Education for Sustainability*, vol. 20, no. 1, pp. 145–156, 2018.",
    "W3C, “Verifiable Credentials Data Model v2.0,” W3C Recommendation, 2025. [Online]. Available: "
    "https://www.w3.org/TR/vc-data-model-2.0/",
    "J. Benet, “IPFS – Content addressed, versioned, P2P file system,” arXiv:1407.3561, 2014.",
    "V. Buterin, “Ethereum: A next-generation smart contract and decentralized application platform,” "
    "Ethereum White Paper, 2014.",
    "Solidity Documentation, version 0.8.24. [Online]. Available: https://docs.soliditylang.org",
    "Hardhat Documentation. Nomic Foundation. [Online]. Available: https://hardhat.org/docs",
    "ethers.js v6 Documentation. [Online]. Available: https://docs.ethers.org/v6/",
    "EIP-1193: Ethereum Provider JavaScript API. [Online]. Available: https://eips.ethereum.org/EIPS/eip-1193",
]
