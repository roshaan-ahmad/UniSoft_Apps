import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { User } from "./models.mjs";
import { canSignIn } from "./rules.mjs";

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 8 * 3600 },
  pages: { signIn: "/suite/login" },
  providers: [Credentials({ credentials: { email: {}, password: {} }, async authorize(c) {
    await db();
    const user = await User.findOne({ email: String(c.email || "").trim().toLowerCase() }).lean();
    if (!user || !(await bcrypt.compare(String(c.password || ""), user.passwordHash))) return null;
    const admin = user.adminId ? await User.findById(user.adminId).lean() : null;
    return canSignIn(user, admin) ? { id: String(user._id), name: user.name } : null;
  } })],
  callbacks: { session({ session, token }) { session.user.id = token.sub; return session; } },
});
