"use client";
import { useState } from "react";
import { comboPages, isComplete, tableFor, setFor, mathMarks, validateCombo } from "./combinations";
import { QUESTION_PATTERNS } from "./question-patterns";

const CLASSES = ["9", "10", "11", "12"];
const SCIENCE = ["Physics", "Chemistry", "Biology", "Mathematics", "Computer Science"];
const count = (v) => (v === "" ? null : Math.min(100, Math.max(0, Math.floor(+v))));
const EMPTY = { mcq: "", short: "", long: "" };

export default function MarksTemplateLibrary({ config, onSetup, onCombo, onClear, onFlp, onPattern }) {
  const { combo } = config;
  const [picked, setMarks] = useState(combo?.marks || 20);
  const table = tableFor(config.subject), math = setFor(config.subject) === "math";
  const marksList = Object.keys(table).map(Number);
  const marks = table[picked] ? picked : marksList[0];
  const [missing, setMissing] = useState(EMPTY);
  const [custom, setCustom] = useState(EMPTY);
  const list = table[marks];
  const templates = math ? [] : [25, 60].map((m) => ({ m, p: QUESTION_PATTERNS[m].find((x) => x.predefined) }));
  const toRow = (v, extra) => ({ ...extra, mcq: count(v.mcq), short: count(v.short), long: count(v.long), marks, set: setFor(config.subject) });
  const ready = (r) => !validateCombo(r, config.subject);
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
      {tabs(SCIENCE, config.subject, (s) => { setCustom(EMPTY); onSetup({ subject: s }); })}

      <h4>Full-length paper (FLP)</h4>
      {tabs(["26", "34"], flp, onFlp, (n) => `FLP: ${n} sheets`)}

      <h4>Test by total marks</h4>
      {math && <p>Each MCQ is 1 mark, each short question 2 marks and each long question 5 marks.</p>}
      <p>Pages = MCQs ÷ 20 (round up) + short questions ÷ 2 (round up) + long questions × 2.</p>
      {tabs(marksList, marks, (m) => { setMarks(m); setCustom(EMPTY); }, (m) => `${m} marks`)}
      <div className="combo-scroll">
        <table>
          <thead><tr><th>No.</th><th>MCQs</th><th>Short</th><th>Long</th><th>Pages</th><th /></tr></thead>
          <tbody>
            {list.map((base) => {
              const open = base.mcq === null;
              const row = open ? toRow({ ...missing, long: base.long }, { no: base.no }) : { ...base, marks, set: setFor(config.subject) };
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
                  <td><b>{ready(row) ? comboPages(row) : "–"}</b>{math && !ready(row) && isComplete(row) && comboPages(row) > 0 && <em> {mathMarks(row)} of {marks} marks</em>}</td>
                  <td><button type="button" disabled={!ready(row)} onClick={() => onCombo(row)}>{on ? "Selected" : "Use"}</button></td>
                </tr>
              );
            })()}
          </tbody>
        </table>
      </div>
      {combo && (
        <dl className="combo-summary">
          {[["MCQs", combo.mcq], ["Short questions", combo.short], ["Long questions", combo.long], ["Total marks", math ? mathMarks(combo) : combo.marks], ["E-Sheet pages", comboPages(combo)]].map(([k, v]) => (
            <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
      )}
      {templates.length > 0 && (
        <div className="combo-tabs combo-extra">
          {templates.map(({ m, p }) => (
            <button key={p.id} type="button" className={config.patternId === p.id ? "on" : ""} onClick={() => onPattern(m, p.id)}>Board-style template: {p.name}</button>
          ))}
        </div>
      )}
    </div>
  );
}