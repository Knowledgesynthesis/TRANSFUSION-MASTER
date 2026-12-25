import type { SelfTest } from './types';

/* ═══════════════════════════ shared helpers ═══════════════════════════ */

export function clamp(v: number, lo: number, hi: number) {
  if (!Number.isFinite(v)) return lo;
  return Math.min(hi, Math.max(lo, v));
}
export function round(v: number, dp = 0) {
  const f = 10 ** dp;
  return Math.round(v * f) / f;
}

/* Dates are handled in UTC so the answer never depends on the viewer's zone. */
const DAY = 86400000;
export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
}
export function toISO(d: Date): string {
  return d.toISOString().slice(0, 10);
}
export function addDaysISO(iso: string, days: number): string {
  return toISO(new Date(parseISO(iso).getTime() + Math.round(days) * DAY));
}
export function addMonthsISO(iso: string, months: number): string {
  const d = parseISO(iso);
  const day = d.getUTCDate();
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + Math.round(months), 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, last));
  return toISO(target);
}
export function daysBetween(fromISO: string, toISODate: string): number {
  return Math.round((parseISO(toISODate).getTime() - parseISO(fromISO).getTime()) / DAY);
}
export function prettyDate(iso: string): string {
  const d = parseISO(iso);
  const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d.getUTCDate()} ${M[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/* ═══════════════════════════ 1. deferral rules ═══════════════════════════ */

export type DeferralUnit = 'days' | 'months' | 'years' | 'permanent' | 'conditional';

export interface DeferralRule {
  id: string;
  /** the event the donor reports */
  event: string;
  unit: DeferralUnit;
  /** number of days, months or years; 0 for permanent and conditional */
  n: number;
  /** why the clock runs for that long */
  reason: string;
  /** the regulation or guidance that sets it */
  reg: string;
  /** the rule that used to apply, where it changed */
  old?: string;
  /** the year the current rule took effect */
  changed?: number;
  src: string[];
}

export const DEFERRALS: DeferralRule[] = [
  { id: 'tattoo', event: 'Tattoo or body piercing in a facility that is not state regulated', unit: 'months', n: 3, reason: 'covers the hepatitis B and C window period after a percutaneous exposure', reg: 'FDA 2020 hepatitis guidance, carried into the 2023 individual-assessment questionnaire', old: '12 months', changed: 2020, src: ['do-irba'] },
  { id: 'transfusion', event: 'Received an allogeneic blood transfusion', unit: 'months', n: 3, reason: 'covers the window period of a transfusion-transmitted infection acquired from that unit', reg: 'FDA May 2023 guidance, section III.B', old: '12 months', changed: 2020, src: ['do-irba'] },
  { id: 'newpartner', event: 'New sexual partner in the past 3 months AND anal sex in the past 3 months', unit: 'months', n: 3, reason: 'the individual risk-based question set: a recent new partner plus anal sex is the combination that carries HIV risk, asked of every donor whatever their sex or the sex of their partner', reg: 'FDA May 2023 guidance, section III.A.3', old: 'a 3-month deferral for any man who had sex with a man', changed: 2023, src: ['do-irba'] },
  { id: 'multipartner', event: 'More than one sexual partner in the past 3 months AND anal sex in the past 3 months', unit: 'months', n: 3, reason: 'same question set, second branch', reg: 'FDA May 2023 guidance, section III.A.3', changed: 2023, src: ['do-irba'] },
  { id: 'prep-oral', event: 'Oral pre-exposure or post-exposure prophylaxis for HIV', unit: 'months', n: 3, reason: 'the drug suppresses viraemia enough to delay or blunt a positive screening test, so a breakthrough infection could be missed', reg: 'FDA May 2023 guidance, section III.B', old: 'no deferral was recommended', changed: 2023, src: ['do-irba'] },
  { id: 'prep-inject', event: 'Injectable, long-acting pre-exposure or post-exposure prophylaxis for HIV', unit: 'years', n: 2, reason: 'cabotegravir stays at tail concentrations for many months, so the test-masking window is far longer than with a tablet', reg: 'FDA May 2023 guidance, section III.B', old: 'no deferral was recommended', changed: 2023, src: ['do-irba'] },
  { id: 'idu', event: 'Non-prescription injection drug use', unit: 'months', n: 3, reason: 'percutaneous exposure to HIV, hepatitis B and hepatitis C', reg: 'FDA May 2023 guidance, section III.B', old: 'permanent', changed: 2020, src: ['do-irba'] },
  { id: 'sexpay', event: 'Exchanged sex for money, drugs or other payment', unit: 'months', n: 3, reason: 'same risk window', reg: 'FDA May 2023 guidance, section III.B', old: 'permanent', changed: 2020, src: ['do-irba'] },
  { id: 'hiv', event: 'Ever had a positive HIV test', unit: 'permanent', n: 0, reason: 'HIV is lifelong and transmissible by transfusion', reg: 'FDA May 2023 guidance; 21 CFR 610.41', src: ['do-irba', 'do-cfr61040'] },
  { id: 'malaria-travel', event: 'Travel to a malaria-endemic area', unit: 'months', n: 3, reason: 'covers the interval in which a traveller would become parasitaemic; pathogen reduction is an alternative for platelets and plasma', reg: 'FDA December 2022 malaria guidance', old: '12 months', changed: 2020, src: ['do-malaria22'] },
  { id: 'malaria-resident', event: 'Former resident of a malaria-endemic country (a continuous stay longer than 5 years)', unit: 'years', n: 3, reason: 'semi-immune former residents can carry low-level parasitaemia for years without symptoms', reg: 'FDA December 2022 malaria guidance', old: '3 years (unchanged), but the definition of residence is now a stay longer than 5 years', changed: 2022, src: ['do-malaria22'] },
  { id: 'malaria-history', event: 'History of malaria', unit: 'years', n: 3, reason: 'relapse from hepatic hypnozoites in vivax and ovale infection', reg: 'FDA December 2022 malaria guidance', changed: 2022, src: ['do-malaria22'] },
  { id: 'babesia-nat', event: 'Babesia NAT-reactive donation', unit: 'years', n: 2, reason: 'parasitaemia can persist for months to years; the donor may be requalified after 2 years with no positive test', reg: 'FDA May 2019 babesiosis guidance', old: 'often applied as a permanent deferral', changed: 2019, src: ['do-babesia'] },
  { id: 'wnv', event: 'West Nile virus NAT-reactive donation', unit: 'days', n: 120, reason: 'viraemia and viral shedding resolve well inside 120 days', reg: 'FDA November 2009 West Nile guidance', src: ['do-wnv'] },
  { id: 'chagas', event: 'Repeat-reactive Chagas screening test with a positive or indeterminate supplemental test', unit: 'permanent', n: 0, reason: 'Trypanosoma cruzi infection is lifelong; a negative supplemental test allows reentry after at least 6 months', reg: 'FDA December 2017 Chagas guidance', src: ['do-chagas'] },
  { id: 'cjd-diag', event: 'Diagnosed with vCJD, CJD or any other transmissible spongiform encephalopathy', unit: 'permanent', n: 0, reason: 'the prion is transmissible by blood and no screening test exists', reg: 'FDA May 2022 CJD guidance, section IV.A.2', src: ['do-cjd'] },
  { id: 'cjd-family', event: 'Blood relative with familial prion disease (familial CJD, Gerstmann-Straussler-Scheinker, fatal familial insomnia)', unit: 'permanent', n: 0, reason: 'an inherited prion mutation may be present before symptoms; a relative with sporadic CJD alone is not a reason to defer and allows reentry', reg: 'FDA May 2022 CJD guidance, section IV.A.2', src: ['do-cjd'] },
  { id: 'cjd-hgh', event: 'Cadaveric pituitary human growth hormone, or a human cadaveric dura mater graft', unit: 'permanent', n: 0, reason: 'both have transmitted CJD iatrogenically', reg: 'FDA May 2022 CJD guidance, section IV.A.2', src: ['do-cjd'] },
  { id: 'uk-geo', event: 'Lived in the United Kingdom 1980 to 1996, or France or Ireland 1980 to 2001', unit: 'days', n: 0, reason: 'no longer a reason to defer: FDA removed the geographic vCJD deferrals in May 2022, and donors deferred for them may be reinstated under 21 CFR 630.35(b)', reg: 'FDA May 2022 CJD guidance', old: 'indefinite deferral', changed: 2022, src: ['do-cjd'] },
  { id: 'uk-transfusion', event: 'Blood transfusion in the United Kingdom, France or Ireland since 1980', unit: 'days', n: 0, reason: 'no longer a reason to defer for vCJD (a transfusion anywhere still carries the 3-month window-period deferral)', reg: 'FDA May 2022 CJD guidance', old: 'indefinite deferral', changed: 2022, src: ['do-cjd'] },
  { id: 'zika', event: 'Travel to an area with Zika virus transmission', unit: 'days', n: 0, reason: 'no longer a reason to defer or to test: FDA determined Zika virus is no longer a relevant transfusion-transmitted infection and withdrew the 2018 guidance', reg: 'FDA determination, Zika virus', old: 'donation testing by nucleic acid test', changed: 2021, src: ['do-zika'] },
  { id: 'pregnancy', event: 'Pregnancy', unit: 'conditional', n: 0, reason: 'deferred for the duration of the pregnancy; US centres resume collection 6 weeks after delivery', reg: '21 CFR 630.10(e), applied through the donor history questionnaire', src: ['do-cfr63010'] },
];

export const DEFERRAL_BY_ID: Record<string, DeferralRule> = Object.fromEntries(DEFERRALS.map((d) => [d.id, d]));

/** The date the donor becomes eligible again, and how many days that is from the event. */
export function deferralEnd(eventISO: string, rule: DeferralRule): { endISO: string | null; days: number | null; text: string } {
  if (rule.unit === 'permanent') return { endISO: null, days: null, text: 'Permanent: there is no end date' };
  if (rule.unit === 'conditional') return { endISO: null, days: null, text: 'Conditional: eligibility depends on the event ending, not on a fixed date' };
  if (rule.n === 0) return { endISO: eventISO, days: 0, text: 'No deferral: the donor may give today' };
  const endISO = rule.unit === 'days' ? addDaysISO(eventISO, rule.n) : rule.unit === 'months' ? addMonthsISO(eventISO, rule.n) : addMonthsISO(eventISO, rule.n * 12);
  const days = daysBetween(eventISO, endISO);
  const span = rule.unit === 'days' ? `${rule.n} days` : rule.unit === 'months' ? `${rule.n} months` : `${rule.n} years`;
  return { endISO, days, text: `${span} from ${prettyDate(eventISO)}, so eligible on ${prettyDate(endISO)} (${days} days)` };
}

/* ═══════════════════════════ 2. the donor desk ═══════════════════════════ */

export const VITALS = {
  tempMaxC: 37.5,
  pulseMin: 50,
  pulseMax: 100,
  sbpMin: 90,
  sbpMax: 180,
  dbpMin: 50,
  dbpMax: 100,
  weightMinKg: 50,
  hbF: 12.5,
  hbFException: 12.0,
  hbM: 13.0,
  hctF: 38,
  hctM: 39,
} as const;

export const INTERVALS = {
  wholeBloodDays: 56,
  doubleRedDays: 112,
  plateletMinDays: 2,
  plateletMaxPerYear: 24,
  plateletMaxPer7Days: 2,
  plateletAfterDoubleDays: 7,
  plasmaAfterWholeBloodDays: 56,
  plasmaAfterWholeBloodSmallEcvDays: 2,
  plateletCountMin: 150,
} as const;

export interface DonorVitals {
  sex: 'F' | 'M';
  ageY: number;
  weightKg: number;
  hb: number;
  pulse: number;
  sbp: number;
  dbp: number;
  tempC: number;
}

export interface DeskFinding {
  kind: 'vital' | 'interval' | 'deferral';
  verdict: 'accept' | 'temporary' | 'permanent';
  what: string;
  rule: string;
  reg: string;
  endISO?: string | null;
  src: string[];
}

export interface Donor {
  id: string;
  name: string;
  vitals: DonorVitals;
  /** last whole blood donation, ISO date, if any */
  lastWholeBlood?: string;
  /** questionnaire answers: deferral rule id -> date of the event */
  answers: { ruleId: string; onISO: string }[];
  /** the donation being asked for */
  wants: 'whole blood' | 'double red cells' | 'platelets' | 'plasma';
  story: string;
}

/** Check vital signs and the haemoglobin, including the female exception. */
export function checkVitals(v: DonorVitals): DeskFinding[] {
  const out: DeskFinding[] = [];
  const push = (what: string, rule: string, verdict: DeskFinding['verdict'] = 'temporary') =>
    out.push({ kind: 'vital', verdict, what, rule, reg: '21 CFR 630.10(f)', src: ['do-cfr63010'] });
  if (v.tempC > VITALS.tempMaxC) push(`Temperature ${v.tempC.toFixed(1)} °C`, `must not exceed ${VITALS.tempMaxC} °C (99.5 °F)`);
  if (v.pulse < VITALS.pulseMin || v.pulse > VITALS.pulseMax) push(`Pulse ${v.pulse}/min`, `must be regular and between ${VITALS.pulseMin} and ${VITALS.pulseMax}/min`);
  if (v.sbp > VITALS.sbpMax || v.sbp < VITALS.sbpMin) push(`Systolic ${v.sbp} mmHg`, `must not be above ${VITALS.sbpMax} nor below ${VITALS.sbpMin} mmHg`);
  if (v.dbp > VITALS.dbpMax || v.dbp < VITALS.dbpMin) push(`Diastolic ${v.dbp} mmHg`, `must not be above ${VITALS.dbpMax} nor below ${VITALS.dbpMin} mmHg`);
  if (v.weightKg < VITALS.weightMinKg) push(`Weight ${v.weightKg} kg`, `must be at least ${VITALS.weightMinKg} kg (110 lb)`);
  const floor = v.sex === 'F' ? VITALS.hbF : VITALS.hbM;
  if (v.hb < floor) {
    const exception = v.sex === 'F' && v.hb >= VITALS.hbFException;
    out.push({
      kind: 'vital',
      verdict: exception ? 'accept' : 'temporary',
      what: `Haemoglobin ${v.hb.toFixed(1)} g/dL`,
      rule: exception
        ? `below the 12.5 g/dL floor, but 630.10(f)(3)(i)(A) lets a female allogeneic donor with 12.0 to 12.5 g/dL donate under an FDA-accepted procedure that protects her health`
        : `a ${v.sex === 'F' ? 'female' : 'male'} allogeneic donor needs at least ${floor.toFixed(1)} g/dL (haematocrit ${v.sex === 'F' ? VITALS.hctF : VITALS.hctM}%)`,
      reg: '21 CFR 630.10(f)(3)',
      src: ['do-cfr63010'],
    });
  }
  return out;
}

/** Check the donation interval against the last whole blood donation. */
export function checkInterval(d: Donor, todayISO: string): DeskFinding[] {
  if (!d.lastWholeBlood) return [];
  const since = daysBetween(d.lastWholeBlood, todayISO);
  const need =
    d.wants === 'double red cells' ? INTERVALS.doubleRedDays
    : d.wants === 'whole blood' ? INTERVALS.wholeBloodDays
    : d.wants === 'plasma' ? INTERVALS.plasmaAfterWholeBloodDays
    : 0;
  if (need === 0 || since >= need) return [];
  return [{
    kind: 'interval',
    verdict: 'temporary',
    what: `${since} days since the last whole blood donation`,
    rule: d.wants === 'plasma'
      ? `plasmapheresis waits ${INTERVALS.plasmaAfterWholeBloodDays} days after a whole blood donation, or ${INTERVALS.plasmaAfterWholeBloodSmallEcvDays} calendar days if the device's extracorporeal volume is under 100 mL`
      : `${d.wants} needs ${need} days (${need / 7} weeks)`,
    reg: '21 CFR 630.15(a)(1)(i) and (b)(6)',
    endISO: addDaysISO(d.lastWholeBlood, need),
    src: ['do-cfr63015'],
  }];
}

export interface DeskOutcome {
  verdict: 'accept' | 'temporary' | 'permanent';
  findings: DeskFinding[];
  /** the latest end date among temporary findings */
  eligibleISO: string | null;
}

export function assessDonor(d: Donor, todayISO: string): DeskOutcome {
  const findings: DeskFinding[] = [...checkVitals(d.vitals), ...checkInterval(d, todayISO)];
  for (const a of d.answers) {
    const rule = DEFERRAL_BY_ID[a.ruleId];
    if (!rule) continue;
    const end = deferralEnd(a.onISO, rule);
    if (rule.unit === 'permanent') {
      findings.push({ kind: 'deferral', verdict: 'permanent', what: rule.event, rule: rule.reason, reg: rule.reg, endISO: null, src: rule.src });
    } else if (rule.unit === 'conditional') {
      findings.push({ kind: 'deferral', verdict: 'temporary', what: rule.event, rule: rule.reason, reg: rule.reg, endISO: null, src: rule.src });
    } else if (rule.n === 0) {
      findings.push({ kind: 'deferral', verdict: 'accept', what: rule.event, rule: rule.reason, reg: rule.reg, endISO: null, src: rule.src });
    } else if (end.endISO && daysBetween(todayISO, end.endISO) > 0) {
      findings.push({ kind: 'deferral', verdict: 'temporary', what: `${rule.event}, ${prettyDate(a.onISO)}`, rule: `${rule.unit === 'months' ? `${rule.n} months` : rule.unit === 'years' ? `${rule.n} years` : `${rule.n} days`}: ${rule.reason}`, reg: rule.reg, endISO: end.endISO, src: rule.src });
    } else {
      findings.push({ kind: 'deferral', verdict: 'accept', what: `${rule.event}, ${prettyDate(a.onISO)}`, rule: `the ${rule.unit === 'months' ? `${rule.n}-month` : rule.unit === 'years' ? `${rule.n}-year` : `${rule.n}-day`} clock has already run out`, reg: rule.reg, endISO: end.endISO, src: rule.src });
    }
  }
  const permanent = findings.some((f) => f.verdict === 'permanent');
  const temporary = findings.filter((f) => f.verdict === 'temporary');
  const dated = temporary.map((f) => f.endISO).filter((x): x is string => !!x).sort();
  return {
    verdict: permanent ? 'permanent' : temporary.length ? 'temporary' : 'accept',
    findings,
    eligibleISO: permanent ? null : dated.length ? dated[dated.length - 1] : null,
  };
}

/* A dozen fixed donors. Synthetic people; the dates are relative to DESK_TODAY. */
export const DESK_TODAY = '2026-06-15';
export const DONORS: Donor[] = [
  { id: 'd1', name: 'Donor A, 34', wants: 'whole blood', vitals: { sex: 'F', ageY: 34, weightKg: 58, hb: 12.2, pulse: 72, sbp: 118, dbp: 74, tempC: 36.8 }, lastWholeBlood: '2026-03-02', answers: [], story: 'Third donation. Haemoglobin 12.2 g/dL on a venous sample.' },
  { id: 'd2', name: 'Donor B, 19', wants: 'whole blood', vitals: { sex: 'M', ageY: 19, weightKg: 62, hb: 13.4, pulse: 58, sbp: 112, dbp: 66, tempC: 36.6 }, lastWholeBlood: '2026-05-10', answers: [], story: 'Campus drive, wants to donate with friends.' },
  { id: 'd3', name: 'Donor C, 41', wants: 'whole blood', vitals: { sex: 'M', ageY: 41, weightKg: 88, hb: 15.1, pulse: 66, sbp: 132, dbp: 82, tempC: 36.9 }, lastWholeBlood: '2026-01-04', answers: [{ ruleId: 'uk-geo', onISO: '1994-07-01' }], story: 'Lived in Manchester as a child, 1988 to 1995, and was told years ago he could never donate.' },
  { id: 'd4', name: 'Donor D, 27', wants: 'whole blood', vitals: { sex: 'F', ageY: 27, weightKg: 54, hb: 13.0, pulse: 80, sbp: 104, dbp: 62, tempC: 36.7 }, answers: [{ ruleId: 'tattoo', onISO: '2026-05-20' }], story: 'New tattoo from a shop in a state that does not regulate tattoo facilities.' },
  { id: 'd5', name: 'Donor E, 52', wants: 'double red cells', vitals: { sex: 'M', ageY: 52, weightKg: 95, hb: 15.8, pulse: 62, sbp: 138, dbp: 86, tempC: 36.5 }, lastWholeBlood: '2026-03-20', answers: [], story: 'Regular double red cell donor, asking for another double today.' },
  { id: 'd6', name: 'Donor F, 23', wants: 'whole blood', vitals: { sex: 'M', ageY: 23, weightKg: 70, hb: 14.6, pulse: 70, sbp: 120, dbp: 70, tempC: 36.8 }, answers: [{ ruleId: 'prep-oral', onISO: '2026-05-01' }], story: 'Takes daily oral pre-exposure prophylaxis; last tablet 1 May.' },
  { id: 'd7', name: 'Donor G, 31', wants: 'whole blood', vitals: { sex: 'F', ageY: 31, weightKg: 66, hb: 13.2, pulse: 76, sbp: 116, dbp: 72, tempC: 36.7 }, answers: [{ ruleId: 'prep-inject', onISO: '2025-11-12' }], story: 'Had a long-acting injectable prophylaxis dose in November 2025.' },
  { id: 'd8', name: 'Donor H, 46', wants: 'whole blood', vitals: { sex: 'M', ageY: 46, weightKg: 79, hb: 14.2, pulse: 74, sbp: 126, dbp: 78, tempC: 36.6 }, answers: [{ ruleId: 'malaria-travel', onISO: '2026-04-28' }], story: 'Back from two weeks in Ghana on 28 April. No fever.' },
  { id: 'd9', name: 'Donor I, 38', wants: 'whole blood', vitals: { sex: 'F', ageY: 38, weightKg: 61, hb: 13.6, pulse: 68, sbp: 110, dbp: 68, tempC: 36.9 }, answers: [{ ruleId: 'malaria-resident', onISO: '2024-02-10' }], story: 'Grew up in Nigeria, moved to Florida in February 2024 after 22 years there.' },
  { id: 'd10', name: 'Donor J, 59', wants: 'whole blood', vitals: { sex: 'M', ageY: 59, weightKg: 84, hb: 14.9, pulse: 64, sbp: 134, dbp: 84, tempC: 36.7 }, answers: [{ ruleId: 'cjd-hgh', onISO: '1985-06-01' }], story: 'Treated with pituitary-derived growth hormone as a boy in the 1980s.' },
  { id: 'd11', name: 'Donor K, 29', wants: 'platelets', vitals: { sex: 'F', ageY: 29, weightKg: 72, hb: 13.9, pulse: 104, sbp: 118, dbp: 70, tempC: 36.8 }, answers: [], story: 'Apheresis platelet donor; came in straight from a run and the pulse was taken at once.' },
  { id: 'd12', name: 'Donor L, 36', wants: 'whole blood', vitals: { sex: 'M', ageY: 36, weightKg: 77, hb: 14.4, pulse: 72, sbp: 122, dbp: 76, tempC: 38.1 }, answers: [{ ruleId: 'transfusion', onISO: '2026-02-14' }], story: 'Had two units of red cells after a road accident in February and feels hot today.' },
];

/* ═══════════════════════════ 3. donor iron ═══════════════════════════ */

/**
 * A two-compartment model of the donor iron cycle, fitted to the STRIDE trial
 * (Kiss 2015) and to the iron content of a 500 mL donation. It is a teaching
 * model, not a validated clinical predictor: see notConfirmed in the content file.
 */
export const IRON = {
  /** mg of iron removed by one 500 mL whole blood donation (Circular of Information) */
  mgPerDonation: 250,
  /** mg of storage iron represented by 1 ng/mL (µg/L) of ferritin */
  mgPerFerritin: 8,
  /** g/dL of haemoglobin lost after one 500 mL donation */
  hbDrop: 1.2,
  /** days to recover 80% of the haemoglobin fall (STRIDE means) */
  hbT80IronLow: 32,
  hbT80NoIronLow: 158,
  hbT80IronHigh: 31,
  hbT80NoIronHigh: 78,
  /** days to median recovery of iron stores (STRIDE medians) */
  ferritinT50Iron: 76,
  ferritinT50NoIron: 200,
  /** the STRIDE cut-off that separated iron-depleted donors */
  ferritinLow: 26,
  /** absent iron stores */
  ferritinAbsent: 12,
  /** below this, erythropoiesis is iron restricted and the haemoglobin ceiling falls */
  ferritinRestrict: 15,
} as const;

export interface IronInput {
  donationsPerYear: number;
  sex: 'F' | 'M';
  startFerritin: number;
  takesIron: boolean;
  months?: number;
}
export interface IronPoint { day: number; ferritin: number; hb: number }
export interface IronResult {
  points: IronPoint[];
  endFerritin: number;
  endHb: number;
  /** the first day ferritin falls below 26 ng/mL, or null */
  firstLowDay: number | null;
  /** the first day ferritin falls below 12 ng/mL, or null */
  firstAbsentDay: number | null;
  /** the first day haemoglobin falls under the donor's sex-specific floor */
  firstDeferDay: number | null;
  donationDays: number[];
  deferredCount: number;
}

export function ironProjection(inp: IronInput): IronResult {
  const months = clamp(inp.months ?? 24, 6, 36);
  const totalDays = Math.round(months * 30.44);
  const perYear = clamp(inp.donationsPerYear, 1, 6);
  const gap = Math.max(INTERVALS.wholeBloodDays, Math.round(365 / perYear));
  const setPoint = clamp(inp.startFerritin, 3, 300);
  const hbFloor = inp.sex === 'F' ? VITALS.hbF : VITALS.hbM;
  const hbSet = inp.sex === 'F' ? 13.4 : 15.0;

  // exponential time constants from the fitted half-lives / 80% times
  const ferritinTau = (inp.takesIron ? IRON.ferritinT50Iron : IRON.ferritinT50NoIron) / Math.LN2;
  const hbT80 = inp.takesIron
    ? (setPoint < IRON.ferritinLow ? IRON.hbT80IronLow : IRON.hbT80IronHigh)
    : (setPoint < IRON.ferritinLow ? IRON.hbT80NoIronLow : IRON.hbT80NoIronHigh);
  const hbTau = hbT80 / -Math.log(0.2);

  let ferritin = setPoint;
  let hb = Math.max(hbSet, hbFloor);
  const points: IronPoint[] = [];
  const donationDays: number[] = [];
  let next = 0;
  let deferred = 0;
  let firstLowDay: number | null = null;
  let firstAbsentDay: number | null = null;
  let firstDeferDay: number | null = null;

  for (let day = 0; day <= totalDays; day++) {
    if (day === next) {
      if (hb >= hbFloor) {
        ferritin = Math.max(3, ferritin - IRON.mgPerDonation / IRON.mgPerFerritin);
        hb = Math.max(8, hb - IRON.hbDrop);
        donationDays.push(day);
      } else {
        deferred++;
        if (firstDeferDay === null) firstDeferDay = day;
      }
      next = day + gap;
    }
    // recovery toward the set point, slowed when stores are empty
    ferritin += (setPoint - ferritin) * (1 - Math.exp(-1 / ferritinTau));
    const ceiling = ferritin < IRON.ferritinRestrict ? hbSet - (IRON.ferritinRestrict - ferritin) * 0.12 : hbSet;
    hb += (Math.max(8.5, ceiling) - hb) * (1 - Math.exp(-1 / hbTau));
    ferritin = clamp(ferritin, 3, 400);
    hb = clamp(hb, 8, 19);
    if (firstLowDay === null && ferritin < IRON.ferritinLow) firstLowDay = day;
    if (firstAbsentDay === null && ferritin < IRON.ferritinAbsent) firstAbsentDay = day;
    if (day % 5 === 0 || day === totalDays) points.push({ day, ferritin: round(ferritin, 1), hb: round(hb, 2) });
  }
  return { points, endFerritin: round(ferritin, 1), endHb: round(hb, 2), firstLowDay, firstAbsentDay, firstDeferDay, donationDays, deferredCount: deferred };
}

/* ═══════════════════════════ 4. window period and risk ═══════════════════════════ */

export interface Agent {
  id: 'hiv' | 'hcv' | 'hbv';
  name: string;
  marker: string;
  /** days from exposure to the start of detectable ramp-up viraemia (fitted, see below) */
  eclipseD: number;
  /** doubling time of the nucleic acid in the ramp-up phase, days */
  doublingD: number;
  /** copies/mL detected 95% of the time by an individual-donation nucleic acid test */
  lod95: number;
  /** published window period of the antibody or antigen screening test, days */
  serologyD: number;
  serologyName: string;
  /** published window period with nucleic acid testing, days */
  publishedNatD: number;
  src: string[];
  doublingSrc: string[];
}

export const AGENTS: Agent[] = [
  { id: 'hiv', name: 'HIV-1', marker: 'HIV RNA', eclipseD: 5.6, doublingD: 0.85, lod95: 8.3, serologyD: 22, serologyName: 'anti-HIV enzyme immunoassay', publishedNatD: 11, src: ['do-window', 'do-vermeulen'], doublingSrc: ['do-vermeulen'] },
  { id: 'hcv', name: 'Hepatitis C', marker: 'HCV RNA', eclipseD: 5.6, doublingD: 0.45, lod95: 52.3, serologyD: 66, serologyName: 'anti-HCV enzyme immunoassay', publishedNatD: 10, src: ['do-window', 'do-busch12'], doublingSrc: ['do-glynn'] },
  { id: 'hbv', name: 'Hepatitis B', marker: 'HBV DNA', eclipseD: 9.6, doublingD: 2.6, lod95: 10, serologyD: 45, serologyName: 'HBsAg chemiluminescence immunoassay', publishedNatD: 28.6, src: ['do-window', 'do-lewin'], doublingSrc: ['do-lewin'] },
];
export const AGENT_BY_ID: Record<string, Agent> = Object.fromEntries(AGENTS.map((a) => [a.id, a]));

/** Nucleic acid concentration in the donor's plasma on a given day after exposure, copies/mL. */
export function viralLoad(a: Agent, day: number): number {
  if (day <= a.eclipseD) return 0;
  return Math.pow(2, (day - a.eclipseD) / a.doublingD);
}

/**
 * Probability that a test detects a sample at a given concentration, from the
 * single-hit Poisson model that defines a 95% limit of detection:
 * P = 1 - exp(-ln(20) * c / LOD95). A minipool dilutes the sample by the pool size.
 */
export function detectProb(copies: number, lod95: number, poolSize = 1): number {
  const pool = clamp(poolSize, 1, 96);
  if (!(copies > 0) || !(lod95 > 0)) return 0;
  return clamp(1 - Math.exp((-Math.LN2 * 4.3219 * copies) / (pool * lod95)), 0, 1);
}

/** The first day a test of this pool size reaches a 95% chance of detection. */
export function natWindowDay(a: Agent, poolSize = 1): number {
  const target = poolSize * a.lod95;
  return round(a.eclipseD + a.doublingD * Math.log2(target), 1);
}

/** What a donation drawn on this day would do. */
export function donationVerdict(a: Agent, day: number, poolSize: number) {
  const copies = viralLoad(a, day);
  const p = detectProb(copies, a.lod95, poolSize);
  const serologyPositive = day >= a.serologyD;
  const infectious = copies > 0 || day >= a.eclipseD;
  return {
    copies,
    detectProb: p,
    serologyPositive,
    infectious,
    caught: p >= 0.95 || serologyPositive,
    tone: p >= 0.95 || serologyPositive ? ('ok' as const) : infectious ? ('stop' as const) : ('warn' as const),
  };
}

/** Residual risk from the incidence/window-period model. */
export function residualRisk(incidencePer100kPersonYears: number, windowDays: number) {
  const inc = clamp(incidencePer100kPersonYears, 0, 1000);
  const w = clamp(windowDays, 0, 365);
  const perMillion = (inc / 1e5) * (w / 365.25) * 1e6;
  return { perMillion: round(perMillion, 4), oneIn: perMillion > 0 ? Math.round(1e6 / perMillion) : Infinity };
}

/** Everyday risks of death, for the log scale. Each is a published annual or lifetime figure. */
export const RISK_ANCHORS: { label: string; oneIn: number; src: string[] }[] = [
  { label: 'Death from any preventable cause, US lifetime odds', oneIn: 22, src: ['do-nsc'] },
  { label: 'Death in a motor vehicle crash, US lifetime odds', oneIn: 101, src: ['do-nsc'] },
  { label: 'Death by drowning, US lifetime odds', oneIn: 1025, src: ['do-nsc'] },
  { label: 'Death by choking on food, US lifetime odds', oneIn: 2367, src: ['do-nsc'] },
  { label: 'HIV per transfusion, US, under indefinite MSM deferral', oneIn: 23_300_000, src: ['do-ttims'] },
  { label: 'HIV per transfusion, US, under the 3-month deferral', oneIn: 49_500_000, src: ['do-ttims'] },
  { label: 'HIV per transfusion, US, after individual donor assessment', oneIn: 36_500_000, src: ['do-ttims'] },
];

/** States and the District of Columbia with year-round regional Babesia testing. */
export const BABESIA_STATES = ['CT', 'DE', 'ME', 'MD', 'MA', 'MN', 'NH', 'NJ', 'NY', 'PA', 'RI', 'VT', 'VA', 'WI', 'DC'] as const;

/* ═══════════════════════════ 5. bedside administration ═══════════════════════════ */

export const BEDSIDE = {
  /** the Circular's filter range, microns */
  filterMinUm: 150,
  filterMaxUm: 260,
  /** hours from entering the container to the end of the transfusion */
  maxHours: 4,
  /** the only solution that may share the line */
  compatibleFluid: '0.9% sodium chloride injection USP',
} as const;

export type Product = 'red cells' | 'platelets' | 'plasma' | 'cryoprecipitate';

export interface RateInput {
  product: Product;
  /** adult: the unit volume; paediatric: computed from mL/kg */
  mode: 'adult' | 'paediatric';
  weightKg: number;
  mlPerKg: number;
  volumeMl: number;
  hours: number;
  startHHMM: string;
  dropFactor: number;
}

export interface RatePlan {
  volumeMl: number;
  hours: number;
  mlPerHour: number;
  dropsPerMin: number;
  firstFifteenMl: number;
  firstFifteenRate: number;
  endHHMM: string;
  mustFinishHHMM: string;
  overFourHours: boolean;
  splitInto: number;
  note: string;
}

export function addMinutesHHMM(hhmm: string, minutes: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = ((((h || 0) * 60 + (m || 0) + Math.round(minutes)) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export function ratePlan(inp: RateInput): RatePlan {
  const weight = clamp(inp.weightKg, 0.5, 150);
  const volumeMl = inp.mode === 'paediatric' ? round(clamp(inp.mlPerKg, 1, 25) * weight, 0) : round(clamp(inp.volumeMl, 10, 600), 0);
  const hours = clamp(inp.hours, 0.5, 6);
  const mlPerHour = round(volumeMl / hours, 1);
  const df = clamp(inp.dropFactor, 10, 60);
  const dropsPerMin = round((mlPerHour * df) / 60, 0);
  // the first 15 minutes run slowly: the Circular asks for a cautious start under observation
  const firstFifteenRate = round(Math.min(mlPerHour, inp.mode === 'paediatric' ? Math.max(5, weight * 1) : 60), 1);
  const firstFifteenMl = round(firstFifteenRate / 4, 1);
  const endHHMM = addMinutesHHMM(inp.startHHMM, hours * 60);
  const mustFinishHHMM = addMinutesHHMM(inp.startHHMM, BEDSIDE.maxHours * 60);
  const overFourHours = hours > BEDSIDE.maxHours;
  const splitInto = overFourHours ? Math.ceil(hours / BEDSIDE.maxHours) : 1;
  return {
    volumeMl,
    hours,
    mlPerHour,
    dropsPerMin,
    firstFifteenMl,
    firstFifteenRate,
    endHHMM,
    mustFinishHHMM,
    overFourHours,
    splitInto,
    note: overFourHours
      ? `${hours} hours breaks the 4-hour limit. Ask the blood bank to split the unit into ${splitInto} aliquots in a closed system and run each inside 4 hours.`
      : `Finishes at ${endHHMM}, inside the 4-hour limit that runs out at ${mustFinishHHMM}.`,
  };
}

/* The bedside check: what must match, and what happens when it does not. */
export interface CheckField {
  id: string;
  label: string;
  wristband: string;
  bagOrForm: string;
  matches: boolean;
  consequence: string;
  src: string[];
}

export type LineFluid = 'saline' | 'lactated-ringer' | 'dextrose5' | 'none';

export interface LineInput {
  fluid: LineFluid;
  gauge: number;
  warmerC: number;
  pressureMmHg: number;
  product: Product;
}

export interface LineResult {
  tone: 'ok' | 'warn' | 'stop';
  haemolysis: number;
  clot: boolean;
  title: string;
  why: string;
  src: string[];
}

/**
 * Qualitative bench result for a line set-up. The haemolysis figure is an index
 * from 0 (none) to 1 (gross), not a measured percentage.
 */
export function lineResult(inp: LineInput): LineResult {
  const src = ['do-circular'];
  if (inp.fluid === 'dextrose5') {
    return { tone: 'stop', haemolysis: 0.9, clot: false, title: '5% dextrose in water: visible haemolysis', why: 'A hypotonic solution swells and bursts the red cells. Only 0.9% sodium chloride may share the line unless FDA has approved the addition or the facility has validated it.', src };
  }
  if (inp.fluid === 'lactated-ringer') {
    return { tone: 'stop', haemolysis: 0.15, clot: true, title: 'Lactated Ringer\u2019s: clot in the filter', why: 'The calcium in lactated Ringer\u2019s overcomes the citrate in the component and the unit clots. In vitro work in rapid-infusion conditions has found little clotting, but the Circular is unambiguous: a calcium-containing solution should never be added to or infused through the same tubing as a citrated component.', src };
  }
  const warmerTooHot = inp.warmerC > 42;
  const smallBore = inp.gauge >= 25;
  const highPressure = inp.pressureMmHg > 300;
  const idx = (warmerTooHot ? 0.6 : 0) + (smallBore && highPressure ? 0.35 : smallBore ? 0.1 : 0) + (highPressure ? 0.1 : 0);
  if (warmerTooHot) {
    return { tone: 'stop', haemolysis: clamp(idx, 0, 1), clot: false, title: `Warmer at ${inp.warmerC} °C: thermal haemolysis`, why: 'Red cells begin to haemolyse above about 42 °C. A blood warmer must be a device made for the purpose, with an audible alarm and a visible temperature, never a microwave, a water bath or a radiator.', src };
  }
  if (smallBore && highPressure) {
    return { tone: 'warn', haemolysis: clamp(idx, 0, 1), clot: false, title: `${inp.gauge} G needle at ${inp.pressureMmHg} mmHg: mechanical haemolysis`, why: 'Shear through a narrow lumen under pressure shaves red cells. Pressure devices must apply even pressure over the whole bag and stay at or below 300 mmHg; for a small cannula, slow the infusion instead.', src };
  }
  if (smallBore) {
    return { tone: 'ok', haemolysis: clamp(idx, 0, 1), clot: false, title: `${inp.gauge} G needle, gravity: acceptable`, why: 'A 25 G cannula transfuses safely under gravity or a syringe pump at paediatric rates. The limit is flow, not haemolysis, until pressure is added.', src };
  }
  return { tone: 'ok', haemolysis: clamp(idx, 0, 1), clot: false, title: 'Line set-up is sound', why: `${BEDSIDE.compatibleFluid} through a ${BEDSIDE.filterMinUm}-${BEDSIDE.filterMaxUm} micron filter, a device warmer at or below 42 °C and pressure at or below 300 mmHg.`, src };
}

/* ═══════════════════════════ 6. quality and hemovigilance ═══════════════════════════ */

/** Annual SHOT Report 2025 headline data (UK). */
export const SHOT = {
  year: 2025,
  total: 4046,
  nearMiss: 1370,
  nearMissPct: 33.9,
  error: 3358,
  errorPct: 83.0,
  deaths: 54,
  deathsDefinite: 1,
  majorMorbidity: 160,
  aboRedCell: 5,
  aboPlasma: 3,
} as const;

export interface Barrier {
  id: string;
  label: string;
  what: string;
  /** which layers of the pyramid it acts on */
  stops: string[];
  /** proportion of error reports this layer plausibly intercepts, as a teaching estimate */
  share: number;
  note: string;
  src: string[];
}

export const BARRIERS: Barrier[] = [
  { id: 'second-sample', label: 'Second sample before a first ABO', what: 'a second, separately drawn sample to confirm the ABO group of a first-time patient', stops: ['sample'], share: 0.9, note: 'Wrong blood in tube is the error this stops: one patient\u2019s blood labelled with another patient\u2019s details. It does nothing for an error made after the group is known.', src: ['do-shot'] },
  { id: 'eid', label: 'Electronic identification at the bedside', what: 'scanning the wristband and the bag at the bedside, with the device refusing a mismatch', stops: ['sample', 'administration'], share: 0.75, note: 'It stops both ends: the sample taken from the wrong patient and the unit hung on the wrong patient. It cannot stop a laboratory selection error or a missing special requirement.', src: ['do-shot'] },
  { id: 'two-person', label: 'Two-person bedside check', what: 'two staff independently checking the identifiers against the bag', stops: ['administration'], share: 0.4, note: 'Two people reading the same label at the same time often check as one. The evidence favours an independent check, or a device, over a shared ritual.', src: ['do-shot'] },
  { id: 'checklist', label: 'Special requirements checklist', what: 'a required field for irradiated, CMV-negative or washed components on every request', stops: ['laboratory'], share: 0.55, note: 'The commonest harm-carrying laboratory error is a missing special requirement, not a wrong group.', src: ['do-shot'] },
  { id: 'none', label: 'No extra barrier', what: 'the baseline', stops: [], share: 0, note: 'The pyramid as reported.', src: ['do-shot'] },
];

export interface PyramidLayer { id: string; label: string; n: number; note: string }

export function shotPyramid(barrierId: string): { layers: PyramidLayer[]; prevented: number; barrier: Barrier } {
  const barrier = BARRIERS.find((b) => b.id === barrierId) ?? BARRIERS[BARRIERS.length - 1];
  const sampleShare = 0.21;
  const labShare = 0.3;
  const adminShare = 0.29;
  const share =
    (barrier.stops.includes('sample') ? sampleShare : 0) +
    (barrier.stops.includes('laboratory') ? labShare : 0) +
    (barrier.stops.includes('administration') ? adminShare : 0);
  const prevented = Math.round(SHOT.error * share * barrier.share);
  const scale = (n: number) => Math.max(0, n - Math.round((n * prevented) / SHOT.error));
  return {
    barrier,
    prevented,
    layers: [
      { id: 'near', label: 'Near misses caught before transfusion', n: SHOT.nearMiss, note: 'a third of everything reported' },
      { id: 'error', label: 'Error reports', n: scale(SHOT.error), note: '83% of all reports' },
      { id: 'morbidity', label: 'Major morbidity', n: scale(SHOT.majorMorbidity), note: 'severe harm' },
      { id: 'abo', label: 'ABO-incompatible red cell transfusions', n: scale(SHOT.aboRedCell), note: 'the never event' },
      { id: 'death', label: 'Deaths related to transfusion', n: scale(SHOT.deaths), note: `${SHOT.deathsDefinite} of imputability definite` },
    ],
  };
}

/* ISBT 128 label decoding. */
export interface DinParts { fin: string; year: string; serial: string; ok: boolean; why: string }
export function decodeDin(raw: string): DinParts {
  const din = raw.replace(/[\s-]/g, '').toUpperCase();
  const ok = /^[A-Z0-9]{5}[0-9]{8}$/.test(din);
  return {
    fin: din.slice(0, 5),
    year: din.slice(5, 7),
    serial: din.slice(7, 13),
    ok,
    why: ok
      ? 'Thirteen characters: a 5-character facility identification number issued by ICCBBA, a 2-digit year, a 6-digit sequence number.'
      : 'A donation identification number is 13 characters: 5 for the facility, 2 for the year, 6 for the sequence.',
  };
}
export interface ProductParts { description: string; donationType: string; division: string; ok: boolean }
export function decodeProductCode(raw: string): ProductParts {
  const c = raw.replace(/\s/g, '').toUpperCase();
  return { description: c.slice(0, 5), donationType: c.slice(5, 6), division: c.slice(6, 8), ok: /^[A-Z0-9]{8}$/.test(c) };
}

/* Storage traces and the keep / quarantine / discard decision. */
export interface StorageSpec { id: string; product: string; lowC: number; highC: number; transitLowC: number; transitHighC: number; reg: string; src: string[] }
export const STORAGE: StorageSpec[] = [
  { id: 'rbc', product: 'Red Blood Cells', lowC: 1, highC: 6, transitLowC: 1, transitHighC: 10, reg: '21 CFR 610.53 for storage, 600.15 for transit', src: ['do-cfr60015'] },
  { id: 'plt', product: 'Platelets', lowC: 20, highC: 24, transitLowC: 20, transitHighC: 24, reg: '21 CFR 600.15: as close as possible to 20 to 24 °C', src: ['do-cfr60015'] },
  { id: 'ffp', product: 'Plasma, frozen', lowC: -80, highC: -18, transitLowC: -80, transitHighC: -18, reg: '21 CFR 600.15: -18 °C or colder', src: ['do-cfr60015'] },
  { id: 'thawed', product: 'Thawed plasma', lowC: 1, highC: 6, transitLowC: 1, transitHighC: 10, reg: '21 CFR 610.53', src: ['do-cfr60015'] },
];
export const STORAGE_BY_ID: Record<string, StorageSpec> = Object.fromEntries(STORAGE.map((s) => [s.id, s]));

export interface StorageVerdict { action: 'keep' | 'quarantine' | 'discard'; title: string; why: string; peakC: number; minutesOut: number; src: string[] }

export function storageVerdict(productId: string, trace: number[], minutesPerPoint = 15): StorageVerdict {
  const spec = STORAGE_BY_ID[productId] ?? STORAGE[0];
  const clean = trace.filter((t) => Number.isFinite(t));
  if (!clean.length) return { action: 'keep', title: 'No trace', why: 'Nothing recorded.', peakC: spec.lowC, minutesOut: 0, src: spec.src };
  const peak = Math.max(...clean);
  const trough = Math.min(...clean);
  const outPoints = clean.filter((t) => t > spec.highC || t < spec.lowC).length;
  const minutesOut = outPoints * minutesPerPoint;
  if (!outPoints) return { action: 'keep', title: 'In range throughout', why: `${spec.product} stayed within ${spec.lowC} to ${spec.highC} °C. Record the trace and move on.`, peakC: peak, minutesOut: 0, src: spec.src };
  if (productId === 'rbc') {
    if (peak <= spec.transitHighC && minutesOut <= 30) {
      return { action: 'keep', title: `Excursion to ${peak.toFixed(1)} °C for ${minutesOut} minutes: keep`, why: 'Red cells stayed at or below 10 °C and were out for no more than 30 minutes, the limit most US services use for reissue. In one study, core temperature after a 30-minute room-temperature exposure ran 7.3 to 11.6 °C and bacterial growth was no different at 60 minutes.', peakC: peak, minutesOut, src: ['do-cfr60015', 'do-30min'] };
    }
    return { action: peak > 10 ? 'discard' : 'quarantine', title: `Excursion to ${peak.toFixed(1)} °C for ${minutesOut} minutes`, why: peak > 10 ? 'Above 10 °C the unit is outside both the storage and the transit range and cannot be reissued; discard it and file a biological product deviation report if it was distributed.' : 'Inside 10 °C but beyond the time limit: quarantine, and let the medical director decide on the documented trace.', peakC: peak, minutesOut, src: ['do-cfr60015', 'do-cfr606171'] };
  }
  if (productId === 'plt') {
    return { action: peak > 30 || trough < 15 ? 'discard' : 'quarantine', title: `Platelet incubator reached ${peak.toFixed(1)} °C`, why: 'Platelets are stored at 20 to 24 °C with continuous agitation. A warm excursion accelerates bacterial growth and glycolysis; a cold one causes clustering and rapid clearance. Quarantine, and discard where the excursion is large.', peakC: peak, minutesOut, src: ['do-cfr60015'] };
  }
  return { action: peak > -18 ? 'discard' : 'quarantine', title: `Freezer reached ${peak.toFixed(1)} °C`, why: 'Frozen plasma and cryoprecipitate must stay at -18 °C or colder. A thaw-refreeze cycle destroys factor VIII activity and cannot be undone.', peakC: peak, minutesOut, src: ['do-cfr60015'] };
}

/* Reporting duties. */
export interface ReportDuty {
  id: string;
  event: string;
  who: string;
  toWhom: string;
  initial: string;
  written: string;
  reg: string;
  trap?: string;
  src: string[];
}

export const REPORT_DUTIES: ReportDuty[] = [
  {
    id: 'fatality',
    event: 'A complication of transfusion confirmed to be fatal',
    who: 'the facility that performed the compatibility tests',
    toWhom: 'the Director, Office of Compliance and Biologics Quality, CBER',
    initial: 'as soon as possible, by telephone, facsimile, express mail or electronic mail',
    written: 'a written report of the investigation within 7 days of the fatality',
    reg: '21 CFR 606.170(b)',
    trap: 'Not "within 24 hours". The initial notification has no fixed clock: it is as soon as possible. Only the written report has a deadline, and it is 7 days.',
    src: ['do-cfr606170'],
  },
  {
    id: 'donor-fatality',
    event: 'A complication of blood collection confirmed to be fatal',
    who: 'the collecting facility',
    toWhom: 'the Director, Office of Compliance and Biologics Quality, CBER',
    initial: 'as soon as possible',
    written: 'within 7 days of the fatality',
    reg: '21 CFR 606.170(b)',
    src: ['do-cfr606170'],
  },
  {
    id: 'reaction',
    event: 'Any suspected transfusion reaction that is not fatal',
    who: 'the collecting or transfusing facility',
    toWhom: 'nobody at FDA; the record stays in the facility, and a copy goes to the collecting facility or manufacturer where the product was at fault',
    initial: 'no external notification',
    written: 'a thorough investigation with conclusions and follow-up, kept as part of the record for that unit',
    reg: '21 CFR 606.170(a)',
    trap: 'There is no 7-day FDA report for a non-fatal serious adverse event. That number belongs to the fatality report.',
    src: ['do-cfr606170'],
  },
  {
    id: 'bpdr',
    event: 'A deviation or unexpected event in manufacturing, testing, processing, packing, labelling, holding or distribution, for a product that was distributed',
    who: 'the licensed manufacturer, registered establishment or transfusion service that had control of the product',
    toWhom: 'FDA, as a biological product deviation report',
    initial: 'as soon as possible',
    written: 'no later than 45 calendar days from the day information suggesting a reportable event was received',
    reg: '21 CFR 606.171(c)',
    trap: 'The clock starts when anyone under your control learns of the event, not when the investigation closes. A deviation caught before the product left is not reportable under this section.',
    src: ['do-cfr606171'],
  },
  {
    id: 'nhsn',
    event: 'Any adverse reaction or incident, for surveillance',
    who: 'the facility, voluntarily',
    toWhom: 'the CDC National Healthcare Safety Network Hemovigilance Module',
    initial: 'no statutory clock',
    written: 'each reaction with an imputability (definite to ruled out) and a severity (non-severe to death); denominators through the Annual Facility Survey',
    reg: 'NHSN Hemovigilance Module protocol',
    trap: 'NHSN is voluntary surveillance, not a regulatory report. Filing with NHSN does not discharge the FDA duty, and the FDA report does not discharge NHSN.',
    src: ['do-nhsn'],
  },
  {
    id: 'register',
    event: 'Operating a blood establishment',
    who: 'the owner or operator',
    toWhom: 'FDA, blood establishment registration',
    initial: 'within 5 days of starting the operation or of a licence application',
    written: 'renewed annually between 1 October and 31 December',
    reg: '21 CFR 607.21',
    src: ['do-cfr60721'],
  },
];

/* ═══════════════════════════ self-tests ═══════════════════════════ */

const tattoo = DEFERRAL_BY_ID['tattoo'];
const t1 = deferralEnd('2026-01-15', tattoo);
const risk = residualRisk(1.5, 9.1);
const plan = ratePlan({ product: 'red cells', mode: 'adult', weightKg: 70, mlPerKg: 10, volumeMl: 300, hours: 2, startHHMM: '13:00', dropFactor: 10 });
const peds = ratePlan({ product: 'red cells', mode: 'paediatric', weightKg: 3.2, mlPerKg: 15, volumeMl: 0, hours: 3, startHHMM: '08:30', dropFactor: 60 });
const hiv = AGENT_BY_ID['hiv'];
const hbv = AGENT_BY_ID['hbv'];

export const TESTS: SelfTest[] = [
  ['Deferral clock: a 3-month tattoo deferral dated 15 Jan 2026 ends 15 Apr 2026, 90 days on', t1.days ?? -1, 90, 0],
  ['Deferral clock: the 2-year injectable prophylaxis deferral from 12 Nov 2025 ends 12 Nov 2027', daysBetween('2025-11-12', deferralEnd('2025-11-12', DEFERRAL_BY_ID['prep-inject']).endISO ?? '2025-11-12'), 730, 0],
  ['Whole blood donation interval', INTERVALS.wholeBloodDays, 56, 0],
  ['Residual risk: incidence 1.5 per 100,000 person-years and a 9.1-day window give 0.3737 per million donations', risk.perMillion, 0.3737, 0.0005],
  ['Residual risk: the same inputs give about 1 in 2,676,000 donations', risk.oneIn, 2676000, 2000],
  ['Rate planner: 300 mL over 2 hours is 150 mL/h', plan.mlPerHour, 150, 0.01],
  ['Rate planner: 150 mL/h through a 10 drops/mL set is 25 drops/min', plan.dropsPerMin, 25, 0.01],
  ['Rate planner: a transfusion started at 13:00 and finishing in 2 hours ends at 15:00', Number(plan.endHHMM.replace(':', '')), 1500, 0],
  ['Rate planner: the 4-hour limit on a unit entered at 13:00 runs out at 17:00', Number(plan.mustFinishHHMM.replace(':', '')), 1700, 0],
  ['Rate planner: 15 mL/kg for a 3.2 kg neonate is 48 mL', peds.volumeMl, 48, 0.5],
  ['Minipool detection: a 100 copies/mL sample in a pool of 16, against a 95% limit of detection of 8.3 copies/mL, is caught 89.5% of the time', detectProb(100, 8.3, 16), 0.8952, 0.002],
  ['Individual testing of the same sample is essentially certain', detectProb(100, 8.3, 1), 1, 0.001],
  ['HIV window: the fitted curve reaches 95% detection by individual nucleic acid testing on day 8.2', natWindowDay(hiv, 1), 8.2, 0.1],
  ['HIV window: a pool of 16 pushes that to day 11.6', natWindowDay(hiv, 16), 11.6, 0.1],
  ['HBV window: a pool of 16 reproduces the published 28.6-day window', natWindowDay(hbv, 16), 28.6, 0.2],
  ['Donation identification number: the facility code is the first 5 characters', decodeDin('W123426000417').fin === 'W1234' ? 1 : 0, 1, 0],
  ['A 26-day-old red cell unit out for 20 minutes with a peak of 9 °C may be kept', storageVerdict('rbc', [4, 6, 9, 5], 10).action === 'keep' ? 1 : 0, 1, 0],
  ['A red cell unit that reached 14 °C is discarded', storageVerdict('rbc', [4, 8, 14], 10).action === 'discard' ? 1 : 0, 1, 0],
];
