// Domain imm: antibodies, red cell destruction, the antiglobulin test, AIHA.
// Pure functions only. Constants carry the source they came from.
import type { SelfTest } from './types';

export const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);

/* ───────────────────────── grading and titration ─────────────────────────
   Grades and scores: NSCC Transfusion Science, reading and grading reactions
   (4+ = 12, 3+ = 10, 2+ = 8, 1+ = 5, w = 2, 0 = 0).
   Titre = reciprocal of the highest dilution giving 1+; a difference of two or
   more dilutions between samples run in parallel is a real change. */

export type GradeKey = '0' | 'w' | '1+' | '2+' | '3+' | '4+' | 'H' | 'mf';
export const GRADE_SCORE: Record<GradeKey, number> = { '0': 0, w: 2, '1+': 5, '2+': 8, '3+': 10, '4+': 12, H: 12, mf: 5 };
export const GRADE_LOOK: Record<GradeKey, string> = {
  '0': 'No agglutinates, even red cell suspension, no hemolysis',
  w: 'Barely visible agglutination in a cloudy background',
  '1+': 'Many small agglutinates in a cloudy background',
  '2+': 'Many medium agglutinates, clear background',
  '3+': 'A few large agglutinates, clear background',
  '4+': 'One solid agglutinate, no free red cells',
  H: 'Hemolysis: clear red supernatant, the button small or gone',
  mf: 'Mixed field: agglutinates floating in a sea of free cells',
};
export const TITRE_GRADES: GradeKey[] = ['0', 'w', '1+', '2+', '3+', '4+'];

/** 1, 2, 4, 8 ... for tube index 0, 1, 2, 3 ... */
export const dilutionAt = (i: number) => 2 ** clamp(Math.floor(i), 0, 20);

export interface TitreRead { titer: number; score: number; endpoint: number; prozone: boolean }

/** Titre, score and endpoint tube from a row of graded tubes. */
export function readTitre(grades: GradeKey[]): TitreRead {
  let endpoint = -1;
  let score = 0;
  let bestScore = -1;
  let bestIdx = 0;
  grades.forEach((g, i) => {
    const s = GRADE_SCORE[g] ?? 0;
    score += s;
    if (s >= GRADE_SCORE['1+']) endpoint = i;
    if (s > bestScore) { bestScore = s; bestIdx = i; }
  });
  const first = GRADE_SCORE[grades[0]] ?? 0;
  return { titer: endpoint < 0 ? 0 : dilutionAt(endpoint), score, endpoint, prozone: bestIdx > 0 && first < bestScore };
}

/** Whole doubling dilutions between two titres. */
export function dilutionSteps(a: number, b: number): number {
  if (!(a > 0) || !(b > 0)) return 0;
  return Math.abs(Math.round(Math.log2(b) - Math.log2(a)));
}
/** Two or more dilutions apart counts as a real change (both samples run in parallel). */
export const titreChangeReal = (a: number, b: number) => dilutionSteps(a, b) >= 2;

/* ───────────────────────── antibody class and complement ─────────────────────────
   C1q binding by subclass: IgG3 +++, IgG1 ++, IgG2 +, IgG4 none (Vidarsson 2014).
   Two IgG molecules have to sit close together to hold one C1q, so antigen site
   density counts; one bound IgM pentamer is enough (Flegel 2015). */

export type AbClass = 'IgM' | 'IgG1' | 'IgG2' | 'IgG3' | 'IgG4';
export const AB_CLASS: Record<AbClass, { c1q: number; fc: number; note: string }> = {
  IgM: { c1q: 1, fc: 0, note: 'One bound pentamer can fix C1q. Macrophages carry no IgM Fc receptor, so destruction runs through complement alone.' },
  IgG1: { c1q: 0.6, fc: 0.9, note: 'C1q binding ++ and a strong Fc receptor ligand. 60% of serum IgG, half-life 21 days.' },
  IgG2: { c1q: 0.2, fc: 0.3, note: 'C1q binding + only, and then mainly where antigen sites are dense.' },
  IgG3: { c1q: 0.95, fc: 1, note: 'C1q binding +++ : the most efficient IgG at complement and at Fc receptors. Half-life 7 days.' },
  IgG4: { c1q: 0, fc: 0.1, note: 'Does not fix C1q. Any hemolysis is slow and Fc driven.' },
};

/** Share of the circulation cooler than a given thermal amplitude: a linear
    teaching scale from 25 C (coldest acral blood) to 37 C (core). */
export const coldReach = (thermalAmplitudeC: number) => clamp((thermalAmplitudeC - 25) / 12, 0, 1);

/** Reticuloendothelial ceiling 0.25 mL packed red cells/kg/h (Flegel 2015). */
export const resCapacity = (weightKg: number) => 0.25 * clamp(weightKg, 0.5, 250);
/** Intravascular hemolysis can destroy 200 mL of red cells or more in an hour (Flegel 2015). */
export const IV_CEILING_ML_H = 200;
/** Plasma volume at 40 mL/kg, in dL, to turn released hemoglobin into mg/dL. */
export const plasmaDl = (weightKg: number) => clamp(weightKg, 0.5, 250) * 0.4;
/** Hemoglobin in packed red cells, g/mL (MCHC about 33 g/dL). Modelling constant. */
export const HB_PER_ML = 0.33;
/** Haptoglobin is used up once plasma hemoglobin passes about 50-200 mg/dL (Smith 2015). */
export const HP_BAND: [number, number] = [50, 200];
/** Adult haptoglobin 30-200 mg/dL; back to normal about a week after hemolysis stops (Mayo). */
export const HP_START = 100;
export const HP_REGEN_PER_DAY = 100 / 7;

export interface HemolysisIn {
  cls: AbClass;
  /** 1 (weak, titre 1-2) to 10 (titre 1024 and above) */
  amount: number;
  /** thermal amplitude of the antibody, degrees C */
  thermalC: number;
  /** antigen sites per red cell, in thousands */
  sitesK: number;
  weightKg: number;
  /** volume of antigen-positive red cells at risk, mL (one adult unit holds about 200 mL) */
  volumeMl: number;
}
export interface HemolysisOut {
  complement: number; opsonin: number; mac: number;
  ivRate: number; evRate: number; totalRate: number;
  hours: number; ivShare: number;
  pattern: 'none' | 'intravascular' | 'mixed' | 'liver' | 'spleen';
  label: string; why: string[]; resCap: number;
}

/** Where and how fast the cells die, from class, amount, antigen density and temperature. */
export function hemolysis(i: HemolysisIn): HemolysisOut {
  const amount = clamp(i.amount, 0, 10) / 10;
  const sitesK = clamp(i.sitesK, 1, 1000);
  const weight = clamp(i.weightKg, 0.5, 250);
  const volume = clamp(i.volumeMl, 1, 2000);
  const k = AB_CLASS[i.cls] ?? AB_CLASS.IgG1;
  const reach = coldReach(i.thermalC);
  const density = i.cls === 'IgM' ? 1 : sitesK / (sitesK + 50);
  const complement = clamp(k.c1q * amount * density * reach, 0, 1);
  // CD55 and CD59 hold the cascade back: only a strong signal reaches C5b-9.
  const mac = clamp((complement - 0.45) / 0.45, 0, 1);
  const opsonin = clamp(complement * (1 - mac), 0, 1);
  const fc = clamp(k.fc * amount * reach, 0, 1);
  const resCap = resCapacity(weight);
  const ivRate = mac * IV_CEILING_ML_H;
  const evRate = clamp(fc * 0.75 + opsonin * 0.75, 0, 1) * resCap;
  const totalRate = ivRate + evRate;
  const ivShare = totalRate > 0 ? ivRate / totalRate : 0;
  const hours = totalRate > 0.01 ? volume / totalRate : Infinity;
  const why: string[] = [k.note];
  if (i.cls !== 'IgM') why.push(`${sitesK} thousand sites per cell gives a doublet factor of ${density.toFixed(2)}: two IgG molecules have to land close enough to hold one C1q.`);
  if (reach < 1) why.push(`Thermal amplitude ${i.thermalC} C: only about ${Math.round(reach * 100)}% of the circulation is that cool, so binding is confined to the acral parts.`);
  if (mac > 0) why.push('The signal is strong enough to drive C5b-9 through the membrane: cells lyse inside the vessel.');
  else if (opsonin > 0.05) why.push('C3 is fixed but stops at C3b. C3b-coated cells are pulled out by liver macrophages, which carry the C3b receptor.');
  if (fc > 0.05) why.push('IgG Fc tails are read by splenic macrophages: membrane is bitten away, the cell becomes a spherocyte and is then eaten.');
  why.push(`Extravascular work is capped at 0.25 mL/kg/h = ${resCap.toFixed(1)} mL/h here; intravascular lysis has no such ceiling.`);
  const pattern: HemolysisOut['pattern'] = totalRate <= 0.01 ? 'none' : ivShare >= 0.5 ? 'intravascular' : ivShare >= 0.1 ? 'mixed' : opsonin > fc ? 'liver' : 'spleen';
  const label = {
    none: 'No measurable destruction',
    intravascular: 'Intravascular, complement driven',
    mixed: 'Mixed: lysis plus clearance',
    liver: 'Extravascular, liver (C3b)',
    spleen: 'Extravascular, spleen (IgG Fc)',
  }[pattern];
  return { complement, opsonin, mac, ivRate, evRate, totalRate, hours, ivShare, pattern, label, why, resCap };
}

export interface MarkerPoint { t: number; plasmaHb: number; hapto: number; ldh: number; bili: number; urine: number }

/** Laboratory markers hour by hour over one episode. */
export function markers(o: HemolysisOut, weightKg: number, hoursOut = 72, stepH = 1): MarkerPoint[] {
  const dl = plasmaDl(weightKg);
  const kClear = Math.LN2 / 0.5; // free hemoglobin half-life about 30 min (animal data, Schaer 2014)
  const inputPerH = (o.ivRate * HB_PER_ML * 1000) / dl; // mg/dL per hour
  const ss = inputPerH / kClear;
  const end = Number.isFinite(o.hours) ? Math.min(o.hours, hoursOut) : hoursOut;
  const evFrac = o.resCap > 0 ? clamp(o.evRate / o.resCap, 0, 1) : 0;
  const pts: MarkerPoint[] = [];
  let hpNadir = HP_START;
  const step = Math.max(0.25, stepH);
  for (let t = 0; t <= hoursOut + 1e-9; t += step) {
    const active = t < end;
    const plasmaHb = active
      ? ss * (1 - Math.exp(-kClear * t))
      : ss * (1 - Math.exp(-kClear * end)) * Math.exp(-kClear * (t - end));
    const hpIv = HP_START * clamp(1 - plasmaHb / 125, 0, 1);
    const hpEv = HP_START * clamp(1 - evFrac * 0.6, 0, 1);
    const live = Math.min(hpIv, hpEv);
    if (active) hpNadir = Math.min(hpNadir, live);
    const hapto = active ? live : clamp(hpNadir + ((t - end) / 24) * HP_REGEN_PER_DAY, 0, HP_START);
    const decay = active ? 1 : Math.exp(-(t - end) / 36);
    const ldh = 180 + (o.ivRate * 22 + o.evRate * 6) * decay;
    const bili = 0.6 + Math.min(3.4, (o.ivRate * 0.05 + o.evRate * 0.06) * decay);
    pts.push({
      t: Number(t.toFixed(2)),
      plasmaHb: Math.round(plasmaHb * 10) / 10,
      hapto: Math.round(hapto * 10) / 10,
      ldh: Math.round(Math.min(4000, ldh)),
      bili: Math.round(bili * 100) / 100,
      urine: plasmaHb > HP_BAND[1] ? 2 : plasmaHb > HP_BAND[0] ? 1 : 0,
    });
  }
  return pts;
}

/* ───────────────────────── antibody over time ─────────────────────────
   Primary and secondary responses against the detection limit of the screen.
   Landmarks: about a quarter of induced antibodies are gone within a month of
   detection, half by 6 months and 60-70% by 5 years (Tormey 2019); real-world
   testing finds about a third of them (Stack 2016); a delayed hemolytic reaction
   shows 24 h to 28 days after the restimulating transfusion (Lifeblood). */

export interface AbCurveIn { firstDay: number; secondDay: number; peak1: number; peak2: number; halfLifeDays: number; limit: number }
export const AB_DEFAULT: AbCurveIn = { firstDay: 0, secondDay: 240, peak1: 64, peak2: 1024, halfLifeDays: 45, limit: 1 };

/** Antibody strength in titre units on a given day. */
export function abLevel(day: number, i: AbCurveIn): number {
  const halfLife = Math.max(1, i.halfLifeDays);
  const arm = (lag: number, up: number, peak: number) => {
    if (day <= lag) return 0;
    const x = (day - lag) / up;
    const rise = peak * clamp(x < 1 ? x * x : 1, 0, 1);
    const fall = day <= lag + up ? 1 : 0.5 ** ((day - lag - up) / halfLife);
    return rise * fall;
  };
  return Math.max(arm(i.firstDay + 7, 28, i.peak1), arm(i.secondDay + 3, 7, i.peak2));
}
/** First day after a given day on which the antibody is under the screen's limit. */
export function dayLostFromView(i: AbCurveIn, fromDay: number, maxDay = 1800): number {
  for (let d = Math.max(0, Math.round(fromDay)); d <= maxDay; d += 1) if (abLevel(d, i) < i.limit) return d;
  return maxDay;
}
/** Days for a titre to decay to the detection limit at a given half-life. */
export function decayDays(start: number, halfLifeDays: number, limit = 1): number {
  if (!(start > 0) || !(limit > 0) || start <= limit) return 0;
  return Math.round(Math.log2(start / limit) * clamp(halfLifeDays, 1, 400));
}
/** Is a sample drawn this many days ago still inside the 3-day rule? (21 CFR 606.151(b)) */
export const sampleStillValid = (drawnDaysAgo: number) => drawnDaysAgo < 3;

/* ───────────────────────── antiglobulin bench ─────────────────────────
   Tube method from the Anti-IgG,-C3d package insert: incubate the indirect test
   30-60 min at 37 C, wash 3-4 times, add 2 drops of antiglobulin, add IgG-coated
   check cells to every negative test; residual saline dilutes the antiglobulin and
   delay after washing lets antibody drop off. Tube DAT reads from 100-500 IgG
   molecules per cell (Chaudhary 2014); the commercial reagent misses below about
   500 (Kalfa 2016). */

export type Method = 'tube' | 'gel' | 'solid';
export type Reagent = 'poly' | 'igg' | 'c3d';
export type Enhance = 'none' | 'liss' | 'peg';

export interface BenchIn {
  test: 'DAT' | 'IAT';
  method: Method;
  reagent: Reagent;
  minutes: number;
  tempC: number;
  enhance: Enhance;
  washes: number;
  checkCells: boolean;
  /** molecules of IgG per red cell actually present */
  igg: number;
  /** molecules of C3d per red cell actually present */
  c3d: number;
  delayAfterWash: boolean;
}
export interface BenchOut { grade: GradeKey; valid: boolean; detected: number; threshold: number; faults: string[]; steps: string[]; why: string }

const THRESHOLD: Record<Method, number> = { tube: 300, gel: 150, solid: 150 };

/** Run one antiglobulin test: what the button looks like, and why. */
export function bench(i: BenchIn): BenchOut {
  const faults: string[] = [];
  const steps: string[] = [];
  const washes = clamp(Math.round(i.washes), 0, 6);
  const minutes = clamp(i.minutes, 0, 60);
  const igg = clamp(i.igg, 0, 5000);
  const c3d = clamp(i.c3d, 0, 5000);
  let signal = i.reagent === 'c3d' ? c3d : i.reagent === 'igg' ? igg : igg + c3d * 0.6;

  if (i.test === 'IAT') {
    steps.push('Patient serum plus reagent red cells');
    const want = i.enhance === 'none' ? 30 : 15;
    steps.push(`Incubate ${minutes} min at ${i.tempC} C${i.enhance === 'none' ? ' in saline' : ` with ${i.enhance.toUpperCase()}`}`);
    if (i.tempC < 35) { signal *= 0.25; faults.push(`At ${i.tempC} C a warm IgG antibody barely binds: the antiglobulin phase is a 37 C test.`); }
    if (minutes < want) { signal *= minutes / want; faults.push(`${minutes} min is short of the ${want} min this system needs, so sensitization is incomplete.`); }
    if (i.enhance === 'liss') signal *= 1.5;
    if (i.enhance === 'peg') signal *= 2;
  } else {
    steps.push('Patient red cells straight from the EDTA tube: nothing is added to coat them');
  }
  if (i.method === 'gel') {
    steps.push('Pipette into the gel card and centrifuge: the antiglobulin sits in the gel, so there is no wash phase');
  } else {
    steps.push(`Wash ${washes} time${washes === 1 ? '' : 's'}`);
    if (washes === 0) { faults.push('No wash at all: free serum globulin soaks up the antiglobulin before it can reach the cell. This is the classic false negative.'); signal = 0; }
    else if (washes < 3) { faults.push(`${washes} wash${washes === 1 ? '' : 'es'} leaves unbound IgG behind, and it neutralizes part of the antiglobulin.`); signal *= washes === 1 ? 0.15 : 0.5; }
    else steps.push('Decant hard and leave a dry cell button: carried-over saline dilutes the antiglobulin');
    steps.push('Add 2 drops of antiglobulin, spin 900-1000 g for 10 s, resuspend gently');
  }
  if (i.delayAfterWash && i.method !== 'gel') { faults.push('Antiglobulin added late: washed cells shed low-affinity antibody within minutes.'); signal *= 0.4; }
  const threshold = THRESHOLD[i.method];
  const ratio = signal / threshold;
  const grade: GradeKey = ratio >= 6 ? '4+' : ratio >= 3.5 ? '3+' : ratio >= 2 ? '2+' : ratio >= 1 ? '1+' : ratio >= 0.6 ? 'w' : '0';
  const negative = GRADE_SCORE[grade] === 0;
  let valid = true;
  if (i.method === 'gel') {
    if (negative) steps.push('A negative gel card needs no check cells: the cells meet the antiglobulin on their way down the column.');
  } else if (negative && !i.checkCells) {
    valid = false;
    faults.push('A negative tube test without IgG-coated check cells cannot be reported: nothing has shown that active antiglobulin was in the tube.');
  } else if (negative) {
    steps.push('Check cells added to the negative test: they must agglutinate or the result is void');
  }
  const why = negative
    ? valid
      ? `Nothing detected. This system reads from about ${threshold} molecules per cell and only ${Math.round(signal)} got through.`
      : 'Void until check cells prove the antiglobulin was active.'
    : `${grade}: about ${Math.round(signal)} molecules per cell against a reading threshold near ${threshold}. ${GRADE_LOOK[grade]}.`;
  return { grade, valid, detected: Math.round(signal), threshold, faults, steps, why };
}

/* ───────────────────────── AIHA serology ───────────────────────── */

export type AihaKind = 'warm' | 'cad' | 'cas' | 'mixed' | 'pch' | 'none';
export interface AihaPanel {
  dat: { igg: GradeKey; c3d: GradeKey };
  tubes: { tempC: number; grade: GradeKey }[];
  eluate: string;
  coldTitre4: number;
  thermalC: number;
  dl: 'positive' | 'negative';
  entity: string;
  share: string;
  why: string[];
}

/** The bench picture of each type of autoimmune hemolysis.
    Shares: warm 65%, cold agglutinin disease 29%, mixed 5%, PCH 1% (BSH 2016).
    CAD needs a titre of 64 or more at 4 C with a strongly C3d-positive monospecific
    DAT; median titre in a CAD series was 512 (Berentsen 2020). PCH is a biphasic
    IgG, usually anti-P, with a C3-only DAT (Jacobs 2023). */
export function aihaPanel(kind: AihaKind): AihaPanel {
  const row = (tempC: number, grade: GradeKey) => ({ tempC, grade });
  switch (kind) {
    case 'warm':
      return {
        dat: { igg: '3+', c3d: 'w' }, tubes: [row(4, 'w'), row(22, '0'), row(30, '0'), row(37, '2+')],
        eluate: 'Panagglutinin: the eluate reacts with every panel cell', coldTitre4: 8, thermalC: 37, dl: 'negative',
        entity: 'Warm autoimmune hemolytic anemia', share: '65% of AIHA',
        why: [
          'IgG binds best at 37 C and is read by splenic macrophages, so cells are bitten into spherocytes rather than lysed.',
          'C3 may be weakly positive as well; it is the IgG that dominates.',
          'The eluate is the proof: an eluate that reacts with every panel cell means the IgG on the cells is an autoantibody, not a passenger alloantibody.',
        ],
      };
    case 'cad':
      return {
        dat: { igg: '0', c3d: '4+' }, tubes: [row(4, '4+'), row(22, '3+'), row(30, '2+'), row(37, '0')],
        eluate: 'Non-reactive: IgM leaves the cell on warming, so there is nothing to elute', coldTitre4: 512, thermalC: 31, dl: 'negative',
        entity: 'Cold agglutinin disease', share: '29% of AIHA',
        why: [
          'Monospecific DAT strongly positive for C3d with no IgG is the signature.',
          'Titre 64 or more at 4 C belongs to the consensus definition; the median in a CAD series was 512.',
          'Thermal amplitude above 28-30 C is what makes a cold agglutinin pathological, not the titre.',
          'IgM falls off at 37 C, C3b stays, and the liver clears the opsonized cells. Hemoglobinuria appears in about 15%.',
        ],
      };
    case 'cas':
      return {
        dat: { igg: '0', c3d: '3+' }, tubes: [row(4, '4+'), row(22, '2+'), row(30, '1+'), row(37, '0')],
        eluate: 'Non-reactive', coldTitre4: 256, thermalC: 30, dl: 'negative',
        entity: 'Cold agglutinin syndrome, secondary', share: 'counted within the cold group',
        why: [
          'The serology is that of CAD; what makes it a syndrome is the disease behind it: Mycoplasma pneumoniae, Epstein-Barr virus, or an aggressive lymphoma.',
          'After Mycoplasma the agglutinin is usually anti-I; after infectious mononucleosis it is often anti-i, which matters because neonatal cells carry i and the I antigen only predominates from about 18 months.',
        ],
      };
    case 'mixed':
      return {
        dat: { igg: '2+', c3d: '3+' }, tubes: [row(4, '3+'), row(22, '2+'), row(30, '1+'), row(37, '2+')],
        eluate: 'Panagglutinin from the warm IgG component', coldTitre4: 128, thermalC: 32, dl: 'negative',
        entity: 'Mixed autoimmune hemolytic anemia', share: '5% of AIHA',
        why: [
          'IgG and C3 both positive, with a high-titre cold agglutinin that still works at 30 C and above.',
          'It behaves severely. Treat the warm component and keep the patient and the line warm.',
        ],
      };
    case 'pch':
      return {
        dat: { igg: '0', c3d: '3+' }, tubes: [row(4, '0'), row(22, '0'), row(30, '0'), row(37, '0')],
        eluate: 'Non-reactive at 37 C: the biphasic IgG only binds in the cold', coldTitre4: 4, thermalC: 20, dl: 'positive',
        entity: 'Paroxysmal cold hemoglobinuria', share: '1% of AIHA, but a leading cause in small children',
        why: [
          'A C3-only DAT with a low or absent cold agglutinin titre and dark urine after a viral illness points here.',
          'The Donath-Landsteiner test is the proof: patient serum with P-positive cells, 30 min in melting ice and then 37 C, lyses; the same serum held at 37 C throughout does not.',
          'Median age 5 years, median presenting hemoglobin 6.5 g/dL, dark urine in about two thirds; most acute cases settle in around two weeks.',
        ],
      };
    default:
      return {
        dat: { igg: '0', c3d: '0' }, tubes: [row(4, '0'), row(22, '0'), row(30, '0'), row(37, '0')],
        eluate: 'Not indicated', coldTitre4: 2, thermalC: 20, dl: 'negative',
        entity: 'No autoantibody detected', share: '-',
        why: ['A negative DAT does not rule out AIHA: 3-11% of cases are DAT negative, usually sitting below the roughly 500 molecules per cell that the commercial reagent can read.'],
      };
  }
}

/* ───────────────────────── thermal amplitude along the circulation ───────────────────────── */

export interface Segment { name: string; tempC: number; agglutinates: boolean }

/** Temperatures from the transfusion line to the core, and where the antibody can act. */
export function circulation(skinC: number, coreC: number, thermalC: number, warmer: boolean): Segment[] {
  const skin = clamp(skinC, 4, 40);
  const core = clamp(coreC, 30, 42);
  const amp = clamp(thermalC, 4, 42);
  const mid = (skin + core) / 2;
  const segs: { name: string; tempC: number }[] = [
    { name: warmer ? 'Transfusion line, warmer on' : 'Transfusion line, no warmer', tempC: warmer ? 37 : Math.min(core, 20) },
    { name: 'Fingertips, nose, ears', tempC: skin },
    { name: 'Hands and feet', tempC: Math.min(core, skin + 2) },
    { name: 'Forearm', tempC: mid },
    { name: 'Trunk and great vessels', tempC: core },
    { name: 'Liver and spleen', tempC: core },
  ];
  return segs.map((s) => ({ ...s, agglutinates: s.tempC <= amp }));
}

/** Does this cold antibody matter to the patient? Thermal amplitude is the test. */
export function coldVerdict(thermalC: number, titre4: number): { tone: 'ok' | 'warn' | 'stop'; title: string; body: string } {
  const t = clamp(thermalC, 4, 42);
  const n = clamp(titre4, 1, 1000000);
  if (t >= 30 && n >= 64) return { tone: 'stop', title: 'Pathological cold agglutinin', body: `Titre ${n} at 4 C with a thermal amplitude of ${t} C: it binds in blood that is actually flowing in this patient. Keep the patient warm and use an in-line warmer.` };
  if (t >= 30) return { tone: 'warn', title: 'Wide thermal amplitude, low titre', body: `A titre of ${n} is below the 64 of the CAD definition, but binding at ${t} C still reaches the acral circulation. Amplitude beats titre for deciding whether an antibody matters.` };
  if (n >= 1000) return { tone: 'warn', title: 'High titre, narrow amplitude', body: `Titre ${n} looks alarming, but it stops working at ${t} C. It will block the typing bench and the crossmatch and do nothing to the patient.` };
  return { tone: 'ok', title: 'Benign cold agglutinin', body: `Titre ${n}, thermal amplitude ${t} C. Healthy people carry agglutinins below 1:64 that react only at 4 C. Warm the sample and move on.` };
}

/* ───────────────────────── self-tests ───────────────────────── */

const TITRE_ROW: GradeKey[] = ['4+', '4+', '3+', '2+', '2+', '1+', 'w', '0'];
const ivCase = hemolysis({ cls: 'IgM', amount: 10, thermalC: 37, sitesK: 800, weightKg: 70, volumeMl: 200 });
const evCase = hemolysis({ cls: 'IgG1', amount: 8, thermalC: 37, sitesK: 20, weightKg: 70, volumeMl: 200 });
const noWash = bench({ test: 'DAT', method: 'tube', reagent: 'poly', minutes: 0, tempC: 22, enhance: 'none', washes: 0, checkCells: true, igg: 2000, c3d: 0, delayAfterWash: false });
const washed = bench({ test: 'DAT', method: 'tube', reagent: 'poly', minutes: 0, tempC: 22, enhance: 'none', washes: 4, checkCells: true, igg: 2000, c3d: 0, delayAfterWash: false });

export const TESTS: SelfTest[] = [
  ['titre: the last tube at 1+ is tube 6 of a doubling row, so the titre is 32', readTitre(TITRE_ROW).titer, 32, 0],
  ['titration score 12+12+10+8+8+5+2+0', readTitre(TITRE_ROW).score, 57, 0],
  ['32 to 128 is two doubling dilutions: a real change', titreChangeReal(32, 128) ? 1 : 0, 1, 0],
  ['64 to 128 is one dilution: inside technique variation', titreChangeReal(64, 128) ? 1 : 0, 0, 0],
  ['reticuloendothelial ceiling at 70 kg, 0.25 mL/kg/h', resCapacity(70), 17.5, 0.01],
  ['200 mL of red cells at that ceiling takes 11.4 h', 200 / resCapacity(70), 11.43, 0.02],
  ['IgM at full strength and 37 C is entirely intravascular', ivCase.ivShare, 1, 0.1],
  ['IgG1 against 20 000 sites stays extravascular', evCase.ivShare, 0, 0.001],
  ['plasma volume at 70 kg in dL (40 mL/kg)', plasmaDl(70), 28, 0.01],
  ['titre 32 with a 30-day half-life hits the detection limit of 1 on day 150', decayDays(32, 30, 1), 150, 0],
  ['haptoglobin back from zero to 100 mg/dL in 7 days', HP_REGEN_PER_DAY * 7, 100, 0.01],
  ['thermal amplitude 31 C reaches about half the circulation', coldReach(31), 0.5, 0.01],
  ['thermal amplitude 25 C reaches none of it', coldReach(25), 0, 0.001],
  ['tube DAT with no wash step reads 0 on heavily coated cells', GRADE_SCORE[noWash.grade], 0, 0],
  ['the same cells washed four times read 4+', GRADE_SCORE[washed.grade], 12, 0],
  ['a sample drawn 3 days ago is out of date under 21 CFR 606.151(b)', sampleStillValid(3) ? 1 : 0, 0, 0],
];
