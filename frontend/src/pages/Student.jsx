import { useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { api, downloadFile } from "../lib/api";
import { useLoad } from "../lib/useLoad";
import { CopyButton, Empty, ErrorText, Loading, StatusTag, fmtDate, fmtDateTime } from "../components/ui";

const SHARE_FIELDS = [
  ["studentName", "Your name"], ["studentId", "Student ID"], ["course", "Course"], ["academicYear", "Academic year"],
  ["result", "Result / marks"], ["institution", "Institution"], ["issueDate", "Issue date"],
];
const DEFAULT_FIELDS = ["studentName", "course", "academicYear", "institution", "issueDate"];
const EXPIRY = [[1, "1 day"], [7, "7 days"], [30, "30 days"], [90, "90 days"], [180, "6 months"], [365, "1 year"]];
const FIELD_LABEL = Object.fromEntries(SHARE_FIELDS);

export default function Student() {
  const certs = useLoad(() => api("/api/student/certificates"));
  const notes = useLoad(() => api("/api/student/notifications"));
  const links = useLoad(() => api("/api/student/share-links"));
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
        {certs.data?.map((c) => (
          <CertificateCard key={c.id} c={c} links={(links.data || []).filter((l) => l.certId === c.cert_id)} reloadLinks={links.reload} />
        ))}
      </div>
    </div>
  );
}

function CertificateCard({ c, links, reloadLinks }) {
  const [error, setError] = useState(null);
  const [sharing, setSharing] = useState(false);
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
          {active && !sharing && <button className="btn small secondary" onClick={() => setSharing(true)}>Create share link</button>}
        </div>
        <ErrorText error={error} />
        {sharing && <ShareForm certId={c.cert_id} onDone={() => { setSharing(false); reloadLinks(); }} onCancel={() => setSharing(false)} />}
        {links.length > 0 && <ShareLinkList links={links} reload={reloadLinks} />}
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

/** Student chooses visible details and expiry for a new share link (6.5). */
function ShareForm({ certId, onDone, onCancel }) {
  const [fields, setFields] = useState(DEFAULT_FIELDS);
  const [days, setDays] = useState(30);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const toggle = (f) => setFields((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]));

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(`/api/student/certificates/${certId}/share-links`, { method: "POST", json: { fields, expiresInDays: days } });
      onDone();
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <form className="share-form" onSubmit={create}>
      <h4>New share link</h4>
      <p className="muted small">
        Anyone with the link can see the certificate's status and the details you tick. The certificate ID and status are
        always shown.
      </p>
      <fieldset className="checks">
        <legend className="small">Details to show</legend>
        {SHARE_FIELDS.map(([f, label]) => (
          <label key={f} className="check">
            <input type="checkbox" checked={fields.includes(f)} onChange={() => toggle(f)} /> {label}
          </label>
        ))}
      </fieldset>
      <div className="row">
        <label className="inline-label">
          Link expires after
          <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {EXPIRY.map(([d, l]) => <option key={d} value={d}>{l}</option>)}
          </select>
        </label>
      </div>
      <ErrorText error={error} />
      <div className="row">
        <button className="btn small" disabled={busy}>{busy ? "Creating…" : "Create link"}</button>
        <button type="button" className="btn small secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

const STATE_TAG = { active: ["Active", "good"], expired: ["Expired", "neutral"], cancelled: ["Cancelled", "neutral"] };

function ShareLinkList({ links, reload }) {
  const [error, setError] = useState(null);
  const cancel = async (id) => {
    if (!window.confirm("Cancel this link? Anyone who has it will no longer be able to open it.")) return;
    setError(null);
    try {
      await api(`/api/student/share-links/${id}/cancel`, { method: "POST" });
      reload();
    } catch (err) {
      setError(err);
    }
  };
  return (
    <div className="share-links">
      <h4>Share links</h4>
      <ErrorText error={error} />
      <ul className="plain">
        {links.map((l) => {
          const [label, tone] = STATE_TAG[l.state];
          return (
            <li key={l.id} className={`share-link ${l.state}`}>
              <div className="grow">
                <div className="row">
                  <span className={`tag ${tone}`}>{label}</span>
                  <span className="small">Shows: {l.fields.length ? l.fields.map((f) => FIELD_LABEL[f] || f).join(", ") : "status only"}</span>
                </div>
                <div className="muted small">
                  Opened {l.viewCount} {l.viewCount === 1 ? "time" : "times"}
                  {l.lastViewedAt && <> · last {fmtDateTime(l.lastViewedAt)}</>}
                  {" · "}
                  {l.state === "cancelled" ? <>cancelled {fmtDateTime(l.cancelledAt)}</>
                    : <>{l.state === "expired" ? "expired" : "expires"} {fmtDateTime(l.expiresAt)}</>}
                </div>
              </div>
              {l.state === "active" && (
                <div className="row">
                  <CopyButton text={l.url} label="Copy link" />
                  <button className="btn small danger-outline" onClick={() => cancel(l.id)}>Cancel link</button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
