import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { db } from "../../../suite/db";
import { School, User } from "../../../suite/models.mjs";

async function join(data) {
  "use server";
  await db();
  const get = (k) => String(data.get(k) || "").trim(), role = get("role"), password = get("password");
  const school = await School.findOne({ adminId: /^[a-f0-9]{24}$/.test(get("school")) ? get("school") : null, verified: true });
  if (!school || !["teacher", "student"].includes(role) || !get("name") || !/^\S+@\S+$/.test(get("email")) || password.length < 8) redirect("/suite/join?m=Check the fields. Password needs 8 characters.");
  // Cap open requests so the form cannot be used to flood a school
  if ((await User.countDocuments({ adminId: school.adminId, active: false })) >= 200) redirect("/suite/join?m=This school has too many open requests.");
  try { await User.create({ name: get("name").slice(0, 80), email: get("email").toLowerCase(), role, adminId: school.adminId, active: false, passwordHash: await bcrypt.hash(password, 12) }); }
  catch { redirect("/suite/join?m=That email is already registered."); }
  redirect("/suite/join?m=Request sent. You can log in after your school approves it.");
}

export default async function Page({ searchParams }) {
  await db();
  const { m } = await searchParams;
  const schools = await School.find({ verified: true, sample: { $ne: true } }, "adminId name").sort({ name: 1 }).lean();
  return <main className="tg-portal tg-login"><div className="tg-login-card"><h2>Join your school</h2>{m && <p role="status">{m}</p>}
    <form action={join} className="su-form"><select name="school" required aria-label="School"><option value="">Choose school</option>{schools.map((s) => <option key={String(s._id)} value={String(s.adminId)}>{s.name}</option>)}</select>
      <select name="role" aria-label="Role"><option>teacher</option><option>student</option></select><input name="name" placeholder="Full name" required /><input name="email" type="email" placeholder="Email" required /><input name="password" type="password" placeholder="Password (8+)" minLength={8} required /><button>Send request</button></form>
    <a href="/suite/login">Back to log in</a></div></main>;
}
