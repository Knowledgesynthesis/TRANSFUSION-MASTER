/** Therapeutic apheresis: volumes, kinetics, citrate load, PLASMIC, red cell exchange, CD34.
 *  Every constant is checked in transfusion-work/verified-aph.md. Pure functions only. */
import type { SelfTest } from './types';

export const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);
export const round = (v: number, d = 0) => {
  const f = 10 ** d;
  return Math.round((Number.isFinite(v) ? v : 0) * f) / f;
};
export type Tone = 'ok' | 'warn' | 'stop' | 'info';
export type Sex = 'male' | 'female';

/* ═══════════════ 1. blood and plasma volume ═══════════════ */

/** Nadler total BLOOD volume, in mL. Coefficients checked in two sources. */
export function nadlerBloodVolume(sex: Sex, heightCm: number, weightKg: number): number {
  const h = clamp(heightCm, 40, 220) / 100;
  const w = clamp(weightKg, 2, 250);
  const litres = sex === 'male'
    ? 0.3669 * h ** 3 + 0.03219 * w + 0.6041
    : 0.3561 * h ** 3 + 0.03308 * w + 0.1833;
  return Math.max(200, litres * 1000);
}

/** 80 mL/kg is the figure the paediatric apheresis literature uses. */
export const PEDS_BV_PER_KG = 80;

export function bloodVolume(sex: Sex, heightCm: number, weightKg: number): { ml: number; method: string } {
  if (weightKg < 25) return { ml: PEDS_BV_PER_KG * clamp(weightKg, 2, 25), method: `${PEDS_BV_PER_KG} mL/kg (paediatric)` };
  return { ml: nadlerBloodVolume(sex, heightCm, weightKg), method: 'Nadler, from height and weight' };
}

/** Plasma volume = blood volume x (1 - haematocrit). */
export function plasmaVolumeFrom(bvMl: number, hct: number): number {
  return Math.max(50, bvMl * (1 - clamp(hct, 0.05, 0.75)));
}

/** The bedside rule: 0.065 L/kg x (1 - Hct) in adults. */
export function bedsidePlasmaVolume(weightKg: number, hct: number): number {
  return 65 * clamp(weightKg, 2, 250) * (1 - clamp(hct, 0.05, 0.75));
}

/* ═══════════════ 2. removal kinetics ═══════════════ */

/** Fraction of an intravascular substance left after exchanging x plasma volumes. */
export const fractionRemaining = (pv: number) => Math.exp(-clamp(pv, 0, 10));
export const percentRemoved = (pv: number) => (1 - fractionRemaining(pv)) * 100;

export type Molecule = 'igg' | 'igm' | 'fibrinogen';
export const MOLECULES: Record<Molecule, { label: string; iv: number; halfLifeDays: number; note: string }> = {
  igg: { label: 'IgG', iv: 0.6, halfLifeDays: 23, note: 'IgG1, IgG2 and IgG4 have a half-life of 23 to 28 days, and 30 to 45% of the pool sits outside the vessels, so it refills between sessions from two directions.' },
  igm: { label: 'IgM', iv: 0.9, halfLifeDays: 5.5, note: 'IgM has a half-life of 5 to 6 days and about 90% of it is intravascular, so there is almost nothing to redistribute back. One exchange does most of the work.' },
  fibrinogen: { label: 'Fibrinogen', iv: 1, halfLifeDays: 4, note: 'Entirely intravascular. Fibrinogen and factor XIII take 96 to 120 h to recover, so daily albumin exchanges stack a coagulopathy.' },
};

export interface CurvePoint { day: number; level: number; session: boolean }

/** Two-compartment model: exchange empties the intravascular pool, then the extravascular pool
 *  re-equilibrates (half-time 12 h) and synthesis returns the total pool to baseline with the
 *  molecule's own half-life. Deterministic for a given set of inputs. */
export function removalSeries(molecule: Molecule, sessions: number, pvPerSession: number, intervalDays: number): CurvePoint[] {
  const m = MOLECULES[molecule];
  const n = clamp(Math.round(sessions), 1, 7);
  const pv = clamp(pvPerSession, 0.5, 2);
  const gap = clamp(intervalDays, 1, 7);
  let iv = m.iv;
  let ev = 1 - m.iv;
  const pts: CurvePoint[] = [{ day: 0, level: 100, session: false }];
  let day = 0;
  for (let s = 0; s < n; s++) {
    const steps = 4;
    for (let k = 1; k <= steps; k++) {
      const frac = Math.exp(-(pv * k) / steps);
      pts.push({ day: round(day + (k / steps) * 0.15, 3), level: ((iv * frac) / m.iv) * 100, session: true });
    }
    iv *= Math.exp(-pv);
    day += 0.15;
    const t = s < n - 1 ? gap : Math.max(gap, 3);
    const sub = 6;
    const dt = t / sub;
    for (let k = 1; k <= sub; k++) {
      const total0 = iv + ev;
      const ivEq = m.iv * total0;
      const kr = 1 - Math.exp(-dt / 0.5);
      iv += (ivEq - iv) * kr;
      ev = total0 - iv;
      const grow = (1 - (iv + ev)) * (1 - Math.exp((-Math.LN2 * dt) / m.halfLifeDays));
      iv += grow * m.iv;
      ev += grow * (1 - m.iv);
      pts.push({ day: round(day + k * dt, 2), level: (iv / m.iv) * 100, session: false });
    }
    day += t;
  }
  return pts.map((p) => ({ ...p, level: round(clamp(p.level, 0, 200), 1) }));
}

/** Sessions of pvPerSession needed to bring the intravascular level to targetPct of baseline. */
export function sessionsToTarget(molecule: Molecule, pvPerSession: number, intervalDays: number, targetPct: number): number {
  const target = clamp(targetPct, 1, 99);
  for (let n = 1; n <= 7; n++) {
    const pts = removalSeries(molecule, n, pvPerSession, intervalDays);
    const lowest = Math.min(...pts.map((p) => p.level));
    if (lowest <= target) return n;
  }
  return 8;
}

/* ═══════════════ 3. the circuit ═══════════════ */

export type Separator = 'centrifugal' | 'membrane';
export const CIRCUIT_ML: Record<Separator, number> = { centrifugal: 180, membrane: 125 };
/** ACD-A: 3% citrate, 21.3 mg/mL. */
export const ACD_A_MG_PER_ML = 21.3;

export interface TpeIn {
  sex: Sex; heightCm: number; weightKg: number; hct: number;
  pv: number; inletFlow: number; acRatio: number; separator: Separator;
}
export interface TpeOut {
  bvMl: number; bvMethod: string; epvMl: number; bedsideMl: number; exchangeMl: number;
  plasmaRate: number; minutes: number; acMl: number; acFlow: number; citrateRate: number;
  ecvMl: number; ecvPct: number; prime: 'none' | 'consider' | 'required'; primeWhy: string;
  remaining: number; removed: number; albuminG: number;
}

export function tpeCircuit(i: TpeIn): TpeOut {
  const hct = clamp(i.hct, 0.15, 0.6);
  const weightKg = clamp(i.weightKg, 3, 200);
  const bv = bloodVolume(i.sex, i.heightCm, weightKg);
  const epv = plasmaVolumeFrom(bv.ml, hct);
  const pv = clamp(i.pv, 0.5, 2);
  const exchangeMl = epv * pv;
  const inlet = clamp(i.inletFlow, 10, 150);
  // centrifugal separators take about 80% of the plasma presented, membrane filters about 30%
  const extraction = i.separator === 'centrifugal' ? 0.8 : 0.3;
  const plasmaRate = Math.max(2, inlet * (1 - hct) * extraction);
  const minutes = exchangeMl / plasmaRate;
  const ratio = clamp(i.acRatio, 6, 30);
  const acFlow = inlet / ratio;
  const acMl = acFlow * minutes;
  const citrateRate = (acFlow * ACD_A_MG_PER_ML) / weightKg;
  const ecvMl = CIRCUIT_ML[i.separator];
  const ecvPct = (ecvMl / bv.ml) * 100;
  let prime: TpeOut['prime'] = 'none';
  let primeWhy = `The circuit holds ${ecvMl} mL, which is ${round(ecvPct, 1)}% of this patient's blood volume. Under 10%: no prime.`;
  if (ecvPct > 15) {
    prime = 'required';
    primeWhy = `The circuit holds ${ecvMl} mL, which is ${round(ecvPct, 1)}% of this patient's blood volume. Above 15%: prime with red cells, or the patient is acutely anaemic the moment the machine fills.`;
  } else if (ecvPct >= 10) {
    prime = 'consider';
    primeWhy = `The circuit holds ${ecvMl} mL, which is ${round(ecvPct, 1)}% of blood volume, in the 10 to 15% band. Prime if the haematocrit is marginal or the patient is unstable.`;
  } else if (weightKg < 30) {
    prime = 'consider';
    primeWhy = `Under 30 kg the paediatric rule asks for a prime even when the extracorporeal share looks modest (${round(ecvPct, 1)}%). Check the predicted post-fill haematocrit: below 25% is the other trigger.`;
  }
  return {
    bvMl: round(bv.ml), bvMethod: bv.method, epvMl: round(epv), bedsideMl: round(bedsidePlasmaVolume(weightKg, hct)),
    exchangeMl: round(exchangeMl), plasmaRate: round(plasmaRate, 1), minutes: round(minutes),
    acMl: round(acMl), acFlow: round(acFlow, 1), citrateRate: round(citrateRate, 2),
    ecvMl, ecvPct: round(ecvPct, 1), prime, primeWhy,
    remaining: round(fractionRemaining(pv) * 100, 1), removed: round(percentRemoved(pv), 1),
    albuminG: round((exchangeMl / 1000) * 50),
  };
}

/* ═══════════════ 4. citrate ═══════════════ */

export type Organ = 'normal' | 'liver' | 'renal' | 'both';
export type CitSymptom = 'none' | 'tingling' | 'cramps' | 'severe';
export interface CitrateOut { ica: number; dropPct: number; tone: Tone; band: string; actions: string[] }

/** Ionised calcium estimate. 1 to 1.8 mg/kg/min of citrate lowers it by 25 to 35%. */
export function citrateWatch(citrateRate: number, organ: Organ, symptom: CitSymptom, calciumInfusion: boolean): CitrateOut {
  const r = clamp(citrateRate, 0, 4);
  let drop = r <= 1 ? r * 25 : 25 + ((r - 1) / 0.8) * 10;
  if (organ === 'liver' || organ === 'both') drop *= 1.3;
  if (organ === 'renal' || organ === 'both') drop *= 1.15;
  if (calciumInfusion) drop *= 0.5;
  drop = clamp(drop, 0, 55);
  const ica = round(1.25 * (1 - drop / 100), 2);
  const actions: string[] = [];
  let tone: Tone = 'ok';
  let band = 'Ionised calcium in range: 1.10 to 1.40 mmol/L is normal.';
  if (ica < 1.1) { tone = 'warn'; band = 'Below 1.10 mmol/L. This is hypocalcaemia, and tetany is described at this level.'; }
  if (ica < 1.0) { tone = 'warn'; band = 'Below 1.00 mmol/L. Moderate hypocalcaemia: expect perioral and acral paraesthesia, then cramps.'; }
  if (ica < 0.9) { tone = 'stop'; band = 'Below 0.90 mmol/L. Severe. Fatal arrhythmia has been reported below 0.80 mmol/L.'; }
  if (symptom === 'severe') tone = 'stop';
  else if (symptom === 'cramps' && tone === 'ok') tone = 'warn';
  if (symptom === 'severe') {
    actions.push('Stop the procedure. Calcium gluconate 10%: 5 to 10 mL over 10 to 15 minutes, or 10 mL in 100 mL saline into the return line.');
    actions.push('Measure IONISED calcium, not total calcium. Citrate binds calcium without destroying it, so total calcium reads normal or high while the ionised fraction is dangerously low.');
    actions.push('Magnesium sulfate 1 to 2 g intravenously if cramps continue after calcium: citrate chelates magnesium as well.');
  } else if (symptom === 'cramps' || ica < 1.0) {
    actions.push('Calcium gluconate 10%, 10 mL in 100 mL saline piggybacked to the return line, repeated every 4 to 6 h by ionised calcium.');
    actions.push('Cut the citrate load: it is the inlet flow divided by the ratio. Slow the draw, or widen the ratio so fewer parts citrate reach the patient.');
  } else if (symptom === 'tingling' || drop > 20) {
    actions.push('Tingling round the mouth or in the fingers is the first sign. Slow the inlet flow and widen the ratio now, before it becomes cramp.');
    actions.push('Oral calcium carbonate 2 g about 30 minutes before the next run suits a patient who has reacted before. Routine prophylaxis for everyone is not advised.');
  } else {
    actions.push('No calcium needed for this load. Ask about perioral tingling every 15 minutes anyway: the patient notices it before any monitor does.');
  }
  if (!calciumInfusion && r > 1.4) actions.push('Consider a continuous calcium infusion. It is standard for leukapheresis of 3 blood volumes or more. Avoid it where there is significant cardiac disease.');
  if (organ === 'liver' || organ === 'both') actions.push('Liver failure: citrate is cleared through the Krebs cycle in liver, kidney and skeletal muscle with a half-life of about 36 minutes, and 18 to 20% is excreted unchanged. Clearance is impaired here, so citrate accumulates and the calcium requirement climbs through the procedure.');
  if (organ === 'renal' || organ === 'both') actions.push('Renal failure removes the unchanged-excretion route, so the same load produces a deeper fall.');
  actions.push('Never add calcium to a bag of citrated plasma. It belongs in the return line or a separate vein.');
  return { ica, dropPct: round(drop), tone, band, actions };
}

/* ═══════════════ 5. replacement fluid ═══════════════ */

export type FluidCase = 'ttp' | 'alf' | 'dah' | 'neuro' | 'hyperviscosity' | 'amr';
export interface FluidOut { fluid: string; albuminPct: number; plasmaPct: number; reason: string[]; predictedFib: number; tone: Tone }

export function fluidChoice(c: FluidCase, fibrinogenMgDl: number, pv: number, bleeding: boolean, procedure24h: boolean, dailyRun: boolean): FluidOut {
  const fib = clamp(fibrinogenMgDl, 40, 600);
  const predictedFib = round(fib * fractionRemaining(clamp(pv, 0.5, 2)));
  const reason: string[] = [];
  let albuminPct = 100;
  let plasmaPct = 0;
  let tone: Tone = 'ok';
  if (c === 'ttp') {
    albuminPct = 0; plasmaPct = 100;
    reason.push('Immune TTP: plasma here is not volume replacement, it is the treatment. It supplies the ADAMTS13 the patient lacks while the exchange removes the autoantibody and the ultra-large von Willebrand multimers.');
    reason.push('Cryoprecipitate-poor plasma is an acceptable alternative: it keeps the ADAMTS13 and carries less von Willebrand factor.');
  } else if (c === 'alf') {
    albuminPct = 0; plasmaPct = 100;
    reason.push('Acute liver failure: high-volume exchange with plasma is the regimen that worked. Larsen randomised 182 patients to 3 days of exchange at 8 to 12% of ideal body weight; hospital survival rose from 47.8% to 58.7%, hazard ratio 0.56 (95% CI 0.36 to 0.86).');
    reason.push('Albumin would strip what little clotting factor these patients still make.');
  } else if (c === 'amr') {
    reason.push('Antibody-mediated rejection: the target is donor-specific HLA antibody, so albumin is the replacement. Plasma adds no benefit and carries HLA antibody of its own.');
  } else if (c === 'hyperviscosity') {
    reason.push('Hyperviscosity from a monoclonal protein: albumin. IgM is 90% intravascular, so one exchange of 1 to 1.5 plasma volumes drops the viscosity sharply and takes the retinal and neurological signs with it.');
  } else {
    reason.push('Neurological indications (Guillain-Barre syndrome, myasthenic crisis, CIDP, neuromyelitis optica): albumin. The target is IgG, there is no factor to replace, and albumin avoids plasma-related lung injury and allergic reactions.');
  }
  if (c === 'dah' || bleeding) {
    albuminPct = Math.min(albuminPct, 70); plasmaPct = Math.max(plasmaPct, 30);
    reason.push('Alveolar haemorrhage or active bleeding: give the last 25 to 30% of the replacement as plasma, so the session ends with clotting factors in the circulation rather than without them.');
    tone = 'warn';
  }
  if (procedure24h && plasmaPct < 30) {
    albuminPct = Math.min(albuminPct, 70); plasmaPct = Math.max(plasmaPct, 30);
    reason.push('Biopsy or line placement within 24 h: either finish the exchange with plasma, or put the procedure before the exchange rather than after it.');
    tone = 'warn';
  }
  if (predictedFib < 100 && plasmaPct < 100) {
    albuminPct = Math.min(albuminPct, 60); plasmaPct = Math.max(plasmaPct, 40);
    reason.push(`Fibrinogen ${round(fib)} mg/dL falls to about ${predictedFib} mg/dL after ${round(pv, 1)} plasma volumes of albumin, because fibrinogen is wholly intravascular and follows the same exponential. Under 100 mg/dL is where bleeding starts.`);
    tone = tone === 'ok' ? 'warn' : tone;
  } else if (predictedFib < 150 && plasmaPct === 0) {
    reason.push(`Fibrinogen would fall to about ${predictedFib} mg/dL. Measure it before the next session rather than guessing.`);
  }
  if (dailyRun && plasmaPct < 100) {
    reason.push('Daily exchanges stack. Fibrinogen and factor XIII take 96 to 120 h to recover, so a Monday-to-Friday course never lets them return to baseline. Check fibrinogen before each run from the third onwards.');
  }
  if (albuminPct === 100) reason.push('Albumin costs no plasma exposure: no transfusion-related acute lung injury, no reaction to plasma proteins, no extra citrate from the bag.');
  const fluid = plasmaPct === 0 ? '5% albumin for the whole volume'
    : plasmaPct === 100 ? 'Plasma for the whole volume'
      : `${albuminPct}% albumin, then ${plasmaPct}% plasma at the end`;
  return { fluid, albuminPct, plasmaPct, reason, predictedFib, tone };
}

/* ═══════════════ 6. PLASMIC ═══════════════ */

export interface PlasmicIn {
  plt: number; creat: number; bili: number; retic: number; haptoUndetectable: boolean;
  cancer: boolean; transplant: boolean; inr: number; mcv: number;
}
export interface PlasmicItem { label: string; detail: string; met: boolean }
export interface PlasmicOut { score: number; items: PlasmicItem[]; band: 'low' | 'intermediate' | 'high'; bandLabel: string; probability: number; cohort: string; tone: Tone }

export function plasmicScore(i: PlasmicIn): PlasmicOut {
  const haemolysis = i.bili > 2 || i.retic > 2.5 || i.haptoUndetectable;
  const items: PlasmicItem[] = [
    { label: 'Platelets under 30 x10^9/L', detail: `${round(i.plt)} x10^9/L`, met: i.plt < 30 },
    { label: 'Creatinine under 2.0 mg/dL', detail: `${round(i.creat, 2)} mg/dL`, met: i.creat < 2 },
    { label: 'Haemolysis', detail: `bilirubin ${round(i.bili, 1)} mg/dL, reticulocytes ${round(i.retic, 1)}%, haptoglobin ${i.haptoUndetectable ? 'undetectable' : 'detectable'}`, met: haemolysis },
    { label: 'No active cancer in the past year', detail: i.cancer ? 'active cancer' : 'none', met: !i.cancer },
    { label: 'No solid organ or stem cell transplant', detail: i.transplant ? 'previous transplant' : 'none', met: !i.transplant },
    { label: 'INR under 1.5', detail: `${round(i.inr, 2)}`, met: i.inr < 1.5 },
    { label: 'MCV under 90 fL', detail: `${round(i.mcv)} fL`, met: i.mcv < 90 },
  ];
  const score = items.filter((x) => x.met).length;
  const band = score <= 4 ? 'low' : score === 5 ? 'intermediate' : 'high';
  return {
    score, items, band,
    probability: band === 'low' ? 0 : band === 'intermediate' ? 6 : 64,
    cohort: band === 'low' ? '0 of 49 patients' : band === 'intermediate' ? '2 of 34 patients' : '16 of 25 patients',
    bandLabel: band === 'low' ? 'Low risk, score 0 to 4' : band === 'intermediate' ? 'Intermediate risk, score 5' : 'High risk, score 6 to 7',
    tone: band === 'high' ? 'stop' : band === 'intermediate' ? 'warn' : 'info',
  };
}

/* ═══════════════ 7. the TTP course ═══════════════ */

export interface TtpIn { caplacizumab: boolean; steroid: boolean; rituximab: boolean; plt0: number; days: number }
export interface TtpDay { day: number; plt: number; ldh: number; adamts13: number }
export interface TtpOut {
  series: TtpDay[]; normDay: number; exacerbationPct: number; relapsePct: number;
  pexDays: number; hospitalDays: number; bleedPct: number; seriousBleedPct: number; notes: string[];
}

export function ttpCourse(i: TtpIn): TtpOut {
  const p0 = clamp(i.plt0, 5, 100);
  const days = clamp(Math.round(i.days), 7, 45);
  // HERCULES medians for time to platelet normalisation
  const normDay = i.caplacizumab ? 2.69 : 2.88;
  const tau = normDay / Math.log((250 - p0) / 100);
  // ADAMTS13 recovery shape only: rituximab shortens it, corticosteroid less so
  const a13tau = i.rituximab ? 10 : i.steroid ? 18 : 30;
  const series: TtpDay[] = [];
  for (let d = 0; d <= days; d++) {
    series.push({
      day: d,
      plt: round(p0 + (250 - p0) * (1 - Math.exp(-d / tau))),
      ldh: round(180 + 1200 * Math.exp(-d / (tau * 1.4))),
      adamts13: round(70 * (1 - Math.exp(-d / a13tau)), 1),
    });
  }
  const notes: string[] = [];
  notes.push(i.caplacizumab
    ? 'Caplacizumab blocks the A1 domain of von Willebrand factor, so platelets stop sticking to the multimers within hours. It does nothing to the autoantibody, which is why it is never given alone.'
    : 'Without caplacizumab the platelet count tracks only how fast exchange and immunosuppression clear the autoantibody, so the microthrombi keep forming while you wait.');
  if (!i.steroid) notes.push('No corticosteroid. ISTH makes adding a corticosteroid to exchange a STRONG recommendation, on very low certainty evidence: a strong recommendation on weak evidence is what you issue when the disease kills and the drug is cheap. This arm is below the standard of care.');
  if (!i.rituximab) notes.push('No rituximab. ADAMTS13 activity recovers more slowly, and activity that stays under 10% is what drives exacerbation and relapse.');
  if (i.caplacizumab) notes.push('Stopping caplacizumab while ADAMTS13 activity is still under 10 U/dL invites an exacerbation. The label allows up to 28 extra days of daily dosing for exactly that reason.');
  return {
    series, normDay,
    exacerbationPct: i.caplacizumab ? 4 : 38,
    relapsePct: i.caplacizumab ? 8 : 0,
    pexDays: i.caplacizumab ? 5.8 : 9.4,
    hospitalDays: i.caplacizumab ? 9.9 : 14.4,
    bleedPct: i.caplacizumab ? 65 : 48,
    seriousBleedPct: i.caplacizumab ? 11 : 1,
    notes,
  };
}

/* ═══════════════ 8. red cell exchange ═══════════════ */

export type RceMode = 'automated' | 'manual' | 'ihd';
export interface RceIn {
  sex: Sex; heightCm: number; weightKg: number; hct: number; hbs: number;
  targetHbs: number; targetHct: number; unitHct: number; unitVolume: number;
  mode: RceMode; cycleMlPerKg: number; depleteHct: number;
}
export interface RceOut {
  bvMl: number; rcvMl: number; fcr: number; rcVolumes: number; patientRcMl: number;
  donorRcMl: number; donorPackedMl: number; units: number; cycles: number;
  curve: { x: number; hbs: number }[]; savedUnits: number; tone: Tone; lines: string[];
}

export function rbcExchange(i: RceIn): RceOut {
  const hct = clamp(i.hct, 0.12, 0.5);
  const hbs = clamp(i.hbs, 5, 100);
  const targetHbs = clamp(i.targetHbs, 1, 95);
  const targetHct = clamp(i.targetHct, 0.18, 0.4);
  const unitHct = clamp(i.unitHct, 0.5, 0.85);
  const unitVolume = clamp(i.unitVolume, 200, 360);
  const bv = bloodVolume(i.sex, i.heightCm, clamp(i.weightKg, 3, 200)).ml;
  const rcv = bv * hct;
  const lines: string[] = [];
  if (targetHbs >= hbs) {
    return {
      bvMl: round(bv), rcvMl: round(rcv), fcr: 1, rcVolumes: 0, patientRcMl: 0, donorRcMl: 0,
      donorPackedMl: 0, units: 0, cycles: 0, curve: [{ x: 0, hbs }], savedUnits: 0, tone: 'info',
      lines: ['The target HbS already sits at or above the starting HbS, so there is nothing to exchange. Ask which job you are doing: a patient who needs red cell MASS (aplastic crisis, splenic sequestration) gets a simple transfusion, not an exchange.'],
    };
  }
  const fcr = targetHbs / hbs;
  const rcVolumes = -Math.log(fcr);
  const extraRc = (targetHct - hct) * bv;
  let patientRcMl = rcVolumes * rcv;
  let donorRcMl = patientRcMl + extraRc;
  let cycles = 0;
  let savedUnits = 0;

  if (i.mode === 'manual') {
    const v = clamp(i.cycleMlPerKg, 5, 10) * clamp(i.weightKg, 3, 200);
    const rPerCycle = clamp(v / bv, 0.01, 0.4);
    cycles = clamp(Math.ceil(Math.log(fcr) / Math.log(1 - rPerCycle)), 1, 200);
    patientRcMl = cycles * rPerCycle * rcv;
    donorRcMl = patientRcMl + extraRc;
    lines.push(`Manual exchange moves ${round(clamp(i.cycleMlPerKg, 5, 10))} mL/kg (${round(v)} mL) out and back per cycle, which is ${round(rPerCycle * 100, 1)}% of the blood volume each time. Reaching an FCR of ${round(fcr, 3)} takes ${cycles} cycles.`);
    lines.push('The arithmetic comes out close to the machine. What manual exchange costs is time and a swinging haematocrit, because the patient is hypovolaemic or hypervolaemic between the two halves of every cycle. It needs no apheresis machine and no large-bore access, which is why it still has a place in a district hospital and in a small child.');
  } else if (i.mode === 'ihd') {
    const dep = clamp(i.depleteHct, 0.15, Math.max(0.16, hct - 0.02));
    const fcrAfterDepletion = dep / hct;
    const plain = rcVolumes * rcv + extraRc;
    if (fcrAfterDepletion <= fcr) {
      patientRcMl = (hct - dep) * bv;
      donorRcMl = Math.max(0, (targetHct - dep) * bv);
      lines.push('The depletion phase alone takes the HbS past the target, so the exchange phase only has to put the haematocrit back.');
    } else {
      const remaining = -Math.log(fcr / fcrAfterDepletion);
      const depletedRcv = dep * bv;
      patientRcMl = (hct - dep) * bv + remaining * depletedRcv;
      donorRcMl = remaining * depletedRcv + (targetHct - dep) * bv;
    }
    savedUnits = Math.max(0, (plain - donorRcMl) / (unitVolume * unitHct));
    lines.push(`Isovolaemic haemodilution first: red cells out, albumin or saline in, haematocrit down from ${round(hct * 100)}% to ${round(dep * 100)}%. Those are the patient's own cells, removed with no donor exposure at all, so the exchange that follows starts from a smaller red cell mass.`);
    lines.push(`That saves about ${round(savedUnits, 1)} units against a straight exchange. It is not free: the haematocrit dips mid-procedure, so it suits a stable chronic patient, not one with acute chest syndrome and a falling saturation.`);
  } else {
    lines.push(`Automated exchange holds the haematocrit steady from start to finish. The machine is set by FCR, not by HbS: FCR = target HbS / starting HbS = ${round(targetHbs)} / ${round(hbs)} = ${round(fcr, 3)}.`);
    lines.push(`Red cell volumes to exchange = -ln(FCR) = ${round(rcVolumes, 3)}. Multiply by the patient's red cell volume (${round(rcv)} mL) for ${round(patientRcMl)} mL of the patient's own cells, then divide by the unit haematocrit for the packed volume to order.`);
  }
  const donorPackedMl = Math.max(0, donorRcMl) / unitHct;
  const curve: { x: number; hbs: number }[] = [];
  const maxX = Math.max(0.2, rcVolumes * 1.4);
  for (let k = 0; k <= 40; k++) {
    const x = (maxX * k) / 40;
    curve.push({ x: round(x, 3), hbs: round(hbs * Math.exp(-x), 1) });
  }
  if (targetHct > hct + 0.05) lines.push(`The target haematocrit (${round(targetHct * 100)}%) sits well above the starting ${round(hct * 100)}%, so this procedure adds red cell mass and iron as well as diluting HbS. Keep the end haematocrit at or below 33% in sickle cell disease, and never above 36%.`);
  return {
    bvMl: round(bv), rcvMl: round(rcv), fcr: round(fcr, 3), rcVolumes: round(rcVolumes, 3),
    patientRcMl: round(patientRcMl), donorRcMl: round(Math.max(0, donorRcMl)), donorPackedMl: round(donorPackedMl),
    units: round(donorPackedMl / unitVolume, 1), cycles, curve, savedUnits: round(savedUnits, 1),
    tone: targetHct > 0.33 ? 'warn' : 'ok', lines,
  };
}

/* ═══════════════ 9. leukostasis ═══════════════ */

export type LeukDisease = 'aml' | 'all' | 'cml' | 'cll';
export type LeukSymptom = 'none' | 'pulmonary' | 'neuro' | 'both';
export interface LeukOut { risk: string; tone: Tone; actions: string[]; evidence: string[] }

export function leukoCheck(wbc: number, disease: LeukDisease, symptom: LeukSymptom, blastPct: number): LeukOut {
  const w = clamp(wbc, 1, 600);
  const blasts = (w * clamp(blastPct, 0, 100)) / 100;
  const hyper = w > 100;
  const acute = disease === 'aml' || disease === 'all';
  const symptomatic = symptom !== 'none';
  const actions: string[] = [];
  const evidence: string[] = [];
  let risk: string;
  let tone: Tone;
  if (symptomatic && hyper && acute) {
    risk = 'Leukostasis is the likely diagnosis: hyperleukocytosis with organ symptoms in an acute leukaemia.';
    tone = 'stop';
  } else if (symptomatic) {
    risk = 'Symptoms are present but the count or the lineage fits leukostasis poorly. Look for another cause first: pneumonia, pulmonary haemorrhage, intracranial bleed, tumour lysis, sepsis.';
    tone = 'warn';
  } else if (hyper) {
    risk = 'Hyperleukocytosis with no symptoms. Hyperleukocytosis is a laboratory finding; leukostasis is a clinical syndrome. This patient has the first and not the second.';
    tone = 'warn';
  } else {
    risk = 'Neither hyperleukocytosis nor organ symptoms.';
    tone = 'ok';
  }
  actions.push('Start leukaemia-directed treatment now. Nothing the machine does changes the disease; cytoreduction does.');
  actions.push('Hydrate, start a hypouricaemic agent, and watch for tumour lysis, which apheresis does not prevent.');
  actions.push('Hold red cell transfusion until the count falls, unless the patient is unstable: adding red cells raises whole blood viscosity while the white cell mass is still high. Platelets do not raise viscosity and are not withheld.');
  if (symptomatic && hyper && acute) actions.push('Leukocytapheresis is a defensible adjunct here, and only here, and only if it does not delay chemotherapy by so much as an hour.');
  else actions.push('Leukocytapheresis is not indicated. Treating a number rather than a patient is the commonest misuse of this procedure.');
  if (disease === 'cml' || disease === 'cll') actions.push('Chronic leukaemias tolerate much higher counts: their cells are smaller and more deformable than myeloid blasts, so leukostasis is uncommon even well above 100 x10^9/L. The classic exception is leukapheresis in pregnancy, which buys time while cytotoxic drugs are avoided.');
  evidence.push('ASFA puts leukocytapheresis for hyperleukocytosis in category III with grade 2B, downgraded from category II in the eighth edition. Category III means the role is not established and each decision is individualised.');
  evidence.push('A meta-analysis of 13 studies and 1743 patients with AML and a white cell count above 100 x10^9/L found a risk ratio for early death of 0.88 (95% CI 0.69 to 1.13, P = 0.321) with leukapheresis. The authors argue against routine use, especially where it delays chemotherapy.');
  evidence.push(`This patient: white cells ${round(w)} x10^9/L, blast count about ${round(blasts)} x10^9/L. Hyperleukocytosis is defined at more than 100 x10^9/L.`);
  return { risk, tone, actions, evidence };
}

/* ═══════════════ 10. CD34 collection ═══════════════ */

export interface Cd34Out { yieldPerKg: number; pctOfTarget: number; litresNeeded: number; tbvMultiples: number; secondDay: boolean; tone: Tone; lines: string[] }

export function cd34Collection(pbCd34: number, litres: number, cePct: number, weightKg: number, targetPerKg: number, heightCm: number, sex: Sex): Cd34Out {
  const conc = clamp(pbCd34, 0, 300);
  const v = clamp(litres, 1, 30);
  const ce = clamp(cePct, 20, 100) / 100;
  const w = clamp(weightKg, 3, 200);
  const target = clamp(targetPerKg, 1, 10);
  const yieldPerKg = (conc * v * ce) / w;
  const litresNeeded = conc * ce > 0 ? (target * w) / (conc * ce) : 99;
  const bv = bloodVolume(sex, heightCm, w).ml;
  const lines: string[] = [];
  lines.push(`Yield (x10^6/kg) = peripheral CD34 per microlitre x litres processed x collection efficiency / weight = ${round(conc)} x ${round(v, 1)} x ${round(ce, 2)} / ${round(w)} = ${round(yieldPerKg, 2)}. The units cancel because a litre holds 10^6 microlitres.`);
  if (conc < 10) lines.push('A peripheral CD34 count under 10 per microlitre predicts a poor collection. Add plerixafor or re-mobilise rather than spending a day on the machine for a product nobody can use.');
  else if (conc < 20) lines.push('10 to 20 CD34 per microlitre is the usual cut-off band for an effective collection: expect large-volume leukapheresis, a second day, or both.');
  lines.push(`Processing ${round(v, 1)} L is ${round((v * 1000) / bv, 1)} times this patient's blood volume. Large-volume leukapheresis means at least 3 blood volumes; published series report a median of 5.4.`);
  if (yieldPerKg < target) lines.push(`To reach ${round(target, 1)} x10^6/kg at this peripheral count and this efficiency you would have to process about ${round(litresNeeded, 1)} L.`);
  else lines.push('Target met in one procedure. Stop: collecting far beyond the target costs the donor citrate and time for no benefit to the recipient.');
  return {
    yieldPerKg: round(yieldPerKg, 2),
    pctOfTarget: round((yieldPerKg / target) * 100),
    litresNeeded: round(litresNeeded, 1),
    tbvMultiples: round((v * 1000) / bv, 1),
    secondDay: yieldPerKg < target,
    tone: yieldPerKg >= target ? 'ok' : yieldPerKg >= 2 ? 'warn' : 'stop',
    lines,
  };
}

/* ═══════════════ 11. the indication catalogue ═══════════════ */

export interface Indication {
  id: string; name: string; keys: string; procedure: string; category: 'I' | 'II' | 'III' | 'IV';
  grade: string; volume: string; frequency: string; fluid: string; sessions: string;
  evidence: string; src: string[]; prescriptionVerified: boolean;
}

const GEN_V = '1 to 1.5 plasma volumes';
const GEN_F = 'daily or every other day';

export const INDICATIONS: Indication[] = [
  { id: 'ttp', name: 'Thrombotic thrombocytopenic purpura, immune', keys: 'ttp thrombotic thrombocytopenic purpura adamts13 microangiopathy schistocyte', procedure: 'Plasma exchange', category: 'I', grade: '1A', volume: GEN_V, frequency: 'daily', fluid: 'plasma, or cryoprecipitate-poor plasma', sessions: 'until platelets stay above 150 x10^9/L for 2 days with a falling LDH', evidence: 'The strongest plasma exchange indication there is. Exchange plus a corticosteroid plus caplacizumab is current first-line care; exchange alone is not.', src: ['ap-asfa9', 'ap-isth-ttp'], prescriptionVerified: false },
  { id: 'gbs', name: 'Guillain-Barre syndrome', keys: 'guillain barre aidp ascending paralysis acute inflammatory demyelinating polyradiculoneuropathy', procedure: 'Plasma exchange or immunoadsorption', category: 'I', grade: '1A exchange, 1B immunoadsorption', volume: '1 to 1.5 plasma volumes, up to 3 for immunoadsorption', frequency: 'daily or every other day', fluid: 'albumin or plasma; immunoadsorption needs none', sessions: 'usually 5 over 1 to 2 weeks', evidence: 'Exchange and immunoglobulin are equivalent, and giving both adds nothing. The ninth edition states there are insufficient data on exchange after immunoglobulin has failed.', src: ['ap-asfa9'], prescriptionVerified: true },
  { id: 'mg', name: 'Myasthenia gravis', keys: 'myasthenia gravis crisis acetylcholine receptor musk thymectomy', procedure: 'Plasma exchange', category: 'I', grade: '1B acute, II 2B long term', volume: GEN_V, frequency: GEN_F, fluid: 'albumin', sessions: '5 over 1 to 2 weeks', evidence: 'Category I grade 1B for acute short-term treatment of moderate to severe disease; long-term maintenance drops to category II grade 2B. Exchange acts faster than immunoglobulin, which is what matters in a crisis.', src: ['ap-asfa9'], prescriptionVerified: false },
  { id: 'cidp', name: 'Chronic inflammatory demyelinating polyradiculoneuropathy', keys: 'cidp chronic inflammatory demyelinating polyradiculoneuropathy', procedure: 'Plasma exchange', category: 'I', grade: '1B', volume: GEN_V, frequency: '2 to 3 times a week at first', fluid: 'albumin', sessions: 'then stretched to the longest interval that holds function', evidence: 'Exchange, immunoglobulin and corticosteroid are all first line here; the choice turns on access, cost and response, not on evidence ranking.', src: ['ap-asfa9'], prescriptionVerified: false },
  { id: 'nmosd', name: 'Neuromyelitis optica spectrum disorder, acute attack', keys: 'nmosd neuromyelitis optica aquaporin devic mog transverse myelitis', procedure: 'Plasma exchange or immunoadsorption', category: 'II', grade: '1B exchange, 1C immunoadsorption', volume: GEN_V, frequency: GEN_F, fluid: 'albumin', sessions: '5 to 7; maintenance is category III grade 2C', evidence: 'Second line after high-dose steroid, and the earlier in the attack it starts the better the recovery.', src: ['ap-asfa9'], prescriptionVerified: false },
  { id: 'encephalitis', name: 'Autoimmune encephalitis, NMDA receptor antibody', keys: 'autoimmune encephalitis nmda receptor antibody seizure psychiatric teratoma', procedure: 'Plasma exchange', category: 'I', grade: '1C', volume: GEN_V, frequency: 'every other day', fluid: 'albumin', sessions: '5 to 6, with immunosuppression and a tumour search', evidence: 'Category I on low-quality evidence: the recommendation is strong because the disease is treatable and the alternative is months in intensive care.', src: ['ap-asfa9'], prescriptionVerified: false },
  { id: 'alzheimer', name: 'Alzheimer disease', keys: 'alzheimer dementia ambar albumin amyloid cognitive', procedure: 'Plasma exchange with albumin replacement', category: 'III', grade: '2B', volume: 'conventional weekly, then low-volume monthly', frequency: '6 weekly procedures then 12 monthly', fluid: 'albumin, with or without immunoglobulin', sessions: '14 months in the trial', evidence: 'A new ninth-edition fact sheet. AMBAR randomised 347 patients: the daily-living score declined 52% less (P = 0.03), the cognitive score 66% less but missing significance (P = 0.06), and only the moderate subgroup gained on both.', src: ['ap-asfa9', 'ap-ambar'], prescriptionVerified: true },
  { id: 'antigbm', name: 'Anti-glomerular basement membrane disease', keys: 'goodpasture anti gbm glomerular basement membrane alveolar haemorrhage haemoptysis', procedure: 'Plasma exchange', category: 'I', grade: '1C with alveolar haemorrhage, 1B if dialysis-independent; III 2B if dialysis-dependent with no haemorrhage', volume: GEN_V, frequency: GEN_F, fluid: 'albumin, switching to plasma after a biopsy or with alveolar haemorrhage', sessions: '10 to 20 days, or until antibody is undetectable', evidence: 'The antibody is pathogenic and the illness monophasic, so removing it works. A dialysis-dependent patient with no lung bleeding has little kidney left to save, which is why that sub-line falls to category III.', src: ['ap-asfa9'], prescriptionVerified: false },
  { id: 'anca', name: 'ANCA-associated vasculitis', keys: 'anca vasculitis granulomatosis polyangiitis microscopic eosinophilic pexivas', procedure: 'Plasma exchange', category: 'III', grade: '1B for granulomatosis and microscopic polyangiitis, 2C for eosinophilic granulomatosis', volume: '60 mL/kg of albumin in the trial', frequency: '7 exchanges within 14 days in the trial', fluid: 'albumin', sessions: '7', evidence: 'PEXIVAS randomised 704 patients: death or end-stage kidney disease in 28.4% with exchange against 31.0% without, hazard ratio 0.86 (95% CI 0.65 to 1.13, P = 0.27). That one trial moved the indication out of category I.', src: ['ap-asfa9', 'ap-pexivas'], prescriptionVerified: true },
  { id: 'ahus-fh', name: 'Atypical haemolytic uraemic syndrome, factor H autoantibody', keys: 'ahus atypical haemolytic uraemic syndrome complement factor h autoantibody eculizumab', procedure: 'Plasma exchange', category: 'I', grade: '2C', volume: GEN_V, frequency: 'daily', fluid: 'plasma', sessions: 'until the antibody falls and platelets recover; a complement inhibitor has largely replaced it', evidence: 'Category I but only grade 2C. Where the lesion is a complement gene mutation rather than an autoantibody the category drops to III: a complement inhibitor treats the cause and exchange does not.', src: ['ap-asfa9'], prescriptionVerified: false },
  { id: 'fsgs', name: 'Focal segmental glomerulosclerosis recurring in a transplant', keys: 'fsgs focal segmental glomerulosclerosis recurrence transplant proteinuria permeability factor', procedure: 'Plasma exchange or lipoprotein apheresis', category: 'I', grade: '1B', volume: GEN_V, frequency: 'daily or every other day, then tapered', fluid: 'albumin', sessions: '6 to 9, extended by response', evidence: 'Recurrence within hours to days of transplant implicates a circulating permeability factor, and removing it reduces proteinuria. Native-kidney disease is a different, much weaker indication.', src: ['ap-asfa9'], prescriptionVerified: false },
  { id: 'amr', name: 'Antibody-mediated rejection of a kidney transplant', keys: 'antibody mediated rejection kidney transplant donor specific hla desensitisation abo incompatible', procedure: 'Plasma exchange', category: 'I', grade: '1B ABO-compatible; II 1B for rejection in an ABO-incompatible graft', volume: GEN_V, frequency: GEN_F, fluid: 'albumin, with plasma at the end around a biopsy', sessions: '5 to 6, with immunoglobulin and often rituximab', evidence: 'Desensitisation before a living-donor transplant is also category I grade 1B, ABO-compatible or not.', src: ['ap-asfa9'], prescriptionVerified: false },
  { id: 'hyperviscosity', name: 'Hyperviscosity from a monoclonal gammopathy', keys: 'hyperviscosity waldenstrom macroglobulinaemia igm myeloma retinal sausage', procedure: 'Plasma exchange', category: 'I', grade: '1B symptomatic, 1C before rituximab', volume: GEN_V, frequency: 'daily until symptoms clear', fluid: 'albumin', sessions: '1 to 3 usually', evidence: 'IgM is 90% intravascular, so one exchange removes most of what is circulating and the retinal and neurological signs clear fast. Prophylaxis before rituximab covers the IgM flare.', src: ['ap-asfa9'], prescriptionVerified: false },
  { id: 'alf', name: 'Acute liver failure', keys: 'acute liver failure hepatic encephalopathy high volume plasma exchange paracetamol', procedure: 'High-volume plasma exchange', category: 'I', grade: '1A high-volume, III 2B standard volume', volume: '8 to 12% of ideal body weight', frequency: 'daily for 3 days', fluid: 'plasma', sessions: '3', evidence: 'Larsen randomised 182 patients: hospital survival 58.7% against 47.8%, hazard ratio 0.56 (95% CI 0.36 to 0.86, P = 0.0083). No benefit in those who went on to transplant, so it is a bridge for those who will not get one.', src: ['ap-asfa9', 'ap-larsen'], prescriptionVerified: true },
  { id: 'wilson', name: 'Wilson disease, fulminant', keys: 'wilson disease copper fulminant haemolysis kayser fleischer ceruloplasmin', procedure: 'Plasma exchange', category: 'I', grade: '1C', volume: GEN_V, frequency: 'daily', fluid: 'plasma or albumin', sessions: 'until copper falls and haemolysis stops, as a bridge to transplant', evidence: 'Free copper released from a necrotic liver causes Coombs-negative haemolysis and renal failure. Exchange removes albumin-bound copper far faster than any chelator.', src: ['ap-asfa9'], prescriptionVerified: false },
  { id: 'htg', name: 'Severe hypertriglyceridaemic pancreatitis', keys: 'hypertriglyceridaemia triglyceride pancreatitis chylomicron lipaemia', procedure: 'Plasma exchange or lipoprotein apheresis', category: 'III', grade: '1C for the acute episode, 2C to prevent relapse', volume: GEN_V, frequency: 'once, repeated by triglyceride level', fluid: 'albumin', sessions: '1 to 2', evidence: 'Category III despite a strong-looking grade. Triglycerides fall fast on insulin, fasting and fluids alone, and no trial has shown that removing them mechanically changes the course.', src: ['ap-asfa9'], prescriptionVerified: false },
  { id: 'scd-stroke', name: 'Sickle cell disease, acute stroke', keys: 'sickle cell stroke red cell exchange hbs acute chest syndrome', procedure: 'Red cell exchange', category: 'I', grade: '1C', volume: 'set by FCR to an HbS of 30% or less', frequency: 'once, repeated if the HbS climbs', fluid: 'red cells', sessions: '1, then a chronic programme', evidence: 'Chronic exchange for stroke prophylaxis is category I grade 1A, the strongest red cell exchange indication there is. Severe acute chest syndrome is category II grade 1C, and other acute complications fall to category III.', src: ['ap-asfa9'], prescriptionVerified: false },
  { id: 'babesia', name: 'Babesiosis, severe', keys: 'babesiosis babesia parasitaemia tick haemolysis asplenia', procedure: 'Red cell exchange', category: 'III', grade: '2C', volume: 'to a parasitaemia under 5%', frequency: 'once', fluid: 'red cells', sessions: '1', evidence: 'Downgraded from category II in the ninth edition. CDC uses it with parasitaemia above 10%, or with moderate parasitaemia plus severe haemolysis or failing lungs, kidneys or liver.', src: ['ap-asfa9', 'ap-cdc-babesia'], prescriptionVerified: false },
  { id: 'malaria', name: 'Malaria, severe', keys: 'malaria falciparum parasitaemia artesunate exchange transfusion', procedure: 'Red cell exchange', category: 'III', grade: '2B', volume: 'historically to a parasitaemia under 5%', frequency: 'once', fluid: 'red cells', sessions: '1', evidence: 'CDC does not recommend exchange transfusion in severe malaria: it has not been shown to be effective, and intravenous artesunate clears parasites rapidly on its own.', src: ['ap-asfa9', 'ap-cdc-malaria'], prescriptionVerified: false },
  { id: 'leuko', name: 'Hyperleukocytosis', keys: 'hyperleukocytosis leukostasis leukapheresis blast white cell leukaemia', procedure: 'Leukocytapheresis', category: 'III', grade: '2B', volume: '1.5 to 2 blood volumes', frequency: 'once, repeated by count and symptoms', fluid: 'none, cells are removed', sessions: '1 to 2', evidence: 'Downgraded from category II. A meta-analysis of 1743 patients found a risk ratio for early death of 0.88 (95% CI 0.69 to 1.13). Chemotherapy is the treatment.', src: ['ap-asfa9', 'ap-leuko-meta'], prescriptionVerified: false },
  { id: 'thrombocytosis', name: 'Thrombocytosis', keys: 'thrombocytosis thrombocytapheresis platelet essential thrombocythaemia myeloproliferative', procedure: 'Thrombocytapheresis', category: 'II', grade: '2C symptomatic, III 2C prophylactic', volume: '1.5 to 2 blood volumes', frequency: 'once, repeated by count', fluid: 'none, cells are removed', sessions: '1 to 2, alongside cytoreduction', evidence: 'Only for thrombosis or bleeding that is actually happening. A platelet count on its own is not an indication, and apheresis does nothing to the clone.', src: ['ap-asfa9'], prescriptionVerified: false },
  { id: 'ctcl', name: 'Erythrodermic cutaneous T-cell lymphoma', keys: 'cutaneous t cell lymphoma mycosis fungoides sezary photopheresis ecp erythrodermic', procedure: 'Extracorporeal photopheresis', category: 'I', grade: '1B', volume: 'buffy coat from 1.5 to 2 blood volumes', frequency: 'two procedures on consecutive days, repeated every 2 to 4 weeks', fluid: 'none, the cells are returned', sessions: 'months; response judged at 3 to 6 months', evidence: 'The only category I indication for photopheresis. Mononuclear cells meet 8-methoxypsoralen and ultraviolet A, then go back; the apoptotic cells provoke a response against the malignant clone.', src: ['ap-asfa9'], prescriptionVerified: false },
  { id: 'gvhd', name: 'Chronic graft-versus-host disease', keys: 'graft versus host disease gvhd photopheresis ecp steroid refractory skin', procedure: 'Extracorporeal photopheresis', category: 'II', grade: '1B', volume: 'buffy coat from 1.5 to 2 blood volumes', frequency: 'two procedures on consecutive days, weekly then tapered', fluid: 'none, the cells are returned', sessions: 'at least 3 months before judging', evidence: 'Second line for steroid-refractory or steroid-dependent disease. Its appeal is that it spares further immunosuppression in a patient already at risk of infection.', src: ['ap-asfa9'], prescriptionVerified: false },
  { id: 'fh', name: 'Familial hypercholesterolaemia', keys: 'familial hypercholesterolaemia ldl lipoprotein apheresis lipoprotein(a) homozygous heterozygous', procedure: 'Lipoprotein apheresis', category: 'I', grade: '1A homozygotes, II 1A heterozygotes', volume: 'equivalent of 1 to 1.5 plasma volumes', frequency: 'weekly or every 2 weeks', fluid: 'none, selective adsorption', sessions: 'lifelong', evidence: 'US thresholds: LDL above 500 mg/dL in homozygotes, above 300 mg/dL in heterozygotes with no vascular disease, and 100 mg/dL or more with established coronary or peripheral disease, all on maximal drug therapy. Each session drops LDL and Lp(a) by 50 to 85%, rebounding over 8 to 13 days.', src: ['ap-asfa9', 'ap-lipid'], prescriptionVerified: true },
  { id: 'vitt', name: 'Vaccine-induced immune thrombotic thrombocytopenia', keys: 'vitt vaccine induced immune thrombotic thrombocytopenia pf4 heparin thrombosis', procedure: 'Plasma exchange', category: 'III', grade: '2C', volume: GEN_V, frequency: 'daily', fluid: 'plasma or albumin', sessions: 'for refractory disease, alongside immunoglobulin and a non-heparin anticoagulant', evidence: 'A new ninth-edition fact sheet. First-line treatment is high-dose immunoglobulin plus a non-heparin anticoagulant; exchange is for the patient who does not respond.', src: ['ap-asfa9'], prescriptionVerified: false },
];

export function findIndications(q: string): Indication[] {
  const s = q.trim().toLowerCase();
  if (!s) return INDICATIONS;
  return INDICATIONS.filter((x) => x.name.toLowerCase().includes(s) || x.keys.includes(s) || x.category.toLowerCase() === s);
}

/* ═══════════════ self-tests ═══════════════ */

const t1 = tpeCircuit({ sex: 'male', heightCm: 175, weightKg: 70, hct: 0.4, pv: 1, inletFlow: 60, acRatio: 12, separator: 'centrifugal' });
const t2 = rbcExchange({ sex: 'male', heightCm: 178, weightKg: 70, hct: 0.3, hbs: 90, targetHbs: 30, targetHct: 0.3, unitHct: 0.6, unitVolume: 300, mode: 'automated', cycleMlPerKg: 8, depleteHct: 0.22 });
const t3 = plasmicScore({ plt: 18, creat: 1.1, bili: 3.2, retic: 4, haptoUndetectable: true, cancer: false, transplant: false, inr: 1.2, mcv: 88 });
const t4 = cd34Collection(40, 15, 55, 70, 5, 175, 'male');
const t5 = citrateWatch(1, 'normal', 'none', false);

export const TESTS: SelfTest[] = [
  ['Nadler blood volume, 1.75 m and 70 kg man, mL', nadlerBloodVolume('male', 175, 70), 4823, 3],
  ['Bedside plasma volume, 70 kg at haematocrit 0.40, mL', bedsidePlasmaVolume(70, 0.4), 2730, 1],
  ['Fraction remaining after 1.0 plasma volume', fractionRemaining(1), 0.3679, 0.001],
  ['Fraction remaining after 1.5 plasma volumes', fractionRemaining(1.5), 0.2231, 0.001],
  ['Per cent removed after 2.0 plasma volumes', percentRemoved(2), 86.47, 0.05],
  ['Plasma volume from Nadler at haematocrit 0.40, mL', t1.epvMl, 2894, 3],
  ['Citrate load, 60 mL/min at 12:1 in a 70 kg adult, mg/kg/min', t1.citrateRate, 1.52, 0.02],
  ['Extracorporeal share of a 180 mL circuit in that adult, %', t1.ecvPct, 3.7, 0.1],
  ['Red cell exchange, HbS 90 to 30%: fraction of cells remaining', t2.fcr, 0.333, 0.001],
  ['Red cell volumes to exchange for that FCR', t2.rcVolumes, 1.099, 0.002],
  ['Donor packed volume for that exchange at unit haematocrit 0.60, mL', t2.donorPackedMl, 2707, 15],
  ['Units needed for that exchange, 300 mL units', t2.units, 9, 0.2],
  ['PLASMIC worked case total', t3.score, 7, 0],
  ['PLASMIC high band: probability of severe ADAMTS13 deficiency, %', t3.probability, 64, 0],
  ['CD34 yield, 40 per microlitre, 15 L, 55%, 70 kg, x10^6/kg', t4.yieldPerKg, 4.71, 0.02],
  ['Litres to process for 5 x10^6/kg at that count and efficiency', t4.litresNeeded, 15.9, 0.1],
  ['Ionised calcium at a citrate load of 1.0 mg/kg/min, mmol/L', t5.ica, 0.94, 0.01],
  ['Sessions of 1.5 plasma volumes to take IgG to 15% of baseline', sessionsToTarget('igg', 1.5, 1, 15), 2, 0],
];
