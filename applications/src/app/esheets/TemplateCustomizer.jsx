"use client";
// Module-level component (never declared inside Page) so inputs keep focus while typing.
import { tplMarks, validateTpl } from "./question-patterns";

const Step = ({ label, value, min, max, onChange, suffix = "" }) => (
  <div className="field">
    <span className="field-label">{label}</span>
    <div className="number-control">
      <button type="button" aria-label={`Decrease ${label}`} onClick={() => onChange(Math.max(min, +value - 1))}>−</button>
      <output>{value}{suffix}</output>
      <button type="button" aria-label={`Increase ${label}`} onClick={() => onChange(Math.min(max, +value + 1))}>+</button>
    </div>
  </div>
);
const Txt = ({ label, value, onChange, wide }) => (
  <label className={`field${wide ? " tpl-wide" : ""}`}>
    <span className="field-label">{label}</span>
    <input value={value} onChange={(e) => onChange(e.target.value)} />
  </label>
);

export default function TemplateCustomizer({ tpl, onChange, onReset }) {
  const set = (key, patch) => onChange({ ...tpl, [key]: { ...tpl[key], ...patch } });
  const m = tpl.mcq, s = tpl.short;
  const total = tplMarks(tpl), diff = total - tpl.target, issues = validateTpl(tpl);
  return (
    <div className="tpl-custom">
      <div className="tpl-custom-head">
        <div><h4>Customize this pattern</h4><p>Changes apply to a working copy — the predefined {tpl.target}-mark template stays unchanged.</p></div>
        <button type="button" className="tpl-reset" onClick={onReset}>Reset to default</button>
      </div>
      <div className={`tpl-status ${diff === 0 ? "ok" : "warn"}`}>
        <b>Total: {total} marks</b>
        <span>{diff === 0 ? `✓ Matches the ${tpl.target}-mark target` : `⚠ ${Math.abs(diff)} mark${Math.abs(diff) === 1 ? "" : "s"} ${diff > 0 ? "over" : "under"} the ${tpl.target}-mark target`}</span>
      </div>
      <div className="tpl-grid">
        <Step label="MCQ count" value={m.count} min={1} max={32} onChange={(v) => set("mcq", { count: v })} />
        <Step label="Marks per MCQ" value={m.perMark} min={1} max={5} onChange={(v) => set("mcq", { perMark: v })} />
        <Step label="Short parts" value={s.parts} min={1} max={16} onChange={(v) => set("short", { parts: v })} />
        <Step label="Marks per short part" value={s.perMark} min={1} max={10} onChange={(v) => set("short", { perMark: v })} />
        <Step label="Short-answer pages" value={s.pages} min={1} max={8} onChange={(v) => set("short", { pages: v })} />
        <Step label="Line spacing" value={s.lineGap} min={7} max={14} suffix=" mm" onChange={(v) => set("short", { lineGap: v })} />
      </div>
      <div className="tpl-grid tpl-text">
        <Txt label="MCQ label" value={m.label} onChange={(v) => set("mcq", { label: v })} />
        <Txt label="Short question label" value={s.label} onChange={(v) => set("short", { label: v })} />
        <Txt label="Short section title" value={s.title} onChange={(v) => set("short", { title: v })} wide />
        <Txt label="MCQ instruction" value={m.instruction} onChange={(v) => set("mcq", { instruction: v })} wide />
        <Txt label="Short-answer instruction" value={s.instruction} onChange={(v) => set("short", { instruction: v })} wide />
      </div>
      {issues.length > 0 && <ul className="pattern-errors">{issues.map((e) => <li key={e}>⚠ {e}</li>)}</ul>}
    </div>
  );
}
