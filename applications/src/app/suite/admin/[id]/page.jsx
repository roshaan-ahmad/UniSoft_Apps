import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { requireUser } from "../../../../suite/guard";
import * as M from "../../../../suite/models.mjs";
import { status, received } from "../../../../suite/stats";
import { pkr } from "../../../../suite/rules.mjs";
import { Shell } from "../../Shell";

const section = (title, heads, rows) => <details><summary>{title} ({rows.length})</summary>{rows.length ? <div className="su-card"><table><thead><tr>{heads.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div> : <p>Nothing here yet.</p>}</details>;
const day = (d) => (d ? new Date(d).toLocaleDateString() : "");

export default async function Page({ params }) {
  const ctx = await requireUser(["superadmin"]);
  const { id } = await params;
  const school = isValidObjectId(id) ? await M.School.findById(id).lean() : null;
  if (!school) notFound();
  const adminId = school.adminId, q = { adminId };
  const [users, students, classes, challans, records, papers, generated, paid] = await Promise.all([
    M.User.find({ $or: [{ _id: adminId }, q] }, "-passwordHash").sort({ role: 1, name: 1 }).lean(),
    M.Student.find(q).sort({ name: 1 }).lean(), M.ClassRoom.find(q).lean(),
    M.Challan.find({ ...q, "void.at": null }).lean(), M.Record.find({ ...q, "void.at": null }).sort({ date: -1 }).lean(),
    M.Paper.find(q, "data.config data.ownerName createdAt").sort({ createdAt: -1 }).lean(),
    M.AuditLog.countDocuments({ ...q, action: "generate" }), M.PayRequest.find(q).sort({ createdAt: -1 }).lean(),
  ]);
  const kind = (k) => records.filter((r) => r.kind === k), sum = (list) => list.reduce((n, r) => n + (r.amount || 0), 0);
  const due = challans.filter((c) => c.paid < c.total), collected = challans.reduce((n, c) => n + c.paid, 0);
  const student = (sid) => students.find((s) => String(s._id) === String(sid))?.name;
  const room = (cid) => { const c = classes.find((x) => String(x._id) === String(cid)); return c ? `${c.name} ${c.section || ""}` : ""; };
  const owner = users.find((u) => String(u._id) === String(adminId));
  const cards = [["Users", users.length], ["Teachers", users.filter((u) => u.role === "teacher").length], ["Admins", users.filter((u) => u.role === "admin").length], ["Students", students.filter((s) => s.status === "active").length], ["Classes", classes.length],
    ["Fee collected", pkr(collected)], ["Fee dues", pkr(due.reduce((n, c) => n + c.total - c.paid, 0))], ["Total income", pkr(collected + sum(kind("income")))], ["Total expenses", pkr(sum(kind("expenses")))], ["Papers generated", generated], ["Papers saved", papers.length], ["Paid to NEXUS", received(paid.filter((p) => p.status === "approved"))]];
  const money = (k) => kind(k).map((r) => [r.date, r.title, r.note, pkr(r.amount)]);
  return <Shell ctx={ctx} active="School details">
    <div className="su-actions"><Link href="/suite/dashboard">← All schools</Link><Link href="/suite/admin">Edit schools and users</Link></div>
    <div className="su-box nx-card"><header><img src={school.logo || "/logo.jpeg"} alt="" /><div><strong>{school.name}</strong><small>{owner?.name} · {owner?.email}</small></div></header>
      <p><b className={status(school) === "Active" ? "su-ok" : "su-no"}>{status(school)}</b> · Registered {day(school.createdAt)} · Plan ends {day(school.planEnd)}</p></div>
    <div className="su-kpis" style={{ marginTop: 16 }}>{cards.map(([label, value]) => <div className="su-kpi" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    {section("Users", ["Name", "Email", "Role", "Subjects", "Classes", "Status"], users.map((u) => [u.name, u.email, u.role, u.subjects?.join(", "), u.classes?.join(", "), u.blacklisted?.at ? "Blocked" : "Active"]))}
    {section("Students", ["Adm no", "Name", "Class", "Guardian", "Status"], students.map((s) => [s.admissionNo, s.name, room(s.classId), `${s.guardian?.name || ""} ${s.guardian?.phone || ""}`, s.status]))}
    {section("Classes", ["Class", "Session", "Students"], classes.map((c) => [`${c.name} ${c.section || ""}`, c.session, students.filter((s) => String(s.classId) === String(c._id)).length]))}
    {section("Fee dues", ["Student", "Fee", "Due date", "Balance"], due.map((c) => [student(c.studentId), `${c.type} ${c.period}`, c.dueDate, pkr(c.total - c.paid)]))}
    {section("Fee challans", ["Student", "Fee", "Total", "Paid"], challans.map((c) => [student(c.studentId), `${c.type} ${c.period}`, pkr(c.total), pkr(c.paid)]))}
    {section("Income", ["Date", "Source", "Note", "Amount"], money("income"))}
    {section("Expenses", ["Date", "Expense", "Note", "Amount"], money("expenses"))}
    {section("Staff", ["Date", "Name", "Designation", "Salary"], money("staff"))}
    {section("Saved papers", ["Title", "Subject", "Class", "Teacher", "Date"], papers.map((p) => [p.data?.config?.title, p.data?.config?.subject, p.data?.config?.className, p.data?.ownerName, day(p.createdAt)]))}
    {section("Notices and events", ["Date", "Type", "Title", "Details"], [...kind("notices"), ...kind("events")].map((r) => [r.date, r.kind, r.title, r.note]))}
    {section("Payments to NEXUS", ["Date", "Method", "Transaction ID", "Amount", "Status"], paid.map((p) => [day(p.createdAt), p.method, p.reference, p.amount, p.status]))}
  </Shell>;
}
