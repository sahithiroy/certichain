"""Builds CertiChain_Project_Report.pdf from content.py (reportlab)."""
import re
from pathlib import Path

from PIL import Image as PILImage
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (BaseDocTemplate, Flowable, Frame, Image, KeepTogether, PageBreak, PageTemplate,
                                Paragraph, Preformatted, Spacer, Table, TableStyle)
from reportlab.platypus.tableofcontents import TableOfContents
from reportlab.lib.fonts import addMapping

import content as C

HERE = Path(__file__).parent
FIG = HERE / "fig"
OUT = HERE.parent / "CertiChain_Project_Report.pdf"
FONTS = Path(r"C:\Windows\Fonts")

pdfmetrics.registerFont(TTFont("Times", FONTS / "times.ttf"))
pdfmetrics.registerFont(TTFont("Times-B", FONTS / "timesbd.ttf"))
pdfmetrics.registerFont(TTFont("Times-I", FONTS / "timesi.ttf"))
pdfmetrics.registerFont(TTFont("Times-BI", FONTS / "timesbi.ttf"))
pdfmetrics.registerFont(TTFont("Mono", FONTS / "consola.ttf"))
addMapping("Times", 0, 0, "Times"); addMapping("Times", 1, 0, "Times-B")
addMapping("Times", 0, 1, "Times-I"); addMapping("Times", 1, 1, "Times-BI")

PAGE_W, PAGE_H = A4
LM, RM, TM, BM = 3.5 * cm, 2.5 * cm, 2.5 * cm, 2.5 * cm
TEXT_W = PAGE_W - LM - RM

S = {
    "body": ParagraphStyle("body", fontName="Times", fontSize=12, leading=18, alignment=TA_JUSTIFY, spaceAfter=7),
    "h1": ParagraphStyle("h1", fontName="Times-B", fontSize=16, leading=22, alignment=TA_CENTER, spaceAfter=20),
    "h2": ParagraphStyle("h2", fontName="Times-B", fontSize=14, leading=18, spaceBefore=12, spaceAfter=6),
    "h3": ParagraphStyle("h3", fontName="Times-B", fontSize=12, leading=16, spaceBefore=8, spaceAfter=3),
    "cap": ParagraphStyle("cap", fontName="Times-B", fontSize=11, leading=14, alignment=TA_CENTER, spaceBefore=3, spaceAfter=12),
    "cell": ParagraphStyle("cell", fontName="Times", fontSize=10.5, leading=13),
    "cellh": ParagraphStyle("cellh", fontName="Times-B", fontSize=10.5, leading=13),
    "eq": ParagraphStyle("eq", fontName="Times-I", fontSize=12, leading=18, alignment=TA_CENTER, spaceBefore=2, spaceAfter=8),
    "note": ParagraphStyle("note", fontName="Times-I", fontSize=11, leading=15, textColor=colors.HexColor("#7A4F01")),
    "code": ParagraphStyle("code", fontName="Mono", fontSize=8.3, leading=11),
    "ref": ParagraphStyle("ref", fontName="Times", fontSize=11.5, leading=15, leftIndent=0.9 * cm,
                          firstLineIndent=-0.9 * cm, spaceAfter=6),
    "c": ParagraphStyle("c", fontName="Times", fontSize=12, leading=16, alignment=TA_CENTER, spaceAfter=5),
    "right": ParagraphStyle("right", fontName="Times-B", fontSize=12, leading=16, alignment=TA_RIGHT),
    "left": ParagraphStyle("left", fontName="Times", fontSize=12, leading=18, alignment=TA_LEFT),
}


def md(text):
    text = text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    text = re.sub(r"`([^`]+)`", r'<font name="Mono" size="10">\1</font>', text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", text)
    return re.sub(r"\*([^*]+)\*", r"<i>\1</i>", text)


def P(text, style="body"):
    return Paragraph(md(text), S[style] if isinstance(style, str) else style)


def roman(n):
    out = ""
    for v, s in ((10, "x"), (9, "ix"), (5, "v"), (4, "iv"), (1, "i")):
        while n >= v:
            out += s; n -= v
    return out


# ------------------------------------------------------------------ indexing flowables
class Entry(Flowable):
    """Zero-size marker that records a TOC / figure / table entry at the page it lands on."""

    def __init__(self, kind, level, text, key):
        super().__init__()
        self.kind, self.level, self.text, self.key = kind, level, text, key

    def wrap(self, *a):
        return 0, 0

    def draw(self):
        self.canv.bookmarkPage(self.key)
        if self.kind == "TOCEntry":
            self.canv.addOutlineEntry(self.text, self.key, level=self.level, closed=self.level > 0)


class MainStart(Entry):
    def __init__(self):
        super().__init__("main", 0, "", "main")

    def draw(self):
        pass


class ListTOC(TableOfContents):
    def __init__(self, kind, **kw):
        super().__init__(**kw)
        self.kind = kind

    def notify(self, kind, stuff):
        if kind == self.kind:
            self.addEntry(*stuff)


def toc(kind):
    t = ListTOC(kind, dotsMinLevel=0)
    t.formatter = lambda p: roman(-p) if p < 0 else str(p)
    t.levelStyles = [
        ParagraphStyle("t0", fontName="Times-B" if kind == "TOCEntry" else "Times", fontSize=11.5, leading=15,
                       leftIndent=0, firstLineIndent=0, spaceBefore=4 if kind == "TOCEntry" else 1),
        ParagraphStyle("t1", fontName="Times", fontSize=11.5, leading=15, leftIndent=0.8 * cm, spaceBefore=0),
    ]
    return t


class Doc(BaseDocTemplate):
    def __init__(self, path):
        super().__init__(str(path), pagesize=A4, leftMargin=LM, rightMargin=RM, topMargin=TM, bottomMargin=BM,
                         title="CertiChain – Final Year Project Report", author="[STUDENT NAMES]",
                         subject="Blockchain-based academic certificate verification using smart contracts")
        frame = Frame(LM, BM, TEXT_W, PAGE_H - TM - BM, id="f", leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
        self.addPageTemplates([PageTemplate("p", [frame], onPageEnd=self.footer)])
        self.main_start = None

    def label(self, page):
        return str(page - self.main_start + 1) if self.main_start else roman(page)

    def footer(self, canv, doc):
        if self.page == 1:
            return
        canv.setFont("Times", 11)
        canv.drawCentredString(LM + TEXT_W / 2, 1.3 * cm, self.label(self.page))

    def handle_documentBegin(self):
        self.main_start = None
        super().handle_documentBegin()

    def afterFlowable(self, f):
        if isinstance(f, MainStart):
            self.main_start = self.page
        elif isinstance(f, Entry):
            code = self.page - self.main_start + 1 if self.main_start else -self.page
            self.notify(f.kind, (f.level, f.text, code, f.key))


# ------------------------------------------------------------------ builders
def table(caption, headers, rows, fracs, key=None, number=None):
    data = [[P(h, "cellh") for h in headers]] + [[P(v, "cell") for v in r] for r in rows]
    t = Table(data, colWidths=[TEXT_W * f for f in fracs], repeatRows=1, hAlign="CENTER")
    t.setStyle(TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#7B8794")),
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#D9E2EC")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 3), ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("LEFTPADDING", (0, 0), (-1, -1), 5), ("RIGHTPADDING", (0, 0), (-1, -1), 5),
    ]))
    out = []
    if caption:
        cap_text = f"Table {number}  {caption}"
        out.append(KeepTogether([Entry("LOT", 0, cap_text, key), P(cap_text, "cap"), t]) if len(rows) < 8
                   else Entry("LOT", 0, cap_text, key))
        if len(rows) >= 8:
            out += [P(cap_text, "cap"), t]
    else:
        out.append(t)
    out.append(Spacer(1, 10))
    return out


def figure(file, caption, frac, key, number):
    path = FIG / file
    w, h = PILImage.open(path).size
    width = TEXT_W * frac
    height = width * h / w
    max_h = 19.5 * cm
    if height > max_h:
        width, height = width * max_h / height, max_h
    cap_text = f"Figure {number}  {caption}"
    return [KeepTogether([Entry("LOF", 0, cap_text, key), Spacer(1, 4), Image(str(path), width, height),
                          P(cap_text, "cap")])]


def boxed(flowable, fill, border):
    t = Table([[flowable]], colWidths=[TEXT_W])
    t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), colors.HexColor(fill)),
                           ("BOX", (0, 0), (-1, -1), 0.6, colors.HexColor(border)),
                           ("LEFTPADDING", (0, 0), (-1, -1), 8), ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                           ("TOPPADDING", (0, 0), (-1, -1), 6), ("BOTTOMPADDING", (0, 0), (-1, -1), 6)]))
    return [t, Spacer(1, 9)]


def bullets(items, numbered):
    rows = []
    for i, it in enumerate(items, 1):
        mark = f"{i}." if numbered else "•"
        rows.append([Paragraph(mark, S["body"]), P(it)])
    t = Table(rows, colWidths=[0.8 * cm, TEXT_W - 0.8 * cm])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0),
                           ("RIGHTPADDING", (0, 0), (-1, -1), 0), ("TOPPADDING", (0, 0), (-1, -1), 0),
                           ("BOTTOMPADDING", (0, 0), (-1, -1), -3)]))
    return [t, Spacer(1, 6)]


def centered(text, size=12, bold=False, italic=False, after=5):
    font = "Times-BI" if bold and italic else "Times-B" if bold else "Times-I" if italic else "Times"
    return Paragraph(md(text), ParagraphStyle("x", fontName=font, fontSize=size, leading=size * 1.35,
                                              alignment=TA_CENTER, spaceAfter=after))


def signature_block(left, right):
    def cell(lines):
        return [Paragraph(md(("**" + ln + "**") if i == 1 and ln else ln), S["left"]) for i, ln in enumerate(lines)]
    t = Table([[cell(left), cell(right)]], colWidths=[TEXT_W / 2, TEXT_W / 2])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0)]))
    return t


def front(title):
    return [Entry("TOCEntry", 0, title, "k_" + re.sub(r"\W", "", title)), P(title, "h1")]


def story():
    m = C.META
    s = [Spacer(1, 1.2 * cm), centered(m["title"], 17, True, after=26),
         centered("A PROJECT REPORT", 13, True, after=6),
         centered("Submitted in partial fulfilment of the requirements for the award of the degree of", 12, italic=True, after=6),
         centered(m["degree"], 14, True, after=3), centered("in", 12, after=3), centered(m["branch"], 14, True, after=26),
         centered("Submitted by", 12, italic=True, after=6)]
    s += [centered(x, 12, True, after=3) for x in m["students"]]
    s += [Spacer(1, 16), centered("Under the guidance of", 12, italic=True, after=6), centered(m["guide"], 12, True, after=34),
          centered("[COLLEGE LOGO]", 11, italic=True, after=34), centered(m["department"], 13, True, after=3),
          centered(m["college"], 13, True, after=3), centered(f"(Affiliated to {m['university']})", 12, after=3),
          centered(m["place"], 12, after=3), centered(m["year"], 12, True), PageBreak()]

    s += front("BONAFIDE CERTIFICATE") + [P(t) for t in C.BONAFIDE] + [Spacer(1, 50)]
    s += [signature_block(["SIGNATURE", m["hod"], "HEAD OF THE DEPARTMENT", "Department of Computer Science and Engineering"],
                          ["SIGNATURE", "[GUIDE NAME]", "SUPERVISOR", "[DESIGNATION]", "Department of Computer Science and Engineering"]),
          Spacer(1, 30), P("Submitted for the project viva-voce examination held on ____________________"), Spacer(1, 40),
          signature_block(["", "INTERNAL EXAMINER"], ["", "EXTERNAL EXAMINER"]), PageBreak()]

    s += front("DECLARATION") + [P(t) for t in C.DECLARATION] + [Spacer(1, 30), P("Place: [CITY]", "left"),
                                                                  P("Date: ____________", "left"), Spacer(1, 20)]
    s += [Paragraph(md(x), S["right"]) for x in m["students"]] + [PageBreak()]
    s += front("ACKNOWLEDGEMENT") + [P(t) for t in C.ACKNOWLEDGEMENT] + [PageBreak()]
    s += front("ABSTRACT") + [P(t) for t in C.ABSTRACT] + [PageBreak()]
    s += [P("TABLE OF CONTENTS", "h1"), toc("TOCEntry"), PageBreak()]
    s += front("LIST OF FIGURES") + [toc("LOF"), PageBreak()]
    s += front("LIST OF TABLES") + [toc("LOT"), PageBreak()]
    s += front("LIST OF ABBREVIATIONS") + table(None, ["Abbreviation", "Expansion"], [list(a) for a in C.ABBREVIATIONS], [0.3, 0.7])

    chap, fig_n, tab_n, first = "0", 0, 0, True
    for blk in C.CHAPTERS:
        kind = blk[0]
        if kind == "chapter":
            chap, fig_n, tab_n = blk[1], 0, 0
            s.append(PageBreak())
            if first:
                s.append(MainStart()); first = False
            s += [Entry("TOCEntry", 0, f"CHAPTER {blk[1]}  {blk[2]}", f"ch{blk[1]}"),
                  Paragraph(f"CHAPTER {blk[1]}<br/>{md(blk[2])}", S["h1"])]
        elif kind == "h2":
            s += [Entry("TOCEntry", 1, blk[1], "h_" + re.sub(r"\W", "", blk[1])), P(blk[1], "h2")]
        elif kind == "h3":
            s.append(P(blk[1], "h3"))
        elif kind == "p":
            s.append(P(blk[1]))
        elif kind in ("bullets", "numbers"):
            s += bullets(blk[1], kind == "numbers")
        elif kind == "table":
            tab_n += 1
            s += table(blk[1], blk[2], blk[3], blk[4], key=f"t{chap}_{tab_n}", number=f"{chap}.{tab_n}")
        elif kind == "fig":
            fig_n += 1
            s += figure(blk[1], blk[2], blk[3], key=f"f{chap}_{fig_n}", number=f"{chap}.{fig_n}")
        elif kind == "code":
            s += boxed(Preformatted(blk[1], S["code"]), "#F2F4F7", "#CBD2D9")
        elif kind == "eq":
            s.append(P(blk[1], "eq"))
        elif kind == "note":
            s += boxed(P("To do: " + blk[1], "note"), "#FFF8E1", "#E0B252")

    s += [PageBreak()] + front("REFERENCES")
    s += [P(f"[{i}]  {r}", "ref") for i, r in enumerate(C.REFERENCES, 1)]
    return keep_headings_with_next(s)


def keep_headings_with_next(s):
    """Glue each h2/h3 heading (and its TOC marker) to the flowable after it so headings never end a page."""
    def is_head(f):
        return isinstance(f, Paragraph) and f.style.name in ("h2", "h3")
    out, i = [], 0
    while i < len(s):
        group = []
        if isinstance(s[i], Entry) and i + 1 < len(s) and is_head(s[i + 1]):
            group = [s[i], s[i + 1]]; j = i + 2
        elif is_head(s[i]):
            group = [s[i]]; j = i + 1
        if group and j < len(s) and not isinstance(s[j], PageBreak):
            nxt = s[j]
            parts = nxt._content if isinstance(nxt, KeepTogether) else [nxt]
            out.append(KeepTogether(group + list(parts))); i = j + 1
        elif group:
            out += group; i = j
        else:
            out.append(s[i]); i += 1
    return out


def main():
    OUT.parent.mkdir(exist_ok=True)
    Doc(OUT).multiBuild(story())
    print("wrote", OUT)


if __name__ == "__main__":
    main()
