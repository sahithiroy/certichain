import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api, downloadFile } from "../lib/api";
import { Alert, ErrorText, fmtDate, fmtDateTime } from "../components/ui";

const RESULT_UI = {
  valid: { title: "Valid", tone: "good" },
  hash_mismatch: { title: "Hash mismatch", tone: "bad" },
  revoked: { title: "Revoked", tone: "warn" },
  superseded: { title: "Superseded", tone: "warn" },
  not_found: { title: "Not found", tone: "neutral" },
};

const DETAIL_LABELS = {
  studentName: "Student name",
  studentId: "Student ID",
  course: "Course",
  academicYear: "Academic year",
  result: "Result",
  institution: "Issued by",
  issueDate: "Issue date",
};

export default function Verify() {
  const { certId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [record, setRecord] = useState(null);
  const [pdfResult, setPdfResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const lastLookup = useRef(null);

  // Look up the certificate when the page is opened from a QR code, link or typed ID
  useEffect(() => {
    setPdfResult(null);
    if (!certId) { setRecord(null); lastLookup.current = null; return; }
    const key = certId + params.get("src");
    if (lastLookup.current === key) return; // React dev mode runs effects twice: avoid a duplicate log entry
    lastLookup.current = key;
    const src = ["qr", "link"].includes(params.get("src")) ? params.get("src") : "id";
    setRecord(null);
    setLoading(true);
    setError(null);
    api(`/api/verify/${encodeURIComponent(certId)}?src=${src}`)
      .then(setRecord)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [certId, params]);

  return (
    <div className="verify">
      <h1>Verify a certificate</h1>
      <p className="muted lead">
        Check a certificate against the institution's official record. Scanning the QR code on the certificate
        brings you straight here.
      </p>

      {!certId && (
        <div className="two-col">
          <IdForm onSubmit={(id) => navigate(`/verify/${encodeURIComponent(id)}`)} />
          <PdfCheck certId={null} onResult={setPdfResult} title="Or upload a certificate PDF" />
        </div>
      )}

      {certId && (
        <>
          <div className="row between">
            <Link to="/verify" className="small">← Check a different certificate</Link>
          </div>
          {loading && <p className="muted">Checking the official record…</p>}
          <ErrorText error={error} />
          {record && !pdfResult && <ResultCard r={record} />}
          {pdfResult && <ResultCard r={pdfResult} />}
          {record && record.result !== "not_found" && (
            <PdfCheck
              certId={record.certId}
              onResult={setPdfResult}
              title="Also check a PDF file (optional)"
            />
          )}
        </>
      )}

      {!certId && pdfResult && <ResultCard r={pdfResult} />}
    </div>
  );
}

function IdForm({ onSubmit }) {
  const [id, setId] = useState("");
  return (
    <form className="card" onSubmit={(e) => { e.preventDefault(); if (id.trim()) onSubmit(id.trim()); }}>
      <h2>Enter certificate ID</h2>
      <p className="muted small">The ID is printed under the QR code, for example CERT-7F3K-9QXM-2HPA-W4TZ.</p>
      <label>
        Certificate ID
        <input value={id} onChange={(e) => setId(e.target.value)} placeholder="CERT-XXXX-XXXX-XXXX-XXXX" autoComplete="off" />
      </label>
      <button className="btn" disabled={!id.trim()}>Verify</button>
    </form>
  );
}

/** Separate, optional upload: compares the file's SHA-256 with the registered original. */
export function PdfCheck({ certId, shareToken, onResult, title }) {
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef();

  const check = async (e) => {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      if (shareToken) form.append("shareToken", shareToken);
      else if (certId) form.append("certId", certId);
      onResult(await api("/api/verify/pdf", { method: "POST", form }));
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card" onSubmit={check}>
      <h2>{title}</h2>
      <p className="muted small">
        Upload the PDF you received. The system checks whether it is exactly the same file the institution
        registered. Your file is only used for this check and is not stored.
      </p>
      <label>
        Certificate PDF
        <input ref={inputRef} type="file" accept="application/pdf,.pdf" onChange={(e) => setFile(e.target.files[0] || null)} />
      </label>
      <ErrorText error={error} />
      <button className="btn" disabled={!file || busy}>{busy ? "Checking…" : "Compare PDF"}</button>
    </form>
  );
}

export function ResultCard({ r }) {
  const ui = RESULT_UI[r.result] || RESULT_UI.not_found;
  return (
    <section className="card result-card" aria-live="polite">
      <div className={`result ${ui.tone}`}>
        <div className="big">{ui.title}</div>
        <p>{r.message}</p>
        {r.result === "superseded" && r.replacedBy && (
          <p><Link to={`/verify/${r.replacedBy}`}>View the newer certificate {r.replacedBy} →</Link></p>
        )}
      </div>

      {r.warnings?.map((w) => <Alert key={w} kind="warn">{w}</Alert>)}

      {r.certId && (
        <table className="details">
          <tbody>
            <tr><th>Certificate ID</th><td><code>{r.certId}</code></td></tr>
            {r.officialDetails &&
              Object.entries(r.officialDetails).map(([k, v]) => (
                <tr key={k}><th>{DETAIL_LABELS[k] || k}</th><td>{k === "issueDate" ? fmtDate(v) : v}</td></tr>
              ))}
            {r.status && <tr><th>Status</th><td className="cap">{r.status}</td></tr>}
          </tbody>
        </table>
      )}

      {r.pdfCheck?.performed && (
        <div className={`pdf-check ${r.pdfCheck.matches ? "good" : "bad"}`}>
          <strong>PDF check:</strong>{" "}
          {r.pdfCheck.matches ? "the uploaded file matches the registered original." : "the uploaded file does not match the registered original."}
          <details>
            <summary className="small">Technical details</summary>
            <p className="small">Uploaded file SHA-256: <code className="hash">{r.pdfCheck.uploadedHash}</code></p>
            {r.blockchain && <p className="small">Registered SHA-256: <code className="hash">{r.blockchain.registeredPdfHash}</code></p>}
          </details>
        </div>
      )}

      {r.blockchain && (
        <details className="chain-info">
          <summary>Blockchain record</summary>
          <table className="details">
            <tbody>
              <tr><th>Recorded</th><td>{fmtDateTime(r.blockchain.issuedAt)}</td></tr>
              {r.blockchain.statusChangedAt && <tr><th>Status changed</th><td>{fmtDateTime(r.blockchain.statusChangedAt)}</td></tr>}
              <tr><th>Issuer account</th><td><code className="hash">{r.blockchain.issuer}</code></td></tr>
              <tr><th>Registered PDF hash</th><td><code className="hash">{r.blockchain.registeredPdfHash}</code></td></tr>
            </tbody>
          </table>
        </details>
      )}
      <div className="row between report-row">
        <p className="muted small">Checked {fmtDateTime(r.checkedAt)}</p>
        {r.reportToken && <ReportButton token={r.reportToken} certId={r.certId} />}
      </div>
    </section>
  );
}

/** Downloads a PDF report of this check: ID, result, time and a QR code to check again (6.14). */
function ReportButton({ token, certId }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const download = async () => {
    setBusy(true);
    setError(null);
    try {
      await downloadFile(`/api/verify/report/${token}`, `verification-report-${certId || "not-found"}.pdf`);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="report-btn">
      <button type="button" className="btn small secondary" onClick={download} disabled={busy}>
        {busy ? "Preparing…" : "Download verification report"}
      </button>
      {error && <span className="field-error">{error.message}</span>}
    </div>
  );
}
