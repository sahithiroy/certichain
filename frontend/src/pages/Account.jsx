import { useState } from "react";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { Alert, ErrorText } from "../components/ui";

export default function Account() {
  const { user } = useAuth();
  const [f, setF] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [msg, setMsg] = useState(null);
  const [error, setError] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setMsg(null);
    setError(null);
    if (f.newPassword !== f.confirm) return setError(new Error("The new passwords do not match"));
    try {
      await api("/api/auth/change-password", { method: "POST", json: { currentPassword: f.currentPassword, newPassword: f.newPassword } });
      setMsg("Password changed.");
      setF({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) {
      setError(err);
    }
  };

  return (
    <div className="two-col">
      <section className="card">
        <h2>My account</h2>
        <table className="details">
          <tbody>
            <tr><th>Name</th><td>{user.name}</td></tr>
            <tr><th>Email</th><td>{user.email}</td></tr>
            <tr><th>Role</th><td className="cap">{user.role}</td></tr>
            {user.studentId && <tr><th>Student ID</th><td>{user.studentId}</td></tr>}
          </tbody>
        </table>
      </section>
      <form className="card" onSubmit={submit}>
        <h2>Change password</h2>
        <label>Current password<input type="password" value={f.currentPassword} onChange={set("currentPassword")} required autoComplete="current-password" /></label>
        <label>New password<input type="password" value={f.newPassword} onChange={set("newPassword")} required minLength={8} autoComplete="new-password" /></label>
        <label>Confirm new password<input type="password" value={f.confirm} onChange={set("confirm")} required autoComplete="new-password" /></label>
        <ErrorText error={error} />
        <Alert kind="success">{msg}</Alert>
        <button className="btn">Change password</button>
      </form>
    </div>
  );
}
