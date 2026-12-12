// Anatomical / physiological illustrations (EBF palette).
// Artwork is SVG rendered to high-resolution PNG; every label is a native, editable PowerPoint text box.
// Coordinates: 100 SVG units = 1 inch on the slide.
const sharp = require("sharp");
const { C } = require("./lib.js");

const K = { royal: "#003B94", mid: "#2F95C9", cyan: "#5CDFE6", grey: "#E1E5EA", cream: "#F9F1E8", txt: "#1D2433", mut: "#4F5868", edge: "#9AA6B5" };
const DEFS = `
<defs>
  <marker id="arR" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${K.royal}"/></marker>
  <marker id="arC" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${K.mid}"/></marker>
  <marker id="arG" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${K.mut}"/></marker>
  <linearGradient id="gFib" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FA2DD"/><stop offset="0.35" stop-color="#4C78C8"/><stop offset="1" stop-color="#173F8C"/></linearGradient>
  <linearGradient id="gGry" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F1F3F6"/><stop offset="0.4" stop-color="#D6DCE4"/><stop offset="1" stop-color="#A3AEBD"/></linearGradient>
  <linearGradient id="gTen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.45" stop-color="#F9F1E8"/><stop offset="1" stop-color="#D9CDB6"/></linearGradient>
  <linearGradient id="gBoneH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C9BDA5"/><stop offset="0.35" stop-color="#F6EEE2"/><stop offset="0.55" stop-color="#FFFFFF"/><stop offset="0.8" stop-color="#E5DAC6"/><stop offset="1" stop-color="#B8AB91"/></linearGradient>
  <radialGradient id="gBoneR" cx="0.38" cy="0.32" r="0.75"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.5" stop-color="#F4EBDD"/><stop offset="1" stop-color="#C2B59C"/></radialGradient>
  <radialGradient id="gCyan" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#CFF7FA"/><stop offset="1" stop-color="#2FB8C6"/></radialGradient>
  <radialGradient id="gSoma" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#5C8BDA"/><stop offset="1" stop-color="#002A6E"/></radialGradient>
  <pattern id="pTrab" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0,7 L7,0 M7,14 L14,7 M0,0 L14,14" stroke="#B8AB91" stroke-width="1.6" fill="none"/><circle cx="7" cy="7" r="2.2" fill="none" stroke="#B8AB91" stroke-width="1.2"/></pattern>
  <pattern id="pStri" width="6" height="10" patternUnits="userSpaceOnUse"><line x1="0" y1="0" x2="0" y2="10" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="1.2"/></pattern>
</defs>`;

async function render(W, H, body) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 3}" height="${H * 3}" viewBox="0 0 ${W} ${H}">${DEFS}${body}</svg>`;
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

// ---------- reusable SVG parts ----------
const leader = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${K.mut}" stroke-width="1.1"/><circle cx="${x1}" cy="${y1}" r="2.4" fill="${K.mut}"/>`;
const arrow = (x1, y1, x2, y2, col = "R", w = 3, dash = "") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col === "R" ? K.royal : col === "C" ? K.mid : K.mut}" stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ""} marker-end="url(#ar${col})"/>`;
function fiber(x, y, w, h, o = {}) {
  const g = o.grey ? "gGry" : "gFib";
  let s = "";
  if (o.lamina) s += `<rect x="${x - 5}" y="${y - 5}" width="${w + 10}" height="${h + 10}" rx="${(h + 10) / 2}" fill="none" stroke="${K.edge}" stroke-width="1.2" stroke-dasharray="4 3"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(h / 2, 18)}" fill="url(#${g})"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(h / 2, 18)}" fill="url(#pStri)"/>`;
  s += `<rect x="${x + 6}" y="${y + h * 0.12}" width="${w - 12}" height="${h * 0.12}" rx="${h * 0.06}" fill="#FFFFFF" fill-opacity="0.25"/>`;
  (o.nuclei || []).forEach((n) => {
    const ny = n.top ? y + 4.5 : y + h - 4.5;
    s += `<ellipse cx="${x + n.x}" cy="${ny}" rx="10" ry="4" fill="${n.new ? K.cyan : "#0A2358"}" stroke="${n.new ? K.royal : "none"}" stroke-width="1"/>`;
  });
  return s;
}
const satCell = (cx, cy, rx = 13, ry = 6, o = {}) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#gCyan)" stroke="${K.royal}" stroke-width="1"/><ellipse cx="${cx}" cy="${cy}" rx="${rx * 0.45}" ry="${ry * 0.55}" fill="${o.dark ? K.royal : "#0E6E7A"}"/>`;
const butterfly = (cx, cy, k = 1) => {
  const p = (dx, dy) => `${cx + dx * k},${cy + dy * k}`;
  return `<path d="M${p(0, -50)} C${p(-20, -55)} ${p(-40, -45)} ${p(-35, -25)} C${p(-33, -10)} ${p(-20, -10)} ${p(-17, 0)} C${p(-25, 15)} ${p(-45, 25)} ${p(-37, 45)} C${p(-27, 60)} ${p(-7, 45)} ${p(0, 35)} C${p(7, 45)} ${p(27, 60)} ${p(37, 45)} C${p(45, 25)} ${p(25, 15)} ${p(17, 0)} C${p(20, -10)} ${p(33, -10)} ${p(35, -25)} C${p(40, -45)} ${p(20, -55)} ${p(0, -50)} Z" fill="#C3CBD6"/>`;
};

// ---------- 1. Motor unit (650 x 410) ----------
function motorUnit() {
  const W = 650, H = 410; let b = "";
  b += `<ellipse cx="100" cy="150" rx="88" ry="72" fill="${K.grey}" stroke="${K.edge}" stroke-width="1.5"/>` + butterfly(100, 150, 1.05) + `<circle cx="100" cy="150" r="3.5" fill="${K.edge}"/>`;
  // soma + dendrites in the ventral horn (lower right lobe)
  const sx = 128, sy = 190;
  [[-22, -14], [-6, -24], [18, -18], [-20, 10], [8, 20]].forEach(([dx, dy]) => { b += `<path d="M${sx},${sy} q${dx * 0.6},${dy * 0.2} ${dx},${dy}" stroke="${K.royal}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`; });
  b += `<circle cx="${sx}" cy="${sy}" r="12" fill="url(#gSoma)"/><circle cx="${sx - 2}" cy="${sy - 1}" r="4" fill="#9DB8E8"/>`;
  // axon: ventral root -> peripheral nerve
  b += `<path d="M${sx + 8},${sy + 8} C170,235 190,262 230,262 L360,262" stroke="${K.royal}" stroke-width="3.2" fill="none"/>`;
  for (let x = 232; x < 350; x += 28) b += `<rect x="${x}" y="255" width="22" height="14" rx="7" fill="${K.cream}" stroke="${K.edge}" stroke-width="1"/>`;
  // muscle fibers (unit fibers interleaved with other units)
  const fy = [96, 136, 176, 216, 256, 296, 336], unit = [0, 2, 4, 6];
  fy.forEach((y, i) => { b += fiber(410, y, 228, 30, { grey: !unit.includes(i) }); });
  // terminal branches + neuromuscular junctions
  unit.forEach((i, k) => {
    const ty = fy[i] + 2, tx = 470 + k * 22;
    b += `<path d="M360,262 C392,262 ${tx - 40},${ty} ${tx},${ty}" stroke="${K.royal}" stroke-width="2.2" fill="none"/>`;
    b += `<ellipse cx="${tx}" cy="${ty}" rx="9" ry="5" fill="${K.cyan}" stroke="${K.royal}" stroke-width="1.2"/>`;
    b += `<circle cx="${tx - 4}" cy="${ty}" r="1.6" fill="${K.royal}"/><circle cx="${tx + 4}" cy="${ty}" r="1.6" fill="${K.royal}"/>`;
  });
  b += `<circle cx="360" cy="262" r="3.5" fill="${K.royal}"/>`;
  // leaders
  b += leader(sx - 6, sy + 8, 70, 262) + leader(sx + 14, sy - 18, 196, 92) + leader(300, 268, 300, 300) + leader(380, 252, 330, 200) + leader(470, 98, 470, 60);
  // legend swatches
  b += `<rect x="410" y="378" width="26" height="12" rx="6" fill="url(#gFib)"/><rect x="410" y="396" width="26" height="12" rx="6" fill="url(#gGry)"/>`;
  const labels = [
    { t: "Spinal cord (cross-section)", x: 10, y: 56, w: 200, fs: 9.5, c: C.MUT },
    { t: "Cell body (soma) in the ventral horn", x: 0, y: 266, w: 175, h: 40, fs: 10, b: 1, c: C.ROYAL },
    { t: "Dendrites", x: 196, y: 76, w: 90, fs: 10, b: 1, c: C.ROYAL },
    { t: "Axon with myelin sheath", x: 232, y: 302, w: 150, h: 36, fs: 10, b: 1, c: C.ROYAL },
    { t: "Axon branches", x: 268, y: 172, w: 120, fs: 10, b: 1, c: C.ROYAL },
    { t: "Neuromuscular junctions", x: 400, y: 38, w: 190, fs: 10, b: 1, c: C.ROYAL },
    { t: "Muscle fibers of this motor unit", x: 444, y: 375, w: 210, fs: 9.5 },
    { t: "Fibers of other motor units", x: 444, y: 393, w: 210, fs: 9.5 },
  ];
  return { W, H, b, labels };
}

// ---------- 2. H-reflex / V-wave pathway panel (580 x 300) ----------
function hvPanel(kind) {
  const W = 580, H = 300, V = kind === "V"; let b = "";
  b += `<ellipse cx="100" cy="95" rx="70" ry="58" fill="${K.grey}" stroke="${K.edge}" stroke-width="1.3"/>` + butterfly(100, 95, 0.85);
  // descending pathway
  b += V ? `<path d="M60,0 C60,40 95,60 112,104" stroke="${K.royal}" stroke-width="4" fill="none" marker-end="url(#arR)"/>` : `<path d="M60,0 C60,40 95,60 112,104" stroke="${K.edge}" stroke-width="2.4" stroke-dasharray="5 4" fill="none"/>`;
  // Ia afferent (spindle -> DRG -> motoneuron)
  b += `<path d="M445,212 C380,198 300,190 250,186 C220,184 212,140 205,70 C200,40 175,38 150,50 C130,62 124,80 122,100" stroke="${K.mid}" stroke-width="2.8" fill="none"/>`;
  b += `<circle cx="205" cy="62" r="9" fill="url(#gCyan)" stroke="${K.royal}" stroke-width="1"/>`;
  b += `<path d="M330,193 L300,190" stroke="${K.mid}" stroke-width="2.8" marker-end="url(#arC)"/>`;
  // efferent (motoneuron -> muscle)
  b += `<path d="M124,118 C140,160 185,196 250,198 C300,200 360,204 430,206" stroke="${K.royal}" stroke-width="3.2" fill="none"/>`;
  b += `<path d="M370,205 L400,206" stroke="${K.royal}" stroke-width="3.2" marker-end="url(#arR)"/>`;
  b += `<circle cx="118" cy="108" r="10" fill="url(#gSoma)"/>`;
  b += `<circle cx="122" cy="100" r="3" fill="${K.mid}"/>`;
  // muscle + spindle
  b += `<ellipse cx="482" cy="210" rx="92" ry="44" fill="url(#gFib)"/><ellipse cx="482" cy="210" rx="92" ry="44" fill="url(#pStri)"/>`;
  b += `<path d="M430,210 q15,-9 30,0 q-15,9 -30,0z" fill="url(#gCyan)" stroke="${K.royal}" stroke-width="1"/>`;
  // stimulating electrode (lightning)
  b += `<path d="M280,138 l12,0 l-7,16 l10,0 l-18,24 l5,-17 l-10,0 z" fill="${K.cream}" stroke="${K.royal}" stroke-width="1.4"/>`;
  b += `<line x1="284" y1="180" x2="284" y2="190" stroke="${K.royal}" stroke-width="1.4"/>`;
  if (V) {
    // antidromic volley meeting voluntary impulses (collision)
    b += `<path d="M262,203 L215,190" stroke="${K.royal}" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#arR)"/>`;
    b += `<path d="M190,170 l6,10 l11,-4 l-6,10 l9,7 l-12,1 l-2,12 l-6,-10 l-11,4 l6,-10 l-9,-7 l12,-1 z" fill="${K.cyan}" stroke="${K.royal}" stroke-width="1.2"/>`;
  }
  // EMG electrode + trace box
  b += `<circle cx="520" cy="168" r="5" fill="${K.txt}"/><path d="M520,163 C520,140 500,120 470,112" stroke="${K.mut}" stroke-width="1.2" fill="none"/>`;
  b += `<rect x="330" y="20" width="240" height="92" rx="8" fill="#FFFFFF" stroke="${K.edge}" stroke-width="1.2"/>`;
  const mA = V ? 30 : 9, rA = V ? 20 : 26;
  b += `<polyline points="345,70 372,70 377,${70 - mA} 383,${70 + mA * 0.7} 389,70 450,70 456,${70 - rA} 463,${70 + rA * 0.7} 470,70 555,70" stroke="${K.royal}" stroke-width="2" fill="none"/>`;
  b += `<line x1="345" y1="48" x2="345" y2="92" stroke="${K.mid}" stroke-width="1.2" stroke-dasharray="3 2"/>`;
  const labels = [
    { t: V ? "Strong descending drive (maximal voluntary contraction)" : "Descending drive: not required", x: 125, y: 0, w: 130, h: 34, fs: 8.5, c: V ? C.ROYAL : C.MUT, b: 1 },
    { t: "Ia afferent", x: 218, y: 66, w: 80, fs: 9, c: C.BLUE, b: 1 },
    { t: "α-motoneuron", x: 22, y: 160, w: 100, fs: 9, c: C.ROYAL, b: 1 },
    { t: V ? "Supramaximal stimulus" : "Submaximal stimulus", x: 230, y: 112, w: 120, h: 30, fs: 9, b: 1 },
    { t: "Muscle with spindle", x: 420, y: 258, w: 140, fs: 9, c: C.MUT },
    { t: "EMG", x: 335, y: 24, w: 40, fs: 8.5, c: C.MUT, b: 1 },
    { t: "stim", x: 333, y: 92, w: 30, fs: 7.5, c: C.MUT },
    { t: "M", x: 370, y: V ? 22 : 44, w: 18, fs: 9.5, b: 1, c: C.ROYAL },
    { t: V ? "V" : "H", x: 449, y: V ? 34 : 28, w: 18, fs: 9.5, b: 1, c: C.ROYAL },
  ];
  if (V) labels.push({ t: "Collision", x: 160, y: 214, w: 70, fs: 9, b: 1, c: C.ROYAL });
  return { W, H, b, labels };
}

// ---------- 3. Satellite-cell sequence (1210 x 240) ----------
function satellite() {
  const W = 1210, H = 240; let b = "";
  const xs = [10, 250, 490, 730, 970], fw = 220, fy = 70;
  const nuc = [{ x: 45, top: 1 }, { x: 150, top: 0 }, { x: 190, top: 1 }];
  xs.forEach((x, i) => {
    const big = i === 4, fh = big ? 70 : 60, yy = big ? fy - 5 : fy;
    b += fiber(x, yy, fw, fh, { lamina: true, nuclei: big ? [...nuc, { x: 105, top: 1, new: 1 }] : nuc });
    if (i < 4) b += arrow(x + fw + 4, yy + 30, x + 236, yy + 30, "G", 2.2);
  });
  // stage-specific satellite cells (between membrane and basal lamina, on the top edge)
  b += satCell(xs[0] + 105, fy - 2, 14, 4);
  b += satCell(xs[1] + 105, fy - 4, 13, 7, { dark: 1 });
  [[-25, -16], [-14, 20], [18, 14]].forEach(([dx, dy]) => (b += `<line x1="${xs[1] + 105 + dx * 0.5}" y1="${fy - 4 + dy * 0.5}" x2="${xs[1] + 105 + dx}" y2="${fy - 4 + dy}" stroke="${K.mid}" stroke-width="2"/>`));
  b += satCell(xs[2] + 70, fy - 4, 12, 6) + satCell(xs[2] + 105, fy - 6, 12, 6) + satCell(xs[2] + 140, fy - 4, 12, 6);
  b += satCell(xs[2] + 185, fy - 2, 13, 4);
  b += satCell(xs[3] + 80, fy - 4, 22, 5, { dark: 1 }) + satCell(xs[3] + 140, fy - 4, 22, 5, { dark: 1 });
  b += satCell(xs[4] + 185, fy - 7, 13, 4);
  b += `<circle cx="${xs[4] + 105}" cy="${fy - 0.5}" r="13" fill="none" stroke="${K.royal}" stroke-width="1.5" stroke-dasharray="3 2"/>`;
  b += leader(xs[0] + 105, fy - 8, xs[0] + 105, 28) + leader(xs[0] + 40, fy + 60, xs[0] + 40, 150) + leader(xs[2] + 185, fy - 6, xs[2] + 205, 30) + leader(xs[4] + 105, fy - 14, xs[4] + 105, 28);
  const L = [
    { t: "1 · Quiescent", s: "Satellite cell rests between the fiber membrane and the basal lamina" },
    { t: "2 · Activation", s: "Training-related mechanical and chemical signals activate it" },
    { t: "3 · Proliferation", s: "It divides; some daughter cells return to rest (self-renewal)" },
    { t: "4 · Differentiation", s: "Daughter cells become fusion-competent muscle precursors" },
    { t: "5 · Fusion", s: "They fuse with the fiber and donate a new myonucleus" },
  ];
  const labels = [];
  L.forEach((l, i) => { labels.push({ t: l.t, x: xs[i], y: 158, w: fw, fs: 11, b: 1, c: C.ROYAL }); labels.push({ t: l.s, x: xs[i], y: 182, w: fw, h: 56, fs: 9.5, c: C.MUT }); });
  labels.push({ t: "Satellite cell", x: xs[0] + 60, y: 6, w: 110, fs: 9, b: 1, c: C.BLUE, a: "center" });
  labels.push({ t: "Myonucleus", x: xs[0] + 4, y: 150 - 18, w: 90, fs: 8.5, c: C.MUT });
  labels.push({ t: "Self-renewing cell", x: xs[2] + 150, y: 8, w: 110, fs: 8.5, c: C.MUT });
  labels.push({ t: "New myonucleus", x: xs[4] + 50, y: 6, w: 110, fs: 9, b: 1, c: C.ROYAL, a: "center" });
  return { W, H, b, labels };
}

// ---------- 4. Myonuclei and muscle memory (1210 x 215) ----------
function myonuclei() {
  const W = 1210, H = 215; let b = "";
  const st = [
    { x: 10, h: 46, n: [{ x: 40, top: 1 }, { x: 120, top: 0 }, { x: 190, top: 1 }] },
    { x: 320, h: 76, n: [{ x: 40, top: 1 }, { x: 120, top: 0 }, { x: 190, top: 1 }, { x: 85, top: 1, new: 1 }, { x: 165, top: 0, new: 1 }] },
    { x: 630, h: 48, n: [{ x: 40, top: 1 }, { x: 120, top: 0 }, { x: 190, top: 1 }, { x: 85, top: 1, new: 1 }, { x: 165, top: 0, new: 1 }] },
    { x: 940, h: 76, n: [{ x: 40, top: 1 }, { x: 120, top: 0 }, { x: 190, top: 1 }, { x: 85, top: 1, new: 1 }, { x: 165, top: 0, new: 1 }] },
  ];
  st.forEach((s, i) => {
    const y = 95 - s.h / 2;
    b += fiber(s.x, y, 240, s.h, { nuclei: s.n });
    if (i < 3) b += arrow(s.x + 248, 95, s.x + 302, 95, "R", 2.6);
  });
  const labels = [
    { t: "Untrained fiber", x: 10, y: 140, w: 240, fs: 11, b: 1, c: C.ROYAL },
    { t: "Baseline size and number of myonuclei", x: 10, y: 162, w: 240, h: 50, fs: 9.5, c: C.MUT },
    { t: "Trained fiber", x: 320, y: 140, w: 240, fs: 11, b: 1, c: C.ROYAL },
    { t: "Larger fiber; new myonuclei added from satellite cells", x: 320, y: 162, w: 240, h: 50, fs: 9.5, c: C.MUT },
    { t: "Detrained fiber", x: 630, y: 140, w: 240, fs: 11, b: 1, c: C.ROYAL },
    { t: "Size returns toward baseline; extra myonuclei retained in rodent studies", x: 630, y: 162, w: 240, h: 50, fs: 9.5, c: C.MUT },
    { t: "Retrained fiber", x: 940, y: 140, w: 240, fs: 11, b: 1, c: C.ROYAL },
    { t: "Proposed: retained nuclei help size return faster", x: 940, y: 162, w: 240, h: 50, fs: 9.5, c: C.MUT },
    { t: "TRAIN", x: 252, y: 70, w: 64, fs: 8.5, b: 1, c: C.ROYAL, a: "center" },
    { t: "STOP", x: 562, y: 70, w: 64, fs: 8.5, b: 1, c: C.ROYAL, a: "center" },
    { t: "RETRAIN", x: 870, y: 70, w: 72, fs: 8.5, b: 1, c: C.ROYAL, a: "center" },
  ];
  b += `<ellipse cx="22" cy="18" rx="10" ry="4" fill="#0A2358"/><ellipse cx="210" cy="18" rx="10" ry="4" fill="${K.cyan}" stroke="${K.royal}" stroke-width="1"/>`;
  labels.push({ t: "Original myonucleus", x: 36, y: 10, w: 160, fs: 9, c: C.MUT });
  labels.push({ t: "Myonucleus added during training", x: 224, y: 10, w: 220, fs: 9, c: C.MUT });
  return { W, H, b, labels };
}

// ---------- 5. Pennation angle (650 x 410) ----------
function pennation() {
  const W = 650, H = 410; let b = "";
  const ys = 95, yd = 300, xl = 40, xr = 540, th = (22 * Math.PI) / 180, dx = (yd - ys) / Math.tan(th);
  b += `<defs><clipPath id="cpM"><path d="M${xl},${ys} L${xr - 40},${ys} L${xr},${yd} L${xl},${yd} Z"/></clipPath></defs>`;
  b += `<path d="M${xl},${ys} L${xr - 40},${ys} L${xr},${yd} L${xl},${yd} Z" fill="#DCE6F5"/>`;
  b += `<g clip-path="url(#cpM)">`;
  const hlX = 130;
  for (let x0 = xl - dx; x0 <= xr; x0 += 58) {
    const hl = Math.abs(x0 - hlX) < 29;
    b += `<line x1="${x0}" y1="${yd}" x2="${x0 + dx}" y2="${ys}" stroke="${hl ? K.royal : "#5B84CC"}" stroke-width="${hl ? 16 : 14}"/>`;
    b += `<line x1="${x0 + 2}" y1="${yd - 5}" x2="${x0 + dx + 2}" y2="${ys - 5}" stroke="#FFFFFF" stroke-opacity="0.3" stroke-width="3"/>`;
  }
  b += `</g>`;
  // aponeuroses + tendon
  [ys, yd].forEach((y) => { b += `<line x1="${xl - 10}" y1="${y}" x2="${y === yd ? xr : xr - 40}" y2="${y}" stroke="#E9DFCC" stroke-width="10" stroke-linecap="round"/><line x1="${xl - 10}" y1="${y}" x2="${y === yd ? xr : xr - 40}" y2="${y}" stroke="#B8AB91" stroke-width="1"/>`; });
  b += `<path d="M${xr - 6},${yd - 7} C580,${yd - 9} 610,${yd - 8} 645,${yd - 7} L645,${yd + 7} C610,${yd + 8} 580,${yd + 9} ${xr - 6},${yd + 7} Z" fill="url(#gTen)" stroke="#B8AB91" stroke-width="1"/>`;
  // highlighted fascicle base on the deep aponeurosis
  let ax = hlX; while (ax < xl) ax += 34; // keep inside
  const x0 = (() => { let x = xl - dx; while (Math.abs(x - hlX) >= 29) x += 58; return x; })();
  const r = 78, ex = x0 + r * Math.cos(th), ey = yd - r * Math.sin(th);
  b += `<line x1="${x0}" y1="${yd}" x2="${x0 + 115}" y2="${yd}" stroke="${K.txt}" stroke-width="1.6" stroke-dasharray="5 3"/>`;
  b += `<path d="M${x0},${yd} L${x0 + r},${yd} A${r},${r} 0 0 0 ${ex},${ey} Z" fill="${K.cyan}" fill-opacity="0.85" stroke="${K.royal}" stroke-width="2.2"/>`;
  b += `<line x1="60" y1="365" x2="630" y2="365" stroke="${K.royal}" stroke-width="2.6" stroke-dasharray="9 5" marker-end="url(#arR)"/>`;
  b += leader(250, ys - 5, 250, 52) + leader(380, yd + 6, 380, 312) + leader(600, yd - 8, 600, 262) + leader(440, 160, 470, 52);
  const labels = [
    { t: "Superficial aponeurosis", x: 150, y: 30, w: 200, fs: 10, b: 1, c: C.MUT },
    { t: "Deep aponeurosis", x: 330, y: 312, w: 160, fs: 10, b: 1, c: C.MUT },
    { t: "Tendon", x: 565, y: 240, w: 80, fs: 10, b: 1, c: C.MUT },
    { t: "Muscle fascicles (bundles of fibers)", x: 380, y: 14, w: 250, h: 36, fs: 10, b: 1, c: C.ROYAL },
    { t: "θ = pennation angle", x: x0 - 20, y: yd + 12, w: 170, fs: 11.5, b: 1, c: C.ROYAL },
    { t: "Line of action (direction of pull on the tendon)", x: 230, y: 372, w: 380, fs: 10, b: 1, c: C.ROYAL },
  ];
  return { W, H, b, labels };
}

// ---------- 6. Tendon mechanotransduction (1210 x 370) ----------
function tendon() {
  const W = 1210, H = 370; let b = "";
  // muscle -> tendon -> bone
  b += `<path d="M70,95 C120,40 270,40 340,88 L340,112 C270,160 120,160 70,105 Z" fill="url(#gFib)"/><path d="M70,95 C120,40 270,40 340,88 L340,112 C270,160 120,160 70,105 Z" fill="url(#pStri)"/>`;
  b += `<path d="M330,86 L760,90 L760,110 L330,114 Z" fill="url(#gTen)" stroke="#B8AB91" stroke-width="1"/>`;
  for (let i = 0; i < 4; i++) b += `<line x1="345" y1="${92 + i * 5}" x2="755" y2="${93 + i * 5}" stroke="#CBBFA7" stroke-width="1"/>`;
  b += `<path d="M752,80 C780,60 850,55 900,62 L905,138 C850,146 780,140 752,120 Z" fill="url(#gBoneH)" stroke="#B8AB91" stroke-width="1"/>`;
  b += arrow(70, 100, 16, 100, "R", 5);
  b += `<circle cx="560" cy="100" r="22" fill="none" stroke="${K.royal}" stroke-width="2"/>`;
  b += `<line x1="542" y1="113" x2="330" y2="190" stroke="${K.royal}" stroke-width="1" stroke-dasharray="4 3"/><line x1="578" y1="113" x2="790" y2="190" stroke="${K.royal}" stroke-width="1" stroke-dasharray="4 3"/>`;
  // zoom strip: three states
  const P = [[20, "rest"], [420, "load"], [820, "adapt"]];
  P.forEach(([x, k], i) => {
    b += `<rect x="${x}" y="190" width="370" height="170" rx="12" fill="${K.cream}" stroke="${i === 1 ? K.royal : K.edge}" stroke-width="${i === 1 ? 1.8 : 1.2}"/>`;
    if (i < 2) b += arrow(x + 374, 275, x + 396, 275, "G", 2.4);
    const n = k === "adapt" ? 8 : 6;
    for (let j = 0; j < n; j++) {
      const yy = 222 + j * (k === "adapt" ? 15.5 : 21);
      if (k === "rest") { let d = `M${x + 15},${yy}`; for (let t = 0; t <= 340; t += 20) d += ` Q${x + 15 + t + 10},${yy + ((t / 20) % 2 ? -7 : 7)} ${x + 15 + t + 20},${yy}`; b += `<path d="${d}" stroke="#C9BBA0" stroke-width="5" fill="none" stroke-linecap="round"/>`; }
      else b += `<line x1="${x + 15}" y1="${yy}" x2="${x + 355}" y2="${yy}" stroke="${k === "adapt" && j % 3 === 1 ? K.cyan : "#C9BBA0"}" stroke-width="5" stroke-linecap="round"/>`;
    }
    // tenocytes between fibrils
    const cells = k === "adapt" ? [[x + 110, 246], [x + 260, 292]] : [[x + 110, 253], [x + 260, 295]];
    cells.forEach(([cx, cy]) => {
      const rx = k === "load" ? 46 : 34, ry = k === "load" ? 5 : 7;
      b += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#gSoma)"/><ellipse cx="${cx}" cy="${cy}" rx="${rx * 0.35}" ry="${ry * 0.6}" fill="#9DB8E8"/>`;
    });
    if (k === "load") {
      b += arrow(x + 40, 345, x + 10, 345, "R", 3) + arrow(x + 330, 345, x + 362, 345, "R", 3);
      [[x + 170, 230], [x + 200, 318]].forEach(([fx, fy]) => (b += arrow(fx, fy, fx + 40, fy, "C", 2)));
    }
    if (k === "adapt") {
      for (let j = 0; j < 6; j++) b += `<line x1="${x + 40 + j * 55}" y1="${226 + (j % 3) * 15}" x2="${x + 48 + j * 55}" y2="${240 + (j % 3) * 15}" stroke="${K.royal}" stroke-width="2"/>`;
      b += arrow(x + 110, 238, x + 135, 228, "C", 2) + arrow(x + 260, 284, x + 285, 274, "C", 2);
    }
  });
  const labels = [
    { t: "Muscle", x: 160, y: 28, w: 100, fs: 10.5, b: 1, c: C.ROYAL },
    { t: "Tendon (mainly type I collagen)", x: 420, y: 52, w: 260, fs: 10.5, b: 1, c: C.TXT },
    { t: "Bone attachment", x: 770, y: 30, w: 150, fs: 10.5, b: 1, c: C.TXT },
    { t: "Muscle force", x: 0, y: 116, w: 110, fs: 9.5, b: 1, c: C.ROYAL },
        { t: "AT REST: collagen fibrils are wavy (crimped)", x: 30, y: 196, w: 350, fs: 9.5, b: 1, c: C.MUT },
    { t: "DURING LOADING", x: 430, y: 196, w: 350, fs: 9.5, b: 1, c: C.ROYAL },
    { t: "WEEKS TO MONTHS OF LOADING", x: 830, y: 196, w: 350, fs: 9.5, b: 1, c: C.MUT },
    { t: "Tenocyte", x: 60, y: 266, w: 80, fs: 9, c: C.ROYAL, b: 1 },
  ];
  return { W, H, b, labels, marks: [[30, 70, 1], [600, 214, 2], [560, 272, 3], [880, 226, 4], [1080, 262, 5]] };
}

// ---------- 7. Bone (1210 x 370) ----------
function bone() {
  const W = 1210, H = 370; let b = "";
  // soft shadow
  b += `<ellipse cx="160" cy="364" rx="95" ry="6" fill="#000" fill-opacity="0.08"/>`;
  // femur: shaft, distal end, neck, head, greater trochanter
  b += `<path d="M118,122 C126,200 122,280 112,318 L212,318 C200,280 196,200 204,118 Z" fill="url(#gBoneH)"/>`;
  b += `<path d="M100,310 C80,322 78,356 104,360 C126,363 146,350 160,346 C176,350 196,363 218,360 C244,356 242,322 222,310 Z" fill="url(#gBoneR)"/>`;
  b += `<path d="M58,88 L96,50 L176,114 L140,148 Z" fill="url(#gBoneH)"/>`;
  b += `<path d="M112,128 C110,96 150,66 196,58 C214,56 226,70 222,92 C218,112 210,124 204,132 Z" fill="url(#gBoneR)"/>`;
  b += `<circle cx="78" cy="70" r="32" fill="url(#gBoneR)"/>`;
  // cutaway: trabecular bone inside the proximal femur
  b += `<path d="M120,96 C140,80 176,76 192,92 C200,106 192,126 180,132 L136,134 C124,124 116,110 120,96 Z" fill="#F7F0E4" stroke="#B8AB91" stroke-width="1.4"/><path d="M120,96 C140,80 176,76 192,92 C200,106 192,126 180,132 L136,134 C124,124 116,110 120,96 Z" fill="url(#pTrab)"/>`;
  // load + bending strain
  b += arrow(78, 0, 78, 32, "R", 5);
  b += arrow(96, 215, 116, 215, "C", 2.4) + arrow(96, 240, 117, 240, "C", 2.4) + arrow(212, 215, 232, 215, "C", 2.4) + arrow(213, 240, 233, 240, "C", 2.4);
  // magnifier to cortical bone
  b += `<circle cx="200" cy="262" r="15" fill="none" stroke="${K.royal}" stroke-width="2"/>`;
  b += `<line x1="214" y1="256" x2="330" y2="30" stroke="${K.royal}" stroke-width="1" stroke-dasharray="4 3"/><line x1="212" y1="272" x2="330" y2="360" stroke="${K.royal}" stroke-width="1" stroke-dasharray="4 3"/>`;
  // zoom 1: osteon with osteocytes and canaliculi
  b += `<rect x="330" y="30" width="420" height="330" rx="14" fill="${K.cream}" stroke="${K.edge}" stroke-width="1.2"/>`;
  const ox = 520, oy = 200;
  [110, 88, 66, 46].forEach((r, i) => (b += `<circle cx="${ox}" cy="${oy}" r="${r}" fill="${i % 2 ? "#EFE5D3" : "#F7EFE2"}" stroke="#CBBFA7" stroke-width="1.2"/>`));
  b += `<circle cx="${ox}" cy="${oy}" r="22" fill="#FFFFFF" stroke="#B8AB91" stroke-width="1.5"/><circle cx="${ox - 6}" cy="${oy - 4}" r="4" fill="#C64A4A" fill-opacity="0.0"/>`;
  const cells = [];
  [[99, 8], [77, 7], [56, 6]].forEach(([r, n], k) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + k * 0.4; cells.push([ox + r * Math.cos(a), oy + r * Math.sin(a), a]); } });
  cells.forEach(([x, y, a]) => {
    for (let j = -2; j <= 2; j++) { const aa = a + j * 0.5 + Math.PI / 2; b += `<line x1="${x}" y1="${y}" x2="${x + 14 * Math.cos(aa)}" y2="${y + 14 * Math.sin(aa)}" stroke="#7A8CA8" stroke-width="0.9"/>`; }
    b += `<line x1="${x}" y1="${y}" x2="${x - 12 * Math.cos(a)}" y2="${y - 12 * Math.sin(a)}" stroke="#7A8CA8" stroke-width="0.9"/>`;
    b += `<ellipse cx="${x}" cy="${y}" rx="7" ry="4" transform="rotate(${(a * 180) / Math.PI + 90} ${x} ${y})" fill="url(#gSoma)"/>`;
  });
  [[ox + 120, oy - 70, ox + 140, oy - 40], [ox - 140, oy + 60, ox - 150, oy + 90], [ox + 60, oy + 112, ox + 95, oy + 120]].forEach(([a, c, d, e]) => (b += arrow(a, c, d, e, "C", 2.4)));
  // zoom 2: bone surface remodeling
  b += `<rect x="780" y="30" width="420" height="330" rx="14" fill="#FFFFFF" stroke="${K.edge}" stroke-width="1.2"/>`;
  b += `<rect x="795" y="240" width="390" height="105" rx="6" fill="#EFE5D3"/><rect x="795" y="240" width="390" height="105" rx="6" fill="url(#pTrab)" fill-opacity="0.4"/>`;
  b += `<rect x="795" y="214" width="390" height="26" fill="${K.cyan}" fill-opacity="0.45"/>`;
  for (let i = 0; i < 9; i++) b += `<rect x="${802 + i * 42}" y="178" width="34" height="34" rx="8" fill="url(#gSoma)"/><circle cx="${819 + i * 42}" cy="195" r="6" fill="#9DB8E8"/>`;
  b += `<ellipse cx="990" cy="295" rx="10" ry="6" fill="url(#gSoma)"/>`;
  [[-40, -60], [0, -70], [40, -60]].forEach(([dx, dy]) => (b += `<line x1="990" y1="295" x2="${990 + dx}" y2="${295 + dy}" stroke="#7A8CA8" stroke-width="1"/>`));
  b += arrow(1010, 285, 1060, 222, "C", 2.4) + arrow(970, 285, 920, 222, "C", 2.4);
  b += arrow(1150, 110, 1150, 172, "R", 3);
  const labels = [
    { t: "Femoral head", x: 0, y: 108, w: 90, fs: 9, c: C.MUT },
    { t: "Greater trochanter", x: 205, y: 46, w: 120, fs: 9, b: 1, c: C.ROYAL },
    { t: "Trabecular (spongy) bone", x: 196, y: 128, w: 120, h: 34, fs: 8.5, c: C.MUT },
    { t: "Cortical bone (shaft)", x: 0, y: 290, w: 100, h: 34, fs: 8.5, c: C.MUT },
    { t: "Osteon: osteocytes in lacunae, linked by canaliculi", x: 345, y: 38, w: 390, fs: 9.5, b: 1, c: C.ROYAL },
    { t: "Fluid flow through canaliculi (shear)", x: 345, y: 330, w: 240, fs: 9, c: C.BLUE, b: 1 },
    { t: "Bone surface: formation", x: 795, y: 38, w: 390, fs: 9.5, b: 1, c: C.ROYAL },
    { t: "Osteoblasts", x: 795, y: 150, w: 120, fs: 9.5, b: 1, c: C.ROYAL },
    { t: "New matrix (osteoid) → mineralizes", x: 905, y: 150, w: 290, fs: 9, c: C.BLUE, b: 1 },
    { t: "Embedded osteocyte signals to osteoblasts", x: 800, y: 322, w: 380, fs: 9, c: C.MUT },
    { t: "Bone grows thicker or denser where strain is high", x: 980, y: 80, w: 160, h: 50, fs: 9, c: C.MUT, a: "right" },
  ];
  return { W, H, b, labels, marks: [[104, 4, 1], [245, 220, 2], [700, 110, 3], [1060, 250, 4], [1162, 78, 5]] };
}

const ALL = { motorUnit, hvH: () => hvPanel("H"), hvV: () => hvPanel("V"), satellite, myonuclei, pennation, tendon, bone };

module.exports = async function (h) {
  const out = {};
  for (const [k, f] of Object.entries(ALL)) { const d = f(); out[k] = { ...d, data: await render(d.W, d.H, d.b) }; }
  // place(s, key, x, y): picture + native labels + numbered markers
  out.place = (s, key, x, y) => {
    const d = out[key];
    s.addImage({ data: d.data, x, y, w: d.W / 100, h: d.H / 100 });
    d.labels.forEach((l) => h.T(s, l.t, { x: x + l.x / 100, y: y + l.y / 100, w: l.w / 100, h: (l.h ?? 24) / 100, fontSize: l.fs ?? 10, bold: !!l.b, color: l.c ?? C.TXT, align: l.a ?? "left", valign: "top" }));
    (d.marks || []).forEach(([mx, my, n]) => { h.oval(s, x + mx / 100 - 0.14, y + my / 100 - 0.14, 0.28, 0.28, { fill: C.ROYAL, line: C.WHITE, lw: 1.5 }); h.T(s, String(n), { x: x + mx / 100 - 0.14, y: y + my / 100 - 0.14, w: 0.28, h: 0.28, fontSize: 11, bold: true, color: C.WHITE, align: "center", valign: "middle" }); });
  };
  return out;
};
