// Admin dashboard figures (requirement 6.12): totals, date-wise and course-wise summaries.
// Day boundaries follow the institution's time zone. Counts are grouped in SQL into 15-minute UTC
// slots and the slots are assigned to local days here, which is exact for every real time zone.
const { query, one } = require("../db");
const time = require("./time");

const SLOT = 900; // seconds
const slotDay = (slot) => time.localDate(new Date(slot * SLOT * 1000));

const ISSUED_STATUSES = "('issued','revoked','superseded')";

/** Counts `col` events per (local day, course) between the range bounds. */
async function perDay(table, col, { start, end, course }, extraWhere = "") {
  const where = [`${col} >= ? AND ${col} < ?`];
  const params = [start, end];
  if (extraWhere) where.push(extraWhere);
  if (course) { where.push("c.course = ?"); params.push(course); }
  return query(
    `SELECT c.course, FLOOR(UNIX_TIMESTAMP(${col}) / ${SLOT}) AS slot, COUNT(*) AS n
     FROM ${table} WHERE ${where.join(" AND ")} GROUP BY c.course, slot`,
    params);
}

async function totals(course) {
  const cWhere = course ? "AND course = ?" : "";
  const cParams = course ? [course] : [];
  const c = await one(
    `SELECT
       COALESCE(SUM(issued_at IS NOT NULL), 0) AS issued,
       COALESCE(SUM(status = 'issued'), 0) AS active,
       COALESCE(SUM(status = 'revoked'), 0) AS revoked,
       COALESCE(SUM(status = 'superseded'), 0) AS superseded,
       COALESCE(SUM(status = 'pending_approval'), 0) AS pending,
       COALESCE(SUM(status = 'rejected'), 0) AS rejected
     FROM certificates WHERE status <> 'draft' ${cWhere}`, cParams);
  const v = await one(
    `SELECT COUNT(*) AS verifications,
            COALESCE(SUM(v.result = 'valid'), 0) AS valid,
            COALESCE(SUM(v.result = 'hash_mismatch'), 0) AS mismatched,
            COALESCE(SUM(v.result = 'not_found'), 0) AS not_found,
            COUNT(DISTINCT v.certificate_id) AS certificates_verified
     FROM verification_logs v ${course ? "JOIN certificates c ON c.id = v.certificate_id WHERE c.course = ?" : ""}`, cParams);
  const oldest = await one(
    `SELECT MIN(submitted_at) AS oldest FROM certificates WHERE status = 'pending_approval' ${cWhere}`, cParams);
  const num = (o) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, Number(x)]));
  return { ...num(c), ...num(v), oldestPendingAt: oldest.oldest };
}

/**
 * @param from,to  local dates (YYYY-MM-DD), or days = the last N days; default: the last 30 days
 * @param course   optional exact course name
 */
async function summary({ from, to, days, course } = {}) {
  const r = time.range({ from, to, days }, { defaultDays: 30, maxDays: 1100 });
  const opts = { start: r.start, end: r.end, course: course || null };

  const [submitted, issued, reissued, revoked, rejected, verif, pendingByCourse, courses, all] = await Promise.all([
    perDay("certificates c", "c.submitted_at", opts, "c.status <> 'draft'"),
    perDay("certificates c", "c.issued_at", opts, `c.status IN ${ISSUED_STATUSES}`),
    perDay("certificates c", "c.issued_at", opts, `c.status IN ${ISSUED_STATUSES} AND c.replaces_id IS NOT NULL`),
    perDay("certificates c", "c.revoked_at", opts),
    perDay("certificates c", "c.decided_at", opts, "c.status = 'rejected'"),
    query(
      `SELECT c.course, FLOOR(UNIX_TIMESTAMP(v.created_at) / ${SLOT}) AS slot, v.result, v.method, COUNT(*) AS n
       FROM verification_logs v LEFT JOIN certificates c ON c.id = v.certificate_id
       WHERE v.created_at >= ? AND v.created_at < ? ${course ? "AND c.course = ?" : ""}
       GROUP BY c.course, slot, v.result, v.method`,
      course ? [r.start, r.end, course] : [r.start, r.end]),
    query(`SELECT course, COUNT(*) AS n FROM certificates WHERE status = 'pending_approval' ${course ? "AND course = ?" : ""} GROUP BY course`,
      course ? [course] : []),
    query("SELECT DISTINCT course FROM certificates WHERE status <> 'draft' ORDER BY course"),
    totals(course),
  ]);

  const dayMap = Object.fromEntries(time.eachDay(r.from, r.to).map((d) => [d, {
    date: d, submitted: 0, issued: 0, reissued: 0, revoked: 0, rejected: 0, verifications: 0, valid: 0, mismatched: 0, notFound: 0,
  }]));
  const byCourse = {};
  const courseRow = (name) => (byCourse[name] ??= {
    course: name, submitted: 0, issued: 0, reissued: 0, revoked: 0, rejected: 0, pending: 0, verifications: 0, mismatched: 0,
  });
  const period = { submitted: 0, issued: 0, reissued: 0, revoked: 0, rejected: 0, verifications: 0, valid: 0, mismatched: 0, notFound: 0 };
  const methods = { qr: 0, link: 0, id: 0, pdf_upload: 0 };
  const results = { valid: 0, hash_mismatch: 0, revoked: 0, superseded: 0, not_found: 0 };

  const add = (rows, key) => {
    for (const row of rows) {
      const day = dayMap[slotDay(row.slot)];
      if (!day) continue; // outside the local-day range (slot boundary)
      const n = Number(row.n);
      day[key] += n;
      period[key] += n;
      courseRow(row.course)[key] += n;
    }
  };
  add(submitted, "submitted");
  add(issued, "issued");
  add(reissued, "reissued");
  add(revoked, "revoked");
  add(rejected, "rejected");

  for (const row of verif) {
    const day = dayMap[slotDay(row.slot)];
    if (!day) continue;
    const n = Number(row.n);
    day.verifications += n;
    period.verifications += n;
    methods[row.method] += n;
    results[row.result] += n;
    if (row.result === "valid") { day.valid += n; period.valid += n; }
    if (row.result === "hash_mismatch") { day.mismatched += n; period.mismatched += n; }
    if (row.result === "not_found") { day.notFound += n; period.notFound += n; }
    if (row.course) { // "not found" checks have no course
      const c = courseRow(row.course);
      c.verifications += n;
      if (row.result === "hash_mismatch") c.mismatched += n;
    }
  }
  for (const row of pendingByCourse) courseRow(row.course).pending = Number(row.n);

  return {
    from: r.from, to: r.to, course: course || null, timeZone: require("../config").timeZone,
    totals: all,
    period: { ...period, methods, results },
    daily: Object.values(dayMap),
    courses: Object.values(byCourse).sort((a, b) => b.issued - a.issued || a.course.localeCompare(b.course)),
    courseOptions: courses.map((c) => c.course),
  };
}

module.exports = { summary, totals };
