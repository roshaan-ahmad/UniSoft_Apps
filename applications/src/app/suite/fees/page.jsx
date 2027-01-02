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
  const id = String(data.get("id")), total = toPaisa(data.get("total"));
  // The new amount can never be less than what is already paid
  if (!total || !mongoose.isValidObjectId(id) || !(await Challan.findOneAndUpdate({ _id: id, ...ctx.scope, "void.at": null, paid: { $lte: total } }, { total }))) back("error=Amount cannot be less than what is already paid");
  await AuditLog.create({ ...ctx.scope, actorId: ctx.user._id, action: `fee changed to ${total}`, entity: "Challan", entityId: id });
  back("ok=Fee updated for this student");
}
async function voidChallan(data) {
  "use server";
  const ctx = await writer(["admin"]);
  const id = String(data.get("id")), reason = String(data.get("reason") || "").trim();
  if (!reason || !mongoose.isValidObjectId(id) || !(await Challan.findOneAndUpdate({ _id: id, ...ctx.scope, paid: 0 }, { void: { reason, at: new Date() } }))) back("error=Only unpaid challans can be voided, with a reason");
  await AuditLog.create({ ...ctx.scope, actorId: ctx.user._id, action: "void", entity: "Challan", entityId: id });
  back("ok=Challan voided");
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
    {list.length ? <div className="su-card"><table><thead><tr><th>Student</th><th>Fee</th><th>Due</th><th>Total</th><th>Balance</th><th /></tr></thead><tbody>{list.map((c) => { const s = students.find((x) => String(x._id) === String(c.studentId)); const due = c.total - c.paid; return <tr key={String(c._id)}>
      <td>{s?.name} <small>{s?.admissionNo}</small></td><td>{c.type}, {c.period}</td><td>{c.dueDate}</td><td>{pkr(c.total)}</td><td>{c.void?.at ? "Void" : pkr(due)}</td>
      <td>{canWrite && !c.void?.at && <form action={adjust} className="tg-filters" key={`t${c.total}`}><input type="hidden" name="id" value={String(c._id)} /><input name="total" defaultValue={c.total / 100} aria-label="Fee for this student" size={7} /><button>Change fee</button></form>}{canWrite && !c.void?.at && due > 0 && <form action={pay} className="tg-filters" key={c.paid}><input type="hidden" name="id" value={String(c._id)} /><input name="amount" defaultValue={due / 100} aria-label="Amount" size={7} /><button>Receive</button></form>}
        {canWrite && ctx.user.role === "admin" && !c.void?.at && c.paid === 0 && <form action={voidChallan} className="tg-filters"><input type="hidden" name="id" value={String(c._id)} /><input name="reason" placeholder="Void reason" aria-label="Void reason" required /><button>Void</button></form>}</td></tr>; })}</tbody></table></div> : <p>No challans here.</p>}
    <nav className="su-pager">{page > 1 && <a href={`?status=${params.status || "pending"}&page=${page - 1}`}>Previous</a>}{list.length === 30 && <a href={`?status=${params.status || "pending"}&page=${page + 1}`}>Next</a>}</nav>
  </Shell>;
}
