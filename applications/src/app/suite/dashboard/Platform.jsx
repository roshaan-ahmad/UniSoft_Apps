import Link from "next/link";
import { platform, received } from "../../../suite/stats";
import { PayRequest } from "../../../suite/models.mjs";
import { Shell } from "../Shell";

export async function Platform({ ctx, params }) {
  const { schools, payments } = await platform();
  const pending = await PayRequest.countDocuments({ status: "pending" });
  const of = (s) => schools.filter((x) => x.status === s);
  const users = (list) => list.reduce((n, s) => n + s.users, 0);
  const total = (k) => schools.reduce((n, s) => n + s[k], 0);
  const cards = [["Total schools", schools.length, `${users(schools)} users`], ["Active schools", of("Active").length, `${users(of("Active"))} users`, "#1f7a4d"], ["Expired schools", of("Expired").length, `${users(of("Expired"))} users`, "#c0362c"], ["Unverified schools", of("Unverified").length, `${users(of("Unverified"))} users`, "#b45309"],
    ["Received from schools", received(payments), `${payments.length} approved payments`, "#1f7a4d"], ["Pending approvals", pending, "payments", "#b45309"], ["Papers generated", total("generated"), `${total("saved")} saved`]];
  const filter = ["Active", "Expired", "Unverified"].includes(params.status) ? params.status : "";
  const list = filter ? of(filter) : schools;
  return <Shell ctx={ctx} active="Dashboard" params={params}>
    <div className="su-kpis">{cards.map(([label, value, note, tone]) => <div className="su-kpi" key={label} style={tone && { "--tone": tone }}><span>{label}</span><strong>{value}</strong><span>{note}</span></div>)}</div>
    <div className="su-actions">{["", "Active", "Expired", "Unverified"].map((s) => <Link key={s} href={s ? `?status=${s}` : "?"} aria-current={filter === s ? "page" : undefined}>{s || "All schools"}</Link>)}<Link href="/suite/approvals">Approvals ({pending})</Link></div>
    <div className="nx-grid">{list.map((s) => <Link key={String(s._id)} href={`/suite/admin/${s._id}`} className="nx-card nx-link">
      <header><img src={s.logo || "/logo.jpeg"} alt="" /><div><strong>{s.name}</strong><small className={s.status === "Active" ? "su-ok" : "su-no"}>{s.status}</small></div></header>
      {[["Users", s.users], ["Papers generated", s.generated], ["Papers saved", s.saved], ["Plan ends", s.planEnd?.toLocaleDateString()]].map(([l, v]) => <div className="su-line" key={l}><span>{l}</span><b>{v}</b></div>)}
      <p>View full details →</p></Link>)}</div>
    {!list.length && <p className="nx-empty">No schools here.</p>}
  </Shell>;
}
