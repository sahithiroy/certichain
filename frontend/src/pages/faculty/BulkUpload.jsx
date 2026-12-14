import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { useLoad } from "../../lib/useLoad";
import { FIELD_LABELS } from "../../components/Ocr";
import { RiskTag } from "../../components/Risk";
import { Alert, Empty, ErrorText, Field, Loading, StatusTag, fmtDateTime } from "../../components/ui";

const TEMPLATE =
  "file,student id,student name,course,academic year,result\n" +
  "asha.pdf,21CS045,Asha Rao,B.Tech Computer Science,2021-2025,First Class (CGPA 8.9)\n";

const ITEM_TONE = { queued: "neutral", processing: "info", succeeded: "good", failed: "bad" };
const ITEM_LABEL = { queued: "Waiting", processing: "Processing…", succeeded: "Submitted", failed: "Failed" };
const BATCH_LABEL = { processing: "Processing", completed: "Completed", completed_with_errors: "Completed with errors" };

function downloadTemplate() {
  const url = URL.createObjectURL(new Blob([TEMPLATE], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "certichain-bulk-template.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function BulkUpload({ onChange }) {
  const [batchId, setBatchId] = useState(null);
  const batches = useLoad(() => api("/api/faculty/batches"));

  return (
    <div className="stack">
      <UploadForm onUploaded={(id) => { setBatchId(id); batches.reload(); }} />
      {batchId && <BatchView id={batchId} onProgress={() => { batches.reload(); onChange?.(); }} />}
      <section className="card">
        <h2>Previous batches</h2>
        {batches.loading && <Loading />}
        <ErrorText error={batches.error} />
        {batches.data?.length === 0 && <Empty title="No batches yet" />}
        {batches.data?.length > 0 && (
          <table className="log">
            <thead><tr><th>Batch</th><th>Uploaded</th><th>Certificates</th><th>Failed</th><th>Status</th><th /></tr></thead>
            <tbody>
              {batches.data.map((b) => (
                <tr key={b.id}>
                  <td>#{b.id}{b.manifest_name && <div className="muted small">{b.manifest_name}</div>}</td>
                  <td>{fmtDateTime(b.created_at)}</td>
                  <td>{b.processed} / {b.total}</td>
                  <td className={b.failed ? "bad" : undefined}>{b.failed}</td>
                  <td>{BATCH_LABEL[b.status]}</td>
                  <td><button className="btn small secondary" onClick={() => setBatchId(b.id)}>Open</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

function UploadForm({ onUploaded }) {
  const [files, setFiles] = useState([]);
  const [manifest, setManifest] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const filesRef = useRef(), csvRef = useRef();

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      files.forEach((f) => form.append("files", f));
      if (manifest) form.append("manifest", manifest);
      const r = await api("/api/faculty/batches", { method: "POST", form });
      setFiles([]); setManifest(null);
      filesRef.current.value = ""; csvRef.current.value = "";
      onUploaded(r.id);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card" onSubmit={submit}>
      <h2>Bulk upload</h2>
      <p className="muted small">
        Upload many certificates at once. Each file is processed separately: details come from the CSV, and anything
        missing from it is read from the certificate by OCR. Each certificate then goes to the approval queue on its own.
      </p>
      <div className="form-grid">
        <Field label="Certificate files" hint={files.length ? `${files.length} file(s) selected` : "PDF, PNG or JPG; select several at once"}>
          <input ref={filesRef} type="file" multiple accept="application/pdf,image/png,image/jpeg" onChange={(e) => setFiles([...e.target.files])} disabled={busy} />
        </Field>
        <Field label="Details file (CSV, optional)" hint={<>One row per certificate, naming its file. <button type="button" className="link-btn inline" onClick={downloadTemplate}>Download template</button></>}>
          <input ref={csvRef} type="file" accept=".csv,text/csv" onChange={(e) => setManifest(e.target.files[0] || null)} disabled={busy} />
        </Field>
      </div>
      <ErrorText error={error} />
      <button className="btn" disabled={busy || !files.length}>{busy ? "Uploading…" : `Upload ${files.length || ""} certificate${files.length === 1 ? "" : "s"}`}</button>
    </form>
  );
}

function BatchView({ id, onProgress }) {
  const [batch, setBatch] = useState(null);
  const [error, setError] = useState(null);
  const [fixing, setFixing] = useState(null);
  const timer = useRef();

  const load = async () => {
    try {
      const b = await api(`/api/faculty/batches/${id}`);
      setBatch(b);
      setError(null);
      return b;
    } catch (err) {
      setError(err);
      return null;
    }
  };

  // Poll while the batch is processing
  useEffect(() => {
    let stopped = false;
    const tick = async () => {
      const b = await load();
      if (stopped) return;
      if (b && b.status === "processing") timer.current = setTimeout(tick, 1500);
      else onProgress?.();
    };
    tick();
    return () => { stopped = true; clearTimeout(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const retried = () => {
    setFixing(null);
    clearTimeout(timer.current);
    const tick = async () => {
      const b = await load();
      if (b && b.status === "processing") timer.current = setTimeout(tick, 1500);
      else onProgress?.();
    };
    tick();
  };

  if (error) return <ErrorText error={error} />;
  if (!batch) return <Loading />;
  const pct = batch.total ? Math.round((batch.processed / batch.total) * 100) : 0;

  return (
    <section className="card">
      <div className="row between">
        <h2>Batch #{batch.id}</h2>
        <span className="muted small">{BATCH_LABEL[batch.status]}</span>
      </div>
      <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Batch progress">
        <div className="bar" style={{ width: `${pct}%` }} />
      </div>
      <p className="small">
        {batch.processed} of {batch.total} processed · <span className="good">{batch.processed - batch.failed} submitted</span>
        {batch.failed > 0 && <> · <span className="bad">{batch.failed} failed</span></>}
      </p>
      {batch.failed > 0 && batch.status !== "processing" && (
        <Alert kind="warn">Some certificates could not be submitted. Fix the details or attach the right file, then retry.</Alert>
      )}
      <div className="table-wrap">
        <table className="log">
          <thead><tr><th>#</th><th>File</th><th>Student</th><th>Status</th><th>AI risk</th><th>Approval</th><th /></tr></thead>
          <tbody>
            {batch.items.map((it) => (
              <BatchRow key={it.id} it={it} batchId={batch.id} fixing={fixing === it.id} onFix={() => setFixing(fixing === it.id ? null : it.id)} onRetried={retried} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function BatchRow({ it, batchId, fixing, onFix, onRetried }) {
  const f = it.fields || {};
  return (
    <>
      <tr>
        <td>{it.row_no}</td>
        <td>{it.file_name}</td>
        <td>{f.studentName || <span className="muted">—</span>}{f.studentId && <div className="muted small">{f.studentId}</div>}</td>
        <td>
          <span className={`tag ${ITEM_TONE[it.status]}`}>{ITEM_LABEL[it.status]}</span>
          {it.error && <div className="small bad">{it.error}</div>}
          {it.attempts > 1 && <div className="muted small">Attempt {it.attempts}</div>}
        </td>
        <td>{it.certificate_id ? <RiskTag level={it.risk_level} /> : ""}</td>
        <td>
          {it.certificate_id && (
            <Link to={`/faculty/submissions/${it.certificate_id}`}><StatusTag status={it.certificate_status} /></Link>
          )}
        </td>
        <td>{it.status === "failed" && <button className="btn small secondary" onClick={onFix}>{fixing ? "Close" : "Fix and retry"}</button>}</td>
      </tr>
      {fixing && (
        <tr className="fix-row">
          <td colSpan={7}><RetryForm it={it} batchId={batchId} onDone={onRetried} /></td>
        </tr>
      )}
    </>
  );
}

function RetryForm({ it, batchId, onDone }) {
  const [fields, setFields] = useState({ studentId: "", studentName: "", course: "", academicYear: "", result: "", ...(it.fields || {}) });
  const [file, setFile] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      Object.entries(fields).forEach(([k, v]) => form.append(k, v));
      if (file) form.append("file", file);
      await api(`/api/faculty/batches/${batchId}/items/${it.id}/retry`, { method: "POST", form });
      onDone();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="retry-form">
      <div className="form-grid">
        {Object.entries(FIELD_LABELS).map(([k, label]) => (
          <Field key={k} label={label} hint="Leave empty to keep the CSV value, or to read it from the certificate">
            <input value={fields[k] || ""} onChange={(e) => setFields({ ...fields, [k]: e.target.value })} />
          </Field>
        ))}
        <Field label="Replacement file (optional)">
          <input type="file" accept="application/pdf,image/png,image/jpeg" onChange={(e) => setFile(e.target.files[0] || null)} />
        </Field>
      </div>
      <ErrorText error={error} />
      <button className="btn small" disabled={busy}>{busy ? "Retrying…" : "Retry this certificate"}</button>
    </form>
  );
}
