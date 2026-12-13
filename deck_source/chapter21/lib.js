// Shared layout library: EBF (Evidence Based Fitness) brand system.
// Source: EBF "Brand Guidelines Presentation" (Google Drive, folder "Logo").
const pptxgen = require("pptxgenjs");
const path = require("path");
// Brand palette: White #FFFFFF, Cream #F9F1E8, Royal Blue #003B94, Light Grey #E1E5EA.
// Gradient stops sampled from the guidelines' logo-on-gradient page: #5CDFE6 → #2F95C9 → #003B94.
// Key names are kept from the previous build so renderers stay unchanged:
//   RED = the emphasis colour (now Royal Blue); BLUE = the secondary/contrast hue (accessible shade of #2F95C9).
const C = {
  BG: "FFFFFF", PANEL: "F1F3F6", PANEL2: "E1E5EA", EDGE: "C9D0DA", TXT: "1D2433", MUT: "4F5868", DIM: "7C8594",
  RED: "003B94", REDF: "F9F1E8", BLUE: "1F78AE", BLUEF: "E1E5EA",
  ROYAL: "003B94", CREAM: "F9F1E8", GREY: "E1E5EA", MID: "2F95C9", CYAN: "5CDFE6", WHITE: "FFFFFF",
};
const FONT = "Montserrat";
const BRAND = path.join(__dirname, "brand");
const LOGO_AR = 4998 / 1716; // blue logo, rendered from the vector source

// Montserrat lacks a few scientific glyphs: use true sub/superscript, and Arial only for the missing symbols.
const SUP = { "²": "2", "⁺": "+", "⁻": "-", "¹": "1", "ᵃ": "a", "ᵇ": "b" }, SUB = { "₂": "2", "₁": "1" };
const SYM = new Set(["→", "↔", "↑", "↓", "≈", "≥", "≤", "≠", "α", "β", "✓", "✕"]);
const ARROWS = new Set(["→", "↔", "↑", "↓"]);
function glyphLine(text, opts) {
  const runs = []; let buf = "", kind = "n";
  const flush = () => {
    if (!buf) return; const o = { ...opts };
    if (kind === "sup") o.superscript = true; if (kind === "sub") o.subscript = true;
    if (kind === "sym") { o.fontFace = "Arial"; if ([...buf].some((c) => ARROWS.has(c)) && o.fontSize) o.fontSize = Math.round(o.fontSize * 1.1 * 2) / 2; }
    runs.push({ text: buf, options: o }); buf = "";
  };
  for (const ch of text) {
    const k = SUP[ch] ? "sup" : SUB[ch] ? "sub" : SYM.has(ch) ? "sym" : "n";
    if (k !== kind) { flush(); kind = k; }
    buf += SUP[ch] || SUB[ch] || ch;
  }
  flush(); return runs;
}
// Accepts a string or a pptxgenjs run array; returns runs with glyph fixes and line breaks preserved.
function glyph(text, base = {}) {
  const src = typeof text === "string" ? [{ text, options: {} }] : text;
  const out = [];
  for (const r of src) {
    const { breakLine, paraSpaceAfter, ...rest } = r.options || {};
    const o = { ...base, ...rest };
    const lines = String(r.text).replace(/⇄/g, "↔").split("\n");
    lines.forEach((ln, i) => {
      let rr = glyphLine(ln, o); if (!rr.length) rr = [{ text: "", options: { ...o } }];
      if (i < lines.length - 1) rr[rr.length - 1].options.breakLine = true;
      out.push(...rr);
    });
    const last = out[out.length - 1].options;
    if (breakLine) last.breakLine = true; if (paraSpaceAfter) last.paraSpaceAfter = paraSpaceAfter;
  }
  return out;
}

function makeDeck() {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.title = "Program Design and Technique for Aerobic Endurance and Metabolic Training";
  pres.author = "EBF · Evidence Based Fitness";
  pres.company = "EBF · Evidence Based Fitness";
  pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
  const footer = [
    { image: { path: path.join(BRAND, "logo_blue.png"), x: 0.6, y: 6.98, w: 0.32 * LOGO_AR, h: 0.32 } },
    { line: { x: 0.6, y: 6.86, w: 12.13, h: 0, line: { color: C.GREY, width: 0.75 } } },
  ];
  const num = { x: 12.13, y: 7.0, w: 0.6, h: 0.28, fontFace: FONT, fontSize: 10, bold: true, color: C.ROYAL, align: "right", margin: 0 };
  pres.defineSlideMaster({
    title: "DARK", background: { color: C.BG },
    objects: [...footer, { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.55, w: 10.6, h: 0.75, fontFace: FONT, fontSize: 26, bold: true, color: C.ROYAL, align: "left", valign: "middle", margin: 0 }, text: "" } }],
    slideNumber: num,
  });
  pres.defineSlideMaster({ title: "PLAIN", background: { color: C.BG }, objects: [], slideNumber: { ...num, color: C.WHITE } });
  return pres;
}

function H(pres) {
  const T = (s, text, o = {}) => s.addText(glyph(text, o.fontSize ? { fontSize: o.fontSize } : {}), { isTextBox: true, margin: 0, color: C.TXT, fontSize: 14, valign: "top", fontFace: FONT, ...o });
  const box = (s, x, y, w, h, o = {}) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: o.r ?? 0.06, objectName: o.name,
    fill: { color: o.fill ?? C.PANEL, transparency: o.ft ?? 0 }, line: o.line ? { color: o.line, width: o.lw ?? 1, dashType: o.dash } : { type: "none" } });
  const rect = (s, x, y, w, h, o = {}) => s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, objectName: o.name,
    fill: o.fill ? { color: o.fill, transparency: o.ft ?? 0 } : { type: "none" }, line: o.line ? { color: o.line, width: o.lw ?? 1, dashType: o.dash } : { type: "none" } });
  const oval = (s, x, y, w, h, o = {}) => s.addShape(pres.shapes.OVAL, { x, y, w, h, name: o.name,
    fill: o.fill ? { color: o.fill, transparency: o.ft ?? 0 } : { type: "none" }, line: o.line ? { color: o.line, width: o.lw ?? 1, dashType: o.dash } : { type: "none" } });
  function line(s, x1, y1, x2, y2, color, width = 1.5, o = {}) {
    s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.max(Math.abs(x2 - x1), 0.001), h: Math.max(Math.abs(y2 - y1), 0.001),
      flipH: x2 < x1, flipV: y2 < y1, line: { color, width, dashType: o.dash, endArrowType: o.arrow || undefined, beginArrowType: o.begin } });
  }
  const arrow = (s, x1, y1, x2, y2, color = C.MUT, w = 1.75, o = {}) => line(s, x1, y1, x2, y2, color, w, { ...o, arrow: "triangle" });
  function curve(s, X, Y, W, Hh, fn, o = {}) {
    const n = o.n ?? 80, t0 = o.t0 ?? 0, t1 = o.t1 ?? 1; const pts = [];
    for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; const v = Math.max(0, Math.min(1, fn(t))); pts.push({ x: t * W, y: Hh - v * Hh }); }
    const points = o.area ? [{ x: t0 * W, y: Hh }, ...pts, { x: t1 * W, y: Hh }, { close: true }] : pts;
    s.addShape(pres.shapes.CUSTOM_GEOMETRY, { x: X, y: Y, w: W, h: Hh, points,
      fill: o.area ? { color: o.color, transparency: o.ft ?? 60 } : { type: "none" }, line: { color: o.lc ?? o.color, width: o.lw ?? 2.5, dashType: o.dash } });
  }
  function axes(s, X, Y, W, Hh, xl, yl) {
    line(s, X, Y + Hh, X + W, Y + Hh, C.MUT, 1.25); line(s, X, Y, X, Y + Hh, C.MUT, 1.25);
    if (xl) T(s, xl, { x: X, y: Y + Hh + 0.06, w: W, h: 0.3, fontSize: 10.5, color: C.MUT, align: "center" });
    if (yl) T(s, yl, { x: X - 1.6, y: Y + Hh / 2 - 0.17, w: 2.9, h: 0.34, rotate: 270, fontSize: 10.5, color: C.MUT, align: "center" });
  }
  // Pill = the oval/rounded "Voice & Tone" chip from the guidelines: outlined, or solid Royal Blue.
  function pill(s, text, x, y, w, h, color, o = {}) {
    box(s, x, y, w, h, { fill: o.fill ?? C.BG, line: color, lw: 0.75, r: h / 2 });
    T(s, text, { x, y, w, h, fontSize: o.fs ?? 10, bold: true, color: o.tc ?? color, align: "center", valign: "middle", charSpacing: o.cs ?? 0.5 });
  }
  const logo = (s, x, y, h, white) => s.addImage({ path: path.join(BRAND, white ? "logo_white.png" : "logo_blue.png"), x, y, w: h * (white ? 4810 / 1707 : LOGO_AR), h });
  return { T, box, rect, oval, line, arrow, curve, axes, pill, logo };
}

const TAGS = {
  ESTABLISHED: { c: C.ROYAL, t: "ESTABLISHED", solid: true },
  NSCA: { c: C.ROYAL, t: "NSCA CH. 21", solid: true },
  CALC: { c: C.MID, t: "WORKED EXAMPLE" },
  NOTE: { c: C.MID, t: "SOURCE NOTE" },
  TECH: { c: C.ROYAL, t: "TECHNIQUE", solid: true },
  PROPOSED: { c: C.BLUE, t: "PROPOSED MECHANISM" },
  DEBATED: { c: C.ROYAL, t: "DEBATED" },
  GUIDELINE: { c: C.MUT, t: "COACHING GUIDELINE" },
  TEXTBOOK: { c: C.MUT, t: "NSCA REFERENCE VALUES" },
  CONCEPT: { c: C.MUT, t: "CONCEPT" },
  ASSOCIATION: { c: C.BLUE, t: "ASSOCIATION, NOT CAUSATION" },
  ILLUSTRATIVE: { c: C.MUT, t: "ILLUSTRATIVE SCHEMATIC" },
};
module.exports = { C, FONT, makeDeck, H, TAGS, glyph };
