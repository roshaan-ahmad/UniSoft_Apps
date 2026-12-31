"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { buildPdf, SITE } from "./esheetPdf";
import { LOGO_DATA_URI, FOOTER_TEXT } from "./brand";
import MarksTemplateLibrary from "./MarksTemplateLibrary";
import {
  QUESTION_PATTERNS,
  patternCounts,
  cloneTpl,
  normalizeTpl,
  tplBodyPages,
  tplMarks,
  splitParts,
  roman,
  alpha,
  partLabel,
  qTag,
} from "./question-patterns";
import TemplateCustomizer from "./TemplateCustomizer";
import { comboPlan, comboPages, comboFits, validateCombo } from "./combinations";
import "./esheets.css";
import "./premium.css";
import Image from "next/image";

const STORAGE_KEY = "unisoft-esheet-studio-v5";
const SAVED_KEY = "unisoft-esheet-presets-v5";
const COLORS = [
  "#3157e8",
  "#6b4ce6",
  "#0b8275",
  "#b45335",
  "#17243d",
  "#b18a35",
  "#c13e65",
];
const SCIENCE_SUBJECTS = ["Physics", "Chemistry", "Biology", "Computer Science", "Mathematics"];
const SUBJECTS = { Science: SCIENCE_SUBJECTS, ICS: SCIENCE_SUBJECTS };
const FORMATS = {
  26: {
    mcq: 24,
    shortPages: 9,
    shortOpts: 8,
    longSets: 3,
    longPer: 4,
    longOpts: 3,
    rough: 1,
    duplex: true,
  },
  34: {
    mcq: 24,
    shortPages: 11,
    shortOpts: 9,
    longSets: 8,
    longPer: 2,
    longOpts: 5,
    rough: 3,
    duplex: true,
  },
};
const DEFAULTS = {
  mode: "institute",
  format: "26",
  marksCategory: null,
  patternId: null,
  tpl: null,
  combo: null,
  comboCover: true,
  board: "BISE Lahore",
  session: "2026–2027",
  className: "10",
  group: "Science",
  school: "UniSoft School & Academy",
  teacher: "",
  phone: "",
  email: "",
  tagline: "Learn Beyond Horizon",
  studentName: "",
  fatherName: "",
  rollNumber: "",
  subject: "Physics",
  exam: "Annual Examination 2027",
  level: "Matric",
  paperCode: "512001",
  ...FORMATS["26"],
  practice: true,
  color: "#3157e8",
  logo: LOGO_DATA_URI,
  showWatermark: true,
  showStudentFields: true,
  bulkStudents: "",
};
const SAMPLE_PRESETS = [
  {
    name: "Matric Science · 26 Sheets",
    format: "26",
    className: "10",
    level: "Matric",
    group: "Science",
    subject: "Physics",
    ...FORMATS["26"],
  },
  {
    name: "Matric Mathematics · 34 Sheets",
    format: "34",
    className: "10",
    level: "Matric",
    group: "Science",
    subject: "Mathematics",
    ...FORMATS["34"],
  },
  {
    name: "Intermediate ICS · 26 Sheets",
    format: "26",
    className: "12",
    level: "Intermediate",
    group: "ICS",
    subject: "Computer Science",
    ...FORMATS["26"],
  },
  {
    name: "Intermediate Biology · 34 Sheets",
    format: "34",
    className: "12",
    level: "Intermediate",
    group: "Science",
    subject: "Biology",
    ...FORMATS["34"],
  },
];
const countPages = (c) =>
  c.combo ? comboPages(c.combo) + (c.comboCover ? 1 : 0) :
    2 +
    (c.duplex ? 2 : 0) +
    (c.tpl ? tplBodyPages(c.tpl) : +c.shortPages + +c.longSets * +c.longPer) +
    +c.rough;
// NOTE: when a template is active, c.rough is kept in sync with c.tpl.rough by applyPattern() and the TemplateCustomizer onChange above.
const safeName = (s) =>
  (s || "E-Sheet")
    .trim()
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "") || "E-Sheet";
const digs = (s, n, d) =>
  (String(s || "").replace(/\D/g, "") || d)
    .padEnd(n, "0")
    .slice(0, n)
    .split("")
    .map(Number);
function parseStudents(c) {
  if (c.mode !== "institute" || !c.bulkStudents.trim())
    return [
      {
        studentName: c.studentName,
        fatherName: c.fatherName,
        rollNumber: c.rollNumber,
      },
    ];
  return c.bulkStudents
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((line, i) => {
      const [studentName = "", fatherName = "", rollNumber = ""] = line
        .split(",")
        .map((x) => x.trim());
      return {
        studentName,
        fatherName,
        rollNumber: rollNumber || String(i + 1).padStart(4, "0"),
      };
    });
}

function Icon({ name, size: base = 18 }) {
  const size = Math.max(16, base + 2);
  const P = {
    student: (
      <>
        <path d="m2 9 10-5 10 5-10 5L2 9Z" />
        <path d="M6 11v5c3 2 9 2 12 0v-5M22 9v6" />
      </>
    ),
    building: (
      <>
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <path d="M9 21v-4h6v4M8 7h2m4 0h2M8 11h2m4 0h2" />
      </>
    ),
    file: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6M8 13h8M8 17h8" />
      </>
    ),
    download: (
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
    ),
    printer: (
      <>
        <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
        <path d="M6 14h12v8H6z" />
      </>
    ),
    sliders: (
      <path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M2 14h4m4-6h4m4 8h4" />
    ),
    shield: (
      <>
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    close: <path d="m18 6-12 12M6 6l12 12" />,
    check: <path d="m5 12 4 4L19 6" />,
    arrow: <path d="M5 12h14M12 5l7 7-7 7" />,
    spark: (
      <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {P[name]}
    </svg>
  );
}
const Field = ({ label, hint, children }) => (
  <label className="field">
    <span className="field-label">{label}</span>
    {children}
    {hint && <small>{hint}</small>}
  </label>
);
const Toggle = ({ label, checked, onChange }) => (
  <label className="toggle">
    <span>{label}</span>
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
    />
    <i />
  </label>
);
const NumberField = ({ label, value, onChange, min = 0, max = 60 }) => (
  <Field label={label}>
    <div className="number-control">
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        onClick={() => onChange(Math.max(min, +value - 1))}
      >
        −
      </button>
      <output key={value} className="pop">
        {value}
      </output>
      <button
        type="button"
        aria-label={`Increase ${label}`}
        onClick={() => onChange(Math.min(max, +value + 1))}
      >
        +
      </button>
    </div>
  </Field>
);
const Section = ({ id, title, subtitle, open, onToggle, children }) => (
  <section
    id={`section-${id}`}
    className={`settings-section ${open ? "is-open" : ""}`}
  >
    <button
      className="section-trigger"
      type="button"
      onClick={onToggle}
      aria-expanded={open}
    >
      <span className="section-copy">
        <b>{title}</b>
        <small>{subtitle}</small>
      </span>
      <span className="section-plus">{open ? "−" : "+"}</span>
    </button>
    {open && <div className="section-content">{children}</div>}
  </section>
);

/* ───── live preview (mirrors the PDF) ───── */
const Bub = ({ cols, rows, fills, delay = 0 }) => (
  <div
    className="pv-bub"
    style={{ gridTemplateColumns: `repeat(${cols},1fr)` }}
  >
    {Array.from({ length: cols * rows }, (_, i) => {
      const c = i % cols,
        r = (i / cols) | 0,
        on = fills[c] === r;
      return (
        <i
          key={i}
          className={on ? "on" : ""}
          style={on ? { "--d": `${delay + c * 120}ms` } : undefined}
        />
      );
    })}
  </div>
);
function PvTop({ c, total, page = 1 }) {
  return (
    <>
      <div className="pv-bar" />
      <div className="pv-top">
        {c.logo ? <img src={c.logo} alt="" /> : <span className="pv-globe" />}
        <div>
          <b>{c.school.toUpperCase()}</b>
          <small>
            {[
              c.teacher,
              c.phone && `Ph: ${c.phone}`,
              `${c.subject} - ${c.exam}`,
            ]
              .filter(Boolean)
              .join(" | ")}
          </small>
        </div>
        <em>Page {page} of {total}</em>
      </div>
      <div className="pv-hr" />
    </>
  );
}
// Renders one physical page of ONE template section (a short or a long question). Plain printed
// question number + part label only — never a bubble — matching the PDF renderer exactly.
function TplSecPv({ tpl, kind, si, page }) {
  const list = kind === "short" ? tpl.shorts : tpl.longs,
    q = list[si];
  const P = Math.max(1, +q.pages),
    num = String(q.label || "").replace(/\D/g, "");
  const gap = Math.max(5, +q.lineGap || 10),
    first = si === 0 && page === 0;
  const head = first && (
    <h5 className="c">
      {kind === "short"
        ? `(Section I) - ${q.title}`
        : `(Section II) ${q.title}`}
    </h5>
  );
  if (kind === "short") {
    const lines = Math.max(3, Math.min(14, Math.round((122.5 - 9.6) / gap)));
    return (
      <>
        {head}
        {[0, 1].map((k) => (
          <div className="pv-q" key={k}>
            <p>
              <b>Q. No. {num}</b>
              <u />
              {Array.from({ length: Math.max(1, +q.parts) }, (_, i) => (
                <i key={i}>{roman(i + 1)}</i>
              ))}
            </p>
            {Array.from({ length: lines }, (_, i) => (
              <s key={i} style={{ "--i": i }} />
            ))}
          </div>
        ))}
      </>
    );
  }
  const nums = list
    .map((s) => String(s.label || "").replace(/\D/g, ""))
    .filter(Boolean);
  const lines = Math.max(3, Math.min(20, Math.round(230 / gap)));
  return (
    <>
      {head}
      <div className="pv-q tall">
        {page === 0 ? (
          <p>
            <b>Q. No.</b>
            <u />
            {nums.map((n) => (
              <i key={n}>{n}</i>
            ))}
            <small>(Page 1 of {P})</small>
          </p>
        ) : (
          <p>
            <small>
              (Page {page + 1} of {P})
            </small>
          </p>
        )}
        {Array.from({ length: lines }, (_, i) => (
          <s key={i} style={{ "--i": i }} />
        ))}
      </div>
    </>
  );
}
// Tab id "sec-{short|long}-{sectionIndex}-{pageIndex}" addresses one physical page of one template section.
function parseSecTab(tab) {
  const m = /^sec-(short|long)-(\d+)-(\d+)$/.exec(tab);
  return m ? { kind: m[1], si: +m[2], page: +m[3] } : null;
}
function Preview({ c, tab, total }) {
  const roll = digs(c.rollNumber, 6, "482913"),
    pc = digs(c.paperCode, 4, "5120");
  const rom = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix"].slice(
    0,
    c.shortOpts,
  );
  const tpl = c.tpl ? normalizeTpl(c.tpl) : null,
    secTab = parseSecTab(tab);
  const ci = c.combo && tab.startsWith("cb-") ? +tab.slice(3) : null;
  const cp = ci === null ? null : comboPlan(c.combo)[ci];
  const heads = tpl
    ? [
      "MCQs",
      ...tpl.shorts.map((s) => qTag(s.label)),
      ...tpl.longs.map((s) => qTag(s.label)),
      "TOTAL",
    ]
    : ["MCQs", "Q.2", "Q.3", "Q.4", "Q.5", "Q.6", "Q.7", "Q.8", "Q.9", "TOTAL"];
  return (
    <div className="preview-paper pv" key={tab} style={{ "--accent": c.color }}>
      <div className="pv-scan" />
      {tab === "cover" ? (
        <div className="pv-cover">
          <span className="pv-watermark-logo">
            <img src={c.logo || LOGO_DATA_URI} alt="" />
          </span>
          {c.showWatermark && <span className="pv-ring" />}
          <header>
            {c.logo ? (
              <img src={c.logo} alt="" />
            ) : (
              <span className="pv-globe big" />
            )}
            <h3>{c.school.toUpperCase()}</h3>
          </header>
          <p className="pv-tg">
            <i /> {c.tagline} | {c.phone || "0300-0000000"}
          </p>
          <h4>PRACTICE E-SHEET</h4>
          <p className="pv-sub">
            (E-Sheet Pattern • Matric &amp; Inter • All Punjab Boards)
          </p>
          <p className="pv-ex">PRACTICE SHEET FOR {c.exam.toUpperCase()}</p>
          <p className="pv-subj">
            <b>Subject:</b> <u>{c.subject}</u>
          </p>
          <div className="pv-mid">
            <div className="pv-left">
              {[
                "Date",
                "",
                "Matric · Inter",
                "Part 1 · Part 2",
                "Annual · Supply",
                "Morning · Evening",
                "Subject",
                "",
              ].map((x, i) => (
                <span key={i}>{x}</span>
              ))}
            </div>
            <div className="pv-grids">
              <div>
                <b>Roll No.</b>
                <Bub cols={6} rows={10} fills={roll} delay={350} />
              </div>
              <div>
                <b>Paper Code</b>
                <Bub cols={4} rows={10} fills={pc} delay={900} />
              </div>
            </div>
            <div className="pv-ur">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <s key={i} style={{ width: `${55 + ((i * 17) % 40)}%` }} />
              ))}
            </div>
          </div>
          <div className="pv-inst">
            <b>INSTRUCTIONS</b>
            <p>
              Use BLUE/BLACK ball pen or marker ONLY. Fill/Shade the circle
              completely.
            </p>
            {[
              "Name:",
              "Father's Name:",
              "Roll Number (In words):",
              "Signature of Candidate:",
            ].map((f, i) => (
              <span key={f}>
                {f} <em>{[c.studentName, c.fatherName, c.rollNumber][i]}</em>
              </span>
            ))}
          </div>
          <aside>
            For Smart Syllabus &amp; Pairing Scheme, visit <b>{SITE}</b>
          </aside>
          <footer>
            <b>{FOOTER_TEXT}</b>
            <span>Page 1 of {total}</span>
          </footer>
        </div>
      ) : (
        <div className="pv-page">
          <span className="pv-watermark-logo">
            <img src={c.logo || LOGO_DATA_URI} alt="" />
          </span>
          <PvTop c={c} total={total} page={ci === null ? 1 : ci + 1 + (c.comboCover ? 1 : 0)} />
          <aside className="pv-site">{SITE}</aside>
          {tab === "mcq" && (
            <>
              <div className="pv-row">
                <div className="pv-box wide">
                  <b>INSTRUCTIONS</b>
                  <p>
                    Use BLUE/BLACK ball pen or marker ONLY. Fill/Shade the
                    circle completely.
                  </p>
                  <div className="pv-ur small">
                    {[1, 2, 3].map((i) => (
                      <s key={i} style={{ width: `${60 + i * 10}%` }} />
                    ))}
                  </div>
                </div>
                <div className="pv-box">
                  <b>Paper Code</b>
                  <Bub cols={4} rows={10} fills={pc} delay={300} />
                </div>
                <div className="pv-box">
                  <b>Board I.D.</b>
                  <Bub cols={6} rows={10} fills={[]} />
                </div>
              </div>
              <h5>
                MCQs RESPONSE PART <small>(TO BE FILLED BY THE STUDENT)</small>
              </h5>
              <div className="pv-mcq">
                {Array.from(
                  { length: Math.min(tpl ? tpl.mcq.count : c.mcq, 32) },
                  (_, i) => (
                    <div key={i}>
                      <b>{i + 1}.</b>
                      {"ABCD".split("").map((l, j) => (
                        <i
                          key={l}
                          className={(i * 3 + 1) % 4 === j ? "on" : ""}
                          style={{ "--d": `${i * 60 + 300}ms` }}
                        >
                          {l}
                        </i>
                      ))}
                    </div>
                  ),
                )}
              </div>
              <h5>AWARD SHEET</h5>
              <div
                className="pv-award"
                style={{ gridTemplateColumns: `repeat(${heads.length},1fr)` }}
              >
                {heads.map((x) => (
                  <span key={x}>{x}</span>
                ))}
              </div>
            </>
          )}
          {cp?.t === "cmcq" && (
            <>
              <h5 className="c">Q. No. {cp.q}: Multiple Choice Questions</h5>
              <div className="pv-mcq">
                {Array.from({ length: cp.count }, (_, i) => (
                  <div key={i}>
                    <b>{cp.from + i + 1}.</b>
                    {["A", "B", "C", "D"].map((l) => <i key={l}>{l}</i>)}
                  </div>
                ))}
              </div>
            </>
          )}
          {cp?.t === "cshort" && (
            <>
              <h5 className="c">Short Questions</h5>
              {Array.from({ length: cp.count }, (_, k) => (
                <div className="pv-q" key={k}>
                  <p><b>Q. No. {cp.q} ({roman(cp.from + k + 1)})</b></p>
                  {Array.from({ length: 8 }, (_, i) => <s key={i} style={{ "--i": i }} />)}
                </div>
              ))}
            </>
          )}
          {cp?.t === "clong" && (
            <>
              <h5 className="c">Long Question</h5>
              <div className="pv-q tall">
                <p><b>Q. No. {cp.q}</b> <small>(Page {cp.k} of 2)</small></p>
                {Array.from({ length: 18 }, (_, i) => <s key={i} style={{ "--i": i }} />)}
              </div>
            </>
          )}
          {secTab && tpl && (
            <TplSecPv
              tpl={tpl}
              kind={secTab.kind}
              si={secTab.si}
              page={secTab.page}
            />
          )}
          {tab === "short" && !tpl && (
            <>
              <h5 className="c">(Section I) - Short Questions</h5>
              {[2, 2].map((q, k) => (
                <div className="pv-q" key={k}>
                  <p>
                    <b>Q. No. {q}</b>
                    <u />
                    {rom.map((r) => (
                      <i key={r}>{r}</i>
                    ))}
                  </p>
                  {Array.from({ length: 6 }, (_, i) => (
                    <s key={i} style={{ "--i": i }} />
                  ))}
                </div>
              ))}
            </>
          )}
          {tab === "long" && !tpl && (
            <>
              <h5 className="c">(Section II) Long Questions</h5>
              <div className="pv-q tall">
                <p>
                  <b>Q. No.</b>
                  <u />
                  {(c.longOpts === 3 ? [5, 6, 7] : [5, 6, 7, 8, 9]).map((r) => (
                    <i key={r}>{r}</i>
                  ))}
                  <small>(Page 1 of {c.longPer})</small>
                </p>
                {Array.from({ length: 15 }, (_, i) => (
                  <s key={i} style={{ "--i": i }} />
                ))}
              </div>
            </>
          )}
          <footer>{FOOTER_TEXT}</footer>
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
  const fileRef = useRef(null),
    bulkRef = useRef(null);
  // A combination never carries over between Mathematics and the other subjects.
  const keepSetsApart = (n) =>
    n.combo && !comboFits(n.combo, n.subject)
      ? { ...n, combo: null, format: "26", ...FORMATS["26"] }
      : n;
  const update = (p) => setConfig((o) => keepSetsApart({ ...o, ...p }));
  const totalPages = useMemo(() => countPages(config), [config]);
  const students = useMemo(() => parseStudents(config), [config]);
  const fullTotal = totalPages * students.length;
  const previewTabs = config.combo ? [
    ...(config.comboCover ? [["cover", "Cover"]] : []),
    ...comboPlan(config.combo).map((it, i) => [`cb-${i}`, `${i + 1}. ${it.t === "cmcq" ? "MCQ" : it.t === "cshort" ? "Short" : "Long"}`]),
  ] : [
    ["cover", "Cover"],
    ["mcq", "MCQ"],
    ...(config.tpl
      ? [
        ...config.tpl.shorts.flatMap((s, si) =>
          Array.from({ length: Math.max(1, +s.pages) }, (_, i) => [
            `sec-short-${si}-${i}`,
            `${s.label} · p${i + 1}`,
          ]),
        ),
        ...config.tpl.longs.flatMap((s, si) =>
          Array.from({ length: Math.max(1, +s.pages) }, (_, i) => [
            `sec-long-${si}-${i}`,
            `${s.label} · p${i + 1}`,
          ]),
        ),
      ]
      : [
        ["short", "Short"],
        ["long", "Long"],
      ]),
  ];
  const activeTab = previewTabs.some(([id]) => id === previewTab)
    ? previewTab
    : previewTabs[0]?.[0] || "cover";

  const scienceOnly = (c) => ({
    ...c,
    subject: SCIENCE_SUBJECTS.includes(c.subject) ? c.subject : "Physics",
    group: SUBJECTS[c.group] ? c.group : "Science",
  });
  useEffect(() => {
    try {
      const r = localStorage.getItem(STORAGE_KEY);
      if (r) {
        const parsed = JSON.parse(r);
        setConfig(keepSetsApart(scienceOnly({
          ...DEFAULTS,
          ...parsed,
          tpl: parsed.tpl ? normalizeTpl(parsed.tpl) : null,
        })));
      }
      const l = localStorage.getItem(SAVED_KEY);
      if (l)
        setSaved(
          JSON.parse(l).map((it) => ({
            ...it,
            config: {
              ...it.config,
              tpl: it.config?.tpl ? normalizeTpl(it.config.tpl) : null,
            },
          })),
        );
    } catch { }
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (hydrated)
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
      } catch { }
  }, [config, hydrated]);
  useEffect(() => {
    if (!notice) return;
    const x = setTimeout(() => setNotice(""), 3200);
    return () => clearTimeout(x);
  }, [notice]);
  useEffect(() => {
    // scroll reveal
    const io = new IntersectionObserver(
      (es) =>
        es.forEach(
          (e) =>
            e.isIntersecting &&
            (e.target.classList.add("in"), io.unobserve(e.target)),
        ),
      { threshold: 0.12 },
    );
    document.querySelectorAll("[data-rv]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const chooseFormat = (f) => {
    update({
      combo: null,
      format: f,
      marksCategory: null,
      patternId: null,
      tpl: null,
      ...FORMATS[f],
    });
    setNotice(`${f}-sheet layout loaded`);
  };
  const applyPattern = (marksCategory, patternId) => {
    const pattern = QUESTION_PATTERNS[marksCategory].find(
      (p) => p.id === patternId,
    );
    const c = patternCounts(pattern),
      tpl = pattern.tpl ? cloneTpl(pattern.tpl) : null; // working copy: the saved default is never mutated
    update({
      combo: null,
      format: "custom",
      marksCategory,
      patternId,
      tpl,
      mcq: c.mcq || 4,
      shortPages: Math.max(1, c.shortPages),
      shortOpts: Math.max(
        4,
        Math.round(c.shortParts / Math.max(1, c.shortSets)),
      ),
      longSets: Math.max(1, c.longSets),
      longPer: Math.max(1, Math.round(c.longPages / Math.max(1, c.longSets))),
      longOpts: c.longParts >= 2 ? 5 : 3,
      rough: 1,
      ...(tpl
        ? {
          mcq: tpl.mcq.count,
          shortPages: tpl.shorts.reduce((s, q) => s + (+q.pages || 0), 0),
          rough: tpl.rough ?? 1,
        }
        : {}),
    });
    setNotice(`${marksCategory}-marks pattern loaded`);
  };
  const applySample = (s) => {
    setConfig((o) => ({
      ...o,
      combo: null,
      tpl: null,
      marksCategory: null,
      patternId: null,
      ...s,
      mode: "sample",
    }));
    setNotice(`${s.name} loaded`);
    document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" });
  };
  const setupClass = (p) =>
    update({ ...p, ...(p.className && { level: +p.className <= 10 ? "Matric" : "Intermediate" }) });
  const applyCombo = (combo) => {
    update({ combo, format: "custom", tpl: null, marksCategory: null, patternId: null });
    setNotice(`${combo.marks} marks, ${combo.no === "custom" ? "custom counts" : `No. ${combo.no}`} loaded`);
  };
  const clearCombo = () => update({ combo: null, format: "26", ...FORMATS["26"] });
  const jump = (id) => {
    setActiveSection(id);
    requestAnimationFrame(() =>
      document
        .getElementById(`section-${id}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
  };
  const glow = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  async function handleCsv(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".csv"))
      return setNotice("Please select a CSV file.");
    const rows = (await f.text())
      .split(/\r?\n/)
      .map((r) => r.trim())
      .filter(Boolean)
      .filter((r, i) => !(i === 0 && /student.?name/i.test(r)));
    update({ bulkStudents: rows.join("\n") });
    setNotice(
      `${rows.length} student row${rows.length === 1 ? "" : "s"} imported`,
    );
    e.target.value = "";
  }
  function handleLogo(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!/^image\/(png|jpeg|webp)$/.test(f.type))
      return setNotice("Please upload a PNG, JPG or WebP logo.");
    if (f.size > 2 * 1024 * 1024)
      return setNotice("Logo must be smaller than 2 MB.");
    const r = new FileReader();
    r.onload = () => update({ logo: r.result });
    r.readAsDataURL(f);
  }
  const persist = (n) => {
    setSaved(n);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(n));
    } catch { }
  };
  const saveTemplate = () => {
    const n = templateName.trim();
    if (!n) return;
    persist([
      { id: crypto.randomUUID(), name: n, config: { ...config, logo: "" } },
      ...saved.filter((x) => x.name !== n),
    ]);
    setTemplateName("");
    setNotice("Template saved to this browser");
  };

  async function generate(mode) {
    const problem = config.combo && validateCombo(config.combo, config.subject);
    if (problem) return setNotice(problem);
    const win = mode === "download" ? null : window.open("", "_blank"); // opened inside the click so it isn't blocked
    try {
      setProgress(0.01);
      const pdf = await buildPdf(config, parseStudents(config), setProgress);
      if (mode === "download")
        pdf.save(
          `${safeName(config.school)}-${safeName(config.subject)}-${config.combo ? `class${config.className}-${config.combo.marks}marks-no${config.combo.no}` : config.format}-E-Sheets.pdf`,
        );
      else if (win) {
        win.location.href = pdf.output("bloburl");
        if (mode === "print") win.addEventListener("load", () => win.print());
      }
      setNotice(
        mode === "download" ? "Your PDF is ready" : "PDF opened in a new tab",
      );
    } catch (err) {
      console.error(err);
      win?.close();
      setNotice("PDF could not be generated. Please check your settings.");
    } finally {
      setTimeout(() => setProgress(0), 600);
    }
  }

  const steps = ["Mode", "Format", "Customize", "Export"];
  return (
    <div className="es-app">
      <div className="announcement">
        <span className="announcement-dot" /> BISE Lahore practice formats ·
        Academic session 2026–2027{" "}
        <a href="https://unisoftpvt.com" target="_blank" rel="noreferrer">
          Explore UniSoft <Icon name="arrow" size={13} />
        </a>
      </div>
      <nav className="site-nav">
        <a className="brand" href="#top" aria-label="UniSoft E-Sheet Studio">
          <Image
            src="/newLogo.jpeg"
            alt="UniSoft Logo"
            width={60}
            height={60}
            style={{
              borderRadius: "50%",
              objectFit: "cover",
            }}
            priority
          />
          <span>
            <b>E-Sheet Studio</b>
            <small>Powered by UniSoft Pvt.Ltd</small>
          </span>
        </a>
        <button
          className="mobile-menu"
          onClick={() => setMobileMenu((v) => !v)}
          aria-label="Toggle navigation"
        >
          <Icon name={mobileMenu ? "close" : "menu"} />
        </button>
        <div className={`nav-links ${mobileMenu ? "show" : ""}`}>
          {[
            ["/", "Apps"],
            ["#studio", "E-Sheet Builder"],
            ["#samples", "Sample formats"],
            ["#features", "Features"],
            ["#help", "Help"],
          ].map(([h, l]) => (
            <a key={h} href={h} onClick={() => setMobileMenu(false)}>
              {l}
            </a>
          ))}
          <a
            className="nav-cta"
            href="#studio"
            onClick={() => setMobileMenu(false)}
          >
            Create E-Sheet <Icon name="arrow" size={15} />
          </a>
        </div>
      </nav>

      <header id="top" className="hero-shell" onMouseMove={glow}>
        <div className="hero-spot" />
        <div className="hero-content">
          <div className="eyebrow">
            <span /> EDUCATION · PRINT · PRACTICE
          </div>
          <h1 id="hero-title">
            Turn everyday practice into
            <br />
            <em id="hero-sub">Exam Day Confidence.</em>
          </h1>
          <p>
            Give Matric and Intermediate science students board-style E-Sheets
            for Physics, Chemistry, Biology, Computer Science and Mathematics,
            so exam day feels familiar.
          </p>
          <div className="hero-actions">
            <a className="primary-btn shine" href="#studio">
              Create a practice sheet <Icon name="arrow" size={17} />
            </a>
            <a className="text-link" href="#samples">
              Explore sample formats <span>↗</span>
            </a>
          </div>
          <div className="hero-proof">
            <span>
              <Icon name="shield" size={16} /> Board-style layout
            </span>
            <span>
              <Icon name="file" size={16} /> A4 PDF · Urdu included
            </span>
            <span>
              <Icon name="spark" size={16} /> Live preview
            </span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-glow" />
          <div className="floating-chip chip-top">
            <span className="mini-check">
              <Icon name="check" size={12} />
            </span>{" "}
            Print-ready PDF
          </div>
          <div className="paper-stack">
            <div className="paper-back" />
            <div className="paper-front">
              <div className="paper-brand">
                <Image
                  src="/newLogo.jpeg"
                  alt="UniSoft Logo"
                  width={60}
                  height={60}
                  style={{
                    borderRadius: "50%",
                    objectFit: "cover",
                  }}
                  priority
                />UNISOFT{" "}
                <small>BISE LAHORE</small>
              </div>
              <div className="paper-rule" />
              <div className="paper-title">
                PRACTICE
                <br />
                E-SHEET
              </div>
              <div className="paper-meta">
                <span>CLASS 10</span>
                <span>2026—27</span>
              </div>
              <div className="paper-rows">
                {Array.from({ length: 6 }, (_, i) => (
                  <i key={i}>
                    <b>{i + 1}</b>
                    <span />
                    <span />
                    <span />
                  </i>
                ))}
              </div>
              <div className="paper-footer">{SITE}</div>
            </div>
          </div>
          <div className="floating-chip chip-bottom">
            <span className="chip-spark">
              <Icon name="spark" size={13} />
            </span>{" "}
            26 &amp; 34 sheet formats
          </div>
          <div className="art-dot-grid" />
        </div>
      </header>

      <main>
        <section id="studio" className="studio-section">
          <div className="section-heading" data-rv>
            <div>
              <div className="eyebrow dark">
                <span /> YOUR WORKSPACE
              </div>
              <h2>
                E-Sheet <em>customizer</em>
              </h2>
              <p>
                Set up a science test or a full-length paper, and check every page
                in the preview before you print.
              </p>
            </div>
            <div className="secure-note">
              <Icon name="shield" size={17} />
              <span>
                <b>Private by default</b>
                <small>Settings stay in this browser.</small>
              </span>
            </div>
          </div>
          <ol className="stepper" data-rv>
            {steps.map((s, i) => (
              <li key={s} className={i < 3 || progress ? "done" : ""}>
                <i>{i + 1}</i>
                {s}
              </li>
            ))}
          </ol>
          <div className="mode-switch" role="tablist" data-rv>
            {[
              {
                id: "student",
                icon: "student",
                title: "Student E-Sheet",
                desc: "Create an individual copy",
              },
              {
                id: "institute",
                icon: "building",
                title: "Institute E-Sheet",
                desc: "Batch sheets with student names",
              },
              {
                id: "sample",
                icon: "file",
                title: "Sample BISE Lahore",
                desc: "Explore ready-made formats",
              },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={config.mode === m.id}
                className={config.mode === m.id ? "active" : ""}
                onClick={() => update({ mode: m.id })}
              >
                <span className="mode-icon">
                  <Icon name={m.icon} size={19} />
                </span>
                <span>
                  <b>{m.title}</b>
                  <small>{m.desc}</small>
                </span>
                <span className="mode-indicator">
                  <Icon name="check" size={13} />
                </span>
              </button>
            ))}
          </div>
          <div className="format-row" data-rv>
            <div>
              <b>Select sheet format</b>
              <small>26 = Science style · 34 = Mathematics style</small>
            </div>
            <div className="format-options">
              {["26", "34"].map((n) => (
                <button
                  type="button"
                  key={n}
                  className={config.format === n ? "selected" : ""}
                  onClick={() => chooseFormat(n)}
                >
                  <span className="format-check">
                    <Icon name="check" size={12} />
                  </span>
                  <b id="noOfSheets">{n} Sheets</b>
                  <small id="sheetLayout">
                    {n === "26"
                      ? "Standard practice layout"
                      : "Extended practice layout"}
                  </small>
                </button>
              ))}
            </div>
          </div>

          <div data-rv>
            <MarksTemplateLibrary
              config={config}
              onSetup={setupClass}
              onCombo={applyCombo}
              onClear={clearCombo}
              onFlp={chooseFormat}
              onPattern={applyPattern}
            />
          </div>
          {config.tpl && (
            <TemplateCustomizer
              tpl={normalizeTpl(config.tpl)}
              onChange={(tpl) =>
                update({
                  tpl,
                  mcq: tpl.mcq.count,
                  shortPages: tpl.shorts.reduce(
                    (s, q) => s + (+q.pages || 0),
                    0,
                  ),
                  rough: tpl.rough ?? config.rough,
                })
              }
              onReset={() =>
                applyPattern(config.marksCategory, config.patternId)
              }
            />
          )}

          <div className="builder-shortcuts" data-rv>
            <div className="shortcut-heading">
              <span className="shortcut-kicker">QUICK NAVIGATION</span>
              <b>Where would you like to go?</b>
            </div>
            <div className="shortcut-list">
              {[
                ["identity", "Exam details"],
                ["people", "Student & institute"],
                ["layout", "Sheet structure"],
                ["design", "Branding"],
              ].map(([id, l], i) => (
                <button
                  type="button"
                  key={id}
                  className={activeSection === id ? "current" : ""}
                  onClick={() => jump(id)}
                >
                  <span>0{i + 1}</span>
                  {l}
                  <b>↗</b>
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById("saved-templates")
                    ?.scrollIntoView({ behavior: "smooth", block: "center" })
                }
              >
                <span>05</span>Saved templates<b>↗</b>
              </button>
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById("live-preview")
                    ?.scrollIntoView({ behavior: "smooth", block: "center" })
                }
              >
                <span>06</span>Live preview<b>↗</b>
              </button>
            </div>
          </div>

          <div className="builder-grid">
            <aside className="control-panel" data-rv>
              <div className="panel-top">
                <div>
                  <span className="panel-kicker">CONFIGURATION</span>
                  <h3>Build your sheet</h3>
                </div>
                <span className="panel-icon">
                  <Icon name="sliders" size={18} />
                </span>
              </div>
              <div className="preset-strip">
                <span>Quick start</span>
                {SAMPLE_PRESETS.slice(0, 3).map((s) => (
                  <button
                    type="button"
                    key={s.name}
                    onClick={() => applySample(s)}
                  >
                    {s.name.split(" · ")[0]}
                  </button>
                ))}
              </div>
              <Section
                id="identity"
                open={activeSection === "identity"}
                onToggle={() =>
                  setActiveSection(
                    activeSection === "identity" ? "" : "identity",
                  )
                }
                title="Class & examination"
                subtitle="Board, class, session and subject"
              >
                <div className="field-grid two-col">
                  <Field label="Board">
                    <select
                      value={config.board}
                      onChange={(e) => update({ board: e.target.value })}
                    >
                      {[
                        "BISE Lahore",
                        "All Punjab Boards",
                        "BISE Gujranwala",
                        "BISE Faisalabad",
                        "BISE Multan",
                        "BISE Rawalpindi",
                        "BISE Sargodha",
                        "BISE Bahawalpur",
                        "BISE DG Khan",
                        "BISE Sahiwal",
                      ].map((b) => (
                        <option key={b}>{b}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Class">
                    <select
                      value={config.className}
                      onChange={(e) =>
                        update({
                          className: e.target.value,
                          level:
                            +e.target.value <= 10 ? "Matric" : "Intermediate",
                        })
                      }
                    >
                      {[9, 10, 11, 12].map((n) => (
                        <option key={n} value={n}>
                          Class {n}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Academic session">
                    <select
                      value={config.session}
                      onChange={(e) => update({ session: e.target.value })}
                    >
                      <option>2026–2027</option>
                      <option>2025–2026</option>
                      <option>2027–2028</option>
                    </select>
                  </Field>
                  <Field label="Study group">
                    <select
                      value={config.group}
                      onChange={(e) =>
                        update({
                          group: e.target.value,
                        })
                      }
                    >
                      {Object.keys(SUBJECTS).map((g) => (
                        <option key={g}>{g}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Subject">
                    <select
                      value={config.subject}
                      onChange={(e) => update({ subject: e.target.value })}
                    >
                      {SCIENCE_SUBJECTS.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Examination title">
                    <input
                      value={config.exam}
                      onChange={(e) => update({ exam: e.target.value })}
                      placeholder="Annual Examination 2027"
                    />
                  </Field>
                  <Field label="Paper code" hint="6 digits">
                    <input
                      inputMode="numeric"
                      value={config.paperCode}
                      maxLength={6}
                      onChange={(e) =>
                        update({ paperCode: e.target.value.replace(/\D/g, "") })
                      }
                    />
                  </Field>
                  <Field label="Exam level">
                    <select
                      value={config.level}
                      onChange={(e) => update({ level: e.target.value })}
                    >
                      <option>Matric</option>
                      <option>Intermediate</option>
                    </select>
                  </Field>
                </div>
              </Section>
              <Section
                id="people"
                open={activeSection === "people"}
                onToggle={() =>
                  setActiveSection(activeSection === "people" ? "" : "people")
                }
                title={
                  config.mode === "institute"
                    ? "Institute & student list"
                    : "Student & institute"
                }
                subtitle="Personal details and institute identity"
              >
                <div className="field-grid two-col">
                  <Field label="Institute / school name">
                    <input
                      value={config.school}
                      onChange={(e) => update({ school: e.target.value })}
                    />
                  </Field>
                  <Field label="Tagline">
                    <input
                      value={config.tagline}
                      onChange={(e) => update({ tagline: e.target.value })}
                    />
                  </Field>
                  <Field label="Teacher / examiner">
                    <input
                      value={config.teacher}
                      onChange={(e) => update({ teacher: e.target.value })}
                      placeholder="Optional"
                    />
                  </Field>
                  <Field label="Contact number">
                    <input
                      value={config.phone}
                      onChange={(e) => update({ phone: e.target.value })}
                      placeholder="03XX XXXXXXX"
                    />
                  </Field>
                </div>
                {config.mode === "institute" ? (
                  <>
                    <Field
                      label="Bulk student list"
                      hint="One per line: Student Name, Father Name, Roll Number"
                    >
                      <textarea
                        rows={4}
                        value={config.bulkStudents}
                        onChange={(e) =>
                          update({ bulkStudents: e.target.value })
                        }
                        placeholder={
                          "Ali Ahmed, Ahmed Raza, 1001\nSara Khan, Imran Khan, 1002"
                        }
                      />
                    </Field>
                    <div className="upload-control">
                      <input
                        ref={bulkRef}
                        type="file"
                        accept=".csv,text/csv"
                        onChange={handleCsv}
                        hidden
                      />
                      <button
                        type="button"
                        className="upload-button"
                        onClick={() => bulkRef.current?.click()}
                      >
                        <Icon name="file" size={16} /> Import student CSV
                      </button>
                      <a
                        className="text-link"
                        href={`data:text/csv;charset=utf-8,${encodeURIComponent("Student Name,Father Name,Roll Number\nAli Ahmed,Ahmed Raza,1001")}`}
                        download="unisoft-student-template.csv"
                      >
                        CSV template
                      </a>
                    </div>
                    <div className="inline-info">
                      <Icon name="building" size={16} />
                      <span>
                        <b>
                          {students.length} sheet set
                          {students.length === 1 ? "" : "s"} queued
                        </b>
                        <small>
                          Each student gets a full {totalPages}-page set.
                        </small>
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="field-grid two-col">
                    <Field label="Student name">
                      <input
                        value={config.studentName}
                        onChange={(e) =>
                          update({ studentName: e.target.value })
                        }
                      />
                    </Field>
                    <Field label="Father's name">
                      <input
                        value={config.fatherName}
                        onChange={(e) => update({ fatherName: e.target.value })}
                      />
                    </Field>
                    <Field label="Roll number">
                      <input
                        value={config.rollNumber}
                        onChange={(e) => update({ rollNumber: e.target.value })}
                      />
                    </Field>
                  </div>
                )}
                <Field label="Institute logo">
                  <div className="upload-control">
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleLogo}
                      hidden
                    />
                    <button
                      type="button"
                      className="upload-button"
                      onClick={() => fileRef.current?.click()}
                    >
                      <Icon name="file" size={16} /> Upload logo
                    </button>
                    {config.logo !== LOGO_DATA_URI && (
                      <button
                        type="button"
                        className="remove-logo"
                        onClick={() => update({ logo: LOGO_DATA_URI })}
                      >
                        Use UniSoft logo
                      </button>
                    )}
                    <small>PNG, JPG or WebP · max 2 MB</small>
                  </div>
                </Field>
              </Section>
              <Section
                id="layout"
                open={activeSection === "layout"}
                onToggle={() =>
                  setActiveSection(activeSection === "layout" ? "" : "layout")
                }
                title="Page layout & structure"
                subtitle={`${totalPages} pages per student`}
              >
                {config.combo && (
                  <Toggle
                    label="Add a cover page (extra to the formula)"
                    checked={config.comboCover}
                    onChange={(v) => update({ comboCover: v })}
                  />
                )}
                {config.tpl && (
                  <div className="inline-info">
                    <Icon name="sliders" size={16} />
                    <span>
                      <b>Structure comes from the question pattern</b>
                      <small>
                        Edit MCQs, parts, marks and pages in the Question
                        Pattern panel above.
                      </small>
                    </span>
                  </div>
                )}
                {!config.combo && (<>
                  <div className="field-grid two-col">
                    {!config.tpl && (
                      <>
                        <NumberField
                          label="MCQ questions"
                          value={config.mcq}
                          min={4}
                          max={32}
                          onChange={(v) => update({ mcq: v })}
                        />
                        <NumberField
                          label="Short-answer pages"
                          value={config.shortPages}
                          min={1}
                          max={20}
                          onChange={(v) => update({ shortPages: v })}
                        />
                        <Field label="Parts per short question">
                          <div className="segmented">
                            {[8, 9].map((v) => (
                              <button
                                key={v}
                                type="button"
                                className={config.shortOpts === v ? "on" : ""}
                                onClick={() => update({ shortOpts: v })}
                              >
                                {v} parts
                              </button>
                            ))}
                          </div>
                        </Field>
                        <NumberField
                          label="Long question sets"
                          value={config.longSets}
                          min={1}
                          max={10}
                          onChange={(v) => update({ longSets: v })}
                        />
                        <NumberField
                          label="Pages per long set"
                          value={config.longPer}
                          min={1}
                          max={6}
                          onChange={(v) => update({ longPer: v })}
                        />
                        <Field label="Long question choices">
                          <div className="segmented">
                            <button
                              type="button"
                              className={config.longOpts === 3 ? "on" : ""}
                              onClick={() => update({ longOpts: 3 })}
                            >
                              5 – 7
                            </button>
                            <button
                              type="button"
                              className={config.longOpts === 5 ? "on" : ""}
                              onClick={() => update({ longOpts: 5 })}
                            >
                              5 – 9 + A/B
                            </button>
                          </div>
                        </Field>
                      </>
                    )}
                    <NumberField
                      label="Rough-work pages"
                      value={config.rough}
                      min={0}
                      max={6}
                      onChange={(v) => update({ rough: v })}
                    />
                  </div>
                  <div className="toggle-list">
                    <Toggle
                      label="“NOT FOR USE” duplex back pages"
                      checked={config.duplex}
                      onChange={(v) => update({ duplex: v })}
                    />
                    <Toggle
                      label="Practice-only footer"
                      checked={config.practice}
                      onChange={(v) => update({ practice: v })}
                    />
                    <Toggle
                      label="Print student details on cover"
                      checked={config.showStudentFields}
                      onChange={(v) => update({ showStudentFields: v })}
                    />
                  </div>
                </>)}
              </Section>
              <Section
                id="design"
                open={activeSection === "design"}
                onToggle={() =>
                  setActiveSection(activeSection === "design" ? "" : "design")
                }
                title="Branding & appearance"
                subtitle="Accent colour, cover watermark, footer"
              >
                <Field label="Accent colour">
                  <div className="color-picker">
                    {COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-label={`Choose ${c}`}
                        className={config.color === c ? "chosen" : ""}
                        style={{ background: c }}
                        onClick={() => update({ color: c })}
                      />
                    ))}
                    <input
                      type="color"
                      aria-label="Custom colour"
                      value={config.color}
                      onChange={(e) => update({ color: e.target.value })}
                    />
                  </div>
                </Field>
                <div className="toggle-list">
                  <Toggle
                    label="Cover decorative rings"
                    checked={config.showWatermark}
                    onChange={(v) => update({ showWatermark: v })}
                  />
                </div>
                <Field label="Footer (fixed on every page)">
                  <div className="fixed-footer">{FOOTER_TEXT}</div>
                </Field>
              </Section>
              <div className="saved-area" id="saved-templates">
                <div className="saved-heading">
                  <span>
                    <b>Saved templates</b>
                    <small>Keep your preferred configurations</small>
                  </span>
                  <span className="saved-count">{saved.length}</span>
                </div>
                <div className="save-template">
                  <input
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                    placeholder="Name this template"
                  />
                  <button
                    type="button"
                    disabled={!templateName.trim()}
                    onClick={saveTemplate}
                  >
                    Save
                  </button>
                </div>
                {saved.length ? (
                  saved.map((it) => (
                    <div className="saved-item" key={it.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setConfig(keepSetsApart(scienceOnly({
                            ...DEFAULTS,
                            ...it.config,
                            tpl: it.config.tpl
                              ? normalizeTpl(it.config.tpl)
                              : null,
                          })));
                          setNotice(`${it.name} loaded`);
                        }}
                      >
                        <b>{it.name}</b>
                        <small>
                          {it.config.subject} · {countPages(it.config)} pages
                        </small>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${it.name}`}
                        onClick={() =>
                          persist(saved.filter((x) => x.id !== it.id))
                        }
                      >
                        ×
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="empty-saved">
                    Your saved templates will appear here.
                  </p>
                )}
                <button
                  className="reset-button"
                  type="button"
                  onClick={() => {
                    setConfig(DEFAULTS);
                    setNotice("Settings restored");
                  }}
                >
                  Reset all settings
                </button>
              </div>
            </aside>

            <section
              className="preview-column"
              id="live-preview"
              aria-label="E-Sheet preview"
              data-rv
            >
              <div className="preview-toolbar">
                <div>
                  <span className="live-indicator" /> LIVE PREVIEW{" "}
                  <small>Mirrors the PDF</small>
                </div>
                <div className="preview-tabs">
                  {previewTabs.map(([id, l]) => (
                    <button
                      key={id}
                      type="button"
                      className={activeTab === id ? "active" : ""}
                      onClick={() => setPreviewTab(id)}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <div className="preview-stage">
                <Preview c={config} tab={activeTab} total={totalPages} />
              </div>
              <div className="summary-card">
                <div className="summary-head">
                  <div>
                    <span>YOUR CONFIGURATION</span>
                    <b>Ready to generate</b>
                  </div>
                  <span className="summary-ready">
                    <Icon name="check" size={13} /> Ready
                  </span>
                </div>
                <div className="summary-stats">
                  <div>
                    <small>Format</small>
                    <b>
                      {config.combo ? `${config.combo.marks} Marks · No. ${config.combo.no}` : config.marksCategory
                        ? `${config.marksCategory} Marks`
                        : `${config.format} Sheets`}
                    </b>
                  </div>
                  <div>
                    <small>Pages / student</small>
                    <b key={totalPages} className="pop">
                      {totalPages}
                    </b>
                  </div>
                  <div>
                    <small>PDF pages</small>
                    <b key={fullTotal} className="pop">
                      {fullTotal}
                    </b>
                  </div>
                </div>
                <div className="summary-details">
                  <span>{config.board}</span>
                  <span>Class {config.className}</span>
                  <span>{config.group}</span>
                  <span>{config.session}</span>
                  <span>{config.subject}</span>
                </div>
                <div className="export-actions">
                  <button
                    type="button"
                    className="outline-action"
                    disabled={!!progress}
                    onClick={() => generate("preview")}
                  >
                    <Icon name="file" size={17} /> Preview PDF
                  </button>
                  <button
                    type="button"
                    className="outline-action"
                    disabled={!!progress}
                    onClick={() => generate("print")}
                  >
                    <Icon name="printer" size={17} /> Print
                  </button>
                  <button
                    type="button"
                    className="download-action shine"
                    disabled={!!progress}
                    onClick={() => generate("download")}
                  >
                    <Icon name="download" size={17} />
                    {progress
                      ? `Building ${Math.round(progress * 100)}%`
                      : "Download PDF"}
                  </button>
                </div>
                <p className="export-note">
                  A4 PDF · {students.length} student record
                  {students.length === 1 ? "" : "s"} · {SITE} printed on the
                  page border
                </p>
              </div>
            </section>
          </div>
        </section>

        <section id="samples" className="samples-section">
          <div className="section-heading centered" data-rv>
            <div className="eyebrow dark">
              <span /> READY-MADE STARTING POINTS
            </div>
            <h2>
              Start with a <em>sample format.</em>
            </h2>
            <p>
              Start practising sooner: load a science layout, then adjust it for
              your class and institute.
            </p>
          </div>
          <div className="sample-grid">
            {SAMPLE_PRESETS.map((s, i) => (
              <article
                className="sample-card"
                data-rv
                style={{ "--i": i }}
                key={s.name}
              >
                <div className={`sample-art art-${i + 1}`}>
                  <div className="sample-mini-paper">
                    <span>BISE LAHORE</span>
                    <b>{s.format} SHEETS</b>
                    <i />
                    <i />
                    <i />
                    <i />
                    <small>
                      {s.level.toUpperCase()} · {s.group}
                    </small>
                  </div>
                  <span className="sample-number">0{i + 1}</span>
                </div>
                <div className="sample-info">
                  <div>
                    <span>
                      {s.level} · {s.group}
                    </span>
                    <h3>{s.name}</h3>
                    <p>
                      {s.subject} practice layout with editable sheet structure.
                    </p>
                  </div>
                  <button type="button" onClick={() => applySample(s)}>
                    Use format <Icon name="arrow" size={15} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="features" className="features-section">
          <div className="section-heading centered" data-rv>
            <div className="eyebrow dark">
              <span /> BUILT FOR BETTER PREPARATION
            </div>
            <h2>
              Everything you need.
              <br />
              <em>Nothing you don’t.</em>
            </h2>
          </div>
          <div className="feature-grid">
            {[
              [
                "sliders",
                "Flexible customization",
                "Adjust page counts, question layouts, branding and paper details.",
              ],
              [
                "file",
                "Board-style pages",
                "Cover, MCQ + award sheet, short, long and rough pages with Urdu instructions.",
              ],
              [
                "building",
                "Student & institute modes",
                "One sheet, or a named batch from a CSV.",
              ],
              [
                "shield",
                "Your branding",
                `Logo, accent colour and ${SITE} on the border.`,
              ],
              [
                "download",
                "Print-ready PDF",
                "Duplex-aware pages with the odd/even shift built in.",
              ],
              [
                "spark",
                "Reusable templates",
                "Save a setup and reuse it any time.",
              ],
            ].map(([ic, ti, d], i) => (
              <article
                className="feature-card"
                data-rv
                style={{ "--i": i }}
                key={ti}
              >
                <span>
                  <Icon name={ic} size={20} />
                </span>
                <h3>{ti}</h3>
                <p>{d}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="help" className="help-section" data-rv>
          <div>
            <div className="eyebrow">
              <span /> NEED A HAND?
            </div>
            <h2>
              Build confidence, <em>one sheet at a time.</em>
            </h2>
            <p>
              Pick a class, subject and test, add your institute’s name and print
              a sheet your students can practise on today.
            </p>
            <a href="#studio" className="primary-btn shine">
              Start building <Icon name="arrow" size={16} />
            </a>
          </div>
          <div className="help-points">
            {[
              ["Choose your mode", "Student, institute or sample format."],
              ["Customize the sheet", "Set your class, subject and design."],
              ["Preview and export", "Download your print-ready PDF."],
            ].map(([a, b], i) => (
              <div key={a}>
                <b>0{i + 1}</b>
                <span>
                  <strong>{a}</strong>
                  <small>{b}</small>
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>

      <div
        className="quick-export-bar"
        role="region"
        aria-label="Quick PDF actions"
      >
        <div className="quick-export-status">
          <span className="quick-status-dot" />
          <span>
            <b>
              {config.combo ? `${config.combo.marks} marks, combination ${config.combo.no}` : config.marksCategory
                ? `${config.marksCategory}-Marks pattern`
                : `${config.format}-Sheet format`}
            </b>
            <small>
              {students.length} student{students.length === 1 ? "" : "s"} ·{" "}
              {fullTotal} PDF pages
            </small>
          </span>
        </div>
        <button
          type="button"
          className="quick-preview"
          disabled={!!progress}
          onClick={() => generate("preview")}
        >
          <Icon name="file" size={17} />
          <span>Preview PDF</span>
        </button>
        <button
          type="button"
          className="quick-print"
          disabled={!!progress}
          onClick={() => generate("print")}
        >
          <Icon name="printer" size={17} />
          <span>Print</span>
        </button>
        <button
          type="button"
          className="quick-download"
          disabled={!!progress}
          onClick={() => generate("download")}
        >
          <Icon name="download" size={17} />
          <span>
            {progress
              ? `Generating ${Math.round(progress * 100)}%`
              : "Download PDF"}
          </span>
        </button>
      </div>
      <footer className="site-footer">
        <a className="brand footer-brand" href="#top">
          <span className="brand-mark">
            <Image
              src="/newLogo.jpeg"
              alt="UniSoft Logo"
              width={60}
              height={60}
              style={{
                borderRadius: "50%",
                objectFit: "cover",
              }}
              priority
            />
          </span>
          <span>
            <b>E-Sheet Studio</b>
            <small>By UniSoft Pvt.Ltd</small>
          </span>
        </a>
        <p>Practical education tools, thoughtfully built by UniSoft.</p>
        <div>
          <a href="https://unisoftpvt.com" target="_blank" rel="noreferrer">
            unisoftpvt.com
          </a>
          <span>
            © {new Date().getFullYear()} UniSoft. All rights reserved.
          </span>
        </div>
      </footer>

      {progress > 0 && (
        <div className="gen-overlay" role="status" aria-live="polite">
          <div className="gen-card">
            <svg viewBox="0 0 80 80" className="gen-ring">
              <circle cx="40" cy="40" r="34" />
              <circle
                cx="40"
                cy="40"
                r="34"
                style={{ strokeDashoffset: 213.6 * (1 - progress) }}
              />
            </svg>
            <b>{Math.round(progress * 100)}%</b>
            <p>
              Drawing page {Math.max(1, Math.ceil(progress * fullTotal))} of{" "}
              {fullTotal}
            </p>
            <div className="gen-pages">
              <span />
              <span />
              <span />
            </div>
          </div>
        </div>
      )}
      {notice && (
        <div className="toast" role="status">
          <Icon name="check" size={16} />
          {notice}
        </div>
      )}
    </div>
  );
}