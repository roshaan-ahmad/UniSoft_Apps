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
// "1250.50" -> 125050 paisa; anything else -> null
export const toPaisa = (v) => { const s = String(v ?? "").trim(); const n = /^\d{1,9}(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : 0; return n > 0 ? n : null; };
export const pkr = (p) => `PKR ${((p || 0) / 100).toLocaleString("en-PK")}`;
export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
