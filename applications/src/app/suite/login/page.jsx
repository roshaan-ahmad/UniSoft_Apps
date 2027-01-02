import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { signIn } from "../../../suite/auth";
import { LoginBrand } from "../../test-generator/components/LoginBrand";
import "../../test-generator/test-generator.css";

export default async function Login({ searchParams }) {
  const { error } = await searchParams;
  async function login(data) {
    "use server";
    try {
      await signIn("credentials", {
        email: data.get("email"),
        password: data.get("password"),
        redirectTo: "/suite/dashboard",
      });
    } catch (e) {
      if (e instanceof AuthError) redirect("/suite/login?error=invalid");
      throw e;
    }
  }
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
          {error && (
            <div className="tg-alert" role="alert">
              <span aria-hidden="true">!</span>
              <p>
                {error === "invalid"
                  ? "Wrong email or password, or the account is blocked."
                  : "You do not have access."}
              </p>
            </div>
          )}
          <form action={login} className="tg-auth-form">
            <input
              name="email"
              type="text"
              placeholder="Email or username"
              aria-label="Email or username"
              required
            />
            <input
              name="password"
              type="password"
              placeholder="Password"
              aria-label="Password"
              required
            />
            <button>Log in</button>
          </form>
          <a className="nx-join" href="/suite/join">
            <span>New teacher or student?</span>
            <strong>Request to join your school →</strong>
          </a>
        </div>
        <small className="tg-powered">
          Powered by <strong>UniSoft Pvt. Ltd.</strong>
        </small>
      </section>
    </main>
  );
}
