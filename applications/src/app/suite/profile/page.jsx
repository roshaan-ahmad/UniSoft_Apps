import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { requireUser } from "../../../suite/guard";
import { User } from "../../../suite/models.mjs";
import { Shell } from "../Shell";
import { picture } from "../../../suite/image";

async function save(data) {
  "use server";
  const { user } = await requireUser();
  const name = String(data.get("name") || "").trim(), password = String(data.get("password") || "");
  if (!(await bcrypt.compare(String(data.get("current") || ""), user.passwordHash))) redirect("/suite/profile?error=Current password is wrong");
  if (!name || (password && password.length < 8)) redirect("/suite/profile?error=Enter a name. A new password needs 8 characters.");
  const photo = await picture(data.get("photo"));
  if (photo === false) redirect("/suite/profile?error=Photo must be PNG, JPG or WebP under 300 KB");
  await User.updateOne({ _id: user._id }, { name, ...(photo ? { photo } : {}), ...(password ? { passwordHash: await bcrypt.hash(password, 12) } : {}) });
  redirect("/suite/profile?ok=Profile saved");
}

export default async function Page({ searchParams }) {
  const ctx = await requireUser();
  return <Shell ctx={ctx} active="Profile" params={await searchParams}>
    <div className="su-box" style={{ maxWidth: 520 }}><p><img className="su-face" src={ctx.user.photo || "/logo.jpeg"} alt="" /> {ctx.user.email} · {ctx.user.role}</p>
      <form action={save} className="su-form"><label>Name<input name="name" defaultValue={ctx.user.name} required /></label>
        <label>Profile picture<input type="file" name="photo" accept="image/png,image/jpeg,image/webp" /></label><label>New password<input name="password" type="password" placeholder="Leave empty to keep" autoComplete="new-password" /></label>
        <label>Current password<input name="current" type="password" required /></label><button>Save profile</button></form></div>
  </Shell>;
}
