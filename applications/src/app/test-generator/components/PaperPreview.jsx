"use client";
import { useEffect, useRef } from "react";
import { Plus } from "lucide-react";

const ROMAN = ["i","ii","iii","iv","v","vi","vii","viii","ix","x","xi","xii","xiii","xiv","xv"];
const WORDS = ["ZERO","ONE","TWO","THREE","FOUR","FIVE","SIX","SEVEN","EIGHT","NINE","TEN"];
const two = (n) => String(n).padStart(2, "0");

const MARK_KEY = { MCQ: "mcqMarks", Short: "shortMarks", Long: "longMarks" };
function getSection(config, questions, type) {
  const custom = Number(config[MARK_KEY[type]]);
  const list = questions.filter((q) => q.type === type).map((q) => custom > 0 ? { ...q, marks: custom } : q);
  const wanted = type === "Short" ? config.shortAttempt : type === "Long" ? config.longAttempt : 0;
  const attempt = config.choice === "with" && wanted > 0 ? Math.min(wanted, list.length) : list.length;
  const each = list[0]?.marks;
  const uniform = list.every((q) => q.marks === each);
  const total = uniform ? attempt * (each || 0) : list.reduce((n, q) => n + q.marks, 0);
  return { list, attempt: uniform ? attempt : list.length, each, uniform, total };
}
export const paperTotal = (config, questions) => ["MCQ", "Short", "Long"].reduce((n, t) => n + getSection(config, questions, t).total, 0);

export function PaperPreview({ config, questions, topic, onEdit, onRemove, onAdd, onMove, onReplace, showKey, readOnly, onConfig, onLogo }) {
  const paperRef = useRef(null);
  // Shrink the paper just enough to fit one A4 page when printing
  useEffect(() => {
    const reset = () => { const el = paperRef.current; el?.classList.remove("tg-fit"); if (el) el.style.cssText = ""; };
    const fit = () => {
      const el = paperRef.current;
      if (!el) return;
      reset(); el.classList.add("tg-fit");
      let zoom = 1;
      // 190mm x 277mm printable area in CSS pixels
      for (; zoom > 0.55; zoom -= 0.02) {
        el.style.width = `${718 / zoom}px`;
        if (el.scrollHeight * zoom <= 1030) break;
      }
      el.style.zoom = zoom;
    };
    window.addEventListener("beforeprint", fit);
    window.addEventListener("afterprint", reset);
    return () => { window.removeEventListener("beforeprint", fit); window.removeEventListener("afterprint", reset); };
  }, []);
  const mcq = getSection(config, questions, "MCQ"), short = getSection(config, questions, "Short"), long = getSection(config, questions, "Long");
  const sum = mcq.total + short.total + long.total;
  const field = (key, label, value) => <label key={key}>{label}<input type="number" min="1" max="100" value={config[key] ?? value ?? ""} onChange={(e) => onConfig(key, e.target.value === "" ? "" : Number(e.target.value))} /></label>;
  const logo = config.logo || "/logo.jpeg";
  const marks = (s) => s.uniform ? `${s.attempt} × ${s.each} = ${two(s.total)}` : two(s.total);
  const text = (q) => <span className="tg-editable" contentEditable={!readOnly} suppressContentEditableWarning onBlur={(e) => onEdit(q.id, e.currentTarget.innerText)}>{q.editableText ?? q.text}</span>;
  const tools = (q) => { const i = questions.findIndex((x) => x.id === q.id); return <span className="tg-q-tools" contentEditable={false}>
    <button aria-label="Move up" onClick={() => onMove(i, -1)}>↑</button><button aria-label="Move down" onClick={() => onMove(i, 1)}>↓</button>
    <button onClick={() => onReplace(q.id)}>Swap</button><button aria-label="Remove question" onClick={() => onRemove(q.id)}>✕</button></span>; };
  const columns = Math.max(4, ...mcq.list.map((q) => q.options?.length || 0));
  const letters = Array.from({ length: columns }, (_, i) => String.fromCharCode(65 + i));
  const written = (s, number, name, numbering) => s.list.length > 0 && <div className="tg-p-group">
    <div className="tg-p-question"><span>Q.{number}: Answer {s.attempt < s.list.length ? `any ${WORDS[s.attempt] || s.attempt} of ` : ""}the following {name} Questions.</span><span>({marks(s)} Marks)</span></div>
    <ol>{s.list.map((q, i) => <li key={q.id}><span className="tg-p-index">{numbering(i)}.</span>{text(q)}{tools(q)}</li>)}</ol></div>;

  return <>
  {!readOnly && onConfig && <div className="tg-marks-bar">
    <strong>Marks setup <span>Total: {sum}</span></strong>
    {mcq.list.length > 0 && field("mcqMarks", "Marks per MCQ", mcq.each)}
    {short.list.length > 0 && field("shortMarks", "Marks per short", short.each)}
    {long.list.length > 0 && field("longMarks", "Marks per long", long.each)}
    {config.choice === "with" && short.list.length > 0 && field("shortAttempt", "Short to attempt")}
    {config.choice === "with" && long.list.length > 0 && field("longAttempt", "Long to attempt")}
    <label>School logo<input type="file" accept="image/*" onChange={(e) => onLogo(e.target.files[0])} /></label>
  </div>}
  <div className="tg-paper-preview" ref={paperRef}>
    {config.watermark && <div className="tg-paper-watermark" aria-hidden="true">{config.watermark}</div>}
    <img className="tg-logo-watermark" src={logo} alt="" aria-hidden="true" />
    <header className="tg-p-head">
      <div><img src={logo} alt="School logo" /></div>
      <div><h2>{config.schoolName || "School name"}</h2><em>{config.tagline}</em><strong>Subject: {config.subject} | {config.title}{config.version ? ` (Set ${config.version})` : ""}</strong></div>
      <div />
    </header>
    <table className="tg-p-info"><colgroup><col style={{ width: "50%" }} /><col style={{ width: "25%" }} /><col style={{ width: "25%" }} /></colgroup><tbody>
      {config.showStudentFields && <tr><td><b>Student Name:</b></td><td><b>Roll No:</b></td><td><b>Date:</b> {config.showDate ? config.date : ""}</td></tr>}
      <tr><td><b>Class:</b> {config.className}</td><td><b>Time:</b> {config.duration} min</td><td><b>Total Marks:</b> {sum}</td></tr>
      {topic && <tr><td colSpan={3}><b>Topic:</b> {topic}</td></tr>}
    </tbody></table>
    {mcq.list.length > 0 && <>
      <div className="tg-p-part"><span>Part – I (Objective Type)</span><span>Marks: {marks(mcq)}</span></div>
      <p className="tg-p-hint">Q.1: Choose the correct option.</p>
      <div className="tg-p-scroll"><table className="tg-p-mcq"><colgroup><col style={{ width: "6%" }} /><col style={{ width: "42%" }} />{letters.map((l) => <col key={l} style={{ width: `${52 / columns}%` }} />)}</colgroup><thead><tr><th>#</th><th>Question Statement</th>{letters.map((l) => <th key={l}>({l})</th>)}</tr></thead>
        <tbody>{mcq.list.map((q, i) => <tr key={q.id}><th>{i + 1}</th><td>{text(q)}{tools(q)}</td>{letters.map((l, n) => <td key={l}>{q.options?.[n]}</td>)}</tr>)}</tbody></table></div>
    </>}
    {short.list.length + long.list.length > 0 && <div className="tg-p-part"><span>Part – II (Subjective Type)</span><span>Marks: {short.total + long.total}</span></div>}
    {written(short, mcq.list.length ? 2 : 1, "Short", (i) => ROMAN[i] || i + 1)}
    {written(long, (mcq.list.length ? 2 : 1) + (short.list.length ? 1 : 0), "Long", (i) => i + 1)}
    <button className="tg-add-question" onClick={onAdd}><Plus size={16} /> Add a short question</button>
    {showKey && <div className="tg-answer-key"><h3>Answer key (teacher copy)</h3>{[["Objective", mcq], ["Short", short], ["Long", long]].map(([name, s]) => s.list.length > 0 && <div key={name}><h4>{name}</h4><ol>{s.list.map((q) => <li key={q.id}>{q.answer || "Answer not added"}</li>)}</ol></div>)}</div>}
    <footer className="tg-p-foot">{config.schoolName}{config.tagline ? ` — ${config.tagline}` : ""}</footer>
  </div>
  </>;
}