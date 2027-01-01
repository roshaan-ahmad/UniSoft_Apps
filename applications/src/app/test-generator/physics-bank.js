import class9 from "./QuestionBank/Class9th/physics";
import class10 from "./QuestionBank/Class10th/physics";

const TYPES = { mcq: "MCQ", short: "Short", long: "Long" };

function load(bank, cls, firstChapter, titles) {
  const seen = new Map();
  for (const q of bank) {
    const type = TYPES[String(q.category).toLowerCase()];
    const text = String(q.question || "").trim();
    if (!type || !text) continue;
    // Options are part of the key, so MCQs with the same wording both stay
    const key = [text, ...[...(q.options || [])].sort()].join("|").toLowerCase();
    if (seen.has(key)) continue;
    seen.set(key, { ...q, id: `p${cls}-${q.category}-${key}`, text, type, chapter: Number(q.chapter), options: q.options || [], answer: q.answerKey || q.answer || "" });
  }
  const questions = [...seen.values()];
  const syllabus = titles.map((title, i) => {
    const id = firstChapter + i;
    return { id, title, topics: `${questions.filter((q) => q.chapter === id).length} questions` };
  });
  return { questions, syllabus };
}

export const PHYSICS = {
  "9": load(class9, 9, 1, [
    "Physical Quantities and Measurements", "Kinematics", "Dynamics", "Turning Effects of Forces", "Work, Energy and Power",
    "Mechanical Properties of Matter", "Thermal Properties of Matter", "Magnetism", "Nature of Science",
  ]),
  "10": load(class10, 10, 10, [
    "Thermal Properties of Matter", "Heat Transfer", "Waves", "Sound", "Light and Optics", "Electrostatics",
    "Current Electricity", "Electromagnetism", "Electromagnetic Induction", "Electronics", "Nuclear Physics", "Environmental Physics",
  ]),
};