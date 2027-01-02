import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { requireUser } from "../../../suite/guard";
import * as M from "../../../suite/models.mjs";
import { Shell } from "../Shell";
import { Popup } from "../Popup";
import { Assign } from "../Assign";

const ROLES = ["teacher", "accountant", "student", "parent"];

async function act(data) {
  "use server";
  const ctx = await requireUser(["admin"]);
  const get = (k) => String(data.get(k) || "").trim(), op = get("op"), id = get("id");
  const back = (q) => redirect(`/suite/manage?${q}`);
  if (!ctx.canWrite) back("error=Verify your school or renew the plan first");
  const mine = { _id: id, ...ctx.scope, role: { $in: ROLES } };
  try {
    if (op === "user") {
      const password = get("password"), role = get("role");
      if (!ROLES.includes(role) || !get("name") || !get("email") || (!id && !password) || (password && password.length < 8)) back("error=Check the fields. Password needs 8 characters.");
      const fields = { name: get("name"), email: get("email").toLowerCase(), role, subjects: data.getAll("subjects"), classes: data.getAll("classes"), ...(password ? { passwordHash: await bcrypt.hash(password, 12) } : {}) };
      if (id) await M.User.updateOne(mine, fields);
      else await M.User.create({ ...fields, ...ctx.scope, active: true, createdBy: ctx.user._id });
    } else if (op === "block") {
      const u = await M.User.findOne(mine);
      u.blacklisted = u.blacklisted?.at ? undefined : { reason: "Blocked by school admin", by: ctx.user._id, at: new Date() };
      await u.save();
    } else if (op === "delete") await M.User.deleteOne(mine);
    else if (op === "class") {
      const fields = { name: get("name"), section: get("section"), session: get("session") };
      if (!fields.name || !fields.session) back("error=Class and session are required");
      if (id) await M.ClassRoom.updateOne({ _id: id, ...ctx.scope }, fields);
      else await M.ClassRoom.create({ ...fields, ...ctx.scope });
    } else if (op === "dropClass") {
      if (await M.Student.exists({ ...ctx.scope, classId: id })) back("error=Move its students to another class first");
      await M.ClassRoom.deleteOne({ _id: id, ...ctx.scope });
    }
    await M.AuditLog.create({ ...ctx.scope, actorId: ctx.user._id, action: op, entity: "Manage" });
  } catch (e) { if (e.digest) throw e; back("error=Could not save. It may already exist."); }
  back("ok=Saved");
}
const hidden = (op, id) => <><input type="hidden" name="op" value={op} /><input type="hidden" name="id" value={String(id || "")} /></>;
const remove = (op, id, label) => <Popup label="Delete" tone="su-btn danger" title={`Delete ${label}?`}><form action={act} className="su-form">{hidden(op, id)}<p>This cannot be undone.</p><button>Yes, delete</button></form></Popup>;

export default async function Page({ searchParams }) {
  const ctx = await requireUser(["admin"]);
  const params = await searchParams, q = String(params.q || "").toLowerCase();
  const users = (await M.User.find({ ...ctx.scope, role: { $in: ROLES } }, "-passwordHash").sort({ name: 1 }).lean()).filter((u) => `${u.name} ${u.email} ${u.role}`.toLowerCase().includes(q));
  const classes = await M.ClassRoom.find(ctx.scope).sort({ name: 1 }).lean();
  const userForm = (u) => <form action={act} className="su-form">{hidden("user", u?._id)}<label>Name<input name="name" defaultValue={u?.name} required /></label><label>Email<input name="email" type="email" defaultValue={u?.email} required /></label>
    <label>Password<input name="password" type="password" placeholder={u ? "Leave empty to keep" : "8+ characters"} /></label><label>Role<select name="role" defaultValue={u?.role || "teacher"}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></label>
    <Assign user={u} /><button>Save</button></form>;
  const classForm = (c) => <form action={act} className="su-form">{hidden("class", c?._id)}<label>Class<input name="name" defaultValue={c?.name} required /></label><label>Section<input name="section" defaultValue={c?.section} /></label><label>Session<input name="session" defaultValue={c?.session} placeholder="2026-27" required /></label><button>Save</button></form>;
  return <Shell ctx={ctx} active="Manage" params={params}>
    <div className="su-actions"><form className="tg-filters"><input type="search" name="q" defaultValue={params.q} placeholder="Search users" aria-label="Search users" /><button>Search</button></form>
      {ctx.canWrite && <><Popup key={`u${users.length}`} label="+ Add user" title="Add user">{userForm()}</Popup><Popup key={`c${classes.length}`} label="+ Add class" title="Add class">{classForm()}</Popup></>}</div>
    <div className="su-card"><table><thead><tr><th>Name</th><th>Role</th><th>Status</th><th /></tr></thead><tbody>{users.map((u) => <tr key={String(u._id)}><td><img className="su-mini" src={u.photo || "/logo.jpeg"} alt="" />{u.name}<br /><small>{u.email}</small></td><td>{u.role}</td><td className={u.blacklisted?.at ? "su-no" : "su-ok"}>{u.blacklisted?.at ? "Blocked" : "Active"}</td>
      <td>{ctx.canWrite && <div className="su-cell"><Popup label="Edit" tone="su-btn" title={`Edit ${u.name}`}>{userForm(u)}</Popup><form action={act}>{hidden("block", u._id)}<button className="su-btn">{u.blacklisted?.at ? "Unblock" : "Block"}</button></form>{remove("delete", u._id, u.name)}</div>}</td></tr>)}</tbody></table></div>
    <h3>Classes</h3><div className="su-card"><table><tbody>{classes.map((c) => <tr key={String(c._id)}><td>{c.name} {c.section}</td><td>{c.session}</td><td>{ctx.canWrite && <div className="su-cell"><Popup label="Edit" tone="su-btn" title="Edit class">{classForm(c)}</Popup>{remove("dropClass", c._id, `class ${c.name}`)}</div>}</td></tr>)}</tbody></table></div>
  </Shell>;
}
