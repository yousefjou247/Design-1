// Diagram library (native, editable shapes). Each returns fn(s, x, y, w, h).
const { C } = require("./lib.js");
module.exports = function (pres, h, rich) {
  const { T, box, rect, oval, line, arrow, curve, axes, pill } = h;
  const V = {};
  const tag = (s, x, y, txt = "ILLUSTRATIVE") => pill(s, txt, x, y, 0.32 + txt.length * 0.072, 0.26, C.DIM, { fs: 8.5 });

  V.flowH = (steps, o = {}) => (s, x, y, w, hh) => {
    const n = steps.length, gap = 0.38, bw = (w - gap * (n - 1)) / n, bh = o.bh ?? Math.min(hh, 1.9);
    const yy = y + (hh - bh) / 2;
    steps.forEach((st, i) => {
      const bx = x + i * (bw + gap); const hot = st.hot;
      box(s, bx, yy, bw, bh, { fill: hot ? C.REFF ?? C.PANEL2 : C.PANEL2, line: hot ? C.RED : C.EDGE });
      T(s, rich(st.h), { x: bx + 0.12, y: yy + 0.12, w: bw - 0.24, h: 0.5, fontSize: o.hfs ?? 14, bold: true, color: hot ? C.RED : C.TXT, align: "center" });
      if (st.t) T(s, rich(st.t), { x: bx + 0.12, y: yy + 0.62, w: bw - 0.24, h: bh - 0.7, fontSize: o.tfs ?? 11.5, color: C.MUT, align: "center" });
      if (i < n - 1) arrow(s, bx + bw + 0.04, yy + bh / 2, bx + bw + gap - 0.04, yy + bh / 2, C.MUT, 1.75);
    });
  };
  V.flowV = (steps, o = {}) => (s, x, y, w, hh) => {
    const n = steps.length, gap = 0.22, bh = (hh - gap * (n - 1)) / n;
    steps.forEach((st, i) => {
      const by = y + i * (bh + gap); const hot = st.hot;
      box(s, x, by, w, bh, { fill: C.PANEL2, line: hot ? C.RED : C.EDGE });
      T(s, rich(st.h), { x: x + 0.18, y: by, w: w * 0.42, h: bh, fontSize: o.hfs ?? 13.5, bold: true, color: hot ? C.RED : C.TXT, valign: "middle" });
      if (st.t) T(s, rich(st.t), { x: x + w * 0.42 + 0.1, y: by, w: w * 0.58 - 0.25, h: bh, fontSize: o.tfs ?? 11.5, color: C.MUT, valign: "middle" });
      if (i < n - 1) arrow(s, x + w / 2, by + bh + 0.02, x + w / 2, by + bh + gap - 0.02, C.MUT, 1.5);
    });
  };
  V.stats = (cards, o = {}) => (s, x, y, w, hh) => {
    const cols = o.cols ?? 2, rows = Math.ceil(cards.length / cols), gap = 0.2;
    const cw = (w - gap * (cols - 1)) / cols, ch = (hh - gap * (rows - 1)) / rows;
    cards.forEach((c, i) => {
      const cx = x + (i % cols) * (cw + gap), cy = y + Math.floor(i / cols) * (ch + gap);
      box(s, cx, cy, cw, ch, { fill: C.PANEL2 });
      T(s, c.v, { x: cx + 0.2, y: cy + 0.12, w: cw - 0.4, h: ch * 0.5, fontSize: o.vfs ?? 30, bold: true, color: c.red === false ? C.TXT : C.RED, valign: "middle" });
      T(s, rich(c.l), { x: cx + 0.2, y: cy + ch * 0.55, w: cw - 0.4, h: ch * 0.42, fontSize: o.lfs ?? 12, color: C.MUT });
    });
  };
  V.atp = () => (s, x, y, w, hh) => {
    box(s, x, y, w, 1.0, { fill: C.PANEL2, line: C.EDGE });
    T(s, [{ text: "ATP + H₂O  ", options: { color: C.RED, bold: true } }, { text: "→  ADP + Pi + H⁺ + energy", options: { bold: true } }], { x, y, w, h: 1.0, align: "center", valign: "middle", fontSize: 20 });
    const rows = [["Myosin ATPase", "cross-bridge cycling → contraction"], ["Ca²⁺ ATPase", "pumps calcium back → relaxation"], ["Na⁺/K⁺ ATPase", "restores membrane potential → excitability"]];
    const ry = y + 1.25, rh = (hh - 1.25 - 0.3) / 3;
    rows.forEach(([a, b], i) => {
      box(s, x, ry + i * (rh + 0.15), w, rh, { fill: C.PANEL });
      T(s, a, { x: x + 0.2, y: ry + i * (rh + 0.15), w: 2.0, h: rh, fontSize: 13.5, bold: true, valign: "middle" });
      T(s, b, { x: x + 2.25, y: ry + i * (rh + 0.15), w: w - 2.4, h: rh, fontSize: 12.5, color: C.MUT, valign: "middle" });
    });
  };
  V.pcr = () => (s, x, y, w, hh) => {
    const X = x + 0.5, Y = y + 0.3, W = w - 0.7, Hh = hh - 0.8;
    const g = (t) => 0.15 + 0.85 * (1 - 0.5 * Math.exp(-t / 0.055) - 0.5 * Math.exp(-t / 0.42));
    rect(s, X, Y, W * 0.2, Hh, { fill: C.RED, ft: 88 });
    T(s, "fast phase\nt½ ~21–22 s", { x: X + 0.06, y: Y + 0.05, w: 1.3, h: 0.5, fontSize: 10.5, bold: true, color: C.RED });
    T(s, "slow phase  t½ >170 s", { x: X + W * 0.22, y: Y + Hh - 0.5, w: 2.4, h: 0.3, fontSize: 10.5, bold: true, color: C.MUT });
    curve(s, X, Y, W, Hh, g, { color: C.TXT, lw: 3 });
    axes(s, X, Y, W, Hh, "Recovery time →", "PCr restored");
    tag(s, x + w - 1.65, y);
  };
  V.glyco = () => (s, x, y, w, hh) => {
    const my = y + hh * 0.45, bw = 1.2;
    box(s, x, my - 0.9, bw, 0.7, { fill: C.PANEL2, line: C.EDGE }); T(s, "Glucose\n(net 2 ATP)", { x, y: my - 0.9, w: bw, h: 0.7, fontSize: 11, bold: true, align: "center", valign: "middle" });
    box(s, x, my + 0.2, bw, 0.7, { fill: C.PANEL2, line: C.EDGE }); T(s, "Glycogen\n(net 3 ATP)", { x, y: my + 0.2, w: bw, h: 0.7, fontSize: 11, bold: true, align: "center", valign: "middle" });
    const sx = x + bw + 0.25, sw = 1.35;
    arrow(s, x + bw, my - 0.55, sx, my - 0.05); arrow(s, x + bw, my + 0.55, sx, my + 0.05);
    box(s, sx, my - 0.4, sw, 0.8, { fill: C.PANEL, line: C.EDGE }); T(s, "10 steps\nPFK = key\nregulator", { x: sx, y: my - 0.4, w: sw, h: 0.8, fontSize: 10.5, align: "center", valign: "middle", color: C.MUT });
    arrow(s, sx + sw, my, sx + sw + 0.22, my);
    const px = sx + sw + 0.24; oval(s, px, my - 0.47, 0.94, 0.94, { fill: C.PANEL2, line: C.TXT, lw: 1.5 }); T(s, "Pyruvate", { x: px, y: my - 0.47, w: 0.94, h: 0.94, fontSize: 10.5, bold: true, align: "center", valign: "middle" });
    const ex = px + 1.2, ew = x + w - ex;
    arrow(s, px + 0.94, my - 0.25, ex, my - 0.85, C.RED); arrow(s, px + 0.94, my + 0.25, ex, my + 0.85, C.BLUE);
    box(s, ex, my - 1.4, ew, 0.95, { fill: C.PANEL2, line: C.RED }); T(s, [{ text: "Lactate", options: { bold: true, color: C.RED, breakLine: true } }, { text: "when glycolytic rate exceeds mitochondrial uptake", options: { color: C.MUT, fontSize: 10 } }], { x: ex + 0.1, y: my - 1.4, w: ew - 0.2, h: 0.95, fontSize: 12.5, valign: "middle" });
    box(s, ex, my + 0.45, ew, 0.95, { fill: C.PANEL2, line: C.BLUE }); T(s, [{ text: "Acetyl-CoA", options: { bold: true, color: C.BLUE, breakLine: true } }, { text: "enters mitochondria (oxidative)", options: { color: C.MUT, fontSize: 10 } }], { x: ex + 0.1, y: my + 0.45, w: ew - 0.2, h: 0.95, fontSize: 12.5, valign: "middle" });
  };
  V.continuum = () => (s, x, y, w, hh) => {
    const X = x + 0.45, Y = y + 0.35, W = w - 0.6, Hh = hh - 0.85;
    const r = (t) => 0.92 * Math.exp(-t / 0.09) + 0.04, a = (t) => 0.72 * Math.exp(-Math.pow((t - 0.2) / 0.14, 2)) + 0.05, o = (t) => 0.13 + 0.8 * (1 - Math.exp(-t / 0.3));
    const sum = (t) => r(t) + a(t) + o(t);
    curve(s, X, Y, W, Hh, (t) => o(t) / sum(t), { area: true, color: C.BLUE, ft: 55 });
    curve(s, X, Y, W, Hh, (t) => a(t) / sum(t), { area: true, color: C.MUT, ft: 55 });
    curve(s, X, Y, W, Hh, (t) => r(t) / sum(t), { area: true, color: C.RED, ft: 45 });
    axes(s, X, Y, W, Hh, "Time into a maximal effort →", "Share of ATP");
    [["Phosphagen", C.RED], ["Glycolytic", C.MUT], ["Oxidative", C.BLUE]].forEach(([n, c], i) => { rect(s, X + 0.1 + i * 1.6, y + 0.05, 0.22, 0.14, { fill: c }); T(s, n, { x: X + 0.38 + i * 1.6, y: y - 0.02, w: 1.2, h: 0.28, fontSize: 10.5, color: C.MUT }); });
    tag(s, x + w - 1.65, y + Hh + 0.75 - 0.3);
  };
  V.neural = () => V.flowV([{ h: "Motor cortex", t: "voluntary command (central drive)" }, { h: "Corticospinal tract", t: "descending pathway" }, { h: "Spinal α-motor neuron", t: "excitability can change with training" }, { h: "Muscle fibers", t: "one motor neuron + its fibers = a motor unit", hot: true }]);
  V.size = () => (s, x, y, w, hh) => {
    const X = x + 0.3, base = y + hh - 0.7;
    const units = [0.32, 0.42, 0.55, 0.7, 0.88, 1.08];
    let cx = X;
    units.forEach((d, i) => {
      const hot = i >= 4;
      oval(s, cx, base - d, d, d, { fill: hot ? C.RED : C.PANEL2, ft: hot ? 25 : 0, line: hot ? C.RED : C.MUT, lw: 1.25 });
      cx += d + 0.22;
    });
    arrow(s, X, base + 0.25, X + w - 0.6, base + 0.25, C.TXT, 2);
    T(s, "Force demand / effort →", { x: X, y: base + 0.32, w: w - 0.6, h: 0.3, fontSize: 11, color: C.MUT, align: "center" });
    T(s, "Small, low-threshold\n(mostly Type I) first", { x: X - 0.1, y: y + 0.05, w: 2.4, h: 0.55, fontSize: 11.5, color: C.MUT });
    T(s, "Large, high-threshold\n(Type II) added last", { x: X + w - 2.9, y: y + 0.05, w: 2.6, h: 0.55, fontSize: 11.5, bold: true, color: C.RED, align: "right" });
  };
  V.rate = () => (s, x, y, w, hh) => {
    const rows = [["Low firing rate", 6, C.MUT, "lower force"], ["High firing rate", 16, C.RED, "higher force, faster RFD"]];
    rows.forEach(([lab, n, c, res], i) => {
      const ry = y + 0.25 + i * (hh / 2);
      T(s, lab, { x, y: ry, w: 2.2, h: 0.3, fontSize: 12.5, bold: true, color: c });
      const lx = x, lw = w - 2.2, by = ry + 0.95;
      line(s, lx, by, lx + lw, by, C.EDGE, 1);
      for (let k = 0; k < n; k++) { const px = lx + 0.2 + k * ((lw - 0.4) / n); line(s, px, by, px, by - 0.55, c, 2); }
      T(s, "→ " + res, { x: lx + lw + 0.15, y: by - 0.45, w: 2.05, h: 0.5, fontSize: 11.5, color: c, bold: i === 1 });
    });
    T(s, "Each line = one action potential", { x, y: y + hh - 0.3, w: w, h: 0.28, fontSize: 10, color: C.DIM, italic: true });
  };
  V.crossEd = () => V.stats([{ v: "+7.8%", l: "pooled strength gain in the **untrained** opposite limb (95% CI 4.1–11.6%)" }, { v: "~35%", l: "of the gain seen in the **trained** limb" }, { v: "−2.7 to 21.6%", l: "range across individual studies", red: false }, { v: "13 / 17", l: "studies pooled / eligible (RCTs, ≥50% MVC, ≥2 wk)", red: false }], { cols: 2, vfs: 26 });
  V.timeCourse = () => (s, x, y, w, hh) => {
    const X = x + 0.45, Y = y + 0.3, W = w - 0.6, Hh = hh - 0.8;
    curve(s, X, Y, W, Hh, (t) => 0.85 - 0.55 * t, { color: C.BLUE, lw: 3 });
    curve(s, X, Y, W, Hh, (t) => 0.15 + 0.55 * t, { color: C.RED, lw: 3 });
    axes(s, X, Y, W, Hh, "Weeks of training →", "Contribution to strength gain");
    T(s, "Neural factors", { x: X + 0.15, y: Y + 0.05, w: 2, h: 0.3, fontSize: 12, bold: true, color: C.BLUE });
    T(s, "Muscle size", { x: X + W - 1.6, y: Y + 0.15, w: 1.5, h: 0.3, fontSize: 12, bold: true, color: C.RED, align: "right" });
    tag(s, x + w - 1.65, Y + Hh - 0.35);
  };
  V.fiber = () => (s, x, y, w, hh) => {
    const labs = ["Type I", "Type IIa", "Type IIx"], bw = (w - 0.6) / 3, by = y + hh * 0.3;
    labs.forEach((l, i) => { box(s, x + i * (bw + 0.3), by, bw, 0.9, { fill: i === 2 ? C.PANEL2 : C.PANEL2, line: i === 1 ? C.RED : C.EDGE }); T(s, l, { x: x + i * (bw + 0.3), y: by, w: bw, h: 0.9, fontSize: 16, bold: true, align: "center", valign: "middle", color: i === 1 ? C.RED : C.TXT }); });
    T(s, "slow · oxidative", { x, y: by + 0.95, w: bw, h: 0.3, fontSize: 11, color: C.MUT, align: "center" });
    T(s, "fast · glycolytic", { x: x + 2 * (bw + 0.3), y: by + 0.95, w: bw, h: 0.3, fontSize: 11, color: C.MUT, align: "center" });
    arrow(s, x + 2 * (bw + 0.3) + bw / 2, by - 0.1, x + 1 * (bw + 0.3) + bw / 2, by - 0.1, C.RED, 2.5);
    T(s, "Training: IIx → IIa", { x: x + bw + 0.3, y: by - 0.62, w: bw * 2, h: 0.35, fontSize: 13, bold: true, color: C.RED, align: "center" });
    T(s, "Pure Type I ↔ Type II conversion is not seen with typical training", { x, y: by + 1.5, w, h: 0.6, fontSize: 12, color: C.MUT, align: "center", italic: true });
  };
  V.penn = () => (s, x, y, w, hh) => {
    const bw = (w - 0.4) / 2;
    [["Before", 0.38, 6], ["After", 0.5, 8]].forEach(([lab, ang, n], i) => {
      const bx = x + i * (bw + 0.4), by = y + 0.45, bh = hh - 1.0;
      box(s, bx, by, bw, bh, { fill: C.PANEL2, line: C.EDGE });
      line(s, bx + 0.15, by + 0.2, bx + bw - 0.15, by + 0.2, C.MUT, 2); line(s, bx + 0.15, by + bh - 0.2, bx + bw - 0.15, by + bh - 0.2, C.MUT, 2);
      for (let k = 0; k < n; k++) { const fx = bx + 0.3 + k * ((bw - 0.9) / n); const dx = (bh - 0.4) * Math.tan(ang); line(s, fx, by + bh - 0.2, Math.min(fx + dx, bx + bw - 0.15), by + 0.2, i ? C.RED : C.TXT, 2); }
      T(s, lab, { x: bx, y: y, w: bw, h: 0.35, fontSize: 13, bold: true, align: "center", color: i ? C.RED : C.TXT });
    });
    T(s, "Schematic: larger pennation angle packs more fibers in parallel", { x, y: y + hh - 0.45, w, h: 0.35, fontSize: 10.5, color: C.DIM, align: "center", italic: true });
  };
  V.timeline = () => (s, x, y, w, hh) => {
    const rows = [["Nervous system", 0.18, "days–weeks"], ["Muscle size", 0.35, "weeks"], ["Tendon", 0.65, "months"], ["Bone (BMD)", 0.95, "≥ ~6 months (textbook)"]];
    const lx = x + 2.0, lw = w - 2.2, rh = (hh - 0.6) / 4;
    rows.forEach(([n, f, lab], i) => {
      const ry = y + i * rh + 0.1;
      T(s, n, { x, y: ry, w: 1.9, h: rh * 0.7, fontSize: 13, bold: true, valign: "middle" });
      rect(s, lx, ry + rh * 0.2, lw, rh * 0.3, { fill: C.PANEL2 }); rect(s, lx, ry + rh * 0.2, lw * f, rh * 0.3, { fill: i >= 2 ? C.RED : C.MUT });
      T(s, lab, { x: lx, y: ry + rh * 0.5, w: lw, h: 0.28, fontSize: 10.5, color: C.MUT });
    });
    tag(s, x + w - 1.65, y + hh - 0.3);
  };
  V.synovial = () => V.flowH([{ h: "Load", t: "joint compression squeezes fluid out of cartilage" }, { h: "Unload", t: "fluid and nutrients drawn back in" }, { h: "Nutrition", t: "avascular cartilage relies on this diffusion", hot: true }], { bh: 1.8 });
  V.hearts = () => (s, x, y, w, hh) => {
    const bw = (w - 0.4) / 3;
    [["Control", 0.36, 0.95, C.MUT], ["Strength-trained", 0.44, 0.88, C.RED], ["Endurance-trained", 0.39, 1.1, C.BLUE]].forEach(([n, rwt, cav, c], i) => {
      const cx = x + i * (bw + 0.2) + bw / 2, cy = y + hh * 0.45, outer = 1.55 + (i === 2 ? 0.25 : i === 1 ? 0.1 : 0);
      oval(s, cx - outer / 2, cy - outer / 2, outer, outer, { fill: c, ft: 35 });
      const inner = outer * cav * (1 - rwt);
      oval(s, cx - inner / 2, cy - inner / 2, inner, inner, { fill: C.BG });
      T(s, n, { x: cx - bw / 2, y: cy + outer / 2 + 0.1, w: bw, h: 0.3, fontSize: 12.5, bold: true, align: "center", color: c });
      T(s, "relative wall thickness " + rwt.toFixed(2), { x: cx - bw / 2, y: cy + outer / 2 + 0.38, w: bw, h: 0.28, fontSize: 10.5, align: "center", color: C.MUT });
    });
    T(s, "Schematic (not to scale); values: Pluim 2000 meta-analysis", { x, y: y + hh - 0.3, w, h: 0.28, fontSize: 10, color: C.DIM, align: "center", italic: true });
  };
  V.ampk = () => (s, x, y, w, hh) => {
    const bw = (w - 0.8) / 2;
    box(s, x, y + 0.1, bw, 0.75, { fill: C.PANEL2, line: C.EDGE }); T(s, "Resistance exercise", { x, y: y + 0.1, w: bw, h: 0.75, fontSize: 13, bold: true, align: "center", valign: "middle" });
    box(s, x + bw + 0.8, y + 0.1, bw, 0.75, { fill: C.PANEL2, line: C.EDGE }); T(s, "Endurance exercise", { x: x + bw + 0.8, y: y + 0.1, w: bw, h: 0.75, fontSize: 13, bold: true, align: "center", valign: "middle" });
    arrow(s, x + bw / 2, y + 0.85, x + bw / 2, y + 1.35); arrow(s, x + bw * 1.5 + 0.8, y + 0.85, x + bw * 1.5 + 0.8, y + 1.35);
    box(s, x, y + 1.4, bw, 0.75, { fill: C.PANEL2, line: C.RED }); T(s, "mTORC1 → protein synthesis", { x, y: y + 1.4, w: bw, h: 0.75, fontSize: 12.5, bold: true, align: "center", valign: "middle", color: C.RED });
    box(s, x + bw + 0.8, y + 1.4, bw, 0.75, { fill: C.PANEL2, line: C.BLUE }); T(s, "AMPK → mitochondrial signaling", { x: x + bw + 0.8, y: y + 1.4, w: bw, h: 0.75, fontSize: 12.5, bold: true, align: "center", valign: "middle", color: C.BLUE });
    line(s, x + bw + 0.75, y + 1.78, x + bw + 0.05, y + 1.78, C.BLUE, 2, { dash: "dash", arrow: "triangle" });
    T(s, "may inhibit (cell/animal data)", { x: x + bw - 0.6, y: y + 2.2, w: 2.0, h: 0.5, fontSize: 10.5, color: C.BLUE, italic: true, align: "center" });
    box(s, x, y + hh - 1.05, w, 0.95, { fill: C.PANEL, line: C.EDGE });
    T(s, rich("**Also proposed:** accumulated fatigue · reduced glycogen · total training volume · session order and spacing"), { x: x + 0.2, y: y + hh - 1.05, w: w - 0.4, h: 0.95, fontSize: 12.5, valign: "middle", color: C.TXT });
  };
  V.fv = () => (s, x, y, w, hh) => {
    const X = x + 0.5, Y = y + 0.3, W = w - 0.7, Hh = hh - 0.8;
    curve(s, X, Y, W, Hh, (t) => (1 - t) / (1 + 3 * t), { color: C.TXT, lw: 3 });
    curve(s, X, Y, W, Hh, (t) => 2.9 * t * (1 - t) / (1 + 3 * t) * 1.15, { color: C.RED, lw: 3 });
    axes(s, X, Y, W, Hh, "Velocity →", "Force / Power");
    T(s, "Force", { x: X + 0.1, y: Y + 0.05, w: 1, h: 0.3, fontSize: 12, bold: true });
    T(s, "Power = Force × Velocity", { x: X + W * 0.35, y: Y + Hh * 0.18, w: 2.6, h: 0.3, fontSize: 12, bold: true, color: C.RED });
    T(s, "heavy-strength end", { x: X + 0.05, y: Y + Hh - 0.35, w: 1.8, h: 0.28, fontSize: 10.5, color: C.MUT });
    T(s, "light, fast end", { x: X + W - 1.5, y: Y + Hh - 0.35, w: 1.5, h: 0.28, fontSize: 10.5, color: C.MUT, align: "right" });
    tag(s, x + w - 1.65, y);
  };
  V.fick = () => (s, x, y, w, hh) => {
    box(s, x, y, w, 1.1, { fill: C.PANEL2, line: C.RED });
    T(s, [{ text: "VO₂ = Q × a-vO₂ diff", options: { bold: true, color: C.RED } }], { x, y, w, h: 0.6, fontSize: 22, align: "center", valign: "bottom" });
    T(s, "= (HR × SV) × (CaO₂ − CvO₂)", { x, y: y + 0.6, w, h: 0.45, fontSize: 15, align: "center", color: C.TXT });
    const parts = [["Central", "Q = HR × SV", "how much blood the heart delivers"], ["Peripheral", "a-vO₂ diff", "how much O₂ muscle extracts"]];
    const bw = (w - 0.3) / 2;
    parts.forEach(([a, b, c], i) => {
      const bx = x + i * (bw + 0.3), by = y + 1.35;
      box(s, bx, by, bw, hh - 1.4, { fill: C.PANEL });
      T(s, a, { x: bx + 0.2, y: by + 0.15, w: bw - 0.4, h: 0.35, fontSize: 15, bold: true, color: i ? C.BLUE : C.RED });
      T(s, b, { x: bx + 0.2, y: by + 0.55, w: bw - 0.4, h: 0.35, fontSize: 14, bold: true });
      T(s, c, { x: bx + 0.2, y: by + 0.95, w: bw - 0.4, h: 0.7, fontSize: 12, color: C.MUT });
    });
  };
  V.o2chain = () => V.flowH([{ h: "Ventilation", t: "air into lungs" }, { h: "Diffusion", t: "lung → blood" }, { h: "Hemoglobin", t: "O₂ carried in blood" }, { h: "Cardiac output", t: "heart pumps blood", hot: true }, { h: "Capillaries", t: "blood → muscle" }, { h: "Mitochondria", t: "O₂ used to make ATP" }], { hfs: 12.5, tfs: 10.5, bh: 1.6 });
  V.pillars = () => (s, x, y, w, hh) => {
    const bw = (w - 0.5) / 3;
    [["VO₂max", "the ceiling"], ["Lactate threshold", "% of VO₂max you can sustain"], ["Economy", "O₂ cost at a given speed"]].forEach(([a, b], i) => {
      const bx = x + i * (bw + 0.25);
      box(s, bx, y + 0.1, bw, hh - 1.25, { fill: C.PANEL2, line: i === 1 ? C.RED : C.EDGE });
      T(s, a, { x: bx + 0.1, y: y + 0.3, w: bw - 0.2, h: 0.45, fontSize: 15, bold: true, align: "center", color: i === 1 ? C.RED : C.TXT });
      T(s, b, { x: bx + 0.1, y: y + 0.8, w: bw - 0.2, h: 0.7, fontSize: 12, align: "center", color: C.MUT });
    });
    box(s, x, y + hh - 0.95, w, 0.85, { fill: C.PANEL, line: C.RED });
    T(s, "→ Sustainable speed or power (performance)", { x, y: y + hh - 0.95, w, h: 0.85, fontSize: 15, bold: true, align: "center", valign: "middle" });
  };
  V.lactate = () => (s, x, y, w, hh) => {
    const X = x + 0.5, Y = y + 0.3, W = w - 0.7, Hh = hh - 0.8;
    curve(s, X, Y, W, Hh, (t) => 0.1 + 0.04 * Math.exp(4.3 * (t - 0.1)), { color: C.TXT, lw: 3, t1: 0.86 });
    curve(s, X, Y, W, Hh, (t) => 0.1 + 0.04 * Math.exp(4.3 * (t - 0.32)), { color: C.RED, lw: 3 });
    axes(s, X, Y, W, Hh, "Exercise intensity →", "Blood lactate");
    T(s, "Before training", { x: X + 0.2, y: Y + 0.05, w: 2.6, h: 0.28, fontSize: 11, bold: true });
    T(s, "After training: curve shifts right", { x: X + 0.2, y: Y + 0.35, w: 2.8, h: 0.3, fontSize: 11, bold: true, color: C.RED });
    tag(s, X + 0.1, Y + Hh - 0.4);
  };
  V.cp = () => (s, x, y, w, hh) => {
    const X = x + 0.5, Y = y + 0.3, W = w - 0.7, Hh = hh - 0.8;
    const cp = 0.35;
    curve(s, X, Y, W, Hh, (t) => cp + 0.07 / (t + 0.05), { color: C.TXT, lw: 3, t0: 0.05 });
    line(s, X, Y + Hh * (1 - cp), X + W, Y + Hh * (1 - cp), C.RED, 1.75, { dash: "dash" });
    T(s, "Critical power (asymptote)", { x: X + W - 2.7, y: Y + Hh * (1 - cp) + 0.08, w: 2.65, h: 0.3, fontSize: 11.5, bold: true, color: C.RED, align: "right" });
    T(s, "W′ = work available above CP", { x: X + W * 0.18, y: Y + 0.15, w: 2.7, h: 0.3, fontSize: 11, color: C.MUT });
    T(s, "Above CP: no steady state → exhaustion", { x: X + W * 0.18, y: Y + 0.45, w: 3.2, h: 0.3, fontSize: 11, color: C.MUT });
    axes(s, X, Y, W, Hh, "Time to exhaustion →", "Power");
    tag(s, x + w - 1.65, y);
  };
  V.crosstalk = () => (s, x, y, w, hh) => {
    const cx = x + w / 2, bw = 2.6, bh = 0.75;
    const node = (lab, sub, nx, ny, hot) => { box(s, nx - bw / 2, ny, bw, bh, { fill: C.PANEL2, line: hot ? C.RED : C.EDGE }); T(s, [{ text: lab, options: { bold: true, color: hot ? C.RED : C.TXT } }, { text: "\n" + sub, options: { fontSize: 10, color: C.MUT } }], { x: nx - bw / 2, y: ny, w: bw, h: bh, fontSize: 13, align: "center", valign: "middle" }); };
    node("Nervous system", "recruitment · rate coding", cx, y, false);
    node("Muscle", "tension · metabolic stress", cx, y + 1.35, true);
    node("Endocrine", "fuel mobilization · signaling", cx - 3.6, y + 1.35, false);
    node("Cardiovascular", "O₂ & substrate delivery", cx + 3.6, y + 1.35, false);
    node("Connective tissue", "force transmission", cx - 2.2, y + 2.75, false);
    node("Mitochondria", "aerobic ATP supply", cx + 2.2, y + 2.75, false);
    arrow(s, cx, y + bh, cx, y + 1.35);
    line(s, cx - bw / 2, y + 1.72, cx - 3.6 + bw / 2, y + 1.72, C.MUT, 1.5, { arrow: "triangle", begin: "triangle" });
    line(s, cx + bw / 2, y + 1.72, cx + 3.6 - bw / 2, y + 1.72, C.MUT, 1.5, { arrow: "triangle", begin: "triangle" });
    arrow(s, cx - 0.5, y + 1.35 + bh, cx - 2.2, y + 2.75); arrow(s, cx + 0.5, y + 1.35 + bh, cx + 2.2, y + 2.75);
  };
  return V;
};
