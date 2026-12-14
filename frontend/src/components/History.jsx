import { fmtDateTime } from "./ui";

const ACTIONS = {
  submitted: "Submitted",
  approved: "Approved and issued",
  rejected: "Rejected",
  revoked: "Revoked",
  reissue_requested: "Correction requested",
  superseded: "Superseded",
};

/** Approval history timeline: who did what, when, and why. */
export default function HistoryList({ items }) {
  if (!items?.length) return <p className="muted small">No history yet.</p>;
  return (
    <ol className="timeline">
      {items.map((h, i) => (
        <li key={i}>
          <strong>{ACTIONS[h.action] || h.action}</strong>
          <span className="muted"> by {h.actor_name} ({h.actor_role})</span>
          <div className="muted small">{fmtDateTime(h.created_at)}</div>
          {h.reason && <div className="small">Reason: {h.reason}</div>}
        </li>
      ))}
    </ol>
  );
}
