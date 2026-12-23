"""Builds docs/CertiChain_Project_Explanation.pdf: a plain-language explanation of the project
(what it does, how every step works, what is stored where, results, demo script, viva Q&A).
Reuses the figures in fig/ produced for the project report.  Run:  python build_explainer.py
"""
import re
from pathlib import Path

from PIL import Image as PILImage
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.fonts import addMapping
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (BaseDocTemplate, CondPageBreak, Frame, Image, KeepTogether, PageBreak,
                                PageTemplate, Paragraph, Spacer, Table, TableStyle)

HERE = Path(__file__).parent
FIG = HERE / "fig"
OUT = HERE.parent / "CertiChain_Project_Explanation.pdf"
FONTS = Path(r"C:\Windows\Fonts")

for name, file in [("Cal", "calibri.ttf"), ("Cal-B", "calibrib.ttf"), ("Cal-I", "calibrii.ttf"),
                   ("Cal-BI", "calibriz.ttf"), ("Mono", "consola.ttf")]:
    pdfmetrics.registerFont(TTFont(name, FONTS / file))
addMapping("Cal", 0, 0, "Cal"); addMapping("Cal", 1, 0, "Cal-B")
addMapping("Cal", 0, 1, "Cal-I"); addMapping("Cal", 1, 1, "Cal-BI")

NAVY, RED, INK, MUTED = "#1F3864", "#C00000", "#222222", "#5F6B7A"
PAGE_W, PAGE_H = A4
LM = RM = 2.2 * cm
TM, BM = 2.3 * cm, 2.2 * cm
TEXT_W = PAGE_W - LM - RM

S = {
    "body": ParagraphStyle("body", fontName="Cal", fontSize=11.5, leading=16.5, textColor=INK, spaceAfter=6),
    "h1": ParagraphStyle("h1", fontName="Cal-B", fontSize=20, leading=25, textColor=NAVY, spaceAfter=4),
    "h2": ParagraphStyle("h2", fontName="Cal-B", fontSize=14, leading=18, textColor=RED, spaceBefore=10, spaceAfter=4),
    "cap": ParagraphStyle("cap", fontName="Cal-I", fontSize=10, leading=13, textColor=MUTED, alignment=TA_CENTER,
                          spaceBefore=3, spaceAfter=10),
    "cell": ParagraphStyle("cell", fontName="Cal", fontSize=10.5, leading=13.5, textColor=INK),
    "cellh": ParagraphStyle("cellh", fontName="Cal-B", fontSize=10.5, leading=13.5, textColor=colors.white),
    "box": ParagraphStyle("box", fontName="Cal", fontSize=11, leading=15.5, textColor=INK),
    "q": ParagraphStyle("q", fontName="Cal-B", fontSize=11.5, leading=15.5, textColor=NAVY, spaceBefore=6, spaceAfter=2),
    "a": ParagraphStyle("a", fontName="Cal", fontSize=11, leading=15.5, textColor=INK, leftIndent=0.5 * cm,
                        spaceAfter=4),
    "toc": ParagraphStyle("toc", fontName="Cal", fontSize=12, leading=20, textColor=INK),
}


def md(text):
    text = text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    text = re.sub(r"`([^`]+)`", r'<font name="Mono" size="9.5">\1</font>', text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", text)
    return re.sub(r"\*([^*]+)\*", r"<i>\1</i>", text)


def P(text, style="body"):
    return Paragraph(md(text), S[style])


SECTIONS = []


def h1(title):
    SECTIONS.append(title)
    n = len(SECTIONS)
    bar = Table([[Paragraph(f"{n}", ParagraphStyle("n", fontName="Cal-B", fontSize=16, leading=20,
                                                   textColor=colors.white, alignment=TA_CENTER)),
                  Paragraph(md(title), S["h1"])]], colWidths=[1.1 * cm, TEXT_W - 1.1 * cm])
    bar.setStyle(TableStyle([("BACKGROUND", (0, 0), (0, 0), colors.HexColor(RED)),
                             ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                             ("LEFTPADDING", (1, 0), (1, 0), 10), ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                             ("LINEBELOW", (0, 0), (-1, 0), 1.2, colors.HexColor(NAVY))]))
    return [CondPageBreak(6 * cm), bar, Spacer(1, 10)]


def h2(text):
    return [CondPageBreak(3.5 * cm), P(text, "h2")]


def bullets(items, numbered=False):
    rows = []
    for i, it in enumerate(items, 1):
        mark = f"{i}." if numbered else "•"
        rows.append([Paragraph(mark, ParagraphStyle("m", fontName="Cal-B", fontSize=11.5, leading=16.5,
                                                    textColor=colors.HexColor(RED))), P(it)])
    t = Table(rows, colWidths=[0.7 * cm, TEXT_W - 0.7 * cm])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0),
                           ("RIGHTPADDING", (0, 0), (-1, -1), 0), ("TOPPADDING", (0, 0), (-1, -1), 0),
                           ("BOTTOMPADDING", (0, 0), (-1, -1), -2)]))
    return [t, Spacer(1, 6)]


def box(title, text, fill="#E3F0FA", border="#1B93CE"):
    body = [Paragraph(f'<font name="Cal-B" color="{border}">{md(title)}</font>', S["box"]), Spacer(1, 2)]
    for para in ([text] if isinstance(text, str) else text):
        body.append(P(para, "box"))
    t = Table([[body]], colWidths=[TEXT_W])
    t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), colors.HexColor(fill)),
                           ("BOX", (0, 0), (-1, -1), 0.8, colors.HexColor(border)),
                           ("LEFTPADDING", (0, 0), (-1, -1), 10), ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                           ("TOPPADDING", (0, 0), (-1, -1), 7), ("BOTTOMPADDING", (0, 0), (-1, -1), 8)]))
    return [KeepTogether([t]), Spacer(1, 9)]


def table(headers, rows, fracs, size=None):
    data = [[P(h, "cellh") for h in headers]] + [[P(v, "cell") for v in r] for r in rows]
    t = Table(data, colWidths=[TEXT_W * f for f in fracs], repeatRows=1)
    style = [("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#4472C4")),
             ("GRID", (0, 0), (-1, -1), 0.5, colors.white),
             ("VALIGN", (0, 0), (-1, -1), "TOP"),
             ("TOPPADDING", (0, 0), (-1, -1), 4), ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
             ("LEFTPADDING", (0, 0), (-1, -1), 6), ("RIGHTPADDING", (0, 0), (-1, -1), 6)]
    for i in range(1, len(data)):
        style.append(("BACKGROUND", (0, i), (-1, i), colors.HexColor("#D0D7EB" if i % 2 else "#E9EBF5")))
    t.setStyle(TableStyle(style))
    return [t, Spacer(1, 10)]


def fig(file, caption, frac=1.0, max_h=11.5):
    path = FIG / file
    w, h = PILImage.open(path).size
    width = TEXT_W * frac
    height = width * h / w
    if height > max_h * cm:
        width, height = width * max_h * cm / height, max_h * cm
    img = Image(str(path), width, height)
    frame = Table([[img]], colWidths=[width + 4])
    frame.setStyle(TableStyle([("BOX", (0, 0), (-1, -1), 0.6, colors.HexColor("#BFC5CD")),
                               ("LEFTPADDING", (0, 0), (-1, -1), 2), ("RIGHTPADDING", (0, 0), (-1, -1), 2),
                               ("TOPPADDING", (0, 0), (-1, -1), 2), ("BOTTOMPADDING", (0, 0), (-1, -1), 2)]))
    return [KeepTogether([frame, P(caption, "cap")])]


def step(num, title, what, how, shot=None, caption=None, max_h=9.5):
    head = Table([[Paragraph(f"STEP {num}", ParagraphStyle("s", fontName="Cal-B", fontSize=10.5, leading=13,
                                                           textColor=colors.white, alignment=TA_CENTER)),
                   Paragraph(md(title), ParagraphStyle("st", fontName="Cal-B", fontSize=13, leading=16,
                                                       textColor=colors.HexColor(NAVY)))]],
                 colWidths=[1.9 * cm, TEXT_W - 1.9 * cm])
    head.setStyle(TableStyle([("BACKGROUND", (0, 0), (0, 0), colors.HexColor(NAVY)),
                              ("BACKGROUND", (1, 0), (1, 0), colors.HexColor("#E3F0FA")),
                              ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                              ("LEFTPADDING", (1, 0), (1, 0), 9), ("TOPPADDING", (0, 0), (-1, -1), 5),
                              ("BOTTOMPADDING", (0, 0), (-1, -1), 6)]))
    out = [CondPageBreak(7 * cm), head, Spacer(1, 5),
           P(f"**What happens:** {what}"), P(f"**How it works inside:** {how}")]
    if shot:
        out += fig(shot, caption, max_h=max_h)
    return out + [Spacer(1, 4)]


# ------------------------------------------------------------------ content
TEAM = [("Voruganti Janitha Hiranmaye", "23BFA05454"), ("Thathappagari Hemanth", "23BFA05429"),
        ("Chatharasi T V B S Yogitha", "23BFA05399"), ("Thota Jahnavi", "23BFA05432")]


def cover():
    c = lambda t, size, font="Cal", color=INK, after=6: Paragraph(md(t), ParagraphStyle(
        "c", fontName=font, fontSize=size, leading=size * 1.3, alignment=TA_CENTER,
        textColor=colors.HexColor(color) if color.startswith("#") else color, spaceAfter=after))
    team = Table([[P(n, "cell"), P(r, "cell")] for n, r in TEAM], colWidths=[7.5 * cm, 3.5 * cm], hAlign="CENTER")
    team.setStyle(TableStyle([("LINEBELOW", (0, 0), (-1, -2), 0.4, colors.HexColor("#BFC5CD")),
                              ("TOPPADDING", (0, 0), (-1, -1), 4), ("BOTTOMPADDING", (0, 0), (-1, -1), 5)]))
    return [Spacer(1, 1.6 * cm),
            c("S V COLLEGE OF ENGINEERING (AUTONOMOUS), TIRUPATI", 13, "Cal-B", NAVY, 2),
            c("Department of Computer Science and Engineering", 11.5, color=MUTED, after=48),
            c("CertiChain", 40, "Cal-B", RED, 8),
            c("Blockchain-Based Academic Certificate Issuance and Verification with OCR and AI-Assisted Review",
              15, "Cal-B", NAVY, 18),
            c("PROJECT EXPLANATION", 13, "Cal-B", MUTED, 4),
            c("What the system does, how each part works, and how to present it", 11.5, "Cal-I", MUTED, 50),
            c("Team", 12, "Cal-B", NAVY, 6), team, Spacer(1, 22),
            c("Guide", 12, "Cal-B", NAVY, 4), c("Dr. Y. A. Siva Prasad, Professor", 12, after=0),
            PageBreak()]


def contents():
    out = [P("Contents", "h1"), Spacer(1, 6)]
    rows = [[Paragraph(f'<font name="Cal-B" color="{RED}">{i}</font>', S["toc"]), P(t, "toc")]
            for i, t in enumerate(TITLES, 1)]
    t = Table(rows, colWidths=[1 * cm, TEXT_W - 1 * cm])
    t.setStyle(TableStyle([("LINEBELOW", (0, 0), (-1, -1), 0.3, colors.HexColor("#D5DAE0")),
                           ("LEFTPADDING", (0, 0), (-1, -1), 2)]))
    return out + [t, PageBreak()]


TITLES = ["The project in one minute", "The problem we solve", "Our idea in simple words",
          "Who uses the system", "System architecture", "How a certificate travels: step by step",
          "Key concepts explained", "What is stored where", "Technologies and why we chose them",
          "Security features", "Results in numbers", "Existing system vs CertiChain",
          "Limitations and future work", "How to give the demo", "Viva questions and answers"]


def body():
    s = []
    # 1 -----------------------------------------------------------------
    s += h1(TITLES[0])
    s += [P("**CertiChain** is a web application that lets a college **issue** academic certificates digitally and "
            "lets anyone, for example an employer or another university, **verify** in a few seconds whether a "
            "certificate is genuine and unchanged.")]
    s += box("In one sentence",
             "Faculty upload a certificate, the system reads it (OCR) and checks it for mistakes (AI risk check), "
             "an admin approves it, and the system then stamps a QR code on it and records its digital fingerprint "
             "(SHA-256 hash) on a blockchain, so any later change to the file is detected at once.")
    s += bullets([
        "**Issue:** faculty upload, the system reads and checks, the admin approves, and the certificate is recorded on the blockchain.",
        "**Hold:** the student logs in, downloads the official PDF and shares it with a time-limited link.",
        "**Verify:** anyone scans the QR code, types the certificate ID or uploads the PDF and gets an answer: "
        "**Valid**, **Hash mismatch**, **Revoked**, **Superseded** or **Not found**.",
    ])
    # 2 -----------------------------------------------------------------
    s += h1(TITLES[1])
    s += [P("Today most colleges issue paper certificates or plain PDF files. This causes four problems:")]
    s += bullets([
        "**Fake certificates are easy to make.** A scanned PDF can be edited in minutes, and changing a grade "
        "or a name leaves no visible trace.",
        "**Verification is slow and manual.** An employer has to e-mail or phone the college and wait days or weeks "
        "for a reply.",
        "**Records can be changed quietly.** If everything lives in one central database, someone with access "
        "can alter a record and nobody outside can prove it.",
        "**Data entry mistakes.** Staff type details by hand, so wrong names, IDs or academic years "
        "(for example 2019–2018) slip through.",
    ])
    s += fig("fig_3_1_existing_process.png", "Figure 1. Existing manual verification process", 0.95, 8)
    # 3 -----------------------------------------------------------------
    s += h1(TITLES[2])
    s += [P("The key idea is a **digital fingerprint**. A SHA-256 hash turns any file into a 64-character code. "
            "If even one bit of the file changes, the code changes completely. We store this fingerprint on a "
            "**blockchain**, which is a shared ledger whose entries can be added but never edited or deleted.")]
    s += box("Analogy",
             ["Think of the blockchain as a public notice board that nobody can erase. When the college issues a "
              "certificate, it pins the certificate's fingerprint on the board. Later, a verifier takes the PDF "
              "they were given, computes its fingerprint again and compares it with the one on the board.",
              "**Same fingerprint, so the file is genuine. Different fingerprint, so the file was changed.**"],
             "#E4F3E8", "#138A3E")
    s += [P("Two helpers make issuing faster and safer before anything reaches the blockchain:")]
    s += bullets([
        "**OCR (Optical Character Recognition)** reads the uploaded certificate and fills in the form "
        "automatically, so staff do not type the details.",
        "**AI risk check** compares what was typed with what is printed on the document and with the college's "
        "rules, then warns the admin about anything suspicious. It only *advises*; a human always decides.",
    ])
    # 4 -----------------------------------------------------------------
    s += h1(TITLES[3])
    s += table(["Role", "What they can do"], [
        ["**Admin** (exam cell / controller)",
         "First-time setup of the system; activates faculty and student accounts; reviews each submitted "
         "certificate together with its AI risk report; approves or rejects; revokes or reissues certificates; "
         "sees the dashboard, verification logs, audit logs and CSV reports."],
        ["**Faculty**",
         "Uploads a certificate (PDF, PNG or JPG); reviews the OCR-filled form; runs the AI risk check; submits "
         "for approval; uploads many certificates at once with a CSV (bulk upload); tracks the status."],
        ["**Student**",
         "Registers with their student ID (an admin must activate the account); sees and downloads their issued "
         "certificates; creates share links that expire after 1 to 365 days; gets notifications."],
        ["**Verifier** (employer, anyone)",
         "Needs **no account**. Scans the QR code, enters the certificate ID or uploads the PDF, and gets "
         "the result with a downloadable verification report."],
    ], [0.27, 0.73])
    # 5 -----------------------------------------------------------------
    s += h1(TITLES[4])
    s += fig("fig_4_1_architecture.png", "Figure 2. CertiChain architecture", 1.0, 10.5)
    s += [P("The system has four layers. Each layer does one job:")]
    s += table(["Layer", "Technology", "Job"], [
        ["Presentation", "React + Vite (browser)", "Separate screens for admin, faculty, student and the public verify page."],
        ["Application", "Node.js + Express 5 (REST API)",
         "Login (JWT), role checks, OCR, AI risk check, PDF stamping, hashing, encryption, talking to the database and blockchain."],
        ["Data", "MySQL 8 + encrypted file storage",
         "Users, certificate details, statuses, logs. Certificate files are stored encrypted with AES-256-GCM."],
        ["Trust", "Ethereum smart contract (Hardhat local chain)",
         "`CertificateRegistry` stores the certificate ID, PDF hash, metadata hash and status. Nobody can edit them afterwards."],
    ], [0.17, 0.3, 0.53])
    s += box("Why both a database and a blockchain?",
             "The blockchain is the **trust anchor**: small, permanent and tamper-proof, but slow and public. The "
             "database is fast and private and holds the personal details. Only hashes, never names or IDs, go on "
             "the blockchain, so privacy is kept and anyone can still check integrity.", "#FFF2D6", "#B7791F")
    # 6 -----------------------------------------------------------------
    s += h1(TITLES[5])
    s += fig("fig_4_2_workflow.png", "Figure 3. End-to-end workflow", 1.0, 9)
    s += step(1, "Faculty uploads the certificate",
              "The faculty member logs in, chooses the student and uploads the certificate file (PDF, PNG or JPG, up "
              "to 10 MB).",
              "The backend checks the file type and size, then stores the file **encrypted** (AES-256-GCM) so that "
              "nobody can open it straight from the disk.")
    s += step(2, "OCR reads the details automatically",
              "The form is filled in by the system: student name, student ID, course, academic year, result and "
              "issue date.",
              "For a PDF with a text layer, **pdf.js** extracts the text directly (about 50 ms). For a scanned image "
              "or scanned PDF, **Tesseract.js** performs OCR (about 0.6 s). A rule-based **field parser** then "
              "finds each field with patterns such as “Year of Admission : 2021”. It even tolerates common OCR "
              "errors, such as a colon read as “1”.",
              "ui_faculty_ocr.png", "Figure 4. OCR fills the form from the uploaded certificate")
    s += step(3, "AI risk check warns about problems",
              "Before submitting, the faculty member sees a risk level, **Low**, **Medium** or **High**, with "
              "plain-language reasons.",
              "About 20 rules compare the typed details with the document and with the college's rules: name or ID "
              "differs from the document, duplicate certificate or file, academic year ends before it starts "
              "(2019–2018), year in the future, unusual course duration, institution name missing, wrong student-ID "
              "format, result out of range. Any high-severity reason means High risk, and a wrong academic year "
              "is blocked with a pop-up.",
              "ui_faculty_risk.png", "Figure 5. AI risk check result shown to faculty")
    s += step(4, "Admin reviews and approves",
              "The submission enters the admin's **approval queue**. The admin opens it, sees the original file "
              "next to the details and the risk report, and then approves or rejects it with a reason.",
              "Approval is a human decision. The AI check never approves or rejects by itself, it only helps "
              "the admin find problems faster. Every action is written to the audit log.",
              "ui_admin_review_risky.png", "Figure 6. Admin review screen with the risk report")
    s += step(5, "System issues the certificate on the blockchain",
              "After approval, the system creates the official certificate PDF and records it on the blockchain.",
              "(a) A unique ID such as `CERT-7K2M-9QXD-4HPT-B3VN` is generated (80 random bits). "
              "(b) A **QR code** linking to the verify page is stamped on the PDF with pdf-lib. "
              "(c) The **SHA-256 hash of the final PDF** (pdfHash) and the hash of the details (metadataHash) "
              "are computed. (d) The smart contract function `issueCertificate(certId, pdfHash, metadataHash)` "
              "is called and the transaction is mined. (e) The status becomes **Issued** and the student "
              "is notified.",
              "ui_final_certificate.png", "Figure 7. Final certificate with the QR code stamped on it", 11)
    s += step(6, "Student downloads and shares",
              "The student sees the certificate in their dashboard, downloads the official PDF and can create a "
              "share link that expires (1, 7, 30, 90, 180 or 365 days) and can be cancelled at any time.",
              "Share-link tokens are random. The database stores only their hash, so even a database leak does "
              "not reveal working links.",
              "ui_student.png", "Figure 8. Student dashboard")
    s += step(7, "Anyone verifies the certificate",
              "The verifier scans the QR code, types the certificate ID or uploads the PDF on the public verify page.",
              "The backend reads the record from the **blockchain** (not just the database). If a PDF was uploaded, "
              "it computes the PDF's SHA-256 and compares it with the pdfHash on chain. It also recomputes the "
              "metadataHash from the database row to prove the database was not edited. The answer comes back in "
              "about 40 ms.",
              "ui_verify_valid.png", "Figure 9. Result for a genuine certificate: Valid", 10)
    s += fig("ui_verify_tampered.png", "Figure 10. Result for an edited PDF: Hash mismatch", 1.0, 10)
    s += step(8, "Revoke or reissue when needed",
              "If a certificate was issued by mistake, the admin **revokes** it. If it must be corrected, the admin "
              "**reissues** it: a new certificate replaces the old one, which becomes **Superseded** and points "
              "to the new one.",
              "Both actions are blockchain transactions (`revokeCertificate`, `reissueCertificate`). The old record "
              "is never deleted; its status changes, so the full history stays visible.",
              "fig_4_3_lifecycle.png", "Figure 11. Certificate life cycle", 8)
    # 7 -----------------------------------------------------------------
    s += h1(TITLES[6])
    s += h2("7.1 SHA-256 hash: the digital fingerprint")
    s += [P("A hash function turns any input into a fixed 256-bit value (64 hex characters). It has three properties "
            "we rely on: the same file always gives the same hash; a tiny change gives a completely different hash; "
            "and it is practically impossible to make a different file with the same hash. Hashing a 9 MB file "
            "takes about 4 ms.")]
    s += fig("fig_4_5_hashing.png", "Figure 12. One changed character gives a completely different hash", 0.95, 8.5)
    s += h2("7.2 Why two hashes?")
    s += table(["Hash", "Made from", "Proves"], [
        ["**pdfHash**", "Every byte of the final PDF (including the QR code)",
         "The PDF in the verifier's hand is exactly the file the college issued."],
        ["**metadataHash**", "The certificate details in a fixed, sorted JSON format (name, ID, course, year, "
         "result, issue date, institution, certId, pdfHash)",
         "The details shown from the college database were not edited after issue."],
    ], [0.18, 0.42, 0.4])
    s += [P("Using a fixed key order and trimmed values (**canonical JSON**) means the same record always gives the "
            "same hash. This fixes the “inconsistent data format” problem reported in our base paper.")]
    s += h2("7.3 Blockchain and the smart contract")
    s += [P("A **smart contract** is a program stored on the blockchain. Ours is `CertificateRegistry` (Solidity). "
            "Only addresses the owner adds as **issuers** can write to it, but anyone can read from it.")]
    s += table(["Function", "Who", "What it does", "Gas"], [
        ["`issueCertificate`", "Issuer", "Stores certId, pdfHash, metadataHash, status Issued, timestamp", "125,260"],
        ["`revokeCertificate`", "Issuer", "Changes status to Revoked", "31,920"],
        ["`reissueCertificate`", "Issuer", "Marks the old certificate Superseded and issues the new one", "157,352"],
        ["`getCertificate` / `verify`", "Anyone", "Reads the record and compares a PDF hash", "free (read-only)"],
        ["`addIssuer` / `removeIssuer`", "Owner", "Controls who may issue", "–"],
    ], [0.3, 0.12, 0.43, 0.15])
    s += h2("7.4 The verification decision")
    s += fig("fig_4_6_verify_decision.png", "Figure 13. How the verify page decides the result", 0.9, 9.5)
    s += table(["Result", "Meaning"], [
        ["**Valid**", "The certificate exists on chain, is active and (if a PDF was uploaded) the file matches exactly."],
        ["**Hash mismatch**", "The certificate exists but the uploaded file differs from the issued one. It was edited, "
                              "re-saved or is a different file."],
        ["**Revoked**", "The college has cancelled this certificate."],
        ["**Superseded**", "The certificate was replaced by a corrected one; the page links to the new one."],
        ["**Not found**", "No certificate with this ID exists on the blockchain."],
    ], [0.22, 0.78])
    s += h2("7.5 OCR and the AI risk check")
    s += [P("OCR turns pixels into text. Text PDFs are read directly with pdf.js; images and scanned PDFs go "
            "through Tesseract.js. The **AI risk check** is a rule-based expert system: each rule adds a reason with "
            "a severity (low, medium or high). Any high reason makes the overall level **High**; any medium reason, "
            "or three or more low reasons, makes it **Medium**; otherwise it is **Low**. Because every reason is "
            "written in plain language, the admin knows exactly *why* a certificate was flagged, which an opaque "
            "machine-learning score could not explain.")]
    # 8 -----------------------------------------------------------------
    s += h1(TITLES[7])
    s += table(["Where", "What is stored", "Why"], [
        ["**Blockchain**", "certId, pdfHash, metadataHash, status, timestamps, issuer address",
         "Permanent and tamper-proof proof of issue. **No personal data**: in our test, 0 of 85 transactions "
         "contained a name or student ID."],
        ["**MySQL database**", "Users (bcrypt password hashes), certificate details, status, share links "
         "(hashed tokens), notifications, verification logs, audit logs",
         "Fast searching, dashboards and reports; private."],
        ["**Encrypted file storage**", "Uploaded and final certificate files, AES-256-GCM encrypted",
         "Files are useless without the key, even if the disk is copied."],
    ], [0.2, 0.42, 0.38])
    # 9 -----------------------------------------------------------------
    s += h1(TITLES[8])
    s += table(["Technology", "Used for", "Why"], [
        ["React + Vite", "Frontend", "Fast, component-based UI; quick development server."],
        ["Node.js 22 + Express 5", "Backend REST API", "One language (JavaScript) across the stack; large library ecosystem."],
        ["MySQL 8", "Database", "Reliable relational data with TLS connections."],
        ["Solidity + Hardhat", "Smart contract and local blockchain", "Standard Ethereum tooling; free local test network."],
        ["ethers.js", "Backend to blockchain", "Signs and sends transactions, reads contract data."],
        ["Tesseract.js + pdf.js", "OCR and PDF text extraction", "Run offline inside Node; no paid cloud OCR."],
        ["pdf-lib + qrcode", "Stamping the QR on the PDF", "Edits PDFs in pure JavaScript."],
        ["Node crypto", "SHA-256, AES-256-GCM", "Built-in, well-tested cryptography."],
        ["JWT + bcrypt", "Login and passwords", "Stateless sessions; slow salted password hashes."],
        ["helmet + rate limit", "API protection", "Secure headers; blocks brute-force and flooding."],
    ], [0.26, 0.3, 0.44])
    # 10 ----------------------------------------------------------------
    s += h1(TITLES[9])
    s += bullets([
        "**Tamper detection:** any change to the PDF changes its SHA-256 hash and is reported as Hash mismatch.",
        "**Database tamper detection:** the metadataHash on chain shows if someone edits a record in MySQL.",
        "**Role-based access:** every API route checks the JWT and the role (admin, faculty or student).",
        "**Account activation:** self-registered accounts stay *pending* until an admin activates them, so nobody can "
        "claim another student's ID.",
        "**Passwords** are stored as bcrypt hashes, never in plain text.",
        "**Files encrypted at rest** with AES-256-GCM, which also detects any change to the encrypted file.",
        "**Privacy on chain:** only hashes and IDs; no names, student IDs or marks.",
        "**Share links** are random, hashed in the database, expire and can be cancelled.",
        "**Audit log** of every important action (who, what, when).",
        "**API hardening:** helmet security headers, rate limits, 10 MB upload limit, input validation.",
    ])
    # 11 ----------------------------------------------------------------
    s += h1(TITLES[10])
    s += [P("All numbers were measured with `npm run evaluate` on a laptop (Intel i5-1335U, 16 GB RAM) with a local "
            "Hardhat blockchain.")]
    s += table(["Test", "Result"], [
        ["Genuine certificates verified as Valid", "**30 / 30** (20 PDF, 5 PNG, 5 JPG), by ID and by PDF upload"],
        ["Edited PDFs detected (9 kinds of change × 10)", "**90 / 90 (100 %)** reported as Hash mismatch"],
        ["Unchanged copies accepted", "10 / 10 Valid"],
        ["Verification time", "about **40 ms** per check"],
        ["Submit time (OCR + AI check)", "PDF about 51 ms; scanned PNG/JPG about 0.6 s"],
        ["Approve time (PDF + hash + blockchain)", "about 0.3 s"],
        ["Bulk upload", "50 / 50 certificates processed, about 107 ms each"],
        ["Load test (300 checks, 25 at a time)", "**163 requests per second**, 0 errors"],
        ["Large files", "Up to 9 MB issued and verified; 11 MB rejected (limit 10 MB)"],
        ["Privacy", "**0 of 85** blockchain transactions contained a name or student ID"],
        ["Automated tests", "72 / 72 backend tests and 11 / 11 smart-contract tests pass"],
    ], [0.45, 0.55])
    s += fig("fig_8_2_detection.png", "Figure 14. Detection of each kind of modification", 0.85, 8)
    # 12 ----------------------------------------------------------------
    s += h1(TITLES[11])
    s += table(["Feature", "Existing system", "CertiChain"], [
        ["Verification time", "Days to weeks (e-mail, phone)", "About 40 ms, any time"],
        ["Detecting an edited PDF", "Visual inspection only", "Exact, by SHA-256 hash"],
        ["Trust in records", "Central database, can be edited", "Blockchain record cannot be edited"],
        ["Data entry", "Manual typing", "OCR fills the form"],
        ["Error checking", "None or manual", "AI risk check with reasons"],
        ["Verifier needs an account", "Usually yes or a formal request", "No, scan the QR code"],
        ["Cancelling a certificate", "Hard to communicate", "Revoke or reissue, visible instantly"],
        ["Personal data exposure", "Copies sent by e-mail", "Nothing personal on chain; expiring share links"],
    ], [0.28, 0.34, 0.38])
    # 13 ----------------------------------------------------------------
    s += h1(TITLES[12])
    s += h2("Limitations")
    s += bullets([
        "Runs on a **local Hardhat blockchain**; a real deployment needs a public or consortium network (and gas fees).",
        "**Byte-level hashing** means even an innocent re-save gives Hash mismatch. The verify page explains this "
        "and still shows the official record by ID.",
        "OCR accuracy depends on scan quality; blurred scans need manual correction.",
        "The AI risk check is rule-based, so it only knows the patterns we wrote rules for.",
    ])
    s += h2("Future work")
    s += bullets([
        "Deploy on a public test network or a consortium chain shared by several universities.",
        "Store encrypted files on IPFS for decentralised storage.",
        "Add a machine-learning model to detect forged seals, signatures and layouts.",
        "DigiLocker / Academic Bank of Credits integration and a mobile app for verifiers.",
        "Digital signatures (PKI) on the PDF itself, in addition to the blockchain hash.",
    ])
    # 14 ----------------------------------------------------------------
    s += h1(TITLES[13])
    s += [P("A 5-minute demo order that shows every feature. Start the blockchain, backend and frontend first "
            "(see the README).")]
    s += bullets([
        "**Admin:** log in and show the dashboard. Activate a pending faculty or student account.",
        "**Faculty:** upload a certificate and show how OCR fills the form.",
        "**Faculty:** change the academic year to 2019–2018 to show the pop-up, then fix it. Run the AI check "
        "and point out the risk level and reasons. Submit.",
        "**Admin:** open the approval queue, show the risk report next to the original, and approve. "
        "Point out the new certificate ID.",
        "**Student:** log in, download the certificate (show the QR code) and create a share link.",
        "**Verifier:** scan the QR code with a phone (or enter the ID) and show **Valid**.",
        "**Tamper test:** edit one character of the PDF (or re-save it) and upload it on the verify page. "
        "The result is **Hash mismatch**.",
        "**Admin:** revoke the certificate and verify again. The result is **Revoked**.",
    ], numbered=True)
    s += box("Tip for the phone demo",
             "The phone must be on the same Wi-Fi as the laptop, and the QR link must use the laptop's IP address "
             "(not localhost). The README explains how to set this up.", "#FCE8E8", RED)
    # 15 ----------------------------------------------------------------
    s += h1(TITLES[14])
    qa = [
        ("What problem does your project solve?",
         "Fake and edited academic certificates, and slow manual verification. CertiChain lets anyone verify a "
         "certificate in milliseconds and detects any change to the file."),
        ("Why did you use blockchain instead of only a database?",
         "A database can be edited by whoever controls it, and nobody outside can prove it. A blockchain record "
         "cannot be changed after it is written, so it is a trust anchor that the college, students and employers "
         "can all rely on."),
        ("What exactly is stored on the blockchain?",
         "Only the certificate ID, the SHA-256 hash of the PDF, the hash of the metadata, the status and timestamps. "
         "No names, student IDs or marks."),
        ("What is a hash and why SHA-256?",
         "A hash is a fixed-length fingerprint of data. SHA-256 is a standard, collision-resistant function: a "
         "one-bit change gives a completely different result, and no practical way is known to make two files "
         "with the same hash."),
        ("Why two hashes?",
         "pdfHash proves the file is unchanged; metadataHash proves the details stored in our database were not edited "
         "after issue."),
        ("What is a smart contract? Which functions does yours have?",
         "A program stored on the blockchain. Ours, CertificateRegistry, has issueCertificate, revokeCertificate, "
         "reissueCertificate, getCertificate, verify, and addIssuer/removeIssuer. Only authorised issuers can write."),
        ("Which blockchain did you use? What is gas?",
         "An Ethereum-compatible local network from Hardhat. Gas is the cost of computation for a transaction: "
         "issuing uses about 125 thousand gas; reading and verifying are free."),
        ("Why is the QR code stamped before hashing?",
         "So the hash is of the exact file the student receives. If we hashed first and stamped later, the "
         "downloaded file would never match the hash."),
        ("How does OCR work in your project?",
         "Text PDFs are read directly with pdf.js. Images and scanned PDFs go through Tesseract.js. A rule-based "
         "parser then finds each field (name, ID, course, year, result) using patterns."),
        ("Is your AI check machine learning?",
         "No, it is a rule-based expert system of about 20 rules. We chose this because every warning comes with a "
         "clear reason, it needs no training data, and it never decides alone. The admin always decides."),
        ("What happens if someone edits a certificate PDF?",
         "Its SHA-256 changes, so verification by PDF upload shows Hash mismatch. In our tests 90 out of 90 edited "
         "files were detected."),
        ("What if a certificate was issued by mistake?",
         "The admin revokes it, or reissues a corrected one. The old one becomes Superseded and links to the new one. "
         "Both changes are recorded on the blockchain."),
        ("How do you protect students' privacy?",
         "No personal data on chain; files encrypted with AES-256-GCM; share links expire and are stored hashed; "
         "accounts must be activated by an admin; role-based access on every API route."),
        ("How are passwords and logins secured?",
         "Passwords are hashed with bcrypt. Login returns a JWT that expires, and every request checks the token and "
         "the user's role. Rate limits block brute-force attempts."),
        ("What is your base paper and how did you improve on it?",
         "“An Efficient Blockchain based approach to educational credential verification” (ICETEMS 2026, IEEE). We "
         "added OCR, the AI risk check, admin approval, canonical metadata hashing (fixing its inconsistent-format "
         "hash problem), revoke and reissue, encrypted storage, share links and a measured evaluation."),
        ("How fast is it and how did you test it?",
         "About 40 ms per verification and 163 verifications per second under load. We have 72 backend tests and 11 "
         "smart-contract tests, plus an evaluation script that measured all the results."),
        ("Can a re-saved but unchanged PDF be rejected?",
         "Yes. Re-saving changes the bytes, so the result is Hash mismatch. The page explains that a mismatch is not "
         "proof of fraud by itself and shows the official record by ID so the verifier can compare."),
        ("How would you deploy this for real?",
         "Deploy the contract to a public test network or a consortium chain of universities, host the backend and "
         "database on a server with HTTPS, and point the QR links to the public domain."),
    ]
    for q, a in qa:
        s += [KeepTogether([P(f"Q. {q}", "q"), P(a, "a")])]
    return s


# ------------------------------------------------------------------ document
class Doc(BaseDocTemplate):
    def __init__(self, path):
        super().__init__(str(path), pagesize=A4, leftMargin=LM, rightMargin=RM, topMargin=TM, bottomMargin=BM,
                         title="CertiChain – Project Explanation", author="CertiChain project team")
        frame = Frame(LM, BM, TEXT_W, PAGE_H - TM - BM, id="f", leftPadding=0, rightPadding=0,
                      topPadding=0, bottomPadding=0)
        self.addPageTemplates([PageTemplate("cover", [frame], onPage=self.cover_page),
                               PageTemplate("normal", [frame], onPage=self.page)])

    def cover_page(self, c, doc):
        c.saveState()
        c.setFillColor(colors.HexColor("#E84A42"))
        c.rect(0, 0, 0.6 * cm, PAGE_H, stroke=0, fill=1)
        c.rect(PAGE_W - 0.6 * cm, 0, 0.6 * cm, PAGE_H, stroke=0, fill=1)
        c.restoreState()

    def page(self, c, doc):
        c.saveState()
        c.setStrokeColor(colors.HexColor("#E84A42")); c.setLineWidth(1.2)
        c.line(LM, PAGE_H - 1.5 * cm, PAGE_W - RM, PAGE_H - 1.5 * cm)
        c.setFont("Cal-B", 9); c.setFillColor(colors.HexColor(NAVY))
        c.drawString(LM, PAGE_H - 1.3 * cm, "CertiChain – Project Explanation")
        c.setFont("Cal", 9); c.setFillColor(colors.HexColor(MUTED))
        c.drawRightString(PAGE_W - RM, PAGE_H - 1.3 * cm, "SVCE Tirupati · Dept. of CSE")
        c.drawCentredString(PAGE_W / 2, 1.2 * cm, f"Page {doc.page}")
        c.restoreState()


def main():
    from reportlab.platypus import NextPageTemplate
    story = cover()
    story.insert(0, NextPageTemplate("normal"))
    story += contents() + body()
    Doc(OUT).build(story)
    print("wrote", OUT)


if __name__ == "__main__":
    main()
