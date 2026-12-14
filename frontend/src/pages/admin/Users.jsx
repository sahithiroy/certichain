import { useState } from "react";
import { useLocation } from "react-router-dom";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useLoad } from "../../lib/useLoad";
import { Alert, Empty, ErrorText, Field, Loading, fmtDateTime } from "../../components/ui";

export default function Users() {
  const { user: me } = useAuth();
  const welcome = useLocation().state?.welcome;
  const [filter, setFilter] = useState("pending");
  const users = useLoad(() => api(`/api/admin/users${filter ? `?status=${filter}` : ""}`), [filter]);
  const [error, setError] = useState(null);

  const setStatus = async (u, status) => {
    setError(null);
    try {
      await api(`/api/admin/users/${u.id}`, { method: "PATCH", json: { status } });
      users.reload();
    } catch (err) {
      setError(err);
    }
  };

  return (
    <div className="stack">
      <h1>Users</h1>
      {welcome && (
        <Alert kind="success">
          Your administrator account is ready. Next, create a <strong>second admin</strong> (a correction must be approved
          by a different admin) and your <strong>faculty</strong> accounts with the form on the right. Students and faculty can
          also sign up on the Register page; their accounts appear under "Awaiting activation".
        </Alert>
      )}
      <div className="two-col wide-left">
        <section className="card">
          <div className="row between">
            <h2>Accounts</h2>
            <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by status">
              <option value="pending">Awaiting activation</option>
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
              <option value="">All</option>
            </select>
          </div>
          {filter === "pending" && (
            <p className="muted small">
              Before activating a student, check that the student ID belongs to them. An active student account can see and
              download every certificate issued to that student ID.
            </p>
          )}
          <ErrorText error={error || users.error} />
          {users.loading && <Loading />}
          {users.data?.length === 0 && <Empty title="No accounts here" />}
          {users.data?.length > 0 && (
            <div className="table-wrap">
              <table className="log">
                <thead><tr><th>Name</th><th>Role</th><th>Student ID</th><th>Status</th><th>Created</th><th /></tr></thead>
                <tbody>
                  {users.data.map((u) => (
                    <tr key={u.id}>
                      <td>{u.name}<div className="muted small">{u.email}</div></td>
                      <td className="cap">{u.role}</td>
                      <td>{u.student_id || "—"}</td>
                      <td className="cap">{u.status}</td>
                      <td>{fmtDateTime(u.created_at)}</td>
                      <td>
                        {u.id !== me.id && u.status !== "active" && (
                          <button className="btn small" onClick={() => setStatus(u, "active")}>Activate</button>
                        )}
                        {u.id !== me.id && u.status === "active" && (
                          <button className="btn small secondary" onClick={() => setStatus(u, "disabled")}>Disable</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <CreateUser onCreated={() => { setFilter("active"); users.reload(); }} />
      </div>
    </div>
  );
}

function CreateUser({ onCreated }) {
  const blank = { role: "faculty", name: "", email: "", studentId: "", password: "" };
  const [f, setF] = useState(blank);
  const [error, setError] = useState(null);
  const [msg, setMsg] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setMsg(null);
    try {
      await api("/api/admin/users", { method: "POST", json: f });
      setMsg(`Created an active ${f.role} account for ${f.email}.`);
      setF(blank);
      onCreated();
    } catch (err) {
      setError(err);
    }
  };

  return (
    <form className="card" onSubmit={submit}>
      <h2>Create account</h2>
      <Field label="Role">
        <select value={f.role} onChange={set("role")}>
          <option value="faculty">Faculty</option>
          <option value="student">Student</option>
          <option value="admin">Admin</option>
        </select>
      </Field>
      <Field label="Name"><input value={f.name} onChange={set("name")} required /></Field>
      <Field label="Email"><input type="email" value={f.email} onChange={set("email")} required /></Field>
      {f.role === "student" && <Field label="Student ID"><input value={f.studentId} onChange={set("studentId")} required /></Field>}
      <Field label="Temporary password" hint="At least 8 characters. Ask the user to change it after logging in.">
        <input type="text" value={f.password} onChange={set("password")} required minLength={8} autoComplete="off" />
      </Field>
      <ErrorText error={error} />
      <Alert kind="success">{msg}</Alert>
      <button className="btn">Create account</button>
    </form>
  );
}
