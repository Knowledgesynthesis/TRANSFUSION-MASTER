/**
 * Delayed and pulmonary transfusion reactions: criteria engines and math.
 * Every constant is checked in transfusion-work/verified-rxd.md.
 * Pure functions only. Deterministic: the same input always gives the same output.
 */
import type { SelfTest } from './types';

const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);
const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;

/* ═══════════════════ 1. Lung injury and overload ═══════════════════ */

export type Imaging = 'bilateral' | 'unilateral' | 'clear';
export type Lah = 'none' | 'minor' | 'main';
export type ArdsRisk = 'none' | 'risk' | 'mildArds' | 'ards';
export type Diuresis = 'untested' | 'better' | 'none' | 'worse';
export type Peptide = 'none' | 'lowBnp' | 'lowNt' | 'high';

export interface LungInput {
  /** hours from the END of the transfusion to the onset of respiratory signs */
  onsetH: number;
  /** PaO2/FiO2 in mmHg; 0 means not measured */
  pf: number;
  /** SpO2 % on room air; 100 means not relevant */
  spo2: number;
  /** metres above sea level, for the P/F altitude correction */
  altitude: number;
  imaging: Imaging;
  /** left atrial hypertension: none, present but not the main contributor, or the main contributor */
  lah: Lah;
  ards: ArdsRisk;
  /** respiratory status stable in the 12 h before transfusion (needed for type II) */
  stableBefore: boolean;
  /** litres of positive fluid balance before the transfusion */
  fluidL: number;
  /** systolic change during the transfusion, mmHg (positive = rise) */
  bpChange: number;
  /** post / pre natriuretic peptide ratio; 0 = not measured */
  peptideRatio: number;
  /** what the absolute post-transfusion value shows */
  peptide: Peptide;
  diuresis: Diuresis;
  fever: boolean;
  /** cardiovascular change not explained by the underlying condition */
  cvChange: boolean;
}

export const LUNG_DEFAULT: LungInput = {
  onsetH: 3, pf: 180, spo2: 100, altitude: 0, imaging: 'bilateral', lah: 'none', ards: 'none',
  stableBefore: true, fluidL: 0, bpChange: 0, peptideRatio: 0, peptide: 'none', diuresis: 'untested',
  fever: true, cvChange: false,
};

/** P/F is corrected for altitude: P/F x barometric pressure / 760. */
export function pfCorrected(pf: number, altitude: number) {
  const alt = clamp(altitude, 0, 5000);
  const baro = 760 * Math.pow(1 - 2.25577e-5 * alt, 5.25588);
  return r1(clamp(pf, 0, 600) * (baro / 760));
}

/** Hypoxemia criterion of the 2019 definition: P/F 300 or less (altitude corrected) or SpO2 under 90% on room air. */
export function hypoxemiaMeets(pf: number, spo2: number, altitude: number): number {
  const byPf = pf > 0 && pfCorrected(pf, altitude) <= 300;
  const bySat = spo2 < 90;
  return byPf || bySat ? 1 : 0;
}

export interface Tick { met: boolean; label: string; detail: string }
export interface Lean { label: string; tilt: number; why: string }

export interface LungResult {
  tacoTicks: Tick[];
  tacoCount: number;
  tacoAnchor: boolean;
  tacoWindow: boolean;
  tacoMet: boolean;
  traliTicks: Tick[];
  traliType1: boolean;
  traliType2: boolean;
  both: boolean;
  tad: boolean;
  verdict: 'TACO' | 'TRALI type I' | 'TRALI type II' | 'TRALI/TACO' | 'Transfusion-associated dyspnea' | 'No pulmonary reaction defined';
  tone: 'ok' | 'warn' | 'stop' | 'info';
  /** -100 (everything points to overload) to +100 (everything points to lung injury) */
  tilt: number;
  leans: Lean[];
  why: string[];
  next: string[];
}

export function lungCase(i: LungInput): LungResult {
  const onset = clamp(i.onsetH, 0, 24);
  const hypox = hypoxemiaMeets(i.pf, i.spo2, i.altitude) === 1;
  const bilateral = i.imaging === 'bilateral';

  /* ---- TACO: 3 or more of 5 within 12 h, at least one of the first two ---- */
  const tacoTicks: Tick[] = [
    { met: hypox, label: 'Acute or worsening respiratory distress', detail: hypox ? 'Hypoxemia is documented.' : 'No documented hypoxemia.' },
    { met: bilateral, label: 'Acute or worsening pulmonary edema', detail: bilateral ? 'Bilateral edema seen.' : i.imaging === 'unilateral' ? 'One-sided change: think pneumonia or aspiration.' : 'Clear film.' },
    { met: i.peptideRatio >= 1.5 || i.peptide === 'high', label: 'Raised natriuretic peptide', detail: i.peptideRatio >= 1.5 ? `Post/pre ratio ${r2(i.peptideRatio)} is 1.5 or more.` : i.peptide === 'high' ? 'Absolute value raised.' : 'Not raised or not measured.' },
    { met: i.cvChange || Math.abs(i.bpChange) >= 20, label: 'Cardiovascular change not explained by the underlying condition', detail: Math.abs(i.bpChange) >= 20 ? `Systolic moved ${i.bpChange > 0 ? '+' : ''}${Math.round(i.bpChange)} mmHg.` : i.cvChange ? 'Tachycardia, raised venous pressure or a gallop.' : 'No recorded change.' },
    { met: i.fluidL > 0 || i.diuresis === 'better', label: 'Evidence of fluid overload', detail: i.fluidL > 0 ? `Positive balance ${r1(i.fluidL)} L.` : i.diuresis === 'better' ? 'Improved with diuresis.' : 'No evidence recorded.' },
  ];
  const tacoCount = tacoTicks.filter((t) => t.met).length;
  const tacoAnchor = tacoTicks[0].met || tacoTicks[1].met;
  const tacoWindow = onset <= 12;
  const ruledOutByPeptide = i.peptide === 'lowBnp' || i.peptide === 'lowNt';
  const tacoMet = tacoWindow && tacoAnchor && tacoCount >= 3 && !ruledOutByPeptide;

  /* ---- TRALI 2019: both types need the same five criteria ---- */
  const shared: Tick[] = [
    { met: onset <= 6, label: 'Onset during or within 6 h of the end of transfusion', detail: `Onset at ${r1(onset)} h.` },
    { met: hypox, label: 'Hypoxemia: P/F 300 or less, or SpO2 under 90% on room air', detail: i.pf > 0 ? `P/F ${r1(i.pf)}${i.altitude > 1000 ? `, corrected to ${pfCorrected(i.pf, i.altitude)} for ${Math.round(i.altitude)} m` : ''}.` : `SpO2 ${Math.round(clamp(i.spo2, 0, 100))}% on room air.` },
    { met: bilateral, label: 'Clear bilateral pulmonary edema on imaging', detail: 'Radiograph, CT or lung ultrasound, documented up to 24 h after onset.' },
    { met: i.lah !== 'main', label: 'No left atrial hypertension, or it is not the main contributor', detail: i.lah === 'none' ? 'No evidence of raised filling pressures.' : i.lah === 'minor' ? 'Present but judged not the main contributor.' : 'Raised filling pressures are the main contributor: that points to TACO.' },
    { met: true, label: 'No ARDS risk factor (type I), or one is present with stable breathing before (type II)', detail: i.ards === 'none' ? 'No ARDS risk factor.' : i.ards === 'risk' ? 'An ARDS risk factor is present.' : i.ards === 'mildArds' ? 'Mild existing ARDS.' : 'Moderate or severe ARDS already established.' },
  ];
  const core = shared[0].met && shared[1].met && shared[2].met && shared[3].met;
  const traliType1 = core && i.ards === 'none';
  const traliType2 = core && (i.ards === 'risk' || i.ards === 'mildArds') && i.stableBefore;
  const traliAny = traliType1 || traliType2;

  const both = traliAny && tacoMet;
  const tad = !traliAny && !tacoMet && onset <= 24 && (hypox || i.spo2 < 94);

  /* ---- the balance: what each finding is actually worth ---- */
  const leans: Lean[] = [];
  const add = (label: string, tilt: number, why: string) => { leans.push({ label, tilt, why }); };
  if (i.peptideRatio >= 1.5) add('Natriuretic peptide ratio 1.5 or more', -18, 'A post/pre ratio of 1.5 or more is a supporting TACO criterion, but the peptide also rises in critical illness and in severe lung injury, so it cannot stand alone.');
  if (ruledOutByPeptide) add('Low natriuretic peptide', 28, 'A low value (BNP under 300 pg/mL, NT-proBNP under 2000 pg/mL) is the one way the peptide earns its keep: it argues against TACO.');
  else if (i.peptide === 'high') add('Raised natriuretic peptide', -10, 'Median BNP was 1907 pg/mL in TACO, 693 in possible TRALI and 252 in TRALI, so the ranges overlap and a raised value separates them only weakly.');
  if (i.bpChange >= 20) add('Systolic pressure rose 20 mmHg or more', -12, 'A hypertensive response fits TACO, yet shock before transfusion was as common in TACO (39%) as in TRALI (44%), so blood pressure is a weak discriminator.');
  if (i.bpChange <= -20) add('Systolic pressure fell 20 mmHg or more', 8, 'Hypotension is common in TRALI, but 39% of TACO patients were already in shock before the transfusion.');
  if (i.fluidL >= 1) add(`Positive fluid balance ${r1(i.fluidL)} L`, -10, 'Fluid overload is a TACO criterion, and a positive balance is also an independent TRALI risk factor (OR 1.15 per litre), so it points both ways.');
  if (i.diuresis === 'better') add('Improved with diuresis', -20, 'Improvement after a diuretic supports overload, but it is retrospective, and a patient with lung injury who is also fluid loaded may improve too.');
  if (i.diuresis === 'worse') add('Worsened with diuresis', 18, 'Deterioration after a diuretic fits lung injury with a depleted intravascular volume, where a loop diuretic can increase harm.');
  if (i.fever) add('Fever', 0, 'Fever happens in both: part of the TACO population mounts a systemic inflammatory response, so temperature sorts nothing.');
  if (i.lah === 'main') add('Raised filling pressures are the main contributor', -40, 'This breaks a required TRALI criterion outright.');
  if (i.lah === 'minor') add('Filling pressures raised but not the main contributor', -6, 'The 2019 definition still allows TRALI here. This judgement call creates most TRALI/TACO cases.');
  if (i.ards === 'risk' || i.ards === 'mildArds') add('ARDS risk factor present', 12, 'An ARDS risk factor moves a case from type I to type II. Massive transfusion was removed from that list, so transfusion volume alone keeps type I.');
  if (onset > 6 && onset <= 24) add(`Onset at ${r1(onset)} h`, -8, 'Past 6 hours TRALI is off the table. Between 6 and 12 hours TACO is still open; beyond 12 this is transfusion-associated dyspnea.');
  if (i.imaging === 'bilateral' && !hypox) add('Bilateral edema without hypoxemia', -4, 'Both entities need respiratory compromise. Imaging alone decides nothing.');
  const tilt = clamp(leans.reduce((s, l) => s + l.tilt, 0), -100, 100);

  let verdict: LungResult['verdict'] = 'No pulmonary reaction defined';
  let tone: LungResult['tone'] = 'info';
  if (both) { verdict = 'TRALI/TACO'; tone = 'stop'; }
  else if (traliType1) { verdict = 'TRALI type I'; tone = 'stop'; }
  else if (traliType2) { verdict = 'TRALI type II'; tone = 'stop'; }
  else if (tacoMet) { verdict = 'TACO'; tone = 'warn'; }
  else if (tad) { verdict = 'Transfusion-associated dyspnea'; tone = 'warn'; }

  const why: string[] = [];
  if (both) why.push('The case satisfies the TACO criteria AND the TRALI criteria. The 2019 definition keeps a TRALI/TACO category for exactly this: insufficient data, a picture that fits both, or both happening at once.');
  if (traliType1) why.push('All five TRALI criteria are met and no ARDS risk factor is present, so this is type I.');
  if (traliType2) why.push('All five TRALI criteria are met with an ARDS risk factor or mild existing ARDS, and breathing was stable in the 12 h before transfusion, so this is type II.');
  if (core && (i.ards === 'risk' || i.ards === 'mildArds') && !i.stableBefore) why.push('Type II also needs a stable respiratory status in the 12 h before transfusion. Without it the deterioration cannot be pinned on the transfusion.');
  if (i.ards === 'ards') why.push('Moderate or severe ARDS was already established, so neither TRALI type applies: this is progression of the ARDS.');
  if (tacoMet) why.push(`${tacoCount} of the 5 TACO criteria are met within 12 h, including at least one of the two required respiratory criteria.`);
  if (tacoWindow && tacoAnchor && tacoCount >= 3 && ruledOutByPeptide) why.push('Three criteria are met, but the post-transfusion natriuretic peptide is low, which argues against circulatory overload. Look again before calling it TACO.');
  if (!tacoMet && tacoCount >= 3 && !tacoAnchor) why.push('Three criteria are met, but none of them is respiratory distress or pulmonary edema, and one of those two is required.');
  if (tad) why.push('Respiratory distress within 24 h that fits neither TACO nor TRALI nor an allergic reaction is transfusion-associated dyspnea. It is a holding label, not an explanation.');
  if (!both && !traliAny && !tacoMet && !tad) why.push('No defined pulmonary reaction is met. Pneumonia, aspiration, pulmonary embolism, anaphylaxis and the underlying disease all look like this.');

  const next: string[] = [];
  if (verdict === 'TACO') next.push('Stop the transfusion, keep the line open with saline, sit the patient up, give oxygen.', 'A loop diuretic belongs here, with a fluid balance chart.', 'Next time: one unit, weight-adjusted dose, slower rate, review between units.');
  if (verdict === 'TRALI type I' || verdict === 'TRALI type II') next.push('Stop the transfusion and support ventilation. That is the treatment.', 'Avoid a loop diuretic if the intravascular volume is depleted, where it can increase harm.', 'Report to the blood service: implicated donors are tested for HLA and HNA antibodies, though no antibody is needed to make the diagnosis.');
  if (verdict === 'TRALI/TACO') next.push('Treat both: support ventilation and manage volume. Do not let the label delay either.', 'Measure a natriuretic peptide and get an echocardiogram if none was done; a low peptide is the single most useful negative result.', 'Report it as TRALI/TACO rather than guessing, so the hemovigilance data stay honest.');
  if (verdict === 'Transfusion-associated dyspnea') next.push('Work up the alternatives: chest radiograph, natriuretic peptide, blood gas, and consider pneumonia, embolism and aspiration.', 'Reclassify if the picture completes itself. Many cases are an incomplete TACO.');

  return { tacoTicks, tacoCount, tacoAnchor, tacoWindow, tacoMet, traliTicks: shared, traliType1, traliType2, both, tad, verdict, tone, tilt, leans, why, next };
}

export const LUNG_PRESETS: { l: string; v: LungInput }[] = [
  { l: 'Classic type I', v: { ...LUNG_DEFAULT, onsetH: 2, pf: 150, imaging: 'bilateral', lah: 'none', ards: 'none', fluidL: 0, bpChange: -25, peptide: 'lowNt', diuresis: 'untested', fever: true, cvChange: false } },
  { l: 'Classic TACO', v: { ...LUNG_DEFAULT, onsetH: 4, pf: 240, imaging: 'bilateral', lah: 'main', ards: 'none', fluidL: 2.5, bpChange: 35, peptideRatio: 3.1, peptide: 'high', diuresis: 'better', fever: false, cvChange: true } },
  { l: 'Cannot separate', v: { ...LUNG_DEFAULT, onsetH: 3, pf: 190, imaging: 'bilateral', lah: 'minor', ards: 'none', fluidL: 1.8, bpChange: 10, peptideRatio: 1.8, peptide: 'high', diuresis: 'none', fever: true, cvChange: true } },
  { l: 'Type II in sepsis', v: { ...LUNG_DEFAULT, onsetH: 5, pf: 210, imaging: 'bilateral', lah: 'none', ards: 'risk', stableBefore: true, fluidL: 0.5, bpChange: -15, peptide: 'none', diuresis: 'untested', fever: true, cvChange: false } },
  { l: 'Late: dyspnea', v: { ...LUNG_DEFAULT, onsetH: 18, pf: 260, imaging: 'clear', lah: 'none', ards: 'none', fluidL: 0, bpChange: 5, peptide: 'none', diuresis: 'untested', fever: false, cvChange: false } },
];

/* ═══════════════════ 2. TACO risk and rate ═══════════════════ */

export interface TacoRiskInput {
  weight: number;
  units: number;
  unitVol: number;
  hoursPerUnit: number;
  flags: string[];
}

export const TACO_FLAGS: { id: string; label: string }[] = [
  { id: 'hf', label: 'Heart failure, severe aortic stenosis or moderate to severe left ventricular dysfunction' },
  { id: 'diur', label: 'On a regular diuretic' },
  { id: 'anaemia', label: 'Severe anaemia, so the transfusion itself will be large' },
  { id: 'oedemaLung', label: 'Known pulmonary oedema' },
  { id: 'resp', label: 'Undiagnosed respiratory symptoms' },
  { id: 'balance', label: 'Clinically significant positive fluid balance' },
  { id: 'fluids', label: 'Other intravenous fluids in the last 24 h' },
  { id: 'oedema', label: 'Peripheral oedema' },
  { id: 'alb', label: 'Hypoalbuminaemia' },
  { id: 'renal', label: 'Significant renal impairment' },
];

export interface TacoPlan {
  mlTotal: number; mlPerKg: number; mlPerKgPerH: number; hoursTotal: number;
  risk: number; band: 'low' | 'raised' | 'high';
  plan: string[]; rateNote: string;
}

export function tacoPlan(i: TacoRiskInput): TacoPlan {
  const w = clamp(i.weight, 1, 200);
  const units = clamp(i.units, 1, 6);
  const vol = clamp(i.unitVol, 20, 400);
  const hrs = clamp(i.hoursPerUnit, 0.5, 4);
  const mlTotal = units * vol;
  const mlPerKg = mlTotal / w;
  const mlPerKgPerH = vol / w / hrs;
  const risk = i.flags.length;
  const band: TacoPlan['band'] = risk === 0 ? 'low' : risk <= 2 ? 'raised' : 'high';
  const plan: string[] = [];
  if (risk > 0) {
    plan.push('Transfuse one unit, then review the symptoms of anaemia before ordering another.');
    plan.push('Use weight-adjusted dosing rather than a reflex two units.');
    plan.push('Keep a fluid balance chart and record observations including oxygen saturation.');
    plan.push('Consider a prophylactic diuretic.');
  } else {
    plan.push('No checklist item is positive: transfuse at the usual rate with standard observations.');
  }
  if (mlPerKg > 20) plan.push(`${r1(mlPerKg)} mL/kg in one episode is a large load at this weight. Split it across days if the anaemia is chronic and there is no bleeding.`);
  const rateNote = hrs >= 3
    ? 'A unit spread over 3 to 4 hours is the slow end. A component must still finish within 4 hours of leaving controlled storage.'
    : hrs <= 1
      ? 'One hour per unit is fast for anyone on the checklist. Keep it for bleeding.'
      : 'A unit over 2 hours is the usual ward rate.';
  return { mlTotal, mlPerKg: r1(mlPerKg), mlPerKgPerH: r2(mlPerKgPerH), hoursTotal: r1(units * hrs), risk, band, plan, rateNote };
}

/** Red cell volume for a wanted hemoglobin rise: about 4 mL/kg per 1 g/dL (SHOT's 0.4 mL/kg per 1 g/L). */
export function volumeForRise(weightKg: number, riseGdL: number) {
  const w = clamp(weightKg, 1, 200);
  const rise = clamp(riseGdL, 0.1, 6);
  return Math.round(w * 4 * rise);
}

/* ═══════════════════ 3. Two-hit curve ═══════════════════ */

export interface TwoHitInput {
  prime: number;
  antibody: number;
  volume: number;
  policy: 'any' | 'malePlasma' | 'screened';
}

export interface TwoHitResult {
  delivered: number;
  total: number;
  threshold: number;
  injured: boolean;
  curve: [number, number][];
  note: string;
}

export function twoHit(i: TwoHitInput): TwoHitResult {
  const prime = clamp(i.prime, 0, 100);
  const ab = clamp(i.antibody, 0, 100);
  const vol = clamp(i.volume, 0, 600);
  const dose = (ab * vol) / 300;
  const factor = i.policy === 'any' ? 1 : i.policy === 'malePlasma' ? 0.32 : 0.15;
  const delivered = clamp(dose * factor, 0, 100);
  const total = r1(prime + delivered);
  const threshold = 100;
  const curve: [number, number][] = [];
  for (let k = 0; k <= 24; k++) {
    const t = k * 0.25;
    const base = prime * 0.35;
    const rise = delivered * (1 - Math.exp(-t / 0.8)) * Math.exp(-t / 9);
    curve.push([t, r1(clamp(base + rise * (1 + prime / 150), 0, 140))]);
  }
  const note = i.policy === 'malePlasma'
    ? 'With a predominantly male plasma supply, TRALI fell from 2.57 to 0.81 per 10 000 units across two centres: roughly 1 in 4000 units to 1 in 12 000.'
    : i.policy === 'screened'
      ? 'Screening donors for HLA and HNA antibodies removes most of the cognate antibody, but its effect has not been measured apart from the plasma policy.'
      : 'With no donor policy a previously pregnant donor may carry cognate HLA class II antibody, the component factor with the clearest association (OR 3.2 per 10-fold rise).';
  return { delivered: r1(delivered), total, threshold, injured: total >= threshold, curve, note };
}

/* ═══════════════════ 4. Delayed hemolysis timeline ═══════════════════ */

export type DelayCourse = 'expected' | 'dstr' | 'dhtr' | 'hyper';

export interface DayPoint {
  day: number;
  hb: number;
  hbaPct: number;
  bili: number;
  ldh: number;
  retic: number;
  abStrength: number;
  dat: 'negative' | 'weak' | 'positive';
}

/**
 * Hemoglobin, hemoglobin A%, hemolysis markers and serology by day after a day-0 transfusion.
 * Baseline is a sickle cell patient: pre-transfusion hemoglobin 7.5 g/dL, no hemoglobin A of their own.
 * The expected course uses the measured clearance of 2.5 g/dL of hemoglobin A per 28 days.
 */
export function delayCourse(kind: DelayCourse, days = 35): DayPoint[] {
  const preHb = 7.5;
  const postHb = 10.0;
  const hbaPost = 2.6;
  const out: DayPoint[] = [];
  for (let d = 0; d <= days; d++) {
    const linearHba = Math.max(0, hbaPost - 0.09 * d);
    let hbaG = linearHba;
    let hb = postHb - 0.07 * d;
    let bili = 0.9;
    let ldh = 320;
    let retic = 6;
    let ab = 0;
    let dat: DayPoint['dat'] = 'negative';

    if (kind === 'dstr') {
      ab = d < 7 ? 0 : d < 10 ? 1 : d < 21 ? 3 : 2;
      dat = d < 8 ? 'negative' : d < 24 ? 'weak' : 'negative';
    } else if (kind === 'dhtr') {
      const onset = 8;
      if (d >= onset) {
        const k = Math.min(1, (d - onset) / 5);
        hbaG = Math.max(0, linearHba * (1 - 0.95 * k));
        hb = Math.max(preHb - 0.9 * k, postHb - 0.07 * d - (postHb - preHb + 0.9) * k);
        bili = 0.9 + 2.6 * k * Math.exp(-(d - onset) / 14);
        ldh = 320 + 900 * k * Math.exp(-(d - onset) / 14);
        retic = 6 + 9 * k;
      }
      ab = d < 6 ? 0 : d < 8 ? 1 : d < 16 ? 4 : d < 26 ? 3 : 2;
      dat = d < 7 ? 'negative' : d < 22 ? 'positive' : 'weak';
    } else if (kind === 'hyper') {
      const onset = 7;
      if (d >= onset) {
        const k = Math.min(1, (d - onset) / 6);
        hbaG = Math.max(0, linearHba * (1 - 0.98 * k));
        hb = Math.max(3.9, postHb - 0.07 * d - (postHb - 4.3) * k);
        bili = 0.9 + 4.2 * k * Math.exp(-(d - onset) / 18);
        ldh = 320 + 1800 * k * Math.exp(-(d - onset) / 18);
        retic = Math.max(0.6, 6 - 5.2 * k);
      }
      ab = d < 10 ? 0 : d < 20 ? 1 : 0;
      dat = d < 9 ? 'negative' : d < 20 ? 'weak' : 'negative';
    }
    const hbTotal = clamp(hb, 2.5, 14);
    out.push({
      day: d,
      hb: r1(hbTotal),
      hbaPct: r1(clamp((hbaG / hbTotal) * 100, 0, 100)),
      bili: r1(clamp(bili, 0.2, 12)),
      ldh: Math.round(clamp(ldh, 100, 3000)),
      retic: r1(clamp(retic, 0.2, 30)),
      abStrength: ab,
      dat,
    });
  }
  return out;
}

export const COURSE_META: Record<DelayCourse, { label: string; tone: 'ok' | 'info' | 'warn' | 'stop'; blurb: string }> = {
  expected: { label: 'Expected survival', tone: 'ok', blurb: 'Hemoglobin A falls about 2.5 g/dL over 28 days with no hemolysis, no new antibody and a negative antiglobulin test. Every other course is read against this line.' },
  dstr: { label: 'Delayed serologic reaction', tone: 'info', blurb: 'A new alloantibody appears between 24 h and 28 days with no clinical sign of hemolysis. The hemoglobin follows the expected line. It still changes every future crossmatch.' },
  dhtr: { label: 'Delayed hemolytic reaction', tone: 'warn', blurb: 'An anamnestic antibody destroys the transfused cells from about day 8: hemoglobin A collapses, bilirubin and LDH rise, reticulocytes rise, and the antiglobulin test is positive in roughly 58% of episodes. The hemoglobin can end below the pre-transfusion value.' },
  hyper: { label: 'Hyperhemolysis', tone: 'stop', blurb: 'Transfused AND autologous cells are destroyed. The hemoglobin falls well below the pre-transfusion value, reticulocytes fall instead of rising, and both the antiglobulin test and the antibody screen are often negative. More blood makes it worse.' },
};

export interface SortDelayInput { hbVsPre: number; retic: number; newAb: boolean; dat: 'negative' | 'weak' | 'positive'; hbaFell: boolean; bili: number }
export function classifyDelay(i: SortDelayInput): { call: DelayCourse | 'bleeding'; why: string } {
  if (i.hbVsPre < -0.5 && i.retic < 3 && i.hbaFell) return { call: 'hyper', why: 'Hemoglobin below the pre-transfusion value with reticulocytopenia is hyperhemolysis until proved otherwise, whatever the antibody screen says.' };
  if (i.hbaFell && (i.bili > 1.5 || i.dat !== 'negative') && i.retic >= 3) return { call: 'dhtr', why: 'A fall in donor hemoglobin with rising bilirubin and a reticulocyte response is a delayed hemolytic reaction.' };
  if (i.newAb && !i.hbaFell && i.bili <= 1.5) return { call: 'dstr', why: 'A new antibody with no hemolysis is a delayed serologic reaction.' };
  if (i.hbVsPre < -0.5 && i.retic >= 3 && !i.hbaFell && i.bili <= 1.5) return { call: 'bleeding', why: 'Hemoglobin falling with a normal bilirubin and preserved donor hemoglobin is blood loss, not hemolysis.' };
  return { call: 'expected', why: 'The hemoglobin is on the expected clearance line with no hemolysis markers.' };
}

/* ═══════════════════ 5. Hemoglobin A nomogram ═══════════════════ */

export interface HbaResult {
  expected: number; lo: number; hi: number;
  ratio: number;
  verdict: 'on the line' | 'low for the day' | 'far below expected' | 'above expected';
  why: string;
}

/**
 * Expected hemoglobin A on a given day after transfusion.
 * Central rate 2.5 g/dL per 28 days; the band spans the published subgroup rates,
 * 2.28 (after splenectomy, slowest) to 2.87 (with splenomegaly, fastest) g/dL per 28 days.
 */
export function hbaExpected(hbaPostG: number, day: number, measuredG: number): HbaResult {
  const post = clamp(hbaPostG, 0.1, 10);
  const d = clamp(day, 0, 60);
  const meas = clamp(measuredG, 0, 12);
  const expected = Math.max(0, post - (2.5 / 28) * d);
  const lo = Math.max(0, post - (2.87 / 28) * d);
  const hi = Math.max(0, post - (2.28 / 28) * d);
  const ratio = expected > 0.05 ? clamp(meas / expected, 0, 2) : 1;
  let verdict: HbaResult['verdict'] = 'on the line';
  let why = 'The residual donor hemoglobin matches ordinary clearance of the transfused cells.';
  if (meas > hi + 0.15) { verdict = 'above expected'; why = 'More donor hemoglobin than expected: check the dose given and the sample timing before reading anything into it.'; }
  else if (meas < lo - 0.6) { verdict = 'far below expected'; why = 'Donor hemoglobin has gone far faster than clearance explains. With a falling hemoglobin and rising bilirubin this is a delayed hemolytic reaction; with reticulocytopenia and a hemoglobin below the pre-transfusion value it is hyperhemolysis.'; }
  else if (meas < lo - 0.15) { verdict = 'low for the day'; why = 'Below the clearance band. Antibodies and splenomegaly both speed clearance; repeat it with hemolysis markers before calling it a reaction.'; }
  return { expected: r2(expected), lo: r2(lo), hi: r2(hi), ratio: r2(ratio), verdict, why };
}

/* ═══════════════════ 6. TA-GVHD haplotypes ═══════════════════ */

export type Hap = 'a' | 'b' | 'c' | 'd';
export interface GvhdInput {
  recip: [Hap, Hap];
  donor: [Hap, Hap];
  relation: 'unrelated' | 'firstDegree';
  hapFreq: number;
  modification: 'none' | 'irradiated' | 'pathogenReduced' | 'leukoreduced';
}

export interface GvhdResult {
  oneWay: boolean;
  donorHomozygous: boolean;
  shares: boolean;
  recipientForeignToDonor: Hap[];
  donorForeignToRecip: Hap[];
  /** arithmetic only: the chance an unrelated donor is homozygous for a haplotype of this frequency */
  pUnrelated: number;
  pSibIdentical: number;
  pSibHaplo: number;
  engrafts: boolean;
  verdict: string;
  tone: 'ok' | 'warn' | 'stop' | 'info';
  why: string[];
  course: { day: string; sign: string }[];
}

export function gvhdMatch(i: GvhdInput): GvhdResult {
  const rs = new Set<Hap>(i.recip);
  const ds = new Set<Hap>(i.donor);
  const donorForeignToRecip = [...ds].filter((h) => !rs.has(h));
  const recipientForeignToDonor = [...rs].filter((h) => !ds.has(h));
  const oneWay = donorForeignToRecip.length === 0 && recipientForeignToDonor.length > 0;
  const donorHomozygous = i.donor[0] === i.donor[1];
  const shares = [...ds].some((h) => rs.has(h));
  const f = clamp(i.hapFreq, 0.005, 0.2);
  const pUnrelated = f * f;
  const blocked = i.modification === 'irradiated' || i.modification === 'pathogenReduced';
  const engrafts = oneWay && !blocked;

  const why: string[] = [];
  if (oneWay) why.push('One-way match: every donor HLA antigen is already in the recipient, so the recipient cannot see the donor lymphocytes as foreign and does not clear them. The donor lymphocytes still see the recipient second haplotype as foreign, and attack it.');
  else if (donorForeignToRecip.length > 0) why.push(`The donor carries ${donorForeignToRecip.length} antigen${donorForeignToRecip.length > 1 ? 's' : ''} foreign to the recipient, so a competent immune system clears the donor lymphocytes. That is why most transfusions are safe.`);
  if (!oneWay && recipientForeignToDonor.length === 0) why.push('Donor and recipient are HLA identical here, so the donor lymphocytes have nothing to attack.');
  if (i.relation === 'firstDegree') why.push('A parent, child or sibling shares a haplotype by descent, which is why directed donations from relatives must be irradiated whatever the recipient immune status. Related donors accounted for 14.4% of the 348 reported cases.');
  if (i.modification === 'leukoreduced') why.push('Leukoreduction does not prevent TA-GVHD. Only 23 of 348 reported cases (6.6%) involved a leukoreduced component, and those 23 prove it is not protection.');
  if (i.modification === 'irradiated') why.push('Irradiation stops lymphocyte proliferation: 25 Gy to the central portion of the container with at least 15 Gy anywhere else (US), or a minimum of 25 Gy everywhere and no part above 50 Gy (UK and Australia).');
  if (i.modification === 'pathogenReduced') why.push('Pathogen reduction inactivates T cells and replaces irradiation for treated platelets and plasma in several countries, though there is no adequate human comparison with gamma irradiation.');
  if (oneWay && blocked) why.push('The match is still one-way. The component changed, not the biology.');

  const course = engrafts
    ? [
      { day: 'Window', sign: 'The whole syndrome sits between 2 days and 6 weeks after the transfusion; most reported cases declare on day 5 to 10.' },
      { day: 'First', sign: 'Fever, then a maculopapular rash on the trunk spreading to the limbs, palms and soles.' },
      { day: 'Then', sign: 'Watery diarrhoea and rising liver enzymes with cholestasis.' },
      { day: 'The giveaway', sign: 'Pancytopenia. Marrow failure is what separates this from graft-versus-host disease after a stem cell transplant, where the graft spares the marrow it came to replace.' },
      { day: 'Outcome', sign: 'Death from marrow failure and infection in over 90%: survival was 8% across 348 reported cases. Treatment is unreliable, so the whole game is prevention.' },
    ]
    : [
      { day: 'Course', sign: oneWay ? 'No engraftment: the donor lymphocytes cannot divide.' : 'No engraftment: the recipient clears the donor lymphocytes.' },
      { day: 'Still ask', sign: 'Fever, rash, diarrhoea and a falling blood count 2 days to 6 weeks after any transfusion deserve the question anyway, because about half of reported cases had no classic risk factor.' },
    ];

  return {
    oneWay, donorHomozygous, shares, recipientForeignToDonor, donorForeignToRecip,
    pUnrelated, pSibIdentical: 0.25, pSibHaplo: 0.5, engrafts,
    verdict: engrafts ? 'Donor lymphocytes can engraft: TA-GVHD is possible' : oneWay ? 'One-way match, but this component cannot cause TA-GVHD' : 'No one-way match',
    tone: engrafts ? 'stop' : oneWay ? 'warn' : 'ok',
    why, course,
  };
}

/* ═══════════════════ 7. Thrombocytopenia after transfusion ═══════════════════ */

export interface PtpInput {
  day: number;
  count: number;
  pre: number;
  priorPregnancyOrTransfusion: boolean;
  heparin: boolean;
  newDrug: boolean;
  antiHpa: 'notSent' | 'negative' | 'positive';
  bleeding: boolean;
  poorIncrement: boolean;
  consumption: boolean;
}

export interface PtpResult {
  pctOfPre: number;
  call: string;
  tone: 'ok' | 'warn' | 'stop' | 'info';
  level: 'definitive' | 'probable' | 'not met' | '-';
  why: string[];
  next: string[];
}

export function ptpOrNot(i: PtpInput): PtpResult {
  const pre = clamp(i.pre, 1, 600);
  const now = clamp(i.count, 0, 600);
  const pct = r1((now / pre) * 100);
  const inWindow = i.day >= 5 && i.day <= 12;
  const why: string[] = [];
  const next: string[] = [];
  let call = 'No single cause fits yet';
  let tone: PtpResult['tone'] = 'info';
  let level: PtpResult['level'] = '-';

  if (i.antiHpa === 'positive' && inWindow && pct < 20) {
    call = 'Post-transfusion purpura, definitive';
    tone = 'stop'; level = 'definitive';
    why.push(`An anti-HPA antibody with a fall to ${pct}% of the pre-transfusion count, ${i.day} days after a platelet-containing component, meets the definitive case definition.`);
  } else if (i.antiHpa === 'positive' && inWindow && pct >= 20 && pct <= 80) {
    call = 'Post-transfusion purpura, probable';
    tone = 'stop'; level = 'probable';
    why.push(`An anti-HPA antibody with a fall to ${pct}% of baseline is the probable category; the definitive one needs a fall below 20%.`);
  } else if (i.heparin && i.day >= 5 && i.day <= 14 && pct <= 50 && i.antiHpa !== 'positive') {
    call = 'Heparin-induced thrombocytopenia fits better';
    tone = 'stop';
    why.push('Heparin started 5 to 14 days ago with a fall of 50% or more is the classic HIT window, and HIT is far commoner than purpura. Score it and send a platelet factor 4 antibody.');
  } else if (i.consumption) {
    call = 'Consumption';
    tone = 'warn';
    why.push('Sepsis, disseminated intravascular coagulation, bleeding or splenomegaly consume platelets and explain the count with no antibody at all.');
  } else if (i.newDrug && !inWindow) {
    call = 'Drug-induced thrombocytopenia';
    tone = 'warn';
    why.push('A new drug with no 5 to 12 day transfusion relationship points away from purpura. Quinine, vancomycin, piperacillin, sulfonamides and glycoprotein IIb/IIIa inhibitors are the usual suspects.');
  } else if (i.poorIncrement && i.day <= 2) {
    call = 'Platelet refractoriness, not a new destruction';
    tone = 'info';
    why.push('A count that fails to rise within an hour of a platelet dose is refractoriness. Fever, splenomegaly, bleeding and amphotericin cause it more often than HLA antibodies.');
  } else if (i.day <= 1 && pct < 60) {
    call = 'Passive antibody from the component';
    tone = 'info';
    why.push('A fall within hours of a plasma-rich component can be a passively transferred platelet antibody from the donor. It is transient.');
  } else if (inWindow && pct < 20 && i.antiHpa === 'notSent') {
    call = 'Post-transfusion purpura until proved otherwise';
    tone = 'stop'; level = 'not met';
    why.push(`A fall to ${pct}% of baseline inside the 5 to 12 day window is the pattern; the case definition needs the anti-HPA result.`);
    next.push('Send platelet antibody testing and HPA genotyping now. Treatment does not wait for the result.');
  } else if (inWindow && i.antiHpa === 'negative') {
    call = 'Window fits, serology does not';
    tone = 'warn';
    why.push('The window fits but no platelet antibody was found. Repeat at a reference laboratory and keep consumption and drugs in view: anti-HPA-1a was found in only about a third of suspected sera.');
  }

  if (i.priorPregnancyOrTransfusion) why.push('Previous pregnancy or transfusion is almost always present: 44 of 45 cases in one series had been pregnant.');
  else if (call.startsWith('Post-transfusion purpura')) why.push('Purpura without a previous pregnancy or transfusion is unusual, since the antibody is an anamnestic response to a platelet antigen the patient lacks.');
  if (i.bleeding && call.startsWith('Post-transfusion purpura')) why.push('Bleeding is the reason this is an emergency: fatality is 10 to 20%, mostly intracranial hemorrhage.');

  if (call.startsWith('Post-transfusion purpura')) {
    next.push('Intravenous immunoglobulin 400 to 500 mg/kg/day for 1 to 10 days, or 1 to 2 g/kg/day for 2 to 5 days: about 90% respond, often within 2 days.');
    next.push('Plasma exchange for a case that does not respond. Corticosteroid benefit is unproved.');
    next.push('Platelet transfusion is rarely effective even when the units lack the antigen. Keep it for life-threatening bleeding.');
    next.push('Later components should ideally be HPA-compatible; washed or autologous red cells are alternatives.');
  }
  if (!next.length) next.push('Recheck the count on a citrate tube to exclude clumping, review every drug by start date, and plot the count against the transfusion day.');
  return { pctOfPre: pct, call, tone, level, why, next };
}

/* ═══════════════════ 8. Iron load ═══════════════════ */

export interface IronInput { weight: number; units: number; mlPerKg: number; mode: 'units' | 'perKg'; perYear: number }
export interface IronResult {
  mgTotal: number; mgPerKg: number; unitsEquivalent: number;
  mgPerYear: number; yearsTo12: number;
  measureLic: boolean;
  note: string[];
}

/** 250 mg of iron per red cell transfusion (Circular of Information). The per-mL figure is derived from a 300 mL unit and the app says so. */
export const IRON_PER_UNIT_MG = 250;
export const IRON_PER_ML_MG = 250 / 300;

export function ironLoad(i: IronInput): IronResult {
  const w = clamp(i.weight, 2, 200);
  const ml = clamp(i.mlPerKg, 1, 25);
  const unitsEquivalent = i.mode === 'units' ? clamp(i.units, 0, 400) : r1((ml * w) / 300);
  const mgTotal = Math.round(unitsEquivalent * IRON_PER_UNIT_MG);
  const mgPerKg = r1(mgTotal / w);
  const perYear = clamp(i.perYear, 0, 60);
  const mgPerYear = Math.round(perYear * IRON_PER_UNIT_MG);
  const yearsTo12 = perYear > 0 ? r1(Math.max(0, (12 - unitsEquivalent) / perYear)) : 0;
  const note: string[] = [];
  note.push(`${r1(unitsEquivalent)} unit-equivalents carry about ${mgTotal} mg of iron, ${mgPerKg} mg/kg. There is no route out of the body.`);
  if (i.mode === 'perKg') note.push(`A ${ml} mL/kg dose in a ${Math.round(w)} kg child is ${Math.round(ml * w)} mL, about ${Math.round(ml * w * IRON_PER_ML_MG)} mg of iron. The per-mL figure is derived from 250 mg in a 300 mL unit, not measured.`);
  if (unitsEquivalent >= 12) note.push('Past about 12 transfusions a liver iron concentration is measured in a patient who began transfusion later in life; chelation starts above about 7 mg/g dry weight, with a target band of 3 to 7.');
  else if (perYear > 0) note.push(`At ${Math.round(perYear)} units a year the twelfth transfusion arrives in about ${yearsTo12} year${yearsTo12 === 1 ? '' : 's'}.`);
  note.push('Ferritin follows a trend; it is not the number that starts chelation. Magnetic resonance measurement of liver and cardiac iron decides that.');
  return { mgTotal, mgPerKg, unitsEquivalent: r1(unitsEquivalent), mgPerYear, yearsTo12, measureLic: unitsEquivalent >= 12, note };
}

/* ═══════════════════ 9. What is still possible on day N ═══════════════════ */

export interface WindowRow { id: string; label: string; from: number; to: number; note: string }

/** NHSN windows, in days from the end of the transfusion. */
export const WINDOWS: WindowRow[] = [
  { id: 'trali', label: 'TRALI', from: 0, to: 0.25, note: 'During or within 6 h. There is no delayed TRALI: later pulmonary edema is transfusion-associated dyspnea.' },
  { id: 'taco', label: 'TACO', from: 0, to: 0.5, note: 'Within 12 h of the end of the transfusion. Not 6 h: that was the old teaching.' },
  { id: 'tad', label: 'Transfusion-associated dyspnea', from: 0, to: 1, note: 'Within 24 h, when the allergic, TACO and TRALI definitions do not fit.' },
  { id: 'acute', label: 'Acute hemolytic reaction', from: 0, to: 1, note: 'During or within 24 h. Worked up in the acute reactions topic; it is here to mark where the delayed window starts.' },
  { id: 'dhtr', label: 'Delayed hemolytic reaction', from: 1, to: 28, note: '24 h to 28 days. The old "3 to 14 days" misses both ends.' },
  { id: 'dstr', label: 'Delayed serologic reaction', from: 1, to: 28, note: '24 h to 28 days: a new alloantibody with no clinical hemolysis.' },
  { id: 'gvhd', label: 'TA-GVHD', from: 2, to: 42, note: '2 days to 6 weeks. Most declare on day 5 to 10, but the window runs to 42 days.' },
  { id: 'ptp', label: 'Post-transfusion purpura', from: 5, to: 12, note: '5 to 12 days after a platelet-containing component.' },
  { id: 'iron', label: 'Transfusional iron loading', from: 0, to: 3650, note: 'Cumulative, about 250 mg per unit, with no window at all.' },
];

export function activeOnDay(day: number): { open: WindowRow[]; closed: WindowRow[] } {
  const d = clamp(day, 0, 60);
  const open = WINDOWS.filter((w) => d >= w.from && d <= w.to);
  return { open, closed: WINDOWS.filter((w) => !open.includes(w)) };
}

/* ═══════════════════ self-tests ═══════════════════ */

const engineClassic = lungCase(LUNG_PRESETS[0].v);
const engineBoth = lungCase(LUNG_PRESETS[2].v);
const plan70 = tacoPlan({ weight: 70, units: 2, unitVol: 300, hoursPerUnit: 2, flags: ['hf', 'diur'] });
const iron20 = ironLoad({ weight: 50, units: 20, mlPerKg: 10, mode: 'units', perYear: 12 });
const hba14 = hbaExpected(2.6, 14, 1.35);
const hyper20 = delayCourse('hyper', 20);

export const TESTS: SelfTest[] = [
  ['P/F 300 meets the hypoxemia criterion', hypoxemiaMeets(300, 100, 0), 1, 0],
  ['P/F 301 does not', hypoxemiaMeets(301, 100, 0), 0, 0],
  ['SpO2 89% on room air meets it with no blood gas', hypoxemiaMeets(0, 89, 0), 1, 0],
  ['P/F 320 corrected for 2500 m', pfCorrected(320, 2500), 237.5, 4],
  ['Classic TACO preset ticks all 5 criteria', lungCase(LUNG_PRESETS[1].v).tacoCount, 5, 0],
  ['Classic type I preset is not TACO', engineClassic.tacoMet ? 1 : 0, 0, 0],
  ['Classic type I preset is TRALI type I', engineClassic.traliType1 ? 1 : 0, 1, 0],
  ['The overlap preset ends in TRALI/TACO', engineBoth.both ? 1 : 0, 1, 0],
  ['Peptide ratio 1.50 ticks the biomarker criterion', lungCase({ ...LUNG_DEFAULT, peptideRatio: 1.5 }).tacoTicks[2].met ? 1 : 0, 1, 0],
  ['Peptide ratio 1.49 does not', lungCase({ ...LUNG_DEFAULT, peptideRatio: 1.49 }).tacoTicks[2].met ? 1 : 0, 0, 0],
  ['mL/kg/h for 300 mL over 2 h at 70 kg', plan70.mlPerKgPerH, 2.14, 0.01],
  ['600 mL at 70 kg is 8.6 mL/kg', plan70.mlPerKg, 8.6, 0.05],
  ['Volume for a 2 g/dL rise in a 20 kg child', volumeForRise(20, 2), 160, 0],
  ['Iron from 20 units', iron20.mgTotal, 5000, 0],
  ['Iron per kg at 50 kg', iron20.mgPerKg, 100, 0.1],
  ['Expected hemoglobin A on day 14', hba14.expected, 1.35, 0.01],
  ['A value on the line reads as on the line', hba14.verdict === 'on the line' ? 1 : 0, 1, 0],
  ['Hyperhemolysis hemoglobin on day 20 is below the pre-transfusion 7.5', hyper20[20].hb < 7.5 ? 1 : 0, 1, 0],
  ['Hyperhemolysis reticulocytes on day 20 are below 3%', hyper20[20].retic < 3 ? 1 : 0, 1, 0],
  ['On day 30 only TA-GVHD and iron are still open', activeOnDay(30).open.length, 2, 0],
  ['On day 6 purpura is open', activeOnDay(6).open.some((w) => w.id === 'ptp') ? 1 : 0, 1, 0],
  ['A homozygous donor into a heterozygous recipient is a one-way match', gvhdMatch({ recip: ['a', 'b'], donor: ['a', 'a'], relation: 'firstDegree', hapFreq: 0.05, modification: 'none' }).oneWay ? 1 : 0, 1, 0],
  ['Irradiation stops engraftment in that pair', gvhdMatch({ recip: ['a', 'b'], donor: ['a', 'a'], relation: 'firstDegree', hapFreq: 0.05, modification: 'irradiated' }).engrafts ? 1 : 0, 0, 0],
  ['Leukoreduction does not', gvhdMatch({ recip: ['a', 'b'], donor: ['a', 'a'], relation: 'firstDegree', hapFreq: 0.05, modification: 'leukoreduced' }).engrafts ? 1 : 0, 1, 0],
  ['Count 8 from a baseline of 210 is 3.8%', ptpOrNot({ day: 7, count: 8, pre: 210, priorPregnancyOrTransfusion: true, heparin: false, newDrug: false, antiHpa: 'positive', bleeding: true, poorIncrement: false, consumption: false }).pctOfPre, 3.8, 0.05],
];
