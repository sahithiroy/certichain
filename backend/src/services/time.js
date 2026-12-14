// Dates in the institution's time zone. Timestamps are stored in UTC; reports, filters and the
// dashboard work in local calendar days (config.timeZone, e.g. Asia/Kolkata).
const config = require("../config");
const { badRequest } = require("../errors");

const dateFmt = () => new Intl.DateTimeFormat("en-CA", { timeZone: config.timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
const partsFmt = () => new Intl.DateTimeFormat("en-CA", {
  timeZone: config.timeZone, hourCycle: "h23",
  year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
});

/** YYYY-MM-DD of an instant, in the institution's time zone. */
const localDate = (d) => dateFmt().format(new Date(d));

/** "YYYY-MM-DD HH:MM" of an instant, in the institution's time zone. */
function localDateTime(d) {
  if (!d) return "";
  const p = Object.fromEntries(partsFmt().formatToParts(new Date(d)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
}

/** Offset of the time zone from UTC at the given instant, in milliseconds. */
function offsetAt(ms) {
  const p = Object.fromEntries(partsFmt().formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return asUtc - Math.floor(ms / 1000) * 1000;
}

/** The UTC instant at which a local calendar day starts. */
function dayStartUtc(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d);
  let t = guess - offsetAt(guess);
  t = guess - offsetAt(t); // second pass handles a daylight-saving change near midnight
  return new Date(t);
}

const isDate = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z"));

function addDays(dateStr, n) {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const today = () => localDate(new Date());

/**
 * Validates an optional from/to pair of local dates (YYYY-MM-DD), or `days` meaning "the last N
 * days up to today". Returns UTC bounds: start of `from` (inclusive) and start of the day after
 * `to` (exclusive).
 */
function range({ from, to, days: lastDays } = {}, { defaultDays = null, maxDays = 1100 } = {}) {
  if (lastDays != null && lastDays !== "") {
    const n = Number(lastDays);
    if (!Number.isInteger(n) || n < 1 || n > maxDays) throw badRequest(`days must be a whole number from 1 to ${maxDays}`);
    if (!from) defaultDays = n;
  }
  if (from && !isDate(from)) throw badRequest("from must be a date (YYYY-MM-DD)");
  if (to && !isDate(to)) throw badRequest("to must be a date (YYYY-MM-DD)");
  if (!from && !to && !defaultDays) return { from: null, to: null, start: null, end: null };
  const toDate = to || today();
  const fromDate = from || addDays(toDate, -((defaultDays || 30) - 1));
  if (fromDate > toDate) throw badRequest("The start date must be on or before the end date");
  const days = (Date.parse(toDate) - Date.parse(fromDate)) / 86400000 + 1;
  if (days > maxDays) throw badRequest(`Choose a period of at most ${maxDays} days`);
  return { from: fromDate, to: toDate, start: dayStartUtc(fromDate), end: dayStartUtc(addDays(toDate, 1)), days };
}

/** Every local date from `from` to `to`, inclusive. */
function eachDay(from, to) {
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

module.exports = { localDate, localDateTime, dayStartUtc, addDays, today, range, eachDay, isDate };
