"use client";
import { useState } from "react";

const EMPTY = { q: "", cls: "", subject: "", status: "" };

export function PaperGallery({ papers, isStudent, render }) {
  const [f, setF] = useState(EMPTY);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const unique = (k) => [...new Set(papers.map((p) => String(p.config[k])))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  const found = papers.filter((p) => {
    const text = `${p.config.title} ${p.config.subject} class ${p.config.className} ${p.ownerName} ${p.savedOn}`.toLowerCase();
    const status = { shared: p.published, private: !p.published, kept: p.keep };
    return words.every((w) => text.includes(w)) && (!f.cls || String(p.config.className) === f.cls) && (!f.subject || p.config.subject === f.subject) && (!f.status || status[f.status]);
  });
  return <>
    <div className="tg-filters">
      <input type="search" aria-label="Search papers" placeholder="Search by title, subject, class, teacher or date" value={f.q} onChange={set("q")} />
      <select aria-label="Class" value={f.cls} onChange={set("cls")}><option value="">All classes</option>{unique("className").map((c) => <option key={c} value={c}>Class {c}</option>)}</select>
      <select aria-label="Subject" value={f.subject} onChange={set("subject")}><option value="">All subjects</option>{unique("subject").map((s) => <option key={s}>{s}</option>)}</select>
      {!isStudent && <select aria-label="Status" value={f.status} onChange={set("status")}><option value="">All statuses</option><option value="shared">Shared</option><option value="private">Private</option><option value="kept">Kept</option></select>}
      <button type="button" onClick={() => setF(EMPTY)} disabled={!Object.values(f).some(Boolean)}>Clear</button>
    </div>
    <p className="tg-sub">{found.length} of {papers.length} papers</p>
    {found.length || !papers.length ? render(found) : <p>No paper matches these filters.</p>}
  </>;
}
