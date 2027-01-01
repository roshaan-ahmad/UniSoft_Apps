import { redirect, notFound } from "next/navigation";
import { requireUser } from "../../../../suite/guard";
import { Record } from "../../../../suite/models.mjs";
import { planActive, toPaisa, pkr, today } from "../../../../suite/rules.mjs";
import { Shell } from "../../Shell";

const money = ["admin", "accountant"], everyone = ["admin", "accountant", "teacher"];
const KINDS = {
  staff: ["Staff", "Name", "Designation / phone", "Monthly salary", money, money],
  expenses: ["Expenses", "Expense", "Note", "Amount", money, money],
  income: ["Income", "Source", "Note", "Amount", money, money],
  notices: ["Notices", "Title", "Message", null, everyone, ["admin"]],
  events: ["Events", "Event", "Details", null, everyone, ["admin"]],
};

async function add(data) {
  "use server";
  const kind = String(data.get("kind")), cfg = KINDS[kind];
  if (!cfg) notFound();
  const ctx = await requireUser(cfg[5]);
  const title = String(data.get("title") || "").trim(), amount = cfg[3] ? toPaisa(data.get("amount")) : 0;
  if (!planActive(ctx.school) || !title || amount === null) redirect(`/suite/records/${kind}?error=Check the fields`);
  await Record.create({ ...ctx.scope, kind, title, amount, note: String(data.get("note") || ""), date: String(data.get("date") || today()), createdBy: ctx.user._id });
  redirect(`/suite/records/${kind}?ok=Saved`);
}
async function voidRecord(data) {
  "use server";
  const kind = String(data.get("kind")), cfg = KINDS[kind];
  if (!cfg) notFound();
  const ctx = await requireUser(cfg[5]);
  if (planActive(ctx.school)) await Record.updateOne({ _id: String(data.get("id")), ...ctx.scope, kind }, { void: { reason: "Removed by user", at: new Date() } });
  redirect(`/suite/records/${kind}`);
}

export default async function Page({ params, searchParams }) {
  const { kind } = await params;
  const cfg = KINDS[kind];
  if (!cfg) notFound();
  const [title, nameLabel, noteLabel, amountLabel, readers, writers] = cfg;
  const ctx = await requireUser(["superadmin", ...readers]);
  const query = await searchParams;
  const list = await Record.find({ ...ctx.scope, kind, "void.at": null }).sort({ date: -1 }).limit(200).lean();
  const canWrite = writers.includes(ctx.user.role) && planActive(ctx.school);
  return <Shell ctx={ctx} active={title} params={query}>
    {canWrite && <form action={add} className="su-form" key={list.length}><input type="hidden" name="kind" value={kind} />
      <label>{nameLabel}<input name="title" required /></label><label>{noteLabel}<input name="note" /></label>
      {amountLabel && <label>{amountLabel} (PKR)<input name="amount" inputMode="decimal" required /></label>}
      <label>Date<input type="date" name="date" defaultValue={today()} /></label><button>Add</button></form>}
    {amountLabel && <p>Total: {pkr(list.reduce((n, r) => n + r.amount, 0))}</p>}
    {list.length ? <div className="su-card"><table><thead><tr><th>Date</th><th>{nameLabel}</th><th>{noteLabel}</th>{amountLabel && <th>{amountLabel}</th>}<th /></tr></thead><tbody>{list.map((r) => <tr key={String(r._id)}><td>{r.date}</td><td>{r.title}</td><td>{r.note}</td>{amountLabel && <td>{pkr(r.amount)}</td>}
      <td>{canWrite && <form action={voidRecord}><input type="hidden" name="kind" value={kind} /><input type="hidden" name="id" value={String(r._id)} /><button>Remove</button></form>}</td></tr>)}</tbody></table></div> : <p>Nothing added yet.</p>}
  </Shell>;
}
