import { auth } from "../../../../suite/auth";
import { db } from "../../../../suite/db";
import { User, School } from "../../../../suite/models.mjs";
import { canSignIn, planActive } from "../../../../suite/rules.mjs";
import { PHYSICS } from "../../../test-generator/question-bank";
import { BANK } from "../../../test-generator/question-bank";

// The real question bank leaves the server only for a verified school with an active plan
export async function GET(request) {
  const denied = Response.json({ error: "Not allowed" }, { status: 403 });
  const session = await auth();
  if (!session?.user?.id) return denied;
  await db();
  const user = await User.findById(session.user.id).lean();
  const admin = user?.adminId ? await User.findById(user.adminId).lean() : null;
  if (!canSignIn(user, admin) || !["superadmin", "admin", "teacher"].includes(user.role)) return denied;
  const school = user.role === "superadmin" ? null : await School.findOne({ adminId: user.adminId || user._id }).lean();
  if (user.role !== "superadmin" && !(school?.verified && planActive(school))) return denied;
  const params = new URL(request.url).searchParams;
  const subject = params.get("subject"), cls = params.get("class");
  const allowed = user.role !== "teacher" || (user.subjects?.includes(subject) && user.classes?.includes(cls));
  const bank = allowed ? BANK[`${cls}|${subject}`] : null;
  return Response.json({ questions: bank?.questions, syllabus: bank?.syllabus, school: school && { name: school.name, logo: school.logo || "" } });
}
