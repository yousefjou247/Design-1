// Native (editable) diagrams for the Chapter 21 deck.
const { C } = require("./lib.js");
module.exports = function (pres, h, R, bullets) {
  const { T, box, rect, oval, line, arrow, curve, axes, pill } = h;
  const D = {};

  // step-shaped session profile: segs = [{d, i, rest}] ; refs = [{v, t}] horizontal reference lines (0–1)
  D.profile = (s, x, y, w, hh, segs, o = {}) => {
    const X = x + 0.45, Y = y + 0.1, W = w - 0.6, Hh = hh - 0.5;
    const tot = segs.reduce((a, g) => a + g.d, 0); let cx = X;
    (o.refs || []).forEach((r) => { const yy = Y + Hh - r.v * Hh; line(s, X, yy, X + W, yy, C.MUT, 1, { dash: "dash" }); T(s, r.t, { x: X + W - 2.6, y: yy - 0.22, w: 2.6, h: 0.2, fontSize: 8.5, color: C.MUT, align: "right" }); });
    segs.forEach((g) => { const ww = (g.d / tot) * W; rect(s, cx, Y + Hh - g.i * Hh, Math.max(ww - 0.01, 0.01), g.i * Hh, { fill: g.rest ? C.GREY : g.c ?? C.ROYAL }); cx += ww; });
    axes(s, X, Y, W, Hh, o.xl ?? "Time →", o.yl ?? "Intensity");
  };
  // weekly calendar; days = [[title, sub, kind]] kind: rest | easy | hard | race
  D.week = (s, x, y, w, days, o = {}) => {
    const names = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"], cw = (w - 6 * 0.08) / 7, ch = o.h ?? 1.55;
    days.forEach(([t, sub, k], i) => {
      const cx = x + i * (cw + 0.08);
      const fill = k === "rest" ? C.PANEL : k === "easy" ? "DDF6F9" : k === "race" ? C.CREAM : C.ROYAL, tc = k === "hard" ? C.WHITE : C.TXT;
      rect(s, cx, y, cw, 0.3, { fill: k === "hard" ? C.MID : C.PANEL2 }); T(s, names[i], { x: cx, y, w: cw, h: 0.3, fontSize: 9.5, bold: true, color: k === "hard" ? C.WHITE : C.MUT, align: "center", valign: "middle", charSpacing: 1.5 });
      box(s, cx, y + 0.3, cw, ch, { fill, line: k === "race" ? C.ROYAL : undefined, r: 0.02 });
      T(s, [{ text: t, options: { bold: true, fontSize: 11, color: k === "hard" ? C.WHITE : C.ROYAL, breakLine: !!sub } }, ...(sub ? [{ text: sub, options: { fontSize: 9, color: tc } }] : [])], { x: cx + 0.08, y: y + 0.38, w: cw - 0.16, h: ch - 0.12, valign: "top" });
    });
    const ly = y + 0.3 + ch + 0.08;
    [["Rest", C.PANEL], ["Low intensity (aerobic)", "DDF6F9"], ["Stressful session", C.ROYAL], ["Competition", C.CREAM]].forEach(([t, f], i) => { rect(s, x + i * 2.3, ly + 0.04, 0.22, 0.16, { fill: f, line: C.EDGE, lw: 0.5 }); T(s, t, { x: x + i * 2.3 + 0.28, y: ly, w: 2, h: 0.24, fontSize: 9, color: C.MUT }); });
  };
  // formula/calculation steps
  D.steps = (s, x, y, w, rows, o = {}) => {
    let yy = y; const rh = o.rh ?? 0.5;
    rows.forEach(([lab, eq, res], i) => {
      box(s, x, yy, w, rh - 0.08, { fill: i === rows.length - 1 && o.hiLast ? C.ROYAL : C.PANEL, r: 0.04 });
      const last = i === rows.length - 1 && o.hiLast;
      T(s, lab, { x: x + 0.15, y: yy, w: 2.1, h: rh - 0.08, fontSize: 10.5, bold: true, color: last ? C.CYAN : C.ROYAL, valign: "middle" });
      T(s, eq, { x: x + 2.25, y: yy, w: w - 3.65, h: rh - 0.08, fontSize: 12, color: last ? C.WHITE : C.TXT, valign: "middle" });
      T(s, res, { x: x + w - 1.4, y: yy, w: 1.3, h: rh - 0.08, fontSize: 13, bold: true, color: last ? C.WHITE : C.ROYAL, align: "right", valign: "middle" });
      yy += rh;
    });
    return yy;
  };
  // horizontal band chart: rows of [label, from, to] on a 0..max axis
  D.bands = (s, x, y, w, rows, o = {}) => {
    const lw = o.lw ?? 2.2, X = x + lw, W = w - lw - 0.2, rh = o.rh ?? 0.42, max = o.max, min = o.min ?? 0;
    const sx = (v) => X + ((v - min) / (max - min)) * W;
    (o.ticks || []).forEach((t) => { line(s, sx(t), y, sx(t), y + rows.length * rh, C.GREY, 0.75); T(s, String(t) + (o.unit ?? ""), { x: sx(t) - 0.4, y: y + rows.length * rh + 0.02, w: 0.8, h: 0.22, fontSize: 9, color: C.MUT, align: "center" }); });
    rows.forEach(([lab, a, b2, c, txt], i) => {
      const yy = y + i * rh;
      T(s, lab, { x, y: yy, w: lw - 0.1, h: rh, fontSize: o.fs ?? 10.5, bold: true, color: C.TXT, valign: "middle" });
      rect(s, sx(a), yy + 0.07, Math.max(sx(b2) - sx(a), 0.04), rh - 0.14, { fill: c ?? C.ROYAL });
      if (txt) T(s, txt, { x: sx(b2) + 0.06, y: yy, w: 2.4, h: rh, fontSize: 9, color: C.MUT, valign: "middle" });
    });
  };
  // dose–response schematic for MED and MTD
  D.dose = (s, x, y, w, hh) => {
    const X = x + 0.5, Y = y + 0.25, W = w - 0.7, Hh = hh - 0.75;
    curve(s, X, Y, W, Hh, (t) => 0.82 / (1 + Math.exp(-(t - 0.33) / 0.07)), { color: C.ROYAL, lw: 3 });
    curve(s, X, Y, W, Hh, (t) => 0.04 + 0.9 * Math.pow(t, 2.6), { color: C.MID, lw: 2.5, dash: "dash" });
    [[0.2, "MED"], [0.72, "MTD"]].forEach(([u, t]) => { line(s, X + u * W, Y, X + u * W, Y + Hh, C.TXT, 1.25, { dash: "sysDot" }); pill(s, t, X + u * W - 0.35, Y - 0.25, 0.7, 0.26, C.ROYAL, { fill: C.ROYAL, tc: C.WHITE, fs: 9 }); });
    T(s, "Training benefit", { x: X + W * 0.42, y: Y + 0.05, w: 1.6, h: 0.22, fontSize: 9.5, bold: true, color: C.ROYAL });
    T(s, "Side effects (microtrauma, fatigue)", { x: X + W * 0.48, y: Y + Hh * 0.62, w: 2.6, h: 0.22, fontSize: 9.5, bold: true, color: C.BLUE });
    axes(s, X, Y, W, Hh, "Training dose (frequency × intensity × duration) →", "Response");
  };
  // lactate curve with LT definitions
  D.ltDefs = (s, x, y, w, hh) => {
    const X = x + 0.55, Y = y + 0.15, W = w - 0.7, Hh = hh - 0.6, Lf = (u) => (1 + 0.3 * u + 0.06 * Math.exp(5.4 * u)) / 8;
    [0, 2, 4, 6, 8].forEach((v) => { const yy = Y + Hh - (v / 8) * Hh; T(s, String(v), { x: X - 0.35, y: yy - 0.11, w: 0.28, h: 0.22, fontSize: 9, color: C.MUT, align: "right" }); });
    line(s, X, Y + Hh * 0.5, X + W, Y + Hh * 0.5, C.MUT, 1.2, { dash: "dash" });
    T(s, "Definition 2: a fixed concentration (4 mmol/L)", { x: X + 0.1, y: Y + Hh * 0.5 - 0.28, w: 3.6, h: 0.24, fontSize: 9.5, bold: true, color: C.MUT });
    curve(s, X, Y, W, Hh, Lf, { color: C.ROYAL, lw: 3 });
    const u1 = 0.48, p1 = [X + u1 * W, Y + Hh - Lf(u1) * Hh];
    oval(s, p1[0] - 0.08, p1[1] - 0.08, 0.16, 0.16, { fill: C.WHITE, line: C.ROYAL, lw: 2 });
    T(s, "Definition 1: blood lactate begins to rise above resting levels", { x: p1[0] - 0.2, y: p1[1] + 0.12, w: 2.9, h: 0.4, fontSize: 9.5, bold: true, color: C.ROYAL });
    axes(s, X, Y, W, Hh, "Running speed or % VO₂max →", "Blood lactate (mmol/L)");
  };
  // lactate vs time: heavy (plateau) vs severe (rise to failure)
  D.heavySevere = (s, x, y, w, hh) => {
    const X = x + 0.45, Y = y + 0.15, W = w - 0.6, Hh = hh - 0.6;
    curve(s, X, Y, W, Hh, (t) => 0.15 + 0.35 * (1 - Math.exp(-t / 0.12)), { color: C.MID, lw: 3 });
    curve(s, X, Y, W, Hh, (t) => 0.15 + 0.3 * (1 - Math.exp(-t / 0.1)) + 0.75 * t, { color: C.ROYAL, lw: 3, t1: 0.7 });
    T(s, "Severe domain (above MLSS): lactate keeps rising until failure", { x: X + 0.15, y: Y + 0.0, w: 3.0, h: 0.4, fontSize: 9.5, bold: true, color: C.ROYAL });
    T(s, "Heavy domain (at or below MLSS): lactate rises, then plateaus", { x: X + W * 0.42, y: Y + Hh * 0.4, w: 3.2, h: 0.4, fontSize: 9.5, bold: true, color: C.BLUE });
    T(s, "✕ failure", { x: X + 0.7 * W - 0.2, y: Y - 0.05, w: 0.9, h: 0.22, fontSize: 9, bold: true, color: C.ROYAL });
    axes(s, X, Y, W, Hh, "Exercise time at a constant intensity →", "Blood lactate");
  };
  // VO2 vs speed for two athletes (economy)
  D.economy = (s, x, y, w, hh) => {
    const X = x + 0.5, Y = y + 0.15, W = w - 0.7, Hh = hh - 0.6;
    curve(s, X, Y, W, Hh, (t) => 0.12 + 0.8 * t, { color: C.MID, lw: 3 });
    curve(s, X, Y, W, Hh, (t) => 0.06 + 0.68 * t, { color: C.ROYAL, lw: 3 });
    const u = 0.62; line(s, X + u * W, Y, X + u * W, Y + Hh, C.TXT, 1.2, { dash: "sysDot" });
    const y1 = Y + Hh - (0.12 + 0.8 * u) * Hh, y2 = Y + Hh - (0.06 + 0.68 * u) * Hh;
    arrow(s, X + u * W - 0.1, y1, X + u * W - 0.1, y2 - 0.02, C.ROYAL, 1.75);
    T(s, "Less O₂ needed at the same speed", { x: X + u * W - 2.55, y: (y1 + y2) / 2 - 0.12, w: 2.4, align: "right", h: 0.24, fontSize: 9.5, bold: true, color: C.ROYAL });
    T(s, "Less economical athlete", { x: X + 0.3, y: Y + Hh * 0.18, w: 2.2, h: 0.22, fontSize: 9.5, bold: true, color: C.BLUE });
    T(s, "More economical athlete", { x: X + W * 0.72, y: Y + Hh * 0.52, w: 2.2, h: 0.22, fontSize: 9.5, bold: true, color: C.ROYAL });
    T(s, "Race pace", { x: X + u * W - 0.45, y: Y + Hh + 0.02, w: 0.9, h: 0.22, fontSize: 9, color: C.MUT, align: "center" });
    axes(s, X, Y, W, Hh, "", "Oxygen uptake (VO₂)");
    T(s, "Exercise velocity →", { x: X + W - 2, y: Y + Hh + 0.22, w: 2, h: 0.22, fontSize: 10, color: C.MUT, align: "right" });
  };
  // NSCA Figure 21.1 (three-zone model)
  D.zones3 = (s, x, y, w, hh) => {
    const X = x + 0.6, Y = y + 0.7, W = w - 0.8, Hh = hh - 1.3, Lf = (u) => (0.9 + 0.25 * u + 0.05 * Math.exp(5.15 * u)) / 9;
    const u2 = 0.34, u4 = 0.66; // 2 mM and 4 mM crossings (illustrative)
    [[0, u2, C.GREY, 25, "ZONE 1", "below 2 mmol/L"], [u2, u4, C.CYAN, 70, "ZONE 2", "2–4 mmol/L"], [u4, 1, C.ROYAL, 82, "ZONE 3", "above 4 mmol/L"]].forEach(([a, b2, f, ft, t1, t2], i) => {
      rect(s, X + a * W, Y, (b2 - a) * W, Hh, { fill: f, ft });
      T(s, [{ text: t1, options: { bold: true, fontSize: 11, color: i === 2 ? C.ROYAL : C.TXT, breakLine: true } }, { text: t2, options: { fontSize: 9, color: C.MUT } }], { x: X + a * W, y: Y + 0.1, w: (b2 - a) * W, h: 0.45, align: "center" });
    });
    curve(s, X, Y, W, Hh, Lf, { color: C.ROYAL, lw: 3 });
    [[u2, "LT₁ / VT₁", "2 mM"], [u4, "MLSS (critical power) · LT₂ / VT₂", "4 mM"]].forEach(([u, t, m], i) => {
      line(s, X + u * W, Y - 0.05, X + u * W, Y + Hh, C.TXT, 1.5);
      T(s, t, { x: X + u * W - (i ? 1.7 : 0.8), y: Y - 0.62, w: i ? 3.4 : 1.6, h: 0.5, fontSize: 10, bold: true, color: C.ROYAL, align: "center", valign: "bottom" });
      T(s, m, { x: X + u * W + 0.05, y: Y + Hh * 0.55, w: 0.6, h: 0.22, fontSize: 9, bold: true, color: C.TXT });
    });
    axes(s, X, Y, W, Hh, "", "Blood lactate concentration (mM)");
    T(s, "50% VO₂max", { x: X - 0.4, y: Y + Hh + 0.04, w: 1.0, h: 0.22, fontSize: 9, color: C.MUT });
    T(s, "Exercise intensity →", { x: X + W / 2 - 1, y: Y + Hh + 0.04, w: 2, h: 0.22, fontSize: 10, color: C.MUT, align: "center" });
    T(s, "100% VO₂max", { x: X + W - 0.9, y: Y + Hh + 0.04, w: 1.0, h: 0.22, fontSize: 9, color: C.MUT, align: "right" });
  };
  // intensity–duration relationship
  D.intDur = (s, x, y, w, hh) => {
    const X = x + 0.55, Y = y + 0.15, W = w - 0.75, Hh = hh - 0.6;
    curve(s, X, Y, W, Hh, (t) => 0.2 + 0.05 / (t + 0.02), { color: C.ROYAL, lw: 3, t0: 0.04 });
    [[0.12, "Above MLSS (e.g., 85% VO₂max): ~20–30 min"], [0.85, "Much lower (e.g., 70% VO₂max): several hours"]].forEach(([u, t], i) => {
      const v = 0.2 + 0.05 / (u + 0.02), px = X + u * W, py = Y + Hh - Math.min(v, 1) * Hh;
      oval(s, px - 0.08, py - 0.08, 0.16, 0.16, { fill: C.WHITE, line: C.ROYAL, lw: 2 });
      T(s, t, { x: i ? px - 3.2 : px + 0.15, y: py - (i ? 0.45 : 0.05), w: 3.2, h: 0.4, fontSize: 10, bold: true, color: C.ROYAL, align: i ? "right" : "left" });
    });
    axes(s, X, Y, W, Hh, "Exercise duration →", "Exercise intensity");
  };
  return D;
};
