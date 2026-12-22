"""Builds CertiChain_Project_Report.docx from content.py."""
import re
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

import content as C

HERE = Path(__file__).parent
FIG = HERE / "fig"
OUT = HERE.parent / "CertiChain_Project_Report.docx"
FONT = "Times New Roman"
TEXT_WIDTH_CM = 21.0 - 3.5 - 2.5


# ------------------------------------------------------------------ helpers
def runs(par, text, size=None, bold=False, italic=False, color=None):
    for part in re.split(r"(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)", text):
        if not part:
            continue
        b, i = bold, italic
        if part.startswith("`"):
            r = par.add_run(part[1:-1])
            r.font.name = "Consolas"; r.font.size = Pt((size or 12) - 1.5); r.bold = bold
            continue
        if part.startswith("**"):
            part, b = part[2:-2], True
        elif part.startswith("*"):
            part, i = part[1:-1], True
        r = par.add_run(part)
        r.bold, r.italic = b, i
        if size:
            r.font.size = Pt(size)
        if color:
            r.font.color.rgb = RGBColor.from_string(color)
    return par


def para(doc, text="", align=WD_ALIGN_PARAGRAPH.JUSTIFY, style=None, **kw):
    p = doc.add_paragraph(style=style)
    p.alignment = align
    runs(p, text, **kw)
    return p


def page_break(doc):
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


def field(par, instr, placeholder=""):
    r = par.add_run()
    b = OxmlElement("w:fldChar"); b.set(qn("w:fldCharType"), "begin"); r._r.append(b)
    t = OxmlElement("w:instrText"); t.set(qn("xml:space"), "preserve"); t.text = instr; r._r.append(t)
    s = OxmlElement("w:fldChar"); s.set(qn("w:fldCharType"), "separate"); r._r.append(s)
    r2 = par.add_run(placeholder)
    e = OxmlElement("w:fldChar"); e.set(qn("w:fldCharType"), "end"); r2._r.append(e)


def shade(cell, hex_fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear"); shd.set(qn("w:color"), "auto"); shd.set(qn("w:fill"), hex_fill)
    tcPr.append(shd)


def page_numbers(section, fmt, start=1):
    sectPr = section._sectPr
    for old in sectPr.findall(qn("w:pgNumType")):
        sectPr.remove(old)
    pg = OxmlElement("w:pgNumType")
    pg.set(qn("w:fmt"), fmt); pg.set(qn("w:start"), str(start))
    sectPr.append(pg)
    section.footer.is_linked_to_previous = False
    fp = section.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    field(fp, "PAGE", "1")


def border_box(par):
    pPr = par._p.get_or_add_pPr()
    bdr = OxmlElement("w:pBdr")
    for side in ("top", "left", "bottom", "right"):
        e = OxmlElement(f"w:{side}")
        e.set(qn("w:val"), "single"); e.set(qn("w:sz"), "6"); e.set(qn("w:space"), "4"); e.set(qn("w:color"), "9AA5B1")
        bdr.append(e)
    pPr.append(bdr)
    shd = OxmlElement("w:shd"); shd.set(qn("w:val"), "clear"); shd.set(qn("w:fill"), "FFF8E1")
    pPr.append(shd)


# ------------------------------------------------------------------ styles
def setup_styles(doc):
    st = doc.styles
    normal = st["Normal"]
    normal.font.name = FONT
    normal.element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    normal.font.size = Pt(12)
    pf = normal.paragraph_format
    pf.line_spacing = 1.5
    pf.space_after = Pt(6)
    for name, size, before, after in (("Heading 1", 16, 0, 18), ("Heading 2", 14, 12, 6), ("Heading 3", 12, 8, 4)):
        h = st[name]
        h.font.name = FONT
        h.element.rPr.rFonts.set(qn("w:ascii"), FONT); h.element.rPr.rFonts.set(qn("w:hAnsi"), FONT)
        h.font.size = Pt(size)
        h.font.bold = True
        h.font.color.rgb = RGBColor(0, 0, 0)
        h.paragraph_format.space_before = Pt(before)
        h.paragraph_format.space_after = Pt(after)
        h.paragraph_format.keep_with_next = True
        h.paragraph_format.line_spacing = 1.2
    st["Heading 1"].paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    from docx.enum.style import WD_STYLE_TYPE
    cap = st.add_style("Caption Text", WD_STYLE_TYPE.PARAGRAPH)
    cap.base_style = normal
    cap.font.size = Pt(11); cap.font.bold = True
    cap.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.space_after = Pt(10)
    for nm in ("Figure Caption", "Table Caption"):
        s = st.add_style(nm, WD_STYLE_TYPE.PARAGRAPH)
        s.base_style = cap
    code = st.add_style("Code Block", WD_STYLE_TYPE.PARAGRAPH)
    code.font.name = "Consolas"; code.font.size = Pt(9.5)
    code.paragraph_format.line_spacing = 1.0
    code.paragraph_format.space_after = Pt(0)
    code.paragraph_format.left_indent = Cm(0.5)


# ------------------------------------------------------------------ preliminary pages
def centered(doc, text, size=12, bold=False, after=6, italic=False):
    p = para(doc, text, align=WD_ALIGN_PARAGRAPH.CENTER, size=size, bold=bold, italic=italic)
    p.paragraph_format.space_after = Pt(after)
    p.paragraph_format.line_spacing = 1.15
    return p


def title_page(doc):
    m = C.META
    centered(doc, m["title"], 17, True, 18)
    centered(doc, "A PROJECT REPORT", 13, True, 4)
    centered(doc, "Submitted in partial fulfilment of the requirements for the award of the degree of", 12, after=4, italic=True)
    centered(doc, m["degree"], 14, True, 2)
    centered(doc, "in", 12, after=2)
    centered(doc, m["branch"], 14, True, 16)
    centered(doc, "Submitted by", 12, after=4, italic=True)
    for s in m["students"]:
        centered(doc, s, 12, True, 2)
    centered(doc, "", after=10)
    centered(doc, "Under the guidance of", 12, after=4, italic=True)
    centered(doc, m["guide"], 12, True, 24)
    centered(doc, "[COLLEGE LOGO]", 11, after=24, italic=True)
    centered(doc, m["department"], 13, True, 2)
    centered(doc, m["college"], 13, True, 2)
    centered(doc, f"(Affiliated to {m['university']})", 12, after=2)
    centered(doc, m["place"], 12, after=2)
    centered(doc, m["year"], 12, True, 0)


def front_heading(doc, text):
    p = doc.add_paragraph(style="Heading 1")
    p.add_run(text)
    return p


def signatures(doc, left, right):
    t = doc.add_table(rows=1, cols=2)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for cell, lines in zip(t.rows[0].cells, (left, right)):
        cell.width = Cm(TEXT_WIDTH_CM / 2)
        cell.paragraphs[0].text = ""
        for i, ln in enumerate(lines):
            p = cell.paragraphs[0] if i == 0 else cell.add_paragraph()
            p.paragraph_format.line_spacing = 1.15
            p.paragraph_format.space_after = Pt(0)
            runs(p, ln, bold=(i == 1))


def prelims(doc):
    title_page(doc); page_break(doc)
    m = C.META
    front_heading(doc, "BONAFIDE CERTIFICATE")
    for t in C.BONAFIDE:
        para(doc, t)
    for _ in range(3):
        doc.add_paragraph()
    signatures(doc, ["SIGNATURE", m["hod"], "HEAD OF THE DEPARTMENT", "Department of Computer Science", "and Engineering"],
               ["SIGNATURE", "[GUIDE NAME]", "SUPERVISOR", "[DESIGNATION]", "Department of Computer Science and Engineering"])
    doc.add_paragraph()
    para(doc, "Submitted for the project viva-voce examination held on ____________________")
    doc.add_paragraph()
    signatures(doc, ["", "INTERNAL EXAMINER"], ["", "EXTERNAL EXAMINER"])
    page_break(doc)

    front_heading(doc, "DECLARATION")
    for t in C.DECLARATION:
        para(doc, t)
    doc.add_paragraph()
    para(doc, "Place: [CITY]", align=WD_ALIGN_PARAGRAPH.LEFT)
    para(doc, "Date: ____________", align=WD_ALIGN_PARAGRAPH.LEFT)
    for s in m["students"]:
        p = para(doc, s, align=WD_ALIGN_PARAGRAPH.RIGHT, bold=True)
        p.paragraph_format.space_after = Pt(0)
    page_break(doc)

    front_heading(doc, "ACKNOWLEDGEMENT")
    for t in C.ACKNOWLEDGEMENT:
        para(doc, t)
    page_break(doc)

    front_heading(doc, "ABSTRACT")
    for t in C.ABSTRACT:
        para(doc, t)
    page_break(doc)

    front_heading(doc, "TABLE OF CONTENTS")
    p = doc.add_paragraph()
    field(p, 'TOC \\o "1-2" \\h \\z \\u', "Right-click here and choose Update Field to build the table of contents.")
    page_break(doc)
    front_heading(doc, "LIST OF FIGURES")
    p = doc.add_paragraph()
    field(p, 'TOC \\h \\z \\t "Figure Caption,1"', "Right-click here and choose Update Field.")
    page_break(doc)
    front_heading(doc, "LIST OF TABLES")
    p = doc.add_paragraph()
    field(p, 'TOC \\h \\z \\t "Table Caption,1"', "Right-click here and choose Update Field.")
    page_break(doc)

    front_heading(doc, "LIST OF ABBREVIATIONS")
    table(doc, None, ["Abbreviation", "Expansion"], [list(a) for a in C.ABBREVIATIONS], [0.3, 0.7])


# ------------------------------------------------------------------ body blocks
def table(doc, caption, headers, rows, fracs):
    if caption:
        doc.add_paragraph(caption, style="Table Caption").paragraph_format.keep_with_next = True
    t = doc.add_table(rows=1 + len(rows), cols=len(headers))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    widths = [Cm(TEXT_WIDTH_CM * f) for f in fracs]
    for r_i, values in enumerate([headers] + rows):
        row = t.rows[r_i]
        for c_i, v in enumerate(values):
            cell = row.cells[c_i]
            cell.width = widths[c_i]
            p = cell.paragraphs[0]
            p.paragraph_format.line_spacing = 1.1
            p.paragraph_format.space_after = Pt(2)
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            runs(p, v, size=10.5, bold=(r_i == 0))
            if r_i == 0:
                shade(cell, "D9E2EC")
        if r_i == 0:
            trPr = row._tr.get_or_add_trPr()
            h = OxmlElement("w:tblHeader"); h.set(qn("w:val"), "true"); trPr.append(h)
    doc.add_paragraph().paragraph_format.space_after = Pt(4)


def body(doc):
    fig_n = tab_n = 0
    chap = "0"
    first = True
    for blk in C.CHAPTERS:
        kind = blk[0]
        if kind == "chapter":
            chap, fig_n, tab_n = blk[1], 0, 0
            if first:
                sec = doc.add_section(WD_SECTION.NEW_PAGE)
                sec.different_first_page_header_footer = False
                page_numbers(sec, "decimal", 1)
                first = False
            else:
                page_break(doc)
            p = doc.add_paragraph(style="Heading 1")
            p.add_run(f"CHAPTER {blk[1]}")
            p.add_run().add_break()
            p.add_run(blk[2])
        elif kind == "h2":
            doc.add_paragraph(blk[1], style="Heading 2")
        elif kind == "h3":
            doc.add_paragraph(blk[1], style="Heading 3")
        elif kind == "p":
            para(doc, blk[1])
        elif kind in ("bullets", "numbers"):
            style = "List Bullet" if kind == "bullets" else "List Number"
            for item in blk[1]:
                p = doc.add_paragraph(style=style)
                p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
                p.paragraph_format.space_after = Pt(3)
                runs(p, item)
            if kind == "numbers":
                restart_numbering(doc, blk[1])
        elif kind == "table":
            tab_n += 1
            table(doc, f"Table {chap}.{tab_n}  {blk[1]}", blk[2], blk[3], blk[4])
        elif kind == "fig":
            fig_n += 1
            p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.keep_with_next = True
            from PIL import Image as _I
            iw, ih = _I.open(FIG / blk[1]).size
            w_cm = TEXT_WIDTH_CM * blk[3]
            if w_cm * ih / iw > 21.0:  # keep tall screenshots on one page
                w_cm = 21.0 * iw / ih
            p.add_run().add_picture(str(FIG / blk[1]), width=Cm(w_cm))
            doc.add_paragraph(f"Figure {chap}.{fig_n}  {blk[2]}", style="Figure Caption")
        elif kind == "code":
            lines = blk[1].split("\n")
            for i, ln in enumerate(lines):
                p = doc.add_paragraph(ln or " ", style="Code Block")
                pPr = p._p.get_or_add_pPr()
                shd = OxmlElement("w:shd"); shd.set(qn("w:val"), "clear"); shd.set(qn("w:fill"), "F2F4F7"); pPr.append(shd)
                if i == len(lines) - 1:
                    p.paragraph_format.space_after = Pt(8)
        elif kind == "eq":
            p = para(doc, blk[1], align=WD_ALIGN_PARAGRAPH.CENTER, italic=True)
        elif kind == "note":
            p = para(doc, "To do: " + blk[1], align=WD_ALIGN_PARAGRAPH.LEFT, size=11, italic=True, color="7A4F01")
            border_box(p)

    page_break(doc)
    p = doc.add_paragraph(style="Heading 1"); p.add_run("REFERENCES")
    for i, ref in enumerate(C.REFERENCES, 1):
        p = para(doc, f"[{i}]  " + ref, align=WD_ALIGN_PARAGRAPH.LEFT)
        p.paragraph_format.left_indent = Cm(1.0)
        p.paragraph_format.first_line_indent = Cm(-1.0)
        p.paragraph_format.line_spacing = 1.15


_num_counter = [0]


def restart_numbering(doc, items):
    """Give every numbered list its own numbering instance so each restarts at 1."""
    numbering = doc.part.numbering_part.numbering_definitions._numbering
    style = doc.styles["List Number"]
    num_id_el = style.element.pPr.numPr.numId
    abstract = numbering.num_having_numId(num_id_el.val).abstractNumId.val
    num = numbering.add_num(abstract)
    lvl = num.add_lvlOverride(ilvl=0)
    lvl.add_startOverride(1)
    # apply to the last len(items) paragraphs
    for p in doc.paragraphs[-len(items):]:
        numPr = p._p.get_or_add_pPr().get_or_add_numPr()
        numPr.get_or_add_ilvl().val = 0
        numPr.get_or_add_numId().val = num.numId


def main():
    doc = Document()
    setup_styles(doc)
    s = doc.sections[0]
    s.page_width, s.page_height = Cm(21.0), Cm(29.7)
    s.left_margin, s.right_margin = Cm(3.5), Cm(2.5)
    s.top_margin, s.bottom_margin = Cm(2.5), Cm(2.5)
    page_numbers(s, "lowerRoman", 1)
    s.different_first_page_header_footer = True
    prelims(doc)
    body(doc)
    # ask Word to refresh the TOC / list fields when the file is opened
    settings = doc.settings.element
    uf = OxmlElement("w:updateFields"); uf.set(qn("w:val"), "true"); settings.append(uf)
    OUT.parent.mkdir(exist_ok=True)
    doc.save(OUT)
    print("wrote", OUT)


if __name__ == "__main__":
    main()
