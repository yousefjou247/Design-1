// EBF-branded build of the Bioenergetics of Exercise deck (20 slides).
// Content, numbers and speaker notes are identical to the approved version; only the visual system changes.
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const gi = require("react-icons/gi");
const md = require("react-icons/md");
const NOTES = require("./notes_v6.js");
const DIR = __dirname + "/";
const IMG = process.env.IMG_DIR || "/tmp/claude-0/s/164176649660/scratchpad/img/";
const OUT = process.argv[2] || "ebf.pptx";

// ---------- EBF brand palette (Brand Guidelines: Color Palette page) ----------
const WHITE = "FFFFFF", CREAM = "F9F1E8", ROYAL = "003B94", GREY = "E1E5EA";
// brand gradient stops (Brand Guidelines: logo-on-gradient page) used as a tonal scale
const MID = "2F95C9", CYAN = "5CDFE6", DEEP = "014BAD";
// neutrals for text (guidelines use near-black body text)
const INK = "1D2433", MUTED = "5B6577", DIM = "8A93A3";
// energy-system encoding derived from the brand gradient
const PH = ROYAL, GL = MID, OX = CYAN;
const PHT = ROYAL, GLT = "1F78AE", OXT = "0C8593"; // accessible text shades on white
const LOGO_BLUE = DIR + "logo_blue.png", LOGO_BLUE_R = 4998 / 1716;
const LOGO_WHITE = DIR + "logo_white.png", LOGO_WHITE_R = 4810 / 1707;

const THEME = {
  name: "EBF Evidence Based Fitness",
  headFontFace: "Montserrat", bodyFontFace: "Montserrat",
  colors: { dk1: INK, lt1: WHITE, dk2: ROYAL, lt2: CREAM, accent1: ROYAL, accent2: MID, accent3: CYAN,
            accent4: GREY, accent5: DEEP, accent6: MUTED, hlink: ROYAL, folHlink: MID },
};

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.title = "Bioenergetics of Exercise";
pres.author = "EBF – Evidence Based Fitness";
pres.company = "EBF – Evidence Based Fitness";
pres.theme = { headFontFace: "Montserrat", bodyFontFace: "Montserrat" };

const footerLogoH = 0.3;
pres.defineSlideMaster({
  title: "EBF_CONTENT",
  background: { color: WHITE },
  objects: [
    { image: { path: LOGO_BLUE, x: 0.6, y: 6.98, w: footerLogoH * LOGO_BLUE_R, h: footerLogoH } },
    { text: { text: "Bioenergetics of Exercise", options: { x: 0.6 + footerLogoH * LOGO_BLUE_R + 0.25, y: 6.98, w: 4, h: 0.3, fontSize: 10, color: DIM, margin: 0, valign: "middle" } } },
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.5, w: 12.1, h: 0.75, fontSize: 28, bold: true, color: ROYAL, valign: "middle", align: "left", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: 12.3, y: 6.98, w: 0.45, h: 0.3, fontSize: 11, bold: true, color: ROYAL, align: "right", margin: 0 },
});
pres.defineSlideMaster({ title: "EBF_COVER", background: { color: WHITE }, objects: [] });
pres.defineSlideMaster({
  title: "EBF_CLOSING", background: { color: WHITE },
  objects: [{ placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.5, w: 9.5, h: 0.75, fontSize: 28, bold: true, color: ROYAL, valign: "middle", align: "left", margin: 0 }, text: "" } }],
  slideNumber: { x: 9.6, y: 6.98, w: 0.45, h: 0.3, fontSize: 11, bold: true, color: ROYAL, align: "right", margin: 0 },
});

// ---------- rich text: Montserrat lacks some scientific glyphs ----------
const SUP = { "²": "2", "⁺": "+" }, SUB = { "₂": "2" };
const SYM = new Set(["→", "↑", "↓", "≈", "≥", "≠", "↔", "β"]);
const ARROWS = new Set(["→", "↑", "↓", "↔"]);
function richRuns(text, opts = {}, base = 14) {
  text = text.replace(/⇄/g, "↔");
  if (text.includes("\n")) {
    const lines = text.split("\n"); const out = [];
    lines.forEach((ln, i) => { const r = richLine(ln, opts, base); if (!r.length) r.push({ text: "", options: { ...opts } }); if (i < lines.length - 1) r[r.length - 1].options.breakLine = true; out.push(...r); });
    return out;
  }
  return richLine(text, opts, base);
}
function richLine(text, opts, base) {
  const runs = []; let buf = "", kind = "n";
  const flush = () => { if (!buf) return; const o = { ...opts };
    if (kind === "sup") o.superscript = true; if (kind === "sub") o.subscript = true;
    if (kind === "sym") { o.fontFace = "Arial"; if ([...buf].some((c) => ARROWS.has(c))) o.fontSize = Math.round((opts.fontSize || base) * 1.3); }
    runs.push({ text: buf, options: o }); buf = ""; };
  for (const ch of text) {
    const k = SUP[ch] ? "sup" : SUB[ch] ? "sub" : SYM.has(ch) ? "sym" : "n";
    const c = SUP[ch] || SUB[ch] || ch;
    if (k !== kind) { flush(); kind = k; }
    buf += c;
  }
  flush();
  return runs;
}
function rich(text, base = 14) {
  if (typeof text === "string") return richRuns(text, {}, base);
  const out = [];
  for (const r of text) {
    const { breakLine, paraSpaceAfter, bullet, ...rest } = r.options || {};
    const sub = richRuns(r.text, rest, base);
    if (bullet && sub.length) sub[0].options.bullet = bullet;
    if (sub.length) { const last = sub[sub.length - 1].options; if (breakLine) last.breakLine = true; if (paraSpaceAfter) last.paraSpaceAfter = paraSpaceAfter; }
    out.push(...sub);
  }
  return out;
}

// ---------- helpers ----------
const T = (s, text, o) => s.addText(rich(text, (o && o.fontSize) || 14), { isTextBox: true, margin: 0, color: INK, fontSize: 14, valign: "top", ...o });
const box = (s, x, y, w, h, o = {}) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: o.r ?? 0.1,
  fill: { color: o.fill ?? GREY, transparency: o.ft ?? (o.fill ? 0 : 45) }, line: o.line ? { color: o.line, width: o.lw ?? 1, dashType: o.dash } : { type: "none" }, objectName: o.name });
const rect = (s, x, y, w, h, o = {}) => s.addShape(pres.shapes.RECTANGLE, { x, y, w, h,
  fill: o.fill ? { color: o.fill, transparency: o.ft ?? 0 } : { type: "none" }, line: o.line ? { color: o.line, width: o.lw ?? 1, dashType: o.dash } : { type: "none" }, objectName: o.name });
const oval = (s, x, y, w, h, o = {}) => s.addShape(pres.shapes.OVAL, { x, y, w, h,
  fill: o.fill ? { color: o.fill, transparency: o.ft ?? 0 } : { type: "none" }, line: o.line ? { color: o.line, width: o.lw ?? 1, dashType: o.dash } : { type: "none" } });
function line(s, x1, y1, x2, y2, color, width = 2, o = {}) {
  s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.max(Math.abs(x2 - x1), 0.001), h: Math.max(Math.abs(y2 - y1), 0.001),
    flipH: x2 < x1, flipV: y2 < y1, line: { color, width, dashType: o.dash, endArrowType: o.arrow || undefined } });
}
const arrow = (s, x1, y1, x2, y2, color, width = 2, o = {}) => line(s, x1, y1, x2, y2, color, width, { ...o, arrow: "triangle" });
function pill(s, text, x, y, w, h, color, o = {}) {
  box(s, x, y, w, h, { fill: o.fill ?? WHITE, ft: o.ft ?? 0, line: color, lw: 1, r: h / 2 });
  T(s, text, { x, y, w, h, fontSize: o.fs ?? 11, bold: o.bold ?? true, color: o.tc ?? color, align: "center", valign: "middle", charSpacing: o.cs });
}
function kicker(s, text) { T(s, text, { x: 0.6, y: 0.25, w: 9, h: 0.28, fontSize: 10.5, bold: true, color: MID, charSpacing: 3 }); }
function badges(s, list, right = 11.85) {
  let x = right;
  for (let i = list.length - 1; i >= 0; i--) {
    const t = list[i]; const w = 0.22 + t.length * 0.085; x -= w;
    if (t === "Corrected") pill(s, t, x, 7.0, w, 0.26, ROYAL, { fs: 9.5, fill: CREAM });
    else if (t === "Supplementary") pill(s, t, x, 7.0, w, 0.26, GLT, { fs: 9.5 });
    else pill(s, t, x, 7.0, w, 0.26, MUTED, { fs: 9.5 });
    x -= 0.1;
  }
}
function curve(s, X, Y, W, H, fn, o = {}) {
  const n = o.n ?? 80, t0 = o.t0 ?? 0, t1 = o.t1 ?? 1; const pts = [];
  for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; const v = Math.max(0, Math.min(1, fn(t))); pts.push({ x: t * W, y: H - v * H }); }
  const points = o.area ? [{ x: t0 * W, y: H }, ...pts, { x: t1 * W, y: H }, { close: true }] : pts;
  s.addShape(pres.shapes.CUSTOM_GEOMETRY, { x: X, y: Y, w: W, h: H, points,
    fill: o.area ? { color: o.color, transparency: o.ft ?? 60 } : { type: "none" },
    line: o.stroke === false ? { type: "none" } : { color: o.lc ?? o.color, width: o.lw ?? 2.5, dashType: o.dash } });
}
function band(s, X, Y, W, H, lo, hi, color, ft = 75, n = 80) {
  const up = [], dn = [];
  for (let i = 0; i <= n; i++) { const t = i / n; up.push({ x: t * W, y: H - Math.min(1, hi(t)) * H }); dn.push({ x: t * W, y: H - Math.max(0, lo(t)) * H }); }
  s.addShape(pres.shapes.CUSTOM_GEOMETRY, { x: X, y: Y, w: W, h: H, points: [...up, ...dn.reverse(), { close: true }], fill: { color, transparency: ft }, line: { type: "none" } });
}
function between(s, X, Y, W, H, lo, hi, t0, t1, color, ft = 70, n = 60) {
  const up = [], dn = [];
  for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; up.push({ x: t * W, y: H - hi(t) * H }); dn.push({ x: t * W, y: H - lo(t) * H }); }
  s.addShape(pres.shapes.CUSTOM_GEOMETRY, { x: X, y: Y, w: W, h: H, points: [...up, ...dn.reverse(), { close: true }], fill: { color, transparency: ft }, line: { type: "none" } });
}
const iconCache = {};
async function icon(lib, name, color, px = 256) {
  const key = name + color; if (iconCache[key]) return iconCache[key];
  const C = lib[name]; if (!C) throw new Error("missing icon " + name);
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(C, { color: "#" + color, size: px }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return (iconCache[key] = "image/png;base64," + buf.toString("base64"));
}
async function iconDot(s, lib, name, x, y, d, color, o = {}) {
  oval(s, x, y, d, d, { fill: o.solid ? color : WHITE, line: color, lw: 1.5 });
  const pad = d * 0.24; s.addImage({ data: await icon(lib, name, o.solid ? WHITE : color), x: x + pad, y: y + pad, w: d - 2 * pad, h: d - 2 * pad });
}
function notesText(n) {
  const sec = [["OPENING", n.opening], ["SCIENCE", n.science], ["KEY TERMS", n.terms], ["VISUAL WALKTHROUGH", n.visual], ["COACHING APPLICATION", n.coaching], ["TRANSITION", n.transition]];
  return sec.map(([h, t], i) => `${i + 1}. ${h}\n${t}`).join("\n\n");
}
let slideNo = 0;
function newSlide(title, kick, master = "EBF_CONTENT") {
  const s = pres.addSlide({ masterName: master }); slideNo++;
  if (title) s.addText(title, { placeholder: "title" });
  if (kick) kicker(s, kick);
  s.addNotes(notesText(NOTES[slideNo - 1]));
  return s;
}
// ATP-style phosphate (cream with royal outline)
function phos(s, x, y, d, fs = 16) { oval(s, x, y, d, d, { fill: CREAM, line: ROYAL, lw: 1.75 }); T(s, "P", { x, y, w: d, h: d, align: "center", valign: "middle", bold: true, fontSize: fs, color: ROYAL }); }


// ---------- v6 additions ----------
pres.defineSlideMaster({
  title: "EBF_ADV",
  background: { color: WHITE },
  objects: [
    { rect: { x: 0, y: 0, w: 13.333, h: 1.32, fill: { color: CREAM } } },
    { text: { text: "ADVANCED DEEP DIVE · OPTIONAL", options: { x: 0.6, y: 0.2, w: 8, h: 0.28, fontSize: 10.5, bold: true, color: MID, charSpacing: 3, margin: 0 } } },
    { image: { path: LOGO_BLUE, x: 0.6, y: 6.98, w: footerLogoH * LOGO_BLUE_R, h: footerLogoH } },
    { text: { text: "Bioenergetics of Exercise · Advanced", options: { x: 0.6 + footerLogoH * LOGO_BLUE_R + 0.25, y: 6.98, w: 4.5, h: 0.3, fontSize: 10, color: DIM, margin: 0, valign: "middle" } } },
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.5, w: 10.6, h: 0.7, fontSize: 26, bold: true, color: ROYAL, valign: "middle", align: "left", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: 12.3, y: 6.98, w: 0.45, h: 0.3, fontSize: 11, bold: true, color: ROYAL, align: "right", margin: 0 },
});
// WHAT / HOW / WHY / USE IT ribbon
function ribbon(s, items, y = 5.0, h = 1.75) {
  const labels = ["WHAT", "HOW", "WHY", "USE IT"]; const gap = 0.15; const w = (12.1 - 3 * gap) / 4;
  items.forEach((t, i) => {
    const x = 0.6 + i * (w + gap); const last = i === 3;
    box(s, x, y, w, h, last ? { fill: ROYAL } : { fill: GREY, ft: 30 });
    T(s, labels[i], { x: x + 0.18, y: y + 0.13, w: w - 0.36, h: 0.28, fontSize: 10.5, bold: true, color: last ? CYAN : MID, charSpacing: 3 });
    T(s, t, { x: x + 0.18, y: y + 0.45, w: w - 0.36, h: h - 0.55, fontSize: 12.5, color: last ? WHITE : INK, bold: last });
  });
}
function deepTag(s, txt) { const w = 0.35 + txt.length * 0.085; pill(s, txt, 12.73 - w, 0.2, w, 0.3, MID, { fs: 9.5, fill: CREAM }); }
function aTag(s, label) { box(s, 11.55, 0.38, 1.15, 0.62, { fill: ROYAL, r: 0.31 }); T(s, label, { x: 11.55, y: 0.38, w: 1.15, h: 0.62, align: "center", valign: "middle", fontSize: 20, bold: true, color: WHITE }); }
function supports(s, txt) { T(s, txt, { x: 0.6, y: 1.38, w: 10, h: 0.28, fontSize: 10.5, italic: true, color: MUTED }); }
function battery(s, x, y, w, h, fillFrac, color, label) {
  box(s, x, y, w, h, { fill: WHITE, line: ROYAL, lw: 2, r: 0.08 });
  rect(s, x + w, y + h * 0.3, 0.1, h * 0.4, { fill: ROYAL });
  if (fillFrac > 0) box(s, x + 0.07, y + 0.07, (w - 0.14) * fillFrac, h - 0.14, { fill: color, r: 0.05 });
  if (label) T(s, label, { x, y: y + h + 0.08, w, h: 0.3, fontSize: 11.5, bold: true, align: "center", color: ROYAL });
}

(async () => {
// ================= 1. COVER =================
{
  const s = newSlide(null, null, "EBF_COVER");
  rect(s, 0, 0, 7.0, 7.5, { fill: ROYAL });
  const lw = 2.7; s.addImage({ path: LOGO_WHITE, x: 0.75, y: 0.7, w: lw, h: lw / LOGO_WHITE_R, altText: "EBF logo" });
  T(s, "COURSE FOR PERSONAL TRAINERS", { x: 0.8, y: 2.35, w: 6, h: 0.3, fontSize: 12, bold: true, color: CYAN, charSpacing: 3 });
  T(s, "Bioenergetics\nof Exercise", { x: 0.8, y: 2.75, w: 6.0, h: 2.0, fontSize: 48, bold: true, color: WHITE });
  T(s, "From ATP to Program Design", { x: 0.8, y: 4.85, w: 6.0, h: 0.5, fontSize: 22, color: CREAM, bold: true });
  T(s, "Beginner Edition · Core course + Advanced Deep Dives", { x: 0.8, y: 5.4, w: 6.0, h: 0.4, fontSize: 14, color: GREY });
  T(s, "Primary framework: NSCA's Essentials of Strength Training and Conditioning, Ch. 3", { x: 0.8, y: 6.75, w: 6.0, h: 0.3, fontSize: 10, color: GREY });
  oval(s, 7.55, 1.0, 2.9, 2.9, { fill: PH, ft: 78 });
  oval(s, 9.75, 1.0, 2.9, 2.9, { fill: GL, ft: 72 });
  oval(s, 8.65, 2.75, 2.9, 2.9, { fill: OX, ft: 62 });
  const my = 3.0;
  s.addShape(pres.shapes.HEXAGON, { x: 7.85, y: my - 0.42, w: 0.95, h: 0.84, fill: { color: ROYAL }, line: { color: ROYAL, width: 1 } });
  T(s, "A", { x: 7.85, y: my - 0.42, w: 0.95, h: 0.84, align: "center", valign: "middle", bold: true, fontSize: 18, color: WHITE });
  line(s, 8.8, my, 9.05, my, ROYAL, 2);
  s.addShape(pres.shapes.PENTAGON, { x: 9.05, y: my - 0.4, w: 0.85, h: 0.8, fill: { color: MID }, line: { color: MID, width: 1 } });
  T(s, "R", { x: 9.05, y: my - 0.36, w: 0.85, h: 0.8, align: "center", valign: "middle", bold: true, fontSize: 18, color: WHITE });
  for (let k = 0; k < 3; k++) { const x = 10.1 + k * 0.78; line(s, x - 0.2, my, x, my, ROYAL, 2); phos(s, x, my - 0.29, 0.58); }
  [["Phosphagen", PH], ["Glycolytic", GL], ["Oxidative", OX]].forEach(([t, c], i) => { oval(s, 7.7 + i * 1.85, 6.1, 0.22, 0.22, { fill: c }); T(s, t, { x: 8.0 + i * 1.85, y: 6.02, w: 1.5, h: 0.38, fontSize: 13, color: INK, valign: "middle" }); });
  box(s, 7.0, 7.22, 6.333, 0.28, { fill: ROYAL, r: 0, name: "GRADBAR_COVER" });
  T(s, "Evidence Based Fitness", { x: 7.7, y: 6.55, w: 5, h: 0.3, fontSize: 11, color: MUTED, italic: true });
}

// ================= 2. OBJECTIVES =================
{
  const s = newSlide("What You'll Be Able to Do", "START HERE");
  const parts = [
    ["1", "Energy basics", ["What ATP is and why muscles need it", "How the body regenerates ATP"]],
    ["2", "The three engines", ["How the three energy systems work"]],
    ["3", "Working together", ["Why all three systems always contribute", "How intensity and duration change the mix"]],
    ["4", "Applying it", ["Why recovery periods matter", "How to use this in program design"]],
  ];
  let n = 0; const gap = 0.2, w = (12.1 - 3 * gap) / 4;
  parts.forEach(([num, t, objs], i) => {
    const x = 0.6 + i * (w + gap);
    box(s, x, 1.5, w, 3.55, {});
    oval(s, x + 0.2, 1.68, 0.5, 0.5, { fill: ROYAL });
    T(s, num, { x: x + 0.2, y: 1.68, w: 0.5, h: 0.5, align: "center", valign: "middle", bold: true, fontSize: 15, color: WHITE });
    T(s, t, { x: x + 0.82, y: 1.68, w: w - 0.95, h: 0.5, fontSize: 15, bold: true, color: ROYAL, valign: "middle" });
    let y = 2.45;
    objs.forEach((o) => { n++;
      box(s, x + 0.2, y + 0.04, 0.3, 0.3, { fill: WHITE, line: ROYAL, lw: 1.25, r: 0.05 });
      T(s, String(n), { x: x + 0.2, y: y + 0.04, w: 0.3, h: 0.3, fontSize: 10, bold: true, color: ROYAL, align: "center", valign: "middle" });
      T(s, "I can explain " + o.charAt(0).toLowerCase() + o.slice(1), { x: x + 0.62, y, w: w - 0.8, h: 1.1, fontSize: 13 });
      y += 1.2; });
  });
  box(s, 0.6, 5.3, 12.1, 1.35, { fill: CREAM });
  T(s, "EVERY CONCEPT SLIDE", { x: 0.85, y: 5.42, w: 4, h: 0.28, fontSize: 10.5, bold: true, color: MID, charSpacing: 3 });
  ["WHAT", "HOW", "WHY", "USE IT"].forEach((l, i) => {
    const x = 0.85 + i * 1.75; pill(s, l, x, 5.8, 1.45, 0.44, ROYAL, { fs: 12, fill: i === 3 ? ROYAL : WHITE, tc: i === 3 ? WHITE : ROYAL });
    if (i < 3) T(s, "→", { x: x + 1.45, y: 5.8, w: 0.3, h: 0.44, align: "center", valign: "middle", fontSize: 14, color: ROYAL });
  });
  T(s, "Advanced Deep Dives A1–A6 follow the core course. They are optional.", { x: 8.0, y: 5.6, w: 4.5, h: 0.8, fontSize: 12.5, color: INK, valign: "middle" });
}

// ================= 3. SUPPLY vs DEMAND =================
{
  const s = newSlide("Why Muscles Need a Constant Energy Supply", "PART 1 · ENERGY BASICS");
  T(s, "Fatigue = supply can't keep up with demand", { x: 0.6, y: 1.45, w: 12, h: 0.55, fontSize: 21, bold: true, color: ROYAL });
  const tx = 1.8, ty = 2.45, tw = 2.4, th = 2.9;
  box(s, tx, ty + th * 0.4, tw, th * 0.6, { fill: CREAM, r: 0.08 });
  box(s, tx, ty, tw, th, { fill: WHITE, ft: 100, line: ROYAL, lw: 2.5, r: 0.12 });
  T(s, "Muscle energy store", { x: tx, y: ty + 0.2, w: tw, h: 0.6, align: "center", bold: true, fontSize: 14, color: ROYAL });
  T(s, "small", { x: tx, y: ty + 0.75, w: tw, h: 0.3, align: "center", fontSize: 12, color: MUTED });
  arrow(s, 0.6, ty + 0.35, tx - 0.05, ty + 0.35, MID, 7);
  T(s, "Refill", { x: 0.6, y: ty - 0.12, w: 1.2, h: 0.35, fontSize: 14, bold: true, color: GLT });
  line(s, tx + tw - 0.35, ty + th, tx + tw - 0.35, ty + th + 0.35, INK, 7);
  arrow(s, tx + tw - 0.35, ty + th + 0.35, tx + tw + 0.7, ty + th + 0.35, INK, 7);
  T(s, "Demand\n(muscle contraction)", { x: tx + tw + 0.15, y: ty + th - 0.55, w: 2.0, h: 0.6, fontSize: 12.5, bold: true, color: INK });
  const cards = [["GiSprint", "Sprint", "Very high demand", "Refill can't keep up → only seconds at top speed", ROYAL],
                 ["GiRunningShoe", "Easy jog", "Low demand", "Refill keeps up → can last an hour or more", OXT]];
  for (let i = 0; i < 2; i++) {
    const [ic, t, d, r, c] = cards[i]; const y = 2.2 + i * 1.75;
    box(s, 6.9, y, 5.8, 1.55, {});
    await iconDot(s, gi, ic, 7.1, y + 0.4, 0.75, c, { solid: true });
    T(s, t, { x: 8.1, y: y + 0.15, w: 4.4, h: 0.4, fontSize: 17, bold: true, color: c });
    T(s, d, { x: 8.1, y: y + 0.55, w: 4.4, h: 0.32, fontSize: 13, bold: true });
    T(s, r, { x: 8.1, y: y + 0.88, w: 4.4, h: 0.55, fontSize: 12.5, color: MUTED });
  }
  box(s, 0.6, 6.0, 12.1, 0.68, { fill: ROYAL });
  T(s, [{ text: "USE IT  ", options: { bold: true, color: CYAN } }, { text: "Intensity sets the demand. Rest gives the body time to refill.", options: { color: WHITE, bold: true } }],
    { x: 0.85, y: 6.0, w: 11.7, h: 0.68, valign: "middle", fontSize: 14 });
  badges(s, ["NSCA"]);
}

// ================= 4. ATP =================
{
  const s = newSlide("ATP: The Muscle's Energy Currency", "PART 1 · ENERGY BASICS");
  deepTag(s, "Deep dive → A5");
  battery(s, 0.8, 1.75, 2.0, 0.9, 1, MID, "Charged: ATP");
  arrow(s, 3.0, 2.2, 4.0, 2.2, ROYAL, 3);
  T(s, "energy for\nmuscle work", { x: 2.85, y: 2.35, w: 1.3, h: 0.6, fontSize: 11, color: MUTED, align: "center" });
  battery(s, 4.2, 1.75, 2.0, 0.9, 0.25, MID, "Used: ADP + Pi");
  // simplified molecule
  const my = 2.2, mx = 7.2;
  s.addShape(pres.shapes.HEXAGON, { x: mx, y: my - 0.42, w: 0.95, h: 0.84, fill: { color: ROYAL }, line: { color: ROYAL, width: 1 } });
  T(s, "A", { x: mx, y: my - 0.42, w: 0.95, h: 0.84, align: "center", valign: "middle", bold: true, fontSize: 17, color: WHITE });
  line(s, mx + 0.95, my, mx + 1.2, my, ROYAL, 2);
  s.addShape(pres.shapes.PENTAGON, { x: mx + 1.2, y: my - 0.4, w: 0.85, h: 0.8, fill: { color: MID }, line: { color: MID, width: 1 } });
  T(s, "R", { x: mx + 1.2, y: my - 0.36, w: 0.85, h: 0.8, align: "center", valign: "middle", bold: true, fontSize: 17, color: WHITE });
  for (let k = 0; k < 3; k++) { const x = mx + 2.25 + k * 0.85; line(s, x - 0.2, my, x, my, ROYAL, k === 2 ? 3 : 2, k === 2 ? { dash: "sysDash" } : {}); phos(s, x, my - 0.3, 0.6); }
  oval(s, mx + 3.73, my - 0.33, 0.45, 0.66, { line: MID, lw: 2, dash: "dash" });
  T(s, "This bond is broken", { x: mx + 2.7, y: my + 0.45, w: 2.5, h: 0.3, fontSize: 11, bold: true, color: GLT, align: "center" });
  T(s, "A = adenine · R = ribose · P = phosphate", { x: mx, y: my + 0.8, w: 5.3, h: 0.3, fontSize: 10.5, color: MUTED });
  box(s, 0.8, 3.75, 11.9, 0.85, { fill: CREAM });
  T(s, "ATP  →  ADP + Pi + energy", { x: 0.8, y: 3.75, w: 11.9, h: 0.85, align: "center", valign: "middle", fontSize: 24, bold: true, color: ROYAL });
  ribbon(s, ["ATP is the muscle's charged battery: the only energy it can spend directly",
             "Breaking off one phosphate releases energy and leaves ADP + Pi",
             "Muscle stores only a few seconds' worth of ATP",
             "Maximal effort can't last, so plan for recharging"]);
  badges(s, ["NSCA"]);
}

// ================= 5. THREE SYSTEMS =================
{
  const s = newSlide("Recharging ATP: Three Energy Systems", "PART 1 · ENERGY BASICS");
  deepTag(s, "Deep dive → A5");
  const hx = 8.95, hy = 2.75, hd = 1.9;
  oval(s, hx - 0.25, hy - 0.25, hd + 0.5, hd + 0.5, { fill: GREY, ft: 30 });
  oval(s, hx, hy, hd, hd, { fill: CREAM, line: ROYAL, lw: 2.5 });
  T(s, "ATP", { x: hx, y: hy, w: hd, h: hd, align: "center", valign: "middle", bold: true, fontSize: 30, color: ROYAL });
  pill(s, "ADP + Pi", hx + 0.27, 1.45, 1.35, 0.45, MUTED, { fs: 13, tc: INK });
  arrow(s, hx + hd / 2, 1.92, hx + hd / 2, hy - 0.28, MUTED, 2);
  T(s, "recharged", { x: hx + hd / 2 + 0.12, y: 2.0, w: 1.4, h: 0.3, fontSize: 11, color: MUTED });
  const sys = [["Phosphagen", "Power bank", "Fuel: PCr", "Fastest · tiny store", PH, PHT, "FaBatteryFull"],
               ["Glycolytic", "Turbo", "Fuel: carbohydrate", "Fast · limited store", GL, GLT, "FaTachometerAlt"],
               ["Oxidative", "Big engine", "Fuel: carbs + fat, with O₂", "Slower · huge store", OX, OXT, "FaGasPump"]];
  for (let i = 0; i < 3; i++) {
    const [n, an, fu, sp, c, ct, ic] = sys[i]; const y = 1.55 + i * 1.75;
    box(s, 0.6, y, 6.6, 1.5, { fill: c, ft: 88, line: c, lw: 1.5 });
    await iconDot(s, fa, ic, 0.82, y + 0.38, 0.75, ct, { solid: true });
    T(s, n, { x: 1.8, y: y + 0.12, w: 2.6, h: 0.42, fontSize: 18, bold: true, color: ct });
    T(s, an, { x: 4.4, y: y + 0.14, w: 2.6, h: 0.4, fontSize: 14, bold: true, italic: true, color: INK, align: "right" });
    T(s, fu, { x: 1.8, y: y + 0.6, w: 5.2, h: 0.35, fontSize: 13 });
    T(s, sp, { x: 1.8, y: y + 0.98, w: 5.2, h: 0.35, fontSize: 13, color: MUTED });
    arrow(s, 7.2, y + 0.75, hx + 0.05, hy + hd / 2 + (i - 1) * 0.5, c, 3.5);
  }
  T(s, "This color code stays the same for the whole course", { x: 8.0, y: 5.75, w: 4.7, h: 0.6, fontSize: 12, italic: true, color: MUTED, align: "center" });
  badges(s, ["NSCA"]);
}

// ================= 6. PHOSPHAGEN =================
{
  const s = newSlide("The Phosphagen System: Your Sprint Engine", "PART 2 · THE THREE ENGINES");
  deepTag(s, "Deep dive → A1 · A2");
  const cy = 2.75;
  oval(s, 0.9, cy - 0.6, 1.2, 1.2, { fill: GREY, line: MUTED, lw: 1.25 });
  T(s, "Cr", { x: 0.9, y: cy - 0.6, w: 1.2, h: 1.2, align: "center", valign: "middle", bold: true, fontSize: 22, color: INK });
  phos(s, 1.95, cy - 0.32, 0.64);
  T(s, "PCr (phosphocreatine)", { x: 0.6, y: cy + 0.7, w: 2.4, h: 0.35, align: "center", fontSize: 12, color: MUTED });
  arrow(s, 2.65, cy, 4.45, cy, ROYAL, 2.5, { dash: "dash" });
  pill(s, "Creatine kinase", 2.72, cy - 0.78, 1.68, 0.4, ROYAL, { fs: 11, fill: ROYAL, tc: WHITE });
  oval(s, 4.5, cy - 0.6, 1.2, 1.2, { fill: WHITE, line: ROYAL, lw: 2 });
  T(s, "ADP", { x: 4.5, y: cy - 0.6, w: 1.2, h: 1.2, align: "center", valign: "middle", bold: true, fontSize: 20, color: ROYAL });
  arrow(s, 5.9, cy, 7.0, cy, INK, 4);
  oval(s, 7.15, cy - 0.6, 1.2, 1.2, { fill: CREAM, line: ROYAL, lw: 2.5 });
  T(s, "ATP", { x: 7.15, y: cy - 0.6, w: 1.2, h: 1.2, align: "center", valign: "middle", bold: true, fontSize: 20, color: ROYAL });
  T(s, "+", { x: 8.4, y: cy - 0.3, w: 0.45, h: 0.6, align: "center", valign: "middle", fontSize: 26, bold: true, color: MUTED });
  oval(s, 8.9, cy - 0.5, 1.0, 1.0, { fill: GREY, line: MUTED, lw: 1.25 });
  T(s, "Cr", { x: 8.9, y: cy - 0.5, w: 1.0, h: 1.0, align: "center", valign: "middle", bold: true, fontSize: 18, color: INK });
  T(s, "PCr + ADP  ⇄  ATP + Cr", { x: 0.8, y: 3.95, w: 9.0, h: 0.5, fontSize: 20, bold: true, color: ROYAL });
  await iconDot(s, fa, "FaBatteryFull", 10.75, 1.7, 1.45, ROYAL, { solid: true });
  T(s, "Power bank:\ninstant but tiny", { x: 10.3, y: 3.25, w: 2.35, h: 0.65, align: "center", fontSize: 12.5, bold: true, color: ROYAL });
  ribbon(s, ["Instant ATP from a phosphate store called PCr",
             "PCr hands its phosphate to ADP → ATP, in a single step",
             "Fastest system, smallest store: leads the first seconds of maximal effort",
             "Jumps, throws, sprints and heavy sets of 1–5 reps"]);
  badges(s, ["NSCA", "Study"]);
}

// ================= 7. PCr REFILL =================
{
  const s = newSlide("Refilling PCr: Why Heavy Sets Need Minutes of Rest", "PART 2 · THE THREE ENGINES");
  deepTag(s, "Deep dive → A1");
  const X = 1.25, Y = 1.6, W = 6.6, H = 3.6;
  const g = (t) => 0.15 + 0.85 * (1 - 0.5 * Math.exp(-t / 0.055) - 0.5 * Math.exp(-t / 0.42));
  band(s, X, Y, W, H, (t) => g(t) - 0.03 - 0.12 * t, (t) => g(t) + 0.03 + 0.06 * t, MID, 72);
  curve(s, X, Y, W, H, g, { color: ROYAL, lw: 3.5 });
  line(s, X, Y + H, X + W, Y + H, MUTED, 1.25); line(s, X, Y, X, Y + H, MUTED, 1.25);
  T(s, "PCr refilled", { x: 0.35, y: Y + H / 2 - 0.2, w: 1.5, h: 0.4, rotate: 270, fontSize: 12, color: MUTED, align: "center" });
  T(s, "Rest time  →", { x: X, y: Y + H + 0.08, w: W, h: 0.32, fontSize: 12, color: MUTED, align: "center" });
  for (const [t, lab] of [[0.06, "~30 s\nabout half"], [0.5, "~3–5 min\nmost"]]) {
    line(s, X + t * W, Y + 0.6, X + t * W, Y + H, ROYAL, 1.25, { dash: "dash" });
    T(s, lab, { x: X + t * W + 0.1, y: Y + H - 0.85, w: 1.4, h: 0.55, fontSize: 11.5, bold: true, color: ROYAL });
  }
  T(s, "Fast first, then slow", { x: X + 3.5, y: Y + 1.55, w: 3, h: 0.35, fontSize: 13, bold: true, color: ROYAL });
  pill(s, "ILLUSTRATIVE", X + W - 1.55, Y + H - 0.48, 1.45, 0.32, MUTED, { fs: 9.5, cs: 1 });
  box(s, 8.3, 1.6, 4.4, 1.55, { fill: CREAM, line: ROYAL });
  T(s, "Approximate, context-dependent guidelines, not universal values", { x: 8.5, y: 1.7, w: 4.0, h: 0.7, fontSize: 13, bold: true, color: ROYAL });
  T(s, "Speed varies with the exercise, how much PCr was used, blood flow, fitness and the person", { x: 8.5, y: 2.4, w: 4.0, h: 0.7, fontSize: 11.5, color: INK });
  box(s, 8.3, 3.35, 4.4, 1.0, {});
  await iconDot(s, fa, "FaTint", 8.5, 3.55, 0.6, ROYAL, { solid: true });
  T(s, "Needs blood flow and oxygen", { x: 9.25, y: 3.35, w: 3.3, h: 1.0, fontSize: 13.5, bold: true, color: ROYAL, valign: "middle" });
  T(s, "A full refill may take longer than 5 min", { x: 8.3, y: 4.5, w: 4.4, h: 0.35, fontSize: 11.5, color: MUTED });
  box(s, 0.6, 5.75, 12.1, 0.93, { fill: ROYAL });
  T(s, [{ text: "USE IT  ", options: { bold: true, color: CYAN } }, { text: "Heavy, explosive sets need minutes of rest, not seconds. Watch bar speed and reps, not just the clock.", options: { color: WHITE, bold: true } }],
    { x: 0.85, y: 5.75, w: 11.7, h: 0.93, valign: "middle", fontSize: 14 });
  badges(s, ["NSCA", "Study"]);
}

// ================= 8. GLYCOLYSIS =================
{
  const s = newSlide("The Glycolytic System: Your High-Effort Engine", "PART 2 · THE THREE ENGINES");
  deepTag(s, "Deep dive → A2");
  const fy = 2.8;
  for (const [t, y] of [["Blood glucose", 1.75], ["Muscle glycogen", 3.0]]) {
    box(s, 0.6, y, 2.1, 0.85, { fill: GL, ft: 85, line: GL });
    T(s, t, { x: 0.6, y, w: 2.1, h: 0.85, align: "center", valign: "middle", fontSize: 13.5, bold: true, color: INK });
  }
  arrow(s, 2.7, 2.17, 3.25, fy - 0.08, GL, 2.5); arrow(s, 2.7, 3.42, 3.25, fy + 0.08, GL, 2.5);
  box(s, 3.3, fy - 0.4, 2.6, 0.8, { fill: GL, line: GL });
  T(s, "Glycolysis\n(a few ATP)", { x: 3.3, y: fy - 0.4, w: 2.6, h: 0.8, align: "center", valign: "middle", fontSize: 13, bold: true, color: WHITE });
  arrow(s, 5.9, fy, 6.45, fy, GL, 2.5);
  oval(s, 6.5, fy - 0.62, 1.24, 1.24, { fill: WHITE, line: GL, lw: 2.5 });
  T(s, "Pyruvate", { x: 6.5, y: fy - 0.62, w: 1.24, h: 1.24, align: "center", valign: "middle", fontSize: 13, bold: true, color: GLT });
  arrow(s, 7.75, fy - 0.3, 8.6, 1.95, GL, 3.5); arrow(s, 7.75, fy + 0.3, 8.6, 3.65, OX, 3.5);
  box(s, 8.65, 1.45, 4.05, 1.0, { fill: GL, ft: 85, line: GL });
  T(s, [{ text: "Fast → ", options: { color: GLT } }, { text: "Lactate", options: { color: GLT } }], { x: 8.85, y: 1.5, w: 3.7, h: 0.45, fontSize: 16, bold: true });
  T(s, "keeps glycolysis running", { x: 8.85, y: 1.95, w: 3.7, h: 0.4, fontSize: 12 });
  box(s, 8.65, 3.15, 4.05, 1.0, { fill: OX, ft: 80, line: OX });
  T(s, [{ text: "Slower → ", options: { color: OXT } }, { text: "Mitochondria", options: { color: OXT } }], { x: 8.85, y: 3.2, w: 3.7, h: 0.45, fontSize: 16, bold: true });
  T(s, "used by the oxidative system (slide 10)", { x: 8.85, y: 3.65, w: 3.7, h: 0.4, fontSize: 12 });
  T(s, "Never alone: all three systems always contribute", { x: 0.6, y: 4.3, w: 12.1, h: 0.4, fontSize: 13, bold: true, color: ROYAL, align: "center" });
  ribbon(s, ["Fast ATP from carbohydrate: blood glucose or muscle glycogen",
             "Glucose is broken down to pyruvate; when it runs fast, pyruvate becomes lactate",
             "Can contribute substantially in intense efforts of about 30\u00a0s–2\u00a0min, always alongside the other systems",
             "High-rep sets near failure, 400 m, hard intervals; needs carbohydrate"]);
  badges(s, ["NSCA", "Study"]);
}

// ================= 9. LACTATE =================
{
  const s = newSlide("Lactate: Friend, Not Enemy", "PART 2 · THE THREE ENGINES");
  deepTag(s, "Deep dive → A3 · A4");
  const facts = [["Lactate is fuel for the heart, slow-twitch fibers and liver", OXT], ["It rises as effort gets harder, so it's a useful marker", GLT], ["It doesn't cause next-day soreness", ROYAL]];
  facts.forEach(([t, c], i) => {
    const y = 1.5 + i * 0.82;
    box(s, 0.6, y, 5.6, 0.7, {});
    oval(s, 0.75, y + 0.15, 0.4, 0.4, { fill: c });
    T(s, String(i + 1), { x: 0.75, y: y + 0.15, w: 0.4, h: 0.4, align: "center", valign: "middle", bold: true, fontSize: 13, color: WHITE });
    T(s, t, { x: 1.3, y, w: 4.8, h: 0.7, valign: "middle", fontSize: 12.5, bold: true });
  });
  // shuttle
  box(s, 0.6, 4.25, 1.75, 0.85, { fill: ROYAL, ft: 88, line: ROYAL });
  T(s, "Working\nmuscle", { x: 0.6, y: 4.25, w: 1.75, h: 0.85, align: "center", valign: "middle", fontSize: 12, bold: true, color: ROYAL });
  arrow(s, 2.35, 4.67, 2.75, 4.67, GL, 2.5);
  oval(s, 2.8, 4.15, 1.05, 1.05, { fill: GL });
  T(s, "Lactate", { x: 2.8, y: 4.15, w: 1.05, h: 1.05, align: "center", valign: "middle", fontSize: 12, bold: true, color: WHITE });
  const dest = [["Heart", 4.05], ["Slow-twitch fibers", 4.75], ["Liver (Cori cycle)", 5.45]];
  dest.forEach(([n, y]) => { arrow(s, 3.85, 4.67, 4.25, y + 0.22, GL, 1.75); box(s, 4.3, y, 1.9, 0.48, {}); T(s, n, { x: 4.4, y, w: 1.75, h: 0.48, fontSize: 11, bold: true, color: OXT, valign: "middle" }); });
  // illustrative curve
  const X = 7.35, Y = 1.65, W = 5.1, H = 3.0;
  line(s, X, Y + H, X + W, Y + H, MUTED, 1.25); line(s, X, Y, X, Y + H, MUTED, 1.25);
  curve(s, X, Y, W, H, (t) => 0.1 + 0.06 * Math.exp(4.6 * (t - 0.12)) * 0.6, { color: ROYAL, lw: 3, t1: 0.86 });
  curve(s, X, Y, W, H, (t) => 0.1 + 0.06 * Math.exp(4.6 * (t - 0.32)) * 0.6, { color: OXT, lw: 3 });
  T(s, "Exercise Intensity  →", { x: X, y: Y + H + 0.06, w: W, h: 0.3, fontSize: 11.5, color: MUTED, align: "center" });
  T(s, "Blood Lactate Concentration", { x: X - 1.75, y: Y + H / 2 - 0.18, w: 3.1, h: 0.36, rotate: 270, fontSize: 11, color: MUTED, align: "center" });
  T(s, "less trained", { x: X + 0.69 * W - 1.5, y: Y + 0.4 * H - 0.18, w: 1.35, h: 0.3, fontSize: 11, bold: true, color: ROYAL, align: "right" });
  T(s, "more trained", { x: X + W - 1.35, y: Y + 1.95, w: 1.35, h: 0.3, fontSize: 11, bold: true, color: OXT, align: "right" });
  pill(s, "Illustrative: varies between individuals", X + 0.2, Y + 0.05, 2.75, 0.32, MUTED, { fs: 9 });
  box(s, 6.75, 5.1, 5.95, 1.55, { fill: CREAM });
  T(s, "Trained people may reach higher intensities before blood lactate rises steeply. Individual responses vary.", { x: 6.95, y: 5.15, w: 5.55, h: 1.45, fontSize: 13, bold: true, color: ROYAL, valign: "middle" });
  badges(s, ["Study"]);
}

// ================= 10. OXIDATIVE =================
{
  const s = newSlide("The Oxidative System: Your Endurance Engine", "PART 2 · THE THREE ENGINES");
  deepTag(s, "Deep dive → A5");
  const ins = [["Carbohydrate", GL, GLT], ["Fat", OX, OXT], ["Protein (a little)", MUTED, MUTED]];
  ins.forEach(([n, c, ct], i) => {
    const y = 1.6 + i * 0.95;
    box(s, 0.6, y, 2.4, 0.72, { fill: c, ft: 85, line: c });
    T(s, n, { x: 0.6, y, w: 2.4, h: 0.72, align: "center", valign: "middle", fontSize: 13.5, bold: true, color: ct });
    arrow(s, 3.0, y + 0.36, 4.15, 2.95, MUTED, 1.75);
  });
  oval(s, 4.2, 1.5, 4.6, 2.95, { fill: CYAN, ft: 85, line: OXT, lw: 3 });
  T(s, "Mitochondria", { x: 4.2, y: 2.05, w: 4.6, h: 0.45, align: "center", fontSize: 17, bold: true, color: OXT });
  T(s, "fuel broken down step by step", { x: 4.2, y: 2.5, w: 4.6, h: 0.35, align: "center", fontSize: 12, color: INK });
  pill(s, "+ O₂ at the final step", 5.25, 2.95, 2.5, 0.42, ROYAL, { fs: 12, fill: ROYAL, tc: WHITE });
  arrow(s, 8.8, 2.97, 9.45, 2.97, ROYAL, 3);
  oval(s, 9.5, 2.17, 1.6, 1.6, { fill: CREAM, line: ROYAL, lw: 2.5 });
  T(s, "Lots of\nATP", { x: 9.5, y: 2.17, w: 1.6, h: 1.6, align: "center", valign: "middle", fontSize: 15, bold: true, color: ROYAL });
  T(s, "+ CO₂\n+ water", { x: 11.25, y: 2.6, w: 1.4, h: 0.75, fontSize: 12, color: MUTED });
  ribbon(s, ["ATP made inside the mitochondria, using oxygen",
             "Carbs, fat and a little protein are broken down step by step; oxygen is needed at the final step",
             "Slowest system, but almost unlimited fuel; also refills PCr between sets",
             "Steady cardio, long sessions, and recovery between all hard efforts"]);
  badges(s, ["NSCA"]);
}

// ================= 11. FAT OR CARBS =================
{
  const s = newSlide("Fat or Carbs? What Your Body Burns", "PART 2 · THE THREE ENGINES");
  const X = 1.25, Y = 1.65, W = 5.6, H = 3.9;
  line(s, X, Y + H, X + W, Y + H, MUTED, 1.25); line(s, X, Y, X, Y + H, MUTED, 1.25);
  curve(s, X, Y, W, H, (t) => 0.3 + 0.62 * (1 / (1 + Math.exp(-9 * (t - 0.45)))), { color: GL, lw: 3.5 });
  curve(s, X, Y, W, H, (t) => 0.7 - 0.62 * (1 / (1 + Math.exp(-9 * (t - 0.45)))), { color: OXT, lw: 3.5 });
  T(s, "Carbs", { x: X + W - 1.0, y: Y + 0.05, w: 1.0, h: 0.35, fontSize: 13, bold: true, color: GLT });
  T(s, "Fat", { x: X + W - 1.0, y: Y + H - 0.62, w: 1.0, h: 0.35, fontSize: 13, bold: true, color: OXT });
  T(s, "Exercise intensity  →", { x: X, y: Y + H + 0.08, w: W, h: 0.3, fontSize: 12, color: MUTED, align: "center" });
  T(s, "Share of energy", { x: 0.0, y: Y + H / 2 - 0.2, w: 2.0, h: 0.4, rotate: 270, fontSize: 12, color: MUTED, align: "center" });
  pill(s, "Illustrative: the exact mix varies", X + 0.15, Y + 0.05, 2.55, 0.32, MUTED, { fs: 9 });
  const msgs = [["Fat is burned from the first minute", "FaClock"], ["Harder effort → larger share from carbs", "FaArrowUp"], ["Longer effort → the share from fat drifts up", "FaHourglassHalf"], ["\"Fat-burning zone\" ≠ more fat loss", "FaTimesCircle"]];
  for (let i = 0; i < msgs.length; i++) {
    const [t, ic] = msgs[i]; const y = 1.55 + i * 1.02;
    box(s, 7.55, y, 5.15, 0.88, i === 3 ? { fill: CREAM } : {});
    await iconDot(s, fa, ic, 7.72, y + 0.17, 0.54, ROYAL, { solid: true });
    T(s, t, { x: 8.45, y, w: 4.15, h: 0.88, fontSize: 13.5, bold: true, color: i === 3 ? ROYAL : INK, valign: "middle" });
  }
  box(s, 7.55, 5.75, 5.15, 0.9, { fill: ROYAL });
  T(s, [{ text: "USE IT  ", options: { bold: true, color: CYAN } }, { text: "For fat loss, total energy used over weeks plus nutrition matters most", options: { color: WHITE, bold: true } }],
    { x: 7.75, y: 5.75, w: 4.85, h: 0.9, valign: "middle", fontSize: 12.5 });
  badges(s, ["NSCA"]);
}

// ================= 12. SPEED vs TANK =================
{
  const s = newSlide("Speed vs Fuel Tank", "PART 3 · WORKING TOGETHER");
  const sys = [["Phosphagen", "Power bank", 1.0, 0.12, PH, PHT], ["Glycolytic", "Turbo", 0.62, 0.38, GL, GLT], ["Oxidative", "Big engine", 0.25, 1.0, OX, OXT]];
  const cw = 3.85;
  sys.forEach(([n, an, sp, tk, c, ct], i) => {
    const x = 0.6 + i * (cw + 0.275);
    box(s, x, 1.5, cw, 3.65, {});
    T(s, n, { x: x + 0.25, y: 1.65, w: cw - 0.5, h: 0.42, fontSize: 18, bold: true, color: ct });
    T(s, an, { x: x + 0.25, y: 2.07, w: cw - 0.5, h: 0.35, fontSize: 13, italic: true, color: MUTED });
    T(s, "Speed", { x: x + 0.25, y: 2.7, w: 1.2, h: 0.3, fontSize: 12, bold: true });
    rect(s, x + 0.25, 3.05, cw - 0.5, 0.38, { fill: WHITE }); rect(s, x + 0.25, 3.05, (cw - 0.5) * sp, 0.38, { fill: c });
    T(s, "Fuel tank", { x: x + 0.25, y: 3.75, w: 1.6, h: 0.3, fontSize: 12, bold: true });
    rect(s, x + 0.25, 4.1, cw - 0.5, 0.38, { fill: WHITE }); rect(s, x + 0.25, 4.1, Math.max(0.08, (cw - 0.5) * tk), 0.38, { fill: c, ft: 35 });
  });
  T(s, "The faster the system, the smaller its fuel tank", { x: 0.6, y: 5.3, w: 12.1, h: 0.45, fontSize: 17, bold: true, color: ROYAL, align: "center" });
  box(s, 0.6, 5.9, 12.1, 0.78, { fill: ROYAL });
  T(s, [{ text: "USE IT  ", options: { bold: true, color: CYAN } }, { text: "Nobody can sprint for 10 minutes. Match the effort length to the system you want to train.", options: { color: WHITE, bold: true } }],
    { x: 0.85, y: 5.9, w: 11.7, h: 0.78, valign: "middle", fontSize: 14 });
  badges(s, ["NSCA"]);
}

// ================= 13. ALL SYSTEMS =================
{
  const s = newSlide("All Systems, All the Time", "PART 3 · WORKING TOGETHER");
  const X = 1.0, Y = 1.6, W = 7.4, H = 3.75;
  const r = (t) => 0.92 * Math.exp(-t / 0.09) + 0.04, a = (t) => 0.72 * Math.exp(-Math.pow((t - 0.2) / 0.14, 2)) + 0.05, o = (t) => 0.13 + 0.8 * (1 - Math.exp(-t / 0.3));
  const sum = (t) => r(t) + a(t) + o(t);
  curve(s, X, Y, W, H, (t) => o(t) / sum(t), { area: true, color: OX, lc: OXT, ft: 45 });
  curve(s, X, Y, W, H, (t) => a(t) / sum(t), { area: true, color: GL, ft: 45 });
  curve(s, X, Y, W, H, (t) => r(t) / sum(t), { area: true, color: PH, ft: 45 });
  line(s, X, Y + H, X + W, Y + H, MUTED, 1.25); line(s, X, Y, X, Y + H, MUTED, 1.25);
  T(s, "Share of ATP supply", { x: -0.15, y: Y + H / 2 - 0.2, w: 2.0, h: 0.4, rotate: 270, fontSize: 11, color: MUTED, align: "center" });
  T(s, "Time into a maximal effort  →", { x: X, y: Y + H + 0.05, w: W, h: 0.3, fontSize: 11.5, color: MUTED, align: "center" });
  // dimmer switches
  box(s, 8.85, 1.5, 3.85, 3.95, { fill: CREAM });
  T(s, "Three dimmer switches,\nnot on/off switches", { x: 9.05, y: 1.62, w: 3.5, h: 0.75, fontSize: 14, bold: true, color: ROYAL });
  [["Phosphagen", PH, 0.35], ["Glycolytic", GL, 0.6], ["Oxidative", OX, 0.85]].forEach(([n, c, lv], i) => {
    const x = 9.25 + i * 1.12, y0 = 2.6, hh = 2.1;
    box(s, x + 0.2, y0, 0.18, hh, { fill: GREY, ft: 0, r: 0.09 });
    box(s, x + 0.2, y0 + hh * (1 - lv), 0.18, hh * lv, { fill: c, r: 0.09 });
    box(s, x + 0.04, y0 + hh * (1 - lv) - 0.1, 0.5, 0.2, { fill: WHITE, line: ROYAL, lw: 1.5, r: 0.05 });
    T(s, n, { x: x - 0.2, y: y0 + hh + 0.08, w: 1.0, h: 0.3, fontSize: 9.5, bold: true, align: "center" });
  });
  box(s, 0.6, 5.75, 6.0, 0.9, {});
  T(s, [{ text: "Intensity", options: { bold: true, color: ROYAL } }, { text: " = main driver   ·   " }, { text: "Duration", options: { bold: true, color: ROYAL } }, { text: " = second driver" }], { x: 0.8, y: 5.75, w: 5.7, h: 0.9, fontSize: 14, valign: "middle" });
  box(s, 6.75, 5.75, 5.95, 0.9, { fill: ROYAL });
  T(s, [{ text: "USE IT  ", options: { bold: true, color: CYAN } }, { text: "You can emphasize a system, but never isolate it", options: { color: WHITE, bold: true } }], { x: 6.95, y: 5.75, w: 5.6, h: 0.9, valign: "middle", fontSize: 13.5 });
  badges(s, ["NSCA", "Study"]);
}

// ================= 14. INTENSITY & DURATION =================
{
  const s = newSlide("Intensity and Duration Decide the Mix", "PART 3 · WORKING TOGETHER");
  const BX = 0.9, BY = 3.55, BW = 11.5, BH = 0.6, TMAX = 1800;
  const px = (t) => BX + BW * Math.log10(t) / Math.log10(TMAX);
  box(s, BX, BY, BW, BH, { fill: MID, r: 0.3, name: "GRADBAR" });
  T(s, "Phosphagen", { x: BX + 0.2, y: BY, w: 2, h: BH, valign: "middle", fontSize: 12.5, bold: true, color: WHITE });
  T(s, "Glycolytic", { x: px(25) - 0.5, y: BY, w: 2, h: BH, valign: "middle", fontSize: 12.5, bold: true, color: WHITE });
  T(s, "Oxidative", { x: BX + BW - 2.2, y: BY, w: 2, h: BH, valign: "middle", fontSize: 12.5, bold: true, color: ROYAL, align: "right" });
  const ev = [["1RM / jump", "~1–3 s", 2, "GiWeightLiftingUp", PH], ["100 m", "~10–12 s", 11, "GiSprint", PH], ["400 m", "~45–60 s", 52, "GiRunningShoe", GLT],
              ["800 m", "~2 min", 115, "GiRunningShoe", GLT], ["1500 m", "~3.5–4.5 min", 240, "GiRunningShoe", OXT], ["5 km", "~15–25 min", 1200, "GiRunningShoe", OXT]];
  for (const [n, d, t, ic, c] of ev) {
    const x = px(t);
    await iconDot(s, gi, ic, x - 0.3, 1.45, 0.6, c, { solid: true });
    T(s, n, { x: x - 0.6, y: 2.1, w: 1.2, h: 0.32, fontSize: 12.5, bold: true, align: "center" });
    T(s, d, { x: x - 0.65, y: 2.4, w: 1.3, h: 0.3, fontSize: 10, color: MUTED, align: "center" });
    line(s, x, 2.75, x, BY - 0.04, GREY, 1.25, { dash: "sysDot" });
  }
  const x75 = px(75), x60 = px(60), x120 = px(120);
  line(s, x75, BY - 0.18, x75, BY + BH + 0.05, INK, 2.5);
  line(s, x60, 4.5, x120, 4.5, ROYAL, 2); line(s, x60, 4.4, x60, 4.6, ROYAL, 2); line(s, x120, 4.4, x120, 4.6, ROYAL, 2);
  line(s, x75, BY + BH + 0.05, x75, 4.45, ROYAL, 1.25, { dash: "dash" });
  box(s, 0.9, 4.8, 7.6, 1.0, { fill: CREAM, line: ROYAL });
  T(s, "In maximal-effort research, aerobic and anaerobic contributions were roughly equal at about 75 s (range 1–2 min; Gastin 2001)", { x: 1.1, y: 4.82, w: 7.2, h: 0.95, fontSize: 12.5, bold: true, color: ROYAL, valign: "middle" });
  box(s, 8.7, 4.8, 3.7, 1.0, {});
  T(s, "An approximate study finding, not a universal transition point", { x: 8.88, y: 4.82, w: 3.4, h: 0.95, fontSize: 12, bold: true, color: INK, valign: "middle" });
  box(s, 0.9, 6.0, 11.5, 0.68, { fill: ROYAL });
  T(s, [{ text: "ONLY FOR ALL-OUT EFFORTS  ", options: { bold: true, color: CYAN } }, { text: "An easy 30-s jog is still mostly aerobic. Intensity comes first.", options: { color: WHITE, bold: true } }],
    { x: 1.1, y: 6.0, w: 11.1, h: 0.68, valign: "middle", fontSize: 13 });
  badges(s, ["NSCA", "Study"]);
}

// ================= 15. O2 DEFICIT & EPOC =================
{
  const s = newSlide("Borrowing and Paying Back: Oxygen Deficit & EPOC", "PART 4 · RECOVERY");
  const X = 1.25, Y = 1.6, W = 7.1, H = 4.3;
  const rest = 0.12, req = 0.8, t0 = 0.12, t1 = 0.62;
  const v = (t) => t < t0 ? rest : t < t1 ? rest + (req - rest) * (1 - Math.exp(-(t - t0) / 0.06)) : rest + (req - rest) * (1 - Math.exp(-(t1 - t0) / 0.06)) * (0.6 * Math.exp(-(t - t1) / 0.035) + 0.4 * Math.exp(-(t - t1) / 0.13));
  between(s, X, Y, W, H, v, () => req, t0, 0.42, ROYAL, 70);
  between(s, X, Y, W, H, () => rest, v, t1, 1, CYAN, 45);
  line(s, X + t0 * W, Y + H - req * H, X + t1 * W, Y + H - req * H, MID, 1.75, { dash: "dash" });
  curve(s, X, Y, W, H, v, { color: INK, lw: 3, n: 160 });
  line(s, X, Y + H - rest * H, X + W, Y + H - rest * H, DIM, 1, { dash: "sysDot" });
  for (const t of [t0, t1]) line(s, X + t * W, Y + 0.25, X + t * W, Y + H, MUTED, 1, { dash: "sysDot" });
  line(s, X, Y + H, X + W, Y + H, MUTED, 1.25); line(s, X, Y, X, Y + H, MUTED, 1.25);
  T(s, "Start", { x: X + t0 * W - 0.4, y: Y - 0.05, w: 0.8, h: 0.3, fontSize: 11, color: MUTED, align: "center" });
  T(s, "Stop", { x: X + t1 * W - 0.4, y: Y - 0.05, w: 0.8, h: 0.3, fontSize: 11, color: MUTED, align: "center" });
  T(s, "Borrow\n(O₂ deficit)", { x: X + 0.27 * W, y: Y + H - 0.56 * H, w: 1.4, h: 0.6, fontSize: 12.5, bold: true, color: ROYAL }); arrow(s, X + 0.265 * W, Y + H - 0.48 * H, X + 0.16 * W, Y + H - 0.66 * H, ROYAL, 1.5);
  T(s, "Steady state", { x: X + 0.4 * W, y: Y + H - req * H + 0.12, w: 1.6, h: 0.32, fontSize: 12.5, bold: true });
  T(s, "Pay back\n(EPOC)", { x: X + 0.74 * W, y: Y + H - 0.6 * H, w: 1.3, h: 0.6, fontSize: 12.5, bold: true, color: OXT }); arrow(s, X + 0.76 * W, Y + H - 0.46 * H, X + 0.7 * W, Y + H - 0.2 * H, OXT, 1.5);
  T(s, "Oxygen uptake", { x: -0.05, y: Y + H / 2 - 0.2, w: 2.0, h: 0.4, rotate: 270, fontSize: 12, color: MUTED, align: "center" });
  T(s, "Time  →", { x: X, y: Y + H + 0.08, w: W, h: 0.3, fontSize: 12, color: MUTED, align: "center" });
  box(s, 8.95, 1.5, 3.75, 5.15, { fill: CREAM });
  pill(s, "REALITY CHECK", 9.15, 1.68, 1.75, 0.34, ROYAL, { fs: 9.5, cs: 1, fill: ROYAL, tc: WHITE });
  rect(s, 9.3, 2.55, 0.95, 2.2, { fill: MID, ft: 40 }); rect(s, 9.3, 2.25, 0.95, 0.3, { fill: CYAN });
  T(s, "EPOC\n≈ 6–15%", { x: 10.4, y: 2.1, w: 2.2, h: 0.62, fontSize: 13, bold: true, color: OXT });
  T(s, "of the exercise's oxygen cost", { x: 10.4, y: 3.35, w: 2.2, h: 0.62, fontSize: 12, color: INK });
  T(s, "illustrative · in research reviews (LaForgia 2006)", { x: 9.15, y: 4.85, w: 3.4, h: 0.45, fontSize: 10, color: MUTED });
  T(s, "A small bonus: the work done in the session matters most", { x: 9.15, y: 5.4, w: 3.4, h: 1.0, fontSize: 14, bold: true, color: ROYAL });
  badges(s, ["NSCA", "Study"]);
}

// ================= 16. RT REST =================
{
  const s = newSlide("Rest Between Resistance Sets", "PART 5 · APPLYING IT");
  box(s, 0.6, 1.5, 6.3, 4.1, {});
  await iconDot(s, gi, "GiWeightLiftingUp", 0.8, 1.68, 0.7, ROYAL, { solid: true });
  T(s, "Max strength / power", { x: 1.65, y: 1.7, w: 5, h: 0.42, fontSize: 17, bold: true, color: ROYAL });
  T(s, "e.g. 3RM squats", { x: 1.65, y: 2.1, w: 5, h: 0.3, fontSize: 12, color: MUTED });
  T(s, [{ text: "~3–5 min", options: { bold: true, color: ROYAL } }, { text: "  practical starting guideline" }], { x: 0.85, y: 2.62, w: 5.9, h: 0.45, fontSize: 18 });
  for (const [lab, f, y] of [["Short rest", 0.5, 3.3], ["~3–5 min", 0.88, 3.72]]) {
    T(s, lab, { x: 0.85, y: y - 0.04, w: 1.35, h: 0.3, fontSize: 11, color: MUTED });
    rect(s, 2.25, y, 3.9, 0.24, { fill: WHITE }); rect(s, 2.25, y, 3.9 * f, 0.24, { fill: ROYAL });
  }
  T(s, "PCr · illustrative", { x: 2.25, y: 4.0, w: 3.9, h: 0.28, fontSize: 9.5, color: DIM, align: "right" });
  T(s, "Allows substantial PCr recovery, but does not guarantee complete PCr or performance recovery", { x: 0.85, y: 4.4, w: 5.9, h: 0.95, fontSize: 12.5, bold: true, color: INK });
  box(s, 7.1, 1.5, 5.6, 4.1, { fill: WHITE, line: GLT, lw: 1.25, dash: "dash" });
  pill(s, "SUPPLEMENTARY", 7.3, 1.68, 1.62, 0.3, GLT, { fs: 9, cs: 1 });
  T(s, "Hypertrophy", { x: 7.3, y: 2.1, w: 5.2, h: 0.42, fontSize: 17, bold: true, color: GLT });
  T(s, "Rest long enough to maintain performance and training volume. Longer rest may be beneficial; there is no universal optimal rest interval for hypertrophy.",
    { x: 7.3, y: 2.6, w: 5.2, h: 2.2, fontSize: 14 });
  box(s, 0.6, 5.8, 8.0, 0.85, { fill: ROYAL });
  T(s, [{ text: "USE IT  ", options: { bold: true, color: CYAN } }, { text: "Judge readiness by bar speed, reps and technique", options: { color: WHITE, bold: true } }], { x: 0.85, y: 5.8, w: 7.6, h: 0.85, valign: "middle", fontSize: 14 });
  box(s, 8.8, 5.8, 3.9, 0.85, { fill: CREAM, line: ROYAL });
  T(s, "Not the same as interval work:rest ratios → slide 17", { x: 8.95, y: 5.8, w: 3.65, h: 0.85, valign: "middle", fontSize: 12, bold: true, color: ROYAL });
  badges(s, ["NSCA", "Study", "Supplementary"]);
}

// ================= 17. WORK:REST =================
{
  const s = newSlide("Work:Rest Ratios for Interval Conditioning", "PART 5 · APPLYING IT");
  box(s, 0.6, 1.45, 6.2, 0.5, { fill: CREAM, line: ROYAL, r: 0.25 });
  T(s, "Starting guidelines, not fixed prescriptions", { x: 0.6, y: 1.45, w: 6.2, h: 0.5, align: "center", valign: "middle", fontSize: 14, bold: true, color: ROYAL });
  const rows = [["Phosphagen emphasis", "1:12–1:20", "5–10 s work", 16, PH, PHT], ["Fast glycolysis emphasis", "1:3–1:5", "15–30 s work", 4, GL, GLT], ["Glycolytic + oxidative emphasis", "1:3–1:4", "1–3 min work", 3.5, GL, GLT], ["Oxidative emphasis", "1:1–1:3", "> 3 min work", 2, OX, OXT]];
  rows.forEach(([n, r, w, k, c, ct], i) => {
    const y = 2.15 + i * 0.88;
    box(s, 0.6, y, 12.1, 0.76, {});
    oval(s, 0.8, y + 0.28, 0.2, 0.2, { fill: c });
    T(s, n, { x: 1.15, y: y + 0.06, w: 3.6, h: 0.36, fontSize: 14, bold: true });
    T(s, w, { x: 1.15, y: y + 0.42, w: 3.6, h: 0.28, fontSize: 11, color: MUTED });
    T(s, r, { x: 4.9, y, w: 1.9, h: 0.76, fontSize: 19, bold: true, color: ct, valign: "middle" });
    pill(s, "starting point", 6.85, y + 0.22, 1.35, 0.32, MUTED, { fs: 9 });
    const bw = 3.9, wf = 1 / (1 + k);
    rect(s, 8.5, y + 0.25, bw, 0.26, { fill: WHITE }); rect(s, 8.5, y + 0.25, Math.max(0.06, bw * wf), 0.26, { fill: c });
  });
  T(s, "work", { x: 8.5, y: 5.7, w: 0.8, h: 0.25, fontSize: 10, color: MUTED }); T(s, "rest", { x: 11.9, y: 5.7, w: 0.5, h: 0.25, fontSize: 10, color: MUTED, align: "right" });
  box(s, 0.6, 5.95, 7.4, 0.72, { fill: ROYAL });
  T(s, [{ text: "USE IT  ", options: { bold: true, color: CYAN } }, { text: "Adjust to the client's fitness and response", options: { color: WHITE, bold: true } }], { x: 0.85, y: 5.95, w: 7.0, h: 0.72, valign: "middle", fontSize: 14 });
  box(s, 8.2, 5.95, 4.5, 0.72, { fill: CREAM, line: ROYAL });
  T(s, "Not for lifting sets → slide 16", { x: 8.35, y: 5.95, w: 4.2, h: 0.72, valign: "middle", fontSize: 13, bold: true, color: ROYAL });
  badges(s, ["NSCA"]);
}

// ================= 18. LAB TO GYM =================
{
  const s = newSlide("From Lab to Gym Floor", "PART 5 · APPLYING IT");
  const cards = [
    ["Heavy strength", [["Phosphagen", PHT]], "Max force for a few seconds → rest long enough to refill PCr", "Slides 6 · 7 · 16", "b1.jpg"],
    ["Repeated sprints", [["Phosphagen", PHT], ["+ Oxidative", OXT]], "Each repeat leans more on aerobic metabolism", "Slides 6 · 7 · 13", "b2.jpg"],
    ["Moderate continuous", [["Oxidative", OXT]], "Sustainable pace: mitochondria match ATP demand", "Slides 10 · 11", "b3.jpg"],
    ["HIIT", [["Glycolytic", GLT], ["+ Oxidative", OXT]], "Repeated hard efforts; time near VO₂max", "Slides 17 · 19", "b4.jpg"],
  ];
  cards.forEach(([t, pills, d, ref, img], i) => {
    const x = 0.6 + (i % 2) * 6.15, y = 1.45 + Math.floor(i / 2) * 2.7;
    box(s, x, y, 5.95, 2.5, {});
    s.addImage({ path: IMG + img, x, y, w: 2.4, h: 2.5, sizing: { type: "cover", w: 2.4, h: 2.5 }, altText: t });
    T(s, t, { x: x + 2.6, y: y + 0.15, w: 3.2, h: 0.45, fontSize: 17, bold: true, color: ROYAL });
    let px = x + 2.6;
    pills.forEach(([p, c]) => { const w = 0.25 + p.length * 0.095; pill(s, p, px, y + 0.68, w, 0.34, c, { fs: 10.5 }); px += w + 0.08; });
    T(s, d, { x: x + 2.6, y: y + 1.15, w: 3.2, h: 0.85, fontSize: 13.5 });
    T(s, ref, { x: x + 2.6, y: y + 2.05, w: 3.2, h: 0.3, fontSize: 10.5, color: MID, bold: true });
  });
  badges(s, ["Study"]);
}

// ================= 19. HIIT =================
{
  const s = newSlide("Designing HIIT: The Main Dials", "PART 5 · APPLYING IT");
  box(s, 0.6, 1.45, 3.4, 5.25, { fill: ROYAL });
  T(s, "TARGET", { x: 0.85, y: 1.7, w: 3, h: 0.3, fontSize: 11, bold: true, color: CYAN, charSpacing: 3 });
  T(s, "≥ 90%", { x: 0.85, y: 2.1, w: 3.0, h: 1.0, fontSize: 46, bold: true, color: WHITE });
  T(s, "of VO₂max", { x: 0.85, y: 3.1, w: 3.0, h: 0.45, fontSize: 19, bold: true, color: WHITE });
  T(s, "Accumulate several minutes per session at this level", { x: 0.85, y: 3.7, w: 2.95, h: 0.9, fontSize: 13.5, color: GREY });
  T(s, "Change one or two dials at a time", { x: 0.85, y: 4.85, w: 2.95, h: 0.7, fontSize: 13, bold: true, color: CREAM });
  T(s, "Buchheit & Laursen 2013, Parts I & II", { x: 0.85, y: 6.1, w: 3.0, h: 0.35, fontSize: 10.5, color: GREY });
  const dials = [["Work", ["Intensity", "Duration"], 0.8, ROYAL], ["Recovery", ["Intensity", "Duration"], 0.4, OX], ["Volume", ["Repetitions", "Series (sets)", "Rest between series", "(time and intensity)"], 0.6, MID], ["Mode", ["Run · bike · row · other"], 0.5, DEEP]];
  dials.forEach(([n, vars, lv, c], i) => {
    const cx = 4.3 + (i % 2) * 4.25, cy = 1.45 + Math.floor(i / 2) * 2.7;
    box(s, cx, cy, 4.05, 2.5, {});
    const d = 1.25, dx = cx + 0.25, dy = cy + 0.4;
    s.addShape(pres.shapes.BLOCK_ARC, { x: dx, y: dy, w: d, h: d, fill: { color: WHITE }, line: { type: "none" }, angleRange: [180, 0], arcThicknessRatio: 0.28 });
    s.addShape(pres.shapes.BLOCK_ARC, { x: dx, y: dy, w: d, h: d, fill: { color: c }, line: { type: "none" }, angleRange: [180, 180 + 180 * lv], arcThicknessRatio: 0.28 });
    const ang = Math.PI * (1 - lv), ox = dx + d / 2, oy = dy + d / 2;
    line(s, ox, oy, ox + 0.48 * Math.cos(ang), oy - 0.48 * Math.sin(ang), INK, 2.25);
    oval(s, ox - 0.07, oy - 0.07, 0.14, 0.14, { fill: INK });
    T(s, n, { x: dx - 0.1, y: cy + 1.25, w: d + 0.2, h: 0.4, fontSize: 16, bold: true, color: ROYAL, align: "center" });
    T(s, vars.join("\n"), { x: cx + 1.75, y: cy + 0.3, w: 2.2, h: 1.95, fontSize: 12, valign: "middle", bold: true, color: INK });
  });
  badges(s, ["Study"]);
}

// ================= 20. CONCURRENT =================
{
  const s = newSlide("Cardio and Strength Together", "PART 5 · APPLYING IT");
  deepTag(s, "Deep dive → A6");
  T(s, "WHAT THE NEWER EVIDENCE SHOWS", { x: 0.6, y: 1.45, w: 6.5, h: 0.3, fontSize: 11, bold: true, color: ROYAL, charSpacing: 2 });
  T(s, "Risk", { x: 6.35, y: 1.45, w: 1.4, h: 0.3, fontSize: 10.5, color: MUTED, align: "center" });
  const rows = [["Max strength", "Largely preserved", 1, "low"], ["Muscle size", "Largely preserved", 2, "low–moderate"], ["Explosive power", "Most at risk, especially in the same session", 3, "higher"]];
  rows.forEach(([n, v, k, lab], i) => {
    const y = 1.85 + i * 1.32;
    box(s, 0.6, y, 7.2, 1.18, k === 3 ? { fill: CREAM } : {});
    T(s, n, { x: 0.82, y: y + 0.12, w: 5, h: 0.42, fontSize: 17, bold: true, color: ROYAL });
    T(s, v, { x: 0.82, y: y + 0.57, w: 5.3, h: 0.5, fontSize: 13, color: INK });
    for (let j = 0; j < 3; j++) rect(s, 6.4 + j * 0.44, y + 0.32, 0.38, 0.3, { fill: j < k ? ROYAL : WHITE, line: j < k ? undefined : GREY });
    T(s, lab, { x: 6.3, y: y + 0.68, w: 1.45, h: 0.3, fontSize: 10, color: MUTED, align: "center" });
  });
  T(s, "Most studies: untrained or recreational participants, short programs, moderate cardio", { x: 0.6, y: 5.85, w: 7.2, h: 0.7, fontSize: 11, color: MUTED });
  box(s, 8.1, 1.45, 4.6, 5.2, { fill: ROYAL });
  T(s, "HOW TO SCHEDULE IT", { x: 8.35, y: 1.62, w: 4.1, h: 0.3, fontSize: 11, bold: true, color: CYAN, charSpacing: 2 });
  const sol = [["Goal first", 0.55], ["Separate by ≥3 h when explosive power matters (Schumann 2022)", 1.25], ["Manage how often and how long the cardio is", 0.95]];
  let sy = 2.15;
  for (const [t, h] of sol) {
    s.addImage({ data: await icon(fa, "FaCheckCircle", CYAN), x: 8.35, y: sy + 0.05, w: 0.34, h: 0.34 });
    T(s, t, { x: 8.85, y: sy, w: 3.7, h, fontSize: 14, bold: true, color: WHITE });
    sy += h + 0.3;
  }
  T(s, "The 3 h finding is a starting point, not a guarantee", { x: 8.35, y: 5.75, w: 4.1, h: 0.7, fontSize: 11.5, italic: true, color: GREY });
  badges(s, ["Study", "NSCA"]);
}

// ================= 21. MYTHS =================
{
  const s = newSlide("Myths vs Reality", "PART 6 · LOCK IT IN");
  const myths = [
    ["Lactic acid causes the burn and DOMS", "Lactate is fuel and a marker; DOMS follows muscle damage", "Slide 9"],
    ["Energy systems switch on one by one", "All systems contribute all the time; intensity sets the leading one", "Slide 13"],
    ["Fat burning starts after 20 minutes", "Fat is used from the start; its share changes with intensity and duration", "Slide 11"],
    ["EPOC is the fat-loss secret", "EPOC is a modest add-on; energy used during the session matters most", "Slide 15"],
    ["Cardio kills your gains", "Strength and size are largely preserved; explosive power is most at risk", "Slide 20"],
  ];
  myths.forEach(([m, r, tag], i) => {
    const x = 0.6 + i * 2.45, w = 2.3;
    box(s, x, 1.45, w, 1.95, {});
    T(s, "MYTH", { x: x + 0.18, y: 1.58, w: 1.5, h: 0.28, fontSize: 10.5, bold: true, color: DIM, charSpacing: 2 });
    T(s, m, { x: x + 0.18, y: 1.9, w: w - 0.36, h: 1.4, fontSize: 13.5, color: MUTED });
    arrow(s, x + w / 2, 3.42, x + w / 2, 3.72, ROYAL, 2.5);
    box(s, x, 3.75, w, 2.9, { fill: WHITE, line: ROYAL, lw: 1.5 });
    T(s, "REALITY", { x: x + 0.18, y: 3.88, w: 1.5, h: 0.28, fontSize: 10.5, bold: true, color: MID, charSpacing: 2 });
    T(s, r, { x: x + 0.18, y: 4.2, w: w - 0.36, h: 1.85, fontSize: 13.5, bold: true, color: ROYAL });
    pill(s, tag, x + 0.18, 6.18, 0.95, 0.3, ROYAL, { fs: 9.5, fill: CREAM });
  });
  badges(s, ["Study", "NSCA"]);
}

// ================= 22. TAKEAWAYS =================
{
  const s = newSlide("Key Takeaways", "PART 6 · LOCK IT IN");
  const rules = ["ATP is the only energy muscle can spend", "Three systems recharge it at different speeds", "Fast systems have small fuel tanks", "All systems always contribute", "Intensity picks the leading system", "Recovery refills what the effort used", "Match rest and intervals to the goal"];
  for (let i = 0; i < rules.length; i++) {
    const col = i < 4 ? 0 : 1, row = i < 4 ? i : i - 4;
    const x = 0.6 + col * 6.15, y = 1.5 + row * 1.2;
    box(s, x, y, 5.95, 1.0, i === 6 ? { fill: ROYAL } : {});
    s.addImage({ data: await icon(fa, "FaCheckCircle", i === 6 ? CYAN : ROYAL), x: x + 0.22, y: y + 0.3, w: 0.4, h: 0.4 });
    T(s, rules[i], { x: x + 0.8, y, w: 4.2, h: 1.0, fontSize: 15, bold: true, valign: "middle", color: i === 6 ? WHITE : INK });
    pill(s, "Obj. " + (i + 1), x + 5.0, y + 0.33, 0.8, 0.34, i === 6 ? CYAN : MID, { fs: 9.5, fill: i === 6 ? ROYAL : WHITE });
  }
  box(s, 6.75, 5.1, 5.95, 1.0, { fill: CREAM });
  T(s, "Can you explain each one in your own words?", { x: 6.95, y: 5.1, w: 5.6, h: 1.0, fontSize: 14, bold: true, color: ROYAL, valign: "middle" });
  badges(s, ["NSCA"]);
}

// ================= 23. SCENARIOS =================
{
  const s = newSlide("Scenario Check", "PART 6 · LOCK IT IN");
  const cases = [
    ["A · Repeated sprints", "A footballer does 6-s sprints with 20 s rest. Power drops by sprint 4. Why, and what do you change?",
     "PCr only partly refilled in 20 s, so power falls. Max speed: longer rest or fewer reps. Repeated-sprint ability: keep short rest, build aerobic fitness."],
    ["B · Heavy squats, short rest", "A client rests 45 s between 3RM squat sets “to keep the heart rate up.” What happens, and what do you advise?",
     "PCr stays low: lighter load, slower bar, more glycolysis. Strength goal: start with ~3–5 min rest; do conditioning separately."],
    ["C · Fat-loss client", "A client wants only “fat-burning zone” cardio and believes HIIT burns fat for 24 h. How do you explain it, and what do you program?",
     "Fat zone = fuel share, not fat loss. EPOC is modest. Program consistent total work, resistance training and nutrition."],
    ["D · Cardio before squats", "A strength athlete wants 4 runs a week, right before squat sessions. What is the risk, and how do you schedule it?",
     "Same-session runs can blunt explosive strength. Separate (≥3 h or other days) and manage run volume; 3 h is not a guarantee."],
  ];
  cases.forEach(([h, q, a], i) => {
    const x = 0.6 + (i % 2) * 6.15, y = 1.45 + Math.floor(i / 2) * 2.7;
    box(s, x, y, 5.95, 2.55, {});
    T(s, h, { x: x + 0.22, y: y + 0.14, w: 5.5, h: 0.38, fontSize: 15, bold: true, color: ROYAL });
    T(s, q, { x: x + 0.22, y: y + 0.55, w: 5.5, h: 0.95, fontSize: 13.5 });
    box(s, x + 0.2, y + 1.55, 5.55, 0.85, { fill: WHITE, line: DIM, dash: "dash", r: 0.08 });
    T(s, "Answer · click to reveal", { x: x + 0.2, y: y + 1.55, w: 5.55, h: 0.85, align: "center", valign: "middle", fontSize: 11, italic: true, color: DIM });
    s.addText(rich(a, 12), { isTextBox: true, x: x + 0.2, y: y + 1.55, w: 5.55, h: 0.85, margin: [4, 8, 4, 8], fontSize: 12, color: INK, valign: "middle",
      fill: { color: CREAM }, line: { color: ROYAL, width: 1 }, objectName: "ANSWER_" + "ABCD"[i] });
  });
  badges(s, ["Study", "NSCA"]);
}

// ================= A1 =================
{
  const s = newSlide("PCr Recovery: Study by Study", null, "EBF_ADV"); aTag(s, "A1");
  supports(s, "Supports core slides 6 and 7");
  const X = 1.2, Y = 1.85, W = 6.6, H = 3.25;
  const g = (t) => 0.15 + 0.85 * (1 - 0.5 * Math.exp(-t / 0.055) - 0.5 * Math.exp(-t / 0.42));
  rect(s, X, Y, W * 0.2, H, { fill: ROYAL, ft: 90 }); rect(s, X + W * 0.2, Y, W * 0.8, H, { fill: CYAN, ft: 88 });
  T(s, "Fast phase", { x: X + 0.08, y: Y + 0.08, w: 1.3, h: 0.35, fontSize: 12, bold: true, color: ROYAL });
  T(s, "Slow phase", { x: X + W * 0.2 + 0.15, y: Y + 0.08, w: 2, h: 0.35, fontSize: 12, bold: true, color: OXT });
  band(s, X, Y, W, H, (t) => g(t) - 0.03 - 0.12 * t, (t) => g(t) + 0.03 + 0.06 * t, MID, 72);
  curve(s, X, Y, W, H, g, { color: ROYAL, lw: 3.5 });
  line(s, X, Y + H, X + W, Y + H, MUTED, 1.25); line(s, X, Y, X, Y + H, MUTED, 1.25);
  T(s, "PCr restored", { x: 0.3, y: Y + H / 2 - 0.2, w: 1.5, h: 0.4, rotate: 270, fontSize: 11.5, color: MUTED, align: "center" });
  T(s, "Recovery time  →", { x: X, y: Y + H + 0.06, w: W, h: 0.3, fontSize: 11.5, color: MUTED, align: "center" });
  pill(s, "ILLUSTRATIVE", X + W - 1.55, Y + H - 0.46, 1.45, 0.32, MUTED, { fs: 9.5, cs: 1 });
  box(s, 0.6, 5.6, 3.6, 0.98, {});
  T(s, "No blood flow → no PCr recovery", { x: 0.8, y: 5.6, w: 3.3, h: 0.98, fontSize: 12.5, bold: true, color: ROYAL, valign: "middle" });
  box(s, 4.35, 5.6, 3.5, 0.98, { fill: CREAM, line: ROYAL });
  T(s, "Values are protocol-specific, not universal constants", { x: 4.5, y: 5.6, w: 3.25, h: 0.98, fontSize: 12, bold: true, color: ROYAL, valign: "middle" });
  const cards = [["Harris 1976", "Quadriceps · exhaustive dynamic or sustained isometric", "t½ fast ~21–22 s · slow >170 s"], ["Bogdanis 1996", "30-s all-out cycle sprint", "~79% restored at ~4 min · r = 0.84 with power"], ["Trump 1996", "Repeated 30-s bouts · one leg occluded during rest", "No PCr recovery → −15% work"]];
  cards.forEach(([h, p, r], i) => {
    const y = 1.5 + i * 1.3;
    box(s, 8.2, y, 4.5, 1.18, {});
    T(s, h, { x: 8.4, y: y + 0.08, w: 4.1, h: 0.34, fontSize: 13.5, bold: true, color: ROYAL });
    T(s, p, { x: 8.4, y: y + 0.42, w: 4.1, h: 0.36, fontSize: 10.5, color: MUTED });
    T(s, r, { x: 8.4, y: y + 0.8, w: 4.1, h: 0.32, fontSize: 11.5, bold: true });
  });
  T(s, "PCr ≈ 3–3.5× ATP in human biopsies (textbooks often cite 4–6×) · NSCA approx.: ~50% ≈ 30 s · most by 3–5 min · full may take ~8 min", { x: 8.2, y: 5.45, w: 4.5, h: 1.15, fontSize: 10.5, color: INK });
  badges(s, ["Study", "NSCA", "Corrected"]);
}

// ================= A2 =================
{
  const s = newSlide("Inside Glycolysis: Regulation and Pyruvate", null, "EBF_ADV"); aTag(s, "A2");
  supports(s, "Supports core slides 6 and 8");
  const fy = 2.65;
  box(s, 0.6, fy - 0.35, 4.6, 0.7, { fill: WHITE, line: GREY, lw: 1.5 });
  for (let k = 0; k < 10; k++) oval(s, 0.78 + k * 0.44, fy - 0.12, 0.24, 0.24, { fill: k === 2 ? ROYAL : GL });
  T(s, "10 enzymatic steps · sarcoplasm", { x: 1.9, y: fy - 0.72, w: 3.3, h: 0.3, fontSize: 11, color: MUTED, align: "right" });
  line(s, 1.78, fy - 0.12, 1.78, fy - 0.95, ROYAL, 1.25);
  pill(s, "PFK", 1.4, 1.85, 0.75, 0.32, ROYAL, { fs: 10.5, fill: ROYAL, tc: WHITE });
  arrow(s, 5.2, fy, 5.65, fy, GL, 2.5);
  oval(s, 5.7, fy - 0.55, 1.1, 1.1, { fill: GL }); T(s, "Pyruvate", { x: 5.7, y: fy - 0.55, w: 1.1, h: 1.1, align: "center", valign: "middle", fontSize: 12, bold: true, color: WHITE });
  arrow(s, 6.8, fy - 0.25, 7.4, 1.95, GL, 3); arrow(s, 6.8, fy + 0.25, 7.4, 3.35, OX, 3);
  box(s, 7.45, 1.5, 5.25, 0.95, { fill: GL, ft: 85, line: GL });
  T(s, "→ Lactate (lactate dehydrogenase)", { x: 7.6, y: 1.53, w: 5.0, h: 0.4, fontSize: 13.5, bold: true, color: GLT });
  T(s, "Regenerates NAD⁺ so glycolysis continues · \"fast\"", { x: 7.6, y: 1.93, w: 5.0, h: 0.4, fontSize: 11.5 });
  box(s, 7.45, 2.9, 5.25, 0.95, { fill: OX, ft: 80, line: OX });
  T(s, "→ Acetyl-CoA (mitochondria)", { x: 7.6, y: 2.93, w: 5.0, h: 0.4, fontSize: 13.5, bold: true, color: OXT });
  T(s, "Oxidative route · \"slow\"", { x: 7.6, y: 3.33, w: 5.0, h: 0.4, fontSize: 11.5 });
  T(s, "Route depends on glycolytic rate vs mitochondrial capacity, not just oxygen", { x: 0.6, y: 3.45, w: 6.6, h: 0.4, fontSize: 12, bold: true, color: ROYAL });
  const panels = [["ATP accounting", "Glucose: invest 2, earn 4 → net 2\nGlycogen: skips the first investment → net 3"],
                  ["Regulation", "PFK: slowed by ATP, sped up by AMP\nAdenylate kinase: 2 ADP → ATP + AMP"],
                  ["Mass action", "Rising ADP pushes creatine kinase toward ATP; in recovery it reverses and PCr is rebuilt"]];
  panels.forEach(([h, t], i) => {
    const x = 0.6 + i * 4.1;
    box(s, x, 4.15, 3.95, 2.45, i === 0 ? { fill: CREAM } : {});
    T(s, h, { x: x + 0.2, y: 4.27, w: 3.55, h: 0.36, fontSize: 14, bold: true, color: ROYAL });
    T(s, t, { x: x + 0.2, y: 4.7, w: 3.55, h: 1.8, fontSize: 12.5 });
  });
  badges(s, ["NSCA", "Corrected"]);
}

// ================= A3 =================
{
  const s = newSlide("Lactate and Hydrogen Ions: The Debate", null, "EBF_ADV"); aTag(s, "A3");
  supports(s, "Supports core slide 9");
  pill(s, "DEBATED · NOT RESOLVED", 0.6, 1.8, 2.6, 0.36, ROYAL, { fs: 10, cs: 1, fill: ROYAL, tc: WHITE });
  const models = [["Model A · Robergs 2004", ["H⁺ comes mainly from ATP breakdown outside the mitochondria", "In this model, pyruvate → lactate consumes 1 H⁺ per pyruvate", "\"Lactate production retards, not causes, acidosis\""]],
                  ["Model B · Lindinger 2005", ["Muscle pH analyzed with a physicochemical approach", "pH set by strong ions, CO₂ and weak acids", "Not by counting protons in single reactions"]]];
  models.forEach(([h, pts], i) => {
    const x = 0.6 + i * 6.15;
    box(s, x, 2.35, 5.95, 2.75, {});
    T(s, h, { x: x + 0.22, y: 2.48, w: 5.5, h: 0.4, fontSize: 15, bold: true, color: ROYAL });
    pts.forEach((p, k) => { const yy = 3.0 + k * 0.66; oval(s, x + 0.25, yy + 0.12, 0.11, 0.11, { fill: ROYAL }); T(s, p, { x: x + 0.5, y: yy, w: 5.25, h: 0.62, fontSize: 13 }); });
  });
  box(s, 0.6, 5.3, 12.1, 1.35, { fill: CREAM });
  T(s, "BOTH MODELS AGREE", { x: 0.85, y: 5.38, w: 5, h: 0.28, fontSize: 10.5, bold: true, color: MID, charSpacing: 3 });
  T(s, "Lactate is a usable fuel · It rises alongside metabolic acidosis · It does not cause DOMS · At muscle pH it exists as lactate, not lactic acid", { x: 0.85, y: 5.7, w: 11.6, h: 0.85, fontSize: 13, bold: true, color: ROYAL });
  badges(s, ["Study", "Corrected"]);
}

// ================= A4 =================
{
  const s = newSlide("Lactate Thresholds: LT1, MLSS and OBLA", null, "EBF_ADV"); aTag(s, "A4");
  supports(s, "Supports core slide 9");
  const X = 1.3, Y = 1.8, W = 6.7, H = 4.2, YMAX = 8;
  const A = (t) => 0.8 + 0.15 * Math.exp(6 * (t - 0.1)), B = (t) => 0.8 + 0.15 * Math.exp(6 * (t - 0.3));
  for (const v of [0, 2, 4, 6, 8]) { const y = Y + H - (v / YMAX) * H; if (v > 0) line(s, X, y, X + W, y, GREY, 0.75); T(s, String(v), { x: X - 0.4, y: y - 0.15, w: 0.3, h: 0.3, fontSize: 11, color: MUTED, align: "right" }); }
  line(s, X, Y + H, X + W, Y + H, MUTED, 1.25); line(s, X, Y, X, Y + H, MUTED, 1.25);
  T(s, "Blood lactate (mmol/L)", { x: -0.35, y: Y + H / 2 - 0.2, w: 2.5, h: 0.4, rotate: 270, fontSize: 11.5, color: MUTED, align: "center" });
  T(s, "Exercise intensity  →", { x: X, y: Y + H + 0.06, w: W, h: 0.3, fontSize: 11.5, color: MUTED, align: "center" });
  const tA = Math.log((YMAX - 0.8) / 0.15) / 6 + 0.1, tB = Math.log((YMAX - 0.8) / 0.15) / 6 + 0.3;
  curve(s, X, Y, W, H, (t) => A(t) / YMAX, { color: ROYAL, lw: 3, t1: Math.min(1, tA) });
  curve(s, X, Y, W, H, (t) => B(t) / YMAX, { color: OX, lc: OXT, lw: 3, t1: Math.min(1, tB) });
  const yO = Y + H - (4 / YMAX) * H;
  line(s, X, yO, X + W, yO, INK, 1.75, { dash: "dash" });
  T(s, "OBLA · fixed 4 mmol/L", { x: X + 0.1, y: yO - 0.36, w: 2.5, h: 0.32, fontSize: 11, bold: true, color: INK });
  const cross = (f) => { let t = 0; while (f(t) < 4) t += 0.001; return t; };
  for (const f of [A, B]) { const t = cross(f); oval(s, X + t * W - 0.11, yO - 0.11, 0.22, 0.22, { line: INK, lw: 2 }); }
  for (const [f, t, c] of [[A, 0.3, ROYAL], [B, 0.56, OXT]]) { const y = Y + H - (f(t) / YMAX) * H; oval(s, X + t * W - 0.1, y - 0.1, 0.2, 0.2, { fill: c, line: WHITE, lw: 1 }); }
  T(s, "LT1", { x: X + 0.3 * W - 0.25, y: Y + H - (A(0.3) / YMAX) * H - 0.45, w: 0.5, h: 0.3, fontSize: 11, bold: true, color: ROYAL, align: "center" });
  T(s, "LT1", { x: X + 0.56 * W - 0.25, y: Y + H - (B(0.56) / YMAX) * H - 0.45, w: 0.5, h: 0.3, fontSize: 11, bold: true, color: OXT, align: "center" });
  for (const [f, t, c, lab] of [[A, 0.5, ROYAL, "MLSS A"], [B, 0.84, OXT, "MLSS B"]]) {
    const y = Y + H - (f(t) / YMAX) * H;
    line(s, X + t * W, y, X + t * W, Y + H, c, 1.25, { dash: "sysDot" });
    s.addShape(pres.shapes.DIAMOND, { x: X + t * W - 0.11, y: y - 0.11, w: 0.22, h: 0.22, fill: { color: c }, line: { color: WHITE, width: 1 } });
    T(s, lab, { x: X + t * W - 0.5, y: Y + H - 0.36, w: 1.0, h: 0.3, fontSize: 10.5, bold: true, color: c, align: "center", fill: { color: WHITE } });
  }
  const defs = [["LT1", "First rise above baseline", "individual", ROYAL], ["MLSS", "Highest steady intensity with stable lactate", "individual · from constant-intensity tests", OXT], ["OBLA", "Fixed 4 mmol/L reference", "same line for everyone", INK]];
  defs.forEach(([k, d, sub, c], i) => {
    const y = 1.5 + i * 1.15;
    box(s, 8.65, y, 4.05, 1.02, {});
    T(s, k, { x: 8.85, y: y + 0.1, w: 1.1, h: 0.4, fontSize: 16, bold: true, color: c });
    T(s, d, { x: 9.9, y: y + 0.08, w: 2.7, h: 0.55, fontSize: 12, bold: true });
    T(s, sub, { x: 9.9, y: y + 0.62, w: 2.7, h: 0.35, fontSize: 10, color: MUTED });
  });
  box(s, 8.65, 4.98, 4.05, 1.65, { fill: CREAM });
  T(s, "Typical LT1: ~50–60% VO₂max untrained, ~70–80% trained, with large individual variation. 25 threshold concepts exist (Faude 2009).", { x: 8.85, y: 5.0, w: 3.7, h: 1.6, fontSize: 11.5, valign: "middle" });
  rect(s, 1.4, 6.68, 0.3, 0.07, { fill: ROYAL }); T(s, "Client A (untrained)", { x: 1.8, y: 6.56, w: 2.2, h: 0.3, fontSize: 10.5, color: MUTED });
  rect(s, 4.1, 6.68, 0.3, 0.07, { fill: OXT }); T(s, "Client B (trained)", { x: 4.5, y: 6.56, w: 2.2, h: 0.3, fontSize: 10.5, color: MUTED });
  badges(s, ["NSCA", "Study"]);
}

// ================= A5 =================
{
  const s = newSlide("Mitochondrial Metabolism and ATP Yield", null, "EBF_ADV"); aTag(s, "A5");
  supports(s, "Supports core slides 4, 5, 10 and 11");
  const ins = [["Carbohydrate", "via pyruvate", GL, GLT], ["Fat", "via β-oxidation", OX, OXT], ["Protein", "via amino acids", MUTED, MUTED]];
  ins.forEach(([n, d, c, ct], i) => {
    const y = 2.05 + i * 1.1;
    box(s, 0.5, y, 1.75, 0.82, { fill: c, ft: 85, line: c });
    T(s, n, { x: 0.6, y: y + 0.05, w: 1.6, h: 0.38, fontSize: 13, bold: true, color: ct });
    T(s, d, { x: 0.6, y: y + 0.42, w: 1.6, h: 0.35, fontSize: 10.5, color: INK });
  });
  oval(s, 2.45, 1.7, 6.15, 5.0, { fill: CYAN, ft: 88, line: OXT, lw: 3 });
  const WX = 3.05, WY = 4.8, WW = 4.95, WH = 0.55;
  s.addShape(pres.shapes.CUSTOM_GEOMETRY, { x: WX, y: WY, w: WW, h: WH, points: Array.from({ length: 81 }, (_, i) => ({ x: (i / 80) * WW, y: WH / 2 + (WH / 2) * Math.sin(i / 80 * Math.PI * 8) })), fill: { type: "none" }, line: { color: OXT, width: 3 } });
  T(s, "Electron transport chain · inner membrane", { x: WX, y: WY + 0.6, w: WW, h: 0.3, fontSize: 10.5, color: OXT, align: "center", bold: true });
  ins.forEach((_, i) => arrow(s, 2.25, 2.46 + i * 1.1, 3.35, 3.65, MUTED, 1.75));
  box(s, 3.4, 3.3, 1.6, 0.72, { fill: ROYAL, r: 0.36 });
  T(s, "Acetyl-CoA", { x: 3.4, y: 3.3, w: 1.6, h: 0.72, align: "center", valign: "middle", fontSize: 13, bold: true, color: WHITE });
  arrow(s, 5.0, 3.66, 5.4, 3.66, ROYAL, 2.5);
  s.addShape(pres.shapes.CIRCULAR_ARROW, { x: 5.4, y: 2.7, w: 1.9, h: 1.9, fill: { color: MID, transparency: 15 }, line: { type: "none" }, adjustments: [0.1, 1.2, 20, 270, 0.15] });
  T(s, "Krebs\ncycle", { x: 5.55, y: 3.1, w: 1.6, h: 1.1, align: "center", valign: "middle", fontSize: 13, bold: true, color: ROYAL });
  arrow(s, 6.35, 2.65, 6.35, 2.1, MUTED, 1.5); T(s, "CO₂", { x: 6.5, y: 2.0, w: 0.7, h: 0.3, fontSize: 11.5, color: MUTED });
  arrow(s, 6.35, 4.55, 6.05, 4.88, INK, 2); T(s, "NADH · FADH₂", { x: 4.35, y: 4.35, w: 1.6, h: 0.32, fontSize: 11.5, bold: true, align: "right" });
  pill(s, "O₂ = final electron acceptor", 4.1, 5.85, 2.9, 0.38, ROYAL, { fs: 10.5, fill: ROYAL, tc: WHITE });
  oval(s, 7.4, 4.0, 0.9, 0.9, { fill: CREAM, line: ROYAL, lw: 2 });
  T(s, "ATP", { x: 7.4, y: 4.0, w: 0.9, h: 0.9, align: "center", valign: "middle", fontSize: 14, bold: true, color: ROYAL });
  arrow(s, 7.75, 5.1, 7.85, 4.95, ROYAL, 2);
  T(s, "+ H₂O", { x: 7.35, y: 3.6, w: 1.0, h: 0.3, fontSize: 11.5, color: MUTED, align: "center" });
  box(s, 9.0, 1.5, 3.7, 5.15, {});
  T(s, "ATP per molecule (NSCA)", { x: 9.2, y: 1.6, w: 3.3, h: 0.32, fontSize: 12, bold: true, color: MUTED });
  [["~32", "Glucose", GLT], ["~33", "Glycogen", GLT], [">100", "Palmitate", OXT], [">300", "Triglyceride", OXT]].forEach(([v, n, c], i) => {
    const x = 9.2 + (i % 2) * 1.7, y = 1.98 + Math.floor(i / 2) * 0.92;
    box(s, x, y, 1.6, 0.82, { fill: WHITE });
    T(s, v, { x: x + 0.1, y: y + 0.02, w: 1.4, h: 0.46, fontSize: 18, bold: true, color: c });
    T(s, n, { x: x + 0.1, y: y + 0.48, w: 1.4, h: 0.28, fontSize: 10, color: MUTED });
  });
  T(s, "129 ATP per palmitate is an outdated estimate", { x: 9.2, y: 3.85, w: 3.35, h: 0.3, fontSize: 9.5, italic: true, color: MUTED });
  T(s, [{ text: "Substrate-level phosphorylation", options: { bold: true, color: ROYAL, breakLine: true } }, { text: "phosphagen + glycolysis · no O₂", options: { breakLine: true } },
        { text: "Oxidative phosphorylation", options: { bold: true, color: ROYAL, breakLine: true } }, { text: "mitochondria · O₂ needed", options: { breakLine: true } },
        { text: "ATP store ≈ 80–100 g (estimate)", options: { bold: true, color: ROYAL } }], { x: 9.2, y: 4.25, w: 3.35, h: 2.3, fontSize: 11.5 });
  badges(s, ["NSCA", "Study", "Corrected"]);
}

// ================= A6 =================
{
  const s = newSlide("Concurrent Training: Evidence and Mechanisms", null, "EBF_ADV"); aTag(s, "A6");
  supports(s, "Supports core slide 20");
  const hdr = ["Outcome", "Wilson 2012 (ES: concurrent vs strength only)", "Schumann 2022 (SMD)", "Lundberg 2022 (fiber level)"];
  const cx = [0.6, 2.75, 6.15, 8.75], cw = [2.05, 3.3, 2.5, 3.95];
  hdr.forEach((h, i) => { box(s, cx[i], 1.8, cw[i], 0.55, { fill: ROYAL, r: 0.06 }); T(s, h, { x: cx[i] + 0.12, y: 1.8, w: cw[i] - 0.2, h: 0.55, fontSize: 11, bold: true, color: WHITE, valign: "middle" }); });
  const rows = [["Max strength", "1.44 vs 1.76", "−0.06 (not significant)", "—"],
                ["Hypertrophy", "0.85 vs 1.23", "−0.01 whole muscle", "−0.23; running worse for Type I fibers"],
                ["Explosive strength", "0.55 vs 0.91", "−0.28; worse same-session; n.s. with ≥3 h apart", "—"]];
  rows.forEach((r, j) => {
    const y = 2.45 + j * 0.82;
    r.forEach((c, i) => { box(s, cx[i], y, cw[i], 0.72, j === 2 ? { fill: CREAM, r: 0.06 } : { r: 0.06 }); T(s, c, { x: cx[i] + 0.12, y, w: cw[i] - 0.2, h: 0.72, fontSize: i === 0 ? 12.5 : 11.5, bold: i === 0, color: i === 0 ? ROYAL : INK, valign: "middle" }); });
  });
  T(s, "Running vs cycling: mixed (Wilson: running worse; Schumann: no difference; Lundberg: running worse for Type I fibers)", { x: 0.6, y: 4.95, w: 12.1, h: 0.35, fontSize: 11.5, color: MUTED });
  box(s, 0.6, 5.4, 6.6, 1.25, {});
  T(s, "PROPOSED MECHANISMS", { x: 0.8, y: 5.48, w: 5, h: 0.28, fontSize: 10.5, bold: true, color: MID, charSpacing: 3 });
  T(s, "Fatigue · glycogen · total volume · signaling (AMPK may inhibit mTOR; not shown acutely in humans, Fyfe 2014)", { x: 0.8, y: 5.78, w: 6.25, h: 0.82, fontSize: 11.5 });
  box(s, 7.4, 5.4, 5.3, 1.25, { fill: CREAM });
  T(s, "LIMITATIONS", { x: 7.6, y: 5.48, w: 4, h: 0.28, fontSize: 10.5, bold: true, color: MID, charSpacing: 3 });
  T(s, "Mostly untrained or recreational participants · short studies · moderate endurance volumes · varied protocols", { x: 7.6, y: 5.78, w: 4.95, h: 0.82, fontSize: 11.5 });
  badges(s, ["Study", "Corrected"]);
}

// ================= REFERENCES =================
{
  const s = newSlide("References", "SOURCES", "EBF_CLOSING");
  const refs = [
    ["Haff GG, Triplett NT (eds). NSCA's Essentials of Strength Training and Conditioning. Human Kinetics. Ch. 3 Bioenergetics of Exercise and Training.", "Edition, year & pages: [PENDING VERIFICATION]", true],
    ["Gastin PB. Sports Med 2001;31:725–41.", "PMID 11547894 · doi:10.2165/00007256-200131100-00003"],
    ["Söderlund K, Hultman E. Am J Physiol 1991;261:E737–41.", "PMID 1767834 · doi:10.1152/ajpendo.1991.261.6.E737"],
    ["Sahlin K et al. Am J Physiol 1997;273:C172–8.", "PMID 9252454 · doi:10.1152/ajpcell.1997.273.1.C172"],
    ["Karatzaferi C et al. Exp Physiol 2001;86:411–5.", "PMID 11471535 · doi:10.1113/eph8602223"],
    ["Harris RC et al. Pflügers Arch 1976;367:137–42.", "PMID 1034909 · doi:10.1007/BF00585149"],
    ["Bogdanis GC et al. J Appl Physiol 1996;80:876–84.", "PMID 8964751 · doi:10.1152/jappl.1996.80.3.876"],
    ["Trump ME et al. J Appl Physiol 1996;80:1574–80.", "PMID 8727542 · doi:10.1152/jappl.1996.80.5.1574"],
    ["Robergs RA et al. Am J Physiol Regul Integr Comp Physiol 2004;287:R502–16.", "PMID 15308499 · doi:10.1152/ajpregu.00114.2004"],
    ["Lindinger MI et al. Am J Physiol Regul Integr Comp Physiol 2005;289:R891–4.", "PMID 16105823 · doi:10.1152/ajpregu.00225.2005"],
    ["Faude O et al. Sports Med 2009;39:469–90.", "PMID 19453206 · doi:10.2165/00007256-200939060-00003"],
    ["Beneke R. Eur J Appl Physiol 2003;88:361–9.", "PMID 12527964 · doi:10.1007/s00421-002-0713-2"],
    ["Menzies P et al. J Sports Sci 2010;28:975–82.", "PMID 20544484 · doi:10.1080/02640414.2010.481721"],
    ["LaForgia J et al. J Sports Sci 2006;24:1247–64.", "PMID 17101527 · doi:10.1080/02640410600552064"],
    ["Burke LM et al. J Appl Physiol 2017;122:1055–67.", "PMID 27789774 · doi:10.1152/japplphysiol.00860.2016"],
    ["Ivy JL et al. J Appl Physiol 1988;64:1480–5.", "PMID 3132449 · doi:10.1152/jappl.1988.64.4.1480"],
    ["Buchheit M, Laursen PB. Sports Med 2013;43:313–38 (Part I).", "PMID 23539308 · doi:10.1007/s40279-013-0029-x"],
    ["Buchheit M, Laursen PB. Sports Med 2013;43:927–54 (Part II).", "PMID 23832851 · doi:10.1007/s40279-013-0066-5"],
    ["Wilson JM et al. J Strength Cond Res 2012;26:2293–307.", "PMID 22002517 · doi:10.1519/JSC.0b013e31823a3e2d"],
    ["Fyfe JJ et al. Sports Med 2014;44:743–62.", "PMID 24728927 · doi:10.1007/s40279-014-0162-1"],
    ["Schumann M et al. Sports Med 2022;52:601–12.", "PMID 34757594 · doi:10.1007/s40279-021-01587-7"],
    ["Lundberg TR et al. Sports Med 2022;52:2391–403.", "PMID 35476184 · doi:10.1007/s40279-022-01688-x"],
    ["Schoenfeld BJ et al. J Strength Cond Res 2016;30:1805–12.", "PMID 26605807 · doi:10.1519/JSC.0000000000001272"],
    ["Singer A et al. Front Sports Act Living 2024;6:1429789.", "PMID 39205815 · doi:10.3389/fspor.2024.1429789"],
  ];
  const col = (list, x, w) => {
    const runs = [];
    list.forEach(([a, b, pend], i) => { runs.push({ text: a, options: { color: INK, breakLine: true } }); runs.push({ text: b, options: { color: pend ? ROYAL : MUTED, bold: !!pend, breakLine: i < list.length - 1, paraSpaceAfter: 3 } }); });
    T(s, runs, { x, y: 1.4, w, h: 5.5, fontSize: 9.5, valign: "top" });
  };
  col(refs.slice(0, 12), 0.6, 4.85); col(refs.slice(12), 5.6, 4.85);
  rect(s, 10.7, 0, 2.633, 7.5, { fill: ROYAL });
  const lw = 2.0; s.addImage({ path: LOGO_WHITE, x: 10.7 + (2.633 - lw) / 2, y: 2.6, w: lw, h: lw / LOGO_WHITE_R, altText: "EBF logo" });
  T(s, "Evidence Based Fitness", { x: 10.85, y: 3.5, w: 2.33, h: 0.35, fontSize: 12, bold: true, color: WHITE, align: "center" });
  T(s, "Bioenergetics of Exercise", { x: 10.85, y: 3.85, w: 2.33, h: 0.3, fontSize: 10.5, color: GREY, align: "center" });
  T(s, "Photos: Unsplash (Unsplash License)", { x: 10.85, y: 6.95, w: 2.33, h: 0.3, fontSize: 9, color: GREY, align: "center" });
  badges(s, ["Corrected"], 9.45);
}

await pres.writeFile({ fileName: OUT });
const { applyTheme } = require("/root/.claude/skills/synced/9010a39a-a13c-4070-81d5-0bc8d9f18ded_eba2c15d-2607-485d-8f23-37e3293375fd/pptx/scripts/apply_theme.js");
await applyTheme(OUT, THEME);
console.log("wrote", OUT, "slides", slideNo);
})().catch((e) => { console.error(e); process.exit(1); });
