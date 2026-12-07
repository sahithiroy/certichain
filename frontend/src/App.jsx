import { useEffect, useState, useCallback } from "react";
import { NavLink, Route, Routes } from "react-router-dom";
import { connectWallet, getReadContract, isDeployed, shortAddr, errorMessage, deploymentInfo } from "./lib/chain";
import Home from "./pages/Home";
import Issue from "./pages/Issue";
import Student from "./pages/Student";
import Verify from "./pages/Verify";
import Manage from "./pages/Manage";
import Audit from "./pages/Audit";

export default function App() {
  const [account, setAccount] = useState(null);
  const [role, setRole] = useState({ isAdmin: false, isIssuer: false, name: "" });
  const [walletError, setWalletError] = useState("");

  const loadRole = useCallback(async (addr) => {
    if (!addr || !isDeployed()) return setRole({ isAdmin: false, isIssuer: false, name: "" });
    try {
      const c = getReadContract();
      const [admin, issuer, name] = await Promise.all([c.admin(), c.isIssuer(addr), c.issuerName(addr)]);
      setRole({ isAdmin: admin.toLowerCase() === addr.toLowerCase(), isIssuer: issuer, name });
    } catch (e) {
      setWalletError(errorMessage(e));
    }
  }, []);

  const connect = async () => {
    setWalletError("");
    try {
      const addr = await connectWallet();
      setAccount(addr);
      loadRole(addr);
    } catch (e) {
      setWalletError(errorMessage(e));
    }
  };

  useEffect(() => {
    if (!window.ethereum) return;
    window.ethereum.request({ method: "eth_accounts" }).then((accs) => {
      if (accs[0]) { setAccount(accs[0]); loadRole(accs[0]); }
    });
    const onChange = (accs) => { setAccount(accs[0] || null); loadRole(accs[0]); };
    window.ethereum.on?.("accountsChanged", onChange);
    return () => window.ethereum.removeListener?.("accountsChanged", onChange);
  }, [loadRole]);

  const wallet = { account, role, connect, refreshRole: () => loadRole(account) };

  return (
    <div className="app">
      <header className="topbar">
        <NavLink to="/" className="brand">🎓 CertiChain</NavLink>
        <nav>
          <NavLink to="/verify">Verify</NavLink>
          <NavLink to="/student">Student</NavLink>
          <NavLink to="/issue">Issue</NavLink>
          <NavLink to="/manage">Manage</NavLink>
          <NavLink to="/audit">Audit log</NavLink>
        </nav>
        <div className="wallet">
          {account ? (
            <span className="pill" title={account}>
              {role.isAdmin ? "Admin" : role.isIssuer ? "Issuer" : "Viewer"} · {shortAddr(account)}
            </span>
          ) : (
            <button className="btn small" onClick={connect}>Connect MetaMask</button>
          )}
        </div>
      </header>

      {!isDeployed() && (
        <div className="banner error">
          Contract not deployed yet. Run <code>npm run deploy:local</code> in the <code>blockchain</code> folder, then reload.
        </div>
      )}
      {walletError && <div className="banner error">{walletError}</div>}

      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/verify" element={<Verify />} />
          <Route path="/student" element={<Student />} />
          <Route path="/issue" element={<Issue wallet={wallet} />} />
          <Route path="/manage" element={<Manage wallet={wallet} />} />
          <Route path="/audit" element={<Audit />} />
        </Routes>
      </main>

      <footer className="footer">
        Network: {deploymentInfo.network} (chain {deploymentInfo.chainId}) · Contract: {shortAddr(deploymentInfo.address) || "—"}
      </footer>
    </div>
  );
}
