import { useState } from "react";
import { ethers } from "ethers";
import { getWriteContract, errorMessage } from "../lib/chain";

function useTx() {
  const [msg, setMsg] = useState(null);
  const run = async (fn, success) => {
    setMsg({ cls: "info", text: "Confirm in MetaMask…" });
    try {
      const tx = await fn(await getWriteContract());
      setMsg({ cls: "info", text: "Waiting for confirmation…" });
      await tx.wait();
      setMsg({ cls: "good", text: success });
      return true;
    } catch (e) {
      setMsg({ cls: "bad", text: errorMessage(e) });
      return false;
    }
  };
  return [msg, run];
}

export default function Manage({ wallet }) {
  const [issuer, setIssuer] = useState({ address: "", name: "" });
  const [removeAddr, setRemoveAddr] = useState("");
  const [revoke, setRevoke] = useState({ certId: "", reason: "" });
  const [issuerMsg, runIssuer] = useTx();
  const [revokeMsg, runRevoke] = useTx();

  if (!wallet.account)
    return (
      <div className="card narrow">
        <h2>Manage</h2>
        <p>Connect the admin or issuer wallet to continue.</p>
        <button className="btn" onClick={wallet.connect}>Connect MetaMask</button>
      </div>
    );

  const addIssuer = async (e) => {
    e.preventDefault();
    if (!ethers.isAddress(issuer.address)) return;
    if (await runIssuer((c) => c.addIssuer(issuer.address, issuer.name), `Added ${issuer.name} as an issuer.`)) {
      setIssuer({ address: "", name: "" });
      wallet.refreshRole();
    }
  };

  const removeIssuer = async (e) => {
    e.preventDefault();
    if (await runIssuer((c) => c.removeIssuer(removeAddr), "Issuer removed.")) setRemoveAddr("");
  };

  const doRevoke = async (e) => {
    e.preventDefault();
    if (await runRevoke((c) => c.revokeCertificate(revoke.certId.trim(), revoke.reason), `Certificate ${revoke.certId} revoked.`))
      setRevoke({ certId: "", reason: "" });
  };

  return (
    <div className="two-col">
      {wallet.role.isAdmin ? (
        <div className="card">
          <h2>Authorized issuers</h2>
          <form onSubmit={addIssuer}>
            <label>Wallet address<input required value={issuer.address} onChange={(e) => setIssuer({ ...issuer, address: e.target.value })} placeholder="0x…" /></label>
            {issuer.address && !ethers.isAddress(issuer.address) && <p className="bad small">Not a valid address</p>}
            <label>Institution / department name<input required value={issuer.name} onChange={(e) => setIssuer({ ...issuer, name: e.target.value })} placeholder="ABC College – CSE Dept" /></label>
            <button className="btn">Add issuer</button>
          </form>
          <hr />
          <form onSubmit={removeIssuer}>
            <label>Remove issuer (address)<input required value={removeAddr} onChange={(e) => setRemoveAddr(e.target.value)} placeholder="0x…" /></label>
            <button className="btn danger">Remove issuer</button>
          </form>
          {issuerMsg && <p className={issuerMsg.cls}>{issuerMsg.text}</p>}
        </div>
      ) : (
        <div className="card"><h2>Authorized issuers</h2><p className="muted">Only the admin wallet can add or remove issuers.</p></div>
      )}

      <form className="card" onSubmit={doRevoke}>
        <h2>Revoke a certificate</h2>
        <p className="muted">Use this when a certificate was issued by mistake. The original record stays on-chain, marked as revoked.</p>
        <label>Certificate ID<input required value={revoke.certId} onChange={(e) => setRevoke({ ...revoke, certId: e.target.value })} placeholder="21CS045-483920" /></label>
        <label>Reason<input required value={revoke.reason} onChange={(e) => setRevoke({ ...revoke, reason: e.target.value })} placeholder="Issued with wrong grade" /></label>
        <button className="btn danger" disabled={!wallet.role.isIssuer && !wallet.role.isAdmin}>Revoke</button>
        {revokeMsg && <p className={revokeMsg.cls}>{revokeMsg.text}</p>}
      </form>
    </div>
  );
}
