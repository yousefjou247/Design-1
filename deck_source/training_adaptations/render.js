// Slide renderers for the Training Adaptations deck.
const { C, FONT, H, TAGS } = require("./lib.js");
const { NUM } = require("./refs.js");

module.exports = function (pres) {
  const h = H(pres);
  const { T, box, rect, oval, line, arrow, pill } = h;
  let sectionLabel = "";

  // **bold**  !!red bold!!  ~~muted~~
  function rich(str, base = {}) {
    const out = []; const re = /(\*\*[^*]+\*\*|!![^!]+!!|~~[^~]+~~)/g; let last = 0, m;
    while ((m = re.exec(str))) {
      if (m.index > last) out.push({ text: str.slice(last, m.index), options: { ...base } });
      const t = m[0];
      if (t.startsWith("**")) out.push({ text: t.slice(2, -2), options: { ...base, bold: true } });
      else if (t.startsWith("!!")) out.push({ text: t.slice(2, -2), options: { ...base, bold: true, color: C.RED } });
      else out.push({ text: t.slice(2, -2), options: { ...base, color: C.MUT } });
      last = m.index + t.length;
    }
    if (last < str.length) out.push({ text: str.slice(last), options: { ...base } });
    return out.length ? out : [{ text: "", options: base }];
  }
  const plain = (s) => s.replace(/\*\*|!!|~~/g, "");
  function estH(text, w, fs) {
    const cpl = Math.max(8, (w * 72) / (fs * 0.5));
    const lines = plain(text).split("\n").reduce((a, p) => a + Math.max(1, Math.ceil(p.length / cpl)), 0);
    return (lines * fs * 1.22) / 72;
  }
  function bullets(s, items, x, y, w, o = {}) {
    const fs = o.fs ?? 15, gap = o.gap ?? 0.14;
    for (const it of items) {
      const hh = estH(it, w - 0.28, fs) + 0.04;
      rect(s, x, y + (fs * 0.62) / 72 - 0.035, 0.07, 0.07, { fill: o.dot ?? C.RED });
      T(s, rich(it), { x: x + 0.24, y, w: w - 0.24, h: hh, fontSize: fs, color: o.color ?? C.TXT });
      y += hh + gap;
    }
    return y;
  }
  function textBlock(s, text, x, y, w, o = {}) {
    const fs = o.fs ?? 15; const hh = estH(text, w, fs) + 0.05;
    T(s, rich(text), { x, y, w, h: hh, fontSize: fs, color: o.color ?? C.TXT, bold: o.bold, italic: o.italic, align: o.align });
    return y + hh;
  }
  function tags(s, list = []) {
    let x = 12.73;
    for (let i = list.length - 1; i >= 0; i--) {
      const t = TAGS[list[i]]; const w = 0.3 + t.t.length * 0.072; x -= w;
      pill(s, t.t, x, 0.2, w, 0.27, t.c, { fs: 8.5 }); x -= 0.1;
    }
  }
  function refsLine(s, keys = []) {
    if (!keys.length) return;
    const nums = keys.map((k) => { if (!NUM[k]) throw new Error("ref " + k); return NUM[k]; }).sort((a, b) => a - b);
    T(s, "References: [" + nums.join(", ") + "]", { x: 0.6, y: 6.72, w: 8, h: 0.25, fontSize: 10, color: C.DIM });
  }
  function frame(spec, master = "DARK") {
    const s = pres.addSlide({ masterName: master });
    if (spec.title) s.addText(spec.title, { placeholder: "title" });
    T(s, sectionLabel, { x: 0.6, y: 0.2, w: 7, h: 0.28, fontSize: 10.5, bold: true, color: C.RED, charSpacing: 3 });
    T(s, "Training Adaptations · Anaerobic & Aerobic Training", { x: 0.6, y: 7.02, w: 6, h: 0.28, fontSize: 10, color: C.DIM });
    tags(s, spec.tags); refsLine(s, spec.refs);
    if (spec.notes) s.addNotes(spec.notes);
    return s;
  }
  function apply(s, text, y = 5.88) {
    box(s, 0.6, y, 12.1, 0.72, { fill: C.PANEL, line: C.RED, lw: 1 });
    T(s, [{ text: "COACH'S TAKE   ", options: { bold: true, color: C.RED, charSpacing: 2, fontSize: 11 } }, ...rich(text, { fontSize: 14 })],
      { x: 0.85, y, w: 11.7, h: 0.72, valign: "middle", fontSize: 14 });
  }

  const R = {};
  R.section = (label) => { sectionLabel = label; };
  R.divider = (spec) => {
    const s = pres.addSlide({ masterName: "PLAIN" });
    T(s, "SECTION " + spec.num, { x: 0.8, y: 1.3, w: 6, h: 0.4, fontSize: 14, bold: true, color: C.RED, charSpacing: 4 });
    T(s, spec.title, { x: 0.8, y: 1.8, w: 7.2, h: 2.2, fontSize: 38, bold: true, color: C.TXT, valign: "top" });
    if (spec.sub) T(s, spec.sub, { x: 0.8, y: 4.15, w: 6.8, h: 0.9, fontSize: 16, color: C.MUT });
    box(s, 8.4, 1.3, 4.3, 4.9, { fill: C.PANEL });
    T(s, "YOU WILL BE ABLE TO", { x: 8.7, y: 1.55, w: 3.8, h: 0.3, fontSize: 11, bold: true, color: C.RED, charSpacing: 2 });
    bullets(s, spec.objectives, 8.7, 2.0, 3.75, { fs: 14, gap: 0.2 });
    T(s, String(spec.num).padStart(2, "0"), { x: 0.8, y: 5.4, w: 3, h: 1.4, fontSize: 80, bold: true, color: C.PANEL2 });
    T(s, "Training Adaptations · Anaerobic & Aerobic Training", { x: 0.6, y: 7.02, w: 6, h: 0.28, fontSize: 10, color: C.DIM });
    return s;
  };
  R.split = (spec) => {
    const s = frame(spec);
    const bottom = spec.apply ? 5.7 : 6.55;
    let y = 1.5; const w = spec.textW ?? 6.3;
    if (spec.lead) y = textBlock(s, spec.lead, 0.6, y, w, { fs: 17, bold: true }) + 0.18;
    if (spec.points) y = bullets(s, spec.points, 0.6, y, w, { fs: spec.fs ?? 15 });
    if (spec.visual) spec.visual(s, 0.6 + w + 0.4, 1.5, 12.7 - (0.6 + w + 0.4), bottom - 1.5);
    if (spec.apply) apply(s, spec.apply);
    s._yEnd = y; return s;
  };
  R.full = (spec) => {
    const s = frame(spec);
    const bottom = spec.apply ? 5.7 : 6.55;
    let y = 1.5;
    if (spec.lead) y = textBlock(s, spec.lead, 0.6, y, 12.1, { fs: 16, bold: true }) + 0.15;
    if (spec.visual) spec.visual(s, 0.6, y, 12.1, bottom - y);
    if (spec.apply) apply(s, spec.apply);
    return s;
  };
  R.cols = (spec) => {
    const s = frame(spec);
    const n = spec.cols.length, gap = 0.25, top = spec.lead ? 2.15 : 1.5, bottom = spec.apply ? 5.7 : 6.5;
    if (spec.lead) textBlock(s, spec.lead, 0.6, 1.5, 12.1, { fs: 16, bold: true });
    const w = (12.1 - gap * (n - 1)) / n;
    spec.cols.forEach((c, i) => {
      const x = 0.6 + i * (w + gap);
      box(s, x, top, w, bottom - top, { fill: c.fill ?? C.PANEL, line: c.line });
      T(s, c.h, { x: x + 0.22, y: top + 0.16, w: w - 0.44, h: 0.42, fontSize: 17, bold: true, color: c.hc ?? C.TXT });
      if (c.sub) T(s, c.sub, { x: x + 0.22, y: top + 0.56, w: w - 0.44, h: 0.3, fontSize: 11.5, color: C.MUT });
      bullets(s, c.items, x + 0.22, top + (c.sub ? 0.98 : 0.72), w - 0.44, { fs: c.fs ?? spec.fs ?? 14, gap: 0.12, dot: c.dot });
    });
    if (spec.apply) apply(s, spec.apply);
    return s;
  };
  R.table = (spec) => {
    const s = frame(spec);
    let y = 1.5;
    if (spec.lead) y = textBlock(s, spec.lead, 0.6, y, 12.1, { fs: 15, bold: true }) + 0.12;
    const fs = spec.fs ?? 12.5;
    const head = spec.headers.map((t) => ({ text: t, options: { bold: true, color: C.TXT, fill: { color: C.PANEL2 }, fontSize: fs } }));
    const body = spec.rows.map((r, ri) => r.map((t, ci) => ({ text: rich(String(t), { fontSize: fs, color: ci === 0 ? C.TXT : C.TXT }), options: { bold: ci === 0, fill: { color: ri % 2 ? C.BG : C.PANEL }, fontSize: fs } })));
    s.addTable([head, ...body], { x: 0.6, y, w: 12.1, colW: spec.colW, fontFace: FONT, color: C.TXT, border: { type: "solid", pt: 0.5, color: C.EDGE }, valign: "middle", margin: 0.06, rowH: spec.rowH ?? 0.36 });
    if (spec.note) T(s, rich(spec.note), { x: 0.6, y: spec.noteY ?? 5.35, w: 12.1, h: 0.45, fontSize: 11.5, color: C.MUT, italic: true });
    if (spec.apply) apply(s, spec.apply);
    return s;
  };
  R.summary = (spec) => {
    const s = frame({ ...spec, title: spec.title ?? "Section Summary" });
    box(s, 0.6, 1.5, 6.6, 5.05, {});
    T(s, "KEY PHYSIOLOGY", { x: 0.85, y: 1.68, w: 5, h: 0.3, fontSize: 11, bold: true, color: C.RED, charSpacing: 2 });
    bullets(s, spec.physiology, 0.85, 2.1, 6.1, { fs: 14 });
    box(s, 7.45, 1.5, 5.25, 5.05, { fill: C.PANEL, line: C.RED });
    T(s, "COACHING TAKEAWAYS", { x: 7.7, y: 1.68, w: 4.5, h: 0.3, fontSize: 11, bold: true, color: C.RED, charSpacing: 2 });
    bullets(s, spec.coaching, 7.7, 2.1, 4.8, { fs: 14 });
    return s;
  };
  R.chart = (spec) => {
    const s = frame(spec);
    const bottom = spec.apply ? 5.7 : 6.55;
    let y = 1.5; const w = spec.textW ?? 5.4;
    if (spec.lead) y = textBlock(s, spec.lead, 0.6, y, w, { fs: 16, bold: true }) + 0.15;
    if (spec.points) bullets(s, spec.points, 0.6, y, w, { fs: spec.fs ?? 14 });
    const cx = 0.6 + w + 0.35, cw = 12.7 - cx;
    box(s, cx, 1.5, cw, bottom - 1.5, {});
    const ch = spec.chart;
    s.addChart(pres.charts.BAR, ch.series.map((se) => ({ name: se.name, labels: ch.labels, values: se.values })), {
      x: cx + 0.1, y: 1.6, w: cw - 0.2, h: bottom - 1.75, barDir: ch.dir ?? "col", barGapWidthPct: 60,
      chartColors: ch.colors ?? [C.RED, C.BLUE, C.MUT], showValue: true, dataLabelColor: C.TXT, dataLabelFontSize: 10, dataLabelFontFace: "+mn-lt",
      dataLabelFormatCode: ch.fmt ?? "General", dataLabelPosition: ch.pos ?? "outEnd",
      catAxisLabelColor: C.MUT, valAxisLabelColor: C.MUT, catAxisLabelFontSize: 10.5, valAxisLabelFontSize: 10, catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt",
      valGridLine: { color: C.EDGE, size: 0.5 }, catGridLine: { style: "none" }, catAxisLineColor: C.EDGE, valAxisLineShow: false,
      showLegend: ch.series.length > 1, legendPos: "b", legendColor: C.MUT, legendFontSize: 10, legendFontFace: "+mn-lt",
      showTitle: true, title: ch.title, titleColor: C.TXT, titleFontSize: 12, titleFontFace: "+mn-lt",
      valAxisMinVal: ch.min, valAxisMaxVal: ch.max, valAxisTitle: ch.unit, showValAxisTitle: !!ch.unit, valAxisTitleColor: C.MUT, valAxisTitleFontSize: 10,
    });
    if (spec.apply) apply(s, spec.apply);
    return s;
  };
  R.scenario = (spec) => {
    const s = frame(spec);
    box(s, 0.6, 1.5, 6.0, 5.05, {});
    T(s, "SCENARIO", { x: 0.85, y: 1.68, w: 4, h: 0.3, fontSize: 11, bold: true, color: C.RED, charSpacing: 2 });
    let y = textBlock(s, spec.scenario, 0.85, 2.05, 5.5, { fs: 15 }) + 0.2;
    T(s, "QUESTIONS", { x: 0.85, y, w: 4, h: 0.3, fontSize: 11, bold: true, color: C.MUT, charSpacing: 2 });
    bullets(s, spec.questions, 0.85, y + 0.38, 5.5, { fs: 14 });
    box(s, 6.85, 1.5, 5.85, 5.05, { fill: C.PANEL, line: C.RED });
    T(s, "REASONING", { x: 7.1, y: 1.68, w: 4, h: 0.3, fontSize: 11, bold: true, color: C.RED, charSpacing: 2 });
    bullets(s, spec.answers, 7.1, 2.05, 5.4, { fs: 13.5 });
    return s;
  };
  return { R, h, rich, bullets, textBlock, frame, estH };
};
