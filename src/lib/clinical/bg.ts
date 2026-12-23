import type { SelfTest } from './types';

/* ───────────────────────── 1. ABO and H ───────────────────────── */

export type AboAllele = 'A1' | 'A2' | 'B' | 'O' | 'cisAB';
export type Abo = 'O' | 'A' | 'B' | 'AB';
export type Tip = 'pre' | 'H' | 'A' | 'B';

export interface AboInput { a: AboAllele; b: AboAllele; fut1: boolean; fut2: boolean; antiA1: boolean }
export interface AboResult {
  name: string;
  short: string;
  /** forward type: anti-A, anti-B, anti-A1 lectin, anti-H lectin */
  fwd: { A: number; B: number; A1: number; H: number };
  /** reverse type against A1, A2, B and O cells */
  rev: { A1: number; A2: number; B: number; O: number };
  antibodies: string[];
  saliva: string[];
  tips: Tip[];
  /** what red cells and plasma this person can receive */
  red: string;
  plasma: string;
  note: string;
}

/** Tube grade as the bench writes it. */
export function gradeText(g: number) {
  if (g <= 0) return '0';
  if (g < 1) return 'w+';
  return `${Math.min(4, Math.round(g))}+`;
}

const hasA = (x: AboAllele) => x === 'A1' || x === 'A2' || x === 'cisAB';
const hasB = (x: AboAllele) => x === 'B' || x === 'cisAB';

const rep = (t: Tip, n: number): Tip[] => Array.from({ length: n }, () => t);

/** Eight chain ends on the drawn red cell. Shares follow A1 about four times A2. */
function tipsOf(i: AboInput): Tip[] {
  const A1 = i.a === 'A1' || i.b === 'A1';
  const A2 = i.a === 'A2' || i.b === 'A2';
  const B = i.a === 'B' || i.b === 'B';
  const cis = i.a === 'cisAB' || i.b === 'cisAB';
  const a = A1 ? (B || cis ? 4 : 8) : A2 ? 2 : cis ? 2 : 0;
  const b = B ? (A1 ? 4 : 5) : cis ? 1 : 0;
  if (!i.fut1) {
    if (!i.fut2) return rep('pre', 8);
    const one: Tip[] = a > 0 && b > 0 ? ['A', 'B'] : a > 0 ? ['A'] : b > 0 ? ['B'] : ['H'];
    return [...rep('pre', 8 - one.length), ...one];
  }
  const sites = Math.min(8, a + b);
  return [...rep('A', Math.min(a, 8)), ...rep('B', Math.min(b, 8 - Math.min(a, 8))), ...rep('H', 8 - sites)];
}

export function aboBuild(i: AboInput): AboResult {
  const geneA = hasA(i.a) || hasA(i.b);
  const geneB = hasB(i.a) || hasB(i.b);
  const A1 = i.a === 'A1' || i.b === 'A1';
  const A2 = !A1 && (i.a === 'A2' || i.b === 'A2');
  const transB = i.a === 'B' || i.b === 'B';
  const cis = i.a === 'cisAB' || i.b === 'cisAB';
  const saliva = i.fut2 ? ['H', ...(geneA ? ['A'] : []), ...(geneB ? ['B'] : [])] : [];
  const tips = tipsOf(i);

  if (!i.fut1 && !i.fut2) {
    return {
      name: 'Bombay (Oh)', short: 'Oh',
      fwd: { A: 0, B: 0, A1: 0, H: 0 }, rev: { A1: 4, A2: 4, B: 4, O: 4 },
      antibodies: ['anti-A', 'anti-B', 'anti-H'], saliva, tips,
      red: 'Oh red cells only: group O cells carry the most H and would be hemolyzed',
      plasma: 'any group (no A, B or H on the red cells)',
      note: geneA || geneB
        ? `The forward type looks like group O, but O cells react 4+ in the reverse type. The hidden ${[geneA && 'A', geneB && 'B'].filter(Boolean).join(' and ')} gene can still pass to a child.`
        : 'The forward type looks like group O. The clue is that O cells react 4+ in the reverse type.',
    };
  }
  if (!i.fut1) {
    const base = geneA && geneB ? 'ABh' : geneA ? 'Ah' : geneB ? 'Bh' : 'Oh secretor';
    return {
      name: `Para-Bombay (${base})`, short: base,
      fwd: { A: geneA ? 0.5 : 0, B: geneB ? 0.5 : 0, A1: 0, H: 0.5 },
      rev: { A1: geneA ? 1 : 4, A2: geneA ? 1 : 4, B: geneB ? 1 : 4, O: 1 },
      antibodies: [...(geneA ? [] : ['anti-A']), ...(geneB ? [] : ['anti-B']), 'weak anti-H or anti-HI'], saliva, tips,
      red: geneA || geneB ? 'Oh or IAT-compatible ABO-identical units; the reference laboratory decides' : 'Oh red cells, or units compatible by IAT at 37 °C chosen by the reference laboratory',
      plasma: geneA && geneB ? 'AB' : geneA ? 'A or AB' : geneB ? 'B or AB' : 'any group',
      note: 'FUT2 still makes A, B and H in secretions and plasma. A little adsorbs on the red cells, so the forward type is faint and saliva gives the answer.',
    };
  }

  const antiA = geneA ? 0 : 4;
  const antiB = transB ? 0 : cis ? 1 : 4;
  const aA1 = i.antiA1 && !A1 && geneA && !cis ? 1 : 0;
  const pheno = A1 && geneB ? 'A1B' : A1 ? 'A1' : A2 && geneB ? 'A2B' : A2 ? 'A2' : cis && !transB ? 'cis-AB (A2B3)' : cis ? 'cis-AB with B' : geneB ? 'B' : 'O';
  const h = pheno === 'O' ? 4 : pheno === 'A2' ? 3 : pheno === 'A1' ? 1 : pheno === 'A1B' ? 0.5 : 2;
  const antibodies = [
    ...(antiA ? ['anti-A'] : []), ...(antiB === 4 ? ['anti-B'] : []), ...(antiB === 1 ? ['weak anti-B'] : []), ...(aA1 ? ['anti-A1'] : []),
  ];
  const red = pheno === 'O' ? 'O only'
    : cis ? 'O red cells (group A only when no anti-A is found)'
      : aA1 ? (geneB ? 'IAT-compatible at 37 °C: A2, A2B, B or O if anti-A1 reacts at 37 °C' : 'A2 or O if anti-A1 reacts at 37 °C; otherwise any A or O')
        : geneA && geneB ? 'AB, A, B or O' : geneA ? 'A or O' : 'B or O';
  const plasma = geneA && geneB ? 'AB' : geneA ? 'A or AB' : geneB ? 'B or AB' : 'any group';
  const note = cis && !transB
    ? 'One enzyme makes both sugars, so one allele gives both antigens. B is weak and the plasma holds a weak anti-B: an AB forward type with reverse reactivity against B cells.'
    : A2 && geneB
      ? `A2 enzyme competes with the B enzyme for the same H chains, so A is weak. ${aA1 ? 'This patient made anti-A1: the reverse type shows A1 cells reacting.' : 'Between 22 and 35% of A2B people make anti-A1.'}`
      : A2
        ? `About a quarter of the A sites of an A1 cell, and much H left over. ${aA1 ? 'Anti-A1 explains the extra reaction with A1 cells; test A2 cells to prove it.' : 'Between 1 and 8% of A2 people make anti-A1.'}`
        : pheno === 'O'
          ? 'The O allele makes no working transferase, so H stays bare. O cells carry the most H of all common groups.'
          : 'The transferase caps H with its sugar, and the plasma holds the antibody to the antigen that is missing.';
  return {
    name: `Group ${pheno}`, short: pheno,
    fwd: { A: geneA ? 4 : 0, B: transB ? 4 : cis ? 2 : 0, A1: A1 ? 4 : 0, H: h },
    rev: { A1: Math.max(antiA, aA1), A2: antiA, B: antiB, O: 0 },
    antibodies, saliva, tips, red, plasma, note,
  };
}

/* ───────────────────────── 2. Component compatibility ───────────────────────── */

export type Product = 'rbc' | 'plasma' | 'plt' | 'cryo' | 'wb';
export interface Compat { major: string[]; minor: string[]; level: 'ok' | 'warn' | 'stop'; title: string; why: string }

export const aboAntigens = (g: Abo): string[] => (g === 'AB' ? ['A', 'B'] : g === 'O' ? [] : [g]);
export const aboAntibodies = (g: Abo): string[] => ['A', 'B'].filter((x) => !aboAntigens(g).includes(x));

/** Donor red cell antigens met by recipient antibody (major) and donor antibody meeting recipient antigens (minor). */
export function aboCompat(p: Product, recip: Abo, donor: Abo, emergency: boolean, small: boolean): Compat {
  const major = aboAntigens(donor).filter((x) => aboAntibodies(recip).includes(x));
  const minor = aboAntibodies(donor).filter((x) => aboAntigens(recip).includes(x));
  const M = major.map((x) => `anti-${x}`).join(' and ');
  const N = minor.map((x) => `anti-${x}`).join(' and ');
  if (p === 'rbc') {
    if (major.length) return { major, minor, level: 'stop', title: 'Do not transfuse: major incompatibility', why: `The recipient's ${M} binds the donor cells, fixes complement and lyses them in the circulation. No clinical urgency changes this rule for red cells.` };
    if (minor.length) return { major, minor, level: 'ok', title: 'Compatible: minor mismatch only', why: `The unit holds a small volume of plasma with ${N}, diluted by the additive solution. ABO-compatible, non-identical red cells are routine.` };
    return { major, minor, level: 'ok', title: 'Compatible: ABO identical', why: 'No antibody meets its antigen in either direction.' };
  }
  if (p === 'plasma') {
    if (!minor.length) return { major, minor, level: 'ok', title: donor === recip ? 'Compatible: ABO identical' : 'Compatible plasma', why: 'The donor plasma holds no antibody to an antigen on the recipient red cells. RhD type is ignored for plasma.' };
    if (donor === 'A' && emergency) return { major, minor, level: 'warn', title: 'Accepted in an emergency: group A plasma', why: `The plasma holds anti-B, usually of low titer. In the STAT study 354 group B or AB trauma patients given group A plasma did no worse than 809 group A patients. Switch to type-specific plasma once the type is known.` };
    return { major, minor, level: 'stop', title: 'Incompatible plasma', why: `The donor ${N} binds the recipient's own red cells. ${donor === 'O' ? 'Group O plasma holds both antibodies and goes to group O recipients only.' : 'Give type-specific or AB plasma.'}` };
  }
  if (p === 'cryo') {
    if (minor.length && small) return { major, minor, level: 'warn', title: 'Acceptable, ABO-compatible preferred in neonates', why: `The plasma volume is small, but so is the patient: ${N} meets a small red cell mass.` };
    return { major, minor, level: 'ok', title: 'Acceptable', why: 'Compatibility testing is not needed and RhD type is ignored: the unit holds little plasma and no red cells to speak of.' };
  }
  if (p === 'plt') {
    if (minor.length && small) return { major, minor, level: 'stop', title: 'Choose another unit for a small child', why: `The unit is suspended in donor plasma. ${N} meets a small red cell mass and can hemolyze it. Give plasma-compatible, washed or volume-reduced platelets.` };
    if (minor.length) return { major, minor, level: 'warn', title: 'Accepted with a watch for hemolysis', why: `Platelets carry donor plasma with ${N}. A positive DAT and, less often, hemolysis can follow, more so with high-titer group O units.` };
    if (major.length) return { major, minor, level: 'warn', title: 'Accepted: expect a smaller count rise', why: `Platelets carry some A and B antigen, so the recipient's ${M} can shorten their survival. Hemolysis is not the problem here.` };
    return { major, minor, level: 'ok', title: 'ABO identical: first choice', why: 'No antibody meets its antigen in either direction.' };
  }
  if (major.length) return { major, minor, level: 'stop', title: 'Do not transfuse: major incompatibility', why: `Whole blood carries a full red cell dose, and the recipient's ${M} would lyse it.` };
  if (minor.length) {
    if (donor === 'O' && emergency) return { major, minor, level: 'warn', title: 'Accepted in life-threatening bleeding: low-titer group O', why: `Only when the unit tested below the hospital's titer limit for ${N}. Limits differ: the US Armed Forces use IgM below 250.` };
    return { major, minor, level: 'stop', title: 'Not allowed', why: `Whole blood carries a full plasma volume with ${N}. Outside an emergency whole blood must be ABO identical.` };
  }
  return { major, minor, level: 'ok', title: 'ABO identical whole blood', why: 'Identical group is the standard rule for whole blood.' };
}

export type Pop4 = 'black' | 'asian' | 'white' | 'latino';
export const POP4_LABEL: Record<Pop4, string> = { black: 'African American', asian: 'Asian American', white: 'White', latino: 'Latino' };
/** American Red Cross donor percentages by group and RhD. */
export const ABO_FREQ: Record<Pop4, Record<string, number>> = {
  black: { 'O+': 47, 'O-': 4, 'A+': 24, 'A-': 2, 'B+': 18, 'B-': 1, 'AB+': 4, 'AB-': 0.3 },
  asian: { 'O+': 39, 'O-': 1, 'A+': 27, 'A-': 0.5, 'B+': 25, 'B-': 0.4, 'AB+': 7, 'AB-': 0.1 },
  white: { 'O+': 37, 'O-': 8, 'A+': 33, 'A-': 7, 'B+': 9, 'B-': 2, 'AB+': 3, 'AB-': 1 },
  latino: { 'O+': 53, 'O-': 4, 'A+': 29, 'A-': 2, 'B+': 9, 'B-': 1, 'AB+': 2, 'AB-': 0.2 },
};
export const ABOS: Abo[] = ['O', 'A', 'B', 'AB'];

/** Percent of donors whose red cells suit this recipient (ABO compatible, and RhD negative when the recipient is). */
export function redCellDonorPct(recip: Abo, rhPos: boolean, pop: Pop4) {
  let s = 0;
  for (const g of ABOS) {
    if (aboAntigens(g).some((x) => aboAntibodies(recip).includes(x))) continue;
    s += ABO_FREQ[pop][`${g}-`] + (rhPos ? ABO_FREQ[pop][`${g}+`] : 0);
  }
  return s;
}

/* ───────────────────────── 3. Inheritance ───────────────────────── */

export function phenoOf(a: AboAllele, b: AboAllele): Abo {
  const A = hasA(a) || hasA(b);
  const B = hasB(a) || hasB(b);
  return A && B ? 'AB' : A ? 'A' : B ? 'B' : 'O';
}
export interface CrossCell { from1: AboAllele; from2: AboAllele; pheno: Abo }
export function crossAbo(p1: [AboAllele, AboAllele], p2: [AboAllele, AboAllele]): { cells: CrossCell[]; prob: Record<Abo, number> } {
  const cells: CrossCell[] = [];
  const prob: Record<Abo, number> = { O: 0, A: 0, B: 0, AB: 0 };
  for (const x of p1) for (const y of p2) { const pheno = phenoOf(x, y); cells.push({ from1: x, from2: y, pheno }); prob[pheno] += 0.25; }
  return { cells, prob };
}
/** Chance of an RhD-positive child from the number of working RHD copies in each parent (0, 1 or 2). */
export const crossRhD = (d1: number, d2: number) => 1 - (1 - d1 / 2) * (1 - d2 / 2);

/* ───────────────────────── 4. Rh haplotypes ───────────────────────── */

export type Pop3 = 'white' | 'black' | 'asian';
export const POP3_LABEL: Record<Pop3, string> = { white: 'White', black: 'Black', asian: 'Asian' };
export interface Haplo { id: string; fr: string; D: boolean; C: boolean; E: boolean; f: Record<Pop3, number> }
/** White and Black: US haplotype table. Asian: DCe published, the rest worked back from the antigen frequencies. */
export const HAPLOS: Haplo[] = [
  { id: 'R1', fr: 'DCe', D: true, C: true, E: false, f: { white: 0.42, black: 0.17, asian: 0.7 } },
  { id: 'R2', fr: 'DcE', D: true, C: false, E: true, f: { white: 0.14, black: 0.11, asian: 0.21 } },
  { id: 'R0', fr: 'Dce', D: true, C: false, E: false, f: { white: 0.04, black: 0.44, asian: 0.03 } },
  { id: 'Rz', fr: 'DCE', D: true, C: true, E: true, f: { white: 0.002, black: 0.001, asian: 0.01 } },
  { id: 'r', fr: 'dce', D: false, C: false, E: false, f: { white: 0.37, black: 0.26, asian: 0.03 } },
  { id: "r'", fr: 'dCe', D: false, C: true, E: false, f: { white: 0.02, black: 0.02, asian: 0.02 } },
  { id: 'r"', fr: 'dcE', D: false, C: false, E: true, f: { white: 0.01, black: 0.005, asian: 0.001 } },
  { id: 'ry', fr: 'dCE', D: false, C: true, E: true, f: { white: 0.0001, black: 0.0001, asian: 0.0001 } },
];
export type RhAg = 'D' | 'C' | 'E' | 'c' | 'e';
export type RhPattern = Record<RhAg, boolean>;
const rhTotal = (pop: Pop3) => HAPLOS.reduce((s, h) => s + h.f[pop], 0);

export function rhAntigens(h1: Haplo, h2: Haplo): RhPattern {
  return { D: h1.D || h2.D, C: h1.C || h2.C, E: h1.E || h2.E, c: !h1.C || !h2.C, e: !h1.E || !h2.E };
}
export interface RhPair { h1: Haplo; h2: Haplo; freq: number; ag: RhPattern }
export function rhPairs(pop: Pop3): RhPair[] {
  const T = rhTotal(pop);
  const out: RhPair[] = [];
  HAPLOS.forEach((h1, i) => HAPLOS.forEach((h2, j) => {
    if (j < i) return;
    out.push({ h1, h2, freq: (i === j ? 1 : 2) * (h1.f[pop] / T) * (h2.f[pop] / T), ag: rhAntigens(h1, h2) });
  }));
  return out;
}
const AGS: RhAg[] = ['D', 'C', 'E', 'c', 'e'];
export const samePattern = (a: RhPattern, b: RhPattern) => AGS.every((k) => a[k] === b[k]);
export interface RhPost { h1: Haplo; h2: Haplo; p: number }
/** Genotypes that fit the five results, ranked by probability in the chosen population. */
export function rhPosterior(pattern: RhPattern, pop: Pop3): { list: RhPost[]; phenoFreq: number } {
  const fit = rhPairs(pop).filter((x) => samePattern(x.ag, pattern));
  const sum = fit.reduce((s, x) => s + x.freq, 0);
  if (sum <= 0) return { list: [], phenoFreq: 0 };
  return { list: fit.map((x) => ({ h1: x.h1, h2: x.h2, p: x.freq / sum })).sort((a, b) => b.p - a.p), phenoFreq: sum };
}
/** Chance that the person carries two D copies, one, or none. */
export function dZygosity(list: RhPost[]) {
  const z = [0, 0, 0];
  for (const x of list) z[(x.h1.D ? 1 : 0) + (x.h2.D ? 1 : 0)] += x.p;
  return { dd: z[0], Dd: z[1], DD: z[2] };
}
/** Share of donors who carry none of the listed Rh antigens. */
export function rhNegFor(neg: RhAg[], pop: Pop3) {
  return rhPairs(pop).filter((x) => neg.every((k) => !x.ag[k])).reduce((s, x) => s + x.freq, 0);
}

/* ───────────────────────── 5. Weak D logic ───────────────────────── */

export type DCall = 'pos' | 'neg' | 'weak' | 'conflict';
/** Grade 0 to 4 from the first anti-D reagent, and from the antiglobulin phase or second reagent. */
export function dCall(g1: number, g2: number): DCall {
  if (g1 >= 3) return g2 >= 3 ? 'pos' : 'conflict';
  if (g1 <= 0 && g2 <= 0) return 'neg';
  if (g2 <= 0) return 'conflict';
  return 'weak';
}
export type DGeno = 'pending' | 'wt' | 't1' | 't2' | 't3' | 't40' | 't41' | 't42' | 'del' | 'dvi' | 'diiia' | 'neg';
/** 1 = manage as RhD positive, -1 = manage as RhD negative, 0 = not decided. */
export function dGenoClass(g: DGeno): 1 | 0 | -1 {
  if (g === 'pending') return 0;
  return ['wt', 't1', 't2', 't3', 't40', 't41', 'del'].includes(g) ? 1 : -1;
}
export type DPerson = 'pregnant' | 'recipient' | 'donor' | 'newborn';
export interface DPlan { label: string; units: string; rhig: string; geno: string; tone: 'ok' | 'warn' | 'stop' | 'info' }
export function dManage(who: DPerson, call: DCall, geno: DGeno): DPlan {
  const cls = dGenoClass(geno);
  if (who === 'donor') {
    const pos = call !== 'neg' || (cls === 1 && geno !== 'pending') || geno === 'dvi' || geno === 'diiia' || geno === 't42' || geno === 'del';
    return pos
      ? { label: 'Unit label: RhD positive', units: 'Issue to RhD-positive recipients', rhig: 'Not applicable to a donor', geno: 'Not needed for the label. The donor is told that as a patient the answer may differ.', tone: 'warn' }
      : { label: 'Unit label: RhD negative', units: 'May go to RhD-negative recipients', rhig: 'Not applicable to a donor', geno: 'Not needed. The donor weak D test has excluded weak expression; most DEL cells still escape it.', tone: 'ok' };
  }
  if (who === 'newborn') {
    if (call === 'neg') return { label: 'Newborn RhD negative', units: 'RhD-negative units', rhig: 'Mother needs no postpartum RhIG for this birth', geno: 'Not needed', tone: 'ok' };
    return { label: call === 'pos' ? 'Newborn RhD positive' : 'Newborn RhD positive (weak expression counts)', units: 'RhD-negative or RhD-positive units by the neonatal protocol; never RhD positive if maternal anti-D is present', rhig: 'RhD-negative mother without anti-D: give RhIG within 72 hours and size the bleed', geno: 'Not needed for the RhIG decision', tone: 'warn' };
  }
  const preg = who === 'pregnant';
  if (call === 'pos' && geno === 'pending') return { label: 'RhD positive', units: 'RhD-positive units', rhig: preg ? 'No RhIG' : 'No RhIG', geno: 'Not needed unless anti-D later appears: then suspect partial D', tone: 'ok' };
  if (call === 'neg' && geno === 'pending') return { label: 'RhD negative', units: 'RhD-negative units', rhig: preg ? 'RhIG at 28 weeks, after events and after birth of an RhD-positive child' : 'RhIG only after RhD-positive exposure, by protocol', geno: 'Not routine. In East Asian patients an RHD genotype can find Asian-type DEL.', tone: 'ok' };
  if (geno === 'pending') return { label: 'Do not finalize: serologic weak D or discrepancy', units: 'RhD-negative units until the genotype is back', rhig: preg ? 'Manage as RhD negative for now; do not let RhIG lapse while waiting' : 'Not needed unless RhD-positive units were given', geno: preg ? 'Send RHD genotyping: recommended for pregnant patients and females who may become pregnant' : 'Send RHD genotyping if female and may become pregnant, or if long-term transfusion is likely', tone: 'warn' };
  if (cls === 1) {
    if (geno === 'del') return { label: 'RhD positive (Asian-type DEL)', units: 'RhD-positive units are possible (Korean guidance)', rhig: preg ? 'Can be omitted: 0 of 1,032 pregnant carriers made anti-D. Not yet a US standard.' : 'Not needed', geno: 'c.1227G>A found', tone: 'info' };
    if (geno === 't40') return { label: 'RhD positive (weak D type 4.0)', units: 'RhD-positive units; RhD-negative is an accepted cautious choice in pregnancy', rhig: preg ? 'Not required by the 2020 work group; RhIG may be given out of caution' : 'Not needed', geno: 'Weak D type 4.0 found', tone: 'info' };
    return { label: 'RhD positive', units: 'RhD-positive units', rhig: 'No RhIG', geno: geno === 'wt' ? 'Normal RHD: look for a technical cause of the weak result' : `Weak D type ${geno === 't41' ? '4.1' : geno.slice(1)} found: all epitopes present`, tone: 'ok' };
  }
  return { label: 'RhD negative as a patient', units: 'RhD-negative units', rhig: preg ? 'RhIG as for any RhD-negative pregnancy, unless immune anti-D is already present' : 'RhIG only after RhD-positive exposure, by protocol', geno: geno === 'neg' ? 'No functional RHD' : geno === 't42' ? 'Weak D type 4.2 (DAR): anti-D is documented' : `Partial D (${geno === 'dvi' ? 'DVI' : 'DIIIa'}): epitopes are missing, so anti-D can form`, tone: 'stop' };
}

/* ───────────────────────── 6. Antigen frequencies and unit search ───────────────────────── */

export type NegAg = 'C' | 'c' | 'E' | 'e' | 'K' | 'Jsa' | 'Fya' | 'Fyb' | 'Jka' | 'Jkb' | 'M' | 'N' | 'S' | 's';
export const NEG_AGS: NegAg[] = ['C', 'c', 'E', 'e', 'K', 'Jsa', 'Fya', 'Fyb', 'Jka', 'Jkb', 'M', 'N', 'S', 's'];
type Joint = { pos: string[]; f: number }[];
const DUFFY: Record<Pop3, Joint> = {
  white: [{ pos: ['Fya', 'Fyb'], f: 0.49 }, { pos: ['Fya'], f: 0.17 }, { pos: ['Fyb'], f: 0.34 }],
  black: [{ pos: ['Fya', 'Fyb'], f: 0.01 }, { pos: ['Fya'], f: 0.09 }, { pos: ['Fyb'], f: 0.22 }, { pos: [], f: 0.68 }],
  asian: [{ pos: ['Fya', 'Fyb'], f: 0.09 }, { pos: ['Fya'], f: 0.91 }, { pos: ['Fyb'], f: 0.003 }],
};
const KIDD: Record<Pop3, Joint> = {
  white: [{ pos: ['Jka', 'Jkb'], f: 0.5 }, { pos: ['Jka'], f: 0.26 }, { pos: ['Jkb'], f: 0.23 }],
  black: [{ pos: ['Jka', 'Jkb'], f: 0.41 }, { pos: ['Jka'], f: 0.51 }, { pos: ['Jkb'], f: 0.08 }],
  asian: [{ pos: ['Jka', 'Jkb'], f: 0.49 }, { pos: ['Jka'], f: 0.23 }, { pos: ['Jkb'], f: 0.27 }],
};
const mns = (rows: [string, number][]): Joint => rows.map(([p, f]) => ({ pos: p.split(' ').filter(Boolean), f: f / 100 }));
const MNS: Record<'white' | 'black', Joint> = {
  white: mns([['M N s', 22], ['M N S s', 24], ['N s', 15], ['M S s', 14], ['M s', 8], ['N S s', 6], ['M S', 6], ['M N S', 4], ['N S', 1]]),
  black: mns([['M N s', 33], ['M N S s', 13], ['N s', 19], ['M S s', 7], ['M s', 16], ['N S s', 5], ['M S', 2], ['M N S', 2], ['N S', 2], ['M N', 0.5]]),
};
/** Korean genotype-predicted antigen frequencies; no joint MNS table was available. */
const MNS_ASIAN: Record<string, number> = { M: 0.782, N: 0.71, S: 0.127, s: 1 };
const jointNeg = (j: Joint, neg: string[]) => {
  const T = j.reduce((s, x) => s + x.f, 0);
  return T > 0 ? j.filter((x) => !neg.some((n) => x.pos.includes(n))).reduce((s, x) => s + x.f, 0) / T : 0;
};
const SINGLE: Record<'K' | 'Jsa', Record<Pop3, number>> = { K: { white: 0.09, black: 0.02, asian: 0 }, Jsa: { white: 0, black: 0.2, asian: 0 } };
const RHS = ['C', 'c', 'E', 'e'];

/** Share of donors negative for one antigen. */
export function negFreq(ag: NegAg, pop: Pop3): number {
  if (RHS.includes(ag)) return rhNegFor([ag as RhAg], pop);
  if (ag === 'K' || ag === 'Jsa') return 1 - SINGLE[ag][pop];
  if (ag === 'Fya' || ag === 'Fyb') return jointNeg(DUFFY[pop], [ag]);
  if (ag === 'Jka' || ag === 'Jkb') return jointNeg(KIDD[pop], [ag]);
  return pop === 'asian' ? 1 - MNS_ASIAN[ag] : jointNeg(MNS[pop], [ag]);
}
export interface Combined { naive: number; linked: number; per: { ag: NegAg; f: number }[]; broken: string[] }
/** Combined negative frequency: plain multiplication against the linkage-aware value. */
export function combinedNeg(neg: NegAg[], pop: Pop3): Combined {
  const per = neg.map((ag) => ({ ag, f: negFreq(ag, pop) }));
  const naive = per.reduce((p, x) => p * x.f, 1);
  let linked = 1;
  const broken: string[] = [];
  const inSys = (list: string[]) => neg.filter((n) => list.includes(n));
  const rh = inSys(RHS);
  if (rh.length) { linked *= rhNegFor(rh as RhAg[], pop); if (rh.length > 1) broken.push('Rh'); }
  const fy = inSys(['Fya', 'Fyb']);
  if (fy.length) { linked *= jointNeg(DUFFY[pop], fy); if (fy.length > 1) broken.push('Duffy'); }
  const jk = inSys(['Jka', 'Jkb']);
  if (jk.length) { linked *= jointNeg(KIDD[pop], jk); if (jk.length > 1) broken.push('Kidd'); }
  const mn = inSys(['M', 'N', 'S', 's']);
  if (mn.length) {
    if (pop === 'asian') linked *= (mn.includes('S') && mn.includes('s')) || (mn.includes('M') && mn.includes('N')) ? 0 : mn.reduce((p, a) => p * (1 - MNS_ASIAN[a]), 1);
    else linked *= jointNeg(MNS[pop], mn);
    if (mn.length > 1) broken.push('MNS');
  }
  for (const a of inSys(['K', 'Jsa'])) linked *= negFreq(a, pop);
  return { naive, linked, per, broken };
}
/** Average number of units to type to find n; Infinity is never returned, null means none expected. */
export function unitsToScreen(n: number, p: number): number | null {
  if (!(p > 0.00005)) return null;
  return Math.ceil(n / p - 1e-9);
}
/** Chance of finding at least n suitable units among N typed. */
export function atLeast(n: number, N: number, p: number) {
  const q = Math.min(1, Math.max(0, p));
  if (n <= 0) return 1;
  if (N < n || q === 0) return 0;
  if (q === 1) return 1;
  let term = Math.pow(1 - q, N);
  let below = 0;
  for (let k = 0; k < n; k++) { below += term; term *= ((N - k) / (k + 1)) * (q / (1 - q)); }
  return Math.min(1, Math.max(0, 1 - below));
}

/* ───────────────────────── self-tests, worked by hand ───────────────────────── */

const P = (D: boolean, C: boolean, E: boolean, c: boolean, e: boolean): RhPattern => ({ D, C, E, c, e });
const CALL: Record<DCall, number> = { neg: 0, pos: 1, weak: 2, conflict: 3 };

export const TESTS: SelfTest[] = [
  // A1/O x B/O: one of four boxes is A1/B
  ['bg AO x BO gives AB 1/4', crossAbo(['A1', 'O'], ['B', 'O']).prob.AB, 0.25, 1e-9],
  ['bg AO x BO gives O 1/4', crossAbo(['A1', 'O'], ['B', 'O']).prob.O, 0.25, 1e-9],
  // cis-AB/O x O/O: half the children are AB although one parent is O
  ['bg cisAB/O x O/O gives AB 1/2', crossAbo(['cisAB', 'O'], ['O', 'O']).prob.AB, 0.5, 1e-9],
  ['bg Dd x Dd gives RhD positive 3/4', crossRhD(1, 1), 0.75, 1e-9],
  // D+C+E-c+e+ White: R1r 2x.42x.37=.3108, R1R0 .0336, R0r' .0016; .3108/.3460
  ['bg R1r share of the DCce phenotype, White', rhPosterior(P(true, true, false, true, true), 'white').list[0].p, 0.3108 / 0.346, 1e-6],
  // Black: R1R0 2x.17x.44=.1496, R1r .0884, R0r' .0176; .1496/.2556
  ['bg R1R0 share of the DCce phenotype, Black', rhPosterior(P(true, true, false, true, true), 'black').list[0].p, 0.1496 / 0.2556, 1e-6],
  // RhD negative White: (.37+.02+.01+.0001)^2 / 1.0021^2
  ['bg RhD-negative share, White', rhNegFor(['D'], 'white'), (0.4001 / 1.0021) ** 2, 1e-9],
  // E-negative White (1-.1521/1.0021)^2 = .7195, K-negative .91: product .6547, 2 units need 3.05, so 4
  ['bg E- K- combined, White', combinedNeg(['E', 'K'], 'white').linked, 0.6547, 0.0005],
  ['bg units to screen for two E- K- units', unitsToScreen(2, combinedNeg(['E', 'K'], 'white').linked) ?? -1, 4, 0],
  // S-s- in Black donors: 0.5 of 99.5 listed, not .69 x .07
  ['bg S- s- joint, Black', combinedNeg(['S', 's'], 'black').linked, 0.5 / 99.5, 1e-6],
  ['bg Fy(a-b-) joint, Black', combinedNeg(['Fya', 'Fyb'], 'black').linked, 0.68, 1e-9],
  // 1 - .5^3 - 3x.5^3 = .5
  ['bg at least 2 of 3 at p .5', atLeast(2, 3, 0.5), 0.5, 1e-9],
  ['bg D 1+ then 3+ is weak D', CALL[dCall(1, 3)], 2, 0],
  ['bg D 0 then 0 is negative', CALL[dCall(0, 0)], 0, 0],
  ['bg D 4+ then 4+ is positive', CALL[dCall(4, 4)], 1, 0],
  ['bg partial DVI is managed as negative', dGenoClass('dvi'), -1, 0],
  // O- recipient, White donors: only O- at 8%
  ['bg donors for an O-negative patient, White', redCellDonorPct('O', false, 'white'), 8, 1e-9],
  // A+ recipient, Black donors: 47+4+24+2
  ['bg donors for an A-positive patient, Black', redCellDonorPct('A', true, 'black'), 77, 1e-9],
];
