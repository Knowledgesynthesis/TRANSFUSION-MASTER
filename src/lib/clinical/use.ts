import type { SelfTest } from './types';

/* ═══════════════ transfusion thresholds, dose and reversal mathematics ═══════════════
   Every constant here is checked in transfusion-work/verified-use.md. */

export const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);
const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;

/* ───────────────── 1. oxygen transport ───────────────── */

/** mL of O2 carried by 1 g of fully saturated haemoglobin, as the transfusion-trigger literature uses it. */
export const HUFNER = 1.34;
/** mL of O2 dissolved per dL of plasma per mmHg of PaO2. */
export const DISSOLVED = 0.0031;

/** Arterial oxygen content in mL O2 per dL. Hb g/dL, SaO2 as a fraction, PaO2 mmHg. */
export function caO2(hb: number, sao2: number, pao2: number) {
  return HUFNER * clamp(hb, 1, 25) * clamp(sao2, 0.3, 1) + DISSOLVED * clamp(pao2, 10, 600);
}

/** Oxygen delivery in mL/min. CO in L/min; the x10 converts content per dL to content per L. */
export function do2(hb: number, sao2: number, pao2: number, co: number) {
  return caO2(hb, sao2, pao2) * clamp(co, 0.5, 15) * 10;
}

/** Mixed venous oxygen content in mL/dL from the Fick relation: CvO2 = CaO2 - VO2/(CO x 10). */
export function cvO2(hb: number, sao2: number, pao2: number, co: number, vo2: number) {
  const c = clamp(co, 0.5, 15);
  return Math.max(0, caO2(hb, sao2, pao2) - clamp(vo2, 50, 1200) / (c * 10));
}

/** Mixed venous saturation as a fraction, from the venous content, ignoring dissolved O2 as the bedside does. */
export function svO2(hb: number, sao2: number, pao2: number, co: number, vo2: number) {
  const cap = HUFNER * clamp(hb, 1, 25);
  return clamp(cvO2(hb, sao2, pao2, co, vo2) / cap, 0, 1);
}

/** Oxygen extraction ratio VO2/DO2 as a fraction. */
export function o2er(vo2: number, delivery: number) {
  return delivery > 0 ? clamp(vo2 / delivery, 0, 1) : 1;
}

/** Critical oxygen delivery for a weight, using the 9-11 mL/kg/min animal range (default 10). */
export function do2Crit(weightKg: number, perKg = 10) {
  return clamp(weightKg, 1, 250) * perKg;
}

/** The haemoglobin at which DO2 would fall to the critical value, holding CO, SaO2 and PaO2. */
export function criticalHb(sao2: number, pao2: number, co: number, weightKg: number, perKg = 10) {
  const need = do2Crit(weightKg, perKg) / (clamp(co, 0.5, 15) * 10);
  const hb = (need - DISSOLVED * clamp(pao2, 10, 600)) / (HUFNER * clamp(sao2, 0.3, 1));
  return clamp(hb, 0, 25);
}

/** What one unit of red cells, a 20% rise in cardiac output and more oxygen each do to DO2. */
export function do2Compare(hb: number, sao2: number, pao2: number, co: number, hbRise: number) {
  return {
    base: do2(hb, sao2, pao2, co),
    withUnit: do2(hb + hbRise, sao2, pao2, co),
    withCo: do2(hb, sao2, pao2, co * 1.2),
    withO2: do2(hb, Math.min(1, sao2 + 0.05), pao2 + 40, co),
  };
}

/* ───────────────── 2. red cell dose ───────────────── */

/** Mosteller body surface area, m2. */
export function bsaMosteller(heightCm: number, weightKg: number) {
  return Math.sqrt((clamp(heightCm, 30, 230) * clamp(weightKg, 0.5, 300)) / 3600);
}

/** Nadler 1962 blood volume in litres. Height in metres inside the cube, weight in kg. */
export function bloodVolumeNadler(sex: 'm' | 'f', heightCm: number, weightKg: number) {
  const h = clamp(heightCm, 30, 230) / 100;
  const w = clamp(weightKg, 0.5, 300);
  return sex === 'm' ? 0.3669 * h ** 3 + 0.03219 * w + 0.6041 : 0.3561 * h ** 3 + 0.03308 * w + 0.1833;
}

export type AgeBand = 'preterm' | 'term' | 'infant' | 'child' | 'adultF' | 'adultM';
/** Blood volume per kg by age band, mL/kg. */
export const BV_PER_KG: Record<AgeBand, number> = { preterm: 100, term: 85, infant: 80, child: 75, adultF: 65, adultM: 70 };

/** Blood volume in litres from weight alone. */
export function bloodVolumeSimple(weightKg: number, band: AgeBand) {
  return (clamp(weightKg, 0.4, 300) * BV_PER_KG[band]) / 1000;
}

/** Haemoglobin rise in g/dL from one unit holding gHb grams of haemoglobin. BV in litres (x10 = dL). */
export function hbRisePerUnit(bvL: number, gHbPerUnit = 60) {
  return gHbPerUnit / (clamp(bvL, 0.1, 12) * 10);
}

/** Haemoglobin after n units, each adding gHb grams to the same blood volume. */
export function hbAfterUnits(startHb: number, units: number, bvL: number, gHbPerUnit = 60) {
  return clamp(startHb, 1, 25) + Math.max(0, Math.round(units)) * hbRisePerUnit(bvL, gHbPerUnit);
}

/** Paediatric red cell volume in mL for a wanted haemoglobin rise. */
export function pedRbcVolume(weightKg: number, wantRise: number, unitHct = 0.6) {
  const gPerMl = 0.22 * (clamp(unitHct, 0.5, 0.8) / 0.6);
  const bvDl = (clamp(weightKg, 0.4, 100) * 80) / 100;
  return (clamp(wantRise, 0.5, 6) * bvDl) / gPerMl;
}

/** The differential a blood bank runs when the haemoglobin does not rise. */
export const RISE_FAILURES = [
  { cause: 'Bleeding that has not stopped', clue: 'Falling Hb with a rising heart rate; drains, melaena, a falling platelet count beside it' },
  { cause: 'Haemolysis of the transfused cells', clue: 'Positive DAT, rising LDH and bilirubin, falling haptoglobin: the delayed-reaction topic owns this' },
  { cause: 'Dilution', clue: 'Litres of crystalloid at the same time: the haemoglobin mass rose but so did the denominator' },
  { cause: 'Splenomegaly', clue: 'Portal hypertension or myelofibrosis: part of the dose is pooled rather than lost' },
  { cause: 'The wrong denominator', clue: 'A 45 kg adult has a 3.2 L volume and a 120 kg adult 8.4 L: the same unit gives 1.9 or 0.7 g/dL' },
] as const;

/* ───────────────── 3. red cell threshold engine ───────────────── */

export type RbcPop =
  | 'medical' | 'cardiacSurg' | 'orthoSurg' | 'cvd' | 'hemonc' | 'ami' | 'brain' | 'gib' | 'septic' | 'palliative' | 'childCrit' | 'childCHD';

export interface RbcRule {
  pop: RbcPop;
  label: string;
  threshold: number;
  band?: string;
  strength: 'Strong' | 'Conditional' | 'No guideline recommendation';
  certainty: 'Moderate' | 'Low' | 'Very low';
  guide: string;
  trial: string;
  unknown: string;
  src: string[];
}

export const RBC_RULES: Record<RbcPop, RbcRule> = {
  medical: {
    pop: 'medical', label: 'Hospitalised, haemodynamically stable adult', threshold: 7,
    strength: 'Strong', certainty: 'Moderate', guide: 'AABB 2023: transfuse at Hb below 7 g/dL (70 g/L)',
    trial: 'TRICC: 30-day death 18.7% restrictive vs 23.3% liberal (P=0.11). Cochrane 2021: 30-day mortality RR 0.99 (0.86-1.15) across 31 trials',
    unknown: 'No trial has tested a threshold below 7 g/dL.', src: ['us-aabb23', 'us-tricc', 'us-cochrane21'],
  },
  cardiacSurg: {
    pop: 'cardiacSurg', label: 'Cardiac surgery', threshold: 7.5,
    strength: 'Conditional', certainty: 'Moderate', guide: 'AABB 2023: clinicians may choose 7.5 g/dL',
    trial: 'TRICS III (n=5092): composite 11.4% vs 12.5%, OR 0.90 (0.76-1.07), non-inferior; 52.3% vs 72.3% transfused',
    unknown: 'Whether the ward threshold should differ from the one used on bypass.', src: ['us-aabb23', 'us-trics'],
  },
  orthoSurg: {
    pop: 'orthoSurg', label: 'Orthopaedic surgery', threshold: 8,
    strength: 'Conditional', certainty: 'Moderate', guide: 'AABB 2023: clinicians may choose 8 g/dL',
    trial: 'FOCUS (n=2016, hip fracture with cardiovascular disease or risk factors): 60-day death 7.6% liberal vs 6.6% restrictive; 28% in both groups could not walk 10 feet unaided',
    unknown: 'Function was no better with a 10 g/dL target in any FOCUS analysis.', src: ['us-aabb23', 'us-focus'],
  },
  cvd: {
    pop: 'cvd', label: 'Pre-existing cardiovascular disease, no acute MI', threshold: 8,
    strength: 'Conditional', certainty: 'Moderate', guide: 'AABB 2023: clinicians may choose 8 g/dL; AABB Choosing Wisely supports 8 g/dL here',
    trial: 'FOCUS; the Cochrane review found no mortality difference overall',
    unknown: 'Where stable coronary disease ends and an acute coronary syndrome begins.', src: ['us-aabb23', 'us-cw', 'us-focus'],
  },
  hemonc: {
    pop: 'hemonc', label: 'Haematology or oncology, transplant included', threshold: 7,
    strength: 'Conditional', certainty: 'Low', guide: 'AABB 2023 recommendation 2: restrictive strategy, transfuse below 7 g/dL',
    trial: 'The trials in this group are small, so the panel rated certainty low',
    unknown: 'Chronically transfusion-dependent patients were not studied and are excluded from the threshold.', src: ['us-aabb23', 'us-pbm'],
  },
  ami: {
    pop: 'ami', label: 'Acute myocardial infarction with anaemia', threshold: 10, band: 'restrictive 8, liberal 10 g/dL',
    strength: 'No guideline recommendation', certainty: 'Low',
    guide: 'The 2023 AABB guideline made no recommendation here. MINT reported after it and favoured 10 g/dL without reaching significance',
    trial: 'MINT (n=3504): death or recurrent MI at 30 days 16.9% restrictive vs 14.5% liberal, RR 1.15 (0.99-1.34), P=0.07; cardiac death at 6 months 9.0% vs 6.1%, HR 1.52 (1.19-1.94)',
    unknown: 'MINT missed its primary outcome, so a 10 g/dL target in acute MI is a defensible choice rather than a proven one.',
    src: ['us-mint', 'us-aabb23'],
  },
  brain: {
    pop: 'brain', label: 'Acute brain injury in intensive care', threshold: 9,
    strength: 'No guideline recommendation', certainty: 'Low',
    guide: 'No AABB recommendation. TRAIN favoured 9 g/dL; HEMOTION at 10 g/dL did not reach significance',
    trial: 'HEMOTION (TBI, n=742): unfavourable GOS-E 68.4% liberal vs 73.5% restrictive, adjusted difference 5.4 points (-2.9 to 13.7). TRAIN (n=820): unfavourable outcome 62.6% at a 9 g/dL trigger vs 72.6% at 7 g/dL',
    unknown: 'The TBI subgroup of TRAIN had a fragility index of 1 and its per-protocol analysis did not confirm the result.',
    src: ['us-hemotion', 'us-train', 'us-train-tbi'],
  },
  gib: {
    pop: 'gib', label: 'Acute upper gastrointestinal bleeding, not exsanguinating', threshold: 7,
    strength: 'Conditional', certainty: 'Low', guide: 'ACG 2021: threshold 7 g/dL; 8 g/dL is reasonable with pre-existing cardiovascular disease',
    trial: 'Villanueva (n=889): 6-week survival 95% restrictive vs 91% liberal, HR for death 0.55 (0.33-0.92); further bleeding 10% vs 16%; cirrhosis Child-Pugh A or B, HR 0.30 (0.11-0.85)',
    unknown: 'Patients bleeding out were excluded, so the threshold does not govern the first hour of a massive variceal bleed.',
    src: ['us-acg21', 'us-villanueva'],
  },
  septic: {
    pop: 'septic', label: 'Septic shock in intensive care', threshold: 7,
    strength: 'Strong', certainty: 'Moderate', guide: 'AABB 2023 covers the stable critically ill adult: 7 g/dL',
    trial: 'TRISS (n=998): 90-day mortality 43.0% at a 7 g/dL trigger vs 45.0% at 9 g/dL, RR 0.94 (0.78-1.09); median 1 vs 4 units in the ICU',
    unknown: 'Patients in refractory shock on climbing vasopressors were under-represented.', src: ['us-aabb23', 'us-triss'],
  },
  palliative: {
    pop: 'palliative', label: 'Palliative care', threshold: 7, band: 'symptom-led, no numeric trigger',
    strength: 'No guideline recommendation', certainty: 'Very low',
    guide: 'No threshold: transfuse for a symptom the patient wants relieved and stop when it is not relieved',
    trial: 'No randomised trial in this population; the AABB guideline excludes it',
    unknown: 'How long, if at all, transfusion relieves fatigue near the end of life.', src: ['us-aabb23', 'us-pbm'],
  },
  childCrit: {
    pop: 'childCrit', label: 'Critically ill child, stable, no cyanosis or haemoglobinopathy', threshold: 7,
    strength: 'Strong', certainty: 'Moderate', guide: 'AABB 2023 recommendation 3: transfuse below 7 g/dL',
    trial: 'The paediatric recommendation rests on the critical-care trials and the TAXI consensus',
    unknown: 'Severe hypoxaemia, cyanotic heart disease and haemoglobinopathy sit outside the rule: see the newborn and sickle topics.',
    src: ['us-aabb23'],
  },
  childCHD: {
    pop: 'childCHD', label: 'Child with congenital heart disease', threshold: 9, band: '7 biventricular repair, 9 single ventricle, 7-9 uncorrected',
    strength: 'Conditional', certainty: 'Low', guide: 'AABB 2023 recommendation 4: the threshold follows the lesion and the stage of repair',
    trial: 'No trial powered by lesion',
    unknown: 'The single-ventricle number rests on physiology rather than on a trial.', src: ['us-aabb23'],
  },
};

export interface RbcVerdict {
  threshold: number; rule: RbcRule; transfuse: boolean; units: number; reason: string; nextStep: string; tone: 'ok' | 'warn' | 'stop' | 'info';
}

/** The threshold engine: population, today's haemoglobin, anaemic symptoms, active bleeding. */
export function rbcDecide(pop: RbcPop, hb: number, symptoms: boolean, bleeding: boolean, weightKg = 70): RbcVerdict {
  const rule = RBC_RULES[pop];
  const h = clamp(hb, 2, 20);
  if (bleeding) {
    return {
      threshold: rule.threshold, rule, transfuse: true, units: 2, tone: 'stop',
      reason: 'Active bleeding. A threshold describes a patient whose haemoglobin is standing still; here the number is already out of date when it is reported.',
      nextStep: 'Transfuse by rate of loss and physiology, with a ratio protocol if the bleeding is massive: the bleeding topic owns this.',
    };
  }
  if (h < rule.threshold) {
    const units = pop === 'ami' && h < 8 ? 2 : 1;
    return {
      threshold: rule.threshold, rule, transfuse: true, units, tone: 'warn',
      reason: `Hb ${r1(h)} g/dL is below the ${rule.threshold} g/dL threshold for this group.`,
      nextStep: `Give ${units} unit${units > 1 ? 's' : ''} and recheck: expect about ${r1(hbRisePerUnit(bloodVolumeSimple(weightKg, 'adultM')))} g/dL per unit at ${Math.round(weightKg)} kg.`,
    };
  }
  if (symptoms && h < rule.threshold + 1.5) {
    return {
      threshold: rule.threshold, rule, transfuse: true, units: 1, tone: 'warn',
      reason: `Hb ${r1(h)} g/dL is above the threshold, but anaemic symptoms are an indication in their own right: chest pain, breathlessness at rest, syncope, a rising lactate.`,
      nextStep: 'Give one unit, then ask whether the symptom changed. If it did not, the symptom was not coming from the anaemia.',
    };
  }
  return {
    threshold: rule.threshold, rule, transfuse: false, units: 0, tone: 'ok',
    reason: `Hb ${r1(h)} g/dL is at or above the ${rule.threshold} g/dL threshold with no anaemic symptoms.`,
    nextStep: 'Work up the anaemia instead: iron studies, B12 and folate, renal function, occult blood loss. Iron deficiency without instability is not a transfusion indication.',
  };
}

/* ───────────────── 4. platelets ───────────────── */

/** Corrected count increment. Counts x10^9/L, dose x10^11 platelets, BSA m2; the result is per µL. */
export function cci(pre: number, post: number, dose1e11: number, bsa: number) {
  const inc = (clamp(post, 0, 1000) - clamp(pre, 0, 1000)) * 1000;
  const d = Math.max(0.1, dose1e11);
  return (inc * clamp(bsa, 0.15, 3)) / d;
}

/** Percent platelet recovery: the share of the transfused platelets still circulating. */
export function ppr(pre: number, post: number, dose1e11: number, bvL: number) {
  const gained = (clamp(post, 0, 1000) - clamp(pre, 0, 1000)) * 1e9 * clamp(bvL, 0.2, 12);
  const given = Math.max(0.1, dose1e11) * 1e11;
  return (gained / given) * 100;
}

/** Expected increment in x10^9/L: the dose spread through the blood volume, two thirds of it staying in circulation. */
export function expectedIncrement(dose1e11: number, bvL: number, recovery = 0.67) {
  return (Math.max(0.1, dose1e11) * 100 * clamp(recovery, 0.2, 1)) / clamp(bvL, 0.2, 12);
}

export type PtrCall = 'adequate' | 'immune' | 'nonimmune' | 'borderline';
export interface PtrVerdict { call: PtrCall; title: string; why: string; next: string; tone: 'ok' | 'warn' | 'stop' | 'info' }

/** Reads the pair of increments the way a blood bank does. */
export function ptrVerdict(cci1h: number, cci24h: number): PtrVerdict {
  if (cci1h >= 7500 && cci24h >= 4800) {
    return { call: 'adequate', title: 'Adequate response', why: `A 1-hour CCI of ${Math.round(cci1h)} and a 24-hour CCI of ${Math.round(cci24h)} are both above their cut-offs.`, next: 'No work-up. If bleeding continues, the problem is not platelet number.', tone: 'ok' };
  }
  if (cci1h < 7500 && cci24h < 4800) {
    return { call: 'immune', title: 'Immune pattern', why: `A 1-hour CCI of ${Math.round(cci1h)} against a cut-off of 7500 means the platelets were gone before they could be counted, which is how antibody-mediated destruction behaves.`, next: 'Confirm on two sequential fresh ABO-identical doses, then test for HLA class I antibodies and calculate the cPRA; test for HPA antibodies if the HLA screen is negative.', tone: 'stop' };
  }
  if (cci1h >= 7500 && cci24h < 4800) {
    return { call: 'nonimmune', title: 'Non-immune pattern', why: `The 1-hour CCI of ${Math.round(cci1h)} was adequate and the 24-hour CCI of ${Math.round(cci24h)} was not: the platelets arrived and were then consumed.`, next: 'Treat the consumer: sepsis, fever, DIC, bleeding, splenomegaly, amphotericin B or vancomycin, graft-versus-host disease. HLA-selected units do not fix this.', tone: 'warn' };
  }
  return { call: 'borderline', title: 'Mixed pattern', why: `A poor 1-hour CCI of ${Math.round(cci1h)} with a 24-hour value above the cut-off is usually a timing or dose-recording error.`, next: 'Check when the post-transfusion sample was taken and the platelet yield printed on the bag, then repeat.', tone: 'info' };
}

/** Schematic platelet count against time after one dose, for the three patterns. */
export function plateletCurve(kind: 'normal' | 'immune' | 'nonimmune', peak: number): [number, number][] {
  const start = kind === 'immune' ? peak * 0.22 : kind === 'nonimmune' ? peak * 0.88 : peak;
  const tau = kind === 'immune' ? 3 : kind === 'nonimmune' ? 7 : 60;
  const pts: [number, number][] = [[0, 0]];
  for (let t = 0.25; t <= 24.001; t += 0.25) pts.push([r2(t), r2(start * Math.exp(-t / tau))]);
  return pts;
}

export type PltSit =
  | 'chemo' | 'autoSCT' | 'aplastic' | 'consumptive' | 'neonate' | 'lp' | 'cvcCompressible' | 'irLow' | 'irHigh' | 'surgery' | 'cardiac' | 'ich' | 'neuraxialSurg' | 'ttp' | 'hit' | 'itp' | 'dengue';

export interface PltRule {
  sit: PltSit; label: string; threshold: number | null; strength: 'Strong' | 'Conditional' | 'Good practice';
  certainty: 'High' | 'Moderate' | 'Low' | 'Very low'; guide: string; old: string; dose: string; src: string[];
}

/** The 2025 AABB and ICTMG recommendations, with the older number beside each. */
export const PLT_RULES: Record<PltSit, PltRule> = {
  chemo: { sit: 'chemo', label: 'Chemotherapy or allogeneic transplant, not bleeding', threshold: 10, strength: 'Strong', certainty: 'Moderate', guide: 'Transfuse below 10 x10^9/L', old: 'Unchanged at 10 since 2015, but the old "20 for fever" rule is gone', dose: 'One apheresis dose: PLADO found no benefit from a larger one', src: ['us-plt25', 'us-plado'] },
  autoSCT: { sit: 'autoSCT', label: 'Autologous transplant, not bleeding', threshold: null, strength: 'Conditional', certainty: 'Low', guide: 'No prophylactic transfusion: treat bleeding when it appears', old: 'Routine prophylaxis below 10 x10^9/L', dose: 'Therapeutic dose for WHO grade 2 or worse bleeding', src: ['us-plt25'] },
  aplastic: { sit: 'aplastic', label: 'Aplastic anaemia, not bleeding', threshold: null, strength: 'Conditional', certainty: 'Low', guide: 'No prophylactic transfusion', old: 'Prophylaxis below 10 x10^9/L', dose: 'Therapeutic only; avoiding alloimmunisation matters before a transplant', src: ['us-plt25'] },
  consumptive: { sit: 'consumptive', label: 'Consumptive thrombocytopenia in an adult, no major bleeding', threshold: 10, strength: 'Conditional', certainty: 'Very low', guide: 'Transfuse below 10 x10^9/L', old: 'Often 20 x10^9/L in sepsis or DIC', dose: 'One dose, then recount: consumption blunts the increment', src: ['us-plt25'] },
  neonate: { sit: 'neonate', label: 'Neonate, consumptive thrombocytopenia, no major bleeding', threshold: 25, strength: 'Strong', certainty: 'Moderate', guide: 'Transfuse below 25 x10^9/L', old: '50 x10^9/L in many units', dose: '10-15 mL/kg; the newborn topic owns the detail', src: ['us-plt25'] },
  lp: { sit: 'lp', label: 'Lumbar puncture', threshold: 20, strength: 'Strong', certainty: 'Moderate', guide: 'Transfuse below 20 x10^9/L', old: '50 x10^9/L in older US practice; UK guidance still uses 40', dose: 'One dose, count after it, then puncture', src: ['us-plt25', 'us-bsh21'] },
  cvcCompressible: { sit: 'cvcCompressible', label: 'Central line at a compressible site', threshold: 10, strength: 'Conditional', certainty: 'Low', guide: 'Transfuse below 10 x10^9/L', old: '50 x10^9/L', dose: 'PACER randomised counts of 10-50 x10^9/L and found catheter-related grade 2-4 bleeding in 4.8% with one dose and 11.9% without, so the panel kept a low trigger rather than none', src: ['us-plt25', 'us-pacer'] },
  irLow: { sit: 'irLow', label: 'Low-risk interventional radiology', threshold: 20, strength: 'Conditional', certainty: 'Low', guide: 'Transfuse below 20 x10^9/L', old: '50 x10^9/L for any procedure', dose: 'One dose', src: ['us-plt25'] },
  irHigh: { sit: 'irHigh', label: 'High-risk interventional radiology', threshold: 50, strength: 'Conditional', certainty: 'Low', guide: 'Transfuse below 50 x10^9/L', old: 'Unchanged at 50', dose: 'One dose; recount if the count has been falling', src: ['us-plt25'] },
  surgery: { sit: 'surgery', label: 'Major non-neuraxial surgery', threshold: 50, strength: 'Conditional', certainty: 'Low', guide: 'Transfuse below 50 x10^9/L', old: 'Unchanged at 50', dose: 'One dose timed to the incision, not to the night before', src: ['us-plt25'] },
  cardiac: { sit: 'cardiac', label: 'Cardiac surgery on bypass, normal count, no major haemorrhage', threshold: null, strength: 'Conditional', certainty: 'Low', guide: 'Do not transfuse platelets', old: 'Empirical platelets after bypass for "platelet dysfunction"', dose: 'If it bleeds, let the viscoelastic trace choose the component', src: ['us-plt25'] },
  ich: { sit: 'ich', label: 'Non-operative intracranial haemorrhage above 100 x10^9/L, antiplatelet drugs included', threshold: null, strength: 'Conditional', certainty: 'Low', guide: 'Do not transfuse platelets', old: 'Platelets given to "reverse" aspirin or clopidogrel', dose: 'PATCH found death or dependence at 3 months with an adjusted OR of 2.05 (1.18-3.56) in the transfused arm', src: ['us-plt25', 'us-patch'] },
  neuraxialSurg: { sit: 'neuraxialSurg', label: 'Neurosurgery or posterior-segment eye surgery', threshold: 100, strength: 'Good practice', certainty: 'Very low', guide: 'UK guidance keeps 100 x10^9/L; the 2025 guideline does not cover operative neurosurgery', old: 'Unchanged at 100', dose: 'One dose, with a count on the table', src: ['us-bsh21', 'us-nice24'] },
  ttp: { sit: 'ttp', label: 'Thrombotic thrombocytopenic purpura', threshold: null, strength: 'Good practice', certainty: 'Very low', guide: 'Contraindicated unless bleeding is life-threatening: plasma exchange and caplacizumab come first', old: 'Unchanged', dose: 'A count of 8 x10^9/L in TTP is not an indication, and a line can be placed without platelets', src: ['us-bsh21', 'us-nice24'] },
  hit: { sit: 'hit', label: 'Heparin-induced thrombocytopenia', threshold: null, strength: 'Good practice', certainty: 'Very low', guide: 'No prophylactic transfusion: stop heparin and start a non-heparin anticoagulant', old: 'Unchanged', dose: 'Give only for bleeding or an urgent procedure', src: ['us-nice24', 'us-bsh21'] },
  itp: { sit: 'itp', label: 'Immune thrombocytopenia', threshold: null, strength: 'Good practice', certainty: 'Very low', guide: 'No prophylactic transfusion: steroids, IVIG or a thrombopoietin agonist raise the count', old: 'Unchanged', dose: 'For critical bleeding give IVIG and platelets together; platelets alone survive minutes', src: ['us-nice24', 'us-bsh21'] },
  dengue: { sit: 'dengue', label: 'Dengue with consumptive thrombocytopenia, no major bleeding', threshold: null, strength: 'Strong', certainty: 'Moderate', guide: 'Do not transfuse', old: 'Prophylaxis below 10-20 x10^9/L in endemic units', dose: 'Supportive care: the count recovers with the illness', src: ['us-plt25'] },
};

export interface PltVerdict { transfuse: boolean; threshold: number | null; rule: PltRule; reason: string; tone: 'ok' | 'warn' | 'stop' | 'info'; expected: string }

export function pltDecide(sit: PltSit, count: number, bleeding: boolean, bvL = 5, dose1e11 = 3): PltVerdict {
  const rule = PLT_RULES[sit];
  const c = clamp(count, 0, 600);
  const expected = `One dose of ${r1(dose1e11)} x10^11 platelets in a ${r1(bvL)} L blood volume should raise the count by about ${r1(expectedIncrement(dose1e11, bvL))} x10^9/L.`;
  if (sit === 'ttp' || sit === 'hit') {
    return { transfuse: bleeding, threshold: null, rule, tone: bleeding ? 'warn' : 'stop', expected, reason: bleeding ? 'Life-threatening bleeding overrides the rule: transfuse and go on treating the disease.' : `${rule.label}: transfused platelets feed the thrombosis. ${rule.guide}.` };
  }
  if (rule.threshold === null) {
    return { transfuse: bleeding, threshold: null, rule, tone: bleeding ? 'warn' : 'ok', expected, reason: bleeding ? 'Bleeding makes this a therapeutic decision rather than prophylaxis.' : `${rule.guide}. Old practice: ${rule.old}.` };
  }
  if (c < rule.threshold) {
    return { transfuse: true, threshold: rule.threshold, rule, tone: 'warn', expected, reason: `${r1(c)} x10^9/L is below the ${rule.threshold} x10^9/L threshold (${rule.strength.toLowerCase()} recommendation, ${rule.certainty.toLowerCase()} certainty).` };
  }
  return { transfuse: false, threshold: rule.threshold, rule, tone: 'ok', expected, reason: `${r1(c)} x10^9/L is at or above ${rule.threshold} x10^9/L, so prophylaxis would add risk without benefit.` };
}

/* ───────────────── 5. HLA selection ───────────────── */

export interface DonorUnit { id: string; a: [string, string]; b: [string, string]; ageDays: number }
export interface MatchResult { unit: DonorUnit; shared: number; carriesAntigen: string[]; grade: string; usable: boolean; why: string }

/** Antigen-negative selection plus a count of shared HLA-A and -B antigens: the two questions a lab now asks. */
export function matchUnit(unit: DonorUnit, patient: { a: [string, string]; b: [string, string] }, antibodies: string[]): MatchResult {
  const donor = [...unit.a, ...unit.b];
  const pt = [...patient.a, ...patient.b];
  const shared = donor.filter((x) => pt.includes(x)).length;
  const carriesAntigen = donor.filter((x) => antibodies.includes(x));
  const usable = carriesAntigen.length === 0;
  const grade = shared === 4 ? 'Four of four HLA-A and -B match' : usable ? 'Antigen-negative, mismatched elsewhere' : 'Carries a target antigen';
  const why = usable
    ? shared === 4
      ? 'Every HLA-A and -B antigen is shared, so no antibody this patient has can find a target.'
      : `Mismatched at ${4 - shared} antigen${shared === 3 ? '' : 's'}, but none of them is a target of these antibodies, which is what decides survival.`
    : `Carries ${carriesAntigen.join(' and ')}, against which this patient has an antibody.`;
  return { unit, shared, carriesAntigen, grade, usable, why };
}

export function rankUnits(units: DonorUnit[], patient: { a: [string, string]; b: [string, string] }, antibodies: string[]) {
  return units
    .map((u) => matchUnit(u, patient, antibodies))
    .sort((x, y) => Number(y.usable) - Number(x.usable) || y.shared - x.shared || x.unit.ageDays - y.unit.ageDays);
}

/** Calculated panel-reactive antibody from the antigen frequencies in the donor pool. */
export function cPra(antibodies: string[], freq: Record<string, number>) {
  const compatible = Object.entries(freq).reduce((acc, [ag, f]) => (antibodies.includes(ag) ? acc * (1 - f) : acc), 1);
  return clamp((1 - compatible) * 100, 0, 100);
}

/** What a cPRA means for ordering selected units. */
export function cPraAdvice(pra: number) {
  if (pra < 20) return { tone: 'info' as const, text: 'Below 20%: a random pool should already hold a compatible unit, so selected units are usually not issued.' };
  if (pra < 95) return { tone: 'warn' as const, text: 'Between 20% and 95%: order HLA-selected or crossmatch-selected apheresis units and expect days while a typed donor is found.' };
  return { tone: 'stop' as const, text: 'Above 95%: few donors are compatible, so permissive mismatches against the weakest antibodies, ranked by mean fluorescence intensity, become the practical answer.' };
}

/* ───────────────── 6. PLADO course simulation ───────────────── */

export interface PladoDay { day: number; count: number; transfused: boolean; dose: number; bleeding: boolean }
export interface PladoRun { days: PladoDay[]; units: number; platelets: number; daysBelow: number; bleedDays: number }

/** A 30-day neutropenic course under one dose and one threshold. Deterministic for its inputs. */
export function pladoRun(dose1e11: number, threshold: number, nadir: number, bvL = 5, seed = 11): PladoRun {
  const days: PladoDay[] = [];
  let count = 40;
  let units = 0;
  let platelets = 0;
  let daysBelow = 0;
  let bleedDays = 0;
  let s = clamp(seed, 1, 99999);
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let day = 1; day <= 30; day++) {
    const move = day < 18 ? -Math.max(0, (count - nadir) * 0.35) - 1.5 : Math.max(1, count * 0.18);
    count = clamp(count + move, 1, 250);
    let transfused = false;
    let dose = 0;
    if (count < threshold) {
      transfused = true;
      dose = dose1e11;
      units += 1;
      platelets += dose1e11;
      count = clamp(count + expectedIncrement(dose1e11, bvL), 1, 250);
    }
    if (count < threshold) daysBelow += 1;
    const risk = count < 5 ? 0.3 : count < 10 ? 0.12 : count < 20 ? 0.07 : 0.03;
    const bleeding = rnd() < risk;
    if (bleeding) bleedDays += 1;
    days.push({ day, count: r1(count), transfused, dose, bleeding });
  }
  return { days, units, platelets: r1(platelets), daysBelow, bleedDays };
}

/* ───────────────── 7. INR, plasma and concentrates ───────────────── */

/** Teaching fit to measured factor II activity on vitamin K antagonists: activity (%) x INR is about 100. */
export function factorFromInr(inr: number) {
  return clamp(100 / clamp(inr, 1, 12), 2, 100);
}
export function inrFromFactor(factorPct: number) {
  return clamp(100 / clamp(factorPct, 2, 100), 1, 12);
}

/** The measured points behind that curve (Arch Pathol Lab Med 2011), drawn beside it. */
export const INR_FACTOR_POINTS: { inr: number; ii: number; vii: number; ix: number; x: number }[] = [
  { inr: 1.8, ii: 50, vii: 50, ix: 63, x: 23 },
  { inr: 2.5, ii: 33, vii: 24, ix: 43, x: 13 },
  { inr: 3.3, ii: 22, vii: 24, ix: 32, x: 13 },
];

/** Plasma volume in mL: blood volume minus the red cell mass. */
export function plasmaVolume(weightKg: number, hct: number, band: AgeBand = 'adultM') {
  return bloodVolumeSimple(weightKg, band) * 1000 * (1 - clamp(hct, 0.15, 0.65));
}

export interface PlasmaResult {
  volumeMl: number; units: number; mlPerKg: number; factorBefore: number; factorAfter: number;
  inrBefore: number; inrAfter: number; deltaInr: number; plasmaVolMl: number; volumeLoadPct: number;
}

/** Dilution model: thawed plasma carries about 100% factor activity and mixes into the patient's plasma volume. */
export function plasmaEffect(inr: number, mlPerKg: number, weightKg: number, hct = 0.3, donorFactor = 100): PlasmaResult {
  const pv = plasmaVolume(weightKg, hct);
  const vol = clamp(mlPerKg, 0, 40) * clamp(weightKg, 1, 250);
  const f0 = factorFromInr(inr);
  const f1 = (f0 * pv + clamp(donorFactor, 50, 100) * vol) / (pv + vol);
  return {
    volumeMl: Math.round(vol), units: r1(vol / 250), mlPerKg: r1(clamp(mlPerKg, 0, 40)),
    factorBefore: r1(f0), factorAfter: r1(f1), inrBefore: r2(clamp(inr, 1, 12)), inrAfter: r2(inrFromFactor(f1)),
    deltaInr: r2(clamp(inr, 1, 12) - inrFromFactor(f1)), plasmaVolMl: Math.round(pv),
    volumeLoadPct: r1((vol / (bloodVolumeSimple(weightKg, 'adultM') * 1000)) * 100),
  };
}

export interface PccResult { band: string; unitsPerKg: number; dosingWeight: number; dose: number; cap: number; capped: boolean; plasmaMlForSame: number; plasmaUnits: number }

/** Kcentra label dosing: 25, 35 or 50 units of factor IX per kg by pre-treatment INR, each band capped, weight capped at 100 kg. */
export function pccDose(inr: number, weightKg: number): PccResult {
  const i = clamp(inr, 1, 12);
  const [unitsPerKg, cap, band] = i < 2 ? [0, 0, 'INR below 2: outside the labelled bands'] : i < 4 ? [25, 2500, 'INR 2 to below 4'] : i <= 6 ? [35, 3500, 'INR 4 to 6'] : [50, 5000, 'INR above 6'];
  const dosingWeight = Math.min(100, clamp(weightKg, 1, 250));
  const raw = (unitsPerKg as number) * dosingWeight;
  const dose = Math.min(raw, cap as number);
  const f0 = factorFromInr(i);
  const target = Math.min(96, f0 + (unitsPerKg ? 30 : 0));
  const pv = plasmaVolume(weightKg, 0.3);
  const plasmaMl = (pv * (target - f0)) / (100 - target);
  return {
    band: band as string, unitsPerKg: unitsPerKg as number, dosingWeight, dose, cap: cap as number, capped: raw > (cap as number),
    plasmaMlForSame: Math.round(clamp(plasmaMl, 0, 8000)), plasmaUnits: r1(clamp(plasmaMl, 0, 8000) / 250),
  };
}

export type Proc = 'centralLine' | 'lp' | 'paracentesis' | 'liverBiopsy' | 'bronchLavage' | 'bronchBiopsy' | 'majorSurgery' | 'neurosurgery' | 'dentalExtraction' | 'endoscopyDiagnostic';

export interface ProcRule { proc: Proc; label: string; plt: number | null; inr: number | null; fib: number | null; note: string; src: string[] }

export const PROC_RULES: Record<Proc, ProcRule> = {
  centralLine: { proc: 'centralLine', label: 'Central line, compressible site, ultrasound guided', plt: 10, inr: null, fib: null, note: 'No INR threshold: correcting a raised INR before a compressible-site line has never been shown to cut bleeding. PACER supports one platelet dose rather than none.', src: ['us-plt25', 'us-pacer', 'us-versiti24'] },
  lp: { proc: 'lp', label: 'Lumbar puncture', plt: 20, inr: 1.8, fib: null, note: 'The 2025 guideline moved this from 50 to 20 x10^9/L (strong, moderate certainty). UK guidance still uses 40.', src: ['us-plt25', 'us-bsh21'] },
  paracentesis: { proc: 'paracentesis', label: 'Paracentesis in cirrhosis', plt: 20, inr: null, fib: null, note: 'Cirrhosis rebalances haemostasis: the INR measures procoagulants only and does not predict bleeding here. Plasma raises volume and portal pressure, not safety.', src: ['us-versiti24', 'us-soundar'] },
  liverBiopsy: { proc: 'liverBiopsy', label: 'Percutaneous liver biopsy', plt: 50, inr: 1.8, fib: 100, note: 'A high-risk interventional procedure in the 2025 categories: platelets below 50 x10^9/L.', src: ['us-plt25', 'us-versiti24'] },
  bronchLavage: { proc: 'bronchLavage', label: 'Bronchoscopy with lavage only', plt: 20, inr: null, fib: null, note: 'Low-risk category: 20 x10^9/L and no routine coagulation correction.', src: ['us-plt25'] },
  bronchBiopsy: { proc: 'bronchBiopsy', label: 'Transbronchial biopsy', plt: 50, inr: 1.8, fib: null, note: 'High-risk category: 50 x10^9/L.', src: ['us-plt25'] },
  majorSurgery: { proc: 'majorSurgery', label: 'Major non-neuraxial surgery', plt: 50, inr: 1.8, fib: 150, note: 'Fibrinogen below 150 mg/dL (1.5 g/L) with bleeding calls for cryoprecipitate or fibrinogen concentrate; FIBRES showed the two are interchangeable.', src: ['us-plt25', 'us-fibres'] },
  neurosurgery: { proc: 'neurosurgery', label: 'Neurosurgery or posterior-segment eye surgery', plt: 100, inr: 1.5, fib: 150, note: 'Outside the 2025 guideline; UK guidance keeps 100 x10^9/L because a small bleed in a closed box is catastrophic.', src: ['us-bsh21', 'us-nice24'] },
  dentalExtraction: { proc: 'dentalExtraction', label: 'Dental extraction', plt: 30, inr: null, fib: null, note: 'Tranexamic acid mouthwash and local measures replace most component support, and a vitamin K antagonist in range is not stopped.', src: ['us-bsh21', 'us-versiti24'] },
  endoscopyDiagnostic: { proc: 'endoscopyDiagnostic', label: 'Diagnostic endoscopy without biopsy', plt: 20, inr: null, fib: null, note: 'Low risk: no correction. Treat the bleeding lesion instead.', src: ['us-plt25', 'us-acg21'] },
};

export interface ProcVerdict { go: boolean; actions: string[]; reasons: string[]; tone: 'ok' | 'warn' | 'stop' }

export function procedureCheck(proc: Proc, plt: number, inr: number, fib: number): ProcVerdict {
  const rule = PROC_RULES[proc];
  const actions: string[] = [];
  const reasons: string[] = [];
  if (rule.plt !== null && plt < rule.plt) actions.push(`One platelet dose: ${r1(plt)} x10^9/L is below ${rule.plt}.`);
  else if (rule.plt !== null) reasons.push(`Platelets ${r1(plt)} x10^9/L meet the ${rule.plt} x10^9/L threshold.`);
  if (rule.inr !== null && inr >= rule.inr) actions.push(`INR ${r2(inr)} is at or above ${rule.inr}: vitamin K if this is a vitamin K antagonist, 4F-PCC if the procedure cannot wait, plasma only where no concentrate is available.`);
  else if (rule.inr !== null) reasons.push(`INR ${r2(inr)} is below ${rule.inr}: 15 mL/kg of plasma would move it by about ${plasmaEffect(inr, 15, 70).deltaInr}, so there is nothing worth correcting.`);
  else reasons.push('No INR threshold applies to this procedure.');
  if (rule.fib !== null && fib < rule.fib) actions.push(`Fibrinogen ${Math.round(fib)} mg/dL is below ${rule.fib}: cryoprecipitate or fibrinogen concentrate if it is bleeding.`);
  else if (rule.fib !== null) reasons.push(`Fibrinogen ${Math.round(fib)} mg/dL meets the ${rule.fib} mg/dL threshold.`);
  return { go: actions.length === 0, actions, reasons, tone: actions.length === 0 ? 'ok' : actions.length > 1 ? 'stop' : 'warn' };
}

/* ───────────────── self-tests ───────────────── */

export const TESTS: SelfTest[] = [
  ['use: DO2 at Hb 15, SaO2 1.0, PaO2 100, CO 5 = 1020.5 mL/min', do2(15, 1, 100, 5), 1020.5, 0.6],
  ['use: CCI from 10 to 40 x10^9/L with 3 x10^11 platelets and BSA 1.8 = 18000', cci(10, 40, 3, 1.8), 18000, 1],
  ['use: 60 g of haemoglobin into a 5 L blood volume = 1.2 g/dL', hbRisePerUnit(5, 60), 1.2, 0.01],
  ['use: 4F-PCC at INR 5.2 for a 120 kg adult = 3500 units (weight capped at 100 kg)', pccDose(5.2, 120).dose, 3500, 0],
  ['use: 15 mL/kg of plasma at a factor level of 30%, plasma volume 3430 mL, gives 46.4%', plasmaEffect(3.33, 15, 70, 0.3).factorAfter, 46.4, 0.3],
  ['use: Nadler blood volume, man 180 cm and 80 kg = 5.32 L', bloodVolumeNadler('m', 180, 80), 5.32, 0.02],
  ['use: one 3 x10^11 platelet dose in a 5 L volume raises the count by 40 x10^9/L', expectedIncrement(3, 5), 40.2, 0.3],
  ['use: critical haemoglobin at CO 5, SaO2 1.0, 70 kg = 10.3 g/dL', criticalHb(1, 100, 5, 70), 10.29, 0.1],
  ['use: percent platelet recovery from 10 to 40 x10^9/L, 3 x10^11, 5 L = 50%', ppr(10, 40, 3, 5), 50, 0.5],
  ['use: factor activity at INR 2.5 = 40%', factorFromInr(2.5), 40, 0.01],
];
