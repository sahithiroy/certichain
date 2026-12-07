import { Link } from "react-router-dom";

export default function Home() {
  return (
    <>
      <section className="hero">
        <h1>Tamper-proof academic certificates</h1>
        <p>
          Institutions record each certificate's SHA-256 fingerprint on the blockchain. Anyone can check a
          certificate in seconds. If even one character has changed, the fingerprint won't match.
        </p>
        <div className="row">
          <Link className="btn" to="/verify">Verify a certificate</Link>
          <Link className="btn secondary" to="/student">Find my certificates</Link>
        </div>
      </section>

      <section className="grid3">
        <div className="card">
          <h3>1 · Issue</h3>
          <p>An authorized faculty member uploads the certificate. Its SHA-256 hash, storage ID and details are written to the smart contract.</p>
        </div>
        <div className="card">
          <h3>2 · Share</h3>
          <p>The student gets a unique certificate ID and a QR code, and can share the certificate with any employer.</p>
        </div>
        <div className="card">
          <h3>3 · Verify</h3>
          <p>The verifier scans the QR code or uploads the file. It is re-hashed and compared on-chain to show <b>Valid</b>, <b>Tampered</b> or <b>Revoked</b>.</p>
        </div>
      </section>
    </>
  );
}
