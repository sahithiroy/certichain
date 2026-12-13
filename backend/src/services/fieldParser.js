// Finds student name, student ID, course, academic year and result in OCR text lines.
// Each field gets a confidence (0-1) = how sure the match is (label > wording > loose pattern)
// multiplied by the OCR confidence of the line it came from. Faculty always review the values.

const FIELDS = ["studentName", "studentId", "course", "academicYear", "result"];

const DEGREE_RE = /\b(B\.?\s?Tech|M\.?\s?Tech|B\.?\s?E\b|M\.?\s?E\b|B\.?\s?Sc|M\.?\s?Sc|B\.?\s?Com|M\.?\s?Com|B\.?\s?A\b|M\.?\s?A\b|BBA|MBA|MCA|BCA|Ph\.?\s?D|Bachelor|Master|Diploma|Post\s?Graduate|Certificate\s+(?:in|course))/i;
const NAME_RE = /^[A-Za-z][A-Za-z.' -]{1,80}$/;
const STOP_AFTER_NAME = /\s+(?:s\/o|d\/o|son of|daughter of|has|bearing|with|roll|reg|of the|for)\b.*$/i;

const clean = (s) => String(s || "").replace(/\s+/g, " ").replace(/^[\s:;,.\-–]+|[\s:;,\-–]+$/g, "").trim();
const lineConf = (l) => (l?.confidence ?? 0) / 100;

function cleanName(raw) {
  const v = clean(String(raw).replace(STOP_AFTER_NAME, "")).replace(/^(mr|ms|mrs|miss|shri|smt|kumari)\.?\s+/i, "");
  if (!NAME_RE.test(v) || v.split(" ").length > 6) return null;
  // OCR often gives ALL CAPS: convert to Title Case for display
  return v === v.toUpperCase() ? v.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()) : v;
}

function cleanCourse(raw) {
  const v = clean(String(raw).replace(/\s+(?:with|in the academic|during|securing|and has)\b.*$/i, ""));
  if (/^(?:the\s+)?(?:degree|course|programme|program)(?:\s+(?:of|in))?$/i.test(v)) return null; // wording, not a course
  return v.length >= 2 && v.length <= 160 ? v : null;
}

/** Returns the remainder of a line after a pattern, or the next non-empty line when nothing follows. */
function afterPhrase(lines, i, re) {
  const m = lines[i].text.match(re);
  if (!m) return null;
  const rest = clean(lines[i].text.slice(m.index + m[0].length));
  if (rest) return { value: rest, line: lines[i] };
  const next = lines.slice(i + 1).find((l) => clean(l.text));
  return next ? { value: clean(next.text), line: next } : null;
}

function findStudentId(lines) {
  // whole keywords only, longest first ("register" must not match as "reg" + "ister")
  const label = /\b(?:roll|registration|register|reg|enrol?l?ment|student\s*id|hall\s*ticket|usn|prn|admission)\b\.?\s*(?:no\b\.?|number|#|id\b)?\s*[:.\-]?\s*([A-Z0-9][A-Z0-9\-\/]{3,39})\b/i;
  for (const l of lines) {
    const m = l.text.match(label);
    if (m && /\d/.test(m[1])) return { value: m[1].toUpperCase(), confidence: 1.0 * lineConf(l) };
  }
  for (const l of lines) {
    const m = l.text.match(/\b(\d{2}[A-Z]{2,5}\d{2,5})\b/);
    if (m) return { value: m[1], confidence: 0.6 * lineConf(l) };
  }
  return null;
}

function findName(lines) {
  const label = /\b(?:name(?:\s+of\s+(?:the\s+)?(?:student|candidate))?|student\s+name|awarded\s+to|presented\s+to|conferred\s+(?:up)?on)\s*[:\-]\s*/i;
  for (let i = 0; i < lines.length; i++) {
    const hit = afterPhrase(lines, i, label);
    const name = hit && cleanName(hit.value);
    if (name) return { value: name, confidence: 0.95 * lineConf(hit.line) };
  }
  for (let i = 0; i < lines.length; i++) {
    const hit = afterPhrase(lines, i, /\b(?:certify|certified)\s+that\b\s*/i);
    const name = hit && cleanName(hit.value);
    if (name) return { value: name, confidence: 0.9 * lineConf(hit.line) };
  }
  return null;
}

function findCourse(lines) {
  const label = /\b(?:course|programme|program|degree|branch|discipline)\s*(?:name)?\s*[:\-]\s*/i;
  for (let i = 0; i < lines.length; i++) {
    const hit = afterPhrase(lines, i, label);
    const course = hit && cleanCourse(hit.value);
    if (course) return { value: course, confidence: 1.0 * lineConf(hit.line) };
  }
  // longest wording first: "completed the degree of X" must give X, not "degree of X"
  const wording = /\b(?:(?:completed\s+the\s+)?(?:degree|course|programme|program)\s+(?:of|in)|award(?:ed)?\s+of\s+the\s+degree(?:\s+of)?|completed\s+the)\b\s*/i;
  for (let i = 0; i < lines.length; i++) {
    const hit = afterPhrase(lines, i, wording);
    const course = hit && cleanCourse(hit.value);
    if (course) return { value: course, confidence: 0.85 * lineConf(hit.line) };
  }
  for (const l of lines) {
    const m = l.text.match(DEGREE_RE);
    if (m) {
      const course = cleanCourse(l.text.slice(m.index));
      if (course) return { value: course, confidence: 0.6 * lineConf(l) };
    }
  }
  return null;
}

function findYear(lines) {
  const range = /\b((?:19|20)\d{2})\s*(?:-|–|—|\/|to)\s*((?:19|20)?\d{2})\b/i;
  for (const l of lines) {
    const m = l.text.match(range);
    if (m) {
      const labelled = /academic\s+year|batch|session|year\s+of\s+(?:study|passing)/i.test(l.text);
      return { value: `${m[1]}-${m[2]}`, confidence: (labelled ? 1.0 : 0.8) * lineConf(l) };
    }
  }
  for (const l of lines) {
    const m = l.text.match(/\b(?:year(?:\s+of\s+passing)?|passed\s+in|session)\s*[:\-]?\s*((?:19|20)\d{2})\b/i);
    if (m) return { value: m[1], confidence: 0.7 * lineConf(l) };
  }
  return null;
}

function findResult(lines) {
  const cls = /\b(first\s+class(?:\s+with\s+distinction)?|second\s+class|third\s+class|pass\s+class|first\s+division|second\s+division|distinction|outstanding)\b/i;
  const grade = /\b(c?gpa|sgpa|cpi|percentage|aggregate)\s*(?:of)?\s*[:\-]?\s*(\d{1,3}(?:\.\d{1,2})?)\s*(%|\/\s*10)?/i;
  const percent = /\b(\d{1,3}(?:\.\d{1,2})?)\s*%/;
  for (const l of lines) {
    const c = l.text.match(cls), g = l.text.match(grade), p = l.text.match(percent);
    const gradeText = g ? `${g[1].toUpperCase()} ${g[2]}${g[3] ? g[3].replace(/\s/g, "") : ""}` : p ? `${p[1]}%` : null;
    if (c || gradeText) {
      const clsText = c ? c[1].toLowerCase().replace(/\b[a-z]/g, (x) => x.toUpperCase()).replace(/\bWith\b/, "with") : null;
      const value = clsText && gradeText ? `${clsText} (${gradeText})` : clsText || gradeText;
      return { value, confidence: (c && gradeText ? 0.9 : 0.8) * lineConf(l) };
    }
  }
  return null;
}

const FINDERS = { studentName: findName, studentId: findStudentId, course: findCourse, academicYear: findYear, result: findResult };

/** @param lines [{ text, confidence (0-100) }] -> { field: { value, confidence (0-1), found } } */
function parseFields(lines) {
  const out = {};
  for (const key of FIELDS) {
    const hit = lines.length ? FINDERS[key](lines) : null;
    out[key] = hit ? { value: hit.value, confidence: Math.round(hit.confidence * 100) / 100, found: true } : { value: "", confidence: 0, found: false };
  }
  return out;
}

module.exports = { parseFields, FIELDS };
