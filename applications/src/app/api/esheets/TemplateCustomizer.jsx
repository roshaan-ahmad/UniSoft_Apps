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

function SectionCard({ q, onChange }) {
  const set = (patch) => onChange({ ...q, ...patch });
  return (
    <div className="tpl-section">
      <div className="tpl-section-head"><b>{q.label}</b><span>{q.title}</span><em>{q.parts * q.perMark} marks</em></div>
      <div className="tpl-grid">
        <Step label="Parts" value={q.parts} min={1} max={16} onChange={(v) => set({ parts: v })} />
        <Step label="Marks per part" value={q.perMark} min={1} max={10} onChange={(v) => set({ perMark: v })} />
        <Step label="Physical pages" value={q.pages} min={1} max={8} onChange={(v) => set({ pages: v })} />
        <Step label="Line spacing" value={q.lineGap} min={7} max={20} suffix=" mm" onChange={(v) => set({ lineGap: v })} />
      </div>
      <div className="tpl-grid tpl-text">
        <Txt label="Label" value={q.label} onChange={(v) => set({ label: v })} />
        <Txt label="Section title" value={q.title} onChange={(v) => set({ title: v })} />
        <Txt label="Instruction" value={q.instruction} onChange={(v) => set({ instruction: v })} wide />
      </div>
    </div>
  );
}

export default function TemplateCustomizer({ tpl, onChange, onReset }) {
  const m = tpl.mcq;
  const setMcq = (patch) => onChange({ ...tpl, mcq: { ...m, ...patch } });
  const setSection = (kind, idx, next) => { const list = tpl[kind].map((s, i) => (i === idx ? next : s)); onChange({ ...tpl, [kind]: list }); };
  const setRough = (v) => onChange({ ...tpl, rough: v });
  const total = tplMarks(tpl), diff = total - tpl.target, issues = validateTpl(tpl);

  return (
    <div className="tpl-custom">
      <div className="tpl-custom-head">
        <div><h4>Customize this pattern</h4><p>Changes apply to a working copy — the predefined {tpl.target}-mark template stays unchanged. Save it separately below if you want to keep it.</p></div>
        <button type="button" className="tpl-reset" onClick={onReset}>Reset to default</button>
      </div>
      <div className={`tpl-status ${diff === 0 ? "ok" : "warn"}`}>
        <b>Total: {total} / {tpl.target} marks</b>
        <span>{diff === 0 ? `✓ Matches the ${tpl.target}-mark target` : `⚠ ${Math.abs(diff)} mark${Math.abs(diff) === 1 ? "" : "s"} ${diff > 0 ? "over" : "under"} target`}</span>
      </div>

      <div className="tpl-section">
        <div className="tpl-section-head"><b>{m.label}</b><span>{m.title}</span><em>{m.count * m.perMark} marks</em></div>
        <div className="tpl-grid">
          <Step label="MCQ count" value={m.count} min={1} max={32} onChange={(v) => setMcq({ count: v })} />
          <Step label="Marks per MCQ" value={m.perMark} min={1} max={5} onChange={(v) => setMcq({ perMark: v })} />
        </div>
        <div className="tpl-grid tpl-text">
          <Txt label="Label" value={m.label} onChange={(v) => setMcq({ label: v })} />
          <Txt label="Instruction" value={m.instruction} onChange={(v) => setMcq({ instruction: v })} wide />
        </div>
      </div>

      {tpl.shorts.map((q, i) => <SectionCard key={i} q={q} onChange={(next) => setSection("shorts", i, next)} />)}
      {tpl.longs.map((q, i) => <SectionCard key={i} q={q} onChange={(next) => setSection("longs", i, next)} />)}

      <div className="tpl-section">
        <div className="tpl-section-head"><b>Rough work</b><span>Blank pages for rough work, after the questions</span></div>
        <div className="tpl-grid"><Step label="Rough-work pages" value={tpl.rough ?? 0} min={0} max={10} onChange={setRough} /></div>
      </div>

      {issues.length > 0 && <ul className="pattern-errors">{issues.map((e) => <li key={e}>⚠ {e}</li>)}</ul>}
    </div>
  );
}