import type { SelfTest } from './types';

/* Acute transfusion reactions: recognition, work-up and the arithmetic behind the tools.
   Every constant is checked in transfusion-work/verified-rxa.md. Pure functions only. */

const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);
const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;

/* ───────────────────────── units and products ───────────────────────── */

export type Product = 'rbc' | 'plt' | 'plasma' | 'cryo';
export const PRODUCT_LABEL: Record<Product, string> = { rbc: 'Red cells', plt: 'Platelets', plasma: 'Plasma', cryo: 'Cryoprecipitate' };

/** Circular of Information, June 2024: a red cell unit holds 160-275 mL of red cells = 50-80 g of hemoglobin. */
export const UNIT_HB_G = 60;
export const UNIT_VOL_ML = 300;
export const UNIT_HCT = 0.7;

/* ───────────────────────── fever ───────────────────────── */

export const cToF = (c: number) => c * 1.8 + 32;
export const fToC = (f: number) => (f - 32) / 1.8;

export interface FeverCall { deltaC: number; tempF: number; threshold: boolean; rise: boolean; meets: boolean; bshGrade: 'none' | 'mild' | 'moderate'; text: string }

/**
 * NHSN archived FNHTR criterion: fever >= 38 °C / 100.4 °F oral AND a change of >= 1 °C / 1.8 °F
 * from the pre-transfusion value, OR chills/rigors alone.
 * BSH grading: mild = >38 °C with a rise of 1-2 °C and nothing else; moderate = >39 °C or a rise of >2 °C,
 * and/or chills, rigors, myalgia, nausea or vomiting.
 */
export function feverCall(tempPreC: number, tempC: number, rigors: boolean): FeverCall {
  const pre = clamp(tempPreC, 33, 42);
  const now = clamp(tempC, 33, 43);
  const deltaC = r1(now - pre);
  const threshold = now >= 38;
  const rise = deltaC >= 1;
  const meets = (threshold && rise) || rigors;
  const moderate = (now > 39 || deltaC > 2 || rigors) && (now > 38 || rigors);
  const bshGrade: FeverCall['bshGrade'] = moderate ? 'moderate' : threshold && rise ? 'mild' : 'none';
  const text = meets
    ? threshold && rise
      ? `${now.toFixed(1)} °C (${r1(cToF(now))} °F) with a rise of ${deltaC} °C: both halves of the criterion are met`
      : 'Chills or rigors alone satisfy the criterion even without a fever'
    : threshold
      ? `${now.toFixed(1)} °C but the rise from ${pre.toFixed(1)} °C is only ${deltaC} °C, and the criterion needs 1 °C`
      : `${now.toFixed(1)} °C is below the 38 °C threshold`;
  return { deltaC, tempF: r1(cToF(now)), threshold, rise, meets, bshGrade, text };
}

/* ───────────────────────── hypotension ───────────────────────── */

export type AgeBand = 'adult' | 'child' | 'infant';
/** NHSN splits on age 18 and on age 1 year or weight under 12 kg. */
export function ageBand(ageYears: number, weightKg: number): AgeBand {
  if (ageYears < 1 || weightKg < 12) return 'infant';
  return ageYears >= 18 ? 'adult' : 'child';
}

export interface HypoCall { band: AgeBand; drop: number; pctDrop: number; meets: boolean; rule: string; why: string }

/**
 * NHSN hypotensive transfusion reaction, within 1 h of cessation:
 * - adults >= 18 y: fall in systolic BP >= 30 mmHg AND systolic BP <= 80 mmHg
 * - children 1 y to < 18 y: > 25% fall in systolic BP from baseline
 * - infants < 1 y or any age under 12 kg: > 25% fall in the baseline value of whatever is recorded
 */
export function hypoCall(ageYears: number, weightKg: number, sbpBase: number, sbp: number): HypoCall {
  const base = clamp(sbpBase, 40, 250);
  const now = clamp(sbp, 20, 250);
  const band = ageBand(clamp(ageYears, 0, 100), clamp(weightKg, 1, 200));
  const drop = Math.round(base - now);
  const pctDrop = base > 0 ? r1(((base - now) / base) * 100) : 0;
  if (band === 'adult') {
    const meets = drop >= 30 && now <= 80;
    return {
      band, drop, pctDrop, meets,
      rule: 'Adult: fall of 30 mmHg or more AND systolic 80 mmHg or less',
      why: meets
        ? `Fell ${drop} mmHg to ${now} mmHg: both halves are met`
        : drop >= 30
          ? `Fell ${drop} mmHg, but ${now} mmHg is above the 80 mmHg ceiling`
          : `${now} mmHg${now <= 80 ? ' is low enough' : ''}, but the fall of ${drop} mmHg is under 30 mmHg`,
    };
  }
  const meets = pctDrop > 25;
  return {
    band, drop, pctDrop, meets,
    rule: band === 'child' ? 'Child 1 to under 18 y: fall of more than 25% from baseline' : 'Infant under 1 y or under 12 kg: fall of more than 25% in the recorded value',
    why: meets ? `${base} to ${now} mmHg is a fall of ${pctDrop}%, past the 25% mark` : `${base} to ${now} mmHg is a fall of ${pctDrop}%, not past 25%`,
  };
}

/** Anaphylaxis criteria (NIAID): low systolic BP for age. Adults below 90 mmHg; children under 10 y below 70 + 2 x age. */
export function lowSbpForAge(ageYears: number): number {
  const a = clamp(ageYears, 0, 100);
  if (a >= 11) return 90;
  if (a >= 1) return Math.round(70 + 2 * Math.floor(a));
  return 70;
}

/* ───────────────────────── epinephrine ───────────────────────── */

export interface EpiDose { mg: number; mL1000: number; cap: number; route: string; note: string }

/** US practice parameter: 0.01 mg/kg intramuscular, capped at 0.3 mg for children and teenagers, 0.5 mg for adults. */
export function epiUS(weightKg: number, ageYears: number): EpiDose {
  const w = clamp(weightKg, 1, 200);
  const cap = clamp(ageYears, 0, 100) >= 18 ? 0.5 : 0.3;
  const mg = r2(Math.min(cap, 0.01 * w));
  return { mg, mL1000: r2(mg), cap, route: 'intramuscular, anterolateral thigh', note: `0.01 mg/kg x ${w} kg = ${r2(0.01 * w)} mg, capped at ${cap} mg` };
}

/** UK/BSH fixed bands of 1:1000 adrenaline for transfusion anaphylaxis, repeated at 5-minute intervals. */
export function epiUK(ageYears: number): EpiDose {
  const a = clamp(ageYears, 0, 100);
  const mg = a > 12 ? 0.5 : a >= 6 ? 0.3 : 0.15;
  return { mg, mL1000: r2(mg), cap: 0.5, route: 'intramuscular, anterolateral middle third of the thigh', note: a > 12 ? 'adults and children over 12 y: 500 µg' : a >= 6 ? '6 to 12 y: 300 µg' : 'under 6 y: 150 µg' };
}

/* ───────────────────────── hemolysis arithmetic ───────────────────────── */

/** Order of magnitude only: plasma is about 40 mL/kg in an adult. */
export const PLASMA_ML_PER_KG = 40;
export const plasmaVolumeL = (weightKg: number) => r2((clamp(weightKg, 1, 200) * PLASMA_ML_PER_KG) / 1000);

export interface HemolysisMath {
  deliveredMl: number; rbcMl: number; hbInfusedG: number; lysedMl: number; hbFreeG: number;
  haptoPoolG: number; haptoLeftG: number; plasmaHbMgDl: number; saturated: boolean; serologyBlind: boolean;
}

/**
 * Volume delivered before the line was stopped, the red cell volume inside it, and what lysis of a
 * given share of those cells puts into the plasma, against the haptoglobin there to bind it.
 * The 1 g of hemoglobin per 1 g of haptoglobin ratio is an approximation (see notConfirmed).
 */
export function hemolysisMath(rateMlPerH: number, minutes: number, fractionLysed: number, weightKg: number, haptoMgDl: number): HemolysisMath {
  const rate = clamp(rateMlPerH, 10, 999);
  const mins = clamp(minutes, 0, 600);
  const frac = clamp(fractionLysed, 0, 1);
  const w = clamp(weightKg, 1, 200);
  const hapto = clamp(haptoMgDl, 0, 300);
  const deliveredMl = Math.min(UNIT_VOL_ML, (rate * mins) / 60);
  const rbcMl = deliveredMl * UNIT_HCT;
  const hbInfusedG = (deliveredMl / UNIT_VOL_ML) * UNIT_HB_G;
  const lysedMl = rbcMl * frac;
  const hbFreeG = hbInfusedG * frac;
  const plasmaL = (w * PLASMA_ML_PER_KG) / 1000;
  const haptoPoolG = (hapto / 1000) * plasmaL * 10; // mg/dL -> g/dL is /1000; x 10 dL per L x plasma L
  const haptoLeftG = Math.max(0, haptoPoolG - hbFreeG);
  const unbound = Math.max(0, hbFreeG - haptoPoolG);
  const plasmaHbMgDl = plasmaL > 0 ? r1((unbound / plasmaL) * 100) : 0;
  return {
    deliveredMl: Math.round(deliveredMl), rbcMl: Math.round(rbcMl), hbInfusedG: r1(hbInfusedG),
    lysedMl: Math.round(lysedMl), hbFreeG: r1(hbFreeG), haptoPoolG: r2(haptoPoolG), haptoLeftG: r2(haptoLeftG),
    plasmaHbMgDl, saturated: hbFreeG > haptoPoolG, serologyBlind: plasmaHbMgDl > 100,
  };
}

/** How much of the transfused incompatible red cell mass a given antibody has destroyed by a given minute. */
export function lysedFraction(titer: number, minutesSinceStart: number, isIgM: boolean): number {
  const t = clamp(titer, 1, 2048);
  const m = clamp(minutesSinceStart, 0, 600);
  const halfLifeMin = isIgM ? Math.max(4, 60 / Math.log2(t + 1)) : Math.max(30, 600 / Math.log2(t + 1));
  return r2(1 - Math.pow(0.5, m / halfLifeMin));
}

export type RiskBand = 'low' | 'moderate' | 'high' | 'critical';
export const BAND_LABEL: Record<RiskBand, string> = { low: 'low', moderate: 'moderate', high: 'high', critical: 'critical' };

/** Risk bands keyed to the volume of incompatible red cells destroyed. No mortality figure is claimed. */
export function hemolysisRisk(lysedMl: number): { dic: RiskBand; renal: RiskBand; potassium: RiskBand } {
  const v = clamp(lysedMl, 0, 400);
  const band = (a: number, b: number, c: number): RiskBand => (v >= c ? 'critical' : v >= b ? 'high' : v >= a ? 'moderate' : 'low');
  return { dic: band(20, 70, 150), renal: band(15, 50, 120), potassium: band(30, 90, 180) };
}

/* ───────────────────────── laboratory evolution ───────────────────────── */

export type LabKey = 'freeHb' | 'hapto' | 'ldh' | 'bili' | 'dat' | 'urine';
export const LAB_KEYS: LabKey[] = ['freeHb', 'hapto', 'ldh', 'bili', 'dat', 'urine'];
export const LAB_LABEL: Record<LabKey, string> = {
  freeHb: 'Plasma free hemoglobin', hapto: 'Haptoglobin', ldh: 'LDH', bili: 'Unconjugated bilirubin',
  dat: 'Direct antiglobulin test', urine: 'Urine hemoglobin',
};
export const LAB_HUE: Record<LabKey, number> = { freeHb: 0, hapto: 200, ldh: 280, bili: 45, dat: 150, urine: 20 };
/** Haptoglobin falls; everything else rises. */
export const LAB_FALLS: Record<LabKey, boolean> = { freeHb: false, hapto: true, ldh: false, bili: false, dat: false, urine: false };

/** Hemoglobin-haptoglobin complex clearance: terminal half-life 8.2-8.4 h (Lipiski 2013, guinea pig). */
export const HB_HP_HALF_LIFE_H = 8.2;

/**
 * Expected shape of each marker over 48 h after a single acute hemolytic event, as a share of its own
 * peak change (0 to 1). Shapes, not measured values: the sources give "within hours" and "over days".
 * For haptoglobin the value is the share of the normal level still present.
 */
export function labAt(key: LabKey, hour: number): number {
  const h = clamp(hour, 0, 48);
  switch (key) {
    case 'freeHb': return r2(Math.pow(0.5, h / HB_HP_HALF_LIFE_H));
    case 'hapto': return r2(Math.min(1, Math.pow(0.5, h / 0.7) * 0.9 + h / 140));
    case 'ldh': return r2(Math.min(1, (1 - Math.exp(-h / 4)) * Math.exp(-h / 90)));
    case 'bili': return r2(Math.min(1, (1 - Math.exp(-h / 3)) * Math.exp(-h / 24)));
    case 'dat': return r2(Math.pow(0.5, h / 10));
    default: return r2(Math.pow(0.5, h / 6));
  }
}

export interface LabRead { key: LabKey; level: number; word: string; why: string }

export function labPanel(hour: number): LabRead[] {
  const h = clamp(hour, 0, 48);
  const up = (v: number) => (v > 0.66 ? 'high' : v > 0.25 ? 'raised' : 'near normal');
  const dat = labAt('dat', h);
  return [
    { key: 'freeHb', level: labAt('freeHb', h), word: up(labAt('freeHb', h)), why: 'Released at the moment of lysis, then cleared bound to haptoglobin; the complex has a terminal half-life of about 8 h. Draw it early or the evidence is gone.' },
    { key: 'hapto', level: labAt('hapto', h), word: labAt('hapto', h) < 0.25 ? 'absent' : labAt('hapto', h) < 0.66 ? 'low' : 'near normal', why: 'Consumed within the first hour and slow to return, so a low haptoglobin outlives the free hemoglobin. Congenital anhaptoglobinemia and liver disease also lower it.' },
    { key: 'ldh', level: labAt('ldh', h), word: up(labAt('ldh', h)), why: 'Rises within hours of the event and settles over days. Sensitive, not specific: ischemia, hematoma and tumour lysis raise it too.' },
    { key: 'bili', level: labAt('bili', h), word: up(labAt('bili', h)), why: 'Unconjugated bilirubin follows heme catabolism, rises within hours, and is often the first abnormal result the ward notices.' },
    { key: 'dat', level: dat, word: dat > 0.5 ? 'positive, mixed field' : dat > 0.2 ? 'weakly positive' : 'negative', why: 'Positive while antibody-coated donor cells circulate, and mixed field because only the donor population is coated. Once those cells are destroyed there is nothing left to coat, so a late DAT can read negative in a real reaction; the eluate still carries the alloantibody.' },
    { key: 'urine', level: labAt('urine', h), word: up(labAt('urine', h)), why: 'Hemoglobinuria needs free hemoglobin above what the tubules can reabsorb, so it tracks the plasma level and fades with it. Iron held in shed tubular cells appears later as hemosiderin.' },
  ];
}

/* ───────────────────────── rates ───────────────────────── */

export const ratePer100k = (count: number, units: number) => (units > 0 ? r1((count / units) * 100000) : 0);
export const oneIn = (per100k: number) => (per100k > 0 ? Math.round(100000 / per100k) : 0);

/** NHSN 2010-2012, 2,144,723 components from 77 facilities: reactions per 100,000 units. */
export const NHSN_RATES: { id: string; name: string; all: number; rbc: number | null; plt: number | null; plasma: number | null; hue: number }[] = [
  { id: 'allergic', name: 'Allergic', all: 112.2, rbc: 53.6, plt: 302.0, plasma: 105.7, hue: 50 },
  { id: 'fnhtr', name: 'Febrile non-hemolytic', all: 86.4, rbc: 106.3, plt: 102.7, plasma: 14.5, hue: 40 },
  { id: 'dstr', name: 'Delayed serologic', all: 15.0, rbc: null, plt: null, plasma: null, hue: 200 },
  { id: 'taco', name: 'TACO', all: 9.1, rbc: null, plt: null, plasma: null, hue: 220 },
  { id: 'hypotensive', name: 'Hypotensive', all: 6.3, rbc: null, plt: null, plasma: null, hue: 280 },
  { id: 'dhtr', name: 'Delayed hemolytic', all: 4.2, rbc: null, plt: null, plasma: null, hue: 350 },
  { id: 'tad', name: 'Transfusion-associated dyspnea', all: 3.4, rbc: null, plt: null, plasma: null, hue: 190 },
  { id: 'trali', name: 'TRALI', all: 1.2, rbc: null, plt: null, plasma: null, hue: 170 },
  { id: 'ahtr', name: 'Acute hemolytic', all: 1.1, rbc: null, plt: null, plasma: null, hue: 0 },
  { id: 'tti', name: 'Transfusion-transmitted infection', all: 0.6, rbc: 0.3, plt: 1.8, plasma: 0, hue: 120 },
];

/** Per 100,000 units by component, all reactions together (NHSN 2010-2012). */
export const NHSN_BY_PRODUCT: Record<Product, number> = { rbc: 205.5, plt: 421.7, plasma: 127.7, cryo: 5.6 };
export const NHSN_OVERALL = 239.5;

/** Vossoughi 2018: 9 children's and 35 adult hospitals, 2009-2015. */
export const PEDS_RATES = { childAll: 538, adultAll: 252, childAllergic: 323, childFebrile: 171, childAhtrRbc: 9.03, adultAhtrRbc: 0.9, childTacoRbc: 4.52, adultTacoRbc: 15.8 };

/** FDA fatality report: fiscal year 2022 (30 confirmed) and FY2018-FY2022 (176 confirmed). */
export const FDA_FATAL: { id: string; name: string; fy22: number; fy5: number; hue: number }[] = [
  { id: 'taco', name: 'TACO', fy22: 13, fy5: 60, hue: 220 },
  { id: 'trali', name: 'TRALI, possible TRALI included', fy22: 3, fy5: 32, hue: 170 },
  { id: 'nonabo', name: 'Non-ABO hemolysis', fy22: 6, fy5: 25, hue: 350 },
  { id: 'anaph', name: 'Anaphylaxis', fy22: 4, fy5: 18, hue: 50 },
  { id: 'contam', name: 'Microbial contamination', fy22: 1, fy5: 18, hue: 120 },
  { id: 'abo', name: 'ABO hemolysis', fy22: 0, fy5: 13, hue: 0 },
  { id: 'nd', name: 'Type not determined', fy22: 2, fy5: 8, hue: 260 },
  { id: 'other', name: 'Other', fy22: 1, fy5: 2, hue: 100 },
];

/* ───────────────────────── the reaction engine ───────────────────────── */

export type Skin = 'none' | 'local' | 'general' | 'angioedema';
export type Airway = 'none' | 'wheeze' | 'stridor';
export type Breath = 'none' | 'dyspnea' | 'hypoxia';
export type Urine = 'clear' | 'dark' | 'red';
export type Tri = 'nd' | 'no' | 'yes';

export interface RxInput {
  ageYears: number; weightKg: number; minutes: number; product: Product; volumeMl: number;
  tempPreC: number; tempC: number; rigors: boolean;
  sbpBase: number; sbp: number;
  skin: Skin; airway: Airway; gi: boolean; pain: boolean; urine: Urine; breath: Breath; overload: boolean;
  dat: Tri; plasmaPink: Tri; clerical: 'nd' | 'ok' | 'mismatch'; cultures: Tri; aceInhibitor: boolean;
}

export const DEFAULT_RX: RxInput = {
  ageYears: 62, weightKg: 78, minutes: 20, product: 'rbc', volumeMl: 60,
  tempPreC: 36.8, tempC: 39.2, rigors: true, sbpBase: 128, sbp: 78,
  skin: 'none', airway: 'none', gi: false, pain: true, urine: 'red', breath: 'none', overload: false,
  dat: 'nd', plasmaPink: 'nd', clerical: 'nd', cultures: 'nd', aceInhibitor: false,
};

export type Status = 'definition met' | 'probable' | 'possible' | 'unlikely' | 'excluded';
export interface RxCall {
  id: string; name: string; status: Status; score: number; window: string; inWindow: boolean;
  met: string[]; broken: string[]; missing: string[]; hue: number; owner?: string;
}

const STATUS_RANK: Record<Status, number> = { 'definition met': 4, probable: 3, possible: 2, unlikely: 1, excluded: 0 };
export const STATUS_TONE: Record<Status, 'ok' | 'warn' | 'stop' | 'info'> = {
  'definition met': 'stop', probable: 'warn', possible: 'warn', unlikely: 'info', excluded: 'ok',
};

/**
 * Ranks the NHSN categories against one set of bedside findings. Each category reports which of its own
 * criteria the findings meet, which they break, and what is still missing before it can be closed.
 */
export function rankReactions(input: RxInput): { calls: RxCall[]; actions: string[]; alert: string | null; fever: FeverCall; hypo: HypoCall } {
  const i: RxInput = {
    ...input,
    ageYears: clamp(input.ageYears, 0, 100), weightKg: clamp(input.weightKg, 1, 200),
    minutes: clamp(input.minutes, 0, 1440), volumeMl: clamp(input.volumeMl, 1, 500),
    tempPreC: clamp(input.tempPreC, 33, 42), tempC: clamp(input.tempC, 33, 43),
    sbpBase: clamp(input.sbpBase, 40, 250), sbp: clamp(input.sbp, 20, 250),
  };
  const fever = feverCall(i.tempPreC, i.tempC, i.rigors);
  const hypo = hypoCall(i.ageYears, i.weightKg, i.sbpBase, i.sbp);
  const lowForAge = lowSbpForAge(i.ageYears);
  const within = (h: number) => i.minutes <= h * 60;
  const calls: RxCall[] = [];

  /* 1. acute hemolytic */
  {
    const signs: string[] = [];
    if (fever.threshold || fever.deltaC >= 1) signs.push('fever');
    if (i.rigors) signs.push('chills or rigors');
    if (hypo.drop >= 30 || i.sbp < 90) signs.push('hypotension');
    if (i.pain) signs.push('back, flank or IV-site pain');
    if (i.urine === 'red') signs.push('hematuria with visible hemolysis');
    const labs: string[] = [];
    if (i.plasmaPink === 'yes') labs.push('plasma discoloration consistent with hemolysis');
    if (i.urine === 'red') labs.push('hemoglobinuria');
    if (i.dat === 'yes') labs.push('positive direct antiglobulin test');
    const met = [...(within(24) ? [`Onset ${i.minutes} min after the start, inside the 24 h window`] : []), ...signs.map((s) => `Sign: ${s}`), ...labs.map((l) => `Laboratory: ${l}`)];
    const broken: string[] = [];
    if (!within(24)) broken.push('Onset is beyond 24 h of cessation');
    if (i.dat === 'no' && i.plasmaPink === 'no') broken.push('Negative antiglobulin test with no plasma discoloration: immune hemolysis of this unit is hard to sustain');
    const missing: string[] = [];
    if (i.clerical === 'nd') missing.push('clerical check of the wristband against the component label');
    if (i.plasmaPink === 'nd') missing.push('visual inspection of a post-transfusion plasma sample');
    if (i.dat === 'nd') missing.push('direct antiglobulin test on the post-transfusion sample');
    if (labs.length < 2) missing.push('a second laboratory finding: haptoglobin, LDH, bilirubin, fibrinogen or the film');
    const two = labs.length >= 2;
    const status: Status = !within(24) ? 'excluded'
      : i.dat === 'yes' && i.clerical === 'mismatch' ? 'definition met'
        : signs.length && two ? 'definition met'
          : signs.length && labs.length === 1 ? 'probable'
            : signs.length ? 'possible' : 'unlikely';
    calls.push({
      id: 'ahtr', name: 'Acute hemolytic transfusion reaction', status, hue: 0, window: 'during, or within 24 h of cessation', inWindow: within(24),
      score: STATUS_RANK[status] * 10 + signs.length * 2 + labs.length * 3 + (i.clerical === 'mismatch' ? 12 : 0) + (i.product === 'rbc' ? 2 : 0), met, broken, missing,
    });
  }

  /* 2. septic reaction */
  {
    const met: string[] = [];
    if (fever.deltaC >= 2 || i.tempC > 39) met.push(`Rise of ${fever.deltaC} °C to ${i.tempC.toFixed(1)} °C: the usual picture of a contaminated unit`);
    if (i.rigors) met.push('Rigors');
    if (hypo.drop >= 30 || i.sbp < 90) met.push('Hypotension');
    if (i.gi) met.push('Nausea or vomiting');
    if (i.product === 'plt') met.push('Platelets: stored at 20 to 24 °C and the component most often contaminated');
    if (i.cultures === 'yes') met.push('A pathogen has been found in the recipient: the definitive case definition is met');
    const broken: string[] = [];
    if (!fever.meets && hypo.drop < 30) broken.push('Neither fever, rigors nor hypotension');
    if (i.cultures === 'no') broken.push('No pathogen found in the recipient, so the case definition fails');
    const missing: string[] = [];
    if (i.cultures === 'nd') missing.push('paired blood cultures from the patient, with culture and Gram stain of the residual component');
    missing.push('quarantine of co-components from the same donation');
    const hard = (fever.deltaC >= 2 || i.tempC > 39) && (i.rigors || hypo.drop >= 30 || i.gi);
    const status: Status = i.cultures === 'yes' ? 'definition met' : i.cultures === 'no' ? 'unlikely' : hard ? 'probable' : fever.meets ? 'possible' : 'unlikely';
    calls.push({
      id: 'tti', name: 'Septic reaction (transfusion-transmitted infection)', status, hue: 120, window: 'an interval that fits the pathogen; bacterial sepsis usually within minutes to hours', inWindow: true,
      score: STATUS_RANK[status] * 10 + (i.product === 'plt' ? 6 : 0) + (fever.deltaC >= 2 ? 6 : 0) + (i.rigors ? 3 : 0) + (hypo.drop >= 30 ? 4 : 0), met, broken, missing,
    });
  }

  /* 3. febrile non-hemolytic */
  {
    const met: string[] = [];
    if (fever.threshold && fever.rise) met.push(`${i.tempC.toFixed(1)} °C with a rise of ${fever.deltaC} °C from ${i.tempPreC.toFixed(1)} °C`);
    else if (i.rigors) met.push('Chills or rigors satisfy the criterion on their own');
    if (within(4)) met.push(`Onset ${i.minutes} min after the start, inside the 4 h window`);
    const broken: string[] = [];
    if (!fever.meets) broken.push(fever.text);
    if (!within(4)) broken.push('Onset is beyond 4 h of cessation');
    if (hypo.meets) broken.push('Hypotension that meets the NHSN criterion points elsewhere');
    if (i.urine === 'red' || i.plasmaPink === 'yes') broken.push('Visible hemolysis: this is not a non-hemolytic reaction');
    const missing: string[] = [];
    if (i.dat === 'nd') missing.push('a negative direct antiglobulin test');
    if (i.cultures === 'nd' && (fever.deltaC >= 2 || i.tempC > 39)) missing.push('negative cultures: a rise of 2 °C or more is handled as possible sepsis first');
    const status: Status = !within(4) || !fever.meets ? 'excluded'
      : i.urine === 'red' || i.plasmaPink === 'yes' ? 'excluded'
        : i.dat === 'no' && i.cultures === 'no' ? 'definition met'
          : fever.deltaC >= 2 || i.tempC > 39 || hypo.meets ? 'possible' : 'probable';
    calls.push({
      id: 'fnhtr', name: 'Febrile non-hemolytic reaction', status, hue: 40, window: 'during, or within 4 h of cessation', inWindow: within(4),
      score: STATUS_RANK[status] * 10 + (fever.meets ? 5 : 0) + (i.product === 'plt' || i.product === 'rbc' ? 2 : 0), met, broken, missing,
    });
  }

  /* 4. allergic and anaphylactic */
  {
    const features: string[] = [];
    const minor: string[] = [];
    if (i.skin === 'local') minor.push('localized urticaria');
    if (i.skin === 'general') { features.push('generalized urticaria'); minor.push('generalized urticaria'); }
    if (i.skin === 'angioedema') { features.push('edema of lips, tongue or uvula'); minor.push('angioedema'); }
    if (i.airway === 'wheeze') features.push('wheeze or bronchospasm');
    if (i.airway === 'stridor') features.push('stridor or laryngeal edema');
    if (i.gi) { features.push('nausea, vomiting or abdominal pain'); minor.push('gastrointestinal symptoms'); }
    if (i.sbp < lowForAge) features.push(`systolic ${i.sbp} mmHg, below the ${lowForAge} mmHg mark for this age`);
    if (i.breath !== 'none') features.push('respiratory distress');
    const met = features.map((f) => `Feature: ${f}`);
    if (within(4)) met.push(`Onset ${i.minutes} min after the start, inside the 4 h window`);
    const broken: string[] = [];
    if (!within(4)) broken.push('Onset is beyond 4 h of cessation');
    if (i.skin === 'none' && i.airway === 'none' && !i.gi) broken.push('No mucocutaneous, airway or gut involvement');
    const anaphylaxis = (i.skin !== 'none' || i.gi) && (i.airway !== 'none' || i.sbp < lowForAge);
    const missing: string[] = [];
    if (features.length >= 2 || i.airway === 'stridor') missing.push('serial mast cell tryptase: immediate, 3 h and 24 h');
    if (anaphylaxis) missing.push('IgA level with anti-IgA, after one anaphylactic reaction or two or more severe allergic reactions');
    const status: Status = !within(4) ? 'excluded'
      : anaphylaxis || features.length >= 2 ? 'definition met'
        : minor.length >= 1 ? 'probable' : 'unlikely';
    calls.push({
      id: 'allergic', name: anaphylaxis ? 'Anaphylactic transfusion reaction' : 'Allergic transfusion reaction', status, hue: 50,
      window: 'during, or within 4 h of cessation', inWindow: within(4),
      score: STATUS_RANK[status] * 10 + features.length * 3 + (i.product === 'plt' || i.product === 'plasma' ? 4 : 0), met, broken, missing,
    });
  }

  /* 5. hypotensive */
  {
    const met: string[] = [hypo.why];
    if (within(1)) met.push(`Onset ${i.minutes} min after the start, inside the 1 h window`);
    if (i.aceInhibitor) met.push('On an ACE inhibitor, so bradykinin is not broken down at the usual rate');
    const competing: string[] = [];
    if (fever.meets) competing.push('fever or rigors');
    if (i.skin !== 'none' || i.airway !== 'none') competing.push('allergic features');
    if (i.urine === 'red' || i.plasmaPink === 'yes') competing.push('visible hemolysis');
    const broken: string[] = [];
    if (!hypo.meets) broken.push(hypo.why);
    if (!within(1)) broken.push('Onset is beyond 1 h of cessation');
    competing.forEach((c) => broken.push(`${c}: every other reaction that presents with hypotension has to be excluded first`));
    const missing: string[] = [];
    if (hypo.meets && !competing.length) missing.push('exclusion of hemolysis, sepsis and allergy before the category can be used');
    const status: Status = !hypo.meets || !within(1) ? 'excluded' : competing.length ? 'unlikely' : 'definition met';
    calls.push({
      id: 'hypotensive', name: 'Hypotensive transfusion reaction', status, hue: 280, window: 'during, or within 1 h of cessation', inWindow: within(1),
      score: STATUS_RANK[status] * 10 + (i.aceInhibitor ? 5 : 0), met, broken, missing,
    });
  }

  /* 6. the respiratory three: window and headline criterion only */
  {
    const resp = i.breath !== 'none';
    const tacoStatus: Status = !resp ? 'unlikely' : i.overload ? 'probable' : 'possible';
    calls.push({
      id: 'taco', name: 'TACO', status: tacoStatus, hue: 220, window: 'during, or within 12 h of cessation', inWindow: within(12), owner: 'criteria taught in the TACO and TRALI topic',
      score: STATUS_RANK[tacoStatus] * 10 + (i.overload ? 8 : 0),
      met: [resp ? 'Acute respiratory distress' : 'No respiratory distress', ...(i.overload ? ['Raised blood pressure, crackles or a raised jugular venous pressure'] : [])],
      broken: i.overload ? [] : ['No sign of fluid overload'], missing: resp ? ['chest imaging, natriuretic peptide and the fluid balance'] : [],
    });
    const traliStatus: Status = resp && !i.overload && i.breath === 'hypoxia' ? 'possible' : 'unlikely';
    calls.push({
      id: 'trali', name: 'TRALI', status: traliStatus, hue: 170, window: 'within 6 h of cessation', inWindow: within(6), owner: 'criteria taught in the TACO and TRALI topic',
      score: STATUS_RANK[traliStatus] * 10, met: i.breath === 'hypoxia' ? ['Hypoxemia with respiratory distress'] : [],
      broken: i.overload ? ['Signs of circulatory overload argue for TACO'] : !within(6) ? ['Onset beyond 6 h'] : [], missing: resp ? ['chest imaging showing bilateral infiltrates, and exclusion of overload'] : [],
    });
    const tadStatus: Status = resp && !i.overload && i.skin === 'none' && i.breath === 'dyspnea' ? 'possible' : 'unlikely';
    calls.push({
      id: 'tad', name: 'Transfusion-associated dyspnea', status: tadStatus, hue: 190, window: 'within 24 h of cessation', inWindow: within(24), owner: 'criteria taught in the TACO and TRALI topic',
      score: STATUS_RANK[tadStatus] * 10, met: tadStatus === 'possible' ? ['Respiratory distress that fits neither allergy, TACO nor TRALI'] : [],
      broken: [], missing: ['the other three definitions have to be shown not to apply'],
    });
  }

  calls.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));

  /* what to do now */
  const actions: string[] = [];
  const severe = hypo.drop >= 30 || i.sbp < lowForAge || i.airway === 'stridor' || i.urine === 'red' || fever.deltaC >= 2;
  if (severe) actions.push('Stop the transfusion. Keep the line open with saline through a new giving set, not through the set that carried the component.');
  else if (i.skin === 'local' && !fever.meets && !hypo.meets && i.airway === 'none') actions.push('Stop temporarily and keep venous access. A mild reaction with pruritus or rash alone may be continued slowly, with an antihistamine and direct observation.');
  else actions.push('Stop the transfusion temporarily and keep venous access with saline while you assess.');
  actions.push('Check the identity on the wristband against the component label and the compatibility tag, at the bedside, before anything else.');
  const top = calls[0];
  if (top.id === 'ahtr' || i.urine === 'red' || i.clerical === 'mismatch') {
    actions.push('Send post-transfusion EDTA and clotted samples with the bag and giving set for the clerical check, visual inspection and a direct antiglobulin test.');
    actions.push('Fluids to hold up the circulation and renal perfusion, with potassium, a coagulation screen and fibrinogen followed.');
    actions.push('Ask whether a second patient has the other unit of a mislabeled pair, and check every component issued against that sample.');
  }
  if (top.id === 'tti' || fever.deltaC >= 2) {
    actions.push('Paired blood cultures from the patient, the unit and its line returned for culture and Gram stain, and broad-spectrum intravenous antibiotics as for neutropenic sepsis.');
    actions.push('Tell the blood supplier at once so co-components from the same donation are quarantined.');
  }
  if (i.airway !== 'none' || (i.skin !== 'none' && i.sbp < lowForAge)) {
    const e = epiUS(i.weightKg, i.ageYears);
    actions.push(`Intramuscular epinephrine ${e.mg} mg (${e.mL1000} mL of 1:1000) into the anterolateral thigh, repeated as needed. It is the first-line drug; the antihistamine is not.`);
    actions.push('Serial mast cell tryptase: immediate, 3 h and 24 h.');
  }
  if (i.breath !== 'none') actions.push('Oxygen, a chest film and a natriuretic peptide, to separate circulatory overload from lung injury.');
  actions.push('Report to the transfusion service with the NHSN category, the severity grade and the imputability.');

  const alert = i.clerical === 'mismatch'
    ? 'Clerical mismatch: treat as ABO-incompatible until the laboratory says otherwise, and look for a second patient at risk.'
    : i.urine === 'red' && i.product === 'rbc'
      ? 'Red urine during a red cell transfusion is hemolysis until proven otherwise.'
      : fever.deltaC >= 2 && i.product === 'plt'
        ? 'A rise of 2 °C or more with platelets: culture and treat as sepsis while the work-up runs.'
        : null;

  return { calls, actions, alert, fever, hypo };
}


/* ───────────────────────── fever: splitting the four causes ───────────────────────── */

export interface FeverRow { id: string; name: string; weight: number; pct: number; hue: number; why: string }
export interface FeverSplitIn {
  tempPreC: number; tempC: number; rigors: boolean; hypotension: boolean; vomiting: boolean;
  redUrine: boolean; backPain: boolean; product: Product; unitDays: number; preFever: boolean;
}

/**
 * A transparent point heuristic, not a validated score: it shows which findings push which way when a
 * patient spikes a temperature during a transfusion, and what the thresholds for culture are.
 */
export function feverSplit(o: FeverSplitIn): { rows: FeverRow[]; culture: boolean; antibiotics: boolean; note: string } {
  const f = feverCall(o.tempPreC, o.tempC, o.rigors);
  const big = f.deltaC >= 2 || o.tempC > 39;
  const days = clamp(o.unitDays, 0, 7);
  let ill = 25; let fn = 50; let sep = 5; let hem = 5;
  const whyIll: string[] = []; const whyFn: string[] = []; const whySep: string[] = []; const whyHem: string[] = [];
  if (o.preFever) { ill += 40; fn -= 15; whyIll.push('the patient was already febrile before the unit was hung'); whyFn.push('a pre-existing fever weakens a 1 °C rise as evidence'); }
  if (big) { sep += 25; fn -= 20; ill -= 5; whySep.push(`a rise of ${f.deltaC} °C to ${o.tempC.toFixed(1)} °C is the usual picture of a contaminated unit`); whyFn.push('a rise beyond 2 °C is above the mild febrile band'); }
  if (o.rigors) { sep += 15; fn += 10; ill -= 5; whySep.push('rigors'); whyFn.push('rigors satisfy the febrile criterion on their own'); }
  if (o.hypotension) { sep += 15; hem += 20; fn -= 20; whySep.push('hypotension'); whyHem.push('hypotension'); whyFn.push('hypotension points away from a non-hemolytic febrile reaction'); }
  if (o.vomiting) { sep += 10; whySep.push('vomiting with fever'); }
  if (o.redUrine) { hem += 30; fn -= 25; whyHem.push('red urine during a transfusion is hemolysis until proven otherwise'); }
  if (o.backPain) { hem += 12; whyHem.push('back, flank or infusion-site pain'); }
  if (o.product === 'plt') { sep += 10; fn += 8; whySep.push('platelets are stored at 20 to 24 °C and are the component most often contaminated'); }
  if (o.product === 'rbc') { hem += 8; fn += 6; whyHem.push('red cells are the component that carries incompatible antigen'); }
  if (days >= 5) { sep += 6; whySep.push(`the unit was on day ${days} of its shelf life`); }
  if (!f.meets) { fn -= 25; whyFn.push(f.text); }
  const rows: FeverRow[] = [
    { id: 'fn', name: 'Febrile non-hemolytic reaction', weight: Math.max(1, fn), pct: 0, hue: 40, why: whyFn.join('; ') || 'the default category once the others are excluded' },
    { id: 'sep', name: 'Septic reaction from a contaminated unit', weight: Math.max(1, sep), pct: 0, hue: 120, why: whySep.join('; ') || 'nothing yet points to a contaminated unit' },
    { id: 'hem', name: 'Acute hemolysis', weight: Math.max(1, hem), pct: 0, hue: 0, why: whyHem.join('; ') || 'no hemolysis signs recorded' },
    { id: 'ill', name: 'The illness the patient already has', weight: Math.max(1, ill), pct: 0, hue: 220, why: whyIll.join('; ') || 'no evidence of fever before the transfusion' },
  ];
  const tot = rows.reduce((a, b) => a + b.weight, 0);
  rows.forEach((r) => { r.pct = Math.round((r.weight / tot) * 100); });
  rows.sort((a, b) => b.weight - a.weight);
  const culture = big || o.rigors || o.hypotension || (o.vomiting && f.meets) || o.product === 'plt';
  const antibiotics = (big && (o.rigors || o.hypotension || o.vomiting)) || (o.hypotension && f.meets);
  const note = antibiotics
    ? 'Culture the patient and the component with a Gram stain, and start broad-spectrum intravenous antibiotics now: a neutropenic sepsis regimen is appropriate. Do not wait for the result.'
    : culture
      ? 'Culture the patient and the component with a Gram stain. Antibiotics are started if the picture is sustained or worsens.'
      : 'Transient mild symptoms that settle with symptomatic treatment alone usually need no further work-up. Record the observations and keep watching.';
  return { rows, culture, antibiotics, note };
}

/* ───────────────────────── septic culture board ───────────────────────── */

export type CultureState = 'pending' | 'neg' | 'pos';
export interface CultureVerdict { category: string; imputability: string; tone: 'ok' | 'warn' | 'stop' | 'info'; why: string; next: string }

/**
 * NHSN transfusion-transmitted infection: the case definition turns on the recipient, imputability on the
 * component. Definite needs the pathogen in the component (or in the donor, a co-component or a co-recipient),
 * no other exposure, and either proof the recipient was clear beforehand or related strains at p<0.05.
 */
export function cultureVerdict(patient: CultureState, bag: CultureState, sameOrganism: boolean, otherSource: boolean): CultureVerdict {
  if (patient === 'pending' || bag === 'pending') {
    return { category: 'Open', imputability: 'not determined', tone: 'info', why: 'The case definition needs laboratory evidence of a pathogen in the recipient, and imputability needs the component result. Neither is back.', next: 'Treat as septic while you wait: antibiotics now, co-components quarantined.' };
  }
  if (patient === 'pos' && bag === 'pos' && sameOrganism && !otherSource) {
    return { category: 'Transfusion-transmitted infection, definitive', imputability: 'definite', tone: 'stop', why: 'The pathogen is in the recipient, which is the definitive case definition, and in the transfused component, with no other exposure identified. Strain comparison, or evidence that the recipient was not infected before transfusion, closes it.', next: 'Report to the supplier and to hemovigilance; every component from that donation and the donor are followed up.' };
  }
  if (patient === 'pos' && bag === 'pos' && !sameOrganism) {
    return { category: 'Transfusion-transmitted infection, definitive case; the component grew something else', imputability: 'possible', tone: 'warn', why: 'The recipient has a pathogen, so the case definition is met, but a different organism in the bag will not support definite imputability. Skin flora in one bottle alone is often a sampling contaminant.', next: 'Repeat the cultures, check the draw sites and look for another source in the patient.' };
  }
  if (patient === 'pos' && bag === 'neg') {
    return { category: 'Transfusion-transmitted infection, definitive case definition', imputability: otherSource ? 'doubtful' : 'possible', tone: otherSource ? 'ok' : 'warn', why: otherSource ? 'A clear alternative source in the recipient together with a negative component culture takes imputability down.' : 'A pathogen in the recipient meets the case definition, but nothing links it to the component. A negative culture of a partly used bag does not exclude contamination.', next: 'Keep the bag, culture the giving set, and look at the line, the wound and the chest as the source.' };
  }
  if (patient === 'neg' && bag === 'pos') {
    return { category: 'Not a transfusion-transmitted infection by the case definition', imputability: 'not applicable', tone: 'warn', why: 'The case definition requires the pathogen in the recipient. A positive component with a well recipient is a product quality event, not a recipient reaction.', next: 'Report the contaminated unit, recall co-components, and consider a febrile non-hemolytic reaction as the cause of the fever.' };
  }
  return { category: 'Not a transfusion-transmitted infection', imputability: 'ruled out', tone: 'ok', why: 'Neither the recipient nor the component grew a pathogen, so neither the case definition nor imputability can be met.', next: 'Look again at febrile non-hemolytic reaction, at hemolysis, and at the underlying illness.' };
}

/* ───────────────────────── next-unit plan ───────────────────────── */

export type History = 'mildAllergic' | 'recurrentAllergic' | 'anaphylaxis' | 'igaAnaphylaxis' | 'febrile' | 'recurrentFebrile' | 'hypotensive';
export const HISTORY_LABEL: Record<History, string> = {
  mildAllergic: 'One mild urticarial reaction',
  recurrentAllergic: 'Repeated allergic reactions',
  anaphylaxis: 'Anaphylaxis, IgA status unknown',
  igaAnaphylaxis: 'Anaphylaxis with IgA deficiency and anti-IgA',
  febrile: 'One febrile non-hemolytic reaction',
  recurrentFebrile: 'Repeated febrile reactions',
  hypotensive: 'Unexplained hypotensive reaction',
};
export interface PlanStep { step: string; strength: string; why: string; src: string[] }

/** What to order for the next transfusion, with the strength of the evidence behind each step. */
export function nextUnitPlan(history: History, product: Product): PlanStep[] {
  const p = PRODUCT_LABEL[product].toLowerCase();
  const plans: Record<History, PlanStep[]> = {
    mildAllergic: [
      { step: 'No change to the component', strength: 'guideline', why: 'A single mild urticarial reaction needs no modification. Slow the rate, give an antihistamine, and watch.', src: ['ra-bsh', 'ra-cbs'] },
      { step: 'No routine antihistamine or steroid before the next unit', strength: 'no evidence of benefit', why: 'BSH finds no evidence to support routine prophylaxis with antihistamines or steroids for recurrent mild allergic reactions.', src: ['ra-bsh', 'ra-premed'] },
    ],
    recurrentAllergic: [
      { step: `Plasma-reduced ${p}, or platelets in additive solution`, strength: 'one small randomised trial', why: 'Plasma reduction of platelets cut all reactions from 23/192 (12%) to 7/132 (5.3%) and allergic reactions from 5/192 to 0/132, both p<0.05, in 21 patients. Platelets in additive solution carried 525 reactions per 100,000 against 760 for platelets in plasma.', src: ['ra-hirayama', 'ra-ajcp25'] },
      { step: `Washed ${p} if the reactions continue`, strength: 'observational', why: 'Washing or volume reduction went with fewer allergic reactions, odds ratio 0.459 (95% CI 0.225 to 0.936), yet 9 of 88 reactions still happened with a washed or volume-reduced product. BSH advises a trial of washed components once other steps fail.', src: ['ra-ajcp25', 'ra-bsh'] },
    ],
    anaphylaxis: [
      { step: 'Epinephrine at the bedside and a written plan before the next transfusion', strength: 'guideline', why: 'Epinephrine is the first-line treatment. Antihistamines and steroids are not, and waiting for them is the common error.', src: ['ra-anaph23', 'ra-bsh'] },
      { step: 'IgA with anti-IgA, and the tryptase set from the event', strength: 'guideline', why: 'Test IgA after one anaphylactic reaction with absent or very low IgA, or after two or more severe allergic reactions. Tryptase is drawn immediately, at 3 h and at 24 h.', src: ['ra-cbs-iga', 'ra-bsh'] },
      { step: `Washed ${p} for the next transfusion`, strength: 'guideline, low certainty', why: 'Washing takes out the plasma proteins that carry the antigen. It costs time and some of the component, so it is not the default after one mild reaction.', src: ['ra-bsh', 'ra-cbs-iga'] },
    ],
    igaAnaphylaxis: [
      { step: 'Components from IgA-deficient donors where a registry can supply them', strength: 'guideline', why: 'First choice for red cells, platelets and plasma once a patient with IgA deficiency and anti-IgA has reacted. Fibrinogen concentrate replaces cryoprecipitate.', src: ['ra-cbs-iga'] },
      { step: 'Double-washed red cells to below 0.05 mg/dL of IgA as the second choice', strength: 'guideline', why: 'If reactions recur after washing, frozen-thawed-deglycerolized red cells come next.', src: ['ra-cbs-iga'] },
      { step: 'Do not hold up a life-saving transfusion for either', strength: 'guideline', why: 'Only about 1 in 100 people with IgA deficiency and anti-IgA react to transfusion, and ten reports in all reached SHOT after 1996. Urgent transfusion goes ahead with epinephrine ready.', src: ['ra-bsh', 'ra-cbs-iga'] },
    ],
    febrile: [
      { step: 'No change: the component is already leukoreduced', strength: 'before-and-after study', why: 'Universal leukoreduction cut febrile reactions to red cells from 0.37% to 0.19% of units (p=0.0008) and left allergic reactions unchanged. There are no more white cells to remove.', src: ['ra-king04'] },
      { step: 'No premedication', strength: 'low to very low certainty', why: 'Three trials, 462 participants: acetaminophen with diphenhydramine gave a relative risk of 0.52 (95% CI 0.22 to 1.26) for febrile reactions and 1.46 (0.78 to 2.73) for allergic reactions. No benefit was shown.', src: ['ra-premed'] },
    ],
    recurrentFebrile: [
      { step: 'Trial of oral acetaminophen 1 h before the transfusion', strength: 'guideline, low certainty', why: 'BSH suggests a trial for recurrent febrile reactions, although the randomised evidence shows no overall benefit.', src: ['ra-bsh', 'ra-premed'] },
      { step: `Washed ${p} for a patient who keeps reacting`, strength: 'guideline', why: 'Kept for patients who still react after the acetaminophen trial.', src: ['ra-bsh'] },
    ],
    hypotensive: [
      { step: 'Stop the ACE inhibitor before the transfusion where that is clinically safe', strength: 'guideline', why: 'Bradykinin made in the component or the filter is not broken down while the enzyme is inhibited.', src: ['ra-bsh'] },
      { step: 'No bedside leukoreduction filter: use a pre-storage leukoreduced component', strength: 'guideline', why: 'Negatively charged filter surfaces generate bradykinin in the line.', src: ['ra-bsh'] },
      { step: `Trial of washed ${p}`, strength: 'guideline', why: 'BSH advises a trial of washed red cells or platelets for unexplained hypotensive reactions.', src: ['ra-bsh'] },
    ],
  };
  return plans[history];
}

/* ───────────────────────── self-tests ───────────────────────── */

const adultHypo = hypoCall(40, 80, 130, 95);
const adultHypoMet = hypoCall(40, 80, 130, 78);
const childHypo = hypoCall(6, 22, 100, 72);
const infantHypo = hypoCall(0.5, 6, 80, 62);
const hm = hemolysisMath(150, 24, 1, 70, 100);

export const TESTS: SelfTest[] = [
  // Adult: fell 35 mmHg but 95 mmHg sits above the 80 mmHg ceiling, so the criterion fails.
  ['rxa adult hypotension 130 to 95 fails', adultHypo.meets ? 1 : 0, 0, 0],
  ['rxa adult hypotension 130 to 78 meets', adultHypoMet.meets ? 1 : 0, 1, 0],
  // Child 6 y: (100-72)/100 = 28% > 25%
  ['rxa child percent fall 100 to 72', childHypo.pctDrop, 28, 1e-9],
  ['rxa child hypotension meets at 28 percent', childHypo.meets ? 1 : 0, 1, 0],
  // Infant 6 kg: (80-62)/80 = 22.5%, not past 25%
  ['rxa infant 80 to 62 is 22.5 percent and fails', infantHypo.meets ? 1 : 0, 0, 0],
  ['rxa fever 36.8 to 38.0 meets', feverCall(36.8, 38.0, false).meets ? 1 : 0, 1, 0],
  ['rxa fever 37.6 to 38.0 without rigors fails', feverCall(37.6, 38.0, false).meets ? 1 : 0, 0, 0],
  ['rxa fever rigors alone meet', feverCall(37.0, 37.2, true).meets ? 1 : 0, 1, 0],
  ['rxa 38 C is 100.4 F', cToF(38), 100.4, 1e-9],
  ['rxa a 1 C rise is 1.8 F', cToF(38) - cToF(37), 1.8, 1e-9],
  ['rxa 100.4 F back to 38 C', fToC(100.4), 38, 1e-9],
  // Epinephrine: 22 kg child 0.22 mg; 40 kg child capped at 0.3; 80 kg adult capped at 0.5
  ['rxa epinephrine 22 kg child', epiUS(22, 6).mg, 0.22, 1e-9],
  ['rxa epinephrine 40 kg child capped at 0.3', epiUS(40, 12).mg, 0.3, 1e-9],
  ['rxa epinephrine 80 kg adult capped at 0.5', epiUS(80, 40).mg, 0.5, 1e-9],
  ['rxa UK adrenaline under 6 years', epiUK(4).mg, 0.15, 1e-9],
  ['rxa UK adrenaline 6 to 12 years', epiUK(8).mg, 0.3, 1e-9],
  // Low systolic for age: 6 y -> 70 + 12 = 82
  ['rxa low systolic for a 6 year old', lowSbpForAge(6), 82, 0],
  ['rxa low systolic for an adult', lowSbpForAge(30), 90, 0],
  // 150 mL/h for 24 min = 60 mL delivered; 60/300 x 60 g = 12 g of hemoglobin; haptoglobin pool
  // = 100 mg/dL across 2.8 L of plasma = 2.8 g, leaving 9.2 g unbound = 9.2/2.8 = 3.29 g/L = 328.6 mg/dL
  ['rxa delivered volume at 150 mL/h for 24 min', hm.deliveredMl, 60, 0],
  ['rxa hemoglobin inside 60 mL of a unit', hm.hbInfusedG, 12, 0.05],
  ['rxa haptoglobin pool of a 70 kg adult at 100 mg/dL', hm.haptoPoolG, 2.8, 0.01],
  ['rxa plasma free hemoglobin after total lysis', hm.plasmaHbMgDl, 328.6, 0.2],
  ['rxa plasma volume of a 70 kg adult in L', plasmaVolumeL(70), 2.8, 1e-9],
  ['rxa red cell volume lysed, half of 60 mL at Hct 0.7', hemolysisMath(150, 24, 0.5, 70, 100).lysedMl, 21, 0],
  // Rates
  ['rxa rate per 100000 of 23 in 2144723', ratePer100k(23, 2144723), 1.1, 0.05],
  ['rxa one in, for an allergic rate of 112.2', oneIn(112.2), 891, 1],
  ['rxa one in, for an AHTR rate of 1.1', oneIn(1.1), 90909, 1],
  ['rxa pediatric over adult reaction rate', PEDS_RATES.childAll / PEDS_RATES.adultAll, 2.135, 0.01],
  ['rxa free hemoglobin halves in 8.2 h', labAt('freeHb', HB_HP_HALF_LIFE_H), 0.5, 0.01],
  // Fever split: a 2.8 C rise with rigors, vomiting and hypotension after platelets puts sepsis on top and triggers antibiotics
  ['rxa fever split names sepsis first after platelets', feverSplit({ tempPreC: 37, tempC: 39.8, rigors: true, hypotension: true, vomiting: true, redUrine: false, backPain: false, product: 'plt', unitDays: 6, preFever: false }).rows[0].id === 'sep' ? 1 : 0, 1, 0],
  ['rxa fever split starts antibiotics there', feverSplit({ tempPreC: 37, tempC: 39.8, rigors: true, hypotension: true, vomiting: true, redUrine: false, backPain: false, product: 'plt', unitDays: 6, preFever: false }).antibiotics ? 1 : 0, 1, 0],
  // A 0.3 C rise in a patient already febrile puts the underlying illness first and needs no culture
  ['rxa fever split names the underlying illness first', feverSplit({ tempPreC: 38.3, tempC: 38.6, rigors: false, hypotension: false, vomiting: false, redUrine: false, backPain: false, product: 'rbc', unitDays: 2, preFever: true }).rows[0].id === 'ill' ? 1 : 0, 1, 0],
  ['rxa fever split percentages sum to about 100', feverSplit({ tempPreC: 37, tempC: 39.0, rigors: true, hypotension: false, vomiting: false, redUrine: false, backPain: false, product: 'rbc', unitDays: 3, preFever: false }).rows.reduce((a, b) => a + b.pct, 0), 100, 2],
];
