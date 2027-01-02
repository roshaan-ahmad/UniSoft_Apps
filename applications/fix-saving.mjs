// Run once from the "applications" folder: node fix-saving.mjs
import fs from "node:fs";
const base = "src/app/";
function patch(file, steps) {
  if (!fs.existsSync(base + file)) return console.log("Missing:", file);
  let s = fs.readFileSync(base + file, "utf8").replace(/\r\n/g, "\n");
  fs.writeFileSync(base + file + ".bak", s);
  for (const [name, done, find, put] of steps) {
    if (s.includes(done)) console.log("ok (already):", name);
    else if (find.test(s)) { s = s.replace(find, put); console.log("fixed:", name); }
    else console.log("NOT FOUND:", name, "in", file);
  }
  fs.writeFileSync(base + file, s);
}
patch("test-generator/page.jsx", [
  ["papers go to the database", "= usePapers();", /useStored\("tg-papers"\)/, "usePapers()"],
  ["import", "components/usePapers", /^import .*$/m, '$&\nimport { usePapers } from "./components/usePapers";'],
  ["message", '"Paper saved."', /"Paper saved in this browser\."/, '"Paper saved."'],
]);
patch("test-generator/components/Portal.jsx", [
  ["count generated papers", "/api/suite/generated", /const log = \(action\) =>/, 'const track = (action) => {\n    if (dbUser && action.startsWith("Generated")) fetch("/api/suite/generated", { method: "POST" }).then(() => window.dispatchEvent(new Event("papers-changed")));\n    log(action);\n  };\n  const log = (action) =>'],
  ["use the counter", "onEvent={log}\u0000", /onEvent=\{log\}/, fs.readFileSync(base + "test-generator/components/Portal.jsx", "utf8").includes("const track") || !fs.readFileSync(base + "test-generator/components/Portal.jsx", "utf8").includes("/api/suite/generated") ? "onEvent={track}" : "onEvent={log}"],
  ["generated total", "dbUser.generated", /history\.filter\(\(h\) => h\.action\.startsWith\("Generated"\)\)\.length/, "dbUser ? dbUser.generated : $&"],
  ["user total", "dbUser.members", /\[\[people\.length, "Users"\]\]/, '[[dbUser ? dbUser.members : people.length, "Users"]]'],
]);
patch("suite/SuiteNav.jsx", [["approvals for school admin", '["superadmin", "admin"]]', /("\/suite\/approvals"[^\[]*?)\["superadmin"\]/, '$1["superadmin", "admin"]']]);
