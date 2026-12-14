import { api } from "../../lib/api";
import { useLoad } from "../../lib/useLoad";
import CertTable from "../../components/CertTable";
import { Empty, ErrorText, Loading } from "../../components/ui";

export default function Approvals() {
  const pending = useLoad(() => api("/api/admin/certificates?status=pending_approval"));
  return (
    <div className="stack">
      <div className="row between">
        <h1>Pending approvals</h1>
        <button className="btn small secondary" onClick={pending.reload}>Refresh</button>
      </div>
      <p className="muted lead">
        Review each submission before it is issued. You cannot approve or reject a certificate you submitted
        yourself; another admin must review it.
      </p>
      <section className="card">
        {pending.loading && <Loading />}
        <ErrorText error={pending.error} />
        {pending.data?.length === 0 && <Empty title="Nothing waiting for approval" />}
        {pending.data?.length > 0 && <CertTable rows={pending.data} showDecision={false} />}
      </section>
    </div>
  );
}
