"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { buildPdf, SITE } from "./esheetPdf";
import "./esheets.css";
import "./premium.css";

const STORAGE_KEY = "unisoft-esheet-studio-v5";
const SAVED_KEY = "unisoft-esheet-presets-v5";
const COLORS = ["#3157e8", "#6b4ce6", "#0b8275", "#b45335", "#17243d", "#b18a35", "#c13e65"];
const SUBJECTS = {
  Science: ["English", "Urdu", "Mathematics", "Physics", "Chemistry", "Biology", "Islamiat", "Pakistan Studies"],
  Arts: ["English", "Urdu", "General Mathematics", "Education", "Civics", "Islamic Studies", "Pakistan Studies"],
  ICS: ["English", "Urdu", "Mathematics", "Physics", "Computer Science", "Islamiat", "Pakistan Studies"],
  "I.Com": ["English", "Urdu", "Principles of Accounting", "Principles of Economics", "Principles of Commerce", "Business Mathematics"],
};
const FORMATS = {
  "26": { mcq: 24, shortPages: 9, shortOpts: 8, longSets: 3, longPer: 4, longOpts: 3, rough: 1, duplex: true },
  "34": { mcq: 24, shortPages: 11, shortOpts: 9, longSets: 8, longPer: 2, longOpts: 5, rough: 3, duplex: true },
};
const MARKS_TEMPLATES = [
  { marks: 25, mcq: 5, short: 6, long: 2 },
  { marks: 30, mcq: 6, short: 6, long: 3 },
  { marks: 35, mcq: 5, short: 7, long: 4 },
  { marks: 40, mcq: 10, short: 5, long: 5 },
  { marks: 50, mcq: 10, short: 10, long: 5 },
  { marks: 60, mcq: 10, short: 9, long: 8 },
];
const THEME_PRESETS = [
  { name: "Royal Blue", accent: "#3157e8", heading: "#142a52", border: "#9aa9c7", paper: "#ffffff" },
  { name: "Emerald", accent: "#16866b", heading: "#123d36", border: "#9bbeb4", paper: "#ffffff" },
  { name: "Burgundy", accent: "#a43d58", heading: "#4c1e32", border: "#c8a3ad", paper: "#fffdfd" },
  { name: "Classic Black", accent: "#333b4a", heading: "#172033", border: "#aab0bb", paper: "#ffffff" },
];
const DEFAULTS = {
  mode: "student", format: "26", board: "BISE Lahore", session: "2026–2027", className: "10", group: "Science",
  school: "UniSoft School & Academy", teacher: "", phone: "", email: "", tagline: "Learn Beyond Horizon",
  studentName: "", fatherName: "", rollNumber: "", subject: "Physics", exam: "Annual Examination 2027", level: "Matric",
  paperCode: "512001", ...FORMATS["26"], practice: true, color: "#3157e8", logo: "", showWatermark: true,
  marksTemplate: -1, shortQuestions: 18, themeName: "Royal Blue", headingColor: "#142a52", borderColor: "#9aa9c7", paperColor: "#ffffff",
  watermarkMode: "both", watermarkText: "UNISOFT SCHOOL & ACADEMY", watermarkOpacity: 0.08,
  showStudentFields: true, bulkStudents: "", footerText: "Prepared with UniSoft E-Sheet Studio",
};
const SAMPLE_PRESETS = [
  { name: "Matric Science · 26 Sheets", format: "26", className: "10", level: "Matric", group: "Science", subject: "Physics", ...FORMATS["26"] },
  { name: "Matric Mathematics · 34 Sheets", format: "34", className: "10", level: "Matric", group: "Science", subject: "Mathematics", ...FORMATS["34"] },
  { name: "Intermediate ICS · 26 Sheets", format: "26", className: "12", level: "Intermediate", group: "ICS", subject: "Computer Science", ...FORMATS["26"] },
  { name: "Intermediate I.Com · 34 Sheets", format: "34", className: "12", level: "Intermediate", group: "I.Com", subject: "Principles of Accounting", ...FORMATS["34"] },
];
const countPages = (c) => 2 + (c.duplex ? 2 : 0) + +c.shortPages + +c.longSets * +c.longPer + +c.rough;
const safeName = (s) => (s || "E-Sheet").trim().replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "E-Sheet";
const digs = (s, n, d) => (String(s || "").replace(/\D/g, "") || d).padEnd(n, "0").slice(0, n).split("").map(Number);
function parseStudents(c) {
  if (c.mode !== "institute" || !c.bulkStudents.trim()) return [{ studentName: c.studentName, fatherName: c.fatherName, rollNumber: c.rollNumber }];
  return c.bulkStudents.split(/\r?\n/).map((x) => x.trim()).filter(Boolean).map((line, i) => {
    const [studentName = "", fatherName = "", rollNumber = ""] = line.split(",").map((x) => x.trim());
    return { studentName, fatherName, rollNumber: rollNumber || String(i + 1).padStart(4, "0") };
  });
}

function Icon({ name, size = 18 }) {
  const P = {
    student: <><path d="m2 9 10-5 10 5-10 5L2 9Z" /><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v6" /></>,
    building: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M9 21v-4h6v4M8 7h2m4 0h2M8 11h2m4 0h2" /></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6M8 13h8M8 17h8" /></>,
    download: <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />,
    printer: <><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><path d="M6 14h12v8H6z" /></>,
    sliders: <path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M2 14h4m4-6h4m4 8h4" />,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />, close: <path d="m18 6-12 12M6 6l12 12" />, check: <path d="m5 12 4 4L19 6" />,
    arrow: <path d="M5 12h14M12 5l7 7-7 7" />, spark: <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[name]}</svg>;
}
const Field = ({ label, hint, children }) => <label className="field"><span className="field-label">{label}</span>{children}{hint && <small>{hint}</small>}</label>;
const Toggle = ({ label, checked, onChange }) => <label className="toggle"><span>{label}</span><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /><i /></label>;
const NumberField = ({ label, value, onChange, min = 0, max = 60 }) => <Field label={label}><div className="number-control"><button type="button" aria-label={`Decrease ${label}`} onClick={() => onChange(Math.max(min, +value - 1))}>−</button><output key={value} className="pop">{value}</output><button type="button" aria-label={`Increase ${label}`} onClick={() => onChange(Math.min(max, +value + 1))}>+</button></div></Field>;
const Section = ({ id, title, subtitle, open, onToggle, children }) => (
  <section id={`section-${id}`} className={`settings-section ${open ? "is-open" : ""}`}>
    <button className="section-trigger" type="button" onClick={onToggle} aria-expanded={open}><span className="section-copy"><b>{title}</b><small>{subtitle}</small></span><span className="section-plus">{open ? "−" : "+"}</span></button>
    {open && <div className="section-content">{children}</div>}
  </section>
);

/* ───── live preview (mirrors the PDF) ───── */
const Bub = ({ cols, rows, fills, delay = 0 }) => (
  <div className="pv-bub" style={{ gridTemplateColumns: `repeat(${cols},1fr)` }}>
    {Array.from({ length: cols * rows }, (_, i) => { const c = i % cols, r = (i / cols) | 0, on = fills[c] === r; return <i key={i} className={on ? "on" : ""} style={on ? { "--d": `${delay + c * 120}ms` } : undefined} />; })}
  </div>
);
function PvTop({ c, total }) {
  return <><div className="pv-bar" /><div className="pv-top">{c.logo ? <img src={c.logo} alt="" /> : <span className="pv-globe" />}<div><b>{c.school.toUpperCase()}</b><small>{[c.teacher, c.phone && `Ph: ${c.phone}`, `${c.subject} - ${c.exam}`].filter(Boolean).join(" | ")}</small></div><em>Page 1 of {total}</em></div><div className="pv-hr" /></>;
}
function Preview({ c, tab, total }) {
  const roll = digs(c.rollNumber, 6, "482913"), pc = digs(c.paperCode, 4, "5120");
  const rom = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix"].slice(0, c.shortOpts);
  return (
    <div className="preview-paper pv" key={tab} style={{ "--accent": c.color, "--heading": c.headingColor || "#142a52", "--paper": c.paperColor || "#fff", "--sheet-border": c.borderColor || "#9aa9c7" }}>
      <div className="pv-scan" />
      {tab === "cover" ? (
        <div className="pv-cover">
          {c.showWatermark && <div className="pv-watermark" style={{ opacity: c.watermarkOpacity ?? 0.08 }}>
            {(c.watermarkMode === "logo" || c.watermarkMode === "both") && (c.logo ? <img src={c.logo} alt="" /> : <span className="pv-watermark-globe">U</span>)}
            {(c.watermarkMode === "text" || c.watermarkMode === "both") && <b>{c.watermarkText || c.school}</b>}
          </div>}
          <header>{c.logo ? <img src={c.logo} alt="" /> : <span className="pv-globe big" />}<h3>{c.school.toUpperCase()}</h3></header>
          <p className="pv-tg"><i /> {c.tagline} | {c.phone || "0300-0000000"}</p>
          <h4>PRACTICE E-SHEET</h4><p className="pv-sub">(E-Sheet Pattern • Matric &amp; Inter • All Punjab Boards)</p>
          <p className="pv-ex">PRACTICE SHEET FOR {c.exam.toUpperCase()}</p>
          <p className="pv-subj"><b>Subject:</b> <u>{c.subject}</u></p>
          <div className="pv-mid">
            <div className="pv-left">{["Date", "", "Matric · Inter", "Part 1 · Part 2", "Annual · Supply", "Morning · Evening", "Subject", ""].map((x, i) => <span key={i}>{x}</span>)}</div>
            <div className="pv-grids"><div><b>Roll No.</b><Bub cols={6} rows={10} fills={roll} delay={350} /></div><div><b>Paper Code</b><Bub cols={4} rows={10} fills={pc} delay={900} /></div></div>
            <div className="pv-ur">{[1, 2, 3, 4, 5, 6].map((i) => <s key={i} style={{ width: `${55 + ((i * 17) % 40)}%` }} />)}</div>
          </div>
          <div className="pv-inst"><b>INSTRUCTIONS</b><p>Use BLUE/BLACK ball pen or marker ONLY. Fill/Shade the circle completely.</p>{["Name:", "Father's Name:", "Roll Number (In words):", "Signature of Candidate:"].map((f, i) => <span key={f}>{f} <em>{[c.studentName, c.fatherName, c.rollNumber][i]}</em></span>)}</div>
          <aside>For Smart Syllabus &amp; Pairing Scheme, visit <b>{SITE}</b></aside>
          <footer><b>{c.school}</b><span>Sample Practice E-Sheet · For Students’ Practice Only</span><span>Page 1 of {total}</span></footer>
        </div>
      ) : (
        <div className="pv-page"><PvTop c={c} total={total} />
          <aside className="pv-site">{SITE}</aside>
          {tab === "mcq" && <>
            <div className="pv-row"><div className="pv-box wide"><b>INSTRUCTIONS</b><p>Use BLUE/BLACK ball pen or marker ONLY. Fill/Shade the circle completely.</p><div className="pv-ur small">{[1, 2, 3].map((i) => <s key={i} style={{ width: `${60 + i * 10}%` }} />)}</div></div><div className="pv-box"><b>Paper Code</b><Bub cols={4} rows={10} fills={pc} delay={300} /></div><div className="pv-box"><b>Board I.D.</b><Bub cols={6} rows={10} fills={[]} /></div></div>
            <h5>MCQs RESPONSE PART <small>(TO BE FILLED BY THE STUDENT)</small></h5>
            <div className="pv-mcq">{Array.from({ length: Math.min(c.mcq, 32) }, (_, i) => <div key={i}><b>{i + 1}.</b>{"ABCD".split("").map((l, j) => <i key={l} className={(i * 3 + 1) % 4 === j ? "on" : ""} style={{ "--d": `${i * 60 + 300}ms` }}>{l}</i>)}</div>)}</div>
            <h5>AWARD SHEET</h5><div className="pv-award">{["MCQs", "Q.2", "Q.3", "Q.4", "Q.5", "Q.6", "Q.7", "Q.8", "Q.9", "TOTAL"].map((x) => <span key={x}>{x}</span>)}</div></>}
          {tab === "short" && <>
            <h5 className="c">(Section I) - Short Questions</h5>
            {[2, 2].map((q, k) => (
              <div className="pv-q" key={k}>
                <p>
                  <b>Q. No. {q}</b>
                  <u />
                  {rom.map((r) => <i key={r}>{r}</i>)}
                </p>
                {Array.from({ length: 12 }, (_, i) => (
                  <s key={i} style={{ "--i": i }} />
                ))}
              </div>
            ))}
          </>}
          {tab === "long" && <><h5 className="c">(Section II) Long Questions</h5><div className="pv-q tall"><p><b>Q. No.</b><u />{(c.longOpts === 3 ? [5, 6, 7] : [5, 6, 7, 8, 9]).map((r) => <i key={r}>{r}</i>)}<small>(Page 1 of {c.longPer})</small></p>{Array.from({ length: 15 }, (_, i) => <s key={i} style={{ "--i": i }} />)}</div></>}
          <footer>THIS E-SHEET IS FOR STUDENTS’ PRACTICE ONLY · {SITE}</footer>
        </div>
      )}
    </div>
  );
}

export default function Page() {
  const [config, setConfig] = useState(DEFAULTS);
  const [saved, setSaved] = useState([]);
  const [templateName, setTemplateName] = useState("");
  const [activeSection, setActiveSection] = useState("identity");
  const [previewTab, setPreviewTab] = useState("cover");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [progress, setProgress] = useState(0);
  const [notice, setNotice] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const fileRef = useRef(null), bulkRef = useRef(null);
  const update = (p) => setConfig((o) => ({ ...o, ...p }));
  const totalPages = useMemo(() => countPages(config), [config]);
  const students = useMemo(() => parseStudents(config), [config]);
  const fullTotal = totalPages * students.length;

  useEffect(() => {
    try {
      const r = localStorage.getItem(STORAGE_KEY); if (r) setConfig({ ...DEFAULTS, ...JSON.parse(r) });
      const l = localStorage.getItem(SAVED_KEY); if (l) setSaved(JSON.parse(l));
    } catch { }
    setHydrated(true);
  }, []);
  useEffect(() => { if (hydrated) try { localStorage.setItem(STORAGE_KEY, JSON.stringify(config)); } catch { } }, [config, hydrated]);
  useEffect(() => { if (!notice) return; const x = setTimeout(() => setNotice(""), 3200); return () => clearTimeout(x); }, [notice]);
  useEffect(() => { // scroll reveal
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add("in"), io.unobserve(e.target))), { threshold: 0.12 });
    document.querySelectorAll("[data-rv]").forEach((el) => io.observe(el)); return () => io.disconnect();
  }, []);

  const chooseFormat = (f) => { update({ format: f, ...FORMATS[f] }); setNotice(`${f}-sheet layout loaded`); };
  const applySample = (s) => { setConfig((o) => ({ ...o, ...s, mode: "sample" })); setNotice(`${s.name} loaded`); document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" }); };
  const jump = (id) => { setActiveSection(id); requestAnimationFrame(() => document.getElementById(`section-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" })); };
  const glow = (e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`); e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`); };

  async function handleCsv(e) {
    const f = e.target.files?.[0]; if (!f) return;
    if (!f.name.toLowerCase().endsWith(".csv")) return setNotice("Please select a CSV file.");
    const rows = (await f.text()).split(/\r?\n/).map((r) => r.trim()).filter(Boolean).filter((r, i) => !(i === 0 && /student.?name/i.test(r)));
    update({ bulkStudents: rows.join("\n") }); setNotice(`${rows.length} student row${rows.length === 1 ? "" : "s"} imported`); e.target.value = "";
  }
  function handleLogo(e) {
    const f = e.target.files?.[0]; if (!f) return;
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return setNotice("Please upload a PNG, JPG or WebP logo.");
    if (f.size > 2 * 1024 * 1024) return setNotice("Logo must be smaller than 2 MB.");
    const r = new FileReader(); r.onload = () => update({ logo: r.result }); r.readAsDataURL(f);
  }
  const persist = (n) => { setSaved(n); try { localStorage.setItem(SAVED_KEY, JSON.stringify(n)); } catch { } };
  const saveTemplate = () => { const n = templateName.trim(); if (!n) return; persist([{ id: crypto.randomUUID(), name: n, config: { ...config, logo: "" } }, ...saved.filter((x) => x.name !== n)]); setTemplateName(""); setNotice("Template saved to this browser"); };

  async function generate(mode) {
    const win = mode === "download" ? null : window.open("", "_blank"); // opened inside the click so it isn't blocked
    try {
      setProgress(0.01);
      const pdf = await buildPdf(config, parseStudents(config), setProgress);
      if (mode === "download") pdf.save(`${safeName(config.school)}-${safeName(config.subject)}-${config.format}-E-Sheets.pdf`);
      else if (win) { win.location.href = pdf.output("bloburl"); if (mode === "print") win.addEventListener("load", () => win.print()); }
      setNotice(mode === "download" ? "Your PDF is ready" : "PDF opened in a new tab");
    } catch (err) { console.error(err); win?.close(); setNotice("PDF could not be generated. Please check your settings."); }
    finally { setTimeout(() => setProgress(0), 600); }
  }

  const steps = ["Mode", "Format", "Customize", "Export"];
  return <div className="es-app">
    <div className="announcement"><span className="announcement-dot" /> BISE Lahore practice formats · Academic session 2026–2027 <a href="https://unisoftpvt.com" target="_blank" rel="noreferrer">Explore UniSoft <Icon name="arrow" size={13} /></a></div>
    <nav className="site-nav">
      <a className="brand" href="#top" aria-label="UniSoft E-Sheet Studio"><span className="brand-mark">U</span><span><b>UniSoft</b><small>E-Sheet Studio</small></span></a>
      <button className="mobile-menu" onClick={() => setMobileMenu((v) => !v)} aria-label="Toggle navigation"><Icon name={mobileMenu ? "close" : "menu"} /></button>
      <div className={`nav-links ${mobileMenu ? "show" : ""}`}>
        {[["#studio", "E-Sheet Builder"], ["#samples", "Sample formats"], ["#features", "Features"], ["#help", "Help"]].map(([h, l]) => <a key={h} href={h} onClick={() => setMobileMenu(false)}>{l}</a>)}
        <a className="nav-cta" href="#studio" onClick={() => setMobileMenu(false)}>Create E-Sheet <Icon name="arrow" size={15} /></a>
      </div>
    </nav>

    <header id="top" className="hero-shell" onMouseMove={glow}>
      <div className="hero-spot" />
      <div className="hero-content"><div className="eyebrow"><span /> EDUCATION · PRINT · PRACTICE</div>
        <h1>Make every practice paper<br /><em>feel exam-ready.</em></h1>
        <p>Build OMR practice E-Sheets that look like the real board sheet — branded for your institute, with {SITE} on every page border.</p>
        <div className="hero-actions"><a className="primary-btn shine" href="#studio">Build your E-Sheet <Icon name="arrow" size={17} /></a><a className="text-link" href="#samples">Explore sample formats <span>↗</span></a></div>
        <div className="hero-proof"><span><Icon name="shield" size={16} /> Board-style layout</span><span><Icon name="file" size={16} /> A4 PDF · Urdu included</span><span><Icon name="spark" size={16} /> Live preview</span></div>
      </div>
      <div className="hero-art" aria-hidden="true"><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-glow" />
        <div className="floating-chip chip-top"><span className="mini-check"><Icon name="check" size={12} /></span> Print-ready PDF</div>
        <div className="paper-stack"><div className="paper-back" /><div className="paper-front"><div className="paper-brand"><span>U</span> UNISOFT <small>BISE LAHORE</small></div><div className="paper-rule" /><div className="paper-title">PRACTICE<br />E-SHEET</div><div className="paper-meta"><span>CLASS 10</span><span>2026—27</span></div><div className="paper-rows">{Array.from({ length: 6 }, (_, i) => <i key={i}><b>{i + 1}</b><span /><span /><span /></i>)}</div><div className="paper-footer">{SITE}</div></div></div>
        <div className="floating-chip chip-bottom"><span className="chip-spark"><Icon name="spark" size={13} /></span> 26 &amp; 34 sheet formats</div><div className="art-dot-grid" /></div>
    </header>

    <main>
      <section id="studio" className="studio-section">
        <div className="section-heading" data-rv><div><div className="eyebrow dark"><span /> YOUR WORKSPACE</div><h2>E-Sheet <em>customizer</em></h2><p>Choose who you’re creating for, pick a format, and watch the sheet update as you type.</p></div><div className="secure-note"><Icon name="shield" size={17} /><span><b>Private by default</b><small>Settings stay in this browser.</small></span></div></div>
        <ol className="stepper" data-rv>{steps.map((s, i) => <li key={s} className={i < 3 || progress ? "done" : ""}><i>{i + 1}</i>{s}</li>)}</ol>
        <div className="mode-switch" role="tablist" data-rv>
          {[{ id: "student", icon: "student", title: "Student E-Sheet", desc: "Create an individual copy" }, { id: "institute", icon: "building", title: "Institute E-Sheet", desc: "Batch sheets with student names" }, { id: "sample", icon: "file", title: "Sample BISE Lahore", desc: "Explore ready-made formats" }].map((m) => <button key={m.id} type="button" role="tab" aria-selected={config.mode === m.id} className={config.mode === m.id ? "active" : ""} onClick={() => update({ mode: m.id })}><span className="mode-icon"><Icon name={m.icon} size={19} /></span><span><b>{m.title}</b><small>{m.desc}</small></span><span className="mode-indicator"><Icon name="check" size={13} /></span></button>)}
        </div>
        <div className="format-row" data-rv><div><b>Select sheet format</b><small>26 = Science style · 34 = Mathematics style</small></div><div className="format-options">{["26", "34"].map((n) => <button type="button" key={n} className={config.format === n ? "selected" : ""} onClick={() => chooseFormat(n)}><span className="format-check"><Icon name="check" size={12} /></span><b>{n} Sheets</b><small>{n === "26" ? "Standard practice layout" : "Extended practice layout"}</small></button>)}</div></div>

        <section className="marks-template-panel" data-rv aria-label="Choose marks template">
          <div className="marks-template-heading"><div><span className="panel-kicker">NEW FEATURE</span><h3>Choose marks template</h3><p>Pick a paper total to automatically set the question structure.</p></div><span className="new-pill">NEW</span></div>
          <div className="marks-template-grid">
            {MARKS_TEMPLATES.map((t, i) => <button type="button" key={t.marks} className={config.marksTemplate === i ? "active" : ""} onClick={() => update({ marksTemplate: i, mcq: t.mcq, shortQuestions: t.short, shortPages: Math.ceil(t.short / 2), longSets: t.long, longPer: 1 })}>
              <strong>{t.marks}</strong><span>Marks</span><small>{t.mcq} MCQs · {t.short} Short · {t.long} Long</small>
            </button>)}
          </div>
        </section>

        <div className="builder-shortcuts" data-rv><div className="shortcut-heading"><span className="shortcut-kicker">QUICK NAVIGATION</span><b>Where would you like to go?</b></div>
          <div className="shortcut-list">{[["identity", "Exam details"], ["people", "Student & institute"], ["layout", "Sheet structure"], ["design", "Branding"]].map(([id, l], i) => <button type="button" key={id} className={activeSection === id ? "current" : ""} onClick={() => jump(id)}><span>0{i + 1}</span>{l}<b>↗</b></button>)}
            <button type="button" onClick={() => document.getElementById("saved-templates")?.scrollIntoView({ behavior: "smooth", block: "center" })}><span>05</span>Saved templates<b>↗</b></button>
            <button type="button" onClick={() => document.getElementById("live-preview")?.scrollIntoView({ behavior: "smooth", block: "center" })}><span>06</span>Live preview<b>↗</b></button></div></div>

        <div className="builder-grid">
          <aside className="control-panel" data-rv>
            <div className="panel-top"><div><span className="panel-kicker">CONFIGURATION</span><h3>Build your sheet</h3></div><span className="panel-icon"><Icon name="sliders" size={18} /></span></div>
            <div className="preset-strip"><span>Quick start</span>{SAMPLE_PRESETS.slice(0, 3).map((s) => <button type="button" key={s.name} onClick={() => applySample(s)}>{s.name.split(" · ")[0]}</button>)}</div>
            <Section id="identity" open={activeSection === "identity"} onToggle={() => setActiveSection(activeSection === "identity" ? "" : "identity")} title="Class & examination" subtitle="Board, class, session and subject">
              <div className="field-grid two-col">
                <Field label="Board"><select value={config.board} onChange={(e) => update({ board: e.target.value })}>{["BISE Lahore", "All Punjab Boards", "BISE Gujranwala", "BISE Faisalabad", "BISE Multan", "BISE Rawalpindi", "BISE Sargodha", "BISE Bahawalpur", "BISE DG Khan", "BISE Sahiwal"].map((b) => <option key={b}>{b}</option>)}</select></Field>
                <Field label="Class"><select value={config.className} onChange={(e) => update({ className: e.target.value, level: +e.target.value <= 10 ? "Matric" : "Intermediate" })}>{[9, 10, 11, 12].map((n) => <option key={n} value={n}>Class {n}</option>)}</select></Field>
                <Field label="Academic session"><select value={config.session} onChange={(e) => update({ session: e.target.value })}><option>2026–2027</option><option>2025–2026</option><option>2027–2028</option></select></Field>
                <Field label="Study group"><select value={config.group} onChange={(e) => update({ group: e.target.value, subject: SUBJECTS[e.target.value][0] })}>{Object.keys(SUBJECTS).map((g) => <option key={g}>{g}</option>)}</select></Field>
                <Field label="Subject"><select value={config.subject} onChange={(e) => update({ subject: e.target.value })}>{[...new Set([...SUBJECTS[config.group], "Computer Science", "General Science", "Statistics", "Economics"])].map((s) => <option key={s}>{s}</option>)}</select></Field>
                <Field label="Examination title"><input value={config.exam} onChange={(e) => update({ exam: e.target.value })} placeholder="Annual Examination 2027" /></Field>
                <Field label="Paper code" hint="6 digits"><input inputMode="numeric" value={config.paperCode} maxLength={6} onChange={(e) => update({ paperCode: e.target.value.replace(/\D/g, "") })} /></Field>
                <Field label="Exam level"><select value={config.level} onChange={(e) => update({ level: e.target.value })}><option>Matric</option><option>Intermediate</option></select></Field>
              </div>
            </Section>
            <Section id="people" open={activeSection === "people"} onToggle={() => setActiveSection(activeSection === "people" ? "" : "people")} title={config.mode === "institute" ? "Institute & student list" : "Student & institute"} subtitle="Personal details and institute identity">
              <div className="field-grid two-col"><Field label="Institute / school name"><input value={config.school} onChange={(e) => update({ school: e.target.value })} /></Field><Field label="Tagline"><input value={config.tagline} onChange={(e) => update({ tagline: e.target.value })} /></Field><Field label="Teacher / examiner"><input value={config.teacher} onChange={(e) => update({ teacher: e.target.value })} placeholder="Optional" /></Field><Field label="Contact number"><input value={config.phone} onChange={(e) => update({ phone: e.target.value })} placeholder="03XX XXXXXXX" /></Field></div>
              {config.mode === "institute" ? <>
                <Field label="Bulk student list" hint="One per line: Student Name, Father Name, Roll Number"><textarea rows={4} value={config.bulkStudents} onChange={(e) => update({ bulkStudents: e.target.value })} placeholder={"Ali Ahmed, Ahmed Raza, 1001\nSara Khan, Imran Khan, 1002"} /></Field>
                <div className="upload-control"><input ref={bulkRef} type="file" accept=".csv,text/csv" onChange={handleCsv} hidden /><button type="button" className="upload-button" onClick={() => bulkRef.current?.click()}><Icon name="file" size={16} /> Import student CSV</button><a className="text-link" href={`data:text/csv;charset=utf-8,${encodeURIComponent("Student Name,Father Name,Roll Number\nAli Ahmed,Ahmed Raza,1001")}`} download="unisoft-student-template.csv">CSV template</a></div>
                <div className="inline-info"><Icon name="building" size={16} /><span><b>{students.length} sheet set{students.length === 1 ? "" : "s"} queued</b><small>Each student gets a full {config.format}-sheet sequence.</small></span></div></>
                : <div className="field-grid two-col"><Field label="Student name"><input value={config.studentName} onChange={(e) => update({ studentName: e.target.value })} /></Field><Field label="Father's name"><input value={config.fatherName} onChange={(e) => update({ fatherName: e.target.value })} /></Field><Field label="Roll number"><input value={config.rollNumber} onChange={(e) => update({ rollNumber: e.target.value })} /></Field></div>}
              <Field label="Institute logo"><div className="upload-control"><input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleLogo} hidden /><button type="button" className="upload-button" onClick={() => fileRef.current?.click()}><Icon name="file" size={16} /> Upload logo</button>{config.logo && <button type="button" className="remove-logo" onClick={() => update({ logo: "" })}>Remove</button>}<small>PNG, JPG or WebP · max 2 MB</small></div></Field>
            </Section>
            <Section id="layout" open={activeSection === "layout"} onToggle={() => setActiveSection(activeSection === "layout" ? "" : "layout")} title="Page layout & structure" subtitle={`${totalPages} pages per student`}>
              <div className="field-grid two-col">
                <NumberField label="MCQ questions" value={config.mcq} min={4} max={32} onChange={(v) => update({ mcq: v })} />
                <NumberField label="Short-answer pages" value={config.shortPages} min={1} max={20} onChange={(v) => update({ shortPages: v })} />
                <Field label="Parts per short question"><div className="segmented">{[8, 9].map((v) => <button key={v} type="button" className={config.shortOpts === v ? "on" : ""} onClick={() => update({ shortOpts: v })}>{v} parts</button>)}</div></Field>
                <NumberField label="Long question sets" value={config.longSets} min={1} max={10} onChange={(v) => update({ longSets: v })} />
                <NumberField label="Pages per long set" value={config.longPer} min={1} max={6} onChange={(v) => update({ longPer: v })} />
                <Field label="Long question choices"><div className="segmented"><button type="button" className={config.longOpts === 3 ? "on" : ""} onClick={() => update({ longOpts: 3 })}>5 – 7</button><button type="button" className={config.longOpts === 5 ? "on" : ""} onClick={() => update({ longOpts: 5 })}>5 – 9 + A/B</button></div></Field>
                <NumberField label="Rough-work pages" value={config.rough} min={0} max={6} onChange={(v) => update({ rough: v })} />
              </div>
              <div className="toggle-list"><Toggle label="“NOT FOR USE” duplex back pages" checked={config.duplex} onChange={(v) => update({ duplex: v })} /><Toggle label="Practice-only footer" checked={config.practice} onChange={(v) => update({ practice: v })} /><Toggle label="Print student details on cover" checked={config.showStudentFields} onChange={(v) => update({ showStudentFields: v })} /></div>
            </Section>
            <Section id="design" open={activeSection === "design"} onToggle={() => setActiveSection(activeSection === "design" ? "" : "design")} title="Branding & appearance" subtitle="Accent colour, cover watermark, footer">
              <Field label="Theme presets"><div className="theme-presets">{THEME_PRESETS.map((t) => <button type="button" key={t.name} className={config.themeName === t.name ? "active" : ""} onClick={() => update({ themeName: t.name, color: t.accent, headingColor: t.heading, borderColor: t.border, paperColor: t.paper })}><i style={{ background: t.accent }} /><span>{t.name}</span></button>)}</div></Field>
              <div className="field-grid two-col">
                <Field label="Accent colour"><input type="color" value={config.color} onChange={(e) => update({ color: e.target.value, themeName: "Custom" })} /></Field>
                <Field label="Heading colour"><input type="color" value={config.headingColor || "#142a52"} onChange={(e) => update({ headingColor: e.target.value, themeName: "Custom" })} /></Field>
                <Field label="Border colour"><input type="color" value={config.borderColor || "#9aa9c7"} onChange={(e) => update({ borderColor: e.target.value, themeName: "Custom" })} /></Field>
                <Field label="Paper background"><input type="color" value={config.paperColor || "#ffffff"} onChange={(e) => update({ paperColor: e.target.value, themeName: "Custom" })} /></Field>
              </div>
              <div className="toggle-list"><Toggle label="Cover watermark" checked={config.showWatermark} onChange={(v) => update({ showWatermark: v })} /></div>
              <Field label="Watermark content"><div className="segmented">{[["logo", "Logo"], ["text", "Text"], ["both", "Logo + Text"]].map(([v, l]) => <button key={v} type="button" className={(config.watermarkMode || "both") === v ? "on" : ""} onClick={() => update({ watermarkMode: v })}>{l}</button>)}</div></Field>
              <Field label="Watermark text"><input value={config.watermarkText || ""} onChange={(e) => update({ watermarkText: e.target.value })} placeholder="Institute name or tagline" /></Field>
              <Field label={`Watermark opacity · ${Math.round((config.watermarkOpacity ?? 0.08) * 100)}%`}><input type="range" min="0.02" max="0.2" step="0.01" value={config.watermarkOpacity ?? 0.08} onChange={(e) => update({ watermarkOpacity: Number(e.target.value) })} /></Field>
              <Field label="Footer text" hint="Used when the practice-only footer is off"><input value={config.footerText} onChange={(e) => update({ footerText: e.target.value })} /></Field>
            </Section>
            <div className="saved-area" id="saved-templates"><div className="saved-heading"><span><b>Saved templates</b><small>Keep your preferred configurations</small></span><span className="saved-count">{saved.length}</span></div>
              <div className="save-template"><input value={templateName} onChange={(e) => setTemplateName(e.target.value)} placeholder="Name this template" /><button type="button" disabled={!templateName.trim()} onClick={saveTemplate}>Save</button></div>
              {saved.length ? saved.map((it) => <div className="saved-item" key={it.id}><button type="button" onClick={() => { setConfig({ ...DEFAULTS, ...it.config }); setNotice(`${it.name} loaded`); }}><b>{it.name}</b><small>{it.config.subject} · {countPages(it.config)} pages</small></button><button type="button" aria-label={`Delete ${it.name}`} onClick={() => persist(saved.filter((x) => x.id !== it.id))}>×</button></div>) : <p className="empty-saved">Your saved templates will appear here.</p>}
              <button className="reset-button" type="button" onClick={() => { setConfig(DEFAULTS); setNotice("Settings restored"); }}>Reset all settings</button></div>
          </aside>

          <section className="preview-column" id="live-preview" aria-label="E-Sheet preview" data-rv>
            <div className="preview-toolbar"><div><span className="live-indicator" /> LIVE PREVIEW <small>Mirrors the PDF</small></div><div className="preview-tabs">{[["cover", "Cover"], ["mcq", "MCQ"], ["short", "Short"], ["long", "Long"]].map(([id, l]) => <button key={id} type="button" className={previewTab === id ? "active" : ""} onClick={() => setPreviewTab(id)}>{l}</button>)}</div></div>
            <div className="preview-stage"><Preview c={config} tab={previewTab} total={totalPages} /></div>
            <div className="summary-card"><div className="summary-head"><div><span>YOUR CONFIGURATION</span><b>Ready to generate</b></div><span className="summary-ready"><Icon name="check" size={13} /> Ready</span></div>
              <div className="summary-stats"><div><small>Format</small><b>{config.format} Sheets</b></div><div><small>Pages / student</small><b key={totalPages} className="pop">{totalPages}</b></div><div><small>PDF pages</small><b key={fullTotal} className="pop">{fullTotal}</b></div></div>
              <div className="summary-details"><span>{config.board}</span><span>Class {config.className}</span><span>{config.group}</span><span>{config.session}</span><span>{config.subject}</span></div>
              <div className="export-actions"><button type="button" className="outline-action" disabled={!!progress} onClick={() => generate("preview")}><Icon name="file" size={17} /> Preview PDF</button><button type="button" className="outline-action" disabled={!!progress} onClick={() => generate("print")}><Icon name="printer" size={17} /> Print</button><button type="button" className="download-action shine" disabled={!!progress} onClick={() => generate("download")}><Icon name="download" size={17} />{progress ? `Building ${Math.round(progress * 100)}%` : "Download PDF"}</button></div>
              <p className="export-note">A4 PDF · {students.length} student record{students.length === 1 ? "" : "s"} · {SITE} printed on the page border</p></div>
          </section>
        </div>
      </section>

      <section id="samples" className="samples-section"><div className="section-heading centered" data-rv><div className="eyebrow dark"><span /> READY-MADE STARTING POINTS</div><h2>Start with a <em>sample format.</em></h2><p>Load a configuration and customise it for your class, subject or institute.</p></div>
        <div className="sample-grid">{SAMPLE_PRESETS.map((s, i) => <article className="sample-card" data-rv style={{ "--i": i }} key={s.name}><div className={`sample-art art-${i + 1}`}><div className="sample-mini-paper"><span>BISE LAHORE</span><b>{s.format} SHEETS</b><i /><i /><i /><i /><small>{s.level.toUpperCase()} · {s.group}</small></div><span className="sample-number">0{i + 1}</span></div><div className="sample-info"><div><span>{s.level} · {s.group}</span><h3>{s.name}</h3><p>{s.subject} practice layout with editable sheet structure.</p></div><button type="button" onClick={() => applySample(s)}>Use format <Icon name="arrow" size={15} /></button></div></article>)}</div></section>

      <section id="features" className="features-section"><div className="section-heading centered" data-rv><div className="eyebrow dark"><span /> BUILT FOR BETTER PREPARATION</div><h2>Everything you need.<br /><em>Nothing you don’t.</em></h2></div>
        <div className="feature-grid">{[["sliders", "Flexible customization", "Adjust page counts, question layouts, branding and paper details."], ["file", "Board-style pages", "Cover, MCQ + award sheet, short, long and rough pages with Urdu instructions."], ["building", "Student & institute modes", "One sheet, or a named batch from a CSV."], ["shield", "Your branding", `Logo, accent colour and ${SITE} on the border.`], ["download", "Print-ready PDF", "Duplex-aware pages with the odd/even shift built in."], ["spark", "Reusable templates", "Save a setup and reuse it any time."]].map(([ic, ti, d], i) => <article className="feature-card" data-rv style={{ "--i": i }} key={ti}><span><Icon name={ic} size={20} /></span><h3>{ti}</h3><p>{d}</p></article>)}</div></section>

      <section id="help" className="help-section" data-rv><div><div className="eyebrow"><span /> NEED A HAND?</div><h2>Make your next practice session <em>count.</em></h2><p>Choose a format, personalise the details and create a professional practice document in a few steps.</p><a href="#studio" className="primary-btn shine">Start building <Icon name="arrow" size={16} /></a></div>
        <div className="help-points">{[["Choose your mode", "Student, institute or sample format."], ["Customize the sheet", "Set your class, subject and design."], ["Preview and export", "Download your print-ready PDF."]].map(([a, b], i) => <div key={a}><b>0{i + 1}</b><span><strong>{a}</strong><small>{b}</small></span></div>)}</div></section>
    </main>

    <div className="quick-export-bar" role="region" aria-label="Quick PDF actions">
      <div className="quick-export-status"><span className="quick-status-dot" /><span><b>{config.format}-Sheet format</b><small>{students.length} student{students.length === 1 ? "" : "s"} · {fullTotal} PDF pages</small></span></div>
      <button type="button" className="quick-preview" disabled={!!progress} onClick={() => generate("preview")}><Icon name="file" size={17} /><span>Preview PDF</span></button>
      <button type="button" className="quick-print" disabled={!!progress} onClick={() => generate("print")}><Icon name="printer" size={17} /><span>Print</span></button>
      <button type="button" className="quick-download" disabled={!!progress} onClick={() => generate("download")}><Icon name="download" size={17} /><span>{progress ? `Generating ${Math.round(progress * 100)}%` : "Download PDF"}</span></button>
    </div>
    <footer className="site-footer"><a className="brand footer-brand" href="#top"><span className="brand-mark">U</span><span><b>UniSoft</b><small>E-Sheet Studio</small></span></a><p>Practical education tools, thoughtfully built by UniSoft.</p><div><a href="https://unisoftpvt.com" target="_blank" rel="noreferrer">unisoftpvt.com</a><span>© {new Date().getFullYear()} UniSoft. All rights reserved.</span></div></footer>

    {progress > 0 && <div className="gen-overlay" role="status" aria-live="polite"><div className="gen-card">
      <svg viewBox="0 0 80 80" className="gen-ring"><circle cx="40" cy="40" r="34" /><circle cx="40" cy="40" r="34" style={{ strokeDashoffset: 213.6 * (1 - progress) }} /></svg>
      <b>{Math.round(progress * 100)}%</b><p>Drawing page {Math.max(1, Math.ceil(progress * fullTotal))} of {fullTotal}</p><div className="gen-pages"><span /><span /><span /></div></div></div>}
    {notice && <div className="toast" role="status"><Icon name="check" size={16} />{notice}</div>}
  </div>;
}