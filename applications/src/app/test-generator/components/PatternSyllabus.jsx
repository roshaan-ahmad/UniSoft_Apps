"use client";
import { useState } from "react";
import {
  BUILT_IN,
  DEFAULT_MARKS,
  PATTERN_SUBJECTS,
  label,
  validatePattern,
} from "../marks-patterns.mjs";
import { useStored } from "./PaperTools";

const download = (name, data) => {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  Object.assign(document.createElement("a"), {
    href: url,
    download: name,
  }).click();
  URL.revokeObjectURL(url);
};

export function PatternPicker({ className, subject, selected, onApply }) {
  const [custom, save] = useStored("tg-patterns");
  const [total, setTotal] = useState(20);
  const [f, setF] = useState({
    mcq: 0,
    short: 0,
    long: 0,
    askShort: 0,
    askLong: 0,
  });
  const key = `${className}|${subject}`;
  const list = [
    ...(PATTERN_SUBJECTS.includes(subject) ? BUILT_IN : []),
    ...custom.filter((p) => p.key === key),
  ].filter((p) => p.total === total);
  const draft = { ...f, total };
  const check = validatePattern(draft);
  return (
    <div className="tg-settings-block">
      <h3>Marks pattern</h3>
      <p>
        MCQ {DEFAULT_MARKS.mcq}, Short {DEFAULT_MARKS.short}, Long{" "}
        {DEFAULT_MARKS.long} marks. Pick a total, then a paper layout.
      </p>
      <div className="tg-segment">
        {[15, 20, 25, 30, 35].map((t) => (
          <button
            type="button"
            key={t}
            aria-pressed={total === t}
            onClick={() => setTotal(t)}
          >
            {t} marks
          </button>
        ))}
      </div>
      {!list.length && (
        <p>
          No pattern for this class and subject yet. Add one from your approved
          scheme.
        </p>
      )}
      <div className="tg-patterns">
        {list.map((p) => {
          const v = validatePattern(p);
          return (
            <div key={p.id}>
              <button
                type="button"
                disabled={!v.valid}
                aria-pressed={selected === p.id}
                aria-label={label(p)}
                onClick={() => onApply(p)}
              >
                {[
                  ["MCQ", p.mcq, p.mcq],
                  ["Short", p.short, p.askShort],
                  ["Long", p.long, p.askLong],
                ]
                  .filter(([, n]) => n)
                  .map(([name, n, printed]) => (
                    <span key={name}>
                      <b>{n}</b>
                      {name}
                      {printed > n ? ` of ${printed}` : ""}
                    </span>
                  ))}
                <small>
                  {!v.valid
                    ? `Invalid: adds up to ${v.sum}`
                    : selected === p.id
                      ? "✓ Selected"
                      : `${p.total} marks`}
                </small>
              </button>
              {p.key && (
                <button
                  type="button"
                  className="tg-link"
                  onClick={() =>
                    window.confirm("Delete this pattern?") &&
                    save(custom.filter((x) => x.id !== p.id))
                  }
                >
                  Delete
                </button>
              )}
            </div>
          );
        })}
      </div>
      <details>
        <summary>Add your own pattern</summary>
        <div className="tg-form-grid">
          {[
            ["mcq", "MCQ"],
            ["short", "Short to attempt"],
            ["long", "Long to attempt"],
            ["askShort", "Short printed (choice)"],
            ["askLong", "Long printed (choice)"],
          ].map(([k, l]) => (
            <label className="tg-field" key={k}>
              {l}
              <input
                type="number"
                min="0"
                value={f[k]}
                onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })}
              />
            </label>
          ))}
        </div>
        <div className="tg-tool-row">
          <span>
            {check.valid
              ? "Valid."
              : `Total is ${check.sum}, needs ${total}. Printed counts cannot be below attempted counts.`}
          </span>
          <button
            type="button"
            disabled={!check.valid}
            onClick={() =>
              save([...custom, { ...draft, id: `my-${Date.now()}`, key }])
            }
          >
            Save pattern
          </button>
        </div>
      </details>
    </div>
  );
}

export function CoverageButtons({ chapters, selected, onSelect }) {
  const half = Math.ceil(chapters.length / 2);
  const same = (ids) =>
    ids.length > 0 &&
    ids.length === selected.length &&
    ids.every((id) => selected.includes(id));
  if (!chapters.length) return null;
  return (
    <div className="tg-segment">
      {[
        ["Complete book", chapters],
        ["First half", chapters.slice(0, half)],
        ["Second half", chapters.slice(half)],
      ].map(([l, list]) => {
        const ids = list.map((c) => c.id);
        return (
          <button
            type="button"
            key={l}
            aria-pressed={same(ids)}
            onClick={() => onSelect(ids)}
          >
            {l}
          </button>
        );
      })}
    </div>
  );
}

export function SyllabusManager({ own, chapters, onSave, onSelect }) {
  const [title, setTitle] = useState("");
  const [topics, setTopics] = useState("");
  const [message, setMessage] = useState("");
  async function restore(file) {
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data) || !data.every((c) => c.id && c.title))
        throw new Error();
      if (
        window.confirm(`Replace this syllabus with ${data.length} chapters?`)
      ) {
        onSave(data);
        onSelect([]);
      }
    } catch {
      setMessage("This is not a valid syllabus file.");
    }
  }
  return (
    <details className="tg-settings-block">
      <summary>Manage chapters for this class and subject</summary>
      {!own && chapters.length > 0 && (
        <p>
          The chapters shown now are unverified samples. Adding your own chapter
          replaces them.
        </p>
      )}
      <div className="tg-tool-form">
        <input
          placeholder="Chapter title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <input
          placeholder="Topics"
          value={topics}
          onChange={(e) => setTopics(e.target.value)}
        />
      </div>
      <div className="tg-tool-row">
        <button
          type="button"
          disabled={!title.trim()}
          onClick={() => {
            onSave([
              ...(own || []),
              {
                id: `c-${Date.now()}`,
                title: title.trim(),
                topics: topics.trim(),
              },
            ]);
            if (!own) onSelect([]);
            setTitle("");
            setTopics("");
          }}
        >
          Add chapter
        </button>
        <button
          type="button"
          disabled={!own?.length}
          onClick={() => download("syllabus.json", own)}
        >
          Export
        </button>
        <label>
          Import{" "}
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
      {message && <p role="alert">{message}</p>}
      {(own || []).map((c) => (
        <div className="tg-tool-row" key={c.id}>
          <span>{c.title}</span>
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`Delete "${c.title}"?`)) {
                onSave(own.filter((x) => x.id !== c.id));
                onSelect([]);
              }
            }}
          >
            Delete
          </button>
        </div>
      ))}
    </details>
  );
}
