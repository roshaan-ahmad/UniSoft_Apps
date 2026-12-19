// app/question-patterns.js — exam marks categories & selectable question patterns.
// Each pattern is a list of "questions"; each question carries its own parts,
// marks/part, and PHYSICAL PAGE allocation (independent of part count).
export const MARKS_CATEGORIES = [25, 30, 35, 40, 50, 60, 75, 85, 100];

const mcq = (count, perMark = 1, pages = 1) => ({ type: "mcq", label: "Q1", title: "Multiple Choice Questions", count, perMark, pages, compulsory: true });
const short = (num, parts, perMark, pages, attempt) => ({ type: "short", label: `Q${num}`, title: "Short Questions", parts, perMark, pages, attempt: attempt ?? parts, compulsory: !attempt || attempt === parts });
const long = (num, parts, perMark, pages, attempt) => ({ type: "long", label: `Q${num}`, title: "Long Questions", parts, perMark, pages, attempt: attempt ?? parts, compulsory: !attempt || attempt === parts });

/* ───────── configurable template object (used by the live preview AND the PDF renderer) ─────────
   Kept as separate concepts:  question count · parts per question · marks per part ·
   total marks (derived) · physical page allocation · answer-writing space (lineGap, mm). */
export const DEFAULT_MCQ_INSTRUCTION = "PLEASE CAREFULLY READ THE QUESTIONS FROM YOUR PAPER AND FILL THE CIRCLES AGAINST EACH";
export const DEFAULT_SHORT_INSTRUCTION = "Write the answer of each part in the space provided. Part labels and marks are printed on every page.";
export const makeTpl25 = () => ({
  id: "25-P", target: 25,
  mcq: { label: "Q1", title: "Multiple Choice Questions", count: 9, perMark: 1, instruction: DEFAULT_MCQ_INSTRUCTION },
  short: { label: "Q2", title: "Short Questions", parts: 8, perMark: 2, pages: 4, lineGap: 10, instruction: DEFAULT_SHORT_INSTRUCTION },
  long: null, // the 25-mark pattern never has a long question
});
export const cloneTpl = (t) => JSON.parse(JSON.stringify(t));
export const tplMarks = (t) => t.mcq.count * t.mcq.perMark + (t.short ? t.short.parts * t.short.perMark : 0);
export const tplBodyPages = (t) => (t.short ? Math.max(1, +t.short.pages || 1) : 0);
export const qTag = (label) => String(label || "").replace(/^Q\s*(\d+)$/i, "Q.$1");
export const roman = (n) => { let s = ""; for (const [v, r] of [[10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]]) while (n >= v) { s += r; n -= v; } return s; };
// Spread `parts` over `pages` physical pages without duplicating any part; pages past the last part are continuation pages.
export function splitParts(parts, pages) {
  const P = Math.max(1, Math.floor(+pages) || 1), n = Math.max(0, Math.floor(+parts) || 0), base = Math.floor(n / P), extra = n % P; let i = 0;
  return Array.from({ length: P }, (_, k) => { const c = base + (k < extra ? 1 : 0); const a = Array.from({ length: c }, (_, j) => i + j); i += c; return a; });
}
export function validateTpl(t) {
  const e = [];
  if (!(t.mcq.count >= 1)) e.push("MCQ count must be at least 1.");
  if (!(t.mcq.perMark >= 1)) e.push("Marks per MCQ must be at least 1.");
  if (t.short) {
    if (!(t.short.parts >= 1)) e.push("Short questions need at least 1 part.");
    if (!(t.short.perMark >= 1)) e.push("Marks per short part must be at least 1.");
    if (!(t.short.pages >= 1)) e.push("Short questions need at least 1 physical page.");
    if (t.short.pages > t.short.parts) e.push(`${t.short.pages} pages for ${t.short.parts} parts: the extra pages will be continuation pages of the last part.`);
  }
  return e;
}

export function questionMarks(q) {
  if (q.type === "mcq") return q.count * q.perMark;
  return (q.attempt ?? q.parts) * q.perMark;
}
export function patternMarks(pattern) { return pattern.questions.reduce((s, q) => s + questionMarks(q), 0); }
export function patternPages(pattern) { return pattern.questions.reduce((s, q) => s + q.pages, 0) + 2; } // +cover +mcq/award page
export function patternCounts(pattern) {
  const mcqQ = pattern.questions.filter((q) => q.type === "mcq")[0];
  const shorts = pattern.questions.filter((q) => q.type === "short");
  const longs = pattern.questions.filter((q) => q.type === "long");
  return {
    mcq: mcqQ?.count ?? 0,
    shortSets: shorts.length, shortParts: shorts.reduce((s, q) => s + q.parts, 0), shortPages: shorts.reduce((s, q) => s + q.pages, 0),
    longSets: longs.length, longParts: longs.reduce((s, q) => s + q.parts, 0), longPages: longs.reduce((s, q) => s + q.pages, 0),
    compulsory: pattern.questions.filter((q) => q.compulsory).length, optional: pattern.questions.filter((q) => !q.compulsory).length,
  };
}

// Build three curated patterns (A: MCQ+Short, B: +1 Long, C: +2 Long) for a marks total,
// plus a 'D' custom starting point the builder can freely edit.
function buildFor(total) {
  const mcqCount = Math.max(5, Math.round(total * 0.2));
  const mcqM = mcqCount; // 1 mark each
  const remA = total - mcqM;
  const shortSetsA = Math.max(2, Math.round(remA / 8));
  const partsEachA = Math.max(4, Math.round(remA / shortSetsA));
  const perMarkA = Math.max(1, Math.round(remA / (shortSetsA * partsEachA)));

  const A = { id: `${total}-A`, name: "MCQs + Short Questions", marks: total,
    questions: [mcq(mcqCount, 1, 1), ...Array.from({ length: shortSetsA }, (_, i) => short(2 + i, partsEachA, perMarkA, 4))] };

  const remB = total - mcqM - 5; // reserve 5 for one long question
  const shortSetsB = Math.max(1, Math.round(remB / 8));
  const partsEachB = Math.max(3, Math.round(remB / shortSetsB));
  const B = { id: `${total}-B`, name: "MCQs + Short + One Long Question", marks: total,
    questions: [mcq(mcqCount, 1, 1), ...Array.from({ length: shortSetsB }, (_, i) => short(2 + i, partsEachB, 1, 4)), long(2 + shortSetsB, 1, 5, 4)] };

  const remC = total - mcqM - 10;
  const shortSetsC = Math.max(1, Math.round(remC / 8));
  const partsEachC = Math.max(2, Math.round(remC / shortSetsC));
  const C = { id: `${total}-C`, name: "MCQs + Short + Two Long Questions", marks: total,
    questions: [mcq(mcqCount, 1, 1), ...Array.from({ length: shortSetsC }, (_, i) => short(2 + i, partsEachC, 1, 4)), long(2 + shortSetsC, 2, 5, 4, 1)] };

  const D = { id: `${total}-D`, name: "Fully Custom", marks: total, custom: true,
    questions: [mcq(mcqCount, 1, 1), short(2, 8, 1, 4), long(3, 2, 5, 4, 1)] };

  return [A, B, C, D];
}

// Predefined 25-mark pattern: 9 MCQs (9) + 8 short parts x 2 (16) = 25, Q2 on exactly 4 physical pages, NO long question.
const PATTERN_25 = { id: "25-P", name: "25 Marks — 9 MCQs + 8 Short Parts (No Long Questions)", marks: 25, predefined: true,
  questions: [mcq(9, 1, 1), short(2, 8, 2, 4)], tpl: makeTpl25() };

export const QUESTION_PATTERNS = Object.fromEntries(MARKS_CATEGORIES.map((m) => [m, m === 25 ? [PATTERN_25, ...buildFor(m)] : buildFor(m)]));

export function validatePattern(pattern) {
  const errors = [];
  const total = patternMarks(pattern);
  if (total !== pattern.marks) errors.push(`Marks mismatch: questions total ${total}, category is ${pattern.marks}.`);
  pattern.questions.forEach((q) => {
    if (q.pages < 1) errors.push(`${q.label}: physical pages must be at least 1.`);
    if (q.type !== "mcq" && (q.attempt ?? q.parts) > q.parts) errors.push(`${q.label}: attempt count cannot exceed parts.`);
    if (q.type === "mcq" && q.count < 1) errors.push("Q1: MCQ count must be at least 1.");
  });
  return errors;
}