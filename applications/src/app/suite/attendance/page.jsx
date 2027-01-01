import { redirect } from "next/navigation";
import { requireUser } from "../../../suite/guard";
import { studentQuery } from "../../../suite/students";
import { Student, Attendance } from "../../../suite/models.mjs";
import { planActive, today } from "../../../suite/rules.mjs";
import { Shell } from "../Shell";

const ROLES = ["superadmin", "admin", "accountant", "teacher"];

async function save(data) {
  "use server";
  const ctx = await requireUser(["admin", "teacher"]);
  const classId = String(data.get("classId")), date = String(data.get("date"));
  const back = (m) => redirect(`/suite/attendance?classId=${encodeURIComponent(classId)}&date=${encodeURIComponent(date)}&${m}`);
  if (!planActive(ctx.school) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today()) back("error=Cannot mark this date");
  const { where } = await studentQuery(ctx, { classId });
  const list = classId ? await Student.find(where, "_id").lean() : [];
  const ops = list.flatMap((s) => { const status = data.get(`s-${s._id}`); return ["present", "absent", "leave"].includes(status) ? [{ updateOne: { filter: { ...ctx.scope, studentId: s._id, date }, update: { $set: { status }, $setOnInsert: { createdBy: ctx.user._id } }, upsert: true } }] : []; });
  if (ops.length) await Attendance.bulkWrite(ops);
  back(`ok=Saved ${ops.length} students`);
}

export default async function Page({ searchParams }) {
  const ctx = await requireUser(ROLES);
  const params = await searchParams, date = params.date || today();
  const { where, classes } = await studentQuery(ctx, { classId: params.classId });
  const list = params.classId ? await Student.find(where).sort({ name: 1 }).lean() : [];
  const month = await Attendance.find({ ...ctx.scope, studentId: { $in: list.map((s) => s._id) }, date: { $gte: `${date.slice(0, 7)}-01`, $lte: `${date.slice(0, 7)}-31` } }).lean();
  const canMark = ["admin", "teacher"].includes(ctx.user.role) && planActive(ctx.school);
  const count = (id, status) => month.filter((a) => String(a.studentId) === String(id) && a.status === status).length;
  return <Shell ctx={ctx} active="Attendance" params={params}>
    <form className="tg-filters"><select name="classId" defaultValue={params.classId || ""} aria-label="Class" required><option value="">Choose class</option>{classes.map((c) => <option key={String(c._id)} value={String(c._id)}>{c.name} {c.section}</option>)}</select>
      <input type="date" name="date" defaultValue={date} max={today()} aria-label="Date" /><button>Show</button></form>
    {list.length > 0 ? <form action={save} key={`${params.classId}-${date}`}><input type="hidden" name="classId" value={params.classId} /><input type="hidden" name="date" value={date} />
      <div className="su-card"><table><thead><tr><th>Student</th><th>{date}</th><th>This month (P / A / L)</th></tr></thead><tbody>{list.map((s) => { const now = month.find((a) => String(a.studentId) === String(s._id) && a.date === date)?.status || "present"; return <tr key={String(s._id)}><td>{s.name}</td>
        <td>{["present", "absent", "leave"].map((v) => <label key={v} style={{ marginRight: 14 }}><input type="radio" name={`s-${s._id}`} value={v} defaultChecked={now === v} disabled={!canMark} /> {v}</label>)}</td>
        <td>{count(s._id, "present")} / {count(s._id, "absent")} / {count(s._id, "leave")}</td></tr>; })}</tbody></table></div>
      {canMark && <p><button className="su-primary">Save attendance</button></p>}</form> : <p>Choose a class that has students.</p>}
  </Shell>;
}
