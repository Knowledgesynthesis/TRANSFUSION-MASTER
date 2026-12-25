/**
 * Neonatal and paediatric transfusion maths.
 * Every constant is checked in transfusion-work/verified-neo.md. Pure functions only.
 */
import type { SelfTest } from './types';

export const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);
const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;

/* ───────────────────────── blood volume ───────────────────────── */

export type AgeBand = 'preterm' | 'term' | 'infant' | 'child' | 'obese';
/** Representative estimated blood volume with the published range, in mL/kg. */
export const BLOOD_VOLUME: Record<AgeBand, { ml: number; range: [number, number]; label: string }> = {
  preterm: { ml: 100, range: [90, 100], label: 'Preterm' },
  term: { ml: 85, range: [80, 90], label: 'Term newborn' },
  infant: { ml: 80, range: [80, 90], label: 'Under 3 months' },
  child: { ml: 70, range: [70, 70], label: 'Over 3 months' },
  obese: { ml: 65, range: [65, 65], label: 'Obese child' },
};
export function bloodVolumeMl(weightKg: number, band: AgeBand) {
  return clamp(weightKg, 0.3, 120) * BLOOD_VOLUME[band].ml;
}

/* ───────────────────────── physiological nadir ─────────────────────────
   The nadir value and the week it falls in are the cited numbers; the shape between
   birth and nadir is a schematic exponential, and the tool says so. */

export interface NadirSpec { id: string; label: string; startHb: number; nadirHb: number; nadirWeek: number; recoveryPerWeek: number }
export const NADIRS: NadirSpec[] = [
  { id: 'term', label: 'Term', startHb: 16.5, nadirHb: 10.0, nadirWeek: 9, recoveryPerWeek: 0.14 },
  { id: 'p15', label: 'Preterm 1.0 to 1.5 kg', startHb: 15.5, nadirHb: 9.0, nadirWeek: 6, recoveryPerWeek: 0.12 },
  { id: 'p10', label: 'Preterm under 1 kg', startHb: 15.0, nadirHb: 8.0, nadirWeek: 5, recoveryPerWeek: 0.10 },
];

/** Haemoglobin (g/dL) at a postnatal week, with optional phlebotomy loss in mL/kg/week. */
export function nadirHb(spec: NadirSpec, week: number, phlebMlPerKgPerWeek = 0, bvPerKg = 100) {
  const w = clamp(week, 0, 24);
  const fall = spec.startHb - spec.nadirHb;
  // schematic exponential approach to the nadir, then slow linear recovery
  const tau = spec.nadirWeek / 2.3; // about 90% of the fall completed by the nadir week
  const base = w <= spec.nadirWeek
    ? spec.startHb - fall * (1 - Math.exp(-w / tau))
    : spec.nadirHb + spec.recoveryPerWeek * (w - spec.nadirWeek);
  // each mL/kg taken removes that share of the circulating red cell mass
  const taken = phlebMlPerKgPerWeek * w;
  const extra = base * (taken / Math.max(bvPerKg, 1)) * 0.55; // 55% of loss is not replaced over this window
  return Math.max(3, r2(base - extra));
}
export function nadirCurve(spec: NadirSpec, phleb = 0, bvPerKg = 100, weeks = 16): [number, number][] {
  const pts: [number, number][] = [];
  for (let w = 0; w <= weeks; w += 0.5) pts.push([w, nadirHb(spec, w, phleb, bvPerKg)]);
  return pts;
}

/* ───────────────────────── potassium ───────────────────────── */

/** Supernatant potassium (mmol/L): about 1 mmol/L a day to a plateau of 60; irradiation doubles it
 *  over the first 24 h and the leak then runs at about twice the baseline rate. Washing gives 0.8. */
export function supernatantK(dayOfStorage: number, irradiatedOnDay: number | null, washed = false) {
  if (washed) return 0.8;
  const day = clamp(dayOfStorage, 0, 42);
  const base = (d: number) => Math.min(60, 1.4 + 1.0 * Math.max(0, d));
  if (irradiatedOnDay == null || irradiatedOnDay > day) return r1(base(day));
  const since = day - clamp(irradiatedOnDay, 0, 42);
  const doubled = base(clamp(irradiatedOnDay, 0, 42)) * (1 + Math.min(1, since));
  return r1(Math.min(60, doubled + Math.max(0, since - 1) * 2));
}

export interface KLoad { supernatantMl: number; mmol: number; mmolPerKg: number; mmolPerKgPerMin: number; tone: 'ok' | 'warn' | 'stop' }
/** Potassium delivered by a transfusion. Only the supernatant carries free potassium. */
export function potassiumLoad(weightKg: number, mlPerKg: number, unitHct: number, kMmolPerL: number, minutes: number, central: boolean): KLoad {
  const w = clamp(weightKg, 0.3, 120);
  const volume = w * clamp(mlPerKg, 1, 200);
  const supernatantMl = volume * (1 - clamp(unitHct, 0.3, 0.9));
  const mmol = (supernatantMl * clamp(kMmolPerL, 0, 80)) / 1000;
  const mmolPerKg = mmol / w;
  const mins = clamp(minutes, 1, 600);
  const rate = mmolPerKg / mins;
  // Risk rises with the load, the rate and a central route; there is no published cut-off, so the
  // bands are a teaching scale and the tool says so.
  const score = rate * (central ? 2 : 1);
  const tone: KLoad['tone'] = score > 0.02 ? 'stop' : score > 0.006 ? 'warn' : 'ok';
  return { supernatantMl: r1(supernatantMl), mmol: r2(mmol), mmolPerKg: r2(mmolPerKg), mmolPerKgPerMin: Number(rate.toFixed(4)), tone };
}

/* ───────────────────────── thresholds ───────────────────────── */

export type Support = 'on' | 'off';
export const postnatalWeek = (day: number) => (day <= 7 ? 1 : day <= 14 ? 2 : 3);

/** TOP trial thresholds, g/dL. Table 6 of the trial protocol. */
export const TOP_TABLE: Record<'higher' | 'lower', Record<Support, [number, number, number]>> = {
  higher: { on: [13.0, 12.5, 11.0], off: [12.0, 11.0, 10.0] },
  lower: { on: [11.0, 10.0, 8.5], off: [10.0, 8.5, 7.0] },
};
export const topThreshold = (arm: 'higher' | 'lower', week: number, support: Support) =>
  TOP_TABLE[arm][support][clamp(week, 1, 3) - 1];

/** 2024 clinical practice guideline thresholds, g/dL. */
export const CPG24: Record<Support, [number, number, number]> = { on: [11, 10, 9], off: [10, 8.5, 7] };
export const cpg24Threshold = (week: number, support: Support) => CPG24[support][clamp(week, 1, 3) - 1];

/** ETTNO haematocrit triggers, percent, by postnatal day band. */
export const ETTNO_BAND = (day: number) => (day <= 7 ? 0 : day <= 21 ? 1 : 2);
export const ETTNO_TABLE: Record<'liberal' | 'restrictive', { critical: [number, number, number]; stable: [number, number, number] }> = {
  liberal: { critical: [41, 37, 34], stable: [35, 31, 28] },
  restrictive: { critical: [34, 30, 27], stable: [28, 24, 21] },
};
export const ettnoThreshold = (arm: 'liberal' | 'restrictive', day: number, critical: boolean) =>
  ETTNO_TABLE[arm][critical ? 'critical' : 'stable'][ETTNO_BAND(day)];
/** Haematocrit to haemoglobin, the usual one-third conversion. Labelled as a conversion wherever shown. */
export const hctToHb = (hctPercent: number) => r1(hctPercent / 3);

export interface ThresholdVerdict { cpg: number; topLower: number; topHigher: number; ettnoRestrictiveHct: number; ettnoLiberalHct: number; transfuseCpg: boolean; transfuseTopLower: boolean; week: number }
export function thresholdPanel(day: number, support: Support, critical: boolean, hb: number): ThresholdVerdict {
  const week = postnatalWeek(clamp(day, 1, 120));
  const cpg = cpg24Threshold(week, support);
  const topLower = topThreshold('lower', week, support);
  return {
    week,
    cpg,
    topLower,
    topHigher: topThreshold('higher', week, support),
    ettnoRestrictiveHct: ettnoThreshold('restrictive', day, critical),
    ettnoLiberalHct: ettnoThreshold('liberal', day, critical),
    transfuseCpg: hb < cpg,
    transfuseTopLower: hb < topLower,
  };
}

/* ───────────────────────── dose ───────────────────────── */

export interface DoseResult { volumeMl: number; mlPerKg: number; capped: boolean; ratePerH: number; hours: number; expectedRise: number; syringes: number }
/** Volume (mL) = weight x rise wanted (g/dL) x factor. BSH recommends factor 4; 3 to 6 is the published range. */
export function redCellDose(weightKg: number, hbNow: number, hbTarget: number, factor: number, unitHct: number, bvPerKg: number, capMlPerKg = 20, hours = 4): DoseResult {
  const w = clamp(weightKg, 0.3, 120);
  const rise = Math.max(0, clamp(hbTarget, 3, 22) - clamp(hbNow, 1, 22));
  const raw = w * rise * clamp(factor, 2, 8);
  const cap = w * capMlPerKg;
  const volumeMl = Math.min(raw, cap);
  const h = clamp(hours, 1, 4);
  return {
    volumeMl: r1(volumeMl),
    mlPerKg: r1(volumeMl / w),
    capped: raw > cap + 0.01,
    ratePerH: r1(volumeMl / h),
    hours: h,
    expectedRise: expectedRise(w, volumeMl, unitHct, bvPerKg),
    syringes: Math.max(1, Math.ceil(volumeMl / 50)),
  };
}
/** Mass-balance increment: the transfused haemoglobin spread through the new total volume. */
export function expectedRise(weightKg: number, volumeMl: number, unitHct: number, bvPerKg: number) {
  const bv = clamp(weightKg, 0.3, 120) * clamp(bvPerKg, 50, 110);
  const unitHb = clamp(unitHct, 0.3, 0.9) * 33.3; // g/dL in the unit, from the usual MCHC
  return r2((volumeMl * unitHb) / (bv + volumeMl));
}
/** The factor implied by a unit haematocrit and a blood volume: mL/kg needed per 1 g/dL. */
export function impliedFactor(unitHct: number, bvPerKg: number) {
  const unitHb = clamp(unitHct, 0.3, 0.9) * 33.3;
  return r2(clamp(bvPerKg, 50, 110) / (unitHb - 1));
}

export const COMPONENT_DOSE = {
  platelets: { low: 5, high: 10, unit: 'mL/kg', note: 'increment 50 to 100 x10^9/L in a term infant' },
  plasma: { low: 10, high: 20, unit: 'mL/kg', note: 'about a 20% rise in factor activity' },
  cryo: { low: 5, high: 10, unit: 'mL/kg', note: '10 mL/kg, maximum 2 pools, in major haemorrhage' },
} as const;

/* ───────────────────────── exchange transfusion ───────────────────────── */

/** Residual fraction of the infant's own red cells after n push-pull aliquots. */
export function exchangeResidual(aliquotMl: number, cycles: number, bloodVolMl: number) {
  const f = clamp(aliquotMl, 0.5, bloodVolMl) / Math.max(bloodVolMl, 1);
  return Math.pow(1 - Math.min(0.95, f), Math.max(0, Math.round(cycles)));
}
/** Residual fraction for a continuous (isovolumetric) exchange of volume V against blood volume B. */
export const exchangeResidualContinuous = (volumeMl: number, bloodVolMl: number) => Math.exp(-volumeMl / Math.max(bloodVolMl, 1));

export interface ExchangeStep { cycle: number; volumeMl: number; volumesExchanged: number; redCellFraction: number; biliFraction: number; plateletFraction: number; kDeliveredMmolPerKg: number }
/**
 * Two-compartment bilirubin: plasma is exchanged, tissue re-equilibrates into it each cycle.
 * EQ is set so that a double volume exchange leaves about half the starting plasma bilirubin and
 * rebounds to about two thirds once the compartments equilibrate, which are the cited figures.
 */
const TISSUE_RATIO = 3; // extravascular bilirubin pool, as a multiple of the plasma pool
const EQ = 0.1; // re-equilibration per aliquot cycle
export function exchangeRun(bloodVolMl: number, aliquotMl: number, cycles: number, weightKg: number, kMmolPerL: number, unitHct = 0.55): ExchangeStep[] {
  const B = Math.max(bloodVolMl, 1);
  const f = clamp(aliquotMl, 0.5, B) / B;
  const w = Math.max(clamp(weightKg, 0.3, 120), 0.3);
  let Mp = 1;
  let Mt = TISSUE_RATIO;
  let plt = 1;
  let k = 0;
  const out: ExchangeStep[] = [{ cycle: 0, volumeMl: 0, volumesExchanged: 0, redCellFraction: 1, biliFraction: 1, plateletFraction: 1, kDeliveredMmolPerKg: 0 }];
  const n = clamp(Math.round(cycles), 1, 400);
  for (let i = 1; i <= n; i++) {
    Mp *= 1 - f;
    plt *= 1 - f;
    const transfer = EQ * (Mt / TISSUE_RATIO - Mp);
    Mp += transfer;
    Mt -= transfer;
    k += (aliquotMl * (1 - clamp(unitHct, 0.3, 0.9)) * clamp(kMmolPerL, 0, 80)) / 1000 / w;
    out.push({
      cycle: i,
      volumeMl: r1(i * aliquotMl),
      volumesExchanged: r2((i * aliquotMl) / B),
      redCellFraction: Math.pow(1 - f, i),
      biliFraction: Math.max(0, Mp),
      plateletFraction: plt,
      kDeliveredMmolPerKg: r2(k),
    });
  }
  return out;
}
/** Equilibrated plasma bilirubin fraction from the plasma and tissue masses at the end of an exchange. */
export function reboundFraction(bloodVolMl: number, aliquotMl: number, cycles: number) {
  const B = Math.max(bloodVolMl, 1);
  const f = clamp(aliquotMl, 0.5, B) / B;
  let Mp = 1;
  let Mt = TISSUE_RATIO;
  const n = clamp(Math.round(cycles), 1, 400);
  for (let i = 1; i <= n; i++) {
    Mp *= 1 - f;
    const transfer = EQ * (Mt / TISSUE_RATIO - Mp);
    Mp += transfer;
    Mt -= transfer;
  }
  return r2((Mp + Mt) / (1 + TISSUE_RATIO));
}

export interface Reconstitution { rbcMl: number; plasmaMl: number; totalMl: number; achievedHct: number }
/** Red cells plus plasma to a target haematocrit and total volume. */
export function reconstitute(totalMl: number, targetHct: number, unitHct: number): Reconstitution {
  const total = clamp(totalMl, 10, 2000);
  const target = clamp(targetHct, 0.3, 0.75);
  const uHct = clamp(unitHct, Math.max(target, 0.35), 0.9);
  const rbcMl = (total * target) / uHct;
  return { rbcMl: r1(rbcMl), plasmaMl: r1(total - rbcMl), totalMl: r1(total), achievedHct: r2((rbcMl * uHct) / total) };
}

/** Partial exchange to lower a haematocrit (polycythaemia), replaced with saline. */
export function partialExchangePoly(weightKg: number, bvPerKg: number, hctNow: number, hctTarget: number) {
  const bv = clamp(weightKg, 0.3, 120) * clamp(bvPerKg, 50, 110);
  const now = clamp(hctNow, 0.4, 0.95);
  const target = clamp(hctTarget, 0.3, now);
  return r1((bv * (now - target)) / now);
}
/** Partial exchange to raise a haematocrit (severe anaemia with a failing circulation). */
export function partialExchangeAnemia(weightKg: number, bvPerKg: number, hctNow: number, hctTarget: number, unitHct: number) {
  const bv = clamp(weightKg, 0.3, 120) * clamp(bvPerKg, 50, 110);
  const now = clamp(hctNow, 0.05, 0.6);
  const target = clamp(hctTarget, now + 0.01, 0.6);
  const unit = clamp(unitHct, target + 0.05, 0.9);
  return r1((bv * (target - now)) / (unit - now));
}

/* ───────────────────────── AAP 2022 bilirubin logic ─────────────────────────
   Only the openly readable rules. The hour-specific exchange curves are figures in the
   guideline and are not reproduced: the user reads the threshold off the published figure. */

export type BiliZone = 'below' | 'escalation' | 'exchange' | 'urgent';
export interface BiliVerdict { zone: BiliZone; escalationThreshold: number; gapToExchange: number; ratio: number; ratioThreshold: number; ratioAtExchange: boolean; actions: string[] }
export const BA_RATIO: { ge38: { none: number; risk: number }; w35to37: { none: number; risk: number } } = {
  ge38: { none: 8.0, risk: 7.2 },
  w35to37: { none: 7.2, risk: 6.8 },
};
export function biliVerdict(tsb: number, albumin: number, exchangeThreshold: number, gestationWeeks: number, riskFactors: number, encephalopathy: boolean): BiliVerdict {
  const t = clamp(exchangeThreshold, 5, 40);
  const b = clamp(tsb, 0, 45);
  const esc = r1(t - 2);
  const band = gestationWeeks >= 38 ? BA_RATIO.ge38 : BA_RATIO.w35to37;
  const ratioThreshold = riskFactors > 0 ? band.risk : band.none;
  const alb = clamp(albumin, 1, 6);
  const ratio = r1(b / alb);
  const zone: BiliZone = encephalopathy ? 'urgent' : b >= t ? 'exchange' : b >= esc ? 'escalation' : 'below';
  const actions: string[] = [];
  if (zone === 'urgent') actions.push('Urgent exchange transfusion for intermediate or advanced acute bilirubin encephalopathy, whatever the level.');
  if (zone === 'exchange') actions.push('At or above the exchange threshold: exchange transfusion.');
  if (zone === 'escalation' || zone === 'exchange' || zone === 'urgent') {
    actions.push('Escalation of care: intensive phototherapy, intravenous hydration, urgent laboratory work including type and screen and albumin, transfer to an intensive setting, blood bank alerted to prepare an exchange.');
    if (riskFactors > 0) actions.push('Isoimmune haemolytic disease: IVIG 0.5 to 1 g/kg over 2 hours is an option at or above this threshold, repeatable in 12 hours (grade C).');
  }
  if (zone === 'below') actions.push(`Below the escalation threshold of ${esc} mg/dL: phototherapy by the published curve and a repeat level.`);
  return { zone, escalationThreshold: esc, gapToExchange: r1(t - b), ratio, ratioThreshold, ratioAtExchange: ratio >= ratioThreshold, actions };
}

/* ───────────────────────── intrauterine transfusion ───────────────────────── */

/** Fetoplacental blood volume (mL) from the estimated fetal weight in grams. */
export const fetoplacentalVolume = (efwGrams: number) => r1(1.046 + clamp(efwGrams, 100, 4500) * 0.14);
export interface IutResult { fpvMl: number; volumeMl: number; postHct: number; daysToRepeat: number }
export function iutVolume(efwGrams: number, hctNow: number, hctTarget: number, donorHct: number, fallPerDay = 0.01): IutResult {
  const fpv = fetoplacentalVolume(efwGrams);
  const now = clamp(hctNow, 0.05, 0.6);
  const target = clamp(hctTarget, now, 0.6);
  const donor = clamp(donorHct, Math.max(target + 0.05, 0.5), 0.9);
  const volumeMl = (fpv * (target - now)) / donor;
  const drop = clamp(fallPerDay, 0.002, 0.03);
  return { fpvMl: fpv, volumeMl: r1(volumeMl), postHct: r2(target), daysToRepeat: Math.round((target - 0.25) / drop) };
}
/** Expected median middle cerebral artery peak systolic velocity (cm/s) for a gestational age in weeks. */
export const mcaMedian = (gaWeeks: number) => r1(Math.exp(2.31 + 0.04643 * clamp(gaWeeks, 15, 40)));
export const mcaMoM = (velocity: number, gaWeeks: number) => r2(clamp(velocity, 5, 200) / mcaMedian(gaWeeks));

/* ───────────────────────── TAXI thresholds ───────────────────────── */

export interface TaxiRule { id: string; group: string; hb: string; strength: string; agreement: string; body: string }
export const TAXI: TaxiRule[] = [
  { id: 'stable', group: 'Stable critically ill child', hb: 'Do not transfuse at 7 g/dL or above; transfuse below 5 g/dL', strength: 'Strong (1B for >=7, 1C for <5)', agreement: '97% and 100%', body: 'Between 5 and 7 g/dL the decision is left to clinical judgement. TRIPICU is the trial behind it: identical organ dysfunction at 7 against 9.5 g/dL with 44% fewer transfusions.' },
  { id: 'ards', group: 'Respiratory failure or acute respiratory distress', hb: 'Do not transfuse at 7 g/dL or above; transfuse below 5 g/dL', strength: 'Strong (1B, 1C)', agreement: '100%', body: 'Applies when there is no severe hypoxaemia, no chronic cyanosis and no haemolytic anaemia, and the child is haemodynamically stable. Severe hypoxaemia has no recommendation.' },
  { id: 'septic', group: 'Stable septic shock or severe sepsis', hb: 'Do not transfuse at 7 g/dL or above', strength: 'Weak (2C)', agreement: '96%', body: 'For unstable non-haemorrhagic shock no threshold is recommended: the group found the evidence insufficient.' },
  { id: 'brain', group: 'Acute brain injury (trauma, stroke)', hb: 'Transfusion could be considered at 7 to 10 g/dL', strength: 'Consensus statement', agreement: '90%', body: 'No paediatric trial supports a specific number here, which is why this is a consensus band rather than a recommendation.' },
  { id: 'cyanotic', group: 'Cyanotic or uncorrected congenital heart disease', hb: 'Maintain about 7 to 9 g/dL', strength: 'Weak (2C)', agreement: '81%', body: 'The band moves with cardiopulmonary reserve. This is the lowest agreement figure in the document.' },
  { id: 'sv1', group: 'Single ventricle, stage 1 palliation', hb: 'Avoid reflexive transfusion above 9 g/dL', strength: 'Weak (2C)', agreement: '96%', body: 'Shunt physiology does not make a higher haemoglobin automatically better; viscosity cuts the other way.' },
  { id: 'sv23', group: 'Single ventricle, stages 2 and 3', hb: 'Do not transfuse above 9 g/dL', strength: 'Weak (2C)', agreement: '96%', body: 'Passive pulmonary flow after a Glenn or Fontan is sensitive to viscosity.' },
  { id: 'onc', group: 'Oncology or stem cell transplant, stable', hb: 'Consider 7 to 8 g/dL', strength: 'Weak (2C)', agreement: '88%', body: 'Applies to the haemodynamically stable patient. Active bleeding is a separate question.' },
  { id: 'ecmo', group: 'Extracorporeal membrane oxygenation', hb: 'No numeric threshold', strength: 'Weak (2C) for the physiological approach', agreement: '97%', body: 'Transfuse on physiological evidence of inadequate oxygen delivery alongside the haemoglobin, not on a number.' },
];
export const taxiRule = (id: string) => TAXI.find((t) => t.id === id) ?? TAXI[0];

/* ───────────────────────── paediatric massive transfusion ───────────────────────── */

export interface MtpPlan { ebvMl: number; line40Ml: number; underThirty: boolean; rbcMl: number; plasmaMl: number; pltMl: number; txaBolusMg: number; txaInfusionMgPerH: number; cryoMl: number; unitsEquivalent: number }
export function mtpPlan(weightKg: number, band: AgeBand): MtpPlan {
  const w = clamp(weightKg, 0.5, 120);
  const ebv = bloodVolumeMl(w, band);
  const under = w < 30;
  return {
    ebvMl: r1(ebv),
    line40Ml: r1(w * 40),
    underThirty: under,
    rbcMl: r1(w * 30),
    plasmaMl: r1(w * 20),
    pltMl: r1(w * 20),
    cryoMl: r1(w * 10),
    txaBolusMg: Math.min(1000, Math.round(w * 15)),
    txaInfusionMgPerH: r1(w * 2),
    unitsEquivalent: r1((w * 40) / 280),
  };
}
/** Tranexamic acid, mg. Trauma and non-cardiac surgery: 15 mg/kg capped at 1 g, then 2 mg/kg/h. */
export function txaDose(weightKg: number, setting: 'trauma' | 'bypass') {
  const w = clamp(weightKg, 0.5, 120);
  return setting === 'trauma'
    ? { bolusMg: Math.min(1000, Math.round(w * 15)), infusionMgPerH: r1(w * 2), note: 'over 10 minutes, then until closure or until the bleeding risk falls' }
    : { bolusMg: Math.round(w * 10), infusionMgPerH: r1(w * 2), note: '10 mg/kg at induction, 10 mg/kg into the bypass prime, 10 mg/kg after protamine' };
}

/* ───────────────────────── donor exposures ───────────────────────── */

export interface AliquotPlan { transfusions: number; perTransfusionMl: number; dedicatedExposures: number; freshExposures: number; unitVolumeMl: number; aliquotsPerUnit: number; wastedMl: number }
export function aliquotPlan(weightKg: number, mlPerKg: number, transfusions: number, unitVolumeMl = 280): AliquotPlan {
  const per = clamp(weightKg, 0.3, 120) * clamp(mlPerKg, 5, 20);
  const n = clamp(Math.round(transfusions), 1, 12);
  const aliquotsPerUnit = Math.max(1, Math.floor(unitVolumeMl / Math.max(per, 1)));
  const dedicated = Math.ceil(n / aliquotsPerUnit);
  return {
    transfusions: n,
    perTransfusionMl: r1(per),
    dedicatedExposures: dedicated,
    freshExposures: n,
    unitVolumeMl,
    aliquotsPerUnit,
    wastedMl: r1(Math.max(0, dedicated * unitVolumeMl - n * per)),
  };
}

/* ───────────────────────── self tests ───────────────────────── */

export const TESTS: SelfTest[] = [
  // exchange arithmetic
  ['neo residual after a double volume exchange, 5 mL/kg aliquots, 85 mL/kg', exchangeResidual(5 * 3, 34, 85 * 3), 0.1273, 0.002],
  ['neo continuous residual after exchanging two blood volumes', exchangeResidualContinuous(2 * 255, 255), Math.exp(-2), 1e-9],
  ['neo continuous residual after one blood volume', exchangeResidualContinuous(255, 255), 0.3679, 0.001],
  ['neo plasma bilirubin at the end of a double volume exchange is about half', exchangeRun(255, 15, 34, 3, 12).slice(-1)[0].biliFraction, 0.5, 0.06],
  ['neo bilirubin rebound after a double volume exchange is about two thirds', reboundFraction(255, 15, 34), 0.667, 0.06],
  // reconstitution
  ['neo red cells needed for 480 mL at haematocrit 0.55 from a 0.70 unit', reconstitute(480, 0.55, 0.7).rbcMl, 377.1, 0.2],
  ['neo plasma needed for 480 mL at haematocrit 0.55 from a 0.70 unit', reconstitute(480, 0.55, 0.7).plasmaMl, 102.9, 0.2],
  // paediatric dose
  ['neo dose for 18 kg, 6.5 to 9.5 g/dL, factor 4', redCellDose(18, 6.5, 9.5, 4, 0.6, 70).volumeMl, 216, 0.5],
  ['neo dose for 1.4 kg, 7.2 to 10.5 g/dL, factor 4', redCellDose(1.4, 7.2, 10.5, 4, 0.6, 85).volumeMl, 18.5, 0.2],
  ['neo dose capped at 20 mL/kg for a 3 g/dL rise with factor 8', redCellDose(10, 6, 9, 8, 0.6, 70).volumeMl, 200, 0.5],
  ['neo mass-balance rise from 15 mL/kg of a 0.60 unit at 85 mL/kg', expectedRise(1, 15, 0.6, 85), 3.0, 0.05],
  // peak systolic velocity
  ['neo median MCA peak systolic velocity at 20 weeks', mcaMedian(20), 25.5, 0.3],
  ['neo median MCA peak systolic velocity at 28 weeks', mcaMedian(28), 37.0, 0.4],
  ['neo MoM for 64 cm/s at 26 weeks', mcaMoM(64, 26), 64 / mcaMedian(26), 0.01],
  // potassium
  ['neo supernatant potassium at day 14, not irradiated', supernatantK(14, null), 15.4, 0.05],
  ['neo supernatant potassium a day after irradiating on day 14', supernatantK(15, 14), 30.8, 0.05],
  ['neo potassium load, 3 kg, 25 mL/kg, haematocrit 0.60, 58 mmol/L', potassiumLoad(3, 25, 0.6, 58, 30, true).mmol, 1.74, 0.02],
  ['neo potassium load per kg in that transfusion', potassiumLoad(3, 25, 0.6, 58, 30, true).mmolPerKg, 0.58, 0.01],
  ['neo washed unit supernatant potassium', supernatantK(35, 1, true), 0.8, 1e-9],
  // partial exchange
  ['neo partial exchange volume, 2.1 kg, 90 mL/kg, 0.74 to 0.55', partialExchangePoly(2.1, 90, 0.74, 0.55), 48.5, 0.3],
  ['neo partial exchange for anaemia, 2 kg, 90 mL/kg, 0.15 to 0.35, unit 0.70', partialExchangeAnemia(2, 90, 0.15, 0.35, 0.7), 65.5, 0.6],
  // intrauterine transfusion
  ['neo fetoplacental volume at 900 g', fetoplacentalVolume(900), 127.0, 0.1],
  ['neo intrauterine volume, 900 g, 0.18 to 0.45, donor 0.75', iutVolume(900, 0.18, 0.45, 0.75).volumeMl, 45.7, 0.3],
  // thresholds
  ['neo 2024 guideline threshold, week 3, on respiratory support', cpg24Threshold(3, 'on'), 9, 1e-9],
  ['neo TOP lower threshold, week 2, off respiratory support', topThreshold('lower', 2, 'off'), 8.5, 1e-9],
  ['neo ETTNO restrictive trigger, day 10, not critical', ettnoThreshold('restrictive', 10, false), 24, 1e-9],
  // bilirubin logic
  ['neo escalation threshold is 2 mg/dL below exchange', biliVerdict(20.4, 2.8, 21.5, 36, 1, false).escalationThreshold, 19.5, 1e-9],
  ['neo bilirubin to albumin ratio at 20.4 over 2.8', biliVerdict(20.4, 2.8, 21.5, 36, 1, false).ratio, 7.3, 0.05],
  ['neo ratio threshold at 36 weeks with a risk factor', biliVerdict(20.4, 2.8, 21.5, 36, 1, false).ratioThreshold, 6.8, 1e-9],
  // massive transfusion and tranexamic acid
  ['neo 40 mL/kg line for a 12 kg child', mtpPlan(12, 'child').line40Ml, 480, 0.5],
  ['neo tranexamic acid bolus for 25 kg in trauma', txaDose(25, 'trauma').bolusMg, 375, 0.5],
  ['neo tranexamic acid bolus capped at 1 g', txaDose(80, 'trauma').bolusMg, 1000, 1e-9],
  // donor exposures
  ['neo donor exposures for four 15 mL/kg transfusions in a 0.8 kg infant', aliquotPlan(0.8, 15, 4).dedicatedExposures, 1, 1e-9],
];
