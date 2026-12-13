// Small shared UI pieces.
const STATUS_LABELS = {
  draft: "Draft",
  pending_approval: "Pending approval",
  rejected: "Rejected",
  issuing: "Issuing…",
  issued: "Issued",
  revoked: "Revoked",
  superseded: "Superseded",
};
const STATUS_TONE = {
  pending_approval: "info", issuing: "info", draft: "neutral", rejected: "bad",
  issued: "good", revoked: "warn", superseded: "warn",
};

export function StatusTag({ status }) {
  return <span className={`tag ${STATUS_TONE[status] || "neutral"}`}>{STATUS_LABELS[status] || status}</span>;
}

export function Alert({ kind = "error", children, onClose }) {
  if (!children) return null;
  return (
    <div className={`alert ${kind}`} role={kind === "error" ? "alert" : "status"}>
      <div>{children}</div>
      {onClose && <button className="link-btn" onClick={onClose} aria-label="Dismiss">✕</button>}
    </div>
  );
}

export function ErrorText({ error }) {
  if (!error) return null;
  return <Alert>{error.message || String(error)}</Alert>;
}

export const Loading = ({ text = "Loading…" }) => <p className="muted">{text}</p>;

export function Empty({ title, children }) {
  return (
    <div className="empty">
      <p className="empty-title">{title}</p>
      {children && <p className="muted small">{children}</p>}
    </div>
  );
}

/** Labelled input; `error` comes from the API's per-field validation details. */
export function Field({ label, error, hint, children }) {
  return (
    <label className={error ? "has-error" : undefined}>
      {label}
      {children}
      {hint && !error && <span className="hint">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}

export function fmtDate(v) {
  if (!v) return "—";
  const d = typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(v + "T00:00:00") : new Date(v);
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function fmtDateTime(v) {
  if (!v) return "—";
  return new Date(v).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function CopyButton({ text, label = "Copy" }) {
  const copy = async (e) => {
    const btn = e.currentTarget;
    await navigator.clipboard.writeText(text);
    const old = btn.textContent;
    btn.textContent = "Copied";
    setTimeout(() => { btn.textContent = old; }, 1500);
  };
  return <button type="button" className="btn small secondary" onClick={copy}>{label}</button>;
}
