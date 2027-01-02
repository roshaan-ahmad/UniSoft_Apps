"use client";

import { useEffect, useState } from "react";
import { Loader } from "./components/Loader";
import { usePapers } from "./components/usePapers";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  CircleHelp,
  Download,
  FileText,
  RefreshCw,
  Settings2,
  Shuffle,
  Sparkles,
  UserRound,
  WandSparkles,
  X,
} from "lucide-react";
import {
  CLASSES,
  SUBJECTS_BY_CLASS,
  SAMPLE_SYLLABUS,
  SAMPLE_QUESTIONS,
  MARKS_OPTIONS,
} from "./question-patterns";
import { PaperPreview, paperTotal } from "./components/PaperPreview";
import {
  BankManager,
  SavedPapers,
  SubjectIcon,
  shuffle,
  useStored,
} from "./components/PaperTools";
import {
  CoverageButtons,
  PatternPicker,
  SyllabusManager,
} from "./components/PatternSyllabus";
import { DEFAULT_MARKS } from "./marks-patterns.mjs";
import { Portal } from "./components/Portal";
import "./test-generator.css";
import { useBank } from "./components/useBank";
import { QuestionPicker } from "./components/QuestionPicker";

const STEPS = [
  "Class",
  "Subject",
  "Syllabus",
  "Selection",
  "Advanced",
  "Generate",
  "Export",
];
const INITIAL = {
  className: "9",
  subject: "",
  chapters: [],
  selectionMode: "random",
  totalMarks: 25,
  duration: 45,
  title: "Class Test",
  date: new Date().toISOString().slice(0, 10),
  difficulty: "Balanced",
  choice: "with",
  questionTypes: ["MCQ", "Short", "Long"],
  mcqCount: 5,
  shortCount: 7,
  longCount: 2,
  schoolName: "UniSoft School & Academy",
  tagline: "Learn Beyond Horizon",
  topic: "",
  shortAttempt: 6,
  longAttempt: 2,
  phone: "",
  teacherName: "",
  examSession: "",
  instructions: "Read all questions carefully.",
  watermark: "",
  logo: "",
  showStudentFields: true,
  showDate: true,
};

export default function Page() {
  return <><Loader /><Portal Generator={TestGenerator} /></>;
}

function TestGenerator({ user, initialPaper, onEvent }) {
  const [step, setStep] = useState(0);
  const [config, setConfig] = useState(INITIAL);
  const [questions, setQuestions] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [notice, setNotice] = useState("");
  const [generated, setGenerated] = useState(false);
  const [myBank, saveBank] = useStored("tg-bank");
  const [papers, savePapers] = usePapers();
  const [theme, setTheme] = useStored("tg-theme");
  const dark = theme[0] === "dark";
  const [showKey, setShowKey] = useState(false);
  const update = (key, value) =>
    setConfig((current) => ({ ...current, [key]: value }));
  const subjects = (SUBJECTS_BY_CLASS[config.className] || []).filter(
    (s) => user.role !== "teacher" || user.subjects.includes(s),
  );
  const classes = CLASSES.filter((c) => user.role !== "teacher" || !user.classes || user.classes.includes(c));
useEffect(() => { if (classes.length && !classes.includes(config.className)) setClass(classes[0]); }, [classes.join(), config.className]);
  useEffect(() => {
    if (initialPaper) openPaper(initialPaper);
  }, []);
  useEffect(() => {
    if (questions.length) update("totalMarks", paperTotal(config, questions));
  }, [
    questions,
    config.mcqMarks,
    config.shortMarks,
    config.longMarks,
    config.shortAttempt,
    config.longAttempt,
    config.choice,
  ]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 3000);
    return () => clearTimeout(t);
  }, [notice]);
  const [problem, setProblem] = useState(null);
  useEffect(() => {
    setProblem(null);
  }, [step, config]);
  const [lastAction, setLastAction] = useState("");
  useEffect(() => {
    (document.querySelector(".tg-portal") || document.body).scrollIntoView({
      block: "start",
    });
  }, [step]);
  const [syllabi, saveSyllabi] = useStored("tg-syllabus");
  const syllabusKey = `${config.className}|${config.subject}`;
  const ownSyllabus = syllabi.find((x) => x.key === syllabusKey)?.chapters;
    const physics = useBank(config.className, config.subject);
    useEffect(() => { const s = physics?.school; if (s) setConfig((c) => ({ ...c, schoolName: s.name, logo: s.logo || c.logo })); }, [physics?.school?.name, physics?.school?.logo]);
  const syllabus = ownSyllabus?.length
    ? ownSyllabus
    : physics?.syllabus || SAMPLE_SYLLABUS[config.subject] || [];
  const bank = [
    ...(physics?.questions || SAMPLE_QUESTIONS[config.subject] || []),
    ...myBank.filter(
      (q) => q.className === config.className && q.subject === config.subject,
    ),
  ];
  const inChapters = (c) => config.chapters.map(String).includes(String(c));
  function saveSyllabus(chapters) {
    if (
      !saveSyllabi([
        ...syllabi.filter((x) => x.key !== syllabusKey),
        { key: syllabusKey, chapters },
      ])
    )
      setNotice("Could not save the syllabus.");
  }
  function applyPattern(p) {
    setConfig((c) => ({
      ...c,
      patternId: p.id,
      totalMarks: p.total,
      mcqCount: p.mcq,
      shortCount: p.askShort || p.short,
      longCount: p.askLong || p.long,
      shortAttempt: p.short,
      longAttempt: p.long,
      choice: p.askShort > p.short || p.askLong > p.long ? "with" : "without",
      mcqMarks: DEFAULT_MARKS.mcq,
      shortMarks: DEFAULT_MARKS.short,
      longMarks: DEFAULT_MARKS.long,
    }));
  }
  // const bank = [...(isPhysics10 ? PHYSICS_10 : SAMPLE_QUESTIONS[config.subject] || []), ...myBank.filter((q) => q.className === config.className && q.subject === config.subject)];
  // const listed = bank.filter((q) => !config.chapters.length || inChapters(q.chapter));
  const selectedQuestions = bank.filter((q) => selectedIds.includes(q.id));

  function setClass(value) {
    setConfig((c) => ({
      ...c,
      className: value,
      subject: "",
      chapters: [],
      patternId: null,
    }));
    setSelectedIds([]);
    setQuestions([]);
    setGenerated(false);
  }
  function setSubject(value) {
    setConfig((c) => ({ ...c, subject: value, chapters: [], patternId: null }));
    setSelectedIds([]);
    setQuestions([]);
    setGenerated(false);
  }
  function toggleChapter(id) {
    update(
      "chapters",
      config.chapters.includes(id)
        ? config.chapters.filter((x) => x !== id)
        : [...config.chapters, id],
    );
  }
  function toggleQuestion(id) {
    setSelectedIds((ids) =>
      ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
    );
  }
  function generate(partial) {
    setProblem(null);
    let output = [];
    if (config.selectionMode === "self") {
      output = selectedQuestions;
    } else {
      const pool = bank.filter(
        (q, i) =>
          (!config.chapters.length || inChapters(q.chapter)) &&
          bank.findIndex((x) => x.id === q.id) === i,
      );
      const missing = [
        ["MCQ", config.mcqCount],
        ["Short", config.shortCount],
        ["Long", config.longCount],
      ]
        .map(([type, count]) => [
          type,
          count - pool.filter((q) => q.type === type).length,
        ])
        .filter(([, n]) => n > 0);
      if (config.patternId && missing.length && partial !== true)
        return setProblem({
          partial: pool.length > 0,
          text: `Paper not generated. Missing: ${missing.map(([t, n]) => `${n} ${t}`).join(", ")}. Add questions for the selected chapters.`,
        });
      [
        ["MCQ", config.mcqCount],
        ["Short", config.shortCount],
        ["Long", config.longCount],
      ].forEach(([type, count]) => {
        output.push(
          ...shuffle(pool.filter((q) => q.type === type)).slice(0, count),
        );
      });
    }
    if (!output.length) {
      setQuestions([]);
      setGenerated(false);
      return setProblem({
        text:
          config.selectionMode === "self"
            ? "Paper not generated. Select at least one question first."
            : "Paper not generated. Your question bank has no questions for the selected chapters. Pick other chapters in Syllabus, or add questions for them in Selection.",
      });
    }
    setQuestions(
      output.map((q, i) => ({
        ...q,
        id: `${q.id}-${i}`,
        number: i + 1,
        editableText: q.text,
      })),
    );
    setGenerated(true);
    setStep(5);
    const wantedCount = config.mcqCount + config.shortCount + config.longCount;
    update("version", "");
    if (output.length)
      onEvent(`Generated paper: ${config.title} (${config.subject})`);
    setNotice(
      output.length
        ? config.selectionMode === "random" && output.length < wantedCount
          ? `Only ${output.length} of ${wantedCount} questions are available. Add more to your bank.`
          : "Paper generated."
        : "No questions available. Add approved questions to the question bank first.",
    );
  }
  function exportPdf() {
    window.print();
  }
  function savePaper() {
    onEvent(`Saved paper: ${config.title} (${config.subject})`);
    const paper = {
      ownerId: user.id,
      ownerName: user.name,
      id: Date.now(),
      savedAt: Date.now(),
      savedOn: new Date().toLocaleDateString(),
      config,
      questions,
    };
    setNotice(
      savePapers([paper, ...papers])
        ? "Paper saved."
        : "Could not save. Storage is full; try a smaller logo.",
    );
  }
  function openPaper(p) {
    setConfig(p.config);
    setQuestions(p.questions);
    setSelectedIds([]);
    setGenerated(true);
    setStep(6);
  }
  function makeSet() {
    const version =
      config.version === "A" ? "B" : config.version === "B" ? "C" : "A";
    update("version", version);
    setQuestions((list) =>
      ["MCQ", "Short", "Long"]
        .flatMap((t) => shuffle(list.filter((q) => q.type === t)))
        .map((q) => ({ ...q, options: shuffle(q.options || []) })),
    );
    setNotice(
      `Set ${version} created with a new order. Save it before making the next set.`,
    );
  }
  function moveQuestion(index, step) {
    setQuestions((list) => {
      const next = [...list];
      const to = index + step;
      if (to < 0 || to >= next.length) return list;
      [next[index], next[to]] = [next[to], next[index]];
      return next;
    });
  }
  function replaceQuestion(id) {
    const old = questions.find((q) => q.id === id);
    const used = new Set(questions.map((q) => q.text));
    const found = shuffle(
      bank.filter(
        (q) =>
          q.type === old.type &&
          q.marks === old.marks &&
          !used.has(q.text) &&
          (!config.chapters.length || !q.chapter || inChapters(q.chapter)),
      ),
    )[0];
    if (!found)
      return setNotice(
        "No unused question of this type and marks is in your bank.",
      );
    setQuestions((list) =>
      list.map((q) =>
        q.id === id
          ? {
              ...found,
              id: `${found.id}-${Date.now()}`,
              editableText: found.text,
            }
          : q,
      ),
    );
  }
  function updateQuestion(id, value) {
    setQuestions((list) =>
      list.map((q) =>
        q.id === id ? { ...q, text: value, editableText: value } : q,
      ),
    );
  }
  function removeQuestion(id) {
    setQuestions((list) => list.filter((q) => q.id !== id));
  }
  function addQuestion() {
    setQuestions((list) => [
      ...list,
      {
        id: `custom-${Date.now()}`,
        type: "Short",
        marks: 2,
        text: "Write your question here.",
        editableText: "Write your question here.",
        options: [],
      },
    ]);
  }
  function uploadLogo(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => update("logo", reader.result);
    reader.readAsDataURL(file);
  }
  const canContinue =
    step === 0 ||
    (step === 1 && !!config.subject) ||
    step === 2 ||
    (step === 3 &&
      (config.selectionMode === "random" || selectedIds.length > 0)) ||
    step === 4 ||
    step === 5;

  return (
    <main className="tg-page" data-theme={dark ? "dark" : "light"}>
      <div className="tg-shell">
        <section className="tg-heading-row">
          <div>
            <div className="tg-eyebrow">
              <span>ASSESSMENT TOOLS</span>
              <span className="tg-eyebrow-line" />
            </div>
            <h1>
              Test <span>Generator</span>
            </h1>
            <p>Create a test paper through a guided, class-first workflow.</p>
          </div>
          <div className="tg-heading-actions">
            <button
              className="tg-button tg-theme"
              onClick={() => setTheme([dark ? "light" : "dark"])}
            >
              {dark ? "Light theme" : "Dark theme"}
            </button>
            <button
              className="tg-button tg-button-ghost"
              onClick={() => {
                setStep(0);
                setConfig(INITIAL);
                setQuestions([]);
                setSelectedIds([]);
                setGenerated(false);
              }}
            >
              <RefreshCw size={16} /> Start over
            </button>
          </div>
        </section>
        <nav className="tg-stepper" aria-label="Test generation steps">
          {STEPS.map((label, i) => (
            <button
              key={label}
              className={`tg-step ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}
              onClick={() => i <= step && setStep(i)}
            >
              <span className="tg-step-number">
                {step > i ? <Check size={15} /> : `0${i + 1}`}
              </span>
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="tg-workspace">
          <section className="tg-main-panel">
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 9 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -7 }}
                transition={{ duration: 0.18 }}
              >
                {step === 0 && (
                  <>
                    <PanelHead
                      kicker="STEP 01 / CLASS"
                      title="Which class is this test for?"
                      desc="Choose the academic class to load its relevant subjects."
                      icon={<BookOpen size={21} />}
                    />
                    <div className="tg-choice-row tg-class-grid">
                      {!classes.length && <p>No class is assigned to you. Ask your school admin.</p>}{classes.map((c) => (
                        <button
                          key={c}
                          className={`tg-choice-card ${config.className === c ? "selected" : ""}`}
                          onClick={() => setClass(c)}
                        >
                          <span className="tg-choice-radio" />
                          <strong>Class {c}</strong>
                          <small>
                            {Number(c) <= 10 ? "Matriculation" : "Intermediate"}
                          </small>
                        </button>
                      ))}
                    </div>
                    <SavedPapers
                      papers={papers.filter(
                        (p) =>
                          user.role === "superadmin" ||
                          (user.role === "admin"
                            ? user.peers?.includes(p.ownerId)
                            : p.ownerId === user.id),
                      )}
                      onOpen={openPaper}
                      onDelete={(id) =>
                        savePapers(papers.filter((p) => p.id !== id))
                      }
                    />
                  </>
                )}
                {step === 1 && (
                  <>
                    <PanelHead
                      kicker="STEP 02 / SUBJECT"
                      title="Select a subject"
                      desc={`Available subjects for Class ${config.className}.`}
                      icon={<BookOpen size={21} />}
                    />
                    <div className="tg-choice-row tg-subject-grid">
                      {subjects.map((s) => (
                        <button
                          key={s}
                          data-subject={s}
                          className={`tg-choice-card ${config.subject === s ? "selected" : ""}`}
                          onClick={() => setSubject(s)}
                        >
                          <span className="tg-subject-icon">
                            <SubjectIcon subject={s} size={22} />
                          </span>
                          <strong>{s}</strong>
                          <small>Class {config.className}</small>
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {step === 2 && (
                  <>
                    <PanelHead
                      kicker="STEP 03 / SYLLABUS"
                      title="Choose syllabus coverage"
                      desc="Select one or more chapters. The current chapter list is clearly marked sample data."
                      icon={<BookOpen size={21} />}
                    />
                    <CoverageButtons
                      chapters={syllabus}
                      selected={config.chapters}
                      onSelect={(ids) => update("chapters", ids)}
                    />
                    <div className="tg-syllabus">
                      <div className="tg-syllabus-toolbar">
                        <div>
                          <strong>
                            {config.subject} · Class {config.className}
                          </strong>
                          <span>
                            Sample syllabus — replace with verified BISE Lahore
                            syllabus data.
                          </span>
                        </div>
                        <button
                          onClick={() =>
                            update(
                              "chapters",
                              config.chapters.length === syllabus.length
                                ? []
                                : syllabus.map((c) => c.id),
                            )
                          }
                        >
                          {config.chapters.length === syllabus.length
                            ? "Clear all"
                            : "Select all"}
                        </button>
                      </div>
                      {syllabus.length === 0 && (
                        <p className="tg-muted-note">
                          No verified syllabus structure is configured for this
                          subject yet. You can continue, but chapter-based
                          filtering will not be available until approved
                          syllabus data is added.
                        </p>
                      )}
                      {syllabus.map((chapter) => (
                        <button
                          key={chapter.id}
                          className={`tg-chapter ${config.chapters.includes(chapter.id) ? "selected" : ""}`}
                          onClick={() => toggleChapter(chapter.id)}
                        >
                          <span className="tg-chapter-check">
                            {config.chapters.includes(chapter.id) ? "✓" : ""}
                          </span>
                          <span className="tg-chapter-num">
                            CH {chapter.id}
                          </span>
                          <span className="tg-chapter-info">
                            <strong>{chapter.title}</strong>
                            <small>{chapter.topics}</small>
                          </span>
                          <span className="tg-chapter-state">
                            {config.chapters.includes(chapter.id)
                              ? "Selected"
                              : "Select"}
                          </span>
                        </button>
                      ))}
                      <div className="tg-syllabus-foot">
                        <BookOpen size={16} />
                        <span>{config.chapters.length} chapters selected</span>
                      </div>
                    </div>
                    <SyllabusManager
                      key={syllabusKey}
                      chapters={syllabus}
                      own={ownSyllabus}
                      onSave={saveSyllabus}
                      onSelect={(ids) => update("chapters", ids)}
                    />
                  </>
                )}
                {step === 3 && (
                  <>
                    <PanelHead
                      kicker="STEP 04 / QUESTION SELECTION"
                      title="How would you like to select questions?"
                      desc="Choose automatic random selection or select each question yourself."
                      icon={<Shuffle size={21} />}
                    />
                    <div className="tg-choice-row">
                      <button
                        className={`tg-choice-card ${config.selectionMode === "random" ? "selected" : ""}`}
                        onClick={() => update("selectionMode", "random")}
                      >
                        <span className="tg-choice-radio" />
                        <Shuffle size={20} />
                        <strong>Random selection</strong>
                        <small>
                          Automatically pick questions from the selected
                          syllabus.
                        </small>
                      </button>
                      <button
                        className={`tg-choice-card ${config.selectionMode === "self" ? "selected" : ""}`}
                        onClick={() => update("selectionMode", "self")}
                      >
                        <span className="tg-choice-radio" />
                        <UserRound size={20} />
                        <strong>Self selection</strong>
                        <small>
                          Browse the question bank and choose questions
                          manually.
                        </small>
                      </button>
                    </div>

                    {config.selectionMode === "self" && (
                      <QuestionPicker
                        bank={bank}
                        chapters={syllabus}
                        selectedChapters={config.chapters}
                        selectedIds={selectedIds}
                        onChange={setSelectedIds}
                      />
                    )}

                    <BankManager
                      key={config.className + config.subject}
                      className={config.className}
                      subject={config.subject}
                      chapters={syllabus}
                      bank={myBank}
                      onChange={saveBank}
                      onNotice={setNotice}
                    />
                  </>
                )}
                {step === 4 && (
                  <>
                    <PanelHead
                      kicker="STEP 05 / ADVANCED FEATURES"
                      title="Configure your test"
                      desc="Set paper details, marks, duration and question distribution."
                      icon={<Settings2 size={21} />}
                    />
                    <div className="tg-form-grid">
                      <Field label="Test title">
                        <input
                          value={config.title}
                          onChange={(e) => update("title", e.target.value)}
                          placeholder="e.g. Chapter Test"
                        />
                      </Field>
                      <Field label="Topic">
                        <input
                          value={config.topic || ""}
                          onChange={(e) => update("topic", e.target.value)}
                          placeholder="e.g. Python Programming & Testing"
                        />
                      </Field>
                      <Field label="Test date">
                        <input
                          type="date"
                          value={config.date}
                          onChange={(e) => update("date", e.target.value)}
                        />
                      </Field>
                      <Field label="Total marks">
                        <select
                          value={config.totalMarks}
                          onChange={(e) =>
                            update("totalMarks", Number(e.target.value))
                          }
                        >
                          {MARKS_OPTIONS.map((m) => (
                            <option key={m} value={m}>
                              {m} marks
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Duration">
                        <div className="tg-input-suffix">
                          <input
                            type="number"
                            min="5"
                            value={config.duration}
                            onChange={(e) =>
                              update("duration", Number(e.target.value))
                            }
                          />
                          <span>minutes</span>
                        </div>
                      </Field>
                    </div>
                    <div className="tg-settings-block tg-branding-settings">
                      <h3>Paper identity & school branding</h3>
                      <p className="tg-muted-note">
                        These details appear in the printable paper header and
                        footer.
                      </p>
                      <div className="tg-form-grid tg-branding-grid">
                        <Field label="School / Institute name">
                          <input
                            value={config.schoolName}
                            onChange={(e) =>
                              update("schoolName", e.target.value)
                            }
                            placeholder="e.g. UniSoft Academy"
                          />
                        </Field>
                        <Field label="Tagline">
                          <input
                            value={config.tagline}
                            onChange={(e) => update("tagline", e.target.value)}
                            placeholder="Your institute motto"
                          />
                        </Field>
                        <Field label="Contact phone">
                          <input
                            value={config.phone}
                            onChange={(e) => update("phone", e.target.value)}
                            placeholder="+92 300 0000000"
                          />
                        </Field>
                        <Field label="Teacher / Paper setter">
                          <input
                            value={config.teacherName}
                            onChange={(e) =>
                              update("teacherName", e.target.value)
                            }
                            placeholder="Teacher name"
                          />
                        </Field>
                        <Field label="Academic session">
                          <input
                            value={config.examSession}
                            onChange={(e) =>
                              update("examSession", e.target.value)
                            }
                            placeholder="2026–27"
                          />
                        </Field>
                        <Field label="Watermark text">
                          <input
                            value={config.watermark}
                            onChange={(e) =>
                              update("watermark", e.target.value)
                            }
                            placeholder="e.g. CONFIDENTIAL"
                          />
                        </Field>
                        <Field label="Logo upload">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => uploadLogo(e.target.files?.[0])}
                          />
                        </Field>
                        <Field label="Paper instructions">
                          <input
                            value={config.instructions}
                            onChange={(e) =>
                              update("instructions", e.target.value)
                            }
                            placeholder="Instructions for students"
                          />
                        </Field>
                      </div>
                      {config.logo && (
                        <div className="tg-logo-upload-preview">
                          <img src={config.logo} alt="School logo preview" />
                          <button
                            className="tg-button tg-button-ghost"
                            onClick={() => update("logo", "")}
                          >
                            Remove logo
                          </button>
                        </div>
                      )}
                      <div className="tg-branding-toggles">
                        <label>
                          <input
                            type="checkbox"
                            checked={config.showStudentFields}
                            onChange={(e) =>
                              update("showStudentFields", e.target.checked)
                            }
                          />{" "}
                          Show student name & roll number
                        </label>
                        <label>
                          <input
                            type="checkbox"
                            checked={config.showDate}
                            onChange={(e) =>
                              update("showDate", e.target.checked)
                            }
                          />{" "}
                          Show paper date
                        </label>
                      </div>
                    </div>
                    <div className="tg-settings-block">
                      <h3>Difficulty level</h3>
                      <div className="tg-choice-row">
                        {["Easy", "Balanced", "Challenging"].map((d) => (
                          <button
                            key={d}
                            className={`tg-choice-card ${config.difficulty === d ? "selected" : ""}`}
                            onClick={() => update("difficulty", d)}
                          >
                            <span className="tg-choice-radio" />
                            <strong>{d}</strong>
                            <small>
                              {d === "Easy"
                                ? "Build confidence"
                                : d === "Balanced"
                                  ? "Mixed difficulty"
                                  : "Higher challenge"}
                            </small>
                          </button>
                        ))}
                      </div>
                      {config.selectionMode === "random" && (
                        <>
                          <PatternPicker
                            className={config.className}
                            subject={config.subject}
                            selected={config.patternId}
                            onApply={applyPattern}
                          />
                          <details className="tg-drop">
                            <summary>Question distribution</summary>
                            <div className="tg-count-grid">
                              {[
                                ["mcqCount", "MCQs"],
                                ["shortCount", "Short questions"],
                                ["longCount", "Long questions"],
                              ].map(([key, label]) => (
                                <label key={key} className="tg-count-field">
                                  <span>{label}</span>
                                  <div>
                                    <button
                                      onClick={() =>
                                        update(
                                          key,
                                          Math.max(0, config[key] - 1),
                                        )
                                      }
                                    >
                                      −
                                    </button>
                                    <input
                                      type="number"
                                      min="0"
                                      value={config[key]}
                                      onChange={(e) =>
                                        update(
                                          key,
                                          Math.max(0, Number(e.target.value)),
                                        )
                                      }
                                    />
                                    <button
                                      onClick={() =>
                                        update(key, config[key] + 1)
                                      }
                                    >
                                      +
                                    </button>
                                  </div>
                                </label>
                              ))}
                            </div>
                          </details>
                        </>
                      )}
                      <details className="tg-drop">
                        <summary>Attempt rules</summary>
                        <div className="tg-choice-row">
                          <button
                            className={`tg-choice-card ${config.choice === "without" ? "selected" : ""}`}
                            onClick={() => update("choice", "without")}
                          >
                            <span className="tg-choice-radio" />
                            <strong>Attempt all</strong>
                            <small>All questions are compulsory.</small>
                          </button>
                          <button
                            className={`tg-choice-card ${config.choice === "with" ? "selected" : ""}`}
                            onClick={() => update("choice", "with")}
                          >
                            <span className="tg-choice-radio" />
                            <strong>With choice</strong>
                            <small>
                              Students may choose between questions.
                            </small>
                          </button>
                        </div>
                        {config.choice === "with" && (
                          <div className="tg-form-grid tg-mt-28">
                            {[
                              ["shortAttempt", "Short questions to attempt"],
                              ["longAttempt", "Long questions to attempt"],
                            ].map(([k, l]) => (
                              <Field key={k} label={l}>
                                <input
                                  type="number"
                                  min="1"
                                  value={config[k] ?? ""}
                                  onChange={(e) =>
                                    update(k, Number(e.target.value))
                                  }
                                />
                              </Field>
                            ))}
                          </div>
                        )}
                      </details>
                      <div className="tg-info-strip">
                        <CircleHelp size={16} />
                        <span>
                          Marks distribution and optional-question rules should
                          be checked against your school's approved paper
                          scheme.
                        </span>
                      </div>
                    </div>
                  </>
                )}
                {step === 5 && (
                  <>
                    <PanelHead
                      kicker="STEP 06 / GENERATE"
                      title="Review and generate your paper"
                      desc="Check your setup before generating the question paper."
                      icon={<WandSparkles size={21} />}
                    />
                    <div className="tg-summary-card tg-generate-summary">
                      <div className="tg-summary-top">
                        <span>TEST CONFIGURATION</span>
                        <span className="tg-summary-status">READY</span>
                      </div>
                      <h3>{config.title}</h3>
                      <p>
                        Class {config.className} · {config.subject}
                      </p>
                      <div className="tg-summary-divider" />
                      <div className="tg-summary-row">
                        <span>Syllabus chapters</span>
                        <strong>{config.chapters.length}</strong>
                      </div>
                      <div className="tg-summary-row">
                        <span>Selection method</span>
                        <strong>
                          {config.selectionMode === "random"
                            ? "Random"
                            : "Self selection"}
                        </strong>
                      </div>
                      <div className="tg-summary-row">
                        <span>Total marks / duration</span>
                        <strong>
                          {config.totalMarks} / {config.duration} min
                        </strong>
                      </div>
                      <div className="tg-summary-row">
                        <span>Difficulty</span>
                        <strong>{config.difficulty}</strong>
                      </div>
                    </div>
                    <button
                      className="tg-button tg-button-primary tg-generate-button"
                      onClick={() => generate()}
                    >
                      <WandSparkles size={17} /> Generate test paper
                    </button>
                    {problem && (
                      <div className="tg-alert" role="alert">
                        <CircleHelp size={20} />
                        <div>
                          <strong>Paper not generated yet</strong>
                          <p>{problem.text}</p>
                          <div className="tg-tool-row">
                            {problem.partial && (
                              <button
                                type="button"
                                onClick={() => generate(true)}
                              >
                                Generate with available questions
                              </button>
                            )}
                            <button type="button" onClick={() => setStep(3)}>
                              Add questions
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
                {step === 6 && (
                  <>
                    <PanelHead
                      kicker="STEP 07 / EXPORT PDF"
                      title="Your question paper"
                      desc="Review the generated paper, then print or save it as a PDF."
                      icon={<FileText size={21} />}
                    />
                    <div className="tg-tool-row tg-actions">
                      {[
                        ["save", "Save paper", savePaper],
                        ["set", "Make shuffled set", makeSet],
                        [
                          "key",
                          showKey ? "Hide answer key" : "Show answer key",
                          () => setShowKey((v) => !v),
                        ],
                      ].map(([id, text, run]) => (
                        <button
                          type="button"
                          key={id}
                          className={id === "save" ? "tg-save" : ""}
                          aria-pressed={lastAction === id}
                          disabled={id !== "key" && !questions.length}
                          onClick={() => {
                            setLastAction(id);
                            run();
                          }}
                        >
                          {text}
                        </button>
                      ))}
                    </div>
                    {generated ? (
                      <PaperPreview
                        onConfig={update}
                        onLogo={uploadLogo}
                        topic={
                          config.topic ||
                          syllabus
                            .filter((c) => config.chapters.includes(c.id))
                            .map((c) => c.title)
                            .join(", ")
                        }
                        showKey={showKey}
                        onMove={moveQuestion}
                        onReplace={replaceQuestion}
                        config={config}
                        questions={questions}
                        onEdit={updateQuestion}
                        onRemove={removeQuestion}
                        onAdd={addQuestion}
                      />
                    ) : (
                      <div className="tg-empty-pattern">
                        <h3>No paper generated yet</h3>
                        <p>
                          Go back to the Generate step and create your paper.
                        </p>
                      </div>
                    )}
                    <div className="tg-info-strip">
                      <Download size={16} />
                      <span>
                        Choose “Save as PDF” in your browser's print destination
                        to export a PDF file.
                      </span>
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
            <div className="tg-panel-footer">
              <button
                className="tg-button tg-button-ghost"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={step === 0}
              >
                <ArrowLeft size={16} /> Back
              </button>
              <div className="tg-footer-right">
                {step === 6 ? (
                  <button
                    className="tg-button tg-button-primary"
                    onClick={exportPdf}
                  >
                    <Download size={16} /> Export PDF
                  </button>
                ) : step === 5 ? (
                  <button
                    className="tg-button tg-button-primary"
                    disabled={!generated}
                    onClick={() => setStep(6)}
                  >
                    Continue to export <ArrowRight size={16} />
                  </button>
                ) : (
                  <button
                    className="tg-button tg-button-primary"
                    disabled={!canContinue}
                    onClick={() => setStep((s) => Math.min(5, s + 1))}
                  >
                    Continue <ArrowRight size={16} />
                  </button>
                )}
              </div>
            </div>
          </section>
          <aside className="tg-sidebar">
            <div className="tg-summary-card">
              <div className="tg-summary-top">
                <span>PAPER SUMMARY</span>
                <span className="tg-summary-status">
                  {generated ? "GENERATED" : "DRAFT"}
                </span>
              </div>
              <h3>{config.title || "Untitled test"}</h3>
              <p>
                {config.className
                  ? `Class ${config.className}`
                  : "Choose a class"}
                {config.subject ? ` · ${config.subject}` : ""}
              </p>
              <div className="tg-summary-divider" />
              <div className="tg-summary-stats">
                <div>
                  <strong>{config.totalMarks}</strong>
                  <span>Marks</span>
                </div>
                <div>
                  <strong>{config.duration}</strong>
                  <span>Minutes</span>
                </div>
                <div>
                  <strong>{questions.length || selectedIds.length}</strong>
                  <span>Questions</span>
                </div>
              </div>
              <div className="tg-summary-divider" />
              <div className="tg-summary-row">
                <span>Chapters</span>
                <strong>{config.chapters.length}</strong>
              </div>
              <div className="tg-summary-row">
                <span>Selection</span>
                <strong>
                  {config.selectionMode === "random" ? "Random" : "Manual"}
                </strong>
              </div>
            </div>
            <div className="tg-help-card">
              <div className="tg-help-icon">
                <CircleHelp size={18} />
              </div>
              <div>
                <strong>Important</strong>
                <p>
                  Syllabus and question content are sample placeholders. Load
                  verified curriculum and approved questions before official
                  use.
                </p>
              </div>
            </div>
          </aside>
        </div>
        {notice && (
          <div className="tg-toast" role="status">
            <Check size={16} />
            {notice}
            <button onClick={() => setNotice("")} aria-label="Dismiss">
              <X size={15} />
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
function PanelHead({ kicker, title, desc, icon }) {
  return (
    <div className="tg-panel-heading">
      <div>
        <span className="tg-section-kicker">{kicker}</span>
        <h2>{title}</h2>
        <p>{desc}</p>
      </div>
      <div className="tg-heading-icon">{icon}</div>
    </div>
  );
}
function Field({ label, children }) {
  return (
    <label className="tg-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
