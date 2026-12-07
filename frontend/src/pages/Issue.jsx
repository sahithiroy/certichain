import { useState } from "react";
import { getWriteContract, getReadContract, errorMessage } from "../lib/chain";
import { sha256File, uploadFile } from "../lib/storage";
import CertQR from "../components/CertQR";

// UID = studentID + "-" + random number (formula 4 in the paper); the contract rejects duplicates.
const makeCertId = (studentId) => `${studentId.trim().toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`;

export default function Issue({ wallet }) {
  const [form, setForm] = useState({ studentId: "", studentName: "", course: "" });
  const [file, setFile] = useState(null);
  const [step, setStep] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (!wallet.account)
    return (
      <div className="card narrow">
        <h2>Issue a certificate</h2>
        <p>Faculty and admins must connect their MetaMask wallet to issue certificates.</p>
        <button className="btn" onClick={wallet.connect}>Connect MetaMask</button>
      </div>
    );

  if (!wallet.role.isIssuer)
    return (
      <div className="card narrow">
        <h2>Not authorized</h2>
        <p>The wallet <code>{wallet.account}</code> is not an authorized issuer. Ask the admin to add it on the <b>Manage</b> page.</p>
      </div>
    );

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setResult(null);
    if (!file) return setError("Choose a certificate file (PDF/PNG/JPG).");
    try {
      setStep("1/4 Computing SHA-256 fingerprint…");
      const hash = await sha256File(file);

      setStep("2/4 Uploading file to off-chain storage…");
      const { storageId, sha256 } = await uploadFile(file);
      if ("0x" + sha256 !== hash) throw new Error("Hash mismatch between browser and storage server");

      let certId = makeCertId(form.studentId);
      const read = getReadContract();
      while (await read.exists(certId)) certId = makeCertId(form.studentId);

      setStep("3/4 Confirm the transaction in MetaMask…");
      const contract = await getWriteContract();
      const tx = await contract.issueCertificate(
        certId, hash, storageId, form.studentId.trim().toUpperCase(), form.studentName.trim(), form.course.trim()
      );

      setStep("4/4 Waiting for the block to be mined…");
      const receipt = await tx.wait();
      setResult({ certId, hash, storageId, txHash: receipt.hash, block: receipt.blockNumber, gas: receipt.gasUsed.toString() });
      setForm({ studentId: "", studentName: "", course: "" });
      setFile(null);
      e.target.reset();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setStep("");
    }
  };

  return (
    <div className="two-col">
      <form className="card" onSubmit={submit}>
        <h2>Issue a certificate</h2>
        <p className="muted">Issuing as <b>{wallet.role.name || "issuer"}</b></p>
        <label>Student ID / Roll no.<input required value={form.studentId} onChange={set("studentId")} placeholder="21CS045" /></label>
        <label>Student name<input required value={form.studentName} onChange={set("studentName")} placeholder="Asha Rao" /></label>
        <label>Course / Degree<input required value={form.course} onChange={set("course")} placeholder="B.Tech Computer Science (2021–25)" /></label>
        <label>Certificate file (PDF, PNG or JPG, max 10 MB)
          <input required type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => setFile(e.target.files[0])} />
        </label>
        <button className="btn" disabled={!!step}>{step ? "Working…" : "Issue on blockchain"}</button>
        {step && <p className="info">{step}</p>}
        {error && <p className="bad">{error}</p>}
      </form>

      {result && (
        <div className="card">
          <h2 className="good">✅ Certificate issued</h2>
          <table className="details"><tbody>
            <tr><th>Certificate ID</th><td><code>{result.certId}</code></td></tr>
            <tr><th>SHA-256</th><td><code className="hash">{result.hash}</code></td></tr>
            <tr><th>Storage</th><td><code className="hash">{result.storageId}</code></td></tr>
            <tr><th>Transaction</th><td><code className="hash">{result.txHash}</code></td></tr>
            <tr><th>Block / Gas</th><td>#{result.block} · {result.gas} gas</td></tr>
          </tbody></table>
          <p>Give the student this QR code. You can also print it on the certificate.</p>
          <CertQR certId={result.certId} size={180} />
        </div>
      )}
    </div>
  );
}
