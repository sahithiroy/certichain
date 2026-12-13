import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../../lib/api";
import { useLoad } from "../../lib/useLoad";
import CertTable from "../../components/CertTable";
import { Empty, ErrorText, Loading } from "../../components/ui";

const STATUSES = [
  ["", "All statuses"], ["pending_approval", "Pending approval"], ["issued", "Issued"], ["rejected", "Rejected"],
  ["revoked", "Revoked"], ["superseded", "Superseded"],
];

export default function Certificates() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") || "";
  const search = params.get("q") || "";
  const [q, setQ] = useState(search);
  const list = useLoad(() => {
    const qs = new URLSearchParams();
    if (status) qs.set("status", status);
    if (search) qs.set("search", search);
    return api(`/api/admin/certificates?${qs}`);
  }, [status, search]);

  const update = (next) => {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p, { replace: true });
  };

  return (
    <div className="stack">
      <h1>Certificates</h1>
      <form className="row filters" onSubmit={(e) => { e.preventDefault(); update({ q: q.trim() }); }}>
        <input className="grow" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by certificate ID, student ID, name or course" aria-label="Search" />
        <select value={status} onChange={(e) => update({ status: e.target.value })} aria-label="Status">
          {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="btn">Search</button>
      </form>
      <section className="card">
        {list.loading && <Loading />}
        <ErrorText error={list.error} />
        {list.data?.length === 0 && <Empty title="No certificates match" />}
        {list.data?.length > 0 && <CertTable rows={list.data} />}
      </section>
    </div>
  );
}
