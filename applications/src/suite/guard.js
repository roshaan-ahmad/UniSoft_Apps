import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { auth } from "./auth";
import { db } from "./db";
import { User, School } from "./models.mjs";
import { canSignIn, planActive, schoolFilter } from "./rules.mjs";

// Reads the database on every request, so a blacklist takes effect at once
export async function requireUser(roles) {
  const session = await auth();
  if (!session?.user?.id) redirect("/suite/login");
  await db();
  const user = await User.findById(session.user.id).lean();
  const admin = user?.adminId ? await User.findById(user.adminId).lean() : null;
  if (!canSignIn(user, admin)) redirect("/suite/login?error=blocked");
  if (roles && user.role !== "superadmin" && !roles.includes(user.role)) redirect("/suite/login?error=denied");
  // Super Admin may work inside any school, with that school admin's screens and rights
  if (user.role === "superadmin") {
    const picked = (await cookies()).get("school")?.value;
    const chosen = /^[a-f0-9]{24}$/.test(picked || "") ? await School.findOne({ adminId: picked }).lean() : null;
    if (chosen) return { user: { ...user, role: "admin", superadmin: true }, scope: { adminId: chosen.adminId }, school: chosen, canWrite: planActive(chosen) };
  }
  const scope = schoolFilter(user);
  const school = scope.adminId ? await School.findOne(scope).lean() : null;
  // Unverified schools only ever see the sample school's data, read only
  if (user.role !== "superadmin" && !school?.verified) {
    const demo = await School.findOne({ sample: true }).lean();
    return { user, scope: { adminId: demo?.adminId ?? user._id }, school: null, own: school, canWrite: false, sample: true };
  }
  return { user, scope, school, canWrite: user.role === "admin" && planActive(school) };
}
