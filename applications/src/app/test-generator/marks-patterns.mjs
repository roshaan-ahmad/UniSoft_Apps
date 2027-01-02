export const DEFAULT_MARKS = { mcq: 1, short: 2, long: 4 };
export const PATTERN_SUBJECTS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Computer Science",
];
export const TOTALS = [15, 20, 25, 30, 35];

export const CHOICE_MODES = [
  { id: "none", label: "Without choice" },
  { id: "short", label: "Choice in short questions" },
  { id: "long", label: "Choice in long questions" },
  { id: "both", label: "Choice in short and long" },
];

export const CATEGORIES = [
  { id: "mixed", label: "Objective + Subjective" },
  { id: "objective", label: "Objective only" },
  { id: "subjective", label: "Subjective only" },
];

const SECTIONS = [
  { type: "mcq", name: "MCQ", ask: null },
  { type: "short", name: "Short", ask: "askShort" },
  { type: "long", name: "Long", ask: "askLong" },
];

// [MCQ, Short, Long] = questions the student attempts
const RAW = {
  15: [
    [5, 5, 0], [7, 4, 0], [3, 4, 1], [5, 3, 1], [7, 2, 1],
    [3, 2, 2], [1, 3, 2], [15, 0, 0],
  ],
  20: [
    [4, 4, 2], [6, 5, 1], [8, 4, 1], [10, 5, 0], [8, 6, 0],
    [0, 6, 2], [0, 4, 3], [20, 0, 0], [0, 10, 0], [0, 0, 5],
  ],
  25: [
    [5, 6, 2], [5, 8, 1], [9, 6, 1], [5, 10, 0], [9, 8, 0],
    [5, 4, 3], [1, 6, 3], [25, 0, 0],
  ],
  30: [
    [8, 7, 2], [10, 6, 2], [12, 5, 2], [6, 6, 3], [8, 9, 1],
    [10, 10, 0], [0, 9, 3], [30, 0, 0], [0, 15, 0],
  ],
  35: [
    [7, 8, 3], [9, 7, 3], [11, 8, 2], [11, 6, 3], [5, 9, 3],
    [7, 10, 2], [15, 10, 0], [35, 0, 0],
  ],
};

const makeId = (p) => `p${p.total}-${p.mcq}-${p.short}-${p.long}`;

export const BUILT_IN = Object.entries(RAW).flatMap(([total, list]) =>
  list.map(([mcq, short, long]) => {
    const p = { total: Number(total), mcq, short, long };
    return { id: makeId(p), ...p };
  }),
);

// A pattern may carry its own marks, e.g. { marks: { long: 5 } }
export const marksFor = (p, marks = DEFAULT_MARKS) => ({ ...marks, ...p.marks });

// Adds extra printed questions. Total marks do not change.
export function withChoice(p, mode = "none", extra = {}) {
  const { askShort, askLong, ...base } = p;
  const out = { ...base, choice: mode };
  if ((mode === "short" || mode === "both") && p.short)
    out.askShort = p.short + (extra.short ?? Math.ceil(p.short * 0.6)); // 5 -> 8
  if ((mode === "long" || mode === "both") && p.long)
    out.askLong = p.long + (extra.long ?? 1); // 2 -> 3
  return out;
}

export function categoryOf(p) {
  if (p.mcq && (p.short || p.long)) return "mixed";
  return p.mcq ? "objective" : "subjective";
}

export function validatePattern(p, marks = DEFAULT_MARKS) {
  const m = marksFor(p, marks);
  const sum = p.mcq * m.mcq + p.short * m.short + p.long * m.long;
  const countsOk =
    [p.mcq, p.short, p.long].every((n) => Number.isInteger(n) && n >= 0) &&
    [
      [p.askShort, p.short],
      [p.askLong, p.long],
    ].every(([ask, n]) => !ask || (Number.isInteger(ask) && ask >= n));
  return {
    sum,
    difference: sum - p.total,
    valid: countsOk && p.total > 0 && sum === p.total,
  };
}

// Marks categorization: one row per section, ready for the paper header
export function breakdown(p, marks = DEFAULT_MARKS) {
  const m = marksFor(p, marks);
  return SECTIONS.filter((s) => p[s.type] > 0).map((s) => {
    const attempt = p[s.type];
    const printed = (s.ask && p[s.ask]) || attempt;
    const total = attempt * m[s.type];
    return {
      type: s.type,
      name: s.name,
      part: s.type === "mcq" ? "Objective" : "Subjective",
      attempt,
      printed,
      each: m[s.type],
      total,
      percent: Math.round((total / p.total) * 100),
      instruction:
        s.type === "mcq"
          ? `Choose the correct option. (${attempt} × ${m.mcq} = ${total})`
          : printed > attempt
            ? `Answer any ${attempt} of the following ${printed} questions. (${attempt} × ${m[s.type]} = ${total})`
            : `Answer all questions. (${attempt} × ${m[s.type]} = ${total})`,
    };
  });
}

export function partTotals(p, marks = DEFAULT_MARKS) {
  const out = { Objective: 0, Subjective: 0 };
  for (const row of breakdown(p, marks)) out[row.part] += row.total;
  return out;
}

export function filterPatterns({ total, category, choice = "none" } = {}, list = BUILT_IN) {
  return list
    .filter((p) => !total || p.total === total)
    .filter((p) => !category || categoryOf(p) === category)
    .filter(
      (p) =>
        choice === "none" ||
        ((choice === "long" || p.short > 0) && (choice === "short" || p.long > 0)),
    )
    .map((p) => withChoice(p, choice));
}

// All valid combinations for a custom total
export function suggestPatterns(total, marks = DEFAULT_MARKS) {
  const out = [];
  for (let long = 0; long * marks.long <= total; long++)
    for (let short = 0; short * marks.short + long * marks.long <= total; short++) {
      const rest = total - short * marks.short - long * marks.long;
      if (rest % marks.mcq) continue;
      const p = { total, mcq: rest / marks.mcq, short, long };
      out.push({ id: makeId(p), ...p });
    }
  return out;
}

// counts: questions available in the selected chapters, { mcq, short, long }
export function checkAvailability(p, counts) {
  const missing = SECTIONS.map((s) => ({
    type: s.type,
    need: (s.ask && p[s.ask]) || p[s.type],
    have: counts[s.type] || 0,
  })).filter((x) => x.have < x.need);
  return { ok: missing.length === 0, missing };
}

export const label = (p) =>
  SECTIONS.filter((s) => p[s.type])
    .map((s) => {
      const ask = s.ask && p[s.ask];
      return ask > p[s.type]
        ? `${p[s.type]}/${ask} ${s.name}`
        : `${p[s.type]} ${s.name}`;
    })
    .join(" + ");