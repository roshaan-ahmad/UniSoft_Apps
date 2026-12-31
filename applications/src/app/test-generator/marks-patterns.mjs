export const DEFAULT_MARKS = { mcq: 1, short: 2, long: 5 };
export const PATTERN_SUBJECTS = ["Mathematics", "Physics", "Chemistry", "Biology", "Computer Science"];
// [MCQ, Short, Long]
const RAW = {
  20: [[5,5,1],[6,7,0],[10,5,0],[4,3,2],[0,5,3],[20,0,0],[0,10,0],[0,0,4]],
  25: [[5,5,2],[6,7,1],[4,8,1],[10,5,1],[5,10,0],[0,10,1],[0,5,3],[25,0,0],[0,0,5]],
  30: [[5,10,1],[6,7,2],[8,6,2],[5,5,3],[10,5,2],[4,8,2],[10,10,0],[16,7,0],[0,10,2],[0,5,4],[30,0,0],[0,15,0],[0,0,6]],
};
export const BUILT_IN = Object.entries(RAW).flatMap(([total, list]) => list.map(([mcq, short, long]) => ({ id: `p${total}-${mcq}-${short}-${long}`, total: Number(total), mcq, short, long })));
// askShort / askLong: questions printed when the student has a choice. Marks count attempted questions only.
export function validatePattern(p, marks = DEFAULT_MARKS) {
  const sum = p.mcq * marks.mcq + p.short * marks.short + p.long * marks.long;
  const countsOk = [p.mcq, p.short, p.long].every((n) => Number.isInteger(n) && n >= 0) && (!p.askShort || p.askShort >= p.short) && (!p.askLong || p.askLong >= p.long);
  return { sum, difference: sum - p.total, valid: countsOk && p.total > 0 && sum === p.total };
}
export const label = (p) => [[p.mcq, "MCQ"], [p.short, "Short"], [p.long, "Long"]].filter(([n]) => n).map(([n, t]) => `${n} ${t}`).join(" + ");