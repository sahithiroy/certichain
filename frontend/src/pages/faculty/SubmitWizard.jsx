import { useEffect, useRef, useState } from "react";
import { api } from "../../lib/api";
import { FIELD_LABELS, ConfidenceBadge } from "../../components/Ocr";
import { RiskPanel } from "../../components/Risk";
import { Alert, ErrorText, Field } from "../../components/ui";

const ACCEPT = "application/pdf,image/png,image/jpeg,.pdf,.png,.jpg,.jpeg";
const EMPTY = { studentId: "", studentName: "", course: "", academicYear: "", result: "" };
const HINTS = { studentId: "e.g. 21CS045", academicYear: "e.g. 2024 or 2021-2025", result: "e.g. First Class (CGPA 8.4)" };

/**
 * Guided submission (requirements 6.9 / 6.10):
 *   1. upload scan -> OCR   2. check and correct values   3. AI risk check   4. submit for approval
 * `resume` = { id } continues a saved draft.
 */
export default function SubmitWizard({ resume, onSubmitted }) {
  const [step, setStep] = useState("upload"); // upload | review | done
  const [draft, setDraft] = useState(null);   // { id, ocr }
  const [preview, setPreview] = useState(null); // { url, mime }
  const [fields, setFields] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [risk, setRisk] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(null); // "reading" | "checking" | "submitting" | null
  const [done, setDone] = useState(null);
  const fileRef = useRef();

  // Free the preview URL when it changes or the wizard closes
  useEffect(() => () => preview && URL.revokeObjectURL(preview.url), [preview]);

  const startReview = (d, previewInfo) => {
    setDraft(d);
    setPreview(previewInfo);
    const filled = { ...EMPTY };
    for (const k of Object.keys(EMPTY)) if (d.ocr?.fields?.[k]?.found) filled[k] = d.ocr.fields[k].value;
    setFields(filled);
    setRisk(null);
    setErrors({});
    setStep("review");
  };

  // Continue a saved draft from the submissions list
  useEffect(() => {
    if (!resume) return;
    (async () => {
      try {
        const c = await api(`/api/faculty/certificates/${resume.id}`);
        const blob = await api(`/api/faculty/certificates/${resume.id}/source`, { blob: true });
        startReview({ id: c.id, ocr: c.ocr }, { url: URL.createObjectURL(blob), mime: blob.type });
      } catch (err) {
        setError(err);
      }
    })();
  }, [resume]);

  const upload = async (file) => {
    if (!file) return;
    setBusy("reading");
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const d = await api("/api/faculty/certificates/draft", { method: "POST", form });
      startReview(d, { url: URL.createObjectURL(file), mime: file.type });
    } catch (err) {
      setError(err);
      if (fileRef.current) fileRef.current.value = "";
    } finally {
      setBusy(null);
    }
  };

  // Wrong values (e.g. an academic year that ends before it starts) block the step: highlight the
  // fields and say what is wrong in a popup, so the faculty member cannot miss it.
  const fieldError = (err) => {
    setError(err);
    setErrors(err.details || {});
    const msgs = Object.values(err.details || {});
    if (msgs.length) window.alert(`Please correct before continuing:\n\n${msgs.map((m) => `• ${m}`).join("\n")}`);
  };

  const setField = (k) => (e) => { setFields({ ...fields, [k]: e.target.value }); setRisk(null); };

  const check = async () => {
    setBusy("checking");
    setError(null);
    setErrors({});
    try {
      setRisk(await api(`/api/faculty/certificates/${draft.id}/risk-check`, { method: "POST", json: fields }));
    } catch (err) {
      fieldError(err);
    } finally {
      setBusy(null);
    }
  };

  const submit = async () => {
    setBusy("submitting");
    setError(null);
    setErrors({});
    try {
      const r = await api(`/api/faculty/certificates/${draft.id}/submit`, { method: "POST", json: fields });
      setDone({ id: r.id, name: fields.studentName, risk: r.risk });
      setStep("done");
      onSubmitted?.();
    } catch (err) {
      fieldError(err);
    } finally {
      setBusy(null);
    }
  };

  const discard = async () => {
    if (!window.confirm("Discard this draft? The uploaded file will be deleted.")) return;
    try { await api(`/api/faculty/certificates/${draft.id}`, { method: "DELETE" }); } catch { /* already gone */ }
    reset();
    onSubmitted?.();
  };

  const reset = () => {
    setStep("upload"); setDraft(null); setPreview(null); setFields(EMPTY); setRisk(null); setError(null); setErrors({}); setDone(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="stack">
      <ol className="steps" aria-label="Progress">
        <li className={step === "upload" ? "current" : "done"}>Upload</li>
        <li className={step === "review" ? (risk ? "done" : "current") : step === "done" ? "done" : ""}>Check details</li>
        <li className={step === "review" && risk ? "current" : step === "done" ? "done" : ""}>AI check</li>
        <li className={step === "done" ? "current" : ""}>Submitted</li>
      </ol>

      {step === "upload" && (
        <section className="card">
          <h2>Upload the certificate</h2>
          <p className="muted small">
            Upload the certificate as a PDF, PNG or JPG (up to 10 MB). The system reads the student's details from it,
            then you check them before anything is submitted.
          </p>
          <label className="dropzone">
            <input ref={fileRef} type="file" accept={ACCEPT} onChange={(e) => upload(e.target.files[0])} disabled={!!busy} />
            <span>{busy === "reading" ? "Reading the certificate… this can take up to a minute for scans." : "Choose a certificate file"}</span>
          </label>
          <ErrorText error={error} />
        </section>
      )}

      {step === "review" && draft && (
        <div className="review-grid">
          <section className="card preview-card">
            <h2>Uploaded certificate</h2>
            {preview?.mime === "application/pdf" ? (
              <iframe title="Uploaded certificate" src={preview.url} className="doc-preview" />
            ) : preview ? (
              <img src={preview.url} alt="Uploaded certificate" className="doc-preview" />
            ) : null}
          </section>

          <div className="stack">
            <section className="card">
              <h2>Check the details</h2>
              {draft.ocr?.engine === "failed" || !draft.ocr?.signals?.hasText ? (
                <Alert kind="warn">The certificate could not be read automatically. Please type the details from the file.</Alert>
              ) : (
                <p className="muted small">
                  These values were read from the certificate. Compare each one with the file and correct anything that is wrong,
                  especially values marked “Check” or “Low”.
                </p>
              )}
              <div className="form-grid">
                {Object.entries(FIELD_LABELS).map(([k, label]) => (
                  <Field key={k} label={<span className="row label-row">{label} <ConfidenceBadge field={draft.ocr?.fields?.[k]} /></span>} error={errors[k]} hint={HINTS[k]}>
                    <input value={fields[k]} onChange={setField(k)} disabled={!!busy} required />
                  </Field>
                ))}
              </div>
              <ErrorText error={error} />
              <div className="row">
                <button className="btn secondary" onClick={check} disabled={!!busy}>
                  {busy === "checking" ? "Checking…" : risk ? "Check again" : "Run AI check"}
                </button>
                <button className="btn" onClick={submit} disabled={!!busy}>
                  {busy === "submitting" ? "Submitting…" : "Submit for approval"}
                </button>
                <button className="btn small secondary push-right" onClick={discard} disabled={!!busy}>Discard draft</button>
              </div>
            </section>
            {risk && <RiskPanel risk={risk} audience="faculty" />}
          </div>
        </div>
      )}

      {step === "done" && done && (
        <section className="card">
          <h2>Submitted for approval</h2>
          <Alert kind="success">Submission #{done.id} for {done.name} is waiting for an administrator.</Alert>
          {done.risk && <RiskPanel risk={done.risk} audience="faculty" title="AI check sent to the administrator" />}
          <button className="btn" onClick={reset}>Submit another certificate</button>
        </section>
      )}
    </div>
  );
}
