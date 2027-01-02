import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { LoginBrand } from "../../test-generator/components/LoginBrand";
import { db } from "../../../suite/db";
import { School, User } from "../../../suite/models.mjs";

async function join(data) {
  "use server";
  await db();
  const get = (k) => String(data.get(k) || "").trim(),
    role = get("role"),
    password = get("password");
  const school = await School.findOne({
    adminId: /^[a-f0-9]{24}$/.test(get("school")) ? get("school") : null,
    verified: true,
  });
  if (
    !school ||
    !["teacher", "student"].includes(role) ||
    !get("name") ||
    !/^\S+@\S+$/.test(get("email")) ||
    password.length < 8
  )
    redirect("/suite/join?m=Check the fields. Password needs 8 characters.");
  // Cap open requests so the form cannot be used to flood a school
  if (
    (await User.countDocuments({ adminId: school.adminId, active: false })) >=
    200
  )
    redirect("/suite/join?m=This school has too many open requests.");
  try {
    await User.create({
      name: get("name").slice(0, 80),
      email: get("email").toLowerCase(),
      role,
      adminId: school.adminId,
      active: false,
      passwordHash: await bcrypt.hash(password, 12),
    });
  } catch {
    redirect("/suite/join?m=That email is already registered.");
  }
  redirect(
    "/suite/join?m=Request sent. You can log in after your school approves it.",
  );
}

export default async function Page({ searchParams }) {
  await db();
  const { m } = await searchParams;
  const schools = await School.find(
    { verified: true, sample: { $ne: true } },
    "adminId name",
  )
    .sort({ name: 1 })
    .lean();
  const field = (label, input) => (
    <label>
      {label}
      {input}
    </label>
  );
  return (
    <main className="tg-portal tg-auth">
      <LoginBrand />
      <section className="tg-auth-panel">
        <h2 className="tg-welcome">
          <header
              className="tg-brand-title"
            >
              <h2 aria-label="NEXUS" >
                N<i>.</i>E<i>.</i>X<i>.</i>U<i>.</i>S
              </h2>
              <p>
                <b id="symbols">N</b>etwork for &nbsp; 
                <b id="symbols">E</b>ducation, 
                e<b id="symbols">X</b>ams &amp; &nbsp;
                <b id="symbols">U</b>nified,  &nbsp;
                <b id="symbols">S</b>ervices
              </p>
            </header>
        </h2>
        <div className="tg-login-card">
          {m && (
            <div
              className={`tg-alert ${m.startsWith("Request sent") ? "ok" : ""}`}
              role="status"
            >
              <span aria-hidden="true">
                {m.startsWith("Request sent") ? "✓" : "!"}
              </span>
              <p>{m}</p>
            </div>
          )}
          <form action={join} className="tg-auth-form nx-one">
            {field(
              "School",
              <select name="school" required>
                <option value="">Choose your school</option>
                {schools.map((s) => (
                  <option key={String(s._id)} value={String(s.adminId)}>
                    {s.name}
                  </option>
                ))}
              </select>,
            )}
            <div className="nx-roles" role="radiogroup" aria-label="I am a">
              {["teacher", "student"].map((r, i) => (
                <label key={r}>
                  <input
                    type="radio"
                    name="role"
                    value={r}
                    defaultChecked={!i}
                  />
                  I am a {r}
                </label>
              ))}
            </div>
            {field("Full name", <input name="name" required />)}
            {field("Email", <input name="email" type="email" required />)}
            {field(
              "Password (8 or more characters)",
              <input
                name="password"
                type="password"
                minLength={8}
                autoComplete="new-password"
                required
              />,
            )}
            <button>Send request</button>
          </form>
          <a className="nx-join" href="/suite/login">
            <span>Already approved?</span>
            <strong>← Back to log in</strong>
          </a>
        </div>
      </section>
    </main>
  );
}
