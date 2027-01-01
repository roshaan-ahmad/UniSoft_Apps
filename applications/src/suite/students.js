import { Student, ClassRoom } from "./models.mjs";

export async function studentQuery({ user, scope }, { q = "", classId = "", status = "active" }) {
  const where = { ...scope };
  if (status !== "all") where.status = status === "left" ? "left" : "active";
  const classes = await ClassRoom.find(user.role === "teacher" ? { ...scope, $or: [{ classTeacherId: user._id }, { name: { $in: user.classes || [] } }] } : scope).sort({ name: 1, section: 1 }).lean();
  const allowed = classes.map((c) => String(c._id));
  if (classId) where.classId = allowed.includes(classId) ? classId : null;
  else if (user.role === "teacher") where.classId = { $in: allowed };
  const text = String(q).trim().slice(0, 60).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (text) where.$or = ["name", "admissionNo", "guardian.name"].map((k) => ({ [k]: new RegExp(text, "i") }));
  return { where, classes };
}
