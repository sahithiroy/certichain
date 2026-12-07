import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getReadContract, STATUS, toCert, errorMessage, isDeployed } from "../lib/chain";
import { sha256File, fetchStoredFile } from "../lib/storage";
import CertDetails from "../components/CertDetails";

const RESULT = {
  Valid: { cls: "valid", icon: "✅", text: "Authentic. This document matches the certificate recorded on the blockchain." },
  Tampered: { cls: "tampered", icon: "❌", text: "Tampered. This document's fingerprint does NOT match the one on the blockchain." },
  Revoked: { cls: "revoked", icon: "⚠️", text: "Revoked. The issuer has withdrawn this certificate." },
  NotFound: { cls: "tampered", icon: "❓", text: "No certificate with this ID exists on the blockchain." },
};

export default function Verify() {
  const [params, setParams] = useSearchParams();
  const [certId, setCertId] = useState(params.get("id") || "");
  const [file, setFile] = useState(null);
  const [cert, setCert] = useState(null);
  const [outcome, setOutcome] = useState(null); // { status, computed, source }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (id, uploaded) => {
    setError(""); setOutcome(null); setCert(null);
    if (!id) return setError("Enter a certificate ID.");
    setBusy(true);
    try {
      const contract = getReadContract();
      if (!(await contract.exists(id))) return setOutcome({ status: "NotFound" });
      const c = toCert(await contract.getCertificate(id));
      setCert(c);

      // Use the uploaded document if given; otherwise re-download the officially stored copy.
      const blob = uploaded || (await fetchStoredFile(c.storageId));
      const computed = await sha256File(blob);
      const status = STATUS[Number(await contract.verifyCertificate(id, computed))];
      setOutcome({ status, computed, source: uploaded ? `uploaded file "${uploaded.name}"` : "the officially stored copy" });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  // Opened from a QR code: verify automatically.
  useEffect(() => {
    const id = params.get("id");
    if (id && isDeployed()) run(id, null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = (e) => {
    e.preventDefault();
    setParams(certId ? { id: certId.trim() } : {});
    run(certId.trim(), file);
  };

  const r = outcome && RESULT[outcome.status];

  return (
    <div className="two-col">
      <form className="card" onSubmit={submit}>
        <h2>Verify a certificate</h2>
        <p className="muted">No wallet or login is needed. Verification is a free read from the blockchain.</p>
        <label>Certificate ID<input value={certId} onChange={(e) => setCertId(e.target.value)} placeholder="21CS045-483920" /></label>
        <label>Certificate file you received (optional)
          <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => setFile(e.target.files[0] || null)} />
        </label>
        <p className="muted small">
          If you upload the file a candidate gave you, that exact document is checked. If you leave it empty, the
          official copy in storage is checked.
        </p>
        <button className="btn" disabled={busy}>{busy ? "Verifying…" : "Verify"}</button>
        {error && <p className="bad">{error}</p>}
      </form>

      {r && (
        <div className="card">
          <div className={`result ${r.cls}`}>
            <span className="big">{r.icon} {outcome.status}</span>
            <p>{r.text}</p>
          </div>
          {outcome.computed && (
            <p className="small">
              Checked {outcome.source}.<br />
              Computed SHA-256: <code className="hash">{outcome.computed}</code>
            </p>
          )}
          {cert && <CertDetails cert={cert} />}
        </div>
      )}
    </div>
  );
}
