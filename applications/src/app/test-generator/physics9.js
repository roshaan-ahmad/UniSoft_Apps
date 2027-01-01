import bank from "./QuestionBank/Class10th/physics";

const TYPES = { mcq: "MCQ", short: "Short", long: "Long" };
const seen = new Map();

for (const q of bank) {
  const key = q.question.trim().toLowerCase();
  if (seen.has(key)) continue;
  seen.set(key, {
    ...q,
    id: `p10-${q.category}-${key}`, // stays the same after a reload
    text: q.question,
    type: TYPES[q.category],
    options: q.options || [],
  });
}

export const PHYSICS_10 = [...seen.values()];

export const PHYSICS_10_SYLLABUS = [
  "Thermal Properties of Matter", "Heat Transfer", "Waves", "Sound",
  "Light and Optics", "Electrostatics", "Current Electricity", "Electromagnetism",
  "Electromagnetic Induction", "Electronics", "Nuclear Physics", "Environmental Physics",
].map((title, i) => ({ id: i + 10, title, topics: "" }));