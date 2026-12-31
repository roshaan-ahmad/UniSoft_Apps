import Link from "next/link";
import { requireUser } from "../../../suite/guard";
import { studentQuery } from "../../../suite/students";
import { Student } from "../../../suite/models.mjs";
import { SuiteNav } from "../SuiteNav";

export default async function Dashboard() {
  const ctx = await requireUser(["superadmin", "admin", "accountant", "teacher"]);
  const { where, classes } = await studentQuery(ctx, { status: "all" });
  const [active, left] = await Promise.all(["active", "left"].map((status) => Student.countDocuments({ ...where, status })));
  const days = ctx.school?.planEnd ? Math.max(0, Math.ceil((ctx.school.planEnd - Date.now()) / 864e5)) : null;
  const cards = [["Active students", active], ["Left", left], ["Classes", classes.length], ...(days === null ? [] : [["Plan days left", days]])];
  return <main className="tg-portal tg-app"><SuiteNav active="Dashboard" /><div className="tg-main">
    <h2>Welcome, {ctx.user.name}</h2><p>{ctx.school?.name || "All schools"}</p>
    <div className="tg-stats">{cards.map(([label, n]) => <div key={label}><strong>{n}</strong>{label}</div>)}</div>
    <Link href="/suite/students">Manage students and admissions</Link></div></main>;
}
