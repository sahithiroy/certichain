import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { homeFor, useAuth } from "../lib/auth";
import { ErrorText } from "../components/ui";

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  // A new installation has no admin yet: send the visitor to the first-run setup page
  useEffect(() => {
    if (user) return;
    api("/api/auth/setup").then((s) => { if (s.needsSetup) navigate("/setup", { replace: true }); }).catch(() => {});
  }, [user, navigate]);

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const u = await login(email, password);
      const from = location.state?.from;
      navigate(from && from !== "/login" ? from : homeFor(u.role), { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <form className="card narrow" onSubmit={submit}>
      <h2>Log in</h2>
      <p className="muted small">For students, faculty and administrators. Employers do not need an account to verify a certificate.</p>
      <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required /></label>
      <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></label>
      <ErrorText error={error} />
      <div className="row between">
        <button className="btn" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
        <Link to="/register" className="small">Create an account</Link>
      </div>
    </form>
  );
}
