export const FIELD_LABELS = {
  studentId: "Student ID", studentName: "Student name", course: "Course", academicYear: "Academic year", result: "Result",
};

/** Confidence of an OCR value: shown beside each pre-filled field. */
export function ConfidenceBadge({ field }) {
  if (!field) return null;
  if (!field.found) return <span className="tag neutral small-tag" title="Not found on the certificate">Not found: please type it</span>;
  const pct = Math.round(field.confidence * 100);
  const tone = field.confidence >= 0.85 ? "good" : field.confidence >= 0.6 ? "warn" : "bad";
  const word = field.confidence >= 0.85 ? "High" : field.confidence >= 0.6 ? "Check" : "Low";
  return <span className={`tag ${tone} small-tag`} title="How sure the OCR is about this value">{word} confidence · {pct}%</span>;
}

const ENGINES = { "pdf-text": "Text layer of the PDF", tesseract: "OCR (Tesseract)", failed: "Could not be read" };

/** What OCR read from the certificate vs. the submitted values, highlighting corrections. */
export function OcrTable({ ocr, cert }) {
  if (!ocr) return <p className="muted small">No OCR result for this certificate.</p>;
  const values = { studentId: cert.student_id, studentName: cert.student_name, course: cert.course, academicYear: cert.academic_year, result: cert.result };
  return (
    <>
      <p className="muted small">
        Read with: {ENGINES[ocr.engine] || ocr.engine}
        {ocr.meanConfidence != null && ocr.engine !== "failed" && <> · average confidence {Math.round(ocr.meanConfidence)}%</>}
      </p>
      <div className="table-wrap">
        <table className="log">
          <thead><tr><th>Field</th><th>Read from certificate</th><th>Submitted</th></tr></thead>
          <tbody>
            {Object.entries(FIELD_LABELS).map(([k, label]) => {
              const read = ocr.fields?.[k];
              const corrected = ocr.corrected?.[k];
              return (
                <tr key={k} className={corrected ? "corrected" : undefined}>
                  <td>{label}</td>
                  <td>{read?.found ? <>{read.value} <ConfidenceBadge field={read} /></> : <span className="muted">Not found</span>}</td>
                  <td>{values[k]}{corrected && <span className="tag warn small-tag">Corrected by faculty</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
