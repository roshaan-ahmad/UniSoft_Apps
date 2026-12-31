export const ROLES = ["superadmin", "admin", "accountant", "teacher", "student", "parent"];
const off = (u) => !u || !u.active || Boolean(u.blacklisted?.at);
// A school user is blocked when their own account or their school's admin is blocked
export function canSignIn(user, admin) {
  if (off(user)) return false;
  return user.role === "superadmin" || user.role === "admin" || !off(admin);
}
export function schoolFilter(user) {
  if (user.role === "superadmin") return {};
  const adminId = user.role === "admin" ? user._id : user.adminId;
  if (!adminId) throw new Error("No school on this account");
  return { adminId };
}
export const planActive = (school, now = Date.now()) => Boolean(school?.planEnd) && new Date(school.planEnd).getTime() > now;
export const csvCell = (v) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
