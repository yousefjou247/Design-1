# Bioenergetics of Exercise — Teaching Deck
## PHASE 1: Scientific Review & Slide Storyboard

**Status:** Awaiting approval. No PowerPoint has been built yet.
**Reference check:** All PMIDs/DOIs were checked against PubMed on 2026-12-07. Textbook content (NSCA) could not be opened directly from here; NSCA-derived values are marked as such and should be spot-checked against your copy.

---

## A. SOURCE COMPARISON

| | **Source 1** — `bioenergetics_learning_guide (1).md` | **Source 2** — `bioenergetics_learning_guide.md` |
|---|---|---|
| Role in this project | **Learning structure and coaching priorities** | **Supporting detail, diagrams, references** |
| Strength | Clean NSCA-aligned values, coherent coaching logic, beginner-appropriate depth | More mechanisms, equations, visual ideas (pyruvate fork, VO₂ curve, mTOR/AMPK sketch), research layer |
| Weakness | No external references; some recommendations stated as universal rules; a few numbers with no source (energy % table, "24 h separation") | **6 of 11 PMIDs point to unrelated papers**, one wrong DOI, several findings over-stated or mis-paraphrased, broken LaTeX (`ext{`), internal number conflicts |
| How I used it | Backbone of the sequence and the "what a coach must know" filter | Mechanism detail + visuals, **only after** checking each claim; corrected references replace its citations |

**Main contradictions between the two documents**

| Topic | Source 1 | Source 2 | Resolution |
|---|---|---|---|
| ATP invested in glycolysis (glucose) | 2 ATP in, 4 out → net 2 | "Requires 1 ATP (hexokinase)" | Source 1 is correct: 2 ATP invested (hexokinase + PFK steps); glycogen skips hexokinase → net 3 |
| ATP per glycogen (oxidative) | 34 "via malate-aspartate shuttle" | 33–34 | Use **~33** (glucose ~32 + 1). The shuttle explanation in Source 1 is mis-attributed — the shuttle type changes yield for both substrates |
| Palmitate yield | ">100 ATP" | ">100" **and** "net 129" in the same line | Use **>100** (129 is the older P/O-ratio estimate) |
| Phosphagen dominant window | 0–6 s | 5–10 s | Teach **dominant 0–6 s, still major to ~10 s** |
| Oxidative work:rest | 1:1–1:3, "rest equal to work" | 1:1–1:3, "equal to **or half** work time" | "Half" contradicts 1:1–1:3. Use **1:1–1:3** |
| Glycogen 0.7–3.0 g/kg/2 h | An **intake** recommendation | A glycogen **synthesis rate** | It is an intake guideline. Source 2's interpretation is wrong |
| Concurrent-training separation | "≥24 h" | "6–24 h" | Neither is sourced. Verified evidence supports **≥3 h** for explosive-strength protection (Schumann 2022) |
| EPOC | "Significantly increases post-workout calorie burn" | "Driven by intensity, **not duration**" | Both overstated — see audit #22–23 |

---

## B. SCIENTIFIC AUDIT

**Status key:** ✅ Supported · 🟡 Needs clarification · 🔴 Potentially misleading · 🔍 Requires verification · ⚪ Not sufficiently supported by the provided sources

### B1. Reference integrity (Source 2)

| # | Citation as given | Status | Issue | Verified reference |
|---|---|---|---|---|
| R1 | Robergs 2004, PMID 15308499 | ✅ | Correct | [10.1152/ajpregu.00114.2004](https://doi.org/10.1152/ajpregu.00114.2004) |
| R2 | Harris 1976, **PMID 947238** | 🔴 | PMID = a JAMA paper on adverse drug reactions. Author list also wrong ("Edwards RH, Edwards RH") | **PMID 1034909** · Harris RC, Edwards RH, Hultman E, et al. · [10.1007/BF00585149](https://doi.org/10.1007/BF00585149) |
| R3 | Bogdanis 1996, **PMID 8764273** | 🔴 | PMID = a lung-transplant study. Title also wrong ("glycolysis" → actually "**aerobic metabolism**") | **PMID 8964751** · [10.1152/jappl.1996.80.3.876](https://doi.org/10.1152/jappl.1996.80.3.876) |
| R4 | Menzies 2010, PMID 20544484 | ✅ ref / 🔴 finding | Reference correct, finding misquoted (see #16) | [10.1080/02640414.2010.481721](https://doi.org/10.1080/02640414.2010.481721) |
| R5 | Wilson 2012, PMID 22002517 | ✅ | Effect sizes quoted correctly | [10.1519/JSC.0b013e31823a3e2d](https://doi.org/10.1519/JSC.0b013e31823a3e2d) |
| R6 | Fyfe 2014, PMID 24728927 | ✅ ref / 🔴 use | Reference correct, but the review **contradicts** the deck's mTOR diagram (see #26) | [10.1007/s40279-014-0162-1](https://doi.org/10.1007/s40279-014-0162-1) |
| R7 | Buchheit & Laursen Part I, PMID 23539308 | ✅ | Correct | [10.1007/s40279-013-0029-x](https://doi.org/10.1007/s40279-013-0029-x) |
| R8 | Buchheit & Laursen Part II, **PMID 23877960** | 🔴 | PMID = an ENT surgery paper | **PMID 23832851** · [10.1007/s40279-013-0066-5](https://doi.org/10.1007/s40279-013-0066-5) |
| R9 | Burke 2017, **PMID 28011784** | 🔴 | PMID does not resolve to this paper; DOI is correct | **PMID 27789774** · [10.1152/japplphysiol.00860.2016](https://doi.org/10.1152/japplphysiol.00860.2016) |
| R10 | Ivy 1988, **PMID 3144470** | 🔴 | PMID = a gastroenterology paper. Single-author attribution wrong | **PMID 3132449** · Ivy JL, Katz AL, Cutler CL, Sherman WM, Coyle EF · [10.1152/jappl.1988.64.4.1480](https://doi.org/10.1152/jappl.1988.64.4.1480) |
| R11 | LaForgia 2006, **PMID 17186303**, **DOI …0875001** | 🔴 | Both wrong (PMID = a hand-grip study) | **PMID 17101527** · [10.1080/02640410600552064](https://doi.org/10.1080/02640410600552064) |
| R12 | NSCA "5th ed., 2021, pp. 174–226" | 🔍 | I can't confirm the edition year or page range; a single chapter spanning 52 pages at p.174 looks unlikely for Ch. 3. Check against your copy before it goes on the references slide | — |

**New verified references I'm proposing to add** (PubMed):
- **Gastin 2001**, *Sports Med* 31(10):725–41 · PMID 11547894 · [10.2165/00007256-200131100-00003](https://doi.org/10.2165/00007256-200131100-00003) — energy-system interaction; aerobic = anaerobic at ~75 s of maximal exercise.
- **Schumann et al. 2022**, *Sports Med* 52(3):601–12 · PMID 34757594 · [10.1007/s40279-021-01587-7](https://doi.org/10.1007/s40279-021-01587-7) — updated meta-analysis, 43 studies.
- **Lundberg et al. 2022**, *Sports Med* 52(10):2391–403 · PMID 35476184 · [10.1007/s40279-022-01688-x](https://doi.org/10.1007/s40279-022-01688-x) — concurrent training and fiber-level hypertrophy.

### B2. Physiology & numbers

| # | Claim | Source | Status | Correction / clarification | Reference |
|---|---|---|---|---|---|
| 1 | Fatigue = ATP supply rate fails to meet demand; ATP falls max ~50–60% | S1, S2 | ✅ | Keep. S2 wrongly attributes the 50–60% figure to Harris/Bogdanis | NSCA |
| 2 | ATP preserved "to prevent cell death (rigor/apoptosis)" | S2 | 🔴 | Speculative framing. Teach: "fatigue reduces force output **before** ATP falls critically" | — |
| 3 | 70–80% of energy → heat, 20–30% → work | S2 | ⚪ | Reasonable general approximation, not referenced. Speaker notes only, labeled as approximate | — |
| 4 | CP stores 4–6× ATP; CK reaction; mass action | S1, S2 | ✅ | Keep | NSCA |
| 5 | PCr recovery: 50% ≈30 s, ATP 3–5 min, CP up to 8 min | S1, S2 | ✅ + 🟡 | Verified as **biphasic**: fast half-time **21–22 s**, slow half-time **>170 s**; **blocking blood flow stopped resynthesis completely** (= it is oxygen-dependent). After a 30-s sprint, PCr was only **~79% recovered at ~4 min**. Teach "3–5 min = most, not all" | Harris 1976; Bogdanis 1996 |
| 6 | PCr level predicts repeat-sprint power | S2 (misattributed) | ✅ (corrected) | Bogdanis: % PCr resynthesis correlated with % recovery of power in the first 10 s of sprint 2 (r = 0.84). Aerobic metabolism supplied ~49% of energy in the 2nd 30-s sprint — a strong teaching point for "aerobic fitness supports repeat sprints" | Bogdanis 1996 |
| 7 | Glycolysis net ATP: glucose 2, glycogen 3 | S1 ✅ / S2 🔴 | — | S2's "1 ATP invested" is wrong | NSCA |
| 8 | "Anaerobic vs aerobic glycolysis" | S1, S2 | 🟡 | Glycolysis itself never uses O₂. Pyruvate's fate depends on **rate of glycolysis vs mitochondrial capacity**, not just O₂ availability. Keep NSCA terms "fast/slow," explain this in notes | NSCA; Robergs 2004 |
| 9 | Lactate production consumes H⁺; acidosis from non-mitochondrial ATP hydrolysis | S1, S2 | ✅ + 🟡 | Supported by Robergs, which also says "lactate production retards, not causes, acidosis." S2's "consumes **two** protons" = per glucose (one per pyruvate). Note: this position has been challenged by other physiologists; teach the core point (lactate isn't the culprit) without claiming the debate is fully closed | Robergs 2004 |
| 10 | "Lactic acid is not formed in human muscle" | S1, S2 | 🟡 | Robergs's position. Teach: "at muscle pH it exists as **lactate**, and lactate production is not the cause of acidosis" | Robergs 2004 |
| 11 | "Burn" = H⁺ accumulation | S1 | 🟡 | Simplified. Teach "accumulation of metabolites, **including H⁺**" — not a single-molecule cause | — |
| 12 | DOMS = "micro-tears" | S1, S2 | 🟡 | Oversimplified. Teach: DOMS follows (especially eccentric) exercise-induced muscle damage + inflammatory/sensitization response — **not lactate** (lactate clears within ~1 h; DOMS peaks 24–72 h) | — |
| 13 | LT1 50–60% VO₂max untrained / 70–80% trained; OBLA ≈ 4 mmol/L | S1, S2 | ✅ | Keep. S2's ASCII graph puts OBLA at the wrong height — redraw | NSCA |
| 14 | Oxidative yield: glucose ~32, glycogen 33/34 | S1, S2 | 🟡 | Use ~32 / ~33 (see contradiction table) | NSCA |
| 15 | Palmitate 129 ATP | S2 | 🔴 | Outdated. Use ">100 per palmitate; >300 per triglyceride" | NSCA |
| 16 | Active recovery at "60–80% LT (~40–60% VO₂max)" clears lactate fastest; MCT mechanism | S2 | 🔴 | Menzies found **fastest clearance at 80–100% of LT**; the MCT mechanism was not tested in that study. S1's "light" active recovery is too vague → "moderate, up to ~LT" | Menzies 2010 |
| 17 | Rest: 70% fat / 30% CHO; high intensity → CHO | S1 | ✅ | Keep | NSCA |
| 18 | ">75% VO₂max = 100% carbohydrate" | S2 | 🔴 | Over-stated. Teach the **crossover**: CHO share rises progressively; near-exclusive CHO only approaching maximal intensity | — |
| 19 | Protein 3–18% in >90 min exercise | S1 | ✅ | Speaker notes only | NSCA |
| 20 | Energy % table (96/4 at 0–6 s, 75/25 at 30 s, 50/50 at 60 s, 30/70 at 150 s, 22/78 at 200 s) | S1 | 🔍 | Unsourced. Also mislabels ">3 min" as "low intensity" — these figures describe **maximal** efforts. Verified replacement: aerobic = anaerobic at **~75 s** (range 1–2 min) of maximal exercise, and the early aerobic contribution is larger than old charts suggested | Gastin 2001 |
| 21 | Continuum diagrams (both sources) | S1, S2 | 🔴 visual | Both ASCII drawings show **sequential blocks**, contradicting their own text. Redraw as overlapping curves | Gastin 2001 |
| 22 | EPOC: "intensity, not duration" | S2 | 🔴 | LaForgia: exponential relation with **intensity**, **and** EPOC rises linearly with **duration** at ≥50–60% VO₂max | LaForgia 2006 |
| 23 | EPOC "significantly increases post-workout caloric expenditure"; heavy RT ⇒ greater EPOC | S1, S2 | 🔴 | LaForgia: EPOC = **6–15% of the net O₂ cost of exercise**; its role in weight loss "generally unfounded"; resistance-exercise relationship unclear. Teach: **energy spent during the session matters far more than EPOC** | LaForgia 2006 |
| 24 | Glycogen: muscle 300–400 g, liver 70–100 g; RT depletes 20–60% | S1, S2 | ✅ | Keep. S2's "3×10 selectively depletes Type II" — 🔍 not confirmed; drop | NSCA |
| 25 | 0.7–3.0 g CHO/kg every 2 h; "1.0–1.2 g/kg/h in insulin-independent window" | S1, S2 | 🟡 | Burke: early phase (0–4 h) ~1 g/kg optimizes resynthesis; later phase (4–24 h) **total intake** matters more than timing. Ivy: delaying CHO by 2 h reduced storage rate. Coaching context: matters when the **next glycogen-heavy session is <24 h away**; for most PT clients, daily total intake is what counts | Burke 2017; Ivy 1988 |
| 26 | Interference diagram: "AMPK inhibits mTORC1!" | S2 | 🔴 | Fyfe 2014: although this is plausible from cell/animal work, **human studies had not observed such acute molecular interference**. Present as a *proposed* mechanism alongside fatigue, glycogen depletion, and volume | Fyfe 2014 |

### B3. Training recommendations

| # | Claim | Source | Status | Correction / clarification | Reference |
|---|---|---|---|---|---|
| 27 | 1–5RM rest 3–5 min "(work:rest 1:12–1:20)" | S1, S2 | 🟡 | 3–5 min is well supported by PCr kinetics. But the 1:12–1:20 **ratio** comes from the energy-system **interval** table — don't mix the two frameworks | NSCA; Harris; Bogdanis |
| 28 | Work:rest interval table (4 tiers) | S1, S2 | ✅ + 🟡 | Keep S1's version (NSCA). Fix S2's oxidative "half work time". Label it as a **starting guideline for interval conditioning**, adjusted by the client's fitness and response | NSCA |
| 29 | Hypertrophy rest 60–90 s (1:3–1:5) | S1 | 🟡 | This rest guideline comes from NSCA program-design chapters, not bioenergetics, and the 1:3–1:5 link is S1's own. Decision for you (see section F) | — |
| 30 | Checklist: "30–60 s for endurance" | S1 | 🔍 | Conflicts with my recollection of NSCA muscular-endurance guidance (≤30 s). Check your copy, or drop | NSCA |
| 31 | "30 s sprints / 30 s rest to keep muscle while burning fat" | S1 | 🔴 | Unsourced outcome claim. Also 1:1 contradicts S1's own glycolytic ratio (1:3–1:5). Drop | — |
| 32 | HIIT = ≥90% VO₂max; nine programming variables | S1, S2 | ✅ | Keep (Buchheit & Laursen list exactly nine) | Buchheit & Laursen 2013 I & II |
| 33 | Concurrent: power ES 0.55 vs 0.91, hypertrophy 0.85 vs 1.23; running (not cycling) worse | S2 | ✅ + 🟡 | Accurate for Wilson 2012, **but** the newer meta-analysis (43 studies) found **no compromise for maximal strength or whole-muscle hypertrophy**; explosive strength **was** attenuated (SMD −0.28), more when done **in the same session**, and **no running vs cycling difference**. At fiber level: small negative effect, running worse for Type I fibers | Wilson 2012; Schumann 2022; Lundberg 2022 |
| 34 | "Running adds eccentric damage" as established mechanism | S2 | 🟡 | Plausible author interpretation; present as a hypothesis | — |
| 35 | "Limit cardio to <20–30 min" | S2 | 🔍 | Wilson found negative correlations between endurance **duration/frequency** and outcomes; the specific 20–30 min threshold could not be confirmed from the verified abstract. Teach "manage frequency and duration," no fixed cut-off | Wilson 2012 |
| 36 | Separate sessions ≥24 h (S1) / 6–24 h (S2) | S1, S2 | ⚪ | Not supported by the cited sources. Verified: ≥3 h separation removed the explosive-strength penalty | Schumann 2022 |
| 37 | "Strength athletes don't need aerobic work; HIIT gives aerobic benefit without harming strength" | S1 | 🔴 | Over-stated in both directions. Bogdanis shows aerobic metabolism matters for **repeat** sprints; HIIT is still endurance training and counts toward the interference "dose." Teach: choose the aerobic dose and form that fits the goal | Bogdanis 1996; Schumann 2022 |
| 38 | "Resistance training improves endurance performance without compromising VO₂max" | S1 | ✅ (NSCA) | Keep as an NSCA statement | NSCA |

---

## C. FINAL EDUCATIONAL STRUCTURE

| Part | Purpose | Topics (original numbers) |
|---|---|---|
| **0. Hook** | Why should a coach care? | — |
| **1. The Currency** | ATP and how it's refilled | 1, 2 |
| **2. The Three Engines** | Mechanism of each system + its coaching lever | 3, 4, 5 |
| **3. How They Work Together** | Rate vs capacity, continuum, contribution by duration | 6, 7, 8 |
| **4. Recovery Physiology** | O₂ deficit, steady state, EPOC, PCr and glycogen refill | 9 + depletion/repletion parts of 3–4 |
| **5. On the Gym Floor** | Rest intervals, work:rest ratios, HIIT, concurrent training | 10, 11, 12 |
| **6. Lock It In** | Myths, takeaways, scenario check, references | 13 |

**Changes from your framework:**
- Lactate/acidosis gets its **own slide inside Glycolysis** — it's the most myth-heavy concept and must be corrected at the point of learning, then recalled in Myths.
- PCr recovery moves into the Phosphagen section (that's where it drives the rest-interval decision).
- O₂ deficit + EPOC become a dedicated "Recovery Physiology" part, which bridges mechanisms and coaching.
- Adds a **scenario check** slide before references (active recall).

---

## D. SLIDE-BY-SLIDE STORYBOARD (27 slides)

**Color system (fixed throughout):** Phosphagen = **Electric Red** · Glycolytic = **Amber** · Oxidative = **Teal**. ATP = white/gold accent. Dark navy base, light content panels.
**Evidence badges on slides:** small tag in the corner — `NSCA` / `Verified study` / `⚠ Corrected`.

| # | Slide title (AR / EN) | Learning objective | On-slide content | Visual | Speaker notes will cover |
|---|---|---|---|---|---|
| 1 | **طاقة الحركة** — Bioenergetics of Exercise | — | Title, subtitle "From ATP to Program Design", audience tag | Muscle fiber close-up merging into glowing ATP molecule | Course framing; the two questions that run through every slide |
| 2 | **رحلة اليوم** — Learning Journey | Know where we're going | 6 parts as a path, 6 outcome checkmarks | Horizontal journey map with 3 system colors appearing at Part 2 | How the session builds: currency → engines → integration → recovery → application |
| 3 | **ليه الكوتش لازم يفهم الطاقة؟** — Supply vs Demand | Fatigue = ATP supply rate < demand | One equation-style line: *Demand > Supply = Fatigue* | Two-pipe/tank diagram: demand tap vs 3 refill pipes | Hook with sprint vs jog example; catabolism/anabolism; training improves resynthesis rate, not the chemistry |
| 4 | **الـ ATP: العملة الوحيدة** — ATP | ATP is the only directly usable energy; stores tiny | ATP → ADP + Pi + H⁺ + energy; 80–100 g; drops max 50–60% | Labeled molecule (adenine–ribose–3P), terminal bond "cut"; 3 ATPase icons (myosin, Ca²⁺, Na⁺/K⁺) | Hydrolysis step by step; why the H⁺ in this equation matters later (acidosis); ATP is protected, not emptied |
| 5 | **3 طرق لإعادة تصنيع الـ ATP** — ATP Resynthesis | Three systems, two mechanisms | Hub: ADP+Pi → ATP fed by 3 colored arrows; tags *Substrate-level* vs *Oxidative phosphorylation* | Central ATP hub with 3 colored feeder lines + location tags (sarcoplasm / mitochondria) | Substrate-level vs oxidative phosphorylation; preview of the color code |
| 6 | **نظام الفوسفاجين** — Phosphagen System | How PCr refills ATP instantly | CK equation; CP = 4–6× ATP; dominant 0–6 s | Animated-style step: PCr hands its phosphate to ADP (CK enzyme label); sprinter/1RM icon | Mass action effect; adenylate kinase as backup + AMP → activates glycolysis; Type II fibers hold more CP |
| 7 | **الـ PCr بيرجع إزاي؟** — PCr Recovery | Recovery is fast-then-slow and needs O₂ | Biphasic curve: 50% ≈ 30 s → most by 3–5 min → full up to 8 min; "no blood flow = no recovery" | Recovery curve with marked time points; small occlusion inset; Bogdanis bar (≈79% at ~4 min) | Harris + Bogdanis findings; **coaching:** 3–5 min for heavy/maximal sets; why short rest lowers next-set power |
| 8 | **التحلل السكري** — Glycolysis | Carbohydrate → pyruvate, fast ATP | Glucose net 2 · Glycogen net 3 · PFK = key enzyme | Pathway strip: glucose/glycogen → 10 steps → pyruvate; ATP "invest 2 / earn 4" counter | Why glycogen yields one more; PFK regulation (ATP inhibits; AMP activates); muscle 300–400 g / liver 70–100 g |
| 9 | **مفترق الطرق: مصير الـ Pyruvate** — The Pyruvate Fork | Fast vs slow glycolysis | Two branches: → Lactate (sarcoplasm, NAD⁺ regenerated) / → Acetyl-CoA (mitochondria) | Fork diagram, amber branch vs teal branch | Fate depends on glycolytic rate vs mitochondrial capacity, not just "no oxygen"; why NAD⁺ regeneration keeps fast ATP going |
| 10 | **اللاكتيت مش العدو** — Lactate & Acidosis | Correct the lactic-acid model | 3 facts: H⁺ comes from ATP breakdown · lactate formation *uses* H⁺ · lactate = fuel | Before/after "myth vs mechanism" split; lactate shuttle arrows → heart, Type I fibers, liver (Cori cycle) | Robergs mechanism, step by step; 1 H⁺ per pyruvate; "burn" = metabolite accumulation incl. H⁺; note the debate briefly |
| 11 | **عتبة اللاكتيت** — LT1 & OBLA | Intensity landmarks | LT1 50–60% (untrained) / 70–80% (trained); OBLA ≈ 4 mmol/L | Correctly scaled lactate curve vs %VO₂max, two marked inflection points | What training shifts the curve right; how coaches use thresholds to set zones; active recovery up to ~LT clears lactate fastest (Menzies) |
| 12 | **الميتوكوندريا: المصنع الكبير** — Oxidative System | CHO, fat, protein all funnel to Acetyl-CoA → Krebs → ETC | O₂ = final electron acceptor; slow rate, huge capacity | Mitochondrion cross-section with 3 fuel inputs → Acetyl-CoA → Krebs → ETC → ATP + H₂O + CO₂ | Step-by-step pathway; beta-oxidation; protein role (3–18% in >90 min); oxidative system refills PCr between sets |
| 13 | **الجسم بيحرق إيه؟** — Fuel Yield & Fuel Use | Fat = more ATP but slower; fuel mix shifts with intensity | Yield cards: glucose ~32 · glycogen ~33 · palmitate >100 · TG >300; rest 70% fat / 30% CHO | Crossover chart: CHO share rises with intensity; second mini-chart: fat share drifts up in prolonged work | Why fat can't fuel a sprint (rate); crossover nuance; why "fat-burning zone" doesn't equal fat loss |
| 14 | **السرعة ضد السعة** — Rate vs Capacity | Inverse relationship | 5-step ladder (Phosphagen → Fats) | Seesaw / mirrored bar chart: rate bars vs capacity bars in system colors | Why no one sprints for 10 min; link each rank to a real activity |
| 15 | **مش زراير on/off** — Energy System Continuum | All systems work together all the time | "Intensity = primary driver · Duration = secondary" | Three **overlapping** colored curves across time (corrects both source diagrams) | The sequential-switch myth (Gastin); 100 m vs marathon surge examples |
| 16 | **مين بيشيل الحمل؟** — Contribution by Duration (maximal efforts) | Map duration to dominant system | 5-band timeline: 0–6 s · 6–30 s · 30 s–2 min · 2–3 min · >3 min; marker: aerobic = anaerobic at ~75 s | Timeline with blended color bands + exercise icons (jump, 200 m, 400–800 m, 1500 m, 5 km) | These bands describe **maximal** efforts; aerobic contributes earlier than old charts showed (Gastin) |
| 17 | **الدين والسداد** — O₂ Deficit, Steady State, EPOC | What happens at the start and end of exercise | Three labeled zones on one curve | VO₂-over-time curve: shaded deficit at onset, plateau, shaded EPOC after stop | Step-by-step oxygen kinetics; what EPOC restores (PCr, O₂ stores, temperature, lactate handling) |
| 18 | **الـ EPOC: الحقيقة** — EPOC Reality Check | Calibrate expectations | EPOC ≈ 6–15% of net O₂ cost of exercise; ↑ with intensity (exponential) and duration (linear ≥50–60%) | Stacked bar: "calories during session" (large) vs "EPOC" (small slice) | LaForgia findings; how to talk to fat-loss clients honestly |
| 19 | **الراحة بتحدد التكيف** — Rest Dictates Adaptation | Rest length changes which system you train | Case: 3RM squat with 30 s vs 3–5 min rest | Two-column comparison: PCr gauge, load lifted, bar speed, dominant system | Physiology of each scenario using slides 6–7; when short rest *is* the goal (glycolytic conditioning) |
| 20 | **نسب الشغل للراحة** — Work:Rest Ratios | Starting points for interval conditioning | 4 colored cards: Phosphagen 1:12–1:20 · Fast glycolysis 1:3–1:5 · Glycolytic/oxidative 1:3–1:4 · Oxidative 1:1–1:3 (with % max power + work time) | Card row in system colors, each with a mini work/rest bar | How each ratio follows from recovery kinetics; "guideline, not prescription" — adjust to client fitness and session response |
| 21 | **من المعمل للجيم** — 4 Coaching Scenarios | Apply the logic | Heavy strength · Repeated sprints · Moderate continuous · HIIT — each with system + reasoning + starting point | 2×2 grid with exercise photos/icons, colored by dominant system | Walk-through of each decision chain: goal → system → duration/intensity → rest; repeated-sprint aerobic contribution (Bogdanis) |
| 22 | **الـ HIIT: 9 مفاتيح** — HIIT Programming | HIIT is a set of adjustable variables | 9 dials; target: time at ≥90% VO₂max | Control panel with 9 labeled dials | Buchheit & Laursen variables; how changing one dial shifts the energy-system emphasis |
| 23 | **الكارديو والحديد مع بعض** — Concurrent Training: The Evidence | What the evidence actually shows | 2012 vs 2022 meta-analysis side by side: max strength / hypertrophy / explosive power | Two evidence panels + "what changed" arrow | Wilson findings vs Schumann findings; why results changed (more studies, different populations); fiber-level nuance (Lundberg) |
| 24 | **ليه التداخل بيحصل؟** — Proposed Mechanisms & Coaching Rules | Mechanisms are multi-factorial; practical rules | Mechanisms: fatigue · glycogen · total volume · signaling (*proposed*). Rules: goal first · ≥3 h apart when power matters · manage endurance frequency/duration | Mechanism web (not a single arrow) + rules column | Why the AMPK–mTOR story is incomplete (Fyfe); running vs cycling evidence is mixed |
| 25 | **خرافات الجيم** — Myths vs Reality | Fix the 5 most common errors | 5 flip-cards: lactic acid burn/DOMS · systems switch on/off · fat burning starts after 20 min · EPOC is the fat-loss secret · cardio kills gains | Flip-card grid, myth (grey) → reality (system color) | How to explain each correction to a client in one sentence |
| 26 | **الخلاصة + اختبر نفسك** — Takeaways & Scenario Check | Consolidate & recall | 6 rules + 3 short client scenarios ("which system? what rest?") | Rule list left, scenario cards right | Model answers for each scenario |
| 27 | **المراجع** — References | Transparency | NSCA + 11 verified studies (corrected PMIDs/DOIs) | Clean two-column list | — |

---

## E. LEARNING FLOW

1. **Why (Slide 3):** Fatigue is a supply-vs-demand problem — every later concept answers "how is supply kept up?"
2. **The currency (4–5):** ATP is the only spendable energy and it must be refilled continuously → three refill systems introduced with their permanent colors.
3. **Each engine (6–13):** each system follows the same pattern → *mechanism → speed/capacity → recovery → coaching lever*. Misconceptions are corrected at the point where the mechanism is taught (lactate on slide 10, fuel use on slide 13).
4. **Integration (14–16):** systems are compared, then shown overlapping, then mapped to real durations — this moves learners from "three separate systems" to "one continuum."
5. **Recovery (17–18):** what happens after the effort, with an honest calibration of EPOC.
6. **Application (19–24):** every recommendation is traced back to a slide from steps 3–5 (e.g., 3–5 min rest ← PCr curve on slide 7). Guidelines are labeled as starting points.
7. **Consolidation (25–27):** myths recalled from earlier slides, active-recall scenarios, references.

---

## F. DECISIONS I NEED FROM YOU BEFORE PHASE 2

1. **Visual approach.** I can't generate true 3D anatomical renders. I propose: **custom editable vector diagrams** (built natively in PowerPoint, so you can edit every label) + **stylized illustration-style graphics** for the molecule/mitochondria/muscle fiber + **real exercise photos** (Unsplash, free license) for the coaching slides. Say if you'd rather supply your own 3D images and I'll leave placeholders.
2. **Arabic font.** Option A: **Cairo/Tajawal** (premium look, but must be installed on the presenting machine or it falls back). Option B: **Segoe UI/Arial** (renders everywhere, plainer).
3. **Hypertrophy rest intervals (audit #29).** Include as an NSCA guideline with a "context-dependent" label, or leave it out since it isn't a bioenergetics-chapter concept?
4. **NSCA edition/pages (R12).** Confirm the edition year and Chapter 3 page range from your copy for the references slide.
5. **Scenario check (Slide 26)** — keep or cut?

---

*References verified via PubMed. Corrected PMIDs/DOIs are listed in section B1.*
