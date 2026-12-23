import type { SelfTest } from './types';

/* ═════════ ABO basics ═════════ */
export type Abo = 'O' | 'A' | 'B' | 'AB';
export const ABOS: Abo[] = ['O', 'A', 'B', 'AB'];
export type Freq = Record<Abo, number>;
/** US white population and the Nurses' Health Study cohort, fractions (same published table). */
export const FREQ_US_WHITE: Freq = { O: 0.45, A: 0.4, B: 0.11, AB: 0.04 };
export const FREQ_NHS: Freq = { O: 0.43, A: 0.36, B: 0.13, AB: 0.08 };

const antigens: Record<Abo, string> = { O: '', A: 'A', B: 'B', AB: 'AB' };
/** Red cells of `donor` into `recipient`: true when the recipient's plasma holds the matching antibody. */
export const redCellsIncompatible = (donor: Abo, recipient: Abo) => [...antigens[donor]].some((a) => !antigens[recipient].includes(a));
/** Plasma of `donor` into `recipient`: true when donor plasma holds an antibody to the recipient's antigen. */
export const plasmaIncompatible = (donor: Abo, recipient: Abo) => redCellsIncompatible(recipient, donor);

/** Make four fractions that sum to 1 from any non-negative numbers. */
export function normalise(f: Freq): Freq {
  const s = ABOS.reduce((t, k) => t + Math.max(0, f[k]), 0);
  if (s <= 0) return { ...FREQ_US_WHITE };
  return { O: Math.max(0, f.O) / s, A: Math.max(0, f.A) / s, B: Math.max(0, f.B) / s, AB: Math.max(0, f.AB) / s };
}
/** Chance that two random people share an ABO group (a silent wrong tube). */
export const pSameGroup = (f: Freq) => ABOS.reduce((s, k) => s + f[k] * f[k], 0);
/** Chance that red cells matched to a random wrong person are ABO-incompatible with the right one. */
export const pWrongIncompatible = (f: Freq) => ABOS.reduce((s, w) => s + ABOS.reduce((t, p) => t + (redCellsIncompatible(w, p) ? f[w] * f[p] : 0), 0), 0);

/* ═════════ seeded random numbers ═════════ */
export function rng(seed: number) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (f: Freq, u: number): Abo => { let c = 0; for (const k of ABOS) { c += f[k]; if (u < c) return k; } return 'AB'; };

/* ═════════ wrong blood in tube ═════════ */
export const WBIT_MANUAL = 1 / 3046;
export const WBIT_ELECTRONIC = 1 / 14606;
/** SHOT 2025: share of WBIT reports with the tube labelled away from the patient. */
export const SHARE_LABEL_AWAY = 0.338;
export type SecondSample = 'none' | 'same' | 'separate';
export interface WbitSettings { electronic: boolean; alwaysBedside: boolean; second: SecondSample; history: number; freq: Freq }
/** Events per sample. Always labelling at the bedside removes the reported share of manual events. */
export const wbitRate = (s: Pick<WbitSettings, 'electronic' | 'alwaysBedside'>) => (s.electronic ? WBIT_ELECTRONIC : WBIT_MANUAL * (s.alwaysBedside ? 1 - SHARE_LABEL_AWAY : 1));
export type Fate = 'caught' | 'silent' | 'missed-ok' | 'missed-aboi';
/** What the laboratory can see when the blood of `actual` sits in the tube of `patient`. */
export function fateOf(patient: Abo, actual: Abo, hasHistory: boolean, second: SecondSample): Fate {
  if (patient === actual) return 'silent';
  if (hasHistory || second === 'separate') return 'caught';
  return redCellsIncompatible(actual, patient) ? 'missed-aboi' : 'missed-ok';
}
export interface WbitEvent { at: number; patient: Abo; actual: Abo; fate: Fate }
export function simulateWbit(n: number, s: WbitSettings, seed: number): WbitEvent[] {
  const r = rng(seed);
  const rate = wbitRate(s);
  const out: WbitEvent[] = [];
  for (let i = 0; i < n; i++) {
    if (r() >= rate) continue;
    const patient = pick(s.freq, r());
    const actual = pick(s.freq, r());
    out.push({ at: i + 1, patient, actual, fate: fateOf(patient, actual, r() < s.history, s.second) });
  }
  return out;
}
/** Expected counts for n samples, from the same assumptions as the simulation. */
export function expectedWbit(n: number, s: WbitSettings) {
  const total = n * wbitRate(s);
  const silent = total * pSameGroup(s.freq);
  const unseen = s.second === 'separate' ? 0 : 1 - s.history;
  const missedAboi = total * pWrongIncompatible(s.freq) * unseen;
  const missedOk = (total - silent) * unseen - missedAboi;
  return { total, silent, missedAboi, missedOk, caught: total - silent - missedAboi - missedOk };
}

/* ═════════ sample expiry ═════════ */
const DAY = 86400000;
const toUtc = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const addDays = (iso: string, n: number) => new Date(toUtc(iso) + n * DAY).toISOString().slice(0, 10);
export const dayDiff = (a: string, b: string) => Math.round((toUtc(b) - toUtc(a)) / DAY);
export const isoNumber = (iso: string) => Number(iso.replace(/-/g, ''));
export const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const weekday = (iso: string) => WEEK[new Date(toUtc(iso)).getUTCDay()];

export interface SampleHistory { exposure: 'none' | 'transfused' | 'pregnant' | 'unknown'; ageDays: number; infantClean: boolean; policyDays: number }
export interface SampleRule { lastDay: number; rule: string; why: string; infant: boolean }
/** Last usable day after collection (day 0 = day of draw), with the rule that sets it. */
export function sampleRule(h: SampleHistory): SampleRule {
  if (h.ageDays < 120 && h.infantClean) {
    return { lastDay: 120 - h.ageDays, rule: 'Infant under 4 months', infant: true, why: 'ABO, RhD, a clean screen and a negative DAT are on file. Infants this young rarely make their own red cell antibodies, so many laboratories do not repeat testing until 4 months of age or discharge.' };
  }
  if (h.exposure !== 'none') {
    const what = h.exposure === 'transfused' ? 'Transfused in the last 3 months' : h.exposure === 'pregnant' ? 'Pregnant in the last 3 months' : 'History unknown';
    return { lastDay: 3, rule: '3-day rule', infant: false, why: `${what}: a new antibody can appear within days, so the plasma tested must be recent.${h.exposure === 'unknown' ? ' No reliable answer counts as exposed.' : ''}` };
  }
  return { lastDay: Math.max(3, h.policyDays), rule: h.policyDays > 3 ? 'Extended sample by local policy' : '3-day default', infant: false, why: h.policyDays > 3 ? 'No transfusion and no pregnancy in 3 months, so no new antibody is expected. The answer must still be true on the day of surgery.' : 'Many laboratories apply 3 days to everyone, because the history is often unreliable.' };
}

/* ═════════ agglutination: patients, tests, grades ═════════ */
export interface Rx { g: number; mf?: boolean; roul?: boolean }
export const gradeText = (r: Rx) => (r.mf ? 'mf' : r.g === 0 ? '0' : r.g < 1 ? 'w+' : `${Math.round(r.g)}+`);
export type BaseTest = 'A' | 'B' | 'D' | 'ctrl' | 'A1c' | 'Bc';
export const BASE_TESTS: { key: BaseTest; label: string; what: string }[] = [
  { key: 'A', label: 'anti-A', what: 'patient cells' },
  { key: 'B', label: 'anti-B', what: 'patient cells' },
  { key: 'D', label: 'anti-D', what: 'patient cells' },
  { key: 'ctrl', label: 'control', what: 'patient cells' },
  { key: 'A1c', label: 'A1 cells', what: 'patient plasma' },
  { key: 'Bc', label: 'B cells', what: 'patient plasma' },
];
export type ExtraTest = 'lectin' | 'clone' | 'saline' | 'warm' | 'mneg' | 'ocells' | 'enhance' | 'history';
export const EXTRA_TESTS: { key: ExtraTest; label: string; does: string }[] = [
  { key: 'history', label: 'Check the record', does: 'Age, transfusion, transplant, diagnosis, earlier groups' },
  { key: 'saline', label: 'Wash and saline replacement', does: 'Take the patient plasma away and read again in saline' },
  { key: 'warm', label: 'Warm wash and 37 °C', does: 'Wash the cells in 37 °C saline and read the plasma tests warm' },
  { key: 'lectin', label: 'Dolichos lectin + A2 cells', does: 'Lectin agglutinates A1 cells only; A2 cells test for anti-A1' },
  { key: 'clone', label: 'A different antibody clone', does: 'Repeat with anti-A and anti-B from other clones' },
  { key: 'mneg', label: 'M-negative A1 cells', does: 'Reverse type with A1 and B cells that lack M' },
  { key: 'ocells', label: 'Group O cells + anti-H', does: 'Plasma against O cells; patient cells against anti-H lectin' },
  { key: 'enhance', label: 'Longer, colder incubation', does: '30 min at room temperature, then 4 °C with O cells and an autocontrol' },
];
/** One population of circulating red cells: strength with each reagent. */
interface Pop { f: number; a: number; b: number; d: number; a1?: boolean; h?: boolean }
export interface Patient {
  id: string; name: string; brief: string; pops: Pop[];
  /** specific plasma antibody strength against each reagent cell */
  pl: { A1c: number; Bc: number; A2c: number; O: number };
  rouleaux?: number; cold?: number; antiM?: number;
  /** clone artefact: extra reaction only with the routine clone */
  clone?: { A?: number; B?: number };
  weakPlasma?: { A1c: number; Bc: number };
  record: string; solve: ExtraTest[]; truth: string; type: Abo; d: 'pos' | 'neg';
  cells: string; plasma: string; why: string;
}
const pop = (abo: Abo, d: boolean, f = 1, o: Partial<Pop> = {}): Pop => ({ f, a: antigens[abo].includes('A') ? 4 : 0, b: antigens[abo].includes('B') ? 4 : 0, d: d ? 4 : 0, a1: antigens[abo].includes('A'), h: true, ...o });

export const PATIENTS: Patient[] = [
  { id: 'p1', name: 'Mr. Adeyemi, 34', brief: 'Trauma clinic, elective plate removal', pops: [pop('O', true)], pl: { A1c: 4, Bc: 4, A2c: 3, O: 0 }, record: 'No transfusion, no transplant, no earlier group.', solve: [], truth: 'Group O, RhD-positive', type: 'O', d: 'pos', cells: 'Group O', plasma: 'Any group', why: 'No A and no B on the cells, both antibodies in the plasma: the two halves agree.' },
  { id: 'p2', name: 'Ms. Lindqvist, 41', brief: 'Heavy periods, Hb 6.8 g/dL', pops: [pop('A', false)], pl: { A1c: 0, Bc: 4, A2c: 0, O: 0 }, record: 'Two births, both with RhIG. Not pregnant now.', solve: [], truth: 'Group A, RhD-negative', type: 'A', d: 'neg', cells: 'Group A or O, RhD-negative', plasma: 'Group A or AB', why: 'A on the cells, anti-B in the plasma. A negative direct test with anti-D is enough for a recipient: call RhD-negative without a weak D test.' },
  { id: 'p3', name: 'Mrs. Hall, 58', brief: 'Preoperative type and screen, well', pops: [pop('A', true, 1, { a: 4, a1: false })], pl: { A1c: 2, Bc: 4, A2c: 0, O: 0 }, record: 'No transfusion or transplant. Screen negative.', solve: ['lectin'], truth: 'Group A2 with anti-A1', type: 'A', d: 'pos', cells: 'Group O, or A2, until solved', plasma: 'Group A or AB', why: 'Her cells do not react with Dolichos biflorus lectin, so they are not A1, and her plasma spares A2 cells: anti-A1. It is found in 1 to 8% of A2 and 22 to 35% of A2B people. If it reacts at 37 °C, give A2 or O red cells.' },
  { id: 'p4', name: 'Mr. Novak, 72', brief: 'Obstructing colon cancer, Gram-negative sepsis', pops: [pop('A', true)], pl: { A1c: 0, Bc: 4, A2c: 0, O: 0 }, clone: { B: 1 }, record: 'Typed group A, RhD-positive 6 years ago. No transfusion since.', solve: ['clone'], truth: 'Group A with acquired B', type: 'A', d: 'pos', cells: 'Group A or O, never AB or B', plasma: 'Group A or AB', why: 'A bacterial enzyme trims the A sugar to galactosamine, which a few anti-B clones (ES-4) read as B. His own strong anti-B gives it away. A patient like this died after AB red cells.' },
  { id: 'p5', name: 'Mr. Okoro, 67', brief: 'Total protein 11.8 g/dL, IgG kappa myeloma', pops: [pop('A', true)], pl: { A1c: 0, Bc: 4, A2c: 0, O: 0 }, rouleaux: 1, record: 'Typed group A, RhD-positive last year.', solve: ['saline'], truth: 'Group A with rouleaux', type: 'A', d: 'pos', cells: 'Group A or O', plasma: 'Group A or AB', why: 'Every tube that holds his plasma looks weakly positive, the control included. With the plasma replaced by saline the coins come apart; the true anti-B reaction stays.' },
  { id: 'p6', name: 'Ms. Pereira, 23', brief: 'Mycoplasma pneumonia, blue fingers, Hb 7.9 g/dL', pops: [pop('O', true)], pl: { A1c: 4, Bc: 4, A2c: 3, O: 0 }, cold: 2, record: 'No earlier group. Tube clumped at room temperature.', solve: ['warm'], truth: 'Group O with a cold autoagglutinin', type: 'O', d: 'pos', cells: 'Group O', plasma: 'Group AB until solved, then any', why: 'IgM autoantibody clumps her cells with every reagent, so the control is positive and the forward type is void. Warm-washed cells show group O. The first reading looked like AB.' },
  { id: 'p7', name: 'Mr. Costa, 29', brief: 'Healthy, donor for his brother', pops: [pop('A', true)], pl: { A1c: 0, Bc: 4, A2c: 0, O: 0 }, antiM: 2, record: 'Never transfused. Screen: M-positive cells react at immediate spin.', solve: ['mneg'], truth: 'Group A with anti-M', type: 'A', d: 'pos', cells: 'Group A or O; M-negative only if the antibody reacts at 37 °C', plasma: 'Group A or AB', why: 'The reagent A1 cells happen to carry M. A1 cells without M do not react, so this is not anti-A1. The screen shows the same antibody.' },
  { id: 'p8', name: 'Mrs. Ito, 50', brief: 'Group O marrow transplant for leukemia', pops: [pop('A', true, 0.45), pop('O', true, 0.55)], pl: { A1c: 0, Bc: 3, A2c: 0, O: 0 }, record: 'Group A before a group O transplant 40 days ago.', solve: ['history'], truth: 'Changing from A to O after transplant', type: 'A', d: 'pos', cells: 'Group O (fits patient and graft)', plasma: 'Group A or AB (fits patient and graft)', why: 'Two red cell populations: her own A cells are dying out and the graft makes O cells. Follow the transplant plan: products must suit both recipient and donor, and electronic crossmatch is off.' },
  { id: 'p9', name: 'Mr. Walsh, 38', brief: 'Road crash; received 6 emergency units 5 h ago', pops: [pop('B', true, 0.5), pop('O', true, 0.5)], pl: { A1c: 4, Bc: 0, A2c: 3, O: 0 }, record: 'Six uncrossmatched group O units given on arrival. No sample was taken first.', solve: ['history'], truth: 'Group B after group O red cells', type: 'B', d: 'pos', cells: 'Group O until a clean type is confirmed', plasma: 'Group AB, or low-titer A by local policy', why: 'Mixed field with anti-B, no anti-B in the plasma: group B patient cells among group O donor cells. A sample drawn before the first unit would have avoided the question.' },
  { id: 'p10', name: 'Baby Osei, 2 days', brief: '34 weeks, apnea, anemia', pops: [pop('A', true, 1, { a: 3 })], pl: { A1c: 0, Bc: 0, A2c: 0, O: 0 }, record: 'Age 2 days. Mother is group A, screen negative.', solve: ['history'], truth: 'Group A newborn', type: 'A', d: 'pos', cells: 'Group O, or a group that also suits the mother', plasma: 'Group AB or A', why: 'Babies make their own anti-A and anti-B only from about 3 to 6 months, so the reverse type is left out before 4 months. The forward type alone is reported.' },
  { id: 'p11', name: 'Mr. Dahl, 81', brief: 'Chronic lymphocytic leukemia, IgG 2.1 g/L', pops: [pop('O', true)], pl: { A1c: 0, Bc: 0.5, A2c: 0, O: 0 }, weakPlasma: { A1c: 1, Bc: 2 }, record: 'Low immunoglobulins. Typed group O, RhD-positive ten years ago.', solve: ['enhance'], truth: 'Group O with weak antibodies', type: 'O', d: 'pos', cells: 'Group O', plasma: 'Group AB until solved, then any', why: 'Too little immunoglobulin, not a different group. Longer and colder incubation brings the reactions up while group O cells and the autocontrol stay negative.' },
  { id: 'p12', name: 'Mr. Patil, 45', brief: 'Bleeding ulcer; screen positive with all cells', pops: [pop('O', true, 1, { h: false })], pl: { A1c: 4, Bc: 4, A2c: 4, O: 4 }, record: 'Family from Mumbai. A brother "has a rare group".', solve: ['ocells'], truth: 'Bombay (Oh)', type: 'O', d: 'pos', cells: 'Bombay units or his own blood only; group O would hemolyze', plasma: 'Any group', why: 'The type looks like a perfect group O. Only the O cells show it: his plasma destroys them (anti-H), and his own cells have no H. About 1 in 10,000 people in India, 1 in a million in Europe.' },
  { id: 'p13', name: 'Mrs. Berg, 63', brief: 'Acute myeloid leukemia, not yet treated', pops: [pop('A', true, 1, { a: 1 })], pl: { A1c: 0, Bc: 4, A2c: 0, O: 0 }, record: 'Typed group A, anti-A 4+, three years ago. Now 60% blasts.', solve: ['history', 'enhance'], truth: 'Group A with weakened antigen', type: 'A', d: 'pos', cells: 'Group O or A', plasma: 'Group A or AB', why: 'Leukemia can weaken A on the red cells. The plasma still says group A, and the earlier record agrees.' },
  { id: 'p14', name: 'Ms. Romero, 19', brief: 'First antenatal visit', pops: [pop('B', true)], pl: { A1c: 4, Bc: 0, A2c: 3, O: 0 }, clone: { A: 0.5 }, record: 'No transfusion, no illness.', solve: ['clone'], truth: 'Group B, B(A) phenotype', type: 'B', d: 'pos', cells: 'Group B or O', plasma: 'Group B or AB', why: 'Some B transferase also adds a trace of A sugar, and very sensitive anti-A clones see it. A different clone is negative, and her plasma holds strong anti-A.' },
  { id: 'p15', name: 'Mr. Tran, 52', brief: 'Knee replacement next week', pops: [pop('AB', true)], pl: { A1c: 0, Bc: 0, A2c: 0, O: 0 }, record: 'No earlier group.', solve: [], truth: 'Group AB, RhD-positive', type: 'AB', d: 'pos', cells: 'Any group', plasma: 'Group AB, or A by local policy', why: 'All forward tubes are positive, so the control tube decides: it is negative, and the plasma lacks both antibodies.' },
  { id: 'p16', name: 'Ms. Kaya, 30', brief: 'Placenta previa, 33 weeks', pops: [pop('B', false)], pl: { A1c: 4, Bc: 0, A2c: 3, O: 0 }, record: 'RhIG at 28 weeks.', solve: [], truth: 'Group B, RhD-negative', type: 'B', d: 'neg', cells: 'Group B or O, RhD-negative', plasma: 'Group B or AB', why: 'Clean group B. Expect a weak anti-D from the RhIG in the antibody screen.' },
];

function mix(ps: Pop[], key: 'a' | 'b' | 'd'): Rx {
  const g = Math.max(...ps.map((p) => p[key]));
  const neg = ps.filter((p) => p[key] === 0).reduce((s, p) => s + p.f, 0);
  return g >= 2 && neg > 0.1 && neg < 0.95 ? { g: 2, mf: true } : { g };
}
const add = (r: Rx, extra: number | undefined, roul = false): Rx => (extra && !r.mf && r.g < extra ? { g: extra, roul } : r);

/** Grade of one of the six routine tubes under a treatment. Same biology for every test. */
export function react(p: Patient, t: BaseTest, treat: 'none' | 'saline' | 'warm' | 'clone' | 'mneg' | 'enhance' = 'none'): Rx {
  const roul = treat === 'saline' ? 0 : p.rouleaux;
  const cold = treat === 'warm' ? 0 : p.cold;
  if (t === 'A1c' || t === 'Bc') {
    let g = p.pl[t];
    if (treat === 'enhance' && p.weakPlasma) g = Math.max(g, p.weakPlasma[t]);
    if (p.antiM && t === 'A1c' && treat !== 'mneg' && treat !== 'warm') g = Math.max(g, p.antiM);
    return add(add({ g }, cold), roul, true);
  }
  let r: Rx = { g: 0 };
  if (t !== 'ctrl') r = mix(p.pops, t === 'A' ? 'a' : t === 'B' ? 'b' : 'd');
  if (treat !== 'clone' && t === 'A') r = add(r, p.clone?.A);
  if (treat !== 'clone' && t === 'B') r = add(r, p.clone?.B);
  if (treat === 'enhance' && t === 'A' && r.g > 0 && r.g < 3 && !r.mf) r = { g: r.g + 1 };
  return add(add(r, cold), roul, true);
}

export interface ExtraRow { label: string; rx: Rx }
/** Tubes drawn for an extra test, plus a one-line reading. */
export function runExtra(p: Patient, x: ExtraTest): { rows: ExtraRow[]; reading: string } {
  const base = (treat: Parameters<typeof react>[2]) => BASE_TESTS.map((b) => ({ label: b.label, rx: react(p, b.key, treat) }));
  switch (x) {
    case 'history': return { rows: [], reading: p.record };
    case 'saline': return { rows: base('saline'), reading: p.rouleaux ? 'The weak reactions are gone, the strong ones stay: they were rouleaux.' : 'Nothing changes: these reactions are not rouleaux.' };
    case 'warm': return { rows: base('warm'), reading: p.cold ? 'The control is now negative, so the forward type can be read.' : p.antiM ? 'The extra reaction with A1 cells fades at 37 °C, so it is a cold antibody. Which one is still open.' : 'No change at 37 °C.' };
    case 'clone': return { rows: base('clone'), reading: p.clone ? 'The odd weak reaction disappears with another clone: the reagent made it, not a real antigen.' : 'Other clones give the same result.' };
    case 'mneg': return { rows: base('mneg'), reading: p.antiM ? 'A1 cells without M are negative: the antibody is anti-M, not anti-A1.' : 'No change with M-negative cells.' };
    case 'lectin': {
      const a1 = p.pops.some((q) => q.a > 0 && q.a1);
      const g = p.cold ? p.cold : a1 ? 4 : 0;
      const a2 = add(add({ g: p.pl.A2c }, p.antiM && 1), p.cold);
      return { rows: [{ label: 'lectin + patient cells', rx: { g } }, { label: 'A2 cells + plasma', rx: add(a2, p.rouleaux, true) }], reading: !p.pops.some((q) => q.a > 0) ? 'No A antigen on these cells, so the lectin has nothing to say.' : a1 ? 'Lectin positive: the cells are A1. Anti-A1 is not the answer.' : 'Lectin negative and A2 cells spared: an A2 person with anti-A1.' };
    }
    case 'ocells': {
      const h = p.pops.some((q) => q.h);
      const o = add(add({ g: p.pl.O }, p.antiM && 1), p.cold);
      const s = p.pops[0];
      return { rows: [{ label: 'O cells + plasma', rx: add(o, p.rouleaux, true) }, { label: 'anti-H + patient cells', rx: { g: !h ? 0 : p.cold ? 4 : s.a > 0 && s.b > 0 ? 1 : s.a > 0 && s.a1 ? 1 : s.a > 0 ? 3 : s.b > 0 ? 2 : 4 } }], reading: !h ? 'O cells are agglutinated 4+ and the patient has no H antigen: anti-H.' : p.cold ? 'O cells react too: this is an autoagglutinin, not an ABO antibody.' : p.antiM ? 'M-positive O cells react weakly: look for a cold alloantibody.' : p.rouleaux ? 'O cells look weakly positive as well: a plasma problem, not ABO.' : 'O cells negative, H present: nothing unusual.' };
    }
    case 'enhance': {
      const rows = base('enhance');
      rows.push({ label: 'O cells (4 °C)', rx: add(add({ g: p.pl.O }, p.antiM && 2), p.cold && 4) }, { label: 'autocontrol (4 °C)', rx: { g: p.cold ? 4 : 0, roul: false } });
      return { rows, reading: p.weakPlasma ? 'The missing antibodies appear, with O cells and autocontrol negative.' : p.cold ? 'Everything agglutinates harder, the autocontrol too. Cold makes this one worse.' : p.pops.some((q) => q.a > 0 && q.a < 3) ? 'The weak A gets stronger: the antigen is there, only in small amounts.' : 'No useful change.' };
    }
  }
}

export type Call = Abo | 'discrepancy';
/** Type call from the four ABO tubes plus control: clear reactions that agree, or a discrepancy. */
export function callAbo(a: Rx, b: Rx, ctrl: Rx, a1c: Rx, bc: Rx): Call {
  const fwd = (r: Rx) => (r.mf ? null : r.g >= 3 ? true : r.g === 0 ? false : null);
  const rev = (r: Rx) => (r.g >= 2 ? true : r.g === 0 ? false : null);
  const [fa, fb, ra, rb] = [fwd(a), fwd(b), rev(a1c), rev(bc)];
  if (ctrl.g > 0 || fa === null || fb === null || ra === null || rb === null) return 'discrepancy';
  if (fa === ra || fb === rb) return 'discrepancy';
  return fa && fb ? 'AB' : fa ? 'A' : fb ? 'B' : 'O';
}
export const callPatient = (p: Patient): Call => callAbo(react(p, 'A'), react(p, 'B'), react(p, 'ctrl'), react(p, 'A1c'), react(p, 'Bc'));

/* ═════════ antibody screen ═════════ */
export const SCREEN_AG = ['D', 'C', 'c', 'E', 'e', 'K', 'k', 'Fya', 'Fyb', 'Jka', 'Jkb', 'Lea', 'Leb', 'P1', 'M', 'N', 'S', 's'] as const;
export type Ag = (typeof SCREEN_AG)[number];
export const agName = (a: Ag) => (/^(Fy|Jk|Le)/.test(a) ? `${a.slice(0, 2)}${a[2] === 'a' ? 'ᵃ' : 'ᵇ'}` : a);
const PARTNER: Partial<Record<Ag, Ag>> = { C: 'c', c: 'C', E: 'e', e: 'E', K: 'k', k: 'K', Fya: 'Fyb', Fyb: 'Fya', Jka: 'Jkb', Jkb: 'Jka', M: 'N', N: 'M', S: 's', s: 'S' };
/** systems whose antibodies react harder with a double dose */
const DOSE: Ag[] = ['C', 'c', 'E', 'e', 'Fya', 'Fyb', 'Jka', 'Jkb', 'M', 'N', 'S', 's'];
export interface Cell { name: string; rh: string; pos: Ag[] }
const cell = (name: string, rh: string, s: string): Cell => ({ name, rh, pos: s.split(' ') as Ag[] });
/** Three reagent lots. Each lot carries every antigen the FDA list requires, on group O cells. */
export const LOTS: Cell[][] = [
  [cell('I', 'R1R1', 'D C e k Fya Jka Leb P1 M s'), cell('II', 'R2R2', 'D c E k Fyb Jkb Lea P1 N S s'), cell('III', 'rr', 'c e K k Fya Fyb Jka M N S')],
  [cell('I', 'R1R1', 'D C e K k Fyb Jka Jkb Lea M N S'), cell('II', 'R2R2', 'D c E k Fya Jka P1 M s'), cell('III', 'rr', 'c e k Fya Fyb Jkb Leb P1 N S s')],
  [cell('I', 'R1R1', 'D C e k Fya Fyb Jkb Leb P1 M N s'), cell('II', 'R2R2', 'D c E K k Fyb Jka Leb M S s'), cell('III', 'rr', 'c e k Fya Jka Jkb Lea P1 N S')],
];
export const has = (c: Cell, a: Ag) => c.pos.includes(a);
export const doubleDose = (c: Cell, a: Ag) => has(c, a) && (PARTNER[a] ? !has(c, PARTNER[a]!) : true);
export type Phase = 'is' | 'warm' | 'ahg';
export type ScreenKind = 'negative' | 'allo' | 'warm-auto' | 'cold-auto' | 'rouleaux' | 'cd38' | 'high';
export interface ScreenCase { id: string; hx: string; kind: ScreenKind; ab?: Ag; lot: number; next: string }
export const KINDS: { v: ScreenKind; l: string }[] = [
  { v: 'negative', l: 'Negative screen' },
  { v: 'allo', l: 'Alloantibody: some cells react' },
  { v: 'warm-auto', l: 'Warm autoantibody' },
  { v: 'cold-auto', l: 'Cold autoantibody' },
  { v: 'rouleaux', l: 'Rouleaux' },
  { v: 'cd38', l: 'Anti-CD38 drug' },
  { v: 'high', l: 'Antibody to a high-prevalence antigen' },
];
const SCREENS: Omit<ScreenCase, 'id' | 'lot'>[] = [
  { hx: 'Woman, 65, hip replacement, two pregnancies', kind: 'allo', ab: 'K', next: 'Run a panel, then give K-negative red cells crossmatched by antiglobulin test.' },
  { hx: 'Man, 30, trauma clinic, never transfused', kind: 'negative', next: 'Immediate-spin or electronic crossmatch.' },
  { hx: 'Man, 58, sickle cell disease, many transfusions', kind: 'allo', ab: 'E', next: 'Panel. Check for anti-c as well: people who make anti-E are often c-negative.' },
  { hx: 'Woman, 70, Hb 6.1 g/dL, jaundice, spherocytes', kind: 'warm-auto', next: 'DAT with IgG and C3, then adsorption to look for an alloantibody underneath.' },
  { hx: 'Man, 61, myeloma on daratumumab', kind: 'cd38', next: 'Treat the reagent cells with DTT, give K-negative units, use the baseline phenotype.' },
  { hx: 'Girl, 12, Mycoplasma pneumonia, dark urine', kind: 'cold-auto', next: 'Repeat prewarmed or read antiglobulin only with anti-IgG; warm the sample.' },
  { hx: 'Woman, 48, transfused 4 weeks ago, Hb falling', kind: 'allo', ab: 'Jka', next: 'DAT and eluate for a delayed hemolytic reaction; Jk(a-negative) units for life.' },
  { hx: 'Man, 74, IgM macroglobulinemia', kind: 'rouleaux', next: 'Saline replacement, then read the antiglobulin phase, which washing has cleaned.' },
  { hx: 'Woman, 29, 30 weeks pregnant, RhIG at 28 weeks', kind: 'allo', ab: 'D', next: 'Weak anti-D fits the RhIG. Confirm the date and dose; it does not replace later RhIG.' },
  { hx: 'Man, 44, three earlier transfusions, DAT negative', kind: 'high', next: 'Reference laboratory. Type siblings, look for frozen or autologous units.' },
  { hx: 'Woman, 37, elective hernia repair', kind: 'allo', ab: 'M', next: 'Usually a cold antibody. Prewarm: if negative at 37 °C and antiglobulin, no M-negative units needed.' },
  { hx: 'Boy, 9, thalassemia, monthly transfusion', kind: 'allo', ab: 'Fya', next: 'Panel, Fy(a-negative) units, and keep matching for C, E and K.' },
  { hx: 'Woman, 33, group and screen before cesarean', kind: 'allo', ab: 'c', next: 'Panel, c-negative (R1R1) units, titer, and tell the fetal medicine team.' },
  { hx: 'Man, 26, appendicitis', kind: 'negative', next: 'Immediate-spin or electronic crossmatch.' },
];
export const screenCase = (n: number): ScreenCase => ({ ...SCREENS[((n % SCREENS.length) + SCREENS.length) % SCREENS.length], id: `s${n}`, lot: ((n % 3) + 3) % 3 });
export const SCREEN_COUNT = SCREENS.length;
const COLD_AB: Ag[] = ['M', 'N', 'P1', 'Lea', 'Leb'];
/** Grades of the three cells (index 0-2) and the autocontrol (3) at one phase. */
export function screenGrade(s: ScreenCase, i: number, phase: Phase): Rx {
  const auto = i === 3;
  switch (s.kind) {
    case 'negative': return { g: 0 };
    case 'warm-auto': return { g: phase === 'ahg' ? 3 : phase === 'warm' ? 0.5 : 0 };
    case 'cold-auto': return { g: phase === 'is' ? 4 : phase === 'warm' ? 1 : 0.5 };
    case 'rouleaux': return phase === 'ahg' ? { g: 0 } : { g: 1, roul: true };
    case 'cd38': return { g: auto ? 0 : phase === 'ahg' ? 1 : 0 };
    case 'high': return { g: auto ? 0 : phase === 'ahg' ? 3 : 0 };
    case 'allo': {
      if (auto || !s.ab) return { g: 0 };
      const c = LOTS[s.lot][i];
      if (!has(c, s.ab)) return { g: 0 };
      const dd = !DOSE.includes(s.ab) || doubleDose(c, s.ab);
      if (COLD_AB.includes(s.ab)) return { g: phase === 'is' ? (dd ? 2 : 1) : phase === 'warm' ? (dd ? 0.5 : 0) : 0 };
      const passiveD = s.ab === 'D';
      const full = passiveD ? 1 : s.ab === 'Jka' ? 2 : 3;
      return { g: phase === 'ahg' ? (dd ? full : Math.max(0.5, full - 1)) : phase === 'warm' && full === 3 && dd ? 0.5 : 0 };
    }
  }
}
export const cellReacts = (s: ScreenCase, i: number) => (['is', 'warm', 'ahg'] as Phase[]).some((p) => screenGrade(s, i, p).g > 0);
export type AgStatus = 'fits' | 'excluded' | 'weakly' | 'open';
/** What the screen says about one antibody specificity. */
export function agStatus(cells: Cell[], reacts: boolean[], a: Ag): AgStatus {
  const negWith = cells.filter((c, i) => !reacts[i] && has(c, a));
  if (negWith.some((c) => !DOSE.includes(a) || doubleDose(c, a))) return 'excluded';
  if (negWith.length) return 'weakly';
  const pos = cells.filter((_, i) => reacts[i]);
  return pos.length > 0 && pos.every((c) => has(c, a)) ? 'fits' : 'open';
}

/* ═════════ crossmatch choice ═════════ */
export interface XmInput { screen: 'neg' | 'pos' | 'none'; history: boolean; twoTypes: boolean; computer: boolean; discrepancy: boolean; special: boolean; minutes: number }
export type XmKind = 'electronic' | 'is' | 'ahg' | 'emergency';
export const XM_MINUTES: Record<Exclude<XmKind, 'emergency'>, number> = { electronic: 1, is: 5, ahg: 45 };
/** Minutes until a compatible unit can leave the laboratory: outstanding typing and screen plus the crossmatch. */
export function xmPick(i: XmInput): { kind: XmKind; wanted: Exclude<XmKind, 'emergency'>; need: number; reasons: string[] } {
  const reasons: string[] = [];
  let wanted: Exclude<XmKind, 'emergency'> = 'electronic';
  if (i.screen === 'pos') { wanted = 'ahg'; reasons.push('The screen is positive, so IgG antibody must be looked for against the donor cells.'); }
  if (i.history) { wanted = 'ahg'; reasons.push('A significant antibody is on record. It can fade below detection and return within days, so the record counts even when the screen is negative.'); }
  if (i.special) { wanted = 'ahg'; reasons.push('ABO-incompatible stem cell transplant, recent incompatible organ transplant, or a baby with maternal IgG antibody: test at the antiglobulin phase.'); }
  if (wanted !== 'ahg') {
    if (i.discrepancy) { wanted = 'is'; reasons.push('The ABO group is unsettled: no computer crossmatch. Issue group O red cells with a test in the tube.'); }
    else if (!i.twoTypes) { wanted = 'is'; reasons.push('Only one ABO determination is on file. The computer needs two, best from separately drawn samples.'); }
    else if (!i.computer) { wanted = 'is'; reasons.push('The information system is not validated or is down: spin the donor cells with the patient plasma.'); }
    else reasons.push('Screen negative, no antibody on record, two ABO results that agree and a validated system: the computer can release the unit.');
  }
  const need = (i.screen === 'none' ? 45 : 0) + (wanted === 'ahg' ? (i.screen === 'none' ? 15 : XM_MINUTES.ahg) : XM_MINUTES[wanted]);
  if (need > i.minutes) return { kind: 'emergency', wanted, need, reasons };
  return { kind: wanted, wanted, need, reasons };
}

/* ═════════ emergency issue ═════════ */
export interface EmInput { sex: 'F' | 'M'; age: number; known: 'none' | 'record' | 'sample'; group: Abo; dPos: boolean; rhNegStock: boolean }
export const childbearing = (sex: 'F' | 'M', age: number) => sex === 'F' && age <= 50;
export interface EmStep { at: number; cells: string; cellGroup: Abo; cellD: 'pos' | 'neg'; plasma: string; plasmaGroup: Abo; note: string }
export function emergencyPlan(i: EmInput): EmStep[] {
  const protect = childbearing(i.sex, i.age);
  const oD: 'pos' | 'neg' = protect && i.rhNegStock ? 'neg' : 'pos';
  const dTxt = (d: 'pos' | 'neg') => (d === 'neg' ? 'RhD-negative' : 'RhD-positive');
  const specD: 'pos' | 'neg' = !i.dPos && i.rhNegStock ? 'neg' : 'pos';
  const plasmaFirst: EmStep['plasmaGroup'] = 'A';
  const spec = `${i.group} ${dTxt(specD)}`;
  const known = i.known === 'sample';
  const first: EmStep = known
    ? { at: 0, cells: `Group ${spec}, crossmatch in about 5 min`, cellGroup: i.group, cellD: specD, plasma: `Group ${i.group}`, plasmaGroup: i.group, note: 'A valid type and screen is in the refrigerator, so no uncrossmatched blood is needed.' }
    : { at: 0, cells: `Group O ${dTxt(oD)}, uncrossmatched`, cellGroup: 'O', cellD: oD, plasma: 'Group A (low-titer by local rule) or AB', plasmaGroup: plasmaFirst, note: i.known === 'record' ? 'A type on record or a donor card does not count: only a type done here on a current sample moves the patient off group O.' : 'Draw the sample before the first unit runs. It is the last clean look at the patient\'s own cells.' };
  const steps: EmStep[] = [first];
  steps.push(known
    ? { ...first, at: 10, cells: `Group ${spec}, crossmatched`, note: 'Keep the sample date in view: large transfusion now starts the 3-day clock.' }
    : { at: 10, cells: `Group ${spec}, uncrossmatched`, cellGroup: i.group, cellD: specD, plasma: `Group ${i.group}`, plasmaGroup: i.group, note: 'ABO and RhD take about 5 to 10 minutes from arrival of the sample. Many laboratories want a second sample before leaving group O.' });
  steps.push({ at: 20, cells: `Group ${spec}, immediate-spin crossmatched`, cellGroup: i.group, cellD: specD, plasma: `Group ${i.group}`, plasmaGroup: i.group, note: known ? 'Screen was negative: this is full compatibility testing.' : 'ABO error is excluded; an IgG antibody is not, because the screen is still incubating.' });
  steps.push({ at: 45, cells: `Group ${spec}, fully tested`, cellGroup: i.group, cellD: specD, plasma: `Group ${i.group}`, plasmaGroup: i.group, note: 'Screen finished. Crossmatch the units already given from their segments and phone any incompatible result.' });
  return steps;
}
/** Chance that a person of unknown RhD type forms anti-D after RhD-positive red cells. */
export const antiDRisk = (rhNeg: number, allo: number) => rhNeg * allo;

/* ═════════ antigen-negative units ═════════ */
export const AG_FREQ: Record<string, { white: number; black: number; label: string; system: string }> = {
  K: { white: 0.09, black: 0.02, label: 'anti-K', system: 'Kell' },
  E: { white: 0.29, black: 0.22, label: 'anti-E', system: 'Rh' },
  c: { white: 0.8, black: 0.98, label: 'anti-c', system: 'Rh' },
  C: { white: 0.68, black: 0.27, label: 'anti-C', system: 'Rh' },
  e: { white: 0.98, black: 0.98, label: 'anti-e', system: 'Rh' },
  Fya: { white: 0.66, black: 0.1, label: 'anti-Fyᵃ', system: 'Duffy' },
  Jka: { white: 0.77, black: 0.92, label: 'anti-Jkᵃ', system: 'Kidd' },
  Jkb: { white: 0.74, black: 0.49, label: 'anti-Jkᵇ', system: 'Kidd' },
  S: { white: 0.55, black: 0.31, label: 'anti-S', system: 'MNS' },
  s: { white: 0.89, black: 0.93, label: 'anti-s', system: 'MNS' },
};
/** Fraction of ABO-compatible units that lack every named antigen, for a mixed donor pool. */
export function compatibleFraction(ags: string[], blackShare: number) {
  const w = ags.reduce((p, a) => p * (1 - AG_FREQ[a].white), 1);
  const b = ags.reduce((p, a) => p * (1 - AG_FREQ[a].black), 1);
  return w * (1 - blackShare) + b * blackShare;
}
export function choose(n: number, k: number) { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; }
export const binom = (n: number, k: number, p: number) => choose(n, k) * p ** k * (1 - p) ** (n - k);
export const atLeast = (n: number, k: number, p: number) => { let s = 0; for (let i = 0; i < k; i++) s += binom(n, i, p); return Math.max(0, 1 - s); };
/** All n random units incompatible. */
export const allIncompatible = (n: number, p: number) => (1 - p) ** n;
/** Units to test so that k compatible ones are found with the wanted confidence. */
export function unitsToScreen(k: number, p: number, conf = 0.95) { if (p <= 0) return Infinity; for (let n = k; n <= 2000; n++) if (atLeast(n, k, p) >= conf) return n; return Infinity; }

/* ═════════ microscope field ═════════ */
export type FieldKind = 'normal' | 'rouleaux' | 'aggl' | 'mixed' | 'cold';
export interface Disc { x: number; y: number; rot: number; squash: number; free: boolean }
const smooth = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
/** How far the clumps have come apart, 0 to 1. Saline breaks rouleaux, warmth breaks cold agglutinates, nothing else moves. */
export function dispersal(kind: FieldKind, saline: number, temp: number) {
  if (kind === 'normal') return 1;
  if (kind === 'rouleaux') return smooth(saline / 80);
  if (kind === 'cold') return smooth((temp - 26) / 10);
  return 0;
}
export function field(kind: FieldKind, saline: number, temp: number, seed = 11, n = 72): Disc[] {
  const r = rng(seed);
  const d = dispersal(kind, saline, temp);
  const free: [number, number, number][] = [];
  for (let i = 0; i < n; i++) free.push([14 + ((i % 9) + 0.2 + r() * 0.6) * 34.5, 14 + (Math.floor(i / 9) + 0.2 + r() * 0.6) * 21.5, r() * 360]);
  const clump: Disc[] = [];
  const per = kind === 'rouleaux' ? 9 : 12;
  for (let i = 0; i < n; i++) {
    const g = Math.floor(i / per);
    const k = i % per;
    const cx = 48 + (g % 3) * 112 + (g > 2 ? 26 : 0);
    const cy = kind === 'rouleaux' ? 38 + Math.floor(g / 3) * 56 + (g % 2) * 8 : 46 + Math.floor(g / 3) * 84 + (g % 2) * 12;
    if (kind === 'rouleaux') {
      const a = (g * 47 + 12) * (Math.PI / 180);
      clump.push({ x: cx + Math.cos(a) * (k - 4) * 6.2, y: cy + Math.sin(a) * (k - 4) * 6.2, rot: (a * 180) / Math.PI, squash: 0.3, free: false });
    } else {
      const ang = k * 2.4 + g;
      const rad = 5.2 * Math.sqrt(k);
      clump.push({ x: cx + Math.cos(ang) * rad, y: cy + Math.sin(ang) * rad, rot: ang * 57, squash: 0.9, free: false });
    }
  }
  return clump.map((c, i) => {
    const m = kind === 'mixed' && Math.floor(i / per) % 2 === 0 ? 1 : d;
    const [fx, fy, fr] = free[i];
    return { x: c.x + (fx - c.x) * m, y: c.y + (fy - c.y) * m, rot: c.rot + (fr - c.rot) * m, squash: c.squash + (1 - c.squash) * m, free: m > 0.95 };
  });
}

/* ═════════ hand-worked checks ═════════ */
const std: WbitSettings = { electronic: false, alwaysBedside: false, second: 'none', history: 0, freq: FREQ_US_WHITE };
export const TESTS: SelfTest[] = [
  ['typ: five K-positive units in a row, 0.09^5', allIncompatible(5, compatibleFraction(['K'], 0)), 0.0000059049, 1e-12],
  ['typ: sample drawn 26 Feb 2027 ends 1 Mar 2027', isoNumber(addDays('2027-02-26', sampleRule({ exposure: 'transfused', ageDays: 9999, infantClean: false, policyDays: 30 }).lastDay)), 20270301, 0],
  // O patient 0.45 x (0.40+0.11+0.04) + A 0.40 x (0.11+0.04) + B 0.11 x (0.40+0.04) = 0.2475 + 0.06 + 0.0484
  ['typ: wrong tube gives ABO-incompatible red cells, US white', pWrongIncompatible(FREQ_US_WHITE), 0.3559, 1e-9],
  ['typ: wrong tube has the same group, US white', pSameGroup(FREQ_US_WHITE), 0.3762, 1e-9],
  // 10 000 / 3046 = 3.283
  ['typ: expected wrong tubes in 10 000 manual samples', expectedWbit(10000, std).total, 3.283, 0.001],
  // two or more K-negative among 2 units: 0.91^2
  ['typ: both of 2 units K-negative', atLeast(2, 2, 0.91), 0.8281, 1e-9],
  // Jka and E, white donors: 0.23 x 0.71
  ['typ: E- Jk(a-) fraction, white donors', compatibleFraction(['Jka', 'E'], 0), 0.1633, 1e-9],
  ['typ: 0/0/ctrl 0/4/4 is group O', callAbo({ g: 0 }, { g: 0 }, { g: 0 }, { g: 4 }, { g: 4 }) === 'O' ? 1 : 0, 1, 0],
  ['typ: 4/0/ctrl 0/2/4 is a discrepancy', callAbo({ g: 4 }, { g: 0 }, { g: 0 }, { g: 2 }, { g: 4 }) === 'discrepancy' ? 1 : 0, 1, 0],
  // 16 bench patients, 4 clean types plus Bombay (reads as a clean O) = 5, so 11 discrepancies
  ['typ: bench patients that show a discrepancy', PATIENTS.filter((p) => callPatient(p) === 'discrepancy').length, 11, 0],
  ['typ: every lot carries all 18 required antigens', LOTS.filter((l) => SCREEN_AG.every((a) => l.some((c) => has(c, a)))).length, 3, 0],
  ['typ: chance of anti-D, 17% negative x 42.7%', antiDRisk(0.17, 0.427), 0.07259, 1e-9],
];
