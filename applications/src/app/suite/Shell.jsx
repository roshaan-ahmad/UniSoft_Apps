import { SuiteNav } from "./SuiteNav";
import { Toast } from "./Toast";
import { School } from "../../suite/models.mjs";
import { pickSchool } from "./pick";
import { Notifications } from "./Notifications";
import "./suite.css";
import "./ui.css";

export async function Shell({ ctx, active, params = {}, children }) {
  const top = ctx.user.role === "superadmin" || ctx.user.superadmin;
  const own = (ctx.school || ctx.own)?.name;
  const name = ctx.sample ? `${own || "School"} (sample data)` : own || (top ? "All schools" : "");
  const schools = top ? await School.find({ sample: { $ne: true } }, "adminId name").sort({ name: 1 }).lean() : [];
  return <main className="tg-portal tg-app"><SuiteNav active={active} role={top ? undefined : ctx.user.role} /><div className="tg-main">
    <div className="su-top"><img src={(ctx.school || ctx.own)?.logo || "/logo.jpeg"} alt="School logo" /><div><h2>{active}</h2><span>{name}</span></div>
      <div className="nx-tools">{top && <form action={pickSchool} className="su-pick"><select key={String(ctx.school?.adminId || "")} name="school" defaultValue={String(ctx.school?.adminId || "")} aria-label="Work in school"><option value="">All schools (view only)</option>{schools.map((s) => <option key={String(s._id)} value={String(s.adminId)}>{s.name}</option>)}</select><button className="su-btn">Open</button></form>}<Notifications ctx={ctx} /></div></div>
    {params.error && <Toast key={Date.now()} message={params.error} error />}
    {params.ok && <Toast key={Date.now()} message={params.ok} />}
    {ctx.sample && <div className="tg-alert"><span aria-hidden="true">!</span><p>Your school is not verified yet. You are seeing sample data. <a href="/suite/billing">Complete payment</a></p></div>}
    {children}</div></main>;
}
