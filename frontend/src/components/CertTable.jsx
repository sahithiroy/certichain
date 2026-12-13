import { Link } from "react-router-dom";
import { StatusTag, fmtDate } from "./ui";
import { RiskTag } from "./Risk";

/** Admin certificate table; each row links to the review page. */
export default function CertTable({ rows, showDecision = true }) {
  return (
    <div className="table-wrap">
      <table className="log">
        <thead>
          <tr>
            <th>#</th><th>Student</th><th>Course</th><th>Submitted by</th><th>Submitted</th><th>Status</th><th>AI risk</th>
            {showDecision && <th>Certificate ID</th>}<th />
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id}>
              <td>{c.id}{c.batch_id && <div className="muted small">Batch #{c.batch_id}</div>}</td>
              <td>{c.student_name}<div className="muted small">{c.student_id}</div></td>
              <td>
                {c.course}<div className="muted small">{c.academic_year}</div>
                {c.replaces_id && <div className="tag warn small-tag">Correction</div>}
              </td>
              <td>{c.submitted_by_name}</td>
              <td>{fmtDate(c.submitted_at)}</td>
              <td><StatusTag status={c.status} /></td>
              <td><RiskTag level={c.risk_level} /></td>
              {showDecision && <td>{c.cert_id ? <code>{c.cert_id}</code> : <span className="muted">—</span>}</td>}
              <td><Link to={`/admin/certificates/${c.id}`} className="btn small secondary">Review</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
