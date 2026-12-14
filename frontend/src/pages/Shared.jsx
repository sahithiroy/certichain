import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { Loading, fmtDateTime } from "../components/ui";
import { PdfCheck, ResultCard } from "./Verify";

/** Public page for a student's share link: shows only the details the student chose (6.5). */
export default function Shared() {
  const { token } = useParams();
  const [record, setRecord] = useState(null);
  const [pdfResult, setPdfResult] = useState(null);
  const [error, setError] = useState(null);
  const loaded = useRef(null);

  useEffect(() => {
    if (loaded.current === token) return; // React dev mode runs effects twice: count one view
    loaded.current = token;
    setRecord(null);
    setError(null);
    api(`/api/verify/share/${encodeURIComponent(token)}`).then(setRecord).catch(setError);
  }, [token]);

  if (error) {
    const gone = error.status === 410;
    return (
      <div className="verify">
        <section className="card narrow center">
          <h1>{gone ? "This link is no longer available" : "Link not found"}</h1>
          <p className="muted">
            {gone ? error.message : "This share link does not exist. Check that you copied the whole link."}{" "}
            Ask the certificate holder for a new link, or check the certificate ID yourself.
          </p>
          <Link className="btn" to="/verify">Verify by certificate ID</Link>
        </section>
      </div>
    );
  }
  if (!record) return <div className="verify"><Loading text="Checking the official record…" /></div>;

  return (
    <div className="verify">
      <h1>Shared certificate</h1>
      <p className="muted lead">
        The certificate holder shared this link with you. It shows the institution's official record and current
        status, with the details the holder chose to share.
        {record.shareLink?.expiresAt && <> The link works until {fmtDateTime(record.shareLink.expiresAt)}.</>}
      </p>
      <ResultCard r={pdfResult || record} />
      {record.result !== "not_found" && (
        <PdfCheck shareToken={token} onResult={setPdfResult} title="Also check a PDF file (optional)" />
      )}
    </div>
  );
}
