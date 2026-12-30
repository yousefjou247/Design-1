// References for the Chapter 21 deck. NSCA chapter first; supporting papers verified in PubMed.
const REFS = [
  ["NSCA", "Deakin GB, Sharp CPM. Program design and technique for aerobic endurance and metabolic training. In: NSCA's Essentials of Strength Training and Conditioning, 5th ed. Human Kinetics. Chapter 21.", "Primary source for this deck (supplied PDF pages 1512–1578)"],
  ["Seiler2010", "Seiler S. What is best practice for training intensity and duration distribution in endurance athletes? Int J Sports Physiol Perform 2010;5:276–91.", "PMID 20861519 · doi:10.1123/ijspp.5.3.276 (source of NSCA Table 21.1)"],
  ["Poole2016", "Poole DC, Burnley M, Vanhatalo A, et al. Critical power: an important fatigue threshold in exercise physiology. Med Sci Sports Exerc 2016;48:2320–34.", "PMID 27031742 · doi:10.1249/MSS.0000000000000939"],
  ["Faude2009", "Faude O, Kindermann W, Meyer T. Lactate threshold concepts: how valid are they? Sports Med 2009;39:469–90.", "PMID 19453206 · doi:10.2165/00007256-200939060-00003"],
];
const NUM = {}; const USED = [];
function setUsed(keys) {
  USED.length = 0; Object.keys(NUM).forEach((k) => delete NUM[k]);
  REFS.filter(([k]) => keys.has(k)).forEach((r, i) => { USED.push(r); NUM[r[0]] = i + 1; });
  const missing = [...keys].filter((k) => !NUM[k]); if (missing.length) throw new Error("unknown refs " + missing);
}
const SHORT = { Seiler2010: "Seiler (2010), Int J Sports Physiol Perform 5:276–91", Poole2016: "Poole et al. (2016), Med Sci Sports Exerc 48:2320–34", Faude2009: "Faude et al. (2009), Sports Med 39:469–90" };
module.exports = { REFS, NUM, USED, setUsed, SHORT };
