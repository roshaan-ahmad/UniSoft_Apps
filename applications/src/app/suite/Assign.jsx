import { CLASSES, SUBJECTS } from "../test-generator/question-patterns";

// Only used for teachers
export function Assign({ user }) {
  const group = (title, name, list, chosen, label) => <fieldset className="su-assign"><legend>{title}</legend>{list.map((v) => <label key={v}><input type="checkbox" name={name} value={v} defaultChecked={chosen?.includes(v)} />{label(v)}</label>)}</fieldset>;
  return <>{group("Teacher's classes", "classes", CLASSES, user?.classes, (c) => `Class ${c}`)}{group("Teacher's subjects", "subjects", SUBJECTS, user?.subjects, (s) => s)}</>;
}
