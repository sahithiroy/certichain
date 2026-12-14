import { fmtDateTime } from "./ui";

const TONE = { low: "good", medium: "warn", high: "bad" };
const LABEL = { low: "Low risk", medium: "Medium risk", high: "High risk" };

export function RiskTag({ level }) {
  if (!level) return <span className="muted small">—</span>;
  return <span className={`tag ${TONE[level]}`}>{LABEL[level]}</span>;
}

/** AI risk result with its reasons. Always labelled as advisory: people make the decision. */
export function RiskPanel({ risk, title = "AI risk check", audience = "admin" }) {
  if (!risk) return null;
  return (
    <section className={`card risk-panel risk-${risk.level}`}>
      <div className="row between">
        <h2>{title}</h2>
        <RiskTag level={risk.level} />
      </div>
      {risk.reasons.length === 0 ? (
        <p className="small">No problems found: the details match the certificate and the institution's records.</p>
      ) : (
        <ul className="reasons">
          {risk.reasons.map((r, i) => (
            <li key={i} className={`reason ${r.severity}`}>
              <span className={`tag ${TONE[r.severity]} small-tag`}>{r.severity}</span> {r.message}
            </li>
          ))}
        </ul>
      )}
      <p className="muted small advisory">
        {audience === "admin"
          ? "Advisory only. The check never approves or rejects a certificate: you decide."
          : "Advisory only. You can still submit; an administrator reviews these points before deciding."}
        {risk.checkedAt && <> · Checked {fmtDateTime(risk.checkedAt)}</>}
      </p>
    </section>
  );
}
