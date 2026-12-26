// app/esheetPdf.js — UniSoft E-Sheet PDF engine (A4). npm i jspdf
import { jsPDF } from "jspdf";
import { LOGO_DATA_URI, FOOTER_TEXT } from "./brand";
import { roman, qTag, normalizeTpl } from "./question-patterns";
import { comboPlan, comboQuestions } from "./combinations";

export const SITE = "apps.unisoftpvt.com";
const NAVY = [14, 42, 82];
const ROM = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix"];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/* ───────── Urdu text: rendered with the browser's Arabic shaping, placed as images ───────── */
const UR = {
  hid: ["امیدوار کو صرف نیلے یا کالے پین / مارکر استعمال کرنے کی اجازت ہے۔", "اس بات کا خاص خیال رکھیں کہ دائرہ مکمل پُر ہو اور سیاہی دائرے سے باہر نہ نکلے۔", "کاغذ کو موڑنا / اسٹیپل کرنا منع ہے۔", "دائروں کے اوپر دی گئی مخصوص جگہ پر Roll No. اور Paper Code لکھیے اور نیچے دیے گئے دائروں کو اس طرح پُر کریں کہ ہر خانے میں ایک ہندسہ آئے۔"],
  note: "نوٹ: ایک سے زیادہ دائروں کو پُر کرنے / کاٹ کر پُر کرنے کی صورت میں مذکورہ جواب / رول نمبر / پیپر کوڈ غلط تصور ہوگا جس کی تمام ذمہ داری طالب علم پر ہوگی۔",
  mcq: "نوٹ: ایک سے زیادہ دائروں کو پُر کرنے یا کاٹ کر پُر کرنے کی صورت میں مذکورہ جواب غلط تصور ہوگا۔",
  write: "جواب لکھنا مقصود ہے، اس کے سامنے دیے گئے خانے میں سوال نمبر لکھیں اور جزو کیلئے متعلقہ ببل کو مکمل اور درست طریقے سے پُر کریں۔",
};
const cache = new Map();
function urduImg(paras, { w, pt = 8, align = "right", bold = false, bullet = false, color = "#111", gap = 0.8 }) {
  const key = JSON.stringify([paras, w, pt, align, bold, bullet, color]);
  if (cache.has(key)) return cache.get(key);
  const k = 10, px = pt * 0.3528 * k, W = Math.round(w * k), lh = px * 1.95;
  const font = `${bold ? "700 " : ""}${px}px "Noto Nastaliq Urdu","Noto Naskh Arabic","Jameel Noori Nastaleeq","Segoe UI",serif`;
  const c = document.createElement("canvas"); c.width = W; c.height = 8;
  let g = c.getContext("2d"); g.font = font; g.direction = "rtl";
  const rows = []; let y = 0;
  paras.forEach((p) => {
    const words = ((bullet ? "● " : "") + p).split(" "); let cur = "";
    words.forEach((wd) => { const tst = cur ? cur + " " + wd : wd; if (g.measureText(tst).width > W && cur) { rows.push([cur, y]); y += lh; cur = wd; } else cur = tst; });
    rows.push([cur, y]); y += lh + gap * k;
  });
  c.height = Math.ceil(y); g = c.getContext("2d");
  g.font = font; g.direction = "rtl"; g.fillStyle = color; g.textBaseline = "middle";
  g.textAlign = align === "right" ? "right" : align === "center" ? "center" : "left";
  rows.forEach(([s, yy]) => g.fillText(s, align === "right" ? W : align === "center" ? W / 2 : 0, yy + lh / 2));
  const out = { url: c.toDataURL("image/png"), w, h: c.height / k, alias: "u" + cache.size };
  cache.set(key, out); return out;
}

export async function buildPdf(cfg, students, onProgress) {
  try { await document.fonts.load('20px "Noto Nastaliq Urdu"'); await document.fonts.ready; } catch {}
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  pdf.setProperties({ title: `${cfg.school} - ${cfg.subject} Practice E-Sheet`, author: cfg.school, subject: SITE });
  const A = rgb(cfg.color), code = `000${cfg.paperCode}`;
  const tpl = cfg.tpl ? normalizeTpl(cfg.tpl) : null; // configurable template object (predefined patterns); null = legacy 26/34 layouts. Normalized defensively in case an older tpl shape was persisted.
  const combo = cfg.combo || null;
  const duplex = !combo && !!cfg.duplex, nShort = +cfg.shortPages, nSets = +cfg.longSets, nPer = +cfg.longPer;

  const plan = combo ? [...(cfg.comboCover ? [{ t: "cover" }] : []), ...comboPlan(combo)] : [{ t: "cover" }];
  if (duplex) plan.push({ t: "blank" });
  if (!combo) plan.push({ t: "mcq" }); if (duplex) plan.push({ t: "blank" });
  if (combo) {} else if (tpl) {
    (tpl.shorts || []).forEach((s, si) => { for (let i = 0; i < Math.max(1, +s.pages || 1); i++) plan.push({ t: "tsec", kind: "short", si, i }); });
    (tpl.longs || []).forEach((s, si) => { for (let i = 0; i < Math.max(1, +s.pages || 1); i++) plan.push({ t: "tsec", kind: "long", si, i }); });
  } else {
    for (let i = 0; i < nShort; i++) plan.push({ t: "short", i });
    for (let s = 0; s < nSets; s++) for (let k = 1; k <= nPer; k++) plan.push({ t: "long", k, first: s === 0 && k === 1 });
  }
  for (let i = 0; i < (combo ? 0 : +cfg.rough); i++) plan.push({ t: "rough" });
  const N = plan.length, total = N * students.length;
  let student = {};

  /* drawing helpers (all content helpers honour `dx`, the duplex offset) */
  let dx = 0;
  const col3 = (c) => [].concat(c);
  const t = (s, x, y, o = {}, size = 8, st = "normal", col = 20, font = "helvetica") => {
    pdf.setFont(font, st); pdf.setFontSize(size); pdf.setTextColor(...col3(col)); pdf.text(String(s ?? ""), x + dx, y, o);
  };
  const ln = (x1, y1, x2, y2, col = 150, w = 0.2) => { pdf.setDrawColor(...col3(col)); pdf.setLineWidth(w); pdf.line(x1 + dx, y1, x2 + dx, y2); };
  const rc = (x, y, w, h, col = 70, lw = 0.25) => { pdf.setDrawColor(...col3(col)); pdf.setLineWidth(lw); pdf.rect(x + dx, y, w, h); };
  const half = (x, y, r) => {
    const p = []; for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + (Math.PI * i) / 12; p.push([x + dx + r * Math.cos(a), y - r * Math.sin(a)]); }
    pdf.setFillColor(15); pdf.lines(p.slice(1).map((q, i) => [q[0] - p[i][0], q[1] - p[i][1]]), p[0][0], p[0][1], [1, 1], "F", true);
  };
  const bub = (x, y, r = 2, l = "", o = {}) => {
    pdf.setDrawColor(95); pdf.setLineWidth(0.15);
    if (o.fill) { pdf.setFillColor(15); pdf.circle(x + dx, y, r, "FD"); return; }
    pdf.circle(x + dx, y, r, "S");
    if (o.x) { pdf.setLineWidth(0.3); const d = r * 0.62; pdf.line(x + dx - d, y - d, x + dx + d, y + d); pdf.line(x + dx - d, y + d, x + dx + d, y - d); return; }
    if (o.half) { half(x, y, r); return; }
    if (l !== "") t(l, x, y + r * 0.4, { align: "center" }, o.fs || r * 3.2, o.st || "normal", o.col ?? 110);
  };
  const ur = (paras, x, y, o) => { const im = urduImg(paras, o); pdf.addImage(im.url, "PNG", x + dx, y, im.w, im.h, im.alias, "FAST"); return im.h; };
  const entry = (x, y, n, w, h) => { for (let i = 0; i < n; i++) rc(x + i * w, y, w, h, 80, 0.2); };
  const grid = (x, y, cols, rows, sx, sy, r) => { for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) bub(x + i * sx, y + j * sy, r, String(j), { fs: r * 2.7 }); };
  const bracket = (x0, y0, x1, y1, L = 4.5) => {
    pdf.setDrawColor(10); pdf.setLineWidth(1.1);
    [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach(([x, y, a, b]) => { pdf.line(x + dx, y, x + dx + a * L, y); pdf.line(x + dx, y, x + dx, y + b * L); });
  };
  const fmt = (u) => (u.startsWith("data:image/jpeg") ? "JPEG" : u.startsWith("data:image/webp") ? "WEBP" : "PNG");
  const brandLogo = cfg.logo || LOGO_DATA_URI;
  const logo = (x, y, s) => {
    try { pdf.addImage(brandLogo, fmt(brandLogo), x, y, s, s); return; } catch {}
    pdf.setDrawColor(...A); pdf.setLineWidth(0.5); const c = s / 2;
    pdf.circle(x + c, y + c, c, "S"); pdf.setLineWidth(0.3); pdf.ellipse(x + c, y + c, c, c * 0.4, "S"); pdf.ellipse(x + c, y + c, c * 0.4, c, "S");
    pdf.setFillColor(...A); pdf.circle(x + c + c * 0.55, y + c - c * 0.4, c * 0.14, "F");
  };
  // logo watermark, stamped centre of EVERY page (cover included)
  const watermark = () => {
    try {
      pdf.saveGraphicsState(); pdf.setGState(new pdf.GState({ opacity: 0.07 }));
      const s = 100; pdf.addImage(brandLogo, fmt(brandLogo), 105 - s / 2 + dx, 148 - s / 2, s, s, undefined, "FAST");
      pdf.restoreGraphicsState();
    } catch {}
  };

  /* chrome for content pages */
  const chrome = (p) => {
    dx = 0;
    pdf.setFillColor(15); pdf.rect(14, 5, 138, 0.9, "F"); pdf.setFillColor(...A); pdf.rect(152, 5, 46, 0.9, "F");
    logo(14, 7.5, 12);
    t(cfg.school.toUpperCase(), 28, 12, {}, 12, "bold");
    t([cfg.teacher, cfg.phone && "Ph: " + cfg.phone, `${cfg.subject} - ${cfg.exam}`].filter(Boolean).join(" | "), 28, 16.2, {}, 6.4, "normal", 95);
    pdf.setFillColor(235); pdf.rect(174, 8, 22, 5, "F"); t(`Page ${p} of ${N}`, 185, 11.6, { align: "center" }, 6.8, "bold");
    if (combo) t(`Class ${cfg.className}   Name: ${student.studentName || "________________"}   Roll No: ${student.rollNumber || "________"}`, 196, 18.8, { align: "right" }, 7, "bold", 30);
    ln(14, 20, 198, 20, 40, 0.3);
    pdf.setLineDash([0.5, 1.6], 0); ln(12, 16, 12, 292, 40, 0.3); ln(199.2, 16, 199.2, 292, 40, 0.3); pdf.setLineDash([], 0);
    const w = (pdf.setFont("helvetica", "bold"), pdf.setFontSize(9), pdf.getTextWidth(SITE));
    t(SITE, 6, 155 + w / 2, { angle: 90 }, 9, "bold", A);
    t("DO NOT FOLD · STAPLE · CUT", 8.8, 155 + 20, { angle: 90 }, 5, "normal", 130);
    [[19.4, 285.5], [198, 285.5]].forEach(([x, y]) => { pdf.setDrawColor(20); pdf.setLineWidth(0.4); pdf.line(x, y - 2, x, y + 0.3); pdf.line(x - 1.3, y + 0.3, x + 1.3, y + 0.3); });
    if (cfg.practice) t(`THIS E-SHEET IS FOR STUDENTS' PRACTICE ONLY`, 105, 289.4, { align: "center" }, 6.2, "normal", A);
    t(FOOTER_TEXT, 105, 292.6, { align: "center" }, 6, "bold", 90);
    watermark();
  };
  const folio = (p) => { t(String(p).padStart(2, "0"), 24.7, 34, {}, 8, "bold"); t(code, 192.5, 34, { align: "right" }, 8, "bold"); };
  const note = () => { const im = urduImg([UR.write], { w: 150, pt: 7.2, align: "center" }); pdf.addImage(im.url, "PNG", 30 + dx, 29.5 - im.h / 2, im.w, im.h, im.alias, "FAST"); };

  /* ───── COVER (matches the supplied screenshot) ───── */
  const cover = (st, p) => {
    dx = 0; watermark();
    if (cfg.showWatermark) { pdf.setDrawColor(231, 228, 247); pdf.setLineWidth(0.5); [[52, 52], [52, 24], [24, 52], [46, 34], [34, 46]].forEach(([a, b]) => pdf.ellipse(112, 152, a, b, "S")); }
    logo(13, 8, 24);
    let size = 27, title = cfg.school.toUpperCase();
    pdf.setFont("times", "bold"); while (size > 13) { pdf.setFontSize(size); if (pdf.getTextWidth(title) <= 148) break; size--; }
    t(title, 117, 19, { align: "center" }, size, "bold", NAVY, "times");
    const tg = `${cfg.tagline ? cfg.tagline + "   |   " : ""}${cfg.phone ? "Ph: " + cfg.phone : ""}`;
    pdf.setFont("helvetica", "bold"); pdf.setFontSize(8); const tw = pdf.getTextWidth(tg);
    t(tg, 117, 27.5, { align: "center" }, 8, "bold", NAVY);
    pdf.setFillColor(...A); pdf.circle(117 - tw / 2 - 3, 26.6, 0.9, "F");
    ln(44, 26.6, 117 - tw / 2 - 6, 26.6, A, 0.5); ln(117 + tw / 2 + 4, 26.6, 190, 26.6, A, 0.5);
    pdf.setCharSpace(1.8); t("PRACTICE E-SHEET", 105, 42, { align: "center" }, 30, "bold", [20, 28, 48], "times"); pdf.setCharSpace(0);
    t("(E-Sheet Pattern  •  Matric & Inter  •  All Punjab Boards)", 105, 48.8, { align: "center" }, 10, "bold", A);
    pdf.setCharSpace(0.7); t(`PRACTICE SHEET FOR ${cfg.exam.toUpperCase()}`, 105, 57, { align: "center" }, 7.4, "bold", 30); pdf.setCharSpace(0);
    t("Subject:", 61, 66.5, {}, 13, "bold"); ln(83, 67, 143, 67, 20, 0.35); t(cfg.subject, 85, 65.7, {}, 11, "normal", 50);
    // date + session bubbles
    "DDMMYYYY".split("").forEach((c, i) => t(c, 86.5 + i * 5.2 + 2.6, 79, { align: "center" }, 6, "bold", 60));
    t("Date:", 83, 85, { align: "right" }, 9, "bold"); entry(86, 80.5, 8, 5.2, 6.6);
    t("Morning", 127, 82, {}, 6.5); bub(143, 81.2, 1.9, "M", { fs: 5.5 }); t("Evening", 127, 87, {}, 6.5); bub(143, 86.2, 1.9, "E", { fs: 5.5 });
    // left column
    const rows = [["Date", 15], [null, 18], [["Matric", "M"], ["Inter", "I"], 18.5], [["Part 1", "1"], ["Part 2", "2"], 17.5], [["Annual", "A"], ["Supply", "S"], 17], [["Morning", "M"], ["Evening", "E"], 16.5], ["Subject", 14], [null, 13]];
    let y = 104; rc(27.7, y, 43.6, 129.5, 20, 0.4);
    rows.forEach((r) => {
      const h = r[r.length - 1];
      if (r[0] === "Date" || r[0] === "Subject") t(r[0], 49.5, y + h / 2 + 1.5, { align: "center" }, 9, "normal", 30);
      else if (Array.isArray(r[0])) [r[0], r[1]].forEach((q, i) => { const yy = y + h * (i ? 0.72 : 0.3) + 1; t(q[0], 31, yy, {}, 7.5); bub(65, yy - 1.2, 2.1, q[1], { fs: 6 }); });
      y += h; if (y < 233) ln(27.7, y, 71.3, y, 20, 0.4);
    });
    // roll no + paper code
    rc(74, 102, 30, 53, 60, 0.3); t("Roll No.", 89, 106.5, { align: "center" }, 7.5, "bold"); ln(74, 108, 104, 108, 120, 0.2);
    entry(75.4, 109.5, 6, 4.5, 5.4); grid(77.65, 118.2, 6, 10, 4.5, 3.55, 1.35);
    rc(106, 102, 27, 53, 60, 0.3); t("Paper Code", 119.5, 106.5, { align: "center" }, 7.5, "bold"); ln(106, 108, 133, 108, 120, 0.2);
    entry(108.2, 109.5, 4, 5.15, 5.4); grid(110.8, 118.2, 4, 10, 5.15, 3.55, 1.35);
    // Urdu instructions
    const hh = ur(["ہدایات"], 135, 94, { w: 53, pt: 8.5, bold: true });
    ur(UR.hid, 135, 94 + hh, { w: 53, pt: 5.4, bullet: true, gap: 0.3 });
    // instructions box
    rc(88, 162, 95, 50, 20, 0.4); t("INSTRUCTIONS", 135.5, 169, { align: "center" }, 11, "bold");
    let yy = 174;
    [["Use BLUE/BLACK ball pen or marker ONLY."], ["Fill/Shade the circle completely."]].forEach(([s]) => { pdf.setFillColor(40); pdf.circle(92 + dx, yy - 0.9, 0.6, "F"); t(s, 95, yy, {}, 6.5); yy += 4.2; });
    pdf.setFillColor(40); pdf.circle(92, yy - 0.9, 0.6, "F");
    t("EXAMPLE", 95, yy, {}, 6.3); t("(I) CORRECT", 112, yy, {}, 6.3); bub(133, yy - 1, 1.8, "", { fill: 1 });
    t("(II) INCORRECT", 138, yy, {}, 6.3); bub(161, yy - 1, 1.8, "", { x: 1 }); t("(III) INCORRECT", 164, yy, {}, 6.3);
    yy += 4.4;
    pdf.splitTextToSize("Folding, Stapling, Cutting and putting unnecessary signs and identification on the sheet is strictly NOT allowed.", 86).forEach((s, i) => { if (!i) { pdf.setFillColor(40); pdf.circle(92, yy - 0.9, 0.6, "F"); } t(s, 95, yy, {}, 6.3); yy += 3.2; });
    yy += 1; pdf.setFillColor(40); pdf.circle(92, yy - 0.9, 0.6, "F");
    pdf.splitTextToSize("Please write the Roll No. Paper Code in the space allocated above the circles and carefully fill/shade the circles.", 86).forEach((s) => { t(s, 95, yy, {}, 6.3); yy += 3.2; });
    t("DISCLAIMER:", 91, 205.5, {}, 5.6, "bold"); t("IN CASE OF INCOMPLETE/CANCELLATION/MULTIPLE FILLING OF CIRCLES,", 106, 205.5, {}, 5.2, "bold"); t("THE ANSWER SHALL BE DECLARED AS WRONG.", 106, 208.6, {}, 5.2, "bold");
    // candidate fields
    [["Name:", st.studentName], ["Father's Name:", st.fatherName], ["Roll Number (In words):", st.rollNumber], ["Signature of Candidate:", ""]].forEach(([l, v], i) => {
      const fy = 212 + i * 11.8; rc(88, fy, 95, 11.8, 20, 0.35); t(l, 91, fy + 5, {}, 6.6, "normal", 40); if (v && cfg.showStudentFields) t(v, 93 + l.length * 1.45, fy + 5, {}, 7.5, "bold", 30);
    });
    rc(89.5, 260.2, 82, 8.4, 20, 0.35); t("Signature of Deputy Superintendent:", 92, 265.6, {}, 6.4);
    // right vertical site text
    const a1 = "For Smart Syllabus & Pairing Scheme, visit ";
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(6.8); const w1 = pdf.getTextWidth(a1);
    pdf.setFont("helvetica", "bold"); pdf.setFontSize(7.6); const w2 = pdf.getTextWidth(SITE); const y0 = 178 + (w1 + w2) / 2;
    t(a1, 199, y0, { angle: 90 }, 6.8, "normal", 60); t(SITE, 199, y0 - w1, { angle: 90 }, 7.6, "bold", A);
    // footer
    ln(12, 286, 198, 286, 215, 0.3);
    t(FOOTER_TEXT, 105, 291, { align: "center" }, 6.6, "bold", A);
    t(`Page ${p} of ${N}`, 198, 291, { align: "right" }, 6.2, "bold", 70);
  };

  /* ───── NOT FOR USE ───── */
  const blank = (p) => {
    dx = 0; folio(p); pdf.setFont("helvetica", "normal"); pdf.setFontSize(82);
    const w = pdf.getTextWidth("NOT FOR USE"), c = Math.SQRT1_2;
    t("NOT FOR USE", 102 - (w / 2) * c, 155 + (w / 2) * c, { angle: 45 }, 82, "normal", 178);
  };

  /* ───── MCQ + AWARD SHEET ───── */
  const mcq = (p, part) => {
    folio(p);
    rc(25.8, 36.5, 106.6, 84, 20, 0.35); t("INSTRUCTIONS", 79, 41.8, { align: "center" }, 11.5, "bold");
    let y = 46.6; const dot = (yy) => { pdf.setFillColor(30); pdf.circle(28.6 + dx, yy - 0.9, 0.6, "F"); };
    [["Use BLUE/BLACK ball pen or marker ONLY."], ["Fill/Shade the circle completely."]].forEach(([s]) => { dot(y); t(s, 31.5, y, {}, 6.8); y += 3.5; });
    dot(y); t("EXAMPLE", 31.5, y, {}, 6.4, "bold"); t("(I) CORRECT", 47, y, {}, 6.4); bub(64.5, y - 1, 1.8, "", { fill: 1 });
    t("(II) INCORRECT", 69, y, {}, 6.4); bub(93, y - 1, 1.8, "", { x: 1 }); t("(III) INCORRECT", 97, y, {}, 6.4); bub(123, y - 1, 1.8, "", { half: 1 });
    y += 3.7;
    [["Folding, Stapling, Cutting and putting unnecessary signs and Identification on the sheet is strictly NOT allowed.", 3.2], ["Please write the Roll No. Paper Code in the space allocated above the circles and carefully fill/shade the circles.", 3.2]].forEach(([s, h]) => {
      dot(y); pdf.splitTextToSize(s, 96).forEach((l) => { t(l, 31.5, y, {}, 6.6); y += h; }); y += 0.4;
    });
    t("DISCLAIMER:", 28, y + 0.5, {}, 6, "bold"); t("In Case of Incomplete / Cancellation / Multiple filling", 47, y + 0.5, {}, 6, "normal"); t("of Circles, The Answer Shall be Declared as Wrong.", 47, y + 3.2, {}, 6);
    // Urdu example + instructions
    rc(28, 79, 19, 21, 30, 0.3);
    const mh = ur(["مثال"], 28, 74.5, { w: 19, pt: 8, bold: true, align: "center" });
    [["صحیح (۱)", { fill: 1 }], ["غلط (۲)", { x: 1 }], ["غلط (۳)", { half: 1 }]].forEach(([s, o], i) => { bub(31.2, 83 + i * 6.5, 1.8, "", o); ur([s], 33, 80 + i * 6.5, { w: 13, pt: 5.6, align: "right" }); });
    const h1 = ur(["ہدایات"], 53, 76, { w: 71, pt: 7.5, bold: true });
    ur([...UR.hid, UR.note], 53, 76 + h1, { w: 71, pt: 5.2, bullet: true, gap: 0.2 });
    // paper code / board id
    rc(133.5, 37, 24, 74, 40, 0.3); t("Paper", 145.5, 44.2, { align: "center" }, 11, "bold"); t("Code", 145.5, 49, { align: "center" }, 11, "bold");
    entry(135, 52, 4, 5.2, 7); grid(137.6, 64.5, 4, 10, 5.2, 4.55, 1.75);
    rc(159.8, 37, 32.7, 74, 40, 0.3); t("Sub-Examiner", 176.2, 44.2, { align: "center" }, 10.5, "bold"); t("Board I.D.", 176.2, 49, { align: "center" }, 10.5, "bold");
    entry(161.3, 52, 6, 5.2, 7); grid(163.9, 64.5, 6, 10, 5.2, 4.55, 1.75);
    // response part
    t("MCQs RESPONSE PART", 31.5, 125.5, {}, 12.5, "bold"); t("(TO BE FILLED BY THE STUDENT)", 85, 125.2, {}, 6.2, "bold");
    ur(["(امیدوار خود پُر کرے)"], 150, 119.8, { w: 43, pt: 7 });
    rc(24.7, 129, 168.9, 10.7, 20, 0.35);
    const nh = urduImg([UR.mcq], { w: 150, pt: 6.8, align: "center" }); pdf.addImage(nh.url, "PNG", 34 + dx, 131.2 - nh.h / 2 + 0.6, nh.w, nh.h, nh.alias, "FAST");
    { const msg = tpl?.mcq?.instruction || "PLEASE CAREFULLY READ THE QUESTIONS FROM YOUR PAPER AND FILL THE CIRCLES AGAINST EACH"; let fs = 7; pdf.setFont("helvetica", "bold"); while (fs > 4.5) { pdf.setFontSize(fs); if (pdf.getTextWidth(msg) <= 160) break; fs -= 0.25; } t(msg, 109, 137.6, { align: "center" }, fs, "bold"); }
    const from = part?.from || 0;
    const count = part ? part.count : tpl ? Math.min(32, Math.max(1, +tpl.mcq.count || 1)) : Math.min(32, Math.max(4, +cfg.mcq || 24));
    const cols = tpl || part ? Math.min(4, Math.ceil(count / 6)) : 4, rowsN = Math.ceil(count / cols), sh = (rowsN - 6) * 6.7, cpitch = 166 / cols, cox = (cpitch - 41.5) / 2;
    bracket(24.7, 141, 193.6, 191 + sh);
    for (let c = 0; c < cols; c++) {
      const x = 37 + cox + c * cpitch; pdf.setFillColor(12); pdf.rect(x + dx, 143, 27.6, 5.2, "F"); ln(x, 143, x, 149 + rowsN * 6.7, 20, 0.5);
      ["A", "B", "C", "D"].forEach((l, i) => t(l, x + 4 + i * 6.8, 147.1, { align: "center" }, 8.5, "bold", 255));
      for (let r = 0; r < rowsN; r++) {
        const n = c * rowsN + r + 1; if (n > count) break; const yy = 153 + r * 6.7;
        t(`${n + from}.`, x - 3, yy + 1.2, { align: "right" }, 8.2, "bold"); ["A", "B", "C", "D"].forEach((l, i) => bub(x + 4 + i * 6.8, yy, 2.2, l));
      }
    }
    if (part && part.i > 0) return; // one award sheet per paper
    // award sheet
    const ay = 195 + sh; t("AWARD SHEET", 31.5, ay, {}, 12.5, "bold"); t("(FOR OFFICIAL USE IN MARKING CENTRE)", 78, ay, {}, 6.2, "bold");
    ur(["(صرف ممتحن پُر کرے)"], 150, ay - 5.4, { w: 43, pt: 7 });
    bracket(24.7, ay + 3.8, 193.6, 273); const pitch = (47.7 - sh) / 9;
    const cq = combo ? comboQuestions(combo) : null;
    const heads = combo ? ["MCQs", ...(cq.short ? [`Q.${cq.short}`] : []), ...cq.longs.map((n) => `Q.${n}`), "TOTAL"] : tpl ? ["MCQs", ...tpl.shorts.map((s) => qTag(s.label)), ...tpl.longs.map((s) => qTag(s.label)), "TOTAL"] : ["MCQs", "Q.2", "Q.3", "Q.4", "Q.5", "Q.6", "Q.7", "Q.8", "Q.9", "TOTAL"];
    heads.forEach((h, i) => {
      const isTot = i === heads.length - 1;
      const x = tpl || combo ? 30.4 + i * ((172.2 - 30.4) / (heads.length - 1)) : 30.4 + i * 15.75, w = isTot ? 18.7 : combo ? Math.min(24, (172.2 - 30.4) / (heads.length - 1) - 1.5) : tpl ? 24 : 10, d = isTot ? 3 : 2, top = ay + 6;
      rc(x, top, w, 9, 20, 0.35); ln(x, top + 4.6, x + w, top + 4.6, 20, 0.3);
      t(h, x + w / 2, top + 3.4, { align: "center" }, 6.4, "bold"); t("Marks", x + w / 2, top + 8, { align: "center" }, 6.4, "bold");
      entry(x, top + 9, d, w / d, 7); grid(x + w / d / 2, top + 19, d, 10, w / d, pitch, Math.min(1.8, pitch * 0.36));
    });
    t("Signature of Sub-Examiner", 30, 279, {}, 7.8); ln(70, 279.4, 98, 279.4, 20, 0.3);
  };

  /* ───── SHORT / LONG / ROUGH ───── */
  const blocksTotal = nShort * 2, per = Math.max(1, Math.floor(blocksTotal / 3));
  const qOf = (b) => (b < per * 3 ? 2 + Math.floor(b / per) : null);
  const qHead = (y0, num, labels, tail, second) => {
    const yc = y0 + 4.9; t(`Q. No.${num ? " " + num : ""}`, 25.6, yc + 1.5, {}, 10, "bold");
    const bx = num ? 43 : 41; rc(bx, yc - 3.6, 6, 7.2, 50, 0.3); let x = bx + 10.2;
    labels.forEach((l, i) => bub(x + i * 6.4, yc, 2.4, l, { fs: 5 })); x += labels.length * 6.4;
    if (tail) tail(x, yc);
  };
  const dashed = (y) => { pdf.setLineDash([1, 1.3], 0); ln(57, y, 160, y, 90, 0.25); pdf.setLineDash([], 0); };
  const short = (idx) => {
    if (idx === 0) t("(Section I) - Short Questions", 109, 35.2, { align: "center" }, 9.5, "bold");
    rc(24.7, 37.7, 168.5, 245, 110, 0.2);
    [0, 1].forEach((k) => {
      const y0 = k ? 162 : 37.7, q = qOf(idx * 2 + k);
      if (k) dashed(157.5);
      if (q == null) return;
      qHead(y0, q, ROM.slice(0, +cfg.shortOpts));
      for (let i = 0; i < 11; i++) ln(24.7, y0 + 9.6 + i * 10.05, 193.2, y0 + 9.6 + i * 10.05, 150, 0.2);
    });
  };
  /* template short/long pages — heading style matches the BISE sheet:
     SHORT : "Q. No. 2" (printed) + write-in box + circled roman bubbles (i)…(n) for ALL parts of that question.
     LONG  : page 1 of each question → "Q. No." + write-in box + bubbles (5)(6)(7) (one per long question) + "(Page 1 of n)";
             later pages → only "(Page k of n)" above the ruled lines.
     Everything (numbers, part counts, pages, line spacing) comes from the template object. */
  const BLOCKS_PER_SHORT_PAGE = 2;
  const tplSec = (kind, si, k) => {
    const list = kind === "short" ? tpl.shorts : tpl.longs, q = list[si];
    const P = Math.max(1, Math.floor(+q.pages) || 1), gap = Math.max(5, +q.lineGap || 10);
    const num = String(q.label || "").replace(/\D/g, "");
    if (si === 0 && k === 0) t(kind === "short" ? `(Section I) - ${q.title}` : `(Section II) ${q.title}`, 109, 35.2, { align: "center" }, 9.5, "bold");
    rc(24.7, 37.7, 168.5, 245, 110, 0.2);
    if (kind === "short") {
      const labels = Array.from({ length: Math.max(1, +q.parts || 1) }, (_, i) => roman(i + 1)), H = 245 / BLOCKS_PER_SHORT_PAGE;
      for (let j = 0; j < BLOCKS_PER_SHORT_PAGE; j++) {
        const y0 = 37.7 + j * H, yc = y0 + 4.9; if (j) dashed(y0 - 0.2);
        t(`Q. No. ${num}`, 25.6, yc + 1.5, {}, 10, "bold");
        rc(43, yc - 3.6, 6, 7.2, 50, 0.3);
        labels.forEach((l, i) => bub(53.2 + i * 6.4, yc, 2.4, l, { fs: l.length > 2 ? 4.4 : 5 }));
        for (let y = y0 + 9.6; y < y0 + H - 1; y += gap) ln(24.7, y, 193.2, y, 150, 0.2);
      }
    } else {
      const yc = 37.7 + 4.9, nums = list.map((s) => String(s.label || "").replace(/\D/g, "")).filter(Boolean);
      if (k === 0) {
        t("Q. No.", 25.6, yc + 1.5, {}, 10, "bold"); rc(41, yc - 3.6, 6, 7.2, 50, 0.3);
        nums.forEach((n, i) => bub(51.2 + i * 7.4, yc, 3, n, { fs: 8.5, st: "bold", col: 30 }));
        t(`(Page 1 of ${P})`, 51.2 + nums.length * 7.4 - 1.4, yc + 1.2, {}, 7.5);
      } else t(`(Page ${k + 1} of ${P})`, 27, 44.2, {}, 7.5);
      for (let y = 47.3; y < 281; y += gap) ln(24.7, y, 193.2, y, 150, 0.2);
    }
  };
  const tplNote = (kind, si) => { const q = (kind === "short" ? tpl.shorts : tpl.longs)[si]; pdf.setFont("helvetica", "italic"); pdf.setFontSize(7.2); pdf.splitTextToSize(q.instruction || "", 150).slice(0, 2).forEach((l, i) => t(l, 109, 22.8 + i * 3, { align: "center" }, 7, "italic", 70)); };
  const long = (k, first) => {
    if (first) t("(Section II) Long Questions", 109, 35.2, { align: "center" }, 9.5, "bold");
    rc(24.7, 37.7, 168.5, 245, 110, 0.2);
    const five = +cfg.longOpts === 5, labels = five ? ["5", "6", "7", "8", "9"] : ["5", "6", "7"];
    if (k === 1) qHead(37.7, null, labels, (x, yc) => {
      let xx = x - 3.8;
      if (five) { rc(xx, yc - 3.6, 6, 7.2, 50, 0.3); xx += 10; ["A", "B"].forEach((l, i) => bub(xx + i * 6.4, yc, 2.4, l)); xx += 11.5; }
      t(`(Page 1 of ${nPer})`, xx, yc + 1.2, {}, 7.5);
    }); else t(`(Page ${k} of ${nPer})`, 27, 44.2, {}, 7.5);
    for (let i = 0; 47.3 + i * 10.05 < 281; i++) ln(24.7, 47.3 + i * 10.05, 193.2, 47.3 + i * 10.05, 150, 0.2);
  };
  const rough = () => {
    rc(15.5, 40, 168.5, 242, 110, 0.5); pdf.setFillColor(255); pdf.rect(19 + dx, 38, 30, 4, "F"); t("ROUGH WORK", 20.5, 41.5, {}, 11, "bold");
  };

  /* ───── test-combination pages ───── */
  const ruled = (from, to, gap) => { for (let y = from; y < to; y += gap) ln(24.7, y, 193.2, y, 150, 0.2); };
  const comboShort = (it) => {
    t("Short Questions", 109, 35.2, { align: "center" }, 11, "bold");
    rc(24.7, 37.7, 168.5, 245, 110, 0.2);
    for (let j = 0; j < it.count; j++) {
      const y0 = 37.7 + j * 122.5;
      if (j) ln(24.7, y0, 193.2, y0, 40, 0.5);
      t(`Q. No. ${it.q}  (${roman(it.from + j + 1)})`, 27, y0 + 6.4, {}, 11, "bold");
      ruled(y0 + 11, y0 + 121, 10);
    }
  };
  const comboLong = (it) => {
    t("Long Question", 109, 35.2, { align: "center" }, 11, "bold");
    rc(24.7, 37.7, 168.5, 245, 110, 0.2);
    t(`Q. No. ${it.q}  (Page ${it.k} of 2)`, 27, 44.1, {}, 11, "bold");
    ruled(50, 281, 10);
  };

  /* ───── render ───── */
  let done = 0;
  for (const st of students) {
    student = st;
    for (let i = 0; i < plan.length; i++) {
      const p = i + 1, it = plan[i]; if (done) pdf.addPage("a4", "p");
      if (it.t === "cover") { cover(st, p); }
      else {
        chrome(p); dx = duplex && p % 2 === 0 ? -7.3 : 0;
        if (it.t === "blank") { dx = 0; blank(p); }
        else if (it.t === "mcq") { dx = duplex && p % 2 === 0 ? -7.3 : 0; mcq(p); }
        else if (it.t === "cmcq") { mcq(p, it); }
        else if (it.t === "cshort" || it.t === "clong") { folio(p); note(); (it.t === "cshort" ? comboShort : comboLong)(it); }
        else if (it.t === "tsec") { folio(p); tplNote(it.kind, it.si); note(); tplSec(it.kind, it.si, it.i); }
        else { folio(p); note(); if (it.t === "short") short(it.i); else if (it.t === "long") long(it.k, it.first); else rough(); }
      }
      dx = 0; done++; onProgress?.(done / total);
      if (done % 2 === 0) await new Promise((r) => setTimeout(r));
    }
  }
  return pdf;
}