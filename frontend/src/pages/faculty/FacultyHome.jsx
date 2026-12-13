import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../../lib/api";
import { useLoad } from "../../lib/useLoad";
import SubmitWizard from "./SubmitWizard";
import BulkUpload from "./BulkUpload";
import { RiskTag } from "../../components/Risk";
import { Empty, ErrorText, Loading, StatusTag, fmtDate } from "../../components/ui";

const TABS = [["submit", "New certificate"], ["bulk", "Bulk upload"], ["track", "My submissions"]];

export default function FacultyHome() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "submit";
  const [resume, setResume] = useState(null);
  const subs = useLoad(() => api("/api/faculty/certificates"));
  const setTab = (t) => setParams(t === "submit" ? {} : { tab: t }, { replace: true });
  const counts = (subs.data || []).reduce((a, c) => ({ ...a, [c.status]: (a[c.status] || 0) + 1 }), {});

  return (
    <div className="stack">
      <h1>Faculty</h1>
      <div className="tabs" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "active" : ""} onClick={() => setTab(k)}>
            {label}{k === "track" && subs.data ? ` (${subs.data.length})` : ""}
          </button>
        ))}
      </div>

      {tab === "submit" && <SubmitWizard key={resume?.id || "new"} resume={resume} onSubmitted={() => { setResume(null); subs.reload(); }} />}
      {tab === "bulk" && <BulkUpload onChange={subs.reload} />}

      {tab === "track" && (
        <section className="card">
          <div className="row stats-row">
            {counts.draft > 0 && <span className="tag neutral">{counts.draft} draft</span>}
            <span className="tag info">{counts.pending_approval || 0} pending</span>
            <span className="tag good">{counts.issued || 0} issued</span>
            <span className="tag bad">{counts.rejected || 0} rejected</span>
          </div>
          {subs.loading && <Loading />}
          <ErrorText error={subs.error} />
          {subs.data?.length === 0 && <Empty title="No submissions yet">Use “New certificate” or “Bulk upload”.</Empty>}
          {subs.data?.length > 0 && (
            <div className="table-wrap">
              <table className="log">
                <thead><tr><th>#</th><th>Student</th><th>Course</th><th>Submitted</th><th>Status</th><th>AI risk</th><th>Certificate ID</th><th /></tr></thead>
                <tbody>
                  {subs.data.map((c) => (
                    <tr key={c.id}>
                      <td>{c.id}{c.batch_id && <div className="muted small">Batch #{c.batch_id}</div>}</td>
                      <td>{c.status === "draft" ? <span className="muted">Not filled in yet</span> : <>{c.student_name}<div className="muted small">{c.student_id}</div></>}</td>
                      <td>{c.course}<div className="muted small">{c.academic_year}</div></td>
                      <td>{fmtDate(c.submitted_at)}</td>
                      <td><StatusTag status={c.status} />{c.status === "rejected" && <div className="small bad">{c.rejection_reason}</div>}</td>
                      <td><RiskTag level={c.risk_level} /></td>
                      <td>{c.cert_id ? <code>{c.cert_id}</code> : <span className="muted">—</span>}</td>
                      <td>
                        {c.status === "draft"
                          ? <button className="btn small" onClick={() => { setResume({ id: c.id }); setTab("submit"); }}>Continue</button>
                          : <Link to={`/faculty/submissions/${c.id}`} className="small">Details</Link>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
