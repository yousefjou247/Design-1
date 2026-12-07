// EBF-branded build of the Bioenergetics of Exercise deck (20 slides).
// Content, numbers and speaker notes are identical to the approved version; only the visual system changes.
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const gi = require("react-icons/gi");
const md = require("react-icons/md");
const NOTES = require("./notes.js");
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
    const { breakLine, paraSpaceAfter, ...rest } = r.options || {};
    const sub = richRuns(r.text, rest, base);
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

(async () => {
// ================= 1. COVER =================
{
  const s = newSlide(null, null, "EBF_COVER");
  rect(s, 0, 0, 7.0, 7.5, { fill: ROYAL });
  const lw = 2.7; s.addImage({ path: LOGO_WHITE, x: 0.75, y: 0.7, w: lw, h: lw / LOGO_WHITE_R, altText: "EBF logo" });
  T(s, "COURSE FOR PERSONAL TRAINERS", { x: 0.8, y: 2.35, w: 6, h: 0.3, fontSize: 12, bold: true, color: CYAN, charSpacing: 3 });
  T(s, "Bioenergetics\nof Exercise", { x: 0.8, y: 2.75, w: 6.0, h: 2.0, fontSize: 48, bold: true, color: WHITE });
  T(s, "From ATP to Program Design", { x: 0.8, y: 4.85, w: 6.0, h: 0.5, fontSize: 22, color: CREAM, bold: true });
  T(s, "Energy systems · Recovery · Coaching decisions", { x: 0.8, y: 5.4, w: 6.0, h: 0.4, fontSize: 14, color: GREY });
  T(s, "Primary framework: NSCA's Essentials of Strength Training and Conditioning, Ch. 3", { x: 0.8, y: 6.75, w: 6.0, h: 0.3, fontSize: 10, color: GREY });
  // right: systems illustration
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
  const legend = [["Phosphagen", PH], ["Glycolytic", GL], ["Oxidative", OX]];
  legend.forEach(([t, c], i) => { oval(s, 7.7 + i * 1.85, 6.1, 0.22, 0.22, { fill: c }); T(s, t, { x: 8.0 + i * 1.85, y: 6.02, w: 1.5, h: 0.38, fontSize: 13, color: INK, valign: "middle" }); });
  box(s, 7.0, 7.22, 6.333, 0.28, { fill: ROYAL, r: 0, name: "GRADBAR_COVER" });
  T(s, "Evidence Based Fitness", { x: 7.7, y: 6.55, w: 5, h: 0.3, fontSize: 11, color: MUTED, italic: true });
}

// ================= 2. JOURNEY + SUPPLY/DEMAND =================
{
  const s = newSlide("Learning Journey + Supply vs Demand", "INTRODUCTION");
  box(s, 0.6, 1.45, 3.3, 5.3, { fill: CREAM });
  T(s, "YOUR JOURNEY", { x: 0.9, y: 1.65, w: 2.8, h: 0.3, fontSize: 11, bold: true, color: ROYAL, charSpacing: 2 });
  const stops = ["The currency: ATP", "Three engines", "Working together", "Recovery", "On the gym floor", "Lock it in"];
  line(s, 1.13, 2.35, 1.13, 6.15, GREY, 2);
  stops.forEach((t, i) => {
    const y = 2.15 + i * 0.77;
    oval(s, 0.92, y, 0.42, 0.42, { fill: i === 0 ? ROYAL : WHITE, line: ROYAL, lw: 1.5 });
    T(s, String(i + 1), { x: 0.92, y, w: 0.42, h: 0.42, align: "center", valign: "middle", fontSize: 13, bold: true, color: i === 0 ? WHITE : ROYAL });
    T(s, t, { x: 1.5, y: y - 0.02, w: 2.3, h: 0.46, fontSize: 14, valign: "middle" });
  });
  T(s, "Fatigue = supply can't keep up with demand", { x: 4.4, y: 1.45, w: 8.3, h: 0.55, fontSize: 21, bold: true, color: ROYAL });
  const tx = 8.5, ty = 2.55, tw = 2.4, th = 3.1;
  box(s, tx, ty + th * 0.42, tw, th * 0.58, { fill: CREAM, r: 0.08 });
  box(s, tx, ty, tw, th, { fill: WHITE, ft: 100, line: ROYAL, lw: 2.5, r: 0.12 });
  T(s, "ATP pool", { x: tx, y: ty + 0.2, w: tw, h: 0.4, align: "center", bold: true, fontSize: 17, color: ROYAL });
  T(s, "small store", { x: tx, y: ty + 0.6, w: tw, h: 0.3, align: "center", fontSize: 12, color: MUTED });
  const pipes = [["Phosphagen", "fastest · tiny store", PH, PHT], ["Glycolytic", "fast · limited store", GL, GLT], ["Oxidative", "slower · huge store", OX, OXT]];
  pipes.forEach(([n, d, c, ct], i) => {
    const y = 3.0 + i * 0.95;
    arrow(s, 4.6, y + 0.4, tx - 0.05, y + 0.4, c, 7);
    T(s, n, { x: 4.6, y: y - 0.05, w: 2.0, h: 0.38, fontSize: 15, bold: true, color: ct });
    T(s, d, { x: 6.45, y: y - 0.03, w: 1.95, h: 0.36, fontSize: 12, color: MUTED });
  });
  line(s, tx + tw - 0.35, ty + th, tx + tw - 0.35, ty + th + 0.35, INK, 7);
  arrow(s, tx + tw - 0.35, ty + th + 0.35, tx + tw + 0.75, ty + th + 0.35, INK, 7);
  T(s, "Demand\nmuscle contraction", { x: 11.2, y: 2.9, w: 1.6, h: 0.8, fontSize: 13, color: INK, bold: true });
  arrow(s, 11.7, 3.75, 11.7, 5.75, MUTED, 1.25, { dash: "dash" });
  box(s, 4.6, 6.0, 3.9, 0.6, { fill: ROYAL, r: 0.3 });
  T(s, "Demand > Supply  →  Fatigue", { x: 4.6, y: 6.0, w: 3.9, h: 0.6, align: "center", valign: "middle", bold: true, fontSize: 16, color: WHITE });
  badges(s, ["NSCA"]);
}

// ================= 3. ATP =================
{
  const s = newSlide("ATP: The Only Spendable Energy", "PART 1 · THE CURRENCY");
  const my = 2.55;
  s.addShape(pres.shapes.HEXAGON, { x: 0.8, y: my - 0.6, w: 1.4, h: 1.2, fill: { color: ROYAL }, line: { color: ROYAL, width: 1 } });
  T(s, "Adenine", { x: 0.8, y: my - 0.6, w: 1.4, h: 1.2, align: "center", valign: "middle", bold: true, fontSize: 13, color: WHITE });
  line(s, 2.2, my, 2.5, my, ROYAL, 2.5);
  s.addShape(pres.shapes.PENTAGON, { x: 2.5, y: my - 0.58, w: 1.25, h: 1.16, fill: { color: MID }, line: { color: MID, width: 1 } });
  T(s, "Ribose", { x: 2.5, y: my - 0.5, w: 1.25, h: 1.1, align: "center", valign: "middle", bold: true, fontSize: 13, color: WHITE });
  for (let k = 0; k < 3; k++) {
    const x = 4.05 + k * 1.15; line(s, x - 0.3, my, x, my, ROYAL, k === 2 ? 3.5 : 2.5, k === 2 ? { dash: "sysDash" } : {});
    phos(s, x, my - 0.42, 0.84, 20);
  }
  oval(s, 5.95, my - 0.38, 0.55, 0.76, { line: MID, lw: 2, dash: "dash" });
  T(s, "Terminal phosphate bond", { x: 5.0, y: my + 0.55, w: 2.5, h: 0.35, align: "center", fontSize: 12, bold: true, color: GLT });
  T(s, "ATP = adenine + ribose + 3 phosphates", { x: 0.8, y: 1.45, w: 6.5, h: 0.35, fontSize: 13, color: MUTED });
  box(s, 0.8, 3.75, 6.9, 1.35, { fill: GREY });
  T(s, [{ text: "ATP + H₂O  ", options: { color: ROYAL } }, { text: "→", options: { color: INK } }, { text: "  ADP + Pi + H⁺ + Energy", options: { color: INK } }],
    { x: 0.8, y: 3.85, w: 6.9, h: 0.7, align: "center", valign: "middle", fontSize: 23, bold: true });
  T(s, "Hydrolysis, catalyzed by ATPase enzymes", { x: 0.8, y: 4.55, w: 6.9, h: 0.4, align: "center", fontSize: 13, color: MUTED });
  arrow(s, 7.75, 4.42, 8.25, 4.42, MUTED, 1.5);
  const fns = [["Myosin ATPase", "Cross-bridge cycling → contraction", "FaBolt"], ["Ca²⁺ ATPase", "Pumps calcium back → relaxation", "FaUndoAlt"], ["Na⁺/K⁺ ATPase", "Restores membrane potential → excitability", "FaWaveSquare"]];
  for (let i = 0; i < 3; i++) {
    const [n, d, ic] = fns[i]; const y = 1.5 + i * 1.3;
    box(s, 8.35, y, 4.35, 1.12, {});
    await iconDot(s, fa, ic, 8.55, y + 0.26, 0.6, ROYAL, { solid: true });
    T(s, n, { x: 9.35, y: y + 0.14, w: 3.2, h: 0.38, fontSize: 15, bold: true, color: ROYAL });
    T(s, d, { x: 9.35, y: y + 0.52, w: 3.25, h: 0.5, fontSize: 12.5, color: INK });
  }
  box(s, 0.8, 5.55, 5.85, 0.9, { fill: CREAM });
  T(s, [{ text: "Small store  ", options: { bold: true, color: ROYAL } }, { text: "enough for only seconds of maximal work" }], { x: 1.0, y: 5.55, w: 5.5, h: 0.9, valign: "middle", fontSize: 13.5 });
  box(s, 6.85, 5.55, 5.85, 0.9, { fill: CREAM });
  T(s, [{ text: "Protected  ", options: { bold: true, color: ROYAL } }, { text: "typically stays at ≥ ~40–50% of resting level, even at exhaustion" }], { x: 7.05, y: 5.55, w: 5.5, h: 0.9, valign: "middle", fontSize: 13.5 });
  badges(s, ["NSCA", "Study"]);
}

// ================= 4. THREE WAYS =================
{
  const s = newSlide("Three Ways to Rebuild ATP", "PART 1 · THE CURRENCY");
  const hx = 6.15, hy = 3.3, hd = 1.75;
  oval(s, hx - 0.25, hy - 0.25, hd + 0.5, hd + 0.5, { fill: GREY, ft: 30 });
  oval(s, hx, hy, hd, hd, { fill: CREAM, line: ROYAL, lw: 2.5 });
  T(s, "ATP", { x: hx, y: hy, w: hd, h: hd, align: "center", valign: "middle", bold: true, fontSize: 30, color: ROYAL });
  pill(s, "ADP + Pi", hx + 0.2, 1.5, 1.35, 0.48, MUTED, { fs: 13, tc: INK });
  arrow(s, hx + hd / 2, 2.0, hx + hd / 2, hy - 0.28, MUTED, 2);
  T(s, "recharged", { x: hx + hd / 2 + 0.12, y: 2.4, w: 1.4, h: 0.3, fontSize: 11, color: MUTED });
  const sys = [["Phosphagen", "PCr donates its phosphate", "Sarcoplasm", PH, PHT], ["Glycolytic", "Glucose / glycogen → pyruvate", "Sarcoplasm", GL, GLT], ["Oxidative", "Carbohydrate, fat, protein + O₂", "Mitochondria", OX, OXT]];
  sys.forEach(([n, d, loc, c, ct], i) => {
    const y = 2.05 + i * 1.45;
    box(s, 0.6, y, 4.25, 1.15, { fill: c, ft: 88, line: c, lw: 1.5 });
    T(s, n, { x: 0.82, y: y + 0.12, w: 2.4, h: 0.42, fontSize: 17, bold: true, color: ct });
    T(s, d, { x: 0.82, y: y + 0.56, w: 3.9, h: 0.45, fontSize: 13 });
    pill(s, loc, 3.3, y + 0.16, 1.38, 0.34, ct, { fs: 9.5 });
    arrow(s, 4.85, y + 0.58, hx + 0.05, hy + hd / 2 + (i - 1) * 0.45, c, 3.5);
  });
  box(s, 8.7, 1.95, 4.0, 2.05, {});
  T(s, "Substrate-level phosphorylation", { x: 8.92, y: 2.08, w: 3.7, h: 0.42, fontSize: 15, bold: true, color: ROYAL });
  oval(s, 8.95, 2.66, 0.18, 0.18, { fill: PH }); oval(s, 9.18, 2.66, 0.18, 0.18, { fill: GL });
  T(s, "Phosphagen · Glycolysis", { x: 9.45, y: 2.56, w: 3.0, h: 0.38, fontSize: 12.5, color: MUTED });
  T(s, "Direct phosphate transfer\nNo O₂ needed · fastest", { x: 8.92, y: 3.0, w: 3.7, h: 0.85, fontSize: 13.5 });
  box(s, 8.7, 4.25, 4.0, 2.05, {});
  T(s, "Oxidative phosphorylation", { x: 8.92, y: 4.38, w: 3.7, h: 0.42, fontSize: 15, bold: true, color: ROYAL });
  oval(s, 8.95, 4.96, 0.18, 0.18, { fill: OX });
  T(s, "Oxidative system", { x: 9.2, y: 4.86, w: 3.0, h: 0.38, fontSize: 12.5, color: MUTED });
  T(s, "Mitochondria · O₂ = final\nelectron acceptor · huge capacity", { x: 8.92, y: 5.3, w: 3.7, h: 0.85, fontSize: 13.5 });
  badges(s, ["NSCA"]);
}

// ================= 5. PHOSPHAGEN =================
{
  const s = newSlide("Phosphagen System", "PART 2 · THE THREE ENGINES");
  const cy = 2.75;
  oval(s, 0.8, cy - 0.6, 1.2, 1.2, { fill: GREY, line: MUTED, lw: 1.25 });
  T(s, "Cr", { x: 0.8, y: cy - 0.6, w: 1.2, h: 1.2, align: "center", valign: "middle", bold: true, fontSize: 22, color: INK });
  phos(s, 1.85, cy - 0.32, 0.64);
  T(s, "Phosphocreatine (PCr)", { x: 0.55, y: cy + 0.7, w: 2.3, h: 0.35, align: "center", fontSize: 12, color: MUTED });
  arrow(s, 2.55, cy, 4.35, cy, ROYAL, 2.5, { dash: "dash" });
  pill(s, "Creatine kinase", 2.62, cy - 0.78, 1.68, 0.4, ROYAL, { fs: 11, fill: ROYAL, tc: WHITE });
  oval(s, 4.4, cy - 0.6, 1.2, 1.2, { fill: WHITE, line: ROYAL, lw: 2 });
  T(s, "ADP", { x: 4.4, y: cy - 0.6, w: 1.2, h: 1.2, align: "center", valign: "middle", bold: true, fontSize: 20, color: ROYAL });
  arrow(s, 5.8, cy, 6.9, cy, INK, 4);
  oval(s, 7.05, cy - 0.6, 1.2, 1.2, { fill: CREAM, line: ROYAL, lw: 2.5 });
  T(s, "ATP", { x: 7.05, y: cy - 0.6, w: 1.2, h: 1.2, align: "center", valign: "middle", bold: true, fontSize: 20, color: ROYAL });
  T(s, "+", { x: 8.3, y: cy - 0.3, w: 0.45, h: 0.6, align: "center", valign: "middle", fontSize: 26, bold: true, color: MUTED });
  oval(s, 8.8, cy - 0.5, 1.0, 1.0, { fill: GREY, line: MUTED, lw: 1.25 });
  T(s, "Cr", { x: 8.8, y: cy - 0.5, w: 1.0, h: 1.0, align: "center", valign: "middle", bold: true, fontSize: 18, color: INK });
  T(s, "PCr + ADP  ⇄  ATP + Cr", { x: 0.8, y: 3.95, w: 9.0, h: 0.55, fontSize: 22, bold: true, color: ROYAL });
  T(s, "Driven by mass action: rising ADP pushes the reaction toward ATP", { x: 0.8, y: 4.45, w: 9.0, h: 0.4, fontSize: 13, color: MUTED });
  await iconDot(s, gi, "GiSprint", 10.6, 1.65, 1.7, ROYAL, { solid: true });
  T(s, "First seconds of\nmaximal effort", { x: 10.25, y: 3.45, w: 2.4, h: 0.7, align: "center", fontSize: 13, color: MUTED });
  box(s, 0.8, 5.15, 3.75, 1.55, { fill: CREAM });
  T(s, "≈ 3–4×", { x: 1.0, y: 5.22, w: 3.4, h: 0.75, fontSize: 34, bold: true, color: ROYAL });
  T(s, "PCr vs ATP (human biopsies)", { x: 1.0, y: 5.97, w: 3.4, h: 0.4, fontSize: 13 });
  box(s, 4.8, 5.15, 3.75, 1.55, { fill: CREAM });
  T(s, "Type II > Type I", { x: 5.0, y: 5.25, w: 3.4, h: 0.6, fontSize: 23, bold: true, color: ROYAL });
  T(s, "Fast-twitch fibers hold more PCr", { x: 5.0, y: 5.97, w: 3.4, h: 0.4, fontSize: 13 });
  box(s, 8.8, 5.15, 3.9, 1.55, {});
  T(s, "Rate", { x: 9.0, y: 5.32, w: 1.0, h: 0.35, fontSize: 13, bold: true });
  rect(s, 10.0, 5.4, 2.45, 0.22, { fill: WHITE }); rect(s, 10.0, 5.4, 2.45, 0.22, { fill: ROYAL });
  T(s, "fastest", { x: 10.0, y: 5.66, w: 2.45, h: 0.3, fontSize: 11, color: MUTED });
  T(s, "Store", { x: 9.0, y: 6.0, w: 1.0, h: 0.35, fontSize: 13, bold: true });
  rect(s, 10.0, 6.08, 2.45, 0.22, { fill: WHITE }); rect(s, 10.0, 6.08, 0.35, 0.22, { fill: ROYAL });
  T(s, "smallest", { x: 10.0, y: 6.34, w: 2.45, h: 0.3, fontSize: 11, color: MUTED });
  badges(s, ["NSCA", "Study", "Corrected"]);
}

// ================= 6. PCr RECOVERY =================
{
  const s = newSlide("PCr Recovery: Fast, Then Slow", "PART 2 · THE THREE ENGINES");
  const X = 1.25, Y = 1.65, W = 6.6, H = 3.55;
  const g = (t) => 0.15 + 0.85 * (1 - 0.5 * Math.exp(-t / 0.055) - 0.5 * Math.exp(-t / 0.42));
  rect(s, X, Y, W * 0.2, H, { fill: ROYAL, ft: 90 });
  rect(s, X + W * 0.2, Y, W * 0.8, H, { fill: CYAN, ft: 88 });
  T(s, "Fast phase", { x: X + 0.08, y: Y + 0.08, w: 1.3, h: 0.35, fontSize: 12.5, bold: true, color: ROYAL });
  T(s, "Slow phase", { x: X + W * 0.2 + 0.15, y: Y + 0.08, w: 2, h: 0.35, fontSize: 12.5, bold: true, color: OXT });
  band(s, X, Y, W, H, (t) => g(t) - 0.03 - 0.12 * t, (t) => g(t) + 0.03 + 0.06 * t, MID, 72);
  curve(s, X, Y, W, H, g, { color: ROYAL, lw: 3.5 });
  line(s, X, Y + H, X + W, Y + H, MUTED, 1.25); line(s, X, Y, X, Y + H, MUTED, 1.25);
  T(s, "PCr restored", { x: 0.35, y: Y + H / 2 - 0.2, w: 1.5, h: 0.4, rotate: 270, fontSize: 12, color: MUTED, align: "center" });
  T(s, "Recovery time  →", { x: X, y: Y + H + 0.08, w: W, h: 0.32, fontSize: 12, color: MUTED, align: "center" });
  pill(s, "ILLUSTRATIVE", X + W - 1.55, Y + H - 0.48, 1.45, 0.32, MUTED, { fs: 9.5, cs: 1 });
  box(s, 0.8, 5.65, 3.55, 0.78, {});
  await iconDot(s, fa, "FaTint", 0.95, 5.77, 0.54, ROYAL, { solid: true });
  T(s, "No blood flow →\nno PCr recovery", { x: 1.6, y: 5.67, w: 2.7, h: 0.74, fontSize: 13, bold: true, valign: "middle", color: ROYAL });
  box(s, 4.5, 5.65, 3.4, 0.78, { fill: CREAM, line: ROYAL, lw: 1 });
  T(s, "Values are protocol-specific, not universal constants", { x: 4.65, y: 5.65, w: 3.15, h: 0.78, fontSize: 12.5, bold: true, color: ROYAL, valign: "middle" });
  const cards = [["Harris 1976", "Quadriceps · exhaustive dynamic or sustained isometric", "t½ fast ~21–22 s · slow >170 s"],
    ["Bogdanis 1996", "30-s all-out cycle sprint", "~79% restored at ~4 min"],
    ["Trump 1996", "Repeated 30-s bouts · one leg occluded during rest", "No PCr recovery → −15% work"]];
  cards.forEach(([h, p, r], i) => {
    const y = 1.55 + i * 1.62;
    box(s, 8.35, y, 4.35, 1.45, {});
    T(s, h, { x: 8.55, y: y + 0.1, w: 4.0, h: 0.38, fontSize: 14.5, bold: true, color: ROYAL });
    T(s, p, { x: 8.55, y: y + 0.47, w: 4.0, h: 0.45, fontSize: 11.5, color: MUTED });
    T(s, r, { x: 8.55, y: y + 0.95, w: 4.0, h: 0.38, fontSize: 13, bold: true });
  });
  T(s, "NSCA approx.: ~50% ≈ 30 s · most by 3–5 min · full may take ~8 min", { x: 8.35, y: 6.4, w: 4.4, h: 0.45, fontSize: 10, color: MUTED });
  badges(s, ["Study", "NSCA"]);
}

// ================= 7. GLYCOLYSIS + FORK =================
{
  const s = newSlide("Glycolysis + The Pyruvate Fork", "PART 2 · THE THREE ENGINES");
  const fy = 2.95;
  for (const [t, y] of [["Blood glucose", 1.9], ["Muscle glycogen", 3.15]]) {
    box(s, 0.6, y, 1.95, 0.85, { fill: GL, ft: 85, line: GL });
    T(s, t, { x: 0.6, y, w: 1.95, h: 0.85, align: "center", valign: "middle", fontSize: 13.5, bold: true, color: INK });
  }
  arrow(s, 2.55, 2.32, 2.95, fy - 0.08, GL, 2); arrow(s, 2.55, 3.57, 2.95, fy + 0.08, GL, 2);
  box(s, 2.95, fy - 0.35, 4.35, 0.7, { fill: WHITE, line: GREY, lw: 1.5 });
  for (let k = 0; k < 10; k++) oval(s, 3.12 + k * 0.415, fy - 0.12, 0.24, 0.24, { fill: k === 2 ? ROYAL : GL });
  T(s, "10 enzymatic steps · sarcoplasm", { x: 4.3, y: fy - 0.78, w: 3.0, h: 0.35, fontSize: 11.5, color: MUTED, align: "right" });
  line(s, 4.07, fy - 0.12, 4.07, fy - 1.15, ROYAL, 1.25);
  pill(s, "PFK · key regulator", 3.1, 1.3, 1.95, 0.36, ROYAL, { fs: 10.5, fill: ROYAL, tc: WHITE });
  arrow(s, 7.3, fy, 7.75, fy, GL, 2.5);
  oval(s, 7.78, fy - 0.62, 1.24, 1.24, { fill: GL });
  T(s, "Pyruvate", { x: 7.78, y: fy - 0.62, w: 1.24, h: 1.24, align: "center", valign: "middle", fontSize: 13.5, bold: true, color: WHITE });
  arrow(s, 9.05, fy - 0.3, 9.65, 2.05, GL, 3.5);
  arrow(s, 9.05, fy + 0.3, 9.65, 4.15, OX, 3.5);
  box(s, 9.7, 1.45, 3.0, 1.2, { fill: GL, ft: 85, line: GL });
  T(s, "→ Lactate", { x: 9.9, y: 1.55, w: 2.7, h: 0.45, fontSize: 17, bold: true, color: GLT });
  T(s, "Regenerates NAD⁺ · fast", { x: 9.9, y: 2.02, w: 2.7, h: 0.4, fontSize: 12.5 });
  box(s, 9.7, 3.55, 3.0, 1.2, { fill: OX, ft: 80, line: OX });
  T(s, "→ Acetyl-CoA", { x: 9.9, y: 3.65, w: 2.7, h: 0.45, fontSize: 17, bold: true, color: OXT });
  T(s, "Into mitochondria · slower", { x: 9.9, y: 4.12, w: 2.7, h: 0.4, fontSize: 12.5 });
  T(s, "Route depends on glycolytic rate vs mitochondrial capacity", { x: 9.7, y: 4.95, w: 3.0, h: 0.7, fontSize: 11.5, color: MUTED });
  box(s, 2.95, 4.15, 4.35, 0.62, { fill: CREAM });
  T(s, [{ text: "Invest ", options: { color: MUTED } }, { text: "2 ATP", options: { bold: true, color: INK } }, { text: "    →    Earn ", options: { color: MUTED } }, { text: "4 ATP", options: { bold: true, color: ROYAL } }],
    { x: 2.95, y: 4.15, w: 4.35, h: 0.62, align: "center", valign: "middle", fontSize: 15 });
  for (const [lab, val, x, sub] of [["Glucose", "net 2 ATP", 0.6, null], ["Glycogen", "net 3 ATP", 4.1, "skips the first ATP investment"]]) {
    box(s, x, 5.2, 3.3, 1.35, {});
    T(s, lab, { x: x + 0.2, y: 5.3, w: 3, h: 0.35, fontSize: 13.5, color: MUTED });
    T(s, val, { x: x + 0.2, y: 5.68, w: 3, h: 0.65, fontSize: 27, bold: true, color: GLT });
    if (sub) T(s, sub, { x: x + 0.2, y: 6.17, w: 3.0, h: 0.3, fontSize: 10, color: MUTED });
  }
  badges(s, ["NSCA"]);
}

// ================= 8. LACTATE =================
{
  const s = newSlide("Lactate: Marker, Fuel, Not the Villain", "PART 2 · THE THREE ENGINES");
  const facts = [["Usable fuel", OXT], ["Rises alongside metabolic acidosis → a marker", GLT], ["Not the cause of DOMS", ROYAL]];
  const fw = [2.1, 3.3, 2.25]; let fx = 0.6;
  facts.forEach(([t, c], i) => {
    box(s, fx, 1.45, fw[i], 0.78, {});
    oval(s, fx + 0.14, 1.64, 0.4, 0.4, { fill: c });
    T(s, String(i + 1), { x: fx + 0.14, y: 1.64, w: 0.4, h: 0.4, align: "center", valign: "middle", bold: true, fontSize: 13, color: WHITE });
    T(s, t, { x: fx + 0.65, y: 1.45, w: fw[i] - 0.75, h: 0.78, valign: "middle", fontSize: 12.5, bold: true });
    fx += fw[i] + 0.15;
  });
  box(s, 0.6, 3.55, 2.2, 1.05, { fill: ROYAL, ft: 88, line: ROYAL });
  T(s, "Working muscle\n(fast glycolysis)", { x: 0.6, y: 3.55, w: 2.2, h: 1.05, align: "center", valign: "middle", fontSize: 12.5, bold: true, color: ROYAL });
  arrow(s, 2.8, 4.07, 3.6, 4.07, GL, 3);
  oval(s, 3.65, 3.42, 1.3, 1.3, { fill: GL });
  T(s, "Lactate", { x: 3.65, y: 3.42, w: 1.3, h: 1.3, align: "center", valign: "middle", fontSize: 15, bold: true, color: WHITE });
  const dest = [["Heart", "oxidized as fuel", fa, "FaHeart", 2.55], ["Type I fibers", "oxidized as fuel", gi, "GiMuscleUp", 3.72], ["Liver", "Cori cycle → glucose", fa, "FaRecycle", 4.89]];
  for (const [n, d, lib, ic, y] of dest) {
    arrow(s, 4.95, 4.07, 5.95, y + 0.45, GL, 2);
    box(s, 6.0, y, 2.35, 0.9, {});
    await iconDot(s, lib, ic, 6.1, y + 0.18, 0.54, OXT, { solid: true });
    T(s, n, { x: 6.75, y: y + 0.08, w: 1.6, h: 0.36, fontSize: 13.5, bold: true, color: OXT });
    T(s, d, { x: 6.75, y: y + 0.44, w: 1.6, h: 0.4, fontSize: 10.5, color: MUTED });
  }
  line(s, 6.0, 5.65, 1.7, 5.65, OXT, 1.5, { dash: "dash" }); arrow(s, 1.7, 5.65, 1.7, 4.65, OXT, 1.5, { dash: "dash" });
  T(s, "glucose back to muscle", { x: 2.3, y: 5.72, w: 3.0, h: 0.3, fontSize: 10.5, color: MUTED });
  box(s, 8.75, 1.45, 3.95, 5.2, { fill: CREAM });
  T(s, "Where does the H⁺ come from?", { x: 8.95, y: 1.62, w: 3.6, h: 0.42, fontSize: 14.5, bold: true, color: ROYAL });
  pill(s, "DEBATED", 8.95, 2.12, 1.2, 0.32, ROYAL, { fs: 9.5, cs: 1, fill: ROYAL, tc: WHITE });
  const models = [["Model A", "Robergs 2004", "H⁺ mainly from ATP breakdown outside mitochondria; lactate formation consumes H⁺"], ["Model B", "Lindinger 2005", "pH set by ion balance: strong ions, CO₂, weak acids"]];
  models.forEach(([m, a, d], i) => {
    const x = 8.95 + i * 1.83;
    box(s, x, 2.65, 1.7, 3.8, { fill: WHITE });
    T(s, m, { x: x + 0.12, y: 2.78, w: 1.5, h: 0.3, fontSize: 12, bold: true, color: ROYAL });
    T(s, a, { x: x + 0.12, y: 3.1, w: 1.5, h: 0.3, fontSize: 10.5, color: MUTED });
    T(s, d, { x: x + 0.12, y: 3.5, w: 1.5, h: 2.8, fontSize: 12 });
  });
  badges(s, ["Study", "Corrected"]);
}

// ================= 9. LACTATE THRESHOLDS =================
{
  const s = newSlide("Lactate Thresholds", "PART 2 · THE THREE ENGINES");
  const X = 1.3, Y = 1.55, W = 6.7, H = 4.45, YMAX = 8;
  const A = (t) => 0.8 + 0.15 * Math.exp(6 * (t - 0.1));
  const B = (t) => 0.8 + 0.15 * Math.exp(6 * (t - 0.3));
  for (const v of [0, 2, 4, 6, 8]) {
    const y = Y + H - (v / YMAX) * H;
    if (v > 0) line(s, X, y, X + W, y, GREY, 0.75);
    T(s, String(v), { x: X - 0.4, y: y - 0.15, w: 0.3, h: 0.3, fontSize: 11, color: MUTED, align: "right" });
  }
  line(s, X, Y + H, X + W, Y + H, MUTED, 1.25); line(s, X, Y, X, Y + H, MUTED, 1.25);
  T(s, "Blood lactate (mmol/L)", { x: -0.35, y: Y + H / 2 - 0.2, w: 2.5, h: 0.4, rotate: 270, fontSize: 12, color: MUTED, align: "center" });
  T(s, "Exercise intensity  →", { x: X, y: Y + H + 0.08, w: W, h: 0.32, fontSize: 12, color: MUTED, align: "center" });
  const tA = Math.log((YMAX - 0.8) / 0.15) / 6 + 0.1, tB = Math.log((YMAX - 0.8) / 0.15) / 6 + 0.3;
  curve(s, X, Y, W, H, (t) => A(t) / YMAX, { color: ROYAL, lw: 3, t1: Math.min(1, tA) });
  curve(s, X, Y, W, H, (t) => B(t) / YMAX, { color: OX, lc: OXT, lw: 3, t1: Math.min(1, tB) });
  const yO = Y + H - (4 / YMAX) * H;
  line(s, X, yO, X + W, yO, INK, 1.75, { dash: "dash" });
  T(s, "OBLA · fixed 4 mmol/L", { x: X + 0.1, y: yO - 0.36, w: 2.5, h: 0.32, fontSize: 11.5, bold: true, color: INK });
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
  rect(s, 1.4, 6.55, 0.3, 0.07, { fill: ROYAL }); T(s, "Client A (untrained)", { x: 1.8, y: 6.43, w: 2.2, h: 0.3, fontSize: 11, color: MUTED });
  rect(s, 4.1, 6.55, 0.3, 0.07, { fill: OXT }); T(s, "Client B (trained)", { x: 4.5, y: 6.43, w: 2.2, h: 0.3, fontSize: 11, color: MUTED });
  const defs = [["LT1", "First rise above baseline", "individual", ROYAL], ["MLSS", "Highest steady intensity with stable lactate", "individual · from constant-intensity tests", OXT], ["OBLA", "Fixed 4 mmol/L reference", "same line for everyone", INK]];
  defs.forEach(([k, d, sub, c], i) => {
    const y = 1.55 + i * 1.2;
    box(s, 8.65, y, 4.05, 1.05, {});
    T(s, k, { x: 8.85, y: y + 0.1, w: 1.1, h: 0.4, fontSize: 17, bold: true, color: c });
    T(s, d, { x: 9.9, y: y + 0.1, w: 2.7, h: 0.55, fontSize: 12.5, bold: true });
    T(s, sub, { x: 9.9, y: y + 0.63, w: 2.7, h: 0.35, fontSize: 10.5, color: MUTED });
  });
  box(s, 8.65, 5.2, 4.05, 1.25, { fill: CREAM });
  T(s, "Typical LT1: ~50–60% VO₂max untrained, ~70–80% trained. Large individual variation.", { x: 8.85, y: 5.25, w: 3.7, h: 1.15, fontSize: 12.5, valign: "middle" });
  badges(s, ["NSCA", "Study"]);
}

// ================= 10. MITOCHONDRIA + FUEL =================
{
  const s = newSlide("The Mitochondria + Fuel Yield & Fuel Use", "PART 2 · THE THREE ENGINES");
  const ins = [["Carbohydrate", "via pyruvate", GL, GLT], ["Fat", "via β-oxidation", OX, OXT], ["Protein", "via amino acids", MUTED, MUTED]];
  ins.forEach(([n, d, c, ct], i) => {
    const y = 2.1 + i * 1.15;
    box(s, 0.5, y, 1.75, 0.85, { fill: c, ft: 85, line: c });
    T(s, n, { x: 0.6, y: y + 0.06, w: 1.6, h: 0.38, fontSize: 13.5, bold: true, color: ct });
    T(s, d, { x: 0.6, y: y + 0.43, w: 1.6, h: 0.35, fontSize: 10.5, color: INK });
  });
  oval(s, 2.45, 1.45, 6.15, 5.25, { fill: CYAN, ft: 88, line: OXT, lw: 3 });
  const WX = 3.05, WY = 4.75, WW = 4.95, WH = 0.6;
  s.addShape(pres.shapes.CUSTOM_GEOMETRY, { x: WX, y: WY, w: WW, h: WH, points: Array.from({ length: 81 }, (_, i) => ({ x: (i / 80) * WW, y: WH / 2 + (WH / 2) * Math.sin(i / 80 * Math.PI * 8) })), fill: { type: "none" }, line: { color: OXT, width: 3 } });
  T(s, "Electron transport chain · inner membrane", { x: WX, y: WY + 0.68, w: WW, h: 0.32, fontSize: 10.5, color: OXT, align: "center", bold: true });
  ins.forEach((_, i) => arrow(s, 2.25, 2.52 + i * 1.15, 3.35, 3.55, MUTED, 1.75));
  box(s, 3.4, 3.2, 1.6, 0.72, { fill: ROYAL, r: 0.36 });
  T(s, "Acetyl-CoA", { x: 3.4, y: 3.2, w: 1.6, h: 0.72, align: "center", valign: "middle", fontSize: 13.5, bold: true, color: WHITE });
  arrow(s, 5.0, 3.56, 5.4, 3.56, ROYAL, 2.5);
  s.addShape(pres.shapes.CIRCULAR_ARROW, { x: 5.4, y: 2.6, w: 1.9, h: 1.9, fill: { color: MID, transparency: 15 }, line: { type: "none" }, adjustments: [0.1, 1.2, 20, 270, 0.15] });
  T(s, "Krebs\ncycle", { x: 5.55, y: 3.0, w: 1.6, h: 1.1, align: "center", valign: "middle", fontSize: 13.5, bold: true, color: ROYAL });
  arrow(s, 6.35, 2.55, 6.35, 1.95, MUTED, 1.5); T(s, "CO₂", { x: 6.5, y: 1.85, w: 0.7, h: 0.3, fontSize: 12, color: MUTED });
  arrow(s, 6.35, 4.5, 6.05, 4.85, INK, 2); T(s, "NADH · FADH₂", { x: 4.4, y: 4.3, w: 1.6, h: 0.32, fontSize: 12, bold: true, align: "right" });
  pill(s, "O₂ = final electron acceptor", 4.1, 5.82, 2.9, 0.38, ROYAL, { fs: 10.5, fill: ROYAL, tc: WHITE });
  arrow(s, 7.75, 5.05, 7.85, 4.92, ROYAL, 2);
  oval(s, 7.4, 4.0, 0.9, 0.9, { fill: CREAM, line: ROYAL, lw: 2 });
  T(s, "ATP", { x: 7.4, y: 4.0, w: 0.9, h: 0.9, align: "center", valign: "middle", fontSize: 15, bold: true, color: ROYAL });
  T(s, "+ H₂O", { x: 7.35, y: 3.55, w: 1.0, h: 0.32, fontSize: 12, color: MUTED, align: "center" });
  box(s, 9.0, 1.45, 3.7, 5.25, {});
  T(s, "ATP per molecule", { x: 9.2, y: 1.55, w: 3.3, h: 0.35, fontSize: 12.5, bold: true, color: MUTED });
  const ys = [["~32", "Glucose", GLT], ["~33", "Glycogen", GLT], [">100", "Palmitate", OXT], [">300", "Triglyceride", OXT]];
  ys.forEach(([v, n, c], i) => {
    const x = 9.2 + (i % 2) * 1.7, y = 1.98 + Math.floor(i / 2) * 0.95;
    box(s, x, y, 1.6, 0.85, { fill: WHITE });
    T(s, v, { x: x + 0.1, y: y + 0.02, w: 1.4, h: 0.48, fontSize: 19, bold: true, color: c });
    T(s, n, { x: x + 0.1, y: y + 0.5, w: 1.4, h: 0.3, fontSize: 10.5, color: MUTED });
  });
  const CX = 9.45, CY = 4.15, CW = 3.0, CH = 1.55;
  line(s, CX, CY + CH, CX + CW, CY + CH, MUTED, 1); line(s, CX, CY, CX, CY + CH, MUTED, 1);
  curve(s, CX, CY, CW, CH, (t) => 0.3 + 0.62 * (1 / (1 + Math.exp(-9 * (t - 0.45)))), { color: GL, lw: 2.5 });
  curve(s, CX, CY, CW, CH, (t) => 0.7 - 0.62 * (1 / (1 + Math.exp(-9 * (t - 0.45)))), { color: OXT, lw: 2.5 });
  T(s, "CHO", { x: CX + CW - 0.5, y: CY - 0.05, w: 0.55, h: 0.28, fontSize: 10, bold: true, color: GLT });
  T(s, "Fat", { x: CX + CW - 0.5, y: CY + CH - 0.42, w: 0.55, h: 0.28, fontSize: 10, bold: true, color: OXT });
  T(s, "Intensity →", { x: CX, y: CY + CH + 0.03, w: CW, h: 0.26, fontSize: 10, color: MUTED, align: "center" });
  T(s, "Fat is oxidized from the start; its share changes", { x: 9.2, y: 6.05, w: 3.35, h: 0.55, fontSize: 11.5, bold: true, color: ROYAL });
  badges(s, ["NSCA", "Corrected"]);
}

// ================= 11. RATE vs CAPACITY + CONTINUUM =================
{
  const s = newSlide("Rate vs Capacity + Energy System Continuum", "PART 3 · WORKING TOGETHER");
  const cols = [["Phosphagen", PH], ["Fast glycolysis", GL], ["Slow glycolysis", GL], ["Oxidative CHO", OX], ["Oxidative fat", OX]];
  const axY = 2.25, bw = 0.5;
  T(s, "Rate ↑", { x: 0.6, y: 1.4, w: 1.4, h: 0.3, fontSize: 12, bold: true, color: ROYAL });
  T(s, "Capacity ↓", { x: 0.6, y: 2.75, w: 1.4, h: 0.3, fontSize: 12, bold: true, color: MUTED });
  line(s, 2.0, axY, 12.6, axY, MUTED, 1);
  cols.forEach(([n, c], i) => {
    const x = 2.35 + i * 2.1, r = (5 - i) / 5, cap = (i + 1) / 5;
    rect(s, x, axY - 0.78 * r, bw, 0.78 * r, { fill: c });
    rect(s, x, axY, bw, 0.78 * cap, { fill: c, ft: 55 });
    T(s, n, { x: x + bw + 0.08, y: axY - 0.4, w: 1.5, h: 0.32, fontSize: 10.5, color: INK, valign: "middle" });
  });
  const X = 1.0, Y = 3.45, W = 8.0, H = 3.1;
  const r = (t) => 0.92 * Math.exp(-t / 0.09) + 0.04;
  const a = (t) => 0.72 * Math.exp(-Math.pow((t - 0.2) / 0.14, 2)) + 0.05;
  const o = (t) => 0.13 + 0.8 * (1 - Math.exp(-t / 0.3));
  const sum = (t) => r(t) + a(t) + o(t);
  curve(s, X, Y, W, H, (t) => o(t) / sum(t), { area: true, color: OX, lc: OXT, ft: 45 });
  curve(s, X, Y, W, H, (t) => a(t) / sum(t), { area: true, color: GL, ft: 45 });
  curve(s, X, Y, W, H, (t) => r(t) / sum(t), { area: true, color: PH, ft: 45 });
  line(s, X, Y + H, X + W, Y + H, MUTED, 1.25); line(s, X, Y, X, Y + H, MUTED, 1.25);
  T(s, "Share of ATP supply", { x: -0.15, y: Y + H / 2 - 0.2, w: 2.0, h: 0.4, rotate: 270, fontSize: 11, color: MUTED, align: "center" });
  T(s, "Time into a maximal effort  →", { x: X, y: Y + H + 0.05, w: W, h: 0.3, fontSize: 11, color: MUTED, align: "center" });
  box(s, 9.35, 3.45, 3.35, 3.1, { fill: CREAM });
  T(s, "One continuum, not three switches", { x: 9.55, y: 3.6, w: 3.0, h: 1.0, fontSize: 17, bold: true, color: ROYAL });
  T(s, [{ text: "Intensity", options: { bold: true } }, { text: " = primary driver" }], { x: 9.55, y: 4.75, w: 3.0, h: 0.4, fontSize: 13.5 });
  T(s, [{ text: "Duration", options: { bold: true } }, { text: " = secondary" }], { x: 9.55, y: 5.15, w: 3.0, h: 0.4, fontSize: 13.5 });
  T(s, "Oxidative (cyan) is present from second 0", { x: 9.55, y: 5.75, w: 3.0, h: 0.5, fontSize: 11.5, color: OXT, bold: true });
  badges(s, ["NSCA", "Study"]);
}

// ================= 12. MAXIMAL EFFORTS =================
{
  const s = newSlide("Energy System Contribution During Maximal Efforts", "PART 3 · WORKING TOGETHER");
  const BX = 0.9, BY = 3.75, BW = 11.5, BH = 0.6, TMAX = 1800;
  const px = (t) => BX + BW * Math.log10(t) / Math.log10(TMAX);
  box(s, BX, BY, BW, BH, { fill: MID, r: 0.3, name: "GRADBAR" });
  T(s, "Phosphagen", { x: BX + 0.2, y: BY, w: 2, h: BH, valign: "middle", fontSize: 12.5, bold: true, color: WHITE });
  T(s, "Glycolytic", { x: px(25) - 0.5, y: BY, w: 2, h: BH, valign: "middle", fontSize: 12.5, bold: true, color: WHITE });
  T(s, "Oxidative", { x: BX + BW - 2.2, y: BY, w: 2, h: BH, valign: "middle", fontSize: 12.5, bold: true, color: ROYAL, align: "right" });
  const ev = [["1RM / jump", "~1–3 s", 2, "GiWeightLiftingUp", PH], ["100 m", "~10–12 s", 11, "GiSprint", PH], ["400 m", "~45–60 s", 52, "GiRunningShoe", GLT],
              ["800 m", "~2 min", 115, "GiRunningShoe", GLT], ["1500 m", "~3.5–4.5 min", 240, "GiRunningShoe", OXT], ["5 km", "~15–25 min", 1200, "GiRunningShoe", OXT]];
  for (const [n, d, t, ic, c] of ev) {
    const x = px(t);
    await iconDot(s, gi, ic, x - 0.3, 1.6, 0.6, c, { solid: true });
    T(s, n, { x: x - 0.6, y: 2.27, w: 1.2, h: 0.32, fontSize: 12.5, bold: true, align: "center" });
    T(s, d, { x: x - 0.65, y: 2.58, w: 1.3, h: 0.3, fontSize: 10, color: MUTED, align: "center" });
    line(s, x, 2.95, x, BY - 0.04, GREY, 1.25, { dash: "sysDot" });
  }
  const zones = [["First seconds", 2.2], ["~6–30 s", 13], ["~30 s–2 min", 52], ["~2–3 min", 150], [">3 min", 650]];
  for (const b of [6, 30, 120, 180]) line(s, px(b), BY + BH, px(b), BY + BH + 0.18, MUTED, 1);
  zones.forEach(([z, t]) => T(s, z, { x: px(t) - 0.75, y: BY + BH + 0.2, w: 1.5, h: 0.32, fontSize: 11.5, align: "center", color: INK }));
  const x75 = px(75), x60 = px(60), x120 = px(120);
  line(s, x75, BY - 0.18, x75, BY + BH + 0.05, INK, 2.5);
  line(s, x60, 5.05, x120, 5.05, ROYAL, 2); line(s, x60, 4.95, x60, 5.15, ROYAL, 2); line(s, x120, 4.95, x120, 5.15, ROYAL, 2);
  line(s, x75, BY + BH + 0.55, x75, 5.0, ROYAL, 1.25, { dash: "dash" });
  box(s, x75 - 2.6, 5.3, 5.2, 0.75, { fill: CREAM, line: ROYAL });
  T(s, "Aerobic = anaerobic at ~75 s (range 1–2 min)", { x: x75 - 2.6, y: 5.3, w: 5.2, h: 0.75, align: "center", valign: "middle", fontSize: 14.5, bold: true, color: ROYAL });
  T(s, "All-out efforts of that duration · time axis compressed · zone edges approximate", { x: 0.9, y: 6.4, w: 11.5, h: 0.35, fontSize: 11.5, color: MUTED, align: "center" });
  badges(s, ["NSCA", "Study", "Corrected"]);
}

// ================= 13. O2 DEFICIT / EPOC =================
{
  const s = newSlide("Oxygen Deficit, Steady State & EPOC", "PART 4 · RECOVERY");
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
  T(s, "O₂ requirement", { x: X + 0.28 * W, y: Y + H - req * H - 0.4, w: 1.8, h: 0.3, fontSize: 11, color: GLT, bold: true });
  T(s, "O₂ deficit", { x: X + 0.235 * W, y: Y + H - 0.52 * H, w: 1.3, h: 0.32, fontSize: 12.5, bold: true, color: ROYAL }); arrow(s, X + 0.23 * W, Y + H - 0.48 * H, X + 0.16 * W, Y + H - 0.66 * H, ROYAL, 1.5);
  T(s, "Steady state", { x: X + 0.4 * W, y: Y + H - req * H + 0.12, w: 1.6, h: 0.32, fontSize: 12.5, bold: true });
  T(s, "EPOC", { x: X + 0.74 * W, y: Y + H - 0.55 * H, w: 1.0, h: 0.35, fontSize: 13.5, bold: true, color: OXT }); arrow(s, X + 0.76 * W, Y + H - 0.46 * H, X + 0.7 * W, Y + H - 0.2 * H, OXT, 1.5);
  T(s, "Rest", { x: X + W - 0.7, y: Y + H - rest * H - 0.33, w: 0.65, h: 0.3, fontSize: 11, color: DIM, align: "right" });
  T(s, "Oxygen uptake", { x: -0.05, y: Y + H / 2 - 0.2, w: 2.0, h: 0.4, rotate: 270, fontSize: 12, color: MUTED, align: "center" });
  T(s, "Time  →", { x: X, y: Y + H + 0.08, w: W, h: 0.3, fontSize: 12, color: MUTED, align: "center" });
  box(s, 8.95, 1.5, 3.75, 5.15, { fill: CREAM });
  pill(s, "REALITY CHECK", 9.15, 1.68, 1.75, 0.34, ROYAL, { fs: 9.5, cs: 1, fill: ROYAL, tc: WHITE });
  rect(s, 9.3, 2.55, 0.95, 2.45, { fill: MID, ft: 40 });
  rect(s, 9.3, 2.25, 0.95, 0.3, { fill: CYAN });
  T(s, "EPOC\n≈ 6–15%", { x: 10.4, y: 2.1, w: 2.2, h: 0.62, fontSize: 13, bold: true, color: OXT });
  T(s, "Net O₂ cost of the exercise", { x: 10.4, y: 3.4, w: 2.2, h: 0.62, fontSize: 12.5, color: INK });
  T(s, "illustrative · studies reviewed by LaForgia 2006", { x: 9.15, y: 5.05, w: 3.4, h: 0.45, fontSize: 10, color: MUTED });
  T(s, "Energy used during the session matters most", { x: 9.15, y: 5.6, w: 3.4, h: 0.8, fontSize: 14.5, bold: true, color: ROYAL });
  badges(s, ["NSCA", "Study", "Corrected"]);
}

// ================= 14. REST vs WORK:REST =================
{
  const s = newSlide("Rest & Recovery: Strength vs Interval Conditioning", "PART 5 · ON THE GYM FLOOR");
  line(s, 6.665, 2.0, 6.665, 6.75, MUTED, 1.25, { dash: "dash" });
  box(s, 4.75, 1.35, 3.83, 0.48, { fill: CREAM, line: ROYAL, lw: 1.5, r: 0.24 });
  T(s, "Different tools: not interchangeable", { x: 4.75, y: 1.35, w: 3.83, h: 0.48, align: "center", valign: "middle", fontSize: 13.5, bold: true, color: ROYAL });
  box(s, 0.6, 2.05, 5.8, 4.7, {});
  await iconDot(s, gi, "GiWeightLiftingUp", 0.8, 2.2, 0.62, ROYAL, { solid: true });
  T(s, "Resistance training", { x: 1.55, y: 2.17, w: 4.6, h: 0.4, fontSize: 17, bold: true, color: ROYAL });
  T(s, "rest between sets", { x: 1.55, y: 2.55, w: 4.6, h: 0.32, fontSize: 12.5, color: MUTED });
  T(s, [{ text: "Max strength / power:  ", options: { bold: true } }, { text: "~3–5 min", options: { bold: true, color: ROYAL } }], { x: 0.85, y: 3.05, w: 5.4, h: 0.38, fontSize: 14.5 });
  T(s, "restores most PCr", { x: 0.85, y: 3.42, w: 5.4, h: 0.3, fontSize: 12, color: MUTED });
  for (const [lab, f, y] of [["30 s rest", 0.5, 3.85], ["3–5 min", 0.88, 4.22]]) {
    T(s, lab, { x: 0.85, y: y - 0.04, w: 1.1, h: 0.3, fontSize: 10.5, color: MUTED });
    rect(s, 2.0, y, 3.4, 0.22, { fill: WHITE }); rect(s, 2.0, y, 3.4 * f, 0.22, { fill: ROYAL });
  }
  T(s, "PCr · illustrative", { x: 5.45, y: 3.95, w: 0.9, h: 0.45, fontSize: 9, color: DIM });
  box(s, 0.8, 4.7, 5.4, 1.65, { fill: WHITE, line: GLT, lw: 1.25, dash: "dash" });
  pill(s, "SUPPLEMENTARY", 0.98, 4.82, 1.62, 0.3, GLT, { fs: 9, cs: 1 });
  T(s, "Hypertrophy", { x: 2.72, y: 4.79, w: 2.0, h: 0.34, fontSize: 12.5, bold: true, color: GLT });
  T(s, "Rest long enough to maintain performance and training volume. Longer rest may be beneficial; there is no universal optimal rest interval for hypertrophy.",
    { x: 0.98, y: 5.18, w: 5.05, h: 1.1, fontSize: 12 });
  T(s, "Set by the goal of the next set", { x: 0.85, y: 6.38, w: 5.3, h: 0.3, fontSize: 11.5, italic: true, color: ROYAL, bold: true });
  box(s, 6.93, 2.05, 5.8, 4.7, {});
  await iconDot(s, md, "MdTimer", 7.13, 2.2, 0.62, ROYAL, { solid: true });
  T(s, "Interval conditioning", { x: 7.88, y: 2.17, w: 3.2, h: 0.4, fontSize: 17, bold: true, color: ROYAL });
  T(s, "work:rest ratios", { x: 7.88, y: 2.55, w: 3.2, h: 0.32, fontSize: 12.5, color: MUTED });
  pill(s, "Starting guidelines", 10.85, 2.3, 1.7, 0.34, ROYAL, { fs: 9.5, fill: CREAM });
  const rows = [["Phosphagen", "1:12–1:20", "5–10 s work", 16, PH, PHT], ["Fast glycolysis", "1:3–1:5", "15–30 s work", 4, GL, GLT], ["Glycolysis + oxidative", "1:3–1:4", "1–3 min work", 3.5, GL, GLT], ["Oxidative", "1:1–1:3", ">3 min work", 2, OX, OXT]];
  rows.forEach(([n, r, w, k, c, ct], i) => {
    const y = 3.05 + i * 0.8;
    box(s, 7.13, y, 5.4, 0.68, { fill: WHITE });
    oval(s, 7.28, y + 0.25, 0.18, 0.18, { fill: c });
    T(s, n, { x: 7.55, y: y + 0.04, w: 2.1, h: 0.34, fontSize: 12, bold: true });
    T(s, w, { x: 7.55, y: y + 0.36, w: 2.1, h: 0.28, fontSize: 10, color: MUTED });
    T(s, r, { x: 9.6, y, w: 1.25, h: 0.68, fontSize: 14.5, bold: true, color: ct, valign: "middle" });
    const bw = 1.55, wf = 1 / (1 + k);
    rect(s, 10.85, y + 0.24, bw, 0.2, { fill: GREY }); rect(s, 10.85, y + 0.24, Math.max(0.05, bw * wf), 0.2, { fill: c });
  });
  T(s, "Set by the energy system targeted", { x: 7.18, y: 6.38, w: 5.3, h: 0.3, fontSize: 11.5, italic: true, color: ROYAL, bold: true });
  badges(s, ["NSCA", "Study", "Supplementary"]);
}

// ================= 15. LAB TO GYM =================
{
  const s = newSlide("From Lab to Gym Floor", "PART 5 · ON THE GYM FLOOR");
  const cards = [
    ["Heavy strength", [["Phosphagen", PHT]], "Max force for a few seconds → rest long enough to restore PCr", "b1.jpg"],
    ["Repeated sprints", [["Phosphagen", PHT], ["+ Oxidative", OXT]], "Each repeat leans more on aerobic metabolism", "b2.jpg"],
    ["Moderate continuous", [["Oxidative", OXT]], "Sustainable pace: mitochondria match ATP demand", "b3.jpg"],
    ["HIIT", [["Glycolytic", GLT], ["+ Oxidative", OXT]], "Repeated hard efforts; time near VO₂max", "b4.jpg"],
  ];
  cards.forEach(([t, pills, d, img], i) => {
    const x = 0.6 + (i % 2) * 6.15, y = 1.45 + Math.floor(i / 2) * 2.7;
    box(s, x, y, 5.95, 2.5, {});
    s.addImage({ path: IMG + img, x, y, w: 2.4, h: 2.5, sizing: { type: "cover", w: 2.4, h: 2.5 }, altText: t });
    T(s, t, { x: x + 2.6, y: y + 0.18, w: 3.2, h: 0.45, fontSize: 17, bold: true, color: ROYAL });
    let px = x + 2.6;
    pills.forEach(([p, c]) => { const w = 0.25 + p.length * 0.095; pill(s, p, px, y + 0.72, w, 0.34, c, { fs: 10.5 }); px += w + 0.08; });
    T(s, d, { x: x + 2.6, y: y + 1.22, w: 3.2, h: 1.1, fontSize: 13.5 });
  });
  badges(s, ["Study"]);
}

// ================= 16. HIIT DIALS =================
{
  const s = newSlide("HIIT: 9 Programming Variables", "PART 5 · ON THE GYM FLOOR");
  box(s, 0.6, 1.45, 3.55, 5.25, { fill: ROYAL });
  T(s, "TARGET", { x: 0.85, y: 1.7, w: 3, h: 0.3, fontSize: 11, bold: true, color: CYAN, charSpacing: 3 });
  T(s, "≥ 90%", { x: 0.85, y: 2.1, w: 3.1, h: 1.0, fontSize: 48, bold: true, color: WHITE });
  T(s, "of VO₂max", { x: 0.85, y: 3.1, w: 3.1, h: 0.45, fontSize: 19, bold: true, color: WHITE });
  T(s, "Accumulate several minutes per session at this level", { x: 0.85, y: 3.7, w: 3.05, h: 0.9, fontSize: 13.5, color: GREY });
  T(s, "Buchheit & Laursen 2013, Parts I & II", { x: 0.85, y: 6.1, w: 3.1, h: 0.35, fontSize: 10.5, color: GREY });
  const vars = ["Work intensity", "Work duration", "Relief intensity", "Relief duration", "Exercise mode", "Repetitions", "Series (sets)", "Between-series recovery time", "Between-series recovery intensity"];
  const lv = [0.85, 0.45, 0.3, 0.55, 0.5, 0.65, 0.4, 0.6, 0.25];
  vars.forEach((v, i) => {
    const cx = 4.5 + (i % 3) * 2.75, cy = 1.45 + Math.floor(i / 3) * 1.78;
    box(s, cx, cy, 2.55, 1.6, {});
    const d = 1.0, dx = cx + (2.55 - d) / 2, dy = cy + 0.16;
    const c = i < 2 ? ROYAL : i < 4 ? OX : i < 7 ? MID : DEEP;
    s.addShape(pres.shapes.BLOCK_ARC, { x: dx, y: dy, w: d, h: d, fill: { color: WHITE }, line: { type: "none" }, angleRange: [180, 0], arcThicknessRatio: 0.28 });
    s.addShape(pres.shapes.BLOCK_ARC, { x: dx, y: dy, w: d, h: d, fill: { color: c }, line: { type: "none" }, angleRange: [180, 180 + 180 * lv[i]], arcThicknessRatio: 0.28 });
    const ang = Math.PI * (1 - lv[i]); const ox = dx + d / 2, oy = dy + d / 2;
    line(s, ox, oy, ox + 0.38 * Math.cos(ang), oy - 0.38 * Math.sin(ang), INK, 2);
    oval(s, ox - 0.06, oy - 0.06, 0.12, 0.12, { fill: INK });
    T(s, v, { x: cx + 0.1, y: cy + 0.78, w: 2.35, h: 0.75, fontSize: 12, bold: true, align: "center", valign: "middle" });
  });
  badges(s, ["Study"]);
}

// ================= 17. CONCURRENT =================
{
  const s = newSlide("Concurrent Training: Evidence, Interference & Solutions", "PART 5 · ON THE GYM FLOOR");
  T(s, "WHAT THE EVIDENCE SHOWS", { x: 0.6, y: 1.45, w: 6, h: 0.3, fontSize: 11, bold: true, color: ROYAL, charSpacing: 2 });
  T(s, "Risk", { x: 5.4, y: 1.45, w: 1.4, h: 0.3, fontSize: 10.5, color: MUTED, align: "center" });
  const rows = [["Max strength", "Largely preserved", 1, "low"], ["Muscle size", "Largely preserved (small fiber-level effect)", 2, "low–moderate"], ["Explosive power", "Most at risk, especially same-session", 3, "higher"]];
  rows.forEach(([n, v, k, lab], i) => {
    const y = 1.85 + i * 1.32;
    box(s, 0.6, y, 6.25, 1.18, k === 3 ? { fill: CREAM } : {});
    T(s, n, { x: 0.82, y: y + 0.12, w: 4.4, h: 0.42, fontSize: 16, bold: true, color: ROYAL });
    T(s, v, { x: 0.82, y: y + 0.55, w: 4.5, h: 0.5, fontSize: 12.5, color: MUTED });
    for (let j = 0; j < 3; j++) rect(s, 5.45 + j * 0.44, y + 0.32, 0.38, 0.3, { fill: j < k ? ROYAL : WHITE, line: j < k ? undefined : GREY });
    T(s, lab, { x: 5.35, y: y + 0.68, w: 1.45, h: 0.3, fontSize: 10, color: MUTED, align: "center" });
  });
  T(s, "2022 meta-analyses (Schumann; Lundberg) · earlier 2012 analysis showed reductions in all three · mostly untrained or recreational participants, short studies",
    { x: 0.6, y: 5.85, w: 6.25, h: 0.75, fontSize: 10, color: MUTED });
  T(s, "WHY (POSSIBLE)", { x: 7.15, y: 1.45, w: 2.3, h: 0.3, fontSize: 11, bold: true, color: ROYAL, charSpacing: 2 });
  const mech = [["Fatigue", "FaBatteryQuarter"], ["Glycogen", "FaGasPump"], ["Volume", "FaLayerGroup"], ["Signaling", "FaProjectDiagram"]];
  for (let i = 0; i < mech.length; i++) {
    const [n, ic] = mech[i]; const y = 1.9 + i * 1.0;
    await iconDot(s, fa, ic, 7.15, y, 0.62, MID);
    T(s, n, { x: 7.9, y: y + 0.02, w: 1.5, h: 0.36, fontSize: 13.5, bold: true });
    if (n === "Signaling") T(s, "proposed", { x: 7.9, y: y + 0.36, w: 1.5, h: 0.28, fontSize: 10.5, italic: true, color: MUTED });
  }
  box(s, 9.6, 1.45, 3.1, 5.2, { fill: ROYAL });
  T(s, "WHAT TO DO", { x: 9.82, y: 1.6, w: 2.7, h: 0.3, fontSize: 11, bold: true, color: CYAN, charSpacing: 2 });
  const sol = ["Goal first", "Separate ≥3 h when explosive power matters (Schumann 2022)", "Manage endurance frequency & duration"];
  let sy = 2.1;
  for (const t of sol) {
    s.addImage({ data: await icon(fa, "FaCheckCircle", CYAN), x: 9.82, y: sy + 0.05, w: 0.32, h: 0.32 });
    const h = t.length > 30 ? 1.25 : 0.55;
    T(s, t, { x: 10.25, y: sy, w: 2.3, h, fontSize: 13, bold: true, color: WHITE });
    sy += h + 0.3;
  }
  T(s, "3 h is a starting point, not a guarantee", { x: 9.82, y: 5.85, w: 2.75, h: 0.6, fontSize: 10.5, italic: true, color: GREY });
  badges(s, ["Study", "Corrected"]);
}

// ================= 18. MYTHS =================
{
  const s = newSlide("Myths vs Reality", "PART 6 · LOCK IT IN");
  const myths = [
    ["Lactic acid causes the burn and DOMS", "Lactate is fuel and a marker; DOMS follows muscle damage", "Slide 8"],
    ["Energy systems switch on one by one", "All systems contribute all the time; intensity sets the dominant one", "Slide 11"],
    ["Fat burning starts after 20 minutes", "Fat is oxidized from the start; its share changes with intensity and duration", "Slide 10"],
    ["EPOC is the fat-loss secret", "EPOC is a modest add-on; energy used during the session matters most", "Slide 13"],
    ["Cardio kills your gains", "Strength and size are largely preserved; explosive power is most at risk", "Slide 17"],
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

// ================= 19. TAKEAWAYS + SCENARIOS =================
{
  const s = newSlide("Key Takeaways + Scenario Check", "PART 6 · LOCK IT IN");
  box(s, 0.6, 1.45, 3.7, 5.25, { fill: ROYAL });
  T(s, "6 RULES", { x: 0.82, y: 1.6, w: 3, h: 0.3, fontSize: 11, bold: true, color: CYAN, charSpacing: 3 });
  const rules = ["Intensity picks the system", "All systems always contribute", "PCr needs minutes, not seconds", "Lactate is fuel, not waste", "Rest ≠ work:rest ratio", "EPOC is a bonus, not the plan"];
  rules.forEach((r, i) => {
    const y = 2.05 + i * 0.75;
    oval(s, 0.82, y + 0.05, 0.4, 0.4, { fill: CREAM });
    T(s, String(i + 1), { x: 0.82, y: y + 0.05, w: 0.4, h: 0.4, align: "center", valign: "middle", fontSize: 13, bold: true, color: ROYAL });
    T(s, r, { x: 1.38, y, w: 2.8, h: 0.5, fontSize: 13.5, bold: true, valign: "middle", color: WHITE });
  });
  const cases = [
    ["A · Repeated sprints", "A footballer does 6-s sprints with 20 s rest. Power drops by sprint 4. Why, and what do you change?",
     "PCr only partly restored in 20 s, so power falls. Max speed: longer rest or fewer reps. Repeated-sprint ability: keep short rest, build aerobic fitness."],
    ["B · Heavy squats, short rest", "A client rests 45 s between 3RM squat sets “to keep the heart rate up.” What happens, and what do you advise?",
     "PCr stays low: lighter load, slower bar, more glycolysis. Strength goal: ~3–5 min rest; do conditioning separately."],
    ["C · Fat-loss client", "A client wants only “fat-burning zone” cardio and believes HIIT burns fat for 24 h. How do you explain it, and what do you program?",
     "Fat zone = fuel share, not fat loss. EPOC is modest. Program consistent total work, resistance training and nutrition."],
    ["D · Concurrent training", "A strength athlete wants 4 runs a week, right before squat sessions. What is the risk, and how do you schedule it?",
     "Same-session runs blunt explosive strength. Separate (≥3 h or other days) and manage run volume; 3 h is not a guarantee."],
  ];
  cases.forEach(([h, q, a], i) => {
    const x = 4.55 + (i % 2) * 4.12, y = 1.45 + Math.floor(i / 2) * 2.7;
    box(s, x, y, 3.98, 2.55, {});
    T(s, h, { x: x + 0.18, y: y + 0.12, w: 3.6, h: 0.36, fontSize: 13.5, bold: true, color: ROYAL });
    T(s, q, { x: x + 0.18, y: y + 0.5, w: 3.62, h: 1.08, fontSize: 12 });
    box(s, x + 0.15, y + 1.62, 3.68, 0.82, { fill: WHITE, line: DIM, dash: "dash", r: 0.08 });
    T(s, "Answer · click to reveal", { x: x + 0.15, y: y + 1.62, w: 3.68, h: 0.82, align: "center", valign: "middle", fontSize: 10, italic: true, color: DIM });
    s.addText(rich(a), { isTextBox: true, x: x + 0.15, y: y + 1.62, w: 3.68, h: 0.82, margin: [4, 6, 4, 6], fontSize: 10.5, color: INK, valign: "middle",
      fill: { color: CREAM }, line: { color: ROYAL, width: 1 }, objectName: "ANSWER_" + "ABCD"[i] });
  });
  badges(s, ["Study", "NSCA"]);
}

// ================= 20. REFERENCES (closing) =================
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
    list.forEach(([a, b, pend], i) => {
      runs.push({ text: a, options: { color: INK, breakLine: true } });
      runs.push({ text: b, options: { color: pend ? ROYAL : MUTED, bold: !!pend, breakLine: i < list.length - 1, paraSpaceAfter: 3 } });
    });
    T(s, runs, { x, y: 1.4, w, h: 5.5, fontSize: 9.5, valign: "top" });
  };
  col(refs.slice(0, 12), 0.6, 4.85); col(refs.slice(12), 5.6, 4.85);
  // closing brand panel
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
