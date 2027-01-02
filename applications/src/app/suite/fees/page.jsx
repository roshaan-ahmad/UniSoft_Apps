import { redirect } from "next/navigation";
import mongoose from "mongoose";
import { requireUser } from "../../../suite/guard";
import { Student, ClassRoom, Challan, Payment, AuditLog } from "../../../suite/models.mjs";
import { planActive, toPaisa, pkr, today } from "../../../suite/rules.mjs";
import { Shell } from "../Shell";
import { Popup } from "../Popup";

const TYPES = ["Monthly fee", "Admission fee", "Paper fee", "Annual fund", "Event dues", "Fine"];
const back = (m) => redirect(`/suite/fees?${m}`);
async function writer(roles) {
  const ctx = await requireUser(roles);
  if (!planActive(ctx.school)) back("error=Plan expired");
  return ctx;
}

async function generate(data) {
  "use server";
  const ctx = await writer(["admin", "accountant"]);
  const classId = String(data.get("classId")), type = String(data.get("type")), period = String(data.get("period")), total = toPaisa(data.get("amount"));
  if (!total || !TYPES.includes(type) || !/^\d{4}-\d{2}$/.test(period) || !mongoose.isValidObjectId(classId)) back("error=Check the amount and fields");
  const students = await Student.find({ ...ctx.scope, classId, status: "active" }, "_id").lean();
  const result = students.length ? await Challan.bulkWrite(students.map((s) => ({ updateOne: { filter: { ...ctx.scope, studentId: s._id, period, type }, update: { $setOnInsert: { total, paid: 0, dueDate: String(data.get("dueDate")), createdBy: ctx.user._id } }, upsert: true } }))) : { upsertedCount: 0 };
  back(`ok=${result.upsertedCount} challans created. Existing ones were skipped.`);
}
async function pay(data) {
  "use server";
  const ctx = await writer(["admin", "accountant"]);
  const id = String(data.get("id")), amount = toPaisa(data.get("amount"));
  if (!amount || !mongoose.isValidObjectId(id)) back("error=Enter a valid amount");
  // The condition and the increment run together, so a challan cannot be overpaid
  const done = await Challan.findOneAndUpdate({ _id: id, ...ctx.scope, "void.at": null, $expr: { $lte: [{ $add: ["$paid", amount] }, "$total"] } }, { $inc: { paid: amount } });
  if (!done) back("error=Amount is more than the balance");
  await Payment.create({ ...ctx.scope, challanId: id, amount, method: "cash", createdBy: ctx.user._id });
  back("ok=Payment recorded");
}
async function adjust(data) {
  "use server";
  const ctx = await writer(["admin", "accountant"]);
  const id = String(data.get("id")), total = toPaisa(data.get("total")), dueDate = String(data.get("dueDate"));
  if (!total || !mongoose.isValidObjectId(id) || !(await Challan.findOneAndUpdate({ _id: id, ...ctx.scope, "void.at": null, paid: { $lte: total } }, { total, dueDate }))) back("error=Amount cannot be less than what is already paid");
  await AuditLog.create({ ...ctx.scope, actorId: ctx.user._id, action: `challan set to ${total}`, entity: "Challan", entityId: id });
  back("ok=Challan updated");
}
async function voidChallan(data) {
  "use server";
  const ctx = await writer(["admin"]);
  const id = String(data.get("id")), reason = String(data.get("reason") || "").trim();
  if (!reason || !mongoose.isValidObjectId(id) || !(await Challan.findOneAndUpdate({ _id: id, ...ctx.scope, paid: 0 }, { void: { reason, at: new Date() } }))) back("error=Only an unpaid challan can be deleted");
  await AuditLog.create({ ...ctx.scope, actorId: ctx.user._id, action: "void", entity: "Challan", entityId: id });
  back("ok=Challan deleted");
}

export default async function Page({ searchParams }) {
  const ctx = await requireUser(["superadmin", "admin", "accountant"]);
  const params = await searchParams;
  const all = await Challan.find({ ...ctx.scope, "void.at": null }, "total paid").lean();
  const where = { ...ctx.scope, ...(params.status === "all" ? {} : { "void.at": null, $expr: { [params.status === "paid" ? "$gte" : "$lt"]: ["$paid", "$total"] } }) };
  const page = Math.max(1, Number(params.page) || 1);
  const list = await Challan.find(where).sort({ createdAt: -1 }).skip((page - 1) * 30).limit(30).lean();
  const students = await Student.find({ ...ctx.scope, _id: { $in: list.map((c) => c.studentId) } }, "name admissionNo").lean();
  const classes = await ClassRoom.find(ctx.scope).lean();
  const canWrite = ["admin", "accountant"].includes(ctx.user.role) && planActive(ctx.school);
  const collected = all.reduce((n, c) => n + c.paid, 0), pending = all.reduce((n, c) => n + c.total - c.paid, 0);
  return <Shell ctx={ctx} active="Fees" params={params}>
    <div className="tg-stats"><div><strong>{pkr(collected)}</strong>Collected</div><div><strong>{pkr(pending)}</strong>Pending</div></div>
    <div className="tg-head"><form className="tg-filters"><select name="status" defaultValue={params.status || "pending"} aria-label="Status"><option value="pending">Pending</option><option value="paid">Paid</option><option value="all">All</option></select><button>Show</button></form>
      {canWrite && <Popup key={all.length} label="+ Generate challans" title="Generate challans"><form action={generate} className="su-form">
        <label>Class<select name="classId" required>{classes.map((c) => <option key={String(c._id)} value={String(c._id)}>{c.name} {c.section}</option>)}</select></label>
        <label>Type<select name="type">{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>Month<input type="month" name="period" defaultValue={today().slice(0, 7)} required /></label>
        <label>Amount (PKR)<input name="amount" inputMode="decimal" required /></label>
        <label>Due date<input type="date" name="dueDate" required /></label><button>Generate</button></form></Popup>}</div>
    {list.length ? <div className="su-card"><table><thead><tr><th>Student</th><th>Fee</th><th>Due date</th><th>Total</th><th>Balance</th><th /></tr></thead><tbody>{list.map((c) => { const st = students.find((x) => String(x._id) === String(c.studentId)), due = c.total - c.paid, hid = <input type="hidden" name="id" value={String(c._id)} />; return <tr key={String(c._id)}>
      <td><b>{st?.name}</b><br /><small>{st?.admissionNo}</small></td><td>{c.type}<br /><small>{c.period}</small></td><td className="nx-nowrap">{c.dueDate}</td><td className="nx-nowrap">{pkr(c.total)}</td><td className="nx-nowrap">{c.void?.at ? <span className="su-no">Deleted</span> : due > 0 ? <b className="su-no">{pkr(due)}</b> : <span className="su-ok">Paid</span>}</td>
      <td>{canWrite && !c.void?.at && <div className="su-cell" key={`${c.total}-${c.paid}-${c.dueDate}`}>
        {due > 0 && <Popup label="Receive" title={`Receive fee from ${st?.name}`}><form action={pay} className="su-form">{hid}<label>Amount (PKR)<input name="amount" defaultValue={due / 100} required /></label><button>Receive payment</button></form></Popup>}
        <Popup label="Edit" tone="su-btn" title={`Edit challan of ${st?.name}`}><form action={adjust} className="su-form">{hid}<label>Total fee (PKR)<input name="total" defaultValue={c.total / 100} required /></label><label>Due date<input type="date" name="dueDate" defaultValue={c.dueDate} required /></label><button>Save changes</button></form></Popup>
        {ctx.user.role === "admin" && c.paid === 0 && <Popup label="Delete" tone="su-btn danger" title="Delete this challan?"><form action={voidChallan} className="su-form">{hid}<label>Reason<input name="reason" required /></label><button>Yes, delete</button></form></Popup>}</div>}</td></tr>; })}</tbody></table></div> : <p className="nx-empty">No challans here.</p>}
    <nav className="su-pager">{page > 1 && <a href={`?status=${params.status || "pending"}&page=${page - 1}`}>Previous</a>}{list.length === 30 && <a href={`?status=${params.status || "pending"}&page=${page + 1}`}>Next</a>}</nav>
  </Shell>;
}
