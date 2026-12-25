import type { SelfTest } from './types';

/* ══════════════════ shared helpers ══════════════════ */

export function clamp(v: number, lo: number, hi: number) {
  if (!Number.isFinite(v)) return lo;
  return Math.min(hi, Math.max(lo, v));
}
const round = (v: number, d = 2) => Math.round(v * 10 ** d) / 10 ** d;

/** Deterministic 0..1 generator, so every drawn field is reproducible from its seed. */
export function rng(seed: number) {
  let s = (Math.floor(Math.abs(seed)) % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/* ══════════════════ 1. antibodies and titers ══════════════════ */

export type AbKey = 'D' | 'c' | 'K' | 'E' | 'C' | 'Fya' | 'Jka' | 'A';
export interface AbInfo {
  key: AbKey;
  label: string;
  severity: 'severe' | 'moderate' | 'mild';
  /** does the titer track the risk? */
  titerUseful: boolean;
  cffDna: boolean;
  note: string;
}
export const ANTIBODIES: Record<AbKey, AbInfo> = {
  D: { key: 'D', label: 'anti-D', severity: 'severe', titerUseful: true, cffDna: true, note: 'The classic cause. Titer tracks risk until the critical titer, then the Doppler takes over.' },
  c: { key: 'c', label: 'anti-c', severity: 'severe', titerUseful: true, cffDna: true, note: 'The second most dangerous Rh antibody; managed exactly like anti-D.' },
  K: { key: 'K', label: 'anti-K', severity: 'severe', titerUseful: false, cffDna: true, note: 'Suppresses Kell-positive erythroid progenitors, so anemia comes with few reticulocytes and the titer understates it.' },
  E: { key: 'E', label: 'anti-E', severity: 'moderate', titerUseful: true, cffDna: true, note: 'Real but usually milder disease; watch for anti-c appearing alongside it.' },
  C: { key: 'C', label: 'anti-C', severity: 'moderate', titerUseful: true, cffDna: true, note: 'Usually milder; often found with anti-D in a previously immunized woman.' },
  Fya: { key: 'Fya', label: 'anti-Fya', severity: 'moderate', titerUseful: true, cffDna: true, note: 'Occasional severe cases reported; fetal typing is available in the US.' },
  Jka: { key: 'Jka', label: 'anti-Jka', severity: 'mild', titerUseful: true, cffDna: false, note: 'Rarely more than mild neonatal disease, but a classic cause of delayed transfusion reactions.' },
  A: { key: 'A', label: 'IgG anti-A or anti-B', severity: 'mild', titerUseful: false, cffDna: false, note: 'ABO disease: jaundice with spherocytes, no hydrops, no Doppler surveillance.' },
};

/** Dilution step of a titer: 16 is the 4th doubling dilution. */
export function dilutionIndex(titer: number) {
  const t = clamp(titer, 1, 8192);
  return Math.round(Math.log2(t));
}
/** The doubling series up to and including the reported titer. */
export function titerSeries(titer: number) {
  const n = dilutionIndex(titer);
  return Array.from({ length: n + 1 }, (_, i) => 2 ** i);
}
/** Only a fourfold (two dilution) change counts as real. */
export function titerChangeSignificant(prev: number, now: number) {
  const p = clamp(prev, 1, 8192);
  const n = clamp(now, 1, 8192);
  return Math.abs(dilutionIndex(n) - dilutionIndex(p)) >= 2;
}

/* ══════════════════ 2. middle cerebral artery Doppler ══════════════════ */

/** Expected median peak systolic velocity in cm/s: e^(2.31 + 0.04643 x weeks). */
export function mcaMedian(weeks: number) {
  const w = clamp(weeks, 14, 42);
  return Math.exp(2.31 + 0.04643 * w);
}
export function mcaMoM(psv: number, weeks: number) {
  const m = mcaMedian(weeks);
  if (m <= 0) return 0;
  return clamp(psv, 0, 400) / m;
}
export function psvForMoM(mom: number, weeks: number) {
  return mcaMedian(weeks) * clamp(mom, 0, 4);
}
/** Curve of median and 1.5 MoM across gestation, for the plot. */
export function mcaCurve(from = 16, to = 40, step = 1) {
  const out: { w: number; median: number; threshold: number }[] = [];
  for (let w = from; w <= to + 1e-9; w += step) out.push({ w, median: mcaMedian(w), threshold: 1.5 * mcaMedian(w) });
  return out;
}

/* ══════════════════ 3. the pregnancy pathway engine ══════════════════ */

export type FetalAntigen = 'pos' | 'neg' | 'unknown';
export interface PathwayIn {
  ab: AbKey;
  titer: number;
  prevTiter: number;
  criticalTiter: number;
  fetal: FetalAntigen;
  weeks: number;
  psv: number;
  priorAffected: boolean;
}
export interface PathwayOut {
  tone: 'ok' | 'warn' | 'stop' | 'info';
  step: string;
  interval: string;
  reason: string;
  mom: number;
  stage: 'typing' | 'titers' | 'doppler' | 'transfuse' | 'deliver' | 'abo';
  src: string[];
}

export function pathway(i: PathwayIn): PathwayOut {
  const weeks = clamp(i.weeks, 8, 41);
  const mom = mcaMoM(i.psv, weeks);
  const info = ANTIBODIES[i.ab];

  if (i.ab === 'A') {
    return {
      tone: 'ok', stage: 'abo', mom,
      step: 'No fetal surveillance',
      interval: 'Routine antenatal care',
      reason: 'ABO antibodies cause mild postnatal jaundice, never hydrops. There is nothing to monitor antenatally: the work starts in the newborn nursery with bilirubin.',
      src: ['hd-murray'],
    };
  }
  if (i.fetal === 'neg') {
    return {
      tone: 'ok', stage: 'typing', mom,
      step: 'Stop surveillance for this antibody',
      interval: 'Routine antenatal care',
      reason: 'An antigen-negative fetus cannot be affected. Fetal RHD typing from maternal plasma has a pooled sensitivity of 99.9% and specificity of 99.2%, so a negative result ends the pathway for that antigen.',
      src: ['hd-runkel'],
    };
  }
  if (i.fetal === 'unknown') {
    return {
      tone: 'info', stage: 'typing', mom,
      step: 'Type the father, then the fetus',
      interval: 'Now, then titers every 4 weeks',
      reason: 'An antigen-negative father takes the fetus out of risk; a homozygous father puts every fetus in it; a heterozygous father leaves 50%, with about 10% misattributed paternity. Where doubt remains, type the fetus from maternal plasma from about 11 weeks.',
      src: ['hd-akron', 'hd-runkel'],
    };
  }

  // antigen-positive fetus
  const critical = clamp(i.criticalTiter, 2, 1024);
  const atRiskBySerology = !info.titerUseful || i.priorAffected || i.titer >= critical;
  const dopplerUsable = weeks >= 15;

  if (mom >= 1.5 && dopplerUsable) {
    if (weeks < 32) {
      return {
        tone: 'stop', stage: 'transfuse', mom,
        step: 'Repeat the Doppler within 24 hours, then cordocentesis and intrauterine transfusion',
        interval: 'Within 24 hours',
        reason: `${round(mom)} MoM is above the 1.5 threshold. The threshold was set for sensitivity (100% for moderate or severe anemia) at a 12% false positive rate, so it is confirmed once and then acted on. Before 32 weeks the answer is transfusion in utero, not delivery.`,
        src: ['hd-mari', 'hd-akron'],
      };
    }
    if (weeks < 35) {
      return {
        tone: 'warn', stage: 'transfuse', mom,
        step: 'Confirm, then individualise between transfusion and delivery',
        interval: 'Within 24 hours',
        reason: `${round(mom)} MoM above threshold between 32 and 35 weeks is the grey zone: a further intrauterine transfusion buys gestational age, delivery hands the problem to a neonatal unit that can treat it.`,
        src: ['hd-akron'],
      };
    }
    return {
      tone: 'warn', stage: 'deliver', mom,
      step: 'Deliver',
      interval: 'Now',
      reason: `${round(mom)} MoM after 35 weeks: delivery is safer than another needle in the cord, with neonatal phototherapy, exchange and top-up transfusion available.`,
      src: ['hd-akron', 'hd-moise24'],
    };
  }

  if (atRiskBySerology && dopplerUsable) {
    const why = !info.titerUseful
      ? 'Anti-K suppresses erythroid progenitors, so the titer tracks nothing useful: this pregnancy goes to Doppler whatever the number.'
      : i.priorAffected
        ? 'A previously affected fetus or neonate overrides the titer: surveillance starts by 15 weeks.'
        : `The titer has reached the laboratory critical titer of ${critical}, so serology has done its job and the Doppler takes over.`;
    return {
      tone: 'warn', stage: 'doppler', mom,
      step: 'Middle cerebral artery Doppler surveillance',
      interval: 'Every 1 to 2 weeks',
      reason: `${why} Current value ${round(mom)} MoM, below the 1.5 threshold, so continue surveillance.`,
      src: ['hd-mari', 'hd-akron', 'hd-vaughan'],
    };
  }

  if (atRiskBySerology && !dopplerUsable) {
    return {
      tone: 'info', stage: 'doppler', mom,
      step: 'Plan Doppler from 15 to 16 weeks; consider maternal immunoglobulin only in severe early histories',
      interval: 'Doppler by 16 weeks, or by 15 if a previous fetus was affected',
      reason: 'Before 15 to 16 weeks there is nothing to measure and nowhere to transfuse. In the worst histories maternal IVIG 1 g/kg weekly from before 13 weeks did not postpone transfusion (adjusted difference 4 days, 95% CI -10 to 18) but hydrops fell from 24% to 4% and neonatal exchange from 37% to 9%.',
      src: ['hd-petit', 'hd-moise24'],
    };
  }

  const rising = titerChangeSignificant(i.prevTiter, i.titer) && i.titer > i.prevTiter;
  return {
    tone: rising ? 'warn' : 'ok', stage: 'titers', mom,
    step: rising ? 'Repeat the titer in the same laboratory and bring forward the review' : 'Serial titers',
    interval: 'Every 4 weeks until the critical titer',
    reason: rising
      ? `${i.prevTiter} to ${i.titer} is a change of two dilutions or more, which is the only change that counts as real. It is still below the critical titer of ${critical}, so the next step is confirmation, not intervention.`
      : `A titer of ${i.titer} is below the critical titer of ${critical} and has not moved by two dilutions. Repeat every 4 weeks, in the same laboratory, run in parallel with the stored previous sample.`,
    src: ['hd-akron'],
  };
}

/* ══════════════════ 4. placental IgG transport (schematic model) ══════════════════ */

/** Fetal:maternal IgG ratio by gestational week. Schematic sigmoid anchored on the
 *  described pattern: negligible early, climbing steeply after 24 weeks, exceeding 1 at term. */
export function iggRatio(weeks: number) {
  const w = clamp(weeks, 10, 42);
  if (w <= 13) return 0;
  const r = 1.15 / (1 + Math.exp(-(w - 27) / 3.6));
  return round(Math.max(0, r), 3);
}

export interface PlacentaIn { ab: AbKey; titer: number; weeks: number; fcrnBlock: boolean }
export interface PlacentaOut {
  ratio: number;
  fetalHb: number;
  bilirubin: number;
  reticulocytes: number;
  hydrops: boolean;
  igmBlocked: boolean;
  comment: string;
  src: string[];
}
/** Normal fetal hemoglobin rises through gestation; this is the schematic baseline. */
export function normalFetalHb(weeks: number) {
  const w = clamp(weeks, 14, 42);
  return round(10 + 0.19 * (w - 14), 1);
}

export function placenta(i: PlacentaIn): PlacentaOut {
  const weeks = clamp(i.weeks, 14, 41);
  const base = normalFetalHb(weeks);
  const info = ANTIBODIES[i.ab];
  const sev = info.severity === 'severe' ? 1 : info.severity === 'moderate' ? 0.5 : 0.18;
  const load = iggRatio(weeks) * (dilutionIndex(clamp(i.titer, 1, 2048)) / 10) * sev;
  const blocked = i.fcrnBlock ? 0.25 : 1;
  const drop = i.ab === 'A' ? Math.min(2.4, base * 0.2 * load * blocked * 4) : base * clamp(load * blocked * 1.5, 0, 0.72);
  const fetalHb = round(Math.max(2.5, base - drop), 1);
  const deficit = Math.max(0, base - fetalHb);
  // anti-K suppresses production: little hemolysis, so bilirubin and reticulocytes stay low
  const hemolytic = i.ab === 'K' ? 0.25 : 1;
  const bilirubin = round(1.2 + deficit * 1.1 * hemolytic, 1);
  const reticulocytes = round(i.ab === 'K' ? Math.max(0.6, 3 - deficit * 0.35) : 3 + deficit * 1.6, 1);
  return {
    ratio: iggRatio(weeks),
    fetalHb,
    bilirubin,
    reticulocytes,
    hydrops: deficit >= 0.5 * base,
    igmBlocked: true,
    comment: i.fcrnBlock
      ? 'With the neonatal Fc receptor blocked, maternal IgG is neither recycled nor carried across, so the fetal load falls even though the maternal antibody is still there.'
      : i.ab === 'K'
        ? 'Anti-K kills the progenitors: the hemoglobin falls while reticulocytes and bilirubin stay low, which is why the titer and the old bilirubin methods both understate it.'
        : i.ab === 'A'
          ? 'A and B antigens are weak on fetal cells and soluble antigen mops up the antibody, so the fetal hemoglobin barely moves and the problem appears as jaundice after birth.'
          : 'IgG1 and IgG3 are carried across by the neonatal Fc receptor; IgM stays in the maternal circulation, which is why only the IgG phase of an antibody matters here.',
    src: ['hd-murray', 'hd-vaughan', 'hd-unity'],
  };
}

/* ══════════════════ 5. the antiglobulin-positive newborn ══════════════════ */

export type Group = 'O' | 'A' | 'B' | 'AB';
export interface CordIn {
  motherGroup: Group;
  motherD: 'pos' | 'neg';
  screen: 'neg' | 'antiD' | 'other';
  rhigWeeksAgo: number | null;
  babyGroup: Group;
  babyD: 'pos' | 'neg';
  dat: 0 | 1 | 2 | 3 | 4;
  eluate: 'none' | 'antiD' | 'antiAB' | 'other';
}
export interface CordCause { name: string; score: number; why: string; src: string[] }

export function aboIncompatible(mother: Group, baby: Group) {
  const abMap: Record<Group, string[]> = { O: ['anti-A', 'anti-B'], A: ['anti-B'], B: ['anti-A'], AB: [] };
  const antigens: Record<Group, string[]> = { O: [], A: ['A'], B: ['B'], AB: ['A', 'B'] };
  const hit = antigens[baby].filter((a) => abMap[mother].includes(`anti-${a}`));
  return { incompatible: hit.length > 0, antibodies: hit.map((a) => `anti-${a}`) };
}

/** Causes of a positive newborn direct antiglobulin test, ranked with the reasoning. */
export function cordWorkup(i: CordIn): { causes: CordCause[]; nextStep: string; warning: string | null } {
  const abo = aboIncompatible(i.motherGroup, i.babyGroup);
  const passivePossible = i.motherD === 'neg' && i.babyD === 'pos' && i.rhigWeeksAgo !== null && i.rhigWeeksAgo <= 26;
  const causes: CordCause[] = [];

  causes.push({
    name: 'Immune anti-D (alloimmune HDFN)',
    score: i.motherD === 'neg' && i.babyD === 'pos'
      ? (i.eluate === 'antiD' ? 70 : i.screen === 'antiD' ? 60 : 25) + (i.dat >= 3 ? 15 : 0) - (passivePossible ? 20 : 0)
      : 0,
    why: i.motherD === 'neg' && i.babyD === 'pos'
      ? 'A D-negative mother and a D-positive baby. Prophylaxis still fails in 0.1 to 0.4% of at-risk women, and no single sample separates immune from passive anti-D, so this stays on the list until a later maternal sample falls.'
      : 'Not possible: this needs a D-negative mother and a D-positive baby.',
    src: ['hd-acog181', 'hd-walhof'],
  });
  causes.push({
    name: 'Passive anti-D from Rh immune globulin',
    score: passivePossible ? 65 - (i.dat >= 3 ? 20 : 0) - clamp((i.rhigWeeksAgo ?? 0) * 1.2, 0, 25) : 0,
    why: passivePossible
      ? `Immune globulin given ${i.rhigWeeksAgo} weeks ago. Up to 15% of these babies have a positive test from the injection alone, with no hemolysis; passive anti-D persists 3 to 4 months and is usually weak, so a strong reaction argues against it.`
      : 'No qualifying dose: passive anti-D needs a D-negative mother, a D-positive baby and a dose within the last few months.',
    src: ['hd-murray', 'hd-walhof'],
  });
  causes.push({
    name: 'ABO hemolytic disease',
    score: abo.incompatible ? (i.eluate === 'antiAB' ? 65 : 40) - (i.dat >= 3 ? 10 : 0) : 0,
    why: abo.incompatible
      ? `${i.motherGroup} mother and ${i.babyGroup} baby, so ${abo.antibodies.join(' or ')} can be involved. Incompatibility is in 15 to 25% of pairs but disease in about 1% of group O women, and the antiglobulin test is typically weak because A and B antigens are poorly expressed on fetal cells.`
      : `${i.motherGroup} mother and ${i.babyGroup} baby are ABO-compatible, so this is not the cause.`,
    src: ['hd-murray'],
  });
  causes.push({
    name: 'Another red cell alloantibody (c, K, E, Fya and the rest)',
    score: i.screen === 'other' ? 70 : i.eluate === 'other' ? 55 : 12,
    why: i.screen === 'other'
      ? 'The maternal screen is positive for an antibody other than anti-D. Identify it, check the baby for the antigen and select antigen-negative blood.'
      : 'Always possible: a maternal screen done before this pregnancy, or read only as positive or negative, can hide a second specificity.',
    src: ['hd-moise24'],
  });

  const ranked = causes.filter((c) => c.score > 0).sort((a, b) => b.score - a.score);
  const nextStep = i.eluate === 'none'
    ? 'Send the maternal antibody screen with the immune globulin date, and an eluate from the baby. The test says antibody is present; only the eluate names it.'
    : i.screen === 'neg' && i.eluate === 'antiAB'
      ? 'ABO disease is now the best explanation. Treat the bilirubin, expect phototherapy rather than exchange, and plan no antenatal surveillance for a future pregnancy.'
      : 'Repeat the maternal screen and titer in a few weeks: a falling titer or a negative screen is what finally separates passive from immune anti-D.';
  const warning = passivePossible && i.eluate === 'antiD'
    ? 'Anti-D in the eluate after recent immune globulin cannot be called passive on this sample. Manage as immune until a later maternal sample falls.'
    : abo.incompatible && i.motherD === 'neg' && i.babyD === 'pos' && i.eluate === 'none'
      ? 'Both ABO incompatibility and D incompatibility are present. Calling it ABO disease here, without the maternal screen and an eluate, is the classic error.'
      : null;
  return { causes: ranked.length ? ranked : [causes[3]], nextStep, warning };
}

/** Published anchors: 23% of screen-positive newborns needed phototherapy, 100% of those with a 4+ test. */
export function phototherapyRisk(dat: 0 | 1 | 2 | 3 | 4) {
  const map: Record<number, number> = { 0: 2, 1: 15, 2: 23, 3: 55, 4: 100 };
  return map[dat] ?? 23;
}

/* ══════════════════ 6. fetomaternal hemorrhage and immune globulin ══════════════════ */

export const ROSETTE_LIMIT_ML = 10;
export const MBV_DEFAULT = 5000;

export function maternalBloodVolume(weightKg?: number) {
  if (!weightKg || !Number.isFinite(weightKg) || weightKg <= 0) return MBV_DEFAULT;
  return Math.round(70 * clamp(weightKg, 35, 200));
}

export interface Fmh { pct: number; wholeBloodMl: number; rbcMl: number }
export function fmhFromPercent(pct: number, mbv = MBV_DEFAULT): Fmh {
  const p = clamp(pct, 0, 20);
  const whole = (p / 100) * clamp(mbv, 1000, 14000);
  return { pct: p, wholeBloodMl: round(whole, 1), rbcMl: round(whole / 2, 1) };
}

/** The bench rule: vials = fetal whole blood / 30, rounded at .5, then one more for counting error. */
export function vialsClassic(wholeBloodMl: number) {
  const raw = clamp(wholeBloodMl, 0, 2000) / 30;
  const frac = raw - Math.floor(raw);
  const rounded = frac < 0.5 ? Math.floor(raw) : Math.ceil(raw);
  return { raw: round(raw), rounded, vials: rounded + 1 };
}
/** The label rule: 20 micrograms per mL of D-positive red cells, rounded up to whole syringes. */
export function vialsLabel(rbcMl: number) {
  const micrograms = 20 * clamp(rbcMl, 0, 1000);
  return { micrograms: round(micrograms), vials: Math.max(1, Math.ceil(micrograms / 300)) };
}
/** Worked backwards: the percentage band that gives this many vials by the bench rule. */
export function bandForVials(vials: number, mbv = MBV_DEFAULT) {
  const v = clamp(Math.round(vials), 1, 40);
  const perPct = (mbv / 100) / 30; // vials-worth of whole blood per 1% of fetal cells
  const lo = v <= 1 ? 0 : (v - 1.5) / perPct;
  const hi = (v - 0.5) / perPct;
  return { lo: round(Math.max(0, lo), 2), hi: round(hi, 2) };
}
export function rosette(wholeBloodMl: number) {
  const positive = wholeBloodMl > ROSETTE_LIMIT_ML;
  return {
    positive,
    next: positive
      ? 'Quantify by acid elution or flow cytometry, then calculate the vials.'
      : 'No count needed: one standard 300 micrograms dose covers a bleed below the detection point.',
  };
}

/** Deterministic acid-elution field: dark fetal cells among adult ghosts. */
export interface KbCell { x: number; y: number; r: number; kind: 'adult' | 'fetal' | 'fcell' }
export function kbField(seed: number, pct: number, cells = 180, pitfall: 'none' | 'hpfh' | 'sickle' = 'none'): KbCell[] {
  const rand = rng(seed);
  const n = clamp(Math.round(cells), 40, 400);
  const target = Math.max(0, Math.round((clamp(pct, 0, 20) / 100) * n));
  const fcellShare = pitfall === 'hpfh' ? 0.22 : pitfall === 'sickle' ? 0.1 : 0.015;
  const out: KbCell[] = [];
  for (let k = 0; k < n; k++) {
    const kind: KbCell['kind'] = k < target ? 'fetal' : rand() < fcellShare ? 'fcell' : 'adult';
    out.push({ x: round(4 + rand() * 92, 2), y: round(4 + rand() * 92, 2), r: round(2.1 + rand() * 0.8, 2), kind });
  }
  // stable shuffle so the fetal cells are not all drawn first
  for (let k = out.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [out[k], out[j]] = [out[j], out[k]];
  }
  return out;
}

export type RhigEvent = 'antenatal28' | 'delivery' | 'miscarriage' | 'termination' | 'procedure' | 'version' | 'trauma' | 'transfusion';
export interface RhigIn {
  event: RhigEvent;
  weeks: number;
  motherD: 'pos' | 'neg' | 'weak';
  weakType: '1' | '2' | '3' | 'other';
  screen: 'neg' | 'immuneAntiD' | 'passiveAntiD';
  fetalDna: FetalAntigen;
  babyD: 'pos' | 'neg' | 'unknown';
  hoursSinceEvent: number;
}
export interface RhigOut {
  give: boolean;
  dose: string;
  tests: string[];
  reason: string;
  tone: 'ok' | 'warn' | 'stop' | 'info';
  varies: string | null;
  src: string[];
}

export function rhigDecision(i: RhigIn): RhigOut {
  const weeks = clamp(i.weeks, 4, 42);
  if (i.motherD === 'pos') {
    return { give: false, dose: 'None', tests: [], tone: 'ok', reason: 'A D-positive mother cannot be immunized to D.', varies: null, src: ['hd-acog181'] };
  }
  if (i.motherD === 'weak' && i.weakType !== 'other') {
    return {
      give: false, dose: 'None', tests: ['RHD genotyping, if not already done'], tone: 'ok',
      reason: `Weak D type ${i.weakType} can be managed as D-positive, so no immune globulin is needed. Genotyping is a strong recommendation whenever a serologic weak D phenotype is found in a female of childbearing potential.`,
      varies: null, src: ['hd-weakd'],
    };
  }
  if (i.motherD === 'weak') {
    return {
      give: true, dose: 'Dose as for a D-negative woman until the variant is known', tests: ['RHD genotyping'], tone: 'warn',
      reason: 'Only weak D types 1, 2 and 3 are managed as D-positive. Any other variant, partial D included, is managed as D-negative and does get immune globulin.',
      varies: null, src: ['hd-weakd'],
    };
  }
  if (i.screen === 'immuneAntiD') {
    return {
      give: false, dose: 'None', tests: ['Titer every 4 weeks', 'Fetal RHD typing', 'Refer to maternal-fetal medicine'], tone: 'stop',
      reason: 'She is already immunized. Immune globulin prevents immunisation and never treats it; this pregnancy needs titers, fetal typing and Doppler surveillance instead.',
      varies: null, src: ['hd-acog181', 'hd-moise24'],
    };
  }
  if (i.fetalDna === 'neg' && i.event !== 'transfusion') {
    return {
      give: false, dose: 'None', tests: [], tone: 'ok',
      reason: 'Cell-free DNA predicts an RHD-negative fetus (pooled sensitivity 99.9%, specificity 99.2%), so there is no D-positive cell to immunize her. ACOG regards this as a reasonable way to prioritise a product in short supply.',
      varies: 'Services without validated fetal typing still give prophylaxis to every D-negative woman.',
      src: ['hd-runkel', 'hd-shortage'],
    };
  }

  const early = weeks < 12;
  const base = (dose: string, tests: string[], reason: string, tone: RhigOut['tone'] = 'ok', varies: string | null = null, src = ['hd-acog181', 'hd-rhogam']): RhigOut =>
    ({ give: true, dose, tests, reason, tone, varies, src });

  switch (i.event) {
    case 'antenatal28':
      return base('300 micrograms (1500 IU)', ['Repeat antibody screen before the dose'],
        'The 28-week dose is what took alloimmunization from 0.5 to 1.8% down to 0.14 to 0.2%, because about 2% of women were immunized by silent third-trimester bleeding. Repeat it if delivery has not happened within 12 weeks.');
    case 'delivery': {
      if (i.babyD === 'neg') {
        return { give: false, dose: 'None', tests: [], tone: 'ok', reason: 'The newborn is D-negative, which ends the postpartum algorithm: no prophylaxis and no fetomaternal hemorrhage testing.', varies: null, src: ['hd-acog181'] };
      }
      const late = i.hoursSinceEvent > 72;
      return base(late ? '300 micrograms now, plus any extra the count requires' : '300 micrograms (1500 IU), plus extra vials if the count requires',
        ['Rosette screen on the mother', 'Acid elution or flow cytometry if the screen is positive'],
        late
          ? `${Math.round(i.hoursSinceEvent)} hours have passed. Protection falls off after 72 hours but is not zero: give it as soon as possible, up to 28 days after delivery.`
          : 'Screen every D-negative mother of a D-positive baby: testing only the women who look high-risk misses about half of those needing extra doses.',
        late ? 'warn' : 'ok',
        'The intravenous product prints a postpartum dose of 600 IU (120 micrograms) instead of 300 micrograms, so read the label in your hand.',
        ['hd-acog181', 'hd-rhogam', 'hd-winrho']);
    }
    case 'miscarriage':
      return early
        ? base('At least 50 micrograms (the microdose); 50 to 120 micrograms is the stated range', [],
          'For a completed first-trimester miscarriage prophylaxis is considered, especially later in the trimester, and is recommended where there has been instrumentation. The microdose covers 2.5 mL of red cells, far more than is present.',
          'info', 'Several services and the WHO position have moved away from routine prophylaxis for early first-trimester bleeding; for a threatened loss before 12 weeks with a continuing pregnancy ACOG makes no recommendation either way.')
        : base('300 micrograms (1500 IU)', ['Quantify the bleed if after 20 weeks'], 'After 12 weeks the full dose applies to any pregnancy loss.');
    case 'termination':
      return early
        ? base('50 to 120 micrograms', [], 'Termination or ectopic pregnancy before 12 weeks takes the microdose range.')
        : base('300 micrograms (1500 IU)', [], 'After 12 weeks the full dose applies.');
    case 'procedure':
      return early
        ? base('50 to 120 micrograms', [], 'Prophylaxis is recommended with all invasive diagnostic procedures where the fetus could be D-positive.')
        : base('125 or 300 micrograms', ['Repeat every 12 weeks if the pregnancy continues (intravenous product)'],
          'Amniocentesis and chorionic villus sampling after 12 weeks take 125 or 300 micrograms; the intravenous product repeats 1500 IU every 12 weeks when done before 34 weeks.', 'ok', null, ['hd-acog181', 'hd-winrho']);
    case 'version':
      return base('300 micrograms (1500 IU)', [], 'External cephalic version carries a 2 to 6% risk of fetomaternal hemorrhage whether or not the baby turns, so the dose is given at the time.', 'ok');
    case 'trauma':
      return base('300 micrograms now, plus extra vials from the count', ['Rosette screen', 'Acid elution or flow cytometry', 'Serial estimates if bleeding continues'],
        'Abdominal trauma, antepartum hemorrhage after 20 weeks and second- or third-trimester fetal death all need the bleed quantified, because this is where the large hemorrhages are found.', 'warn');
    case 'transfusion':
      return base('Intravenous 90 IU (18 micrograms) per mL of red cells every 8 hours to a total of 3000 IU, or intramuscular 120 IU (24 micrograms) per mL every 12 hours to a total of 6000 IU',
        ['Confirm the volume of D-positive cells transfused', 'Start within 72 hours'],
        'After an incompatible transfusion the dose follows the volume of red cells, not the pregnancy schedule. The intravenous product carries a boxed warning for intravascular hemolysis when used to treat immune thrombocytopenia in D-positive patients; that warning does not apply here.',
        'warn', null, ['hd-winrho']);
    default:
      return base('300 micrograms (1500 IU)', [], 'Standard adult dose.');
  }
}

/* ══════════════════ 7. passive against immune anti-D ══════════════════ */

/** Schematic decay of passive anti-D: IgG half-life about 3 weeks from a peak titer that rises with the dose. */
export function passiveTiter(weeksSince: number, vials = 1) {
  const w = clamp(weeksSince, 0, 30);
  const peak = 4 * Math.min(4, Math.max(1, vials));
  const t = peak * Math.pow(0.5, w / 3);
  return Math.max(0, t);
}
export function passiveVerdict(i: { weeksSince: number; titer: number; trend: 'falling' | 'static' | 'rising'; vials: number }) {
  const expected = passiveTiter(i.weeksSince, i.vials);
  const titer = clamp(i.titer, 0, 2048);
  if (i.trend === 'rising') {
    return { tone: 'stop' as const, verdict: 'Immune anti-D', why: 'A rising titer cannot be passive: passive antibody only falls. Refer for titers, fetal typing and Doppler surveillance.', expected: round(expected, 1), src: ['hd-walhof', 'hd-moise24'] };
  }
  if (titer >= 16) {
    return { tone: 'stop' as const, verdict: 'Treat as immune anti-D', why: 'A titer of 16 or more after immune globulin is described but uncommon, and 16 is also the commonest critical titer. Manage as immune until a repeat falls.', expected: round(expected, 1), src: ['hd-walhof', 'hd-akron'] };
  }
  if (i.weeksSince > 26) {
    return { tone: 'warn' as const, verdict: 'Too late to be passive', why: 'Passive anti-D persists 3 to 4 months, up to 6 after large doses. Beyond about 6 months a detectable anti-D is immune.', expected: round(expected, 1), src: ['hd-walhof'] };
  }
  if (i.trend === 'falling') {
    return { tone: 'ok' as const, verdict: 'Consistent with passive anti-D', why: `A weak anti-D ${Math.round(i.weeksSince)} weeks after ${i.vials} vial${i.vials === 1 ? '' : 's'}, falling on repeat, is the expected picture. A falling titer or a negative screen is the only thing that settles it.`, expected: round(expected, 1), src: ['hd-walhof'] };
  }
  return { tone: 'warn' as const, verdict: 'Treat as immune until a repeat falls', why: 'No serologic test on a single draw separates passive from immune anti-D. The safe reading is immune: repeat the screen and titer rather than labelling it.', expected: round(expected, 1), src: ['hd-walhof'] };
}

/* ══════════════════ 8. FNAIT ══════════════════ */

export interface HpaSystem {
  id: string;
  glycoprotein: string;
  negPhenotype: string;
  negFrequency: string;
  shareOfCases: string;
  severity: 'severe' | 'moderate' | 'variable';
  population: string;
  note: string;
}
export const HPA_SYSTEMS: HpaSystem[] = [
  { id: 'HPA-1a', glycoprotein: 'GPIIIa (integrin beta-3)', negPhenotype: 'HPA-1bb', negFrequency: '2.1% of pregnant women screened in Norway', shareOfCases: '75 to 80% of European cases', severity: 'severe', population: 'European ancestry', note: 'Anti-HPA-1a was found in 10.6% of HPA-1a-negative women; 27% of those carrying HLA-DRB3*01:01 make it, against 2% without it.' },
  { id: 'HPA-5b', glycoprotein: 'GPIa (integrin alpha-2)', negPhenotype: 'HPA-5aa', negFrequency: 'common', shareOfCases: '10 to 15% of antibody-proven cases', severity: 'moderate', population: 'European ancestry', note: 'Usually milder disease; the share of cases is disputed.' },
  { id: 'HPA-4b', glycoprotein: 'GPIIIa (integrin beta-3)', negPhenotype: 'HPA-4aa', negFrequency: 'rare outside East Asia', shareOfCases: 'the usual cause in Japanese ancestry', severity: 'severe', population: 'Japanese ancestry', note: 'HPA-1 is almost monomorphic in Japan, so the antibody to look for is different.' },
  { id: 'HPA-3a', glycoprotein: 'GPIIb (integrin alpha-IIb)', negPhenotype: 'HPA-3bb', negFrequency: 'common', shareOfCases: 'occasional case reports', severity: 'variable', population: 'all', note: 'Antibodies are hard to detect because the epitope depends on glycosylation.' },
  { id: 'HPA-15b', glycoprotein: 'CD109', negPhenotype: 'HPA-15aa', negFrequency: 'common', shareOfCases: 'occasional case reports', severity: 'variable', population: 'all', note: 'CD109 is weakly expressed, so these antibodies are easily missed.' },
];

export type Zygosity = 'homozygous' | 'heterozygous' | 'negative' | 'unknown';
export function antigenRisk(z: Zygosity) {
  return z === 'homozygous' ? 1 : z === 'heterozygous' ? 0.5 : z === 'negative' ? 0 : 0.75;
}

export interface FnaitIn {
  platelets: number;
  bleeding: 'none' | 'petechiae' | 'major' | 'ich';
  maternalPlatelets: number;
  priorIch: boolean;
  wellBaby: boolean;
  dayOfLife: number;
  weightKg: number;
}
export interface FnaitOut {
  cause: string;
  causeWhy: string;
  urgency: 'ok' | 'warn' | 'stop' | 'info';
  threshold: number;
  transfuse: boolean;
  productNow: string;
  productLater: string;
  ivig: string;
  imaging: string;
  family: string;
  src: string[];
}

export function fnaitPlan(i: FnaitIn): FnaitOut {
  const plt = clamp(i.platelets, 1, 450);
  const mat = clamp(i.maternalPlatelets, 5, 450);
  const threshold = i.priorIch || i.bleeding !== 'none' ? 50 : 25;
  const transfuse = plt < threshold;
  const alloPattern = mat >= 150 && i.wellBaby;
  const cause = !i.wellBaby
    ? 'Sepsis, asphyxia or placental insufficiency first'
    : mat < 150
      ? 'Maternal immune thrombocytopenia is the likelier cause'
      : 'Fetal and neonatal alloimmune thrombocytopenia';
  const causeWhy = !i.wellBaby
    ? 'An unwell newborn with thrombocytopenia is septic, asphyxiated or growth-restricted until proved otherwise, and the other counts are usually abnormal too.'
    : mat < 150
      ? `A maternal count of ${Math.round(mat)} x10^9/L points to maternal immune thrombocytopenia: across 288 such infants the count was under 50 x10^9/L in 10.1% and under 20 x10^9/L in 4.2%, with no intracranial hemorrhages, and sampling or caesarean delivery changed nothing.`
      : `A well baby with isolated thrombocytopenia and a normal maternal count (${Math.round(mat)} x10^9/L) is the alloimmune pattern. FNAIT is behind about 30% of counts below 50 x10^9/L and about 10% of all isolated neonatal thrombocytopenias.`;
  const ivigGrams = round(1 * clamp(i.weightKg, 0.5, 6), 1);
  return {
    cause,
    causeWhy,
    urgency: i.bleeding === 'ich' || plt < 20 ? 'stop' : transfuse ? 'warn' : alloPattern ? 'info' : 'ok',
    threshold,
    transfuse,
    productNow: transfuse
      ? 'Unselected platelets now if HPA-selected units are not immediately to hand: an unselected unit still raises the count and transfusion is not delayed for typing.'
      : `No transfusion at ${Math.round(plt)} x10^9/L, which is above the threshold of ${threshold} x10^9/L for this baby.`,
    productLater: 'HPA-selected platelets when readily available: units from HPA-1a-negative, HPA-5b-negative donors match the maternal antibody in over 90% of European cases.',
    ivig: alloPattern
      ? `IVIG 1 g/kg (about ${ivigGrams} g) is an adjunct only. Immunoglobulin alone gives no useful benefit in a newborn already being treated, so it never replaces the platelets.`
      : 'IVIG is not the first move here.',
    imaging: 'Image the head as soon as possible whatever the platelet count: the hemorrhage is often antenatal, and MRI beats ultrasound, especially within 6 hours of a bleed.',
    family: alloPattern
      ? 'Genotype both parents for HPA and test maternal plasma against paternal and panel platelets. A negative antibody does not exclude it: 5 to 10% of HPA-1bb mothers with an affected child have none detectable.'
      : 'Family HPA typing is not the priority until the alloimmune pattern is there.',
    src: ['hd-fnait25', 'hd-ictmg', 'hd-burrows'],
  };
}

export interface NextPregIn { priorIch: boolean; zygosity: Zygosity; weeks: number; fetalTyped: FetalAntigen }
export function nextPregnancy(i: NextPregIn) {
  const risk = antigenRisk(i.fetalTyped === 'pos' ? 'homozygous' : i.fetalTyped === 'neg' ? 'negative' : i.zygosity);
  const severeRecurrence = risk === 0 ? 0 : 70;
  const ichRecurrence = risk === 0 ? 0 : i.priorIch ? 29 : 3.2;
  const weeks = clamp(i.weeks, 4, 41);
  const needsTyping = i.fetalTyped === 'unknown' && (i.zygosity === 'heterozygous' || i.zygosity === 'unknown');
  return {
    antigenRisk: risk,
    severeRecurrence,
    ichRecurrence,
    ichRange: i.priorIch ? '29% (2 of 7, 95% CI 8.2 to 64.1) in one untreated series and 85% (11 of 13) in collected reports' : 'about 3.2% in a later untreated pregnancy',
    typing: needsTyping
      ? 'Type the fetus: fetal HPA typing is indicated when the father is heterozygous, unknown or unavailable, using non-invasive methods where they are quality-assured.'
      : risk === 0
        ? 'An antigen-negative fetus cannot be affected; no treatment is needed.'
        : 'Every pregnancy of this couple carries the antigen, so no fetal typing is needed.',
    plan: risk === 0
      ? 'No antenatal immunoglobulin.'
      : i.priorIch
        ? `IVIG 1 g/kg weekly, offered from as early as 12 weeks (currently ${weeks} weeks). Hemorrhages are early: 54% occurred before 28 weeks.`
        : `IVIG 1 g/kg weekly, usually started later than 12 weeks when the previous child had no hemorrhage (currently ${weeks} weeks); 0.4 to 2 g/kg has been used.`,
    invasive: 'No routine fetal blood sampling or intrauterine platelet transfusion: a 6% cumulative miscarriage risk per pregnancy and an 11% overall complication rate.',
    delivery: i.priorIch
      ? 'Elective caesarean is usually preferred in the high-risk group, with HPA-selected platelets, a cord count and early imaging ready. The international panel reached no consensus on mode of delivery.'
      : 'Vaginal delivery is accepted in the standard-risk group; have HPA-selected platelets available for a potentially affected infant.',
    src: ['hd-fnait25', 'hd-ictmg'],
  };
}

/* ══════════════════ self-tests ══════════════════ */

const t1 = fmhFromPercent(1.2);
const t2 = fmhFromPercent(1.7);
const t3 = fmhFromPercent(0.3);

export const TESTS: SelfTest[] = [
  ['FMH 1.2% of 5000 mL is 60 mL of fetal whole blood', t1.wholeBloodMl, 60, 0.01],
  ['1.2% gives 3 vials by the bench rule (2.0 rounds down, add one)', vialsClassic(t1.wholeBloodMl).vials, 3, 0],
  ['1.7% gives 4 vials (85 mL, 2.83 rounds up to 3, add one)', vialsClassic(t2.wholeBloodMl).vials, 4, 0],
  ['0.3% gives 2 vials, the bottom of the published 0.3 to 0.8% band', vialsClassic(t3.wholeBloodMl).vials, 2, 0],
  ['2.6% gives 5 vials, the top of the published 2.1 to 2.6% band', vialsClassic(fmhFromPercent(2.6).wholeBloodMl).vials, 5, 0],
  ['Label rule: 15 mL of D-positive red cells is one 300 microgram syringe', vialsLabel(15).vials, 1, 0],
  ['Label rule: 20 mL of red cells is 400 micrograms, so two syringes', vialsLabel(20).vials, 2, 0],
  ['Worked backwards: 3 vials starts at 0.9% fetal cells', bandForVials(3).lo, 0.9, 0.01],
  ['Worked backwards: the 3-vial band ends just below 1.5% fetal cells', bandForVials(3).hi, 1.5, 0.01],
  ['MCA median at 20 weeks is 25.5 cm/s', mcaMedian(20), 25.5, 0.1],
  ['MCA median at 32 weeks is 44.5 cm/s', mcaMedian(32), 44.5, 0.1],
  ['51 cm/s at 27 weeks is 1.44 MoM, below threshold', mcaMoM(51, 27), 1.445, 0.01],
  ['1.5 MoM at 32 weeks is 66.8 cm/s', psvForMoM(1.5, 32), 66.8, 0.2],
  ['A titer of 16 is the 4th doubling dilution', dilutionIndex(16), 4, 0],
  ['4 to 16 is a two-dilution rise, so it counts', titerChangeSignificant(4, 16) ? 1 : 0, 1, 0],
  ['4 to 8 is one dilution, so it does not', titerChangeSignificant(4, 8) ? 1 : 0, 0, 0],
  ['Heterozygous father: fetal antigen risk 0.5', antigenRisk('heterozygous'), 0.5, 0],
  ['Passive anti-D: a titer of 4 halves to 2 by 3 weeks', passiveTiter(3, 1), 2, 0.01],
  ['Passive anti-D from 4 vials peaks at a titer of 16', passiveTiter(0, 4), 16, 0.01],
  ['Rosette screen turns positive above 10 mL of fetal whole blood', rosette(fmhFromPercent(0.25).wholeBloodMl).positive ? 1 : 0, 1, 0],
  ['A 0.15% bleed (7.5 mL) leaves the rosette screen negative', rosette(fmhFromPercent(0.15).wholeBloodMl).positive ? 1 : 0, 0, 0],
  ['Maternal blood volume from a 72 kg weight is 5040 mL', maternalBloodVolume(72), 5040, 0],
  ['A 4+ newborn antiglobulin test predicted phototherapy in 100%', phototherapyRisk(4), 100, 0],
  ['FNAIT threshold rises to 50 x10^9/L after a previous intracranial hemorrhage', fnaitPlan({ platelets: 40, bleeding: 'none', maternalPlatelets: 250, priorIch: true, wellBaby: true, dayOfLife: 1, weightKg: 3.3 }).threshold, 50, 0],
  ['Recurrence of severe thrombocytopenia with a homozygous father: 70%', nextPregnancy({ priorIch: false, zygosity: 'homozygous', weeks: 10, fetalTyped: 'unknown' }).severeRecurrence, 70, 0],
];
