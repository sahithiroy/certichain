"""All report text, shared by build_docx.py and build_pdf.py.

Inline markup: **bold**, *italic*. Placeholders the student must fill are written in [SQUARE BRACKETS].
Block types:
  ("chapter", number, title)       ("h2", "1.1 Title")        ("h3", "Title")
  ("p", text)                      ("bullets", [..])          ("numbers", [..])
  ("table", caption, headers, rows, col_fractions)
  ("fig", file, caption, width_fraction)
  ("code", text)                   ("eq", text)               ("note", text)

Every measured number in Chapter 8 comes from evaluation/results/RESULTS.md (npm run evaluate).
"""

TITLE_SHORT = "CertiChain: Blockchain-Based Academic Certificate Verification with OCR and AI-Assisted Review"

META = {
    "title": "CERTICHAIN: BLOCKCHAIN-BASED ACADEMIC CERTIFICATE ISSUANCE AND VERIFICATION WITH OCR AND AI-ASSISTED REVIEW",
    "degree": "BACHELOR OF TECHNOLOGY",
    "branch": "COMPUTER SCIENCE AND ENGINEERING",
    "students": ["[STUDENT NAME 1]  ([ROLL NUMBER])", "[STUDENT NAME 2]  ([ROLL NUMBER])",
                 "[STUDENT NAME 3]  ([ROLL NUMBER])", "[STUDENT NAME 4]  ([ROLL NUMBER])"],
    "guide": "[GUIDE NAME], [DESIGNATION]",
    "hod": "[HEAD OF DEPARTMENT NAME]",
    "department": "DEPARTMENT OF COMPUTER SCIENCE AND ENGINEERING",
    "college": "S V COLLEGE OF ENGINEERING (AUTONOMOUS)",
    "university": "[AFFILIATED UNIVERSITY]",
    "place": "TIRUPATI",
    "year": "[MONTH YEAR]",
    "academic_year": "[2025–2026]",
}

_TITLE = ("“CertiChain: Blockchain-Based Academic Certificate Issuance and Verification with OCR and "
          "AI-Assisted Review”")

BONAFIDE = [
    f"This is to certify that the project report entitled **{_TITLE}** is the bonafide work of "
    "**[STUDENT NAME 1] ([ROLL NUMBER]), [STUDENT NAME 2] ([ROLL NUMBER]), [STUDENT NAME 3] ([ROLL NUMBER]) "
    "and [STUDENT NAME 4] ([ROLL NUMBER])**, who carried out the project under my supervision in partial "
    "fulfilment of the requirements for the award of the degree of Bachelor of Technology in Computer Science "
    "and Engineering of [AFFILIATED UNIVERSITY] during the academic year [2025–2026].",
    "Certified further that, to the best of my knowledge, the work reported herein does not form part of any "
    "other project report or dissertation on the basis of which a degree or award was conferred on an earlier "
    "occasion on this or any other candidate.",
]

DECLARATION = [
    f"We hereby declare that the project report entitled **{_TITLE}**, submitted to S V College of "
    "Engineering (Autonomous), Tirupati, affiliated to [AFFILIATED UNIVERSITY], in partial fulfilment of the "
    "requirements for the award of the degree of Bachelor of Technology in Computer Science and Engineering, "
    "is a record of original work carried out by us under the guidance of [GUIDE NAME], [DESIGNATION], "
    "Department of Computer Science and Engineering.",
    "The verification method in this project builds on the published study “An Efficient Blockchain based "
    "approach to educational credential verification” (ICETEMS 2026, IEEE), which is acknowledged and cited "
    "throughout. The results embodied in this report have not been submitted to any other university or "
    "institute for the award of any degree or diploma.",
]

ACKNOWLEDGEMENT = [
    "We express our sincere gratitude to [PRINCIPAL NAME], Principal, S V College of Engineering, Tirupati, "
    "for providing the facilities and a supportive environment to carry out this project.",
    "We are thankful to [HEAD OF DEPARTMENT NAME], Head of the Department of Computer Science and Engineering, "
    "for constant encouragement and for the resources made available to us.",
    "We are deeply indebted to our project guide, [GUIDE NAME], [DESIGNATION], for valuable guidance, "
    "timely suggestions and patient review of our work at every stage of the project.",
    "We thank our project coordinator, [COORDINATOR NAME], and all the faculty members and laboratory staff "
    "of the department for their help. We also thank the open-source communities behind Ethereum, Solidity, "
    "Hardhat, ethers.js, Node.js, React, MySQL, Tesseract and pdf.js, whose tools made this project possible.",
    "Finally, we thank our parents and friends for their support and encouragement throughout this work.",
]

ABSTRACT = [
    "Academic certificates are among the most frequently forged documents. Employers and universities still "
    "verify them by writing to the issuing institution, which takes days or weeks, and an edited PDF or a "
    "well-printed fake is hard to detect by eye. This project, **CertiChain**, is a web application with "
    "which an institution issues tamper-evident digital certificates and anyone can verify them in under a "
    "second by scanning a QR code, without logging in and without contacting the institution.",
    "Certificates pass through a controlled workflow. A **faculty** member uploads the scanned or PDF "
    "certificate; **OCR** (Tesseract.js and pdf.js) reads the student ID, name, course, academic year and "
    "result and shows a confidence level for each, so the faculty member can correct them. A rule-based "
    "**AI risk check** then compares the typed details with the document, the student register and earlier "
    "submissions and lists the reasons for any risk; it only advises and never rejects. An **administrator** "
    "who is not the submitter approves the certificate. On approval the system assigns a random certificate "
    "ID, prints a QR code onto the PDF, computes the **SHA-256** hash of the final file and of the "
    "certificate details, stores the file encrypted with **AES-256-GCM**, and records the ID, the two hashes, "
    "the issuer, the time and the status in a **Solidity smart contract** on an Ethereum blockchain. No "
    "personal data is written to the chain. Students see their certificates, download the PDF and create "
    "expiring share links that reveal only the details they choose. Certificates can be revoked with a "
    "reason or corrected; a correction receives a new ID and the old one is marked *Superseded*.",
    "The system was built with React and Vite, Node.js and Express, MySQL 8.4, Solidity 0.8.24 and Hardhat. "
    "All 63 automated end-to-end tests and 11 contract tests pass. In the evaluation on a local Ethereum "
    "node, 30 out of 30 genuine certificates verified as Valid by QR and by PDF upload, **90 out of 90 "
    "modified PDFs were detected** as hash mismatches, 50 certificates were processed in one bulk upload at "
    "106.7 ms each, verification sustained 163 requests per second with no errors, and none of the 85 "
    "blockchain transactions contained a student name or ID. Issuing a certificate costs 125,260 gas.",
    "**Keywords:** blockchain, Ethereum, smart contract, academic certificate verification, SHA-256, OCR, "
    "AI risk assessment, QR code, AES-256-GCM, credential fraud.",
]

ABBREVIATIONS = [
    ("ABI", "Application Binary Interface"), ("AES", "Advanced Encryption Standard"),
    ("AES-GCM", "AES in Galois/Counter Mode (authenticated encryption)"), ("AI", "Artificial Intelligence"),
    ("API", "Application Programming Interface"), ("CGPA", "Cumulative Grade Point Average"),
    ("CORS", "Cross-Origin Resource Sharing"), ("CSV", "Comma-Separated Values"),
    ("DFD", "Data Flow Diagram"), ("DLT", "Distributed Ledger Technology"),
    ("ER", "Entity–Relationship"), ("EVM", "Ethereum Virtual Machine"),
    ("gwei", "10⁻⁹ ETH, the unit of gas price"), ("HTTP", "HyperText Transfer Protocol"),
    ("ID", "Identifier"), ("IPFS", "InterPlanetary File System"), ("JPG", "JPEG image format"),
    ("JSON", "JavaScript Object Notation"), ("JSON-RPC", "JSON Remote Procedure Call"),
    ("JWT", "JSON Web Token"), ("L2", "Layer-2 network built on Ethereum"),
    ("ML", "Machine Learning"), ("OCR", "Optical Character Recognition"),
    ("PDF", "Portable Document Format"), ("PNG", "Portable Network Graphics"),
    ("PoS", "Proof of Stake"), ("QR", "Quick Response (code)"), ("RBAC", "Role-Based Access Control"),
    ("REST", "Representational State Transfer"), ("RPC", "Remote Procedure Call"),
    ("SHA-256", "Secure Hash Algorithm, 256-bit"), ("SQL", "Structured Query Language"),
    ("TLS", "Transport Layer Security"), ("UI", "User Interface"), ("UML", "Unified Modeling Language"),
    ("URL", "Uniform Resource Locator"), ("VC", "Verifiable Credential (W3C)"),
]

CH1 = [
    ("chapter", "1", "INTRODUCTION"),
    ("h2", "1.1 Background"),
    ("p", "A degree certificate is the main evidence a graduate has of years of study. It is checked when the "
          "graduate applies for a job, for higher studies, for a visa or for a professional licence. Each check "
          "asks the same two questions: was this certificate really issued by this institution to this person, "
          "and is it still exactly the document that was issued?"),
    ("p", "Today the answer is usually obtained by writing to the institution. The verifier sends a scanned "
          "copy, the examination section searches its records, and a reply is sent by post or e-mail. This can "
          "take from a few days to several weeks, often carries a fee, and fails when records are incomplete. "
          "Because the check is slow and costly, many verifiers skip it, which is what makes forged "
          "certificates profitable."),
    ("p", "Issuing is also largely manual. Certificate details are typed by hand from mark registers, errors "
          "are found late, and once a certificate leaves the institution there is no reliable way to tell a "
          "verifier that it has been withdrawn or corrected."),
    ("h2", "1.2 Academic Certificates and Credential Fraud"),
    ("p", "Certificate fraud takes several forms. A genuine certificate may be **edited**, for example to raise "
          "a CGPA or change the year of passing. A certificate may be **fabricated** in the name of a real "
          "institution, or sold by a **diploma mill** that provides no education. A certificate legitimately "
          "issued may later be **withdrawn** after malpractice is proven, while the holder keeps using the "
          "copy. Finally, honest **data-entry errors** produce certificates whose details do not match the "
          "student’s record."),
    ("p", "Modern editing tools make the first two forms easy and hard to detect by eye: a PDF can be changed "
          "in minutes and a printed copy with the correct logo and seal looks authentic. What is needed is a "
          "check that depends not on how a document looks but on whether its exact content matches a record "
          "that nobody, including the institution’s own staff, can quietly change."),
    ("h2", "1.3 Role of Blockchain"),
    ("p", "A blockchain is a ledger replicated across many computers, in which each block contains the hash of "
          "the previous one, so a recorded entry cannot be changed without the change being visible to every "
          "participant [1], [2]. Ethereum adds **smart contracts**: programs stored on the chain whose rules "
          "are enforced by every node [12]. A smart contract can therefore hold a register of certificate "
          "fingerprints that only the institution’s authorised account may add to, that nobody can edit "
          "afterwards, and that anyone can read for free."),
    ("p", "Storing certificates themselves on a public chain would be expensive and would expose personal "
          "data. CertiChain therefore follows the widely recommended pattern [3]: only **hashes**, the "
          "certificate ID, the issuer, times and the status go on-chain; the files and the student’s details "
          "stay in the institution’s database and encrypted file store."),
    ("h2", "1.4 Role of OCR and AI in Certificate Processing"),
    ("p", "Before a certificate can be protected, its details must be entered correctly. **Optical Character "
          "Recognition (OCR)** converts a scanned certificate into text, from which the student ID, name, "
          "course, academic year and result can be found automatically. This reduces typing and makes the "
          "faculty member’s job one of checking values rather than entering them."),
    ("p", "Mistakes and fraud attempts often show up as inconsistencies: a name that differs from the "
          "student register, a duplicate submission, a result outside the possible range, or an academic year "
          "that ends before it starts. CertiChain uses a rule-based **AI risk assessment** to look for such "
          "inconsistencies and explain each one in plain language to the approving administrator. In keeping "
          "with responsible use of automation, the AI only advises; a human always makes the decision."),
    ("h2", "1.5 Problem Statement"),
    ("p", "To design and implement a system with which an educational institution can issue academic "
          "certificates through a controlled, auditable workflow, assisted by OCR and an explainable risk "
          "check, and with which any third party can verify a certificate instantly through a QR code or a "
          "PDF upload, detecting any modification of the file, any revocation or correction, and any "
          "tampering with the institution’s own records, without exposing students’ personal data on a public "
          "blockchain."),
    ("h2", "1.6 Motivation"),
    ("bullets", [
        "Employers and universities need an answer in seconds, not weeks, and without paperwork.",
        "Institutions spend staff time answering verification requests and typing certificate data.",
        "Students need a simple, privacy-preserving way to prove their qualifications.",
        "The base paper [5] showed that SHA-256 fingerprints detect tampering, but kept its record in a file "
        "on one server that an insider could rewrite; a smart contract removes that weakness.",
        "Data protection rules make it unacceptable to publish personal data on a permanent public ledger.",
    ]),
    ("h2", "1.7 Objectives"),
    ("numbers", [
        "To implement a three-role workflow (faculty submits, a different administrator approves, students "
        "receive) with server-side role checks and a complete history of every action.",
        "To read certificate details automatically with OCR from PDF, PNG and JPG files, show a confidence "
        "level per field, and let faculty correct the values before submission.",
        "To provide an explainable, advisory AI risk check that lists its reasons and never rejects a "
        "certificate on its own.",
        "To generate a random certificate ID and a QR code, embed the QR in the final PDF before hashing, and "
        "record the SHA-256 hashes on an Ethereum smart contract without any personal data.",
        "To let anyone verify a certificate by QR code, ID or PDF upload and obtain one of five clear results: "
        "Valid, Hash mismatch, Revoked, Superseded or Not found.",
        "To support revocation with a reason, correction with a new ID, bulk upload, student share links, "
        "notifications, an analytics dashboard and CSV reports.",
        "To evaluate the system reproducibly: tamper detection, performance, bulk processing, load, gas cost "
        "and privacy.",
    ]),
    ("h2", "1.8 Scope of the Project"),
    ("p", "The project covers one institution issuing certificates for its own students, a web interface for "
          "faculty, administrators, students and public verifiers, and deployment on a local Ethereum network "
          "(Hardhat) with configuration for the Sepolia test network. The following are outside the scope of "
          "this version: issuing by several institutions on one contract, machine-learning fraud detection, "
          "recognition of handwritten or regional-language certificates, mobile applications, and integration "
          "with national repositories such as DigiLocker. These are discussed as future work in Chapter 10."),
    ("h2", "1.9 Organisation of the Report"),
    ("p", "Chapter 2 reviews related work. Chapter 3 describes the existing process and the base paper, and "
          "their limitations. Chapter 4 presents the proposed system. Chapter 5 gives the system design with "
          "architecture, data flow, UML and database diagrams. Chapter 6 explains the methodology, including "
          "the hashing, OCR, risk and verification algorithms. Chapter 7 describes the implementation. "
          "Chapter 8 presents the results and evaluation. Chapter 9 walks through the user interface, and "
          "Chapter 10 concludes with limitations and future scope."),
]

CH2 = [
    ("chapter", "2", "LITERATURE SURVEY"),
    ("h2", "2.1 Traditional Certificate Verification Methods"),
    ("p", "The traditional method is a request to the issuing institution, by letter or e-mail, with a copy "
          "of the certificate and the candidate’s consent. Background-verification agencies automate the "
          "paperwork but still depend on the institution’s reply. Visual security features such as holograms, "
          "watermarks and serial numbers deter casual forgery but can be copied, and they offer nothing for "
          "digital PDFs. Government repositories such as DigiLocker and the National Academic Depository "
          "provide online lookup, but they are centralised: the operator can change records, and coverage "
          "depends on each institution uploading its data."),
    ("h2", "2.2 Blockchain-Based Credential Systems"),
    ("h3", "Bitcoin and Ethereum (Nakamoto, 2008; Wood, 2014; Buterin, 2014)"),
    ("p", "Nakamoto introduced the blockchain as a chain of hash-linked blocks agreed by consensus among "
          "untrusting peers [1]. Ethereum generalised it with a virtual machine that runs smart contracts, "
          "contract storage, events and gas-metered execution [2], [12]. CertiChain’s contract relies directly "
          "on these features; Ethereum’s move to proof-of-stake in 2022 also removed the energy objection to "
          "using it for public-sector records."),
    ("h3", "Blockchain in Education (Grech and Camilleri, 2017)"),
    ("p", "This European Commission report identified certificate verification as the most mature educational "
          "use of blockchain [3]. It recommends storing only hashes on-chain for privacy and names issuer "
          "identity and revocation as open problems. CertiChain follows the first recommendation and "
          "implements both open problems in the contract."),
    ("h3", "Blockcerts (MIT Media Lab and Learning Machine, 2016)"),
    ("p", "Blockcerts is an open standard in which an issuer signs a JSON certificate, anchors a Merkle root "
          "of a batch in a Bitcoin or Ethereum transaction and gives the student the file with a Merkle proof "
          "[6]. It is efficient, but its revocation list and issuer profile are hosted on the issuer’s web "
          "server and disappear with it."),
    ("h3", "EduCTX (Turkanović et al., 2018) and ECBC (Xu et al., 2017)"),
    ("p", "EduCTX models higher-education credits as tokens on a dedicated blockchain shared by institutions "
          "[7]. ECBC designs a consortium chain with a data structure for fast certificate queries [8]. Both "
          "show that blockchains can serve as shared academic records, but both require a purpose-built "
          "network and neither addresses how certificate data is captured and checked before it is recorded."),
    ("h3", "An Efficient Blockchain Based Approach to Educational Credential Verification (ICETEMS 2026)"),
    ("p", "The base paper of this project [5] has faculty upload certificates, stores the SHA-256 hash of "
          "each in a block of a hash-linked chain, and verifies a certificate by re-hashing an uploaded copy. "
          "It defines formulas for hashing, block linking, timestamps, unique IDs, re-verification and chain "
          "integrity. The chain is a JSON file on a single server, revocation is only mentioned, and there is "
          "no approval step, data extraction or privacy analysis."),
    ("h2", "2.3 Cryptographic Hashing for Document Integrity"),
    ("p", "A cryptographic hash function maps any input to a fixed-length digest such that it is infeasible "
          "to find two inputs with the same digest or to change an input without changing the digest. "
          "SHA-256, standardised in FIPS 180-4 [4], produces a 256-bit digest and is used throughout Bitcoin "
          "and Ethereum tooling. Changing a single bit of a PDF changes about half of the bits of its SHA-256 "
          "digest, so comparing digests detects any modification. Hashing details as well as the file "
          "requires a **canonical** representation (fixed field order and formatting) so that the same "
          "details always give the same digest; the base paper’s inconsistent hashing illustrates the problem."),
    ("h2", "2.4 OCR and Document Processing"),
    ("p", "Tesseract is an open-source OCR engine originally developed at HP and later by Google; version 4 "
          "and later use an LSTM neural network for line recognition [13]. Tesseract.js compiles it to "
          "WebAssembly so it runs inside Node.js. For PDFs that already contain a text layer, extracting the "
          "text directly with Mozilla’s pdf.js [14] is faster and exact. Studies of OCR on forms show that "
          "recognition is usually good but field extraction fails on layout: labels and values in separate "
          "columns, noise characters and look-alike letters. A practical system must therefore show its "
          "confidence and let a person correct the values, which CertiChain does."),
    ("h2", "2.5 AI-Assisted Document Validation"),
    ("p", "Research on document fraud detection ranges from image forensics (detecting copy-move and splicing "
          "in images) to machine-learning classifiers trained on labelled genuine and forged documents. Such "
          "models need large labelled datasets that a single institution does not have, and their decisions "
          "are hard to explain. Rule-based consistency checks are less powerful but transparent: each warning "
          "states which value disagrees with which source. Guidance on trustworthy AI stresses human "
          "oversight for decisions that affect people [15]. CertiChain therefore uses explainable rules and "
          "keeps the decision with an administrator."),
    ("h2", "2.6 Review of Existing Studies"),
    ("table", "Comparison of related work",
     ["Work", "Ledger", "Data capture", "Revocation / correction", "Limitation"],
     [["Grech & Camilleri [3]", "Survey", "–", "Open problem", "No implementation"],
      ["Blockcerts [6]", "Bitcoin / Ethereum", "Manual", "Issuer-hosted list", "Revocation depends on issuer’s server"],
      ["EduCTX [7]", "Ark (dedicated)", "Manual", "–", "Credits, not documents; own network"],
      ["ECBC [8]", "Consortium chain", "Manual", "Partial", "Purpose-built chain"],
      ["Base paper [5]", "JSON file on one server", "Manual upload", "Mentioned only", "Insider can rewrite the chain"],
      ["**CertiChain**", "Ethereum smart contract", "OCR + correction + AI check", "On-chain Revoked / Superseded",
       "Byte-level hash; gas cost on mainnet"]],
     [0.17, 0.17, 0.2, 0.2, 0.26]),
    ("h2", "2.7 Research Gap"),
    ("bullets", [
        "Hash-based systems such as the base paper keep their record where an insider can change it.",
        "Standards such as Blockcerts leave revocation and issuer identity on the issuer’s own server.",
        "Few systems treat the *input* side: how details are captured, checked and approved before they are "
        "made permanent. Errors recorded on a blockchain are permanent too.",
        "Few designs handle corrections, so a fixed certificate either replaces history or leaves two "
        "certificates that both look valid.",
        "Privacy is often an afterthought; some designs place names or IDs on a public chain.",
        "Results are frequently reported without a reproducible method.",
    ]),
    ("h2", "2.8 Summary"),
    ("p", "The literature agrees that blockchain suits certificate verification, that only hashes should go "
          "on-chain, and that issuer control and revocation are the hard parts. CertiChain combines the "
          "base paper’s hash matching with an Ethereum smart contract, adds a controlled issuing workflow with "
          "OCR, an explainable risk check and separation of duties, supports revocation and correction on the "
          "chain, keeps personal data off it, and reports results from a scripted, repeatable evaluation."),
]

CH3 = [
    ("chapter", "3", "EXISTING SYSTEM"),
    ("h2", "3.1 Existing Certificate Verification Process"),
    ("p", "In the conventional process, shown in Figure 3.1, certificates are prepared by typing details from "
          "registers, printed, signed and handed to the student. A verifier who receives a copy contacts the "
          "institution with a scanned copy and an authorisation letter; a clerk searches the records, compares "
          "the details and replies."),
    ("fig", "fig_3_1_existing_process.png", "Conventional certificate issuing and verification process", 1.0),
    ("p", "The base paper [5] replaces the manual check with a hash-based system (Figure 3.2). A faculty "
          "member uploads a certificate; the system computes its SHA-256 hash and appends a block with the "
          "hash, the student’s details, a timestamp, a unique ID and the previous block’s hash to a chain "
          "stored as a JSON file. A verifier uploads the certificate again and the hashes are compared. We "
          "implemented this method as a baseline in the *mini-blockchain* folder of the project."),
    ("fig", "fig_3_2_base_paper.png", "Base paper system: a hash chain stored in a JSON file on one server", 1.0),
    ("h2", "3.2 Limitations of the Existing System"),
    ("bullets", [
        "**Slow and costly manual checks:** days or weeks per request, fees and dedicated staff.",
        "**Visual comparison only:** a clerk compares visible details, so a good forgery passes.",
        "**Single point of control:** in the base paper, an insider with server access can edit a block and "
        "recompute every later hash; the integrity check then passes again. Running the baseline shows that "
        "an edited file is caught only if the attacker does not recompute the chain.",
        "**Single point of failure:** if the server is down, nothing can be verified.",
        "**Manual data entry, no approval step:** whoever uploads a certificate also makes it valid, and "
        "typing errors become part of the permanent record.",
        "**No revocation or correction:** a withdrawn certificate still verifies; a corrected one either "
        "overwrites history or leaves two valid copies.",
        "**Weak privacy:** the base paper keeps student details inside the chain blocks.",
        "**Inconsistent hashing:** at issue time the hash covers the file and details, at verification only "
        "the file, so the two cannot match as written.",
    ]),
    ("h2", "3.3 Need for the Proposed System"),
    ("p", "These limitations lead to the requirements for CertiChain: a tamper-proof register that not even "
          "the institution can rewrite (a smart contract), a controlled workflow in which data is captured "
          "with OCR, checked by an explainable risk assessment and approved by a second person, explicit "
          "revocation and correction states, no personal data on the chain, and instant verification by QR "
          "code that needs no account."),
]

CH4 = [
    ("chapter", "4", "PROPOSED SYSTEM"),
    ("h2", "4.1 Overview of CertiChain"),
    ("p", "CertiChain is a web application through which an institution issues academic certificates and "
          "anyone verifies them. It joins two parts. The **issuing side** is a controlled workflow: a faculty "
          "member submits a certificate, OCR reads its details, an AI risk check explains possible problems, "
          "and an administrator approves it. The **trust side** is an Ethereum smart contract that permanently "
          "records each issued certificate’s ID, the SHA-256 hash of its final PDF, the hash of its details, "
          "the issuer, the time and its status. Verification compares what a verifier has in hand with that "
          "record."),
    ("h2", "4.2 System Architecture"),
    ("p", "Figure 4.1 shows the architecture. All users work through one React web application. It calls a "
          "Node.js and Express API, which holds all business rules and is the only component that talks to "
          "the database, the encrypted file store and the blockchain. Only the API’s institution account can "
          "write to the contract; anyone can read it."),
    ("fig", "fig_4_1_architecture.png", "Architecture of CertiChain", 0.95),
    ("h2", "4.3 Workflow of the Proposed System"),
    ("p", "Figure 4.2 shows the path of one certificate from upload to verification."),
    ("fig", "fig_4_2_workflow.png", "End-to-end workflow of a certificate", 0.95),
    ("numbers", [
        "The faculty member uploads the certificate (PDF, PNG or JPG, up to 10 MB), or a batch with a CSV file.",
        "OCR extracts the five fields with a confidence for each; the faculty member checks and corrects them.",
        "The AI risk check lists any inconsistencies with reasons; the faculty member may fix them or submit.",
        "An administrator who did not submit it reviews the file, the OCR values, the corrections and the "
        "risk reasons, and approves or rejects with a reason.",
        "On approval the system creates the certificate ID, embeds the QR code, hashes the final PDF and the "
        "details, encrypts and stores the file, and records the hashes on the blockchain.",
        "The student is notified and can download the PDF and create share links.",
        "Anyone scans the QR code, enters the ID or uploads the PDF and sees the result immediately.",
    ]),
    ("h2", "4.4 User Roles: Admin, Faculty and Student"),
    ("table", "Roles and their permissions",
     ["Role", "Can do", "Cannot do"],
     [["Administrator", "Approve or reject submissions; revoke with a reason; request corrections; manage "
                        "users; view dashboard, verification history and audit log; download reports",
       "Approve a submission they made themselves, or a correction they requested"],
      ["Faculty", "Upload certificates singly or in bulk; correct OCR values; run the AI check; track "
                  "submissions and retry failed bulk items", "Approve, issue or revoke any certificate"],
      ["Student", "Register (activated by an admin); view own certificates; download the PDF; create, copy "
                  "and cancel share links; read notifications", "See other students’ certificates"],
      ["Verifier (public)", "Verify by QR, ID, PDF or share link; download a verification report",
       "Log in; see anything not shown on the certificate or chosen by the student"]],
     [0.18, 0.5, 0.32]),
    ("p", "The first administrator account is created once through the setup page; after that only "
          "administrators create accounts or activate self-registered students and faculty."),
    ("h2", "4.5 Certificate Lifecycle"),
    ("p", "A certificate passes through the states shown in Figure 4.3. Only *Issued*, *Revoked* and "
          "*Superseded* certificates exist on the blockchain; drafts, pending and rejected submissions never "
          "reach it and cannot be verified."),
    ("fig", "fig_4_3_lifecycle.png", "Certificate lifecycle states", 0.95),
    ("h2", "4.6 OCR-Based Certificate Data Extraction"),
    ("p", "When a file is uploaded, the system first tries to read a text layer with pdf.js. If there is none "
          "(a scan), the first page is rendered to an image and read with Tesseract.js. A field parser then "
          "finds the student ID, name, course, academic year and result using the labels printed on "
          "certificates (for example “Roll Number”, “Name of the Student”, “Year of Admission”), and tolerates "
          "typical OCR noise such as stray characters or a colon read as “1”. Each field receives a confidence "
          "level, shown as High, Check or Low, or *Not found* (Figure 4.4)."),
    ("fig", "fig_4_4_ocr.png", "OCR and field extraction pipeline", 0.95),
    ("h2", "4.7 AI-Based Risk Assessment"),
    ("p", "The risk check compares the submitted details with three sources: the text read from the "
          "certificate, the student register and earlier submissions. It also checks the institution’s "
          "format rules. Each finding is a reason with a severity (low, medium or high); the overall level is "
          "the highest severity found. The check is **advisory**: a high-risk certificate can still be "
          "submitted and approved, because the administrator, not the software, is responsible for the "
          "decision. Details that are plainly impossible, such as an academic year ending before it starts, "
          "are rejected earlier by input validation so they cannot be submitted at all."),
    ("h2", "4.8 Certificate ID and QR Code Generation"),
    ("p", "The certificate ID is generated only at approval, as `CERT-XXXX-XXXX-XXXX-XXXX`: 80 random bits "
          "written in Crockford base-32, which omits the look-alike letters I, L, O and U. Because the ID is "
          "random rather than derived from the student ID, it reveals nothing about the student and cannot be "
          "guessed. The QR code encodes the public verification link for the ID and is drawn onto the PDF "
          "together with the ID in text [17]. Scanned images are first converted into a PDF."),
    ("h2", "4.9 SHA-256 Hashing and Smart Contract Storage"),
    ("p", "After the QR code is embedded, the final PDF is never changed again. Its SHA-256 hash, the "
          "*PDF hash*, therefore describes exactly the file the student downloads. A second hash, the "
          "*metadata hash*, is computed over a canonical JSON form of the certificate details. Both hashes and "
          "the ID are sent to the contract’s `issueCertificate` function, which stores them with the issuer "
          "address, the block time and the status *Active* (Figure 4.5)."),
    ("fig", "fig_4_5_hashing.png", "Hashing and recording an approved certificate", 0.95),
    ("h2", "4.10 Secure File Storage and Privacy"),
    ("p", "Uploaded and final files are encrypted with AES-256-GCM, each with a random 12-byte IV [16], and stored "
          "under random file names; the GCM authentication tag also detects any change to a stored file. "
          "Files are served only to their owner student and to staff through the API. The blockchain holds no "
          "names, student IDs or marks, so the permanent public record does not contain personal data. The "
          "database stores details in plain form for search and reports, protected by TLS, accounts and role "
          "checks."),
    ("h2", "4.11 Public Verification"),
    ("p", "A verifier can scan the QR code, type the ID, upload the PDF, or open a student’s share link. No "
          "account is needed. The system reads the chain record, checks that the database record still "
          "matches the on-chain hashes, and if a PDF was uploaded compares its hash. The result is one of the "
          "five outcomes in Table 4.2, decided as shown in Figure 4.6. Every verification is logged with its "
          "method and result, and the verifier can download a verification report."),
    ("table", "Verification results",
     ["Result", "Meaning"],
     [["Valid", "The certificate exists on the blockchain and is active; an uploaded PDF, if any, is the exact "
                "registered file."],
      ["Hash mismatch", "The uploaded PDF differs from the registered file. The official details are still shown "
                        "for comparison; a re-saved genuine file also differs, so this is not by itself proof of fraud."],
      ["Revoked", "The institution has withdrawn the certificate."],
      ["Superseded", "The certificate was corrected and replaced; the page links to the new ID."],
      ["Not found", "No certificate with this ID (or this file) was issued."]],
     [0.2, 0.8]),
    ("fig", "fig_4_6_verify_decision.png", "Verification decision logic", 0.9),
    ("h2", "4.12 Advantages of the Proposed System"),
    ("bullets", [
        "Verification takes well under a second, needs no login and works from a phone camera.",
        "Any change to the PDF, even one bit, is detected; changes to the database records are detected too.",
        "No single person can issue a certificate: faculty submit, a different administrator approves.",
        "OCR reduces typing, and the risk check catches mismatches and duplicates before they become permanent.",
        "Revocation and correction are part of the permanent record, with history kept.",
        "No personal data on the blockchain; files encrypted at rest; students choose what a share link shows.",
        "Bulk upload, notifications, dashboard and CSV reports support day-to-day use by an examination section.",
    ]),
]

CH5 = [
    ("chapter", "5", "SYSTEM DESIGN"),
    ("h2", "5.1 System Architecture Diagram"),
    ("p", "Figure 5.1 shows the layered design: the presentation layer (React pages per role), the application "
          "layer (Express routes, middleware and services), and the data layer (MySQL, the encrypted file "
          "store and the smart contract)."),
    ("fig", "fig_5_1_system_architecture.png", "Layered system architecture", 0.95),
    ("h2", "5.2 Data Flow Diagram"),
    ("p", "The level-0 diagram (Figure 5.2) shows CertiChain as one process with its external entities. The "
          "level-1 diagram (Figure 5.3) breaks it into the main processes and data stores."),
    ("fig", "fig_5_2_dfd0.png", "Data flow diagram, level 0 (context diagram)", 0.85),
    ("fig", "fig_5_3_dfd1.png", "Data flow diagram, level 1", 0.95),
    ("h2", "5.3 Use Case Diagram"),
    ("fig", "fig_5_4_use_case.png", "Use case diagram", 0.9),
    ("h2", "5.4 Activity Diagram"),
    ("p", "Figure 5.5 shows the activity flow for issuing a certificate, including the correction loop after "
          "OCR and the approve/reject decision."),
    ("fig", "fig_5_5_activity.png", "Activity diagram for certificate issuance", 0.8),
    ("h2", "5.5 Sequence Diagram"),
    ("p", "Figures 5.6 to 5.8 show the three main interactions: submitting a certificate, approving it and "
          "verifying it."),
    ("fig", "fig_5_8_sequence_issue.png", "Sequence diagram: faculty submission with OCR and AI check", 0.95),
    ("fig", "fig_5_9_sequence_approve.png", "Sequence diagram: admin approval and blockchain record", 0.95),
    ("fig", "fig_5_10_sequence_verify.png", "Sequence diagram: public verification", 0.95),
    ("h2", "5.6 Module Design"),
    ("table", "Modules of the system",
     ["Module", "Files", "Responsibility"],
     [["Authentication", "routes/auth.js, middleware/auth.js", "First-admin setup, registration, login, JWT, password change, role checks"],
      ["Faculty submission", "routes/faculty.js, SubmitWizard.jsx", "Upload, draft, correction, AI check, submit, track"],
      ["OCR", "services/ocr.js, fieldParser.js", "pdf.js text layer or Tesseract OCR; field extraction with confidence"],
      ["AI risk check", "services/risk.js", "Rule-based consistency checks with reasons and severity"],
      ["Approval and issuing", "services/certificates.js, pdf.js", "Separation of duties, ID, QR, hashing, storage, chain, notification"],
      ["Bulk upload", "services/bulk.js, BulkUpload.jsx", "Batch of files with CSV; per-item status, errors and retry"],
      ["Blockchain", "contracts/CertificateRegistry.sol, services/chain.js", "Issue, revoke, reissue, read status"],
      ["Storage", "services/storage.js, files.js", "AES-256-GCM encryption; random file names"],
      ["Verification", "routes/verify.js, services/verification.js", "Five-way decision, logging, verification report"],
      ["Student and sharing", "routes/student.js, services/shareLinks.js", "Own certificates, PDF download, share links, notifications"],
      ["Admin and analytics", "routes/admin.js, analytics.js, reports.js", "Users, revocation, corrections, dashboard, CSV reports, audit log"]],
     [0.2, 0.34, 0.46]),
    ("h2", "5.7 Database Design"),
    ("p", "The MySQL database has fourteen tables (Figure 5.9 shows the main ones). `certificates` is the "
          "centre: each row holds the details, status, hashes, transaction hash and links to the certificate "
          "it replaces or is replaced by. Files, OCR results, risk assessments and approval history are kept "
          "in separate tables so that every version and decision is preserved."),
    ("fig", "fig_5_6_er.png", "Entity–relationship diagram (main tables)", 0.95),
    ("table", "Database tables",
     ["Table", "Purpose"],
     [["users", "Accounts with role (admin, faculty, student), status (pending, active, disabled) and bcrypt password hash"],
      ["students", "Student register: student ID and official name, used by the risk check"],
      ["certificates", "Certificate details, status, submitter, decider, PDF and metadata hashes, transaction hash, replacement links"],
      ["certificate_files", "Source upload and final PDF: encrypted storage key, MIME type, size, SHA-256"],
      ["ocr_results", "Extracted and corrected values, engine and confidence"],
      ["risk_assessments", "Risk level and reasons (JSON) for each check"],
      ["approval_history", "Submitted, approved, rejected, revoked, correction requested and superseded events with actor and reason"],
      ["batches, batch_items", "Bulk uploads and the status and error of each item"],
      ["share_links", "Hashed token, visible fields, expiry, views, cancellation"],
      ["verification_logs", "Every verification with method, result and time"],
      ["audit_logs", "Security-relevant actions by users"],
      ["notifications", "Messages to students (issued, revoked, reissued)"]],
     [0.27, 0.73]),
    ("p", "The smart contract’s data model is shown in Figure 5.10. It stores one `Certificate` structure per "
          "ID in a mapping and emits an event for every change, which gives a public history on the chain."),
    ("fig", "fig_5_7_contract.png", "Smart contract data model and functions", 0.9),
]

CH6 = [
    ("chapter", "6", "METHODOLOGY"),
    ("h2", "6.1 Development Approach"),
    ("p", "The project followed an iterative, requirement-driven approach. A first version implemented the "
          "base paper’s method and a basic Ethereum DApp. A revised requirements specification from the guide "
          "then added the three-role workflow, OCR, the AI check, encryption, bulk upload, share links and "
          "analytics. Each requirement was implemented together with an automated end-to-end test, and the "
          "evaluation script was written last to measure the complete system."),
    ("h2", "6.2 Requirement Analysis"),
    ("h3", "Functional requirements"),
    ("bullets", [
        "Faculty submit certificates (single and bulk) with OCR extraction, correction and an AI check.",
        "Administrators approve or reject with a reason; the submitter can never approve their own submission.",
        "Approval generates an ID and QR code, hashes the final PDF and records it on the blockchain.",
        "Students view and download their certificates and manage share links.",
        "Anyone verifies by QR, ID, PDF upload or share link without logging in.",
        "Revocation with a reason; correction with a new ID approved by a different administrator.",
        "Dashboard, verification history, audit log and CSV reports.",
    ]),
    ("h3", "Non-functional requirements"),
    ("bullets", [
        "**Integrity:** any change to an issued PDF or to the stored record must be detectable.",
        "**Privacy:** no personal data on the blockchain; files encrypted at rest; least-privilege access.",
        "**Performance:** verification well under one second; bulk processing of dozens of certificates.",
        "**Usability:** plain-language results and messages; works on a phone through the QR code.",
        "**Reliability:** a failure while issuing must leave no half-issued certificate.",
    ]),
    ("h2", "6.3 Smart Contract Design"),
    ("p", "The contract `CertificateRegistry` keeps an owner (the institution), a list of authorised issuer "
          "accounts and a mapping from certificate ID to a record. Its rules are:"),
    ("bullets", [
        "`issueCertificate(id, pdfHash, metadataHash)` — issuers only; the ID must be new and the hashes non-zero.",
        "`revokeCertificate(id)` — issuers only; only an *Active* certificate can be revoked.",
        "`reissueCertificate(oldId, newId, pdfHash, metadataHash)` — marks the old record *Superseded*, links "
        "it to the new ID and issues the new one in a single transaction.",
        "`getCertificate(id)` and `verify(id, pdfHash)` — free read-only calls for anyone.",
        "Events `CertificateIssued`, `CertificateRevoked` and `CertificateSuperseded` record every change.",
    ]),
    ("p", "Statuses only move forward (None → Active → Revoked or Superseded; a revoked certificate can still be "
          "replaced by a correction), so a revoked certificate never becomes Active again, and records are "
          "never deleted."),
    ("h2", "6.4 Hash Generation"),
    ("p", "Two hashes are recorded for every certificate:"),
    ("eq", "pdfHash = SHA-256( final PDF bytes, after the QR code is embedded )"),
    ("eq", "metadataHash = SHA-256( canonical JSON of the certificate details )"),
    ("p", "The canonical JSON contains the academic year, certificate ID, course, institution, issue date, PDF "
          "hash, result, student ID and student name, with keys in alphabetical order and values trimmed. "
          "Because the PDF hash is one of its fields, the metadata hash binds the details to the exact file. "
          "Both are written to the chain as `bytes32`. At verification the same functions are used, which "
          "removes the inconsistency noted in the base paper."),
    ("code", 'canonical = {"academicYear":"2021-2025",\n'
             '             "certId":"CERT-33N1-3JQV-TNBD-KE38",\n'
             '             "course":"Bachelor of Technology in ...",\n'
             '             "institution":"...", "issueDate":"2026-12-17",\n'
             '             "pdfHash":"fa27b64a...",\n'
             '             "result":"First Class with Distinction",\n'
             '             "studentId":"21CS101", "studentName":"Meera Krishnan"}\n'
             'metadataHash = SHA-256(UTF-8 bytes of canonical)'),
    ("h2", "6.5 OCR Processing Pipeline"),
    ("numbers", [
        "Check the file type from its first bytes (PDF, PNG or JPG), not from its name.",
        "For a PDF, extract the text layer of the first pages with pdf.js; if it has almost no text, render "
        "page 1 to an image at 2× scale.",
        "Run Tesseract.js (English model) on the image, giving lines of text with a confidence per line.",
        "Parse the lines: find labelled values (e.g. “Roll Number :”, “Name of the Student”), cut a value where "
        "the next label begins, remove noise characters, fix common confusions (| read as I, : read as 1), "
        "combine “Degree” and “Branch” into the course, and combine “Year of Admission” and “Year of "
        "Completion” into the academic year.",
        "Give each field a confidence from the line confidence and how it was found; mark missing fields.",
        "Store the extracted values; when the faculty member edits a value, keep both and mark it "
        "*Corrected by faculty* for the administrator.",
    ]),
    ("h2", "6.6 AI Risk Assessment Rules"),
    ("table", "Risk rules",
     ["Category", "Rule (example message)", "Severity"],
     [["Mismatched details", "Student ID registered under a different name; typed value differs from the value read on the certificate", "High / medium"],
      ["Duplicates", "Same student, course and year already submitted or issued; same file already submitted", "High"],
      ["Unusual dates", "Year ends before it starts; year in the future; course not finished; span over 6 years; "
                        "duration unusual for the course", "High to low"],
      ["Missing fields", "Certificate unreadable; a field not found on the document", "Medium / low"],
      ["Institution format", "Institution name absent; usual certifying wording absent; more than two pages; "
                             "student ID not in the institution’s format", "Medium / low"],
      ["Impossible values", "CGPA above 10 or percentage above 100", "High"]],
     [0.2, 0.62, 0.18]),
    ("p", "The overall level is High if any reason is high, Medium if any is medium, otherwise Low. Results "
          "are stored with the submission and shown in full to the administrator."),
    ("h2", "6.7 Security Implementation"),
    ("bullets", [
        "Passwords hashed with bcrypt (cost 10); JSON Web Tokens valid for 8 hours, kept per browser tab.",
        "Role checks on every API route on the server; the user interface only hides what the server refuses.",
        "Separation of duties: the submitter of a certificate, or the admin who requested a correction, "
        "cannot approve it.",
        "Uploads limited to 10 MB and checked by content type; parameterised SQL queries throughout.",
        "HTTP security headers (helmet), CORS restricted to the web application, and rate limits on login "
        "(50 per 15 minutes) and verification (300 per 15 minutes).",
        "AES-256-GCM for files; TLS to the database; share-link tokens looked up by their hash and kept encrypted.",
        "Issuing is ordered so that a failure before the blockchain write returns the certificate to pending, and a failure after it holds the certificate in an *issuing* state, so it is never half-issued or issued twice.",
        "Audit log of logins, approvals, revocations, user changes and report downloads, in line with the OWASP verification standard [21].",
    ]),
    ("h2", "6.8 Testing Strategy"),
    ("bullets", [
        "**Contract tests** (Hardhat, Mocha/Chai): 11 tests for permissions, issuing, duplicate IDs, revocation, "
        "reissue and reads.",
        "**End-to-end API tests** (Node test runner): 63 tests that run the real server against a test database "
        "and a fresh contract, covering every role and every requirement of the specification.",
        "**Unit tests**: OCR field parser (6 tests) and input validation (3 tests).",
        "**Evaluation script** (`npm run evaluate`): genuine, modified, large, bulk and concurrent scenarios "
        "with timings and gas, written to evaluation/results.",
    ]),
    ("h2", "6.9 Verification Algorithm"),
    ("code", "verify(input):\n"
             "  id  <- normalise(input.id)        # case, spaces, look-alike letters\n"
             "  if no id and input.pdf:\n"
             "      id <- lookup by SHA-256(input.pdf)\n"
             "  row <- database record for id     # issued, revoked or superseded\n"
             "  rec <- contract.getCertificate(id)\n"
             "  if row missing or rec.status = None: return NOT_FOUND\n"
             "  intact <- row.pdfHash = rec.pdfHash\n"
             "            and metadataHash(row) = rec.metadataHash\n"
             "  if rec.status = Revoked:           result <- REVOKED\n"
             "  else if rec.status = Superseded:   result <- SUPERSEDED (link to new ID)\n"
             "  else if input.pdf and SHA-256(input.pdf) != rec.pdfHash:\n"
             "                                     result <- HASH_MISMATCH\n"
             "  else:                              result <- VALID\n"
             "  if not intact: hide details, report integrity mismatch\n"
             "  log(id, method, result)\n"
             "  return result, permitted details, report token"),
]

CH7 = [
    ("chapter", "7", "IMPLEMENTATION"),
    ("h2", "7.1 Software Requirements"),
    ("table", "Software requirements",
     ["Component", "Requirement"],
     [["Operating system", "Windows 10/11, Linux or macOS"],
      ["Runtime", "Node.js 22.13 or later (pdf.js 6 needs it)"],
      ["Database", "MySQL 8.4 (TLS enabled)"],
      ["Blockchain", "Hardhat local network (development); Sepolia test network supported"],
      ["Browser", "Any current browser (Chrome, Edge, Firefox); phone camera for QR scanning"],
      ["Tools", "Git, npm, Visual Studio Code"]],
     [0.3, 0.7]),
    ("h2", "7.2 Hardware Requirements"),
    ("table", "Hardware requirements",
     ["Item", "Minimum", "Used for evaluation"],
     [["Processor", "Dual-core 64-bit", "Intel Core i5-1335U (12 threads)"],
      ["Memory", "4 GB", "15.7 GB"],
      ["Disk", "2 GB free", "SSD"],
      ["Network", "LAN or Wi-Fi for phone QR scanning", "Local machine"]],
     [0.25, 0.35, 0.4]),
    ("h2", "7.3 Technologies Used"),
    ("table", "Technologies and libraries",
     ["Layer", "Technology", "Use"],
     [["Front end", "React 18, React Router 6, Vite 5", "Single-page web application for all roles"],
      ["Front end", "qrcode.react", "QR code shown on the student dashboard"],
      ["Back end", "Node.js 22, Express 5", "REST API, business rules"],
      ["Back end", "jsonwebtoken, bcryptjs, helmet, express-rate-limit, cors", "Authentication and security"],
      ["Back end", "multer, csv-parse", "File uploads and bulk CSV"],
      ["OCR", "Tesseract.js 7, pdfjs-dist 6, @napi-rs/canvas", "Text extraction and page rendering"],
      ["PDF / QR", "pdf-lib, qrcode", "Building the final PDF with the QR code"],
      ["Database", "MySQL 8.4, mysql2", "Relational data"],
      ["Blockchain", "Solidity 0.8.24, Hardhat 2.22, ethers.js 6", "Smart contract, local network, contract calls"],
      ["Crypto", "Node.js crypto (SHA-256, AES-256-GCM, randomBytes)", "Hashes, encryption, random IDs"]],
     [0.16, 0.42, 0.42]),
    ("h2", "7.4 Project Structure"),
    ("code", "certichain/\n"
             "├── blockchain/        Solidity contract, Hardhat, deploy script, 11 tests\n"
             "├── backend/           Express API\n"
             "│   ├── sql/           schema.sql and migrations\n"
             "│   ├── src/routes/    auth, faculty, admin, student, verify\n"
             "│   ├── src/services/  ocr, fieldParser, risk, certificates, pdf, hashing,\n"
             "│   │                  storage, chain, verification, bulk, shareLinks,\n"
             "│   │                  analytics, reports, audit\n"
             "│   ├── scripts/       evaluate.js, database reset\n"
             "│   └── test/          e2e (63 tests), fieldParser, validation\n"
             "├── frontend/          React + Vite application (pages per role)\n"
             "├── mini-blockchain/   baseline: the base paper's JSON hash chain\n"
             "├── evaluation/        results of npm run evaluate\n"
             "└── docs/              this report, presentation, diagrams"),
    ("h2", "7.5 Smart Contract Implementation"),
    ("p", "The contract is written in Solidity 0.8.24, whose built-in overflow checks remove a common class of "
          "bugs [18]. It is compiled and tested with Hardhat [19]; the deploy script deploys it, authorises "
          "the institution account as issuer and writes the address and ABI to a JSON file that the API reads. "
          "The core of issuing is:"),
    ("code", "function _issue(string calldata certId, bytes32 pdfHash, bytes32 metadataHash)\n"
             "    private\n"
             "{\n"
             "    require(bytes(certId).length > 0, \"Empty certId\");\n"
             "    require(pdfHash != bytes32(0), \"Empty PDF hash\");\n"
             "    require(metadataHash != bytes32(0), \"Empty metadata hash\");\n"
             "    require(certs[certId].status == Status.None, \"Certificate ID already exists\");\n"
             "    certs[certId] = Certificate({ pdfHash: pdfHash, metadataHash: metadataHash,\n"
             "        issuer: msg.sender, issuedAt: uint64(block.timestamp), statusChangedAt: 0,\n"
             "        status: Status.Active, replacedBy: \"\" });\n"
             "    totalIssued++;\n"
             "    emit CertificateIssued(certId, pdfHash, metadataHash,\n"
             "                           msg.sender, block.timestamp);\n"
             "}"),
    ("h2", "7.6 Backend Implementation"),
    ("p", "The API is an Express 5 application. Requests pass through helmet, CORS, JSON parsing, rate limits "
          "and an authentication middleware that verifies the JWT and the role. Routes are thin; the rules "
          "live in services. The blockchain service uses ethers.js [20] with the institution’s key to send "
          "transactions and waits for each receipt before the database is updated. Database changes that "
          "belong together run in one transaction."),
    ("h2", "7.7 OCR Module"),
    ("p", "`ocr.js` decides between the PDF text layer and Tesseract, keeps one Tesseract worker alive for "
          "speed, and returns lines with confidences. `fieldParser.js` turns lines into fields. The extract "
          "below shows how the academic year is assembled from the admission and completion years, allowing "
          "for a colon misread as “1”:"),
    ("code", "// OCR often reads the \":\" before a year as \"1\", \"l\", \"I\" or \"|\"\n"
             "const from = yearAfter(\n/\\byear\\s+of\\s+(?:admission|joining|entry)\\s*[:\\-~.]*\\s*[1lI|]?((?:19|20)\\d{2})\\b/i);\n"
             "const to = yearAfter(\n/\\byear\\s+of\\s+(?:completion|passing|leaving)\\s*[:\\-~.]*\\s*[1lI|]?((?:19|20)\\d{2})\\b/i);\n"
             "if (from && to && Number(to.year) > Number(from.year))\n"
             "  return { value: `${from.year}-${to.year}`,\n"
             "           confidence: Math.min(lineConf(from.line), lineConf(to.line)) };"),
    ("h2", "7.8 AI Risk Assessment Module"),
    ("p", "`risk.js` receives the submitted fields, the OCR result and the submission, runs the rules of "
          "Table 6.1 and returns the level and a list of reasons. Each reason has a code, a severity and a "
          "message written for the administrator, for example: *Student ID 21CS101 is already registered as "
          "“Meera Krishnan”, but this certificate says “Meera K”.* Input validation in `certificates.js` "
          "rejects impossible values before the risk check, such as an end year before the start year, and "
          "the web page shows them in a pop-up so that the faculty member corrects them before continuing."),
    ("h2", "7.9 Certificate Generation and Verification Module"),
    ("p", "On approval, the PDF service converts a scan into a PDF if needed and draws the QR code and the ID "
          "on the first page with pdf-lib. The hashing service then computes the two hashes:"),
    ("code", "function canonicalMetadata(c) {\n"
             "  const fields = { academicYear: c.academic_year, certId: c.cert_id, course: c.course,\n"
             "    institution: c.institution, issueDate: c.issue_date, pdfHash: c.pdf_hash,\n"
             "    result: c.result, studentId: c.student_id, studentName: c.student_name };\n"
             "  const sorted = Object.keys(fields).sort()\n"
             "    .map((k) => [k, String(fields[k] ?? \"\").trim()]);\n"
             "  return JSON.stringify(Object.fromEntries(sorted));\n"
             "}\n"
             "const metadataHash = (c) => sha256Hex(Buffer.from(canonicalMetadata(c), \"utf8\"));"),
    ("p", "The verification service implements the algorithm of Section 6.9. It also produces the "
          "verification report, a one-page PDF with the result and time that a verifier can download."),
    ("h2", "7.10 Frontend Implementation"),
    ("p", "The front end is a React single-page application built with Vite. Pages are grouped by role "
          "(faculty, admin, student, public), and a route guard sends users to the login page when a role is "
          "required. During development Vite forwards `/api` requests to the backend, so the browser sees one "
          "origin. The faculty submission is a four-step wizard (upload, check details, AI check, submitted). "
          "Shared components display OCR confidence badges, risk reasons, certificate fields, history "
          "timelines and charts. The user interface is described in Chapter 9."),
]

CH8 = [
    ("chapter", "8", "RESULTS AND EVALUATION"),
    ("h2", "8.1 Experimental Setup"),
    ("p", "All measurements were produced by one script, `npm run evaluate` in the backend folder, on 17 "
          "December 2026. It starts from an empty test database and a freshly deployed contract, drives the "
          "real API over HTTP exactly as the web pages do, and writes every number to "
          "evaluation/results/RESULTS.md and results.json. Nothing in this chapter is estimated."),
    ("table", "Evaluation environment",
     ["Item", "Value"],
     [["Machine", "Intel Core i5-1335U (12 threads), 15.7 GB RAM, Windows 11"],
      ["Software", "Node.js 22.24, MySQL 8.4.13, Hardhat local Ethereum node"],
      ["Data", "Synthetic certificates with made-up students: 20 text PDFs, 5 PNG and 5 JPG scans, "
               "3 large PDFs, a 50-certificate bulk batch"],
      ["Timing", "Full HTTP round trip including OCR, database, encryption and blockchain; p50 / p95 / max"]],
     [0.2, 0.8]),
    ("h2", "8.2 OCR Extraction Results"),
    ("p", "Text PDFs are read from their text layer; PNG and JPG scans go through Tesseract. All 30 genuine "
          "certificates were submitted and their fields extracted, and the review step confirmed or corrected "
          "the values. On the scanned sample shown in Chapter 9, all five fields were found, with confidences "
          "between 72 % and 92 %, and the average line confidence was 89 %. The automated tests confirm "
          "extraction of all five fields from both a PDF and a PNG scan. Two parser weaknesses found on real "
          "certificates during this work (values in two columns, and a colon read as “1” before a year) were "
          "fixed and covered by regression tests."),
    ("h2", "8.3 AI Risk Assessment Results"),
    ("p", "The tests confirm that the check flags mismatched details, wrong ID formats and unusual dates with "
          "reasons, and that it never blocks submission: a high-risk certificate is submitted and can still be "
          "approved. In the demonstration of Chapter 9, a resubmission of an existing certificate with a "
          "shortened name and a changed result produced six reasons, five of them high (name differs from the "
          "register and from the document, result differs, duplicate details, duplicate file). A genuine "
          "submission produced only one medium reason, because the sample certificate did not print the "
          "configured institution name."),
    ("h2", "8.4 Certificate Generation Time"),
    ("p", "Table 8.2 and Figure 8.1 give the time of each stage. Submitting a text PDF takes about 51 ms; a "
          "scanned image takes about 0.6 s because of OCR. Approval, which builds the final PDF, hashes and "
          "encrypts it and waits for the blockchain transaction, takes about 0.3 s (0.56 s for PNG scans, "
          "which are converted to PDF)."),
    ("table", "Stage times in milliseconds (p50 / p95 / max)",
     ["Type", "n", "Submit (OCR + AI)", "Approve (PDF, hash, chain)", "Verify by ID", "Verify by PDF"],
     [["PDF", "20", "50.7 / 90 / 374", "301.9 / 370.7 / 624.6", "36.6 / 42.4 / 45.1", "42.7 / 52.7 / 58.4"],
      ["PNG", "5", "652.3 / 1527 / 1527", "559.2 / 598.9 / 598.9", "36 / 37 / 37", "40.6 / 46.8 / 46.8"],
      ["JPG", "5", "614.1 / 622.6 / 622.6", "298.8 / 330.6 / 330.6", "35.1 / 40.7 / 40.7", "31.4 / 50 / 50"]],
     [0.08, 0.06, 0.22, 0.24, 0.2, 0.2]),
    ("fig", "fig_8_1_stage_times.png", "Median time per stage by file type", 0.95),
    ("h2", "8.5 Hashing and Blockchain Storage Results"),
    ("p", "For every one of the 30 final PDFs, page 1 was rendered and the printed QR code decoded from the "
          "pixels: 30/30 decoded to the certificate’s own verification link, and the SHA-256 of each "
          "downloaded file equalled the hash on the chain. This shows that the QR code was in the file before "
          "it was hashed. Hashing itself is fast: 0.96 ms for a 1 MB file and 4.35 ms for 8.8 MB (Table 8.6)."),
    ("table", "Gas used per contract function",
     ["Function", "Calls", "Gas (p50 / p95 / max)"],
     [["issueCertificate", "83", "125,260 / 125,260 / 142,348"],
      ["revokeCertificate", "1", "31,920"],
      ["reissueCertificate", "1", "157,352"]],
     [0.35, 0.15, 0.5]),
    ("fig", "fig_8_4_gas.png", "Gas used by each contract function", 0.8),
    ("p", "At a gas price of 1 gwei, issuing costs about 0.000125 ETH; on a layer-2 network such as Polygon "
          "the cost is a small fraction of a rupee. Verification uses free read-only calls."),
    ("h2", "8.6 Verification Accuracy"),
    ("p", "All 30 genuine certificates verified as Valid both by ID (QR) and by PDF upload. The final PDFs of "
          "10 certificates were then changed in nine ways and verified against their IDs (Figure 8.3, "
          "Table 8.4)."),
    ("fig", "fig_8_2_detection.png", "Detection of modified certificates (10 per modification)", 0.95),
    ("table", "Modified-certificate results",
     ["Modification", "Expected", "Correct"],
     [["Unchanged copy (control)", "Valid", "10/10"], ["One bit flipped", "Hash mismatch", "10/10"],
      ["Visible text added (grade changed)", "Hash mismatch", "10/10"], ["Re-saved without changes", "Hash mismatch", "10/10"],
      ["Metadata only (title changed)", "Hash mismatch", "10/10"], ["Bytes appended after end of file", "Hash mismatch", "10/10"],
      ["Extra page added", "Hash mismatch", "10/10"], ["QR code covered", "Hash mismatch", "10/10"],
      ["Truncated (last 1 KB missing)", "Hash mismatch", "10/10"], ["A different genuine certificate", "Hash mismatch", "10/10"]],
     [0.5, 0.25, 0.25]),
    ("p", "All 90 modified files were detected and all 10 unchanged copies accepted. In every case a lookup "
          "by ID still returned the valid official record, so a verifier can compare the details. A re-save "
          "with no visible change is also a mismatch; this is the expected behaviour of byte-level hashing and "
          "the result page says so."),
    ("table", "Status and integrity cases",
     ["Case", "Expected", "Result"],
     [["Revoked certificate, checked by QR", "Revoked", "Revoked"],
      ["Revoked certificate, original PDF uploaded", "Revoked", "Revoked"],
      ["Corrected certificate: old ID", "Superseded", "Superseded (links to new ID)"],
      ["Corrected certificate: new ID", "Valid", "Valid"],
      ["Database record edited directly (marks changed)", "Integrity mismatch", "Detected; details hidden"],
      ["Random well-formed ID never issued", "Not found", "Not found"],
      ["Malformed ID", "Not found", "Not found"]],
     [0.5, 0.2, 0.3]),
    ("h2", "8.7 Large Certificate Handling"),
    ("table", "Large certificates (times in ms)",
     ["Upload", "Pages", "SHA-256", "Submit", "Approve", "Verify by PDF", "1 bit changed"],
     [["0.98 MB", "2", "0.96", "121.4", "383.6", "56.8", "Hash mismatch"],
      ["3.92 MB", "4", "3.23", "136.9", "366.4", "115.5", "Hash mismatch"],
      ["8.83 MB", "6", "4.35", "217.4", "465.7", "143.4", "Hash mismatch"]],
     [0.14, 0.1, 0.12, 0.12, 0.13, 0.17, 0.22]),
    ("fig", "fig_8_3_large.png", "Processing time for large certificates", 0.9),
    ("p", "An 11 MB upload, over the 10 MB limit, was refused with HTTP 400 and the message “File is too "
          "large (max 10 MB)”."),
    ("h2", "8.8 Bulk Upload Results"),
    ("table", "Bulk upload and load test",
     ["Measure", "Value"],
     [["Certificates in one batch (files + CSV)", "50; 50 submitted, 0 failed"],
      ["Upload to last certificate processed", "5,334 ms (106.7 ms per certificate)"],
      ["Admin approval per certificate (p50 / p95)", "286.2 / 367.6 ms"],
      ["Bulk certificates verified Valid by QR", "50/50"],
      ["Load: 300 QR verifications, 25 concurrent", "163.3 requests/s, 0 errors"],
      ["Latency under load (p50 / p95 / max)", "144.9 / 196.7 / 210.9 ms"]],
     [0.55, 0.45]),
    ("h2", "8.9 Performance Analysis"),
    ("p", "Verification is dominated by the database and the contract read and stays near 35–45 ms for a "
          "single request, rising to about 145 ms median under 25 concurrent requests. OCR is the slowest "
          "step and applies only to scans, once per submission. Approval time is dominated by the blockchain "
          "transaction; on a public network it would be set by block time (about 12 s on Ethereum, about 2 s "
          "on Polygon) rather than by the system. Privacy was checked by decoding all 85 transactions sent "
          "during the evaluation and searching their inputs and events for the students’ names and IDs: "
          "none contained any."),
    ("h2", "8.10 Comparison with Existing System"),
    ("table", "Base paper system vs CertiChain",
     ["Aspect", "Base paper [5]", "CertiChain"],
     [["Record of hashes", "JSON file on one server", "Ethereum smart contract"],
      ["Insider rewrites history", "Possible (recompute the chain)", "Not possible; records only change status"],
      ["Data entry", "Manual", "OCR with confidence and correction"],
      ["Error / fraud screening", "None", "Explainable AI risk check (advisory)"],
      ["Who makes a certificate valid", "Uploader", "A different administrator"],
      ["Revocation / correction", "Mentioned only", "Revoked and Superseded on chain, history kept"],
      ["Personal data", "In chain blocks", "Never on chain; files AES-256-GCM encrypted"],
      ["Verification", "Re-upload the file", "QR, ID, PDF upload or share link; no login"],
      ["Detection of modified files", "Yes (file hash)", "Yes: 90/90 in evaluation"],
      ["Detection of edited records", "Only if chain not recomputed", "Yes, via the on-chain metadata hash"],
      ["Results method", "Not described", "Scripted, repeatable evaluation"]],
     [0.3, 0.33, 0.37]),
    ("h2", "8.11 Discussion"),
    ("p", "The results confirm the base paper’s central idea, that SHA-256 hashes reliably detect any change "
          "to a certificate file, and show that moving the record to a smart contract, adding a controlled "
          "workflow and keeping personal data off the chain can be done without making the system slow: a "
          "verifier gets an answer in tens of milliseconds. All twelve testing requirements of the "
          "specification are covered by passing automated tests (Table 8.9). The main limitation is inherent "
          "in byte-level hashing: a genuine file that is re-saved or printed to PDF no longer matches, which "
          "the system handles by always offering the ID lookup and explaining the result."),
    ("table", "Testing requirements and automated tests (63/63 passed)",
     ["Requirement", "Result"],
     [["Faculty cannot approve their own certificate submission", "Pass"],
      ["An unapproved certificate cannot be issued", "Pass"],
      ["QR is embedded before the final PDF hash is generated", "Pass (30/30)"],
      ["The same original PDF matches; a changed PDF gives a hash mismatch", "Pass (90/90)"],
      ["Scanning QR opens public verification without login", "Pass"],
      ["A revoked certificate displays Revoked", "Pass"],
      ["A corrected certificate receives a new ID and old history remains", "Pass"],
      ["OCR results can be corrected before approval", "Pass"],
      ["AI risk results show reasons and do not automatically reject", "Pass"],
      ["Bulk upload reports each certificate’s status and errors", "Pass (50/50)"],
      ["Students can create and cancel share links", "Pass"],
      ["Admin dashboard totals and verification history are correct", "Pass"]],
     [0.75, 0.25]),
]

CH9 = [
    ("chapter", "9", "APPLICATION / USER INTERFACE"),
    ("p", "Usability decides whether verification systems are adopted [9]. This chapter walks through the web "
          "application using a demonstration installation with made-up students and a fictitious *Demo "
          "College of Engineering*."),
    ("h2", "9.1 Home Page and Login"),
    ("p", "The home page explains the service and offers verification to everyone. Staff and students log "
          "in with e-mail and password; new students and faculty can register, and an administrator activates "
          "them. On a new installation the setup page creates the first administrator."),
    ("fig", "ui_home.png", "Home page", 0.9),
    ("fig", "ui_setup.png", "First-time setup: creating the administrator account", 0.8),
    ("fig", "ui_login.png", "Login page", 0.8),
    ("h2", "9.2 Admin Dashboard"),
    ("p", "The dashboard shows totals for issued, verified, revoked, mismatched and pending certificates, "
          "daily charts, how certificates were verified and with what result, a course-wise summary and CSV "
          "report downloads. Administrators also manage accounts."),
    ("fig", "ui_admin_dashboard.png", "Admin dashboard with analytics and reports", 0.9),
    ("fig", "ui_admin_users.png", "User management: creating, activating and disabling accounts", 0.9),
    ("h2", "9.3 Faculty Upload Page"),
    ("p", "A faculty member uploads a certificate in step 1 of the wizard. In step 2 the values read by OCR are "
          "shown beside the document with a confidence badge for each field; the faculty member compares and "
          "corrects them. Impossible values are blocked with a message. Bulk upload accepts many files with "
          "an optional CSV, and the *My submissions* tab tracks every submission’s status."),
    ("fig", "ui_faculty_upload.png", "Faculty: uploading a certificate", 0.9),
    ("fig", "ui_faculty_ocr.png", "Faculty: values extracted by OCR with confidence", 0.95),
    ("fig", "ui_faculty_year_error.png", "An impossible academic year (2025-2021) is blocked with a message", 0.95),
    ("fig", "ui_faculty_bulk.png", "Faculty: bulk upload", 0.9),
    ("h2", "9.4 AI Validation Results"),
    ("p", "Step 3 runs the AI check and lists its reasons. The administrator sees the same reasons beside the "
          "certificate details and the OCR comparison, with values corrected by faculty highlighted."),
    ("fig", "ui_faculty_risk.png", "Faculty: AI risk check before submission", 0.95),
    ("fig", "ui_admin_review_risky.png", "Admin review of a high-risk submission with reasons", 0.95),
    ("h2", "9.5 Approval and Certificate Issuance"),
    ("p", "The approval queue lists pending submissions with their risk level. Approving asks for "
          "confirmation; the system then issues the certificate and shows its ID and blockchain transaction. "
          "Figure 9.14 shows an issued PDF with the QR code and ID added by the system."),
    ("fig", "ui_admin_queue.png", "Admin: approval queue", 0.9),
    ("fig", "ui_admin_approved.png", "Admin: certificate approved and recorded on the blockchain", 0.95),
    ("fig", "ui_final_certificate.png", "Issued certificate with QR code and certificate ID", 0.85),
    ("fig", "ui_admin_history.png", "Verification history and audit log", 0.9),
    ("h2", "9.6 Student Dashboard"),
    ("p", "Students see their certificates with the QR code, download the PDF, open or copy the verification "
          "link and create share links that show only the chosen details and expire after a chosen time. "
          "Notifications report issued, revoked and corrected certificates."),
    ("fig", "ui_student.png", "Student dashboard with a share link", 0.9),
    ("fig", "ui_share_view.png", "Page opened from a share link: only the chosen details", 0.9),
    ("h2", "9.7 Public Verification Page"),
    ("p", "Scanning the QR code opens the verification page directly. The result is shown in colour with the "
          "official details; the blockchain record and the verification report are one click away, and a PDF "
          "can also be compared."),
    ("fig", "ui_verify_valid.png", "Verification result: Valid", 0.9),
    ("fig", "ui_verify_pdf_match.png", "PDF comparison: the uploaded file is the registered original", 0.9),
    ("fig", "ui_verify_tampered.png", "PDF comparison: Hash mismatch for a file with one changed bit", 0.9),
    ("fig", "ui_verify_revoked.png", "Verification result: Revoked", 0.9),
    ("fig", "ui_verify_notfound.png", "Verification result: Not found", 0.9),
]

CH10 = [
    ("chapter", "10", "CONCLUSION AND FUTURE SCOPE"),
    ("h2", "10.1 Conclusion"),
    ("p", "CertiChain shows that an institution can issue academic certificates that anyone can verify in a "
          "fraction of a second, without contacting the institution and without an account. Building on the "
          "hash-based method of the base paper, it records SHA-256 fingerprints in an Ethereum smart contract "
          "that the institution itself cannot rewrite, and surrounds it with a practical issuing workflow: OCR "
          "reads the certificate, an explainable AI check points out inconsistencies, and a second person "
          "approves. The evaluation detected all 90 modified certificates, verified all genuine ones, handled "
          "files up to 9 MB and batches of 50, sustained 163 verifications per second, and put no personal "
          "data on the chain. All 63 end-to-end tests and 11 contract tests pass."),
    ("h2", "10.2 Contributions of the Project"),
    ("bullets", [
        "A smart contract register with issuer control, revocation and correction (Superseded with a link to "
        "the new ID), holding only hashes, the issuer, times and status.",
        "Two hashes per certificate, one of the final PDF with its embedded QR code and one of the canonical "
        "details, which together detect changes to the file and to the institution’s own database.",
        "A three-role workflow with separation of duties, OCR extraction with confidence and correction, and "
        "an advisory, explainable AI risk check.",
        "Privacy by design: random certificate IDs, encrypted files and student-controlled share links.",
        "A reproducible evaluation and a test suite mapped to every testing requirement.",
    ]),
    ("h2", "10.3 Limitations"),
    ("bullets", [
        "**Byte-level hashing:** a genuine PDF that is re-saved, compressed or printed to PDF no longer "
        "matches; verifiers must then rely on the ID lookup.",
        "**Rule-based AI:** the risk check catches inconsistencies but cannot detect a skilful forgery whose "
        "details are all consistent, or manipulation of the image itself.",
        "**OCR accuracy:** depends on scan quality and layout; handwritten and non-English certificates are "
        "not supported, so faculty review remains essential.",
        "**Key management:** the institution’s blockchain key is held by the server; if it were stolen, an "
        "attacker could issue certificates until the key is removed from the issuer list.",
        "**Single institution and local network:** the evaluation used a local Hardhat node; a public "
        "deployment adds transaction fees and confirmation time.",
    ]),
    ("h2", "10.4 Future Enhancements"),
    ("bullets", [
        "Deploy on a low-cost layer-2 network such as Polygon, with the key in a hardware security module or "
        "a multi-signature wallet.",
        "Machine-learning fraud detection trained on genuine and forged samples, and image-forensics checks "
        "for edited scans, while keeping the human decision.",
        "Issue certificates also as W3C Verifiable Credentials [10] for digital wallets, and sign PDFs "
        "digitally so that their authenticity survives re-saving.",
        "A multi-institution registry with one issuer account per institution, and an IPFS [11] copy of "
        "public certificate data.",
        "Integration with DigiLocker, the National Academic Depository and the college ERP for automatic "
        "student data.",
        "A mobile application for students and verifiers, and OCR models for regional languages and "
        "handwriting.",
    ]),
]

CHAPTERS = CH1 + CH2 + CH3 + CH4 + CH5 + CH6 + CH7 + CH8 + CH9 + CH10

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
    "R. Smith, “An overview of the Tesseract OCR engine,” in *Proc. 9th Int. Conf. on Document Analysis and "
    "Recognition (ICDAR)*, IEEE, 2007, pp. 629–633.",
    "Mozilla, “PDF.js: A general-purpose, web standards-based platform for parsing and rendering PDFs.” "
    "[Online]. Available: https://mozilla.github.io/pdf.js/",
    "High-Level Expert Group on Artificial Intelligence, “Ethics guidelines for trustworthy AI,” European "
    "Commission, 2019.",
    "M. Dworkin, “Recommendation for block cipher modes of operation: Galois/Counter Mode (GCM) and GMAC,” "
    "NIST Special Publication 800-38D, 2007.",
    "ISO/IEC 18004:2015, “Information technology — Automatic identification and data capture techniques — "
    "QR Code bar code symbology specification.”",
    "Solidity Documentation, version 0.8.24. [Online]. Available: https://docs.soliditylang.org",
    "Hardhat Documentation. Nomic Foundation. [Online]. Available: https://hardhat.org/docs",
    "ethers.js v6 Documentation. [Online]. Available: https://docs.ethers.org/v6/",
    "OWASP Foundation, “Application Security Verification Standard 4.0.3,” 2021. [Online]. Available: "
    "https://owasp.org/www-project-application-security-verification-standard/",
]
