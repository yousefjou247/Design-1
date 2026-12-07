// Shared layout library for the Training Adaptations deck (dark theme, restrained red accents).
const pptxgen = require("pptxgenjs");
const C = {
  BG: "0F1115", PANEL: "1A1E26", PANEL2: "232835", EDGE: "323846", TXT: "F3F4F6", MUT: "A6ADB9", DIM: "707887",
  RED: "E0393E", REDF: "3A1517", BLUE: "86AECF", BLUEF: "1B2635",
};
const FONT = "Calibri";

function makeDeck() {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.title = "Training Adaptations: Anaerobic & Aerobic Training";
  pres.author = "Training Adaptations course";
  pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
  pres.defineSlideMaster({
    title: "DARK", background: { color: C.BG },
    objects: [{ placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.5, w: 10.4, h: 0.8, fontSize: 28, bold: true, color: C.TXT, valign: "middle", margin: 0 }, text: "" } }],
    slideNumber: { x: 12.25, y: 7.02, w: 0.5, h: 0.28, fontSize: 10, color: C.DIM, align: "right", margin: 0 },
  });
  pres.defineSlideMaster({ title: "PLAIN", background: { color: C.BG }, objects: [],
    slideNumber: { x: 12.25, y: 7.02, w: 0.5, h: 0.28, fontSize: 10, color: C.DIM, align: "right", margin: 0 } });
  return pres;
}

function H(pres) {
  const T = (s, text, o) => s.addText(text, { isTextBox: true, margin: 0, color: C.TXT, fontSize: 14, valign: "top", fontFace: FONT, ...o });
  const box = (s, x, y, w, h, o = {}) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: o.r ?? 0.08,
    fill: { color: o.fill ?? C.PANEL, transparency: o.ft ?? 0 }, line: o.line ? { color: o.line, width: o.lw ?? 1, dashType: o.dash } : { type: "none" } });
  const rect = (s, x, y, w, h, o = {}) => s.addShape(pres.shapes.RECTANGLE, { x, y, w, h,
    fill: o.fill ? { color: o.fill, transparency: o.ft ?? 0 } : { type: "none" }, line: o.line ? { color: o.line, width: o.lw ?? 1, dashType: o.dash } : { type: "none" } });
  const oval = (s, x, y, w, h, o = {}) => s.addShape(pres.shapes.OVAL, { x, y, w, h,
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
    if (xl) T(s, xl, { x: X, y: Y + Hh + 0.06, w: W, h: 0.3, fontSize: 11, color: C.MUT, align: "center" });
    if (yl) T(s, yl, { x: X - 1.6, y: Y + Hh / 2 - 0.17, w: 2.9, h: 0.34, rotate: 270, fontSize: 11, color: C.MUT, align: "center" });
  }
  function pill(s, text, x, y, w, h, color, o = {}) {
    box(s, x, y, w, h, { fill: o.fill ?? C.BG, line: color, lw: 1, r: h / 2 });
    T(s, text, { x, y, w, h, fontSize: o.fs ?? 10, bold: true, color: o.tc ?? color, align: "center", valign: "middle", charSpacing: o.cs ?? 1 });
  }
  return { T, box, rect, oval, line, arrow, curve, axes, pill };
}

const TAGS = {
  ESTABLISHED: { c: C.TXT, t: "ESTABLISHED" },
  PROPOSED: { c: C.BLUE, t: "PROPOSED MECHANISM" },
  DEBATED: { c: C.RED, t: "DEBATED" },
  GUIDELINE: { c: C.MUT, t: "COACHING GUIDELINE" },
  TEXTBOOK: { c: C.MUT, t: "TEXTBOOK VALUES · UNVERIFIED" },
  CONCEPT: { c: C.MUT, t: "CONCEPT" },
  ASSOCIATION: { c: C.BLUE, t: "ASSOCIATION, NOT CAUSATION" },
  ILLUSTRATIVE: { c: C.MUT, t: "ILLUSTRATIVE SCHEMATIC" },
};
module.exports = { C, FONT, makeDeck, H, TAGS };
