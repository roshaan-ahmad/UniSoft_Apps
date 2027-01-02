import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "../../../suite/guard";
import { School, PayRequest, User, AuditLog } from "../../../suite/models.mjs";
import { Shell } from "../Shell";
import { Popup } from "../Popup";
import { Members } from "./Members";

const extend = (school) => new Date(Math.max(Date.now(), +school.planEnd || 0) + 365 * 864e5);

async function decide(data) {
  "use server";
  const { user } = await requireUser(["superadmin"]);
  const op = String(data.get("op")), id = String(data.get("id")), tab = op === "verify" ? "schools" : "payments";
  const back = (q) => redirect(`/suite/approvals?tab=${tab}&${q}`);
  if (op === "verify") {
    const school = await School.findById(id);
    if (!school) back("error=School not found");
    school.verified = true; if (!(school.planEnd > new Date())) school.planEnd = extend(school); await school.save();
  } else if (op === "approve" || op === "reject") {
    // The status filter makes a second click do nothing
    const p = await PayRequest.findOneAndUpdate({ _id: id, status: "pending" }, { status: op === "approve" ? "approved" : "rejected" });
    if (!p) back("error=This request was already decided");
    const school = await School.findOne({ adminId: p.adminId });
    if (op === "approve" && school) { school.verified = true; school.planEnd = extend(school); await school.save(); }
  } else back("error=Unknown action");
  await AuditLog.create({ actorId: user._id, action: op, entity: "Approval", entityId: id });
  back(`ok=${op === "reject" ? "Request rejected" : "Approved"}`);
}
const confirm = (op, id, label, title, text, tone) => <Popup label={label} tone={tone} title={title}><p>{text}</p><form action={decide} className="su-form"><input type="hidden" name="op" value={op} /><input type="hidden" name="id" value={String(id)} /><button>Yes, {label.toLowerCase()}</button></form></Popup>;

export default async function Page({ searchParams }) {
  const ctx = await requireUser(["superadmin", "admin"]);
  if (ctx.user.role === "admin") return <Members ctx={ctx} params={await searchParams} />;
  const params = await searchParams, tab = ["schools", "history"].includes(params.tab) ? params.tab : "payments";
  const [requests, schools, owners] = await Promise.all([PayRequest.find().sort({ createdAt: -1 }).limit(300).lean(), School.find({ sample: { $ne: true } }).sort({ name: 1 }).lean(), User.find({ role: "admin" }, "name email").lean()]);
  const schoolOf = (id) => schools.find((s) => String(s.adminId) === String(id));
  const ownerOf = (id) => owners.find((u) => String(u._id) === String(id));
  const pending = requests.filter((r) => r.status === "pending"), waiting = schools.filter((s) => !s.verified), done = requests.filter((r) => r.status !== "pending");
  const tabs = [["payments", "Payments", pending.length, "amber"], ["schools", "Schools to verify", waiting.length, "red"], ["history", "History", done.length, "blue"]];
  const head = (school, id) => <header><img src={school?.logo || "/logo.jpeg"} alt="" /><div><strong>{school?.name || "Removed school"}</strong><small>{ownerOf(id)?.name} · {ownerOf(id)?.email}</small></div></header>;
  const row = (label, value) => <div className="su-line"><span>{label}</span><b>{value}</b></div>;
  return <Shell ctx={ctx} active="Approvals" params={params}>
    <div className="nx-tabs">{tabs.map(([key, label, count, tone]) => <Link key={key} href={`?tab=${key}`} aria-current={tab === key ? "page" : undefined}><strong className={tone}>{count}</strong>{label}</Link>)}</div>
    {tab === "payments" && (pending.length ? <div className="nx-grid">{pending.map((r) => <article key={String(r._id)} className="nx-card amber">{head(schoolOf(r.adminId), r.adminId)}
      {row("Method", r.method)}{row("Transaction ID", r.reference)}{row("Amount", r.amount)}{row("Submitted", r.createdAt?.toLocaleDateString())}
      <p>Find this transaction in your account before approving.</p>
      <footer>{confirm("approve", r._id, "Approve", "Approve payment?", "The school will be verified and its plan extended by 1 year.", "su-primary")}{confirm("reject", r._id, "Reject", "Reject payment?", "The school stays as it is.", "su-btn danger")}</footer></article>)}</div> : <p className="nx-empty">No payments are waiting.</p>)}
    {tab === "schools" && (waiting.length ? <div className="nx-grid">{waiting.map((s) => <article key={String(s._id)} className="nx-card red">{head(s, s.adminId)}
      {row("Registered", s.createdAt?.toLocaleDateString())}{row("Pending payments", pending.filter((r) => String(r.adminId) === String(s.adminId)).length)}
      <footer>{confirm("verify", s._id, "Verify", `Verify ${s.name}?`, "Its users will get actual data, including the question bank.", "su-primary")}</footer></article>)}</div> : <p className="nx-empty">Every school is verified.</p>)}
    {tab === "history" && (done.length ? <div className="su-card"><table><thead><tr><th>School</th><th>Method</th><th>Transaction ID</th><th>Amount</th><th>Decision</th></tr></thead><tbody>{done.map((r) => <tr key={String(r._id)}><td>{schoolOf(r.adminId)?.name}</td><td>{r.method}</td><td>{r.reference}</td><td>{r.amount}</td><td className={r.status === "approved" ? "su-ok" : "su-no"}>{r.status}</td></tr>)}</tbody></table></div> : <p className="nx-empty">No decisions yet.</p>)}
  </Shell>;
}
