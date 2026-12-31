import { redirect } from "next/navigation";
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
  if (roles && !roles.includes(user.role)) redirect("/suite/login?error=denied");
  const scope = schoolFilter(user);
  const school = scope.adminId ? await School.findOne(scope).lean() : null;
  return { user, scope, school, canWrite: user.role === "admin" && planActive(school) };
}
