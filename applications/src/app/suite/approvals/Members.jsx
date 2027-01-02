import { redirect } from "next/navigation";
import { requireUser } from "../../../suite/guard";
import { User, AuditLog } from "../../../suite/models.mjs";
import { Shell } from "../Shell";

async function decide(data) {
  "use server";
  const ctx = await requireUser(["admin"]);
  const op = data.get("op"), where = { _id: String(data.get("id")), ...ctx.scope, active: false, role: { $in: ["teacher", "student"] } };
  if (!ctx.canWrite) redirect("/suite/approvals?error=Verify your school or renew the plan first");
  if (op === "approve") await User.updateOne(where, { active: true }); else await User.deleteOne(where);
  await AuditLog.create({ ...ctx.scope, actorId: ctx.user._id, action: `join ${op}`, entity: "User" });
  redirect(`/suite/approvals?ok=${op === "approve" ? "Approved" : "Rejected"}`);
}

export async function Members({ ctx, params }) {
  const list = await User.find({ ...ctx.scope, active: false }, "-passwordHash").sort({ createdAt: -1 }).lean();
  return <Shell ctx={ctx} active="Approvals" params={params}>
    <div className="nx-tabs"><div className="su-kpi"><span>Waiting to join</span><strong>{list.length}</strong></div></div>
    {list.length ? <div className="nx-grid">{list.map((u) => <article key={String(u._id)} className="nx-card amber"><header><img src={u.photo || "/logo.jpeg"} alt="" /><div><strong>{u.name}</strong><small>{u.email} · {u.role}</small></div></header>
      <footer>{["approve", "reject"].map((op) => <form key={op} action={decide}><input type="hidden" name="op" value={op} /><input type="hidden" name="id" value={String(u._id)} /><button className={op === "approve" ? "su-primary" : "su-btn danger"}>{op === "approve" ? "Approve" : "Reject"}</button></form>)}</footer>
      {u.role === "teacher" && <p>After approving, assign classes and subjects on the Manage page.</p>}</article>)}</div> : <p className="nx-empty">No one is waiting.</p>}
  </Shell>;
}
