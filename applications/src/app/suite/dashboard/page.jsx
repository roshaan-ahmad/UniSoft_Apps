import Link from "next/link";
import { requireUser } from "../../../suite/guard";
import { studentQuery } from "../../../suite/students";
import * as M from "../../../suite/models.mjs";
import { pkr, today } from "../../../suite/rules.mjs";
import { Shell } from "../Shell";
import { Platform } from "./Platform";

export default async function Dashboard({ searchParams }) {
  const ctx = await requireUser(["superadmin", "admin", "accountant", "teacher"]);
  if (ctx.user.role === "superadmin") return <Platform ctx={ctx} params={await searchParams} />;
  const { where, classes } = await studentQuery(ctx, { status: "all" });
  const money = ctx.user.role !== "teacher", date = today(), month = date.slice(0, 7);
  const students = await M.Student.find(where, "name status").lean();
  const active = students.filter((s) => s.status === "active");
  const marks = await M.Attendance.find({ ...ctx.scope, date, studentId: { $in: active.map((s) => s._id) } }, "status").lean();
  const count = (s) => marks.filter((a) => a.status === s).length;
  const [challans, payments, records] = money ? await Promise.all([
    M.Challan.find({ ...ctx.scope, "void.at": null }).lean(), M.Payment.find(ctx.scope).sort({ createdAt: -1 }).lean(), M.Record.find({ ...ctx.scope, "void.at": null }).sort({ date: -1 }).lean(),
  ]) : [[], [], await M.Record.find({ ...ctx.scope, kind: { $in: ["notices", "events"] }, "void.at": null }).sort({ date: -1 }).lean()];
  const joins = ctx.user.role === "admin" ? await M.User.countDocuments({ ...ctx.scope, active: false }) : null;
  const sum = (list) => list.reduce((n, x) => n + (x.amount || 0), 0);
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(`${month}-15`); d.setMonth(d.getMonth() - 5 + i); return d.toISOString().slice(0, 7); });
  const flow = months.map((m) => ({ m, income: sum(payments.filter((p) => p.createdAt.toISOString().startsWith(m))) + sum(records.filter((r) => r.kind === "income" && r.date?.startsWith(m))), expense: sum(records.filter((r) => r.kind === "expenses" && r.date?.startsWith(m))) }));
  const now = flow[5], top = Math.max(1, ...flow.flatMap((f) => [f.income, f.expense]));
  const due = challans.filter((c) => c.paid < c.total);
  const defaulters = due.filter((c) => c.dueDate && c.dueDate < date).slice(0, 6);
  const nameOf = (id) => students.find((s) => String(s._id) === String(id))?.name || "Student";
  const staff = records.filter((r) => r.kind === "staff"), news = records.filter((r) => ["notices", "events"].includes(r.kind)).slice(0, 6);
  const days = ctx.school?.planEnd ? Math.max(0, Math.ceil((ctx.school.planEnd - Date.now()) / 864e5)) : null;
  const cards = [...(joins === null ? [] : [["Join requests", joins, "#b45309"]]), ["Active students", active.length], ["Present today", count("present"), "#1f7a4d"], ["Absent today", count("absent"), "#c0362c"], ["On leave", count("leave"), "#b45309"], ["Not marked", active.length - marks.length, "#64748b"], ["Classes", classes.length],
    ...(money ? [["Fee collected", pkr(challans.reduce((n, c) => n + c.paid, 0)), "#1f7a4d"], ["Fee pending", pkr(due.reduce((n, c) => n + c.total - c.paid, 0)), "#c0362c"], ["Income this month", pkr(now.income)], ["Expenses this month", pkr(now.expense), "#b45309"], ["Net this month", pkr(now.income - now.expense)], ["Staff", staff.length], ["Monthly salaries", pkr(sum(staff))]] : []),
    ...(days === null ? [] : [["Plan days left", days]])];
  const links = [["/suite/students", "New admission"], ["/suite/attendance", "Mark attendance"], ["/suite/records/notices", "Notices"], ...(money ? [["/suite/fees", "Collect fee"], ["/suite/records/expenses", "Add expense"]] : []), ...(ctx.user.role === "admin" ? [["/suite/manage", "Users and classes"]] : []), ...(ctx.user.role === "superadmin" ? [["/suite/admin", "Schools"]] : [])];
  const box = (title, rows, empty) => <section className="su-box"><h3>{title}</h3>{rows.length ? rows : <p>{empty}</p>}</section>;
  return <Shell ctx={ctx} active="Dashboard" params={await searchParams}>
    {joins > 0 && <Link className="nx-alert" href="/suite/approvals"><b>{joins}</b> join request{joins > 1 ? "s" : ""} waiting. Review now →</Link>}
    <div className="su-actions">{links.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}</div>
    <div className="su-kpis">{cards.map(([label, value, tone]) => <div className="su-kpi" key={label} style={tone && { "--tone": tone }}><span>{label}</span><strong>{value}</strong></div>)}</div>
    <div className="su-two">
      {money && <section className="su-box"><h3>Income (colour) and expenses (orange)</h3><div className="su-bars">{flow.map((f) => <div key={f.m} title={`Income ${pkr(f.income)}, expenses ${pkr(f.expense)}`}><p><i style={{ height: `${(f.income / top) * 100}%` }} /><i style={{ height: `${(f.expense / top) * 100}%` }} /></p>{f.m.slice(5)}/{f.m.slice(2, 4)}</div>)}</div></section>}
      {money && box("Overdue fees", defaulters.map((c) => <div className="su-line" key={String(c._id)}><span>{nameOf(c.studentId)}, {c.type}</span><b>{pkr(c.total - c.paid)}</b></div>), "No overdue fees.")}
      {money && box("Recent payments", payments.slice(0, 6).map((p) => <div className="su-line" key={String(p._id)}><span>{p.createdAt.toLocaleDateString()}</span><b>{pkr(p.amount)}</b></div>), "No payments yet.")}
      {box("Notices and events", news.map((n) => <div className="su-line" key={String(n._id)}><span>{n.title}</span><small>{n.date}</small></div>), "Nothing posted.")}
    </div>
  </Shell>;
}
