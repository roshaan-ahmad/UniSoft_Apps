"use client";
import { useEffect, useRef, useState } from "react";
import "./question-picker.css";

const TABS = [["MCQ", "MCQs"], ["Short", "Short questions"], ["Long", "Long questions"]];
const textOf = (q) => q.text || q.question || "";
const typeOf = (q) => { const t = [q.type, q.category].map((v) => String(v || "").toLowerCase()); return TABS.find(([k]) => t.includes(k.toLowerCase()))?.[0]; };

export function QuestionPicker({ bank, chapters, selectedChapters, selectedIds, onChange }) {
  const ref = useRef(null);
  const [tab, setTab] = useState("MCQ");
  const [search, setSearch] = useState("");
  const [shown, setShown] = useState(50);
  const wanted = selectedChapters.map(String);
  const pool = bank.filter((q) => wanted.includes(String(q.chapter)));
  const picked = pool.filter((q) => selectedIds.includes(q.id));

  // Drop picks that belong to chapters which are no longer selected
  useEffect(() => {
    const outside = new Set(bank.filter((q) => !wanted.includes(String(q.chapter))).map((q) => q.id));
    if (selectedIds.some((id) => outside.has(id))) onChange(selectedIds.filter((id) => !outside.has(id)));
  }, [selectedChapters.join(), bank.length, selectedIds.length]);

  const count = (list, type) => list.filter((q) => typeOf(q) === type).length;
  const list = pool.filter((q) => typeOf(q) === tab && textOf(q).toLowerCase().includes(search.toLowerCase()));
  const visible = list.slice(0, shown);
  const toggle = (id) => onChange(selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]);
  const allOn = list.length > 0 && list.every((q) => selectedIds.includes(q.id));
  const toggleAll = () => { const ids = new Set(list.map((q) => q.id)); onChange(allOn ? selectedIds.filter((id) => !ids.has(id)) : [...new Set([...selectedIds, ...ids])]); };
  const chapterName = (n) => chapters.find((c) => String(c.id) === String(n))?.title || `Chapter ${n}`;

  if (!wanted.length) return <div className="tg-settings-block"><p>Select at least one chapter in the Syllabus step first.</p></div>;

  return <div className="tg-settings-block">
    <button type="button" className="tg-button tg-button-primary" onClick={() => ref.current.showModal()}>Choose questions</button>
    <p className="qp-summary">{TABS.map(([k]) => `${k}: ${count(picked, k)}`).join(" · ")}</p>
    {!pool.length && <p role="alert">No questions match the selected chapters. Selected ids: {wanted.join(", ")}. Question bank chapters: {[...new Set(bank.map((q) => String(q.chapter)))].join(", ") || "none"}.</p>}
    <dialog ref={ref} className="qp">
      <header><h3>Choose questions ({picked.length} selected)</h3><button type="button" aria-label="Close" onClick={() => ref.current.close()}>✕</button></header>
      <div className="qp-tabs">{TABS.map(([k, label]) => <button type="button" key={k} aria-pressed={tab === k} onClick={() => { setTab(k); setShown(50); }}>{label} ({count(picked, k)}/{count(pool, k)})</button>)}</div>
      <div className="qp-tools"><input type="search" placeholder="Search questions" aria-label="Search questions" value={search} onChange={(e) => { setSearch(e.target.value); setShown(50); }} />
        <button type="button" disabled={!list.length} onClick={toggleAll}>{allOn ? "Clear these" : `Select all ${list.length}`}</button></div>
      <div className="qp-list">
        {visible.map((q, i) => <div key={q.id}>
          {(i === 0 || String(visible[i - 1].chapter) !== String(q.chapter)) && <h4>{chapterName(q.chapter)}</h4>}
          <label><input type="checkbox" checked={selectedIds.includes(q.id)} onChange={() => toggle(q.id)} /><span>{textOf(q)}<small>{q.marks} mark{Number(q.marks) === 1 ? "" : "s"}</small></span></label></div>)}
        {!list.length && <p>No {tab} questions in the selected chapters.</p>}
        {list.length > shown && <button type="button" onClick={() => setShown(shown + 50)}>Show more ({list.length - shown} left)</button>}
      </div>
      <footer><button type="button" className="tg-button tg-button-primary" onClick={() => ref.current.close()}>Done</button></footer>
    </dialog>
  </div>;
}
