import { useState } from "react";
import { getReadContract, toCert, errorMessage } from "../lib/chain";
import { fileUrl } from "../lib/storage";
import CertQR from "../components/CertQR";

export default function Student() {
  const [studentId, setStudentId] = useState("");
  const [certs, setCerts] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const search = async (e) => {
    e.preventDefault();
    setError(""); setCerts(null); setBusy(true);
    try {
      const c = getReadContract();
      const ids = await c.getStudentCertificates(studentId.trim().toUpperCase());
      const list = await Promise.all(ids.map(async (id) => toCert(await c.getCertificate(id))));
      setCerts(list.reverse());
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <form className="card narrow" onSubmit={search}>
        <h2>My certificates</h2>
        <label>Student ID / Roll no.<input required value={studentId} onChange={(e) => setStudentId(e.target.value)} placeholder="21CS045" /></label>
        <button className="btn" disabled={busy}>{busy ? "Loading…" : "Show certificates"}</button>
        {error && <p className="bad">{error}</p>}
      </form>

      {certs && certs.length === 0 && <p className="center muted">No certificates found for this student ID.</p>}

      <div className="cert-list">
        {certs?.map((c) => (
          <div className="card cert" key={c.certId}>
            <div>
              <h3>{c.course}</h3>
              <p><b>{c.studentName}</b> · {c.institution}</p>
              <p className="muted small">ID <code>{c.certId}</code> · issued {c.issuedAt.toLocaleDateString()}</p>
              {c.revoked
                ? <span className="tag revoked">Revoked: {c.revokeReason}</span>
                : <span className="tag valid">Active on blockchain</span>}
              <p>{fileUrl(c.storageId) && <a href={fileUrl(c.storageId)} target="_blank" rel="noreferrer">Download certificate</a>}</p>
            </div>
            <CertQR certId={c.certId} />
          </div>
        ))}
      </div>
    </>
  );
}
