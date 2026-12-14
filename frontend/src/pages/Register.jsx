import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { Alert, ErrorText, Field } from "../components/ui";

export default function Register() {
  const [f, setF] = useState({ role: "student", name: "", email: "", studentId: "", password: "", confirm: "" });
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (f.password !== f.confirm) return setError(new Error("The passwords do not match"));
    setBusy(true);
    setError(null);
    try {
      const { confirm: _c, ...body } = f;
      const r = await api("/api/auth/register", { method: "POST", json: body });
      setDone(r.message);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  if (done)
    return (
      <div className="card narrow">
        <h2>Account created</h2>
        <Alert kind="success">{done}</Alert>
        <Link to="/login" className="btn">Go to login</Link>
      </div>
    );

  return (
    <form className="card narrow" onSubmit={submit}>
      <h2>Create an account</h2>
      <Field label="I am a">
        <select value={f.role} onChange={set("role")}>
          <option value="student">Student</option>
          <option value="faculty">Faculty member</option>
        </select>
      </Field>
      <Field label="Full name"><input value={f.name} onChange={set("name")} required autoComplete="name" /></Field>
      <Field label="Email"><input type="email" value={f.email} onChange={set("email")} required autoComplete="email" /></Field>
      {f.role === "student" && (
        <Field label="Student ID" hint="Your roll number. It links your account to your certificates.">
          <input value={f.studentId} onChange={set("studentId")} required />
        </Field>
      )}
      <Field label="Password" hint="At least 8 characters">
        <input type="password" value={f.password} onChange={set("password")} required minLength={8} autoComplete="new-password" />
      </Field>
      <Field label="Confirm password">
        <input type="password" value={f.confirm} onChange={set("confirm")} required autoComplete="new-password" />
      </Field>
      <p className="muted small">An administrator checks and activates new accounts before you can log in.</p>
      <ErrorText error={error} />
      <div className="row between">
        <button className="btn" disabled={busy}>{busy ? "Creating…" : "Create account"}</button>
        <Link to="/login" className="small">I already have an account</Link>
      </div>
    </form>
  );
}
