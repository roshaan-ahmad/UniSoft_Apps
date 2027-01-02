import { redirect, notFound } from "next/navigation";
import { requireUser } from "../../../../suite/guard";
import { Record, User } from "../../../../suite/models.mjs";
import { planActive, toPaisa, pkr, today } from "../../../../suite/rules.mjs";
import { Shell } from "../../Shell";
import { Popup } from "../../Popup";

const money = ["admin", "accountant"];
const KINDS = {
  staff: ["Staff", "Name", "Designation / phone", "Monthly salary", money, money],
  expenses: ["Expenses", "Expense", "Note", "Amount", money, money],
  income: ["Income", "Source", "Note", "Amount", money, money],
  events: ["Events", "Event", "Details", null, [...money, "teacher"], ["admin"]],
};

async function act(data) {
  "use server";
  const kind = String(data.get("kind")), cfg = KINDS[kind];
  if (!cfg) notFound();
  const ctx = await requireUser(cfg[5]);
  const back = (q) => redirect(`/suite/records/${kind}?${q}`);
  if (!planActive(ctx.school)) back("error=Plan expired");
  const id = String(data.get("id") || ""), where = { _id: id, ...ctx.scope, kind };
  if (data.get("op") === "delete") await Record.updateOne(where, { void: { reason: "Deleted by user", at: new Date() } });
  else {
    const title = String(data.get("title") || "").trim(), amount = cfg[3] ? toPaisa(data.get("amount")) : 0;
    if (!title || amount === null) back("error=Enter a name and a valid amount");
    const fields = { title, amount, note: String(data.get("note") || ""), date: String(data.get("date") || today()) };
    if (id) await Record.updateOne(where, fields); else await Record.create({ ...ctx.scope, kind, ...fields, createdBy: ctx.user._id });
  }
  back("ok=Done");
}

export default async function Page({ params, searchParams }) {
  const { kind } = await params;
  const cfg = KINDS[kind];
  if (!cfg) notFound();
  const [title, nameLabel, noteLabel, amountLabel, readers, writers] = cfg;
  const ctx = await requireUser(["superadmin", ...readers]);
  const query = await searchParams, q = String(query.q || "").toLowerCase();
  const all = await Record.find({ ...ctx.scope, kind, "void.at": null }).sort({ date: -1 }).limit(300).lean();
  const list = all.filter((r) => `${r.title} ${r.note}`.toLowerCase().includes(q));
  const canWrite = writers.includes(ctx.user.role) && planActive(ctx.school);
  // Teacher and accountant logins that are not on the salary list yet
  const missing = kind === "staff" && !ctx.sample ? (await User.find({ ...ctx.scope, role: { $in: ["teacher", "accountant"] }, active: true }, "name role subjects photo").lean()).filter((u) => !all.some((r) => r.title.toLowerCase() === u.name.toLowerCase())) : [];
  const total = all.reduce((n, r) => n + r.amount, 0), month = all.filter((r) => r.date?.startsWith(today().slice(0, 7)));
  const hidden = (op, id) => <><input type="hidden" name="kind" value={kind} /><input type="hidden" name="op" value={op} /><input type="hidden" name="id" value={id ? String(id) : ""} /></>;
  const form = (r, preset = {}) => <form action={act} className="su-form">{hidden("save", r?._id)}
    <label>{nameLabel}<input name="title" defaultValue={r?.title || preset.title} required /></label><label>{noteLabel}<input name="note" defaultValue={r?.note || preset.note} /></label>
    {amountLabel && <label>{amountLabel} (PKR)<input name="amount" inputMode="decimal" defaultValue={r ? r.amount / 100 : ""} required /></label>}
    <label>Date<input type="date" name="date" defaultValue={r?.date || today()} /></label><button>{r ? "Save changes" : "Add"}</button></form>;
  return <Shell ctx={ctx} active={title} params={query}>
    <div className="su-kpis"><div className="su-kpi"><span>Entries</span><strong>{all.length}</strong></div>{amountLabel && <div className="su-kpi"><span>{kind === "staff" ? "Monthly salaries" : "Total"}</span><strong>{pkr(total)}</strong></div>}{kind !== "staff" && <div className="su-kpi"><span>This month</span><strong>{amountLabel ? pkr(month.reduce((n, r) => n + r.amount, 0)) : month.length}</strong></div>}</div>
    <div className="nx-bar"><form className="tg-filters"><input type="search" name="q" defaultValue={query.q} placeholder={`Search ${title.toLowerCase()}`} aria-label="Search" /><button>Search</button></form>
      {canWrite && <Popup key={`${all.length}-${total}`} label={`+ Add ${kind === "staff" ? "staff" : nameLabel.toLowerCase()}`} title={`Add to ${title}`}>{form()}</Popup>}</div>
    {list.length ? <div className="su-card"><table><thead><tr><th>{nameLabel}</th><th>{noteLabel}</th><th>Date</th>{amountLabel && <th>{amountLabel}</th>}<th /></tr></thead><tbody>{list.map((r) => <tr key={String(r._id)}><td><b>{r.title}</b></td><td>{r.note}</td><td>{r.date}</td>{amountLabel && <td><b>{pkr(r.amount)}</b></td>}
      <td>{canWrite && <div className="su-cell" key={`${r.title}${r.amount}${r.date}${r.note}`}><Popup label="Edit" tone="su-btn" title={`Edit ${r.title}`}>{form(r)}</Popup><Popup label="Delete" tone="su-btn danger" title={`Delete ${r.title}?`}><form action={act} className="su-form">{hidden("delete", r._id)}<button>Yes, delete</button></form></Popup></div>}</td></tr>)}</tbody></table></div> : <p className="nx-empty">Nothing to show yet.</p>}
    {missing.length > 0 && <><h3>Accounts without a salary</h3><div className="nx-grid">{missing.map((u) => <article key={String(u._id)} className="nx-card amber"><header><img src={u.photo || "/logo.jpeg"} alt="" /><div><strong>{u.name}</strong><small>{u.role}{u.subjects?.length ? ` · ${u.subjects.join(", ")}` : ""}</small></div></header>{canWrite && <footer><Popup key={all.length} label="Add salary" title={`Salary for ${u.name}`}>{form(null, { title: u.name, note: u.subjects?.join(", ") || u.role })}</Popup></footer>}</article>)}</div></>}
  </Shell>;
}
