const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export const SYLLABI = {
  ...Object.fromEntries(range(10, 21).map((c) => [`Chapter ${c}`, [c]])),
  "Term 1": range(10, 13),
  "Term 2": range(10, 16),
  "First Half": range(10, 15),
  "Second Half": range(16, 21),
  "Full Book": range(10, 21),
};

// Number of questions to print. In the 60-mark paper students attempt
// 5 of 8 short questions per group, and 2 of 3 long questions.
export const PATTERNS = {
  30: { mcq: 8, short: 7, long: 2 },
  60: { mcq: 12, short: 24, long: 6 }, // long = 3 questions with parts (a) and (b)
};

const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const keyOf = (q) =>
  [q.question, ...[...(q.options ?? [])].sort()].join("|").toLowerCase();

// Removes repeats and gives each question an id that never changes
export function uniqueQuestions(bank) {
  const map = new Map();
  for (const q of bank) {
    const key = keyOf(q);
    if (!map.has(key)) map.set(key, { ...q, id: `${q.chapter}-${q.category}-${key}` });
  }
  return [...map.values()];
}

// Takes one question from each chapter in turn, so chapters are covered evenly
function pick(pool, count) {
  const groups = shuffle([...new Set(pool.map((q) => q.chapter))]).map((c) =>
    shuffle(pool.filter((q) => q.chapter === c))
  );
  const result = [];
  while (result.length < count && groups.some((g) => g.length)) {
    for (const g of groups) {
      if (g.length && result.length < count) result.push(g.pop());
    }
  }
  return result;
}

export function buildPaper(bank, syllabus, totalMarks) {
  const chapters = SYLLABI[syllabus];
  const pattern = PATTERNS[totalMarks];
  const pool = uniqueQuestions(bank).filter((q) => chapters.includes(q.chapter));
  const of = (category) => pool.filter((q) => q.category === category);
  return {
    mcq: pick(of("mcq"), pattern.mcq),
    short: pick(of("short"), pattern.short),
    long: pick(of("long"), pattern.long),
  };
}