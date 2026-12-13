// Chapter 21 illustrations in the EBF palette. SVG artwork → PNG; all labels are native PowerPoint text.
// 100 SVG units = 1 inch on the slide.
const sharp = require("sharp");
const { C } = require("./lib.js");
const K = { royal: "#003B94", near: "#1F4FA8", far: "#9DB8E6", torso: "#2A5BB5", mid: "#2F95C9", cyan: "#5CDFE6", grey: "#E1E5EA", cream: "#F9F1E8", txt: "#1D2433", mut: "#4F5868", edge: "#9AA6B5", eq: "#6B7686", eqL: "#C9D0DA", red: "#003B94" };
const DEFS = `<defs>
<marker id="aR" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${K.royal}"/></marker>
<marker id="aC" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${K.mid}"/></marker>
<marker id="aG" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${K.mut}"/></marker>
<linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAF6FB"/><stop offset="1" stop-color="#FFFFFF"/></linearGradient>
<linearGradient id="gMtn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5C86CF"/><stop offset="1" stop-color="#1D4C9E"/></linearGradient>
<linearGradient id="gWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CFF2F6"/><stop offset="1" stop-color="#8FD9E6"/></linearGradient>
<radialGradient id="gHeart" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#5C8BDA"/><stop offset="1" stop-color="#002A6E"/></radialGradient>
<radialGradient id="gLung" cx="0.4" cy="0.35" r="0.8"><stop offset="0" stop-color="#E4F4FA"/><stop offset="1" stop-color="#8FC4E0"/></radialGradient>
<linearGradient id="gMus" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FA2DD"/><stop offset="1" stop-color="#173F8C"/></linearGradient>
</defs>`;
async function render(W, H, body) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 3}" height="${H * 3}" viewBox="0 0 ${W} ${H}">${DEFS}${body}</svg>`;
  return "image/png;base64," + (await sharp(Buffer.from(svg)).png().toBuffer()).toString("base64");
}
const r = (d) => (d * Math.PI) / 180;
const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
const pol = (len, deg) => [len * Math.sin(r(deg)), len * Math.cos(r(deg))]; // deg from vertical-down, + = forward (right)
const ln = (a, b, w, col, cap = "round", extra = "") => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${col}" stroke-width="${w}" stroke-linecap="${cap}" ${extra}/>`;
const leader = (a, b) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${K.mut}" stroke-width="1.1"/><circle cx="${a[0]}" cy="${a[1]}" r="2.6" fill="${K.mut}"/>`;
const arr = (a, b, col = "R", w = 2.4, dash = "") => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col === "R" ? K.royal : col === "C" ? K.mid : K.mut}" stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ""} marker-end="url(#a${col})"/>`;
// two-link inverse kinematics: joint between A and B, bending toward side s (+1 = toward +x of the A→B direction's right-hand normal)
function ik(A, B, l1, l2, front = 1) {
  const dx = B[0] - A[0], dy = B[1] - A[1]; let d = Math.hypot(dx, dy); d = Math.min(d, l1 + l2 - 0.01);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const P = [A[0] + (a * dx) / d, A[1] + (a * dy) / d], n1 = [-dy / d, dx / d], n2 = [dy / d, -dx / d];
  const n = (n1[0] > n2[0]) === front > 0 ? n1 : n2;
  return [P[0] + hh * n[0], P[1] + hh * n[1]];
}
const L = { th: 62, sh: 60, ua: 42, fa: 40, tor: 78 };
// Mannequin figure. o: hip, lean (deg, + forward), legs:{near:{A, kf}, far:{A, kf}}, arms:{near:{W or ua}, far:{...}}, look (head tilt deg), toe direction
function figure(o) {
  const H = o.hip, neck = add(H, [L.tor * Math.sin(r(o.lean || 0)), -L.tor * Math.cos(r(o.lean || 0))]);
  const sh = add(neck, [0, 6]); const head = add(neck, [3 + (o.look || 0) * 0.5, -22 + Math.abs(o.look || 0) * 0.15]);
  const leg = (g) => { const K2 = ik(H, g.A, L.th, L.sh, g.kf ?? 1); const toe = g.toe ?? add(g.A, [15, 3]); return { K: K2, A: g.A, toe }; };
  const arm = (a) => { if (a.W) return { E: ik(sh, a.W, L.ua, L.fa, a.ef ?? -1), W: a.W }; const E = add(sh, pol(L.ua, a.ua)); const W = add(E, pol(L.fa, a.ua + (a.el ?? 90))); return { E, W }; };
  const nl = leg(o.legs.near), fl = leg(o.legs.far), na = arm(o.arms.near), fa = arm(o.arms.far);
  const s = []; const fc = o.ghost ? "#C9D0DA" : K.far, nc = o.ghost ? "#AEB8C6" : K.near, tc = o.ghost ? "#B8C2CF" : K.torso;
  s.push(ln(sh, fa.E, 13, fc), ln(fa.E, fa.W, 11, fc), `<circle cx="${fa.W[0]}" cy="${fa.W[1]}" r="6" fill="${fc}"/>`);
  s.push(ln(H, fl.K, 20, fc), ln(fl.K, fl.A, 16, fc), ln(fl.A, fl.toe, 9, fc));
  s.push(ln(H, neck, 30, tc), `<circle cx="${H[0]}" cy="${H[1]}" r="15" fill="${tc}"/>`);
  s.push(ln(H, nl.K, 21, nc), ln(nl.K, nl.A, 17, nc), ln(nl.A, nl.toe, 10, nc));
  s.push(ln(neck, add(neck, [2, -8]), 10, nc), `<circle cx="${head[0]}" cy="${head[1]}" r="15" fill="${nc}"/>`);
  s.push(ln(sh, na.E, 14, nc), ln(na.E, na.W, 12, nc), `<circle cx="${na.W[0]}" cy="${na.W[1]}" r="6.5" fill="${nc}"/>`);
  return { svg: s.join(""), j: { H, neck, sh, head, nK: nl.K, nA: nl.A, nT: nl.toe, fK: fl.K, fA: fl.A, nE: na.E, nW: na.W, fE: fa.E, fW: fa.W } };
}
const g = (inner, tx = 0, ty = 0, k = 1) => `<g transform="translate(${tx},${ty}) scale(${k})">${inner}</g>`;
const angArc = (c, a1, a2, rad, col = K.royal) => { // angles in screen degrees (0 = +x, clockwise positive)
  const p1 = [c[0] + rad * Math.cos(r(a1)), c[1] + rad * Math.sin(r(a1))], p2 = [c[0] + rad * Math.cos(r(a2)), c[1] + rad * Math.sin(r(a2))];
  const large = Math.abs(a2 - a1) > 180 ? 1 : 0, sw = a2 > a1 ? 1 : 0;
  return `<path d="M${c[0]},${c[1]} L${p1[0]},${p1[1]} A${rad},${rad} 0 ${large} ${sw} ${p2[0]},${p2[1]} Z" fill="${K.cyan}" fill-opacity="0.7" stroke="${col}" stroke-width="1.6"/>`;
};
const sdeg = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
const ground = (x1, x2, y) => `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${K.eqL}" stroke-width="3"/>`;
const shadow = (cx, y, rx) => `<ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="5" fill="#000" fill-opacity="0.07"/>`;

// ---------- poses ----------
function runPose(hx, gy, o = {}) {
  const H = [hx, gy - 118];
  return figure({ hip: H, lean: o.lean ?? 3, look: o.look, ghost: o.ghost,
    legs: { near: { A: o.nearA ?? [hx + 4, gy - 12] }, far: { A: o.farA ?? [hx - 60, gy - 58], toe: o.farToe } },
    arms: o.arms ?? { near: { ua: -28 }, far: { ua: 28 } } });
}
function walkPose(hx, gy, o = {}) {
  const H = [hx, gy - 116];
  return figure({ hip: H, lean: 0, look: o.look, legs: { near: { A: [hx + 40, gy - 14], toe: [hx + 52, gy - 22] }, far: { A: [hx - 36, gy - 16], toe: [hx - 22, gy - 3] } }, arms: o.arms ?? { near: { ua: -24 }, far: { ua: 26 } } });
}

// ---------- 1. Treadmill ----------
function treadmill(o = {}) {
  const W = 620, H = 400, gy = 320; let b = ground(20, 600, 352);
  b += `<path d="M60,${gy + 4} L470,${gy + 4} L490,${gy + 30} L60,${gy + 30} Z" fill="${K.eqL}"/><rect x="60" y="${gy - 2}" width="410" height="10" rx="5" fill="${K.eq}"/>`;
  b += `<rect x="470" y="${gy - 22}" width="70" height="52" rx="10" fill="${K.eq}"/><line x1="515" y1="${gy - 22}" x2="540" y2="150" stroke="${K.eq}" stroke-width="10" stroke-linecap="round"/>`;
  b += `<rect x="505" y="120" width="80" height="40" rx="8" fill="${K.eq}"/><rect x="515" y="128" width="48" height="22" rx="4" fill="${K.cyan}" fill-opacity="0.6"/>`;
  b += `<line x1="515" y1="200" x2="350" y2="200" stroke="${K.eq}" stroke-width="8" stroke-linecap="round"/><line x1="350" y1="200" x2="350" y2="${gy - 2}" stroke="${K.eq}" stroke-width="6"/>`;
  b += `<rect x="60" y="${gy + 30}" width="430" height="6" fill="${K.eqL}"/>`;
  const hx = o.hx ?? 395;
  const f = o.holding ? runPose(hx, gy, { lean: -4, look: 18, arms: { near: { W: [470, 198] }, far: { W: [462, 196] } } }) : runPose(hx, gy, { look: o.look });
  b += shadow(hx - 20, gy + 2, 70) + f.svg;
  if (!o.holding) b += `<path d="M${f.j.H[0] + 10},${f.j.H[1] - 2} C460,240 500,180 520,162" stroke="${K.royal}" stroke-width="1.6" fill="none" stroke-dasharray="3 3"/><circle cx="${f.j.H[0] + 12}" cy="${f.j.H[1] - 2}" r="4" fill="${K.cyan}" stroke="${K.royal}"/>`;
  // front-third marker
  b += `<rect x="333" y="${gy + 40}" width="137" height="8" rx="4" fill="${K.cyan}"/>`;
  return { W, H, b, f };
}
// ---------- 2. Stationary bike ----------
function bike(o = {}) {
  const W = 560, H = 400, crank = [300, 300], cr = 44; let b = ground(20, 540, 372);
  b += `<path d="M150,370 L230,300 L300,${crank[1]} L420,370 Z" fill="none" stroke="${K.eq}" stroke-width="10" stroke-linejoin="round"/>`;
  b += `<line x1="230" y1="300" x2="${o.seatX ?? 238}" y2="${o.seatY ?? 196}" stroke="${K.eq}" stroke-width="10"/><rect x="${(o.seatX ?? 238) - 32}" y="${(o.seatY ?? 196) - 8}" width="62" height="14" rx="7" fill="${K.txt}"/>`;
  b += `<line x1="300" y1="${crank[1]}" x2="402" y2="190" stroke="${K.eq}" stroke-width="10"/><path d="M402,190 L440,190 Q458,190 452,206" stroke="${K.txt}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
  b += `<circle cx="${crank[0]}" cy="${crank[1]}" r="${cr}" fill="none" stroke="${K.eqL}" stroke-width="3" stroke-dasharray="5 4"/><circle cx="${crank[0]}" cy="${crank[1]}" r="9" fill="${K.eq}"/>`;
  b += `<ellipse cx="410" cy="320" rx="46" ry="46" fill="${K.eqL}"/><ellipse cx="410" cy="320" rx="36" ry="36" fill="#FFFFFF"/>`;
  const pBot = [crank[0], crank[1] + cr], pTop = [crank[0], crank[1] - cr];
  const Hh = o.hip ?? [229, 192];
  const nA = o.nA ?? add(pBot, [-10, -10]), fA = o.fA ?? add(pTop, [-10, -10]);
  const f = figure({ hip: Hh, lean: o.lean ?? 52, legs: { near: { A: nA, toe: add(nA, [16, 8]) }, far: { A: fA, toe: add(fA, [16, 8]) } }, arms: { near: { W: [442, 192], ef: -1 }, far: { W: [436, 190], ef: -1 } } });
  b += `<line x1="${pBot[0] - 12}" y1="${pBot[1]}" x2="${pBot[0] + 12}" y2="${pBot[1]}" stroke="${K.txt}" stroke-width="6"/><line x1="${pTop[0] - 12}" y1="${pTop[1]}" x2="${pTop[0] + 12}" y2="${pTop[1]}" stroke="${K.txt}" stroke-width="6"/>`;
  b += f.svg;
  return { W, H, b, f, pBot, pTop };
}
// knee angle helper (interior angle at knee) and hip→ankle solve for a target flexion
function solveHipForKnee(ankle, flexDeg, dirDeg) { const interior = 180 - flexDeg; const d = Math.sqrt(L.th ** 2 + L.sh ** 2 - 2 * L.th * L.sh * Math.cos(r(interior))); return [ankle[0] - d * Math.sin(r(dirDeg)), ankle[1] - d * Math.cos(r(dirDeg))]; }
function bikeSetup(kind) {
  const crank = [300, 300], cr = 44, ank = [crank[0] - 10, crank[1] + cr - 10];
  const hipC = solveHipForKnee(ank, 27.5, 22);
  if (kind === "correct") { const B = bike({ hip: hipC, seatX: hipC[0] + 6, seatY: hipC[1] + 6 }); const k = B.f.j.nK;
    const a1 = sdeg(k, B.f.j.H), a2 = sdeg(k, B.f.j.nA); B.b += `<line x1="${k[0]}" y1="${k[1]}" x2="${k[0] + (k[0] - B.f.j.H[0]) * 0.9}" y2="${k[1] + (k[1] - B.f.j.H[1]) * 0.9}" stroke="${K.txt}" stroke-width="1.4" stroke-dasharray="4 3"/>`;
    const ext = sdeg(B.f.j.H, k); B.b += angArc(k, ext, a2, 34); return B; }
  if (kind === "high") { const hipH = solveHipForKnee([ank[0] - 6, ank[1] + 6], 2, 22); return bike({ hip: hipH, seatX: hipH[0] + 6, seatY: hipH[1] + 6, nA: [ank[0] - 6, ank[1] + 6] }); }
  // top of stroke check (correct seat, far leg at 12 o'clock shown as near leg)
  const B = bike({ hip: hipC, seatX: hipC[0] + 6, seatY: hipC[1] + 6, nA: [crank[0] - 10, crank[1] - cr - 10], fA: [crank[0] - 10, crank[1] + cr - 10] });
  B.b += `<line x1="${B.f.j.H[0] - 40}" y1="${B.f.j.H[1]}" x2="${B.f.j.nK[0] + 50}" y2="${B.f.j.H[1]}" stroke="${K.txt}" stroke-width="1.4" stroke-dasharray="5 4"/>`;
  return B;
}
// ---------- 3. Rowing machine ----------
function rower(phase) {
  const W = 600, H = 300, gy = 270; let b = ground(10, 590, gy + 22);
  b += `<rect x="40" y="${gy}" width="470" height="12" rx="6" fill="${K.eq}"/><circle cx="530" cy="${gy - 40}" r="48" fill="${K.eqL}"/><circle cx="530" cy="${gy - 40}" r="34" fill="#FFFFFF"/><circle cx="530" cy="${gy - 40}" r="8" fill="${K.eq}"/>`;
  b += `<line x1="458" y1="${gy - 6}" x2="472" y2="${gy - 64}" stroke="${K.txt}" stroke-width="8" stroke-linecap="round"/>`;
  const ank = [458, gy - 26], seatY = gy - 22;
  const P = {
    catch: { hip: [420, seatY - 12], lean: 22, hand: [500, gy - 62] },
    drive: { hip: [375, seatY - 12], lean: 22, hand: [458, gy - 70] },
    finish: { hip: [342, seatY - 12], lean: -22, hand: null },
    recovery: { hip: [360, seatY - 12], lean: 18, hand: [450, gy - 66] },
  }[phase];
  const neck = add(P.hip, [L.tor * Math.sin(r(P.lean)), -L.tor * Math.cos(r(P.lean))]);
  const hand = P.hand ?? add(add(P.hip, [L.tor * 0.55 * Math.sin(r(P.lean)), -L.tor * 0.55 * Math.cos(r(P.lean))]), [16, 0]);
  const f = figure({ hip: P.hip, lean: P.lean, legs: { near: { A: ank, toe: [470, gy - 44], kf: 1 }, far: { A: add(ank, [-4, 2]), toe: [466, gy - 42], kf: 1 } }, arms: { near: { W: hand, ef: -1 }, far: { W: add(hand, [-4, -2]), ef: -1 } } });
  b += `<rect x="${P.hip[0] - 30}" y="${seatY - 2}" width="58" height="12" rx="6" fill="${K.txt}"/>`;
  b += `<line x1="${hand[0] + 6}" y1="${hand[1]}" x2="512" y2="${gy - 52}" stroke="${K.txt}" stroke-width="2.2"/>`;
  b += f.svg + `<rect x="${hand[0] - 3}" y="${hand[1] - 12}" width="8" height="24" rx="3" fill="${K.txt}"/>`;
  if (phase === "catch") b += `<line x1="${ank[0]}" y1="${ank[1] + 6}" x2="${ank[0]}" y2="${f.j.nK[1] - 16}" stroke="${K.txt}" stroke-width="1.4" stroke-dasharray="4 3"/>`;
  return { W, H, b, f };
}
// ---------- 4. Stair stepper ----------
function stepper(o = {}) {
  const W = 460, H = 420, gy = 380; let b = ground(10, 450, gy + 12);
  b += `<rect x="150" y="${gy - 10}" width="250" height="22" rx="6" fill="${K.eq}"/><line x1="380" y1="${gy - 10}" x2="390" y2="150" stroke="${K.eq}" stroke-width="12" stroke-linecap="round"/><rect x="360" y="122" width="74" height="40" rx="8" fill="${K.eq}"/>`;
  b += `<line x1="388" y1="200" x2="250" y2="200" stroke="${K.eq}" stroke-width="8" stroke-linecap="round"/>`;
  const up = [255, gy - 72], dn = [262, gy - 32];
  b += `<rect x="${up[0] - 34}" y="${up[1]}" width="74" height="12" rx="4" fill="${K.txt}"/><rect x="${dn[0] - 34}" y="${dn[1]}" width="74" height="12" rx="4" fill="${K.txt}"/>`;
  b += `<line x1="${up[0] + 40}" y1="${up[1] + 6}" x2="350" y2="${gy - 40}" stroke="${K.eq}" stroke-width="5"/><line x1="${dn[0] + 40}" y1="${dn[1] + 6}" x2="350" y2="${gy - 40}" stroke="${K.eq}" stroke-width="5"/>`;
  const lean = o.lean ?? 0, hip = o.hip ?? [242, gy - 160];
  const f = figure({ hip, lean, look: o.look, legs: { near: { A: [dn[0] - 6, dn[1] - 8], toe: [dn[0] + 14, dn[1] - 2] }, far: { A: [up[0] - 8, up[1] - 8], toe: [up[0] + 14, up[1] - 2] } }, arms: { near: { W: o.leanW ?? [300, 196] }, far: { W: o.leanW ? add(o.leanW, [-6, -2]) : [292, 194] } } });
  b += f.svg;
  b += `<line x1="196" y1="${up[1] + 6}" x2="196" y2="${dn[1] + 6}" stroke="${K.royal}" stroke-width="1.6" marker-start="url(#aR)" marker-end="url(#aR)"/>`;
  return { W, H, b, f, up, dn };
}
// ---------- 5. Elliptical ----------
function elliptical(o = {}) {
  const W = 520, H = 420, gy = 380; let b = ground(10, 510, gy + 12);
  b += `<rect x="70" y="${gy - 6}" width="380" height="18" rx="6" fill="${K.eq}"/><ellipse cx="400" cy="${gy - 60}" rx="46" ry="46" fill="${K.eqL}"/><ellipse cx="400" cy="${gy - 60}" rx="32" ry="32" fill="#FFFFFF"/>`;
  b += `<ellipse cx="250" cy="${gy - 40}" rx="120" ry="22" fill="none" stroke="${K.eqL}" stroke-width="2.4" stroke-dasharray="6 5"/>`;
  b += `<line x1="420" y1="${gy - 100}" x2="430" y2="140" stroke="${K.eq}" stroke-width="10" stroke-linecap="round"/><rect x="404" y="114" width="62" height="34" rx="7" fill="${K.eq}"/>`;
  const pF = [300, gy - 44], pB = [190, gy - 36];
  b += `<rect x="${pF[0] - 34}" y="${pF[1]}" width="70" height="11" rx="4" fill="${K.txt}"/><rect x="${pB[0] - 34}" y="${pB[1]}" width="70" height="11" rx="4" fill="${K.txt}"/>`;
  b += `<line x1="${pF[0] + 30}" y1="${pF[1] + 5}" x2="400" y2="${gy - 60}" stroke="${K.eq}" stroke-width="5"/><line x1="${pB[0] + 30}" y1="${pB[1] + 5}" x2="400" y2="${gy - 60}" stroke="${K.eq}" stroke-width="5"/>`;
  b += `<line x1="380" y1="300" x2="300" y2="140" stroke="${K.eq}" stroke-width="8" stroke-linecap="round"/><line x1="388" y1="300" x2="330" y2="146" stroke="${K.eqL}" stroke-width="7" stroke-linecap="round"/>`;
  const hip = o.hip ?? [250, gy - 170];
  const heelLift = o.heel ? -16 : 0;
  const f = figure({ hip, lean: o.lean ?? 2, legs: { near: { A: [pF[0] - 8, pF[1] - 8], toe: [pF[0] + 14, pF[1] - 2] }, far: { A: [pB[0] - 2, pB[1] - 8 + heelLift], toe: [pB[0] + 16, pB[1] - 2] } }, arms: { near: { W: o.leanW ?? [300, 152] }, far: { W: o.leanW ? add(o.leanW, [-6, 4]) : [330, 160] } } });
  b += f.svg;
  return { W, H, b, f };
}
// ---------- 6/7. Walking and running ----------
function walking() {
  const W = 560, H = 420, gy = 380; let b = ground(10, 550, gy + 2) + shadow(250, gy, 90);
  const f = walkPose(250, gy, { arms: { near: { ua: -26 }, far: { ua: 30 } } });
  b += f.svg;
  b += `<line x1="${f.j.head[0]}" y1="${f.j.head[1] - 8}" x2="${f.j.H[0]}" y2="${f.j.H[1] + 10}" stroke="${K.mid}" stroke-width="1.8" stroke-dasharray="6 4"/>`;
  // foot inset: heel-to-ball roll
  b += `<g transform="translate(420,60)"><path d="M40,0 C70,0 78,40 74,80 C70,120 70,160 52,176 C36,190 18,180 16,160 C12,120 10,80 14,40 C18,10 26,0 40,0 Z" fill="${K.cream}" stroke="${K.edge}" stroke-width="1.5"/>`;
  b += `<path d="M24,160 C20,130 22,100 34,70 C42,50 50,36 52,24" fill="none" stroke="${K.royal}" stroke-width="3" marker-end="url(#aR)"/><circle cx="24" cy="162" r="6" fill="${K.mid}"/></g>`;
  return { W, H, b, f };
}
function running() {
  const W = 560, H = 420, gy = 380; let b = ground(10, 550, gy + 2) + shadow(250, gy, 80);
  const f = runPose(250, gy, { lean: 3.5, arms: { near: { ua: -24 }, far: { ua: 26 } } });
  b += f.svg;
  // lean line heel→head
  b += `<line x1="${f.j.nA[0] - 4}" y1="${gy}" x2="${f.j.head[0]}" y2="${f.j.head[1] - 20}" stroke="${K.mid}" stroke-width="1.8" stroke-dasharray="6 4"/><line x1="${f.j.nA[0] - 4}" y1="${gy}" x2="${f.j.nA[0] - 4}" y2="${f.j.head[1] - 20}" stroke="${K.edge}" stroke-width="1.2"/>`;
  // hip vertical to foot
  b += `<line x1="${f.j.H[0]}" y1="${f.j.H[1]}" x2="${f.j.H[0]}" y2="${gy + 2}" stroke="${K.royal}" stroke-width="1.4" stroke-dasharray="3 3"/>`;
  // hand oscillation arc ±20°
  const c = f.j.sh, rr = 92; b += `<path d="M${c[0] + rr * Math.sin(r(-20))},${c[1] + rr * Math.cos(r(-20))} A${rr},${rr} 0 0 0 ${c[0] + rr * Math.sin(r(20))},${c[1] + rr * Math.cos(r(20))}" fill="none" stroke="${K.cyan}" stroke-width="4" marker-start="url(#aC)" marker-end="url(#aC)"/>`;
  return { W, H, b, f };
}
// ---------- 8. Freestyle swimming panels (top and side views) ----------
function swimTop(kind) { // body seen from above, head to the right
  const W = 270, H = 170; let b = `<rect x="0" y="0" width="${W}" height="${H}" rx="10" fill="url(#gWater)"/>`;
  b += `<ellipse cx="120" cy="85" rx="62" ry="24" fill="${K.near}"/><circle cx="192" cy="85" r="15" fill="${K.near}"/>`;
  b += `<line x1="62" y1="74" x2="10" y2="70" stroke="${K.near}" stroke-width="12" stroke-linecap="round"/><line x1="62" y1="96" x2="10" y2="100" stroke="${K.near}" stroke-width="12" stroke-linecap="round"/>`;
  const shY = 62;
  if (kind === "inline") b += `<path d="M160,${shY} L252,${shY - 6}" stroke="${K.near}" stroke-width="11" stroke-linecap="round"/><line x1="170" y1="${shY}" x2="250" y2="${shY}" stroke="${K.cyan}" stroke-width="2" stroke-dasharray="5 4"/>`;
  if (kind === "cross") b += `<path d="M160,${shY} L240,${85}" stroke="${K.near}" stroke-width="11" stroke-linecap="round"/><line x1="170" y1="${shY}" x2="250" y2="${shY}" stroke="${K.cyan}" stroke-width="2" stroke-dasharray="5 4"/><line x1="200" y1="85" x2="262" y2="85" stroke="${K.mut}" stroke-width="1.4" stroke-dasharray="3 3"/>`;
  if (kind === "early") b += `<path d="M160,${shY} L200,${shY - 6}" stroke="${K.near}" stroke-width="11" stroke-linecap="round"/>`;
  if (kind === "full") b += `<path d="M160,${shY} L254,${shY - 4}" stroke="${K.near}" stroke-width="11" stroke-linecap="round"/>`;
  return { W, H, b };
}
function swimSide(kind) {
  const W = 270, H = 170; let b = `<rect x="0" y="0" width="${W}" height="${H}" rx="10" fill="url(#gWater)"/><line x1="0" y1="62" x2="${W}" y2="62" stroke="#FFFFFF" stroke-width="2.5"/>`;
  const hipY = kind === "drop" ? 104 : 72, headY = kind === "drop" ? 56 : 70;
  b += `<line x1="90" y1="${hipY}" x2="190" y2="${(hipY + headY) / 2 + 2}" stroke="${K.torso}" stroke-width="24" stroke-linecap="round"/><circle cx="212" cy="${headY}" r="14" fill="${K.near}"/>`;
  b += `<line x1="90" y1="${hipY}" x2="20" y2="${hipY + (kind === "drop" ? 30 : 4)}" stroke="${K.near}" stroke-width="15" stroke-linecap="round"/>`;
  b += `<line x1="186" y1="${(hipY + headY) / 2}" x2="255" y2="${headY + 6}" stroke="${K.near}" stroke-width="10" stroke-linecap="round"/>`;
  if (kind === "drop") b += `<path d="M60,140 L60,120" stroke="${K.royal}" stroke-width="2.2" marker-end="url(#aR)"/>`;
  return { W, H, b };
}
function swimPull(kind) { // side view underwater arm path
  const W = 270, H = 170; let b = `<rect x="0" y="0" width="${W}" height="${H}" rx="10" fill="url(#gWater)"/><line x1="0" y1="40" x2="${W}" y2="40" stroke="#FFFFFF" stroke-width="2.5"/>`;
  b += `<line x1="70" y1="58" x2="190" y2="56" stroke="${K.torso}" stroke-width="22" stroke-linecap="round"/><circle cx="212" cy="54" r="13" fill="${K.near}"/>`;
  if (kind === "high") { b += `<path d="M180,60 L215,96 L150,118" stroke="${K.near}" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M230,80 C230,120 140,140 70,112" stroke="${K.mid}" stroke-width="2.4" fill="none" stroke-dasharray="5 4" marker-end="url(#aC)"/>`; }
  else { b += `<path d="M180,60 L170,140" stroke="${K.near}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M230,80 C220,130 180,146 140,140" stroke="${K.mid}" stroke-width="2.4" fill="none" stroke-dasharray="5 4" marker-end="url(#aC)"/>`; }
  return { W, H, b };
}
function swimBreath(kind) {
  const W = 270, H = 170; let b = `<rect x="0" y="0" width="${W}" height="${H}" rx="10" fill="url(#gWater)"/><line x1="0" y1="70" x2="${W}" y2="70" stroke="#FFFFFF" stroke-width="2.5"/>`;
  if (kind === "side") { b += `<line x1="60" y1="80" x2="170" y2="80" stroke="${K.torso}" stroke-width="24" stroke-linecap="round"/><circle cx="194" cy="76" r="14" fill="${K.near}"/><path d="M194,58 C214,52 228,62 226,76" stroke="${K.royal}" stroke-width="2.2" fill="none" marker-end="url(#aR)"/>`; }
  else { b += `<line x1="60" y1="92" x2="170" y2="84" stroke="${K.torso}" stroke-width="24" stroke-linecap="round"/><circle cx="196" cy="58" r="14" fill="${K.near}"/><path d="M196,40 L196,26" stroke="${K.royal}" stroke-width="2.2" marker-end="url(#aR)"/>`; }
  for (let i = 0; i < 4; i++) b += `<circle cx="${150 + i * 14}" cy="${110 + (i % 2) * 8}" r="${3 + i}" fill="#FFFFFF" fill-opacity="0.8"/>`;
  return { W, H, b };
}

// ---------- physiology ----------
function o2path() {
  const W = 640, H = 380; let b = "";
  // lungs
  b += `<path d="M120,60 C80,60 60,120 64,180 C66,220 96,236 118,222 C134,212 134,160 134,110 C134,80 132,60 120,60 Z" fill="url(#gLung)" stroke="${K.edge}"/><path d="M158,60 C198,60 218,120 214,180 C212,220 182,236 160,222 C144,212 144,160 144,110 C144,80 146,60 158,60 Z" fill="url(#gLung)" stroke="${K.edge}"/>`;
  b += `<line x1="139" y1="20" x2="139" y2="92" stroke="${K.edge}" stroke-width="10" stroke-linecap="round"/>`;
  // heart
  b += `<path d="M300,150 C300,120 340,110 352,138 C364,110 404,120 404,150 C404,190 352,226 352,236 C352,226 300,190 300,150 Z" fill="url(#gHeart)"/>`;
  // vessels: lungs→heart (cyan), heart→muscle (royal), muscle→heart (grey)
  b += `<path d="M214,150 C250,140 270,140 300,150" stroke="${K.mid}" stroke-width="7" fill="none" marker-end="url(#aC)"/>`;
  b += `<path d="M380,190 C430,230 460,250 500,260" stroke="${K.royal}" stroke-width="8" fill="none" marker-end="url(#aR)"/>`;
  b += `<path d="M500,300 C450,300 380,290 340,236" stroke="${K.eq}" stroke-width="6" fill="none" marker-end="url(#aG)" stroke-dasharray="7 5"/>`;
  // muscle with mitochondria
  b += `<rect x="505" y="226" width="120" height="90" rx="40" fill="url(#gMus)"/>`;
  [[540, 250], [580, 262], [552, 290], [596, 298]].forEach(([x, y]) => (b += `<ellipse cx="${x}" cy="${y}" rx="14" ry="7" fill="${K.cyan}" stroke="#FFFFFF" stroke-width="1.5"/><path d="M${x - 9},${y} q4,-5 8,0 q4,5 8,0" stroke="${K.royal}" stroke-width="1.2" fill="none"/>`));
  b += `<path d="M139,8 L139,40" stroke="${K.mid}" stroke-width="3" marker-end="url(#aC)"/>`;
  // central / peripheral brackets
  b += `<line x1="60" y1="340" x2="440" y2="340" stroke="${K.royal}" stroke-width="3"/><line x1="60" y1="332" x2="60" y2="348" stroke="${K.royal}" stroke-width="3"/><line x1="440" y1="332" x2="440" y2="348" stroke="${K.royal}" stroke-width="3"/>`;
  b += `<line x1="470" y1="340" x2="630" y2="340" stroke="${K.mid}" stroke-width="3"/><line x1="470" y1="332" x2="470" y2="348" stroke="${K.mid}" stroke-width="3"/><line x1="630" y1="332" x2="630" y2="348" stroke="${K.mid}" stroke-width="3"/>`;
  return { W, H, b };
}
function heatBody() {
  const W = 560, H = 420; let b = "";
  const cx = 280, gy = 405;
  // front-facing standing mannequin
  b += `<circle cx="${cx}" cy="60" r="26" fill="${K.near}"/><line x1="${cx}" y1="86" x2="${cx}" y2="100" stroke="${K.near}" stroke-width="16"/>`;
  b += `<path d="M${cx - 48},106 L${cx + 48},106 L${cx + 38},230 L${cx - 38},230 Z" fill="${K.torso}" stroke="${K.torso}" stroke-width="14" stroke-linejoin="round"/>`;
  b += ln([cx - 52, 112], [cx - 72, 200], 16, K.near) + ln([cx - 72, 200], [cx - 78, 270], 14, K.near) + ln([cx + 52, 112], [cx + 72, 200], 16, K.near) + ln([cx + 72, 200], [cx + 78, 270], 14, K.near);
  b += ln([cx - 22, 236], [cx - 28, 320], 22, K.near) + ln([cx - 28, 320], [cx - 30, gy - 10], 18, K.near) + ln([cx + 22, 236], [cx + 28, 320], 22, K.near) + ln([cx + 28, 320], [cx + 30, gy - 10], 18, K.near);
  // heart, gut, vessels, sweat drops, thermometer
  b += `<path d="M${cx - 2},140 C${cx - 2},128 ${cx + 14},124 ${cx + 19},136 C${cx + 24},124 ${cx + 40},128 ${cx + 40},140 C${cx + 40},156 ${cx + 19},170 ${cx + 19},176 C${cx + 19},170 ${cx - 2},156 ${cx - 2},140 Z" fill="${K.cyan}" stroke="#FFFFFF" stroke-width="1.5"/>`;
  b += `<ellipse cx="${cx}" cy="205" rx="24" ry="14" fill="none" stroke="${K.cyan}" stroke-width="3"/>`;
  [[cx - 90, 140], [cx + 96, 150], [cx - 62, 96], [cx + 66, 92], [cx - 100, 240]].forEach(([x, y]) => (b += `<path d="M${x},${y} C${x - 7},${y + 10} ${x - 7},${y + 18} ${x},${y + 18} C${x + 7},${y + 18} ${x + 7},${y + 10} ${x},${y} Z" fill="${K.mid}"/>`));
  b += `<rect x="${cx + 120}" y="40" width="16" height="90" rx="8" fill="#FFFFFF" stroke="${K.edge}" stroke-width="1.5"/><rect x="${cx + 124}" y="80" width="8" height="46" rx="4" fill="${K.royal}"/><circle cx="${cx + 128}" cy="136" r="13" fill="${K.royal}"/>`;
  return { W, H, b };
}
function lhtl() {
  const W = 640, H = 360; let b = `<rect x="0" y="0" width="${W}" height="${H}" rx="12" fill="url(#gSky)"/>`;
  b += `<path d="M20,330 L200,90 L270,150 L330,70 L470,330 Z" fill="url(#gMtn)"/><path d="M180,116 L200,90 L222,110 L206,118 Z" fill="#FFFFFF"/><path d="M314,92 L330,70 L350,98 L332,104 Z" fill="#FFFFFF"/>`;
  b += `<rect x="440" y="300" width="200" height="40" fill="url(#gWater)"/><rect x="420" y="326" width="220" height="10" fill="${K.eqL}"/>`;
  // house on the mountain
  b += `<path d="M232,176 L252,160 L272,176 L272,198 L232,198 Z" fill="${K.cream}" stroke="${K.txt}" stroke-width="1.5"/><rect x="246" y="184" width="10" height="14" fill="${K.royal}"/>`;
  // runner at sea level (small)
  const f = runPose(0, 0, {}); b += `<g transform="translate(560,322) scale(0.34)">${f.svg}</g>`;
  b += `<path d="M282,190 C380,200 470,240 520,290" stroke="${K.royal}" stroke-width="2.4" fill="none" stroke-dasharray="7 5" marker-end="url(#aR)"/><path d="M520,262 C470,214 380,174 286,168" stroke="${K.mid}" stroke-width="2.4" fill="none" stroke-dasharray="7 5" marker-end="url(#aC)"/>`;
  return { W, H, b };
}

const ALL = {
  treadmill: () => treadmill(), treadmillHold: () => treadmill({ holding: true }),
  bikeCorrect: () => bikeSetup("correct"), bikeHigh: () => bikeSetup("high"), bikeTop: () => bikeSetup("top"),
  rowCatch: () => rower("catch"), rowDrive: () => rower("drive"), rowFinish: () => rower("finish"), rowRecovery: () => rower("recovery"),
  stepper: () => stepper(), stepperLean: () => stepper({ lean: 22, hip: [226, 220], leanW: [282, 204], look: 10 }),
  elliptical: () => elliptical(), ellipticalErr: () => elliptical({ lean: 24, heel: true, hip: [232, 214], leanW: [300, 196] }),
  walking, running,
  swInline: () => swimTop("inline"), swCross: () => swimTop("cross"), swEarly: () => swimTop("early"), swFull: () => swimTop("full"),
  swHigh: () => swimPull("high"), swStraight: () => swimPull("straight"), swSide: () => swimBreath("side"), swLift: () => swimBreath("lift"),
  swLevel: () => swimSide("level"), swDrop: () => swimSide("drop"),
  o2path, heatBody, lhtl,
};
module.exports = async function (h) {
  const out = {};
  for (const [k, f] of Object.entries(ALL)) { const d = f(); out[k] = { W: d.W, H: d.H, data: await render(d.W, d.H, d.b) }; }
  // place an illustration; scale k (1 = 100 units per inch); labels are [x, y, w, text, opts] in SVG units
  out.place = (s, key, x, y, k = 1, labels = []) => {
    const d = out[key]; s.addImage({ data: d.data, x, y, w: (d.W / 100) * k, h: (d.H / 100) * k });
    labels.forEach(([lx, ly, lw, t, o = {}]) => o.to && h.line(s, x + ((o.from ?? [lx, ly + 12])[0] / 100) * k, y + ((o.from ?? [lx, ly + 12])[1] / 100) * k, x + (o.to[0] / 100) * k, y + (o.to[1] / 100) * k, C.MUT, 0.9));
    labels.forEach(([lx, ly, lw, t, o = {}]) => h.T(s, t, { x: x + (lx / 100) * k, y: y + (ly / 100) * k, w: (lw / 100) * k, h: o.h ?? 0.3, fontSize: o.fs ?? 9.5, bold: o.b ?? true, color: o.c ?? C.ROYAL, align: o.a ?? "left", valign: "top" }));
  };
  return out;
};
