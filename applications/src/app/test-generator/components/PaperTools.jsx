"use client";
import { useEffect, useState } from "react";
import {
  Atom,
  BookMarked,
  BookOpen,
  Calculator,
  Dna,
  FlaskConical,
  Globe,
  Languages,
  Monitor,
  MoonStar,
  Palette,
} from "lucide-react";

const ICONS = {
  English: BookOpen,
  Urdu: Languages,
  Islamiyat: MoonStar,
  "Al-Quran": BookMarked,
  "Pakistan Studies": Globe,
  Mathematics: Calculator,
  Physics: Atom,
  Chemistry: FlaskConical,
  Biology: Dna,
  "Computer Science": Monitor,
};
export function SubjectIcon({ subject, size = 20 }) {
  const Icon = ICONS[subject] || BookOpen;
  return <Icon size={size} aria-hidden="true" />;
}

export function useStored(key) {
  const [items, setItems] = useState([]);
  useEffect(() => {
    try {
      setItems(JSON.parse(localStorage.getItem(key)) || []);
    } catch {}
  }, [key]);
  const save = (next) => {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setItems(next);
      return true;
    } catch {
      return false;
    }
  };
  return [items, save];
}

export const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export function SavedPapers({ papers, onOpen, onDelete }) {
  const [confirm, setConfirm] = useState(null);
  const [query, setQuery] = useState("");
  if (!papers.length) return null;
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = papers.filter((p) => {
    const text =
      `${p.config.title} ${p.config.version || ""} ${p.config.subject} class ${p.config.className} ${p.savedOn}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
  return (
    <details className="tg-saved-drop">
      <summary>Saved papers ({papers.length})</summary>
      <input
        type="search"
        aria-label="Search saved papers"
        placeholder="Search by title, subject, class or date"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="tg-saved">
        {shown.map((p) => (
          <article key={p.id} data-subject={p.config.subject}>
            <span className="tg-saved-mark" aria-hidden="true">
              <SubjectIcon subject={p.config.subject} />
            </span>
            <strong>
              {p.config.title}
              {p.config.version ? ` (Set ${p.config.version})` : ""}
            </strong>
            <small>
              {p.config.subject}, Class {p.config.className}
            </small>
            <small>
              {p.config.totalMarks} marks, {p.savedOn}
            </small>
            <div>
              <button
                type="button"
                className="tg-button tg-button-primary"
                onClick={() => onOpen(p)}
              >
                Open
              </button>
              <button
                type="button"
                className="tg-button"
                onClick={() =>
                  confirm === p.id ? onDelete(p.id) : setConfirm(p.id)
                }
              >
                {confirm === p.id ? "Confirm" : "Delete"}
              </button>
            </div>
          </article>
        ))}
      </div>
      {!shown.length && <p>No paper matches your search.</p>}
    </details>
  );
}

const EMPTY = {
  type: "Short",
  marks: 2,
  chapter: "",
  text: "",
  options: "",
  answer: "",
};

export function BankManager({
  className,
  subject,
  chapters,
  bank,
  onChange,
  onNotice,
}) {
  const [f, setF] = useState(EMPTY);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const mine = bank.filter(
    (q) => q.className === className && q.subject === subject,
  );
  function add() {
    const options =
      f.type === "MCQ"
        ? f.options
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
    if (!f.text.trim()) return onNotice("Write the question first.");
    if (f.type === "MCQ" && new Set(options).size < 2)
      return onNotice("Add at least two different options, one per line.");
    const q = {
      ...f,
      text: f.text.trim(),
      marks: Number(f.marks) || 1,
      options,
      className,
      subject,
      id: `my-${Date.now()}`,
    };
    if (onChange([...bank, q])) {
      setF({ ...EMPTY, type: f.type, marks: f.marks, chapter: f.chapter });
      onNotice("Question added to your bank.");
    } else onNotice("Could not save. Browser storage is full or blocked.");
  }
  function backup() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(bank, null, 2)], { type: "application/json" }),
    );
    Object.assign(document.createElement("a"), {
      href: url,
      download: "question-bank.json",
    }).click();
    URL.revokeObjectURL(url);
  }
  async function restore(file) {
    try {
      const data = JSON.parse(await file.text());
      const valid = data.filter(
        (q) =>
          q.id &&
          q.text &&
          q.type &&
          q.className &&
          q.subject &&
          Number(q.marks) > 0,
      );
      const ids = new Set(bank.map((q) => q.id));
      const fresh = valid.filter((q) => !ids.has(q.id));
      onNotice(
        onChange([...bank, ...fresh])
          ? `${fresh.length} questions imported.`
          : "Could not save the imported questions.",
      );
    } catch {
      onNotice("That file is not a question bank JSON export.");
    }
  }
  return (
    <div className="tg-settings-block">
      <h3>My question bank ({mine.length} for this subject)</h3>
      <div className="tg-tool-form">
        <select
          aria-label="Question type"
          value={f.type}
          onChange={set("type")}
        >
          <option>MCQ</option>
          <option>Short</option>
          <option>Long</option>
        </select>
        <input
          aria-label="Marks"
          type="number"
          min="1"
          value={f.marks}
          onChange={set("marks")}
        />
        <select
          aria-label="Chapter"
          value={f.chapter}
          onChange={set("chapter")}
        >
          <option value="">No chapter</option>
          {chapters.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        <textarea
          placeholder="Question"
          value={f.text}
          onChange={set("text")}
        />
        {f.type === "MCQ" && (
          <textarea
            placeholder="Options, one per line"
            value={f.options}
            onChange={set("options")}
          />
        )}
        <input
          placeholder="Answer (for the answer key)"
          value={f.answer}
          onChange={set("answer")}
        />
      </div>
      <div className="tg-tool-row">
        <button onClick={add}>Add question</button>
        <button onClick={backup} disabled={!bank.length}>
          Export bank
        </button>
        <label>
          Import bank{" "}
          <input
            type="file"
            accept=".json"
            onChange={(e) => {
              if (e.target.files[0]) restore(e.target.files[0]);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      {mine.map((q) => (
        <div className="tg-tool-row" key={q.id}>
          <span>
            <strong>{q.type}</strong> {q.text}
          </span>
          <button onClick={() => onChange(bank.filter((x) => x.id !== q.id))}>
            Delete
          </button>
        </div>
      ))}
    </div>
  );
}

const COLORS = {
  blue: "#2b55a0",
  green: "#1f7a4d",
  red: "#b3303f",
  purple: "#6b46a8",
  teal: "#0f766e",
  orange: "#b45309",
  indigo: "#4338ca",
  pink: "#be185d",
  cyan: "#0e7490",
  brown: "#7c4a21",
  slate: "#475569",
  black: "#1f2937",
};
const SURFACES = {
  gray: "#f3f5f9",
  white: "#ffffff",
  sky: "#eaf4ff",
  mint: "#ebf8f1",
  cream: "#fbf6ea",
  rose: "#fdf0f3",
  lavender: "#f3f0fd",
};
export function ThemePicker() {
  const [saved, save] = useStored("tg-accent");
  const [surface, saveSurface] = useStored("tg-surface");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const closeTheme = (e) => { if (e.key === "Escape" || (e.type === "pointerdown" && !e.target.closest(".tg-theme-box"))) setOpen(false); };
    document.addEventListener("pointerdown", closeTheme); document.addEventListener("keydown", closeTheme);
    return () => { document.removeEventListener("pointerdown", closeTheme); document.removeEventListener("keydown", closeTheme); };
  }, []);
  const color = COLORS[saved[0]] ? saved[0] : "blue";
  const page = surface[0] || SURFACES.gray;
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty("--brand", COLORS[color]);
    root.setProperty(
      "--brand-dark",
      `color-mix(in srgb, ${COLORS[color]} 35%, #080c16)`,
    );
    root.setProperty("--page", page);
    root.setProperty("--panel", `color-mix(in srgb, ${page} 35%, #fff)`);
  }, [color, page]);
  const swatch = (name, value, on, click) => (
    <button
      type="button"
      key={name}
      title={name}
      aria-label={name}
      aria-pressed={on}
      style={{ background: value }}
      onClick={click}
    />
  );
  return (
    <div className="tg-theme-box">
      <button
        type="button"
        className="tg-theme-button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Palette size={18} />
        <span className="tg-nav-text">Theme</span>
      </button>
      {open && (
        <div className="tg-theme-pop">
          <b>Colour</b>
          <div>
            {Object.entries(COLORS).map(([n, v]) =>
              swatch(n, v, color === n, () => save([n])),
            )}
          </div>
          <b>Surface</b>
          <div>
            {Object.entries(SURFACES).map(([n, v]) =>
              swatch(n, v, page === v, () => saveSurface([v])),
            )}
          </div>
          <label>
            Custom surface{" "}
            <input
              type="color"
              value={page}
              onChange={(e) => saveSurface([mix(e.target.value)])}
            />
          </label>
        </div>
      )}
    </div>
  );
}
// Keeps a custom surface light enough for dark text
const mix = (hex) =>
  "#" +
  [1, 3, 5]
    .map((i) =>
      Math.round(255 - (255 - parseInt(hex.slice(i, i + 2), 16)) * 0.18)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
