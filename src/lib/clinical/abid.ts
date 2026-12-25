import type { SelfTest } from './types';

/* ───────────────────────── 1. Panel cells, built from genotypes ─────────────────────────
   Every reagent cell is made from two haplotypes per system, so an impossible phenotype
   (K-k-, C-c-, Le(a+b+)) cannot be produced. */

export const ANTIGENS = ['D', 'C', 'E', 'c', 'e', 'f', 'Cw', 'K', 'k', 'Kpa', 'Jsa', 'Fya', 'Fyb', 'Jka', 'Jkb', 'Lea', 'Leb', 'P1', 'M', 'N', 'S', 's'] as const;
export type Ag = (typeof ANTIGENS)[number];
export type Dose = 0 | 1 | 2;
export interface Cell { id: string; rh: string; dose: Record<Ag, Dose> }

export const AG_LABEL: Record<Ag, string> = {
  D: 'D', C: 'C', E: 'E', c: 'c', e: 'e', f: 'f', Cw: 'Cʷ', K: 'K', k: 'k', Kpa: 'Kpᵃ', Jsa: 'Jsᵃ', Fya: 'Fyᵃ', Fyb: 'Fyᵇ', Jka: 'Jkᵃ', Jkb: 'Jkᵇ', Lea: 'Leᵃ', Leb: 'Leᵇ', P1: 'P1', M: 'M', N: 'N', S: 'S', s: 's',
};
export const SYSTEMS: { name: string; ags: Ag[]; hue: number }[] = [
  { name: 'Rh', ags: ['D', 'C', 'E', 'c', 'e', 'f', 'Cw'], hue: 210 },
  { name: 'Kell', ags: ['K', 'k', 'Kpa', 'Jsa'], hue: 20 },
  { name: 'Duffy', ags: ['Fya', 'Fyb'], hue: 280 },
  { name: 'Kidd', ags: ['Jka', 'Jkb'], hue: 160 },
  { name: 'Lewis', ags: ['Lea', 'Leb'], hue: 50 },
  { name: 'P1PK', ags: ['P1'], hue: 95 },
  { name: 'MNS', ags: ['M', 'N', 'S', 's'], hue: 330 },
];

/** Antigens whose rule-out needs a double-dose cell in this lab's policy. */
export const NEED_DOUBLE: Ag[] = ['C', 'E', 'c', 'e', 'k', 'Fya', 'Fyb', 'Jka', 'Jkb', 'M', 'N', 'S', 's'];
/** Low-prevalence antigens: most panels cannot exclude them and the policy does not ask for it. */
export const LOW_PREV: Ag[] = ['Cw', 'Kpa', 'Jsa'];
/** Antigens the learner has to clear before naming an antibody. */
export const MUST_CLEAR: Ag[] = ANTIGENS.filter((a) => !LOW_PREV.includes(a) && a !== 'f');

const HAP: Record<string, Ag[]> = {
  R1: ['D', 'C', 'e'], R1w: ['D', 'C', 'Cw', 'e'], R2: ['D', 'c', 'E'], Rz: ['D', 'C', 'E'], R0: ['D', 'c', 'e', 'f'], r: ['c', 'e', 'f'], "r'": ['C', 'e'], "r''": ['c', 'E'],
};
const blank = (): Record<Ag, Dose> => Object.fromEntries(ANTIGENS.map((a) => [a, 0])) as Record<Ag, Dose>;

/** Small seeded generator: the same seed always gives the same panel. */
export function rng(seed: number) {
  let t = (seed * 2654435761) >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
function pick<T>(r: () => number, items: [T, number][]): T {
  const total = items.reduce((s, i) => s + i[1], 0);
  let v = r() * total;
  for (const [x, w] of items) { v -= w; if (v <= 0) return x; }
  return items[items.length - 1][0];
}

export interface Genotype { rh: [string, string]; kel: [string, string]; fy: [string, string]; jk: [string, string]; le: string; p1: boolean; mn: [string, string]; ss: [string, string] }

/** Phenotype with antigen doses from a genotype. */
export function phenotype(id: string, g: Genotype): Cell {
  const d = blank();
  const add = (a: Ag) => { d[a] = Math.min(2, d[a] + 1) as Dose; };
  g.rh.forEach((h) => HAP[h].forEach(add));
  g.kel.forEach((h) => { if (h === 'K') add('K'); else { add('k'); if (h === 'kKpa') add('Kpa'); if (h === 'kJsa') add('Jsa'); } });
  g.fy.forEach((h) => { if (h === 'a') add('Fya'); if (h === 'b') add('Fyb'); });
  g.jk.forEach((h) => add(h === 'a' ? 'Jka' : 'Jkb'));
  if (g.le === 'a') d.Lea = 1;
  if (g.le === 'b') d.Leb = 1;
  if (g.p1) d.P1 = 1;
  g.mn.forEach((h) => add(h as Ag));
  g.ss.forEach((h) => add(h as Ag));
  return { id, rh: g.rh[0] === g.rh[1] ? `${g.rh[0]}${g.rh[1]}` : `${g.rh[0]}${g.rh[1]}`, dose: d };
}

function randomGenotype(r: () => number, rh?: [string, string]): Genotype {
  const hap = () => pick<string>(r, [['R1', 38.7], ['r', 38], ['R2', 14], ['R0', 5], ["r'", 1.5], ["r''", 1.5], ['R1w', 1], ['Rz', 0.3]]);
  const RH: [string, string] = rh ?? [hap(), hap()];
  // a fifth of the shelf is from donors of African descent: Fy(a-b-) and Js(a+) come from there
  const african = RH[0] === 'R0' || RH[1] === 'R0' || r() < 0.2;
  const pair = (a: string, b: string): [string, string] => pick(r, [[[a, a] as [string, string], 36], [[a, b] as [string, string], 28], [[b, b] as [string, string], 36]]);
  return {
    rh: RH,
    kel: pick<[string, string]>(r, [[['k', 'k'], 80], [['K', 'k'], 16], [['K', 'K'], 1], [['kKpa', 'k'], 3], [['kJsa', 'k'], african ? 20 : 0]]),
    fy: african ? pick<[string, string]>(r, [[['0', '0'], 68], [['a', '0'], 9], [['b', '0'], 22]]) : pair('a', 'b'),
    jk: pair('a', 'b'),
    le: pick(r, [['b', 60], ['a', 24], ['0', 16]]),
    p1: r() < 0.72,
    mn: pair('M', 'N'),
    ss: pair('S', 's'),
  };
}

const PANEL_RH: [string, string][] = [['R1w', 'R1'], ['R1', 'R1'], ['R2', 'R2'], ['R0', 'r'], ["r'", 'r'], ["r''", 'r'], ['r', 'r'], ['r', 'r'], ['r', 'r'], ['r', 'r'], ['R1', 'R2']];
const count = (cells: Cell[], a: Ag, min: Dose) => cells.filter((c) => c.dose[a] >= min).length;

function panelOk(cells: Cell[]) {
  const k = count(cells, 'K', 1);
  if (k < 2 || k > 3 || count(cells, 'K', 2) > 0) return false;
  if (count(cells, 'Kpa', 1) > 1 || count(cells, 'Jsa', 1) > 1) return false;
  for (const a of ['Fya', 'Fyb', 'Jka', 'Jkb', 'M', 'N', 'S', 's'] as Ag[]) if (count(cells, a, 2) < 2 || count(cells, a, 1) > 8) return false;
  if (count(cells, 'Lea', 1) < 2 || count(cells, 'Leb', 1) < 3) return false;
  const p = count(cells, 'P1', 1);
  if (p < 5 || p > 9) return false;
  const pats = MUST_CLEAR.filter((a) => a !== 'k').map((a) => cells.map((c) => (c.dose[a] ? 1 : 0)).join(''));
  return new Set(pats).size === pats.length;
}

/** An 11-cell panel. The seed is stepped until the panel can separate the common antibodies. */
export function makePanel(seed: number): Cell[] {
  let last: Cell[] = [];
  for (let t = 0; t < 6000; t++) {
    const r = rng(seed * 7919 + t);
    last = PANEL_RH.map((h, i) => phenotype(String(i + 1), randomGenotype(r, h)));
    if (panelOk(last)) return last;
  }
  return last;
}

/** Rare phenotypes a reference laboratory keeps on purpose, so that selected cells can separate
    specificities the ordinary shelf cannot (E+ c-, C+ c-, K+ k-). */
const REF: { id: string; g: Genotype }[] = [
  { id: 'Rz1', g: { rh: ['Rz', 'R1'], kel: ['k', 'k'], fy: ['a', 'a'], jk: ['a', 'a'], le: '0', p1: true, mn: ['M', 'M'], ss: ['S', 'S'] } },
  { id: 'Rz2', g: { rh: ['Rz', 'Rz'], kel: ['k', 'k'], fy: ['b', 'b'], jk: ['b', 'b'], le: 'b', p1: false, mn: ['N', 'N'], ss: ['s', 's'] } },
  { id: 'Rp1', g: { rh: ["r'", "r'"], kel: ['k', 'k'], fy: ['a', 'b'], jk: ['a', 'b'], le: 'a', p1: true, mn: ['M', 'N'], ss: ['S', 's'] } },
  { id: 'Kk1', g: { rh: ['r', 'r'], kel: ['K', 'K'], fy: ['b', 'b'], jk: ['b', 'b'], le: '0', p1: false, mn: ['N', 'N'], ss: ['s', 's'] } },
  { id: 'Kk2', g: { rh: ['R2', 'R2'], kel: ['K', 'k'], fy: ['a', 'a'], jk: ['a', 'a'], le: 'b', p1: true, mn: ['M', 'M'], ss: ['S', 'S'] } },
  { id: 'Ls1', g: { rh: ['R0', 'r'], kel: ['kJsa', 'k'], fy: ['0', '0'], jk: ['a', 'a'], le: 'a', p1: true, mn: ['M', 'M'], ss: ['s', 's'] } },
];

/** The reference laboratory's shelf of extra typed cells. */
export function makeLibrary(seed: number, n = 420): Cell[] {
  const r = rng(seed * 104729 + 17);
  return [
    ...Array.from({ length: n }, (_, i) => phenotype(`S${i + 1}`, randomGenotype(r))),
    ...REF.map((x) => phenotype(x.id, x.g)),
  ];
}

/** True when a cell breaks no rule of inheritance. */
export function possible(c: Cell): boolean {
  const d = c.dose;
  const two = (a: Ag, b: Ag) => d[a] + d[b] === 2;
  return two('C', 'c') && two('E', 'e') && two('K', 'k') && two('Jka', 'Jkb') && two('M', 'N') && two('S', 's') && [0, 1, 2].includes(d.Fya + d.Fyb) && !(d.Lea && d.Leb) && d.f <= Math.min(d.c, d.e) && (!d.Kpa || d.k > 0) && (!d.Jsa || d.k > 0) && (!d.Cw || d.C > 0);
}

/* ───────────────────────── 2. Antibodies and reactions ───────────────────────── */

export type Phase = 'IS' | '37' | 'AHG';
export const PHASES: Phase[] = ['IS', '37', 'AHG'];
type Triple = [number, number, number];
export interface Antibody { ag: Ag; single: Triple; double: Triple }

/** Grades by phase (IS, 37 °C, AHG) for a single-dose and a double-dose cell. 0.5 is a weak positive. */
export const PROFILE: Record<Ag, [Triple, Triple]> = {
  D: [[0, 1, 3], [0, 1, 3]], C: [[0, 0.5, 2], [0, 1, 3]], E: [[0, 0.5, 2], [0, 1, 3]], c: [[0, 0.5, 2], [0, 1, 3]], e: [[0, 0, 2], [0, 1, 3]], f: [[0, 0, 1], [0, 0, 2]], Cw: [[0, 0, 2], [0, 0, 2]],
  K: [[0, 0, 3], [0, 0, 3]], k: [[0, 0, 2], [0, 0, 3]], Kpa: [[0, 0, 2], [0, 0, 2]], Jsa: [[0, 0, 2], [0, 0, 2]],
  Fya: [[0, 0, 1], [0, 0, 3]], Fyb: [[0, 0, 1], [0, 0, 2]], Jka: [[0, 0, 0], [0, 0, 2]], Jkb: [[0, 0, 0.5], [0, 0, 2]],
  Lea: [[2, 1, 1], [2, 1, 1]], Leb: [[2, 0, 0], [2, 0, 0]], P1: [[2, 0, 0], [2, 0, 0]], M: [[1, 0, 0], [3, 0.5, 0]], N: [[0.5, 0, 0], [2, 0, 0]], S: [[0, 0, 1], [0, 0, 2]], s: [[0, 0, 1], [0, 0, 2]],
};
export const antibody = (ag: Ag): Antibody => ({ ag, single: PROFILE[ag][0], double: PROFILE[ag][1] });

export function gradeOf(ab: Antibody, cell: Cell): Triple {
  const d = cell.dose[ab.ag];
  return d === 0 ? [0, 0, 0] : d === 1 ? ab.single : ab.double;
}
/** Plasma with several antibodies: each phase shows the strongest single reaction. */
export function react(abs: Antibody[], cell: Cell): Triple {
  return abs.reduce<Triple>((m, ab) => { const g = gradeOf(ab, cell); return [Math.max(m[0], g[0]), Math.max(m[1], g[1]), Math.max(m[2], g[2])]; }, [0, 0, 0]);
}
export const isReactive = (g: Triple) => g.some((x) => x > 0);
export const gradeText = (g: number) => (g <= 0 ? '0' : g < 1 ? 'w+' : `${Math.round(g)}+`);

/* ───────────────────────── 3. Rule-out ───────────────────────── */

export type RuleCode = 'ok' | 'half' | 'reactive' | 'absent' | 'single';
/** Can this cell exclude antibody to this antigen? 'half' = one of two single-dose K+ cells. */
export function ruleOut(cell: Cell, reactive: boolean, ag: Ag): RuleCode {
  if (reactive) return 'reactive';
  const d = cell.dose[ag];
  if (d === 0) return 'absent';
  if (ag === 'K') return d === 2 ? 'ok' : 'half';
  if (NEED_DOUBLE.includes(ag) && d === 1) return 'single';
  return 'ok';
}
/** Every antigen that the non-reactive cells exclude, with the cells that did it. */
export function excluded(cells: Cell[], reactive: boolean[]): Partial<Record<Ag, string[]>> {
  const out: Partial<Record<Ag, string[]>> = {};
  for (const a of ANTIGENS) {
    const codes = cells.map((c, i) => ruleOut(c, reactive[i], a));
    const full = cells.filter((_, i) => codes[i] === 'ok').map((c) => c.id);
    const half = cells.filter((_, i) => codes[i] === 'half').map((c) => c.id);
    if (full.length) out[a] = full;
    else if (half.length >= 2) out[a] = half;
  }
  return out;
}

/* ───────────────────────── 4. Naming, fit and probability ───────────────────────── */

export interface FitReport {
  /** reactive cells that no named antibody explains */
  unexplained: string[];
  /** non-reactive cells carrying a double dose of a named antigen */
  contradicted: string[];
  /** non-reactive cells carrying a single dose of a named antigen: dosage can explain them */
  dosage: string[];
  /** named antibodies with no reactive cell that they alone explain */
  unproven: Ag[];
}
export function fit(cells: Cell[], reactive: boolean[], named: Ag[]): FitReport {
  const r: FitReport = { unexplained: [], contradicted: [], dosage: [], unproven: [] };
  cells.forEach((c, i) => {
    const max = Math.max(0, ...named.map((a) => c.dose[a]));
    if (reactive[i] && max === 0) r.unexplained.push(c.id);
    if (!reactive[i] && max > 0) {
      const strong = named.some((a) => c.dose[a] === 2 || (c.dose[a] === 1 && !NEED_DOUBLE.includes(a)));
      (strong ? r.contradicted : r.dosage).push(c.id);
    }
  });
  r.unproven = named.filter((a) => !cells.some((c, i) => reactive[i] && c.dose[a] > 0 && named.every((b) => b === a || c.dose[b] === 0)));
  return r;
}

export interface Table2 { a: number; b: number; c: number; d: number }
/** Cells that count for one antibody: only those lacking the other named antigens. Single-dose misses are left out and listed as dosage. */
export function evidence(cells: Cell[], reactive: boolean[], ag: Ag, named: Ag[]): Table2 {
  const t: Table2 = { a: 0, b: 0, c: 0, d: 0 };
  cells.forEach((cell, i) => {
    if (named.some((o) => o !== ag && cell.dose[o] > 0)) return;
    const d = cell.dose[ag];
    if (d > 0) {
      if (reactive[i]) t.a++;
      else if (d === 2 || !NEED_DOUBLE.includes(ag)) t.b++;
    } else if (reactive[i]) t.c++;
    else t.d++;
  });
  return t;
}

const lf: number[] = [0];
const logFact = (n: number) => { for (let i = lf.length; i <= n; i++) lf.push(lf[i - 1] + Math.log(i)); return lf[n]; };
export const choose = (n: number, k: number) => (k < 0 || k > n ? 0 : Math.round(Math.exp(logFact(n) - logFact(k) - logFact(n - k))));

/** Fisher exact probability, one-sided: chance of a table at least this good if the antigen did not matter. */
export function fisher({ a, b, c, d }: Table2): number {
  const n = a + b + c + d;
  if (n === 0 || a + b === 0 || c + d === 0 || a + c === 0) return 1;
  const r1 = a + b, c1 = a + c;
  const p = (x: number) => Math.exp(logFact(r1) - logFact(x) - logFact(r1 - x) + logFact(n - r1) - logFact(c1 - x) - logFact(n - r1 - c1 + x) - (logFact(n) - logFact(c1) - logFact(n - c1)));
  let sum = 0;
  for (let x = a; x <= Math.min(r1, c1); x++) if (n - r1 - c1 + x >= 0) sum += p(x);
  return Math.min(1, sum);
}

/* ───────────────────────── 5. Selected cells and patients ───────────────────────── */

export interface Order { pos: Ag; neg: Ag[] }
/** First unused shelf cell with the wanted antigen (double dose where possible) that lacks the others. */
export function orderCell(lib: Cell[], o: Order, used: string[]): { cell: Cell; single: boolean } | null {
  const free = lib.filter((c) => !used.includes(c.id) && o.neg.every((a) => a === o.pos || c.dose[a] === 0));
  const full = free.find((c) => c.dose[o.pos] === 2);
  if (full) return { cell: full, single: false };
  const one = free.find((c) => c.dose[o.pos] === 1);
  return one ? { cell: one, single: NEED_DOUBLE.includes(o.pos) || o.pos === 'K' } : null;
}
export function orderNegative(lib: Cell[], neg: Ag[], used: string[]): Cell | null {
  return lib.find((c) => !used.includes(c.id) && neg.every((a) => c.dose[a] === 0)) ?? null;
}

/** A patient whose cells lack every antigen their antibodies target. */
export function makePatient(abs: Ag[], seed: number, rh?: [string, string]): Cell {
  let last = phenotype('Pt', { rh: ['r', 'r'], kel: ['k', 'k'], fy: ['b', 'b'], jk: ['b', 'b'], le: '0', p1: false, mn: ['N', 'N'], ss: ['s', 's'] });
  for (let t = 0; t < 4000; t++) {
    const g = randomGenotype(rng(seed * 31337 + t), rh);
    // anti-Lea is made by people who are Le(a-b-)
    last = phenotype('Pt', abs.includes('Lea') ? { ...g, le: '0' } : g);
    if (abs.every((a) => last.dose[a] === 0)) return last;
  }
  return last;
}

export interface PanelCase { id: string; tag: string; story: string; abs: Ag[]; seed: number; teach: string; rh?: [string, string] }
export const PANEL_CASES: PanelCase[] = [
  { id: 'a', tag: 'Patient 1', story: 'Woman, 34, two units after a postpartum bleed 5 years ago. Screen positive before surgery.', abs: ['K'], seed: 3, teach: 'Few reactive cells, all one strength, only in the antiglobulin phase.' },
  { id: 'b', tag: 'Patient 2', story: 'Man, 61, transfused last year for a bleeding ulcer. Screen positive in the antiglobulin phase.', abs: ['Fya'], seed: 5, teach: 'Two strengths of reaction: strong with double-dose cells, weak with single-dose cells.' },
  { id: 'c', tag: 'Patient 3', story: 'Woman, 47, transfused 9 years ago; now jaundiced one week after two units.', abs: ['Jka'], seed: 8, teach: 'Single-dose cells do not react at all. Ruling out Jkᵃ on a Jk(a+b+) cell would miss this antibody.' },
  { id: 'd', tag: 'Patient 4', story: 'Boy, 6, never transfused. Screen positive at room temperature only.', abs: ['M'], seed: 11, teach: 'Reacts at immediate spin and fades at 37 °C, with a strong dosage effect.' },
  { id: 'e', tag: 'Patient 5', story: 'Girl, 9, sickle cell disease, 24 units so far.', abs: ['E', 'K'], seed: 14, teach: 'Two antibodies: the strengths do not match one column and one antigen leaves cells unexplained.' },
  { id: 'f', tag: 'Patient 6', story: 'Woman, 29, D-negative, third pregnancy, no RhIG given in the first two.', abs: ['D', 'C'], seed: 17, rh: ['r', 'r'], teach: 'D+C on a panel is also the pattern of anti-G. Adsorption and elution tell them apart.' },
  { id: 'g', tag: 'Patient 7', story: 'Man, 70, R1R1, four units after a hip fracture.', abs: ['c', 'E'], seed: 21, rh: ['R1', 'R1'], teach: 'An R1R1 patient who makes anti-E often has anti-c as well; most panel cells react.' },
  { id: 'h', tag: 'Patient 8', story: 'Woman, 55, myelodysplastic syndrome, monthly transfusion.', abs: ['K', 'Jkb'], seed: 26, teach: 'A strong antibody hides a weak one with dosage: look at the grades.' },
  { id: 'i', tag: 'Patient 9', story: 'Man, 24, trauma 2 years ago, 6 units.', abs: ['S'], seed: 30, teach: 'A clean single antibody with dosage in the MNS system.' },
  { id: 'j', tag: 'Patient 10', story: 'Pregnant woman, 26, first visit. Weak reactions at room temperature.', abs: ['Lea'], seed: 33, teach: 'Lewis antibodies react at immediate spin and can carry on into the antiglobulin phase.' },
];
export const caseById = (id: string) => PANEL_CASES.find((p) => p.id === id) ?? PANEL_CASES[0];

/* ───────────────────────── 6. Enzyme and DTT treatment of the test cells ───────────────────────── */

export type Treatment = 'none' | 'ficin' | 'dtt';
export type Effect = 'up' | 'gone' | 'variable' | 'same';
/** Enzyme-lab targets: panel antigens plus Chido, carried by nearly every cell. */
export type Target = Ag | 'Ch';
export function effect(t: Treatment, ag: Target): Effect {
  if (t === 'none') return 'same';
  if (t === 'ficin') {
    if (['D', 'C', 'E', 'c', 'e', 'f', 'Cw', 'Jka', 'Jkb', 'Lea', 'Leb', 'P1'].includes(ag)) return 'up';
    if (['Fya', 'Fyb', 'M', 'N', 'Ch'].includes(ag)) return 'gone';
    if (ag === 'S' || ag === 's') return 'variable';
    return 'same';
  }
  return ['K', 'k', 'Kpa', 'Jsa'].includes(ag) ? 'gone' : 'same';
}
/** Antiglobulin grade after treatment. Enhanced cells gain one grade; a silent single-dose cell can appear at 1+. */
export function treatedGrade(g: number, dose: number, e: Effect): number {
  if (dose === 0 || e === 'gone') return 0;
  if (e === 'up') return g === 0 ? 1 : Math.min(4, Math.floor(g) + 1);
  if (e === 'variable') return g === 0 ? 0 : Math.max(0.5, g - 1);
  return g;
}
export function treatedRow(cells: Cell[], targets: Target[], t: Treatment): number[] {
  return cells.map((c) => Math.max(0, ...targets.map((a) => {
    if (a === 'Ch') return treatedGrade(1, 1, effect(t, a));
    const top = Math.max(...gradeOf(antibody(a), c));
    return treatedGrade(top, c.dose[a], effect(t, a));
  })));
}

/* ───────────────────────── 7. Finding units ───────────────────────── */

export type Pop = 'white' | 'black';
export const FIND_AGS: Ag[] = ['D', 'C', 'E', 'c', 'e', 'K', 'k', 'Fya', 'Fyb', 'Jka', 'Jkb', 'M', 'N', 'S', 's'];
/** Share of donors carrying each antigen (Dean, NCBI Bookshelf). */
const RH_POS: Record<Pop, Partial<Record<Ag, number>>> = {
  white: { D: 0.85, C: 0.68, E: 0.29, c: 0.8, e: 0.98 },
  black: { D: 0.92, C: 0.27, E: 0.22, c: 0.96, e: 0.98 },
};
/** Joint Rh phenotypes of Australian donors, for combinations of Rh antibodies. */
export const RH_JOINT: { p: string; f: number; has: Ag[] }[] = [
  { p: 'R1r', f: 0.353, has: ['D', 'C', 'c', 'e'] }, { p: 'R1R1', f: 0.173, has: ['D', 'C', 'e'] }, { p: 'R1R2', f: 0.135, has: ['D', 'C', 'c', 'E', 'e'] }, { p: 'R2r', f: 0.123, has: ['D', 'c', 'E', 'e'] },
  { p: 'R2R2', f: 0.023, has: ['D', 'c', 'E'] }, { p: 'R0r', f: 0.017, has: ['D', 'c', 'e'] }, { p: 'rr', f: 0.164, has: ['c', 'e'] }, { p: "r'r", f: 0.004, has: ['C', 'c', 'e'] }, { p: "r''r", f: 0.007, has: ['c', 'E', 'e'] },
];
/** Two-antigen systems: [neither, only first, only second] as shares of donors. */
const PAIRS: { a: Ag; b: Ag; f: Record<Pop, [number, number, number]> }[] = [
  { a: 'K', b: 'k', f: { white: [0, 0.002, 0.91], black: [0, 0, 0.98] } },
  { a: 'Fya', b: 'Fyb', f: { white: [0, 0.17, 0.34], black: [0.68, 0.09, 0.22] } },
  { a: 'Jka', b: 'Jkb', f: { white: [0, 0.26, 0.23], black: [0, 0.51, 0.08] } },
  { a: 'M', b: 'N', f: { white: [0, 0.28, 0.22], black: [0, 0.25, 0.26] } },
  { a: 'S', b: 's', f: { white: [0, 0.11, 0.45], black: [0.005, 0.065, 0.685] } },
];
/** Share of donors negative for every listed antigen, with the factor each system contributes. */
export function negativeShare(pop: Pop, ags: Ag[]): { share: number; parts: { label: string; f: number }[] } {
  const parts: { label: string; f: number }[] = [];
  const rh = (['D', 'C', 'E', 'c', 'e'] as Ag[]).filter((a) => ags.includes(a));
  if (rh.length) {
    const f = rh.length > 1 && pop === 'white'
      ? RH_JOINT.filter((r) => rh.every((a) => !r.has.includes(a))).reduce((s, r) => s + r.f, 0)
      : rh.includes('C') && rh.includes('c') ? 0 : rh.includes('E') && rh.includes('e') ? 0
        : rh.reduce((s, a) => s * (1 - (RH_POS[pop][a] ?? 0)), 1);
    parts.push({ label: rh.map((a) => `${a}−`).join(' '), f });
  }
  for (const { a, b, f } of PAIRS) {
    const [none, onlyA, onlyB] = f[pop];
    const A = ags.includes(a), B = ags.includes(b);
    if (A && B) parts.push({ label: `${AG_LABEL[a]}− ${AG_LABEL[b]}−`, f: none });
    else if (A) parts.push({ label: `${AG_LABEL[a]}−`, f: none + onlyB });
    else if (B) parts.push({ label: `${AG_LABEL[b]}−`, f: none + onlyA });
  }
  return { share: parts.reduce((s, p) => s * p.f, 1), parts };
}
/** Average number of units to type to find n (n divided by the share, rounded up). */
export const unitsToType = (n: number, share: number) => (share <= 0 ? null : Math.ceil(n / share - 1e-9));
/** Units to type for a 95% chance of at least n antigen-negative units (binomial). */
export function unitsFor95(n: number, share: number, cap = 20000): number | null {
  if (share <= 0) return null;
  if (share >= 1) return n;
  for (let N = n; N <= cap; N = N < 400 ? N + 1 : Math.ceil(N * 1.01)) {
    let below = 0;
    for (let x = 0; x < n; x++) below += Math.exp(logFact(N) - logFact(x) - logFact(N - x) + x * Math.log(share) + (N - x) * Math.log(1 - share));
    if (1 - below >= 0.95) return N;
  }
  return null;
}
/** Rare-donor level: ARDP lists high-prevalence negatives below 1 in 1,000. */
export const RARE = 1 / 1000;

/* ───────────────────────── 8. Adsorption ───────────────────────── */

export const ADS_CELLS: { id: string; note: string; cell: Cell }[] = [
  { id: 'R1R1', note: 'D+ C+ E− c− e+, K−, Jk(a+b−), Fy(a+b−), S+ s−', cell: phenotype('R1R1', { rh: ['R1', 'R1'], kel: ['k', 'k'], fy: ['a', 'a'], jk: ['a', 'a'], le: '0', p1: true, mn: ['M', 'M'], ss: ['S', 'S'] }) },
  { id: 'R2R2', note: 'D+ C− E+ c+ e−, K−, Jk(a−b+), Fy(a−b+), S− s+', cell: phenotype('R2R2', { rh: ['R2', 'R2'], kel: ['k', 'k'], fy: ['b', 'b'], jk: ['b', 'b'], le: '0', p1: true, mn: ['N', 'N'], ss: ['s', 's'] }) },
  { id: 'rr', note: 'D− C− E− c+ e+, K−, Jk(a+b−), Fy(a−b+), S− s+', cell: phenotype('rr', { rh: ['r', 'r'], kel: ['k', 'k'], fy: ['b', 'b'], jk: ['a', 'a'], le: '0', p1: false, mn: ['M', 'N'], ss: ['s', 's'] }) },
];
/** Hidden alloantibody targets; 'Jsb' stands for a high-prevalence antigen on every adsorbing cell. */
export type AdsTarget = Ag | 'Jsb';
/** Does the adsorbing cell carry the antigen after its own treatment? */
export function adsorbs(cell: Cell, a: AdsTarget, enzyme: boolean): boolean {
  if (a === 'Jsb') return true;
  return cell.dose[a] > 0 && !(enzyme && effect('ficin', a) === 'gone');
}
/** Warm autoantibody grade left after each round (teaching model: 2 to 3 rounds clear it on treated cells). */
export const AUTO_LEFT: Record<'treated' | 'plain', number[]> = { treated: [4, 2, 0.5, 0, 0], plain: [4, 3, 2, 1, 0.5] };
export function aliquot(cell: Cell, allo: AdsTarget[], enzyme: boolean, rounds: number) {
  const auto = AUTO_LEFT[enzyme ? 'treated' : 'plain'][Math.min(4, Math.max(0, rounds))];
  const left = allo.filter((a) => rounds < 2 || !adsorbs(cell, a, enzyme));
  return { auto, left, removed: allo.filter((a) => !left.includes(a)) };
}
/** Antiglobulin grades of an adsorbed aliquot against panel cells. */
export function aliquotRow(cells: Cell[], left: AdsTarget[], auto: number): number[] {
  return cells.map((c) => Math.max(auto, ...left.map((a) => (a === 'Jsb' ? 2 : gradeOf(antibody(a), c)[2]))));
}

/* ───────────────────────── 9. Anti-CD38 timeline ───────────────────────── */

export type DaraPhase = 'before' | 'on' | 'tail' | 'clear';
/** Months on one axis: start of drug, last dose, today. */
export function daraPhase(start: number, last: number, today: number): { phase: DaraPhase; since: number } {
  const since = Math.max(0, today - last);
  if (today < start) return { phase: 'before', since: 0 };
  if (today <= last) return { phase: 'on', since: 0 };
  return { phase: since <= 6 ? 'tail' : 'clear', since };
}

/* ───────────────────────── 10. Matching policy ───────────────────────── */

export type MatchLevel = 'abod' | 'rhk' | 'ext';
/** New antibodies per 100 units in sickle cell disease (ASH 2020), with 95% confidence limits. */
export const ALLO_RATE: Record<MatchLevel, { mid: number; lo: number; hi: number; label: string; studies: number }> = {
  abod: { mid: 1.94, lo: 1.28, hi: 2.94, label: 'ABO and D only', studies: 6 },
  rhk: { mid: 0.4, lo: 0.23, hi: 0.69, label: 'C/c, E/e and K', studies: 9 },
  ext: { mid: 0.25, lo: 0.09, hi: 0.71, label: 'Extended (adds Fy, Jk, S/s)', studies: 5 },
};
/** Expected new antibodies, and the chance of at least one if they arise at a constant rate (Poisson). */
export function alloRisk(rate: number, units: number) {
  const expected = (rate * Math.max(0, units)) / 100;
  return { expected, any: 1 - Math.exp(-expected) };
}

/* ───────────────────────── 11. Panreactive work-up bench ───────────────────────── */

export interface WorkStep { id: string; label: string; hours: number; plasma: number; detail: string }
export const WORK_STEPS: WorkStep[] = [
  { id: 'auto', label: 'Autocontrol and DAT', hours: 0.5, plasma: 0.2, detail: "The patient's own cells with their plasma, and the DAT with anti-IgG and anti-C3." },
  { id: 'drug', label: 'Read the drug chart', hours: 0.1, plasma: 0, detail: 'Anti-CD38, anti-CD47, IVIG, RhIG and recent transfusion all show up in the serology.' },
  { id: 'eluate', label: 'Eluate from the patient’s cells', hours: 1.5, plasma: 0, detail: 'Acid elution, then test the eluate on a panel. Pan-reactive eluate means autoantibody; one specificity means a recent alloantibody.' },
  { id: 'pheno', label: 'Phenotype or genotype the patient', hours: 2, plasma: 0, detail: 'Serology fails on a positive DAT or within 3 months of transfusion; genotype then, 48-72 h as a send-out.' },
  { id: 'adsorb', label: 'Adsorption (auto or allo)', hours: 5, plasma: 2, detail: 'Removes the autoantibody so an alloantibody underneath can be seen. Needs ZZAP or enzyme-treated cells and plasma to spare.' },
  { id: 'dtt', label: 'DTT-treated panel cells', hours: 1.5, plasma: 0.5, detail: '0.2 M DTT denatures CD38, so anti-CD38 stops reacting. It also destroys Kell antigens.' },
  { id: 'ficin', label: 'Ficin-treated panel cells', hours: 1.5, plasma: 0.5, detail: 'Removes Duffy and MNS targets and strengthens Rh and Kidd. It also inactivates Chido and Rodgers.' },
  { id: 'titre', label: 'Titration of the panel reaction', hours: 1, plasma: 0.8, detail: 'An HTLA antibody stays weakly reactive out to a high dilution instead of dropping away.' },
  { id: 'rare', label: 'Send to a reference laboratory', hours: 24, plasma: 3, detail: 'Rare cells, phenotyped panels and the rare donor registry live there.' },
];
export type Culprit = 'warm' | 'cd38' | 'highprev' | 'htla' | 'solidphase';
export interface Panreactive {
  id: Culprit; name: string; story: string; dat: string; auto: string; eluate: string; underlying?: string;
  /** steps that move the work-up forward, with what they show */
  shows: Record<string, string>;
  answer: string; units: string;
}
export const PANREACTIVE: Panreactive[] = [
  {
    id: 'warm', name: 'Warm autoantibody with anti-Jkᵃ underneath', story: 'Woman, 62, haemoglobin 6.4 g/dL (64 g/L), reticulocytes high, bilirubin high. Two units 6 weeks ago.',
    dat: 'IgG 3+, C3 1+', auto: 'Positive, 2+ in the antiglobulin phase', eluate: 'Reacts with every panel cell at 2+ (pan-reactive)', underlying: 'anti-Jkᵃ',
    shows: { auto: 'Autocontrol and DAT both positive: the plasma antibody is also on the patient’s own cells.', eluate: 'A pan-reactive eluate is a warm autoantibody, not an alloantibody.', pheno: 'Transfused 6 weeks ago, so serology would read the donor cells: genotype predicts Jk(a−b+), R1R1, K−.', adsorb: 'Transfused within 3 months, so allogeneic adsorption with R1R1, R2R2 and rr cells. The rr aliquot still reacts with Jk(a+) cells.', dtt: 'Unchanged: the autoantibody is not anti-CD38.', ficin: 'Still pan-reactive, and the Kidd reaction is stronger.', titre: 'Falls away by 1 in 32, so it is not an HTLA pattern.', rare: 'Not needed: adsorption at this laboratory answered it.' },
    answer: 'Warm autoantibody hiding anti-Jkᵃ. Alloantibodies sit under a warm autoantibody in 12-54% of cases (mean 38%).',
    units: 'Jk(a−) units matched for Rh and K. Do not report "least incompatible": every unit is serologically incompatible.',
  },
  {
    id: 'cd38', name: 'Anti-CD38 (daratumumab)', story: 'Man, 68, myeloma, started daratumumab 5 weeks ago, haemoglobin 7.1 g/dL (71 g/L).',
    dat: 'IgG weak+, C3 negative', auto: 'Positive, weak', eluate: 'Non-reactive',
    shows: { auto: 'A weak autocontrol with a weak DAT and no haemolysis fits a drug on the red cell surface.', drug: 'Daratumumab, last dose 4 days ago. Positive antiglobulin tests continue for up to 6 months after the last dose.', eluate: 'Non-reactive eluate: nothing meaningful is coated on the cells.', dtt: 'Every reaction disappears: CD38 is denatured. Kell antigens go with it, so Kell antibodies cannot be excluded this way.', ficin: 'Still pan-reactive at the same strength: ficin does not take CD38 off.', adsorb: 'Wasted work: adsorption with CD38-positive cells removes the drug slowly and costs hours.', pheno: 'A baseline phenotype or genotype before the first dose is the step that was missed.', titre: 'Weak at every dilution, which looks like HTLA but is not.', rare: 'Not needed: DTT answered it.' },
    answer: 'Daratumumab. ABO and D typing and the immediate-spin crossmatch are unaffected; the antiglobulin phase is pan-reactive.',
    units: 'ABO and D compatible, K-negative (because DTT removes Kell antigens) unless the patient is known K+.',
  },
  {
    id: 'highprev', name: 'Antibody to a high-prevalence antigen (Jsᵇ)', story: 'Woman, 40, of West African descent, two previous pregnancies, screen 2+ in the antiglobulin phase before surgery.',
    dat: 'Negative', auto: 'Negative', eluate: 'Not indicated (DAT negative)',
    shows: { auto: 'Negative autocontrol with every cell reacting at one strength: the antigen is on nearly all cells but not on hers.', drug: 'No interfering drug.', pheno: 'She types Js(b−): the antigen the plasma is reacting with is missing from her own cells.', ficin: 'Reactions unchanged (Jsᵇ resists ficin), which rules out the ficin-sensitive high-prevalence antigens.', dtt: 'Reactions lost: Kell system antigens, Jsᵇ among them, are DTT-sensitive.', titre: 'Drops off by 1 in 32, so not HTLA.', adsorb: 'Adsorption would strip the antibody with any common cell and prove nothing: every adsorbing cell is Js(b+).', eluate: 'Not indicated with a negative DAT.', rare: 'Js(b−) is below 1 in 1,000, so the American Rare Donor Program search starts here, with her siblings in parallel.' },
    answer: 'Anti-Jsᵇ, an antibody to a high-prevalence antigen: all cells react at one strength, the autocontrol is negative and the patient lacks the antigen.',
    units: 'Js(b−) units from the rare donor registry, frozen units, or antigen-negative siblings; autologous collection if surgery can wait.',
  },
  {
    id: 'htla', name: 'HTLA pattern (anti-Chᵃ)', story: 'Man, 52, routine screen before knee surgery, weak reactions with every panel cell.',
    dat: 'Negative', auto: 'Negative', eluate: 'Not indicated (DAT negative)',
    shows: { auto: 'Negative autocontrol, every cell weakly positive.', titre: 'Still reactive at 1 in 64 and gone at 1 in 128: high titre, low avidity.', ficin: 'All reactivity gone: Chido and Rodgers are destroyed by ficin.', dtt: 'Unchanged: Ch and Rg resist DTT.', pheno: 'Normal common antigens, nothing to explain it.', drug: 'No interfering drug.', adsorb: 'Not needed.', eluate: 'Not indicated with a negative DAT.', rare: 'Pooled plasma neutralisation at the reference laboratory settles it: Chᵃ substance in plasma takes the reactivity away.' },
    answer: 'Anti-Chᵃ, a high-titre low-avidity antibody. It does not shorten red cell survival, but it can hide a real alloantibody in about a quarter of cases.',
    units: 'Antiglobulin-crossmatched units; no Ch(a−) requirement. Report it so the next hospital does not repeat the work-up.',
  },
  {
    id: 'solidphase', name: 'Solid-phase-only reactivity', story: 'Woman, 33, pre-operative screen pan-reactive on the solid-phase analyser, no transfusion history.',
    dat: 'Negative', auto: 'Negative on the analyser', eluate: 'Not indicated (DAT negative)',
    shows: { auto: 'Pan-reactive on solid phase with a negative DAT.', drug: 'No interfering drug.', pheno: 'Common antigens normal.', ficin: 'Still reactive on the analyser.', dtt: 'Still reactive on the analyser.', titre: 'Weak at every dilution.', adsorb: 'Not indicated.', eluate: 'Not indicated with a negative DAT.', rare: 'Not needed: a tube method with PEG, done in-house in under 30 minutes, is negative, so the solid-phase results were false positives.' },
    answer: 'Reagent-dependent (solid-phase-only) reactivity: about 0.24% of donors. Repeat by tube with LISS or PEG, or by gel, before any further work.',
    units: 'ABO and D compatible, antiglobulin crossmatch compatible by the tube method.',
  },
];

/* ───────────────────────── 12. Genotype report ───────────────────────── */

export type Why = 'none' | 'gata' | 'null' | 'transfused' | 'weak' | 'partial';
export interface Locus { system: string; predicted: string; serology: string; why: Why }
export const WHY_TEXT: Record<Why, string> = {
  none: 'Genotype and serology agree.',
  gata: 'The FY promoter variant silences Fyᵇ on red cells only. The protein is still made elsewhere, so the patient does not make anti-Fyᵇ and does not need Fy(b−) units.',
  null: 'A silent (null) allele: the gene is there but no antigen reaches the surface, so a genotype that reads the common allele can over-call the phenotype.',
  transfused: 'Donor cells in the sample. Serology after transfusion reads the donor, not the patient; genotype uses the patient’s own DNA, so it is right here.',
  weak: 'Weak expression: serology scores it negative or doubtful while the gene is present.',
  partial: 'A partial antigen: serology reads it positive, but the altered protein can still raise an antibody to the parts that are missing.',
};
export const GENO_REPORT: Locus[] = [
  { system: 'RHD', predicted: 'D+', serology: 'D+', why: 'none' },
  { system: 'RHCE C/c', predicted: 'C+ (partial C, hybrid RHD-CE-D allele) c+', serology: 'C+ c+', why: 'partial' },
  { system: 'RHCE E/e', predicted: 'E− e+ (partial e)', serology: 'E− e+', why: 'partial' },
  { system: 'KEL', predicted: 'K− k+', serology: 'K− k+', why: 'none' },
  { system: 'KEL Jsᵃ/Jsᵇ', predicted: 'Js(a+b+)', serology: 'Js(a−b+)', why: 'weak' },
  { system: 'FY', predicted: 'Fy(a−b+) with the GATA variant: Fyᵇ not expressed on red cells', serology: 'Fy(a−b−)', why: 'gata' },
  { system: 'JK', predicted: 'Jk(a+b−)', serology: 'Jk(a+b+)', why: 'transfused' },
  { system: 'MNS S/s', predicted: 'S− s+', serology: 'S− s+', why: 'none' },
  { system: 'MNS U', predicted: 'U+ᵛᵃʳ (GYPB variant)', serology: 'U+', why: 'null' },
  { system: 'DO', predicted: 'Do(a+b+)', serology: 'not tested (no reliable antiserum)', why: 'none' },
];

/* ───────────────────────── 13. The unit search ladder ───────────────────────── */

export interface SearchStep { label: string; detail: string; hours: number }
export const SEARCH_LADDER: SearchStep[] = [
  { label: 'Own inventory', detail: 'Antigen-type the units already on the shelf. Minutes per unit once the antisera are out.', hours: 2 },
  { label: 'Blood centre stock', detail: 'Ask the supplier for units already typed or genotyped, which is how most antigen-negative orders are filled.', hours: 8 },
  { label: 'Rare donor registry', detail: 'The American Rare Donor Program searches REGGI (more than 59,000 active donors) and contacts member centres; 94-95% of requests are filled.', hours: 24 },
  { label: 'Frozen rare units', detail: 'Glycerolised units keep for 10 years at −65 °C or colder; thawing takes 35-45 min and deglycerolisation about an hour per unit, then 14 days of shelf life in a closed system.', hours: 6 },
  { label: 'Family members', detail: 'Siblings share a haplotype, so they are the best source for a high-prevalence antigen-negative unit. Irradiate directed units from relatives.', hours: 48 },
  { label: 'Autologous collection', detail: 'Only for planned surgery in a patient fit enough to donate: collect and freeze ahead.', hours: 336 },
];

/* ───────────────────────── Self-tests ───────────────────────── */
const T_PANEL = makePanel(3);
const T_REACT = T_PANEL.map((c) => isReactive(react([antibody('K')], c)));
const manyCells = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap((s) => makePanel(s)).concat(makeLibrary(1));
const fixed: Cell[] = [
  phenotype('1', { rh: ['R1', 'R1'], kel: ['k', 'k'], fy: ['a', 'b'], jk: ['a', 'a'], le: 'b', p1: true, mn: ['M', 'N'], ss: ['s', 's'] }),
  phenotype('2', { rh: ['r', 'r'], kel: ['K', 'k'], fy: ['b', 'b'], jk: ['a', 'b'], le: '0', p1: false, mn: ['M', 'M'], ss: ['S', 's'] }),
];
export const TESTS: SelfTest[] = [
  ['Fisher 3+3 = 1/20', fisher({ a: 3, b: 0, c: 0, d: 3 }), 0.05, 1e-9],
  ['Fisher 5+3 = 1/56', fisher({ a: 5, b: 0, c: 0, d: 3 }), 1 / 56, 1e-9],
  ['Fisher 3+9 = 1/220', fisher({ a: 3, b: 0, c: 0, d: 9 }), 1 / 220, 1e-9],
  ['Fisher 2+2 = 1/6', fisher({ a: 2, b: 0, c: 0, d: 2 }), 1 / 6, 1e-9],
  ['No impossible phenotype in 10 panels and the shelf', manyCells.filter((c) => !possible(c)).length, 0, 0],
  // cells 1 (reactive) and 2 (non-reactive): rr K+k+ cell 2 clears c, e, f, Fyb, M; not k, Jka, Jkb, S, s (single dose) and not K (one cell)
  ['Rule-out set of a fixed panel', Object.keys(excluded(fixed, [true, false])).length, 5, 0],
  ['Anti-K panel: K stays in, reactive cells = K+ cells', T_REACT.filter(Boolean).length - count(T_PANEL, 'K', 1), 0, 0],
  // c and Jka with the frequencies of the University of Alberta example: 2 / (0.2 x 0.22) = 45.5
  ['Units to type, anti-c + anti-Jka', unitsToType(2, 0.2 * 0.22) ?? 0, 46, 0],
  // White donors: c- E- together = R1R1 17.3%
  ['c- E- share, joint Rh table', negativeShare('white', ['c', 'E']).share, 0.173, 1e-9],
  // K- 0.91 x Jk(b-) 0.26 = 0.2366
  ['K- Jk(b-) share, White donors', negativeShare('white', ['K', 'Jkb']).share, 0.2366, 1e-9],
  // one unit at 50%: 1 - 0.5^5 = 0.969, 1 - 0.5^4 = 0.9375, so 5 units
  ['95% units for n = 1 at a 50% share', unitsFor95(1, 0.5) ?? 0, 5, 0],
  // 100 units at 0.40 per 100: expected 0.4, 1 - e^-0.4 = 0.3297
  ['Alloimmunization, Rh and K matched, 100 units', alloRisk(0.4, 100).any, 0.3297, 0.0001],
];
