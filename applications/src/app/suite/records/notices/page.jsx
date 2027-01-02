import { redirect } from "next/navigation";
import { requireUser } from "../../../../suite/guard";
import { Record } from "../../../../suite/models.mjs";
import { picture } from "../../../../suite/image";
import { planActive, today } from "../../../../suite/rules.mjs";
import { Shell } from "../../Shell";
import { Popup } from "../../Popup";

async function act(data) {
  "use server";
  const ctx = await requireUser(["admin"]);
  const back = (q) => redirect(`/suite/records/notices?${q}`);
  if (!planActive(ctx.school)) back("error=Plan expired");
  if (data.get("remove")) await Record.updateOne({ _id: String(data.get("remove")), ...ctx.scope, kind: "notices" }, { void: { reason: "Removed", at: new Date() } });
  else {
    const title = String(data.get("title") || "").trim(), image = await picture(data.get("image"));
    if (!title || image === false) back("error=Add a title. Picture must be PNG, JPG or WebP under 300 KB.");
    await Record.create({ ...ctx.scope, kind: "notices", title, note: String(data.get("note") || ""), image: image || undefined, date: today() });
  }
  back("ok=Done");
}

export default async function Page({ searchParams }) {
  const ctx = await requireUser(["superadmin", "admin", "accountant", "teacher"]);
  const list = await Record.find({ ...ctx.scope, kind: "notices", "void.at": null }).sort({ createdAt: -1 }).limit(60).lean();
  const can = ctx.user.role === "admin" && planActive(ctx.school);
  return <Shell ctx={ctx} active="Notices" params={await searchParams}>
    {can && <div className="su-actions"><Popup key={list.length} label="+ New notice" title="New notice"><form action={act} className="su-form"><label>Title<input name="title" required /></label><label>Message<textarea name="note" rows={4} /></label><label>Picture<input type="file" name="image" accept="image/png,image/jpeg,image/webp" /></label><button>Publish</button></form></Popup></div>}
    {list.length ? <div className="nx-grid">{list.map((n) => <article key={String(n._id)} className="nx-card nx-notice">{n.image && <img className="nx-pic" src={n.image} alt="" />}<small>{n.date}</small><h3>{n.title}</h3><p>{n.note}</p>
      {can && <form action={act}><input type="hidden" name="remove" value={String(n._id)} /><button className="su-btn danger">Remove</button></form>}</article>)}</div> : <p className="nx-empty">No notices yet.</p>}
  </Shell>;
}
