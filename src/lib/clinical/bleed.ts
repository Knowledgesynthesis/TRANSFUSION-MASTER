import type { SelfTest } from './types';

/* ──────────────────────────────────────────────────────────────────────────
   Massive transfusion, viscoelastic testing and patient blood management.
   Every constant is checked in transfusion-work/verified-bleed.md (row numbers
   in comments). Three engines are deliberately simple, transparent teaching
   models and say so where they are used: the bleeding simulator, the ionised
   calcium curve and the generated viscoelastic trace. Everything else is either
   a published formula or arithmetic from a published constant.
   ────────────────────────────────────────────────────────────────────────── */

export const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);
const safeDiv = (a: number, b: number, fallback = 0) => (b === 0 || !Number.isFinite(b) ? fallback : a / b);
const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

/* ═══════════════════ 1. activation scores ═══════════════════ */

export interface AbcInput { penetrating: boolean; fast: boolean; sbp: number; hr: number }

/** ABC score: four unweighted items, one point each (row 20). */
export function abcScore(i: AbcInput) {
  const items = [
    { label: 'Penetrating mechanism', on: i.penetrating },
    { label: 'Positive FAST', on: i.fast },
    { label: 'Arrival systolic BP 90 mmHg or less', on: i.sbp <= 90 },
    { label: 'Arrival heart rate 120/min or more', on: i.hr >= 120 },
  ];
  const score = items.filter((x) => x.on).length;
  return { score, items, positive: score >= 2 };
}

/** Heart rate divided by systolic blood pressure (row 51). */
export const shockIndex = (hr: number, sbp: number) => round(safeDiv(clamp(hr, 0, 300), clamp(sbp, 1, 300), 0), 2);

/** Published performance of each trigger, with the cohort it came from. */
export const SCORE_PERF = {
  abc: { label: 'ABC score 2 or more', sens: 75, spec: 86, auroc: 0.842, n: 596, src: 'bl-abc', note: 'derivation cohort, massive transfusion rate 12.4%' },
  abcHead: { label: 'ABC score 2 or more, head-to-head cohort', sens: 47.0, spec: 89.8, auroc: 0.74, n: 645, src: 'bl-si', note: 'brain injury excluded' },
  si: { label: 'Shock index 1 or more', sens: 67.7, spec: 81.3, auroc: 0.83, n: 645, src: 'bl-si', note: 'brain injury excluded' },
  tash: { label: 'TASH score', sens: NaN, spec: NaN, auroc: 0.842, n: 596, src: 'bl-abc', note: 'AUROC only; needs laboratory values and weighting' },
  mcl: { label: 'McLaughlin score', sens: NaN, spec: NaN, auroc: 0.846, n: 596, src: 'bl-abc', note: 'AUROC only' },
} as const;

/** Paediatric massive transfusion: 40 mL/kg of all blood products in 24 h (row 31). */
export const PED_MT_ML_KG = 40;
export const pedMtVolume = (weightKg: number) => round(clamp(weightKg, 0.4, 150) * PED_MT_ML_KG, 0);
export const pedMtReached = (weightKg: number, mlGiven: number) => mlGiven >= pedMtVolume(weightKg);

/**
 * Critical administration threshold: how many separate 60-minute windows held
 * 3 or more red cell units (row 30). The input is units given in each hour.
 */
export function catEpisodes(unitsPerHour: number[]) {
  const hits = unitsPerHour.filter((u) => u >= 3).length;
  return { hits, positive: hits > 0, label: hits === 0 ? 'CAT negative' : `CAT${Math.min(hits, 4)}${hits >= 4 ? '+' : ''}` };
}

/* ═══════════════════ 2. citrate and calcium ═══════════════════ */

/** Measured citrate per component, mmol (row 43). */
export const CITRATE_MMOL = { rbc: 1.32, plasma: 5.15, platelets: 4.14, wholeBlood: 7.35, cryo: 0, fibConc: 0 } as const;
export type CitrateProduct = keyof typeof CITRATE_MMOL;

/** Calcium salts, from the US labels (rows 41 and 42). Figures are per mL of a 10% solution. */
export const CA_SALT = {
  chloride: { label: 'Calcium chloride 10%', mgPerMl: 27, mEqPerMl: 1.4, maxRate: '1 mL/min, which is 100 mg/min of the salt', vein: 'central or deep vein' },
  gluconate: { label: 'Calcium gluconate 10%', mgPerMl: 9.3, mEqPerMl: 0.465, maxRate: '200 mg/min of the salt in adults, 100 mg/min in children', vein: 'secure intravenous line' },
} as const;
export type CaSalt = keyof typeof CA_SALT;

/** Elemental calcium delivered by a volume of a 10% calcium salt. */
export function calciumDose(salt: CaSalt, mL: number) {
  const v = clamp(mL, 0, 100);
  const s = CA_SALT[salt];
  const mg = v * s.mgPerMl;
  return { mL: v, mg: round(mg, 1), mEq: round(v * s.mEqPerMl, 2), mmol: round(mg / 40.08, 2), saltMg: round(v * 100, 0) };
}

/** The volume of a salt needed for a wanted dose of elemental calcium, in mmol. */
export function volumeForMmol(salt: CaSalt, mmol: number) {
  const mg = clamp(mmol, 0, 50) * 40.08;
  return round(safeDiv(mg, CA_SALT[salt].mgPerMl, 0), 1);
}

export const citrateLoad = (packs: Partial<Record<CitrateProduct, number>>) =>
  round((Object.keys(CITRATE_MMOL) as CitrateProduct[]).reduce((t, k) => t + CITRATE_MMOL[k] * clamp(packs[k] ?? 0, 0, 200), 0), 2);

/** Citrate half-life in minutes: 36 non-cirrhotic, 69 cirrhotic ICU patients (row 44). */
export const CITRATE_HALF_LIFE = { normal: 36, cirrhosis: 69 } as const;
export type LiverState = keyof typeof CITRATE_HALF_LIFE;

export interface CitrateCurvePoint { min: number; citrate: number; ica: number; given: number }

/**
 * TEACHING MODEL of the ionised calcium curve, not a validated pharmacokinetic
 * model. Citrate arrives with each product and is cleared first order with the
 * published half-life; the calcium it chelates is spread through the
 * extracellular fluid (0.2 L/kg) and half of the change is taken as ionised.
 * Calcium given is added on the same scale.
 */
export function citrateCurve(opts: {
  minutes: number; productsPerMin: Partial<Record<CitrateProduct, number>>; weightKg: number;
  liver: LiverState; startIca: number; calciumMmolEvery?: number; calciumIntervalMin?: number;
}): CitrateCurvePoint[] {
  const w = clamp(opts.weightKg, 2, 200);
  const ecf = 0.2 * w;
  const perMin = citrateLoad(opts.productsPerMin);
  const k = Math.LN2 / CITRATE_HALF_LIFE[opts.liver];
  const every = clamp(opts.calciumIntervalMin ?? 0, 0, 120);
  const dose = clamp(opts.calciumMmolEvery ?? 0, 0, 20);
  const out: CitrateCurvePoint[] = [];
  let citrate = 0;
  let givenTotal = 0;
  const n = Math.round(clamp(opts.minutes, 1, 180));
  for (let m = 0; m <= n; m++) {
    if (m > 0) {
      citrate = citrate * Math.exp(-k) + perMin;
      if (every > 0 && m % every === 0) givenTotal += dose;
    }
    const boundDrop = safeDiv(citrate, ecf, 0) * 0.5;
    const replaced = safeDiv(givenTotal, ecf, 0) * 0.5;
    out.push({ min: m, citrate: round(citrate, 2), ica: round(clamp(clamp(opts.startIca, 0.4, 1.5) - boundDrop + replaced, 0.3, 1.8), 2), given: round(givenTotal, 1) });
  }
  return out;
}

export function icaVerdict(ica: number) {
  if (ica < 0.9) return { tone: 'stop' as const, title: `Ionised calcium ${ica.toFixed(2)} mmol/L: severe hypocalcaemia`, body: 'Under 0.9 mmol/L was the definition of severe hypocalcaemia in the trauma cohort. Give calcium now and measure again.' };
  if (ica < 1.1) return { tone: 'warn' as const, title: `Ionised calcium ${ica.toFixed(2)} mmol/L: below the normal range`, body: 'The European trauma guideline asks for the normal range, 1.1 to 1.3 mmol/L. Give calcium and recheck.' };
  if (ica > 1.35) return { tone: 'warn' as const, title: `Ionised calcium ${ica.toFixed(2)} mmol/L: above the normal range`, body: 'Over 1.35 mmol/L was the hypercalcaemia band in the same cohort. Stop scheduled calcium and recheck.' };
  return { tone: 'ok' as const, title: `Ionised calcium ${ica.toFixed(2)} mmol/L: in range`, body: 'Normal range 1.1 to 1.3 mmol/L. Keep measuring every few units while bleeding continues.' };
}

/* ═══════════════════ 3. the bleeding simulator ═══════════════════ */

export type PackKey = 'rbc' | 'plasma' | 'platelets' | 'cryo' | 'fibConc' | 'wholeBlood' | 'crystalloid';

export interface PackSpec {
  key: PackKey; label: string; short: string; volume: number; hbG: number; pltE11: number; fibG: number;
  factorFrac: number; citrate: number; kMmol: number; hue: number;
}

/** One pack of each product. Red cell haemoglobin, cryoprecipitate fibrinogen and citrate are sourced. */
export const PACKS: Record<PackKey, PackSpec> = {
  rbc: { key: 'rbc', label: 'Red cells, 1 unit', short: 'RBC', volume: 300, hbG: 55, pltE11: 0, fibG: 0, factorFrac: 0, citrate: CITRATE_MMOL.rbc, kMmol: 5, hue: 0 },
  plasma: { key: 'plasma', label: 'Plasma, 1 unit', short: 'Plasma', volume: 250, hbG: 0, pltE11: 0, fibG: 0.5, factorFrac: 1, citrate: CITRATE_MMOL.plasma, kMmol: 1, hue: 48 },
  platelets: { key: 'platelets', label: 'Platelets, 1 apheresis dose', short: 'Platelets', volume: 300, hbG: 0, pltE11: 3, fibG: 0.6, factorFrac: 0.6, citrate: CITRATE_MMOL.platelets, kMmol: 1, hue: 35 },
  cryo: { key: 'cryo', label: 'Cryoprecipitate, 1 pool of 5', short: 'Cryo', volume: 75, hbG: 0, pltE11: 0, fibG: 2, factorFrac: 0.2, citrate: CITRATE_MMOL.cryo, kMmol: 0, hue: 200 },
  fibConc: { key: 'fibConc', label: 'Fibrinogen concentrate, 2 g', short: 'Fib conc', volume: 100, hbG: 0, pltE11: 0, fibG: 2, factorFrac: 0, citrate: 0, kMmol: 0, hue: 215 },
  wholeBlood: { key: 'wholeBlood', label: 'Low titre group O whole blood, 1 unit', short: 'Whole blood', volume: 500, hbG: 55, pltE11: 0.8, fibG: 1, factorFrac: 0.8, citrate: CITRATE_MMOL.wholeBlood, kMmol: 4, hue: 345 },
  crystalloid: { key: 'crystalloid', label: 'Crystalloid, 500 mL', short: 'Crystalloid', volume: 500, hbG: 0, pltE11: 0, fibG: 0, factorFrac: 0, citrate: 0, kMmol: 0, hue: 190 },
};

export type Patient = 'adult' | 'child' | 'mother';
export const PATIENTS: Record<Patient, { label: string; weight: number; ebvPerKg: number; hb: number; plt: number; fib: number; note: string }> = {
  adult: { label: 'Adult trauma, 70 kg', weight: 70, ebvPerKg: 70, hb: 13.5, plt: 220, fib: 2.6, note: 'Blunt trauma, systolic 85 mmHg, positive FAST. Massive transfusion here is 10 units in 24 h, or 3 units in any hour.' },
  child: { label: 'Child, 18 kg', weight: 18, ebvPerKg: 75, hb: 12.5, plt: 280, fib: 2.6, note: 'Four years old, car versus pedestrian. Massive transfusion here is 40 mL/kg, which is 720 mL of product.' },
  mother: { label: 'Postpartum, 75 kg', weight: 75, ebvPerKg: 85, hb: 11.5, plt: 210, fib: 4.5, note: 'Atonic uterus after a vaginal birth. Pregnancy raises both blood volume and fibrinogen, so 2.6 g/L is already low here.' },
};

export interface SimState {
  minute: number; volume: number; ebv: number; hbMass: number; pltMass: number; fibMass: number;
  factor: number; citrate: number; kLoad: number; temp: number; given: Record<PackKey, number>;
  txaMin: number | null; caMmol: number; warmer: boolean; lost: number; events: string[];
}

export interface SimVitals {
  hb: number; hct: number; plt: number; fib: number; inr: number; ica: number; k: number; temp: number;
  volumeDeficit: number; lostPct: number;
}

export function simInit(p: Patient, warmer = false): SimState {
  const pt = PATIENTS[p];
  const ebv = pt.weight * pt.ebvPerKg;
  return {
    minute: 0, volume: ebv, ebv,
    hbMass: (pt.hb * ebv) / 100,
    pltMass: (pt.plt * ebv) / 1000,
    fibMass: (pt.fib * ebv) / 1000,
    factor: 1, citrate: 0, kLoad: 0, temp: 36.5,
    given: { rbc: 0, plasma: 0, platelets: 0, cryo: 0, fibConc: 0, wholeBlood: 0, crystalloid: 0 },
    txaMin: null, caMmol: 0, warmer, lost: 0, events: [],
  };
}

export function vitals(s: SimState): SimVitals {
  const v = Math.max(s.volume, 100);
  const ecf = v / 1000;
  const bound = safeDiv(s.citrate, ecf * 4, 0);
  return {
    hb: round(safeDiv(s.hbMass * 100, v, 0), 1),
    hct: round(safeDiv(s.hbMass * 300, v, 0), 0),
    plt: round(safeDiv(s.pltMass * 1000, v, 0), 0),
    fib: round(safeDiv(s.fibMass * 1000, v, 0), 2),
    inr: round(clamp(1 / Math.max(s.factor, 0.12) ** 0.9, 0.9, 9), 2),
    ica: round(clamp(1.2 - bound + safeDiv(s.caMmol, ecf * 4, 0), 0.3, 1.8), 2),
    k: round(clamp(4.0 + safeDiv(s.kLoad, ecf * 3, 0), 2.5, 9), 1),
    temp: round(s.temp, 1),
    volumeDeficit: Math.round(s.ebv - s.volume),
    lostPct: round(safeDiv(s.lost * 100, s.ebv, 0), 0),
  };
}

/** Core temperature cost of cold product: Q = mass x 4.18 kJ/kg/degree x gap, body heat capacity 3.5 kJ/kg/degree. */
export function tempDrop(weightKg: number, mL: number, productTempC = 4) {
  const kJ = (clamp(mL, 0, 20000) / 1000) * 4.18 * (37 - clamp(productTempC, -5, 40));
  return round(safeDiv(kJ, clamp(weightKg, 2, 200) * 3.5, 0), 3);
}

export interface SimOrder { packs: Partial<Record<PackKey, number>>; calciumMl?: number; calciumSalt?: CaSalt; txa?: boolean; warmer?: boolean }

/** Advance the simulator one minute. Deterministic: the same state and order always give the same result. */
export function simStep(s: SimState, bleedMlPerMin: number, order: SimOrder, patient: Patient): SimState {
  const pt = PATIENTS[patient];
  const n: SimState = { ...s, given: { ...s.given }, events: [] };
  n.minute = s.minute + 1;
  if (order.warmer !== undefined) n.warmer = order.warmer;

  const bleed = clamp(bleedMlPerMin, 0, 1000);
  const frac = Math.min(1, safeDiv(bleed, Math.max(n.volume, 1), 0));
  n.hbMass -= n.hbMass * frac;
  n.pltMass -= n.pltMass * frac;
  n.fibMass -= n.fibMass * frac;
  n.citrate -= n.citrate * frac;
  n.kLoad -= n.kLoad * frac;
  n.volume = Math.max(400, n.volume - bleed);
  n.lost += bleed;

  let infused = 0;
  let coldVolume = 0;
  let factorVolume = 0;
  (Object.keys(order.packs ?? {}) as PackKey[]).forEach((k) => {
    const count = clamp(Math.round(order.packs[k] ?? 0), 0, 20);
    if (!count) return;
    const p = PACKS[k];
    n.given[k] += count;
    n.volume += p.volume * count;
    n.hbMass += p.hbG * count;
    n.pltMass += p.pltE11 * 100 * count;
    n.fibMass += p.fibG * count;
    n.citrate += p.citrate * count;
    n.kLoad += p.kMmol * count;
    infused += p.volume * count;
    if (k !== 'fibConc' && k !== 'crystalloid') coldVolume += p.volume * count;
    factorVolume += p.factorFrac * p.volume * count;
  });

  if (infused > 0) {
    const before = Math.max(n.volume - infused, 1);
    n.factor = safeDiv(n.factor * before + factorVolume, Math.max(n.volume, 1), n.factor);
  }
  n.factor = clamp(n.factor, 0.08, 1.2);

  n.citrate = Math.max(0, n.citrate * Math.exp(-Math.LN2 / CITRATE_HALF_LIFE.normal));
  if (order.calciumMl) n.caMmol += calciumDose(order.calciumSalt ?? 'chloride', order.calciumMl).mmol;
  n.caMmol = Math.max(0, n.caMmol * 0.97);
  n.temp = clamp(n.temp - (n.warmer ? 0 : tempDrop(pt.weight, coldVolume)) + (n.warmer && n.temp < 36.9 ? 0.02 : 0) - (bleed > 0 ? 0.004 : 0), 28, 38);
  if (order.txa && n.txaMin === null) { n.txaMin = n.minute; n.events.push('Tranexamic acid 1 g over 10 minutes given; start the 1 g over 8 hours.'); }
  return n;
}

export interface SimScore { ratioPlasma: number; ratioPlt: number; items: { label: string; ok: boolean; detail: string }[]; score: number }

/** Score the resuscitation against what the trials and the guideline support. */
export function simScore(s: SimState, v: SimVitals, patient: Patient): SimScore {
  const rbcEq = s.given.rbc + s.given.wholeBlood;
  const ratioPlasma = round(safeDiv(s.given.plasma + s.given.wholeBlood, Math.max(rbcEq, 1), 0), 2);
  const ratioPlt = round(safeDiv(s.given.platelets, Math.max(rbcEq, 1), 0), 2);
  const items = [
    { label: 'Plasma to red cell ratio at least 1:2', ok: rbcEq === 0 || ratioPlasma >= 0.5, detail: `${ratioPlasma.toFixed(2)} now. PROPPR compared 1:1:1 with 1:1:2; the European guideline asks for at least 1:2.` },
    { label: 'Platelets running with the red cells', ok: rbcEq < 4 || ratioPlt > 0, detail: `${ratioPlt.toFixed(2)} now. The 1:1:1 arm reached haemostasis more often, 86% against 78%.` },
    { label: 'Tranexamic acid inside 3 hours', ok: s.txaMin !== null, detail: s.txaMin === null ? 'Not given. Beyond 3 hours CRASH-2 found death from bleeding rose, risk ratio 1.44.' : `Given at minute ${s.txaMin}.` },
    { label: 'Ionised calcium 1.1 to 1.3 mmol/L', ok: v.ica >= 1.1 && v.ica <= 1.35, detail: `${v.ica.toFixed(2)} mmol/L, with ${round(s.citrate, 1)} mmol of citrate still circulating.` },
    { label: 'Fibrinogen above the trigger', ok: v.fib >= (patient === 'mother' ? 2 : 1.5), detail: `${v.fib.toFixed(2)} g/L. Trigger 1.5 g/L in trauma, 2 g/L in obstetric bleeding.` },
    { label: 'Platelet count above 50 x10^9/L', ok: v.plt >= 50, detail: `${v.plt} x10^9/L (${v.plt}000/uL). Keep above 100 x10^9/L if there is a brain injury.` },
    { label: 'Core temperature 36 degrees or more', ok: v.temp >= 36, detail: `${v.temp.toFixed(1)} degrees C. Every 500 mL of unwarmed product costs about ${tempDrop(PATIENTS[patient].weight, 500).toFixed(2)} degrees here.` },
    { label: 'Haemoglobin 7 to 9 g/dL', ok: v.hb >= 7 && v.hb <= 10.5, detail: `${v.hb.toFixed(1)} g/dL (${Math.round(v.hb * 10)} g/L). The target while bleeding is 70 to 90 g/L.` },
  ];
  return { ratioPlasma, ratioPlt, items, score: items.filter((x) => x.ok).length };
}

/* ═══════════════════ 4. the ratio and adjunct trials ═══════════════════ */

export interface TrialRow {
  id: string; name: string; year: number; n: number; population: string; comparison: string; outcome: string;
  effect: number; lo: number; hi: number; measure: 'RR' | 'OR' | 'HR' | 'RD'; favours: 'treatment' | 'neither' | 'control';
  lesson: string; src: string;
}

/** Effect sizes exactly as published (rows 1 to 19). RD is in percentage points. */
export const TRIALS: TrialRow[] = [
  { id: 'proppr', name: 'PROPPR', year: 2015, n: 680, population: 'Severe trauma predicted to need massive transfusion', comparison: '1:1:1 against 1:1:2', outcome: '24-hour death', effect: -4.2, lo: -9.6, hi: 1.1, measure: 'RD', favours: 'neither', lesson: 'Mortality did not differ. Death from exsanguination at 24 h fell by 5.4 points and more patients reached haemostasis, 86% against 78%.', src: 'bl-proppr' },
  { id: 'crash2', name: 'CRASH-2', year: 2010, n: 20211, population: 'Trauma with, or at risk of, significant bleeding, within 8 h', comparison: 'Tranexamic acid against placebo', outcome: 'All-cause death', effect: 0.91, lo: 0.85, hi: 0.97, measure: 'RR', favours: 'treatment', lesson: '1 g over 10 min then 1 g over 8 h. Death due to bleeding RR 0.85 (0.76 to 0.96).', src: 'bl-crash2' },
  { id: 'crash2t', name: 'CRASH-2 after 3 h', year: 2011, n: 6634, population: 'The same trial, treated more than 3 h after injury', comparison: 'Tranexamic acid against placebo', outcome: 'Death due to bleeding', effect: 1.44, lo: 1.12, hi: 1.84, measure: 'RR', favours: 'control', lesson: 'Late treatment is not neutral, it is harmful. Inside 1 h RR 0.68, 1 to 3 h RR 0.79.', src: 'bl-crash2t' },
  { id: 'crash3', name: 'CRASH-3', year: 2019, n: 9202, population: 'Traumatic brain injury treated within 3 h', comparison: 'Tranexamic acid against placebo', outcome: 'Head injury death', effect: 0.94, lo: 0.86, hi: 1.02, measure: 'RR', favours: 'neither', lesson: 'Excluding GCS 3 and bilateral unreactive pupils, RR 0.89 (0.80 to 1.00); mild to moderate injury benefited most.', src: 'bl-crash3' },
  { id: 'woman', name: 'WOMAN', year: 2017, n: 20060, population: 'Clinically diagnosed postpartum haemorrhage', comparison: 'Tranexamic acid against placebo', outcome: 'Death due to bleeding', effect: 0.81, lo: 0.65, hi: 1.00, measure: 'RR', favours: 'treatment', lesson: 'Within 3 h of birth RR 0.69 (0.52 to 0.91). Hysterectomy was not reduced, because the decision was often already made.', src: 'bl-woman' },
  { id: 'patch', name: 'PATCH-Trauma', year: 2023, n: 1310, population: 'Major trauma with suspected coagulopathy, advanced trauma systems', comparison: 'Prehospital tranexamic acid against placebo', outcome: 'Survival with favourable function at 6 months', effect: 1.00, lo: 0.90, hi: 1.12, measure: 'RR', favours: 'neither', lesson: 'Fewer deaths at 28 days (RR 0.79) with no gain in function at 6 months: the survivors were more often severely disabled.', src: 'bl-patch' },
  { id: 'cryostat2', name: 'CRYOSTAT-2', year: 2023, n: 1604, population: 'Trauma on a major haemorrhage protocol, systolic under 90 mmHg', comparison: 'Early empirical 6 g of fibrinogen as cryoprecipitate', outcome: '28-day death', effect: 0.96, lo: 0.75, hi: 1.23, measure: 'OR', favours: 'neither', lesson: 'Giving everyone early cryoprecipitate does not help. Replace fibrinogen when it is measured low.', src: 'bl-cryostat2' },
  { id: 'procoag', name: 'PROCOAG', year: 2023, n: 324, population: 'Trauma at risk of massive transfusion, already on ratio transfusion', comparison: '4-factor prothrombin complex concentrate 25 IU/kg against saline', outcome: 'Thromboembolic event', effect: 1.48, lo: 1.04, hi: 2.10, measure: 'RR', favours: 'control', lesson: 'No reduction in 24-hour product use, 12 against 11 units, and 35% against 24% had a thrombotic event.', src: 'bl-procoag' },
  { id: 'pamper', name: 'PAMPer', year: 2018, n: 501, population: 'Air medical transport, at risk of haemorrhagic shock', comparison: 'Two units of thawed plasma before arrival', outcome: '30-day death', effect: -9.8, lo: -18.6, hi: -1.0, measure: 'RD', favours: 'treatment', lesson: '23.2% against 33.0%, in a system with long transport times.', src: 'bl-pamper' },
  { id: 'combat', name: 'COMBAT', year: 2018, n: 125, population: 'Urban ground transport, median 19 minutes', comparison: 'Prehospital plasma against saline', outcome: '28-day death', effect: 5, lo: -6, hi: 16, measure: 'RD', favours: 'neither', lesson: 'Stopped for futility. When the trauma centre is minutes away, plasma in the ambulance adds nothing.', src: 'bl-combat' },
  { id: 'itactic', name: 'ITACTIC', year: 2021, n: 396, population: 'Major trauma haemorrhage protocol', comparison: 'Viscoelastic-guided against conventional-test-guided', outcome: 'Alive and free of massive transfusion at 24 h', effect: 1.15, lo: 0.76, hi: 1.73, measure: 'OR', favours: 'neither', lesson: 'No overall difference. The 74-patient brain injury subgroup pointed the other way, OR 2.12 (0.84 to 5.34).', src: 'bl-itactic' },
  { id: 'haltit', name: 'HALT-IT', year: 2020, n: 12009, population: 'Acute gastrointestinal bleeding', comparison: 'Tranexamic acid 1 g then 3 g over 24 h', outcome: 'Death due to bleeding at 5 days', effect: 0.99, lo: 0.82, hi: 1.18, measure: 'RR', favours: 'neither', lesson: 'The result that does not transfer. Tranexamic acid is not given for gastrointestinal bleeding.', src: 'bl-haltit' },
  { id: 'emotive', name: 'E-MOTIVE', year: 2023, n: 210132, population: 'Vaginal birth in 80 hospitals across four countries', comparison: 'Calibrated drape plus a first-response bundle', outcome: 'Severe haemorrhage, laparotomy for bleeding or death from bleeding', effect: 0.40, lo: 0.32, hi: 0.50, measure: 'RR', favours: 'treatment', lesson: 'The largest effect in this list came from measuring the blood and treating at once, not from a product.', src: 'bl-emotive' },
];

/* ═══════════════════ 5. viscoelastic traces ═══════════════════ */

export interface TegParams { factor: number; fibMgDl: number; plt: number; lysis: number; heparin: number; txa: boolean }
export interface TegResult {
  r: number; k: number; angle: number; ma: number; ly30: number; ffMa: number;
  points: [number, number][]; tMa: number;
  pattern: string; product: string; why: string; rotem: { ct: number; cft: number; mcf: number; fibtem: number; ml: number };
  flags: { r: 'low' | 'ok' | 'high'; ma: 'low' | 'ok' | 'high'; angle: 'low' | 'ok' | 'high'; ly: 'ok' | 'high' };
}

/** TEG 5000 kaolin reference ranges (row 37). */
export const TEG_REF = { r: [4.6, 9.1], k: [0.8, 2.1], angle: [53, 72], ma: [50, 70], ly30: [0, 7.5], ffMa: [15, 32] } as const;
/** ROTEM delta reference ranges (row 37). */
export const ROTEM_REF = { ct: [42, 74], cft: [46, 148], mcf: [49, 71], fibtem: [9, 25], ml: [0, 15] } as const;

/**
 * TEACHING MODEL: a trace drawn from the inputs, not a recording. Clot strength
 * is split 80% platelets and 20% fibrinogen and scaled so that a normal count
 * with a normal fibrinogen reaches the top of the published reference range.
 * R, K, the angle and LY30 are then measured off the drawn curve the way the
 * analyser measures them, so the labels and the picture always agree.
 */
export function tegTrace(p: TegParams): TegResult {
  const factor = clamp(p.factor, 0.1, 1.4);
  const fib = clamp(p.fibMgDl, 30, 600);
  const plt = clamp(p.plt, 2, 500);
  const lysisPct = clamp(p.txa ? p.lysis * 0.15 : p.lysis, 0, 100);
  const heparin = clamp(p.heparin, 0, 1);

  const pTerm = Math.min(1, plt / 200);
  const fTerm = Math.min(1, fib / 350);
  const ma = round(clamp(70 * (0.8 * pTerm + 0.2 * fTerm), 2, 78), 1);
  const ffMa = round(clamp(32 * fTerm, 1, 36), 1);
  const r = round(clamp(6 / factor + heparin * 18, 1, 45), 1);
  const growth = clamp(0.5 * pTerm + 0.5 * fTerm, 0.08, 1);
  const tau = clamp(3.2 / growth, 1.5, 40);

  const amp = (t: number) => (t <= r ? 0 : ma * (1 - Math.exp(-(t - r) / tau)));
  const tMa = round(r + 3 * tau, 1);
  const span = Math.max(tMa + 40, 60);
  const points: [number, number][] = [];
  const stepSize = span / 220;
  for (let t = 0; t <= span + 1e-9; t += stepSize) {
    const base = amp(Math.min(t, tMa));
    const after = t > tMa ? base * (1 - (lysisPct / 100) * Math.min(1, (t - tMa) / 30)) : base;
    points.push([round(t, 2), round(after, 2)]);
  }
  const tAt = (target: number) => {
    const hit = points.find(([, a]) => a >= target);
    return hit ? hit[0] : NaN;
  };
  const t2 = tAt(2);
  const t20 = tAt(20);
  // 0 means the trace never reached 20 mm, so K and CFT are not reportable.
  const k = Number.isFinite(t20) && Number.isFinite(t2) ? round(t20 - t2, 1) : 0;
  const rise = k > 0 ? k : 0.3;
  const angle = round(clamp((Math.atan2(18, rise) * 180) / Math.PI, 5, 89), 0);
  const ly30 = round(lysisPct, 1);

  const flag = (v: number, lo: number, hi: number) => (v < lo ? 'low' : v > hi ? 'high' : 'ok') as 'low' | 'ok' | 'high';
  const flags = {
    r: flag(r, TEG_REF.r[0], TEG_REF.r[1]),
    ma: flag(ma, TEG_REF.ma[0], TEG_REF.ma[1]),
    angle: flag(angle, TEG_REF.angle[0], TEG_REF.angle[1]),
    ly: (ly30 >= 3 ? 'high' : 'ok') as 'ok' | 'high',
  };

  let pattern = 'Normal trace';
  let product = 'No product. Look for a surgical cause of the bleeding.';
  let why = 'Every parameter sits inside the TEG 5000 reference range, so no component is missing.';
  if (ly30 >= 3) {
    pattern = 'Hyperfibrinolysis';
    product = 'Tranexamic acid 1 g over 10 minutes, then 1 g over 8 hours';
    why = `LY30 ${ly30}%, with the tail falling away after maximum amplitude. The BSH guideline calls LY30 of 3% or more clinically important lysis, and also says never to withhold tranexamic acid because a trace looks normal.`;
  } else if (heparin > 0.25 && flags.r === 'high') {
    pattern = 'Heparin effect';
    product = 'Protamine, after the heparinase channel confirms it';
    why = `R is ${r} min against a range of 4.6 to 9.1 while maximum amplitude is ${ma} mm, so only initiation is blocked. Run the heparinase cup: if R corrects there it is heparin, not factor deficiency.`;
  } else if (flags.ma === 'low' && ffMa < TEG_REF.ffMa[0]) {
    pattern = 'Fibrinogen deficit';
    product = 'Cryoprecipitate or fibrinogen concentrate, 3 to 4 g';
    why = `Functional fibrinogen MA ${ffMa} mm against a range of 15 to 32, with maximum amplitude ${ma} mm. What is weak is the fibrin mesh, so platelets would not fix it.`;
  } else if (flags.ma === 'low') {
    pattern = 'Platelet deficit';
    product = 'One apheresis platelet dose';
    why = `Maximum amplitude ${ma} mm while functional fibrinogen MA is ${ffMa} mm, which is in range. The fibrin is there; the clot has nothing to pull on.`;
  } else if (flags.r === 'high') {
    pattern = 'Delayed initiation';
    product = 'Plasma; prothrombin complex concentrate only if fibrinogen is already normal';
    why = `R ${r} min with maximum amplitude ${ma} mm: thrombin generation starts late but the clot is strong once it starts. PROCOAG is the warning against reaching for PCC in trauma — no fewer units and thrombosis in 35% against 24%.`;
  }

  return {
    r, k, angle, ma, ly30, ffMa, points, tMa, pattern, product, why, flags,
    rotem: {
      ct: round(clamp(r * 9, 20, 400), 0),
      cft: k > 0 ? round(clamp(k * 70, 30, 600), 0) : 0,
      mcf: round(clamp(ma * 1.02, 2, 80), 0),
      fibtem: round(clamp(ffMa * 0.78, 1, 30), 0),
      ml: ly30,
    },
  };
}

export interface MapRow { teg: string; tegUnit: string; rotem: string; rotemUnit: string; meaning: string; tegRef: string; rotemRef: string; threshold: string }

/** The side-by-side map (rows 36 to 38). */
export const TEG_ROTEM_MAP: MapRow[] = [
  { teg: 'R, reaction time', tegUnit: 'min', rotem: 'CT, clotting time', rotemUnit: 's', meaning: 'Time to the first measurable clot: thrombin generation.', tegRef: '4.6 to 9.1 min', rotemRef: 'EXTEM 42 to 74 s, INTEM 137 to 246 s', threshold: 'Liver transplantation used EXTEM CT 80 s or more for prothrombin complex concentrate and INTEM CT 240 s or more for plasma. Obstetric haemorrhage: plasma if CT is above the normal range.' },
  { teg: 'K, kinetics', tegUnit: 'min', rotem: 'CFT, clot formation time', rotemUnit: 's', meaning: 'Time from 2 mm to 20 mm of amplitude: how fast the clot builds.', tegRef: '0.8 to 2.1 min', rotemRef: 'EXTEM 46 to 148 s, INTEM 40 to 100 s', threshold: 'No treatment threshold of its own. It moves with fibrinogen and with platelets.' },
  { teg: 'Alpha angle', tegUnit: 'degrees', rotem: 'Alpha angle', rotemUnit: 'degrees', meaning: 'The tangent where amplitude passes 2 mm: the rate of fibrin build-up.', tegRef: '53 to 72 degrees', rotemRef: 'EXTEM 63 to 81, INTEM 71 to 82 degrees', threshold: 'Read it with maximum clot strength, never on its own.' },
  { teg: 'MA, maximum amplitude', tegUnit: 'mm', rotem: 'MCF, maximum clot firmness', rotemUnit: 'mm', meaning: 'Final clot strength: about 80% platelets, 20% fibrin.', tegRef: '50 to 70 mm', rotemRef: 'EXTEM 49 to 71, INTEM 52 to 72 mm', threshold: 'Trauma: EXTEM A5 of 35 mm or less marks a high bleeding risk. Cardiac surgery acts on a change of more than 15%.' },
  { teg: 'Functional fibrinogen MA', tegUnit: 'mm', rotem: 'FIBTEM MCF', rotemUnit: 'mm', meaning: 'Clot strength with the platelets blocked: the fibrin contribution alone.', tegRef: '15 to 32 mm', rotemRef: '9 to 25 mm', threshold: 'Obstetric haemorrhage: fibrinogen if FIBTEM is under 7 mm, or under 12 mm in severe bleeding; above A5 12 mm replacement is unlikely to help. Liver transplantation: under 7 mm.' },
  { teg: 'LY30', tegUnit: '% fall in amplitude', rotem: 'ML and CLI30', rotemUnit: '% lysed, % of MCF left', meaning: 'Fibrinolysis. The two devices count opposite things, so the numbers do not convert.', tegRef: '0 to 7.5%', rotemRef: 'ML under 15%, CLI30 94 to 100%', threshold: 'LY30 of 3% or more is clinically important lysis. Liver transplantation used LY30 over 8% or LI30 over 15%.' },
  { teg: 'rapid-TEG ACT', tegUnit: 's', rotem: 'EXTEM CT', rotemUnit: 's', meaning: 'Tissue-factor triggered initiation: the fastest number off the machine.', tegRef: '86 to 118 s', rotemRef: '42 to 74 s', threshold: 'Used to pick the first product while the conventional tests are still in the analyser.' },
];

/* ═══════════════════ 6. patient blood management ═══════════════════ */

export type AgeBand = 'preterm' | 'term' | 'infant' | 'child' | 'adult';
/** Estimated blood volume, mL/kg (row 46). */
export const EBV: Record<AgeBand, { label: string; lo: number; hi: number; use: number }> = {
  preterm: { label: 'Preterm neonate', lo: 90, hi: 100, use: 95 },
  term: { label: 'Term neonate', lo: 80, hi: 90, use: 85 },
  infant: { label: 'Infant', lo: 70, hi: 80, use: 75 },
  child: { label: 'Child', lo: 70, hi: 75, use: 72 },
  adult: { label: 'Adult', lo: 65, hi: 70, use: 70 },
};

/** Maximum allowable blood loss (row 45, in the corrected form). */
export function allowableBloodLoss(weightKg: number, mlPerKg: number, hctStart: number, hctMin: number) {
  const ebv = clamp(weightKg, 0.4, 200) * clamp(mlPerKg, 50, 110);
  const h0 = clamp(hctStart, 10, 65);
  const h1 = clamp(hctMin, 10, 64);
  const mabl = h1 >= h0 ? 0 : (ebv * (h0 - h1)) / h0;
  return { ebv: Math.round(ebv), mabl: Math.round(mabl), unitsEquiv: round(safeDiv(mabl, 500, 0), 1) };
}

/** Acute normovolaemic haemodilution: the volume that can be taken off and given back. */
export function anhVolume(ebvMl: number, hctStart: number, hctTarget: number) {
  const h0 = clamp(hctStart, 10, 65);
  const h1 = clamp(hctTarget, 10, 64);
  if (h1 >= h0) return 0;
  return Math.round((clamp(ebvMl, 100, 20000) * (h0 - h1)) / ((h0 + h1) / 2));
}

/** Ganzoni total iron deficit in mg, with haemoglobin in g/L (row 48). */
export function ironDeficit(weightKg: number, targetHbGl: number, actualHbGl: number, storesMg = 500) {
  const deficit = Math.max(0, clamp(targetHbGl, 60, 180) - clamp(actualHbGl, 20, 180));
  return Math.round(deficit * 0.24 * clamp(weightKg, 2, 250) + clamp(storesMg, 0, 1000));
}

/** The same relation read backwards: the haemoglobin a dose of iron can build, g/L, once stores are filled. */
export function hbRiseFromIron(ironMg: number, weightKg: number, storesMg = 500) {
  const usable = Math.max(0, clamp(ironMg, 0, 5000) - storesMg);
  return round(safeDiv(usable, 0.24 * clamp(weightKg, 2, 250), 0), 1);
}

/** Licensed single-course doses (rows 34 and 35). */
export function ivIronDose(weightKg: number) {
  const w = clamp(weightKg, 2, 250);
  return {
    fcm: w >= 50
      ? { label: 'Ferric carboxymaltose', plan: '750 mg twice, at least 7 days apart, for 1500 mg a course; or 15 mg/kg up to 1000 mg as one dose', mg: 1500 }
      : { label: 'Ferric carboxymaltose', plan: `15 mg/kg = ${Math.round(w * 15)} mg, twice, at least 7 days apart`, mg: Math.round(w * 15 * 2) },
    fdi: w >= 50
      ? { label: 'Ferric derisomaltose', plan: '1000 mg over at least 20 minutes, as a single dose', mg: 1000 }
      : { label: 'Ferric derisomaltose', plan: `20 mg/kg = ${Math.round(w * 20)} mg over at least 20 minutes, as a single dose`, mg: Math.round(w * 20) },
  };
}

export interface AnemiaInput { hb: number; sex: 'male' | 'female'; ferritin: number; tsat: number; crp: number; creat: number; b12: number; weeks: number }
export interface AnemiaVerdict {
  anaemic: boolean; cause: string; explain: string; treat: string; deficitMg: number;
  reachable: number; expectedHb: number; proceed: 'ok' | 'warn' | 'stop'; proceedWhy: string;
}

/** The preoperative anaemia pathway (rows 17, 47, 48, 56). Haemoglobin comes in g/dL. */
export function anemiaClinic(i: AnemiaInput, weightKg = 70): AnemiaVerdict {
  const hbGl = clamp(i.hb, 4, 20) * 10;
  const limit = i.sex === 'male' ? 130 : 120;
  const anaemic = hbGl < limit;
  const inflamed = i.crp > 5;
  const absolute = i.ferritin < 30 || (inflamed && i.ferritin < 100);
  const functional = !absolute && i.ferritin >= 100 && i.ferritin <= 500 && i.tsat < 20;

  let cause = 'No iron deficiency found';
  let explain = `Ferritin ${i.ferritin} ug/L with transferrin saturation ${i.tsat}%. Neither pattern of iron deficiency fits.`;
  let treat = 'Look for the other causes before booking: B12 and folate, renal function, blood loss from the gut. Iron does not raise a haemoglobin that is not iron-limited.';
  if (absolute) {
    cause = 'Absolute iron deficiency';
    explain = inflamed && i.ferritin >= 30
      ? `Ferritin ${i.ferritin} ug/L with C-reactive protein ${i.crp} mg/L. Ferritin is an acute phase protein, so under inflammation the cut-off moves from 30 to 100 ug/L.`
      : `Ferritin ${i.ferritin} ug/L. Under 30 ug/L is 92% sensitive and 98% specific for an empty iron store.`;
    treat = i.weeks >= 6
      ? 'Oral iron, 80 to 100 mg of elemental iron on alternate days as a single morning dose. Alternate-day dosing lifted cumulative fractional absorption from 16.3% to 21.8% by keeping hepcidin down. Recheck haemoglobin at least 4 weeks before surgery.'
      : 'Intravenous iron: surgery is inside 6 weeks, which is the published trigger for going straight to the vein. Expect half the response at 5 days, three quarters at 10 to 14 days, all of it by 3 weeks.';
  } else if (functional) {
    cause = 'Functional iron deficiency';
    explain = `Ferritin ${i.ferritin} ug/L with transferrin saturation ${i.tsat}%: there is iron in the store but it cannot reach the marrow.`;
    treat = 'Intravenous iron, and treat the inflammation. Do not reach for an erythropoiesis-stimulating agent on the ferritin alone.';
  } else if (i.b12 < 200) {
    cause = 'B12 deficiency';
    explain = `B12 ${i.b12} pg/mL with a full iron store. Giving iron here wastes the weeks that are left.`;
    treat = 'Replace B12 and measure again. Check folate at the same time.';
  } else if (i.creat > 1.5) {
    cause = 'Renal anaemia';
    explain = `Creatinine ${i.creat} mg/dL with a full iron store points at erythropoietin, not iron.`;
    treat = 'Refer to renal medicine. An erythropoiesis-stimulating agent carries a boxed warning for death, myocardial infarction, stroke and venous thromboembolism, and its surgical indication comes with a requirement for thromboprophylaxis.';
  }

  const deficitMg = ironDeficit(weightKg, limit, hbGl);
  const dose = ivIronDose(weightKg).fdi.mg;
  const reachable = hbRiseFromIron(Math.min(dose, deficitMg), weightKg);
  const fraction = i.weeks * 7 >= 21 ? 1 : i.weeks * 7 >= 10 ? 0.75 : i.weeks * 7 >= 5 ? 0.5 : 0.2;
  const expectedHb = round(i.hb + (absolute || functional ? (reachable * fraction) / 10 : 0), 1);

  let proceed: 'ok' | 'warn' | 'stop' = 'ok';
  let proceedWhy = `Expected haemoglobin on the day of surgery: ${expectedHb.toFixed(1)} g/dL (${Math.round(expectedHb * 10)} g/L).`;
  if (!anaemic) proceedWhy = `Haemoglobin ${i.hb.toFixed(1)} g/dL is at or above the ${limit} g/L threshold, so proceed.`;
  else if ((absolute || functional) && i.weeks < 3) { proceed = 'warn'; proceedWhy = `Only ${i.weeks} week(s) left, so iron can deliver about ${Math.round(fraction * 100)}% of its effect: ${expectedHb.toFixed(1)} g/dL on the day. For benign major surgery the consensus statement suggests postponing about 4 weeks to treat the anaemia.`; }
  else if (!absolute && !functional && i.hb < 10) { proceed = 'stop'; proceedWhy = `Haemoglobin ${i.hb.toFixed(1)} g/dL with no iron deficiency to treat. Find the cause before a major blood-losing operation: PREVENTT gave 1000 mg of iron to unselected anaemic abdominal surgery patients and changed nothing, risk ratio 1.03 (0.78 to 1.37).`; }
  return { anaemic, cause, explain, treat, deficitMg, reachable, expectedHb, proceed, proceedWhy };
}

/* ─── phlebotomy loss ─── */

export interface TubeSpec { key: string; label: string; standard: number; small: number }
/** Fill volumes, standard against reduced, mL (row 54). */
export const TUBES: TubeSpec[] = [
  { key: 'gas', label: 'Blood gas syringe', standard: 2, small: 1 },
  { key: 'chem', label: 'Serum chemistry', standard: 7.5, small: 4.7 },
  { key: 'citrate', label: 'Citrate, for coagulation', standard: 4.3, small: 1.8 },
  { key: 'edta', label: 'EDTA, for the full blood count', standard: 2.7, small: 1.6 },
];
/** Discard volume per draw from a line, mL (row 54). */
export const LINE_WASTE = { arterial: 3.9, central: 5.5, peripheral: 6.3, none: 0 } as const;
export type LineType = keyof typeof LINE_WASTE;

export function phlebotomyLoss(opts: { drawsPerDay: number; days: number; weightKg: number; band: AgeBand; small: boolean; line: LineType; tubesPerDraw: Record<string, number> }) {
  const perDraw = TUBES.reduce((t, tube) => t + (opts.small ? tube.small : tube.standard) * clamp(opts.tubesPerDraw[tube.key] ?? 0, 0, 10), 0) + LINE_WASTE[opts.line];
  const draws = clamp(opts.drawsPerDay, 0, 24) * clamp(opts.days, 0, 60);
  const total = perDraw * draws;
  const ebv = clamp(opts.weightKg, 0.4, 250) * EBV[opts.band].use;
  return {
    perDraw: round(perDraw, 1), perDay: round(perDraw * clamp(opts.drawsPerDay, 0, 24), 1), total: round(total, 0),
    ebv: Math.round(ebv), pct: round(safeDiv(total * 100, ebv, 0), 1),
    hbCost: (hb: number) => round(clamp(hb, 2, 22) * Math.min(0.95, safeDiv(total, ebv, 0)), 2),
    usefulMl: round(total * 0.1, 0),
  };
}

/* ─── MSBOS and the crossmatch-to-transfusion ratio ─── */

/** Units crossmatched divided by units transfused; 2.0 or less is the accepted mark (row 52). */
export const ctRatio = (crossmatched: number, transfused: number) =>
  round(safeDiv(clamp(crossmatched, 0, 1e5), clamp(transfused, 0, 1e5), 0), 2);

export interface SurgeryRow { id: string; name: string; probability: number; meanUnits: number; note: string }

/**
 * The rule read off the published work: an operation in which patients receive
 * 0 or 1 unit is managed with a group and screen, and a maximum surgical blood
 * order schedule lists the units that 80 to 90% of those transfused need.
 */
export function msbosDecision(probabilityPct: number, meanUnits: number): { best: 'none' | 'screen' | 'crossmatch'; units: number; why: string } {
  const p = clamp(probabilityPct, 0, 100);
  const u = clamp(meanUnits, 0, 20);
  if (p < 5 && u < 0.5) return { best: 'none', units: 0, why: 'Fewer than 5% of these patients are transfused and the average is under half a unit, so no pre-operative crossmatch or screen is needed for the operation itself.' };
  if (u <= 1) return { best: 'screen', units: 0, why: 'Patients here receive 0 or 1 unit, which a group and screen covers; with a negative antibody screen an electronic crossmatch issues units in minutes.' };
  return { best: 'crossmatch', units: Math.ceil(u), why: `Average use is ${u} units, so crossmatch the number that 80 to 90% of transfused patients need. Ordering above that only raises the chance the units expire unused.` };
}

export function surgeryVerdict(choice: 'none' | 'screen' | 'crossmatch', row: SurgeryRow) {
  const right = msbosDecision(row.probability, row.meanUnits);
  return { correct: choice === right.best, right: right.best, why: right.why, units: right.units };
}

/* ═══════════════════ self tests ═══════════════════ */

const ca10 = calciumDose('chloride', 10);
const caGl10 = calciumDose('gluconate', 10);
const abl = allowableBloodLoss(5, 80, 36, 25);
const ph = phlebotomyLoss({ drawsPerDay: 4, days: 7, weightKg: 70, band: 'adult', small: false, line: 'arterial', tubesPerDraw: { gas: 1, chem: 1, citrate: 1, edta: 1 } });
const teg = tegTrace({ factor: 1, fibMgDl: 350, plt: 200, lysis: 0, heparin: 0, txa: false });

export const TESTS: SelfTest[] = [
  ['bleed: Ganzoni iron deficit, 70 kg, 100 to 130 g/L', ironDeficit(70, 130, 100), 1004, 0.5],
  ['bleed: haemoglobin a 1000 mg iron dose can build, 70 kg', hbRiseFromIron(1000, 70), 29.8, 0.2],
  ['bleed: allowable blood loss, 5 kg at 80 mL/kg, Hct 36 to 25', abl.mabl, 122, 1],
  ['bleed: estimated blood volume of that 5 kg infant', abl.ebv, 400, 0.5],
  ['bleed: ABC score, penetrating + FAST + systolic 85, heart rate 110', abcScore({ penetrating: true, fast: true, sbp: 85, hr: 110 }).score, 3, 0],
  ['bleed: shock index, 120 over 80', shockIndex(120, 80), 1.5, 0.001],
  ['bleed: paediatric massive transfusion volume, 18 kg', pedMtVolume(18), 720, 0.5],
  ['bleed: elemental calcium in 10 mL of calcium chloride 10%, mEq', ca10.mEq, 14, 0.01],
  ['bleed: the same dose in mmol', ca10.mmol, 6.74, 0.02],
  ['bleed: elemental calcium in 10 mL of calcium gluconate 10%, mEq', caGl10.mEq, 4.65, 0.01],
  ['bleed: millilitres of gluconate 10% for 6.74 mmol of calcium', volumeForMmol('gluconate', 6.74), 29, 0.6],
  ['bleed: citrate from 6 red cells, 6 plasma and 1 platelet dose, mmol', citrateLoad({ rbc: 6, plasma: 6, platelets: 1 }), 42.96, 0.02],
  ['bleed: crossmatch-to-transfusion ratio, 180 crossmatched for 60 transfused', ctRatio(180, 60), 3, 0.001],
  ['bleed: haemodilution volume, 5000 mL blood volume, Hct 42 to 30', anhVolume(5000, 42, 30), 1667, 1],
  ['bleed: core temperature cost of 1000 mL of cold product, 70 kg', tempDrop(70, 1000), 0.563, 0.005],
  ['bleed: 7 days of 4 draws from an arterial line, standard tubes, mL', ph.total, 571, 0.5],
  ['bleed: normal generated trace, maximum amplitude', teg.ma, 70, 0.5],
  ['bleed: normal generated trace, R time', teg.r, 6, 0.2],
];
