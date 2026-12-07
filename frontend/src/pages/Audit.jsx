import { useEffect, useState } from "react";
import { getReadContract, shortAddr, errorMessage, isDeployed, deploymentInfo } from "../lib/chain";

/** Transparent audit trail built from the contract's events. */
export default function Audit() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  const load = async () => {
    setError("");
    try {
      const c = getReadContract();
      const from = deploymentInfo.deployBlock || 0;
      const [issued, revoked, issuers] = await Promise.all([
        c.queryFilter(c.filters.CertificateIssued(), from),
        c.queryFilter(c.filters.CertificateRevoked(), from),
        c.queryFilter(c.filters.IssuerAdded(), from),
      ]);
      const all = [
        ...issued.map((e) => ({ type: "Issued", detail: `${e.args.certId} → student ${e.args.studentId}`, by: e.args.issuer, time: e.args.issuedAt, e })),
        ...revoked.map((e) => ({ type: "Revoked", detail: `${e.args.certId}: ${e.args.reason}`, by: e.args.issuer, time: e.args.revokedAt, e })),
        ...issuers.map((e) => ({ type: "Issuer added", detail: e.args.name, by: e.args.issuer, time: null, e })),
      ].sort((a, b) => b.e.blockNumber - a.e.blockNumber || b.e.index - a.e.index);
      setRows(all);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  useEffect(() => { if (isDeployed()) load(); }, []);

  return (
    <div className="card">
      <div className="row between">
        <h2>Audit log</h2>
        <button className="btn small secondary" onClick={load}>Refresh</button>
      </div>
      <p className="muted">Every action is a permanent blockchain event. Anyone can read this log, and nobody can edit it.</p>
      {error && <p className="bad">{error}</p>}
      {rows && rows.length === 0 && <p className="muted">No events yet.</p>}
      {rows && rows.length > 0 && (
        <table className="log">
          <thead><tr><th>Block</th><th>Event</th><th>Details</th><th>By</th><th>Time</th><th>Tx</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.e.transactionHash + r.e.index}>
                <td>#{r.e.blockNumber}</td>
                <td><span className={`tag ${r.type === "Revoked" ? "revoked" : "valid"}`}>{r.type}</span></td>
                <td>{r.detail}</td>
                <td title={r.by}>{shortAddr(r.by)}</td>
                <td>{r.time ? new Date(Number(r.time) * 1000).toLocaleString() : "—"}</td>
                <td title={r.e.transactionHash}><code>{r.e.transactionHash.slice(0, 10)}…</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
