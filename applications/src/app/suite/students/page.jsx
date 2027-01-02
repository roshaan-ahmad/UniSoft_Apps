import Link from "next/link";
import { redirect } from "next/navigation";
import mongoose from "mongoose";
import { requireUser } from "../../../suite/guard";
import { studentQuery } from "../../../suite/students";
import { Student, ClassRoom, AuditLog } from "../../../suite/models.mjs";
import { Popup } from "../Popup";
import { picture } from "../../../suite/image";
import { Notifications } from "../Notifications";
import { SuiteNav } from "../SuiteNav";

const STAFF = ["superadmin", "admin", "accountant", "teacher"];
const PAGE = 20;
const fail = (m) => redirect(`/suite/students?error=${encodeURIComponent(m)}`);

async function saveStudent(data) {
  "use server";
  const { user, scope, canWrite } = await requireUser(["admin"]);
  if (!canWrite) fail("Plan expired. Records are read only.");
  const get = (k) => String(data.get(k) || "").trim();
  const classId = get("classId"), id = get("id");
  if (!get("name") || !get("admissionNo")) fail("Name and admission number are required.");
  if (!mongoose.isValidObjectId(classId) || !(await ClassRoom.exists({ _id: classId, ...scope }))) fail("Choose a class of your school.");
  const fields = { name: get("name"), admissionNo: get("admissionNo"), dob: get("dob") || null, rollNo: get("rollNo"), classId, status: get("status") === "left" ? "left" : "active", guardian: { name: get("guardian"), phone: get("phone"), relation: get("relation") } };
  const photo = await picture(data.get("photo"));
  if (photo === false) fail("Photo must be PNG, JPG or WebP under 300 KB.");
  if (photo) fields.photo = photo;
  let saved;
  try {
    saved = id ? await Student.findOneAndUpdate({ _id: id, ...scope }, fields, { new: true, runValidators: true })
      : await Student.create({ ...fields, ...scope, createdBy: user._id });
  } catch (e) { fail(e.code === 11000 ? "That admission number already exists." : "Could not save the student."); }
  if (!saved) fail("Student not found.");
  await AuditLog.create({ ...scope, actorId: user._id, action: id ? "update" : "admit", entity: "Student", entityId: saved._id });
  redirect("/suite/students");
}

async function addClass(data) {
  "use server";
  const { user, scope, canWrite } = await requireUser(["admin"]);
  const [name, section, session] = ["name", "section", "session"].map((k) => String(data.get(k) || "").trim());
  if (!canWrite || !name || !session) fail("Could not add the class.");
  try { await ClassRoom.create({ ...scope, name, section, session, createdBy: user._id }); }
  catch { fail("That class already exists."); }
  redirect("/suite/students");
}

export default async function Students({ searchParams }) {
  const ctx = await requireUser(STAFF);
  const params = await searchParams;
  const { where, classes } = await studentQuery(ctx, params);
  const count = await Student.countDocuments(where);
  const pages = Math.max(1, Math.ceil(count / PAGE)), page = Math.min(pages, Math.max(1, Number(params.page) || 1));
  const list = await Student.find(where).sort({ name: 1 }).skip((page - 1) * PAGE).limit(PAGE).lean();
  const edit = ctx.canWrite && mongoose.isValidObjectId(params.edit) ? await Student.findOne({ _id: params.edit, ...ctx.scope }).lean() : null;
  const className = (id) => { const c = classes.find((x) => String(x._id) === String(id)); return c ? `${c.name} ${c.section || ""}` : ""; };
  const link = (extra) => `?${new URLSearchParams({ ...params, ...extra })}`;
  const input = (name, label, value, props) => <label>{label}<input name={name} defaultValue={value || ""} {...props} /></label>;
  const options = classes.map((c) => <option key={String(c._id)} value={String(c._id)}>{className(c._id)}</option>);
  const form = <form action={saveStudent} className="su-form">
    <input type="hidden" name="id" value={edit ? String(edit._id) : ""} />
    {input("admissionNo", "Admission no", edit?.admissionNo, { required: true })}{input("name", "Student name", edit?.name, { required: true })}
    {input("dob", "Date of birth", edit?.dob?.toISOString().slice(0, 10), { type: "date" })}{input("rollNo", "Roll no", edit?.rollNo)}
    <label>Class<select name="classId" defaultValue={String(edit?.classId || "")} required><option value="">Choose</option>{options}</select></label>
    {input("guardian", "Guardian name", edit?.guardian?.name)}{input("phone", "Guardian phone", edit?.guardian?.phone, { type: "tel" })}{input("relation", "Relation", edit?.guardian?.relation)}
    <label>Status<select name="status" defaultValue={edit?.status || "active"}><option value="active">Active</option><option value="left">Left</option></select></label>
    <label>Photo<input type="file" name="photo" accept="image/png,image/jpeg,image/webp" /></label><button>{edit ? "Save changes" : "Admit student"}</button></form>;
  return <main className="tg-portal tg-app"><SuiteNav active="Students" role={ctx.user.superadmin ? undefined : ctx.user.role} /><div className="tg-main">
    <div className="tg-head"><Notifications ctx={ctx} /><h2>Students</h2><span>{ctx.school?.name || "All schools"}</span>
      {ctx.canWrite && <>
        <Popup key={`class-${classes.length}`} label="+ Add class" title="Add class"><form action={addClass} className="su-form"><input name="name" placeholder="Class (9)" aria-label="Class" required /><input name="section" placeholder="Section (A)" aria-label="Section" /><input name="session" placeholder="Session (2026-27)" aria-label="Session" required /><button>Add class</button></form></Popup>
        <Popup key={edit ? String(edit._id) : `new-${count}`} label="+ New admission" title={edit ? "Edit student" : "New admission"} defaultOpen={Boolean(edit)} closeHref={edit ? "/suite/students" : undefined}>{form}</Popup></>}</div>
    {params.error && <div className="tg-alert" role="alert"><span aria-hidden="true">!</span><p>{params.error}</p></div>}
    <form className="tg-filters"><input type="search" name="q" defaultValue={params.q} placeholder="Name, admission no or guardian" aria-label="Search" />
      <select name="classId" defaultValue={params.classId || ""} aria-label="Class"><option value="">All classes</option>{options}</select>
      <select name="status" defaultValue={params.status || "active"} aria-label="Status"><option value="active">Active</option><option value="left">Left</option><option value="all">All</option></select>
      <button>Filter</button><a href={`/suite/students/export${link({})}`}>Export CSV</a></form>
    {list.length ? <div className="su-card"><table><thead><tr><th>Adm no</th><th>Name</th><th>Class</th><th>Guardian</th><th>Status</th><th /></tr></thead><tbody>
      {list.map((s) => <tr key={String(s._id)}><td>{s.admissionNo}</td><td><img className="su-mini" src={s.photo || "/logo.jpeg"} alt="" />{s.name}</td><td>{className(s.classId)}</td><td>{s.guardian?.name} {s.guardian?.phone}</td><td><span className={s.status === "active" ? "tg-status on" : "tg-status"}>{s.status}</span></td><td>{ctx.canWrite && <Link href={link({ edit: String(s._id) })}>Edit</Link>}</td></tr>)}
    </tbody></table></div> : <p>No students found.</p>}
    <nav className="su-pager">{page > 1 && <Link href={link({ page: page - 1 })}>Previous</Link>}<span>Page {page} of {pages} · {count} students</span>{page < pages && <Link href={link({ page: page + 1 })}>Next</Link>}</nav>
  </div></main>;
}
