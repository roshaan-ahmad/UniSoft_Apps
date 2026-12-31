export const CLASSES = ["9", "10", "11", "12"];
export const SUBJECTS_BY_CLASS = {
  "9": ["English", "Urdu", "Islamiyat", "Al-Quran", "Mathematics", "Physics", "Chemistry", "Biology", "Computer Science"],
  "10": ["English", "Urdu", "Pakistan Studies", "Al-Quran", "Mathematics", "Physics", "Chemistry", "Biology", "Computer Science"],
  "11": ["English", "Urdu", "Islamiyat", "Al-Quran", "Mathematics", "Physics", "Chemistry", "Biology", "Computer Science"],
  "12": ["English", "Urdu", "Pakistan Studies", "Al-Quran", "Mathematics", "Physics", "Chemistry", "Biology", "Computer Science"],
};
export const SUBJECTS = [...new Set(Object.values(SUBJECTS_BY_CLASS).flat())];
export const MARKS_OPTIONS = [15, 20, 25, 30, 35, 40, 50, 60, 75, 85, 100];
export const SAMPLE_SYLLABUS = {
  Physics: [
    { id: "1", title: "Physical Quantities and Measurement", topics: "Units, instruments, significant figures" },
    { id: "2", title: "Kinematics", topics: "Motion, speed, velocity, acceleration" },
    { id: "3", title: "Dynamics", topics: "Force, inertia, Newton's laws" },
    { id: "4", title: "Turning Effect of Forces", topics: "Torque, equilibrium, centre of gravity" },
    { id: "5", title: "Gravitation", topics: "Universal law, gravitational field" },
  ],
  Mathematics: [
    { id: "1", title: "Real Numbers", topics: "Number systems and properties" },
    { id: "2", title: "Sets and Functions", topics: "Set operations and functions" },
    { id: "3", title: "Algebra", topics: "Expressions and equations" },
  ],
};
export const SAMPLE_QUESTIONS = {
  Physics: [
    { id: "phy-m1", chapter: "1", type: "MCQ", marks: 1, text: "Which physical quantity is measured in newtons?", options: ["Mass", "Force", "Energy", "Power"], sample: true },
    { id: "phy-m2", chapter: "1", type: "MCQ", marks: 1, text: "The SI unit of work is:", options: ["Watt", "Joule", "Newton", "Pascal"], sample: true },
    { id: "phy-s1", chapter: "2", type: "Short", marks: 2, text: "Define displacement and distinguish it from distance.", sample: true },
    { id: "phy-s2", chapter: "3", type: "Short", marks: 2, text: "State Newton's first law of motion.", sample: true },
    { id: "phy-l1", chapter: "3", type: "Long", marks: 5, text: "Explain the relationship between force, mass and acceleration with a suitable example.", sample: true },
  ],
  Mathematics: [
    { id: "math-m1", chapter: "1", type: "MCQ", marks: 1, text: "The value of 2² is:", options: ["2", "4", "6", "8"], sample: true },
    { id: "math-s1", chapter: "3", type: "Short", marks: 2, text: "Factorize x² − 9.", sample: true },
    { id: "math-l1", chapter: "3", type: "Long", marks: 5, text: "Solve the given quadratic equation and verify the roots. (Sample question.)", sample: true },
  ],
};

SAMPLE_QUESTIONS["Computer Science"] = [
 {
  "id": "cs-0",
  "type": "MCQ",
  "marks": 1,
  "text": "Which keyword is used in Python to start a conditional block?",
  "options": [
   "for",
   "if",
   "def",
   "while"
  ],
  "answer": "if",
  "sample": true
 },
 {
  "id": "cs-1",
  "type": "MCQ",
  "marks": 1,
  "text": "Which loop repeats a block of code as long as a condition is true?",
  "options": [
   "if",
   "else",
   "while",
   "break"
  ],
  "answer": "while",
  "sample": true
 },
 {
  "id": "cs-2",
  "type": "MCQ",
  "marks": 1,
  "text": "In Python, a list is enclosed within:",
  "options": [
   "( )",
   "{ }",
   "[ ]",
   "< >"
  ],
  "answer": "[ ]",
  "sample": true
 },
 {
  "id": "cs-3",
  "type": "MCQ",
  "marks": 1,
  "text": "What is the output of list(range(3))?",
  "options": [
   "[1, 2, 3]",
   "[0, 1, 2]",
   "[0, 1, 2, 3]",
   "[1, 2]"
  ],
  "answer": "[0, 1, 2]",
  "sample": true
 },
 {
  "id": "cs-4",
  "type": "MCQ",
  "marks": 1,
  "text": "The process of finding and fixing errors in a program is called:",
  "options": [
   "Compiling",
   "Debugging",
   "Executing",
   "Looping"
  ],
  "answer": "Debugging",
  "sample": true
 },
 {
  "id": "cs-5",
  "type": "Short",
  "marks": 2,
  "text": "Define the if-else statement in Python.",
  "options": [],
  "answer": "",
  "sample": true
 },
 {
  "id": "cs-6",
  "type": "Short",
  "marks": 2,
  "text": "What is meant by a while loop? Give an example.",
  "options": [],
  "answer": "",
  "sample": true
 },
 {
  "id": "cs-7",
  "type": "Short",
  "marks": 2,
  "text": "What is meant by a nested loop? Give its syntax and an example.",
  "options": [],
  "answer": "",
  "sample": true
 },
 {
  "id": "cs-8",
  "type": "Short",
  "marks": 2,
  "text": "Differentiate between unit testing and integration testing.",
  "options": [],
  "answer": "",
  "sample": true
 },
 {
  "id": "cs-9",
  "type": "Short",
  "marks": 2,
  "text": "Write a note on debugging and some common debugging techniques.",
  "options": [],
  "answer": "",
  "sample": true
 },
 {
  "id": "cs-10",
  "type": "Short",
  "marks": 2,
  "text": "Explain the range() function with appropriate examples.",
  "options": [],
  "answer": "",
  "sample": true
 },
 {
  "id": "cs-11",
  "type": "Short",
  "marks": 2,
  "text": "What is the purpose of testing a computer program?",
  "options": [],
  "answer": "",
  "sample": true
 },
 {
  "id": "cs-12",
  "type": "Long",
  "marks": 4,
  "text": "Write a Python program using a loop that prints all odd numbers between 1 to 20.",
  "options": [],
  "answer": "",
  "sample": true
 },
 {
  "id": "cs-13",
  "type": "Long",
  "marks": 4,
  "text": "Explain common list operations in Python with examples.",
  "options": [],
  "answer": "",
  "sample": true
 }
];
