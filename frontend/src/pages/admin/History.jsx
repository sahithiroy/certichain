import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, downloadFile } from "../../lib/api";
import { useLoad } from "../../lib/useLoad";
import { Empty, ErrorText, Loading, fmtDateTime } from "../../components/ui";

const METHOD = { qr: "QR scan", link: "Shared link", id: "Certificate ID", pdf_upload: "PDF upload" };
const RESULT = {
  valid: ["Valid", "good"], hash_mismatch: ["Hash mismatch", "bad"], revoked: ["Revoked", "warn"],
  superseded: ["Superseded", "warn"], not_found: ["Not found", "neutral"],
};
const ACTIONS = [
  ["", "All actions"], ["certificate.", "Certificates (submit, approve, reject, revoke, reissue)"], ["file.", "File access"],
  ["user.", "Accounts"], ["share_link.", "Share links"], ["report.", "Report downloads"], ["batch.", "Bulk uploads"],
];

/** Reads and writes filters in the URL so a filtered view can be bookmarked or shared. */
function useFilters(keys) {
  const [params, setParams] = useSearchParams();
  const values = Object.fromEntries(keys.map((k) => [k, params.get(k) || ""]));
  const update = (next) => {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p, { replace: true });
  };
  const qs = new URLSearchParams();
  keys.forEach((k) => values[k] && qs.set(k, values[k]));
  return { values, update, qs: qs.toString() };
}

export default function History() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "audit" ? "audit" : "verifications";
  const setTab = (t) => setParams(t === "audit" ? { tab: t } : {}, { replace: true }); // filters differ per tab
  return (
    <div className="stack">
      <h1>History</h1>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "verifications"} className={tab === "verifications" ? "active" : ""} onClick={() => setTab("verifications")}>
          Verification history
        </button>
        <button role="tab" aria-selected={tab === "audit"} className={tab === "audit" ? "active" : ""} onClick={() => setTab("audit")}>
          Audit log
        </button>
      </div>
      {tab === "verifications" ? <Verifications /> : <Audit />}
    </div>
  );
}

function DateRange({ values, update }) {
  return (
    <>
      <label className="inline-label">From
        <input type="date" value={values.from} max={values.to || undefined} onChange={(e) => update({ from: e.target.value })} />
      </label>
      <label className="inline-label">to
        <input type="date" value={values.to} min={values.from || undefined} onChange={(e) => update({ to: e.target.value })} />
      </label>
    </>
  );
}

function CsvButton({ kind, qs }) {
  const [error, setError] = useState(null);
  return (
    <>
      <button type="button" className="btn small secondary" onClick={() => downloadFile(`/api/admin/reports/${kind}.csv?${qs}`, `certichain-${kind}.csv`).catch(setError)}>
        Download CSV
      </button>
      {error && <span className="field-error">{error.message}</span>}
    </>
  );
}

function Verifications() {
  const { values, update, qs } = useFilters(["result", "method", "certId", "from", "to"]);
  const [certId, setCertId] = useState(values.certId);
  const { data, error, loading } = useLoad(() => api(`/api/admin/verification-logs?${qs}`), [qs]);
  return (
    <section className="card">
      <div className="row filters" role="group" aria-label="Filters">
        <form className="row" onSubmit={(e) => { e.preventDefault(); update({ certId: certId.trim() }); }}>
          <input value={certId} onChange={(e) => setCertId(e.target.value)} placeholder="Certificate ID" aria-label="Certificate ID" />
        </form>
        <select value={values.result} onChange={(e) => update({ result: e.target.value })} aria-label="Result">
          <option value="">All results</option>
          {Object.entries(RESULT).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <select value={values.method} onChange={(e) => update({ method: e.target.value })} aria-label="Method">
          <option value="">All methods</option>
          {Object.entries(METHOD).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <DateRange values={values} update={update} />
        <CsvButton kind="verifications" qs={qs} />
      </div>
      <p className="muted small">Every check: certificate ID, time, method (QR, link, ID or PDF upload) and result. The latest 500 matches are shown; the CSV has all.</p>
      {loading && <Loading />}
      <ErrorText error={error} />
      {data?.length === 0 && <Empty title="No verifications match" />}
      {data?.length > 0 && (
        <div className="table-wrap">
          <table className="log">
            <thead><tr><th>Time</th><th>Certificate ID</th><th>Course</th><th>Method</th><th>Result</th></tr></thead>
            <tbody>
              {data.map((l) => {
                const [label, tone] = RESULT[l.result] || [l.result, "neutral"];
                return (
                  <tr key={l.id}>
                    <td>{fmtDateTime(l.created_at)}</td>
                    <td>{l.certificate_id ? <Link to={`/admin/certificates/${l.certificate_id}`}><code>{l.cert_id}</code></Link> : <code>{l.cert_id}</code>}</td>
                    <td className="small">{l.course || "—"}</td>
                    <td>{METHOD[l.method] || l.method}{l.method === "pdf_upload" && l.via_share_link ? <div className="muted small">from a share link</div> : null}</td>
                    <td><span className={`tag ${tone}`}>{label}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Audit() {
  const { values, update, qs } = useFilters(["tab", "action", "from", "to"]);
  const query = new URLSearchParams(qs);
  query.delete("tab");
  const { data, error, loading } = useLoad(() => api(`/api/admin/audit-logs?${query}`), [query.toString()]);
  return (
    <section className="card">
      <div className="row filters" role="group" aria-label="Filters">
        <select value={values.action} onChange={(e) => update({ action: e.target.value })} aria-label="Action">
          {ACTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <DateRange values={values} update={update} />
        <CsvButton kind="audit" qs={query.toString()} />
      </div>
      <p className="muted small">Important actions and who performed them: submissions, approvals, rejections, revocations, reissues, file access, account changes, share links and report downloads.</p>
      {loading && <Loading />}
      <ErrorText error={error} />
      {data?.length === 0 && <Empty title="No activity matches" />}
      {data?.length > 0 && (
        <div className="table-wrap">
          <table className="log">
            <thead><tr><th>Time</th><th>User</th><th>Action</th><th>Record</th><th>Details</th></tr></thead>
            <tbody>
              {data.map((a) => (
                <tr key={a.id}>
                  <td>{fmtDateTime(a.created_at)}</td>
                  <td>{a.user_name || "—"}{a.user_role && <div className="muted small cap">{a.user_role}</div>}</td>
                  <td><code>{a.action}</code></td>
                  <td>
                    {a.entity_type === "certificate"
                      ? <Link to={`/admin/certificates/${a.entity_id}`}>Certificate #{a.entity_id}</Link>
                      : `${a.entity_type} ${a.entity_id ?? ""}`}
                  </td>
                  <td className="small details-cell">{a.details ? summarise(a.details) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function summarise(d) {
  const obj = typeof d === "string" ? JSON.parse(d) : d;
  return Object.entries(obj).filter(([, v]) => v != null && v !== "").map(([k, v]) => `${k}: ${v}`).join(" · ");
}
