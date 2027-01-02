import { redirect } from "next/navigation";
import { requireUser } from "../../../suite/guard";
import { School, PayRequest } from "../../../suite/models.mjs";
import { Shell } from "../Shell";
import { CopyButton } from "./CopyButton";

const METHODS = ["JazzCash", "Easypaisa", "Meezan Bank", "SadaPay"];
const price = () => Number(process.env.PLAN_PRICE_USD_CENTS) || 0;
async function stripe(path, body) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, { method: body ? "POST" : "GET", cache: "no-store", headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` }, body });
  return res.ok ? res.json() : null;
}
async function manual(data) {
  "use server";
  const { user } = await requireUser(["admin"]);
  const method = String(data.get("method")), reference = String(data.get("reference") || "").trim(), amount = String(data.get("amount") || "").trim();
  if (!METHODS.includes(method) || !reference || !amount) redirect("/suite/billing?error=Fill all fields");
  try { await PayRequest.create({ adminId: user._id, method, reference, amount }); }
  catch { redirect("/suite/billing?error=That transaction ID was already submitted"); }
  redirect("/suite/billing?ok=Submitted. Super Admin will verify it.");
}
async function card() {
  "use server";
  const { user } = await requireUser(["admin"]);
  const url = process.env.AUTH_URL || "http://localhost:3000";
  const session = await stripe("checkout/sessions", new URLSearchParams({ mode: "payment", success_url: `${url}/suite/billing?session_id={CHECKOUT_SESSION_ID}`, cancel_url: `${url}/suite/billing`, "metadata[adminId]": String(user._id), "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": "usd", "line_items[0][price_data][unit_amount]": String(price()), "line_items[0][price_data][product_data][name]": "School plan, 1 year" }));
  redirect(session?.url || "/suite/billing?error=Stripe could not start the payment");
}

export default async function Page({ searchParams }) {
  const ctx = await requireUser(["admin"]);
  // Billing belongs to a school owner. Super Admin reviews payments in Approvals.
  if (ctx.user.superadmin || ctx.user.role === "superadmin") redirect("/suite/approvals");
  const params = await searchParams, adminId = ctx.user._id;
  if (params.session_id && /^cs_\w+$/.test(params.session_id) && process.env.STRIPE_SECRET_KEY) {
    const s = await stripe(`checkout/sessions/${params.session_id}`);
    if (s?.payment_status === "paid" && s.metadata?.adminId === String(adminId)) {
      try {
        await PayRequest.create({ adminId, method: "Stripe", reference: s.id, amount: `USD ${s.amount_total / 100}`, status: "approved" }); // unique, so a reload cannot extend twice
        const school = await School.findOne({ adminId });
        school.verified = true; school.planEnd = new Date(Math.max(Date.now(), +school.planEnd || 0) + 365 * 864e5); await school.save();
      } catch (e) { if (e.code !== 11000) throw e; }
      redirect("/suite/billing?ok=Payment received");
    }
  }
  const history = await PayRequest.find({ adminId }).sort({ createdAt: -1 }).lean();
  const school = await School.findOne({ adminId }).lean();
  // Numbers come from PAY_INSTRUCTIONS in .env.local
  const text = process.env.PAY_INSTRUCTIONS || "";
  const accounts = METHODS.map((m) => [m, text.match(new RegExp(`${m.split(" ")[0]}\\s*:\\s*([+\\d][\\d \\-]{6,}\\d)`, "i"))?.[1]]).filter(([, n]) => n);
  return <Shell ctx={{ ...ctx, school }} active="Billing" params={params}>
    <div className={`bl-status ${school?.verified ? "ok" : ""}`}><div><strong>{school?.verified ? "Your school is verified" : "Your school is not verified yet"}</strong><br /><span>{school?.verified ? `Plan ends ${school.planEnd?.toLocaleDateString()}` : "Pay, then submit the transaction ID below."}</span></div>
      {process.env.STRIPE_SECRET_KEY && price() > 0 && <form action={card}><button className="su-primary">Pay USD {price() / 100} by card</button></form>}</div>
    <div className="bl-grid">
      <section className="bl-box"><h3>1. Send the payment</h3>
        {accounts.map(([m, n]) => <div className="bl-account" key={m}><div><small>{m}</small><strong>{n}</strong></div><CopyButton value={n} /></div>)}
        {!accounts.length && <p>{text || "Contact UniSoft for account details."}</p>}
        <div className="bl-qr"><img src="/meezan-qr.jpeg" alt="Meezan Bank QR code, Roshaan Ahmad, account ending 3408" /><small>Scan with your banking app to pay Meezan Bank</small></div></section>
      <section className="bl-box"><h3>2. Submit for verification</h3>
        <form action={manual} className="su-form"><label>Method<select name="method">{METHODS.map((m) => <option key={m}>{m}</option>)}</select></label>
          <label>Transaction ID<input name="reference" placeholder="From your payment receipt" required /></label><label>Amount paid (PKR)<input name="amount" inputMode="decimal" required /></label><button>Submit for verification</button></form></section></div>
    <h3>Payment history</h3>
    {history.length ? <div className="su-card"><table><thead><tr><th>Method</th><th>Transaction ID</th><th>Amount</th><th>Status</th></tr></thead><tbody>{history.map((h) => <tr key={String(h._id)}><td>{h.method}</td><td>{h.reference}</td><td>{h.amount}</td><td className={h.status === "approved" ? "su-ok" : "su-no"}>{h.status}</td></tr>)}</tbody></table></div> : <p className="nx-empty">No payments yet.</p>}
  </Shell>;
}
