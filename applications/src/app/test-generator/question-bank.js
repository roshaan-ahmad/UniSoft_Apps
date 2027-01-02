import physics9 from "./QuestionBank/Class9th/physics";
import physics10 from "./QuestionBank/Class10th/physics";
import chemistry10 from "./QuestionBank/Class10th/Chemistry";
import chemistryClass9 from "./QuestionBank/Class9th/chemistry";

const TYPES = { mcq: "MCQ", short: "Short", long: "Long" };

// titles: chapter names in order. Leave empty to show "Chapter 1", "Chapter 2"...
function load(bank, cls, subject, titles = [], first = 1) {
  const seen = new Map();

  for (const q of bank) {
    const type = TYPES[String(q.category).toLowerCase()];
    const text = String(q.question || "").trim();
    if (!type || !text) continue;

    const key = [text, ...[...(q.options || [])].sort()].join("|").toLowerCase();
    if (seen.has(key)) continue;

    seen.set(key, {
      ...q,
      id: `${cls}-${subject}-${q.category}-${key}`,
      text,
      type,
      chapter: Number(q.chapter),
      options: q.options || [],
      answer: q.answerKey || q.answer || "",
    });
  }

  const questions = [...seen.values()];
  const numbers = titles.length
    ? titles.map((_, i) => first + i)
    : [...new Set(questions.map((q) => q.chapter))].sort((a, b) => a - b);

  const syllabus = numbers.map((id, i) => ({
    id,
    title: titles[i] || `Chapter ${id}`,
    topics: `${questions.filter((q) => q.chapter === id).length} questions`,
  }));

  return { questions, syllabus };
}

// The key is "class|Subject", with the subject spelled as in the app.
export const BANK = {
  "9|Physics": load(physics9, 9, "Physics", [
    "Physical Quantities and Measurements",
    "Kinematics",
    "Dynamics",
    "Turning Effects of Forces",
    "Work, Energy and Power",
    "Mechanical Properties of Matter",
    "Thermal Properties of Matter",
    "Magnetism",
    "Nature of Science",
  ]),

    "9|Chemistry": load(chemistryClass9, 9, "Chemistry", [
    "States of Matter and Phase Changes",
    "Atomic Structure",
    "Chemical Bonding",
    "Stoichiometry",
    "Energetics",
    "Equilibria",
    "Acid Base Chemistry",
    "Periodic Table and Periodicity",
    "Group Properties and Elements",
    "Environmental Chemistry",
    "Hydrocarbons",
  ]),

  "10|Physics": load(physics10, 10, "Physics", [
    "Thermal Properties of Matter",
    "Heat Transfer",
    "Waves",
    "Sound",
    "Light and Optics",
    "Electrostatics",
    "Current Electricity",
    "Electromagnetism",
    "Electromagnetic Induction",
    "Electronics",
    "Nuclear Physics",
    "Environmental Physics",
  ], 10),

  "10|Chemistry": load(chemistry10, 10, "Chemistry", [
    "States of Matter",
    "Stoichiometry",
    "Electrochemistry",
    "Reaction Kinetics",
    "Acids, Bases and Salts",
    "Oxides and Ammonia",
    "Water",
    "Organic Chemistry",
    "Hydrocarbons",
    "Alcohols",
    "Carboxylic Acids",
    "Biochemistry",
    "Polymers",
  ], 14),
};