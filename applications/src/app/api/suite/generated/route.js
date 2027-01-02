import { auth } from "../../../../suite/auth";
import { db } from "../../../../suite/db";
import { User, AuditLog } from "../../../../suite/models.mjs";

// Counts one generated paper for the school of the signed-in user
export async function POST() {
  const session = await auth();
  if (!session?.user?.id) return new Response(null, { status: 403 });
  await db();
  const user = await User.findById(session.user.id).lean();
  if (!user || !["superadmin", "admin", "teacher"].includes(user.role)) return new Response(null, { status: 403 });
  await AuditLog.create({ adminId: user.adminId || user._id, actorId: user._id, action: "generate", entity: "Paper" });
  return new Response(null, { status: 204 });
}
