import type { SelfTest } from './types';

/* ═══════════════════════════════════════════════════════════════════════
   Components, storage and modifications.
   Every constant is checked in transfusion-work/verified-comp.md.
   Pure functions only: no React, no randomness that is not seeded.
   ═══════════════════════════════════════════════════════════════════════ */

export function clamp(v: number, lo: number, hi: number) {
  return v < lo ? lo : v > hi ? hi : v;
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * clamp(t, 0, 1);

/* ───────────────────────── shelf life and temperature ───────────────────────── */

export type Anticoag = 'cpd' | 'cpda1' | 'as1' | 'as3' | 'as7';

export const ANTICOAG: Record<Anticoag, { label: string; days: number; note: string }> = {
  cpd: { label: 'CPD / CP2D / ACD', days: 21, note: 'Citrate, phosphate, dextrose. No adenine, so ATP runs out first and dating stops at 21 days.' },
  cpda1: { label: 'CPDA-1', days: 35, note: 'CPD plus adenine and extra dextrose: 35 days, with no separate additive bag.' },
  as1: { label: 'AS-1 (Adsol)', days: 42, note: 'Saline, adenine, glucose and mannitol, added after the plasma is removed.' },
  as3: { label: 'AS-3 (Nutricel)', days: 42, note: 'Citrate and phosphate, no mannitol. Often chosen for neonatal and exchange units in the US.' },
  as7: { label: 'AS-7 (SOLX)', days: 42, note: 'Adds phosphate and bicarbonate. In vitro work reaches 56 days; US dating stays 42.' },
};

/** 21 CFR 610.53 dating, in days from collection, with the storage temperature. */
export function shelfLife(a: Anticoag) {
  return { days: ANTICOAG[a].days, temp: '1 to 6 °C' };
}

/** Expiry after irradiation: 28 days from irradiation or the original dating, whichever is shorter. */
export function irradiationExpiry(irradiationDay: number, baseShelfDays: number) {
  const fromIrradiation = irradiationDay + 28;
  const expiryDay = Math.min(fromIrradiation, baseShelfDays);
  return {
    expiryDay,
    daysLeft: Math.max(0, expiryDay - irradiationDay),
    limitedBy: fromIrradiation <= baseShelfDays ? ('irradiation' as const) : ('dating' as const),
    lost: Math.max(0, baseShelfDays - expiryDay),
  };
}

/* ───────────────────────── storage lesion ───────────────────────── */

export interface Lesion {
  /** supernatant potassium, mmol/L */
  k: number;
  /** ATP, micromol per g haemoglobin */
  atp: number;
  /** 2,3-DPG, micromol per g haemoglobin */
  dpg: number;
  /** pH measured at 37 °C */
  ph: number;
  /** haemolysis, % of red cell mass */
  hemolysis: number;
}

/**
 * Measured anchors (verified-comp rows 51 to 55):
 * potassium starts near 1.4 mmol/L and climbs about 1 mmol/L a day to a plateau near 60;
 * irradiation roughly doubles it, and it doubles again within 24 h;
 * ATP 6.0 to 4.0 micromol/g Hb and pH 6.93 to 6.38 between day 2 and day 42 in SAGM;
 * 2,3-DPG 10.5 micromol/g Hb on day 0, 7.2 on day 7, about 2 on day 14;
 * haemolysis 0.01% on day 2 and 0.20% on day 42.
 */
export function storageLesion(day: number, irradiatedOn: number | null = null): Lesion {
  const d = clamp(day, 0, 42);
  let k = Math.min(1.4 + d, 60);
  if (irradiatedOn !== null && d >= irradiatedOn) {
    const atIrr = Math.min(1.4 + clamp(irradiatedOn, 0, 42), 60);
    k = Math.min(atIrr * 2 + 2 * (d - irradiatedOn), 60);
  }
  const atp = d <= 2 ? 6.0 : lerp(6.0, 4.0, (d - 2) / 40);
  const dpg = d <= 7 ? lerp(10.5, 7.2, d / 7) : d <= 14 ? lerp(7.2, 2.0, (d - 7) / 7) : lerp(2.0, 0.2, (d - 14) / 28);
  const ph = d <= 2 ? 6.95 : lerp(6.932, 6.384, (d - 2) / 40);
  const hemolysis = d <= 2 ? 0.01 : 0.01 + 0.19 * Math.pow((d - 2) / 40, 1.8);
  return { k, atp, dpg, ph, hemolysis };
}

/** US release limit 1% of red cell mass, UK and Europe 0.8%. */
export function hemolysisVerdict(pct: number) {
  if (pct >= 1) return { tone: 'stop' as const, text: 'Over the 1% US limit: the unit would fail release testing.' };
  if (pct >= 0.8) return { tone: 'warn' as const, text: 'Over the 0.8% limit used in the UK and Europe, inside the 1% US limit.' };
  return { tone: 'ok' as const, text: 'Inside both the 1% US and the 0.8% European limits.' };
}

/** Red cell shape with storage: reversible to about day 14, then not. */
export function cellShape(day: number) {
  if (day <= 7) return { name: 'Discocyte', note: 'Normal biconcave disc. Membrane loss has barely started.' };
  if (day <= 14) return { name: 'Echinocyte', note: 'Spicules follow ATP loss. Still reversible once the cell is warmed and fed.' };
  if (day <= 28) return { name: 'Spheroechinocyte', note: 'Membrane shed as vesicles. The cell cannot return to a disc.' };
  return { name: 'Spherocyte', note: 'Rigid sphere, cleared quickly by spleen and liver after transfusion.' };
}

/* ───────────────────────── potassium load ───────────────────────── */

export interface KLoad {
  volumeMl: number;
  supernatantMl: number;
  mmol: number;
  mmolPerKg: number;
  mmolPerKgPerHour: number;
}

/**
 * Potassium delivered by a transfusion. Only the supernatant carries free potassium,
 * so the haematocrit decides how much of the volume counts.
 */
export function potassiumLoad(weightKg: number, mlPerKg: number, hct: number, kConc: number, hours = 4): KLoad {
  const w = Math.max(0.4, weightKg);
  const volumeMl = Math.max(0, mlPerKg) * w;
  const supernatantMl = volumeMl * clamp(1 - hct, 0, 1);
  const mmol = (supernatantMl / 1000) * Math.max(0, kConc);
  const mmolPerKg = mmol / w;
  return { volumeMl, supernatantMl, mmol, mmolPerKg, mmolPerKgPerHour: mmolPerKg / Math.max(0.1, hours) };
}

/** Washing an irradiated unit cut supernatant potassium from over 20 to 0.8 mmol/L. */
export const WASHED_K = 0.8;

/** One adult unit raises haemoglobin about 1 g/dL; under 50 kg, dose by weight. */
export function rbcDose(weightKg: number, a: Anticoag) {
  const additive = a === 'as1' || a === 'as3' || a === 'as7';
  if (weightKg >= 50) return { mlPerKg: null, units: 1, rise: 1, text: 'One unit, expect about 1 g/dL (10 g/L), haematocrit about 3%.' };
  const mlPerKg = additive ? 12.5 : 10;
  return {
    mlPerKg,
    units: Math.max(1, Math.round((mlPerKg * weightKg) / 300)),
    rise: additive ? 2 : 3,
    text: additive
      ? '10 to 15 mL/kg of additive-solution red cells for a 2 g/dL (20 g/L) rise.'
      : '5 to 15 mL/kg of CPD or CPDA-1 red cells for a 3 g/dL (30 g/L) rise.',
  };
}

/* ───────────────────────── whole blood separation ───────────────────────── */

export type SepMethod = 'prp' | 'buffy' | 'apheresis';

export interface Product {
  key: string;
  name: string;
  volume: string;
  content: string;
  store: string;
  expiry: string;
  /** band in the drawn bag: 0 = plasma on top, 1 = buffy coat, 2 = red cells */
  band: 0 | 1 | 2;
}

/** What one donation becomes, by separation method and anticoagulant. */
export function separation(method: SepMethod, a: Anticoag): Product[] {
  const rbc: Product = {
    key: 'rbc',
    name: a === 'cpda1' || a === 'cpd' ? 'Red Blood Cells' : 'Red Blood Cells, additive solution',
    volume: '225 to 350 mL',
    content: 'Haematocrit 65 to 80%, haemoglobin 50 to 80 g, iron about 250 mg',
    store: '1 to 6 °C',
    expiry: `${ANTICOAG[a].days} days from collection`,
    band: 2,
  };
  const plasma: Product = {
    key: 'ffp',
    name: 'Fresh Frozen Plasma',
    volume: '200 to 250 mL',
    content: 'Every coagulation factor at about 1 IU/mL',
    store: '-18 °C or colder',
    expiry: '1 year from collection',
    band: 0,
  };
  if (method === 'apheresis') {
    return [
      { key: 'aph-plt', name: 'Apheresis Platelets', volume: '250 to 300 mL', content: 'At least 3.0 x 10^11 platelets, about 6 whole-blood units', store: '20 to 24 °C, agitated', expiry: '5 days, or up to 7 with a cleared container and the right bacterial strategy', band: 1 },
      { key: 'aph-plasma', name: 'Plasma, concurrent', volume: '400 to 600 mL', content: 'Coagulation factors at about 1 IU/mL', store: '-18 °C or colder', expiry: '1 year from collection', band: 0 },
      { ...rbc, name: 'Red Blood Cells, concurrent', volume: 'One or two units', band: 2 },
    ];
  }
  if (method === 'prp') {
    return [
      rbc,
      { key: 'wbd-plt', name: 'Platelets (whole blood derived)', volume: '40 to 70 mL', content: 'At least 5.5 x 10^10 platelets in 75% of units tested, pH at or above 6.2', store: '20 to 24 °C, agitated', expiry: '5 days; a post-storage pool expires 4 hours after pooling', band: 1 },
      plasma,
    ];
  }
  return [
    rbc,
    { key: 'bc-plt', name: 'Pooled Platelets, buffy coat', volume: '250 to 350 mL per pool', content: '4 or 5 buffy coats in platelet additive solution or one donor plasma', store: '20 to 24 °C, agitated', expiry: '5 to 7 days by local specification', band: 1 },
    plasma,
  ];
}

/* ───────────────────────── platelets: content, pools, bacteria ───────────────────────── */

export const PLT_APHERESIS_MIN = 3.0e11;
export const PLT_WBD_MIN = 5.5e10;

/** Platelets in a pool of whole-blood-derived units, against one apheresis unit. */
export function plateletPool(units: number, perUnit = PLT_WBD_MIN) {
  const total = Math.max(0, units) * perUnit;
  return { total, apheresisEquivalent: total / PLT_APHERESIS_MIN };
}

export type Strategy = 'lvds36' | 'lvds48' | 'twoCulture3' | 'twoCulture4' | 'twoRapid' | 'pathogen';

export interface StrategySpec {
  label: string;
  /** hours after collection at which the primary sample is taken, null for pathogen reduction */
  primaryH: number | null;
  primaryMl: number;
  secondary: { h: number; kind: 'culture' | 'rapid'; ml: number } | null;
  shelf: number;
  apheresisOnly: boolean;
  detail: string;
}

/** FDA bacterial risk control strategies for platelets, December 2020. */
export const STRATEGIES: Record<Strategy, StrategySpec> = {
  lvds36: { label: 'One step: culture at 36 h', primaryH: 36, primaryMl: 16, secondary: null, shelf: 5, apheresisOnly: false, detail: 'Large-volume delayed sampling at 36 h or later, at least 16 mL split between an aerobic and an anaerobic bottle. Dating 5 days.' },
  lvds48: { label: 'One step: culture at 48 h', primaryH: 48, primaryMl: 16, secondary: null, shelf: 7, apheresisOnly: true, detail: 'Large-volume delayed sampling at 48 h or later, apheresis only, in a container cleared for 7-day storage. Dating up to 7 days.' },
  twoCulture3: { label: 'Two step: culture 24 h, culture day 3', primaryH: 24, primaryMl: 16, secondary: { h: 72, kind: 'culture', ml: 8 }, shelf: 5, apheresisOnly: false, detail: 'Primary culture at 24 h or later, then a secondary culture of at least 8 mL into an aerobic bottle on day 3 or later. Dating 5 days.' },
  twoCulture4: { label: 'Two step: culture 24 h, culture day 4', primaryH: 24, primaryMl: 16, secondary: { h: 96, kind: 'culture', ml: 16 }, shelf: 7, apheresisOnly: false, detail: 'Primary culture at 24 h or later, then a secondary culture of 16 mL into both bottles on day 4 or later. Dating up to 7 days.' },
  twoRapid: { label: 'Two step: culture 24 h, rapid test day 4', primaryH: 24, primaryMl: 16, secondary: { h: 96, kind: 'rapid', ml: 0 }, shelf: 7, apheresisOnly: false, detail: 'Primary culture at 24 h or later, then a cleared rapid test used as a safety measure on day 4 or later. Dating up to 7 days.' },
  pathogen: { label: 'Pathogen reduction', primaryH: null, primaryMl: 0, secondary: null, shelf: 5, apheresisOnly: true, detail: 'Amotosalen and UVA treatment of an apheresis collection; dating by the device instructions, 5 days at 20 to 24 °C with continuous agitation.' },
};

/** Culture detects 1 to 10 CFU/mL, the rapid Pan Genera test 10^3 to 10^5 CFU/mL. */
export const LOD = { culture: 10, rapid: 1e4 };

/** Seeded growth: doubling after any lag, to a stationary phase near 10^9 CFU/mL. */
export function bacterialCfu(hours: number, inoculum: number, doublingH: number, lagH = 0) {
  if (hours < lagH) return Math.max(0, inoculum);
  const t = Math.max(0, hours - lagH);
  return Math.min(1e9, Math.max(0, inoculum) * Math.pow(2, t / Math.max(0.1, doublingH)));
}

export interface PltSafetyResult {
  detectedAtH: number | null;
  detectedBy: 'primary culture' | 'secondary culture' | 'rapid test' | 'pathogen reduction' | null;
  shelf: number;
  /** CFU/mL if the unit were transfused on the last day of its dating */
  cfuAtOutdate: number;
  verdict: 'ok' | 'warn' | 'stop';
}

/** Does the chosen strategy catch this organism before the unit is issued? */
export function pltSafety(strategy: Strategy, inoculum: number, doublingH: number, lagH = 0): PltSafetyResult {
  const s = STRATEGIES[strategy];
  const shelf = s.shelf;
  const cfuAtOutdate = bacterialCfu(shelf * 24, inoculum, doublingH, lagH);
  if (strategy === 'pathogen') return { detectedAtH: 0, detectedBy: 'pathogen reduction', shelf, cfuAtOutdate: 0, verdict: 'ok' };
  let detectedAtH: number | null = null;
  let detectedBy: PltSafetyResult['detectedBy'] = null;
  if (s.primaryH !== null && bacterialCfu(s.primaryH, inoculum, doublingH, lagH) >= LOD.culture) {
    detectedAtH = s.primaryH;
    detectedBy = 'primary culture';
  } else if (s.secondary) {
    const need = s.secondary.kind === 'rapid' ? LOD.rapid : LOD.culture;
    if (bacterialCfu(s.secondary.h, inoculum, doublingH, lagH) >= need) {
      detectedAtH = s.secondary.h;
      detectedBy = s.secondary.kind === 'rapid' ? 'rapid test' : 'secondary culture';
    }
  }
  const verdict: PltSafetyResult['verdict'] = detectedAtH !== null ? 'ok' : cfuAtOutdate >= 1e5 ? 'stop' : 'warn';
  return { detectedAtH, detectedBy, shelf, cfuAtOutdate, verdict };
}

/* ───────────────────────── platelet unit choice ───────────────────────── */

export type Abo = 'O' | 'A' | 'B' | 'AB';

export interface PltUnit {
  id: string;
  abo: Abo;
  rhd: boolean;
  /** mL of donor plasma in the bag; an additive-solution unit holds about a third */
  plasmaMl: number;
  irradiated: boolean;
  hlaMatched: boolean;
  dayOfShelf: number;
  shelf: number;
}

export interface PltPatient {
  abo: Abo;
  rhd: boolean;
  weightKg: number;
  needsIrradiation: boolean;
  hlaRefractory: boolean;
  childbearing: boolean;
}

/** Isohaemagglutinins a donor of each group carries, and the antigens each group shows. */
const ANTIBODY_TARGETS: Record<Abo, Abo[]> = { O: ['A', 'B', 'AB'], A: ['B', 'AB'], B: ['A', 'AB'], AB: [] };
const HAS_ANTIGEN: Record<Abo, ('A' | 'B')[]> = { O: [], A: ['A'], B: ['B'], AB: ['A', 'B'] };

export interface PltScore {
  unit: PltUnit;
  score: number;
  /** mL of incompatible donor plasma per kg of recipient */
  incompatiblePlasmaPerKg: number;
  reasons: { text: string; tone: 'ok' | 'warn' | 'stop' }[];
  blocked: boolean;
}

/** Rank the shelf against the patient, with a reason for every point gained or lost. */
export function rankPlatelets(p: PltPatient, units: PltUnit[]): PltScore[] {
  return units
    .map((u) => {
      const reasons: PltScore['reasons'] = [];
      let score = 100;
      let blocked = false;
      const minor = ANTIBODY_TARGETS[u.abo].includes(p.abo);
      const major = HAS_ANTIGEN[u.abo].some((ag) => ANTIBODY_TARGETS[p.abo].includes(ag as Abo) || !HAS_ANTIGEN[p.abo].includes(ag));
      const incompatiblePlasmaPerKg = minor ? u.plasmaMl / Math.max(1, p.weightKg) : 0;
      if (u.abo === p.abo) reasons.push({ text: 'ABO identical: no isohaemagglutinin in the bag and no antigen mismatch.', tone: 'ok' });
      if (minor) {
        const heavy = incompatiblePlasmaPerKg > 2;
        score -= heavy ? 40 : 15;
        reasons.push({
          text: `Minor mismatch: ${u.plasmaMl} mL of group ${u.abo} plasma carries antibody against the patient red cells, ${incompatiblePlasmaPerKg.toFixed(1)} mL/kg.${heavy ? ' At this dose per kg the plasma, not the platelet, is the hazard: ask for an additive-solution or plasma-reduced unit.' : ''}`,
          tone: heavy ? 'stop' : 'warn',
        });
      }
      if (major && u.abo !== p.abo) {
        score -= 20;
        reasons.push({ text: `Major mismatch: group ${u.abo} platelets carry an antigen the patient plasma attacks, so the increment will be lower.`, tone: 'warn' });
      }
      if (p.needsIrradiation && !u.irradiated) {
        score -= 1000;
        blocked = true;
        reasons.push({ text: 'This patient needs irradiated components and the unit is not irradiated. Irradiate it: platelets keep their original expiry.', tone: 'stop' });
      } else if (p.needsIrradiation) reasons.push({ text: 'Irradiated, and irradiation does not shorten platelet dating.', tone: 'ok' });
      if (u.rhd && !p.rhd) {
        score -= p.childbearing ? 25 : 8;
        reasons.push({
          text: p.childbearing
            ? 'RhD positive platelets for an RhD negative patient who could become pregnant: pooled anti-D rate 3.3%, and 1.9% counting only patients followed at least 4 weeks. Give the unit if nothing else is on the shelf, then give anti-D immune globulin.'
            : 'RhD positive platelets for an RhD negative patient: residual red cells can immunise, but outside childbearing potential this rarely changes care.',
          tone: p.childbearing ? 'warn' : 'ok',
        });
      } else if (!u.rhd && !p.rhd) reasons.push({ text: 'RhD negative unit for an RhD negative patient: nothing to prevent.', tone: 'ok' });
      if (p.hlaRefractory) {
        if (u.hlaMatched) reasons.push({ text: 'HLA selected, which is what an immune refractory patient needs.', tone: 'ok' });
        else {
          score -= 30;
          reasons.push({ text: 'Not HLA selected: in an immune refractory patient the increment stays flat whatever the ABO group.', tone: 'warn' });
        }
      }
      const left = u.shelf - u.dayOfShelf;
      if (left <= 0) {
        score -= 1000;
        blocked = true;
        reasons.push({ text: 'Expired.', tone: 'stop' });
      } else if (left === 1) {
        score -= 5;
        reasons.push({ text: 'Last day of dating: use it first.', tone: 'warn' });
      } else reasons.push({ text: `${left} days of dating left.`, tone: 'ok' });
      return { unit: u, score, incompatiblePlasmaPerKg, reasons, blocked };
    })
    .sort((a, b) => b.score - a.score || a.unit.id.localeCompare(b.unit.id));
}

/* ───────────────────────── plasma and factor shelf ───────────────────────── */

export type PlasmaProduct = 'ffp' | 'pf24' | 'pf24rt24' | 'thawed' | 'liquid' | 'octaplas' | 'cryo' | 'prcryo' | 'cryopoor';

export interface PlasmaSpec {
  label: string;
  frozen: string;
  afterThaw: string;
  /** hours the component may be used after thawing, for the countdown */
  windowH: number;
  dose: string;
  uses: string[];
  src: string[];
}

export const PLASMA: Record<PlasmaProduct, PlasmaSpec> = {
  ffp: { label: 'Fresh Frozen Plasma', frozen: '-18 °C or colder, 1 year', afterThaw: '24 hours at 1 to 6 °C, then it is relabelled Thawed Plasma', windowH: 24, dose: '10 to 15 mL/kg raises factor levels 15 to 20%', uses: ['Multiple factor deficiency with bleeding', 'Plasma exchange in TTP', 'Urgent vitamin K antagonist reversal when no PCC is available'], src: ['co-cfr61053', 'co-circular'] },
  pf24: { label: 'PF24, frozen within 24 h', frozen: '-18 °C or colder, 1 year', afterThaw: '24 hours at 1 to 6 °C, then Thawed Plasma', windowH: 24, dose: 'As FFP', uses: ['Interchangeable with FFP for almost every indication', 'Factor VIII starts a little lower'], src: ['co-cfr61053', 'co-circular'] },
  pf24rt24: { label: 'PF24RT24, held 24 h at room temperature', frozen: '-18 °C or colder, 1 year', afterThaw: '24 hours at 1 to 6 °C', windowH: 24, dose: 'As FFP', uses: ['Same uses as FFP', 'Labile factors lower again: not the plasma to pick for factor V or factor VIII replacement'], src: ['co-cfr61053'] },
  thawed: { label: 'Thawed Plasma', frozen: 'Made from FFP or PF24 once the first 24 h after thawing have passed', afterThaw: '1 to 6 °C for up to 4 more days, 5 days in all', windowH: 120, dose: 'As FFP', uses: ['The workhorse of a trauma service: already liquid, group A or AB on the shelf', 'By day 5 it is not the product for factor V or factor VIII replacement'], src: ['co-circular', 'co-thawed'] },
  liquid: { label: 'Liquid Plasma, never frozen', frozen: 'Never frozen: held at 1 to 6 °C', afterThaw: '5 days past the whole blood expiry date', windowH: 24 * 26, dose: 'As FFP', uses: ['Massive haemorrhage protocols', 'Labile factor levels fall across the long shelf life'], src: ['co-cfr61053'] },
  octaplas: { label: 'Octaplas, solvent/detergent plasma', frozen: '-18 °C or colder, 3 years', afterThaw: '24 hours at 1 to 6 °C, or 8 hours at 20 to 25 °C', windowH: 24, dose: '10 to 15 mL/kg; 40 to 60 mL/kg for one plasma volume exchange', uses: ['Acquired deficiency of several coagulation factors', 'Plasma exchange in TTP', 'Pooled from 370 to 1520 donations of one ABO group, which dilutes antibody titres and removes the single-donor TRALI risk'], src: ['co-octaplas'] },
  cryo: { label: 'Cryoprecipitated AHF', frozen: '-18 °C or colder, 1 year from collection of the source blood', afterThaw: '6 hours, or 4 hours if the bag was entered without a sterile connecting device', windowH: 6, dose: 'Pools of 5 or 10 units; use the fibrinogen calculator', uses: ['Fibrinogen replacement in bleeding', 'Factor XIII deficiency when no concentrate is at hand', 'Uraemic bleeding'], src: ['co-cfr61053', 'co-circular'] },
  prcryo: { label: 'Pathogen Reduced Cryoprecipitated Fibrinogen Complex', frozen: '-18 °C or colder, 12 months', afterThaw: '5 days at 20 to 24 °C', windowH: 120, dose: '740 mg (SD 166) per single component, 1556 mg per pool of 2, 2845 mg per pool of 4', uses: ['Bleeding from fibrinogen deficiency', 'The five-day room-temperature window is why a trauma service can keep it thawed'], src: ['co-prcryo'] },
  cryopoor: { label: 'Plasma Cryoprecipitate Reduced', frozen: '-18 °C or colder, 1 year', afterThaw: '24 hours at 1 to 6 °C', windowH: 24, dose: 'By volume, as FFP', uses: ['Plasma exchange where the high-molecular-weight von Willebrand multimers are not wanted', 'Not a general factor replacement: fibrinogen, factor VIII and von Willebrand factor have been taken out'], src: ['co-cfr61053', 'co-circular'] },
};

/**
 * Factor activity as a percentage of the fresh value, by hours after thawing.
 * Anchors (verified row 37): held at 2 to 6 °C, factor V falls from 98.7 to 78.7% and
 * factor VIII from 97.7 to 55.5% by day 5, while factor IX, von Willebrand factor and
 * fibrinogen do not fall significantly.
 */
export function factorAfterThaw(hours: number, product: PlasmaProduct): Record<string, number> {
  const f = clamp(hours, 0, 120) / 120;
  const base: Record<string, number> = {
    'Factor V': lerp(98.7, 78.7, f),
    'Factor VIII': lerp(97.7, 55.5, f),
    'Factor IX': 100,
    'von Willebrand factor': 100,
    Fibrinogen: 100,
    ADAMTS13: 100,
    'Protein C': 100,
    'Protein S': 100,
  };
  if (product === 'octaplas') {
    base['Factor VIII'] = Math.min(base['Factor VIII'], 80);
    base['Protein S'] = 70;
    base.ADAMTS13 = 80;
  }
  if (product === 'cryopoor') {
    base.Fibrinogen = 25;
    base['Factor VIII'] = 20;
    base['von Willebrand factor'] = 15;
  }
  if (product === 'pf24rt24') base['Factor V'] = Math.min(base['Factor V'], 85);
  if (product === 'liquid') {
    base['Factor V'] = 70;
    base['Factor VIII'] = 50;
  }
  return base;
}

/* ───────────────────────── fibrinogen arithmetic ───────────────────────── */

export interface FibResult {
  plasmaVolumeMl: number;
  deficitMgPerDl: number;
  mgNeeded: number;
  cryoUnits: number;
  concentrateMgPerKg: number;
  concentrateMg: number;
}

/**
 * Cryoprecipitate by the plasma-volume method, which assumes every milligram given stays in the plasma.
 * Concentrate by the labelled formula: dose (mg/kg) = (target - measured) / 1.7, where 1.7 mg/dL per mg/kg
 * is the median incremental in vivo recovery measured for fibrinogen concentrate.
 */
export function fibrinogenNeed(weightKg: number, bvPerKg: number, hct: number, current: number, target: number, mgPerUnit = 250): FibResult {
  const w = Math.max(0.4, weightKg);
  const plasmaVolumeMl = w * bvPerKg * clamp(1 - hct, 0.05, 1);
  const deficitMgPerDl = Math.max(0, target - current);
  const mgNeeded = (deficitMgPerDl * plasmaVolumeMl) / 100;
  const concentrateMgPerKg = deficitMgPerDl / 1.7;
  return {
    plasmaVolumeMl,
    deficitMgPerDl,
    mgNeeded,
    cryoUnits: Math.ceil(mgNeeded / Math.max(1, mgPerUnit)),
    concentrateMgPerKg,
    concentrateMg: concentrateMgPerKg * w,
  };
}

/** Blood volume per kg by age, used by the fibrinogen and potassium tools. */
export const BLOOD_VOLUME: { v: number; l: string }[] = [
  { v: 100, l: 'Preterm newborn, 100 mL/kg' },
  { v: 85, l: 'Term newborn, 85 mL/kg' },
  { v: 75, l: 'Infant and child, 75 mL/kg' },
  { v: 70, l: 'Adult, 70 mL/kg' },
];

/** Four-factor PCC dosing by pretreatment INR. */
export function pccDose(inr: number, weightKg: number) {
  const band = inr < 2 ? null : inr < 4 ? { u: 25, max: 2500, label: 'INR 2 to under 4' } : inr <= 6 ? { u: 35, max: 3500, label: 'INR 4 to 6' } : { u: 50, max: 5000, label: 'INR over 6' };
  if (!band) return { units: 0, capped: false, band: 'Below the labelled range: the label gives no dose for an INR under 2.' };
  const w = Math.min(100, Math.max(0.4, weightKg));
  const units = Math.min(band.max, band.u * w);
  return { units, capped: band.u * w > band.max || weightKg > 100, band: `${band.label}: ${band.u} units factor IX/kg, not above ${band.max}` };
}

/* ───────────────────────── leukoreduction ───────────────────────── */

/** log10 fall from the count before filtration to the count after. */
export function logReduction(before: number, after: number) {
  if (before <= 0 || after <= 0) return 0;
  return Math.log10(before / after);
}

/** US: below 5.0 x 10^6 per unit, with at least 85% of the component kept. UK: below 1 x 10^6 in 90% of units. */
export const LEUKO_LIMIT = { us: 5e6, uk: 1e6 };

export function leukoVerdict(after: number) {
  const us = after < LEUKO_LIMIT.us;
  const uk = after < LEUKO_LIMIT.uk;
  return {
    us,
    uk,
    text: uk ? 'Meets the UK specification, and so the US one.' : us ? 'Meets the US limit of 5.0 x 10^6, above the UK target of 1 x 10^6.' : 'Fails the US limit: this cannot be labelled Leukocytes Reduced.',
  };
}

/** What leukoreduction prevents, and what it does not. */
export const LEUKO_EFFECT: { item: string; falls: boolean; why: string }[] = [
  { item: 'Febrile non-haemolytic reactions', falls: true, why: 'Most are driven by donor leukocytes and the cytokines they shed in the bag, so prestorage filtration removes the cause.' },
  { item: 'HLA alloimmunisation', falls: true, why: 'TRAP randomised 603 patients: filtration and UV-B both cut alloimmunisation, although overall refractoriness stayed at 27% because most refractoriness is not immune.' },
  { item: 'Transfusion-transmitted CMV', falls: true, why: 'CMV travels in leukocytes. Bowden randomised 502 marrow recipients: filtered components matched seronegative ones.' },
  { item: 'Transfusion-associated graft-versus-host disease', falls: false, why: 'A filter leaves enough viable T cells to engraft. Only irradiation, or pathogen reduction of platelets, prevents TA-GVHD.' },
  { item: 'Allergic and anaphylactic reactions', falls: false, why: 'These come from plasma proteins, so washing, not filtration, is the answer.' },
  { item: 'Bacterial sepsis from a contaminated unit', falls: false, why: 'Filters are not sterilising. Bacterial safety comes from skin preparation, diversion, culture or pathogen reduction.' },
  { item: 'TRALI', falls: false, why: 'Donor antibodies sit in the plasma; the mitigation is male-predominant plasma, not a filter.' },
  { item: 'Iron and volume load', falls: false, why: 'A leukoreduced unit still carries about 250 mg of iron in 225 to 350 mL.' },
];

/* ───────────────────────── irradiation dose map ───────────────────────── */

/**
 * Dose across the container. Irradiators are not uniform: the US rule is 2500 cGy to the central
 * portion with at least 1500 cGy anywhere else; the UK and Australian rule is at least 25 Gy
 * everywhere and never more than 50 Gy.
 */
export function doseMap(centreGy: number, uniformity: number) {
  const c = clamp(centreGy, 0, 60);
  const u = clamp(uniformity, 0.3, 1);
  return {
    min: c * u,
    max: c,
    usOk: c >= 25 && c * u >= 15,
    intlOk: c * u >= 25 && c <= 50,
    at: (r: number) => c * (1 - (1 - u) * clamp(r, 0, 1)),
  };
}

/* ───────────────────────── required attributes ───────────────────────── */

export interface AttrPatient {
  age: 'fetus' | 'neonate' | 'child' | 'adult';
  diagnosis: 'none' | 'hodgkin' | 'leukemia' | 'scid' | 'aplastic' | 'sickle' | 'hsct';
  purine: boolean;
  alemtuzumabHaem: boolean;
  alemtuzumabMs: boolean;
  carT: boolean;
  relativeDonor: boolean;
  hlaSelected: boolean;
  granulocytes: boolean;
  intrauterine: boolean;
  exchange: boolean;
  cmvNegativePregnant: boolean;
  allergicSevere: boolean;
  antiIgA: boolean;
  largeVolumeFast: boolean;
}

export type AttrLevel = 'required' | 'optional' | 'useless';
export interface Attr {
  name: string;
  level: AttrLevel;
  why: string;
  duration?: string;
  src: string[];
}

/** Which component attributes this patient needs, with the reason and the duration. */
export function attributesFor(p: AttrPatient): Attr[] {
  const out: Attr[] = [];
  const irrReasons: string[] = [];
  let irrDuration = '';
  if (p.intrauterine) {
    irrReasons.push('intrauterine transfusion');
    irrDuration = 'Until 6 months after a 40-week gestational age.';
  }
  if (p.exchange) irrReasons.push('exchange transfusion');
  if (p.diagnosis === 'hodgkin') {
    irrReasons.push('Hodgkin lymphoma');
    irrDuration = 'Lifelong, at any stage of the disease.';
  }
  if (p.diagnosis === 'scid') {
    irrReasons.push('severe combined immunodeficiency');
    irrDuration = 'Lifelong, from the moment the diagnosis is suspected.';
  }
  if (p.purine) {
    irrReasons.push('a purine analogue: fludarabine, cladribine or bendamustine');
    irrDuration = 'Lifelong.';
  }
  if (p.alemtuzumabHaem) {
    irrReasons.push('alemtuzumab for a haematological indication');
    irrDuration = 'Lifelong.';
  }
  if (p.carT) {
    irrReasons.push('CAR-T therapy');
    irrDuration = 'From 2 weeks before the harvest until 3 months after the infusion.';
  }
  if (p.diagnosis === 'hsct') {
    irrReasons.push('allogeneic stem cell transplant');
    irrDuration = 'From 3 months before conditioning to 6 months after the transplant, and longer while immunosuppressed or with chronic GVHD.';
  }
  if (p.relativeDonor) irrReasons.push('a donation from a blood relative');
  if (p.hlaSelected) irrReasons.push('HLA selected platelets');
  if (p.granulocytes) irrReasons.push('granulocytes');
  if (irrReasons.length) {
    out.push({
      name: 'Irradiated, or pathogen reduced platelets',
      level: 'required',
      why: `Prevents transfusion-associated graft-versus-host disease: ${irrReasons.join('; ')}. The US dose is 2500 cGy to the central portion with at least 1500 cGy anywhere else; the UK and Australian rule is at least 25 Gy everywhere and no more than 50 Gy.`,
      duration: irrDuration || 'For as long as the indication lasts.',
      src: ['co-fdairr', 'co-scot', 'co-lifeblood'],
    });
  } else if (p.alemtuzumabMs) {
    out.push({ name: 'Irradiated', level: 'useless', why: 'Irradiated components are not indicated after alemtuzumab given for multiple sclerosis, vasculitis or solid organ transplantation. Only the haematological indication counts.', src: ['co-scot'] });
  } else if (p.diagnosis === 'leukemia' || p.diagnosis === 'aplastic') {
    out.push({ name: 'Irradiated', level: 'optional', why: 'Acute leukaemia without a transplant, a purine analogue or HLA selected platelets is not on the UK list. Many US centres irradiate for aplastic anaemia on antithymocyte globulin: follow the local policy.', src: ['co-scot'] });
  } else {
    out.push({ name: 'Irradiated', level: 'useless', why: 'Nothing here puts this patient at risk of TA-GVHD, and irradiation costs red cell dating and doubles supernatant potassium.', src: ['co-scot', 'co-k'] });
  }

  const cmvNeeded = p.intrauterine || p.cmvNegativePregnant;
  out.push({
    name: 'CMV seronegative',
    level: cmvNeeded ? 'required' : p.diagnosis === 'hsct' || p.age === 'neonate' ? 'optional' : 'useless',
    why: cmvNeeded
      ? 'Intrauterine transfusion, and pregnancy with a CMV-negative or unknown status, are where seronegative units are still asked for.'
      : 'Universal leucodepletion is accepted as making components CMV safe: Bowden randomised 502 marrow recipients to filtered or seronegative components and found no difference. In life-threatening haemorrhage, leucodepleted seropositive units are given.',
    src: ['co-bowden', 'co-scot'],
  });

  out.push({
    name: 'Leukocytes reduced',
    level: 'required',
    why: 'Universal in the US and the UK: below 5.0 x 10^6 leukocytes per unit with at least 85% of the component kept (US), below 1 x 10^6 in 90% of units (UK). It prevents febrile reactions, HLA alloimmunisation and CMV transmission, and nothing else.',
    src: ['co-circular', 'co-jpac'],
  });

  out.push({
    name: 'Washed',
    level: p.antiIgA || p.allergicSevere ? 'required' : p.largeVolumeFast ? 'optional' : 'useless',
    why: p.antiIgA
      ? 'Documented anti-IgA with past transfusion anaphylaxis: wash the cellular components, and use IgA-deficient plasma.'
      : p.allergicSevere
        ? 'Recurrent or severe allergic reactions from plasma proteins are the main indication for washing.'
        : p.largeVolumeFast
          ? 'Washing cut supernatant potassium from over 20 to 0.8 mmol/L in irradiated units: an option for a rapid large-volume central transfusion in a small child, at the cost of about 20% of the red cells and a 24-hour expiry.'
          : 'Washing costs about 20% of the red cells and 33% of the platelets, and the component expires in 24 hours. It is not a way to reduce leukocytes, not a treatment for volume overload, and not indicated for paroxysmal nocturnal haemoglobinuria.',
    duration: p.antiIgA || p.allergicSevere || p.largeVolumeFast ? 'Expires 24 hours after washing at 1 to 6 °C, or 4 hours at 20 to 24 °C.' : undefined,
    src: ['co-wash', 'co-circularfp'],
  });

  out.push({
    name: 'Fresh unit, under 5 to 7 days',
    level: p.exchange || p.intrauterine ? 'required' : p.largeVolumeFast ? 'optional' : 'useless',
    why:
      p.exchange || p.intrauterine
        ? 'Red cells for intrauterine or exchange transfusion should be as fresh as possible, under 5 days old at irradiation, and used within 24 hours of being irradiated.'
        : p.largeVolumeFast
          ? 'Supernatant potassium climbs about 1 mmol/L a day and doubles after irradiation, so a fresh unit is reasonable for a rapid large-volume transfusion.'
          : 'Six randomised trials, from ABLE and INFORM in adults to ARIPI and ABC-PICU in children, found no benefit from fresh red cells for a routine transfusion. Asking for fresh units wastes the shelf.',
    src: ['co-lifeblood', 'co-able', 'co-aripi', 'co-k'],
  });

  out.push({
    name: 'Haemoglobin S negative',
    level: p.diagnosis === 'sickle' && (p.exchange || p.age === 'neonate') ? 'required' : p.diagnosis === 'sickle' ? 'optional' : 'useless',
    why:
      p.diagnosis === 'sickle'
        ? 'Sickle trait units sickle in a hypoxic or hypertonic environment and confuse haemoglobin S monitoring during an exchange, so screened units are asked for in sickle cell disease, above all for exchange and in neonates.'
        : 'Sickle trait donors give normal components for everyone else.',
    src: ['co-circular'],
  });

  out.push({
    name: 'Volume reduced',
    level: p.granulocytes && p.age === 'neonate' ? 'optional' : 'useless',
    why:
      p.granulocytes && p.age === 'neonate'
        ? 'Occasionally a neonate cannot take the volume of a granulocyte or platelet dose. It costs platelets and gives the component a 24-hour expiry.'
        : 'Volume reduction is not a treatment for heart failure and not routine for neonates: split the unit into aliquots and slow the rate instead.',
    src: ['co-circularfp', 'co-wash'],
  });

  return out;
}

/* ───────────────────────── age-of-blood trials ───────────────────────── */

export interface Trial {
  id: string;
  name: string;
  year: number;
  population: string;
  comparison: string;
  outcome: string;
  /** 'diff' = absolute risk difference in percentage points, 'ratio' = odds or risk ratio */
  kind: 'diff' | 'ratio' | 'other';
  point: number;
  lo: number;
  hi: number;
  result: string;
  src: string;
}

export const TRIALS: Trial[] = [
  { id: 'able', name: 'ABLE', year: 2015, population: '2430 critically ill adults, 64 centres in Canada and Europe', comparison: 'Fresh red cells, mean 6.1 days, against standard issue, mean 22.0 days', outcome: '90-day mortality', kind: 'diff', point: 1.7, lo: -2.1, hi: 5.5, result: '37.0% against 35.3%: absolute risk difference 1.7 percentage points (95% CI -2.1 to 5.5); hazard ratio 1.1 (0.9 to 1.2), P=0.38.', src: 'co-able' },
  { id: 'inform', name: 'INFORM', year: 2016, population: '20,858 hospitalised patients with group A or O blood, 6 hospitals in 4 countries', comparison: 'Shortest available storage, mean 13.0 days, against longest, mean 23.6 days', outcome: 'In-hospital mortality', kind: 'ratio', point: 1.05, lo: 0.95, hi: 1.16, result: '9.1% against 8.7%: odds ratio 1.05 (95% CI 0.95 to 1.16), P=0.34. The largest trial, and a general hospital population rather than a high-risk one.', src: 'co-inform' },
  { id: 'recess', name: 'RECESS', year: 2015, population: '1098 transfused cardiac surgery patients', comparison: 'Median 7 days against median 28 days', outcome: 'Change in the Multiple Organ Dysfunction Score', kind: 'other', point: -0.2, lo: -0.6, hi: 0.3, result: '+8.5 against +8.7 points (95% CI for the difference -0.6 to 0.3), P=0.44; 7-day mortality 2.8% against 2.0%, 28-day 4.4% against 5.3%.', src: 'co-recess' },
  { id: 'transfuse', name: 'TRANSFUSE', year: 2017, population: '4994 critically ill adults randomised, 4919 analysed', comparison: 'Mean 11.8 days against mean 22.4 days', outcome: '90-day mortality', kind: 'diff', point: 0.7, lo: -1.7, hi: 3.1, result: '24.8% against 24.1%: risk difference 0.7 percentage points (95% CI -1.7 to 3.1), P=0.57.', src: 'co-transfuse' },
  { id: 'aripi', name: 'ARIPI', year: 2012, population: '377 premature infants under 1250 g, 6 Canadian neonatal units', comparison: 'Red cells stored 7 days or less, mean 5.1, against standard issue, mean 14.6', outcome: 'Composite of necrotising enterocolitis, retinopathy of prematurity, bronchopulmonary dysplasia, intraventricular haemorrhage and death', kind: 'ratio', point: 1.0, lo: 0.82, hi: 1.21, result: '52.7% against 52.9%: relative risk 1.00 (95% CI 0.82 to 1.21).', src: 'co-aripi' },
  { id: 'abcpicu', name: 'ABC-PICU', year: 2019, population: '1538 critically ill children', comparison: 'Median 5 days (IQR 4 to 6) against median 18 days (IQR 12 to 25)', outcome: 'New or progressive multiple organ dysfunction', kind: 'diff', point: 2.0, lo: -2.0, hi: 6.1, result: '20.2% against 18.2%: absolute risk difference 2.0% (95% CI -2.0 to 6.1), P=.33.', src: 'co-abcpicu' },
];

/* ───────────────────────── self-tests ───────────────────────── */

export const TESTS: SelfTest[] = [
  // Fibrinogen: 70 kg at 70 mL/kg and Hct 0.40 gives 2940 mL of plasma; a 100 mg/dL rise needs 2940 mg
  ['comp fibrinogen plasma volume, 70 kg at Hct 0.40', fibrinogenNeed(70, 70, 0.4, 100, 200).plasmaVolumeMl, 2940, 1e-6],
  ['comp fibrinogen mg needed for a 100 mg/dL rise', fibrinogenNeed(70, 70, 0.4, 100, 200).mgNeeded, 2940, 1e-6],
  ['comp cryoprecipitate units at 250 mg each', fibrinogenNeed(70, 70, 0.4, 100, 200).cryoUnits, 12, 1e-9],
  ['comp fibrinogen concentrate mg/kg from the label formula', fibrinogenNeed(70, 70, 0.4, 100, 200).concentrateMgPerKg, 100 / 1.7, 1e-9],
  // Potassium: a 3 kg neonate at 15 mL/kg takes 45 mL of a Hct 0.60 unit, so 18 mL of supernatant
  ['comp potassium load in mmol, 3 kg at 15 mL/kg', potassiumLoad(3, 15, 0.6, 50).mmol, 0.9, 1e-9],
  ['comp potassium load in mmol/kg', potassiumLoad(3, 15, 0.6, 50).mmolPerKg, 0.3, 1e-9],
  // Storage lesion
  ['comp supernatant potassium on day 0', storageLesion(0).k, 1.4, 1e-9],
  ['comp supernatant potassium on day 42', storageLesion(42).k, 43.4, 1e-9],
  ['comp potassium on the day a unit is irradiated, day 14', storageLesion(14, 14).k, 30.8, 1e-9],
  ['comp the potassium plateau is 60 mmol/L', storageLesion(42, 2).k, 60, 1e-9],
  ['comp factor VIII at day 5 of thawed plasma', factorAfterThaw(120, 'thawed')['Factor VIII'], 55.5, 1e-9],
  ['comp factor IX does not fall by day 5', factorAfterThaw(120, 'thawed')['Factor IX'], 100, 1e-9],
  // Irradiation and dating
  ['comp expiry after irradiating an AS-1 unit on day 1', irradiationExpiry(1, 42).expiryDay, 29, 1e-9],
  ['comp expiry after irradiating an AS-1 unit on day 20', irradiationExpiry(20, 42).expiryDay, 42, 1e-9],
  ['comp dating lost by irradiating on day 1', irradiationExpiry(1, 42).lost, 13, 1e-9],
  // Leukoreduction
  ['comp log reduction from 3e9 to 5e6', logReduction(3e9, 5e6), Math.log10(600), 1e-9],
  ['comp log reduction needed from 3e9 for the UK limit', logReduction(3e9, 1e6), Math.log10(3000), 1e-9],
  // Platelets
  ['comp platelets in a pool of 5 whole-blood units', plateletPool(5).total, 2.75e11, 1],
  ['comp a pool of 5 as a share of one apheresis unit', plateletPool(5).apheresisEquivalent, 2.75 / 3.0, 1e-9],
  ['comp a pool of 6 reaches the apheresis minimum', plateletPool(6).total >= PLT_APHERESIS_MIN ? 1 : 0, 1, 1e-9],
  ['comp bacterial CFU/mL at 20 h from 10 CFU/mL doubling every 2 h', bacterialCfu(20, 10, 2), 10240, 1e-6],
  ['comp a 36 h culture catches a 1 CFU/mL seed doubling every 3 h', pltSafety('lvds36', 1, 3).detectedAtH ?? 0, 36, 1e-9],
  // PCC
  ['comp PCC units for INR 3 at 80 kg', pccDose(3, 80).units, 2000, 1e-9],
  ['comp PCC dose capped at 100 kg and 5000 units', pccDose(7, 110).units, 5000, 1e-9],
  // Irradiator dose map
  ['comp minimum dose at the edge, 25 Gy centre and 0.6 uniformity', doseMap(25, 0.6).min, 15, 1e-9],
  ['comp the US irradiation rule is met at 25 Gy and 0.6 uniformity', doseMap(25, 0.6).usOk ? 1 : 0, 1, 1e-9],
  ['comp the UK and Australian rule is not met at 25 Gy and 0.6 uniformity', doseMap(25, 0.6).intlOk ? 1 : 0, 0, 1e-9],
];
