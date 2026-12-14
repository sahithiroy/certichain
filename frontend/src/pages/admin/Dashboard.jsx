import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, downloadFile } from "../../lib/api";
import { useLoad } from "../../lib/useLoad";
import ColumnChart from "../../components/ColumnChart";
import { ErrorText, Loading, fmtDate, fmtDateTime } from "../../components/ui";

const PERIODS = [["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 90 days"], ["365", "Last 12 months"], ["custom", "Custom dates"]];
const METHOD = { qr: "QR scan", link: "Shared link", id: "Certificate ID", pdf_upload: "PDF upload" };
const RESULT = { valid: "Valid", hash_mismatch: "Hash mismatch", revoked: "Revoked", superseded: "Superseded", not_found: "Not found" };
const REPORTS = [
  ["daily", "Date-wise summary"], ["courses", "Course-wise summary"], ["certificates", "Certificates"],
  ["verifications", "Verification history"], ["audit", "Audit log"],
];

const shortDay = (s) => new Date(s + "T00:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" });

/** Groups daily rows into weeks or months when the period is long, so columns stay readable. */
function bucket(daily, key) {
  const size = daily.length <= 45 ? 1 : daily.length <= 200 ? 7 : 0;
  if (size === 1) return daily.map((d) => ({ label: shortDay(d.date), tip: fmtDate(d.date), value: d[key] }));
  const groups = new Map();
  daily.forEach((d, i) => {
    const k = size ? `w${Math.floor(i / size)}` : d.date.slice(0, 7);
    const g = groups.get(k) || { first: d.date, last: d.date, value: 0 };
    g.last = d.date;
    g.value += d[key];
    groups.set(k, g);
  });
  return [...groups.values()].map((g) => size
    ? { label: shortDay(g.first), tip: `Week of ${fmtDate(g.first)} – ${fmtDate(g.last)}`, value: g.value }
    : {
      label: new Date(g.first + "T00:00:00").toLocaleDateString(undefined, { month: "short" }),
      tip: new Date(g.first + "T00:00:00").toLocaleDateString(undefined, { month: "long", year: "numeric" }), value: g.value,
    });
}

export default function Dashboard() {
  const [params, setParams] = useSearchParams();
  const period = params.get("period") || "30";
  const course = params.get("course") || "";
  const from = params.get("from") || "";
  const to = params.get("to") || "";

  const query = useMemo(() => {
    const q = new URLSearchParams();
    if (period === "custom") {
      if (from) q.set("from", from);
      if (to) q.set("to", to);
    } else {
      q.set("days", period); // the server counts days in the institution's time zone
    }
    if (course) q.set("course", course);
    return q.toString();
  }, [period, course, from, to]);

  const { data, error, loading } = useLoad(() => api(`/api/admin/analytics?${query}`), [query]);

  const update = (next) => {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p, { replace: true });
  };

  return (
    <div className="stack">
      <div className="row between">
        <h1>Dashboard</h1>
        {data && <span className="muted small">Days follow {data.timeZone} time</span>}
      </div>

      <div className="row filters" role="group" aria-label="Filters">
        <select value={period} onChange={(e) => update({ period: e.target.value === "30" ? "" : e.target.value })} aria-label="Period">
          {PERIODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        {period === "custom" && (
          <>
            <input type="date" value={from} max={to || undefined} onChange={(e) => update({ from: e.target.value })} aria-label="From" />
            <span className="muted">to</span>
            <input type="date" value={to} min={from || undefined} onChange={(e) => update({ to: e.target.value })} aria-label="To" />
          </>
        )}
        <select value={course} onChange={(e) => update({ course: e.target.value })} aria-label="Course">
          <option value="">All courses</option>
          {(data?.courseOptions || []).map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <ErrorText error={error} />
      {loading && !data && <Loading />}
      {data && <DashboardBody d={data} query={query} />}
    </div>
  );
}

function DashboardBody({ d, query }) {
  const t = d.totals, p = d.period;
  const [showTable, setShowTable] = useState(false);
  const periodLabel = d.from === d.to ? fmtDate(d.from) : `${fmtDate(d.from)} – ${fmtDate(d.to)}`;
  const methodMax = Math.max(1, ...Object.values(p.methods));
  const resultMax = Math.max(1, ...Object.values(p.results));

  return (
    <>
      <section aria-label="Totals">
        <div className="kpis">
          <Kpi label="Certificates issued" value={t.issued} sub={`${p.issued} in period · ${t.active} active now`} to="/admin/certificates?status=issued" />
          <Kpi label="Verifications" value={t.verifications} sub={`${p.verifications} in period · ${t.certificates_verified} certificates`} to="/admin/history" />
          <Kpi label="Revoked" value={t.revoked} sub={`${p.revoked} in period · ${t.superseded} superseded`} to="/admin/certificates?status=revoked" />
          <Kpi label="Hash mismatches" value={t.mismatched} sub={`${p.mismatched} in period`} to="/admin/history?result=hash_mismatch" />
          <Kpi label="Pending approval" value={t.pending}
            sub={t.oldestPendingAt ? `oldest waiting since ${fmtDate(t.oldestPendingAt)}` : "nothing waiting"} to="/admin" />
        </div>
        <p className="muted small kpi-note">
          Large numbers are all-time totals{d.course ? ` for ${d.course}` : ""}. “In period” covers {periodLabel}.
          A hash mismatch means an uploaded PDF differed from the registered file; it is not proof of fraud.
        </p>
      </section>

      <div className="two-col">
        <section className="card">
          <h2>Certificates issued</h2>
          <p className="muted small">{p.issued} in period · {p.reissued} of them corrections</p>
          <ColumnChart data={bucket(d.daily, "issued")} title="Certificates issued over the period" unit="issued" />
        </section>
        <section className="card">
          <h2>Verifications</h2>
          <p className="muted small">{p.verifications} in period · {p.mismatched} hash mismatches · {p.notFound} not found</p>
          <ColumnChart data={bucket(d.daily, "verifications")} title="Verifications over the period" unit="checks" />
        </section>
      </div>

      <section className="card">
        <div className="row between">
          <h2>Date-wise summary</h2>
          <button className="btn small secondary" onClick={() => setShowTable((s) => !s)} aria-expanded={showTable}>
            {showTable ? "Hide table" : "Show as table"}
          </button>
        </div>
        {showTable && (
          <div className="table-wrap">
            <table className="log num">
              <thead>
                <tr><th>Date</th><th>Submitted</th><th>Issued</th><th>Corrections</th><th>Revoked</th><th>Rejected</th><th>Verifications</th><th>Mismatches</th><th>Not found</th></tr>
              </thead>
              <tbody>
                {[...d.daily].reverse().map((r) => (
                  <tr key={r.date}>
                    <td>{fmtDate(r.date)}</td><td>{r.submitted}</td><td>{r.issued}</td><td>{r.reissued}</td><td>{r.revoked}</td>
                    <td>{r.rejected}</td><td>{r.verifications}</td><td>{r.mismatched}</td><td>{r.notFound}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!showTable && <p className="muted small">One row per day for the selected period. Also available as a CSV download below.</p>}
      </section>

      <div className="two-col">
        <section className="card">
          <h2>How certificates were verified</h2>
          <BarList rows={Object.entries(p.methods).map(([k, v]) => [METHOD[k], v])} max={methodMax} />
        </section>
        <section className="card">
          <h2>Verification results</h2>
          <BarList rows={Object.entries(p.results).map(([k, v]) => [RESULT[k], v])} max={resultMax} />
        </section>
      </div>

      <section className="card">
        <h2>Course-wise summary</h2>
        {d.courses.length === 0 ? <p className="muted">No activity in this period.</p> : (
          <div className="table-wrap">
            <table className="log num">
              <thead>
                <tr><th>Course</th><th>Submitted</th><th>Issued</th><th>Corrections</th><th>Revoked</th><th>Rejected</th><th>Pending now</th><th>Verifications</th><th>Mismatches</th></tr>
              </thead>
              <tbody>
                {d.courses.map((c) => (
                  <tr key={c.course}>
                    <td><Link to={`/admin/certificates?course=${encodeURIComponent(c.course)}`}>{c.course}</Link></td>
                    <td>{c.submitted}</td><td>{c.issued}</td><td>{c.reissued}</td><td>{c.revoked}</td><td>{c.rejected}</td>
                    <td>{c.pending}</td><td>{c.verifications}</td><td>{c.mismatched}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Downloads query={query} />
    </>
  );
}

function Kpi({ label, value, sub, to }) {
  return (
    <Link to={to} className="kpi">
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{value.toLocaleString()}</span>
      <span className="kpi-sub">{sub}</span>
    </Link>
  );
}

/** Horizontal bars, one series: the row label carries identity, the number sits at the bar's end. */
function BarList({ rows, max }) {
  return (
    <ul className="plain bar-list">
      {rows.map(([label, v]) => (
        <li key={label}>
          <span className="bar-label">{label}</span>
          <span className="bar-track">{v > 0 && <span className="bar" style={{ width: `max(2px, ${(v / max) * 100}%)` }} />}</span>
          <span className="bar-value">{v.toLocaleString()}</span>
        </li>
      ))}
    </ul>
  );
}

function Downloads({ query }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const get = async (kind) => {
    setBusy(kind);
    setError(null);
    try {
      await downloadFile(`/api/admin/reports/${kind}.csv?${query}`, `certichain-${kind}.csv`);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(null);
    }
  };
  return (
    <section className="card">
      <h2>Download reports</h2>
      <p className="muted small">
        CSV files for the selected period and course. The certificates report lists certificates submitted in the period;
        times are in the institution's time zone. Downloads are recorded in the audit log.
      </p>
      <div className="row">
        {REPORTS.map(([k, l]) => (
          <button key={k} className="btn small secondary" onClick={() => get(k)} disabled={!!busy}>
            {busy === k ? "Preparing…" : `${l} (CSV)`}
          </button>
        ))}
      </div>
      <ErrorText error={error} />
      <p className="muted small">Generated {fmtDateTime(new Date())}</p>
    </section>
  );
}
