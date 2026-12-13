import { Link } from "react-router-dom";
import { homeFor, useAuth } from "../lib/auth";

export default function Home() {
  const { user } = useAuth();
  return (
    <>
      <section className="hero">
        <h1>Verify academic certificates in seconds</h1>
        <p>
          The institution issues each certificate with a QR code and records its fingerprint on a blockchain.
          Employers scan the QR code or enter the certificate ID to see the official record. No login needed.
        </p>
        <div className="row">
          <Link className="btn" to="/verify">Verify a certificate</Link>
          {user ? (
            <Link className="btn secondary" to={homeFor(user.role)}>Go to my dashboard</Link>
          ) : (
            <Link className="btn secondary" to="/login">Student / staff login</Link>
          )}
        </div>
      </section>

      <section className="grid3">
        <div className="card">
          <h3>1 · Submit and approve</h3>
          <p className="muted">Faculty submit certificate details and the scanned certificate. A different administrator reviews and approves or rejects each one.</p>
        </div>
        <div className="card">
          <h3>2 · Issue</h3>
          <p className="muted">On approval the system gives the certificate a random ID and adds a QR code to the PDF. It then records the final file's fingerprint on the blockchain.</p>
        </div>
        <div className="card">
          <h3>3 · Verify</h3>
          <p className="muted">Anyone can check the official record and its status. They can also upload a PDF to confirm it is the exact registered file.</p>
        </div>
      </section>
    </>
  );
}
