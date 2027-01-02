import { School, User, Paper, AuditLog, PayRequest } from "./models.mjs";

const byAdmin = async (model, match = {}) => Object.fromEntries((await model.aggregate([{ $match: match }, { $group: { _id: "$adminId", n: { $sum: 1 } } }])).map((r) => [String(r._id), r.n]));
export const status = (s) => (s.planEnd && s.planEnd < new Date() ? "Expired" : s.verified ? "Active" : "Unverified");
// Amounts are typed by schools, so rupees and dollars are totalled separately
export function received(requests) {
  let pkr = 0, usd = 0;
  for (const r of requests) { const n = Number(String(r.amount).replace(/[^\d.]/g, "")) || 0; if (r.method === "Stripe") usd += n; else pkr += n; }
  return `PKR ${pkr.toLocaleString("en-PK")}${usd ? ` + USD ${usd}` : ""}`;
}
export async function platform() {
  const [schools, users, saved, generated, payments] = await Promise.all([
    School.find({ sample: { $ne: true } }).sort({ name: 1 }).lean(),
    byAdmin(User, { adminId: { $ne: null } }), byAdmin(Paper), byAdmin(AuditLog, { action: "generate" }),
    PayRequest.find({ status: "approved" }).lean(),
  ]);
  return { schools: schools.map((s) => { const k = String(s.adminId); return { ...s, status: status(s), users: (users[k] || 0) + 1, saved: saved[k] || 0, generated: generated[k] || 0 }; }), payments };
}
