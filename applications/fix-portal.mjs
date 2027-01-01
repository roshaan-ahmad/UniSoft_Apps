// Run from the "applications" folder: node fix-portal.mjs
import fs from "node:fs";
const file = "src/app/test-generator/components/Portal.jsx";
const original = fs.readFileSync(file, "utf8");
let s = original.replace(/\r\n/g, "\n");
const problems = [];
function step(name, pattern, replacement, done) {
  if (done && s.includes(done)) return;
  if (!pattern.test(s)) return problems.push(name);
  s = s.replace(pattern, replacement);
}

// Remove the instruction lines that were pasted at the top
s = s.replace(/\/\/ import add karein\n[\s\S]*?(?=import \{\s*LayoutDashboard)/, "");
if (!s.includes('from "./usePapers"')) s = s.replace('"use client";\n', '"use client";\nimport { usePapers } from "./usePapers";\n');

step("papers hook", /const \[papers, savePapers\] = useStored\("tg-papers"\);(?![\s\S]*usePapers\(\))/, "const [papers, savePapers, dbUser] = usePapers();", "= usePapers();");
step("user", /const user = db\.users\.find\(/, "const user = dbUser || db.users.find(", "const user = dbUser ||");
step("peers", /const peers = db\.users/, "const peers = dbUser ? papers.map((p) => p.ownerId) : db.users", "const peers = dbUser ?");
step("auto-delete", /const all = db && read\("tg-papers"\);/, 'const all = db && !dbUser && read("tg-papers");', "db && !dbUser &&");
step("tabs", /\.\.\.\(isAdmin \? \["users"\] : \[\]\),\s*"profile",/, '...(isAdmin && !dbUser ? ["users"] : []),\n    ...(dbUser ? [] : ["profile"]),', "isAdmin && !dbUser");
step("log out", /commit\(\(d\) => \(\{ \.\.\.d, session: null \}\)\);/, 'if (dbUser) return window.location.assign("/api/auth/signout");\n            $&', "/api/auth/signout");
// A heading cannot sit inside another heading
s = s.replace(/<h2 className="tg-welcome">\s*(<header className="tg-brand-title">[\s\S]*?<\/header>)\s*<\/h2>/, "$1");

if (problems.length) console.log("Nothing changed. Could not find:", problems.join(", "));
else {
  fs.writeFileSync(file + ".bak", original);
  fs.writeFileSync(file, s);
  console.log("Portal.jsx fixed. Backup: Portal.jsx.bak");
}
