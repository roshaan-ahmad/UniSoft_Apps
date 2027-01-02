import { auth } from "../../../../suite/auth";
import { db } from "../../../../suite/db";
import { User, School, Paper, AuditLog } from "../../../../suite/models.mjs";
import { canSignIn, planActive } from "../../../../suite/rules.mjs";

async function context() {
  const session = await auth();
  if (!session?.user?.id) return null;
  await db();
  const user = await User.findById(session.user.id).lean();
  const admin = user?.adminId ? await User.findById(user.adminId).lean() : null;
  if (!canSignIn(user, admin) || !["superadmin", "admin", "teacher"].includes(user.role)) return null;
  const adminId = user.role === "teacher" ? user.adminId : user._id;
  const school = user.role === "superadmin" ? null : await School.findOne({ adminId }).lean();
  if (user.role !== "superadmin" && !school?.verified) return null;
  const scope = user.role === "superadmin" ? {} : { adminId, ...(user.role === "teacher" ? { ownerId: user._id } : {}) };
  return { user, adminId, scope, canWrite: user.role === "superadmin" || planActive(school) };
}
const denied = () => Response.json({ error: "Not allowed" }, { status: 403 });

export async function GET() {
  const c = await context();
  if (!c) return denied();
  const list = await Paper.find(c.scope).sort({ key: -1 }).limit(200).lean();
  const user = { id: String(c.user._id), role: c.user.role, name: c.user.name, email: c.user.email, subjects: c.user.subjects || [], classes: c.user.classes || [],
    generated: await AuditLog.countDocuments({ ...(c.user.role === "superadmin" ? {} : { adminId: c.adminId }), ...(c.user.role === "teacher" ? { actorId: c.user._id } : {}), action: "generate" }),
    members: await User.countDocuments(c.user.role === "superadmin" ? {} : { adminId: c.adminId }) };
  return Response.json({ user, papers: list.map((p) => ({ ...p.data, id: p.key, ownerId: String(p.ownerId) })) });
}
export async function POST(request) {
  const c = await context();
  if (!c?.canWrite || !request.headers.get("content-type")?.includes("application/json")) return denied();
  const text = await request.text();
  if (text.length > 2_000_000) return Response.json({ error: "Paper is too large" }, { status: 413 });
  const paper = JSON.parse(text);
  if (!Number.isFinite(paper.id) || !Array.isArray(paper.questions) || !paper.config) return Response.json({ error: "Invalid paper" }, { status: 400 });
  const { role, subjects = [], classes = [] } = c.user;
  if (role === "teacher" && !(subjects.includes(paper.config.subject) && classes.includes(String(paper.config.className)))) return denied();
  const { id, ownerId, ...data } = paper;
  const found = await Paper.findOneAndUpdate({ key: id, ...c.scope }, { data });
  if (!found) await Paper.create({ adminId: c.adminId, ownerId: c.user._id, key: id, data: { ...data, ownerName: c.user.name } });
  return Response.json({ ok: true });
}
export async function DELETE(request) {
  const c = await context();
  if (!c?.canWrite) return denied();
  await Paper.deleteOne({ key: Number(new URL(request.url).searchParams.get("id")), ...c.scope });
  return Response.json({ ok: true });
}
