"use client";
import { useState } from "react";
import { COMBINATIONS, comboPages, isComplete } from "./combinations";
import { QUESTION_PATTERNS, MARKS_CATEGORIES } from "./question-patterns";

const CLASSES = ["9", "10", "11", "12"];
const SCIENCE = ["Physics", "Chemistry", "Biology", "Mathematics", "Computer Science"];
const count = (v) => (v === "" ? null : Math.min(100, Math.max(0, Math.floor(+v))));
const EMPTY = { mcq: "", short: "", long: "" };

export default function MarksTemplateLibrary({ config, onSetup, onCombo, onClear, onFlp, onPattern }) {
  const { combo } = config;
  const [marks, setMarks] = useState(combo?.marks || 20);
  const [missing, setMissing] = useState(EMPTY);
  const [custom, setCustom] = useState(EMPTY);
  const list = COMBINATIONS[marks] || [];
  const template = (QUESTION_PATTERNS[marks] || []).find((p) => p.predefined);
  const toRow = (v, extra) => ({ ...extra, mcq: count(v.mcq), short: count(v.short), long: count(v.long), marks });
  const ready = (r) => isComplete(r) && comboPages(r) > 0;
  const mine = toRow(custom, { no: "custom" });
  const flp = !combo && !config.patternId ? config.format : null;

  const input = (state, set, key, label) => (
    <input type="number" min="0" max="100" placeholder="0" aria-label={label} value={state[key]}
      onChange={(e) => { set({ ...state, [key]: e.target.value }); if (combo?.marks === marks) onClear(); }} />
  );
  const tabs = (items, current, pick, text = (x) => x) => (
    <div className="combo-tabs">
      {items.map((x) => (
        <button key={x} type="button" className={x === current ? "on" : ""} aria-pressed={x === current} onClick={() => pick(x)}>{text(x)}</button>
      ))}
    </div>
  );

  return (
    <div className="combo-panel">
      <h3>Question Pattern &amp; Marks Distribution</h3>
      <p>For Matric and Intermediate science subjects. Choose class and subject, then a full-length paper or a test.</p>
      {tabs(CLASSES, config.className, (k) => onSetup({ className: k }), (k) => `Class ${k}`)}
      {tabs(SCIENCE, config.subject, (s) => onSetup({ subject: s }))}

      <h4>Full-length paper (FLP)</h4>
      {tabs(["26", "34"], flp, onFlp, (n) => `FLP: ${n} sheets`)}

      <h4>Test by total marks</h4>
      <p>Pages = MCQs ÷ 20 (round up) + short questions ÷ 2 (round up) + long questions × 2.</p>
      {tabs([...new Set([20, ...MARKS_CATEGORIES])].sort((a, b) => a - b), marks, (m) => { setMarks(m); setCustom(EMPTY); }, (m) => `${m} marks`)}
      <div className="combo-scroll">
        <table>
          <thead><tr><th>No.</th><th>MCQs</th><th>Short</th><th>Long</th><th>Pages</th><th /></tr></thead>
          <tbody>
            {list.map((base) => {
              const open = base.mcq === null;
              const row = open ? toRow({ ...missing, long: base.long }, { no: base.no }) : { ...base, marks };
              const on = combo?.marks === marks && combo?.no === base.no;
              return (
                <tr key={base.no} className={on ? "on" : ""}>
                  <td>{base.no}{open && <em> needs your counts</em>}</td>
                  <td>{open ? input(missing, setMissing, "mcq", "Combination 3 MCQs") : base.mcq}</td>
                  <td>{open ? input(missing, setMissing, "short", "Combination 3 short questions") : base.short}</td>
                  <td>{base.long}</td>
                  <td><b>{ready(row) ? comboPages(row) : "–"}</b></td>
                  <td><button type="button" disabled={!ready(row)} onClick={() => onCombo(row)}>{on ? "Selected" : "Use"}</button></td>
                </tr>
              );
            })}
            {(() => {
              const row = { ...mine, mcq: mine.mcq ?? 0, short: mine.short ?? 0, long: mine.long ?? 0 };
              const on = combo?.marks === marks && combo?.no === "custom";
              return (
                <tr className={on ? "on" : ""}>
                  <td>Custom</td>
                  <td>{input(custom, setCustom, "mcq", "Custom MCQs")}</td>
                  <td>{input(custom, setCustom, "short", "Custom short questions")}</td>
                  <td>{input(custom, setCustom, "long", "Custom long questions")}</td>
                  <td><b>{ready(row) ? comboPages(row) : "–"}</b></td>
                  <td><button type="button" disabled={!ready(row)} onClick={() => onCombo(row)}>{on ? "Selected" : "Use"}</button></td>
                </tr>
              );
            })()}
          </tbody>
        </table>
      </div>
      {template && (
        <div className="combo-tabs combo-extra">
          <button type="button" className={config.patternId === template.id ? "on" : ""} onClick={() => onPattern(marks, template.id)}>
            Board-style template: {template.name}
          </button>
        </div>
      )}
    </div>
  );
}