"use client";
import { usePapers } from "./usePapers";
import { useEffect, useRef, useState } from "react";
import { FileCheck2, Sparkles, Activity } from "lucide-react";
import { PaperPreview } from "./PaperPreview";
import { useStored, SubjectIcon, ThemePicker } from "./PaperTools";
import { CLASSES, SUBJECTS, SAMPLE_QUESTIONS } from "../question-patterns";
import { LoginBrand } from "./LoginBrand";
import { PaperCard } from "./PaperCard";
import { PaperGallery } from "./PaperGallery";

import {
  LayoutDashboard,
  Images,
  FileText,
  Users,
  UserRound,
  School,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import "./portal-ui.css";

const NAV_ICONS = {
  dashboard: LayoutDashboard,
  gallery: Images,
  generator: FileText,
  users: Users,
  profile: UserRound,
};

function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} className="tg-modal" onClose={onClose}>
      <header>
        <h3>{title}</h3>
        <button type="button" aria-label="Close" onClick={onClose}>
          ✕
        </button>
      </header>
      {children}
    </dialog>
  );
}

const ROLES = {
  superadmin: "Super admin",
  admin: "Admin",
  teacher: "Teacher",
  student: "Student",
};
const hash = async (s) =>
  [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
  ]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
const Avatar = ({ u }) =>
  u.photo ? (
    <img className="tg-avatar-img" src={u.photo} alt="" />
  ) : (
    <span className="tg-initial" aria-hidden="true">
      {u.name.charAt(0)}
    </span>
  );
// A teacher or student is active only while their school's admin is active too
const isActive = (users, u) =>
  u.active && (!u.adminId || users.some((a) => a.id === u.adminId && a.active));
const daysLeft = (start) =>
  Math.max(0, Math.ceil((start + 365 * 864e5 - Date.now()) / 864e5));
const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
};
const DEMO = [
  ["superadmin", "Super Admin", "super@demo.pk"],
  ["admin", "School Admin", "admin@demo.pk"],
  ["teacher", "Sir Ahmed (Computer)", "computer@demo.pk", ["Computer Science"]],
  ["teacher", "Miss Sana (Physics)", "physics@demo.pk", ["Physics"]],
  ["student", "Ali Raza", "student@demo.pk"],
];
const samplePaper = (id, subject, ownerId, ownerName) => ({
  id,
  ownerId,
  ownerName,
  published: true,
  savedOn: new Date().toLocaleDateString(),
  questions: SAMPLE_QUESTIONS[subject],
  config: {
    title: "Sample Test",
    className: "9",
    subject,
    chapters: [],
    totalMarks: subject === "Physics" ? 11 : 25,
    duration: 45,
    choice: "with",
    shortAttempt: 6,
    longAttempt: 2,
    schoolName: "UniSoft School & Academy",
    tagline: "Learn Beyond Horizon",
    showStudentFields: true,
    date: "",
    instructions: "",
  },
});

export function Portal({ Generator }) {
  const [db, setDb] = useState(null);
  // const [papers, savePapers] = useStored("tg-papers");
  const [view, setView] = useState("dashboard");
  const [paper, setPaper] = useState(null);
  const [papers, savePapers, dbUser] = usePapers();
  const [error, setError] = useState("");
  const [confirmDelete, setConfirm] = useState(null);
  const loginForm = useRef(null);
  const [signup, setSignup] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [role, setRole] = useState("student");
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState(null);
  const [navState, saveNav] = useStored("tg-nav");
  const [filter, setFilter] = useState({ q: "", role: "", school: "" });
  const commit = (change) =>
    setDb((old) => {
      const next = change(old);
      localStorage.setItem("tg-portal", JSON.stringify(next));
      return next;
    });

  useEffect(() => {
    (async () => {
      const found = read("tg-portal");
      if (found) return setDb(found);
      const password = await hash("demo1234");
      const users = DEMO.map(([role, name, email, subjects = []], i) => ({
        id: `u${i}`,
        role,
        name,
        email,
        subjects,
        className: "9",
        password,
        active: true,
      }));
      if (!read("tg-papers"))
        savePapers([
          samplePaper(1, "Computer Science", "u2", users[2].name),
          samplePaper(2, "Physics", "u3", users[3].name),
        ]);
      const next = {
        users,
        session: null,
        planStart: Date.now(),
        history: [
          {
            at: Date.now(),
            userId: "u2",
            name: users[2].name,
            action: "Sample: saved Computer Science test",
          },
        ],
      };
      localStorage.setItem("tg-portal", JSON.stringify(next));
      setDb(next);
    })();
  }, []);

  useEffect(() => {
    const all = db && !dbUser && read("tg-papers");
    if (!all) return;
    const now = Date.now();
    savePapers(
      all
        .map((p) => ({
          ...p,
          savedAt: p.savedAt || now,
          keep: p.keep ?? /term|annual|final|mid/i.test(p.config.title),
        }))
        .filter((p) => p.keep || now - p.savedAt < 7 * 864e5),
    );
  }, [view, !!db]);

  // Give older records a school and a plan date
  useEffect(() => {
    if (
      !db?.users.some(
        (u) =>
          (["teacher", "student"].includes(u.role) && !u.adminId) ||
          (u.role === "admin" && !u.planStart),
      )
    )
      return;
    commit((d) => {
      const first = d.users.find((u) => u.role === "admin");
      return {
        ...d,
        users: d.users.map((u) =>
          u.role === "admin"
            ? {
                ...u,
                planStart: u.planStart || d.planStart,
                school: u.school || "UniSoft School & Academy",
              }
            : ["teacher", "student"].includes(u.role)
              ? { ...u, adminId: u.adminId || first?.id }
              : u,
        ),
      };
    });
  }, [db]);

  if (!db) return <p className="tg-portal">Loading…</p>;
  const user =
    dbUser ||
    db.users.find((u) => u.id === db.session && isActive(db.users, u));
  const track = (action) => {
    if (dbUser && action.startsWith("Generated")) fetch("/api/suite/generated", { method: "POST" }).then(() => window.dispatchEvent(new Event("papers-changed")));
    log(action);
  };
  const log = (action) =>
    commit((d) => ({
      ...d,
      history: [
        { at: Date.now(), userId: user.id, name: user.name, action },
        ...d.history,
      ].slice(0, 200),
    }));
  const school =
    user &&
    db.users.find(
      (u) => u.id === (user.role === "admin" ? user.id : user.adminId),
    );
  const days = school ? daysLeft(school.planStart || db.planStart) : 365;
  const admins = db.users.filter((u) => u.role === "admin");

  async function submit(e, signup) {
    e.preventDefault();
    setError("");
    const f = Object.fromEntries(new FormData(e.target)),
      email = f.email.trim().toLowerCase(),
      password = await hash(f.password);
    if (signup) {
      if (db.users.some((u) => u.email === email))
        return setError("That email already has an account.");
      const creating = user?.role === "superadmin" || user?.role === "admin";
      const role =
        user?.role === "superadmin" || f.role === "teacher"
          ? f.role
          : "student";
      const adminId = ["teacher", "student"].includes(role)
        ? user?.role === "admin"
          ? user.id
          : f.adminId
        : undefined;
      if (["teacher", "student"].includes(role) && !adminId)
        return setError("Choose a school.");
      const added = {
        id: `u${Date.now()}`,
        role,
        name: f.name.trim(),
        email,
        password,
        className: f.className,
        subjects: role === "teacher" ? [f.subject] : [],
        active: creating && (user.role === "admin" || role === "admin"),
        needsAdmin:
          user?.role === "superadmin" && ["teacher", "student"].includes(role),
        adminId,
        ...(role === "admin"
          ? { school: f.school?.trim() || f.name.trim(), planStart: Date.now() }
          : {}),
      };
      commit((d) => ({ ...d, users: [...d.users, added] }));
      e.target.reset();
      setModal(null);
      return setError(
        creating
          ? added.active
            ? "User added."
            : "User added. Waiting for that school admin's approval."
          : "Account created. Your school admin must approve it before you can log in.",
      );
    }
    const match = db.users.find(
      (u) => u.email === email && u.password === password,
    );
    if (!match) return setError("Wrong email or password.");
    if (!match.active)
      return setError(
        match.disabled
          ? "This account has been disabled by the super admin."
          : "This account is waiting for approval.",
      );
    if (!isActive(db.users, match))
      return setError("Your school's account is disabled. Contact UniSoft.");
    commit((d) => ({ ...d, session: match.id }));
    setView("dashboard");
  }

  async function saveEdit(e, target) {
    e.preventDefault();
    setError("");
    const f = Object.fromEntries(new FormData(e.target)),
      email = f.email.trim().toLowerCase();
    if (db.users.some((u) => u.email === email && u.id !== target.id))
      return setError("That email already has an account.");
    const password = f.password ? await hash(f.password) : target.password;
    const adminId = f.adminId || target.adminId,
      moved = adminId !== target.adminId;
    commit((d) => ({
      ...d,
      users: d.users.map((u) =>
        u.id !== target.id
          ? u
          : {
              ...u,
              name: f.name.trim(),
              email,
              password,
              adminId,
              ...(f.school ? { school: f.school.trim() } : {}),
              ...(f.className ? { className: f.className } : {}),
              ...(f.subject ? { subjects: [f.subject] } : {}),
              ...(moved
                ? { active: false, disabled: false, needsAdmin: true }
                : {}),
            },
      ),
    }));
    setModal(null);
    setError(
      moved
        ? "Changes saved. The new school admin must approve this user."
        : "Changes saved.",
    );
  }
  function removeUser(u) {
    const members =
      u.role === "admin"
        ? db.users.filter((x) => x.adminId === u.id).length
        : 0;
    if (
      !window.confirm(
        members
          ? `Delete ${u.school} and its ${members} users? This cannot be undone.`
          : `Delete ${u.name}? This cannot be undone.`,
      )
    )
      return;
    commit((d) => ({
      ...d,
      users: d.users.filter(
        (x) => x.id !== u.id && (u.role !== "admin" || x.adminId !== u.id),
      ),
    }));
  }

  async function saveProfile(e) {
    e.preventDefault();
    setError("");
    const form = e.target,
      f = Object.fromEntries(new FormData(form)),
      name = f.name.trim(),
      email = f.email.trim().toLowerCase();
    if ((await hash(f.current)) !== user.password)
      return setError("Current password is wrong.");
    if (!name) return setError("Enter your name.");
    if (db.users.some((u) => u.email === email && u.id !== user.id))
      return setError("That email already has an account.");
    const password = f.password ? await hash(f.password) : user.password;
    commit((d) => ({
      ...d,
      users: d.users.map((u) =>
        u.id === user.id ? { ...u, name, email, password } : u,
      ),
    }));
    savePapers(
      (read("tg-papers") || []).map((p) =>
        p.ownerId === user.id ? { ...p, ownerName: name } : p,
      ),
    );
    form.elements.current.value = "";
    form.elements.password.value = "";
    setError("Profile saved.");
  }

  const userForm = (roles, label) => {
    const current = roles.includes(role) ? role : roles[0];
    return (
      <form className="tg-auth-form" onSubmit={(e) => submit(e, true)}>
        <input name="name" placeholder="Full name" required />
        <input name="email" type="email" placeholder="Email" required />
        <input
          name="password"
          type="password"
          placeholder="Password (8+ characters)"
          minLength={8}
          required
        />
        <select
          hidden={roles.length === 1}
          name="role"
          aria-label="Role"
          value={current}
          onChange={(e) => setRole(e.target.value)}
        >
          {roles.map((r) => (
            <option key={r} value={r}>
              {ROLES[r]}
            </option>
          ))}
        </select>
        {current === "admin" && (
          <input name="school" placeholder="School name" required />
        )}
        {["teacher", "student"].includes(current) && user?.role !== "admin" && (
          <select name="adminId" aria-label="School">
            {admins
              .filter((a) => a.active)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.school}
                </option>
              ))}
          </select>
        )}
        {current === "teacher" && (
          <select name="subject" aria-label="Teacher subject">
            {SUBJECTS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        )}
        {current === "student" && (
          <select name="className" aria-label="Student class">
            {CLASSES.map((c) => (
              <option key={c} value={c}>
                Class {c}
              </option>
            ))}
          </select>
        )}
        <button>{label}</button>
      </form>
    );
  };

  const fillDemo = (email) => {
    const f = loginForm.current;
    f.elements.email.value = email;
    f.elements.password.value = "demo1234";
    setError("");
    f.querySelector("button[type=submit]").focus();
  };
  const alert = error && (
    <div
      className={`tg-alert ${/created|saved|added/i.test(error) ? "ok" : ""}`}
      role="alert"
    >
      <span aria-hidden="true">
        {/created|saved|added/i.test(error) ? "✓" : "!"}
      </span>
      <p>{error}</p>
    </div>
  );

  if (!user)
    return (
      <main className="tg-portal tg-auth">
        <LoginBrand />
        <section className="tg-auth-panel">
          <header className="tg-brand-title">
            <h2 aria-label="NEXUS">
              N<i>.</i>E<i>.</i>X<i>.</i>U<i>.</i>S
            </h2>
            <p>
              <b>N</b>etwork for <b>E</b>ducation, e<b>X</b>ams &amp; <b>U</b>
              nified <b>S</b>ervices
            </p>
          </header>
          <div className="tg-login-card">
            <div className="tg-tabs">
              {[
                ["Log in", false],
                ["Create account", true],
              ].map(([l, v]) => (
                <button
                  type="button"
                  key={l}
                  aria-pressed={signup === v}
                  onClick={() => {
                    setSignup(v);
                    setError("");
                  }}
                >
                  {l}
                </button>
              ))}
            </div>
            {alert}
            {signup ? (
              userForm(["student", "teacher"], "Sign up")
            ) : (
              <>
                <form
                  ref={loginForm}
                  className="tg-auth-form"
                  onSubmit={(e) => submit(e, false)}
                >
                  <input
                    name="email"
                    type="email"
                    placeholder="Email"
                    aria-label="Email"
                    required
                  />
                  <input
                    name="password"
                    type={showPass ? "text" : "password"}
                    placeholder="Password"
                    aria-label="Password"
                    required
                  />
                  <label className="tg-check">
                    <input
                      type="checkbox"
                      checked={showPass}
                      onChange={(e) => setShowPass(e.target.checked)}
                    />{" "}
                    Show password
                  </label>
                  <button type="submit">Log in</button>
                </form>
                <details>
                  <summary>Try a demo account</summary>
                  <div className="tg-demo">
                    {DEMO.map(([r, , email]) => (
                      <button
                        type="button"
                        key={email}
                        onClick={() => fillDemo(email)}
                      >
                        <strong>{ROLES[r]}</strong>
                        <span>{email}</span>
                      </button>
                    ))}
                  </div>
                </details>
              </>
            )}
            <ThemePicker />
          </div>
          <small className="tg-powered">
            Powered by <strong>UniSoft Pvt. Ltd.</strong>
          </small>
        </section>
      </main>
    );

  const isAdmin = user.role === "admin" || user.role === "superadmin";
  const isStudent = user.role === "student";
  const peers = dbUser
    ? papers.map((p) => p.ownerId)
    : db.users
        .filter(
          (u) =>
            user.role === "superadmin" ||
            u.id === user.id ||
            (school && u.adminId === school.id),
        )
        .map((u) => u.id);
  const mine = papers.filter(
    (p) =>
      user.role === "superadmin" ||
      (isStudent
        ? p.published &&
          p.config.className === user.className &&
          peers.includes(p.ownerId)
        : user.role === "admin"
          ? peers.includes(p.ownerId)
          : p.ownerId === user.id),
  );
  const people = db.users.filter((u) => peers.includes(u.id));
  const canManage = (u) =>
    u.id !== user.id &&
    (user.role === "superadmin" ||
      (user.role === "admin" && u.adminId === user.id));
  async function savePhoto(file) {
    if (!file) return;
    try {
      const img = await createImageBitmap(file),
        c = document.createElement("canvas"),
        s = Math.min(img.width, img.height);
      c.width = c.height = 160;
      c.getContext("2d").drawImage(
        img,
        (img.width - s) / 2,
        (img.height - s) / 2,
        s,
        s,
        0,
        0,
        160,
        160,
      );
      commit((d) => ({
        ...d,
        users: d.users.map((u) =>
          u.id === user.id
            ? { ...u, photo: c.toDataURL("image/jpeg", 0.8) }
            : u,
        ),
      }));
    } catch {
      setError("That picture could not be read.");
    }
  }
  async function saveLogo(file, id) {
    if (!file) return;
    try {
      const img = await createImageBitmap(file),
        c = document.createElement("canvas"),
        g = c.getContext("2d");
      c.width = c.height = 160;
      const k = 160 / Math.max(img.width, img.height),
        w = img.width * k,
        h = img.height * k;
      g.fillStyle = "#fff";
      g.fillRect(0, 0, 160, 160);
      g.drawImage(img, (160 - w) / 2, (160 - h) / 2, w, h);
      commit((d) => ({
        ...d,
        users: d.users.map((u) =>
          u.id === id ? { ...u, logo: c.toDataURL("image/jpeg", 0.85) } : u,
        ),
      }));
    } catch {
      setError("That logo could not be saved. Use a smaller PNG or JPG.");
    }
  }
  const history = db.history.filter((h) =>
    isAdmin ? peers.includes(h.userId) : h.userId === user.id,
  );
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = mine.filter((p) => {
    const text =
      `${p.config.title} ${p.config.subject} class ${p.config.className} ${p.ownerName} ${p.savedOn}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
  const open = (p, to) => {
    setPaper(p);
    setView(to);
  };
  const tabs = [
  "dashboard",
  "gallery",
  ...(isStudent ? [] : ["generator"]),
  ...(isAdmin && !dbUser ? ["users"] : []),
  "profile",
];
  const stats = [
    [mine.length, isStudent ? "Papers for you" : "Saved papers"],
    ...(isStudent
      ? []
      : [
          [
            dbUser ? dbUser.generated : history.filter((h) => h.action.startsWith("Generated")).length,
            "Generated papers",
          ],
        ]),
    [days, "Plan days left of 365"],
    ...(isAdmin ? [[dbUser ? dbUser.members : people.length, "Users"]] : []),
  ];

  const change = (p, patch) =>
    savePapers(papers.map((x) => (x.id === p.id ? { ...x, ...patch } : x)));
  const gallery = (list) =>
    list.length ? (
      <div className="pc-grid">
        {list.map((p) => (
          <PaperCard
            key={p.id}
            paper={p}
            isStudent={isStudent}
            confirming={confirmDelete === p.id}
            onView={() => open(p, "read")}
            onEdit={() => open(p, "generator")}
            onShare={() => change(p, { published: !p.published })}
            onKeep={() => change(p, { keep: !p.keep })}
            onDelete={() =>
              confirmDelete === p.id
                ? savePapers(papers.filter((x) => x.id !== p.id))
                : setConfirm(p.id)
            }
          />
        ))}
      </div>
    ) : (
      <p>
        No papers yet.
        {isStudent
          ? " Your teacher has not shared one."
          : " Generate and save one to see it here."}
      </p>
    );

  return (
    <div
      className={`tg-portal tg-app ${navState[0] === "min" ? "tg-min" : ""}`}
    >
      <nav className="tg-portal-nav">
        <b className="tg-logo">
          <img src="/logo.jpeg" alt="" />
          <span className="tg-nav-text">
            <header
              className="tg-brand-title nav-nexus"
              style={{ color: "#dbe4f5" }}
            >
              <h2 aria-label="NEXUS" style={{ color: "#dbe4f5" }}>
                N<i>.</i>E<i>.</i>X<i>.</i>U<i>.</i>S
              </h2>
              <p style={{ color: "#dbe4f5" }}>
                <b id="symbols">N</b>etwork for &nbsp;
                <b id="symbols">E</b>ducation, e<b id="symbols">X</b>ams &amp;
                &nbsp;
                <b id="symbols">U</b>nified, &nbsp;
                <b id="symbols">S</b>ervices
              </p>
            </header>
          </span>
        </b>
        <button
          type="button"
          className="tg-collapse"
          aria-label="Collapse or expand menu"
          onClick={() => saveNav([navState[0] === "min" ? "" : "min"])}
        >
          {navState[0] === "min" ? (
            <PanelLeftOpen size={18} />
          ) : (
            <PanelLeftClose size={18} />
          )}
          <span className="tg-nav-text">Collapse</span>
        </button>
        {tabs.map((t) => (
          <button
            key={t}
            aria-current={view === t}
            onClick={() => {
              if (t === "profile" && dbUser)
                return window.location.assign("/suite/profile");
              setError("");
              open(null, t);
            }}
            title={t}
          >
            {(() => {
              const Icon = NAV_ICONS[t];
              return <Icon size={18} />;
            })()}
            <span className="tg-nav-text">
              {t[0].toUpperCase() + t.slice(1)}
            </span>
          </button>
        ))}
        {!isStudent && (
          <a href="/suite/dashboard" title="NEXUS">
            <School size={18} />
            <span className="tg-nav-text">School Suit</span>
          </a>
        )}
        <span className="tg-me">
          <img
            className="tg-avatar-img"
            src={user.photo || "/logo.jpeg"}
            alt=""
          />
          <span className="tg-nav-text">
            {user.name} ({ROLES[user.role]})
          </span>
        </span>
        <ThemePicker />
        <button
          onClick={() => {
            if (dbUser) return window.location.assign("/api/auth/signout");
            commit((d) => ({ ...d, session: null }));
            setView("dashboard");
            setError("");
          }}
          title="Log out"
        >
          <LogOut size={18} />
          <span className="tg-nav-text">Log out</span>
        </button>
      </nav>
      <div className="tg-main">
        {days === 0 && <p role="alert">The one year plan has expired.</p>}
        {view === "dashboard" && (
          <>
            <h2>Welcome, {user.name}</h2>
            <div className="tg-stats">
              {stats.map(([n, l]) => (
                <div key={l}>
                  <strong>{n}</strong>
                  {l}
                </div>
              ))}
            </div>
            <progress max="365" value={days} aria-label="Plan days remaining" />

            <h3>Recent papers</h3>
            {gallery(mine.slice(0, 3))}
          </>
        )}
        {view === "gallery" && (
          <>
            <h2>Saved papers gallery</h2>
            <PaperGallery
              papers={mine}
              isStudent={isStudent}
              render={gallery}
            />
          </>
        )}
        {view === "users" &&
          isAdmin &&
          (() => {
            const q = filter.q.toLowerCase();
            const rows = people.filter(
              (u) =>
                `${u.name} ${u.email}`.toLowerCase().includes(q) &&
                (!filter.role || u.role === filter.role) &&
                (!filter.school ||
                  u.id === filter.school ||
                  u.adminId === filter.school),
            );
            const pick = (k) => (e) =>
              setFilter({ ...filter, [k]: e.target.value });
            const show = (m) => {
              setError("");
              setModal(m);
            };
            const t = modal?.edit;
            return (
              <>
                <div className="tg-head">
                  <h2>Users</h2>
                  {user.role === "superadmin" && (
                    <button
                      className="tg-primary"
                      onClick={() => show("school")}
                    >
                      + Add school
                    </button>
                  )}
                  <button className="tg-primary" onClick={() => show("user")}>
                    + Add user
                  </button>
                </div>
                {!modal && alert}
                {user.role === "superadmin" && (
                  <div className="tg-schools">
                    {admins.map((a) => {
                      const members = db.users.filter(
                          (u) => u.adminId === a.id,
                        ),
                        left = daysLeft(a.planStart || db.planStart);
                      return (
                        <article key={a.id}>
                          <header>
                            <label
                              className="tg-school-logo"
                              title="Change school logo"
                            >
                              {a.logo || a.photo ? (
                                <img
                                  src={a.logo || a.photo}
                                  alt={`${a.school} logo`}
                                />
                              ) : (
                                <span aria-hidden="true">
                                  {a.school.charAt(0)}
                                </span>
                              )}
                              <input
                                type="file"
                                accept="image/*"
                                aria-label={`Upload logo for ${a.school}`}
                                onChange={(e) =>
                                  saveLogo(e.target.files[0], a.id)
                                }
                              />
                            </label>
                            <div>
                              <h3>{a.school}</h3>
                              <small>{a.name}</small>
                            </div>
                          </header>
                          <dl>
                            {[
                              [
                                "Teachers",
                                members.filter((u) => u.role === "teacher")
                                  .length,
                              ],
                              [
                                "Students",
                                members.filter((u) => u.role === "student")
                                  .length,
                              ],
                              ["Days left", left],
                            ].map(([l, n]) => (
                              <div key={l}>
                                <dt>{l}</dt>
                                <dd>{n}</dd>
                              </div>
                            ))}
                          </dl>
                          <progress
                            max="365"
                            value={left}
                            aria-label="Plan days left"
                          />
                          <footer>
                            <button
                              onClick={() =>
                                setFilter({ ...filter, school: a.id })
                              }
                            >
                              View users
                            </button>
                            <button onClick={() => show({ edit: a })}>
                              Edit
                            </button>
                            <button
                              className="tg-school-delete"
                              onClick={() => removeUser(a)}
                            >
                              Delete
                            </button>
                          </footer>
                        </article>
                      );
                    })}
                  </div>
                )}
                <div className="tg-filters">
                  <input
                    type="search"
                    placeholder="Search by name or email"
                    aria-label="Search users"
                    value={filter.q}
                    onChange={pick("q")}
                  />
                  <select
                    aria-label="Role"
                    value={filter.role}
                    onChange={pick("role")}
                  >
                    <option value="">All roles</option>
                    {Object.entries(ROLES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                  {user.role === "superadmin" && (
                    <select
                      aria-label="School"
                      value={filter.school}
                      onChange={pick("school")}
                    >
                      <option value="">All schools</option>
                      {admins.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.school}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <ul className="tg-users">
                  {rows.map((u) => (
                    <li key={u.id}>
                      <Avatar u={u} />
                      <span className="tg-who">
                        <strong>{u.name}</strong>
                        <small>{u.email}</small>
                      </span>
                      <span className="tg-role" data-role={u.role}>
                        {ROLES[u.role]}
                      </span>
                      <span className="tg-subject">
                        {[
                          u.role === "admin"
                            ? u.school
                            : admins.find((a) => a.id === u.adminId)?.school,
                          u.subjects.join(", "),
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                      <span className={u.active ? "tg-status on" : "tg-status"}>
                        {u.active
                          ? "Active"
                          : u.disabled
                            ? "Disabled"
                            : "Pending"}
                      </span>
                      {canManage(u) && (
                        <span className="tg-card-actions">
                          {user.role === "superadmin" && u.role === "admin" && (
                            <button
                              onClick={() =>
                                commit((d) => ({
                                  ...d,
                                  users: d.users.map((x) =>
                                    x.id === u.id
                                      ? { ...x, planStart: Date.now() }
                                      : x,
                                  ),
                                }))
                              }
                            >
                              Renew
                            </button>
                          )}
                          {!u.active &&
                            !u.disabled &&
                            !(u.needsAdmin && user.role === "superadmin") && (
                              <button
                                className="tg-primary"
                                onClick={() =>
                                  commit((d) => ({
                                    ...d,
                                    users: d.users.map((x) =>
                                      x.id === u.id
                                        ? {
                                            ...x,
                                            active: true,
                                            needsAdmin: false,
                                          }
                                        : x,
                                    ),
                                  }))
                                }
                              >
                                Approve
                              </button>
                            )}
                          <button onClick={() => show({ edit: u })}>
                            Edit
                          </button>
                          {(u.active || u.disabled) && (
                            <button
                              onClick={() =>
                                commit((d) => ({
                                  ...d,
                                  users: d.users.map((x) =>
                                    x.id === u.id
                                      ? {
                                          ...x,
                                          active: !!x.disabled,
                                          disabled: !x.disabled,
                                        }
                                      : x,
                                  ),
                                }))
                              }
                            >
                              {u.disabled ? "Enable" : "Disable"}
                            </button>
                          )}
                          <button
                            className="tg-danger"
                            onClick={() => removeUser(u)}
                          >
                            Delete
                          </button>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
                {!rows.length && <p>No user matches your search.</p>}
                {modal && (
                  <Modal
                    title={
                      t
                        ? `Edit ${t.name}`
                        : modal === "school"
                          ? "Add school"
                          : "Add user"
                    }
                    onClose={() => setModal(null)}
                  >
                    {alert}
                    {!t ? (
                      userForm(
                        modal === "school" ? ["admin"] : ["teacher", "student"],
                        modal === "school" ? "Add school" : "Add user",
                      )
                    ) : (
                      <form
                        key={t.id}
                        className="tg-auth-form"
                        onSubmit={(e) => saveEdit(e, t)}
                      >
                        <input
                          name="name"
                          aria-label="Full name"
                          defaultValue={t.name}
                          required
                        />
                        <input
                          name="email"
                          type="email"
                          aria-label="Email"
                          defaultValue={t.email}
                          required
                        />
                        <input
                          name="password"
                          type="password"
                          minLength={8}
                          autoComplete="new-password"
                          placeholder="New password (optional)"
                        />
                        {t.role === "admin" && (
                          <input
                            name="school"
                            aria-label="School name"
                            defaultValue={t.school}
                            required
                          />
                        )}
                        {user.role === "superadmin" &&
                          ["teacher", "student"].includes(t.role) && (
                            <select
                              name="adminId"
                              aria-label="School"
                              defaultValue={t.adminId}
                            >
                              {admins.map((a) => (
                                <option key={a.id} value={a.id}>
                                  {a.school}
                                </option>
                              ))}
                            </select>
                          )}
                        {t.role === "teacher" && (
                          <select
                            name="subject"
                            aria-label="Subject"
                            defaultValue={t.subjects[0]}
                          >
                            {SUBJECTS.map((s) => (
                              <option key={s}>{s}</option>
                            ))}
                          </select>
                        )}
                        {t.role === "student" && (
                          <select
                            name="className"
                            aria-label="Class"
                            defaultValue={t.className}
                          >
                            {CLASSES.map((c) => (
                              <option key={c} value={c}>
                                Class {c}
                              </option>
                            ))}
                          </select>
                        )}
                        <button>Save changes</button>
                      </form>
                    )}
                  </Modal>
                )}
              </>
            );
          })()}
        {view === "profile" && (
          <>
            <h2>My profile</h2>
            <div className="tg-photo">
              <Avatar u={user} />
              <label>
                Profile picture
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => savePhoto(e.target.files[0])}
                />
              </label>
            </div>
            <form
              key={user.id}
              className="tg-auth-form tg-profile"
              onSubmit={saveProfile}
            >
              <label>
                Full name
                <input name="name" defaultValue={user.name} required />
              </label>
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  defaultValue={user.email}
                  required
                />
              </label>
              <label>
                New password (leave empty to keep)
                <input
                  name="password"
                  type="password"
                  minLength={8}
                  autoComplete="new-password"
                />
              </label>
              <label>
                Current password
                <input name="current" type="password" required />
              </label>
              <button>Save profile</button>
            </form>
            {alert}
          </>
        )}
        {view === "read" && paper && (
          <div className="tg-readonly">
            <button className="tg-print" onClick={() => window.print()}>
              Print / Save PDF
            </button>
            <PaperPreview
              readOnly
              config={paper.config}
              questions={paper.questions}
              topic={paper.config.topic || ""}
            />
          </div>
        )}
        {view === "generator" &&
          !isStudent &&
          (days > 0 ? (
            <Generator
              user={{ ...user, peers }}
              initialPaper={paper}
              onEvent={track}
            />
          ) : (
            <p>Renew the plan to generate papers.</p>
          ))}
      </div>
    </div>
  );
}
