import { Bell } from "./Bell";
import { School, PayRequest, Record, User } from "../../suite/models.mjs";

export async function Notifications({ ctx }) {
  const items = [], soon = new Date(Date.now() + 30 * 864e5);
  if (ctx.user.role === "superadmin" || ctx.user.superadmin) {
    const [payments, schools] = await Promise.all([PayRequest.find({ status: "pending" }).sort({ createdAt: -1 }).lean(), School.find({ sample: { $ne: true } }, "-logo").lean()]);
    const name = (id) => schools.find((s) => String(s.adminId) === String(id))?.name || "School";
    payments.forEach((p) => items.push({ tone: "amber", title: "Payment to verify", text: `${name(p.adminId)}: ${p.method}, ${p.amount}`, href: "/suite/approvals" }));
    schools.filter((s) => !s.verified).forEach((s) => items.push({ tone: "red", title: "School not verified", text: s.name, href: "/suite/approvals?tab=schools" }));
    schools.filter((s) => s.verified && s.planEnd < soon).forEach((s) => items.push({ tone: "red", title: "Plan ending", text: `${s.name}: ${s.planEnd?.toLocaleDateString()}`, href: "/suite/admin" }));
  }
  if (ctx.user.superadmin && ctx.school) (await User.find({ ...ctx.scope, active: false }, "name role").lean()).forEach((u) => items.push({ tone: "amber", title: "Join request", text: `${u.name}, ${u.role}`, href: "/suite/approvals" }));
  if (!(ctx.user.role === "superadmin" || ctx.user.superadmin)) {
    const school = ctx.school || ctx.own;
    if (ctx.user.role === "admin" && !ctx.sample) (await User.find({ ...ctx.scope, active: false }, "name role").lean()).forEach((u) => items.push({ tone: "amber", title: "Join request", text: `${u.name}, ${u.role}`, href: "/suite/approvals" }));
    if (school && !school.verified) items.push({ tone: "red", title: "Verification pending", text: "Your school is not verified yet.", href: ctx.user.role === "admin" ? "/suite/billing" : "/suite/dashboard" });
    if (school?.verified && school.planEnd < soon) items.push({ tone: "amber", title: "Plan ending soon", text: school.planEnd?.toLocaleDateString(), href: "/suite/billing" });
    const news = await Record.find({ ...ctx.scope, kind: { $in: ["notices", "events"] }, "void.at": null }).sort({ createdAt: -1 }).limit(8).lean();
    news.forEach((n) => items.push({ tone: "blue", title: n.title, text: n.date, href: `/suite/records/${n.kind}` }));
  }
  return <Bell items={items} />;
}
