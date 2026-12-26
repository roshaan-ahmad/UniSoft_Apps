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