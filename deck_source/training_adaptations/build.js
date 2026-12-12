const fs = require("fs");
const { C, makeDeck } = require("./lib.js");
const { USED, setUsed } = require("./refs.js");
// number only the references cited on slides
setUsed(new Set([...fs.readFileSync(__filename, "utf8").matchAll(/refs: \[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/"([A-Za-z0-9]+)"/g)].map((x) => x[1]))));
const pres = makeDeck();
const { R, h, rich, bullets } = require("./render.js")(pres);
const V = require("./visuals.js")(pres, h, rich);
const { T, box, rect, oval, arrow, pill, logo, line, curve, axes } = h;
const OUT = process.argv[2] || "ta.pptx";

// ---------- native diagrams used by the revised slides ----------
// Blood glucose vs muscle glycogen entering glycolysis
function glycoLanes(s, x, y, w) {
  const nw = 1.42, gap = (w - 5 * nw - 1.5) / 5, nh = 0.82, lanes = [y + 0.32, y + 1.6];
  const cx = (i) => x + i * (nw + gap);
  const node = (i, ly, t, sub, o = {}) => { box(s, cx(i), ly, nw, nh, { fill: o.fill ?? C.PANEL2, line: o.line ?? C.EDGE }); T(s, [{ text: t, options: { bold: true, color: C.TXT, breakLine: true } }, { text: sub, options: { fontSize: 8.5, color: C.MUT } }], { x: cx(i) + 0.08, y: ly, w: nw - 0.16, h: nh, fontSize: 10.5, align: "center", valign: "middle" }); };
  const atp = (x1, x2, ly, txt, kind) => {
    arrow(s, x1 + 0.03, ly + nh / 2, x2 - 0.03, ly + nh / 2, C.MUT, 1.6);
    const pw = 0.74, px = (x1 + x2) / 2 - pw / 2;
    pill(s, txt, px, ly + nh / 2 - 0.42, pw, 0.26, kind === "+" ? C.MID : kind === "-" ? C.ROYAL : C.DIM, { fs: 9, fill: kind === "-" ? C.ROYAL : C.WHITE, tc: kind === "-" ? C.WHITE : undefined });
  };
  T(s, "BLOOD GLUCOSE", { x, y: lanes[0] - 0.3, w: 3, h: 0.26, fontSize: 10, bold: true, color: C.MUT, charSpacing: 1.5 });
  T(s, "MUSCLE GLYCOGEN", { x, y: lanes[1] - 0.3, w: 3, h: 0.26, fontSize: 10, bold: true, color: C.ROYAL, charSpacing: 1.5 });
  // lane A
  node(0, lanes[0], "Glucose", "enters the fiber from the blood (GLUT4)");
  atp(cx(0) + nw, cx(2), lanes[0], "−1 ATP", "-");
  T(s, "hexokinase", { x: cx(1), y: lanes[0] + nh / 2 + 0.06, w: nw, h: 0.24, fontSize: 9, italic: true, color: C.ROYAL, align: "center" });
  node(2, lanes[0], "Glucose-6-phosphate", "same molecule in both lanes", { fill: C.CREAM, line: C.ROYAL });
  atp(cx(2) + nw, cx(3), lanes[0], "−1 ATP", "-");
  node(3, lanes[0], "Fructose-1,6-bisphosphate", "PFK step");
  atp(cx(3) + nw, cx(4), lanes[0], "+4 ATP", "+");
  node(4, lanes[0], "2 Pyruvate", "end of glycolysis");
  // lane B
  node(0, lanes[1], "Glycogen", "one glucose unit is removed", { fill: C.CREAM, line: C.ROYAL });
  atp(cx(0) + nw, cx(1), lanes[1], "0 ATP", "0");
  node(1, lanes[1], "Glucose-1-phosphate", "phosphorylase uses Pi, not ATP");
  atp(cx(1) + nw, cx(2), lanes[1], "0 ATP", "0");
  node(2, lanes[1], "Glucose-6-phosphate", "mutase step, no ATP", { fill: C.CREAM, line: C.ROYAL });
  atp(cx(2) + nw, cx(3), lanes[1], "−1 ATP", "-");
  node(3, lanes[1], "Fructose-1,6-bisphosphate", "PFK step");
  atp(cx(3) + nw, cx(4), lanes[1], "+4 ATP", "+");
  node(4, lanes[1], "2 Pyruvate", "end of glycolysis");
  // net results
  const nx = x + w - 1.35;
  [[lanes[0], "NET 2 ATP", "4 made − 2 invested", false], [lanes[1], "NET 3 ATP", "4 made − 1 invested", true]].forEach(([ly, a, b2, hot]) => {
    arrow(s, cx(4) + nw + 0.03, ly + nh / 2, nx - 0.04, ly + nh / 2, C.MUT, 1.6);
    box(s, nx, ly, 1.35, nh, { fill: hot ? C.ROYAL : C.WHITE, line: C.ROYAL, lw: 1.5 });
    T(s, [{ text: a, options: { bold: true, fontSize: 15, color: hot ? C.WHITE : C.ROYAL, breakLine: true } }, { text: b2, options: { fontSize: 8.5, color: hot ? C.WHITE : C.MUT } }], { x: nx, y: ly, w: 1.35, h: nh, align: "center", valign: "middle" });
  });
}

// Blood lactate curve with thresholds, training zones and intensity domains
function lactZones(s, x, y, w, hh) {
  const X = x + 0.6, Y = y + 0.62, W = w - 0.75, Hh = hh - 1.35;
  const L = (t) => 1 + 0.4 * t + 0.08 * Math.exp(6.2 * t); // illustrative
  const k = 0.72, u1 = 0.33 / k, u2 = 0.52 / k;
  const band = (u0, uE, fill, ft, t1, t2, tc) => {
    rect(s, X + u0 * W, Y, (uE - u0) * W, Hh, { fill, ft });
    T(s, [{ text: t1, options: { bold: true, fontSize: 9.5, color: tc, breakLine: true } }, { text: t2, options: { fontSize: 8.5, color: tc } }], { x: X + u0 * W + 0.06, y: Y - 0.6, w: (uE - u0) * W - 0.12, h: 0.55, align: "center", valign: "bottom" });
  };
  band(0, u1, C.GREY, 30, "ZONE 1 · LOW", "below LT1 / VT1", C.MUT);
  band(u1, u2, C.CYAN, 70, "ZONE 2 · MODERATE", "between thresholds", C.BLUE);
  band(u2, 1, C.ROYAL, 85, "ZONE 3 · HIGH", "above LT2 / VT2", C.ROYAL);
  [0, 2, 4, 6, 8].forEach((v) => { const yy = Y + Hh - (v / 8) * Hh; line(s, X - 0.06, yy, X, yy, C.MUT, 1); T(s, String(v), { x: X - 0.4, y: yy - 0.11, w: 0.3, h: 0.22, fontSize: 9.5, color: C.MUT, align: "right" }); });
  const y4 = Y + Hh * 0.5;
  line(s, X, y4, X + W, y4, C.MUT, 1.25, { dash: "dash" });
  T(s, "4 mmol/L (OBLA): a fixed reference, not an individual threshold", { x: X + 0.08, y: y4 - 0.27, w: 4.2, h: 0.24, fontSize: 9, italic: true, color: C.MUT });
  curve(s, X, Y, W, Hh, (u) => L(u * k) / 8, { color: C.ROYAL, lw: 3.25 });
  axes(s, X, Y, W, Hh, "Exercise intensity (running speed or cycling power) →", "Blood lactate (mmol/L)");
  [[u1, "LT1 / VT1"], [u2, "LT2 / VT2 (≈ MLSS)"]].forEach(([u, t], i) => {
    const px = X + u * W, py = Y + Hh - (L(u * k) / 8) * Hh;
    line(s, px, py, px, Y + Hh, C.ROYAL, 1.25, { dash: "sysDot" });
    oval(s, px - 0.09, py - 0.09, 0.18, 0.18, { fill: C.WHITE, line: C.ROYAL, lw: 2.25 });
    T(s, t, { x: i ? px + 0.14 : px - 1.05, y: i ? py + 0.02 : py - 0.34, w: i ? 1.9 : 1.0, h: 0.24, fontSize: 10, bold: true, color: C.ROYAL, align: i ? "left" : "right" });
  });
  // intensity domains strip
  const sy = Y + Hh + 0.42;
  [[0, u1, "Moderate domain", C.GREY, C.TXT], [u1, u2, "Heavy domain", C.CYAN, C.TXT], [u2, 1, "Severe domain (above CP)", C.ROYAL, C.WHITE]].forEach(([a, b2, t, f, tc]) => {
    rect(s, X + a * W, sy, (b2 - a) * W, 0.26, { fill: f }); T(s, t, { x: X + a * W, y: sy, w: (b2 - a) * W, h: 0.26, fontSize: 9, bold: true, color: tc, align: "center", valign: "middle" });
  });
  T(s, "Illustrative curve for one person. The lactate values at LT1 and LT2 differ between individuals.", { x: X, y: sy + 0.3, w: W, h: 0.22, fontSize: 8.5, italic: true, color: C.DIM });
}

// Power–duration curve with CP and the W′ "work above CP" area
function cpW(s, x, y, w, hh) {
  const X = x + 0.45, Y = y + 0.2, W = w - 0.6, Hh = hh - 0.6;
  const cp = 0.36, Wp = 0.045, P = (t) => Math.min(1, cp + Wp / Math.max(t, 0.001));
  const t1 = 0.22, p1 = P(t1);
  rect(s, X, Y + Hh - p1 * Hh, t1 * W, (p1 - cp) * Hh, { fill: C.CYAN, ft: 45 });
  T(s, [{ text: "W′", options: { bold: true, fontSize: 15, color: C.ROYAL, breakLine: true } }, { text: "= (P − CP) × t", options: { fontSize: 9.5, color: C.ROYAL } }], { x: X + 0.05, y: Y + Hh - p1 * Hh + 0.05, w: t1 * W - 0.1, h: (p1 - cp) * Hh - 0.1, align: "center", valign: "middle" });
  curve(s, X, Y, W, Hh, (t) => P(t), { color: C.ROYAL, lw: 3, t0: 0.05, t1: 1 });
  line(s, X, Y + Hh - cp * Hh, X + W, Y + Hh - cp * Hh, C.MID, 2, { dash: "dash" });
  T(s, "CP (asymptote)", { x: X + W - 1.6, y: Y + Hh - cp * Hh + 0.06, w: 1.55, h: 0.24, fontSize: 10, bold: true, color: C.BLUE, align: "right" });
  line(s, X + t1 * W, Y + Hh - p1 * Hh, X + t1 * W, Y + Hh, C.MUT, 1, { dash: "sysDot" });
  T(s, "t", { x: X + t1 * W - 0.1, y: Y + Hh + 0.02, w: 0.2, h: 0.22, fontSize: 10, bold: true, color: C.MUT, align: "center" });
  T(s, "P", { x: X - 0.3, y: Y + Hh - p1 * Hh - 0.11, w: 0.22, h: 0.22, fontSize: 10, bold: true, color: C.MUT, align: "right" });
  T(s, "Severe domain: above CP", { x: X + W * 0.45, y: Y + Hh - cp * Hh - 0.62, w: 2.5, h: 0.24, fontSize: 9.5, bold: true, color: C.ROYAL });
  T(s, "Heavy and moderate domains: below CP", { x: X + W * 0.35, y: Y + Hh - cp * Hh + 0.55, w: 3.2, h: 0.24, fontSize: 9.5, bold: true, color: C.MUT });
  axes(s, X, Y, W, Hh, "Time to task failure →", "Power output");
}

// VO2 kinetics in the three intensity domains
function domains(s, x, y, w, hh) {
  const pw = (w - 0.5) / 3, defs = [
    ["MODERATE", "Below LT1 / GET", C.GREY, C.TXT, (t) => 0.1 + 0.32 * (1 - Math.exp(-t / 0.07)), 1, ["VO₂ reaches a steady state within minutes", "Blood lactate stays near baseline", "Can be sustained for a long time"]],
    ["HEAVY", "Between LT1 and CP", C.CYAN, C.TXT, (t) => 0.1 + 0.48 * (1 - Math.exp(-t / 0.08)) + 0.14 * (1 - Math.exp(-t / 0.3)), 1, ["VO₂ rises more slowly, then stabilizes", "Lactate is elevated but stable", "Steady state is still possible"]],
    ["SEVERE", "Above CP", C.ROYAL, C.WHITE, (t) => 0.1 + 0.55 * (1 - Math.exp(-t / 0.08)) + 0.3 * t, 0.62, ["No steady state: VO₂ climbs toward VO₂max", "Lactate and fatigue keep rising", "Task failure once W′ is used up"]],
  ];
  defs.forEach(([t, sub, f, tc, fn, tEnd, pts], i) => {
    const px = x + i * (pw + 0.25);
    rect(s, px, y, pw, 0.5, { fill: f }); T(s, [{ text: t + "  ", options: { bold: true, fontSize: 12, color: tc } }, { text: sub, options: { fontSize: 10, color: tc } }], { x: px + 0.15, y, w: pw - 0.3, h: 0.5, valign: "middle" });
    box(s, px, y + 0.5, pw, hh - 0.5, { fill: C.PANEL, r: 0.02 });
    const X = px + 0.45, Y = y + 0.75, W = pw - 0.7, Hh = 1.35;
    line(s, X, Y + Hh * 0.1, X + W, Y + Hh * 0.1, C.MUT, 1, { dash: "dash" });
    T(s, "VO₂max", { x: X + W - 0.75, y: Y + Hh * 0.1 - 0.24, w: 0.75, h: 0.22, fontSize: 8.5, color: C.MUT, align: "right" });
    curve(s, X, Y, W, Hh, fn, { color: C.ROYAL, lw: 2.75, t1: tEnd });
    if (tEnd < 1) { T(s, "task failure", { x: X + tEnd * W - 0.2, y: Y + 0.18, w: 1.0, h: 0.22, fontSize: 8.5, bold: true, color: C.ROYAL }); line(s, X + tEnd * W, Y + Hh * 0.1, X + tEnd * W, Y + Hh, C.ROYAL, 1, { dash: "sysDot" }); }
    axes(s, X, Y, W, Hh, "Time at constant power →", "VO₂");
    bullets(s, pts, px + 0.2, Y + Hh + 0.45, pw - 0.35, { fs: 11.5, gap: 0.08 });
  });
}

let I; // illustrations, rendered before the slides are built
function deck() {
// ================= OPENING =================
{
  const s = pres.addSlide({ masterName: "PLAIN" });
  rect(s, 7.35, 0, 5.983, 7.5, { fill: C.ROYAL, name: "GRAD_CYAN_ROYAL" });
  logo(s, 8.35, 0.9, 1.35, true);
  const steps = ["Training stimulus", "Signaling", "Adaptation", "Performance"];
  steps.forEach((t, i) => { const yy = 3.0 + i * 0.95; box(s, 8.75, yy, 3.6, 0.62, { fill: i === 2 ? C.WHITE : C.ROYAL, line: C.WHITE, lw: 1, r: 0.31 });
    T(s, t, { x: 8.75, y: yy, w: 3.6, h: 0.62, fontSize: 14, bold: true, align: "center", valign: "middle", color: i === 2 ? C.ROYAL : C.WHITE });
    if (i < 3) arrow(s, 10.55, yy + 0.64, 10.55, yy + 0.93, C.WHITE, 1.5); });
  T(s, "EVIDENCE BASED FITNESS  ·  COURSE FOR PERSONAL TRAINERS", { x: 0.8, y: 1.3, w: 6.5, h: 0.3, fontSize: 9.5, bold: true, color: C.MID, charSpacing: 1.5 });
  T(s, "Training Adaptations", { x: 0.8, y: 1.8, w: 6.4, h: 1.7, fontSize: 44, bold: true, color: C.ROYAL });
  T(s, "Anaerobic & Aerobic Training", { x: 0.8, y: 3.45, w: 6.4, h: 0.6, fontSize: 24, color: C.TXT });
  line(s, 0.8, 4.35, 4.3, 4.35, C.EDGE, 1);
  T(s, "How the body responds to training, why it matters for performance, and how to coach it", { x: 0.8, y: 4.6, w: 6.0, h: 0.9, fontSize: 14, color: C.MUT });
  T(s, "Primary framework: NSCA's Essentials of Strength Training and Conditioning, Chapters 3, 5 and 6 · supported by peer-reviewed research", { x: 0.8, y: 6.5, w: 6.2, h: 0.5, fontSize: 9.5, color: C.DIM });
}
const CH = [
  { n: 1, t: "Bioenergetics of Exercise and Training", topics: ["Energy systems and ATP production", "Glycogen, glucose and fat as fuels", "How the systems interact", "Acute responses vs chronic adaptations"], obj: ["Explain how ATP is resynthesized during exercise", "Compare glycogen and blood glucose as glycolytic fuels", "Describe how the energy systems interact", "Distinguish acute responses from chronic adaptations"] },
  { n: 2, t: "Adaptations to Anaerobic Training", topics: ["Neural adaptations and the motor unit", "Muscle growth, satellite cells, architecture", "Tendon, bone and cartilage", "Hormones, blood pressure, concurrent training", "Strength, power, detraining and tapering"], obj: ["Explain neural and muscular adaptations", "Describe connective tissue adaptation", "Interpret hormonal and concurrent-training evidence", "Plan maintenance and tapering"] },
  { n: 3, t: "Adaptations to Aerobic Training", topics: ["Central cardiorespiratory adaptations", "Peripheral and metabolic adaptations", "Lactate thresholds and training zones", "Critical power and intensity domains", "Altitude, heat and lifestyle factors"], obj: ["Explain VO₂max and its limits", "Describe muscle-level aerobic adaptations", "Use thresholds and critical power to set intensity", "Apply altitude and heat principles"] },
];
R.section("COURSE OVERVIEW");
R.full({ title: "Course Map", lead: "Three chapters, following the NSCA framework: energy first, then how the body adapts to each type of training.", visual: (s, x, y, w, hh) => {
  const cw = (w - 0.5) / 3;
  CH.forEach((c, i) => { const cx = x + i * (cw + 0.25);
    box(s, cx, y, cw, hh, { fill: i === 0 ? C.CREAM : C.PANEL, line: i === 0 ? C.ROYAL : undefined });
    T(s, "CHAPTER " + c.n, { x: cx + 0.25, y: y + 0.22, w: cw - 0.5, h: 0.28, fontSize: 10.5, bold: true, color: C.MID, charSpacing: 2 });
    T(s, c.t, { x: cx + 0.25, y: y + 0.52, w: cw - 0.5, h: 0.75, fontSize: 17, bold: true, color: C.ROYAL });
    line(s, cx + 0.25, y + 1.38, cx + cw - 0.25, y + 1.38, C.EDGE, 1);
    bullets(s, c.topics, cx + 0.25, y + 1.55, cw - 0.5, { fs: 12.5, gap: 0.12 });
  });
} });
R.full({ title: "Learning Objectives", lead: "By the end of this course, you will be able to:", visual: (s, x, y, w, hh) => {
  const cw = (w - 0.5) / 3;
  CH.forEach((c, i) => { const cx = x + i * (cw + 0.25);
    rect(s, cx, y, cw, 0.5, { fill: C.ROYAL }); T(s, "CHAPTER " + c.n, { x: cx + 0.2, y, w: cw - 0.4, h: 0.5, fontSize: 11, bold: true, color: C.WHITE, valign: "middle", charSpacing: 2 });
    box(s, cx, y + 0.5, cw, hh - 0.5, { fill: C.PANEL, r: 0.02 });
    bullets(s, c.obj, cx + 0.22, y + 0.75, cw - 0.44, { fs: 13, gap: 0.18 });
  });
} });
R.cols({ title: "How to Read the Evidence in This Course", lead: "Every slide shows how strong the science behind it is.", cols: [
  { h: "Evidence tags", items: ["**ESTABLISHED**: consistent findings from human research", "**PROPOSED MECHANISM**: plausible, mainly cell/animal or indirect evidence", "**DEBATED**: experts disagree", "**ASSOCIATION, NOT CAUSATION**: observational data"] },
  { h: "Numbers", items: ["Study values are reported **as published**, with the study's context", "**NSCA REFERENCE VALUES**: figures reported in the NSCA textbook framework", "Schematics are labeled **ILLUSTRATIVE**, not data"] },
  { h: "Coaching guidelines", items: ["**COACHING GUIDELINE** = a sensible starting point, not a universal rule", "Adjust to the client's goal, training status, health and response", "Numbered references link to the final reference list"] },
] });

// ================= CHAPTER 1 =================
R.section("CHAPTER 1 · BIOENERGETICS OF EXERCISE & TRAINING");
R.cols({ title: "Anaerobic vs Aerobic Exercise", tags: ["CONCEPT"], refs: ["NSCA", "Gastin2001"], cols: [
  { h: "Anaerobic", hc: C.RED, sub: "ATP mainly from the phosphagen system and glycolysis", items: ["High intensity, short duration", "Heavy lifts, sprints, jumps, short intervals", "Main adaptations: nervous system, muscle size and strength, power, buffering"] },
  { h: "Aerobic", hc: C.BLUE, sub: "ATP mainly from oxidative metabolism in mitochondria", items: ["Lower intensity, longer duration", "Steady running, cycling, rowing, longer intervals", "Main adaptations: heart, blood volume, capillaries, mitochondria"] },
], apply: "These labels describe the **dominant** pathway. Every activity uses all energy systems at once." });
R.split({ title: "ATP: The Energy Currency of Muscle", tags: ["ESTABLISHED"], refs: ["NSCA"], lead: "ATP is the only energy source muscle can use directly for contraction.", points: ["Breaking ATP's last phosphate bond releases energy", "Three ATPase enzymes spend ATP: contraction, relaxation and keeping the muscle excitable", "Muscle stores only a small amount of ATP, so it must be **resynthesized continuously**", "Three energy systems rebuild ATP at different speeds"], visual: V.atp(), apply: "In hard efforts, fatigue appears when ATP resynthesis can no longer keep pace with ATP demand." });
R.split({ title: "The ATP–PCr (Phosphagen) System", tags: ["ESTABLISHED", "GUIDELINE"], refs: ["NSCA", "Harris1976"], lead: "Fastest ATP resynthesis: phosphocreatine (PCr) gives its phosphate to ADP.", points: ["PCr + ADP ⇄ ATP + Cr (creatine kinase)", "2 ADP ⇄ ATP + AMP (adenylate kinase); AMP also stimulates glycolysis", "Leads in the first seconds of maximal effort; small store", "PCr recovery is **biphasic**: fast half-time ~21–22 s, slow >170 s; blocking blood flow stops recovery"], visual: V.pcr(), apply: "Heavy or explosive sets: ~3–5 min rest is a starting point. It restores most, but not all, PCr." });
R.split({ title: "The Glycolytic System", tags: ["ESTABLISHED"], refs: ["NSCA", "Robergs2004"], lead: "Glycolysis breaks down glucose or glycogen to pyruvate, rebuilding ATP quickly.", points: ["Net ATP: **2** per glucose, **3** per glycogen unit", "PFK is the key regulator: slowed by high ATP, stimulated by AMP, ADP and Pi", "Pyruvate's fate depends on glycolytic rate vs mitochondrial capacity, not simply on oxygen", "Substantial contributor in intense efforts of ~30 s–2 min"], textW: 5.0, visual: V.glyco(), apply: "High-rep sets near failure and 30–120 s intervals tax glycolysis and muscle glycogen." });
R.cols({ title: "Lactate and Acidosis: What We Know", tags: ["DEBATED"], refs: ["Robergs2004", "Lindinger2005"], cols: [
  { h: "Model A · Robergs 2004", sub: "biochemical interpretation", items: ["H⁺ comes mainly from ATP breakdown outside the mitochondria", "In this model, pyruvate → lactate **consumes 1 H⁺ per pyruvate**", "So lactate production slows, rather than causes, acidosis"] },
  { h: "Model B · Lindinger 2005", sub: "physicochemical critique", items: ["pH is set by strong ions, CO₂ and weak acids", "Counting protons in single reactions is not the right method", "The question is framed differently"] },
  { h: "Agreed by both", hc: C.RED, line: C.RED, items: ["Lactate is a **fuel** (heart, slow-twitch fibers, liver)", "Lactate rises **alongside** acidosis: a useful marker", "Lactate does **not** cause next-day soreness"] },
], apply: "Tell clients: lactate is fuel, not waste, and it isn't why they're sore two days later." });
R.split({ title: "The Oxidative System", tags: ["ESTABLISHED"], refs: ["NSCA"], lead: "Mitochondria use oxygen to produce large amounts of ATP from carbohydrate, fat and some protein.", points: ["Fuels → acetyl-CoA → Krebs cycle → electron transport chain; oxygen is the **final electron acceptor**", "Approximate yields: ~32 ATP per glucose, ~33 per glycogen unit, >100 per palmitate", "**Palmitate** is a 16-carbon saturated fatty acid (C16:0), the standard example used to show the ATP yield of fat oxidation", "Slowest rate, largest capacity; refills PCr during rest"], visual: V.flowV([{ h: "Carbohydrate · fat · protein", t: "broken down to acetyl-CoA" }, { h: "Krebs cycle", t: "loads electron carriers (NADH, FADH₂)" }, { h: "Electron transport chain", t: "O₂ accepts electrons → water", hot: true }, { h: "ATP", t: "large yield, slow rate" }]), apply: "Aerobic fitness supports recovery between sets and repeated sprints, not just endurance." });
R.full({ title: "Glycogen vs Blood Glucose in Glycolysis", tags: ["ESTABLISHED"], refs: ["NSCA"], lead: "Both fuels end up as glucose-6-phosphate, but glycogen gets there without spending ATP.", visual: (s, x, y, w) => {
  glycoLanes(s, x, y - 0.05, w);
  const cy = y + 2.6, cw = (w - 0.45) / 4;
  [["Why +1 ATP?", "Glycogen phosphorylase splits off glucose-1-phosphate using inorganic phosphate (Pi), so the ATP-consuming hexokinase step is skipped."],
   ["Glycolysis only", "The extra ATP applies to glycolysis. It does not mean glycogen gives more ATP in every pathway (aerobic totals: ~32 vs ~33)."],
   ["Not free energy", "Storing glucose as glycogen earlier used energy (UTP) for each unit added, so the saving was 'paid for' during storage."],
   ["Branch points", "Units at glycogen branch points are released as free glucose and still need hexokinase, so the advantage applies to most, not all, units."]].forEach(([a, b], i) => {
    const bx = x + i * (cw + 0.15); box(s, bx, cy, cw, 1.12, { fill: i === 0 ? C.CREAM : C.PANEL });
    T(s, a, { x: bx + 0.15, y: cy + 0.1, w: cw - 0.3, h: 0.26, fontSize: 11.5, bold: true, color: C.ROYAL });
    T(s, b, { x: bx + 0.15, y: cy + 0.36, w: cw - 0.3, h: 0.74, fontSize: 9, color: C.TXT });
  });
}, apply: "Glycogen is a fast, local fuel inside the working fiber. That is why muscle glycogen stores matter for hard training." });
R.chart({ title: "Muscle Glycogen: Why Stores Matter Before Hard Work", tags: ["ESTABLISHED", "GUIDELINE"], refs: ["Hearris2018", "Bergstrom1967", "Krustrup2006"], lead: "Muscle glycogen is a key fuel during moderate-to-high-intensity exercise.", points: ["Glycogen use rises with exercise intensity and duration", "Classic diet study: higher muscle glycogen before exercise was linked to longer endurance time at a submaximal workload", "Soccer match: glycogen fell from 449 to 255 mmol/kg dry weight; **47%** of fibers were empty or almost empty afterwards", "Sprints were ~3% slower at the end of the match; low glycogen in individual fibers may explain this"], chart: { title: "Thigh muscle glycogen during a soccer match", labels: ["Before the match", "After the match"], series: [{ name: "Glycogen", values: [449, 255] }], unit: "mmol/kg dry weight" }, apply: "Before a match or a demanding session, clients should start with well-stocked glycogen: carbohydrate-rich meals beforehand and enough recovery between hard sessions. Refer specific intake targets to a sports dietitian." });
R.split({ title: "How the Energy Systems Interact", tags: ["ESTABLISHED", "ILLUSTRATIVE"], refs: ["Gastin2001", "NSCA"], lead: "All three systems contribute all the time. Intensity decides which one leads.", points: ["Trade-off: the fastest systems have the smallest capacity", "In **maximal** exercise, aerobic and anaerobic contributions are roughly equal at ~75 s (range 1–2 min)", "Zones of dominance apply only to all-out efforts", "Energy systems never switch on and off one at a time"], visual: V.continuum(), apply: "You can emphasize a system with intensity and duration, but you can never isolate one." });
R.table({ title: "Work-to-Rest Ratios for Interval Conditioning", tags: ["GUIDELINE", "TEXTBOOK"], refs: ["NSCA"], lead: "Starting guidelines for targeting an energy system in interval conditioning (NSCA)", headers: ["Emphasis", "% of max power", "Work duration", "Work : rest", "Resulting rest"], colW: [3.1, 2.1, 2.1, 2.1, 2.7], rows: [
  ["Phosphagen", "90–100%", "5–10 s", "1:12 – 1:20", "~1–3.5 min"], ["Fast glycolysis", "75–90%", "15–30 s", "1:3 – 1:5", "~45–150 s"], ["Fast glycolysis + oxidative", "30–75%", "1–3 min", "1:3 – 1:4", "~3–12 min"], ["Oxidative", "20–30%", "> 3 min", "1:1 – 1:3", "equal to 3× work"]],
  note: "These ratios are for **interval conditioning**, not rest between resistance-training sets. Adjust to the client's fitness and whether they can repeat the target output.", noteY: 3.85,
  apply: "Start with the guideline, then watch performance. If output drops sharply, extend rest or shorten the work." });
R.split({ title: "From Stimulus to Adaptation", tags: ["CONCEPT", "ESTABLISHED"], refs: ["MacDougall1977", "NSCA"], leadRows: [{ k: "Acute responses", t: "What happens during and shortly after one session" }, { k: "Chronic adaptations", t: "What changes after weeks to months of repeated training" }], points: ["Repeated stimulus → signaling → structural and enzymatic change → better function", "Example: after **5 months** of heavy resistance training, resting muscle CP rose **22%**, ATP **18%**, glycogen **66%** and creatine **39%**", "Five weeks of immobilization reversed much of this (CP −25%, glycogen −40%)"], fs: 13, visual: V.flowV([{ h: "1 · Stimulus", t: "mechanical tension · metabolic stress · impact" }, { h: "2 · Signaling", t: "e.g. mTOR, PGC-1α, bone-cell strain" }, { h: "3 · Adaptation", t: "proteins · enzymes · capillaries · collagen", hot: true }, { h: "4 · Function", t: "strength · power · VO₂max · buffering" }, { h: "5 · Performance", t: "sport and daily-life outcomes" }]), apply: "Adaptations are **reversible**: consistency matters more than any single session." });
R.table({ title: "Acute Responses vs Chronic Adaptations", tags: ["CONCEPT"], refs: ["NSCA", "MacDougall1985", "Ratamess2005", "Phillips1997"], headers: ["System", "Acute response (one session)", "Chronic adaptation (months)"], colW: [2.6, 4.75, 4.75], rowH: 0.6, rows: [
  ["Neuromuscular", "Recruitment and firing rate rise; acute fatigue", "Higher drive, better coordination, less coactivation"],
  ["Cardiovascular", "HR, BP and stroke volume rise (BP very high in heavy lifts)", "Lower resting and submaximal HR; cardiac remodeling"],
  ["Endocrine", "Transient hormone changes after high volume", "Inconsistent resting changes; tissue-level adaptations"],
  ["Metabolic", "PCr and glycogen fall; lactate and H⁺ rise", "Larger energy stores; more enzymes and mitochondria"],
  ["Muscle protein", "Synthesis and breakdown rise for up to ~48 h", "Hypertrophy when synthesis > breakdown over time"]], noteY: 5.3 });
R.full({ title: "How the Body Systems Interact", tags: ["CONCEPT"], refs: ["NSCA"], visual: (s, x, y, w, hh) => V.crosstalk()(s, x, y + 0.1, w, hh), apply: "No adaptation happens in isolation: fatigue, nutrition, sleep and stress affect every system." });
R.summary({ title: "Chapter 1 Summary: Bioenergetics", refs: ["NSCA", "Gastin2001", "Harris1976", "Robergs2004", "Krustrup2006"], physiology: ["ATP is the only direct energy source and must be continuously resynthesized", "Phosphagen = fastest; glycolysis = fast; oxidative = slow but very large capacity", "Glycogen yields 3 ATP per unit in glycolysis vs 2 from blood glucose", "All systems contribute together; intensity sets the leading one", "Lactate is a fuel and marker; the source of H⁺ is debated"], coaching: ["Match work duration and intensity to the system you want to stress", "Start matches and hard sessions with well-stocked glycogen", "Rest ~3–5 min for heavy or explosive sets", "Expect adaptations only with repeated, consistent stimulus"] });

// ================= CHAPTER 2 =================
const A = "CHAPTER 2 · ANAEROBIC TRAINING · ";
const illusSlide = (fn) => fn();

R.section(A + "NEURAL ADAPTATIONS");
illusSlide(() => R.split({ title: "The Motor Unit", tags: ["ESTABLISHED"], refs: ["NSCA", "Henneman1957"], textW: 5.4, lead: "A motor unit is one α-motor neuron plus all the muscle fibers it innervates.", points: ["The **cell body** sits in the ventral horn of the spinal cord; its **axon** leaves through the ventral root", "Near the muscle the axon divides into **branches**; each ends at one **neuromuscular junction** on one fiber", "When the motor neuron fires, **all** its fibers contract together", "Fibers of one unit are scattered among fibers of other units", "Small units (few fibers) allow fine control; large units (many fibers) produce high force"], fs: 13, visual: (s, x, y) => I.place(s, "motorUnit", x - 0.1, y), apply: "The nervous system grades force by choosing **how many** motor units fire and **how fast** they fire." }));
illusSlide(() => {
  const s = R.full({ title: "V-Waves and H-Reflexes", tags: ["ESTABLISHED", "PROPOSED"], refs: ["Aagaard2002"], visual: (s, x, y) => {
    T(s, "H-REFLEX", { x, y: y - 0.05, w: 5, h: 0.28, fontSize: 12, bold: true, color: C.ROYAL, charSpacing: 2 });
    T(s, "V-WAVE", { x: x + 6.2, y: y - 0.05, w: 5, h: 0.28, fontSize: 12, bold: true, color: C.ROYAL, charSpacing: 2 });
    I.place(s, "hvH", x, y + 0.2); I.place(s, "hvV", x + 6.2, y + 0.2);
    bullets(s, ["**Elicited** by a submaximal stimulus to a mixed nerve (e.g., tibial)", "**Pathway**: Ia afferents → α-motoneurons → H-wave in the EMG", "**Reflects** spinal reflex excitability (motoneurons + Ia transmission)"], x, y + 3.2, 5.85, { fs: 10.5, gap: 0.04 });
    bullets(s, ["**Elicited** by a supramaximal stimulus during a maximal voluntary contraction", "The antidromic volley **collides** with voluntary impulses, so the reflex volley passes", "**Reflects** total motoneuron output: descending drive **plus** spinal excitability"], x + 6.2, y + 3.2, 5.9, { fs: 10.5, gap: 0.04 });
  } });
  box(s, 0.6, 5.85, 12.13, 0.62, { fill: C.CREAM, r: 0.04 }); rect(s, 0.6, 5.85, 0.07, 0.62, { fill: C.ROYAL });
  T(s, [{ text: "TRAINING EFFECT   ", options: { bold: true, color: C.ROYAL, fontSize: 9.5, charSpacing: 1.5 } }, { text: "After 14 weeks of heavy training: V-wave **+~50%**, H-reflex during maximal contraction +~20%, resting H-reflex unchanged. Neither is a direct or isolated measure of central drive.", options: { fontSize: 11 } }].flatMap((r) => r.text.includes("**") ? rich(r.text, r.options) : [r]), { x: 0.9, y: 5.85, w: 11.7, h: 0.62, valign: "middle" });
});
R.split({ title: "Motor Unit Recruitment: The Size Principle", tags: ["ESTABLISHED", "GUIDELINE"], refs: ["Henneman1957", "NSCA"], lead: "Motor units are recruited in order of size: small first, large last.", points: ["Small, low-threshold units (mostly Type I fibers) handle light efforts", "Large, high-threshold units (Type II fibers) join as force demand rises", "High-threshold units are reached with **heavy loads**, **maximal-intent fast lifts**, or as sets approach **failure**"], visual: V.size(), apply: "To train fast-twitch fibers, lift heavy, or lift lighter loads with maximal speed of intent." });
R.split({ title: "Rate Coding and Synchronization", tags: ["ESTABLISHED", "PROPOSED"], refs: ["Cormie2011", "NSCA"], lead: "Rate coding: how fast motor units fire. Faster firing means more force and a faster rise in force.", points: ["Higher firing rates increase force and **rate of force development (RFD)**", "Brief high-frequency bursts (doublets) have been reported after ballistic training: a **proposed** contributor to RFD", "Motor unit **synchronization** may increase with training; its contribution to force is uncertain"], visual: V.rate(), apply: "For power, train with maximal intent to move fast, even when the load is moderate." });
R.cols({ title: "Intramuscular and Intermuscular Coordination", tags: ["ESTABLISHED"], refs: ["Carolan1992", "NSCA"], cols: [
  { h: "Intramuscular", sub: "within one muscle", items: ["Recruitment, rate coding and synchronization", "More of the muscle is activated, faster"] },
  { h: "Intermuscular", sub: "between muscles", items: ["Timing of agonists, synergists and stabilizers", "This is **skill**: learning the movement pattern"] },
  { h: "Antagonist coactivation", hc: C.RED, line: C.RED, items: ["Opposing muscles relax more during the lift", "Hamstring coactivation during knee extension fell ~20% after **1 week** of isometric training"] },
], apply: "Early strength gains are partly 'learning the lift'. Practice the exact movement you want to improve." });
R.split({ title: "Cross-Education", tags: ["ESTABLISHED"], refs: ["Munn2004"], lead: "Training one limb modestly increases strength in the untrained opposite limb.", points: ["Meta-analysis of randomized trials: pooled gain **+7.8%** in the untrained limb", "About **35%** of the gain in the trained limb", "Mechanism is thought to be mainly neural, but not fully resolved"], visual: V.crossEd(), apply: "During immobilization of one limb, training the other limb may help preserve strength (with clinician approval)." });
R.summary({ title: "Summary: Neural Adaptations", refs: ["Henneman1957", "Aagaard2002", "Munn2004", "Carolan1992"], physiology: ["A motor unit = one α-motor neuron + all its fibers", "Motor units are recruited small to large (size principle)", "Rate coding increases force and RFD", "V-wave and H-reflex rise after heavy training", "Cross-education: about 8% gain in the untrained limb"], coaching: ["Heavy loads or maximal intent recruit high-threshold units", "Practice the exact movement: skill drives early strength", "Use the untrained-limb effect in rehab contexts", "Expect strength to rise before visible size"] });

R.section(A + "MUSCULAR ADAPTATIONS");
R.cols({ title: "Muscle Hypertrophy", tags: ["ESTABLISHED", "DEBATED"], refs: ["NSCA"], lead: "Muscle grows mainly by enlarging existing fibers, not by making new ones.", cols: [
  { h: "Myofibrillar hypertrophy", hc: C.RED, line: C.RED, items: ["More contractile proteins (actin, myosin)", "Larger fiber cross-sectional area", "Type II fibers usually grow more than Type I"] },
  { h: "Sarcoplasmic changes", items: ["Expansion of non-contractile components", "Whether this is a distinct form of hypertrophy is **debated**"] },
  { h: "Hyperplasia", items: ["An increase in fiber number", "Not shown to contribute meaningfully in humans"] },
] });
R.chart({ title: "Muscle Protein Synthesis and Breakdown", tags: ["ESTABLISHED"], refs: ["Phillips1997"], lead: "Growth happens when synthesis exceeds breakdown over time.", points: ["One session of 8 × 8 at 80% 1RM raised synthesis for up to **48 h**", "Breakdown also rose (+31% at 3 h, +18% at 24 h)", "Subjects were **fasted and untrained**; net balance improved but stayed negative without food", "Feeding, especially protein, turns the balance positive"], chart: { title: "Increase in muscle protein synthesis above rest", labels: ["3 h", "24 h", "48 h"], series: [{ name: "Synthesis", values: [112, 65, 34] }], unit: "% above rest", fmt: "0\"%\"" }, apply: "Hypertrophy is the sum of many sessions plus adequate protein, not a single workout." });
R.split({ title: "Signaling: From Tension to Growth", tags: ["ESTABLISHED", "PROPOSED"], refs: ["Bodine2001", "NSCA"], lead: "Mechanical tension activates signaling pathways that switch on protein synthesis.", points: ["The **Akt/mTOR** pathway is central: blocking mTOR prevented hypertrophy in animal models", "Activating it was enough to cause growth and limit atrophy in those models", "In humans, mTORC1 is a key hub, but other pathways also contribute"], visual: V.flowV([{ h: "Mechanical tension", t: "heavy or hard sets", hot: true }, { h: "Mechanosensing", t: "fiber senses load" }, { h: "Akt / mTOR", t: "+ other pathways" }, { h: "Protein synthesis ↑", t: "more contractile protein" }]), apply: "Tension is the primary stimulus: sets need to be challenging, whatever the load." });
illusSlide(() => R.full({ title: "Satellite Cells: Adding Myonuclei for Growth", tags: ["ESTABLISHED", "PROPOSED"], refs: ["Snijders2015", "Psilander2019", "Damas2016"], lead: "Satellite cells are muscle stem cells. They can donate new nuclei to a growing fiber.", visual: (s, x, y) => {
  I.place(s, "satellite", x, y - 0.05);
  const cy = y + 2.45, cw = (12.1 - 0.3) / 3;
  [["Why extra nuclei help", "Each myonucleus can only support a limited volume of fiber. Adding nuclei is thought to increase the fiber's capacity to make protein as it grows.", "PROPOSED MODEL"],
   ["What human studies show", "Satellite cells are activated by exercise and contribute to fiber repair and remodeling after resistance training.", "ESTABLISHED"],
   ["Not needed for every gain", "Fiber size rose ~17% in 10 weeks with no detectable change in myonuclear number. Early raised protein synthesis mostly repairs damage.", "HUMAN DATA"]].forEach(([a, b, t], i) => {
    const bx = x + i * (cw + 0.15); box(s, bx, cy, cw, 1.1, { fill: i === 0 ? C.CREAM : C.PANEL });
    T(s, a, { x: bx + 0.15, y: cy + 0.08, w: cw - 1.5, h: 0.26, fontSize: 11.5, bold: true, color: C.ROYAL });
    T(s, t, { x: bx + cw - 1.45, y: cy + 0.1, w: 1.3, h: 0.22, fontSize: 7.5, bold: true, color: C.MID, align: "right", charSpacing: 1 });
    T(s, b, { x: bx + 0.15, y: cy + 0.38, w: cw - 0.3, h: 0.7, fontSize: 9.5, color: C.TXT });
  });
}, apply: "Progress training steadily: growth comes from repeated sessions, not from soreness or damage." }));
illusSlide(() => R.full({ title: "Myonuclei and 'Muscle Memory'", tags: ["ESTABLISHED", "DEBATED"], refs: ["Bruusgaard2010", "Psilander2019", "Seaborne2018"], lead: "Do the extra nuclei stay after training stops, and do they help muscle come back faster?", visual: (s, x, y) => {
  I.place(s, "myonuclei", x, y - 0.05);
  const cy = y + 2.2, cw = (12.1 - 0.3) / 3;
  [["Animal studies", "ESTABLISHED", "In rodents, new myonuclei were added before major growth and were retained during long-term atrophy."],
   ["Human studies", "DEBATED", "In one human study, myonuclear number did not rise with 10 weeks of training, so the idea could not be fully tested. Size returned to baseline after 20 weeks off; strength stayed partly elevated."],
   ["Another proposed mechanism", "PROPOSED", "Human muscle may keep an 'epigenetic memory': changes in DNA methylation after training that persisted after muscle size returned to baseline."]].forEach(([a, t, b], i) => {
    const bx = x + i * (cw + 0.15); box(s, bx, cy, cw, 1.3, { fill: i === 1 ? C.CREAM : C.PANEL });
    T(s, a, { x: bx + 0.15, y: cy + 0.08, w: cw - 1.3, h: 0.26, fontSize: 11.5, bold: true, color: C.ROYAL });
    T(s, t, { x: bx + cw - 1.25, y: cy + 0.1, w: 1.1, h: 0.22, fontSize: 7.5, bold: true, color: C.MID, align: "right", charSpacing: 1 });
    T(s, b, { x: bx + 0.15, y: cy + 0.38, w: cw - 0.3, h: 0.9, fontSize: 9.5, color: C.TXT });
  });
}, apply: "Tell clients that regaining lost muscle is usually easier than building it the first time, but that the exact mechanism in humans is not settled." }));
R.split({ title: "Muscle Fiber Types", tags: ["ESTABLISHED"], refs: ["Staron1994", "Bickel2011"], lead: "Fibers sit on a myosin heavy chain continuum from slow (Type I) to fast (Type IIx).", points: ["Resistance training shifts **IIx → IIa** (fast but more fatigue-resistant)", "The proportion of IIx fibers dropped within **2–4 weeks** of heavy training", "Detraining reversed the shift", "Conversion between pure Type I and Type II is not seen with typical training"], visual: V.fiber(), apply: "Fiber-type shifts are mostly within fast fibers. Training can't turn a slow-twitch athlete into a sprinter." });
illusSlide(() => R.split({ title: "Muscle Architecture: The Pennation Angle", tags: ["ESTABLISHED"], refs: ["Seynnes2007"], textW: 5.4, lead: "In a pennate muscle, fascicles attach to the aponeurosis at an angle: the pennation angle (θ).", points: ["**Larger θ** packs more fibers into the same muscle volume → greater physiological cross-sectional area and force", "**Trade-off**: each fascicle pulls at an angle, so only part of its force (F × cos θ) acts along the line of action", "**Fascicle length**: more sarcomeres in series → better force at long lengths and higher shortening speed", "After 35 days of training: fascicle length **+9.9%**, pennation angle **+7.7%**; architecture changed before muscle size"], fs: 13, visual: (s, x, y) => I.place(s, "pennation", x - 0.15, y - 0.05), apply: "Training through full range of motion and including eccentric work are common strategies to influence fascicle length." }));
R.chart({ title: "Metabolic Adaptations in Muscle", tags: ["ESTABLISHED"], refs: ["MacDougall1977", "NSCA"], lead: "Heavy resistance training increases muscle energy stores.", points: ["5 months of training in 9 men; triceps biopsies", "Arm circumference +11%, elbow-extension strength +28%", "As fibers grow, mitochondrial density per unit area may fall (dilution)"], chart: { title: "Change in resting muscle stores after 5 months", labels: ["Creatine", "CP", "ATP", "Glycogen"], series: [{ name: "Change", values: [39, 22, 18, 66] }], unit: "% change", fmt: "\"+\"0\"%\"" }, apply: "Strength training also improves the muscle's 'fuel tank' for short, intense efforts." });
R.split({ title: "Programming for Hypertrophy", tags: ["GUIDELINE", "ESTABLISHED"], refs: ["Schoenfeld2017", "Morton2018"], lead: "Two of the strongest levers: weekly volume and total protein intake.", points: ["**Volume**: a graded dose-response. Each extra weekly set was associated with ~0.37% more growth", "≥10 sets per muscle per week showed a trend toward more growth (a guideline, not a threshold)", "**Protein**: supplementation improved gains; benefit plateaued around **~1.6 g/kg/day** total protein", "Effective sets are challenging: close enough to failure to recruit high-threshold units"], visual: V.stats([{ v: "+0.37%", l: "extra growth per additional weekly set (meta-regression)" }, { v: "~1.6 g/kg", l: "per day: total protein beyond which extra gains plateaued" }, { v: "10+", l: "weekly sets per muscle: common starting range (trend)", red: false }, { v: "Hard sets", l: "effort matters more than a specific load", red: false }], { vfs: 26 }), apply: "Progress weekly volume gradually and make sure total daily protein is adequate before worrying about timing." });
R.summary({ title: "Summary: Muscular Adaptations", refs: ["Phillips1997", "Bodine2001", "Snijders2015", "Staron1994", "Seynnes2007", "Schoenfeld2017", "Morton2018"], physiology: ["Hypertrophy = larger existing fibers (myofibrillar growth)", "Synthesis > breakdown, repeated over many sessions", "Satellite cells can donate new myonuclei", "Muscle memory via myonuclei: shown in animals, debated in humans", "Fiber shifts IIx → IIa; pennation angle and fascicle length adapt early"], coaching: ["Make sets challenging: tension drives growth", "Increase weekly volume gradually", "Aim for adequate daily protein (~1.6 g/kg/day upper benefit)", "Soreness ≠ growth; progress steadily"] });

R.section(A + "CONNECTIVE TISSUE");
R.split({ title: "Why Connective Tissue Adapts More Slowly", tags: ["CONCEPT", "TEXTBOOK"], refs: ["NSCA"], lead: "Lower blood supply and metabolic rate mean slower remodeling than muscle.", points: ["Nervous system: days to weeks", "Muscle size: weeks", "Tendon: months", "Bone mineral density: measurable change usually needs **≥ ~6 months**"], visual: V.timeline(), apply: "Muscle can outpace tendon. Progress load gradually, especially in the first months." });
illusSlide(() => R.full({ title: "Mechanotransduction in Tendon", tags: ["ESTABLISHED", "ILLUSTRATIVE"], refs: ["Kjaer2004", "NSCA"], visual: (s, x, y) => {
  I.place(s, "tendon", x, y - 0.12);
  const ly = y + 3.62, steps = [["1 Load", "the muscle pulls on the tendon"], ["2 Deformation", "crimp straightens; fibrils stretch; fluid moves"], ["3 Sensing", "tenocytes are stretched and sense the strain"], ["4 Signaling", "gene expression and growth factors change"], ["5 Remodeling", "more collagen and cross-links over weeks to months"]];
  const cw = 12.1 / 5;
  steps.forEach(([a, b], i) => T(s, [{ text: a + ": ", options: { bold: true, color: C.ROYAL } }, { text: b, options: { color: C.TXT } }], { x: x + i * cw, y: ly, w: cw - 0.12, h: 0.45, fontSize: 9.5 }));
}, apply: "No load, no signal. The same principle applies in bone (osteocytes) and cartilage (chondrocytes)." }));
R.chart({ title: "Tendon Adaptations", tags: ["ESTABLISHED"], refs: ["Bohm2015", "Kubo2001"], lead: "Tendons become stiffer, mainly through changes in material quality.", points: ["Meta-analysis (27 studies, ≥8 weeks): stiffness and material quality rose more than tendon size", "Adaptation depended on **loading intensity**, not contraction type", "Longer programs (≥12 weeks) tended to produce larger effects", "20-s isometric holds at 70% MVC increased stiffness; 1-s contractions did not (same total volume)"], chart: { title: "Effect sizes after loading interventions (SMD)", labels: ["Stiffness", "Young's modulus", "Cross-sectional area"], series: [{ name: "SMD", values: [0.70, 0.69, 0.24] }], fmt: "0.00", min: 0, max: 1 }, apply: "Use high-intensity loading and sustained holds for tendon. Plan in months, not weeks." });
R.cols({ title: "Collagen, Ligaments and Fascia", tags: ["CONCEPT"], refs: ["NSCA", "Kjaer2004"], cols: [
  { h: "Collagen synthesis", items: ["Tendons and ligaments are built mainly from Type I collagen", "Loading increases collagen synthesis and cross-linking", "Specialized fibroblasts (tenocytes) do the building"] },
  { h: "Ligaments", items: ["Connect bone to bone and stabilize joints", "Adapt slowly to load", "Benefit from varied, multi-planar loading"] },
  { h: "Fascia", items: ["Connective-tissue sheaths around fibers, bundles and whole muscles", "Help transmit force", "Training adaptations are less studied"] },
], apply: "Vary loading directions and progress gradually: these tissues adapt but lag behind muscle." });
illusSlide(() => R.full({ title: "Bone Adaptations: From Load to New Bone", tags: ["ESTABLISHED", "ILLUSTRATIVE"], refs: ["Cussler2003", "NSCA"], visual: (s, x, y) => {
  I.place(s, "bone", x, y - 0.12);
  const ly = y + 3.62, steps = [["1 Load", "weight-bearing force on the skeleton"], ["2 Strain", "bending and compression; must exceed the minimal essential strain"], ["3 Sensing", "fluid shear in canaliculi stimulates osteocytes"], ["4 Signaling", "osteocytes signal to bone-forming osteoblasts"], ["5 Formation", "new matrix mineralizes; bone mass rises over months"]];
  const cw = 12.1 / 5;
  steps.forEach(([a, b], i) => T(s, [{ text: a + ": ", options: { bold: true, color: C.ROYAL } }, { text: b, options: { color: C.TXT } }], { x: x + i * cw, y: ly, w: cw - 0.12, h: 0.45, fontSize: 9.5 }));
}, apply: "1 year of strength training in postmenopausal women: more weight lifted → larger BMD gain at the **femur trochanter** (neck and spine: not significant)." }));
R.split({ title: "Cartilage and the Synovial Pump", tags: ["CONCEPT", "ASSOCIATION"], refs: ["Alentorn2017", "NSCA"], lead: "Articular cartilage has no blood supply; it relies on joint loading and unloading to move nutrients.", points: ["Compression pushes fluid out; unloading draws fresh fluid in", "Prolonged immobilization deprives cartilage of this pumping", "Meta-analysis: hip/knee OA prevalence **3.5%** in recreational runners vs **10.2%** in sedentary controls vs **13.3%** in competitive runners", "Observational: **causation not established**"], visual: V.synovial(), apply: "Regular, moderate joint loading is generally compatible with joint health; avoid unnecessary immobilization." });
R.cols({ title: "Progressive Loading for Connective Tissue", tags: ["GUIDELINE"], refs: ["Bohm2015", "Kubo2001", "Cussler2003"], cols: [
  { h: "Tendon", items: ["Include high-intensity and slow or isometric loading", "Progress load gradually", "Expect changes over months"] },
  { h: "Bone", items: ["Weight-bearing, multi-joint lifts", "Progressive overload over many months", "Consistency beats intensity spikes"] },
  { h: "Joints", items: ["Full, controlled range of motion", "Regular, cyclical loading", "Avoid sudden load spikes"] },
], apply: "Build durability alongside strength: connective tissue needs the same progressive overload, on a longer timeline." });
R.summary({ title: "Summary: Connective Tissue", refs: ["Kjaer2004", "Bohm2015", "Kubo2001", "Cussler2003", "Alentorn2017"], physiology: ["Cells sense load and remodel tissue (mechanotransduction)", "Tendon stiffness depends on loading intensity", "Bone responds to strain above a threshold, over months", "Cartilage relies on load–unload cycles for nutrition", "Connective tissue adapts more slowly than muscle"], coaching: ["Progress load gradually, especially early", "Use heavy and sustained isometric loading for tendons", "Prioritize weight-bearing, multi-joint lifts for bone", "Keep joints moving through regular, moderate loading"] });

R.section(A + "ENDOCRINE & SYSTEMIC");
R.table({ title: "Acute Hormonal Responses to Resistance Exercise", tags: ["ESTABLISHED"], refs: ["Ratamess2005", "NSCA"], headers: ["Hormone", "Main role", "Typical acute response"], colW: [2.3, 4.4, 5.4], rows: [
  ["Testosterone", "Anabolic: supports protein synthesis", "Transient rise after high-volume sessions (6 × 10 squats: +16–23% for ~30 min; no rise after 1 set)"],
  ["Growth hormone", "Anabolic and metabolic", "Rises with metabolically demanding sessions"],
  ["Cortisol", "Catabolic: mobilizes fuel", "Rises after high volume (6 × 10: +31–49%; no rise after 1 set)"],
  ["Catecholamines", "Epinephrine, norepinephrine: force, heart rate, fuel release", "Rapid rise during intense exercise"]], rowH: 0.62, fs: 12.5,
  note: "Acute changes are short-lived; resting hormone concentrations change inconsistently with training.", noteY: 4.95 });
R.chart({ title: "Training and Resting Blood Pressure", tags: ["ESTABLISHED"], refs: ["Cornelissen2013"], lead: "Exercise training lowers resting blood pressure modestly.", points: ["Meta-analysis of 93 randomized trials (5,223 participants)", "Values are in **mmHg**, not percent", "Larger reductions in people with higher baseline blood pressure", "Combined training lowered diastolic but not systolic pressure"], chart: { title: "Change in resting BP (mmHg)", labels: ["Endurance", "Dynamic resistance", "Isometric resistance"], series: [{ name: "Systolic", values: [-3.5, -1.8, -10.9] }, { name: "Diastolic", values: [-2.5, -3.2, -6.2] }], colors: [C.RED, C.BLUE], fmt: "0.0" }, apply: "Both resistance and endurance training can support healthy blood pressure alongside medical care." });
R.chart({ title: "Concurrent Training: What the Evidence Shows", tags: ["ESTABLISHED"], refs: ["Hickson1980", "Wilson2012", "Schumann2022"], lead: "Adding endurance training does not affect every strength outcome equally.", points: ["**Hickson 1980**: strength gains matched for ~7 weeks, then plateaued and declined in weeks 9–10 under very high volume (strength 5 d/wk + endurance 6 d/wk)", "**Wilson 2012**: running was linked to more interference than cycling", "**Schumann 2022** (43 studies): no meaningful compromise of maximal strength or muscle size; explosive strength reduced, mainly in same-session training; no difference by modality"], textW: 5.6, chart: { title: "Concurrent vs strength-only (SMD, Schumann 2022)", labels: ["Max strength", "Hypertrophy", "Explosive strength"], series: [{ name: "SMD", values: [-0.06, -0.01, -0.28] }], fmt: "0.00" }, apply: "Cardio rarely 'kills gains'. Explosive power is the outcome most at risk." });
R.split({ title: "AMPK and mTOR: A Proposed Mechanism", tags: ["PROPOSED"], refs: ["Fyfe2014", "Hood2006"], lead: "Endurance and strength exercise activate different signaling pathways.", points: ["Endurance exercise activates **AMPK** (an energy sensor) → mitochondrial biogenesis", "Resistance exercise activates **mTORC1** → protein synthesis", "Cell and animal work suggests AMPK can inhibit mTORC1", "Human studies had **not** shown this acute molecular interference after combined sessions"], visual: V.ampk(), apply: "Present interference as multi-factorial. Managing fatigue and scheduling is more practical than targeting signaling." });
R.cols({ title: "Programming Concurrent Training", tags: ["GUIDELINE"], refs: ["Schumann2022", "Wilson2012"], cols: [
  { h: "Goal first", items: ["Decide which quality matters most", "Organize the week around it"] },
  { h: "Spacing", hc: C.RED, line: C.RED, items: ["Explosive-strength penalty was not significant with **≥3 h** between sessions", "A starting point from one meta-analysis, not a guarantee"] },
  { h: "Dose", items: ["Interference rose with endurance frequency and duration", "Manage endurance volume when power or size is the priority"] },
  { h: "Limits", items: ["Most studies: untrained or recreational adults, short programs", "Results may differ at high volumes"] },
], fs: 13 });
R.summary({ title: "Summary: Endocrine & Systemic", refs: ["Ratamess2005", "Cornelissen2013", "Schumann2022", "Fyfe2014"], physiology: ["Acute hormone changes are transient and volume-dependent", "Resting hormone changes with training are inconsistent", "Training modestly lowers resting BP", "Concurrent training mainly threatens explosive strength", "AMPK–mTOR interference is a proposed mechanism"], coaching: ["Program for progressive loading, not hormone spikes", "Use both resistance and endurance training for health", "Separate power work from endurance when power matters", "Manage endurance volume when size or power is the priority"] });

R.section(A + "PERFORMANCE & DETRAINING");
R.split({ title: "Strength Adaptations and Training Status", tags: ["ESTABLISHED", "TEXTBOOK"], refs: ["Rhea2003", "NSCA"], lead: "The more trained someone is, the smaller and slower their gains.", points: ["Dose-response meta-analysis (140 studies): maximal gains at ~**60% 1RM** in untrained vs ~**80%** in trained", "**3 days/week** per muscle in untrained vs **2** in trained; ~4 sets per muscle", "Estimated strength-gain potential: ~40% in untrained people down to ~2% in elite athletes (NSCA)"], visual: V.stats([{ v: "~60%", l: "1RM: most effective mean intensity, untrained" }, { v: "~80%", l: "1RM: most effective mean intensity, trained" }, { v: "3 vs 2", l: "days/week per muscle (untrained vs trained)", red: false }, { v: "~4", l: "sets per muscle group per session", red: false }], { vfs: 26 }), apply: "Beginners progress on simple programs; trained clients need more intensity and careful periodization." });
R.split({ title: "Power and the Force–Velocity Relationship", tags: ["ILLUSTRATIVE"], refs: ["Cormie2011", "NSCA"], lead: "Power = force × velocity. Muscles produce less force the faster they shorten.", points: ["Heavy training shifts the **force** end; light, fast training shifts the **velocity** end", "Power is also shaped by RFD, fiber type, architecture, tendon properties and neural factors"], visual: V.fv(), apply: "Train across the curve: heavy strength work plus light, explosive work with maximal intent." });
R.cols({ title: "Local Muscular Endurance", tags: ["CONCEPT"], refs: ["NSCA"], cols: [
  { h: "What it is", items: ["The ability to repeat submaximal contractions", "Absolute endurance: reps at a fixed load", "Relative endurance: reps at a % of 1RM"] },
  { h: "What adapts", items: ["Buffering capacity", "Energy stores and enzymes", "Capillary supply with higher-rep training"] },
  { h: "How to train it", hc: C.RED, line: C.RED, items: ["Lighter loads, higher reps", "Shorter rest periods", "Circuit-style formats"] },
], apply: "Strength gains also raise absolute endurance: a stronger client can do more reps at the same load." });
R.chart({ title: "Detraining: What Goes First", tags: ["ESTABLISHED"], refs: ["Hortobagyi1993"], lead: "Short breaks cost little maximal strength.", points: ["12 power athletes, 14 days without resistance training", "Bench press and squat 1RM: no significant change", "Eccentric strength fell in every athlete (−12%)", "Type II fiber area fell 6.4%; EMG changes were not significant"], chart: { title: "Change after 14 days of detraining (%)", labels: ["Bench 1RM", "Squat 1RM", "Isometric", "Eccentric", "Type II area"], series: [{ name: "Change", values: [-1.7, -0.9, -7, -12, -6.4] }], fmt: "0.0" }, apply: "A 1–2 week break is not a disaster. Eccentric strength and fast-fiber size are the first to fade." });
R.split({ title: "Maintaining Adaptations", tags: ["ESTABLISHED"], refs: ["Bickel2011"], lead: "Much less training is needed to keep adaptations than to build them, with an age caveat.", points: ["16 weeks of training, then 32 weeks at **1/3** or **1/9** of the original dose, or full detraining", "Young adults kept their muscle size on both reduced doses; older adults did not", "Detraining reversed the IIx → IIa shift; the 1/3 dose maintained it better", "Strength was largely retained, even with detraining"], visual: V.stats([{ v: "1/3", l: "of original dose: maintained size in young adults" }, { v: "1/9", l: "of original dose: also maintained size in young adults" }, { v: "Older", l: "adults needed a higher dose to keep size", red: false }, { v: "Strength", l: "largely retained even after stopping", red: false }]), apply: "During busy periods, keep at least one hard session per week. Older clients need more." });
R.cols({ title: "Tapering Principles", tags: ["ESTABLISHED", "GUIDELINE"], refs: ["Bosquet2007", "NSCA"], lead: "A taper reduces fatigue while keeping fitness before an important event (meta-analysis of 27 studies).", cols: [
  { h: "Reduce", items: ["Training volume, by about **41–60%**", "Reduce it progressively"] },
  { h: "Keep", hc: C.RED, line: C.RED, items: ["Training intensity (load or speed)"] },
  { h: "Maintain", items: ["Training frequency, to keep skill and feel"] },
  { h: "Duration", items: ["About **2 weeks** was the most effective duration"] },
], fs: 14, apply: "Taper the volume, not the intensity. Individual athletes may need shorter or longer tapers." });
R.summary({ title: "Summary: Performance & Detraining", refs: ["Rhea2003", "Cormie2011", "Hortobagyi1993", "Bickel2011", "Bosquet2007"], physiology: ["Gains shrink as training status rises", "Power depends on force, velocity and RFD", "Short detraining: little 1RM loss; eccentric strength and Type II size fade first", "Low doses can maintain size in young adults", "A ~2-week taper with lower volume improves performance"], coaching: ["Progress intensity as clients become trained", "Train both ends of the force–velocity curve", "Keep at least one hard session per week when busy", "Taper volume, keep intensity"] });
R.scenario({ title: "Scenario: In-Season Athlete with Limited Time", tags: ["GUIDELINE"], refs: ["Bickel2011", "Hortobagyi1993"], scenario: "A soccer player has built strength in the off-season. In-season, they can train in the gym only once per week and worry about losing their gains.", questions: ["How much training is needed to maintain adaptations?", "What fades first if training stops?", "What should the single session focus on?"], answers: ["**Maintenance**: reduced doses (as low as 1/3–1/9 of the original) maintained size in young adults in a 32-week study", "**First to fade**: eccentric strength and fast-fiber size; 1RM changed little after 14 days off", "**Session focus**: keep intensity high (heavy, fast work); reduce volume", "**Caveat**: older athletes needed a higher dose to keep muscle size"] });

// ================= CHAPTER 3 =================
const B = "CHAPTER 3 · AEROBIC TRAINING · ";
R.section(B + "CARDIORESPIRATORY");
R.split({ title: "VO₂max and the Fick Equation", tags: ["ESTABLISHED"], refs: ["Bassett2000"], lead: "VO₂max is the maximal rate at which the body takes up and uses oxygen.", points: ["Q = cardiac output (heart rate × stroke volume)", "a-vO₂ diff = how much oxygen the muscles extract from the blood", "Aerobic training improves both, but mostly the **central** part"], visual: V.fick(), apply: "Two ways to raise VO₂max: deliver more oxygen, and extract more of it." });
R.split({ title: "What Limits VO₂max?", tags: ["ESTABLISHED"], refs: ["Bassett2000"], lead: "In exercising humans, oxygen delivery is the main limit.", points: ["Changing oxygen delivery (blood doping, hypoxia, β-blockade) changes VO₂max accordingly", "Training raises VO₂max mainly through **higher maximal cardiac output**", "A small, over-perfused muscle mass can use far more oxygen than normal", "Muscle adaptations matter most for **submaximal** endurance performance"], visual: V.stats([{ v: "Central", l: "oxygen delivery: main limit of VO₂max" }, { v: "Peripheral", l: "muscle adaptations: key for submaximal endurance", red: false }], { cols: 1 }), apply: "Train both: higher-intensity work for the heart, plus volume for muscle-level adaptations." });
R.chart({ title: "Stroke Volume and Cardiac Output", tags: ["TEXTBOOK"], refs: ["NSCA", "Bassett2000"], lead: "Stroke volume is the main driver of higher maximal cardiac output.", points: ["Maximal heart rate barely changes with training, so a larger stroke volume is what raises maximal cardiac output", "A larger left-ventricular chamber and greater filling (Frank–Starling mechanism) raise stroke volume"], fs: 15, chart: { title: "Maximal stroke volume (mL/beat)", labels: ["Untrained", "After training", "Elite male"], series: [{ name: "Max SV", values: [104, 120, 187] }] }, apply: "A lower heart rate at the same submaximal workload reflects a larger stroke volume." });
R.split({ title: "Heart Rate Adaptations", tags: ["TEXTBOOK", "GUIDELINE"], refs: ["NSCA"], lead: "Training lowers resting and submaximal heart rate; maximal heart rate stays about the same.", points: ["Resting HR: 76.4 → 57.0 bpm after training", "Maximal HR: 192.8 → 190.8 bpm: essentially unchanged", "Mechanisms: larger stroke volume and greater parasympathetic tone", "Very low resting HR is common in endurance athletes"], visual: V.stats([{ v: "↓", l: "resting heart rate" }, { v: "↓", l: "heart rate at the same submaximal workload" }, { v: "≈", l: "maximal heart rate", red: false }, { v: "↑", l: "stroke volume", red: false }], { vfs: 34 }), apply: "Track heart rate at a standard submaximal workload: a falling value is a simple sign of aerobic progress." });
R.split({ title: "Blood Volume Adaptations", tags: ["ESTABLISHED"], refs: ["Convertino1991"], lead: "Aerobic training expands blood volume, starting with plasma.", points: ["Plasma volume accounts for nearly all the early increase (up to ~2–4 weeks)", "Later, the increase is shared between plasma and red cells", "Mechanism: greater renal sodium and water retention (more sensitive aldosterone action)", "Benefits: greater cardiac filling and stroke volume, better heat dissipation"], visual: V.flowV([{ h: "Training stimulus", t: "heat + exercise" }, { h: "Plasma volume ↑", t: "first 2–4 weeks", hot: true }, { h: "Red cell mass ↑", t: "later" }, { h: "Stroke volume ↑", t: "more filling" }]), apply: "Early fitness gains partly reflect expanded plasma volume, which also fades quickly with detraining." });
R.split({ title: "Oxygen Transport and Pulmonary Adaptations", tags: ["ESTABLISHED", "TEXTBOOK"], refs: ["Bassett2000", "NSCA"], lead: "Oxygen moves through a chain; the weakest link sets the limit.", points: ["Submaximal breathing becomes more efficient (deeper, slower breaths)", "Maximal ventilation rises with training (128.7 → 156.4 L/min, NSCA)", "In most healthy people the lungs are not the main limit to VO₂max", "Some highly trained athletes can show reduced arterial saturation at maximal effort"], visual: V.flowV([{ h: "Ventilation", t: "air into lungs" }, { h: "Diffusion", t: "lungs → blood" }, { h: "Cardiac output", t: "main limit in most people", hot: true }, { h: "Muscle extraction", t: "capillaries → mitochondria" }], { tfs: 11 }), apply: "For most clients, improving cardiac output and muscle extraction matters more than 'lung capacity'." });
R.table({ title: "Central Adaptations at a Glance", tags: ["TEXTBOOK"], refs: ["NSCA"], lead: "Typical values reported in NSCA Table 6.2", headers: ["Variable", "Untrained", "After training", "Elite male"], colW: [4.1, 2.6, 2.7, 2.7], rows: [
  ["Resting heart rate (bpm)", "76.4", "57.0", "45.0"], ["Maximal heart rate (bpm)", "192.8", "190.8", "196.0"], ["Maximal stroke volume (mL)", "104", "120", "187"], ["Maximal cardiac output (L/min)", "20.0", "22.8", "33.8"], ["VO₂max (mL/kg/min)", "36.0", "48.0", "90.6"]],
  note: "Use these as illustrative magnitudes; individual responses vary widely.", noteY: 4.15 });
R.summary({ title: "Summary: Cardiorespiratory Adaptations", refs: ["Bassett2000", "Convertino1991", "NSCA"], physiology: ["VO₂max = cardiac output × a-vO₂ diff", "Oxygen delivery is the main limit to VO₂max", "Stroke volume drives higher maximal cardiac output", "Plasma volume expands early", "Resting and submaximal HR fall; max HR is unchanged"], coaching: ["Use submaximal HR at a fixed workload to track progress", "Combine high-intensity work with aerobic volume", "Don't over-focus on 'lung capacity'", "Expect fast early gains that also fade quickly without training"] });

R.section(B + "PERIPHERAL ADAPTATIONS");
R.split({ title: "Mitochondrial Biogenesis", tags: ["ESTABLISHED"], refs: ["Hood2006"], lead: "Repeated contractions build more and better mitochondria.", points: ["Signals: calcium fluxes and a changed energy status (ATP/ADP)", "Kinases such as **AMPK** and CaMK activate **PGC-1α**", "PGC-1α coordinates genes for new mitochondrial proteins", "Result: better fatigue resistance, more fat oxidation and glycogen sparing at the same submaximal intensity"], visual: V.flowV([{ h: "Contraction", t: "Ca²⁺ · energy status" }, { h: "AMPK · CaMK", t: "exercise-responsive kinases" }, { h: "PGC-1α", t: "master co-activator", hot: true }, { h: "More mitochondria", t: "network expands" }]), apply: "Consistent aerobic volume builds the muscle's 'engine'; adaptations accumulate over weeks." });
R.chart({ title: "Capillary Density", tags: ["ESTABLISHED"], refs: ["Andersen1977"], lead: "Endurance training is a powerful stimulus for new capillaries.", points: ["8 weeks of cycling, 4×/week, ~40 min at 80% VO₂max (5 subjects)", "More capillaries → longer transit time and shorter diffusion distance", "Capillary supply increased around all fiber types"], chart: { title: "Change after 8 weeks of endurance training (%)", labels: ["VO₂max", "Capillary density", "Mean fiber area", "SDH activity"], series: [{ name: "Change", values: [16, 20, 20, 40] }], fmt: "\"+\"0\"%\"" }, apply: "Muscle-level adaptations are specific to the trained muscles: train the muscles the sport uses." });
R.cols({ title: "Oxidative Enzymes and Myoglobin", tags: ["ESTABLISHED", "TEXTBOOK"], refs: ["Andersen1977", "NSCA"], cols: [
  { h: "Oxidative enzymes", hc: C.RED, line: C.RED, items: ["SDH and cytochrome oxidase rose ~40% after 8 weeks", "NSCA reports larger SDH increases (6.4 → 17.7)", "More enzyme capacity → more aerobic ATP per fiber"] },
  { h: "Myoglobin", items: ["Stores and shuttles oxygen inside muscle", "Increases are reported mainly in animal studies", "Human findings are inconsistent"] },
  { h: "Substrate use", items: ["Greater fat oxidation at the same submaximal intensity", "Glycogen sparing delays fatigue in long efforts"] },
], apply: "Enzyme changes are among the fastest aerobic adaptations, and among the first to fade." });
R.split({ title: "Lactate Transport and Utilization", tags: ["ESTABLISHED", "CONCEPT"], refs: ["Bassett2000", "Faude2009"], lead: "Trained muscle produces less lactate at a given workload and clears it better.", points: ["Mitochondrial adaptations reduce lactate accumulation at a given VO₂", "Monocarboxylate transporters (MCTs) move lactate between fibers and tissues", "Lactate is oxidized by the heart and oxidative fibers, or converted to glucose", "The lactate curve shifts right: a higher workload before lactate rises steeply"], visual: V.lactate(), apply: "Threshold-type training and aerobic volume both push the lactate curve to the right." });
R.split({ title: "Running and Exercise Economy", tags: ["ESTABLISHED", "GUIDELINE"], refs: ["Saunders2004"], lead: "Economy = the oxygen cost of moving at a given speed or power.", points: ["Among runners with similar VO₂max, economy predicts performance better than VO₂max", "Factors: mitochondria and enzymes, muscle–tendon stiffness and elastic energy, efficient mechanics", "Strength training helps muscles use elastic energy and reduce braking forces"], visual: V.stats([{ v: "Metabolic", l: "mitochondria · oxidative enzymes" }, { v: "Elastic", l: "tendon stiffness · energy return" }, { v: "Mechanical", l: "less braking · less vertical bounce", red: false }, { v: "Strength", l: "training as a tool for economy", red: false }], { vfs: 22 }), apply: "Add heavy strength and plyometric work to endurance athletes' programs to support economy." });
R.split({ title: "Peripheral Oxygen Extraction", tags: ["ESTABLISHED", "TEXTBOOK"], refs: ["Bassett2000", "NSCA"], lead: "More capillaries and mitochondria let muscle extract more oxygen from each liter of blood.", points: ["The a-vO₂ difference widens with training", "Maximal a-vO₂ diff: 16.2 → 17.1 mL O₂ per 100 mL blood (NSCA)", "This contributes less to the VO₂max increase than higher cardiac output", "But it matters a lot for submaximal endurance"], visual: V.fick(), apply: "Peripheral adaptations are local: they happen in the muscles that are trained." });
R.split({ title: "Systemic Effects and Relative Energy Deficiency", tags: ["ESTABLISHED", "CONCEPT"], refs: ["Mountjoy2018", "NSCA"], lead: "High training loads without enough energy intake can harm health and performance.", points: ["**RED-S**: low energy availability affects hormones, bone, metabolism and performance (IOC consensus)", "Affects men and women", "Weight-bearing aerobic exercise loads bone; non-weight-bearing exercise (swimming, cycling) loads it less"], visual: V.flowV([{ h: "High training load", t: "" }, { h: "Low energy intake", t: "" }, { h: "Low energy availability", t: "", hot: true }, { h: "Health & performance ↓", t: "hormones · bone · metabolism" }]), apply: "Watch for persistent fatigue, missed periods, stress fractures or weight loss, and refer to qualified professionals." });
R.summary({ title: "Summary: Peripheral Adaptations", refs: ["Hood2006", "Andersen1977", "Saunders2004", "Mountjoy2018"], physiology: ["PGC-1α-driven mitochondrial biogenesis", "Capillary density ~+20% and enzymes ~+40% in 8 weeks", "Better lactate clearance; curve shifts right", "Economy depends on metabolic, elastic and mechanical factors", "Peripheral changes are local to trained muscles"], coaching: ["Train the muscles the sport uses", "Use aerobic volume and threshold work", "Add strength and plyometrics for economy", "Screen for low energy availability"] });

R.section(B + "PERFORMANCE & ENVIRONMENT");
R.split({ title: "The Three Determinants of Endurance Performance", tags: ["ESTABLISHED"], refs: ["Joyner2008", "Bassett2000", "Bouchard1999"], lead: "VO₂max, lactate threshold and economy together determine sustainable speed.", points: ["VO₂max sets the ceiling", "Lactate threshold sets the fraction of it you can sustain", "Economy turns oxygen into speed or power", "Trainability varies: heritability of the VO₂max **training response** was ~47% in families"], visual: V.pillars(), apply: "Hypothetical example: an athlete with a lower VO₂max can win through a higher threshold and better economy." });
{
  const s = R.full({ title: "Lactate Thresholds and Training Zones", tags: ["ESTABLISHED", "ILLUSTRATIVE"], refs: ["Faude2009", "Seiler2010", "Poole2016", "NSCA"], visual: (s, x, y, w, hh) => {
    lactZones(s, x, y - 0.1, 7.0, hh + 0.15);
    const cx = x + 7.2, cw = w - 7.2;
    [["LT1 · VT1  (first threshold)", ["First sustained rise in blood lactate above baseline", "Breathing starts to rise faster than VO₂ (VT1)", "Talk test: speaking in full sentences gets harder", "Often ~50–60% VO₂max untrained, ~70–80% trained (NSCA)"]],
     ["LT2 · VT2  (second threshold)", ["Highest intensity with a lactate steady state (MLSS); above it, lactate keeps rising", "Second, steeper rise in breathing (respiratory compensation)", "Close to, but not identical with, critical power"]],
     ["Using zones", ["Elite endurance athletes do ~80% of sessions at low intensity (below ~2 mmol/L)", "25 threshold methods exist: note which one a test used"]]].forEach(([t, its], i) => {
      const yy = [y - 0.1, y + 1.5, y + 2.95][i], hh2 = [1.5, 1.35, 1.05][i];
      box(s, cx, yy, cw, hh2, { fill: i === 2 ? C.CREAM : C.PANEL });
      T(s, t, { x: cx + 0.15, y: yy + 0.06, w: cw - 0.3, h: 0.24, fontSize: 11, bold: true, color: C.ROYAL });
      bullets(s, its, cx + 0.15, yy + 0.33, cw - 0.3, { fs: 10, gap: 0.03 });
    });
  }, apply: "Set zones from an individual test (lactate or breathing) or the talk test, not from fixed percentages or a fixed 4 mmol/L." });
}
R.split({ title: "Critical Power and W′", tags: ["ESTABLISHED"], refs: ["Poole2016"], textW: 6.2, lead: "Critical power (CP) is the asymptote of the power–duration curve: the boundary between the heavy and severe intensity domains.", points: ["**Physiologically**, CP is the highest power at which VO₂, blood lactate and muscle metabolites can still **stabilize**: a 'fatigue threshold'", "**Below CP**: a steady state is possible; fatigue develops slowly", "**Above CP**: no steady state; VO₂ climbs to VO₂max and fatigue accumulates until **W′** is used up", "CP is **not** a power you can hold forever: it depends on the test and conditions (e.g., oxygen delivery)"], fs: 12.5, visual: (s, x, y, w, hh) => {
  cpW(s, x, y, w, 3.0);
  box(s, x + 0.1, y + 3.1, w - 0.1, 0.98, { fill: C.CREAM });
  T(s, [{ text: "t = W′ / (P − CP)", options: { bold: true, fontSize: 13, color: C.ROYAL, breakLine: true } }, { text: "P = power output (W) · CP = critical power (W) · W′ = finite work capacity above CP (kJ) · t = time to task failure (s). Valid only when P > CP.", options: { fontSize: 9, color: C.TXT } }], { x: x + 0.25, y: y + 3.12, w: w - 0.4, h: 0.94, valign: "middle" });
}, apply: "The further above CP an interval is, the faster W′ runs out and the shorter the interval must be." });
R.full({ title: "Exercise Intensity Domains: Where CP Fits", tags: ["ESTABLISHED", "ILLUSTRATIVE"], refs: ["Poole2016", "Faude2009"], lead: "LT1 separates the moderate and heavy domains; CP separates heavy from severe.", visual: (s, x, y, w, hh) => domains(s, x, y, w, hh), apply: "Threshold work just below CP is hard but sustainable. Work above CP uses W′ and must be done in shorter intervals with recovery." });
R.chart({ title: "Altitude and 'Live High – Train Low'", tags: ["ESTABLISHED"], refs: ["Levine1997", "NSCA"], lead: "Less oxygen at altitude: acute strain, then slow acclimatization.", points: ["**Acute**: lower arterial O₂ saturation, lower VO₂max, higher submaximal HR and ventilation", "**Chronic**: EPO stimulates red cell production over weeks", "**LHTL**: live at 2,500 m, train at 1,250 m for 4 weeks", "Only the live-high, train-low group improved 5-km time"], chart: { title: "Live high – train low: changes after 4 weeks", labels: ["Red cell mass", "VO₂max"], series: [{ name: "Change", values: [9, 5] }], fmt: "\"+\"0\"%\"" }, apply: "Altitude camps need weeks to work; maintaining training quality is part of the benefit." });
R.split({ title: "Heat Acclimation", tags: ["ESTABLISHED"], refs: ["Tyler2016"], lead: "Repeated heat exposure improves performance in hot conditions.", points: ["Meta-analysis of 96 studies: benefits from programs **under 14 days**; **longer programs give larger** benefits", "Lower core temperature at rest and during exercise", "More stable cardiovascular function; better heat loss (sweating)", "Plasma volume expansion contributes"], visual: V.flowV([{ h: "Repeated heat exposure", t: "exercise in the heat" }, { h: "Core temperature ↓", t: "" }, { h: "Sweating & plasma ↑", t: "", hot: true }, { h: "Performance in heat ↑", t: "" }]), apply: "Plan 1–2+ weeks of progressive heat exposure before events in hot conditions." });
R.split({ title: "Environmental and Lifestyle Stressors", tags: ["ASSOCIATION"], refs: ["Simovic2024", "Mountjoy2018"], lead: "Lifestyle factors can limit aerobic fitness.", points: ["Young regular e-cigarette users had **lower VO₂peak** than matched non-users", "They also showed a lower heart-rate response and impaired muscle oxygen utilization", "Hemodynamic responses did not differ", "Cross-sectional study: shows an **association**, not proof of cause"], visual: V.stats([{ v: "↓ VO₂peak", l: "in e-cigarette users" }, { v: "↓ HR response", l: "lower chronotropic response" }, { v: "↓ O₂ use", l: "impaired muscle O₂ utilization", red: false }, { v: "Association", l: "cross-sectional design", red: false }], { vfs: 22 }), apply: "Discuss lifestyle factors as part of performance, without overstating the evidence." });
R.summary({ title: "Summary: Aerobic Performance & Environment", refs: ["Joyner2008", "Faude2009", "Poole2016", "Levine1997", "Tyler2016"], physiology: ["Performance = VO₂max × threshold fraction × economy", "LT1/VT1 and LT2/VT2 divide intensity into three zones", "CP separates the heavy and severe domains; W′ is finite", "LHTL: red cell mass +9%, VO₂max +5% in 4 weeks", "Heat acclimation improves heat tolerance and performance"], coaching: ["Use individual testing or the talk test to set zones", "Use CP and W′ to size intervals above threshold", "Allow weeks for altitude and heat adaptation", "Address lifestyle stressors"] });

R.section(B + "INTEGRATION");
R.table({ title: "Anaerobic vs Aerobic Adaptations", tags: ["CONCEPT"], refs: ["NSCA", "Pluim2000", "Schumann2022", "Andersen1977", "MacDougall1977", "Cornelissen2013"], headers: ["Variable", "Anaerobic training", "Aerobic training"], colW: [3.6, 4.25, 4.25], fs: 11.5, rowH: 0.33, rows: [
  ["Maximal strength & power", "↑↑", "≈ (can blunt explosive strength if combined poorly)"], ["VO₂max", "≈ or small ↑", "↑↑"], ["Muscle fiber size", "↑↑ (Type II > Type I)", "≈ to ↑ (varies)"], ["Fiber-type shift", "IIx → IIa", "IIx → IIa, more oxidative"], ["Mitochondrial density", "≈ or ↓ per area (dilution)", "↑↑"], ["Capillary density", "≈ or ↓ per area", "↑↑ (~+20% in 8 wk)"], ["Left ventricle", "Higher relative wall thickness", "Larger chamber"], ["Resting blood pressure", "↓ (modest, mmHg)", "↓ (modest, mmHg)"], ["Muscle energy stores", "CP ↑, ATP ↑, glycogen ↑", "Glycogen ↑"], ["Tendon stiffness / bone", "↑ (load-dependent)", "Bone ↑ only with weight-bearing"]], note: "↑ increase · ↓ decrease · ≈ little or no change. General patterns: individual responses vary.", noteY: 5.4 });
R.table({ title: "Choosing Variables for the Target Adaptation", tags: ["GUIDELINE"], refs: ["NSCA", "Rhea2003", "Schoenfeld2017"], headers: ["Goal", "Load / intensity", "Reps / duration", "Rest", "Key point"], colW: [2.1, 2.6, 2.3, 2.1, 3.0], fs: 11.5, rowH: 0.55, rows: [
  ["Maximal strength", "Heavy (≈ ≥80–85% 1RM)", "Low reps", "~3–5 min", "Quality of each rep"], ["Power", "Light–moderate, max intent; plus heavy", "Few, fast reps", "Full recovery", "Train across the F–V curve"], ["Hypertrophy", "Wide range if sets are hard", "Moderate–high", "Enough to keep performance", "Weekly volume ↑ gradually"], ["Muscular endurance", "Light", "High reps", "Short", "Circuit formats"], ["Aerobic base", "Zone 1, conversational", "Continuous", "—", "Volume and consistency"], ["VO₂max / HIIT", "Near-maximal intervals", "~1–4+ min work", "Per ratio", "Time near VO₂max"]],
  note: "Starting guidelines; individualize to goal, training status and response.", noteY: 5.5 });
R.scenario({ title: "Scenario: New Client Wanting Strength and Fitness", tags: ["GUIDELINE"], refs: ["Seynnes2007", "Schumann2022", "Bohm2015"], scenario: "A 35-year-old beginner wants to get stronger and improve their 5-km time. They train 4 days per week and ask whether running will 'kill' their strength gains.", questions: ["What will drive their strength gains in the first month?", "How should you schedule running and lifting?", "What should you watch as load increases?"], answers: ["**Early gains**: mostly neural (coordination, recruitment), with measurable muscle growth possible within ~3 weeks", "**Scheduling**: maximal strength and size are largely preserved with combined training; keep explosive work away from runs (≥3 h or separate days as a starting point)", "**Progression**: tendon adapts over months; increase load gradually", "**Monitoring**: submaximal heart rate at a set pace for aerobic progress; bar speed and reps for strength"] });

}
// ================= REFERENCES =================
function references() {
  R.section("REFERENCES");
  const per = 16, pages = Math.ceil(USED.length / per);
  for (let p = 0; p < pages; p++) {
    const s = pres.addSlide({ masterName: "DARK" });
    rect(s, 0, 0, 13.333, 0.07, { fill: C.ROYAL, name: "GRAD_ROYAL_GREY" });
    s.addText("References (" + (p + 1) + "/" + pages + ")", { placeholder: "title" });
    T(s, "REFERENCES", { x: 0.6, y: 0.24, w: 7, h: 0.26, fontSize: 9.5, bold: true, color: C.MID, charSpacing: 3 });
    const chunk = USED.slice(p * per, p * per + per);
    [chunk.slice(0, 8), chunk.slice(8)].forEach((col, ci) => {
      if (!col.length) return;
      const runs = [];
      col.forEach(([k, a, b], i) => {
        const n = p * per + ci * 8 + i + 1;
        runs.push({ text: "[" + n + "] ", options: { bold: true, color: C.RED } });
        runs.push({ text: a, options: { color: C.TXT, breakLine: true } });
        runs.push({ text: b, options: { color: k === "NSCA" ? C.ROYAL : C.MUT, bold: k === "NSCA", breakLine: i < col.length - 1, paraSpaceAfter: 6 } });
      });
      T(s, runs, { x: 0.6 + ci * 6.15, y: 1.45, w: 5.95, h: 5.0, fontSize: 10.5 });
    });
    T(s, "Training Adaptations · Anaerobic & Aerobic Training", { x: 1.75, y: 7.02, w: 6, h: 0.28, fontSize: 9.5, color: C.DIM, valign: "middle" });
    if (p === pages - 1) T(s, "All journal references were checked in PubMed. Values marked NSCA come from the course's textbook framework. See the separate Scientific Audit Report for corrections made to the source.", { x: 0.6, y: 6.05, w: 12.1, h: 0.4, fontSize: 9.5, italic: true, color: C.MUT });
  }
  const s = pres.addSlide({ masterName: "PLAIN" });
  rect(s, 0, 0, 13.333, 7.5, { fill: C.ROYAL });
  rect(s, 0, 7.2, 13.333, 0.3, { fill: C.ROYAL, name: "GRAD_CYAN_ROYAL_D" });
  logo(s, 4.67, 2.2, 1.4, true);
  T(s, "Evidence Based Fitness", { x: 1.5, y: 3.9, w: 10.333, h: 0.5, fontSize: 20, color: C.WHITE, align: "center" });
  T(s, "Training Adaptations · Anaerobic & Aerobic Training", { x: 1.5, y: 4.5, w: 10.333, h: 0.4, fontSize: 13, color: C.WHITE, align: "center" });
}

(async () => {
  I = await require("./illus.js")(h);
  deck();
  references();
  await pres.writeFile({ fileName: OUT });
  console.log("wrote", OUT);
})();
