"use client";
import { MARKS_CATEGORIES, QUESTION_PATTERNS, patternMarks, patternPages, patternCounts, validatePattern } from "./question-patterns";

export default function MarksTemplateLibrary({ marks, patternId, onPick, tpl }) {
  const patterns = QUESTION_PATTERNS[marks] || [];
  const active = patterns.find((p) => p.id === patternId) || patterns[0];
  const errors = active ? validatePattern(active) : [];
  const counts = active ? patternCounts(active) : null;

  return (
    <div className="marks-template-panel">
      <div className="marks-template-heading">
        <div><h3>Question Pattern &amp; Marks Distribution</h3><p>Pick a total, then a pattern — MCQ, short and long counts, parts and physical pages update automatically.</p></div>
        <span className="new-pill">NEW</span>
      </div>
      <div className="marks-cats">
        {MARKS_CATEGORIES.map((m) => <button key={m} type="button" className={m === marks ? "on" : ""} onClick={() => onPick(m, QUESTION_PATTERNS[m][0].id)}>{m}</button>)}
      </div>
      <div className="marks-template-grid">
        {patterns.map((p) => {
          const c = patternCounts(p);
          return (
            <button key={p.id} type="button" className={p.id === patternId ? "active" : ""} onClick={() => onPick(marks, p.id)}>
              <strong>{patternMarks(p)}</strong><span>{p.name}</span>
              <small>MCQs: {c.mcq} · Short: {c.shortSets} sets / {c.shortParts} parts · Long: {c.longSets ? `${c.longSets} sets / ${c.longParts} parts` : "None"}</small>
              <small>{patternPages(p)} physical pages · {c.compulsory} compulsory, {c.optional} optional</small>
            </button>
          );
        })}
      </div>
      {active?.predefined && patternId === active.id && (() => {
        const t = tpl && tpl.id === active.id ? tpl : active.tpl, m = t.mcq;
        const shortTotal = t.shorts.reduce((s, q) => s + q.parts * q.perMark, 0);
        const longTotal = t.longs.reduce((s, q) => s + q.parts * q.perMark, 0);
        const total = m.count * m.perMark + shortTotal + longTotal;
        return (
          <div className="tpl-summary">
            <b>{active.name}</b>
            <ul>
              <li>MCQs: {m.count} × {m.perMark} = {m.count * m.perMark} marks</li>
              {t.shorts.map((q) => <li key={q.label}>{q.label} ({q.parts} parts): {q.parts} × {q.perMark} = {q.parts * q.perMark} marks</li>)}
              {t.longs.map((q) => <li key={q.label}>{q.label} ({q.parts} parts): {q.parts} × {q.perMark} = {q.parts * q.perMark} marks</li>)}
              {!t.longs.length && <li>Long questions: None</li>}
              <li>Short-answer pages: {t.shorts.reduce((s, q) => s + (+q.pages || 0), 0)}{t.longs.length ? ` · Long-answer pages: ${t.longs.reduce((s, q) => s + (+q.pages || 0), 0)}` : ""}</li>
              <li>Rough-work pages: {t.rough ?? 0}</li>
              <li>Total: {total} marks</li>
            </ul>
          </div>
        );
      })()}
      {active && (
        <div className="page-alloc">
          <b>Page allocation preview</b>
          <div className="page-alloc-row">
            <span className="chip">Cover · 1 page</span><span className="chip">MCQ + Award · 1 page</span>
            {active.questions.filter((q) => q.type !== "mcq").map((q) => <span className="chip" key={q.label}>{q.label} ({q.type}) · {q.pages} page{q.pages > 1 ? "s" : ""}</span>)}
          </div>
          {errors.length > 0 && <ul className="pattern-errors">{errors.map((e) => <li key={e}>⚠ {e}</li>)}</ul>}
        </div>
      )}
    </div>
  );
}