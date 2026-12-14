import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useLoad } from "../lib/useLoad";
import { ErrorText, Field, Loading } from "../components/ui";

// First-run page: creates the first administrator account. It only works while the system has no
// admin; after that, admins create further admin, faculty and student accounts on the Users page.
export default function Setup() {
  const { setupAdmin } = useAuth();
  const navigate = useNavigate();
  const status = useLoad(() => api("/api/auth/setup"), []);
  const [f, setF] = useState({ name: "", email: "", password: "", confirm: "", setupCode: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  if (status.loading) return <Loading />;
  if (status.error) return <div className="card narrow"><ErrorText error={status.error} /></div>;
  if (!status.data.needsSetup)
    return (
      <div className="card narrow center">
        <h2>Setup is complete</h2>
        <p className="muted">This system already has an administrator. Log in, or ask an administrator to create your account.</p>
        <Link className="btn" to="/login">Log in</Link>
      </div>
    );

  const submit = async (e) => {
    e.preventDefault();
    if (f.password !== f.confirm) return setError(new Error("The passwords do not match"));
    setBusy(true);
    setError(null);
    try {
      const { confirm: _c, ...body } = f;
      await setupAdmin(body);
      navigate("/admin/users", { replace: true, state: { welcome: true } });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <form className="card narrow" onSubmit={submit}>
      <h2>Welcome to CertiChain</h2>
      <p className="muted small">
        This is a new installation. Create the first <strong>administrator</strong> account. You can then add more
        admins, faculty and students from the <strong>Users</strong> page.
      </p>
      <Field label="Your name"><input value={f.name} onChange={set("name")} required /></Field>
      <Field label="Email"><input type="email" value={f.email} onChange={set("email")} autoComplete="username" required /></Field>
      <Field label="Password" hint="At least 8 characters.">
        <input type="password" value={f.password} onChange={set("password")} autoComplete="new-password" required minLength={8} />
      </Field>
      <Field label="Confirm password">
        <input type="password" value={f.confirm} onChange={set("confirm")} autoComplete="new-password" required minLength={8} />
      </Field>
      {status.data.codeRequired && (
        <Field label="Setup code" hint="The SETUP_CODE value from the backend's .env file.">
          <input value={f.setupCode} onChange={set("setupCode")} autoComplete="off" required />
        </Field>
      )}
      <ErrorText error={error} />
      <button className="btn" disabled={busy}>{busy ? "Creating…" : "Create administrator account"}</button>
    </form>
  );
}
