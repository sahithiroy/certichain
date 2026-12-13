import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, openFile } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useLoad } from "../../lib/useLoad";
import CertificateFields from "../../components/CertificateFields";
import HistoryList from "../../components/History";
import { OcrTable } from "../../components/Ocr";
import { RiskPanel } from "../../components/Risk";
import { Alert, ErrorText, Field, Loading, StatusTag, fmtDate, fmtDateTime } from "../../components/ui";

export default function CertificateReview() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data: c, error, loading, reload } = useLoad(() => api(`/api/admin/certificates/${id}`), [id]);
  const [notice, setNotice] = useState(null);
  const [fileError, setFileError] = useState(null);

  if (loading && !c) return <Loading />;
  if (error) return <ErrorText error={error} />;

  const isSubmitter = c.submitted_by === user.id;
  const done = (msg) => { setNotice(msg); reload(); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const files = Object.fromEntries((c.files || []).map((f) => [f.kind, f]));

  return (
    <div className="stack">
      <Link to="/admin/certificates" className="small">← All certificates</Link>
      <Alert kind="success" onClose={() => setNotice(null)}>{notice}</Alert>

      <div className="row between">
        <h1>
          {c.cert_id ? <code className="title-code">{c.cert_id}</code> : `Submission #${c.id}`}
        </h1>
        <StatusTag status={c.status} />
      </div>

      {c.replaces && (
        <Alert kind="info">
          Correction of <Link to={`/admin/certificates/${c.replaces.id}`}>{c.replaces.cert_id}</Link>
          {c.correction_reason && <> · Reason: {c.correction_reason}</>}
        </Alert>
      )}
      {c.replacedBy && (
        <Alert kind="warn">
          Superseded by <Link to={`/admin/certificates/${c.replacedBy.id}`}>{c.replacedBy.cert_id || `submission #${c.replacedBy.id}`}</Link>
        </Alert>
      )}

      <div className="two-col">
        <section className="card">
          <h2>Certificate details</h2>
          <table className="details">
            <tbody>
              <tr><th>Student ID</th><td>{c.student_id}</td></tr>
              <tr><th>Student name</th><td>{c.student_name}</td></tr>
              <tr><th>Course</th><td>{c.course}</td></tr>
              <tr><th>Academic year</th><td>{c.academic_year}</td></tr>
              <tr><th>Result</th><td>{c.result}</td></tr>
              <tr><th>Submitted by</th><td>{c.submitted_by_name} · {fmtDateTime(c.submitted_at)}</td></tr>
              {c.decided_by_name && <tr><th>Decided by</th><td>{c.decided_by_name} · {fmtDateTime(c.decided_at)}</td></tr>}
              {c.rejection_reason && <tr><th>Rejection reason</th><td className="bad">{c.rejection_reason}</td></tr>}
              {c.revoke_reason && <tr><th>Revoked</th><td className="warn-text">{fmtDateTime(c.revoked_at)} · {c.revoke_reason}</td></tr>}
              {c.issue_date && <tr><th>Issue date</th><td>{fmtDate(c.issue_date)}</td></tr>}
            </tbody>
          </table>

          <h3>Files</h3>
          <div className="row">
            {files.source && (
              <button className="btn small secondary" onClick={() => openFile(`/api/admin/certificates/${c.id}/file/source`).catch(setFileError)}>
                View uploaded file
              </button>
            )}
            {files.final && (
              <button className="btn small secondary" onClick={() => openFile(`/api/admin/certificates/${c.id}/file/final`).catch(setFileError)}>
                View issued PDF (with QR)
              </button>
            )}
            {c.cert_id && <Link className="btn small secondary" to={`/verify/${c.cert_id}`}>Public verification page</Link>}
          </div>
          <ErrorText error={fileError} />

          <h3>OCR: read from the certificate</h3>
          <OcrTable ocr={c.ocr} cert={c} />

          {c.pdf_hash && (
            <details className="chain-info">
              <summary>Hashes and blockchain</summary>
              <table className="details">
                <tbody>
                  <tr><th>Final PDF SHA-256</th><td><code className="hash">{c.pdf_hash}</code></td></tr>
                  <tr><th>Metadata hash</th><td><code className="hash">{c.metadata_hash}</code></td></tr>
                  <tr><th>Transaction</th><td><code className="hash">{c.chain_tx_hash}</code></td></tr>
                </tbody>
              </table>
            </details>
          )}
        </section>

        <div className="stack">
          {["pending_approval", "issuing"].includes(c.status) && <RiskPanel risk={c.risk} />}
          {c.status === "pending_approval" && (
            isSubmitter ? (
              <section className="card">
                <h2>Decision</h2>
                <Alert kind="info">You submitted this certificate, so a different admin must approve or reject it.</Alert>
              </section>
            ) : (
              <DecisionPanel c={c} onDone={done} />
            )
          )}
          {c.status === "issued" && <RevokePanel c={c} onDone={done} />}
          {["issued", "revoked"].includes(c.status) && <ReissuePanel c={c} />}

          <section className="card">
            <h2>History</h2>
            <HistoryList items={c.history} />
          </section>
          {!["pending_approval", "issuing"].includes(c.status) && <RiskPanel risk={c.risk} title="AI risk check (at submission)" />}
        </div>
      </div>
    </div>
  );
}

function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const run = async (fn) => {
    setBusy(true);
    setError(null);
    try { return await fn(); } catch (err) { setError(err); return null; } finally { setBusy(false); }
  };
  return { busy, error, run };
}

function DecisionPanel({ c, onDone }) {
  const approve = useAction();
  const reject = useAction();
  const [reason, setReason] = useState("");

  const doApprove = () => approve.run(async () => {
    if (!window.confirm(`Approve and issue this certificate for ${c.student_name}? It will be recorded on the blockchain.`)) return;
    const r = await api(`/api/admin/certificates/${c.id}/approve`, { method: "POST" });
    onDone(`Approved and issued as ${r.certId}.`);
  });

  const doReject = (e) => {
    e.preventDefault();
    reject.run(async () => {
      await api(`/api/admin/certificates/${c.id}/reject`, { method: "POST", json: { reason } });
      onDone("Submission rejected. The faculty member can see the reason.");
    });
  };

  return (
    <section className="card">
      <h2>Decision</h2>
      <p className="muted small">
        Check the details against the uploaded file. Approving gives the certificate a random ID, adds the QR
        code to the PDF, hashes the final file and records it on the blockchain.
      </p>
      <ErrorText error={approve.error} />
      <button className="btn" onClick={doApprove} disabled={approve.busy || reject.busy}>
        {approve.busy ? "Issuing…" : "Approve and issue"}
      </button>
      <hr />
      <form onSubmit={doReject}>
        <Field label="Reject with reason">
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} required minLength={3} maxLength={500}
            placeholder="e.g. Course name does not match the certificate" />
        </Field>
        <ErrorText error={reject.error} />
        <button className="btn danger" disabled={reject.busy || approve.busy || reason.trim().length < 3}>
          {reject.busy ? "Rejecting…" : "Reject"}
        </button>
      </form>
    </section>
  );
}

function RevokePanel({ c, onDone }) {
  const act = useAction();
  const [reason, setReason] = useState("");
  const submit = (e) => {
    e.preventDefault();
    act.run(async () => {
      if (!window.confirm(`Revoke ${c.cert_id}? Verification will show it as Revoked. This cannot be undone.`)) return;
      await api(`/api/admin/certificates/${c.id}/revoke`, { method: "POST", json: { reason } });
      onDone(`${c.cert_id} has been revoked. The student was notified.`);
    });
  };
  return (
    <form className="card" onSubmit={submit}>
      <h2>Revoke</h2>
      <p className="muted small">Cancels the certificate on the blockchain. The reason is internal and is not shown on the public page.</p>
      <Field label="Reason">
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} required minLength={3} maxLength={500} />
      </Field>
      <ErrorText error={act.error} />
      <button className="btn danger" disabled={act.busy || reason.trim().length < 3}>{act.busy ? "Revoking…" : "Revoke certificate"}</button>
    </form>
  );
}

function ReissuePanel({ c }) {
  const navigate = useNavigate();
  const act = useAction();
  const [open, setOpen] = useState(false);
  const [fields, setFields] = useState({
    studentId: c.student_id, studentName: c.student_name, course: c.course, academicYear: c.academic_year, result: c.result,
  });
  const [reason, setReason] = useState("");
  const [file, setFile] = useState(null);

  const submit = (e) => {
    e.preventDefault();
    act.run(async () => {
      const form = new FormData();
      Object.entries(fields).forEach(([k, v]) => form.append(k, v));
      form.append("reason", reason);
      if (file) form.append("file", file);
      const r = await api(`/api/admin/certificates/${c.id}/reissue`, { method: "POST", form });
      navigate(`/admin/certificates/${r.id}`);
    });
  };

  if (!open)
    return (
      <section className="card">
        <h2>Correct and reissue</h2>
        <p className="muted small">
          Details are never changed in place. A correction becomes a new certificate with a new ID, and the
          current one is marked Superseded with its history kept.
        </p>
        <button className="btn secondary" onClick={() => setOpen(true)}>Start a correction</button>
      </section>
    );

  return (
    <form className="card" onSubmit={submit}>
      <h2>Correct and reissue</h2>
      <CertificateFields value={fields} onChange={setFields} errors={act.error?.details || {}} disabled={act.busy} />
      <Field label="Reason for correction">
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} required minLength={3} maxLength={500} />
      </Field>
      <Field label="Replacement file (optional)" hint="Leave empty to reuse the originally uploaded file.">
        <input type="file" accept="application/pdf,image/png,image/jpeg" onChange={(e) => setFile(e.target.files[0] || null)} />
      </Field>
      <Alert kind="info">The correction goes to the approval queue. A different admin must approve it.</Alert>
      <ErrorText error={act.error} />
      <div className="row">
        <button className="btn" disabled={act.busy || reason.trim().length < 3}>{act.busy ? "Submitting…" : "Submit correction"}</button>
        <button type="button" className="btn secondary" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  );
}
