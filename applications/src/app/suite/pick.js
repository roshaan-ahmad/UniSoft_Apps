"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "../../suite/guard";

export async function pickSchool(data) {
  await requireUser(["superadmin"]);
  (await cookies()).set("school", String(data.get("school") || ""), { httpOnly: true, sameSite: "lax", path: "/" });
  redirect("/suite/dashboard");
}
