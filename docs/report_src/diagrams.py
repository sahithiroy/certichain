"""Draws every diagram and chart used in the CertiChain report into ./fig/*.png (matplotlib only).
Charts read their numbers from evaluation/results/results.json (run `npm run evaluate` in backend first).
Screenshots (ui_*.png) are captured from the running application by capture_ui.py."""
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, Ellipse, Rectangle

HERE = Path(__file__).parent
OUT = HERE / "fig"
OUT.mkdir(exist_ok=True)
RESULTS = json.loads((HERE.parent.parent / "evaluation" / "results" / "results.json").read_text(encoding="utf8"))

INK = "#1f2933"
EDGE = "#52606d"
ACCENT = "#2b6cb0"
ACCENT_FILL = "#e3eefb"
QUIET_FILL = "#f5f7fa"
GREEN = "#2f855a"
GREEN_FILL = "#e6f4ea"
RED = "#b91c1c"
RED_FILL = "#fdecea"
AMBER = "#c96a04"
AMBER_FILL = "#fff4e0"
PURPLE_FILL = "#efe9fb"
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 10})


def canvas(w, h):
    fig, ax = plt.subplots(figsize=(w, h))
    ax.set_xlim(0, w * 10)
    ax.set_ylim(0, h * 10)
    ax.axis("off")
    return fig, ax


def box(ax, x, y, w, h, text, fill=QUIET_FILL, edge=EDGE, bold=False, size=9.5, lw=1.2):
    ax.add_patch(FancyBboxPatch((x - w / 2, y - h / 2), w, h, boxstyle="round,pad=0.02,rounding_size=1.2",
                                fc=fill, ec=edge, lw=lw))
    ax.text(x, y, text, ha="center", va="center", fontsize=size, color=INK, fontweight="bold" if bold else "normal")


def arrow(ax, x1, y1, x2, y2, label=None, dashed=False, lx=0, ly=1.2, size=8.5, color=EDGE):
    ax.annotate("", xy=(x2, y2), xytext=(x1, y1),
                arrowprops=dict(arrowstyle="-|>", color=color, lw=1.1, linestyle="--" if dashed else "-",
                                shrinkA=0, shrinkB=0, mutation_scale=12))
    if label:
        ax.text((x1 + x2) / 2 + lx, (y1 + y2) / 2 + ly, label, ha="center", va="bottom", fontsize=size, color=EDGE)


def save(fig, name):
    fig.savefig(OUT / f"{name}.png", dpi=200, bbox_inches="tight", facecolor="white")
    plt.close(fig)


def diamond(ax, x, y, w, h, text, size=8.5):
    ax.add_patch(plt.Polygon([[x, y + h / 2], [x + w / 2, y], [x, y - h / 2], [x - w / 2, y]], fc="white", ec=EDGE, lw=1.2))
    ax.text(x, y, text, ha="center", va="center", fontsize=size, color=INK)


# ================================================================ Chapter 3
def existing_process():
    fig, ax = canvas(10, 3.2)
    items = [("Candidate submits\npaper / scanned copy", QUIET_FILL), ("Employer emails or\nwrites to the college", QUIET_FILL),
             ("Registrar checks\nits records by hand", QUIET_FILL), ("Reply after\ndays or weeks", AMBER_FILL),
             ("Decision based on\ntrust in the reply", QUIET_FILL)]
    xs = [9, 29, 50, 71, 91]
    for (t, f), x in zip(items, xs):
        box(ax, x, 18, 16, 11, t, fill=f, size=8.6)
    for a, b in zip(xs, xs[1:]):
        arrow(ax, a + 8, 18, b - 8, 18)
    ax.text(50, 4, "Every check needs the issuing institution, costs staff time and cannot detect a skilfully edited PDF.",
            ha="center", fontsize=9, color=EDGE, style="italic")
    save(fig, "fig_3_1_existing_process")


def base_paper():
    fig, ax = canvas(10, 3.6)
    box(ax, 10, 27, 15, 8, "Faculty\nuploads", fill="white", size=8.8)
    box(ax, 30, 27, 15, 8, "SHA-256 of\ncertificate", fill=ACCENT_FILL, edge=ACCENT, size=8.8)
    for i, t in enumerate(["Block 0\ngenesis", "Block 1\nhash · prev", "Block 2\nhash · prev"]):
        box(ax, 52 + i * 16, 27, 13, 9, t, fill=QUIET_FILL, size=8.2)
        if i:
            arrow(ax, 52 + (i - 1) * 16 + 6.7, 27, 52 + i * 16 - 6.7, 27)
    arrow(ax, 17.7, 27, 22.3, 27); arrow(ax, 37.7, 27, 45.2, 27)
    ax.add_patch(Rectangle((43, 19.5), 49, 15, fc="none", ec=RED, lw=1, linestyle="--"))
    ax.text(67.5, 36, "chain stored in ONE JSON file on ONE server", ha="center", fontsize=8.6, color=RED)
    box(ax, 30, 8, 22, 8, "Verifier re-uploads\nthe certificate", fill="white", size=8.6)
    box(ax, 67, 8, 30, 8, "Recompute SHA-256 and compare\nwith the stored hash", fill=GREEN_FILL, size=8.6)
    arrow(ax, 41.2, 8, 51.8, 8)
    save(fig, "fig_3_2_base_paper")


# ================================================================ Chapter 4
def proposed_architecture():
    fig, ax = canvas(10, 5.6)
    for i, t in enumerate(["Faculty", "Admin", "Student", "Employer (no login)"]):
        x = 14 + i * 24
        box(ax, x, 51, 19, 5.5, t, fill=PURPLE_FILL, size=9.2, bold=True)
        arrow(ax, x, 48.2, x, 44.8)
    box(ax, 50, 41.5, 92, 6, "React + Vite web application  ·  role-based pages  ·  public verification page",
        fill=ACCENT_FILL, edge=ACCENT, bold=True, size=9.4)
    arrow(ax, 50, 38.4, 50, 34.8, "HTTPS / JSON (JWT)", lx=9, ly=-1.6)
    box(ax, 50, 29, 92, 11, "Node.js + Express API\nauthentication · role checks · OCR (Tesseract.js, pdf.js) · rule-based AI risk check\n"
        "certificate ID · PDF + QR builder (pdf-lib) · SHA-256 · AES-256-GCM · bulk queue · reports", fill=QUIET_FILL, size=8.8)
    for x, t, f, e in [(18, "MySQL 8.4\nusers · certificates · OCR · risk\nshare links · history · audit", GREEN_FILL, GREEN),
                       (50, "Encrypted file store\nAES-256-GCM\nrandom file names", RED_FILL, RED),
                       (82, "Ethereum smart contract\nCertificateRegistry.sol\nID · PDF hash · metadata hash\nissuer · time · status", ACCENT_FILL, ACCENT)]:
        arrow(ax, x, 23.4, x, 18.6)
        box(ax, x, 11, 29, 14, t, fill=f, edge=e, size=8.6)
    ax.text(50, 1, "Only hashes, the issuer, times and status go on-chain; personal data and files stay off-chain.",
            ha="center", fontsize=8.8, color=EDGE, style="italic")
    save(fig, "fig_4_1_architecture")


def workflow():
    fig, ax = canvas(10, 4.6)
    steps = [("Upload\n(single / bulk)", ACCENT_FILL), ("OCR reads\n5 fields", ACCENT_FILL), ("Faculty checks\n& corrects", ACCENT_FILL),
             ("AI risk\ncheck", ACCENT_FILL), ("Admin approves\nor rejects", RED_FILL), ("Random ID\n+ QR code", GREEN_FILL),
             ("Final PDF\n→ SHA-256", GREEN_FILL), ("Encrypt, store,\nrecord on chain", GREEN_FILL), ("Student shares;\nanyone verifies", PURPLE_FILL)]
    pos = [(10 + i * 20, 34) for i in range(5)] + [(90 - i * 20, 14) for i in range(4)]
    for i, ((t, f), (x, y)) in enumerate(zip(steps, pos)):
        box(ax, x, y, 16, 10, t, fill=f, size=8.4)
        ax.text(x - 7.2, y + 3.6, str(i + 1), fontsize=8, fontweight="bold", color=EDGE)
    for i in range(4):
        arrow(ax, pos[i][0] + 8, 34, pos[i + 1][0] - 8, 34)
    arrow(ax, 90, 29, 90, 19)
    for i in range(5, 8):
        arrow(ax, pos[i][0] - 8, 14, pos[i + 1][0] + 8, 14)
    for i, (t, f) in enumerate([("Faculty", ACCENT_FILL), ("Admin", RED_FILL), ("Automatic", GREEN_FILL), ("Student / employer", PURPLE_FILL)]):
        ax.add_patch(Rectangle((4 + i * 22, 1.5), 3, 3, fc=f, ec=EDGE, lw=0.8))
        ax.text(8.5 + i * 22, 3, t, va="center", fontsize=8.6, color=INK)
    save(fig, "fig_4_2_workflow")


def lifecycle():
    fig, ax = canvas(10, 3.8)
    S = {"draft": (9, 26), "pending": (31, 26), "issued": (60, 26), "rejected": (31, 7), "revoked": (88, 34), "superseded": (88, 14)}
    labels = {"draft": "Draft", "pending": "Pending\napproval", "issued": "Issued\n(Active)", "rejected": "Rejected",
              "revoked": "Revoked", "superseded": "Superseded"}
    fills = {"draft": QUIET_FILL, "pending": AMBER_FILL, "issued": GREEN_FILL, "rejected": RED_FILL, "revoked": RED_FILL, "superseded": PURPLE_FILL}
    for k, (x, y) in S.items():
        box(ax, x, y, 15, 8, labels[k], fill=fills[k], size=8.8, bold=True)
    arrow(ax, 16.5, 26, 23.5, 26, "submit", ly=0.8)
    arrow(ax, 38.5, 26, 52.5, 26)
    ax.text(45.5, 30.8, "approve\n(other admin)", ha="center", fontsize=8.5, color=EDGE)
    arrow(ax, 31, 22, 31, 11, "reject + reason", lx=8, ly=-1)
    arrow(ax, 67.5, 28, 80.5, 33)
    ax.text(70, 33.5, "revoke +\nreason", ha="center", fontsize=8.5, color=EDGE)
    arrow(ax, 67.5, 24, 80.5, 15)
    ax.text(70, 14.5, "correction\napproved", ha="center", fontsize=8.5, color=EDGE)
    ax.text(88, 6.5, "new certificate,\nnew ID → Issued", ha="center", fontsize=8.2, color=EDGE)
    save(fig, "fig_4_3_lifecycle")


def ocr_pipeline():
    fig, ax = canvas(10, 3.6)
    box(ax, 8, 18, 13, 9, "Uploaded\nfile", fill="white", size=8.8)
    diamond(ax, 25, 18, 14, 11, "PDF with\ntext layer?", size=8)
    box(ax, 46, 28, 20, 8, "pdf.js reads text\n(confidence 99)", fill=GREEN_FILL, size=8.4)
    box(ax, 46, 8, 20, 8, "render page 1 →\nTesseract OCR", fill=ACCENT_FILL, size=8.4)
    box(ax, 70, 18, 18, 10, "Field finder\nlabels · wording ·\npatterns", fill=QUIET_FILL, size=8.4)
    box(ax, 91, 18, 15, 12, "5 fields\n+ confidence\n(High / Check /\nLow)", fill=AMBER_FILL, size=8.2)
    arrow(ax, 14.5, 18, 18, 18)
    arrow(ax, 30, 21, 36, 27, "yes", lx=-2.5, ly=0)
    arrow(ax, 30, 15, 36, 9, "no / scan", lx=-3, ly=-3)
    arrow(ax, 56, 28, 63, 21); arrow(ax, 56, 8, 63, 15); arrow(ax, 79, 18, 83.5, 18)
    save(fig, "fig_4_4_ocr")


def hashing():
    fig, ax = canvas(10, 3.6)
    box(ax, 12, 26, 18, 9, "final.pdf\n“CGPA 8.9”", fill="white")
    box(ax, 12, 9, 18, 9, "edited.pdf\n“CGPA 9.9”", fill=RED_FILL)
    for y in (26, 9):
        box(ax, 36, y, 14, 7, "SHA-256", fill=ACCENT_FILL, edge=ACCENT, bold=True)
        arrow(ax, 21, y, 29, y); arrow(ax, 43, y, 50, y)
    ax.text(51, 26, "bf27dce275ecc752…8933703c", va="center", fontsize=9.5, family="monospace", color=INK)
    ax.text(51, 9, "053d01c0ac080da1…b0f57d60", va="center", fontsize=9.5, family="monospace", color=RED)
    ax.text(51, 20.5, "recorded on-chain at issue time", fontsize=8.5, color=EDGE)
    ax.text(51, 3.5, "completely different → HASH MISMATCH", fontsize=8.5, color=RED)
    ax.text(50, 34, "One changed character gives an unrelated 256-bit fingerprint (avalanche effect)", ha="center", fontsize=9.5, color=INK)
    save(fig, "fig_4_5_hashing")


def verify_decision():
    fig, ax = canvas(10, 4.8)
    box(ax, 8, 23, 13, 8, "Certificate ID\n(+ optional PDF)", fill="white", size=8.2)
    diamond(ax, 26, 23, 14, 10, "on chain?", size=8.2)
    diamond(ax, 44, 23, 14, 10, "revoked?", size=8.2)
    diamond(ax, 62, 23, 14, 10, "superseded?", size=8.2)
    diamond(ax, 80, 23, 14, 10, "PDF given\n& hash differs?", size=7.6)
    box(ax, 26, 6, 13, 6, "NOT FOUND", fill=QUIET_FILL, bold=True, size=8.6)
    box(ax, 44, 6, 13, 6, "REVOKED", fill=RED_FILL, bold=True, size=8.6)
    box(ax, 62, 6, 13, 6, "SUPERSEDED", fill=PURPLE_FILL, bold=True, size=8.2)
    box(ax, 80, 6, 15, 6, "HASH MISMATCH", fill=AMBER_FILL, bold=True, size=8.2)
    box(ax, 80, 41, 13, 6, "VALID", fill=GREEN_FILL, bold=True, size=8.8)
    arrow(ax, 14.5, 23, 19, 23)
    arrow(ax, 33, 23, 37, 23, "yes", ly=0.5); arrow(ax, 51, 23, 55, 23, "no", ly=0.5); arrow(ax, 69, 23, 73, 23, "no", ly=0.5)
    arrow(ax, 26, 18, 26, 9, "no", lx=2.5, ly=-1); arrow(ax, 44, 18, 44, 9, "yes", lx=3, ly=-1)
    arrow(ax, 62, 18, 62, 9, "yes", lx=3, ly=-1); arrow(ax, 80, 18, 80, 9, "yes", lx=3, ly=-1)
    arrow(ax, 80, 28, 80, 38, "no", lx=2.5, ly=-1)
    ax.text(50, 0.2, "The official record is also checked against its on-chain metadata hash.", ha="center", fontsize=8.4, color=EDGE, style="italic")
    save(fig, "fig_4_6_verify_decision")


# ================================================================ Chapter 5
def system_architecture():
    fig, ax = canvas(10, 6.6)
    layers = [
        ("USERS", ["Admin", "Faculty", "Student", "Employer / anyone"]),
        ("PRESENTATION  (frontend/src/pages)", ["Setup · Login", "Faculty upload", "Admin pages", "Student", "Verify · Share"]),
        ("API ROUTES  (backend/src/routes)", ["/auth", "/faculty", "/admin", "/student", "/verify · /share"]),
        ("SERVICES  (backend/src/services)", ["ocr · fieldParser", "risk", "certificates · pdf", "storage · hashing", "chain · verification"]),
        ("DATA", ["MySQL 8.4", "Encrypted files (AES-256-GCM)", "Ethereum: CertificateRegistry"]),
    ]
    y = 59
    for i, (name, items) in enumerate(layers):
        ax.text(2, y + 4.2, name, fontsize=8.5, fontweight="bold", color=EDGE)
        n = len(items); w = (96 - 2 * (n - 1)) / n
        for j, t in enumerate(items):
            fill = GREEN_FILL if i == 4 else (ACCENT_FILL if i == 1 else (PURPLE_FILL if i == 0 else QUIET_FILL))
            box(ax, 2 + w / 2 + j * (w + 2), y, w, 6, t, fill=fill, size=8.4)
        if i < 4:
            arrow(ax, 50, y - 3.2, 50, y - 6.8)
        y -= 13
    save(fig, "fig_5_1_system_architecture")


def proc(ax, x, y, t, w=17, h=11):
    ax.add_patch(Ellipse((x, y), w, h, fc=ACCENT_FILL, ec=ACCENT, lw=1.2))
    ax.text(x, y, t, ha="center", va="center", fontsize=8.3)


def store(ax, x, y, t, w=20):
    ax.plot([x - w / 2, x + w / 2], [y + 3, y + 3], color=EDGE, lw=1.2)
    ax.plot([x - w / 2, x + w / 2], [y - 3, y - 3], color=EDGE, lw=1.2)
    ax.plot([x - w / 2, x - w / 2], [y - 3, y + 3], color=EDGE, lw=1.2)
    ax.text(x, y, t, ha="center", va="center", fontsize=8.1)


def dfd0():
    fig, ax = canvas(10, 5.4)
    cx, cy = 50, 27
    ax.add_patch(Ellipse((cx, cy), 32, 18, fc=ACCENT_FILL, ec=ACCENT, lw=1.4))
    ax.text(cx, cy, "0\nCertiChain\ncertificate issue and\nverification system", ha="center", va="center", fontsize=9.2)
    box(ax, 50, 50, 18, 6, "Faculty", fill="white", lw=1.4)
    box(ax, 50, 4, 18, 6, "Student", fill="white", lw=1.4)
    box(ax, 9, 27, 16, 7, "Admin", fill="white", lw=1.4)
    box(ax, 91, 27, 16, 7, "Employer /\nverifier", fill="white", lw=1.4)
    T = dict(fontsize=8.3, color=EDGE)
    arrow(ax, 46, 47, 46, 35.7); ax.text(44.5, 41.5, "certificate file,\ncorrected details", ha="right", va="center", **T)
    arrow(ax, 54, 35.7, 54, 47); ax.text(55.5, 41.5, "OCR fields, AI risk,\nsubmission status", ha="left", va="center", **T)
    arrow(ax, 46, 18.3, 46, 7); ax.text(44.5, 12.5, "certificate PDF with QR,\nnotifications", ha="right", va="center", **T)
    arrow(ax, 54, 7, 54, 18.3); ax.text(55.5, 12.5, "share-link settings", ha="left", va="center", **T)
    arrow(ax, 17, 29, 34.2, 29); ax.text(25.5, 30, "decision / reason", ha="center", va="bottom", **T)
    arrow(ax, 34.2, 25, 17, 25); ax.text(25.5, 24, "pending list, risk,\nfiles, reports", ha="center", va="top", **T)
    arrow(ax, 83, 29, 65.8, 29); ax.text(74.5, 30, "ID / QR / link / PDF", ha="center", va="bottom", **T)
    arrow(ax, 65.8, 25, 83, 25); ax.text(74.5, 24, "result + report", ha="center", va="top", **T)
    save(fig, "fig_5_2_dfd0")


def dfd1():
    fig, ax = canvas(10, 5.8)
    T = dict(fontsize=8, color=EDGE)
    box(ax, 7, 50, 12, 6, "Faculty", fill="white")
    box(ax, 7, 29, 12, 6, "Admin", fill="white")
    box(ax, 7, 7, 12, 6, "Verifier", fill="white")
    box(ax, 93, 7, 12, 6, "Student", fill="white")
    proc(ax, 30, 50, "1.0\nUpload &\nOCR")
    proc(ax, 54, 50, "2.0\nAI risk\ncheck")
    proc(ax, 78, 50, "3.0\nSubmit for\napproval")
    proc(ax, 30, 29, "4.0\nApprove /\nreject")
    proc(ax, 58, 29, "5.0\nIssue: ID, QR,\nPDF, hash")
    proc(ax, 30, 7, "6.0\nVerify")
    proc(ax, 72, 7, "7.0\nShare &\nnotify")
    store(ax, 78, 38.5, "D1  MySQL tables", w=20)
    store(ax, 87, 23, "D2  encrypted files", w=19)
    store(ax, 54, 17.5, "D3  smart contract", w=21)
    arrow(ax, 13, 50, 21.5, 50); ax.text(17.2, 51.2, "file", ha="center", **T)
    arrow(ax, 38.5, 50, 45.5, 50); ax.text(42, 51.2, "fields", ha="center", **T)
    arrow(ax, 62.5, 50, 69.5, 50); ax.text(66, 51.2, "risk", ha="center", **T)
    arrow(ax, 78, 44.5, 78, 41.7)
    arrow(ax, 13, 29, 21.5, 29); ax.text(17.2, 30.2, "decision", ha="center", **T)
    arrow(ax, 68, 38.5, 38, 31.5); ax.text(55, 36.6, "pending submission", ha="center", **T)
    arrow(ax, 38.5, 29, 49.5, 29); ax.text(44, 30.2, "approved", ha="center", **T)
    arrow(ax, 66.5, 27.5, 77.5, 24); ax.text(73, 27.3, "PDF", ha="center", **T)
    arrow(ax, 58, 23.5, 58, 20.7); ax.text(60.5, 21.2, "hash", ha="left", **T)
    arrow(ax, 13, 7, 21.5, 7); ax.text(17.2, 8.2, "ID / PDF", ha="center", **T)
    arrow(ax, 44, 15.5, 37.5, 11.5); ax.text(40, 15, "record", ha="right", **T)
    arrow(ax, 87, 7, 80.5, 7); ax.text(83.8, 8.2, "settings", ha="center", **T)
    arrow(ax, 87, 19.8, 78, 11.5); ax.text(86, 14.5, "PDF", ha="left", **T)
    save(fig, "fig_5_3_dfd1")


def actor(ax, x, y, name):
    ax.add_patch(Ellipse((x, y + 6), 3, 3, fc="white", ec=INK, lw=1.2))
    ax.plot([x, x], [y + 4.5, y - 1], color=INK, lw=1.2)
    ax.plot([x - 3, x + 3], [y + 2.5, y + 2.5], color=INK, lw=1.2)
    ax.plot([x, x - 2.5], [y - 1, y - 5], color=INK, lw=1.2)
    ax.plot([x, x + 2.5], [y - 1, y - 5], color=INK, lw=1.2)
    ax.text(x, y - 7, name, ha="center", va="top", fontsize=9)


def use_case():
    fig, ax = canvas(10, 7.4)
    ax.add_patch(Rectangle((22, 2), 56, 70, fc="none", ec=EDGE, lw=1))
    ax.text(50, 69, "CertiChain", ha="center", fontsize=10, fontweight="bold")
    cases = ["Upload certificate (single / bulk)", "Correct OCR details, run AI check", "Approve / reject submission",
             "Revoke / correct certificate", "Manage users, dashboard, reports", "Download certificate PDF",
             "Create / cancel share link", "Verify (QR, link, ID, PDF)", "Download verification report"]
    ys = [63, 56, 49, 42, 35, 28, 21, 14, 7]
    for t, y in zip(cases, ys):
        ax.add_patch(Ellipse((50, y), 40, 5.6, fc=QUIET_FILL, ec=EDGE, lw=1))
        ax.text(50, y, t, ha="center", va="center", fontsize=8.4)
    actor(ax, 9, 58, "Faculty")
    actor(ax, 9, 36, "Admin")
    actor(ax, 91, 46, "Student")
    actor(ax, 91, 14, "Employer /\nanyone")
    for y in (63, 56):
        ax.plot([12, 30], [59, y], color=EDGE, lw=0.8)
    for y in (49, 42, 35):
        ax.plot([12, 30], [37, y], color=EDGE, lw=0.8)
    for y in (28, 21, 14):
        ax.plot([88, 70], [47, y], color=EDGE, lw=0.8)
    for y in (14, 7):
        ax.plot([88, 70], [15, y], color=EDGE, lw=0.8)
    save(fig, "fig_5_4_use_case")


def activity():
    fig, ax = canvas(7, 9.4)
    cx = 30
    ax.add_patch(Ellipse((cx, 90), 3, 3, fc=INK, ec=INK))
    steps = [("Faculty uploads certificate", QUIET_FILL), ("OCR fills the 5 fields with confidence", QUIET_FILL),
             ("Faculty corrects fields, runs AI check", QUIET_FILL)]
    ys = [83, 75, 67]
    for (t, f), y in zip(steps, ys):
        box(ax, cx, y, 40, 5.5, t, fill=f)
    diamond(ax, cx, 57, 22, 9, "fields valid?\n(e.g. year order)", size=8)
    box(ax, 57, 57, 14, 6, "popup: correct\nthe field", fill=AMBER_FILL, size=8)
    box(ax, cx, 48, 40, 5.5, "Submit for approval (Pending)")
    diamond(ax, cx, 38, 22, 9, "Admin (not the\nsubmitter) approves?", size=7.6)
    box(ax, 57, 38, 14, 6, "Rejected\nwith reason", fill=RED_FILL, size=8)
    box(ax, cx, 29, 40, 5.5, "Random ID → QR → final PDF → SHA-256", fill=GREEN_FILL)
    box(ax, cx, 21, 40, 5.5, "Encrypt & store; record hash on chain", fill=GREEN_FILL)
    box(ax, cx, 13, 40, 5.5, "Notify student; status Issued", fill=GREEN_FILL)
    ax.add_patch(Ellipse((cx, 5), 3.4, 3.4, fc="white", ec=INK, lw=1.5)); ax.add_patch(Ellipse((cx, 5), 2, 2, fc=INK, ec=INK))
    arrow(ax, cx, 88.5, cx, 85.8)
    for a, b in ((80.2, 77.8), (72.2, 69.8), (64.2, 61.5), (52.5, 50.8), (45.2, 42.5), (33.5, 31.8), (26.2, 23.8), (18.2, 15.8), (10.2, 6.7)):
        arrow(ax, cx, a, cx, b)
    arrow(ax, cx + 11, 57, 50, 57, "no", ly=0.5)
    arrow(ax, 57, 60, 57, 67, None); arrow(ax, 57, 67, 50.2, 67)
    arrow(ax, cx + 11, 38, 50, 38, "no", ly=0.5)
    ax.text(cx + 2, 51.3, "yes", fontsize=8.2, color=EDGE); ax.text(cx + 2, 32.3, "yes", fontsize=8.2, color=EDGE)
    save(fig, "fig_5_5_activity")


def sequence(name, lanes, msgs, h=5.6):
    fig, ax = canvas(10, h)
    top = h * 10 - 4
    for x, t in lanes:
        box(ax, x, top, 15, 6, t, fill=QUIET_FILL, size=8.4)
        ax.plot([x, x], [top - 3, 2], color=EDGE, lw=0.8, linestyle=(0, (4, 3)))
    y = top - 8
    for a, b, t in msgs:
        if a == b:
            ax.plot([a, a + 5, a + 5, a + 0.5], [y + 1.6, y + 1.6, y - 1, y - 1], color=EDGE, lw=1)
            ax.text(a + 6, y + 0.3, t, fontsize=7.9, color=INK, va="center")
        else:
            arrow(ax, a, y, b, y, dashed=b < a)
            ax.text((a + b) / 2, y + 0.7, t, ha="center", fontsize=7.9, color=INK)
        y -= 4.6
    save(fig, name)


def er_diagram():
    fig, ax = canvas(10, 6.4)

    def entity(x, y, w, title, fields, fill=ACCENT_FILL):
        h = 4 + 2.7 * len(fields)
        ax.add_patch(Rectangle((x, y - h), w, h, fc="white", ec=EDGE, lw=1.1))
        ax.add_patch(Rectangle((x, y - 4), w, 4, fc=fill, ec=EDGE, lw=1.1))
        ax.text(x + w / 2, y - 2, title, ha="center", va="center", fontsize=8.6, fontweight="bold")
        for i, f in enumerate(fields):
            ax.text(x + 1, y - 5.6 - i * 2.7, f, va="center", fontsize=7, family="monospace", color=INK)
        return (x, y, w, h)

    users = entity(1, 62, 22, "users", ["PK id", "name, email", "password_hash", "role, status", "student_id"])
    students = entity(1, 38, 22, "students", ["PK id", "student_id (unique)", "name, email"])
    certs = entity(27, 62, 26, "certificates", ["PK id", "cert_id (unique)", "FK student_ref", "student_id, name, course",
                                                "academic_year, result", "status", "FK submitted_by, decided_by",
                                                "pdf_hash, metadata_hash", "chain_tx_hash", "FK replaces_id, replaced_by_id",
                                                "FK batch_id"], GREEN_FILL)
    entity(57, 62, 20, "certificate_files", ["PK id", "FK certificate_id", "kind (source/final)", "storage_key", "sha256, encryption"])
    entity(79, 62, 20, "ocr_results", ["PK id", "FK certificate_id", "extracted_fields", "corrected_fields", "engine, confidence"])
    entity(57, 41, 20, "risk_assessments", ["PK id", "FK certificate_id", "risk_level", "reasons (JSON)"])
    entity(79, 41, 20, "approval_history", ["PK id", "FK certificate_id", "action, reason", "FK actor_id"])
    entity(27, 26, 20, "share_links", ["PK id", "token_hash", "FK certificate_id", "visible_fields", "expires_at, views"])
    entity(49, 22, 22, "verification_logs", ["PK id", "cert_id", "FK certificate_id", "method, result"])
    entity(73, 22, 13, "batches", ["PK id", "FK faculty_id", "totals, status"])
    entity(88, 22, 11.5, "batch_items", ["PK id", "FK batch_id", "status, error"])
    entity(1, 22, 22, "audit_logs / notifications", ["PK id", "FK user_id / student_id", "action / type", "details / message"], QUIET_FILL)
    arrow(ax, 23, 50, 27, 50); arrow(ax, 23, 33, 27, 33)
    arrow(ax, 53, 55, 57, 55); arrow(ax, 53, 37.5, 57, 37.5)
    arrow(ax, 37, 28.3, 37, 26.1); arrow(ax, 50, 28.3, 56, 22.1)
    ax.text(50, 0.5, "Every table with FK certificate_id refers to certificates (one-to-many); arrows show the main links.", ha="center", fontsize=8.2, color=EDGE, style="italic")
    save(fig, "fig_5_6_er")


def contract_model():
    fig, ax = canvas(10, 4.2)

    def entity(x, y, w, title, fields, fill):
        h = 4.2 + 3 * len(fields)
        ax.add_patch(Rectangle((x, y - h), w, h, fc="white", ec=EDGE, lw=1.2))
        ax.add_patch(Rectangle((x, y - 4.2), w, 4.2, fc=fill, ec=EDGE, lw=1.2))
        ax.text(x + w / 2, y - 2.1, title, ha="center", va="center", fontsize=9, fontweight="bold")
        for i, f in enumerate(fields):
            ax.text(x + 1.2, y - 6.1 - i * 3, f, va="center", fontsize=7.8, family="monospace", color=INK)

    entity(2, 40, 32, "struct Certificate", ["pdfHash          bytes32", "metadataHash     bytes32", "issuer           address",
           "issuedAt         uint64", "statusChangedAt  uint64", "status           Status", "replacedBy       string"], ACCENT_FILL)
    entity(37, 40, 31, "State", ["owner            address", "institutionName  string", "isIssuer   address → bool",
           "certs      certId → Certificate", "totalIssued      uint256"], GREEN_FILL)
    entity(71, 40, 27, "enum Status / events", ["None · Active", "Revoked · Superseded", "IssuerAdded / Removed",
           "CertificateIssued", "CertificateRevoked", "CertificateSuperseded"], AMBER_FILL)
    ax.text(50, 1, "No student name, ID, marks or file is stored on-chain.", ha="center", fontsize=8.8, color=EDGE, style="italic")
    save(fig, "fig_5_7_contract")


# ================================================================ Chapter 8 charts
def style(ax):
    ax.spines[["top", "right"]].set_visible(False)
    ax.tick_params(colors=EDGE)
    ax.grid(axis="y", color="#e5e7eb", lw=0.8)
    ax.set_axisbelow(True)


def chart_stages():
    g = RESULTS["genuine"]["byKind"]
    kinds = ["pdf", "png", "jpg"]
    stages = [("submitMs", "Submit (OCR + AI)", ACCENT), ("approveMs", "Approve (PDF, hash, chain)", GREEN),
              ("byIdMs", "Verify by ID", AMBER), ("byPdfMs", "Verify by PDF", "#7c3aed")]
    fig, ax = plt.subplots(figsize=(7.5, 3.3))
    w = 0.2
    for i, (k, label, c) in enumerate(stages):
        vals = [g[kind][k]["p50"] for kind in kinds]
        bars = ax.bar([j + (i - 1.5) * w for j in range(3)], vals, w, label=label, color=c)
        for b, v in zip(bars, vals):
            ax.text(b.get_x() + b.get_width() / 2, v + 12, f"{v:.0f}", ha="center", fontsize=7.5, color=INK)
    ax.set_xticks(range(3), [f"{k.upper()} (n = {g[k]['n']})" for k in kinds])
    ax.set_ylabel("Median time (ms)"); ax.set_ylim(0, ax.get_ylim()[1] * 1.3)
    ax.legend(fontsize=8, frameon=False, ncol=2, loc="upper left"); style(ax)
    fig.tight_layout(); save(fig, "fig_8_1_stage_times")


def chart_detection():
    rows = RESULTS["modified"]
    fig, ax = plt.subplots(figsize=(7.5, 3.6))
    labels = [r["modification"] for r in rows]
    vals = [100 * r["correct"] / r["n"] for r in rows]
    colors = [GREEN if r["expected"] == "valid" else RED for r in rows]
    bars = ax.barh(labels, vals, color=colors, height=0.6)
    for b, r in zip(bars, rows):
        ax.text(b.get_width() - 1.5, b.get_y() + b.get_height() / 2, f"{r['correct']}/{r['n']}", ha="right", va="center",
                color="white", fontsize=8, fontweight="bold")
    ax.set_xlim(0, 100); ax.invert_yaxis(); ax.set_xlabel("Correct result (%)"); ax.tick_params(axis="y", labelsize=8)
    ax.spines[["top", "right"]].set_visible(False)
    fig.tight_layout(); save(fig, "fig_8_2_detection")


def chart_large():
    rows = RESULTS["large"]["rows"]
    mb = [r["finalMb"] for r in rows]
    fig, ax = plt.subplots(figsize=(7, 3))
    for k, label, c in [("approveMs", "Approve (PDF + hash + chain)", GREEN), ("verifyPdfMs", "Verify by PDF upload", AMBER),
                        ("sha256Ms", "SHA-256 only", ACCENT)]:
        v = [r[k] for r in rows]
        ax.plot(mb, v, marker="o", lw=2, color=c, label=label)
        for x, y in zip(mb, v):
            ax.annotate(f"{y:.0f}" if y >= 10 else f"{y:.1f}", (x, y), textcoords="offset points", xytext=(0, 6), ha="center", fontsize=7.5)
    ax.set_xlabel("Final PDF size (MB)"); ax.set_ylabel("Time (ms)"); ax.legend(fontsize=8, frameon=False); style(ax)
    fig.tight_layout(); save(fig, "fig_8_3_large")


def chart_gas():
    gas = RESULTS["status"]["chain"]["gasPerOperation"]
    ops = ["issueCertificate", "revokeCertificate", "reissueCertificate"]
    vals = [gas[o]["p50"] for o in ops] + [0]
    fig, ax = plt.subplots(figsize=(7, 3))
    bars = ax.bar(ops + ["verify (read-only)"], vals, color=[ACCENT, RED, "#7c3aed", GREEN], width=0.55)
    for b, v in zip(bars, vals):
        ax.text(b.get_x() + b.get_width() / 2, v + 3000, f"{v:,}" if v else "0 (free)", ha="center", fontsize=9, color=INK)
    ax.set_ylabel("Gas used (median)"); ax.set_ylim(0, max(vals) * 1.18); style(ax)
    ax.yaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(lambda v, _: f"{int(v/1000)}k"))
    fig.tight_layout(); save(fig, "fig_8_4_gas")


if __name__ == "__main__":
    for old in OUT.glob("fig_*.png"):
        old.unlink()
    existing_process(); base_paper()
    proposed_architecture(); workflow(); lifecycle(); ocr_pipeline(); hashing(); verify_decision()
    system_architecture(); dfd0(); dfd1(); use_case(); activity()
    sequence("fig_5_8_sequence_issue",
             [(8, "Faculty"), (24, "Web app"), (41, "API"), (57, "OCR / risk"), (73, "MySQL + files"), (91, "Smart contract")],
             [(8, 24, "upload file"), (24, 41, "POST /draft"), (41, 57, "extract fields"), (57, 41, "fields + confidence"),
              (41, 73, "save draft (encrypted)"), (24, 8, "form with OCR values"), (8, 24, "corrected fields"),
              (24, 41, "POST /submit"), (41, 57, "risk check"), (41, 73, "status Pending")], h=5.6)
    sequence("fig_5_9_sequence_approve",
             [(8, "Admin"), (26, "Web app"), (45, "API"), (66, "MySQL + files"), (89, "Smart contract")],
             [(8, 26, "Approve and issue"), (26, 45, "POST /approve"), (45, 45, "check: other user, Pending"),
              (45, 45, "random ID, QR, final PDF"), (45, 45, "SHA-256(final PDF)"), (45, 89, "issueCertificate(id, hashes)"),
              (89, 45, "receipt"), (45, 66, "encrypted PDF, Issued, notify"), (45, 26, "certificate ID"), (26, 8, "Issued")], h=5.6)
    sequence("fig_5_10_sequence_verify",
             [(10, "Employer"), (32, "Verify page"), (56, "API"), (80, "Smart contract")],
             [(10, 32, "scan QR / enter ID"), (32, 56, "GET /verify/:id"), (56, 80, "getCertificate(id)"), (80, 56, "status, hashes"),
              (56, 56, "check DB record vs metadata hash"), (56, 32, "result + permitted details"), (10, 32, "upload PDF (optional)"),
              (32, 56, "POST /verify/:id/pdf"), (56, 56, "SHA-256 vs on-chain pdfHash"), (56, 32, "Valid / Hash mismatch"), (32, 10, "result, report")], h=6.2)
    er_diagram(); contract_model()
    chart_stages(); chart_detection(); chart_large(); chart_gas()
    print("figures:", len(list(OUT.glob("fig_*.png"))))
