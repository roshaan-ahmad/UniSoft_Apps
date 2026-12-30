// Science test combinations, Matric and Intermediate (classes 9 to 12). One source for the picker, preview, page count and PDF.
const rows = (list) => list.map(([mcq, short, long], i) => ({ no: i + 1, mcq, short, long }));
export const COMBINATIONS = {
  20: rows([[5,5,1],[6,7,0],[10,5,0],[20,0,0],[0,10,0],[0,0,4]]),
  25: rows([[6,7,1],[4,6,2],[6,5,2],[4,8,1],[6,7,1],[10,10,0],[8,12,0],[25,0,0],[0,13,0],[0,0,5]]),
  // No. 3 is unreadable in the handwritten notes: null = the user must enter it.
  30: rows([[5,8,3],[8,6,3],[null,null,2],[5,10,1],[10,8,2],[6,7,2],[10,10,0],[16,7,0],[30,0,0],[0,15,0],[0,0,6],[0,0,5]]),
  35: rows([[5,10,2],[10,10,1],[5,5,4],[15,5,2],[25,5,0],[15,10,0],[5,15,0],[0,15,1],[0,10,3],[0,5,5]]),
};
export const isComplete = (c) => [c.mcq, c.short, c.long].every((n) => Number.isInteger(n) && n >= 0);
export const comboPages = (c) => Math.ceil(c.mcq / 20) + Math.ceil(c.short / 2) + c.long * 2;

// Question numbers run in order over the sections that exist.
export function comboQuestions(c) {
  let q = 1;
  const mcq = c.mcq ? q++ : null, short = c.short ? q++ : null;
  return { mcq, short, longs: Array.from({ length: c.long }, () => q++) };
}

// One entry per physical page. Question types never share a page.
export function comboPlan(c) {
  const q = comboQuestions(c), plan = [];
  for (let i = 0; i < Math.ceil(c.mcq / 20); i++) plan.push({ t: "cmcq", i, from: i * 20, count: Math.min(20, c.mcq - i * 20), q: q.mcq });
  for (let i = 0; i < c.short; i += 2) plan.push({ t: "cshort", from: i, count: Math.min(2, c.short - i), q: q.short });
  q.longs.forEach((n) => [1, 2].forEach((k) => plan.push({ t: "clong", q: n, k })));
  return plan;
}

/* Mathematics: its own table and marking scheme (MCQ 1, short 2, long 5). */
export const MATH_SCHEME = { mcq: 1, short: 2, long: 5 };
export const MATH_COMBINATIONS = {
  40: rows([[10,10,2],[15,10,1],[10,5,4],[20,5,2],[30,5,0],[20,10,0],[10,15,0],[0,15,2],[0,10,4],[0,5,6]]),
  50: rows([[10,10,4],[20,10,2],[10,5,6],[30,5,2],[40,5,0],[30,10,0],[10,20,0],[0,15,4],[0,10,6],[0,5,8]]),
  60: rows([[10,10,6],[20,10,4],[10,5,8],[30,5,4],[50,5,0],[40,10,0],[20,20,0],[0,15,6],[0,10,8],[0,5,10]]),
  75: rows([[5,10,10],[10,10,9],[5,5,12],[15,5,10],[65,5,0],[55,10,0],[45,15,0],[0,15,9],[0,10,11],[0,5,13]]),
};
export const setFor = (subject) => (subject === "Mathematics" ? "math" : "science");
export const tableFor = (subject) => (setFor(subject) === "math" ? MATH_COMBINATIONS : COMBINATIONS);
export const mathMarks = (c) => c.mcq * MATH_SCHEME.mcq + c.short * MATH_SCHEME.short + c.long * MATH_SCHEME.long;
export const comboFits = (c, subject) => (c.set || "science") === setFor(subject);
// Returns "" when the combination can be generated, otherwise the reason it can't.
export function validateCombo(c, subject) {
  if (!isComplete(c) || comboPages(c) === 0) return "Enter the question counts first.";
  if (!comboFits(c, subject)) return "This combination belongs to another subject.";
  if (setFor(subject) === "math" && mathMarks(c) !== c.marks) return `Questions total ${mathMarks(c)} marks, not ${c.marks}.`;
  return "";
}