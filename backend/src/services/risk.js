// AI suspicious-certificate check (requirement 6.10).
// An explainable rule-based expert system with fuzzy text matching: every point it raises has a
// plain-language reason. It is ADVISORY ONLY: it never approves, rejects or blocks a certificate;
// the admin makes the decision.
const config = require("../config");
const { query, one } = require("../db");

const LABELS = { studentName: "Student name", studentId: "Student ID", course: "Course", academicYear: "Academic year", result: "Result" };

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const compact = (s) => norm(s).replace(/ /g, "");

/** Similarity 0..1 (Dice coefficient over character bigrams), robust to OCR noise and spacing. */
function similarity(a, b) {
  const x = compact(a), y = compact(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  const grams = (s) => { const m = new Map(); for (let i = 0; i < s.length - 1; i++) { const g = s.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; };
  const gx = grams(x), gy = grams(y);
  let inter = 0;
  for (const [g, n] of gx) inter += Math.min(n, gy.get(g) || 0);
  return (2 * inter) / Math.max(1, x.length - 1 + y.length - 1);
}

function parseYears(text) {
  const m = String(text).match(/^((?:19|20)\d{2})(?:[-\/]((?:19|20)?\d{2}))?$/);
  if (!m) return null;
  const start = Number(m[1]);
  let end = m[2] ? Number(m[2]) : start;
  if (m[2] && m[2].length === 2) end = Math.floor(start / 100) * 100 + end;
  return { start, end };
}

const EXPECTED_YEARS = [
  [/\b(b\.?\s?tech|b\.?\s?e|bachelor of (engineering|technology))\b/i, 4, "B.Tech / B.E."],
  [/\b(m\.?\s?tech|m\.?\s?e|mba|mca|m\.?\s?sc|m\.?\s?com|m\.?\s?a)\b/i, 2, "this master's programme"],
  [/\b(b\.?\s?sc|b\.?\s?com|b\.?\s?a|bca|bba)\b/i, 3, "this bachelor's programme"],
];

/**
 * @param fields       the details the faculty entered / corrected
 * @param ocr          stored OCR result ({ fields, signals, engine }) or null
 * @param certificateId this certificate's DB id (excluded from duplicate checks)
 * @param sourceSha    SHA-256 of the uploaded file
 * @param replacesId   for corrections: the certificate being replaced (not a duplicate)
 * @returns {{ level: 'low'|'medium'|'high', reasons: [{ code, severity, message }] }}
 */
async function assess({ fields, ocr, certificateId = null, sourceSha = null, replacesId = null }) {
  const reasons = [];
  const add = (code, severity, message) => reasons.push({ code, severity, message });
  const exclude = [certificateId || 0, replacesId || 0];

  // 1. Mismatched student details ------------------------------------------------------
  const student = await one("SELECT name FROM students WHERE student_id = ?", [fields.studentId]);
  if (student && similarity(student.name, fields.studentName) < 0.85) {
    if (replacesId)
      add("student_name_changed", "medium", `This correction changes the student's name from "${student.name}" to "${fields.studentName}".`);
    else
      add("student_name_mismatch", "high",
        `Student ID ${fields.studentId} is already registered as "${student.name}", but this certificate says "${fields.studentName}".`);
  }

  const readable = ocr && ocr.signals?.hasText;
  if (readable) {
    for (const key of Object.keys(LABELS)) {
      const read = ocr.fields?.[key];
      if (!read?.found || read.confidence < 0.5) continue;
      const sim = key === "studentId" || key === "academicYear"
        ? (compact(read.value) === compact(fields[key]) ? 1 : 0)
        : similarity(read.value, fields[key]);
      if (sim < 0.8) {
        const severity = key === "studentName" || key === "studentId" || key === "result" ? "high" : "medium";
        add(`${key}_differs_from_document`, severity,
          `${LABELS[key]} entered ("${fields[key]}") differs from what was read on the certificate ("${read.value}").`);
      }
    }
  }

  // 2. Duplicate certificates ----------------------------------------------------------
  const dups = await query(
    `SELECT id, cert_id, status, course FROM certificates
     WHERE student_id = ? AND academic_year = ? AND id NOT IN (?) AND replaced_by_id IS NULL
       AND status IN ('pending_approval','issuing','issued')`,
    [fields.studentId, fields.academicYear, exclude]
  );
  for (const d of dups.filter((d) => similarity(d.course, fields.course) >= 0.9)) {
    add("duplicate_certificate", "high",
      `Possible duplicate: ${d.cert_id || `submission #${d.id}`} (${d.status.replace("_", " ")}) has the same student, course and academic year.`);
  }
  if (sourceSha) {
    const same = await one(
      `SELECT c.id, c.cert_id, c.status FROM certificate_files f JOIN certificates c ON c.id = f.certificate_id
       WHERE f.kind = 'source' AND f.sha256 = ? AND c.id NOT IN (?) AND c.status NOT IN ('rejected','draft')
       ORDER BY c.id DESC LIMIT 1`,
      [sourceSha, exclude]
    );
    if (same) add("duplicate_file", "high", `The same file was already submitted as ${same.cert_id || `submission #${same.id}`} (${same.status.replace("_", " ")}).`);
  }

  // 3. Unusual dates -------------------------------------------------------------------
  const years = parseYears(fields.academicYear);
  const now = new Date().getFullYear();
  if (years) {
    if (years.end < years.start) add("year_order", "high", `Academic year ${fields.academicYear} ends before it starts.`);
    else {
      if (years.end > now + 1) add("year_future", "high", `Academic year ${fields.academicYear} is in the future.`);
      else if (years.end > now) add("year_not_finished", "medium", `Academic year ${fields.academicYear} ends after the current year; the course may not be finished yet.`);
      if (years.end - years.start > 6) add("year_span", "medium", `Academic year ${fields.academicYear} spans ${years.end - years.start} years, which is unusual.`);
      if (years.start < 1950) add("year_old", "medium", `Academic year ${fields.academicYear} is unusually old.`);
      const exp = EXPECTED_YEARS.find(([re]) => re.test(fields.course));
      if (exp && years.end !== years.start && years.end - years.start !== exp[1])
        add("duration_unusual", "low", `${exp[2]} normally takes ${exp[1]} years, but ${fields.academicYear} is ${years.end - years.start}.`);
    }
  }

  // 4. Missing fields ------------------------------------------------------------------
  if (!ocr || ocr.engine === "failed" || !ocr.signals?.hasText) {
    add("unreadable", "medium", "The uploaded certificate could not be read, so its details could not be compared with the file. Check it by eye.");
  } else {
    for (const key of Object.keys(LABELS)) {
      if (!ocr.fields?.[key]?.found) add(`${key}_missing_on_document`, "low", `${LABELS[key]} could not be found on the uploaded certificate.`);
    }
  }

  // 5. Differences from the institution's certificate format -----------------------------
  if (readable) {
    if (!ocr.signals.institutionNameFound)
      add("institution_missing", "medium", `The institution name "${config.institutionName}" does not appear on the certificate.`);
    if (!ocr.signals.certifyWordingFound)
      add("wording_unusual", "low", "The certificate does not use the institution's usual certifying wording.");
    if (ocr.signals.pageCount > 2) add("page_count", "low", `The certificate has ${ocr.signals.pageCount} pages; certificates are normally one page.`);
  }
  if (config.studentIdPattern && !config.studentIdPattern.test(fields.studentId))
    add("student_id_format", "medium", `Student ID ${fields.studentId} does not follow the institution's ID format.`);
  const gpa = fields.result.match(/\b(?:c?gpa|sgpa|cpi)\s*[:\-]?\s*(\d+(?:\.\d+)?)/i);
  const pct = fields.result.match(/(\d+(?:\.\d+)?)\s*%/);
  if ((gpa && Number(gpa[1]) > 10) || (pct && Number(pct[1]) > 100))
    add("result_out_of_range", "high", `Result "${fields.result}" is outside the possible range.`);

  const level = reasons.some((r) => r.severity === "high") ? "high"
    : reasons.some((r) => r.severity === "medium") || reasons.filter((r) => r.severity === "low").length >= 3 ? "medium"
    : "low";
  const order = { high: 0, medium: 1, low: 2 };
  reasons.sort((a, b) => order[a.severity] - order[b.severity]);
  return { level, reasons };
}

module.exports = { assess, similarity, parseYears };
