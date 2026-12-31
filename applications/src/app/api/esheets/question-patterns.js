// app/question-patterns.js — exam marks categories & selectable question patterns.
// Each pattern is a list of "questions"; each question carries its own parts,
// marks/part, and PHYSICAL PAGE allocation (independent of part count).
export const MARKS_CATEGORIES = [25, 30, 35, 40, 50, 60, 75, 85, 100];

const mcq = (count, perMark = 1, pages = 1) => ({ type: "mcq", label: "Q1", title: "Multiple Choice Questions", count, perMark, pages, compulsory: true });
const short = (num, parts, perMark, pages, attempt) => ({ type: "short", label: `Q${num}`, title: "Short Questions", parts, perMark, pages, attempt: attempt ?? parts, compulsory: !attempt || attempt === parts });
const long = (num, parts, perMark, pages, attempt) => ({ type: "long", label: `Q${num}`, title: "Long Questions", parts, perMark, pages, attempt: attempt ?? parts, compulsory: !attempt || attempt === parts });

/* ───────── configurable template object (used by the live preview AND the PDF renderer) ─────────
   A template keeps these concepts independent, per question:
     question number (label) · question type · number of parts · part labels ·
     marks per MCQ / marks per subjective part · total marks per question (derived) ·
     physical page allocation · answer-writing space (lineGap, mm) · whether it needs an MCQ bubble grid.
   `shorts` and `longs` are ARRAYS of sections so a template can hold several short-question
   questions (Q2, Q3, Q4, …) and several long-question questions (Q5, Q6, Q7, …), each with its
   own independent parts / marks-per-part / page allocation. The 25-mark template has one short
   section and no long sections; the 60-mark template has three of each. */
export const DEFAULT_MCQ_INSTRUCTION = "PLEASE CAREFULLY READ THE QUESTIONS FROM YOUR PAPER AND FILL THE CIRCLES AGAINST EACH";
export const DEFAULT_SHORT_INSTRUCTION = "Write the answer of each part in the space provided. Part labels and marks are printed on every page.";
export const DEFAULT_LONG_INSTRUCTION = "Attempt both parts. Part labels and marks are printed on every page.";
const sec = (label, title, parts, perMark, pages, lineGap, instruction) => ({ label, title, parts, perMark, pages, lineGap, instruction });

export const makeTpl25 = () => ({
  id: "25-P", target: 25, rough: 1,
  mcq: { label: "Q1", title: "Multiple Choice Questions", count: 9, perMark: 1, instruction: DEFAULT_MCQ_INSTRUCTION },
  shorts: [sec("Q2", "Short Questions", 8, 2, 4, 10, DEFAULT_SHORT_INSTRUCTION)],
  longs: [], // the 25-mark pattern never has a long question
});
export const makeTpl60 = () => ({
  id: "60-P", target: 60, rough: 2,
  mcq: { label: "Q1", title: "Multiple Choice Questions", count: 12, perMark: 1, instruction: DEFAULT_MCQ_INSTRUCTION },
  shorts: [
    sec("Q2", "Short Questions", 8, 1, 2, 10, DEFAULT_SHORT_INSTRUCTION),
    sec("Q3", "Short Questions", 8, 1, 2, 10, DEFAULT_SHORT_INSTRUCTION),
    sec("Q4", "Short Questions", 8, 1, 2, 10, DEFAULT_SHORT_INSTRUCTION),
  ],
  longs: [
    sec("Q5", "Long Questions", 2, 4, 2, 18, DEFAULT_LONG_INSTRUCTION),
    sec("Q6", "Long Questions", 2, 4, 2, 18, DEFAULT_LONG_INSTRUCTION),
    sec("Q7", "Long Questions", 2, 4, 2, 18, DEFAULT_LONG_INSTRUCTION),
  ],
});
export const cloneTpl = (t) => JSON.parse(JSON.stringify(t));
// Defensive against any stale/partial shape (e.g. a template object saved to localStorage by an
// earlier version of this app, before `shorts`/`longs` became arrays) — always returns a well-formed
// template so the rest of the app never has to null-check tpl.shorts / tpl.longs itself.
export function normalizeTpl(t) {
  if (!t || typeof t !== "object") return null;
  const asArray = (v) => (Array.isArray(v) ? v : v && typeof v === "object" ? [v] : []);
  const fixSec = (s, i, fallbackLabel) => ({
    label: s?.label || fallbackLabel, title: s?.title || "Questions",
    parts: Math.max(1, +s?.parts || 1), perMark: Math.max(1, +s?.perMark || 1),
    pages: Math.max(1, +s?.pages || 1), lineGap: Math.max(5, +s?.lineGap || 10),
    instruction: s?.instruction || "",
  });
  const m = t.mcq || {};
  return {
    id: t.id || "custom", target: Math.max(1, +t.target || 0), rough: Math.max(0, +t.rough || 0),
    mcq: { label: m.label || "Q1", title: m.title || "Multiple Choice Questions", count: Math.max(1, +m.count || 1), perMark: Math.max(1, +m.perMark || 1), instruction: m.instruction || DEFAULT_MCQ_INSTRUCTION },
    shorts: asArray(t.shorts ?? t.short).map((s, i) => fixSec(s, i, `Q${2 + i}`)),
    longs: asArray(t.longs ?? t.long).map((s, i) => fixSec(s, i, `Q${2 + asArray(t.shorts ?? t.short).length + i}`)),
  };
}
const secMarks = (s) => s.parts * s.perMark;
export const tplMarks = (t) => { const n = normalizeTpl(t); return n ? n.mcq.count * n.mcq.perMark + n.shorts.reduce((s, q) => s + secMarks(q), 0) + n.longs.reduce((s, q) => s + secMarks(q), 0) : 0; };
export const tplBodyPages = (t) => { const n = normalizeTpl(t); return n ? n.shorts.reduce((s, q) => s + Math.max(1, +q.pages || 1), 0) + n.longs.reduce((s, q) => s + Math.max(1, +q.pages || 1), 0) : 0; };
export const qTag = (label) => String(label || "").replace(/^Q\s*(\d+)$/i, "Q.$1");
export const roman = (n) => { let s = ""; for (const [v, r] of [[10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]]) while (n >= v) { s += r; n -= v; } return s; };
export const alpha = (n) => String.fromCharCode(96 + n); // 1 -> a, 2 -> b, ...
export const partLabel = (kind, n) => (kind === "long" ? alpha(n) : roman(n));
// Spread `parts` over `pages` physical pages without duplicating any part; pages past the last part are continuation pages.
export function splitParts(parts, pages) {
  const P = Math.max(1, Math.floor(+pages) || 1), n = Math.max(0, Math.floor(+parts) || 0), base = Math.floor(n / P), extra = n % P; let i = 0;
  return Array.from({ length: P }, (_, k) => { const c = base + (k < extra ? 1 : 0); const a = Array.from({ length: c }, (_, j) => i + j); i += c; return a; });
}
function validateSection(s, kind) {
  const e = [];
  if (!(s.parts >= 1)) e.push(`${s.label}: needs at least 1 part.`);
  if (!(s.perMark >= 1)) e.push(`${s.label}: marks per part must be at least 1.`);
  if (!(s.pages >= 1)) e.push(`${s.label}: needs at least 1 physical page.`);
  if (s.pages > s.parts) e.push(`${s.label}: ${s.pages} pages for ${s.parts} parts — the extra pages will be continuation pages.`);
  return e;
}
export function validateTpl(rawT) {
  const t = normalizeTpl(rawT); if (!t) return [];
  const e = [];
  if (!(t.mcq.count >= 1)) e.push(`${t.mcq.label}: MCQ count must be at least 1.`);
  if (!(t.mcq.perMark >= 1)) e.push(`${t.mcq.label}: marks per MCQ must be at least 1.`);
  t.shorts.forEach((s) => e.push(...validateSection(s, "short")));
  t.longs.forEach((s) => e.push(...validateSection(s, "long")));
  const total = tplMarks(t);
  if (total !== t.target) e.push(`Total is ${total} marks, target is ${t.target} marks — adjust a question above.`);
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
// Predefined 60-mark pattern: 12 MCQs + three 8-part short questions (Q2–Q4) + three 2-part long questions (Q5–Q7).
const PATTERN_60 = { id: "60-P", name: "60 Marks — 12 MCQs + 3 Short Questions + 3 Long Questions", marks: 60, predefined: true,
  questions: [mcq(12, 1, 1), short(2, 8, 1, 2), short(3, 8, 1, 2), short(4, 8, 1, 2), long(5, 2, 4, 2), long(6, 2, 4, 2), long(7, 2, 4, 2)], tpl: makeTpl60() };

export const QUESTION_PATTERNS = Object.fromEntries(MARKS_CATEGORIES.map((m) => {
  if (m === 25) return [m, [PATTERN_25, ...buildFor(m)]];
  if (m === 60) return [m, [PATTERN_60, ...buildFor(m)]];
  return [m, buildFor(m)];
}));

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