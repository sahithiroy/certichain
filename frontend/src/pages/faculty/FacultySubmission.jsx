import { Link, useParams } from "react-router-dom";
import { api } from "../../lib/api";
import { useLoad } from "../../lib/useLoad";
import HistoryList from "../../components/History";
import { OcrTable } from "../../components/Ocr";
import { RiskPanel } from "../../components/Risk";
import { ErrorText, Loading, StatusTag, fmtDate } from "../../components/ui";

export default function FacultySubmission() {
  const { id } = useParams();
  const { data: c, error, loading } = useLoad(() => api(`/api/faculty/certificates/${id}`), [id]);

  return (
    <div className="stack">
      <Link to="/faculty" className="small">← My submissions</Link>
      {loading && <Loading />}
      <ErrorText error={error} />
      {c && (
        <div className="two-col">
          <section className="card">
            <div className="row between"><h2>Submission #{c.id}</h2><StatusTag status={c.status} /></div>
            {c.status === "rejected" && <p className="bad">Rejected: {c.rejection_reason}</p>}
            <table className="details">
              <tbody>
                <tr><th>Student</th><td>{c.student_name} ({c.student_id})</td></tr>
                <tr><th>Course</th><td>{c.course}</td></tr>
                <tr><th>Academic year</th><td>{c.academic_year}</td></tr>
                <tr><th>Result</th><td>{c.result}</td></tr>
                <tr><th>Certificate ID</th><td>{c.cert_id ? <Link to={`/verify/${c.cert_id}`}><code>{c.cert_id}</code></Link> : "Assigned after approval"}</td></tr>
                <tr><th>Issued</th><td>{fmtDate(c.issue_date)}</td></tr>
              </tbody>
            </table>
          </section>
          <div className="stack">
            <RiskPanel risk={c.risk} audience="faculty" />
            <section className="card">
              <h2>History</h2>
              <HistoryList items={c.history} />
            </section>
          </div>
          <section className="card">
            <h2>OCR result</h2>
            <OcrTable ocr={c.ocr} cert={c} />
          </section>
        </div>
      )}
    </div>
  );
}
