/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import { Order, Tree } from './Kit';
import {
  BAND_LABEL, DEFAULT_RX, FDA_FATAL, HB_HP_HALF_LIFE_H, LAB_FALLS, LAB_HUE, LAB_KEYS, LAB_LABEL, NHSN_BY_PRODUCT, NHSN_OVERALL, NHSN_RATES,
  PEDS_RATES, PRODUCT_LABEL,
  cToF, cultureVerdict, epiUK, epiUS, feverCall, feverSplit, hemolysisMath, hemolysisRisk, hypoCall, labAt, labPanel, lowSbpForAge, lysedFraction, nextUnitPlan, oneIn, rankReactions,
  type Airway, type Breath, type CultureState, type History, type LabKey, type Product, type RxInput, type Skin, type Tri, type Urine,
} from '@/lib/clinical/rxa';

/* ───────────────────────── shared drawing pieces ───────────────────────── */

/** One of a row of preset buttons. */
function Presets<T>({ items, onPick, label = 'Try' }: { items: { l: string; v: T }[]; onPick: (v: T) => void; label?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">{label}:</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}
    </div>
  );
}

function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-2 border-b py-1.5 text-sm last:border-0">
      <span className="text-muted-foreground">{k}</span><span className="min-w-0">{children}</span>
    </div>
  );
}

const TRI: { v: Tri; l: string }[] = [{ v: 'nd', l: 'not back' }, { v: 'no', l: 'negative' }, { v: 'yes', l: 'positive' }];
const PRODUCTS: { v: Product; l: string }[] = [{ v: 'rbc', l: 'Red cells' }, { v: 'plt', l: 'Platelets' }, { v: 'plasma', l: 'Plasma' }, { v: 'cryo', l: 'Cryo' }];

/** A spun plasma sample. Colour follows the free hemoglobin it holds. */
function PlasmaTube({ mgDl, label, x = 0, y = 0 }: { mgDl: number; label: string; x?: number; y?: number }) {
  const v = Math.max(0, Math.min(400, mgDl));
  const sat = v <= 0 ? 0 : Math.min(1, 0.15 + v / 160);
  const fill = v <= 2 ? 'hsl(48 75% 72%)' : `hsl(${v > 120 ? 352 : 10} ${Math.round(55 + sat * 35)}% ${Math.round(66 - sat * 26)}%)`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <title>{`${label}: plasma free hemoglobin ${v} mg/dL`}</title>
      <path d="M3,0 V46 A13,13 0 0 0 29,46 V0" fill="hsl(var(--card))" stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.2} />
      <path d="M4,8 V46 A12,12 0 0 0 28,46 V8 Z" fill={fill} />
      <path d="M4,44 V46 A12,12 0 0 0 28,46 V44 Z" fill="hsl(0 68% 34%)" />
      <text x={16} y={74} fontSize={9} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{label}</text>
    </g>
  );
}

/** An antiglobulin tube with the clump size its grade implies. */
function AgTube({ g, label, mixed = false, x = 0, y = 0 }: { g: number; label: string; mixed?: boolean; x?: number; y?: number }) {
  const n = g <= 0 ? 0 : g < 1 ? 15 : g < 2 ? 10 : g < 3 ? 5 : 1;
  const r = g <= 0 ? 0 : g < 1 ? 1.2 : g < 2 ? 2.2 : g < 3 ? 3.6 : 8;
  const grade = g <= 0 ? 'negative' : g < 1 ? 'w+' : `${Math.round(g)}+${mixed ? ' mixed field' : ''}`;
  const rnd = (s: number) => { const x2 = Math.sin((s + 1) * 12.9898) * 43758.5453; return x2 - Math.floor(x2); };
  return (
    <g transform={`translate(${x} ${y})`}>
      <title>{`${label}: ${grade}`}</title>
      <path d="M3,0 V46 A13,13 0 0 0 29,46 V0" fill="hsl(var(--card))" stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.2} />
      <path d="M4,16 V46 A12,12 0 0 0 28,46 V16 Z" fill={`hsl(0 70% 50% / ${g <= 0 ? 0.45 : g < 2 ? 0.3 : 0.12})`} />
      {Array.from({ length: n }, (_, k) => (
        <circle key={k} cx={n === 1 ? 16 : 8 + rnd(k * 3 + n) * 16} cy={n === 1 ? 46 : 26 + rnd(k * 7 + n) * 22} r={r} fill="hsl(0 72% 42%)" />
      ))}
      <text x={16} y={62} fontSize={10} fontWeight={700} textAnchor="middle" fill="currentColor">{grade}</text>
      <text x={16} y={73} fontSize={8} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{label}</text>
    </g>
  );
}

/* ───────────────────────── 1. reaction-engine ───────────────────────── */

const RX_PRESETS: { l: string; v: RxInput }[] = [
  { l: 'ABO error', v: { ...DEFAULT_RX, ageYears: 24, weightKg: 75, minutes: 10, tempC: 38.4, sbpBase: 126, sbp: 84, pain: true, urine: 'red', clerical: 'mismatch', dat: 'yes', plasmaPink: 'yes' } },
  { l: 'Rigors, red cells', v: { ...DEFAULT_RX, minutes: 25, tempPreC: 36.9, tempC: 39.3, rigors: true, sbpBase: 132, sbp: 104, pain: false, urine: 'clear' } },
  { l: 'Platelets, 2.8 °C rise', v: { ...DEFAULT_RX, product: 'plt', ageYears: 34, weightKg: 70, minutes: 30, tempPreC: 37, tempC: 39.8, rigors: true, gi: true, sbpBase: 122, sbp: 82, pain: false, urine: 'clear' } },
  { l: 'Hives only', v: { ...DEFAULT_RX, product: 'plt', minutes: 25, tempPreC: 36.8, tempC: 36.9, rigors: false, sbpBase: 124, sbp: 120, skin: 'local', pain: false, urine: 'clear' } },
  { l: 'Anaphylaxis', v: { ...DEFAULT_RX, product: 'plasma', ageYears: 24, weightKg: 60, minutes: 8, tempPreC: 36.7, tempC: 36.8, rigors: false, sbpBase: 118, sbp: 80, skin: 'general', airway: 'wheeze', pain: false, urine: 'clear' } },
  { l: 'Hypotension alone', v: { ...DEFAULT_RX, ageYears: 76, weightKg: 82, minutes: 8, tempPreC: 36.6, tempC: 36.7, rigors: false, sbpBase: 142, sbp: 76, pain: false, urine: 'clear', aceInhibitor: true } },
  { l: 'Child, platelets', v: { ...DEFAULT_RX, ageYears: 7, weightKg: 24, product: 'plt', minutes: 20, tempPreC: 37, tempC: 37.4, rigors: false, sbpBase: 104, sbp: 78, skin: 'general', gi: true, pain: false, urine: 'clear' } },
  { l: 'Infant, 6 kg', v: { ...DEFAULT_RX, ageYears: 0.4, weightKg: 6, minutes: 90, tempPreC: 36.9, tempC: 36.9, rigors: false, sbpBase: 80, sbp: 76, pain: false, urine: 'dark', plasmaPink: 'yes', dat: 'no' } },
  { l: 'Breathless', v: { ...DEFAULT_RX, ageYears: 81, weightKg: 64, minutes: 120, tempPreC: 36.8, tempC: 37.1, rigors: false, sbpBase: 138, sbp: 162, breath: 'dyspnea', overload: true, pain: false, urine: 'clear' } },
  { l: 'Anesthetized', v: { ...DEFAULT_RX, ageYears: 46, weightKg: 68, minutes: 15, tempPreC: 36.2, tempC: 36.6, rigors: false, sbpBase: 118, sbp: 72, pain: false, urine: 'red', plasmaPink: 'yes' } },
  { l: 'Fever already there', v: { ...DEFAULT_RX, ageYears: 68, weightKg: 70, minutes: 30, tempPreC: 38.3, tempC: 38.6, rigors: false, sbpBase: 128, sbp: 124, pain: false, urine: 'clear' } },
];

/** A bar with its threshold marked, so a number can be read against the rule it has to clear. */
function RuleBar({ label, value, max, mark, markLabel, hue, unit }: { label: string; value: number; max: number; mark: number; markLabel: string; hue: number; unit: string }) {
  const w = Math.max(0, Math.min(100, (value / max) * 100));
  const m = Math.max(0, Math.min(100, (mark / max) * 100));
  return (
    <div>
      <div className="flex items-baseline justify-between text-xs"><span className="font-medium">{label}</span><span className="tabular-nums">{value}{unit}</span></div>
      <div className="relative mt-1 h-4 overflow-hidden rounded bg-muted">
        <div className="h-full rounded" style={{ width: `${w}%`, background: `hsl(${hue} 70% 50% / .75)` }} />
        <div className="absolute inset-y-0 w-0.5 bg-foreground/70" style={{ left: `${m}%` }} />
      </div>
      <div className="text-[10px] text-muted-foreground">{markLabel}</div>
    </div>
  );
}

function ReactionEngine() {
  const [i, setI] = useState<RxInput>(DEFAULT_RX);
  const [labs, setLabs] = useState(false);
  const set = <K extends keyof RxInput>(k: K, v: RxInput[K]) => setI((p) => ({ ...p, [k]: v }));
  const out = useMemo(() => rankReactions(i), [i]);
  const low = lowSbpForAge(i.ageYears);
  const band = hypoCall(i.ageYears, i.weightKg, i.sbpBase, i.sbp).band;

  return (
    <Frame id="reaction-engine" title="Reaction engine" sub="Enter what the bedside and the first laboratory results show. Each NHSN category reports which of its own criteria you have met, broken, or not yet answered." src={['ra-nhsn', 'ra-bsh', 'ra-anaph23']}>
      <Presets items={RX_PRESETS} onPick={setI} label="Presets" />

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Age" value={i.ageYears} min={0} max={95} step={i.ageYears < 2 ? 0.1 : 1} unit=" y" onChange={(v) => set('ageYears', v)} hint={`NHSN band: ${band}. Low systolic for anaphylaxis at this age: ${low} mmHg`} />
        <Slider label="Weight" value={i.weightKg} min={2} max={140} unit=" kg" onChange={(v) => set('weightKg', v)} hint="Under 12 kg uses the infant blood pressure rule at any age" />
        <Slider label="Minutes from start to onset" value={i.minutes} min={0} max={720} step={5} unit=" min" onChange={(v) => set('minutes', v)} hint="Windows: hypotensive 1 h, febrile and allergic 4 h, TRALI 6 h, TACO 12 h, hemolytic and dyspnea 24 h" />
        <Slider label="Volume given" value={i.volumeMl} min={5} max={350} step={5} unit=" mL" onChange={(v) => set('volumeMl', v)} />
        <Segmented label="Component" value={i.product} options={PRODUCTS} onChange={(v) => set('product', v)} />
        <Slider label="Temperature before" value={i.tempPreC} min={34} max={40} step={0.1} unit=" °C" onChange={(v) => set('tempPreC', v)} />
        <Slider label="Temperature now" value={i.tempC} min={34} max={42} step={0.1} unit=" °C" onChange={(v) => set('tempC', v)} hint={`${cToF(i.tempC).toFixed(1)} °F`} />
        <Slider label="Systolic before" value={i.sbpBase} min={50} max={210} step={2} unit=" mmHg" onChange={(v) => set('sbpBase', v)} />
        <Slider label="Systolic now" value={i.sbp} min={30} max={210} step={2} unit=" mmHg" onChange={(v) => set('sbp', v)} />
        <Toggle label="Chills or rigors" on={i.rigors} onChange={(v) => set('rigors', v)} hint="Satisfies the febrile criterion on its own" />
        <Segmented label="Skin" value={i.skin} options={[{ v: 'none', l: 'none' }, { v: 'local', l: 'local hives' }, { v: 'general', l: 'generalized' }, { v: 'angioedema', l: 'angioedema' }]} onChange={(v) => set('skin', v as Skin)} />
        <Segmented label="Airway" value={i.airway} options={[{ v: 'none', l: 'clear' }, { v: 'wheeze', l: 'wheeze' }, { v: 'stridor', l: 'stridor' }]} onChange={(v) => set('airway', v as Airway)} />
        <Segmented label="Breathing" value={i.breath} options={[{ v: 'none', l: 'normal' }, { v: 'dyspnea', l: 'dyspnea' }, { v: 'hypoxia', l: 'hypoxemia' }]} onChange={(v) => set('breath', v as Breath)} />
        <Segmented label="Urine" value={i.urine} options={[{ v: 'clear', l: 'clear' }, { v: 'dark', l: 'dark' }, { v: 'red', l: 'red' }]} onChange={(v) => set('urine', v as Urine)} />
        <Toggle label="Nausea, vomiting or abdominal pain" on={i.gi} onChange={(v) => set('gi', v)} />
        <Toggle label="Back, flank or IV-site pain" on={i.pain} onChange={(v) => set('pain', v)} />
        <Toggle label="Raised blood pressure, crackles or raised JVP" on={i.overload} onChange={(v) => set('overload', v)} />
        <Toggle label="On an ACE inhibitor" on={i.aceInhibitor} onChange={(v) => set('aceInhibitor', v)} />
      </div>

      <div className="mt-3">
        <Toggle label="Laboratory results are back" on={labs} onChange={setLabs} hint="Leave off to see what the engine says is still missing" />
        {labs && (
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <Segmented label="Direct antiglobulin test" value={i.dat} options={TRI} onChange={(v) => set('dat', v as Tri)} />
            <Segmented label="Plasma discoloration" value={i.plasmaPink} options={TRI} onChange={(v) => set('plasmaPink', v as Tri)} />
            <Segmented label="Clerical check" value={i.clerical} options={[{ v: 'nd', l: 'not done' }, { v: 'ok', l: 'correct' }, { v: 'mismatch', l: 'mismatch' }]} onChange={(v) => set('clerical', v as RxInput['clerical'])} />
            <Segmented label="Pathogen in the recipient" value={i.cultures} options={TRI} onChange={(v) => set('cultures', v as Tri)} />
          </div>
        )}
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <RuleBar label="Temperature rise" value={out.fever.deltaC} max={4} mark={1} markLabel="criterion: 1 °C rise with 38 °C or more" hue={40} unit=" °C" />
        <RuleBar label="Systolic fall" value={out.hypo.drop} max={80} mark={band === 'adult' ? 30 : Math.round(i.sbpBase * 0.25)} markLabel={out.hypo.rule} hue={280} unit=" mmHg" />
        <RuleBar label="Minutes to onset" value={i.minutes} max={300} mark={60} markLabel="1 h: the hypotensive window closes" hue={200} unit=" min" />
      </div>

      {out.alert && <div className="mt-3"><Verdict tone="stop" title={out.alert} /></div>}

      <div className="mt-3 space-y-2" aria-live="polite">
        {out.calls.slice(0, 6).map((c, k) => (
          <div key={c.id} className={cn('rounded-xl border p-3', k === 0 ? 'border-2' : '')} style={{ borderColor: `hsl(${c.hue} 60% 50% / ${k === 0 ? 0.9 : 0.35})`, background: `hsl(${c.hue} 70% 50% / ${k === 0 ? 0.1 : 0.04})` }}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold">{k + 1}. {c.name}</span>
              <span className="rounded-full bg-background/70 px-2 py-0.5 text-xs font-semibold">{c.status}</span>
            </div>
            <div className="text-xs text-muted-foreground">Window: {c.window}{c.owner ? ` · ${c.owner}` : ''}</div>
            {!!c.met.length && <ul className="mt-1.5 space-y-0.5 text-sm">{c.met.map((m) => <li key={m}>✓ {m}</li>)}</ul>}
            {!!c.broken.length && <ul className="mt-1 space-y-0.5 text-sm opacity-80">{c.broken.map((m) => <li key={m}>✗ {m}</li>)}</ul>}
            {!!c.missing.length && <ul className="mt-1 space-y-0.5 text-sm opacity-70">{c.missing.map((m) => <li key={m}>? still needed: {m}</li>)}</ul>}
          </div>
        ))}
      </div>

      <div className="mt-3 rounded-xl bg-muted/60 p-3">
        <div className="text-sm font-semibold">What to do now</div>
        <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm">{out.actions.map((a) => <li key={a}>{a}</li>)}</ol>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Ranking is a teaching heuristic built from the written criteria. The criteria, the windows and the doses are the sourced part; the order is not a validated score.</p>
    </Frame>
  );
}

/* ───────────────────────── 2. first-hour ───────────────────────── */

function FirstHour() {
  return (
    <Order id="first-hour" title="The first hour, in order" sub="Tap the steps in the order they are done at the bedside." src={['ra-bsh', 'ra-nhsn']}
      steps={[
        { label: 'Stop the transfusion', detail: 'Temporarily at first. Every further millilitre of an incompatible unit adds to the hemoglobin released.' },
        { label: 'Keep the vein, saline on a new set', detail: 'The old giving set still holds tens of millilitres of component, so it is replaced rather than flushed.' },
        { label: 'Check identity against the unit', detail: 'Wristband against the component label and the compatibility tag. The only step that finds a wrong-patient error.' },
        { label: 'Look at the bag and repeat the observations', detail: 'Colour, clots, clumps, a damaged seal; then temperature, blood pressure, pulse, saturation against the pre-transfusion set.' },
        { label: 'Call the laboratory and the blood service', detail: 'Early, because co-components from the same donation may still be on the shelf or already issued.' },
        { label: 'Send post-transfusion samples', detail: 'EDTA and clotted, drawn away from the infusion arm, for the clerical check, visual inspection and direct antiglobulin test.' },
        { label: 'Return the bag with its giving set', detail: 'It is the evidence for the clerical check and the specimen for the Gram stain and culture. It is never discarded.' },
        { label: 'Report the reaction', detail: 'With its NHSN category, severity grade and imputability, plus an incident report if an error was involved.' },
      ]} />
  );
}

/* ───────────────────────── 3. three-checks ───────────────────────── */

interface CheckCase {
  l: string; pre: number; post: number; datPre: number; datPost: number; mixed: boolean;
  band: { name: string; dob: string; id: string; group: string };
  unit: { name: string; dob: string; id: string; group: string };
  bad: ('name' | 'dob' | 'id' | 'group')[];
  answer: 'continue' | 'tier2' | 'full'; why: string;
}

const CHECK_CASES: CheckCase[] = [
  {
    l: 'Wrong patient', pre: 1, post: 260, datPre: 0, datPost: 3, mixed: true,
    band: { name: 'Ramirez, Luis', dob: '1992-04-11', id: 'MRN 4471902', group: 'O RhD pos' },
    unit: { name: 'Ramirez, Lucia', dob: '1992-04-11', id: 'MRN 4471920', group: 'A RhD pos' },
    bad: ['name', 'id', 'group'], answer: 'full',
    why: 'Pink plasma that was straw before, a direct antiglobulin test that turned positive with a mixed field, and three mismatched fields: name, record number and group. This is an ABO-incompatible transfusion until the laboratory says otherwise.',
  },
  {
    l: 'Febrile, nothing more', pre: 2, post: 3, datPre: 0, datPost: 0, mixed: false,
    band: { name: 'Okafor, Grace', dob: '1958-09-02', id: 'MRN 2210456', group: 'B RhD neg' },
    unit: { name: 'Okafor, Grace', dob: '1958-09-02', id: 'MRN 2210456', group: 'B RhD neg' },
    bad: [], answer: 'tier2',
    why: 'Labels agree, plasma is unchanged and the antiglobulin test is negative before and after. Hemolysis is not supported, but a rise of 2 °C with rigors still buys cultures and the rest of tier two before the fever is called non-hemolytic.',
  },
  {
    l: 'Faded alloantibody', pre: 2, post: 90, datPre: 0, datPost: 2, mixed: true,
    band: { name: 'Haddad, Samir', dob: '1971-12-20', id: 'MRN 8890231', group: 'A RhD pos' },
    unit: { name: 'Haddad, Samir', dob: '1971-12-20', id: 'MRN 8890231', group: 'A RhD pos' },
    bad: [], answer: 'full',
    why: 'Every label agrees, so this is not an identification error, yet the plasma has discoloured and the antiglobulin test has turned positive with a mixed field. That is recipient antibody coating transfused cells: an antibody that had faded below the detection limit. The eluate is the next test.',
  },
  {
    l: 'Mechanical hemolysis', pre: 2, post: 150, datPre: 0, datPost: 0, mixed: false,
    band: { name: 'Nguyen, Mai', dob: '2024-08-30', id: 'MRN 5512088', group: 'O RhD pos' },
    unit: { name: 'Nguyen, Mai', dob: '2024-08-30', id: 'MRN 5512088', group: 'O RhD pos' },
    bad: [], answer: 'full',
    why: 'Discoloured plasma with a negative antiglobulin test before and after, and a matching ABO group on both samples. Immune hemolysis is not supported: look for heat, freezing, pressure through a narrow cannula, a faulty warmer or a hypotonic fluid in the line.',
  },
  {
    l: 'Pre-existing positive', pre: 2, post: 3, datPre: 2, datPost: 2, mixed: false,
    band: { name: 'Berg, Anna', dob: '1949-03-17', id: 'MRN 1023774', group: 'O RhD pos' },
    unit: { name: 'Berg, Anna', dob: '1949-03-17', id: 'MRN 1023774', group: 'O RhD pos' },
    bad: [], answer: 'tier2',
    why: 'The antiglobulin test is positive on both samples at the same strength, which is a warm autoantibody she already had, not a change caused by this unit. Comparing pre with post is the whole point of running both.',
  },
];

const FIELD_LABEL = { name: 'Name', dob: 'Date of birth', id: 'Record number', group: 'ABO and RhD' } as const;

function ThreeChecks() {
  const [c, setC] = useState(0);
  const [found, setFound] = useState<string[]>([]);
  const [decision, setDecision] = useState<'continue' | 'tier2' | 'full' | null>(null);
  const k = CHECK_CASES[Math.max(0, Math.min(CHECK_CASES.length - 1, c))];
  const pick = (f: 'name' | 'dob' | 'id' | 'group') => setFound((p) => (p.includes(f) ? p : [...p, f]));
  const reset = (n: number) => { setC(n); setFound([]); setDecision(null); };
  const allFound = k.bad.every((b) => found.includes(b));

  return (
    <Frame id="three-checks" title="The laboratory three" sub="Read the paired plasma samples, compare the two antiglobulin results, find the mismatched field, then decide how far the work-up goes." src={['ra-nhsn', 'ra-bsh', 'ra-cdchem']}>
      <Presets items={CHECK_CASES.map((x, n) => ({ l: x.l, v: n }))} onPick={reset} label="Case" />

      <svg viewBox="0 0 300 100" className="mt-3 h-auto w-full" role="img" aria-label={`Paired plasma samples and antiglobulin tubes for ${k.l}`}>
        <title>{`Paired plasma samples and antiglobulin tubes: ${k.l}`}</title>
        <PlasmaTube mgDl={k.pre} label="plasma, pre" x={12} y={12} />
        <PlasmaTube mgDl={k.post} label="plasma, post" x={62} y={12} />
        <AgTube g={k.datPre} label="antiglobulin, pre" x={152} y={12} />
        <AgTube g={k.datPost} label="antiglobulin, post" mixed={k.mixed} x={212} y={12} />
        <line x1={128} x2={128} y1={8} y2={92} stroke="currentColor" strokeOpacity={0.2} />
      </svg>
      <div className="grid gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-xl bg-muted/60 p-2"><b>Plasma:</b> {k.post > 120 ? `red, about ${k.post} mg/dL of free hemoglobin, above the 100 mg/dL level at which free hemoglobin interferes with serologic testing` : k.post > 20 ? `pink, about ${k.post} mg/dL of free hemoglobin` : 'straw, unchanged from the pre-transfusion sample'}</div>
        <div className="rounded-xl bg-muted/60 p-2"><b>Antiglobulin test:</b> pre {k.datPre === 0 ? 'negative' : `${k.datPre}+`}, post {k.datPost === 0 ? 'negative' : `${k.datPost}+${k.mixed ? ' mixed field' : ''}`}. {k.datPost > k.datPre ? 'A change across the transfusion is what matters.' : k.datPost > 0 ? 'Unchanged: it was there before the unit.' : 'No antibody or complement detectable on the cells.'}</div>
      </div>

      <div className="mt-3 text-sm font-medium">Tap any field that does not match between the wristband and the unit</div>
      <div className="mt-1 grid gap-2 sm:grid-cols-2">
        {(['name', 'dob', 'id', 'group'] as const).map((f) => {
          const bad = k.bad.includes(f);
          const shown = found.includes(f);
          return (
            <button key={f} type="button" onClick={() => pick(f)} aria-pressed={shown}
              className={cn('rounded-xl border p-2 text-left text-sm transition', shown ? (bad ? 'border-rose-500 bg-rose-500/10' : 'border-emerald-500 bg-emerald-500/10') : 'hover:border-primary hover:bg-primary/5')}>
              <div className="text-xs text-muted-foreground">{FIELD_LABEL[f]}</div>
              <div className="font-mono text-xs">band: {k.band[f]}</div>
              <div className="font-mono text-xs">unit: {k.unit[f]}</div>
              {shown && <div className="mt-1 text-xs font-semibold">{bad ? 'mismatch' : 'matches'}</div>}
            </button>
          );
        })}
      </div>
      {!!k.bad.length && <div className="mt-1 text-xs text-muted-foreground">{allFound ? `All ${k.bad.length} mismatched field${k.bad.length > 1 ? 's' : ''} found.` : `${found.filter((f) => k.bad.includes(f as 'name')).length} of ${k.bad.length} mismatches found.`}</div>}

      <div className="mt-3"><Segmented label="How far does the work-up go?" value={decision ?? 'continue'} options={[{ v: 'continue', l: 'Stop here' }, { v: 'tier2', l: 'Tier two' }, { v: 'full', l: 'Full hemolysis work-up' }]} onChange={(v) => setDecision(v as 'continue' | 'tier2' | 'full')} /></div>
      {decision && (
        <div className="mt-2"><Verdict tone={decision === k.answer ? 'ok' : 'warn'} title={decision === k.answer ? 'That is the right depth' : `The right depth here is: ${k.answer === 'full' ? 'full hemolysis work-up' : k.answer === 'tier2' ? 'tier two' : 'stop here'}`}>
          {k.why}
          <div className="mt-2 text-xs">Tier two: repeat ABO and D on both samples, repeat screen and crossmatch, eluate, haptoglobin, LDH, bilirubin, fibrinogen, creatinine, potassium, film, urine hemoglobin, with cultures when sepsis is in the differential.</div>
        </Verdict></div>
      )}
    </Frame>
  );
}

/* ───────────────────────── 4. rate-wall ───────────────────────── */

type WallMode = 'all' | 'rbc' | 'plt' | 'plasma' | 'fatal';
const COLS = 40;

function RateWall() {
  const [mode, setMode] = useState<WallMode>('all');
  const [peds, setPeds] = useState(false);

  const data = useMemo(() => {
    if (mode === 'fatal') {
      return { dots: 1000, perDot: 1, unit: 'one confirmed fatality', rows: FDA_FATAL.map((f) => ({ id: f.id, name: f.name, n: f.fy5, hue: f.hue, rate: f.fy5 })), total: 176, caption: 'Each dot is one confirmed transfusion fatality reported to FDA, fiscal years 2018 to 2022 (176 in all).' };
    }
    const key = mode === 'all' ? 'all' : mode;
    const rows = NHSN_RATES.map((r) => {
      const v = key === 'all' ? r.all : (r[key as 'rbc' | 'plt' | 'plasma'] ?? null);
      return { id: r.id, name: r.name, n: v === null ? null : Math.round(v / 10), hue: r.hue, rate: v };
    });
    return { dots: 1000, perDot: 100, unit: '100 components', rows, total: key === 'all' ? NHSN_OVERALL : NHSN_BY_PRODUCT[key as Product], caption: `Each dot is 100 components, so the wall is 100,000. Every coloured dot is one expected reaction.` };
  }, [mode]);

  const cells = useMemo(() => {
    const out: { hue: number; name: string }[] = [];
    for (const r of data.rows) if (r.n) for (let k = 0; k < r.n; k++) out.push({ hue: r.hue, name: r.name });
    return out;
  }, [data]);

  const pedsRows = [
    { name: 'All reactions', child: PEDS_RATES.childAll, adult: PEDS_RATES.adultAll },
    { name: 'Allergic', child: PEDS_RATES.childAllergic, adult: 112.2 },
    { name: 'Febrile non-hemolytic', child: PEDS_RATES.childFebrile, adult: 86.4 },
    { name: 'Acute hemolytic, red cells', child: PEDS_RATES.childAhtrRbc, adult: PEDS_RATES.adultAhtrRbc },
    { name: 'TACO, red cells', child: PEDS_RATES.childTacoRbc, adult: PEDS_RATES.adultTacoRbc },
  ];

  return (
    <Frame id="rate-wall" title="The rate wall" sub="How often each reaction happens, drawn at the scale it happens on." src={['ra-nhsn12', 'ra-fda22', 'ra-peds']}>
      <Segmented label="Show" value={mode} options={[{ v: 'all', l: 'All components' }, { v: 'rbc', l: 'Red cells' }, { v: 'plt', l: 'Platelets' }, { v: 'plasma', l: 'Plasma' }, { v: 'fatal', l: 'Fatal causes' }]} onChange={(v) => setMode(v as WallMode)} />

      <svg viewBox={`0 0 ${COLS * 7} ${Math.ceil(1000 / COLS) * 7}`} className="mt-3 h-auto w-full" role="img" aria-label={`${cells.length} of 1000 dots are coloured`}>
        <title>{`${cells.length} coloured dots of 1000: ${data.caption}`}</title>
        {Array.from({ length: 1000 }, (_, k) => {
          const c = cells[k];
          return <rect key={k} x={(k % COLS) * 7 + 1} y={Math.floor(k / COLS) * 7 + 1} width={5} height={5} rx={1.4}
            fill={c ? `hsl(${c.hue} 72% 48%)` : 'currentColor'} className={c ? undefined : 'text-muted-foreground'} fillOpacity={c ? 0.95 : 0.16} />;
        })}
      </svg>
      <p className="text-xs text-muted-foreground">{data.caption}</p>

      <div className="mt-3 space-y-1">
        {data.rows.map((r) => (
          <div key={r.id} className="flex items-center gap-2 text-sm">
            <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: `hsl(${r.hue} 72% 48%)` }} />
            <span className="min-w-0 flex-1 truncate">{r.name}</span>
            <span className="tabular-nums text-right">{r.rate === null ? <span className="text-xs text-muted-foreground">not split by component</span> : mode === 'fatal' ? `${r.rate} deaths` : `${r.rate} / 100,000`}</span>
            {mode !== 'fatal' && r.rate !== null && r.rate > 0 && <span className="w-20 shrink-0 text-right text-xs text-muted-foreground">1 in {oneIn(r.rate).toLocaleString()}</span>}
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label={mode === 'fatal' ? 'Confirmed deaths, FY2018-22' : 'Reactions per 100,000'} value={mode === 'fatal' ? 176 : data.total} />
        <Stat label={mode === 'fatal' ? 'FY2022 confirmed' : 'Coloured dots'} value={mode === 'fatal' ? 30 : cells.length} />
        <Stat label="Red cells" value="205.5" />
        <Stat label="Platelets" value="421.7" tone="hsl(var(--primary))" />
      </div>

      <div className="mt-3"><Toggle label="Compare children with adults" on={peds} onChange={setPeds} hint="9 children's and 35 adult hospitals, 2009 to 2015, per 100,000 components" /></div>
      {peds && (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-0 text-sm">
            <thead><tr className="border-b text-left"><th className="py-1 font-medium">Per 100,000</th><th className="py-1 text-right font-medium">Children</th><th className="py-1 text-right font-medium">Adults</th></tr></thead>
            <tbody>{pedsRows.map((r) => (
              <tr key={r.name} className="border-b last:border-0"><td className="py-1">{r.name}</td><td className="py-1 text-right tabular-nums">{r.child}</td><td className="py-1 text-right tabular-nums">{r.adult}</td></tr>
            ))}</tbody>
          </table>
          <p className="mt-1 text-xs text-muted-foreground">Allergic and febrile adult rates are NHSN all-component figures, so the comparison for those two rows is between two datasets.</p>
        </div>
      )}
    </Frame>
  );
}

/* ───────────────────────── 5. ahtr-sim ───────────────────────── */

type Abo = 'O' | 'A' | 'B' | 'AB';
const ABO_AG: Record<Abo, string[]> = { O: [], A: ['A'], B: ['B'], AB: ['A', 'B'] };
const aboMajorIncompatible = (recipient: Abo, donor: Abo) => ABO_AG[donor].some((a) => !ABO_AG[recipient].includes(a));

const CASCADE = [
  { t: 'IgM binds and fixes C1', d: 'Anti-A or anti-B is a pentamer: one molecule is enough to bind C1q and start the classical pathway.' },
  { t: 'C5b-9 lyses the donor cells', d: 'The membrane attack complex punches the cell open inside the vessel, so hemoglobin goes straight into the plasma.' },
  { t: 'C3a and C5a release cytokines', d: 'Tumour necrosis factor, interleukin 1 and interleukin 8 give the fever, the rigors and the vasodilatation.' },
  { t: 'Haptoglobin saturates', d: 'The binding pool is a few grams. Past it, free hemoglobin circulates unbound.' },
  { t: 'Nitric oxide is scavenged', d: 'Free hemoglobin consumes nitric oxide, vascular tone rises, and the patient feels back, chest and flank pain.' },
  { t: 'Coagulopathy and renal injury', d: 'Tissue factor and cytokines drive disseminated intravascular coagulation; the kidney meets hypotension, casts and microthrombi together.' },
];

function AhtrSim() {
  const [rec, setRec] = useState<Abo>('O');
  const [don, setDon] = useState<Abo>('A');
  const [igm, setIgm] = useState(true);
  const [titer, setTiter] = useState(128);
  const [rate, setRate] = useState(150);
  const [stopMin, setStopMin] = useState(24);
  const [weight, setWeight] = useState(70);
  const [hapto, setHapto] = useState(100);

  const incompatible = aboMajorIncompatible(rec, don);
  const frac = incompatible ? lysedFraction(titer, stopMin + 20, igm) : 0;
  const m = hemolysisMath(rate, stopMin, frac, weight, hapto);
  const risk = hemolysisRisk(m.lysedMl);
  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    for (let t = 0; t <= 120; t += 2) {
      const f = incompatible ? lysedFraction(titer, t + 20, igm) : 0;
      pts.push([t, hemolysisMath(rate, t, f, weight, hapto).plasmaHbMgDl]);
    }
    return pts;
  }, [incompatible, titer, igm, rate, weight, hapto]);
  const earlier = hemolysisMath(rate, Math.max(0, stopMin - 5), incompatible ? lysedFraction(titer, Math.max(0, stopMin - 5) + 20, igm) : 0, weight, hapto);
  const lit = m.lysedMl <= 0 ? 0 : m.saturated ? (risk.dic === 'critical' ? 6 : risk.dic === 'high' ? 5 : 4) : 3;
  const maxY = Math.max(50, Math.ceil(Math.max(...curve.map((p) => p[1])) / 50) * 50);

  return (
    <Frame id="ahtr-sim" title="Acute hemolysis simulator" sub="Pick the groups, the antibody and the minute the line was stopped. The arithmetic of what reached the plasma follows." src={['ra-circular', 'ra-mayo', 'ra-uhl', 'ra-nhsn']}>
      <Presets items={[
        { l: 'O patient, A unit', v: { rec: 'O' as Abo, don: 'A' as Abo, igm: true, titer: 128, rate: 150, stopMin: 24, weight: 70, hapto: 100 } },
        { l: 'Caught in 5 min', v: { rec: 'O' as Abo, don: 'A' as Abo, igm: true, titer: 128, rate: 150, stopMin: 5, weight: 70, hapto: 100 } },
        { l: 'Whole unit given', v: { rec: 'O' as Abo, don: 'B' as Abo, igm: true, titer: 256, rate: 300, stopMin: 60, weight: 70, hapto: 100 } },
        { l: 'IgG alloantibody', v: { rec: 'A' as Abo, don: 'A' as Abo, igm: false, titer: 64, rate: 150, stopMin: 40, weight: 70, hapto: 100 } },
        { l: 'Child, 18 kg', v: { rec: 'O' as Abo, don: 'A' as Abo, igm: true, titer: 128, rate: 60, stopMin: 20, weight: 18, hapto: 100 } },
      ]} onPick={(v) => { setRec(v.rec); setDon(v.don); setIgm(v.igm); setTiter(v.titer); setRate(v.rate); setStopMin(v.stopMin); setWeight(v.weight); setHapto(v.hapto); }} />

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Segmented label="Recipient group" value={rec} options={(['O', 'A', 'B', 'AB'] as Abo[]).map((v) => ({ v, l: v }))} onChange={setRec} />
        <Segmented label="Donor red cells" value={don} options={(['O', 'A', 'B', 'AB'] as Abo[]).map((v) => ({ v, l: v }))} onChange={setDon} />
        <Segmented label="Antibody" value={igm ? 'igm' : 'igg'} options={[{ v: 'igm', l: 'IgM anti-A or anti-B' }, { v: 'igg', l: 'IgG alloantibody' }]} onChange={(v) => setIgm(v === 'igm')} />
        <Slider label="Titer" value={titer} min={1} max={1024} step={1} onChange={setTiter} hint="Higher titer destroys the transfused cells faster" />
        <Slider label="Infusion rate" value={rate} min={20} max={500} step={10} unit=" mL/h" onChange={setRate} />
        <Slider label="Stopped at minute" value={stopMin} min={1} max={120} onChange={setStopMin} hint="The one lever available at the bedside" />
        <Slider label="Patient weight" value={weight} min={3} max={120} unit=" kg" onChange={setWeight} hint={`Plasma volume about ${((weight * 40) / 1000).toFixed(1)} L`} />
        <Slider label="Plasma haptoglobin" value={hapto} min={0} max={200} step={5} unit=" mg/dL" onChange={setHapto} hint="Reference range 30 to 200 mg/dL" />
      </div>

      {!incompatible ? (
        <div className="mt-3"><Verdict tone="ok" title={`Group ${don} red cells into a group ${rec} recipient carries no major ABO incompatibility`}>
          The donor cells carry no A or B antigen the recipient has antibody against, so no complement-mediated lysis of the unit follows. Switch the donor group, or pick the IgG alloantibody option, to drive the simulator. Minor incompatibility, donor antibody against recipient cells, is a different problem and belongs to plasma-rich components.
        </Verdict></div>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Volume delivered" value={`${m.deliveredMl} mL`} />
            <Stat label="Red cells in it" value={`${m.rbcMl} mL`} />
            <Stat label="Red cells destroyed" value={`${m.lysedMl} mL`} tone="hsl(0 72% 45%)" />
            <Stat label="Hemoglobin freed" value={`${m.hbFreeG} g`} tone="hsl(0 72% 45%)" />
            <Stat label="Haptoglobin pool" value={`${m.haptoPoolG} g`} />
            <Stat label="Haptoglobin left" value={`${m.haptoLeftG} g`} tone={m.saturated ? 'hsl(0 72% 45%)' : undefined} />
            <Stat label="Plasma free hemoglobin" value={`${m.plasmaHbMgDl} mg/dL`} tone={m.plasmaHbMgDl > 100 ? 'hsl(0 72% 45%)' : undefined} />
            <Stat label="Share of the unit lysed" value={`${Math.round(frac * 100)}%`} />
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
            <svg viewBox="0 0 44 90" className="h-auto w-full max-w-[7rem]" role="img" aria-label={`Post-transfusion plasma at ${m.plasmaHbMgDl} mg/dL of free hemoglobin`}>
              <title>{`Post-transfusion plasma sample at ${m.plasmaHbMgDl} mg/dL of free hemoglobin`}</title>
              <PlasmaTube mgDl={m.plasmaHbMgDl} label="post-transfusion" x={6} y={6} />
            </svg>
            <div className="min-w-0">
              <Plot w={360} h={190} x={[0, 120]} y={[0, maxY]} xLabel="minute the transfusion was stopped" yLabel="plasma free Hb (mg/dL)" xTicks={[0, 30, 60, 90, 120]} yTicks={[0, maxY / 2, maxY]} title="Plasma free hemoglobin against the minute of stopping">
                {(sx, sy) => (
                  <>
                    <line x1={sx(0)} x2={sx(120)} y1={sy(100)} y2={sy(100)} stroke="hsl(0 70% 50%)" strokeOpacity={0.5} strokeDasharray="4 3" />
                    <text x={sx(2)} y={sy(100) - 4} fontSize={9} fill="hsl(0 70% 45%)">100 mg/dL: serologic testing disturbed</text>
                    <path d={pathOf(curve, sx, sy)} fill="none" stroke="hsl(0 72% 48%)" strokeWidth={2.2} />
                    <circle cx={sx(stopMin)} cy={sy(m.plasmaHbMgDl)} r={4} fill="hsl(0 72% 40%)" />
                  </>
                )}
              </Plot>
            </div>
          </div>

          <div className="mt-3"><Verdict tone={risk.dic === 'critical' ? 'stop' : risk.dic === 'high' ? 'warn' : m.saturated ? 'warn' : 'info'} title={`${m.lysedMl} mL of incompatible red cells destroyed: coagulopathy risk ${BAND_LABEL[risk.dic]}, renal ${BAND_LABEL[risk.renal]}, potassium ${BAND_LABEL[risk.potassium]}`}>
            {m.saturated ? `The ${m.hbFreeG} g of hemoglobin released exceeds the ${m.haptoPoolG} g haptoglobin pool, so free hemoglobin circulates unbound: the plasma discolours and hemoglobinuria follows.` : `The ${m.hbFreeG} g released is still inside the ${m.haptoPoolG} g haptoglobin pool, so the plasma may look normal while haptoglobin falls.`}
            {' '}Stopping 5 minutes earlier would have left {earlier.lysedMl} mL destroyed and {earlier.plasmaHbMgDl} mg/dL in the plasma.
            {m.serologyBlind ? ' Above 100 mg/dL free hemoglobin, serologic testing on that sample is unreliable.' : ''}
            <div className="mt-1 text-xs">Risk bands are a teaching scale keyed to the volume destroyed, not a published score; no volume-outcome series was confirmed in primary text.</div>
          </Verdict></div>

          <ol className="mt-3 space-y-1.5">
            {CASCADE.map((s, k) => (
              <li key={s.t} className={cn('rounded-xl border p-2 text-sm transition', k < lit ? 'border-rose-500/50 bg-rose-500/10' : 'opacity-50')}>
                <span className="font-semibold">{k + 1}. {s.t}</span>
                <span className="block text-muted-foreground">{s.d}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      <p className="mt-2 text-xs text-muted-foreground">A unit is taken as 300 mL at a hematocrit of 0.70 holding 60 g of hemoglobin, inside the Circular range of 50 to 80 g. Haptoglobin binding is modelled as 1 g of hemoglobin per 1 g of haptoglobin, an approximation: no primary source read gives a numeric capacity.</p>
    </Frame>
  );
}

/* ───────────────────────── 6. lab-evolution ───────────────────────── */

function LabEvolution() {
  const [hour, setHour] = useState(6);
  const [shown, setShown] = useState<LabKey[]>([...LAB_KEYS]);
  const panel = labPanel(hour);
  const flip = (k: LabKey) => setShown((p) => (p.includes(k) ? (p.length > 1 ? p.filter((x) => x !== k) : p) : [...p, k]));

  return (
    <Frame id="lab-evolution" title="The 48 hours after" sub="Pick the hour and read what each marker is expected to be doing, and why a late sample can mislead." src={['ra-uhl', 'ra-lipiski', 'ra-nhsn', 'ra-mayo']}>
      <Presets items={[{ l: '30 min', v: 0.5 }, { l: '2 h', v: 2 }, { l: '6 h', v: 6 }, { l: '12 h', v: 12 }, { l: '24 h', v: 24 }, { l: '48 h', v: 48 }]} onPick={setHour} label="Jump to" />
      <div className="mt-3"><Slider label="Hours since the reaction" value={hour} min={0} max={48} step={0.5} unit=" h" onChange={setHour} hint={`Hemoglobin-haptoglobin complex half-life about ${HB_HP_HALF_LIFE_H} h`} /></div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {LAB_KEYS.map((k) => (
          <button key={k} type="button" aria-pressed={shown.includes(k)} onClick={() => flip(k)}
            className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition', shown.includes(k) ? '' : 'opacity-40')}
            style={{ borderColor: `hsl(${LAB_HUE[k]} 65% 50% / .6)`, background: shown.includes(k) ? `hsl(${LAB_HUE[k]} 70% 50% / .12)` : undefined }}>
            {LAB_LABEL[k]}
          </button>
        ))}
      </div>

      <div className="mt-2">
        <Plot w={360} h={220} x={[0, 48]} y={[0, 1]} xLabel="hours after the reaction" yLabel="share of its own peak change" xTicks={[0, 12, 24, 36, 48]} yTicks={[0, 0.5, 1]} title="Expected shape of each marker over 48 hours">
          {(sx, sy) => (
            <>
              {shown.map((k) => {
                const pts: [number, number][] = [];
                for (let t = 0; t <= 48; t += 0.5) pts.push([t, labAt(k, t)]);
                return <path key={k} d={pathOf(pts, sx, sy)} fill="none" stroke={`hsl(${LAB_HUE[k]} 70% 48%)`} strokeWidth={2} strokeDasharray={LAB_FALLS[k] ? '5 3' : undefined} />;
              })}
              <line x1={sx(hour)} x2={sx(hour)} y1={sy(0)} y2={sy(1)} stroke="currentColor" strokeOpacity={0.45} />
              {shown.map((k) => <circle key={`d${k}`} cx={sx(hour)} cy={sy(labAt(k, hour))} r={3.4} fill={`hsl(${LAB_HUE[k]} 70% 44%)`} />)}
            </>
          )}
        </Plot>
        <p className="text-xs text-muted-foreground">Dashed line: haptoglobin, plotted as the share of the normal level still present. These are expected shapes, not measured values; the sources give "within hours" and "over days".</p>
      </div>

      <div className="mt-3 space-y-1.5" aria-live="polite">
        {panel.filter((p) => shown.includes(p.key)).map((p) => (
          <div key={p.key} className="rounded-xl border p-2 text-sm" style={{ borderColor: `hsl(${LAB_HUE[p.key]} 60% 50% / .35)`, background: `hsl(${LAB_HUE[p.key]} 70% 50% / .05)` }}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold">{LAB_LABEL[p.key]}</span>
              <span className="rounded-full bg-background/70 px-2 py-0.5 text-xs font-semibold">at {hour} h: {p.word}</span>
            </div>
            <span className="text-muted-foreground">{p.why}</span>
          </div>
        ))}
      </div>

      <div className="mt-3"><Verdict tone={hour >= 10 ? 'warn' : 'info'} title={hour >= 10 ? 'This is the hour at which a work-up starts to lie to you' : 'Early: the evidence is still on the table'}>
        {hour >= 10
          ? 'Free hemoglobin has largely cleared and the antiglobulin test may have turned negative because every coated donor cell has been destroyed. Haptoglobin, LDH and bilirubin carry the story now, and the eluate still holds the alloantibody.'
          : 'Plasma free hemoglobin, the paired plasma colour and a mixed-field antiglobulin test are all available now. This is why the post-transfusion sample is drawn at the bedside rather than in the morning.'}
      </Verdict></div>
    </Frame>
  );
}

/* ───────────────────────── 7. hemolysis-cause ───────────────────────── */

function HemolysisCause() {
  return (
    <Tree id="hemolysis-cause" title="Where did the hemolysis come from?" sub="Immune or not, from the bag, from the line, or from the patient." src={['ra-lifeblood', 'ra-nhsn', 'ra-statpearls', 'ra-msd']}
      start="dat"
      nodes={{
        dat: {
          q: 'Direct antiglobulin test on the post-transfusion sample, compared with the pre-transfusion sample',
          help: 'Run both. A positive result that was already there before the unit is not this reaction.',
          options: [
            { label: 'Newly positive, mixed field', next: 'clerical' },
            { label: 'Positive before and after, unchanged', result: { tone: 'info', title: 'Pre-existing positive: look for an autoantibody', body: 'An unchanged result at the same strength on both samples is an autoantibody the patient already had, not a change caused by this unit. Hemolysis may still be happening, but the transfusion is not the proven cause. Haptoglobin, LDH and bilirubin say whether cells are being destroyed; the eluate and a cold agglutinin screen say what is doing it.', src: ['ra-nhsn', 'ra-msd'] } },
            { label: 'Negative on both samples', next: 'group' },
          ],
        },
        clerical: {
          q: 'Does the clerical check match: wristband, component label, compatibility tag, laboratory record?',
          options: [
            { label: 'A field does not match', result: { tone: 'stop', title: 'Treat as ABO-incompatible transfusion', body: 'A clerical mismatch with a newly positive antiglobulin test is the definitive immune picture. Support the circulation and renal perfusion, follow potassium, fibrinogen and the coagulation screen, and ask immediately where every other component issued on that sample went: a cross-labelled pair puts a second patient at risk, and that patient may be anesthetized.', src: ['ra-nhsn', 'ra-linden'] } },
            { label: 'Everything matches', next: 'eluate' },
          ],
        },
        eluate: {
          q: 'What does the eluate show?',
          help: 'Antibody taken off the patient red cells and identified.',
          options: [
            { label: 'An alloantibody such as anti-Jka, anti-K or anti-Fya', result: { tone: 'stop', title: 'Acute hemolysis from an alloantibody that had faded', body: 'A negative pre-transfusion screen does not exclude an antibody that fell below the detection limit; Kidd antibodies are the classic example. Flag the record, issue an antibody card, and give antigen-negative units for life even once the antibody is undetectable again. Non-ABO hemolysis caused 25 of 176 confirmed FDA fatalities over FY2018 to FY2022, twice the ABO total.', src: ['ra-fda22', 'ra-nhsn'] } },
            { label: 'Anti-A or anti-B, in a patient who is that group', result: { tone: 'warn', title: 'Passive antibody from the donor: minor incompatibility', body: 'Donor anti-A or anti-B in a plasma-rich component attacking the recipient own cells. Think of group O apheresis platelets, group O whole blood or intravenous immunoglobulin, and of small recipients, where the dose of antibody per kilogram is largest. Red cell units carry only 20 to 100 mL of residual plasma, so they are rarely the culprit.', src: ['ra-shen', 'ra-circular'] } },
            { label: 'Nothing identifiable', result: { tone: 'info', title: 'Positive antiglobulin test with a non-reactive eluate', body: 'Consider complement-only coating from a cold agglutinin or from paroxysmal cold hemoglobinuria, where the Donath-Landsteiner test is the answer, and consider drug-dependent mechanisms. Repeat the paired plasma inspection and check whether hemolysis is actually continuing before the work-up widens further.', src: ['ra-msd', 'ra-nhsn'] } },
          ],
        },
        group: {
          q: 'Does the ABO and D type repeat correctly on both the pre- and post-transfusion samples?',
          options: [
            { label: 'Yes, both correct', next: 'line' },
            { label: 'No, the groups differ', result: { tone: 'stop', title: 'Sample or patient identification error', body: 'Two different groups on two samples from one patient means one of them is not that patient. Redraw both, by two people, before any further component is issued, and treat the transfused unit as potentially incompatible while you do.', src: ['ra-linden', 'ra-nhsn'] } },
          ],
        },
        line: {
          q: 'What happened to the unit and the line?',
          help: 'Thermal, osmotic and mechanical injury are the commonest non-immune causes.',
          options: [
            { label: 'Warmed outside a validated device, transported on ice, or stored wrongly', result: { tone: 'stop', title: 'Thermal non-immune hemolysis', body: 'Overheating from improper storage, a hot water bath or a microwave, a blood warmer or cell saver fault, or inadvertent freezing in transport or a freezer. Confirm the physical cause: with negative serology and a confirmed cause, this meets the NHSN definitive non-immune criterion, and the device or the practice is a reportable incident.', src: ['ra-lifeblood', 'ra-nhsn'] } },
            { label: 'Pushed under pressure through a small-bore needle or a rapid infuser', result: { tone: 'stop', title: 'Mechanical non-immune hemolysis', body: 'Pressure through a narrow bore shears the cells. Use the largest practical cannula, avoid pressure devices with small-gauge access, and check the infuser. A worked example: in a small child on a syringe pump the same volume meets far more resistance.', src: ['ra-lifeblood'] } },
            { label: 'A hypotonic fluid or a drug ran through the same line', result: { tone: 'stop', title: 'Osmotic non-immune hemolysis', body: 'Hypo-osmolar solutions such as 5% dextrose let free water into the cells until they burst. Only 0.9% saline, or a compatible solution, shares the line with red cells, and drugs go through a separate access.', src: ['ra-statpearls', 'ra-lifeblood'] } },
            { label: 'Nothing unusual with the unit or the line', next: 'patient' },
          ],
        },
        patient: {
          q: 'What is happening in the patient?',
          options: [
            { label: 'Red urine, but the plasma is clear', result: { tone: 'info', title: 'Probably not hemoglobinuria', body: 'Hemoglobin colours the plasma; myoglobin does not. Both give a positive dipstick for blood with no red cells on microscopy. Clear plasma with red urine points to myoglobinuria from rhabdomyolysis, or to genuine hematuria with lysed cells in the specimen.', src: ['ra-msd'] } },
            { label: 'Hemolysis after cold exposure following a viral illness, C3-only antiglobulin test', result: { tone: 'warn', title: 'Paroxysmal cold hemoglobinuria', body: 'A biphasic antibody binds in the cold and lyses on rewarming, classically in a child after a viral illness, with complement-only coating and a negative eluate. The Donath-Landsteiner test confirms it. Keep the patient and any component warm; the transfusion was the coincidence, not the cause.', src: ['ra-msd'] } },
            { label: 'Known or suspected G6PD deficiency, a new drug, or an intercurrent infection', result: { tone: 'warn', title: 'Patient red cell defect, not a transfusion reaction', body: 'G6PD deficiency is listed among the non-immune causes, and the defect may be in the patient or in the transfused cells. Enzyme assays measured during hemolysis are unreliable because the deficient cells have already gone; repeat after recovery.', src: ['ra-lifeblood', 'ra-msd'] } },
            { label: 'Fever, rigors and hypotension with the hemolysis', result: { tone: 'stop', title: 'Consider a contaminated unit', body: 'Bacterial contamination is itself a listed cause of non-immune hemolysis, and the febrile picture fits. Culture the patient and the component with a Gram stain, start broad-spectrum antibiotics at once, and have the co-components quarantined.', src: ['ra-lifeblood', 'ra-bsh'] } },
          ],
        },
      }} />
  );
}

/* ───────────────────────── 8. fever-split ───────────────────────── */

function FeverSplitTool() {
  const [tempPre, setTempPre] = useState(37.0);
  const [temp, setTemp] = useState(39.6);
  const [rigors, setRigors] = useState(true);
  const [hypo, setHypo] = useState(true);
  const [vom, setVom] = useState(true);
  const [red, setRed] = useState(false);
  const [pain, setPain] = useState(false);
  const [product, setProduct] = useState<Product>('plt');
  const [days, setDays] = useState(6);
  const [preFever, setPreFever] = useState(false);

  const f = feverCall(tempPre, temp, rigors);
  const s = useMemo(() => feverSplit({ tempPreC: tempPre, tempC: temp, rigors, hypotension: hypo, vomiting: vom, redUrine: red, backPain: pain, product, unitDays: days, preFever }), [tempPre, temp, rigors, hypo, vom, red, pain, product, days, preFever]);

  /* the temperature chart: four hourly points before, then the reaction */
  const chart = useMemo(() => {
    const base = preFever ? tempPre - 0.4 : 36.8;
    return [[-3, base], [-2, base + (preFever ? 0.2 : 0)], [-1, tempPre - (preFever ? 0.1 : 0)], [0, tempPre], [0.5, temp]] as [number, number][];
  }, [tempPre, temp, preFever]);

  return (
    <Frame id="fever-split" title="Splitting the fever" sub="The same temperature covers four different problems. Enter the findings and watch which way each one pushes." src={['ra-bsh', 'ra-nhsn', 'ra-pltbact', 'ra-cbs']}>
      <Presets items={[
        { l: 'Platelets, 2.6 °C, rigors', v: { tempPre: 37, temp: 39.6, rigors: true, hypo: true, vom: true, red: false, pain: false, product: 'plt' as Product, days: 6, preFever: false } },
        { l: 'Red cells, 1.2 °C, no rigors', v: { tempPre: 36.8, temp: 38.0, rigors: false, hypo: false, vom: false, red: false, pain: false, product: 'rbc' as Product, days: 2, preFever: false } },
        { l: 'Already febrile', v: { tempPre: 38.3, temp: 38.6, rigors: false, hypo: false, vom: false, red: false, pain: false, product: 'rbc' as Product, days: 2, preFever: true } },
        { l: 'Fever with red urine', v: { tempPre: 36.9, temp: 38.6, rigors: true, hypo: true, vom: false, red: true, pain: true, product: 'rbc' as Product, days: 3, preFever: false } },
        { l: 'Rigors, no fever', v: { tempPre: 37.0, temp: 37.2, rigors: true, hypo: false, vom: false, red: false, pain: false, product: 'rbc' as Product, days: 1, preFever: false } },
      ]} onPick={(v) => { setTempPre(v.tempPre); setTemp(v.temp); setRigors(v.rigors); setHypo(v.hypo); setVom(v.vom); setRed(v.red); setPain(v.pain); setProduct(v.product); setDays(v.days); setPreFever(v.preFever); }} />

      <div className="mt-3">
        <Plot w={360} h={170} x={[-3, 1]} y={[36, 41]} xLabel="hours around the transfusion" yLabel="temperature (°C)" xTicks={[-3, -2, -1, 0, 1]} yTicks={[36, 38, 39, 41]} title="Temperature chart around the transfusion">
          {(sx, sy) => (
            <>
              <line x1={sx(-3)} x2={sx(1)} y1={sy(38)} y2={sy(38)} stroke="hsl(40 80% 45%)" strokeOpacity={0.6} strokeDasharray="4 3" />
              <text x={sx(-2.9)} y={sy(38) - 3} fontSize={9} fill="hsl(40 80% 38%)">38 °C threshold</text>
              <rect x={sx(0)} width={Math.max(2, sx(0.5) - sx(0))} y={sy(41)} height={sy(36) - sy(41)} fill="hsl(var(--primary))" fillOpacity={0.07} />
              <path d={pathOf(chart, sx, sy)} fill="none" stroke="hsl(25 80% 48%)" strokeWidth={2.2} />
              {chart.map(([a, b]) => <circle key={a} cx={sx(a)} cy={sy(b)} r={3} fill="hsl(25 80% 42%)" />)}
            </>
          )}
        </Plot>
        <div className="rounded-xl bg-muted/60 p-2 text-sm">{f.text}. BSH grade: <b>{f.bshGrade === 'none' ? 'below the febrile band' : f.bshGrade}</b>. {temp.toFixed(1)} °C is {cToF(temp).toFixed(1)} °F, and the rise of {f.deltaC} °C is {(f.deltaC * 1.8).toFixed(1)} °F.</div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Temperature before" value={tempPre} min={35} max={40} step={0.1} unit=" °C" onChange={setTempPre} />
        <Slider label="Temperature now" value={temp} min={35} max={42} step={0.1} unit=" °C" onChange={setTemp} />
        <Segmented label="Component" value={product} options={PRODUCTS.slice(0, 3)} onChange={setProduct} />
        <Slider label="Day of shelf life" value={days} min={0} max={7} unit=" d" onChange={setDays} hint="Platelets: 5 days, or 7 with large-volume delayed sampling" />
        <Toggle label="Chills or rigors" on={rigors} onChange={setRigors} />
        <Toggle label="Hypotension" on={hypo} onChange={setHypo} />
        <Toggle label="Vomiting" on={vom} onChange={setVom} />
        <Toggle label="Red or dark urine" on={red} onChange={setRed} />
        <Toggle label="Back, flank or IV-site pain" on={pain} onChange={setPain} />
        <Toggle label="Fever was already present before the unit" on={preFever} onChange={setPreFever} />
      </div>

      <div className="mt-3 space-y-1.5" aria-live="polite">
        {s.rows.map((r, k) => (
          <div key={r.id}>
            <div className="flex items-baseline justify-between text-sm"><span className={cn('font-medium', k === 0 && 'font-semibold')}>{r.name}</span><span className="tabular-nums">{r.pct}%</span></div>
            <div className="mt-0.5 h-4 overflow-hidden rounded bg-muted"><div className="h-full rounded" style={{ width: `${r.pct}%`, background: `hsl(${r.hue} 72% 48% / .8)` }} /></div>
            <div className="text-xs text-muted-foreground">{r.why}</div>
          </div>
        ))}
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Verdict tone={s.culture ? 'warn' : 'ok'} title={s.culture ? 'Culture the patient and the component' : 'No culture needed on these findings'}>
          Thresholds that buy cultures: a rise of more than 2 °C, a temperature above 39 °C, rigors, hypotension, vomiting with fever, or a platelet component.
        </Verdict>
        <Verdict tone={s.antibiotics ? 'stop' : 'info'} title={s.antibiotics ? 'Start broad-spectrum antibiotics now' : 'Antibiotics not indicated yet'}>{s.note}</Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">The weights are a transparent teaching heuristic that shows which findings push which way. The criteria, thresholds and antibiotic advice are the sourced part.</p>
    </Frame>
  );
}

/* ───────────────────────── 9. culture-board ───────────────────────── */

const CULT: { v: CultureState; l: string }[] = [{ v: 'pending', l: 'pending' }, { v: 'neg', l: 'no growth' }, { v: 'pos', l: 'growth' }];

function CultureBoard() {
  const [pt, setPt] = useState<CultureState>('pos');
  const [bag, setBag] = useState<CultureState>('pos');
  const [same, setSame] = useState(true);
  const [other, setOther] = useState(false);
  const v = cultureVerdict(pt, bag, same, other);

  const grid: { l: string; pt: CultureState; bag: CultureState; same: boolean; other: boolean }[] = [
    { l: 'Both grow the same organism', pt: 'pos', bag: 'pos', same: true, other: false },
    { l: 'Both grow, different organisms', pt: 'pos', bag: 'pos', same: false, other: false },
    { l: 'Patient grows, bag sterile', pt: 'pos', bag: 'neg', same: false, other: false },
    { l: 'Patient grows, bag sterile, chest source', pt: 'pos', bag: 'neg', same: false, other: true },
    { l: 'Bag grows, patient well', pt: 'neg', bag: 'pos', same: false, other: false },
    { l: 'Neither grows', pt: 'neg', bag: 'neg', same: false, other: false },
    { l: 'Still waiting', pt: 'pending', bag: 'pending', same: false, other: false },
  ];

  return (
    <Frame id="culture-board" title="Culture board" sub="The case definition turns on the recipient, imputability on the component. Set the results and read both." src={['ra-nhsn', 'ra-pltbact']}>
      <Presets items={grid.map((g) => ({ l: g.l, v: g }))} onPick={(g) => { setPt(g.pt); setBag(g.bag); setSame(g.same); setOther(g.other); }} label="Combination" />

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Segmented label="Patient blood cultures" value={pt} options={CULT} onChange={setPt} />
        <Segmented label="Residual component, culture and Gram stain" value={bag} options={CULT} onChange={setBag} />
        <Toggle label="Same organism in both" on={same} onChange={setSame} hint="Molecular or extended phenotypic comparison, with statistical confidence" />
        <Toggle label="Another plausible source in the patient" on={other} onChange={setOther} hint="A line, a wound, a chest" />
      </div>

      <svg viewBox="0 0 300 70" className="mt-3 h-auto w-full" role="img" aria-label={`Patient culture ${pt}, component culture ${bag}`}>
        <title>{`Patient culture ${pt}, component culture ${bag}`}</title>
        {([['Patient', pt, 20], ['Component', bag, 170]] as [string, CultureState, number][]).map(([lab, st, x]) => (
          <g key={lab} transform={`translate(${x} 6)`}>
            <rect x={0} y={0} width={110} height={44} rx={8} fill={st === 'pos' ? 'hsl(120 60% 45% / .18)' : st === 'neg' ? 'hsl(200 10% 50% / .12)' : 'hsl(45 90% 50% / .16)'} stroke={st === 'pos' ? 'hsl(120 55% 38%)' : 'currentColor'} strokeOpacity={st === 'pos' ? 0.8 : 0.3} />
            <text x={55} y={18} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{lab}</text>
            <text x={55} y={33} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{st === 'pos' ? 'pathogen grown' : st === 'neg' ? 'no growth' : 'pending'}</text>
            {st === 'pos' && Array.from({ length: 6 }, (_, k) => <circle key={k} cx={14 + k * 16} cy={40} r={2.4} fill="hsl(120 55% 35%)" />)}
          </g>
        ))}
        <line x1={130} x2={170} y1={28} y2={28} stroke="currentColor" strokeOpacity={0.35} strokeDasharray={same && pt === 'pos' && bag === 'pos' ? undefined : '4 3'} />
        <text x={150} y={22} fontSize={9} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{same && pt === 'pos' && bag === 'pos' ? 'same' : 'link?'}</text>
      </svg>

      <div className="mt-2" aria-live="polite"><Verdict tone={v.tone} title={v.category}>
        <Row k="Imputability">{v.imputability}</Row>
        <Row k="Why">{v.why}</Row>
        <Row k="Next">{v.next}</Row>
      </Verdict></div>
      <p className="mt-2 text-xs text-muted-foreground">Definite imputability needs the pathogen in the component, the donor, a co-component or a co-recipient, no other exposure identified, and either evidence the recipient was clear beforehand or related strains at p&lt;0.05.</p>
    </Frame>
  );
}

/* ───────────────────────── 10. premed-evidence ───────────────────────── */

interface Trial { l: string; sub: string; rr: number; lo: number; hi: number; hue: number; grade: string }
const TRIALS: Trial[] = [
  { l: 'Febrile reactions', sub: 'Kennedy 2008: acetaminophen 500 mg with diphenhydramine 25 mg, 30 min before, against placebo; 334 randomised, 315 analysed', rr: 0.52, lo: 0.22, hi: 1.26, hue: 40, grade: 'GRADE low' },
  { l: 'Allergic reactions', sub: 'Kennedy 2008, same trial', rr: 1.46, lo: 0.78, hi: 2.73, hue: 50, grade: 'GRADE very low' },
  { l: 'Febrile reactions', sub: 'Wang 2002', rr: 1.77, lo: 0.57, hi: 5.49, hue: 40, grade: 'GRADE low' },
];

function PremedEvidence() {
  const [show, setShow] = useState<number | null>(0);
  const W = 340; const L = 110; const R = 12;
  const lo = Math.log10(0.15); const hi = Math.log10(6);
  const sx = (v: number) => L + ((Math.log10(Math.max(0.05, v)) - lo) / (hi - lo)) * (W - L - R);
  const ticks = [0.25, 0.5, 1, 2, 4];

  return (
    <Frame id="premed-evidence" title="Does premedication work?" sub="Three randomised trials, 462 participants, no pooled estimate. Tap a row." src={['ra-premed', 'ra-bsh']}>
      <svg viewBox={`0 0 ${W} ${34 + TRIALS.length * 34}`} className="h-auto w-full" role="img" aria-label="Forest plot of premedication trials">
        <title>{'Relative risk with 95% confidence interval for each premedication outcome'}</title>
        <g className="text-muted-foreground" fontSize={9}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={sx(t)} x2={sx(t)} y1={10} y2={14 + TRIALS.length * 34} stroke="currentColor" strokeOpacity={t === 1 ? 0.55 : 0.15} strokeDasharray={t === 1 ? undefined : '3 3'} />
              <text x={sx(t)} y={24 + TRIALS.length * 34} textAnchor="middle" fill="currentColor">{t}</text>
            </g>
          ))}
          <text x={(L + W - R) / 2} y={34 + TRIALS.length * 34} textAnchor="middle" fill="currentColor">relative risk (log scale)</text>
        </g>
        {TRIALS.map((t, k) => {
          const y = 28 + k * 34;
          const on = show === k;
          return (
            <g key={`${t.l}-${t.sub}`} onClick={() => setShow(on ? null : k)} style={{ cursor: 'pointer' }}>
              <title>{`${t.l}, ${t.sub}: relative risk ${t.rr} (95% CI ${t.lo} to ${t.hi})`}</title>
              <rect x={0} y={y - 14} width={W} height={28} fill={on ? `hsl(${t.hue} 70% 50% / .1)` : 'transparent'} />
              <text x={4} y={y + 3} fontSize={10} fontWeight={on ? 700 : 500} fill="currentColor">{t.l}</text>
              <line x1={sx(t.lo)} x2={sx(t.hi)} y1={y} y2={y} stroke={`hsl(${t.hue} 65% 42%)`} strokeWidth={2} />
              <line x1={sx(t.lo)} x2={sx(t.lo)} y1={y - 5} y2={y + 5} stroke={`hsl(${t.hue} 65% 42%)`} strokeWidth={2} />
              <line x1={sx(t.hi)} x2={sx(t.hi)} y1={y - 5} y2={y + 5} stroke={`hsl(${t.hue} 65% 42%)`} strokeWidth={2} />
              <rect x={sx(t.rr) - 5} y={y - 5} width={10} height={10} fill={`hsl(${t.hue} 70% 45%)`} />
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap gap-1.5">
        {TRIALS.map((t, k) => <button key={`b${k}`} type="button" aria-pressed={show === k} onClick={() => setShow(show === k ? null : k)} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium', show === k ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>{t.l} {k === 2 ? '(Wang)' : '(Kennedy)'}</button>)}
      </div>
      {show !== null && (
        <div className="mt-2 rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite">
          <div className="font-semibold">{TRIALS[show].l}: relative risk {TRIALS[show].rr} (95% CI {TRIALS[show].lo} to {TRIALS[show].hi})</div>
          <div className="mt-1 text-muted-foreground">{TRIALS[show].sub}. {TRIALS[show].grade}.</div>
          <div className="mt-1">The interval crosses 1, so no effect is demonstrated. A point estimate of {TRIALS[show].rr} is not a reduction when the interval runs to {TRIALS[show].hi}.</div>
        </div>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Trials" value="3" />
        <Stat label="Participants" value="462" />
        <Stat label="Pooled estimate" value="none" />
        <Stat label="Benefit shown" value="no" tone="hsl(0 72% 45%)" />
      </div>
      <div className="mt-3"><Verdict tone="info" title="What to do instead">
        Leukoreduction had already removed the mechanism before the unit reached the patient: universal leukoreduction cut febrile reactions to red cells from 0.37% to 0.19% of units (p=0.0008) and left allergic reactions unchanged. For recurrent febrile reactions BSH suggests a trial of oral acetaminophen 1 h before, and finds no evidence for routine antihistamines or steroids. For recurrent allergic reactions, plasma reduction has randomised support and washing has observational support.
      </Verdict></div>
    </Frame>
  );
}

/* ───────────────────────── 11. allergy-engine ───────────────────────── */

const SKIN_CYCLE: Skin[] = ['none', 'local', 'general', 'angioedema'];
const AIR_CYCLE: Airway[] = ['none', 'wheeze', 'stridor'];
const SKIN_WORD: Record<Skin, string> = { none: 'no rash', local: 'localized urticaria', general: 'generalized urticaria', angioedema: 'angioedema of lips, tongue or uvula' };
const AIR_WORD: Record<Airway, string> = { none: 'airway clear', wheeze: 'wheeze or bronchospasm', stridor: 'stridor or laryngeal edema' };

function AllergyEngine() {
  const [skin, setSkin] = useState<Skin>('general');
  const [airway, setAirway] = useState<Airway>('wheeze');
  const [gi, setGi] = useState(false);
  const [weight, setWeight] = useState(70);
  const [age, setAge] = useState(34);
  const [sbp, setSbp] = useState(104);
  const [base, setBase] = useState(126);
  const [product, setProduct] = useState<Product>('plt');

  const low = lowSbpForAge(age);
  const hypotensive = sbp < low || (base > 0 && (base - sbp) / base > 0.3);
  const systems = [skin !== 'none', airway !== 'none' || hypotensive, gi].filter(Boolean).length;
  const anaphylaxis = (skin !== 'none' || gi) && (airway !== 'none' || hypotensive);
  const twoFeatures = [skin === 'general' || skin === 'angioedema', airway !== 'none', hypotensive, gi].filter(Boolean).length >= 2;
  const grade = anaphylaxis ? 'anaphylaxis' : twoFeatures ? 'definitive allergic reaction' : skin !== 'none' || gi ? 'probable allergic reaction' : 'no allergic criteria met';
  const mildOnly = skin === 'local' && airway === 'none' && !gi && !hypotensive;
  const us = epiUS(weight, age);
  const uk = epiUK(age);

  const zone = (on: boolean, hue: number) => ({ fill: on ? `hsl(${hue} 75% 50% / .35)` : 'hsl(var(--muted-foreground) / .08)', stroke: on ? `hsl(${hue} 70% 42%)` : 'currentColor' });
  const zSkin = zone(skin !== 'none', 50); const zAir = zone(airway !== 'none', 190); const zGi = zone(gi, 110); const zBp = zone(hypotensive, 280);

  return (
    <Frame id="allergy-engine" title="Allergy engine" sub="Tap a region to cycle its findings. One system is an allergic reaction; a second system, with airway, circulation or gut in it, is anaphylaxis." src={['ra-nhsn', 'ra-anaph23', 'ra-bsh']}>
      <Presets items={[
        { l: 'Hives only', v: { skin: 'local' as Skin, airway: 'none' as Airway, gi: false, sbp: 122, base: 126, age: 34, weight: 70, product: 'plt' as Product } },
        { l: 'Hives and wheeze', v: { skin: 'general' as Skin, airway: 'wheeze' as Airway, gi: false, sbp: 104, base: 126, age: 34, weight: 70, product: 'plt' as Product } },
        { l: 'Full anaphylaxis', v: { skin: 'angioedema' as Skin, airway: 'stridor' as Airway, gi: true, sbp: 74, base: 128, age: 42, weight: 85, product: 'plasma' as Product } },
        { l: 'Child, 24 kg', v: { skin: 'general' as Skin, airway: 'none' as Airway, gi: true, sbp: 78, base: 104, age: 7, weight: 24, product: 'plt' as Product } },
        { l: 'Gut only', v: { skin: 'none' as Skin, airway: 'none' as Airway, gi: true, sbp: 118, base: 122, age: 50, weight: 72, product: 'plasma' as Product } },
      ]} onPick={(v) => { setSkin(v.skin); setAirway(v.airway); setGi(v.gi); setSbp(v.sbp); setBase(v.base); setAge(v.age); setWeight(v.weight); setProduct(v.product); }} />

      <div className="mt-3 grid gap-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
        <svg viewBox="0 0 150 230" className="h-auto w-full max-w-[11rem]" role="img" aria-label="Tap a body region to record findings">
          <title>{'Body map: skin, airway, circulation and gut findings'}</title>
          <g stroke="currentColor" strokeOpacity={0.25} fill="hsl(var(--muted-foreground) / .07)">
            <circle cx={75} cy={28} r={20} />
            <rect x={53} y={50} width={44} height={74} rx={12} />
            <rect x={30} y={54} width={18} height={66} rx={9} />
            <rect x={102} y={54} width={18} height={66} rx={9} />
            <rect x={56} y={126} width={17} height={86} rx={8} />
            <rect x={77} y={126} width={17} height={86} rx={8} />
          </g>
          <g strokeWidth={1.6}>
            <g onClick={() => setAirway(AIR_CYCLE[(AIR_CYCLE.indexOf(airway) + 1) % 3])} style={{ cursor: 'pointer' }} role="button" aria-label={`Airway: ${AIR_WORD[airway]}. Tap to change`} tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setAirway(AIR_CYCLE[(AIR_CYCLE.indexOf(airway) + 1) % 3]); }}>
              <title>{`Airway: ${AIR_WORD[airway]}`}</title>
              <rect x={55} y={52} width={40} height={30} rx={8} fill={zAir.fill} stroke={zAir.stroke} />
              <text x={75} y={71} fontSize={9} fontWeight={700} textAnchor="middle" fill="currentColor">airway</text>
            </g>
            <g onClick={() => setSkin(SKIN_CYCLE[(SKIN_CYCLE.indexOf(skin) + 1) % 4])} style={{ cursor: 'pointer' }} role="button" aria-label={`Skin: ${SKIN_WORD[skin]}. Tap to change`} tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSkin(SKIN_CYCLE[(SKIN_CYCLE.indexOf(skin) + 1) % 4]); }}>
              <title>{`Skin: ${SKIN_WORD[skin]}`}</title>
              <rect x={28} y={54} width={22} height={66} rx={9} fill={zSkin.fill} stroke={zSkin.stroke} />
              <rect x={100} y={54} width={22} height={66} rx={9} fill={zSkin.fill} stroke={zSkin.stroke} />
              {skin === 'angioedema' && <circle cx={75} cy={36} r={11} fill={zSkin.fill} stroke={zSkin.stroke} />}
              <text x={39} y={92} fontSize={8} fontWeight={700} textAnchor="middle" fill="currentColor">skin</text>
            </g>
            <g onClick={() => setGi(!gi)} style={{ cursor: 'pointer' }} role="button" aria-label={`Gut: ${gi ? 'nausea, vomiting or abdominal pain' : 'no gut symptoms'}. Tap to change`} tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setGi(!gi); }}>
              <title>{`Gut: ${gi ? 'nausea, vomiting or abdominal pain' : 'no gut symptoms'}`}</title>
              <rect x={55} y={88} width={40} height={32} rx={8} fill={zGi.fill} stroke={zGi.stroke} />
              <text x={75} y={107} fontSize={9} fontWeight={700} textAnchor="middle" fill="currentColor">gut</text>
            </g>
            <g>
              <title>{`Circulation: systolic ${sbp} mmHg against a ${low} mmHg threshold for this age`}</title>
              <rect x={30} y={130} width={90} height={24} rx={8} fill={zBp.fill} stroke={zBp.stroke} />
              <text x={75} y={146} fontSize={9} fontWeight={700} textAnchor="middle" fill="currentColor">{sbp} mmHg</text>
            </g>
          </g>
        </svg>

        <div className="grid min-w-0 gap-3">
          <Segmented label="Skin" value={skin} options={SKIN_CYCLE.map((v) => ({ v, l: v === 'none' ? 'none' : v === 'local' ? 'local' : v === 'general' ? 'general' : 'angioedema' }))} onChange={setSkin} />
          <Segmented label="Airway" value={airway} options={AIR_CYCLE.map((v) => ({ v, l: v === 'none' ? 'clear' : v }))} onChange={setAirway} />
          <Toggle label="Nausea, vomiting or abdominal pain" on={gi} onChange={setGi} />
          <Slider label="Systolic now" value={sbp} min={30} max={200} step={2} unit=" mmHg" onChange={setSbp} hint={`Low for this age: below ${low} mmHg, or a fall of more than 30% from baseline`} />
          <Slider label="Systolic before" value={base} min={50} max={210} step={2} unit=" mmHg" onChange={setBase} />
          <Slider label="Age" value={age} min={0} max={90} unit=" y" onChange={setAge} />
          <Slider label="Weight" value={weight} min={3} max={140} unit=" kg" onChange={setWeight} />
          <Segmented label="Component" value={product} options={PRODUCTS.slice(0, 3)} onChange={setProduct} />
        </div>
      </div>

      <div className="mt-3" aria-live="polite">
        <Verdict tone={anaphylaxis ? 'stop' : twoFeatures ? 'warn' : mildOnly ? 'ok' : 'info'} title={`${grade}${systems ? `: ${systems} organ system${systems > 1 ? 's' : ''} involved` : ''}`}>
          <Row k="Findings">{[SKIN_WORD[skin], AIR_WORD[airway], gi ? 'gut symptoms' : null, hypotensive ? `systolic ${sbp} mmHg, below the ${low} mmHg mark for this age` : null].filter(Boolean).join('; ')}</Row>
          <Row k="Restart?">{mildOnly ? 'Yes: pruritus or rash alone may be continued with an antihistamine, a slower rate and direct observation.' : 'No. Anything beyond localized urticaria takes the unit down for good.'}</Row>
          {(anaphylaxis || airway !== 'none') && <Row k="Epinephrine">US: {us.mg} mg intramuscularly ({us.mL1000} mL of 1:1000) into the anterolateral thigh. {us.note}. UK band: {uk.mg} mg ({uk.note}), repeated every 5 minutes. First-line: do not give the antihistamine first.</Row>}
          {(anaphylaxis || twoFeatures) && <Row k="Samples">Mast cell tryptase immediately, at 3 h and at 24 h, resuscitation first. A rise is at least 20% plus 2 ng/mL above the patient baseline.</Row>}
          {anaphylaxis && <Row k="Also">IgA with anti-IgA, after one anaphylactic reaction with absent or very low IgA, or after two or more severe allergic reactions.</Row>}
          <Row k="Next unit">{anaphylaxis ? `Washed ${PRODUCT_LABEL[product].toLowerCase()}, epinephrine at the bedside, and a written plan in the record. Components from IgA-deficient donors if anti-IgA is confirmed.` : twoFeatures ? `Plasma-reduced or additive-solution ${PRODUCT_LABEL[product].toLowerCase()}, washed if reactions continue.` : mildOnly ? 'No change to the component, and no routine antihistamine or steroid: there is no evidence of benefit.' : 'No component change indicated on these findings.'}</Row>
        </Verdict>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 12. hypotension-check ───────────────────────── */

function HypotensionCheck() {
  const [age, setAge] = useState(76);
  const [weight, setWeight] = useState(82);
  const [base, setBase] = useState(142);
  const [sbp, setSbp] = useState(76);
  const [minutes, setMinutes] = useState(8);
  const [ace, setAce] = useState(true);
  const [filter, setFilter] = useState(true);
  const [apheresis, setApheresis] = useState(false);
  const [fever, setFever] = useState(false);
  const [rash, setRash] = useState(false);
  const [hemolysis, setHemolysis] = useState(false);

  const h = hypoCall(age, weight, base, sbp);
  const inWindow = minutes <= 60;
  const competing = [fever && 'fever or rigors', rash && 'allergic features', hemolysis && 'visible hemolysis'].filter(Boolean) as string[];
  const meets = h.meets && inWindow && !competing.length;
  const mech = [ace && 'an ACE inhibitor, so bradykinin is not broken down at the usual rate', filter && 'a bedside leukoreduction filter, whose negatively charged surface generates bradykinin', apheresis && 'an apheresis circuit, the same charged-surface mechanism'].filter(Boolean) as string[];
  const target = h.band === 'adult' ? 30 : Math.round(base * 0.25);

  return (
    <Frame id="hypotension-check" title="Hypotensive reaction: is the criterion met?" sub="Three different rules by age, a one-hour window, and a category defined by exclusion." src={['ra-nhsn', 'ra-bsh']}>
      <Presets items={[
        { l: 'Adult on an ACE inhibitor', v: { age: 76, weight: 82, base: 142, sbp: 76, minutes: 8, ace: true, filter: true, apheresis: false, fever: false, rash: false, hemolysis: false } },
        { l: 'Adult, fall too small', v: { age: 55, weight: 80, base: 130, sbp: 95, minutes: 10, ace: false, filter: false, apheresis: false, fever: false, rash: false, hemolysis: false } },
        { l: 'Child, 14 years', v: { age: 14, weight: 48, base: 112, sbp: 78, minutes: 7, ace: true, filter: true, apheresis: false, fever: false, rash: false, hemolysis: false } },
        { l: 'Infant, 6 kg', v: { age: 0.5, weight: 6, base: 80, sbp: 62, minutes: 20, ace: false, filter: false, apheresis: false, fever: false, rash: false, hemolysis: false } },
        { l: 'Hypotension with fever', v: { age: 60, weight: 75, base: 136, sbp: 72, minutes: 15, ace: false, filter: false, apheresis: false, fever: true, rash: false, hemolysis: false } },
      ]} onPick={(v) => { setAge(v.age); setWeight(v.weight); setBase(v.base); setSbp(v.sbp); setMinutes(v.minutes); setAce(v.ace); setFilter(v.filter); setApheresis(v.apheresis); setFever(v.fever); setRash(v.rash); setHemolysis(v.hemolysis); }} />

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Age" value={age} min={0} max={95} step={age < 2 ? 0.1 : 1} unit=" y" onChange={setAge} hint={`Rule in force: ${h.rule}`} />
        <Slider label="Weight" value={weight} min={2} max={140} unit=" kg" onChange={setWeight} />
        <Slider label="Systolic before" value={base} min={50} max={210} step={2} unit=" mmHg" onChange={setBase} />
        <Slider label="Systolic now" value={sbp} min={25} max={200} step={2} unit=" mmHg" onChange={setSbp} />
        <Slider label="Minutes from start to onset" value={minutes} min={0} max={180} step={1} unit=" min" onChange={setMinutes} hint="The window closes at 60 minutes from cessation" />
        <Toggle label="On an ACE inhibitor" on={ace} onChange={setAce} />
        <Toggle label="Bedside leukoreduction filter" on={filter} onChange={setFilter} />
        <Toggle label="Apheresis circuit" on={apheresis} onChange={setApheresis} />
        <Toggle label="Fever or rigors" on={fever} onChange={setFever} />
        <Toggle label="Rash, wheeze or angioedema" on={rash} onChange={setRash} />
        <Toggle label="Visible hemolysis" on={hemolysis} onChange={setHemolysis} />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Fall" value={`${h.drop} mmHg`} />
        <Stat label="Fall, as a share" value={`${h.pctDrop}%`} />
        <Stat label="Needed here" value={h.band === 'adult' ? '30 mmHg and 80 mmHg' : `>${target} mmHg (25%)`} />
        <Stat label="Age band" value={h.band} tone="hsl(280 60% 50%)" />
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <RuleBar label="Systolic fall" value={h.drop} max={Math.max(40, base - 20)} mark={target} markLabel={h.rule} hue={280} unit=" mmHg" />
        <RuleBar label="Minutes to onset" value={minutes} max={180} mark={60} markLabel="1 h window from cessation" hue={200} unit=" min" />
      </div>

      <div className="mt-3" aria-live="polite"><Verdict tone={meets ? 'stop' : competing.length ? 'warn' : 'info'} title={meets ? 'Hypotensive transfusion reaction: the criterion is met' : competing.length ? 'The blood pressure rule may be met, but the category is excluded' : 'The criterion is not met'}>
        <Row k="Blood pressure">{h.why}</Row>
        <Row k="Window">{inWindow ? `Onset at ${minutes} min is inside the 1 h window` : `Onset at ${minutes} min is beyond the 1 h window, so the category cannot be used`}</Row>
        {!!competing.length && <Row k="Excluded by">{competing.join(', ')}: every other reaction that presents with hypotension has to be excluded first.</Row>}
        {!!mech.length && <Row k="Mechanism">The patient has {mech.join(', and ')}.</Row>}
        <Row k="Next unit">{ace ? 'Stop the ACE inhibitor before the transfusion where that is clinically safe. ' : ''}{filter ? 'Use a pre-storage leukoreduced component instead of a bedside filter. ' : ''}Give a trial of washed red cells or platelets for unexplained hypotensive reactions.</Row>
      </Verdict></div>
    </Frame>
  );
}

/* ───────────────────────── 13. next-unit ───────────────────────── */

const HISTORIES: History[] = ['mildAllergic', 'recurrentAllergic', 'anaphylaxis', 'igaAnaphylaxis', 'febrile', 'recurrentFebrile', 'hypotensive'];
const HIST_LABEL: Record<History, string> = {
  mildAllergic: 'One mild urticarial reaction', recurrentAllergic: 'Repeated allergic reactions', anaphylaxis: 'Anaphylaxis, IgA unknown',
  igaAnaphylaxis: 'Anaphylaxis with IgA deficiency and anti-IgA', febrile: 'One febrile reaction', recurrentFebrile: 'Repeated febrile reactions', hypotensive: 'Unexplained hypotensive reaction',
};
const STRENGTH_TONE: Record<string, string> = {
  'one small randomised trial': 'hsl(140 60% 40%)', 'before-and-after study': 'hsl(140 50% 42%)', observational: 'hsl(40 75% 42%)',
  guideline: 'hsl(210 65% 45%)', 'guideline, low certainty': 'hsl(210 45% 48%)', 'no evidence of benefit': 'hsl(0 65% 45%)', 'low to very low certainty': 'hsl(0 60% 48%)',
};

function NextUnit() {
  const [h, setH] = useState<History>('recurrentAllergic');
  const [product, setProduct] = useState<Product>('plt');
  const plan = nextUnitPlan(h, product);

  return (
    <Frame id="next-unit" title="What to order next time" sub="A reaction history turns into a component plan, with the strength of the evidence behind each step." src={['ra-bsh', 'ra-hirayama', 'ra-ajcp25', 'ra-premed', 'ra-king04', 'ra-cbs-iga']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented label="Component" value={product} options={PRODUCTS.slice(0, 3)} onChange={setProduct} />
        <div>
          <div className="mb-1 text-sm font-medium">Reaction history</div>
          <div className="flex flex-wrap gap-1.5">
            {HISTORIES.map((x) => (
              <button key={x} type="button" aria-pressed={h === x} onClick={() => setH(x)}
                className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition', h === x ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>{HIST_LABEL[x]}</button>
            ))}
          </div>
        </div>
      </div>

      <ol className="mt-3 space-y-2" aria-live="polite">
        {plan.map((p, k) => (
          <li key={p.step} className="rounded-xl border p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold">{k + 1}. {p.step}</span>
              <span className="rounded-full px-2 py-0.5 text-xs font-semibold text-white" style={{ background: STRENGTH_TONE[p.strength] ?? 'hsl(210 10% 45%)' }}>{p.strength}</span>
            </div>
            <div className="mt-1 text-sm text-muted-foreground">{p.why}</div>
          </li>
        ))}
      </ol>

      <div className="mt-3"><Verdict tone="info" title="What is not on the list">
        Routine antihistamine or steroid premedication: three trials in 462 participants showed no benefit, and BSH finds no evidence for it. Irradiation, which prevents graft-versus-host disease and raises supernatant potassium. Further leukoreduction of a component that is already leukoreduced before storage. For a patient with IgA deficiency and anti-IgA, nothing on this list may hold up an urgent life-saving transfusion.
      </Verdict></div>
    </Frame>
  );
}

export const TOOLS_RXA: Record<string, () => ReactElement> = {
  'reaction-engine': () => <ReactionEngine />,
  'first-hour': () => <FirstHour />,
  'three-checks': () => <ThreeChecks />,
  'rate-wall': () => <RateWall />,
  'ahtr-sim': () => <AhtrSim />,
  'lab-evolution': () => <LabEvolution />,
  'hemolysis-cause': () => <HemolysisCause />,
  'fever-split': () => <FeverSplitTool />,
  'culture-board': () => <CultureBoard />,
  'premed-evidence': () => <PremedEvidence />,
  'allergy-engine': () => <AllergyEngine />,
  'hypotension-check': () => <HypotensionCheck />,
  'next-unit': () => <NextUnit />,
};
