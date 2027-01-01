import { redirect } from "next/navigation";
import { requireUser } from "../../../suite/guard";
import { School, PayRequest } from "../../../suite/models.mjs";
import { Shell } from "../Shell";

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
  if (ctx.user.superadmin) redirect("/suite/admin");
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
  return <Shell ctx={{ ...ctx, school }} active="Billing" params={params}>
    <p>{school?.verified ? `Verified. Plan ends ${school.planEnd?.toLocaleDateString()}.` : "Not verified."}</p>
    {process.env.STRIPE_SECRET_KEY && price() > 0 && <form action={card}><button className="su-primary">Pay USD {price() / 100} by card (Stripe)</button></form>}
    <h3>JazzCash, Easypaisa, Meezan Bank or SadaPay</h3>
    <p style={{ whiteSpace: "pre-line" }}>{process.env.PAY_INSTRUCTIONS || "Contact UniSoft for account details."}</p>
    <form action={manual} className="su-form"><label>Method<select name="method">{METHODS.map((m) => <option key={m}>{m}</option>)}</select></label>
      <label>Transaction ID<input name="reference" required /></label><label>Amount paid<input name="amount" required /></label><button>Submit for verification</button></form>
    <div className="su-card"><table><tbody>{history.map((h) => <tr key={String(h._id)}><td>{h.method}</td><td>{h.reference}</td><td>{h.amount}</td><td>{h.status}</td></tr>)}</tbody></table></div>
  </Shell>;
}
