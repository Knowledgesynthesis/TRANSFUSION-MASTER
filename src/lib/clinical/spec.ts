import type { SelfTest } from './types';

/* ═══════════════════════════════════════════════════════════════════════
   Sickle cell disease, thalassaemia with iron chelation, and transfusion
   around transplantation.
   Every constant is checked in transfusion-work/verified-spec.md.
   Pure functions only: no React, no unseeded randomness.
   ═══════════════════════════════════════════════════════════════════════ */

export function clamp(v: number, lo: number, hi: number) {
  return Number.isFinite(v) ? (v < lo ? lo : v > hi ? hi : v) : lo;
}
const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;

/** Haemoglobin in g/dL from haematocrit as a fraction (Hb = Hct / 3). */
export const hbFromHct = (hct: number) => (hct * 100) / 3;
export const hctFromHb = (hb: number) => (hb * 3) / 100;

/** Blood volume in mL/kg by age. Neonatal and infant values matter in this domain. */
export function bloodVolumePerKg(ageYears: number) {
  if (ageYears < 0.08) return 85;
  if (ageYears < 1) return 80;
  if (ageYears < 12) return 75;
  return 70;
}

/* ═════════════════════ 1. SICKLE CELL DISEASE ═════════════════════ */

export type Genotype = 'ss' | 'sb0' | 'sc' | 'sbplus';
export const GENOTYPES: { v: Genotype; l: string; note: string }[] = [
  { v: 'ss', l: 'HbSS', note: 'Sickle cell anaemia. The baseline haemoglobin is usually 6 to 9 g/dL, so there is room under the ceiling to transfuse.' },
  { v: 'sb0', l: 'HbS/beta-0', note: 'Behaves like HbSS: no HbA is made, so the stroke and chest syndrome trials apply directly.' },
  { v: 'sc', l: 'HbSC', note: 'The baseline haemoglobin is often 10 to 12 g/dL. Simple transfusion raises viscosity with little dilution of HbS, so exchange is usually the only safe way to transfuse.' },
  { v: 'sbplus', l: 'HbS/beta-plus', note: 'Some HbA is made and the baseline haemoglobin is higher. Treat it like HbSC when choosing simple against exchange.' },
];
/** Genotypes in which the baseline haemoglobin is usually high, so simple transfusion has no room. */
export const isHighHbGenotype = (g: Genotype) => g === 'sc' || g === 'sbplus';

export type Scenario =
  | 'stroke' | 'tcd-abnormal' | 'tcd-conditional' | 'sci'
  | 'acs-severe' | 'acs-moderate' | 'aplastic' | 'sequestration' | 'mof'
  | 'surgery' | 'pregnancy' | 'pain' | 'priapism' | 'steady' | 'pre-gene';

export const SCENARIOS: { v: Scenario; l: string; group: string }[] = [
  { v: 'stroke', l: 'Acute ischaemic stroke', group: 'Brain' },
  { v: 'tcd-abnormal', l: 'Abnormal transcranial Doppler', group: 'Brain' },
  { v: 'tcd-conditional', l: 'Conditional transcranial Doppler', group: 'Brain' },
  { v: 'sci', l: 'Silent cerebral infarct on MRI', group: 'Brain' },
  { v: 'acs-severe', l: 'Acute chest syndrome, severe', group: 'Acute' },
  { v: 'acs-moderate', l: 'Acute chest syndrome, moderate', group: 'Acute' },
  { v: 'aplastic', l: 'Aplastic crisis (parvovirus B19)', group: 'Acute' },
  { v: 'sequestration', l: 'Acute splenic sequestration', group: 'Acute' },
  { v: 'mof', l: 'Multisystem organ failure', group: 'Acute' },
  { v: 'surgery', l: 'Surgery, general anaesthesia over 1 hour', group: 'Planned' },
  { v: 'pregnancy', l: 'Pregnancy, no other complication', group: 'Planned' },
  { v: 'pre-gene', l: 'Before gene therapy or transplant collection', group: 'Planned' },
  { v: 'pain', l: 'Uncomplicated vaso-occlusive pain', group: 'Not an indication' },
  { v: 'priapism', l: 'Priapism alone', group: 'Not an indication' },
  { v: 'steady', l: 'Steady-state anaemia, no symptoms', group: 'Not an indication' },
];

export type Mode = 'none' | 'simple' | 'exchange' | 'either';
export type Tone = 'ok' | 'warn' | 'stop' | 'info';

export interface ScdInput {
  scenario: Scenario;
  hb: number;        // g/dL
  hbs: number;       // % of total haemoglobin
  genotype: Genotype;
  spo2: number;      // % on supplemental oxygen where one is running
  ageYears: number;
  chronic: boolean;  // already on a chronic transfusion programme
}

export interface ScdPlan {
  transfuse: boolean;
  mode: Mode;
  modeLabel: string;
  hbTarget: string;
  hbsTarget: string;
  volume: string;
  matching: string;
  reasons: string[];
  evidence: string;
  tone: Tone;
  src: string[];
  ceilingWarning?: string;
}

/** The ceiling rule: do not push the haemoglobin above 10 g/dL with simple transfusion
 *  unless the patient is already chronically transfused or the HbS is already low. */
export function ceilingCheck(hb: number, hbs: number, chronic: boolean, mode: Mode) {
  if (mode !== 'simple' && mode !== 'either') return undefined;
  if (chronic || hbs < 30) return undefined;
  if (hb >= 10) return 'Haemoglobin is already 10 g/dL or more with HbS at or above 30%. Simple transfusion here only raises viscosity: exchange, or do not transfuse.';
  if (hb >= 9) return 'One adult unit raises the haemoglobin about 1 g/dL. From this starting point a second unit crosses the 10 g/dL ceiling, so give one unit and re-measure.';
  return undefined;
}

/** How many adult units of simple transfusion fit under the 10 g/dL ceiling. */
export function unitsUnderCeiling(hb: number, ceiling = 10) {
  return Math.max(0, Math.floor((ceiling - clamp(hb, 2, 16)) / 1));
}

const MATCH_MIN = 'Rh (C, E, or C/c and E/e) and K matched, sickle-negative, leukoreduced. Extend to Jka/Jkb, Fya/Fyb and S/s once the patient is alloimmunised or on a chronic programme.';

export function scdPlan(i: ScdInput): ScdPlan {
  const hb = clamp(i.hb, 2, 16);
  const hbs = clamp(i.hbs, 0, 100);
  const high = isHighHbGenotype(i.genotype);
  const units = unitsUnderCeiling(hb);

  const out = (p: Omit<ScdPlan, 'matching' | 'modeLabel' | 'ceilingWarning'>): ScdPlan => ({
    ...p,
    matching: MATCH_MIN,
    modeLabel: p.mode === 'none' ? 'Do not transfuse' : p.mode === 'either' ? 'Simple or exchange' : p.mode === 'exchange' ? 'Red cell exchange' : 'Simple transfusion',
    ceilingWarning: ceilingCheck(hb, hbs, i.chronic, p.mode),
  });

  switch (i.scenario) {
    case 'pain':
      return out({
        transfuse: false, mode: 'none', hbTarget: '\u2014', hbsTarget: '\u2014', volume: '\u2014', tone: 'stop',
        evidence: 'NHLBI 2014, moderate recommendation on low-quality evidence.',
        reasons: [
          'Transfusion is not indicated for an uncomplicated painful crisis. It does not shorten the crisis and it costs an antigen exposure and 250 mg of iron.',
          hb <= (high ? 8 : 5.5) ? `Haemoglobin ${r1(hb)} g/dL is below this genotype\u2019s usual range, so look for a second problem: parvovirus, sequestration or evolving chest syndrome. That problem, not the pain, would be the indication.` : 'Treat the pain, hydrate, give oxygen if hypoxic, and watch for chest syndrome over the next 48 hours.',
          'An incentive spirometer and early mobilisation do more here than a unit of blood.',
        ],
        src: ['sp-nhlbi'],
      });
    case 'priapism':
      return out({
        transfuse: false, mode: 'none', hbTarget: '\u2014', hbsTarget: '\u2014', volume: '\u2014', tone: 'stop',
        evidence: 'NHLBI 2014, moderate recommendation on low-quality evidence.',
        reasons: [
          'Priapism alone is not a transfusion indication. Urology comes first: aspiration and irrigation of the corpora, then intracavernosal phenylephrine.',
          'Exchange has been followed by the ASPEN syndrome of severe headache and neurological events, so it is not a shortcut.',
          'A stuttering pattern is a hydroxyurea and urology question, not a transfusion programme.',
        ],
        src: ['sp-nhlbi'],
      });
    case 'steady':
      return out({
        transfuse: false, mode: 'none', hbTarget: '\u2014', hbsTarget: '\u2014', volume: '\u2014', tone: 'stop',
        evidence: 'NHLBI 2014, consensus.',
        reasons: [
          'Asymptomatic steady-state anaemia is not an indication. A haemoglobin of 7 to 9 g/dL is this disease\u2019s normal and the oxygen dissociation curve is right-shifted to compensate.',
          'Compare against the patient\u2019s own baseline, not against a laboratory reference range.',
          'Transfusing to a normal haemoglobin raises viscosity without lowering HbS, which is the opposite of what the disease needs.',
        ],
        src: ['sp-nhlbi', 'sp-detterich'],
      });

    case 'stroke': {
      const simpleFirst = hb <= 8.5;
      return out({
        transfuse: true, mode: 'exchange', hbTarget: 'Above 9 g/dL and below 13 g/dL', hbsTarget: 'Below 30%',
        volume: simpleFirst ? 'Simple transfusion now if exchange cannot start within 2 hours, then exchange' : 'Exchange to an HbS below 30%',
        tone: 'stop',
        evidence: 'ASH 2020 cerebrovascular guideline: start on recognition, with no delay beyond 2 hours from symptom onset.',
        reasons: [
          'Start immediately on recognition. The guideline allows no delay beyond 2 hours from symptom onset, and transfusion is not held for imaging or for a neurology opinion.',
          simpleFirst ? `Haemoglobin ${r1(hb)} g/dL is 8.5 or below, which is the stated condition for using simple transfusion as a bridge when exchange is not available within 2 hours.` : `Haemoglobin ${r1(hb)} g/dL is above 8.5, so simple transfusion would raise the haematocrit without clearing enough HbS. Exchange.`,
          'Then a chronic programme: secondary prevention keeps the haemoglobin above 9 g/dL at all times and the HbS below 30% until the next transfusion.',
        ],
        src: ['sp-ash-cerebro'],
      });
    }
    case 'tcd-abnormal':
      return out({
        transfuse: true, mode: 'simple', hbTarget: 'Above 9 g/dL and below 13 g/dL', hbsTarget: 'Below 30% before the next transfusion',
        volume: 'A chronic programme for at least one year', tone: 'warn',
        evidence: 'STOP: 11 strokes on standard care against 1 on transfusion, a 92% lower risk, P < 0.001. ASH 2020 strong recommendation for children 2 to 16 in a high-income setting.',
        reasons: [
          'An abnormal velocity predicts a stroke rate near 10% a year. Transfusion removes almost all of it, which is why STOP was stopped 16 months early.',
          'Chronic programme for at least a year. After that, hydroxyurea at maximum tolerated dose may substitute (TWiTCH), but only after MRI and MRA, and not where there is MRA vasculopathy or a silent infarct.',
          'Do not stop because the velocity normalises: when transfusion was withdrawn in STOP II, 16 of 41 children reverted to abnormal velocities and 2 had a stroke.',
        ],
        src: ['sp-stop', 'sp-ash-cerebro', 'sp-twitch', 'sp-stop-fu'],
      });
    case 'tcd-conditional':
      return out({
        transfuse: false, mode: 'none', hbTarget: '\u2014', hbsTarget: '\u2014', volume: '\u2014', tone: 'info',
        evidence: 'ASH 2020: the reassessment interval for a conditional velocity "has not been determined".',
        reasons: [
          'A conditional velocity of 170 to 199 cm/s is not a transfusion indication. It is a reason to repeat the study.',
          'The guideline sets no interval; reassessment is commonly done within 6 months and often sooner.',
          'Hydroxyurea is the measure that lowers velocities in this band, and it is also what TWiTCH showed can hold them down after a year of transfusion.',
        ],
        src: ['sp-ash-cerebro', 'sp-twitch'],
      });
    case 'sci':
      return out({
        transfuse: true, mode: 'simple', hbTarget: 'Above 9.0 g/dL', hbsTarget: '30% or less',
        volume: 'A chronic programme', tone: 'warn',
        evidence: 'SIT trial: recurrent infarct 2.0 against 4.8 per 100 patient-years, incidence rate ratio 0.41 (95% CI 0.12 to 0.99, P = 0.04), a 58% relative risk reduction.',
        reasons: [
          'A silent cerebral infarct is an MRI lesion at least 3 mm in one dimension seen in two planes, with a neurological examination that the lesion does not explain. It is the commonest neurological injury in this disease.',
          'The SIT targets were a haemoglobin above 9.0 g/dL and an HbS of 30% or less.',
          'The benefit is real but smaller than for abnormal TCD: 58% relative, about 2.8 events prevented per 100 patient-years, so this is a shared decision with the family.',
        ],
        src: ['sp-sit'],
      });

    case 'acs-severe':
      return out({
        transfuse: true, mode: 'exchange', hbTarget: 'Do not exceed 10 g/dL', hbsTarget: 'Below 30%',
        volume: 'Exchange, automated or manual', tone: 'stop',
        evidence: 'ASH 2020 suggests automated or manual exchange over simple transfusion for severe acute chest syndrome (conditional, very low certainty). NHLBI 2014 defines severe as a saturation under 90% despite supplemental oxygen.',
        reasons: [
          `Saturation ${Math.round(clamp(i.spo2, 50, 100))}% on oxygen. Severe means a saturation under 90% despite supplemental oxygen, or rapid progression.`,
          'Exchange over simple transfusion: it clears HbS without raising the haematocrit into the range where viscosity worsens the lung injury.',
          high ? 'With HbSC or HbS/beta-plus the baseline haemoglobin is already high, which makes exchange the only safe route.' : 'Simple transfusion is acceptable only while exchange is being set up and the haemoglobin is low.',
        ],
        src: ['sp-ash-transfusion', 'sp-nhlbi'],
      });
    case 'acs-moderate': {
      const room = hb < 9 && !high;
      return out({
        transfuse: true, mode: room ? 'either' : 'exchange', hbTarget: 'Do not exceed 10 g/dL', hbsTarget: 'Below 30% if exchanging',
        volume: room ? '10 to 15 mL/kg, or one to two adult units' : 'Exchange', tone: 'warn',
        evidence: 'ASH 2020: automated exchange, manual exchange or simple transfusion for moderate acute chest syndrome, with exchange where it is rapidly progressive, does not respond to simple transfusion, or the haemoglobin is too high for simple transfusion.',
        reasons: [
          room ? `Haemoglobin ${r1(hb)} g/dL leaves ${units} adult unit${units === 1 ? '' : 's'} under the 10 g/dL ceiling, so simple transfusion is a reasonable first move.` : `Haemoglobin ${r1(hb)} g/dL leaves no useful room under the 10 g/dL ceiling, which is one of the three stated triggers for exchange.`,
          'Reassess at 12 to 24 hours. A falling saturation, a rising oxygen requirement or new infiltrates move the patient to exchange.',
          'A fall of 1 g/dL below baseline with symptoms is itself the stated indication to transfuse.',
        ],
        src: ['sp-ash-transfusion', 'sp-nhlbi'],
      });
    }
    case 'aplastic':
      return out({
        transfuse: true, mode: 'simple', hbTarget: 'Back to the usual baseline, not above 10 g/dL', hbsTarget: 'Not relevant: this is a red cell mass problem',
        volume: '10 to 15 mL/kg, or one to two adult units', tone: 'warn',
        evidence: 'NHLBI 2014, consensus.',
        reasons: [
          'Parvovirus B19 stops erythropoiesis for about a week. The reticulocyte count is near zero while the haemoglobin falls, which is what separates this from a haemolytic crisis.',
          'Simple transfusion, aimed at the usual baseline rather than at a normal haemoglobin. Marrow recovery does the rest within days.',
          'Exchange has no role: the HbS percentage is not the problem here.',
        ],
        src: ['sp-nhlbi'],
      });
    case 'sequestration':
      return out({
        transfuse: true, mode: 'simple', hbTarget: 'Back to baseline only', hbsTarget: 'Not relevant',
        volume: 'Small aliquots, about 5 mL/kg, then reassess', tone: 'stop',
        evidence: 'NHLBI 2014: simple transfusion for acute splenic sequestration with severe anaemia; recurrent sequestration is not a transfusion indication.',
        reasons: [
          'Red cells are trapped in the spleen, not destroyed. They come back when the spleen releases them, so a full correction overshoots.',
          'Give small aliquots, about 5 mL/kg, and re-measure. Transfusing to a normal haemoglobin invites a haematocrit well above the ceiling once the spleen empties.',
          'Recurrent sequestration is a splenectomy question. Transfusion is not indicated for it.',
        ],
        src: ['sp-nhlbi'],
      });
    case 'mof':
      return out({
        transfuse: true, mode: 'exchange', hbTarget: 'Do not exceed 10 g/dL', hbsTarget: 'Below 30%',
        volume: 'Urgent exchange', tone: 'stop',
        evidence: 'NHLBI 2014: exchange or simple transfusion for multisystem organ failure.',
        reasons: [
          'Two or more of liver, kidney and lung failing acutely during a crisis is the one presentation where exchange is started on suspicion rather than on a number.',
          'Exchange rather than simple transfusion, because the haemoglobin is often not low and the aim is to clear sickle cells fast.',
          'Acute kidney injury alone, with no organ failure elsewhere, is not an indication.',
        ],
        src: ['sp-nhlbi'],
      });

    case 'surgery': {
      const needsExpert = high || (hb > 8.5 && !i.chronic);
      const needs = hb <= 9;
      return out({
        transfuse: needs, mode: needsExpert ? 'either' : 'simple',
        hbTarget: '10 g/dL before surgery (NHLBI); above 9 g/dL (ASH 2020)',
        hbsTarget: 'No HbS target for simple preoperative transfusion',
        volume: needs ? `${Math.max(1, units)} adult unit${Math.max(1, units) === 1 ? '' : 's'}, or 10 to 15 mL/kg in a child` : 'None: the ASH target of above 9 g/dL is already met, and a unit from here would cross the 10 g/dL ceiling',
        tone: needs ? 'warn' : 'ok',
        evidence: 'TAPS: clinically important complications 39% (13/33) with no transfusion against 15% (5/34) with transfusion, P = 0.023, unadjusted odds ratio 3.8 (95% CI 1.2 to 12.2). 10 of the 11 serious events were acute chest syndrome.',
        reasons: [
          `NHLBI sets the preoperative target at 10 g/dL and ASH at above 9 g/dL. From ${r1(hb)} g/dL that is ${needs ? `${Math.max(1, units)} unit${Math.max(1, units) === 1 ? '' : 's'}` : 'no transfusion: the ASH target is met and one more unit would breach the ceiling'}.`,
          'The trigger is general anaesthesia lasting over an hour, not the size of the incision. The complication TAPS prevented was chest syndrome.',
          needsExpert ? 'Get specialist advice on the method: HbSC and HbS/beta-plus, an untransfused haemoglobin already above 8.5 g/dL, and high-risk surgery are the three cases where partial exchange may beat simple transfusion.' : 'Simple transfusion is enough for low- and medium-risk surgery at this haemoglobin.',
        ],
        src: ['sp-taps', 'sp-nhlbi', 'sp-ash-transfusion'],
      });
    }
    case 'pregnancy':
      return out({
        transfuse: false, mode: 'either',
        hbTarget: 'If a programme is chosen: haemoglobin 10 to 11 g/dL',
        hbsTarget: 'If a programme is chosen: HbS 35% or less',
        volume: 'A shared decision, not a rule', tone: 'info',
        evidence: 'ASH 2020: "suggests either prophylactic transfusion at regular intervals or standard care", conditional, very low certainty.',
        reasons: [
          'The guideline genuinely does not choose. Prophylactic transfusion through pregnancy and standard care are both acceptable and the evidence is insufficient to prefer one.',
          'The trial quoted by NHLBI used a haemoglobin of 10 to 11 g/dL and an HbS of 35% or less, which is where a programme is usually set if one is started.',
          'An acute complication in pregnancy follows its own rule: chest syndrome, stroke and organ failure are transfused as they would be outside pregnancy.',
        ],
        src: ['sp-ash-transfusion', 'sp-nhlbi'],
      });
    case 'pre-gene':
      return out({
        transfuse: true, mode: 'either',
        hbTarget: 'Total haemoglobin 11 g/dL or less (Casgevy); 8 to 10 g/dL and never above 12 (Lyfgenia)',
        hbsTarget: 'HbS below 30%',
        volume: 'At least 8 weeks of transfusion or exchange before mobilisation (Casgevy); at least 60 days and two or more monthly cycles before mobilisation and through conditioning (Lyfgenia)',
        tone: 'info',
        evidence: 'Casgevy and Lyfgenia labels. Both are approved from 12 years of age, Casgevy for recurrent vaso-occlusive crises and Lyfgenia for a history of vaso-occlusive events.',
        reasons: [
          'The blood bank carries the collection: weeks of transfusion before apheresis, with HbS kept below 30% so that the cells being harvested are not sickling.',
          'Keep the total haemoglobin at or below 11 g/dL (Casgevy) or 8 to 10 and never above 12 (Lyfgenia). Mobilisation on top of a high haematocrit is a viscosity risk.',
          'Hydroxyurea and crizanlizumab stop at least 8 weeks (Casgevy) or 2 months (Lyfgenia) before mobilisation. The transfusion load is what replaces them.',
        ],
        src: ['sp-casgevy', 'sp-lyfgenia'],
      });
  }
}

/* ─────────── HbS arithmetic ─────────── */

export interface SimpleResult {
  rbcVolumeMl: number; donorRbcMl: number; hctAfter: number; hbAfter: number; hbsAfter: number; unitsGiven: number;
}
/** Mass balance for simple transfusion: donor cells carry no HbS and dilute the patient's own. */
export function simpleTransfusion(weightKg: number, ageYears: number, hb: number, hbs: number, componentMl: number, unitHct = 0.6): SimpleResult {
  const w = clamp(weightKg, 2, 150);
  const bv = w * bloodVolumePerKg(clamp(ageYears, 0, 100));
  const hct = hctFromHb(clamp(hb, 2, 16));
  const own = bv * hct;
  const vol = clamp(componentMl, 0, 4000);
  const donor = vol * clamp(unitHct, 0.3, 0.9);
  const totalRbc = own + donor;
  const totalVol = bv + vol;
  const hctAfter = totalVol > 0 ? totalRbc / totalVol : hct;
  return {
    rbcVolumeMl: own,
    donorRbcMl: donor,
    hctAfter,
    hbAfter: hbFromHct(hctAfter),
    hbsAfter: totalRbc > 0 ? (clamp(hbs, 0, 100) * own) / totalRbc : 0,
    unitsGiven: vol / 300,
  };
}

export interface ExchangeResult {
  fcr: number; rbcVolumeMl: number; modelVolumeMl: number; ruleOfThumbMl: number;
  unitsModel: number; unitsRule: number; hbsAfter: number; feasible: boolean;
}
/** Red cell exchange. FCR = target HbS / starting HbS, because the donor cells carry no HbS.
 *  The modelled volume assumes perfect mixing: V = -RCV x ln(FCR).
 *  The rule of thumb used when the device inputs are missing is 1.5 x the red cell volume. */
export function exchangePlan(weightKg: number, ageYears: number, hb: number, hbs: number, targetHbs: number, rbcPerUnitMl = 165): ExchangeResult {
  const w = clamp(weightKg, 2, 150);
  const rcv = w * bloodVolumePerKg(clamp(ageYears, 0, 100)) * hctFromHb(clamp(hb, 2, 16));
  const start = clamp(hbs, 1, 100);
  const target = clamp(targetHbs, 1, 100);
  const feasible = target < start;
  const fcr = feasible ? target / start : 1;
  const modelVolumeMl = feasible ? -rcv * Math.log(fcr) : 0;
  const ruleOfThumbMl = 1.5 * rcv;
  const perUnit = clamp(rbcPerUnitMl, 100, 350);
  return {
    fcr, rbcVolumeMl: rcv, modelVolumeMl, ruleOfThumbMl,
    unitsModel: Math.ceil(modelVolumeMl / perUnit),
    unitsRule: Math.ceil(ruleOfThumbMl / perUnit),
    hbsAfter: feasible ? target : start,
    feasible,
  };
}

/* ─────────── viscosity and oxygen transport (teaching model) ─────────── */

/** Relative whole-blood viscosity against haematocrit: exponential in haematocrit, with the
 *  exponent steepened by the HbS fraction because sickle cells are stiff. A teaching model,
 *  not measured data. Its one external anchor is that the optimum haematocrit it produces for
 *  HbS-free blood falls at 33%. */
export const viscosityK = (hbsFrac: number) => 3.0 + 2.2 * clamp(hbsFrac, 0, 1);
export function relViscosity(hct: number, hbsFrac: number) {
  return Math.exp(viscosityK(hbsFrac) * clamp(hct, 0, 0.8));
}
/** Haematocrit:viscosity ratio, the oxygen-transport index used in the rheology literature. */
export function hvr(hct: number, hbsFrac: number) {
  const h = clamp(hct, 0, 0.8);
  return h / relViscosity(h, hbsFrac);
}
/** The haematocrit that maximises the haematocrit:viscosity ratio: 1/k. */
export function optimumHct(hbsFrac: number) {
  return clamp(1 / viscosityK(hbsFrac), 0.1, 0.6);
}
export function viscosityCurve(hbsFrac: number, steps = 60): { hct: number; visc: number; hvr: number }[] {
  const pts: { hct: number; visc: number; hvr: number }[] = [];
  for (let s = 1; s <= steps; s++) {
    const hct = (s / steps) * 0.6;
    pts.push({ hct, visc: relViscosity(hct, hbsFrac), hvr: hvr(hct, hbsFrac) });
  }
  return pts;
}

/* ─────────── transcranial Doppler ─────────── */

export type TcdBand = 'normal' | 'conditional' | 'abnormal';
export interface TcdRead { band: TcdBand; label: string; action: string; tone: Tone; detail: string }
/** ASH 2020 cerebrovascular guideline. Non-imaging TCD reports a time-averaged mean of the
 *  maximum velocity (TAMMV); imaging TCD (TCDi) reports TAMX and uses lower cut-offs. */
export function tcdCategory(velocity: number, imaging: boolean, repeated: boolean): TcdRead {
  const v = clamp(velocity, 50, 300);
  if (imaging) {
    if (v > 205 || (repeated && v >= 185)) {
      return { band: 'abnormal', label: 'Abnormal (imaging TCD)', tone: 'stop', action: 'Start a chronic transfusion programme: HbS below 30%, haemoglobin above 9 and below 13 g/dL.', detail: `${Math.round(v)} cm/s TAMX. Imaging TCD is abnormal at a single reading over 205 cm/s, or two readings of 185 cm/s or more.` };
    }
    if (v >= 185) {
      return { band: 'conditional', label: 'Abnormal on one reading: repeat', tone: 'warn', action: 'Repeat the study. Two readings of 185 cm/s or more make it abnormal.', detail: `${Math.round(v)} cm/s TAMX: at or above the 185 cm/s two-reading threshold, below the 205 cm/s single-reading threshold.` };
    }
    return { band: 'normal', label: 'Not abnormal (imaging TCD)', tone: 'ok', action: 'Screen again at the programme interval. The ASH guideline gives no conditional band for imaging TCD, so do not import the 170 to 199 cm/s band from non-imaging studies.', detail: `${Math.round(v)} cm/s TAMX, below both imaging thresholds.` };
  }
  if (v > 220 || (repeated && v >= 200)) {
    return { band: 'abnormal', label: 'Abnormal', tone: 'stop', action: 'Start a chronic transfusion programme for at least one year: HbS below 30%, haemoglobin above 9 and below 13 g/dL. Untreated, the stroke rate is about 10% a year.', detail: `${Math.round(v)} cm/s TAMMV. Abnormal means a single reading over 220 cm/s, or two readings of 200 cm/s or more.` };
  }
  if (v >= 200) {
    return { band: 'abnormal', label: 'Abnormal on one reading: confirm', tone: 'warn', action: 'Repeat promptly. Two readings of 200 cm/s or more is the abnormal category and was the STOP entry criterion.', detail: `${Math.round(v)} cm/s TAMMV: at or above 200, below the 220 cm/s single-reading threshold.` };
  }
  if (v >= 170) {
    return { band: 'conditional', label: 'Conditional', tone: 'warn', action: 'Repeat the study, commonly within 6 months and often sooner. Not a transfusion indication. Hydroxyurea is what lowers velocities in this band.', detail: `${Math.round(v)} cm/s TAMMV, in the conditional band of 170 to 199 cm/s. The guideline states the reassessment interval "has not been determined".` };
  }
  return { band: 'normal', label: 'Normal', tone: 'ok', action: 'Annual screening from age 2 to 16 in HbSS and HbS/beta-0.', detail: `${Math.round(v)} cm/s TAMMV, below the 170 cm/s conditional threshold.` };
}

/** A drawn Doppler envelope: systolic upstroke, dicrotic shoulder, diastolic decay. Deterministic. */
export function dopplerTrace(peakVelocity: number, beats = 3, perBeat = 40): { t: number; v: number }[] {
  const peak = clamp(peakVelocity, 50, 300);
  const pts: { t: number; v: number }[] = [];
  for (let b = 0; b < beats; b++) {
    for (let k = 0; k <= perBeat; k++) {
      const p = k / perBeat;
      const sys = Math.exp(-Math.pow((p - 0.14) / 0.085, 2));
      const dicrotic = 0.28 * Math.exp(-Math.pow((p - 0.34) / 0.075, 2));
      const dia = 0.34 * Math.exp(-2.1 * Math.max(0, p - 0.3));
      pts.push({ t: b + p, v: peak * clamp(sys + dicrotic + dia * (1 - sys), 0.05, 1.05) });
    }
  }
  return pts;
}

/* ═════════════════════ 2. THALASSAEMIA, CHRONIC TRANSFUSION AND IRON ═════════════════════ */

/** Iron per mL of pure red cells. Haemoglobin carries 3.47 mg of iron per g; at a mean
 *  corpuscular haemoglobin concentration of 31 g/dL that is 1.08 mg per mL of packed cells.
 *  Derived, and stated as derived in the content. */
export const IRON_MG_PER_ML_RBC = 1.08;
/** Angelucci 2000: total body iron (mg/kg) = 10.6 x liver iron concentration (mg/g dry weight). */
export const LIC_TO_BODY_IRON = 10.6;

export interface TdtPlan {
  volumeMl: number; mlPerKg: number; visitsPerYear: number; annualMlPerKg: number;
  pureRbcAnnualMlPerKg: number; ironMgPerKgPerDay: number; ironMgPerYear: number;
  hypersplenism: boolean; rateMlPerHour: number; hoursNeeded: number; inBand: boolean;
}
/** Scottish paediatric haemoglobinopathy guideline: volume (mL) = (desired - actual Hb in g/L)
 *  x weight x 0.3 to 0.4; 15 to 20 mL/kg every 3 to 4 weeks; rate 5 mL/kg/h to a maximum of
 *  150 mL/h; above 200 mL/kg/year, consider splenectomy to reduce the requirement. */
export function tdtPlan(weightKg: number, preHbGl: number, targetHbGl: number, intervalWeeks: number, factor = 0.35, unitHct = 0.6): TdtPlan {
  const w = clamp(weightKg, 3, 120);
  const pre = clamp(preHbGl, 40, 140);
  const target = Math.max(pre, clamp(targetHbGl, 40, 170));
  const weeks = clamp(intervalWeeks, 2, 6);
  const volumeMl = (target - pre) * w * clamp(factor, 0.3, 0.4);
  const mlPerKg = volumeMl / w;
  const visitsPerYear = 52 / weeks;
  const annualMlPerKg = mlPerKg * visitsPerYear;
  const pureRbcAnnualMlPerKg = annualMlPerKg * clamp(unitHct, 0.5, 0.8);
  const rateMlPerHour = Math.min(5 * w, 150);
  return {
    volumeMl, mlPerKg, visitsPerYear, annualMlPerKg, pureRbcAnnualMlPerKg,
    ironMgPerKgPerDay: (pureRbcAnnualMlPerKg * IRON_MG_PER_ML_RBC) / 365,
    ironMgPerYear: pureRbcAnnualMlPerKg * IRON_MG_PER_ML_RBC * w,
    hypersplenism: annualMlPerKg > 200,
    rateMlPerHour,
    hoursNeeded: volumeMl / rateMlPerHour,
    inBand: mlPerKg >= 15 && mlPerKg <= 20,
  };
}

/* ─────────── chelators ─────────── */

export type Chelator = 'none' | 'dfo' | 'dfx' | 'dfp';
export const CHELATORS: Record<Chelator, { label: string; short: string; route: string; dose: string; boxed: string; watch: string[]; src: string[] }> = {
  none: { label: 'No chelation', short: 'None', route: '\u2014', dose: '\u2014', boxed: '\u2014', watch: [], src: [] },
  dfo: {
    label: 'Deferoxamine (Desferal)', short: 'Deferoxamine',
    route: 'Subcutaneous pump over 8 to 12 hours, 5 to 7 nights a week; intravenous for intensive treatment',
    dose: '20 to 60 mg/kg/day, about 25 mg/kg/day when ferritin is under 2000 ng/mL. Intravenous: adults 40 to 50, children 20 to 40 mg/kg/day. Maximum 60 mg/kg/day in adults and 40 mg/kg/day in children until growth has stopped.',
    boxed: 'No boxed warning. Contraindicated in severe renal disease or anuria.',
    watch: [
      'Visual acuity, slit lamp and funduscopy periodically: cataract and retinal change',
      'Audiometry periodically: high-frequency hearing loss and tinnitus',
      'Height and weight every 3 months in children: a high dose with a low ferritin suppresses growth',
      'Creatinine. Acute respiratory distress syndrome has followed excessively high intravenous doses',
    ],
    src: ['sp-desferal'],
  },
  dfx: {
    label: 'Deferasirox (Jadenu, Jadenu Sprinkle)', short: 'Deferasirox',
    route: 'Oral, once daily',
    dose: 'Transfusional iron overload from age 2: start 14 mg/kg/day, up to 28 mg/kg/day if not controlled at 21; above 28 mg/kg/day is not recommended. Non-transfusion-dependent thalassaemia from age 10, with liver iron 5 mg/g dry weight or more and ferritin above 300 mcg/L: start 7 mg/kg/day, maximum 14.',
    boxed: 'Boxed warning: renal failure, hepatic failure and gastrointestinal haemorrhage, each of which has been fatal.',
    watch: [
      'Creatinine in duplicate with creatinine clearance before starting, weekly for the first month and after each dose change, then at least monthly',
      'Transaminases and bilirubin before starting, fortnightly for the first month, then at least monthly',
      'Ferritin monthly; liver iron every 6 months in non-transfusion-dependent disease',
      'Stop for suspected gastrointestinal ulceration or bleeding',
    ],
    src: ['sp-jadenu'],
  },
  dfp: {
    label: 'Deferiprone (Ferriprox)', short: 'Deferiprone',
    route: 'Oral, three times a day',
    dose: 'Start 25 mg/kg three times a day, 75 mg/kg/day; maximum 33 mg/kg three times a day, 99 mg/kg/day.',
    boxed: 'Boxed warning: agranulocytosis that can lead to serious infections and death, often preceded by neutropenia.',
    watch: [
      'Absolute neutrophil count before starting and weekly on treatment',
      'Neutrophils 0.5 to 1.5 x 10^9/L: stop the drug and every other drug that can cause neutropenia, daily counts until 1.5 or above',
      'Neutrophils under 0.5 x 10^9/L: consider admission',
      'Ferritin every 2 to 3 months; consider interrupting if it falls consistently below 500 mcg/L',
    ],
    src: ['sp-ferriprox'],
  },
};

export type Verdict = 'first' | 'usable' | 'caution' | 'contra';
export interface ChelatorOption { key: Chelator; verdict: Verdict; reason: string }
export interface ChelatorInput {
  ageYears: number; crcl: number; creatinineRatio: number; anc: number;
  platelets: number; ferritin: number; t2star: number; lic: number; pregnant: boolean;
}

/** Which chelators the labels allow for this patient, and why. Label criteria only. */
export function chelatorOptions(i: ChelatorInput): ChelatorOption[] {
  const out: ChelatorOption[] = [];
  const cardiac = i.t2star < 10;

  if (i.ageYears < 2) out.push({ key: 'dfx', verdict: 'contra', reason: 'Approved from 2 years of age for transfusional iron overload.' });
  else if (i.crcl < 40) out.push({ key: 'dfx', verdict: 'contra', reason: `Contraindicated: a creatinine clearance of ${Math.round(i.crcl)} mL/min is below the label limit of 40 mL/min.` });
  else if (i.creatinineRatio > 2) out.push({ key: 'dfx', verdict: 'contra', reason: 'Contraindicated: creatinine is more than twice the age-appropriate upper limit of normal.' });
  else if (i.platelets < 50) out.push({ key: 'dfx', verdict: 'contra', reason: `Contraindicated: platelets of ${Math.round(i.platelets)} x 10^9/L are below the label limit of 50 x 10^9/L.` });
  else if (i.pregnant) out.push({ key: 'dfx', verdict: 'caution', reason: 'Pregnancy: the risk-benefit decision belongs with the haemoglobinopathy team, and deferoxamine has the longest record in pregnancy.' });
  else if (i.crcl < 60) out.push({ key: 'dfx', verdict: 'caution', reason: `A creatinine clearance of ${Math.round(i.crcl)} mL/min is above the contraindication but close to it. Weekly creatinine for the first month and after every dose change.` });
  else out.push({ key: 'dfx', verdict: cardiac ? 'usable' : 'first', reason: cardiac ? 'Allowed, but a T2* under 10 ms is where intensive or combined chelation is considered rather than a single standard oral agent.' : 'Once daily by mouth and approved from age 2: the usual first choice for transfusional iron overload. Start at 14 mg/kg/day.' });

  if (i.anc < 1.5) out.push({ key: 'dfp', verdict: 'contra', reason: `Neutrophils ${r1(i.anc)} x 10^9/L. The boxed warning is agranulocytosis, and a count under 1.5 x 10^9/L is where the label stops the drug, so it is not started here.` });
  else if (i.pregnant) out.push({ key: 'dfp', verdict: 'contra', reason: 'Can cause fetal harm in animal studies; women of reproductive potential are advised to avoid pregnancy while taking it.' });
  else out.push({ key: 'dfp', verdict: cardiac ? 'first' : 'usable', reason: cardiac ? 'The agent reached for when myocardial iron is the problem, usually alongside deferoxamine. Weekly neutrophil counts are not optional.' : 'An option, with weekly neutrophil counts for as long as it is taken. The label indication is thalassaemia when current chelation is inadequate.' });

  if (i.crcl < 15) out.push({ key: 'dfo', verdict: 'contra', reason: 'Contraindicated in severe renal disease or anuria.' });
  else out.push({
    key: 'dfo',
    verdict: cardiac || i.ageYears < 2 ? 'first' : 'usable',
    reason: cardiac
      ? 'Continuous infusion is the backbone of treatment for a T2* under 10 ms, usually combined with deferiprone.'
      : i.ageYears < 2
        ? 'The only one of the three with no age floor of 2 years, so it is the option in a very young child.'
        : 'Effective, but it needs a pump 5 to 7 nights a week, which is why adherence is the usual limit. Eye and ear checks, and growth every 3 months in children.',
  });

  const rank: Record<Verdict, number> = { first: 0, usable: 1, caution: 2, contra: 3 };
  return out.sort((a, b) => rank[a.verdict] - rank[b.verdict]);
}

export interface IronYear { year: number; bodyIronMgPerKg: number; lic: number; cardiacIron: number; t2star: number }
/** Iron over time. Intake comes from the transfusion load. Removal is expressed as the fraction
 *  of a standard load (0.42 mg/kg/day) that a labelled dose offsets at full adherence, scaled by
 *  adherence, because no label states a removal rate. Liver iron comes from Angelucci's 10.6;
 *  myocardial iron follows liver iron with a partition of 0.12 and a 3-year lag (a teaching
 *  model), and T2* from Carpenter's [Fe] = 45.0 x T2*^-1.22. */
export function ironProjection(opts: {
  ironMgPerKgPerDay: number; chelator: Chelator; adherence: number; years?: number;
  startLic?: number; startCardiacIron?: number; strength?: number;
}): IronYear[] {
  const years = Math.round(clamp(opts.years ?? 15, 1, 40));
  const intake = clamp(opts.ironMgPerKgPerDay, 0, 2);
  const adherence = clamp(opts.adherence, 0, 1);
  const strength = clamp(opts.strength ?? 1, 0.3, 2);
  const capacity = opts.chelator === 'none' ? 0 : 0.42 * strength;
  const removal = capacity * adherence;
  let body = clamp(opts.startLic ?? 1, 0, 60) * LIC_TO_BODY_IRON;
  let heart = clamp(opts.startCardiacIron ?? 0.34, 0.2, 10);
  const out: IronYear[] = [{ year: 0, bodyIronMgPerKg: body, lic: body / LIC_TO_BODY_IRON, cardiacIron: heart, t2star: t2FromIron(heart) }];
  const dt = 1 / 12;
  for (let m = 1; m <= years * 12; m++) {
    body = clamp(body + (intake - removal) * 30.4, 0, 2000);
    const lic = body / LIC_TO_BODY_IRON;
    const targetHeart = Math.max(0.34, 0.12 * lic);
    heart = heart + (targetHeart - heart) * (dt / 3);
    if (m % 12 === 0) out.push({ year: m / 12, bodyIronMgPerKg: body, lic, cardiacIron: heart, t2star: t2FromIron(heart) });
  }
  return out;
}
/** Carpenter 2011: [Fe] = 45.0 x (T2*)^-1.22, so T2* = (45 / [Fe])^(1/1.22). */
export function t2FromIron(ironMgPerG: number) {
  return Math.pow(45 / clamp(ironMgPerG, 0.2, 40), 1 / 1.22);
}
export function ironFromT2(t2: number) {
  return 45 * Math.pow(clamp(t2, 1, 80), -1.22);
}

export function licBand(lic: number): { label: string; tone: Tone; note: string } {
  const v = clamp(lic, 0, 100);
  if (v < 3) return { label: 'Below the target band', tone: 'ok', note: 'Under 3 mg/g dry weight. Watch for over-chelation: a ferritin falling consistently below 500 mcg/L is where the deferiprone label suggests interrupting treatment.' };
  if (v <= 7) return { label: 'Target band, 3 to 7 mg/g dry weight', tone: 'ok', note: 'Where chronic transfusion aims to sit. Continue chelation at the current dose and keep measuring.' };
  if (v <= 15) return { label: 'Above target: intensify', tone: 'warn', note: 'Above about 7 mg/g dry weight is where chelation is started or the dose is raised.' };
  return { label: 'High, over 15 mg/g dry weight', tone: 'stop', note: 'Over 15 mg/g dry weight sustained for 2 years or more is the one situation in which ASH suggests adding cardiac T2* screening in sickle cell disease.' };
}
export function t2Band(t2: number): { label: string; tone: Tone; note: string; arrhythmiaRr: string } {
  const v = clamp(t2, 1, 80);
  if (v >= 20) return { label: 'Normal, 20 ms or more', tone: 'ok', note: 'No measurable myocardial iron loading. Rescan at the programme interval.', arrhythmiaRr: 'reference group' };
  if (v >= 10) return { label: 'Mild to moderate myocardial iron, 10 to 20 ms', tone: 'warn', note: 'Iron is in the heart, but heart failure within a year is not the immediate risk. Intensify chelation and rescan.', arrhythmiaRr: v >= 15 ? '2.21 (95% CI 0.97 to 5.02)' : '3.23 (95% CI 1.65 to 6.3)' };
  if (v >= 6) return { label: 'Severe, under 10 ms', tone: 'stop', note: 'Relative risk of heart failure within a year 160 (95% CI 39 to 653). Intensive chelation, usually deferoxamine infusion with deferiprone, and cardiology.', arrhythmiaRr: v >= 8 ? '6.82 (95% CI 3.28 to 14.2)' : '7.5 (95% CI 3.71 to 15.2)' };
  return { label: 'Critical, under 6 ms', tone: 'stop', note: '47% developed heart failure within a year; relative risk 270 (95% CI 64 to 1129). Continuous intravenous deferoxamine with deferiprone, and cardiology.', arrhythmiaRr: '8.79 (95% CI 4.03 to 19.2)' };
}

/** Gradient-echo signal decay for a drawn T2* curve: S = S0 x exp(-TE / T2*). */
export function t2Decay(t2: number, echoTimes: number[], s0 = 100): { te: number; signal: number }[] {
  const t = clamp(t2, 1, 80);
  return echoTimes.map((te) => ({ te, signal: s0 * Math.exp(-te / t) }));
}
/** Read T2* back from two echoes, the way a curve fit does: T2* = (TE2 - TE1) / ln(S1/S2). */
export function t2FromTwoEchoes(te1: number, s1: number, te2: number, s2: number) {
  if (s1 <= 0 || s2 <= 0 || te2 === te1) return 0;
  const d = Math.log(s1 / s2);
  return d === 0 ? 0 : (te2 - te1) / d;
}

/* ═════════════════════ 3. TRANSFUSION AROUND TRANSPLANTATION ═════════════════════ */

export type Abo = 'O' | 'A' | 'B' | 'AB';
export const ABO: Abo[] = ['O', 'A', 'B', 'AB'];
/** The A and B antigens on the red cells of each group. */
export function antigensOf(g: Abo): ('A' | 'B')[] {
  return g === 'O' ? [] : g === 'A' ? ['A'] : g === 'B' ? ['B'] : ['A', 'B'];
}
/** The isohaemagglutinins in the plasma of each group. */
export function antibodiesOf(g: Abo): ('anti-A' | 'anti-B')[] {
  return g === 'O' ? ['anti-A', 'anti-B'] : g === 'A' ? ['anti-B'] : g === 'B' ? ['anti-A'] : [];
}
const hits = (ab: ('anti-A' | 'anti-B')[], ag: ('A' | 'B')[]) => ag.some((a) => ab.includes(`anti-${a}` as 'anti-A' | 'anti-B'));

export type Mismatch = 'identical' | 'major' | 'minor' | 'bidirectional';
/** Major: the recipient's antibodies attack the donor's red cells. Minor: the reverse. */
export function mismatchClass(donor: Abo, recipient: Abo): Mismatch {
  const major = hits(antibodiesOf(recipient), antigensOf(donor));
  const minor = hits(antibodiesOf(donor), antigensOf(recipient));
  return major && minor ? 'bidirectional' : major ? 'major' : minor ? 'minor' : 'identical';
}
export const MISMATCH_TEXT: Record<Mismatch, string> = {
  identical: 'ABO identical, or compatible in both directions. Component selection does not change across the phases.',
  major: 'Major mismatch: the recipient has isohaemagglutinins against the donor\u2019s A or B antigens. The red cells in the graft are at risk at infusion, and persisting recipient antibody can hold back erythroid engraftment.',
  minor: 'Minor mismatch: the donor\u2019s plasma and lymphocytes carry isohaemagglutinins against the recipient\u2019s red cells. The graft plasma is at risk at infusion, and donor lymphocytes can make antibody in the second week.',
  bidirectional: 'Bidirectional mismatch: each side has antibody against the other\u2019s cells. Both risks apply, so red cells are group O and plasma is group AB until conversion is complete.',
};

export type Phase = 1 | 2 | 3;
export const PHASE_TEXT: Record<Phase, { name: string; from: string }> = {
  1: { name: 'Phase I, before conditioning', from: 'Up to the start of conditioning. The switch happens no later than the infusion of the stem cell product, and many centres set it at day -14.' },
  2: { name: 'Phase II, conditioning to full conversion', from: 'From conditioning until the forward and reverse type are the donor\u2019s, the direct antiglobulin test is negative and the recipient\u2019s isohaemagglutinins are no longer detectable. In the UK the group change is not authorised before day +28.' },
  3: { name: 'Phase III, converted', from: 'Once the peripheral blood types as the donor in both forward and reverse grouping, with a negative antiglobulin test and no residual isohaemagglutinin. A fresh sample is taken before the new group is issued.' },
};

export interface Selection { rbc: Abo[]; plasma: Abo[]; rbcWhy: string; plasmaWhy: string }
/** Built from first principles rather than copied from a table:
 *  - red cells must carry no antigen that any antibody present will attack;
 *  - plasma and platelets must carry no antibody that will attack any red cell present.
 *  In phase II both the recipient's and the donor's antibodies and red cells are present, which
 *  is why the answer is often neither the recipient's group nor the donor's. This reproduces
 *  both published tables in verified-spec.md row 20. */
export function selectComponents(donor: Abo, recipient: Abo, phase: Phase): Selection {
  const abPresent: ('anti-A' | 'anti-B')[] =
    phase === 1 ? antibodiesOf(recipient)
      : phase === 3 ? antibodiesOf(donor)
        : [...new Set([...antibodiesOf(recipient), ...antibodiesOf(donor)])];
  const agPresent: ('A' | 'B')[] =
    phase === 1 ? antigensOf(recipient)
      : phase === 3 ? antigensOf(donor)
        : [...new Set([...antigensOf(recipient), ...antigensOf(donor)])];
  const rbc = ABO.filter((g) => !hits(abPresent, antigensOf(g)));
  const plasma = ABO.filter((g) => !hits(antibodiesOf(g), agPresent));
  /** Order the allowed groups: the named preferences first, then the rest. Group AB plasma is
   *  scarce, so a specific compatible group is listed ahead of it. */
  const pref = (list: Abo[], first: Abo[], abLast = false) => {
    const key = (g: Abo) => {
      if (abLast && g === 'AB') return 9;
      const k = first.indexOf(g);
      return k < 0 ? 5 : k;
    };
    return [...list].sort((a, b) => key(a) - key(b) || ABO.indexOf(a) - ABO.indexOf(b));
  };
  const abLabel = abPresent.length ? abPresent.join(' and ') : 'no isohaemagglutinin at all';
  const agLabel = agPresent.length ? `the ${agPresent.join(' and ')} antigen${agPresent.length > 1 ? 's' : ''}` : 'no A or B antigen';
  const whose = phase === 2 ? 'both' : phase === 1 ? 'recipient' : 'donor';
  return {
    rbc: pref(rbc, phase === 3 ? [donor] : phase === 1 ? [recipient] : [recipient, donor]),
    plasma: pref(plasma, phase === 3 ? [donor] : phase === 1 ? [recipient] : [recipient, donor], phase === 2),
    rbcWhy: `${whose === 'both' ? 'Recipient and donor antibody are both in the circulation' : whose === 'recipient' ? 'Only the recipient\u2019s antibody is present' : 'Only the donor\u2019s antibody is present'}: ${abLabel}. Every group whose cells carry an attacked antigen is excluded, which leaves ${rbc.join(', ')}.`,
    plasmaWhy: `${whose === 'both' ? 'Recipient and donor red cells are both in the circulation' : whose === 'recipient' ? 'Only the recipient\u2019s red cells are present' : 'Only the donor\u2019s red cells are present'}, carrying ${agLabel}. Every plasma carrying the matching antibody is excluded, which leaves ${plasma.join(', ')}.`,
  };
}

/** The phase a set of results puts the patient in. */
export function phaseFromResults(day: number, forwardIsDonor: boolean, reverseIsDonor: boolean, datPositive: boolean, titreDetectable: boolean): { phase: Phase; why: string } {
  if (day < 0) return { phase: 1, why: 'Before conditioning. The switch to phase II selection happens no later than the stem cell infusion.' };
  if (forwardIsDonor && reverseIsDonor && !datPositive && !titreDetectable && day >= 28) {
    return { phase: 3, why: 'Forward and reverse type are the donor\u2019s, the antiglobulin test is negative, no isohaemagglutinin is detectable and the patient is at least 28 days from infusion: conversion is documented.' };
  }
  const reasons = [
    !forwardIsDonor ? 'the forward type is not yet the donor\u2019s' : '',
    !reverseIsDonor ? 'the reverse type still shows the recipient\u2019s antibody' : '',
    datPositive ? 'the antiglobulin test is still positive' : '',
    titreDetectable ? 'isohaemagglutinin is still detectable' : '',
    day < 28 ? 'day +28 has not been reached' : '',
  ].filter(Boolean);
  return { phase: 2, why: `Still phase II: ${reasons.join(', ')}.` };
}

export interface TypeDay { day: number; forward: string; reverse: string; dat: string; titre: number; donorFraction: number; note: string }
/** Forward and reverse typing, antiglobulin test and titre across a transplant. Deterministic. */
export function typeSwitchSeries(donor: Abo, recipient: Abo, day: number): TypeDay {
  const d = Math.round(clamp(day, -10, 200));
  const mm = mismatchClass(donor, recipient);
  const donorAg = antigensOf(donor);
  const recAg = antigensOf(recipient);
  const recAb = antibodiesOf(recipient);
  const frac = d < 14 ? 0 : 1 / (1 + Math.exp(-(d - 55) / 16));
  const decay = d <= 0 ? 1 : Math.exp(-d / (mm === 'major' || mm === 'bidirectional' ? 45 : 30));
  const titre = recAb.length ? Math.max(0, Math.round(64 * decay)) : 0;
  const mixed = frac > 0.02 && frac < 0.98 && donorAg.join() !== recAg.join();
  const forwardSet = [...new Set([...(frac < 0.98 ? recAg : []), ...(frac > 0.02 ? donorAg : [])])];
  const forward = mixed
    ? `Mixed field: ${forwardSet.length ? forwardSet.join(' and ') : 'no A or B'} (${Math.round(frac * 100)}% donor cells)`
    : frac >= 0.98 ? (donorAg.length ? `${donorAg.join(' and ')} (group ${donor})` : `no A or B (group ${donor})`)
      : (recAg.length ? `${recAg.join(' and ')} (group ${recipient})` : `no A or B (group ${recipient})`);
  const reverse = titre >= 4
    ? `Still the recipient\u2019s: ${recAb.join(' and ')} at 1:${titre}`
    : antibodiesOf(donor).length ? `Converting to the donor\u2019s: ${antibodiesOf(donor).join(' and ')} appearing` : 'No isohaemagglutinin, as expected for a group AB donor';
  const pls = mm === 'minor' || mm === 'bidirectional';
  const dat = d >= 7 && d <= 21 && pls
    ? 'Positive, IgG: donor lymphocytes making antibody against the recipient\u2019s own cells'
    : d >= 1 && (mm === 'major' || mm === 'bidirectional') && frac > 0.02 && titre >= 4
      ? 'Positive, IgG and complement: residual recipient antibody coating the new donor cells'
      : 'Negative';
  let note = 'Forward and reverse agree. Nothing in the serology argues against the current phase.';
  if (mixed) note = 'Forward and reverse disagree and the forward type is a mixed field: this is the discrepancy that says the graft is taking. Do not call it a typing error.';
  else if (titre >= 4 && frac >= 0.98) note = 'The forward type is the donor\u2019s but the reverse still shows the recipient\u2019s antibody. Never switch group on the forward type alone.';
  if (pls && d >= 7 && d <= 21) note = 'Day +7 to +14 window: donor lymphocytes carried in the graft are making antibody. A positive antiglobulin test with a falling haemoglobin here is passenger lymphocyte haemolysis, not a reaction to the last unit.';
  if (mm === 'major' && d >= 21 && frac < 0.4 && titre >= 4) note = 'Myeloid and platelet counts recovering while the reticulocyte count stays near zero and the antibody persists: the picture of pure red cell aplasia after a major mismatch.';
  return { day: d, forward, reverse, dat, titre, donorFraction: frac, note };
}

export interface PlsResult {
  atRisk: boolean; inWindow: boolean; mismatch: Mismatch; peak: string; tone: Tone;
  tests: string[]; give: string; note: string;
}
/** The passenger lymphocyte window, and what to order in it. */
export function plsRisk(donor: Abo, recipient: Abo, day: number, graftType: 'hsct' | 'organ'): PlsResult {
  const mm = mismatchClass(donor, recipient);
  const atRisk = mm === 'minor' || mm === 'bidirectional';
  const inWindow = day >= 5 && day <= 24;
  const rbcGroup = selectComponents(donor, recipient, 2).rbc;
  return {
    atRisk, inWindow, mismatch: mm,
    peak: graftType === 'hsct' ? 'Day +7 to +14' : 'Day 7 to 14 after the organ, reported up to about 3 weeks',
    tone: atRisk && inWindow ? 'stop' : atRisk ? 'warn' : 'ok',
    tests: atRisk
      ? [
        'Haemoglobin and reticulocyte count',
        'Direct antiglobulin test, with an eluate if it is positive: the eluate carries anti-A or anti-B',
        'Lactate dehydrogenase, bilirubin, haptoglobin',
        'Antibody screen with ABO forward and reverse typing',
        'The group of the circulating red cells: it is the recipient\u2019s own cells that are being destroyed',
      ]
      : ['Routine post-transplant monitoring. A positive antiglobulin test in this patient is not passenger lymphocyte haemolysis, so look for the usual causes.'],
    give: `${rbcGroup[0]} red cells: the group that neither the recipient\u2019s nor the donor\u2019s antibody will attack.`,
    note: graftType === 'organ'
      ? 'Solid organ grafts carry lymphoid tissue too. Liver and lung carry the most and kidney the least, and the same minor-mismatch haemolysis follows.'
      : 'It is self-limiting: the donor plasma cells that make the antibody are short-lived, and once the recipient\u2019s own red cells are gone there is nothing left to haemolyse.',
  };
}

/* ─────────── granulocytes ─────────── */

export interface GranInput { anc: number; onAntimicrobials: boolean; marrowRecovery: 'expected' | 'unlikely'; cmvNegative: boolean; weightKg: number }
export function granulocyteCheck(i: GranInput) {
  const criteria = [
    { met: i.anc < 0.5, text: 'Neutrophils under 0.5 x 10^9/L', detail: `${r2(clamp(i.anc, 0, 10))} x 10^9/L` },
    { met: i.onAntimicrobials, text: 'A proven or probable infection progressing on appropriate antimicrobials', detail: i.onAntimicrobials ? 'Yes' : 'No' },
    { met: i.marrowRecovery === 'expected', text: 'Marrow recovery expected, so the transfusions are a bridge to something', detail: i.marrowRecovery === 'expected' ? 'Expected' : 'Unlikely' },
  ];
  const n = criteria.filter((c) => c.met).length;
  const w = clamp(i.weightKg, 3, 150);
  return {
    criteria, met: n === criteria.length,
    tone: (n === criteria.length ? 'ok' : n === 2 ? 'warn' : 'stop') as Tone,
    dose: 'The RING protocol aimed at 40 x 10^9 granulocytes or more per transfusion, daily; the median delivered was 54.9 x 10^9 (quartiles 26.1 and 72.5).',
    perKgTarget: 0.6 * w,
    perKg: `Post hoc in RING, a mean dose of at least 0.6 x 10^9/kg gave 59% success against 15% below it (P < 0.01). At ${Math.round(w)} kg that is ${r1(0.6 * w)} x 10^9 per transfusion.`,
    attributes: [
      'Irradiated, always. The component is a bag of viable lymphocytes and TA-GVHD is nearly always fatal.',
      'Never leukoreduced, for obvious reasons, so it cannot be made CMV safe by filtration: a seronegative recipient needs a seronegative donor.',
      'ABO and RhD compatible and crossmatched: the red cell content is high enough to matter.',
      'Room temperature, transfused within 24 hours of collection. These cells have no shelf life.',
    ],
    cmvNote: i.cmvNegative
      ? 'The recipient is CMV seronegative, so the donor must be seronegative too: filtration is not an option for this component.'
      : 'The recipient is CMV seropositive, so donor CMV status does not constrain the collection.',
    evidence: 'RING: survival plus microbial response at 42 days 42% (20/48) with granulocytes against 43% (21/49) control, P > .99. Only 114 of a planned 236 were randomised, so the trial had about 47% power and does not prove the component useless.',
  };
}

/* ═════════════════════ self-tests ═════════════════════ */

const simple70 = simpleTransfusion(70, 30, 7, 80, 600, 0.6);
const exch70 = exchangePlan(70, 30, 9, 80, 30, 165);
const tdt30 = tdtPlan(30, 95, 140, 4, 0.35, 0.6);

export const TESTS: SelfTest[] = [
  // Simple transfusion, 70 kg adult: blood volume 4900 mL, Hct 0.21, own red cells 1029 mL.
  // Two 300 mL units at Hct 0.60 add 360 mL, so HbS = 80% x 1029 / 1389.
  ['spec simple transfusion: own red cell volume, 70 kg at Hb 7', simple70.rbcVolumeMl, 1029, 1e-6],
  ['spec simple transfusion: HbS% after two units', simple70.hbsAfter, (80 * 1029) / 1389, 1e-9],
  ['spec simple transfusion: HbS falls from 80% to 59.3%', simple70.hbsAfter, 59.3, 0.1],
  ['spec simple transfusion: haemoglobin after two units', simple70.hbAfter, (100 / 3) * (1389 / 5500), 1e-9],
  // Exchange: FCR = 30/80 = 0.375; red cell volume 4900 x 0.27 = 1323 mL.
  ['spec exchange: fraction of cells remaining for 80% to 30%', exch70.fcr, 0.375, 1e-9],
  ['spec exchange: red cell volume, 70 kg at Hb 9', exch70.rbcVolumeMl, 1323, 1e-6],
  ['spec exchange: modelled red cell volume to exchange', exch70.modelVolumeMl, -1323 * Math.log(0.375), 1e-6],
  ['spec exchange: the rule of thumb is 1.5 x red cell volume', exch70.ruleOfThumbMl, 1984.5, 1e-6],
  ['spec exchange: 1.5 x red cell volume corresponds to an FCR of 0.223', Math.exp(-1.5), 0.2231, 1e-4],
  // Thalassaemia: 30 kg from 95 to 140 g/L at factor 0.35 is 472.5 mL, 15.75 mL/kg, 13 visits a year.
  ['spec thalassaemia: volume per visit in mL', tdt30.volumeMl, 472.5, 1e-9],
  ['spec thalassaemia: mL/kg per visit', tdt30.mlPerKg, 15.75, 1e-9],
  ['spec thalassaemia: annual component volume in mL/kg/year', tdt30.annualMlPerKg, 204.75, 1e-9],
  ['spec thalassaemia: iron delivered in mg/kg/day', tdt30.ironMgPerKgPerDay, (204.75 * 0.6 * 1.08) / 365, 1e-12],
  ['spec thalassaemia: that load is 0.363 mg/kg/day', tdt30.ironMgPerKgPerDay, 0.363, 0.002],
  ['spec thalassaemia: 204.75 mL/kg/year crosses the 200 mL/kg/year review point', tdt30.hypersplenism ? 1 : 0, 1, 0],
  ['spec thalassaemia: infusion rate capped at 150 mL/h', tdtPlan(60, 95, 140, 4).rateMlPerHour, 150, 1e-9],
  // Iron calibrations
  ['spec Angelucci: liver iron 10 mg/g dry weight is 106 mg/kg of body iron', 10 * LIC_TO_BODY_IRON, 106, 1e-9],
  ['spec Carpenter: 2.71 mg/g dry weight reads as a T2* of 10 ms', t2FromIron(45 * Math.pow(10, -1.22)), 10, 1e-6],
  ['spec Carpenter: a T2* of 20 ms is 1.164 mg/g dry weight', ironFromT2(20), 1.164, 1e-3],
  ['spec T2* read back from two echoes', t2FromTwoEchoes(2, 100 * Math.exp(-2 / 12), 10, 100 * Math.exp(-10 / 12)), 12, 1e-6],
  // Viscosity model: the optimum haematocrit for HbS-free blood falls at 33%.
  ['spec viscosity model: optimum haematocrit with no HbS is 0.333', optimumHct(0), 1 / 3, 1e-9],
  ['spec viscosity model: optimum haematocrit at 100% HbS', optimumHct(1), 1 / 5.2, 1e-9],
  // Transcranial Doppler
  ['spec TCD: 199 cm/s is conditional, not abnormal', tcdCategory(199, false, true).band === 'conditional' ? 1 : 0, 1, 0],
  ['spec TCD: 200 cm/s on two studies is abnormal', tcdCategory(200, false, true).band === 'abnormal' ? 1 : 0, 1, 0],
  ['spec TCD: 221 cm/s on a single study is abnormal', tcdCategory(221, false, false).band === 'abnormal' ? 1 : 0, 1, 0],
  ['spec TCD: 190 cm/s on imaging TCD is not abnormal on one reading', tcdCategory(190, true, false).band === 'conditional' ? 1 : 0, 1, 0],
  // Transplant: the phase table, class by class and component by component
  ['spec transplant: an A donor into an O recipient is a major mismatch', mismatchClass('A', 'O') === 'major' ? 1 : 0, 1, 0],
  ['spec transplant: an O donor into an A recipient is a minor mismatch', mismatchClass('O', 'A') === 'minor' ? 1 : 0, 1, 0],
  ['spec transplant: an A donor into a B recipient is bidirectional', mismatchClass('A', 'B') === 'bidirectional' ? 1 : 0, 1, 0],
  ['spec transplant: phase II red cells for A into O are O only', selectComponents('A', 'O', 2).rbc.join(',') === 'O' ? 1 : 0, 1, 0],
  ['spec transplant: phase II plasma for A into O is A then AB', selectComponents('A', 'O', 2).plasma.join(',') === 'A,AB' ? 1 : 0, 1, 0],
  ['spec transplant: phase II red cells for O into A are O only', selectComponents('O', 'A', 2).rbc.join(',') === 'O' ? 1 : 0, 1, 0],
  ['spec transplant: phase II plasma for O into A is A then AB', selectComponents('O', 'A', 2).plasma.join(',') === 'A,AB' ? 1 : 0, 1, 0],
  ['spec transplant: phase II red cells for AB into A are A then O', selectComponents('AB', 'A', 2).rbc.join(',') === 'A,O' ? 1 : 0, 1, 0],
  ['spec transplant: phase II plasma for AB into A is AB only', selectComponents('AB', 'A', 2).plasma.join(',') === 'AB' ? 1 : 0, 1, 0],
  ['spec transplant: bidirectional A into B gives O cells and AB plasma', selectComponents('A', 'B', 2).rbc.join(',') === 'O' && selectComponents('A', 'B', 2).plasma.join(',') === 'AB' ? 1 : 0, 1, 0],
  ['spec transplant: phase III switches to the donor group', selectComponents('A', 'O', 3).rbc[0] === 'A' ? 1 : 0, 1, 0],
  ['spec transplant: phase I uses the recipient group', selectComponents('A', 'O', 1).rbc[0] === 'O' ? 1 : 0, 1, 0],
  ['spec transplant: a donor forward type alone does not reach phase III', phaseFromResults(60, true, false, false, true).phase, 2, 0],
  ['spec transplant: day 20 fully converted is still phase II', phaseFromResults(20, true, true, false, false).phase, 2, 0],
  ['spec transplant: day 40 fully converted is phase III', phaseFromResults(40, true, true, false, false).phase, 3, 0],
];
