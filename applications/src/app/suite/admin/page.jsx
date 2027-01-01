import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { requireUser } from "../../../suite/guard";
import * as M from "../../../suite/models.mjs";
import { Shell } from "../Shell";
import { Popup } from "../Popup";
import { Assign } from "../Assign";

const ROLES = ["admin", "accountant", "teacher", "student", "parent"];
const year = () => new Date(Date.now() + 365 * 864e5);

async function act(data) {
  "use server";
  const ctx = await requireUser(["superadmin"]);
  const get = (k) => String(data.get(k) || "").trim(), op = get("op"), id = get("id");
  const back = (q) => redirect(`/suite/admin?${q}`);
  try {
    if (op === "save") {
      const role = get("role"), password = get("password"), adminId = role === "admin" ? undefined : get("adminId");
      if (!ROLES.includes(role) || !get("name") || !get("email") || (!id && !password) || (password && password.length < 8)) back("error=Check the fields. Password needs 8 characters.");
      const fields = { name: get("name"), email: get("email").toLowerCase(), role, adminId, subjects: data.getAll("subjects"), classes: data.getAll("classes"), ...(password ? { passwordHash: await bcrypt.hash(password, 12) } : {}) };
      if (role !== "admin" && !adminId) back("error=Choose a school for this user");
      const owns = id && (await M.School.exists({ adminId: id }));
      if (owns && role !== "admin") back("error=This user owns a school. Delete the school owner instead of changing the role.");
      if (id && role === "admin") await M.School.updateOne({ adminId: id }, { $setOnInsert: { name: get("school") || fields.name, planStart: new Date(), planEnd: year() } }, { upsert: true });
      if (id) await M.User.updateOne({ _id: id, role: { $ne: "superadmin" } }, fields, { runValidators: true });
      else {
        const user = await M.User.create({ ...fields, active: true });
        if (role === "admin") await M.School.create({ adminId: user._id, name: get("school") || fields.name, planStart: new Date(), planEnd: year() });
      }
    } else if (op === "block") {
      const u = await M.User.findById(id);
      u.blacklisted = u.blacklisted?.at ? undefined : { reason: "Blocked by Super Admin", by: ctx.user._id, at: new Date() };
      await u.save();
    } else if (op === "delete") {
      const u = await M.User.findById(id);
      if (!u || u.role === "superadmin") back("error=Cannot delete this account");
      if (get("confirm") !== "DELETE") back("error=Type DELETE to confirm");
      if (u.role === "admin") for (const model of [M.School, M.ClassRoom, M.Student, M.Attendance, M.Challan, M.Payment, M.Record, M.Paper, M.PayRequest, M.User]) await model.deleteMany({ adminId: u._id });
      await u.deleteOne();
    } else if (op === "school") {
      const file = data.get("logo"), hasLogo = file?.size > 0;
      if (hasLogo && (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 300_000)) back("error=Logo must be PNG, JPG or WebP under 300 KB");
      await M.School.updateOne({ _id: id }, { ...(hasLogo ? { logo: `data:${file.type};base64,${Buffer.from(await file.arrayBuffer()).toString("base64")}` } : {}), name: get("school"), verified: get("verified") === "on", ...(get("planEnd") ? { planEnd: new Date(get("planEnd")) } : {}) });
    } else if (op === "approve" || op === "reject") {
      const p = await M.PayRequest.findOneAndUpdate({ _id: id, status: "pending" }, { status: op === "approve" ? "approved" : "rejected" });
      if (p && op === "approve") {
        const s = await M.School.findOne({ adminId: p.adminId });
        s.verified = true; s.planEnd = new Date(Math.max(Date.now(), +s.planEnd || 0) + 365 * 864e5); await s.save();
      }
    }
    await M.AuditLog.create({ actorId: ctx.user._id, action: op, entity: "SuperAdmin" });
  } catch (e) { if (e.digest) throw e; back("error=Could not save. The email may already exist."); }
  back("ok=Done");
}
const hidden = (op, id) => <><input type="hidden" name="op" value={op} /><input type="hidden" name="id" value={String(id || "")} /></>;

export default async function Page({ searchParams }) {
  const ctx = await requireUser(["superadmin"]);
  const params = await searchParams;
  const q = String(params.q || "").toLowerCase();
  const [schools, users, pending] = await Promise.all([M.School.find({ sample: { $ne: true } }).lean(), M.User.find({}, "-passwordHash").sort({ name: 1 }).lean(), M.PayRequest.find({ status: "pending" }).lean()]);
  const schoolOf = (id) => schools.find((s) => String(s.adminId) === String(id))?.name;
  const list = users.filter((u) => `${u.name} ${u.email} ${u.role}`.toLowerCase().includes(q));
  const userForm = (u) => <form action={act} className="su-form">{hidden("save", u?._id)}
    <label>Name<input name="name" defaultValue={u?.name} required /></label><label>Email<input name="email" defaultValue={u?.email} required /></label>
    <label>Password<input name="password" type="password" placeholder={u ? "Leave empty to keep" : "8+ characters"} /></label>
    <label>Role<select name="role" defaultValue={u?.role || "admin"}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></label>
    <label>School (not for admin)<select name="adminId" defaultValue={String(u?.adminId || "")}><option value="">Choose school</option>{schools.map((s) => <option key={String(s._id)} value={String(s.adminId)}>{s.name}</option>)}</select></label>
    <label>School name (new admin only)<input name="school" placeholder="e.g. Al Muflihoon" /></label>
    <Assign user={u} /><button>Save</button></form>;
  return <Shell ctx={ctx} active="Schools" params={params}>
    {pending.length > 0 && <><h3>Payments to verify</h3><div className="su-card"><table><tbody>{pending.map((p) => <tr key={String(p._id)}><td>{schoolOf(p.adminId)}</td><td>{p.method}</td><td>{p.reference}</td><td>{p.amount}</td><td>{["approve", "reject"].map((op) => <form key={op} action={act} style={{ display: "inline" }}>{hidden(op, p._id)}<button>{op}</button></form>)}</td></tr>)}</tbody></table></div></>}
    <div className="su-schools">{schools.map((s) => <article key={String(s._id)} className="su-box su-school">
      <header><img src={s.logo || "/logo.jpeg"} alt={`${s.name} logo`} /><div><strong>{s.name}</strong><br /><span className={s.verified ? "su-ok" : "su-no"}>{s.verified ? "Verified" : "Not verified"}</span></div></header>
      <div className="su-line"><span>Users</span><b>{users.filter((u) => String(u.adminId) === String(s.adminId)).length}</b></div><div className="su-line"><span>Plan ends</span><b>{s.planEnd?.toLocaleDateString()}</b></div>
      <Popup key={`${s.name}${s.verified}${s.logo?.length}`} label="Edit school and logo" tone="su-btn" title={`Edit ${s.name}`}><form action={act} className="su-form">{hidden("school", s._id)}<label>Name<input name="school" defaultValue={s.name} required /></label><label>Plan ends<input type="date" name="planEnd" defaultValue={s.planEnd?.toISOString().slice(0, 10)} /></label><label>Logo (under 300 KB)<input type="file" name="logo" accept="image/png,image/jpeg,image/webp" /></label><label>Verified<input type="checkbox" name="verified" defaultChecked={s.verified} /></label><button>Save</button></form></Popup></article>)}</div>
    <div className="tg-head"><h3>Users</h3><form className="tg-filters"><input type="search" name="q" defaultValue={params.q} placeholder="Search" aria-label="Search" /><button>Search</button></form><Popup key={users.length} label="+ Add user or school" title="Add user">{userForm()}</Popup></div>
    <div className="su-card"><table><tbody>{list.map((u) => <tr key={String(u._id)}><td>{u.name}<br /><small>{u.email}</small></td><td>{u.role}</td><td>{schoolOf(u.adminId || u._id) && <img className="su-mini" src={schools.find((x) => String(x.adminId) === String(u.adminId || u._id))?.logo || "/logo.jpeg"} alt="" />}{schoolOf(u.adminId || u._id)}</td><td>{u.blacklisted?.at ? "Blocked" : "Active"}</td>
      <td>{u.role !== "superadmin" && <><Popup label="Edit" tone="su-btn" title={`Edit ${u.name}`}>{userForm(u)}</Popup><form action={act} style={{ display: "inline" }}>{hidden("block", u._id)}<button className="su-btn">{u.blacklisted?.at ? "Unblock" : "Block"}</button></form>
        <Popup label="Delete" tone="su-btn danger" title={`Delete ${u.name}`}><form action={act} className="su-form">{hidden("delete", u._id)}<p>{u.role === "admin" ? "This deletes the whole school and all its data." : "This cannot be undone."}</p><label>Type DELETE<input name="confirm" required /></label><button>Delete</button></form></Popup></>}</td></tr>)}</tbody></table></div>
  </Shell>;
}
