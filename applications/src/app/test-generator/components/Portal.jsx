"use client";
import { useEffect, useRef, useState } from "react";
import { FileCheck2, Sparkles, Activity } from "lucide-react";
import { PaperPreview } from "./PaperPreview";
import { useStored, SubjectIcon, ThemePicker } from "./PaperTools";
import { CLASSES, SUBJECTS, SAMPLE_QUESTIONS } from "../question-patterns";

const ROLES = { superadmin: "Super admin", admin: "Admin", teacher: "Teacher", student: "Student" };
const hash = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const Avatar = ({ u }) => u.photo ? <img className="tg-avatar-img" src={u.photo} alt="" /> : <span className="tg-initial" aria-hidden="true">{u.name.charAt(0)}</span>;
// A teacher or student is active only while their school's admin is active too
const isActive = (users, u) => u.active && (!u.adminId || users.some((a) => a.id === u.adminId && a.active));
const daysLeft = (start) => Math.max(0, Math.ceil((start + 365 * 864e5 - Date.now()) / 864e5));
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const DEMO = [["superadmin","Super Admin","super@demo.pk"],["admin","School Admin","admin@demo.pk"],["teacher","Sir Ahmed (Computer)","computer@demo.pk",["Computer Science"]],["teacher","Miss Sana (Physics)","physics@demo.pk",["Physics"]],["student","Ali Raza","student@demo.pk"]];
const samplePaper = (id, subject, ownerId, ownerName) => ({ id, ownerId, ownerName, published: true, savedOn: new Date().toLocaleDateString(), questions: SAMPLE_QUESTIONS[subject],
  config: { title: "Sample Test", className: "9", subject, chapters: [], totalMarks: subject === "Physics" ? 11 : 25, duration: 45, choice: "with", shortAttempt: 6, longAttempt: 2, schoolName: "UniSoft School & Academy", tagline: "Learn Beyond Horizon", showStudentFields: true, date: "", instructions: "" } });

export function Portal({ Generator }) {
  const [db, setDb] = useState(null);
  const [papers, savePapers] = useStored("tg-papers");
  const [view, setView] = useState("dashboard");
  const [paper, setPaper] = useState(null);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirm] = useState(null);
  const loginForm = useRef(null);
  const [signup, setSignup] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [role, setRole] = useState("student");
  const [query, setQuery] = useState("");
  const commit = (change) => setDb((old) => { const next = change(old); localStorage.setItem("tg-portal", JSON.stringify(next)); return next; });

  useEffect(() => { (async () => {
    const found = read("tg-portal");
    if (found) return setDb(found);
    const password = await hash("demo1234");
    const users = DEMO.map(([role, name, email, subjects = []], i) => ({ id: `u${i}`, role, name, email, subjects, className: "9", password, active: true }));
    if (!read("tg-papers")) savePapers([samplePaper(1, "Computer Science", "u2", users[2].name), samplePaper(2, "Physics", "u3", users[3].name)]);
    const next = { users, session: null, planStart: Date.now(), history: [{ at: Date.now(), userId: "u2", name: users[2].name, action: "Sample: saved Computer Science test" }] };
    localStorage.setItem("tg-portal", JSON.stringify(next)); setDb(next);
  })(); }, []);

  useEffect(() => {
    const all = db && read("tg-papers");
    if (!all) return;
    const now = Date.now();
    savePapers(all.map((p) => ({ ...p, savedAt: p.savedAt || now, keep: p.keep ?? /term|annual|final|mid/i.test(p.config.title) })).filter((p) => p.keep || now - p.savedAt < 7 * 864e5));
  }, [view, !!db]);

  // Give older records a school and a plan date
  useEffect(() => {
    if (!db?.users.some((u) => (["teacher", "student"].includes(u.role) && !u.adminId) || (u.role === "admin" && !u.planStart))) return;
    commit((d) => {
      const first = d.users.find((u) => u.role === "admin");
      return { ...d, users: d.users.map((u) => u.role === "admin" ? { ...u, planStart: u.planStart || d.planStart, school: u.school || "UniSoft School & Academy" } : ["teacher", "student"].includes(u.role) ? { ...u, adminId: u.adminId || first?.id } : u) };
    });
  }, [db]);

  if (!db) return <p className="tg-portal">Loading…</p>;
  const user = db.users.find((u) => u.id === db.session && isActive(db.users, u));
  const log = (action) => commit((d) => ({ ...d, history: [{ at: Date.now(), userId: user.id, name: user.name, action }, ...d.history].slice(0, 200) }));
  const school = user && db.users.find((u) => u.id === (user.role === "admin" ? user.id : user.adminId));
  const days = school ? daysLeft(school.planStart || db.planStart) : 365;
  const admins = db.users.filter((u) => u.role === "admin");

  async function submit(e, signup) {
    e.preventDefault(); setError("");
    const f = Object.fromEntries(new FormData(e.target)), email = f.email.trim().toLowerCase(), password = await hash(f.password);
    if (signup) {
      if (db.users.some((u) => u.email === email)) return setError("That email already has an account.");
      const creating = user?.role === "superadmin" || user?.role === "admin";
      const role = user?.role === "superadmin" || f.role === "teacher" ? f.role : "student";
      const adminId = ["teacher", "student"].includes(role) ? (user?.role === "admin" ? user.id : f.adminId) : undefined;
      if (["teacher", "student"].includes(role) && !adminId) return setError("Choose a school.");
      const added = { id: `u${Date.now()}`, role, name: f.name.trim(), email, password, className: f.className, subjects: role === "teacher" ? [f.subject] : [], active: creating, adminId, ...(role === "admin" ? { school: f.school?.trim() || f.name.trim(), planStart: Date.now() } : {}) };
      commit((d) => ({ ...d, users: [...d.users, added] }));
      e.target.reset();
      return setError(creating ? "User added." : "Account created. Your school admin must approve it before you can log in.");
    }
    const match = db.users.find((u) => u.email === email && u.password === password);
    if (!match) return setError("Wrong email or password.");
    if (!match.active) return setError(match.disabled ? "This account has been disabled by the super admin." : "This account is waiting for approval.");
    if (!isActive(db.users, match)) return setError("Your school's account is disabled. Contact UniSoft.");
    commit((d) => ({ ...d, session: match.id })); setView("dashboard");
  }

  async function saveProfile(e) {
    e.preventDefault(); setError("");
    const form = e.target, f = Object.fromEntries(new FormData(form)), name = f.name.trim(), email = f.email.trim().toLowerCase();
    if ((await hash(f.current)) !== user.password) return setError("Current password is wrong.");
    if (!name) return setError("Enter your name.");
    if (db.users.some((u) => u.email === email && u.id !== user.id)) return setError("That email already has an account.");
    const password = f.password ? await hash(f.password) : user.password;
    commit((d) => ({ ...d, users: d.users.map((u) => u.id === user.id ? { ...u, name, email, password } : u) }));
    savePapers((read("tg-papers") || []).map((p) => p.ownerId === user.id ? { ...p, ownerName: name } : p));
    form.elements.current.value = ""; form.elements.password.value = "";
    setError("Profile saved.");
  }

  const userForm = (roles, label) => { const current = roles.includes(role) ? role : roles[0]; return <form className="tg-auth-form" onSubmit={(e) => submit(e, true)}>
    <input name="name" placeholder="Full name" required /><input name="email" type="email" placeholder="Email" required />
    <input name="password" type="password" placeholder="Password (8+ characters)" minLength={8} required />
    <select name="role" aria-label="Role" value={current} onChange={(e) => setRole(e.target.value)}>{roles.map((r) => <option key={r} value={r}>{ROLES[r]}</option>)}</select>
    {current === "admin" && <input name="school" placeholder="School name" required />}
    {["teacher", "student"].includes(current) && user?.role !== "admin" && <select name="adminId" aria-label="School">{admins.filter((a) => a.active).map((a) => <option key={a.id} value={a.id}>{a.school}</option>)}</select>}
    {current === "teacher" && <select name="subject" aria-label="Teacher subject">{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select>}
    {current === "student" && <select name="className" aria-label="Student class">{CLASSES.map((c) => <option key={c} value={c}>Class {c}</option>)}</select>}
    <button>{label}</button></form>; };

  const fillDemo = (email) => {
    const f = loginForm.current;
    f.elements.email.value = email; f.elements.password.value = "demo1234"; setError("");
    f.querySelector("button[type=submit]").focus();
  };
  const alert = error && <div className={`tg-alert ${/created|saved|added/i.test(error) ? "ok" : ""}`} role="alert"><span aria-hidden="true">{/created|saved|added/i.test(error) ? "✓" : "!"}</span><p>{error}</p></div>;

  if (!user) return <main className="tg-portal tg-auth">
    <section className="tg-auth-brand"><img src="/logo.jpeg" alt="UniSoft logo" /><h1>UniSoft Exam Elevator</h1><p>Build, share and print professional exam papers for your school.</p></section>
    <section className="tg-auth-panel"><div className="tg-login-card">
      <div className="tg-tabs">{[["Log in", false], ["Create account", true]].map(([l, v]) => <button type="button" key={l} aria-pressed={signup === v} onClick={() => { setSignup(v); setError(""); }}>{l}</button>)}</div>
      {alert}
      {signup ? userForm(["student", "teacher"], "Sign up") : <>
        <form ref={loginForm} className="tg-auth-form" onSubmit={(e) => submit(e, false)}><input name="email" type="email" placeholder="Email" aria-label="Email" required /><input name="password" type={showPass ? "text" : "password"} placeholder="Password" aria-label="Password" required /><label className="tg-check"><input type="checkbox" checked={showPass} onChange={(e) => setShowPass(e.target.checked)} /> Show password</label><button type="submit">Log in</button></form>
        <details><summary>Try a demo account</summary><div className="tg-demo">{DEMO.map(([r, , email]) => <button type="button" key={email} onClick={() => fillDemo(email)}><strong>{ROLES[r]}</strong><span>{email}</span></button>)}</div></details></>}
      <ThemePicker />
    </div></section></main>;

  const isAdmin = user.role === "admin" || user.role === "superadmin";
  const isStudent = user.role === "student";
  const peers = db.users.filter((u) => user.role === "superadmin" || u.id === user.id || (school && u.adminId === school.id)).map((u) => u.id);
  const mine = papers.filter((p) => user.role === "superadmin" || (isStudent ? p.published && p.config.className === user.className && peers.includes(p.ownerId) : user.role === "admin" ? peers.includes(p.ownerId) : p.ownerId === user.id));
  const people = db.users.filter((u) => peers.includes(u.id));
  const canManage = (u) => u.id !== user.id && (user.role === "superadmin" || (user.role === "admin" && u.adminId === user.id));
  async function savePhoto(file) {
    if (!file) return;
    try {
      const img = await createImageBitmap(file), c = document.createElement("canvas"), s = Math.min(img.width, img.height);
      c.width = c.height = 160;
      c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 160, 160);
      commit((d) => ({ ...d, users: d.users.map((u) => u.id === user.id ? { ...u, photo: c.toDataURL("image/jpeg", 0.8) } : u) }));
    } catch { setError("That picture could not be read."); }
  }
  const history = db.history.filter((h) => isAdmin ? peers.includes(h.userId) : h.userId === user.id);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = mine.filter((p) => { const text = `${p.config.title} ${p.config.subject} class ${p.config.className} ${p.ownerName} ${p.savedOn}`.toLowerCase(); return words.every((w) => text.includes(w)); });
  const open = (p, to) => { setPaper(p); setView(to); };
  const tabs = ["dashboard", "gallery", ...(isStudent ? [] : ["generator"]), ...(isAdmin ? ["users"] : []), "profile"];
  const stats = [[mine.length, isStudent ? "Papers for you" : "Saved papers"], ...(isStudent ? [] : [[history.filter((h) => h.action.startsWith("Generated")).length, "Generated papers"]]), [days, "Plan days left of 365"], ...(isAdmin ? [[people.length, "Users"]] : [])];

  const gallery = (list) => list.length ? <div className="tg-cards">{list.map((p) => <article key={p.id} data-subject={p.config.subject}>
    <div className="tg-sheet"><div><b>{p.config.schoolName}</b><SubjectIcon subject={p.config.subject} size={26} /><span>{p.config.subject}</span><i /><i /><i /></div></div>
    <div className="tg-card-body">
      <div className="tg-card-title"><strong>{p.config.title}{p.config.version ? ` (Set ${p.config.version})` : ""}</strong>{!isStudent && <em className={p.published ? "on" : ""}>{p.published ? "Shared" : "Private"}</em>}</div>
      <div className="tg-chips"><span>Class {p.config.className}</span><span>{p.config.totalMarks} marks</span><span>{p.config.duration} min</span></div>
      <small>{p.ownerName || "Unknown"}, {p.savedOn}. {p.keep ? "Term exam, kept." : `Auto-deletes in ${Math.max(1, Math.ceil(7 - (Date.now() - (p.savedAt || Date.now())) / 864e5))} days.`}</small>
      <div className="tg-card-actions"><button className="tg-primary" onClick={() => open(p, "read")}>View paper</button>
        {!isStudent && <><button onClick={() => open(p, "generator")}>Edit copy</button>
        <button onClick={() => savePapers(papers.map((x) => x.id === p.id ? { ...x, published: !x.published } : x))}>{p.published ? "Unshare" : "Share"}</button>
        <button onClick={() => savePapers(papers.map((x) => x.id === p.id ? { ...x, keep: !x.keep } : x))}>{p.keep ? "Remove keep" : "Keep (term exam)"}</button>
        <button className="tg-danger" onClick={() => confirmDelete === p.id ? savePapers(papers.filter((x) => x.id !== p.id)) : setConfirm(p.id)}>{confirmDelete === p.id ? "Confirm delete" : "Delete"}</button></>}</div>
    </div>
  </article>)}</div> : <p>No papers yet.{isStudent ? " Your teacher has not shared one." : " Generate and save one to see it here."}</p>;

  return <div className="tg-portal">
    <nav className="tg-portal-nav"><b className="tg-logo"><img src="/logo.jpeg" alt="" />Exam Elevator</b>{tabs.map((t) => <button key={t} aria-current={view === t} onClick={() => { setError(""); open(null, t); }}>{t[0].toUpperCase() + t.slice(1)}</button>)}
      <span className="tg-me"><Avatar u={user} />{user.name} ({ROLES[user.role]})</span><ThemePicker /><button onClick={() => { commit((d) => ({ ...d, session: null })); setView("dashboard"); setError(""); }}>Log out</button></nav>
    {days === 0 && <p role="alert">The one year plan has expired.</p>}
    {view === "dashboard" && <><h2>Welcome, {user.name}</h2>
      <div className="tg-stats">{stats.map(([n, l]) => <div key={l}><strong>{n}</strong>{l}</div>)}</div>
      <progress max="365" value={days} aria-label="Plan days remaining" />
      
      <h3>Recent papers</h3>{gallery(mine.slice(0, 3))}
</>}
    {view === "gallery" && <><h2>Saved papers gallery</h2>
      <input className="tg-search" type="search" aria-label="Search papers" placeholder="Search by title, subject, class, teacher or date" value={query} onChange={(e) => setQuery(e.target.value)} />
      <p className="tg-sub">{found.length} of {mine.length} papers</p>
      {!mine.length || found.length ? gallery(found) : <p>No paper matches your search.</p>}</>}
    {view === "users" && isAdmin && <><h2>Users</h2>
      {user.role === "superadmin" && <details><summary>+ Add a school (Admin account)</summary>{userForm(["admin"], "Add school")}</details>}
      <details><summary>+ Add a teacher or student</summary>{userForm(["teacher", "student"], "Add user")}</details>{alert}
      <ul className="tg-users">{people.map((u) => <li key={u.id}>
        <Avatar u={u} />
        <span className="tg-who"><strong>{u.name}</strong><small>{u.email}</small></span>
        <span className="tg-role" data-role={u.role}>{ROLES[u.role]}</span>
        <span className="tg-subject">{u.role === "admin" ? `${u.school}, ${daysLeft(u.planStart || db.planStart)} days left` : [u.subjects.join(", "), user.role === "superadmin" ? admins.find((a) => a.id === u.adminId)?.school : ""].filter(Boolean).join(", ")}</span>
        <span className={u.active ? "tg-status on" : "tg-status"}>{u.active ? "Active" : u.disabled ? "Disabled" : "Pending"}</span>
        {canManage(u) && <span className="tg-card-actions">
          {user.role === "superadmin" && u.role === "admin" && <button onClick={() => commit((d) => ({ ...d, users: d.users.map((x) => x.id === u.id ? { ...x, planStart: Date.now() } : x) }))}>Renew plan</button>}
          {!u.active && !u.disabled && <button className="tg-primary" onClick={() => commit((d) => ({ ...d, users: d.users.map((x) => x.id === u.id ? { ...x, active: true } : x) }))}>Approve</button>}
          {(u.active || u.disabled) && <button onClick={() => commit((d) => ({ ...d, users: d.users.map((x) => x.id === u.id ? { ...x, active: !!x.disabled, disabled: !x.disabled } : x) }))}>{u.disabled ? "Enable" : "Disable"}</button>}
          <button className="tg-danger" onClick={() => window.confirm(`Remove ${u.name}? This cannot be undone.`) && commit((d) => ({ ...d, users: d.users.filter((x) => x.id !== u.id) }))}>Remove</button></span>}</li>)}</ul></>}
    {view === "profile" && <><h2>My profile</h2><div className="tg-photo"><Avatar u={user} /><label>Profile picture<input type="file" accept="image/*" onChange={(e) => savePhoto(e.target.files[0])} /></label></div><form key={user.id} className="tg-auth-form tg-profile" onSubmit={saveProfile}>
      <label>Full name<input name="name" defaultValue={user.name} required /></label>
      <label>Email<input name="email" type="email" defaultValue={user.email} required /></label>
      <label>New password (leave empty to keep)<input name="password" type="password" minLength={8} autoComplete="new-password" /></label>
      <label>Current password<input name="current" type="password" required /></label>
      <button>Save profile</button></form>{alert}</>}
    {view === "read" && paper && <div className="tg-readonly"><button className="tg-print" onClick={() => window.print()}>Print / Save PDF</button><PaperPreview readOnly config={paper.config} questions={paper.questions} topic={paper.config.topic || ""} /></div>}
    {view === "generator" && !isStudent && (days > 0 ? <Generator user={{ ...user, peers }} initialPaper={paper} onEvent={log} /> : <p>Renew the plan to generate papers.</p>)}
  </div>;
}