"use client";
import { useState } from "react";
import { COMBINATIONS, comboPages, isComplete } from "./combinations";

export default function CombinationPicker({ combo, className, onPick, onClear }) {
  const [marks, setMarks] = useState(combo?.marks || 20);
  const [cls, setCls] = useState(className === "9" ? "9" : "10");
  const [missing, setMissing] = useState({ mcq: "", short: "" });
  const pick = (row, k = cls) => onPick({ ...row, marks }, k);
  const num = (v) => (v === "" ? null : Math.min(60, Math.max(0, Math.floor(+v))));
  return (
    <div className="combo-panel">
      <h3>Physics Matric test combinations</h3>
      <p>Pages = MCQs ÷ 20 (round up) + short questions ÷ 2 (round up) + long questions × 2.</p>
      <div className="combo-tabs">
        {["9", "10"].map((k) => (
          <button key={k} type="button" className={k === cls ? "on" : ""} onClick={() => { setCls(k); if (combo) onPick(combo, k); }}>{k}th class</button>
        ))}
        <span />
        {Object.keys(COMBINATIONS).map((m) => (
          <button key={m} type="button" className={+m === marks ? "on" : ""} onClick={() => setMarks(+m)}>{m} marks</button>
        ))}
      </div>
      <div className="combo-scroll">
        <table>
          <thead><tr><th>No.</th><th>MCQs</th><th>Short</th><th>Long</th><th>Pages</th><th /></tr></thead>
          <tbody>
            {COMBINATIONS[marks].map((base) => {
              const open = base.mcq === null;
              const row = open ? { ...base, mcq: num(missing.mcq), short: num(missing.short) } : base;
              const ready = isComplete(row) && comboPages(row) > 0;
              const on = combo?.marks === marks && combo?.no === row.no;
              const input = (key, label) => (
                <input type="number" min="0" max="60" placeholder="?" aria-label={`Combination 3 ${label}`} value={missing[key]} onChange={(e) => { setMissing({ ...missing, [key]: e.target.value }); if (on) onClear(); }} />
              );
              return (
                <tr key={row.no} className={on ? "on" : ""}>
                  <td>{row.no}{open && <em> needs your counts</em>}</td>
                  <td>{open ? input("mcq", "MCQs") : row.mcq}</td>
                  <td>{open ? input("short", "short questions") : row.short}</td>
                  <td>{row.long}</td>
                  <td><b>{ready ? comboPages(row) : "–"}</b></td>
                  <td><button type="button" disabled={!ready} onClick={() => pick(row)}>{on ? "Selected" : "Use"}</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {combo && <button type="button" className="combo-clear" onClick={onClear}>Stop using this combination</button>}
    </div>
  );
}
