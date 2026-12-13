import { useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { api, downloadFile } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { CopyButton, Empty, ErrorText, Loading, StatusTag, fmtDate, fmtDateTime } from "../components/ui";

export default function Student() {
  const certs = useLoad(() => api("/api/student/certificates"));
  const notes = useLoad(() => api("/api/student/notifications"));
  const unread = (notes.data || []).filter((n) => !n.read_at);

  const markRead = async (id) => {
    await api(`/api/student/notifications/${id}/read`, { method: "POST" });
    notes.reload();
  };

  return (
    <div className="stack">
      <div className="row between">
        <h1>My certificates</h1>
      </div>

      {unread.length > 0 && (
        <section className="card notices">
          <h2>Notifications</h2>
          <ul className="plain">
            {unread.map((n) => (
              <li key={n.id} className={`notice ${n.type}`}>
                <div>
                  <strong className="cap">{n.type}</strong> · {n.message}
                  <div className="muted small">{fmtDateTime(n.created_at)}</div>
                </div>
                <button className="btn small secondary" onClick={() => markRead(n.id)}>Dismiss</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {certs.loading && <Loading />}
      <ErrorText error={certs.error} />
      {certs.data?.length === 0 && (
        <Empty title="No certificates yet">
          Certificates appear here once your institution has approved and issued them.
        </Empty>
      )}
      <div className="cert-list">
        {certs.data?.map((c) => <CertificateCard key={c.id} c={c} />)}
      </div>
    </div>
  );
}

function CertificateCard({ c }) {
  const [error, setError] = useState(null);
  const active = c.status === "issued";
  const link = c.verifyUrl;

  return (
    <article className={`card cert ${active ? "" : "inactive"}`}>
      <div className="cert-body">
        <div className="row">
          <h3>{c.course}</h3>
          <StatusTag status={c.status} />
        </div>
        <p className="muted">{c.academic_year} · {c.result}</p>
        <p className="small">Certificate ID: <code>{c.cert_id}</code> · Issued {fmtDate(c.issue_date)}</p>
        {c.status === "revoked" && <p className="small warn-text">This certificate was revoked{c.revoke_reason ? `: ${c.revoke_reason}` : "."}</p>}
        {c.status === "superseded" && <p className="small warn-text">This certificate was corrected and replaced by a newer one. Share the newer certificate instead.</p>}
        <div className="row actions">
          <button className="btn small" onClick={() => downloadFile(`/api/student/certificates/${c.cert_id}/pdf`, `${c.cert_id}.pdf`).catch(setError)}>
            Download PDF
          </button>
          <Link className="btn small secondary" to={`/verify/${c.cert_id}`}>Open verification page</Link>
          {active && <CopyButton text={link} label="Copy verification link" />}
        </div>
        <ErrorText error={error} />
      </div>
      {active && (
        <div className="qr">
          <QRCodeSVG value={`${link}?src=qr`} size={112} marginSize={1} title={`QR code for ${c.cert_id}`} />
          <span className="muted small">Same QR as on the PDF</span>
        </div>
      )}
    </article>
  );
}
