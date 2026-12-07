import { fileUrl } from "../lib/storage";
import { shortAddr } from "../lib/chain";

export default function CertDetails({ cert }) {
  const url = fileUrl(cert.storageId);
  return (
    <table className="details">
      <tbody>
        <tr><th>Certificate ID</th><td><code>{cert.certId}</code></td></tr>
        <tr><th>Student</th><td>{cert.studentName} ({cert.studentId})</td></tr>
        <tr><th>Course</th><td>{cert.course}</td></tr>
        <tr><th>Issued by</th><td>{cert.institution} <span className="muted">({shortAddr(cert.issuer)})</span></td></tr>
        <tr><th>Issued on</th><td>{cert.issuedAt.toLocaleString()}</td></tr>
        <tr><th>On-chain hash</th><td><code className="hash">{cert.fileHash}</code></td></tr>
        <tr><th>Stored file</th><td>{url ? <a href={url} target="_blank" rel="noreferrer">View / download</a> : "—"}</td></tr>
        {cert.revoked && <tr><th>Revoked</th><td className="bad">Yes: {cert.revokeReason || "no reason given"}</td></tr>}
      </tbody>
    </table>
  );
}
