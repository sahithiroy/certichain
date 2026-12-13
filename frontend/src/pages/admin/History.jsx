import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { useLoad } from "../../lib/useLoad";
import { Empty, ErrorText, Loading, fmtDateTime } from "../../components/ui";

const METHOD = { qr: "QR scan", link: "Shared link", id: "Certificate ID", pdf_upload: "PDF upload" };
const RESULT = {
  valid: ["Valid", "good"], hash_mismatch: ["Hash mismatch", "bad"], revoked: ["Revoked", "warn"],
  superseded: ["Superseded", "warn"], not_found: ["Not found", "neutral"],
};

export default function History() {
  const [tab, setTab] = useState("verifications");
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

function Verifications() {
  const { data, error, loading } = useLoad(() => api("/api/admin/verification-logs"));
  return (
    <section className="card">
      <p className="muted small">The latest 500 verification attempts. A full analytics dashboard comes in a later phase.</p>
      {loading && <Loading />}
      <ErrorText error={error} />
      {data?.length === 0 && <Empty title="No verifications yet" />}
      {data?.length > 0 && (
        <div className="table-wrap">
          <table className="log">
            <thead><tr><th>Time</th><th>Certificate ID</th><th>Method</th><th>Result</th></tr></thead>
            <tbody>
              {data.map((l) => {
                const [label, tone] = RESULT[l.result] || [l.result, "neutral"];
                return (
                  <tr key={l.id}>
                    <td>{fmtDateTime(l.created_at)}</td>
                    <td><code>{l.cert_id}</code></td>
                    <td>{METHOD[l.method] || l.method}</td>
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
  const { data, error, loading } = useLoad(() => api("/api/admin/audit-logs"));
  return (
    <section className="card">
      <p className="muted small">Important actions: submissions, approvals, rejections, revocations, reissues, file access and account changes.</p>
      {loading && <Loading />}
      <ErrorText error={error} />
      {data?.length === 0 && <Empty title="No activity yet" />}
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
                      : `${a.entity_type} #${a.entity_id ?? ""}`}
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
