"""Draws every diagram and chart used in the CertiChain report into ./fig/*.png (matplotlib only).
Screenshots (ui_*.png) in ./fig are captured separately from the running application."""
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, Ellipse, Rectangle

OUT = Path(__file__).parent / "fig"
OUT.mkdir(exist_ok=True)

INK = "#1f2933"
EDGE = "#52606d"
ACCENT = "#2b6cb0"
ACCENT_FILL = "#e3eefb"
QUIET_FILL = "#f5f7fa"
GREEN_FILL = "#e6f4ea"
RED_FILL = "#fdecea"
AMBER_FILL = "#fff4e0"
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


# ---------------------------------------------------------------- 3.1 existing process
def existing_process():
    fig, ax = canvas(10, 3.2)
    items = [("Candidate submits\npaper / PDF copy", QUIET_FILL), ("Employer emails or\nwrites to university", QUIET_FILL),
             ("Registrar checks\nits records", QUIET_FILL), ("Reply after\ndays or weeks", AMBER_FILL),
             ("Decision based on\ntrust in the reply", QUIET_FILL)]
    xs = [9, 29, 50, 71, 91]
    for (t, f), x in zip(items, xs):
        box(ax, x, 18, 16, 11, t, fill=f, size=8.6)
    for a, b in zip(xs, xs[1:]):
        arrow(ax, a + 8, 18, b - 8, 18)
    ax.text(50, 4, "Every check needs the issuing institution, costs staff time and cannot detect a skilfully edited PDF.",
            ha="center", fontsize=9, color=EDGE, style="italic")
    save(fig, "fig_3_1_existing_process")


# ---------------------------------------------------------------- 4.1 proposed architecture
def proposed_architecture():
    fig, ax = canvas(10, 5.2)
    box(ax, 50, 46, 92, 7, "Browser (React + ethers.js)  —  Verify · Student · Issue · Manage · Audit", fill=ACCENT_FILL, edge=ACCENT, bold=True, size=9.5)
    box(ax, 18, 30, 30, 12, "SHA-256 in the browser\n(Web Crypto API)", size=9)
    box(ax, 50, 30, 26, 12, "MetaMask wallet\n(admin / faculty only)", size=9)
    box(ax, 82, 30, 30, 12, "QR code\n/verify?id=<certId>", size=9)
    box(ax, 22, 10, 38, 12, "Storage server (Express)\nIPFS via Pinata  or  local disk\n→ storageId", fill=QUIET_FILL, size=9)
    box(ax, 72, 10, 46, 12, "Ethereum smart contract\nCertificateRegistry.sol\n(hash, storageId, metadata, roles, events)", fill=GREEN_FILL, edge="#2f855a", size=9)
    arrow(ax, 18, 42.5, 18, 36.2); arrow(ax, 50, 42.5, 50, 36.2); arrow(ax, 82, 42.5, 82, 36.2)
    arrow(ax, 22, 24, 22, 16.2, "upload file", lx=-7, ly=-1)
    arrow(ax, 50, 24, 66, 16.2, "signed tx", lx=-6, ly=-1)
    arrow(ax, 84, 24, 80, 16.2, "free read", lx=7, ly=-1)
    ax.text(50, 0.5, "Only the 32-byte fingerprint and a storage reference go on-chain; the file itself stays off-chain.",
            ha="center", fontsize=8.8, color=EDGE, style="italic")
    save(fig, "fig_4_1_architecture")


# ---------------------------------------------------------------- 4.2 workflow
def workflow():
    fig, ax = canvas(10, 3.6)
    cols = [("ISSUE (faculty)", ["Upload certificate", "SHA-256 in browser", "Store file → storageId", "issueCertificate()"], ACCENT_FILL),
            ("SHARE (student)", ["Certificate ID", "QR code", "Student page lists\nall certificates"], QUIET_FILL),
            ("VERIFY (anyone)", ["Scan QR / upload file", "Recompute SHA-256", "verifyCertificate()", "Valid · Tampered ·\nRevoked · Not found"], GREEN_FILL)]
    for i, (h, steps, fill) in enumerate(cols):
        x = 17 + i * 33
        ax.text(x, 33, h, ha="center", fontsize=10, fontweight="bold", color=INK)
        for j, t in enumerate(steps):
            y = 27 - j * 7.5
            box(ax, x, y, 26, 5.6, t, fill=fill, size=8.4)
            if j:
                arrow(ax, x, y + 4.7, x, y + 2.8)
        if i < 2:
            arrow(ax, x + 13.5, 20, x + 19.5, 20)
    save(fig, "fig_4_2_workflow")


# ---------------------------------------------------------------- 4.3 hashing
def hashing():
    fig, ax = canvas(10, 3.6)
    box(ax, 12, 26, 18, 9, "certificate.pdf\n“CGPA 8.9”", fill="white")
    box(ax, 12, 9, 18, 9, "edited.pdf\n“CGPA 9.9”", fill=RED_FILL)
    for y in (26, 9):
        box(ax, 36, y, 14, 7, "SHA-256", fill=ACCENT_FILL, edge=ACCENT, bold=True)
        arrow(ax, 21, y, 29, y); arrow(ax, 43, y, 50, y)
    ax.text(51, 26, "0xbf27dce275ecc752…8933703c", va="center", fontsize=9.5, family="monospace", color=INK)
    ax.text(51, 9, "0x053d01c0ac080da1…b0f57d60", va="center", fontsize=9.5, family="monospace", color="#b91c1c")
    ax.text(51, 20.5, "stored on-chain at issue time", fontsize=8.5, color=EDGE)
    ax.text(51, 3.5, "completely different → TAMPERED", fontsize=8.5, color="#b91c1c")
    ax.text(50, 34, "One changed character gives an unrelated 256-bit fingerprint (avalanche effect)", ha="center", fontsize=9.5, color=INK)
    save(fig, "fig_4_3_hashing")


# ---------------------------------------------------------------- 4.4 verification decision
def verify_decision():
    fig, ax = canvas(10, 4.2)
    box(ax, 10, 21, 16, 8, "certId +\nSHA-256 of file", fill="white", size=8.8)
    diamond(ax, 33, 21, 17, 11, "certId\nexists?")
    diamond(ax, 56, 21, 17, 11, "revoked?")
    diamond(ax, 79, 21, 17, 11, "hash\nmatches?")
    box(ax, 33, 5, 15, 6, "NOT FOUND", fill=QUIET_FILL, bold=True, size=9)
    box(ax, 56, 5, 15, 6, "REVOKED", fill=AMBER_FILL, bold=True, size=9)
    box(ax, 79, 37, 15, 6, "VALID", fill=GREEN_FILL, bold=True, size=9)
    box(ax, 79, 5, 15, 6, "TAMPERED", fill=RED_FILL, bold=True, size=9)
    arrow(ax, 18, 21, 24.5, 21)
    arrow(ax, 41.5, 21, 47.5, 21, "yes", ly=0.6)
    arrow(ax, 64.5, 21, 70.5, 21, "no", ly=0.6)
    arrow(ax, 33, 15.5, 33, 8, "no", lx=3, ly=-1)
    arrow(ax, 56, 15.5, 56, 8, "yes", lx=3.5, ly=-1)
    arrow(ax, 79, 26.5, 79, 34, "yes", lx=3.5, ly=-1)
    arrow(ax, 79, 15.5, 79, 8, "no", lx=3, ly=-1)
    save(fig, "fig_4_4_verify_decision")


# ---------------------------------------------------------------- 5.1 system architecture (layers)
def system_architecture():
    fig, ax = canvas(10, 6.6)
    layers = [
        ("USERS", ["Admin", "Faculty (issuer)", "Student", "Verifier / employer"]),
        ("PRESENTATION  (frontend/src/pages)", ["Home", "Verify", "Student", "Issue", "Manage", "Audit log"]),
        ("CLIENT LIBRARIES  (frontend/src/lib)", ["chain.js  (ethers.js, MetaMask)", "storage.js  (SHA-256, upload, QR link)"]),
        ("SERVICES", ["Storage server  (Express, :4000)", "Ethereum JSON-RPC node  (:8545 / Sepolia)"]),
        ("BLOCKCHAIN", ["CertificateRegistry smart contract  —  roles · certificates · events"]),
    ]
    y = 59
    for i, (name, items) in enumerate(layers):
        ax.text(2, y + 4.2, name, fontsize=8.5, fontweight="bold", color=EDGE)
        n = len(items); w = (96 - 2 * (n - 1)) / n
        for j, t in enumerate(items):
            fill = GREEN_FILL if i == 4 else (ACCENT_FILL if i == 1 else QUIET_FILL)
            box(ax, 2 + w / 2 + j * (w + 2), y, w, 6, t, fill=fill, size=8.6)
        if i < 4:
            arrow(ax, 50, y - 3.2, 50, y - 6.8)
        y -= 13
    save(fig, "fig_5_1_system_architecture")


def proc(ax, x, y, t, w=17, h=11):
    ax.add_patch(Ellipse((x, y), w, h, fc=ACCENT_FILL, ec=ACCENT, lw=1.2))
    ax.text(x, y, t, ha="center", va="center", fontsize=8.5)


def store(ax, x, y, t, w=20):
    ax.plot([x - w / 2, x + w / 2], [y + 3, y + 3], color=EDGE, lw=1.2)
    ax.plot([x - w / 2, x + w / 2], [y - 3, y - 3], color=EDGE, lw=1.2)
    ax.plot([x - w / 2, x - w / 2], [y - 3, y + 3], color=EDGE, lw=1.2)
    ax.text(x, y, t, ha="center", va="center", fontsize=8.3)


# ---------------------------------------------------------------- 5.2 DFD level 0
def dfd0():
    fig, ax = canvas(10, 4)
    box(ax, 11, 32, 16, 7, "Admin / Faculty", fill="white", lw=1.4)
    box(ax, 11, 8, 16, 7, "Student", fill="white", lw=1.4)
    box(ax, 89, 20, 16, 7, "Verifier /\nemployer", fill="white", lw=1.4)
    ax.add_patch(Ellipse((50, 20), 28, 20, fc=ACCENT_FILL, ec=ACCENT, lw=1.4))
    ax.text(50, 20, "0\nCertiChain\ncertificate\nregistry", ha="center", va="center", fontsize=9.5)
    arrow(ax, 19, 32, 37, 26, "certificate file,\nstudent details", ly=0.5)
    arrow(ax, 37, 22, 19, 29.5, "certId, tx hash, QR", lx=-2, ly=-4.5)
    arrow(ax, 19, 8, 37, 14, "student ID", lx=-1, ly=-3.5)
    arrow(ax, 37, 17, 19, 10.5, "certificates + QR", lx=4, ly=1)
    arrow(ax, 81, 22, 64, 22, "certId, file", ly=0.5)
    arrow(ax, 64, 17.5, 81, 17.5, "Valid / Tampered /\nRevoked / Not found", ly=-6)
    save(fig, "fig_5_2_dfd0")


# ---------------------------------------------------------------- 5.3 DFD level 1
def dfd1():
    fig, ax = canvas(10, 5.4)
    box(ax, 9, 45, 14, 6, "Faculty", fill="white")
    box(ax, 9, 9, 14, 6, "Verifier", fill="white")
    box(ax, 91, 45, 14, 6, "Admin", fill="white")
    proc(ax, 30, 45, "1.0\nHash file\n(SHA-256)")
    proc(ax, 55, 45, "2.0\nStore file")
    proc(ax, 30, 27, "3.0\nIssue on\nchain")
    proc(ax, 72, 27, "4.0\nManage roles\n& revoke")
    proc(ax, 30, 9, "5.0\nVerify")
    proc(ax, 72, 9, "6.0\nBuild audit\nlog")
    store(ax, 55, 32, "D1  uploads / IPFS")
    store(ax, 51, 18, "D2  contract storage", w=22)
    store(ax, 90, 18, "D3  event log", w=16)
    arrow(ax, 16, 45, 21.5, 45, "file", ly=0.5)
    arrow(ax, 38.5, 45, 46.5, 45, "file", ly=0.5)
    arrow(ax, 55, 39.5, 55, 35.2)
    arrow(ax, 30, 39.5, 30, 32.5, "hash", lx=3.5, ly=-1)
    arrow(ax, 46, 41, 37, 31, "storageId", lx=3, ly=0)
    arrow(ax, 37, 23, 43, 20.5)
    arrow(ax, 84, 45, 77, 32)
    arrow(ax, 66, 23, 60, 20.5)
    arrow(ax, 44, 15.2, 37.5, 12)
    arrow(ax, 16, 9, 21.5, 9, "certId,\nfile", ly=0.5)
    arrow(ax, 21.5, 6, 16, 6, "status", ly=-3.8)
    arrow(ax, 90, 14.8, 80, 11)
    save(fig, "fig_5_3_dfd1")


def actor(ax, x, y, name):
    ax.add_patch(Ellipse((x, y + 6), 3, 3, fc="white", ec=INK, lw=1.2))
    ax.plot([x, x], [y + 4.5, y - 1], color=INK, lw=1.2)
    ax.plot([x - 3, x + 3], [y + 2.5, y + 2.5], color=INK, lw=1.2)
    ax.plot([x, x - 2.5], [y - 1, y - 5], color=INK, lw=1.2)
    ax.plot([x, x + 2.5], [y - 1, y - 5], color=INK, lw=1.2)
    ax.text(x, y - 7, name, ha="center", va="top", fontsize=9)


# ---------------------------------------------------------------- 5.4 use case
def use_case():
    fig, ax = canvas(10, 6.2)
    ax.add_patch(Rectangle((22, 2), 56, 58, fc="none", ec=EDGE, lw=1))
    ax.text(50, 57, "CertiChain", ha="center", fontsize=10, fontweight="bold")
    cases = ["Add / remove issuer", "Issue certificate", "Revoke certificate", "View my certificates & QR",
             "Verify certificate (QR or file)", "View audit log"]
    ys = [50, 42.5, 35, 27.5, 18, 9.5]
    for t, y in zip(cases, ys):
        ax.add_patch(Ellipse((50, y), 32, 6, fc=QUIET_FILL, ec=EDGE, lw=1))
        ax.text(50, y, t, ha="center", va="center", fontsize=8.6)
    actor(ax, 9, 46, "Admin")
    actor(ax, 9, 26, "Faculty\n(issuer)")
    actor(ax, 91, 30, "Student")
    actor(ax, 91, 10, "Verifier /\nemployer")
    for y in (50, 42.5, 35):
        ax.plot([12, 34], [48, y], color=EDGE, lw=0.8)
    for y in (42.5, 35):
        ax.plot([12, 34], [28, y], color=EDGE, lw=0.8)
    for y in (27.5, 18):
        ax.plot([88, 66], [32, y], color=EDGE, lw=0.8)
    for y in (18, 9.5):
        ax.plot([88, 66], [12, y], color=EDGE, lw=0.8)
    save(fig, "fig_5_4_use_case")


# ---------------------------------------------------------------- 5.5 activity (issue)
def activity_issue():
    fig, ax = canvas(6, 8.6)
    cx = 30
    ax.add_patch(Ellipse((cx, 82), 3, 3, fc=INK, ec=INK))
    box(ax, cx, 75, 38, 5.5, "Faculty connects MetaMask")
    diamond(ax, cx, 66, 18, 9, "Authorized\nissuer?")
    box(ax, 53, 66, 13, 6, "Show “Not\nauthorized”", size=8.3)
    box(ax, cx, 57, 38, 5.5, "Enter student details, choose file")
    box(ax, cx, 49, 38, 5.5, "Compute SHA-256 in browser")
    box(ax, cx, 41, 38, 5.5, "Upload file → storageId")
    box(ax, cx, 33, 38, 5.5, "Generate unique certId")
    box(ax, cx, 25, 38, 5.5, "Sign issueCertificate() in MetaMask", fill=ACCENT_FILL, edge=ACCENT)
    box(ax, cx, 17, 38, 5.5, "Wait for block confirmation")
    box(ax, cx, 9, 38, 5.5, "Show certId, tx hash, QR code", fill=GREEN_FILL)
    ax.add_patch(Ellipse((cx, 2.5), 3.4, 3.4, fc="white", ec=INK, lw=1.5)); ax.add_patch(Ellipse((cx, 2.5), 2, 2, fc=INK, ec=INK))
    arrow(ax, cx, 80.5, cx, 77.8)
    arrow(ax, cx, 72.2, cx, 70.5)
    arrow(ax, cx + 9, 66, 46.5, 66, "no", ly=0.5)
    arrow(ax, cx, 61.5, cx, 59.8, "yes", lx=5, ly=-1.6)
    for y in (54.2, 46.2, 38.2, 30.2, 22.2, 14.2):
        arrow(ax, cx, y, cx, y - 2.5)
    arrow(ax, cx, 6.2, cx, 4.2)
    save(fig, "fig_5_5_activity")


# ---------------------------------------------------------------- 5.6 sequence (issue) / 5.7 (verify)
def sequence(name, lanes, msgs, h=5.4):
    fig, ax = canvas(10, h)
    top = h * 10 - 4
    for x, t in lanes:
        box(ax, x, top, 17, 6, t, fill=QUIET_FILL, size=8.8)
        ax.plot([x, x], [top - 3, 2], color=EDGE, lw=0.8, linestyle=(0, (4, 3)))
    y = top - 8
    for a, b, t in msgs:
        if a == b:
            ax.plot([a, a + 6, a + 6, a + 0.5], [y + 1.6, y + 1.6, y - 1, y - 1], color=EDGE, lw=1)
            ax.text(a + 7, y + 0.3, t, fontsize=8.2, color=INK, va="center")
        else:
            arrow(ax, a, y, b, y, dashed=b < a)
            ax.text((a + b) / 2, y + 0.7, t, ha="center", fontsize=8.2, color=INK)
        y -= 5.2
    save(fig, name)


# ---------------------------------------------------------------- 5.8 data model
def data_model():
    fig, ax = canvas(10, 5.2)

    def entity(x, y, w, title, fields, fill):
        h = 4.2 + 3.1 * len(fields)
        ax.add_patch(Rectangle((x, y - h), w, h, fc="white", ec=EDGE, lw=1.2))
        ax.add_patch(Rectangle((x, y - 4.2), w, 4.2, fc=fill, ec=EDGE, lw=1.2))
        ax.text(x + w / 2, y - 2.1, title, ha="center", va="center", fontsize=9, fontweight="bold")
        for i, f in enumerate(fields):
            ax.text(x + 1.2, y - 6.2 - i * 3.1, f, va="center", fontsize=7.9, family="monospace", color=INK)
        return h

    entity(2, 50, 33, "struct Certificate", ["certId        string  (key)", "fileHash      bytes32", "storageId     string",
           "studentId     string", "studentName   string", "course        string", "institution   string",
           "issuedAt      uint256", "issuer        address", "revoked       bool", "revokeReason  string"], ACCENT_FILL)
    entity(38.5, 50, 34, "Mappings", ["certs         certId → Certificate", "studentCerts  studentId → certId[]",
           "isIssuer      address → bool", "issuerName    address → string"], GREEN_FILL)
    entity(38.5, 28, 34, "State variables", ["admin              address", "totalCertificates  uint256"], QUIET_FILL)
    entity(75, 50, 23, "Events", ["IssuerAdded", "IssuerRemoved", "CertificateIssued", "CertificateRevoked"], AMBER_FILL)
    entity(75, 28, 23, "enum Status", ["0 NotFound", "1 Valid", "2 Tampered", "3 Revoked"], QUIET_FILL)
    arrow(ax, 38.5, 42, 35.2, 42)
    save(fig, "fig_5_8_data_model")


# ---------------------------------------------------------------- 6.1 roles
def roles():
    fig, ax = canvas(10, 3.4)
    box(ax, 15, 22, 22, 9, "Admin\n(contract deployer)", fill=ACCENT_FILL, edge=ACCENT, bold=True, size=9)
    box(ax, 50, 22, 22, 9, "Issuer\n(authorized faculty)", fill=GREEN_FILL, bold=True, size=9)
    box(ax, 85, 22, 22, 9, "Anyone\n(student, employer)", fill=QUIET_FILL, bold=True, size=9)
    arrow(ax, 26, 22, 39, 22, "addIssuer()", ly=0.8)
    ax.text(15, 9, "add / remove issuers\nissue · revoke any", ha="center", fontsize=8.5, color=EDGE)
    ax.text(50, 9, "issue certificates\nrevoke own certificates", ha="center", fontsize=8.5, color=EDGE)
    ax.text(85, 9, "verify · view certificates\nread audit log (free)", ha="center", fontsize=8.5, color=EDGE)
    save(fig, "fig_6_1_roles")


# ---------------------------------------------------------------- 6.2 mini blockchain (paper's approach)
def hash_chain():
    fig, ax = canvas(10, 2.8)
    for i, (t, ph) in enumerate([("Block 0\ngenesis", "0"), ("Block 1\n21CS045-…", "hash(B0)"), ("Block 2\n21EC012-…", "hash(B1)")]):
        x = 15 + i * 33
        box(ax, x, 14, 24, 14, f"{t}\nprevHash = {ph}\nhash = SHA256(block)", fill=QUIET_FILL if i == 0 else ACCENT_FILL, size=8.4)
        if i < 2:
            arrow(ax, x + 12.5, 14, x + 20.5, 14)
    ax.text(50, 2, "Editing any block changes its hash and breaks every later prevHash link.", ha="center", fontsize=8.8, color=EDGE, style="italic")
    save(fig, "fig_6_2_hash_chain")


# ---------------------------------------------------------------- 8.x charts
def bar_style(ax):
    ax.spines[["top", "right"]].set_visible(False)
    ax.tick_params(colors=EDGE)


def chart_gas():
    fig, ax = plt.subplots(figsize=(7.5, 3.2))
    ops = ["issueCertificate\n(benchmark)", "issueCertificate\n(UI, long strings)", "revokeCertificate", "verifyCertificate\n(read-only)"]
    vals = [306946, 402638, 55797, 0]
    bars = ax.bar(ops, vals, color=[ACCENT, ACCENT, "#c96a04", "#2f855a"], width=0.55)
    for b, v in zip(bars, vals):
        ax.text(b.get_x() + b.get_width() / 2, v + 8000, f"{v:,}" if v else "0 (free)", ha="center", fontsize=9, color=INK)
    ax.set_ylabel("Gas used"); ax.set_ylim(0, 460000); bar_style(ax)
    ax.yaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(lambda v, _: f"{int(v/1000)}k"))
    fig.tight_layout(); save(fig, "fig_8_1_gas")


def chart_hash_time():
    fig, ax = plt.subplots(figsize=(7, 3))
    sizes = [0.1, 1, 5, 10]; ms = [0.21, 1.78, 7.06, 11.46]
    ax.plot(sizes, ms, marker="o", color=ACCENT, lw=2)
    for s, m in zip(sizes, ms):
        ax.annotate(f"{m} ms", (s, m), textcoords="offset points", xytext=(0, 8), ha="center", fontsize=9)
    ax.set_xlabel("File size (MB)"); ax.set_ylabel("SHA-256 time (ms)"); ax.set_ylim(0, 14); bar_style(ax)
    fig.tight_layout(); save(fig, "fig_8_2_hash_time")


def chart_detection():
    fig, ax = plt.subplots(figsize=(7, 2.8))
    labels = ["Tampered files detected\n(1 bit flipped, n = 200)", "Genuine files accepted\n(n = 200)", "Unit test: 1-byte edits\ndetected (n = 100)"]
    vals = [100, 100, 100]
    bars = ax.barh(labels, vals, color=["#b91c1c", "#2f855a", ACCENT], height=0.5)
    for b, t in zip(bars, ["200 / 200", "200 / 200", "100 / 100"]):
        ax.text(b.get_width() - 2, b.get_y() + b.get_height() / 2, f"{t}  (100 %)", ha="right", va="center", color="white", fontsize=9, fontweight="bold")
    ax.set_xlim(0, 100); ax.invert_yaxis(); ax.set_xlabel("%"); bar_style(ax)
    fig.tight_layout(); save(fig, "fig_8_3_detection")


if __name__ == "__main__":
    existing_process(); proposed_architecture(); workflow(); hashing(); verify_decision()
    system_architecture(); dfd0(); dfd1(); use_case(); activity_issue()
    sequence("fig_5_6_sequence_issue",
             [(9, "Faculty"), (30, "Issue page"), (51, "Storage server"), (71, "MetaMask"), (91, "Smart contract")],
             [(9, 30, "details + file"), (30, 30, "SHA-256(file)"), (30, 51, "POST /upload"), (51, 30, "storageId, sha256"),
              (30, 91, "exists(certId)?"), (30, 71, "issueCertificate(...)"), (71, 91, "signed transaction"),
              (91, 30, "receipt (block, gas)"), (30, 9, "certId, tx hash, QR")], h=5.6)
    sequence("fig_5_7_sequence_verify",
             [(10, "Verifier"), (34, "Verify page"), (60, "Smart contract"), (86, "Storage server")],
             [(10, 34, "scan QR / certId + file"), (34, 60, "exists, getCertificate"), (60, 34, "record (hash, storageId)"),
              (34, 86, "download stored copy (if no file)"), (86, 34, "file"), (34, 34, "SHA-256(file)"),
              (34, 60, "verifyCertificate(id, hash)"), (60, 34, "Valid / Tampered / Revoked"), (34, 10, "result + details")], h=5.6)
    data_model(); roles(); hash_chain(); chart_gas(); chart_hash_time(); chart_detection()
    print("figures:", len(list(OUT.glob("*.png"))))
