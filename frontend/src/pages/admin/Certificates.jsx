import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, downloadFile } from "../../lib/api";
import { useLoad } from "../../lib/useLoad";
import CertTable from "../../components/CertTable";
import { Empty, ErrorText, Loading } from "../../components/ui";

const STATUSES = [
  ["", "All statuses"], ["pending_approval", "Pending approval"], ["issued", "Issued"], ["rejected", "Rejected"],
  ["revoked", "Revoked"], ["superseded", "Superseded"],
];
const RISKS = [["", "Any AI risk"], ["high", "High risk"], ["medium", "Medium risk"], ["low", "Low risk"]];
const FILTERS = ["status", "course", "risk", "from", "to"];

export default function Certificates() {
  const [params, setParams] = useSearchParams();
  const f = Object.fromEntries(FILTERS.map((k) => [k, params.get(k) || ""]));
  const search = params.get("q") || "";
  const [q, setQ] = useState(search);
  const [dlError, setDlError] = useState(null);
  const courses = useLoad(() => api("/api/admin/courses"));

  const qs = new URLSearchParams();
  FILTERS.forEach((k) => f[k] && qs.set(k, f[k]));
  if (search) qs.set("search", search);
  const key = qs.toString();
  const list = useLoad(() => api(`/api/admin/certificates?${key}${key ? "&" : ""}limit=500`), [key]);

  const update = (next) => {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p, { replace: true });
  };
  const active = FILTERS.some((k) => f[k]) || search;

  return (
    <div className="stack">
      <div className="row between">
        <h1>Certificates</h1>
        <button className="btn small secondary" onClick={() => downloadFile(`/api/admin/reports/certificates.csv?${key}`, "certichain-certificates.csv").catch(setDlError)}>
          Download CSV
        </button>
      </div>
      <ErrorText error={dlError} />
      <form className="row filters" onSubmit={(e) => { e.preventDefault(); update({ q: q.trim() }); }}>
        <input className="grow" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by certificate ID, student ID, name or course" aria-label="Search" />
        <button className="btn">Search</button>
      </form>
      <div className="row filters" role="group" aria-label="Filters">
        <select value={f.status} onChange={(e) => update({ status: e.target.value })} aria-label="Status">
          {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select value={f.course} onChange={(e) => update({ course: e.target.value })} aria-label="Course">
          <option value="">All courses</option>
          {(courses.data || []).map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={f.risk} onChange={(e) => update({ risk: e.target.value })} aria-label="AI risk">
          {RISKS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <label className="inline-label">Submitted from
          <input type="date" value={f.from} max={f.to || undefined} onChange={(e) => update({ from: e.target.value })} />
        </label>
        <label className="inline-label">to
          <input type="date" value={f.to} min={f.from || undefined} onChange={(e) => update({ to: e.target.value })} />
        </label>
        {active && (
          <button type="button" className="btn small secondary" onClick={() => { setQ(""); setParams(new URLSearchParams(), { replace: true }); }}>
            Clear filters
          </button>
        )}
      </div>
      <section className="card">
        {list.loading && <Loading />}
        <ErrorText error={list.error} />
        {list.data?.length === 0 && <Empty title="No certificates match" />}
        {list.data?.length > 0 && (
          <>
            <p className="muted small">{list.data.length === 500 ? "Showing the latest 500 matches. Narrow the filters or download the CSV for all." : `${list.data.length} certificate${list.data.length === 1 ? "" : "s"}`}</p>
            <CertTable rows={list.data} />
          </>
        )}
      </section>
    </div>
  );
}
