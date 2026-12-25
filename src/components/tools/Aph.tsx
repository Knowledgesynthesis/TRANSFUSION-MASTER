/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Pause, Play, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Cite } from '@/components/ui/Cite';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import { Sorter, Tree } from './Kit';
import {
  MOLECULES, cd34Collection, citrateWatch, clamp, findIndications, fluidChoice,
  leukoCheck, plasmicScore, rbcExchange, removalSeries, round, sessionsToTarget, tpeCircuit, ttpCourse,
  type CitSymptom, type FluidCase, type Indication, type LeukDisease, type LeukSymptom, type Molecule,
  type Organ, type RceMode, type Separator, type Sex, type Tone,
} from '@/lib/clinical/aph';

/* ───────────────────────── shared pieces ───────────────────────── */

const HUE = { plasma: 48, cell: 0, fluid: 205, cit: 280, good: 150, warn: 35, bad: 0 } as const;
const toneHue: Record<Tone, number> = { ok: 150, warn: 35, stop: 0, info: 205 };

function Presets({ items }: { items: { l: string; v: () => void }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Presets:</span>
      {items.map((p) => (
        <button key={p.l} type="button" onClick={p.v} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">
          {p.l}
        </button>
      ))}
    </div>
  );
}

function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2 border-b py-1.5 text-sm last:border-0">
      <span className="text-muted-foreground">{k}</span>
      <span className="min-w-0">{children}</span>
    </div>
  );
}

function Why({ lines }: { lines: string[] }) {
  return (
    <ul className="mt-2 space-y-1.5 text-sm" aria-live="polite">
      {lines.map((l, i) => (
        <li key={i} className="flex gap-2">
          <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/60" />
          <span className="min-w-0">{l}</span>
        </li>
      ))}
    </ul>
  );
}

/** rAF phase 0..1: stops on unmount, idles while the tab is hidden, starts paused under reduced motion. */
function usePhase(speed = 0.25) {
  const reduced = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [playing, setPlaying] = useState(!reduced);
  const [phase, setPhase] = useState(0);
  const raf = useRef(0);
  const last = useRef(0);
  useEffect(() => {
    if (!playing) return undefined;
    const step = (t: number) => {
      if (document.hidden) { last.current = t; raf.current = requestAnimationFrame(step); return; }
      const dt = last.current ? (t - last.current) / 1000 : 0;
      last.current = t;
      setPhase((p) => (p + dt * speed) % 1);
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf.current); last.current = 0; };
  }, [playing, speed]);
  return { phase, playing, setPlaying };
}

type Pt = [number, number];
function ptAt(pts: Pt[], t: number): Pt {
  if (pts.length < 2) return pts[0] ?? [0, 0];
  const segs = pts.length - 1;
  const u = clamp(t, 0, 0.9999) * segs;
  const i = Math.floor(u);
  const f = u - i;
  const a = pts[i];
  const b = pts[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}
const poly = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ');

/* ───────────────────────── 1. tpe-circuit ───────────────────────── */

const DRAW: Pt[] = [[40, 150], [95, 150], [120, 120], [150, 100]];
const PLASMA_LINE: Pt[] = [[196, 92], [250, 80], [300, 80], [300, 50]];
const RETURN_LINE: Pt[] = [[196, 118], [240, 150], [300, 170], [300, 196], [150, 212], [60, 196], [40, 170]];
const FLUID_IN: Pt[] = [[120, 34], [120, 118], [150, 138], [196, 130]];

function TpeCircuit() {
  const [sex, setSex] = useState<Sex>('male');
  const [heightCm, setHeightCm] = useState(175);
  const [weightKg, setWeightKg] = useState(70);
  const [hct, setHct] = useState(40);
  const [pv, setPv] = useState(1);
  const [inletFlow, setInletFlow] = useState(60);
  const [acRatio, setAcRatio] = useState(12);
  const [separator, setSeparator] = useState<Separator>('centrifugal');
  const { phase, playing, setPlaying } = usePhase(0.3);

  const o = useMemo(() => tpeCircuit({ sex, heightCm, weightKg, hct: hct / 100, pv, inletFlow, acRatio, separator }),
    [sex, heightCm, weightKg, hct, pv, inletFlow, acRatio, separator]);

  const dots = [0, 0.25, 0.5, 0.75];
  const primeTone: Tone = o.prime === 'required' ? 'stop' : o.prime === 'consider' ? 'warn' : 'ok';
  const citTone: Tone = o.citrateRate > 1.8 ? 'stop' : o.citrateRate > 1 ? 'warn' : 'ok';

  return (
    <Frame
      id="tpe-circuit"
      title="The plasma exchange circuit"
      sub="Set the patient and the machine. The drawing runs the blood; the numbers are the prescription."
      src={['ap-williams', 'ap-citrate', 'ap-peds', 'ap-nadler']}
    >
      <Presets items={[
        { l: '70 kg adult, 1 volume', v: () => { setSex('male'); setHeightCm(175); setWeightKg(70); setHct(40); setPv(1); setInletFlow(60); setAcRatio(12); setSeparator('centrifugal'); } },
        { l: 'Anaemic 55 kg woman, 1.5 volumes', v: () => { setSex('female'); setHeightCm(162); setWeightKg(55); setHct(24); setPv(1.5); setInletFlow(50); setAcRatio(13); setSeparator('centrifugal'); } },
        { l: '10 kg child', v: () => { setSex('female'); setHeightCm(75); setWeightKg(10); setHct(28); setPv(1); setInletFlow(15); setAcRatio(14); setSeparator('centrifugal'); } },
        { l: 'Membrane separator', v: () => { setSex('male'); setHeightCm(178); setWeightKg(82); setHct(36); setPv(1); setInletFlow(140); setAcRatio(12); setSeparator('membrane'); } },
      ]} />

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Segmented label="Sex (for the Nadler equation)" value={sex} onChange={setSex} options={[{ v: 'male', l: 'Male' }, { v: 'female', l: 'Female' }]} />
          <Slider label="Height" value={heightCm} min={50} max={200} unit=" cm" onChange={setHeightCm} />
          <Slider label="Weight" value={weightKg} min={5} max={140} unit=" kg" onChange={setWeightKg} />
          <Slider label="Haematocrit" value={hct} min={15} max={55} unit="%" onChange={setHct} hint="A lower haematocrit leaves a larger plasma volume for the same body size." />
          <Slider label="Plasma volumes to exchange" value={pv} min={0.5} max={2} step={0.1} onChange={setPv} accent={`hsl(${HUE.plasma} 70% 45%)`} />
          <Slider label="Inlet (whole blood) flow" value={inletFlow} min={10} max={150} unit=" mL/min" onChange={setInletFlow} />
          <Slider label="Inlet-to-anticoagulant ratio" value={acRatio} min={6} max={20} unit=":1" onChange={setAcRatio} hint="A larger number means LESS citrate per unit of blood drawn." />
          <Segmented label="Separator" value={separator} onChange={setSeparator} options={[{ v: 'centrifugal', l: 'Centrifugal' }, { v: 'membrane', l: 'Membrane' }]} />
        </div>

        <div className="min-w-0">
          <svg viewBox="0 0 340 230" className="h-auto w-full" role="img" aria-label="Plasma exchange circuit: blood drawn from the patient, separated, plasma discarded and replacement fluid returned">
            <title>{`Plasma exchange circuit at ${inletFlow} mL per minute with a ${acRatio} to 1 anticoagulant ratio`}</title>
            <g className="text-muted-foreground">
              <ellipse cx={24} cy={160} rx={16} ry={30} fill="currentColor" fillOpacity={0.14} stroke="currentColor" strokeOpacity={0.5} />
              <text x={24} y={206} textAnchor="middle" fontSize={9} fill="currentColor">Patient</text>
            </g>
            <path d={poly(DRAW)} fill="none" stroke={`hsl(${HUE.cell} 70% 45%)`} strokeWidth={5} strokeLinecap="round" />
            <path d={poly(PLASMA_LINE)} fill="none" stroke={`hsl(${HUE.plasma} 75% 45%)`} strokeWidth={4} strokeLinecap="round" />
            <path d={poly(RETURN_LINE)} fill="none" stroke={`hsl(${HUE.cell} 55% 58%)`} strokeWidth={5} strokeLinecap="round" />
            <path d={poly(FLUID_IN)} fill="none" stroke={`hsl(${HUE.fluid} 70% 50%)`} strokeWidth={3.5} strokeLinecap="round" strokeDasharray="6 4" />
            {separator === 'centrifugal' ? (
              <g>
                <ellipse cx={173} cy={105} rx={26} ry={30} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={2} className="text-muted-foreground" />
                <path d="M151,105 a22,26 0 0 1 44,0 Z" fill={`hsl(${HUE.plasma} 75% 50% / .5)`} />
                <path d="M151,105 a22,26 0 0 0 44,0 Z" fill={`hsl(${HUE.cell} 65% 45% / .5)`} />
                <text x={173} y={150} textAnchor="middle" fontSize={8} className="text-muted-foreground" fill="currentColor">bowl, split by density</text>
              </g>
            ) : (
              <g>
                <rect x={150} y={78} width={46} height={54} rx={5} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={2} className="text-muted-foreground" />
                {[0, 1, 2, 3, 4].map((k) => <line key={k} x1={154} x2={192} y1={86 + k * 10} y2={86 + k * 10} stroke={`hsl(${HUE.plasma} 70% 50% / .6)`} strokeWidth={2} />)}
                <text x={173} y={150} textAnchor="middle" fontSize={8} className="text-muted-foreground" fill="currentColor">filter, split by size</text>
              </g>
            )}
            <g className="text-muted-foreground">
              <rect x={286} y={16} width={28} height={34} rx={4} fill={`hsl(${HUE.plasma} 75% 50% / .25)`} stroke="currentColor" strokeOpacity={0.5} />
              <text x={300} y={12} textAnchor="middle" fontSize={8} fill="currentColor">waste plasma</text>
              <rect x={106} y={8} width={28} height={26} rx={4} fill={`hsl(${HUE.fluid} 70% 50% / .25)`} stroke="currentColor" strokeOpacity={0.5} />
              <text x={120} y={5} textAnchor="middle" fontSize={8} fill="currentColor">replacement</text>
            </g>
            {dots.map((d) => {
              const t = (phase + d) % 1;
              const a = ptAt(DRAW, t);
              const b = ptAt(RETURN_LINE, t);
              const c = ptAt(PLASMA_LINE, t);
              const f = ptAt(FLUID_IN, t);
              return (
                <g key={d}>
                  <circle cx={a[0]} cy={a[1]} r={3.4} fill={`hsl(${HUE.cell} 70% 45%)`} />
                  <circle cx={b[0]} cy={b[1]} r={3.4} fill={`hsl(${HUE.cell} 55% 58%)`} />
                  <circle cx={c[0]} cy={c[1]} r={2.8} fill={`hsl(${HUE.plasma} 80% 50%)`} />
                  <circle cx={f[0]} cy={f[1]} r={2.6} fill={`hsl(${HUE.fluid} 75% 50%)`} />
                </g>
              );
            })}
            <text x={68} y={142} fontSize={8} className="text-muted-foreground" fill="currentColor">draw</text>
            <text x={248} y={194} fontSize={8} className="text-muted-foreground" fill="currentColor">return</text>
          </svg>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full" style={{ background: `hsl(${HUE.cell} 70% 45%)` }} />red cells</span>
              <span className="inline-flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full" style={{ background: `hsl(${HUE.plasma} 80% 50%)` }} />plasma, discarded</span>
              <span className="inline-flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full" style={{ background: `hsl(${HUE.fluid} 75% 50%)` }} />replacement fluid</span>
            </div>
            <Button variant="outline" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause the circuit animation' : 'Play the circuit animation'}>
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{playing ? 'Pause' : 'Play'}
            </Button>
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Blood volume" value={`${o.bvMl} mL`} />
        <Stat label="Plasma volume" value={`${o.epvMl} mL`} />
        <Stat label="Volume to exchange" value={`${o.exchangeMl} mL`} tone={`hsl(${HUE.plasma} 70% 38%)`} />
        <Stat label="Run time" value={`${o.minutes} min`} />
        <Stat label="Target removed" value={`${o.removed}%`} />
        <Stat label="Citrate load" value={`${o.citrateRate} mg/kg/min`} tone={`hsl(${toneHue[citTone]} 70% 42%)`} />
        <Stat label="Anticoagulant used" value={`${o.acMl} mL`} />
        <Stat label="Circuit share" value={`${o.ecvPct}%`} tone={`hsl(${toneHue[primeTone]} 70% 42%)`} />
      </div>

      <div className="mt-3 space-y-2">
        <Verdict tone={primeTone} title={o.prime === 'required' ? 'Prime the circuit with red cells' : o.prime === 'consider' ? 'Consider a red cell prime' : 'No prime needed'}>
          {o.primeWhy}
        </Verdict>
        <div className="rounded-xl bg-muted/60 p-3 text-sm">
          <Row k="Blood volume">{o.bvMethod}. The bedside 0.065 L/kg rule gives a plasma volume of {o.bedsideMl} mL against {o.epvMl} mL here.</Row>
          <Row k="Dose">{pv.toFixed(1)} plasma volumes leaves {o.remaining}% of an intravascular target and removes {o.removed}%. Two volumes would leave 13.5%: the third adds only 9%.</Row>
          <Row k="Plasma rate">{o.plasmaRate} mL/min, from {inletFlow} mL/min at a haematocrit of {hct}% with {separator === 'centrifugal' ? '80%' : '30%'} plasma extraction. {separator === 'membrane' ? 'A membrane filter takes only about 30%, so 3 to 4 blood volumes must pass through it and the run is long.' : 'A centrifuge takes about 80% of the plasma presented.'}</Row>
          <Row k="Citrate">{o.acFlow} mL/min of ACD-A at 21.3 mg/mL in {weightKg} kg is {o.citrateRate} mg/kg/min. A load of 1 to 1.8 mg/kg/min lowers ionised calcium by 25 to 35%.</Row>
          <Row k="Replacement">{o.exchangeMl} mL, about {o.albuminG} g of albumin if 5% albumin is used throughout.</Row>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 2. removal-curve ───────────────────────── */

function RemovalCurve() {
  const [molecule, setMolecule] = useState<Molecule>('igg');
  const [sessions, setSessions] = useState(5);
  const [pv, setPv] = useState(1.2);
  const [intervalDays, setIntervalDays] = useState(2);
  const [target, setTarget] = useState(25);

  const pts = useMemo(() => removalSeries(molecule, sessions, pv, intervalDays), [molecule, sessions, pv, intervalDays]);
  const need = useMemo(() => sessionsToTarget(molecule, pv, intervalDays, target), [molecule, pv, intervalDays, target]);
  const m = MOLECULES[molecule];
  const maxDay = Math.max(1, pts[pts.length - 1].day);
  const lowest = Math.min(...pts.map((p) => p.level));
  const final = pts[pts.length - 1].level;
  const xTicks = Array.from({ length: 6 }, (_, i) => round((maxDay * i) / 5, 1));

  return (
    <Frame
      id="removal-curve"
      title="Removal and rebound"
      sub="What a whole course does to the molecule you are chasing, including the refill between sessions."
      src={['ap-williams', 'ap-ig', 'ap-icu']}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Segmented label="Molecule" value={molecule} onChange={setMolecule} options={[{ v: 'igg', l: 'IgG' }, { v: 'igm', l: 'IgM' }, { v: 'fibrinogen', l: 'Fibrinogen' }]} />
          <Slider label="Sessions" value={sessions} min={1} max={7} onChange={setSessions} />
          <Slider label="Plasma volumes per session" value={pv} min={0.5} max={2} step={0.1} onChange={setPv} />
          <Slider label="Days between sessions" value={intervalDays} min={1} max={7} unit=" d" onChange={setIntervalDays} />
          <Slider label="Target level" value={target} min={5} max={60} unit="% of baseline" onChange={setTarget} />
        </div>
        <div className="min-w-0">
          <Plot
            w={360} h={230}
            x={[0, maxDay]} y={[0, 110]}
            xLabel="days" yLabel="% of baseline"
            xTicks={xTicks} yTicks={[0, 25, 50, 75, 100]}
            title={`${m.label} over ${sessions} session${sessions === 1 ? '' : 's'} of ${pv.toFixed(1)} plasma volumes`}
          >
            {(sx, sy) => (
              <g>
                <line x1={sx(0)} x2={sx(maxDay)} y1={sy(target)} y2={sy(target)} stroke={`hsl(${HUE.good} 70% 45%)`} strokeDasharray="4 3" strokeWidth={1.5} />
                <path d={pathOf(pts.map((p) => [p.day, p.level] as [number, number]), sx, sy)} fill="none" stroke={`hsl(${molecule === 'fibrinogen' ? HUE.warn : 225} 70% 50%)`} strokeWidth={2.4} />
                {pts.filter((p) => p.session).map((p, i) => (
                  <circle key={i} cx={sx(p.day)} cy={sy(p.level)} r={1.5} fill={`hsl(${HUE.plasma} 80% 45%)`} />
                ))}
                <text x={sx(maxDay) - 2} y={sy(target) - 4} textAnchor="end" fontSize={9} fill={`hsl(${HUE.good} 55% 38%)`}>target {target}%</text>
              </g>
            )}
          </Plot>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Stat label="Lowest reached" value={`${lowest}%`} />
        <Stat label="End of the course" value={`${final}%`} />
        <Stat label="Sessions to target" value={need > 7 ? 'over 7' : `${need}`} tone={`hsl(${need <= sessions ? HUE.good : HUE.warn} 70% 40%)`} />
      </div>
      <Why lines={[
        m.note,
        `One session of ${pv.toFixed(1)} plasma volumes leaves ${round(Math.exp(-pv) * 100, 1)}% of whatever is inside the vessels at that moment. That part is arithmetic and does not depend on the molecule.`,
        molecule === 'igm'
          ? 'Because IgM barely redistributes, the curve hardly climbs between sessions: one procedure does most of the work, which is why symptomatic hyperviscosity often needs one or two and no more.'
          : molecule === 'igg'
            ? 'Watch the climb between sessions: that is the extravascular pool refilling the plasma, and it is why alternate-day scheduling beats daily for an IgG-mediated disease.'
            : 'Fibrinogen is the molecule you are NOT trying to remove. It falls on the same curve as the target and takes 96 to 120 h to come back, which is the whole argument for alternate days or for plasma in the last part of the volume.',
        `Model: instantaneous exchange, then re-equilibration with a 12 h half-time, then synthesis back toward baseline with a half-life of ${m.halfLifeDays} days.`,
      ]} />
    </Frame>
  );
}

/* ───────────────────────── 3. fluid-chooser ───────────────────────── */

const FLUID_CASES: { v: FluidCase; l: string }[] = [
  { v: 'neuro', l: 'Neurological: GBS, myasthenia, CIDP, NMOSD' },
  { v: 'ttp', l: 'Immune TTP' },
  { v: 'alf', l: 'Acute liver failure' },
  { v: 'dah', l: 'Diffuse alveolar haemorrhage' },
  { v: 'hyperviscosity', l: 'Hyperviscosity, monoclonal IgM' },
  { v: 'amr', l: 'Antibody-mediated rejection' },
];

function FluidChooser() {
  const [c, setC] = useState<FluidCase>('neuro');
  const [fib, setFib] = useState(260);
  const [pv, setPv] = useState(1.2);
  const [bleeding, setBleeding] = useState(false);
  const [procedure, setProcedure] = useState(false);
  const [daily, setDaily] = useState(false);
  const o = useMemo(() => fluidChoice(c, fib, pv, bleeding, procedure, daily), [c, fib, pv, bleeding, procedure, daily]);

  return (
    <Frame id="fluid-chooser" title="Albumin, plasma, or both" sub="The fluid is part of the prescription. Set the disease and the bleeding risk." src={['ap-isth-ttp', 'ap-larsen', 'ap-fib', 'ap-williams']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <div>
            <label htmlFor="aph-fluid-case" className="mb-1 block text-sm font-medium">Indication</label>
            <select id="aph-fluid-case" value={c} onChange={(e) => setC(e.target.value as FluidCase)} className="w-full rounded-xl border bg-background px-3 py-2 text-sm">
              {FLUID_CASES.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}
            </select>
          </div>
          <Slider label="Fibrinogen before this run" value={fib} min={60} max={500} step={10} unit=" mg/dL" onChange={setFib} />
          <Slider label="Plasma volumes this run" value={pv} min={0.5} max={2} step={0.1} onChange={setPv} />
          <Toggle label="Active bleeding" on={bleeding} onChange={setBleeding} />
          <Toggle label="Biopsy or line within 24 h" on={procedure} onChange={setProcedure} />
          <Toggle label="Daily schedule, third run or later" on={daily} onChange={setDaily} />
        </div>
        <div className="space-y-2">
          <Verdict tone={o.tone} title={o.fluid}>
            With albumin alone, fibrinogen would fall from {fib} to about {o.predictedFib} mg/dL by the end of this run.
          </Verdict>
          <div className="flex h-7 w-full overflow-hidden rounded-lg border" role="img" aria-label={`Replacement split: ${o.albuminPct}% albumin and ${o.plasmaPct}% plasma`}>
            {o.albuminPct > 0 && (
              <div className="flex items-center justify-center text-[11px] font-semibold" style={{ width: `${o.albuminPct}%`, background: `hsl(${HUE.fluid} 70% 50% / .3)` }}>
                {o.albuminPct >= 25 ? `${o.albuminPct}% albumin` : ''}
              </div>
            )}
            {o.plasmaPct > 0 && (
              <div className="flex items-center justify-center text-[11px] font-semibold" style={{ width: `${o.plasmaPct}%`, background: `hsl(${HUE.plasma} 75% 50% / .35)` }}>
                {o.plasmaPct >= 25 ? `${o.plasmaPct}% plasma` : ''}
              </div>
            )}
          </div>
          <Why lines={o.reason} />
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 4. citrate-watch ───────────────────────── */

const CA_BANDS = [
  { to: 0.8, label: 'arrhythmia reported', hue: 0 },
  { to: 0.9, label: 'severe', hue: 12 },
  { to: 1.1, label: 'hypocalcaemia', hue: 35 },
  { to: 1.4, label: 'normal', hue: 150 },
];

function CitrateWatch() {
  const [inletFlow, setInletFlow] = useState(60);
  const [acRatio, setAcRatio] = useState(12);
  const [weightKg, setWeightKg] = useState(70);
  const [organ, setOrgan] = useState<Organ>('normal');
  const [symptom, setSymptom] = useState<CitSymptom>('none');
  const [calcium, setCalcium] = useState(false);

  const rate = useMemo(() => (clamp(inletFlow, 10, 150) / clamp(acRatio, 6, 20)) * 21.3 / clamp(weightKg, 3, 200), [inletFlow, acRatio, weightKg]);
  const o = useMemo(() => citrateWatch(rate, organ, symptom, calcium), [rate, organ, symptom, calcium]);

  return (
    <Frame id="citrate-watch" title="Citrate load and ionised calcium" sub="The load is two dials: inlet flow and the anticoagulant ratio. Watch what they do to the calcium." src={['ap-citrate', 'ap-peds']}>
      <Presets items={[
        { l: 'Routine adult run', v: () => { setInletFlow(60); setAcRatio(12); setWeightKg(70); setOrgan('normal'); setSymptom('none'); setCalcium(false); } },
        { l: 'Liver failure, fast draw', v: () => { setInletFlow(90); setAcRatio(9); setWeightKg(68); setOrgan('liver'); setSymptom('tingling'); setCalcium(false); } },
        { l: '18 kg child with cramps', v: () => { setInletFlow(25); setAcRatio(14); setWeightKg(18); setOrgan('normal'); setSymptom('cramps'); setCalcium(false); } },
        { l: 'Cramps despite an infusion', v: () => { setInletFlow(70); setAcRatio(10); setWeightKg(60); setOrgan('normal'); setSymptom('cramps'); setCalcium(true); } },
      ]} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Slider label="Inlet (whole blood) flow" value={inletFlow} min={10} max={150} unit=" mL/min" onChange={setInletFlow} />
          <Slider label="Inlet-to-anticoagulant ratio" value={acRatio} min={6} max={20} unit=":1" onChange={setAcRatio} />
          <Slider label="Weight" value={weightKg} min={5} max={140} unit=" kg" onChange={setWeightKg} />
          <Segmented label="Clearance" value={organ} onChange={setOrgan} options={[{ v: 'normal', l: 'Normal' }, { v: 'liver', l: 'Liver' }, { v: 'renal', l: 'Renal' }, { v: 'both', l: 'Both' }]} />
          <Segmented label="Symptoms" value={symptom} onChange={setSymptom} options={[{ v: 'none', l: 'None' }, { v: 'tingling', l: 'Tingling' }, { v: 'cramps', l: 'Cramps' }, { v: 'severe', l: 'Severe' }]} />
          <Toggle label="Calcium infusion running" on={calcium} onChange={setCalcium} />
        </div>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Citrate load" value={`${round(rate, 2)} mg/kg/min`} tone={`hsl(${rate > 1.8 ? 0 : rate > 1 ? 35 : 150} 70% 42%)`} />
            <Stat label="Estimated ionised calcium" value={`${o.ica} mmol/L`} tone={`hsl(${toneHue[o.tone]} 70% 42%)`} />
          </div>
          <div>
            <div className="relative h-6 w-full overflow-hidden rounded-lg border" role="img" aria-label={`Ionised calcium ${o.ica} millimoles per litre. ${o.band}`}>
              {CA_BANDS.map((b, i) => {
                const from = i === 0 ? 0.6 : CA_BANDS[i - 1].to;
                return <div key={b.label} className="absolute inset-y-0" style={{ left: `${((from - 0.6) / 0.8) * 100}%`, width: `${((b.to - from) / 0.8) * 100}%`, background: `hsl(${b.hue} 70% 50% / .25)` }} />;
              })}
              <div className="absolute inset-y-0 w-0.5 bg-foreground" style={{ left: `${clamp(((o.ica - 0.6) / 0.8) * 100, 0, 99)}%` }} aria-hidden />
            </div>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
              {CA_BANDS.map((b) => (
                <span key={b.label} className="inline-flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-sm" style={{ background: `hsl(${b.hue} 70% 50% / .7)` }} />{b.label} (to {b.to})
                </span>
              ))}
            </div>
          </div>
          <Verdict tone={o.tone} title={`${o.band} Estimated fall ${o.dropPct}%.`}>
            <Why lines={o.actions} />
          </Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 5. plasmic-ttp (showpiece) ───────────────────────── */

/** deterministic cell layout: same inputs, same film */
function seeded(n: number) {
  let s = (n * 9301 + 49297) % 233280;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

function Film({ plt, schisto, seed }: { plt: number; schisto: number; seed: number }) {
  const cells = useMemo(() => {
    const r = seeded(seed);
    const out: { x: number; y: number; kind: 'rbc' | 'frag' | 'plt'; rot: number; size: number }[] = [];
    const nRbc = 34;
    for (let i = 0; i < nRbc; i++) out.push({ x: 12 + r() * 196, y: 12 + r() * 116, kind: 'rbc', rot: r() * 360, size: 7.5 + r() * 1.4 });
    for (let i = 0; i < schisto; i++) out.push({ x: 12 + r() * 196, y: 12 + r() * 116, kind: 'frag', rot: r() * 360, size: 4 + r() * 2.2 });
    const nPlt = clamp(Math.round(plt / 12), 0, 22);
    for (let i = 0; i < nPlt; i++) out.push({ x: 12 + r() * 196, y: 12 + r() * 116, kind: 'plt', rot: 0, size: 1.6 + r() * 1 });
    return out;
  }, [plt, schisto, seed]);
  return (
    <svg viewBox="0 0 220 140" className="h-auto w-full rounded-xl border" role="img" aria-label={`Blood film: ${schisto} schistocytes in the field and platelets sparse at ${round(plt)} x10^9/L`}>
      <title>{`Blood film with ${schisto} schistocytes and a platelet count of ${round(plt)} x10^9/L`}</title>
      <rect x={0} y={0} width={220} height={140} fill="hsl(300 40% 96%)" />
      {cells.map((c, i) => {
        if (c.kind === 'rbc') {
          return (
            <g key={i}>
              <circle cx={c.x} cy={c.y} r={c.size} fill="hsl(355 60% 72%)" stroke="hsl(355 55% 58%)" strokeWidth={0.7} />
              <circle cx={c.x} cy={c.y} r={c.size * 0.45} fill="hsl(300 40% 96%)" fillOpacity={0.85} />
            </g>
          );
        }
        if (c.kind === 'frag') {
          const s = c.size;
          return (
            <polygon
              key={i}
              points={`${-s},${s * 0.6} ${s},${s * 0.3} ${s * 0.2},${-s}`}
              transform={`translate(${c.x} ${c.y}) rotate(${c.rot})`}
              fill="hsl(352 70% 58%)"
              stroke="hsl(352 70% 40%)"
              strokeWidth={0.7}
            />
          );
        }
        return <circle key={i} cx={c.x} cy={c.y} r={c.size} fill="hsl(265 60% 45%)" />;
      })}
      <text x={6} y={134} fontSize={7} fill="hsl(300 10% 35%)">schistocytes drawn as fragments, platelets as small dark dots</text>
    </svg>
  );
}

function PlasmicTtp() {
  const [plt, setPlt] = useState(14);
  const [creat, setCreat] = useState(1.1);
  const [bili, setBili] = useState(3.2);
  const [retic, setRetic] = useState(4);
  const [hapto, setHapto] = useState(true);
  const [cancer, setCancer] = useState(false);
  const [transplant, setTransplant] = useState(false);
  const [inr, setInr] = useState(1.1);
  const [mcv, setMcv] = useState(87);
  const [day, setDay] = useState(0);

  const o = useMemo(() => plasmicScore({ plt, creat, bili, retic, haptoUndetectable: hapto, cancer, transplant, inr, mcv }),
    [plt, creat, bili, retic, hapto, cancer, transplant, inr, mcv]);
  const schisto = clamp(Math.round((bili > 2 || hapto ? 8 : 2) + retic), 0, 18);
  const course = useMemo(() => ttpCourse({ caplacizumab: true, steroid: true, rituximab: true, plt0: plt, days: 14 }), [plt]);
  const today = course.series[clamp(day, 0, course.series.length - 1)];
  const stop = course.series.findIndex((d, i) => d.plt >= 150 && (course.series[i - 1]?.plt ?? 0) >= 150);

  return (
    <Frame
      id="plasmic-ttp"
      title="PLASMIC, the film, and the first week"
      sub="Move the inputs: the score, the film and the probability of severe ADAMTS13 deficiency all follow."
      src={['ap-plasmic-items', 'ap-plasmic-val', 'ap-isth-ttp', 'ap-hercules']}
    >
      <Presets items={[
        { l: 'Classic TTP', v: () => { setPlt(14); setCreat(1.1); setBili(3.2); setRetic(4); setHapto(true); setCancer(false); setTransplant(false); setInr(1.1); setMcv(87); } },
        { l: 'Complement-mediated HUS', v: () => { setPlt(62); setCreat(3.8); setBili(2.4); setRetic(3.5); setHapto(true); setCancer(false); setTransplant(false); setInr(1.1); setMcv(89); } },
        { l: 'Disseminated intravascular coagulation', v: () => { setPlt(44); setCreat(2.4); setBili(2.2); setRetic(2); setHapto(true); setCancer(true); setTransplant(false); setInr(2.1); setMcv(92); } },
        { l: 'Transplant-associated microangiopathy', v: () => { setPlt(26); setCreat(2.6); setBili(2.3); setRetic(3); setHapto(true); setCancer(false); setTransplant(true); setInr(1.3); setMcv(95); } },
      ]} />

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Slider label="Platelets" value={plt} min={5} max={120} unit=" x10^9/L" onChange={setPlt} hint="Under 30 x10^9/L (30 000/microlitre) scores a point." />
          <Slider label="Creatinine" value={creat} min={0.4} max={6} step={0.1} unit=" mg/dL" onChange={setCreat} hint="Under 2.0 mg/dL scores a point: TTP spares the kidney relative to haemolytic uraemic syndrome." />
          <Slider label="Indirect bilirubin" value={bili} min={0.3} max={8} step={0.1} unit=" mg/dL" onChange={setBili} />
          <Slider label="Reticulocytes" value={retic} min={0.5} max={12} step={0.1} unit="%" onChange={setRetic} />
          <Slider label="INR" value={inr} min={0.9} max={3} step={0.1} onChange={setInr} hint="Under 1.5 scores a point: TTP does not consume fibrinogen the way disseminated intravascular coagulation does." />
          <Slider label="MCV" value={mcv} min={70} max={110} unit=" fL" onChange={setMcv} />
          <Toggle label="Haptoglobin undetectable" on={hapto} onChange={setHapto} />
          <Toggle label="Active cancer in the past year" on={cancer} onChange={setCancer} />
          <Toggle label="Solid organ or stem cell transplant" on={transplant} onChange={setTransplant} />
        </div>
        <div className="min-w-0 space-y-2">
          <Film plt={plt} schisto={schisto} seed={Math.round(plt * 7 + schisto * 13 + mcv)} />
          <Verdict tone={o.tone} title={`PLASMIC ${o.score} of 7: ${o.bandLabel}`}>
            Severe ADAMTS13 deficiency (activity under 10%) in {o.probability}% of this band in external validation: {o.cohort}. C-statistic 0.94 (95% CI 0.88 to 0.98).
          </Verdict>
          <ul className="space-y-1 text-sm">
            {o.items.map((it) => (
              <li key={it.label} className="flex items-start gap-2 rounded-lg px-2 py-1" style={{ background: `hsl(${it.met ? 150 : 0} 60% 50% / .10)` }}>
                <span className={cn('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white')} style={{ background: `hsl(${it.met ? 150 : 0} 55% 42%)` }}>{it.met ? '1' : '0'}</span>
                <span className="min-w-0"><b>{it.label}</b> <span className="text-muted-foreground">({it.detail})</span></span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-4 rounded-xl border p-3">
        <div className="text-sm font-semibold">The first six hours, if you are treating this as TTP</div>
        <ol className="mt-1 grid gap-1 text-sm sm:grid-cols-2">
          <li>1. Send ADAMTS13 activity and inhibitor BEFORE the first exchange. Do not wait for the result.</li>
          <li>2. Plasma exchange, 1 to 1.5 plasma volumes daily, plasma replacement. Category I, grade 1A.</li>
          <li>3. A corticosteroid: ISTH strong recommendation, very low certainty, no agent specified.</li>
          <li>4. Caplacizumab 11 mg IV before the first exchange, then 11 mg SC after each one.</li>
          <li>5. Plasma INFUSION as a bridge only if exchange is hours away.</li>
          <li>6. Platelets only for life-threatening bleeding. Never to correct the count.</li>
        </ol>
      </div>

      <div className="mt-3">
        <Slider label="Day of treatment" value={day} min={0} max={14} unit=" d" onChange={setDay} />
        <div className="mt-2 grid grid-cols-3 gap-2">
          <Stat label="Platelets" value={`${today.plt} x10^9/L`} tone={`hsl(${today.plt >= 150 ? HUE.good : HUE.warn} 70% 40%)`} />
          <Stat label="LDH" value={`${today.ldh} U/L`} />
          <Stat label="ADAMTS13 (illustrative)" value={`${today.adamts13}%`} />
        </div>
        <Plot w={360} h={190} x={[0, 14]} y={[0, 300]} xLabel="day" yLabel="platelets x10^9/L" xTicks={[0, 2, 4, 6, 8, 10, 12, 14]} yTicks={[0, 50, 150, 250]} title="Platelet recovery with exchange, steroid and caplacizumab">
          {(sx, sy) => (
            <g>
              <line x1={sx(0)} x2={sx(14)} y1={sy(150)} y2={sy(150)} stroke={`hsl(${HUE.good} 70% 45%)`} strokeDasharray="4 3" strokeWidth={1.5} />
              <path d={pathOf(course.series.map((d) => [d.day, d.plt] as [number, number]), sx, sy)} fill="none" stroke={`hsl(265 70% 52%)`} strokeWidth={2.4} />
              <circle cx={sx(today.day)} cy={sy(today.plt)} r={4} fill={`hsl(265 70% 42%)`} />
              <text x={sx(14) - 2} y={sy(150) - 4} textAnchor="end" fontSize={9} fill={`hsl(${HUE.good} 55% 38%)`}>150 x10^9/L</text>
            </g>
          )}
        </Plot>
        <Verdict tone="info" title="The stopping rule">
          Stop exchange once the platelet count has been at or above 150 x10^9/L for 2 consecutive days with a falling LDH{stop > 0 ? `, which this curve reaches on day ${stop}` : ''}. Immunosuppression and caplacizumab do not stop with it: if ADAMTS13 activity is still under 10 U/dL the label allows up to 28 further days of caplacizumab.
        </Verdict>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 6. ttp-course ───────────────────────── */

function TtpCourse() {
  const [caplacizumab, setCaplacizumab] = useState(true);
  const [steroid, setSteroid] = useState(true);
  const [rituximab, setRituximab] = useState(false);
  const [plt0, setPlt0] = useState(15);
  const a = useMemo(() => ttpCourse({ caplacizumab, steroid, rituximab, plt0, days: 30 }), [caplacizumab, steroid, rituximab, plt0]);
  const b = useMemo(() => ttpCourse({ caplacizumab: !caplacizumab, steroid, rituximab, plt0, days: 30 }), [caplacizumab, steroid, rituximab, plt0]);

  return (
    <Frame id="ttp-course" title="The course, with and without caplacizumab" sub="Two arms side by side, with the HERCULES numbers attached to each." src={['ap-hercules', 'ap-isth-ttp', 'ap-cablivi']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Toggle label="Caplacizumab" on={caplacizumab} onChange={setCaplacizumab} hint="11 mg IV before the first exchange, then 11 mg SC daily" />
          <Toggle label="Corticosteroid" on={steroid} onChange={setSteroid} hint="ISTH strong recommendation" />
          <Toggle label="Rituximab" on={rituximab} onChange={setRituximab} hint="Conditional recommendation; speeds ADAMTS13 recovery" />
          <Slider label="Platelets on presentation" value={plt0} min={5} max={60} unit=" x10^9/L" onChange={setPlt0} />
        </div>
        <div className="min-w-0">
          <Plot w={360} h={220} x={[0, 30]} y={[0, 300]} xLabel="day" yLabel="platelets x10^9/L" xTicks={[0, 5, 10, 15, 20, 25, 30]} yTicks={[0, 50, 150, 250]} title="Platelet count with and without caplacizumab">
            {(sx, sy) => (
              <g>
                <line x1={sx(0)} x2={sx(30)} y1={sy(150)} y2={sy(150)} stroke={`hsl(${HUE.good} 70% 45%)`} strokeDasharray="4 3" strokeWidth={1.5} />
                <path d={pathOf(b.series.map((d) => [d.day, d.plt] as [number, number]), sx, sy)} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={2} strokeDasharray="5 4" className="text-muted-foreground" />
                <path d={pathOf(a.series.map((d) => [d.day, d.plt] as [number, number]), sx, sy)} fill="none" stroke={`hsl(265 70% 52%)`} strokeWidth={2.4} />
              </g>
            )}
          </Plot>
          <div className="flex flex-wrap gap-x-3 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1"><span className="inline-block h-0.5 w-4" style={{ background: 'hsl(265 70% 52%)' }} />this arm</span>
            <span className="inline-flex items-center gap-1"><span className="inline-block h-0.5 w-4 bg-current opacity-40" />the other arm</span>
          </div>
        </div>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[26rem] text-sm">
          <caption className="sr-only">HERCULES outcomes with and without caplacizumab</caption>
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th scope="col" className="py-1">Outcome (HERCULES, 145 patients)</th>
              <th scope="col" className="py-1 text-right">Caplacizumab</th>
              <th scope="col" className="py-1 text-right">Placebo</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['Median days to platelet normalisation', '2.69', '2.88'],
              ['Death, recurrence or major thrombosis during treatment', '12%', '49%'],
              ['Exacerbation within 30 days', '4%', '38%'],
              ['Relapse after 30 days', '8%', '0%'],
              ['Refractory disease', '0%', '4%'],
              ['Mean exchange days', '5.8', '9.4'],
              ['Mean hospital days', '9.9', '14.4'],
              ['Any bleeding event', '65%', '48%'],
              ['Serious bleeding', '11%', '1%'],
            ].map((r) => (
              <tr key={r[0]} className="border-b last:border-0">
                <td className="py-1 pr-2">{r[0]}</td>
                <td className={cn('py-1 text-right tabular-nums', caplacizumab && 'font-semibold')}>{r[1]}</td>
                <td className={cn('py-1 text-right tabular-nums', !caplacizumab && 'font-semibold')}>{r[2]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Verdict tone={caplacizumab ? 'ok' : 'warn'} title={`This arm: exacerbation ${a.exacerbationPct}%, relapse ${a.relapsePct}%, ${a.pexDays} exchange days, ${a.hospitalDays} hospital days`}>
        <Why lines={a.notes} />
      </Verdict>
    </Frame>
  );
}

/* ───────────────────────── 7. indication-finder ───────────────────────── */

const CAT_HUE: Record<string, number> = { I: 150, II: 95, III: 35, IV: 0 };

function IndicationFinder() {
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState<string | null>('ttp');
  const hits = useMemo(() => findIndications(q), [q]);
  const open: Indication | undefined = hits.find((h) => h.id === openId) ?? hits[0];

  return (
    <Frame id="indication-finder" title="Indication finder" sub="Search a disease for its category, grade, prescription and the trial behind it. 166 indications are graded; these are the ones you will be asked about." src={['ap-asfa9', 'ap-pexivas', 'ap-larsen', 'ap-ambar', 'ap-lipid']}>
      <label htmlFor="aph-ind-q" className="sr-only">Search indications</label>
      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          id="aph-ind-q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="disease, keyword, or a category number (I, II, III)"
          className="w-full rounded-xl border bg-background py-2 pl-9 pr-3 text-sm"
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
        {['', 'I', 'II', 'III', 'kidney', 'neuro', 'liver', 'sickle'].map((k) => (
          <button key={k || 'all'} type="button" onClick={() => setQ(k)} className={cn('rounded-full border px-2.5 py-1 font-medium transition hover:border-primary', q === k && 'border-primary bg-primary/10')}>
            {k === '' ? 'All' : k.length <= 3 ? `Category ${k}` : k}
          </button>
        ))}
      </div>
      <div className="mt-3 max-h-56 overflow-y-auto rounded-xl border">
        {hits.length === 0 && <div className="p-3 text-sm text-muted-foreground">Nothing matches that. Try a keyword such as &quot;transplant&quot;, &quot;lipid&quot; or &quot;encephalitis&quot;.</div>}
        {hits.map((x) => (
          <button
            key={x.id}
            type="button"
            onClick={() => setOpenId(x.id)}
            className={cn('flex w-full items-center gap-2 border-b px-3 py-2 text-left text-sm last:border-0 hover:bg-muted', open?.id === x.id && 'bg-primary/5')}
          >
            <span className="flex h-6 w-9 shrink-0 items-center justify-center rounded-md text-[11px] font-bold" style={{ background: `hsl(${CAT_HUE[x.category]} 65% 50% / .2)`, color: `hsl(${CAT_HUE[x.category]} 65% 32%)` }}>{x.category}</span>
            <span className="min-w-0 flex-1 truncate">{x.name}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{x.procedure}</span>
          </button>
        ))}
      </div>
      {open && (
        <div className="mt-3 rounded-xl bg-muted/60 p-3" aria-live="polite">
          <div className="text-sm font-semibold">{open.name}</div>
          <Row k="Procedure">{open.procedure}</Row>
          <Row k="Category">Category {open.category}, grade {open.grade}</Row>
          <Row k="Volume">{open.volume}</Row>
          <Row k="Frequency">{open.frequency}</Row>
          <Row k="Fluid">{open.fluid}</Row>
          <Row k="Course">{open.sessions}</Row>
          <Row k="Evidence">{open.evidence}</Row>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Cite ids={open.src} />
            <span className="text-[11px] text-muted-foreground">
              {open.prescriptionVerified
                ? 'Volume, frequency and fluid read in the primary text.'
                : 'Category and grade read in the primary text; the volume, frequency and fluid shown are the general prescription, because the per-disease technical line was not readable in the public PDF.'}
            </span>
          </div>
        </div>
      )}
    </Frame>
  );
}

/* ───────────────────────── 8. pe-evidence ───────────────────────── */

function PeEvidence() {
  return (
    <Sorter
      id="pe-evidence"
      title="Does the exchange help?"
      sub="Sort each statement by what the evidence actually shows, not by how often the procedure is requested."
      src={['ap-asfa9', 'ap-pexivas', 'ap-larsen', 'ap-leuko-meta', 'ap-cdc-malaria', 'ap-hercules']}
      buckets={[
        { id: 'helps', label: 'Exchange helps', hue: 150, hint: 'category I or II with evidence behind it' },
        { id: 'equal', label: 'No better than the alternative', hue: 205, hint: 'equivalent, or no advantage shown' },
        { id: 'no', label: 'Does not help', hue: 0, hint: 'trials negative, or not recommended' },
      ]}
      items={[
        { text: 'Plasma exchange for immune thrombotic thrombocytopenic purpura', bucket: 'helps', why: 'Category I, grade 1A: the strongest plasma exchange indication there is, and untreated mortality is near 90%.' },
        { text: 'High-volume plasma exchange in acute liver failure, in a patient who will not be transplanted', bucket: 'helps', why: 'Larsen randomised 182 patients: hospital survival 58.7% against 47.8%, hazard ratio 0.56 (95% CI 0.36 to 0.86). Category I, grade 1A for the high-volume regimen.' },
        { text: 'Plasma exchange in severe ANCA-associated vasculitis with an eGFR under 50 mL/min/1.73 m2', bucket: 'equal', why: 'PEXIVAS, 704 patients: death or end-stage kidney disease 28.4% with exchange against 31.0% without, hazard ratio 0.86 (95% CI 0.65 to 1.13). The ninth edition now lists it as category III.' },
        { text: 'Plasma exchange rather than immunoglobulin in Guillain-Barre syndrome', bucket: 'equal', why: 'Both are category I and equivalent in outcome; the choice turns on access and practicalities, and combining them adds nothing.' },
        { text: 'Leukapheresis to cut early death in AML with a white cell count above 100 x10^9/L', bucket: 'equal', why: 'A meta-analysis of 13 studies and 1743 patients found a risk ratio for early death of 0.88 (95% CI 0.69 to 1.13, P = 0.321). ASFA downgraded the indication from category II to III.' },
        { text: 'Exchange transfusion as an adjunct in severe falciparum malaria', bucket: 'no', why: 'CDC does not recommend it: it has not been shown to be effective, and intravenous artesunate reduces the parasite load rapidly on its own.' },
        { text: 'Plasma exchange for prophylaxis of RhD alloimmunisation after an incompatible transfusion', bucket: 'no', why: 'The ninth edition moved this to category IV, the group where published evidence shows apheresis to be ineffective or harmful.' },
        { text: 'Caplacizumab added to exchange and immunosuppression in immune TTP', bucket: 'helps', why: 'HERCULES: the composite of TTP death, recurrence or major thrombosis fell from 49% to 12%, and exacerbation from 38% to 4%, at the cost of more bleeding.' },
        { text: 'Red cell exchange for an acute ischaemic stroke in sickle cell disease', bucket: 'helps', why: 'Category I, grade 1C acutely, and category I grade 1A for chronic stroke prophylaxis, the strongest red cell exchange indication.' },
        { text: 'Plasma exchange for severe hypertriglyceridaemic pancreatitis', bucket: 'equal', why: 'Category III. Triglycerides fall rapidly on insulin, fasting and fluids, and no trial has shown that removing them mechanically changes the course.' },
      ]}
    />
  );
}

/* ───────────────────────── 9. rce-planner (showpiece) ───────────────────────── */

function CellGrid({ hbs, hct }: { hbs: number; hct: number }) {
  const n = 60;
  const own = Math.round((clamp(hbs, 0, 100) / 100) * n);
  const cells = Array.from({ length: n }, (_, i) => i);
  return (
    <svg viewBox="0 0 240 90" className="h-auto w-full" role="img" aria-label={`Circulating red cells: ${round(hbs)}% carry HbS, haematocrit ${round(hct * 100)}%`}>
      <title>{`${round(hbs)} per cent of circulating red cells carry HbS at a haematocrit of ${round(hct * 100)} per cent`}</title>
      {cells.map((i) => {
        const x = 10 + (i % 15) * 15.4;
        const y = 14 + Math.floor(i / 15) * 19;
        const isOwn = i < own;
        return isOwn ? (
          <path key={i} d="M-6,-3 C-3,-8 5,-8 6,-2 C5,3 -2,6 -6,-3 Z" transform={`translate(${x} ${y}) rotate(${(i * 37) % 360})`} fill="hsl(352 70% 50%)" stroke="hsl(352 70% 34%)" strokeWidth={0.8} />
        ) : (
          <g key={i}>
            <circle cx={x} cy={y} r={5.5} fill="hsl(355 55% 72%)" stroke="hsl(355 50% 58%)" strokeWidth={0.8} />
            <circle cx={x} cy={y} r={2.4} fill="hsl(0 0% 100%)" fillOpacity={0.55} />
          </g>
        );
      })}
      <text x={10} y={86} fontSize={7} className="text-muted-foreground" fill="currentColor">sickled shapes = the patient&apos;s own HbS cells; round cells = donor</text>
    </svg>
  );
}

function RcePlanner() {
  const [sex, setSex] = useState<Sex>('male');
  const [heightCm, setHeightCm] = useState(178);
  const [weightKg, setWeightKg] = useState(70);
  const [hct, setHct] = useState(30);
  const [hbs, setHbs] = useState(90);
  const [targetHbs, setTargetHbs] = useState(30);
  const [targetHct, setTargetHct] = useState(30);
  const [unitHct, setUnitHct] = useState(60);
  const [unitVolume, setUnitVolume] = useState(300);
  const [mode, setMode] = useState<RceMode>('automated');
  const [cycleMlPerKg, setCycleMlPerKg] = useState(8);
  const [depleteHct, setDepleteHct] = useState(22);

  const o = useMemo(() => rbcExchange({
    sex, heightCm, weightKg, hct: hct / 100, hbs, targetHbs, targetHct: targetHct / 100,
    unitHct: unitHct / 100, unitVolume, mode, cycleMlPerKg, depleteHct: depleteHct / 100,
  }), [sex, heightCm, weightKg, hct, hbs, targetHbs, targetHct, unitHct, unitVolume, mode, cycleMlPerKg, depleteHct]);

  const auto = useMemo(() => rbcExchange({
    sex, heightCm, weightKg, hct: hct / 100, hbs, targetHbs, targetHct: targetHct / 100,
    unitHct: unitHct / 100, unitVolume, mode: 'automated', cycleMlPerKg, depleteHct: depleteHct / 100,
  }), [sex, heightCm, weightKg, hct, hbs, targetHbs, targetHct, unitHct, unitVolume, cycleMlPerKg, depleteHct]);
  const ihd = useMemo(() => rbcExchange({
    sex, heightCm, weightKg, hct: hct / 100, hbs, targetHbs, targetHct: targetHct / 100,
    unitHct: unitHct / 100, unitVolume, mode: 'ihd', cycleMlPerKg, depleteHct: depleteHct / 100,
  }), [sex, heightCm, weightKg, hct, hbs, targetHbs, targetHct, unitHct, unitVolume, cycleMlPerKg, depleteHct]);
  const manual = useMemo(() => rbcExchange({
    sex, heightCm, weightKg, hct: hct / 100, hbs, targetHbs, targetHct: targetHct / 100,
    unitHct: unitHct / 100, unitVolume, mode: 'manual', cycleMlPerKg, depleteHct: depleteHct / 100,
  }), [sex, heightCm, weightKg, hct, hbs, targetHbs, targetHct, unitHct, unitVolume, cycleMlPerKg, depleteHct]);

  const maxX = Math.max(0.2, o.curve[o.curve.length - 1].x);

  return (
    <Frame
      id="rce-planner"
      title="Red cell exchange planner"
      sub="The whole procedure in one equation: FCR, the volumes to exchange, the packed volume and the units to order."
      src={['ap-po-rbcx', 'ap-fcr', 'ap-rbcx', 'ap-nadler', 'ap-circular']}
    >
      <Presets items={[
        { l: 'Adult acute stroke', v: () => { setSex('male'); setHeightCm(178); setWeightKg(70); setHct(30); setHbs(90); setTargetHbs(30); setTargetHct(30); setMode('automated'); } },
        { l: 'Chronic programme, on target', v: () => { setSex('female'); setHeightCm(165); setWeightKg(62); setHct(29); setHbs(45); setTargetHbs(20); setTargetHct(30); setMode('automated'); } },
        { l: '30 kg child, chronic', v: () => { setSex('male'); setHeightCm(132); setWeightKg(30); setHct(25); setHbs(55); setTargetHbs(25); setTargetHct(28); setMode('automated'); } },
        { l: 'Depletion-exchange', v: () => { setSex('male'); setHeightCm(178); setWeightKg(78); setHct(32); setHbs(80); setTargetHbs(25); setTargetHct(30); setMode('ihd'); setDepleteHct(22); } },
      ]} />

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Segmented label="Technique" value={mode} onChange={setMode} options={[{ v: 'automated', l: 'Automated' }, { v: 'manual', l: 'Manual' }, { v: 'ihd', l: 'Depletion first' }]} />
          <Segmented label="Sex" value={sex} onChange={setSex} options={[{ v: 'male', l: 'Male' }, { v: 'female', l: 'Female' }]} />
          <Slider label="Height" value={heightCm} min={80} max={200} unit=" cm" onChange={setHeightCm} />
          <Slider label="Weight" value={weightKg} min={10} max={140} unit=" kg" onChange={setWeightKg} />
          <Slider label="Starting haematocrit" value={hct} min={15} max={45} unit="%" onChange={setHct} />
          <Slider label="Starting HbS" value={hbs} min={10} max={100} unit="%" onChange={setHbs} />
          <Slider label="Target HbS" value={targetHbs} min={5} max={60} unit="%" onChange={setTargetHbs} accent={`hsl(${HUE.good} 70% 45%)`} />
          <Slider label="Target haematocrit" value={targetHct} min={20} max={38} unit="%" onChange={setTargetHct} hint="33% is the ceiling in sickle cell disease; never above 36%." />
          <Slider label="Unit haematocrit" value={unitHct} min={55} max={80} unit="%" onChange={setUnitHct} hint="Circular of Information: 65 to 80%; additive-solution units sit at the lower end." />
          <Slider label="Unit volume" value={unitVolume} min={225} max={350} step={5} unit=" mL" onChange={setUnitVolume} />
          {mode === 'manual' && <Slider label="Volume per manual cycle" value={cycleMlPerKg} min={5} max={10} unit=" mL/kg" onChange={setCycleMlPerKg} />}
          {mode === 'ihd' && <Slider label="Depleted haematocrit" value={depleteHct} min={15} max={30} unit="%" onChange={setDepleteHct} />}
        </div>

        <div className="min-w-0 space-y-2">
          <div className="rounded-xl border p-2">
            <div className="mb-1 text-xs font-medium text-muted-foreground">Before: HbS {round(hbs)}%</div>
            <CellGrid hbs={hbs} hct={hct / 100} />
            <div className="mb-1 mt-2 text-xs font-medium text-muted-foreground">After: HbS {round(hbs * (o.fcr || 1))}%</div>
            <CellGrid hbs={hbs * (o.fcr || 1)} hct={targetHct / 100} />
          </div>
          <Plot w={360} h={190} x={[0, maxX]} y={[0, 100]} xLabel="red cell volumes exchanged" yLabel="HbS %" xTicks={[0, round(maxX / 3, 2), round((2 * maxX) / 3, 2), round(maxX, 2)]} yTicks={[0, 25, 50, 75, 100]} title="HbS against red cell volumes exchanged">
            {(sx, sy) => (
              <g>
                <line x1={sx(0)} x2={sx(maxX)} y1={sy(targetHbs)} y2={sy(targetHbs)} stroke={`hsl(${HUE.good} 70% 45%)`} strokeDasharray="4 3" strokeWidth={1.5} />
                <path d={pathOf(o.curve.map((p) => [p.x, p.hbs] as [number, number]), sx, sy)} fill="none" stroke={`hsl(${HUE.cell} 70% 48%)`} strokeWidth={2.4} />
                {o.rcVolumes > 0 && <circle cx={sx(o.rcVolumes)} cy={sy(targetHbs)} r={4} fill={`hsl(${HUE.good} 60% 38%)`} />}
                <text x={sx(maxX) - 2} y={sy(targetHbs) - 4} textAnchor="end" fontSize={9} fill={`hsl(${HUE.good} 55% 36%)`}>target {round(targetHbs)}%</text>
              </g>
            )}
          </Plot>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Blood volume" value={`${o.bvMl} mL`} />
        <Stat label="Red cell volume" value={`${o.rcvMl} mL`} />
        <Stat label="FCR to set" value={`${o.fcr}`} tone={`hsl(${HUE.good} 70% 38%)`} />
        <Stat label="Red cell volumes" value={`${o.rcVolumes}`} />
        <Stat label="Patient cells removed" value={`${o.patientRcMl} mL`} />
        <Stat label="Donor red cells" value={`${o.donorRcMl} mL`} />
        <Stat label="Packed volume to order" value={`${o.donorPackedMl} mL`} />
        <Stat label="Units" value={`${o.units}`} tone={`hsl(${toneHue[o.tone]} 70% 40%)`} />
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[22rem] text-sm">
          <caption className="sr-only">Donor units needed by technique</caption>
          <thead><tr className="border-b text-left text-xs text-muted-foreground"><th scope="col" className="py-1">Technique</th><th scope="col" className="py-1 text-right">Donor units</th><th scope="col" className="py-1 text-right">Cycles</th></tr></thead>
          <tbody>
            <tr className={cn('border-b', mode === 'automated' && 'font-semibold')}><td className="py-1">Automated exchange</td><td className="py-1 text-right tabular-nums">{auto.units}</td><td className="py-1 text-right">continuous</td></tr>
            <tr className={cn('border-b', mode === 'manual' && 'font-semibold')}><td className="py-1">Manual, {cycleMlPerKg} mL/kg cycles</td><td className="py-1 text-right tabular-nums">{manual.units}</td><td className="py-1 text-right tabular-nums">{manual.cycles}</td></tr>
            <tr className={cn(mode === 'ihd' && 'font-semibold')}><td className="py-1">Depletion to {depleteHct}%, then exchange</td><td className="py-1 text-right tabular-nums">{ihd.units}</td><td className="py-1 text-right">continuous</td></tr>
          </tbody>
        </table>
      </div>

      <div className="mt-3">
        <Verdict tone={o.tone} title={targetHct > 33 ? `End haematocrit ${targetHct}% is above the 33% ceiling` : `Order ${o.units} units; FCR ${o.fcr}`}>
          <Why lines={o.lines} />
        </Verdict>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 10. leuko-check ───────────────────────── */

function LeukoCheck() {
  const [wbc, setWbc] = useState(180);
  const [blastPct, setBlastPct] = useState(70);
  const [disease, setDisease] = useState<LeukDisease>('aml');
  const [symptom, setSymptom] = useState<LeukSymptom>('none');
  const o = useMemo(() => leukoCheck(wbc, disease, symptom, blastPct), [wbc, disease, symptom, blastPct]);

  return (
    <Frame id="leuko-check" title="Leukostasis: risk, action, and the strength of the evidence" sub="Hyperleukocytosis is a number. Leukostasis is a patient. The machine only ever treats the second, and then only as an adjunct." src={['ap-leuko-meta', 'ap-asfa9']}>
      <Presets items={[
        { l: 'AML 180, no symptoms', v: () => { setWbc(180); setBlastPct(70); setDisease('aml'); setSymptom('none'); } },
        { l: 'AML 240, hypoxic and confused', v: () => { setWbc(240); setBlastPct(85); setDisease('aml'); setSymptom('both'); } },
        { l: 'CLL 320, well', v: () => { setWbc(320); setBlastPct(2); setDisease('cll'); setSymptom('none'); } },
        { l: 'ALL 140, dyspnoeic', v: () => { setWbc(140); setBlastPct(80); setDisease('all'); setSymptom('pulmonary'); } },
      ]} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Slider label="White cell count" value={wbc} min={10} max={500} step={5} unit=" x10^9/L" onChange={setWbc} hint="Hyperleukocytosis is defined above 100 x10^9/L." />
          <Slider label="Blasts" value={blastPct} min={0} max={100} unit="%" onChange={setBlastPct} />
          <Segmented label="Disease" value={disease} onChange={setDisease} options={[{ v: 'aml', l: 'AML' }, { v: 'all', l: 'ALL' }, { v: 'cml', l: 'CML' }, { v: 'cll', l: 'CLL' }]} />
          <Segmented label="Organ symptoms" value={symptom} onChange={setSymptom} options={[{ v: 'none', l: 'None' }, { v: 'pulmonary', l: 'Lung' }, { v: 'neuro', l: 'Brain' }, { v: 'both', l: 'Both' }]} />
        </div>
        <div className="space-y-2">
          <Verdict tone={o.tone} title={o.risk}>
            <Why lines={o.actions} />
          </Verdict>
          <div className="rounded-xl bg-muted/60 p-3 text-sm">
            <div className="mb-1 font-semibold">What the evidence supports</div>
            <Why lines={o.evidence} />
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 11. cd34-calc ───────────────────────── */

function Cd34Calc() {
  const [pbCd34, setPbCd34] = useState(40);
  const [litres, setLitres] = useState(15);
  const [ce, setCe] = useState(55);
  const [weightKg, setWeightKg] = useState(70);
  const [heightCm, setHeightCm] = useState(175);
  const [sex, setSex] = useState<Sex>('male');
  const [target, setTarget] = useState(5);
  const o = useMemo(() => cd34Collection(pbCd34, litres, ce, weightKg, target, heightCm, sex), [pbCd34, litres, ce, weightKg, target, heightCm, sex]);

  return (
    <Frame id="cd34-calc" title="Stem cell collection: predicted yield" sub="The peripheral count decides the day before a drop of blood is processed." src={['ap-cd34', 'ap-cd34b', 'ap-peds']}>
      <Presets items={[
        { l: 'Good mobiliser, adult', v: () => { setPbCd34(40); setLitres(15); setCe(55); setWeightKg(70); setHeightCm(175); setSex('male'); setTarget(5); } },
        { l: 'Poor mobiliser', v: () => { setPbCd34(8); setLitres(20); setCe(55); setWeightKg(78); setHeightCm(180); setSex('male'); setTarget(5); } },
        { l: '22 kg sibling donor', v: () => { setPbCd34(48); setLitres(8); setCe(55); setWeightKg(41); setHeightCm(150); setSex('female'); setTarget(5); } },
        { l: 'Borderline, 15 per microlitre', v: () => { setPbCd34(15); setLitres(22); setCe(65); setWeightKg(70); setHeightCm(172); setSex('female'); setTarget(5); } },
      ]} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Slider label="Peripheral blood CD34" value={pbCd34} min={1} max={150} unit=" /\u00b5L" onChange={setPbCd34} hint="Under 10 per microlitre predicts a poor collection." />
          <Slider label="Blood volume processed" value={litres} min={2} max={30} step={0.5} unit=" L" onChange={setLitres} />
          <Slider label="Collection efficiency" value={ce} min={25} max={95} unit="%" onChange={setCe} />
          <Slider label="Recipient weight (the dose is per kg of recipient)" value={weightKg} min={5} max={140} unit=" kg" onChange={setWeightKg} />
          <Slider label="Donor height (for blood volume)" value={heightCm} min={80} max={200} unit=" cm" onChange={setHeightCm} />
          <Segmented label="Donor sex" value={sex} onChange={setSex} options={[{ v: 'male', l: 'Male' }, { v: 'female', l: 'Female' }]} />
          <Slider label="Target CD34 dose" value={target} min={2} max={8} step={0.5} unit=" x10^6/kg" onChange={setTarget} />
        </div>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Predicted yield" value={`${o.yieldPerKg} x10^6/kg`} tone={`hsl(${toneHue[o.tone]} 70% 40%)`} />
            <Stat label="Of target" value={`${o.pctOfTarget}%`} />
            <Stat label="Blood volumes processed" value={`${o.tbvMultiples}`} />
            <Stat label="Litres for target" value={`${o.litresNeeded} L`} />
          </div>
          <div className="h-5 w-full overflow-hidden rounded-lg border" role="img" aria-label={`Predicted yield is ${o.pctOfTarget} per cent of the target dose`}>
            <div className="h-full" style={{ width: `${clamp(o.pctOfTarget, 0, 100)}%`, background: `hsl(${toneHue[o.tone]} 70% 50% / .45)` }} />
          </div>
          <Verdict tone={o.tone} title={o.secondDay ? 'Below target: plan a second day' : 'Target met in one procedure'}>
            <Why lines={o.lines} />
          </Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 12. ecp-ldl (tree) ───────────────────────── */

function EcpLdl() {
  return (
    <Tree
      id="ecp-ldl"
      title="Which cell or lipid procedure?"
      sub="Walk the question the way a consult arrives: what is wrong, and does a machine have anything to offer?"
      src={['ap-asfa9', 'ap-lipid', 'ap-po-rbcx', 'ap-leuko-meta']}
      start="what"
      nodes={{
        what: {
          q: 'What is the problem?',
          help: 'Pick the dominant abnormality, not the diagnosis label.',
          options: [
            { label: 'Too many red cells, or the wrong red cells', next: 'red' },
            { label: 'Too many white cells', next: 'white' },
            { label: 'Too many platelets', next: 'plt' },
            { label: 'A T-cell disease of the skin or a graft', next: 'ecp' },
            { label: 'Lipids', next: 'lipid' },
          ],
        },
        red: {
          q: 'Which red cell problem?',
          options: [
            { label: 'Sickle cell complication', result: { tone: 'ok', title: 'Red cell exchange', body: 'Set the machine by FCR, which is target HbS divided by starting HbS. Acute stroke is category I grade 1C, severe acute chest syndrome category II grade 1C, chronic stroke prophylaxis category I grade 1A. End haematocrit at or below 33%, never above 36%.', src: ['ap-asfa9', 'ap-po-rbcx'] } },
            { label: 'Polycythaemia vera or haemochromatosis', result: { tone: 'ok', title: 'Erythrocytapheresis with DEPLETION', body: 'Crystalloid or colloid replaces the cells removed, so no donor units and no donor exposure. One sitting removes a measured red cell volume where manual venesection removes a fixed 450 to 500 mL, and the isovolaemic replacement spares an older patient the hypovolaemia of a large venesection.', src: ['ap-po-rbcx'] } },
            { label: 'Severe babesiosis', result: { tone: 'warn', title: 'Red cell exchange: category III, grade 2C', body: 'Downgraded from category II in the ninth edition. CDC describes it as typically used with parasitaemia above 10%, or with moderate to high parasitaemia plus severe haemolytic anaemia or declining pulmonary, renal or hepatic function, and gives no graded recommendation. Treat the infection as well.', src: ['ap-cdc-babesia', 'ap-asfa9'] } },
            { label: 'Severe falciparum malaria', result: { tone: 'stop', title: 'Not recommended', body: 'CDC does not recommend exchange transfusion as an adjunct in severe malaria: it has not been shown to be effective, and intravenous artesunate, the first-line drug whatever the species, reduces the parasite load rapidly on its own. ASFA lists it as category III grade 2B.', src: ['ap-cdc-malaria', 'ap-asfa9'] } },
          ],
        },
        white: {
          q: 'Does the patient have organ symptoms of leukostasis, with a count above 100 x10^9/L and acute leukaemia?',
          help: 'Dyspnoea with hypoxia, confusion, visual change. Not just a high number.',
          options: [
            { label: 'Yes, symptomatic', result: { tone: 'warn', title: 'Leukocytapheresis is a defensible adjunct, nothing more', body: 'Category III, grade 2B, downgraded from category II. A meta-analysis of 13 studies and 1743 patients found a risk ratio for early death of 0.88 (95% CI 0.69 to 1.13, P = 0.321). Do it only if it does not delay chemotherapy, and start leukaemia-directed treatment, hydration and a hypouricaemic agent regardless.', src: ['ap-leuko-meta', 'ap-asfa9'] } },
            { label: 'No, the count alone is high', result: { tone: 'stop', title: 'No apheresis', body: 'Hyperleukocytosis is a laboratory finding; leukostasis is a clinical syndrome. Start chemotherapy, hydrate, give a hypouricaemic agent, and hold red cell transfusion until the count falls, because added red cells raise whole blood viscosity while the white cell mass is high. Platelets do not raise viscosity and are not withheld.', src: ['ap-leuko-meta'] } },
            { label: 'Chronic leukaemia with a very high count', result: { tone: 'info', title: 'Rarely an apheresis problem', body: 'Mature lymphocytes and the cells of chronic myeloid leukaemia are smaller and more deformable than myeloid blasts, so leukostasis is uncommon even at counts well above 100 x10^9/L. The classic exception is leukapheresis in pregnancy, which buys time while cytotoxic drugs are avoided.', src: ['ap-asfa9'] } },
          ],
        },
        plt: {
          q: 'Is the patient thrombosing or bleeding now?',
          options: [
            { label: 'Yes, symptomatic', result: { tone: 'warn', title: 'Thrombocytapheresis: category II, grade 2C', body: 'One or two procedures of 1.5 to 2 blood volumes drop the count fast and buy time for cytoreduction. It does nothing to the clone, so it is never the treatment.', src: ['ap-asfa9'] } },
            { label: 'No, the count alone is high', result: { tone: 'stop', title: 'No apheresis: category III, grade 2C', body: 'A platelet count on its own, however high, is not an indication. Cytoreduction and risk-adapted antiplatelet therapy are the answer.', src: ['ap-asfa9'] } },
          ],
        },
        ecp: {
          q: 'Which T-cell problem?',
          options: [
            { label: 'Erythrodermic mycosis fungoides or Sezary syndrome', result: { tone: 'ok', title: 'Extracorporeal photopheresis: category I, grade 1B', body: 'The only category I photopheresis indication. Mononuclear cells meet 8-methoxypsoralen and ultraviolet A and are returned; the apoptotic cells provoke a response against the malignant clone. Response is judged over months, so it is never the answer to an acute problem.', src: ['ap-asfa9'] } },
            { label: 'Chronic graft-versus-host disease, steroid-refractory', result: { tone: 'ok', title: 'Extracorporeal photopheresis: category II, grade 1B', body: 'Second line for steroid-refractory or steroid-dependent disease. Its attraction is that it adds no further immunosuppression to a patient already at risk of infection. Allow at least 3 months before judging the response.', src: ['ap-asfa9'] } },
          ],
        },
        lipid: {
          q: 'Which lipid problem?',
          options: [
            { label: 'Familial hypercholesterolaemia on maximal drug therapy', result: { tone: 'ok', title: 'Lipoprotein apheresis', body: 'US thresholds: LDL above 500 mg/dL in homozygotes (category I, grade 1A), above 300 mg/dL in heterozygotes without vascular disease (category II, grade 1A), and 100 mg/dL or more with established coronary or peripheral artery disease. Each session lowers LDL and Lp(a) by 50 to 85%, rebounding over 8 to 13 days, so treatment is weekly or every two weeks.', src: ['ap-lipid', 'ap-asfa9'] } },
            { label: 'Severe hypertriglyceridaemic pancreatitis', result: { tone: 'warn', title: 'Category III, grade 1C', body: 'A strong-looking grade in a weak category. Triglycerides fall quickly on insulin, fasting and fluids, and no trial has shown that removing them mechanically changes the course of the pancreatitis. Relapse prevention is category III grade 2C.', src: ['ap-asfa9'] } },
          ],
        },
      }}
    />
  );
}

export const TOOLS_APH: Record<string, () => ReactElement> = {
  'tpe-circuit': () => <TpeCircuit />,
  'removal-curve': () => <RemovalCurve />,
  'fluid-chooser': () => <FluidChooser />,
  'citrate-watch': () => <CitrateWatch />,
  'plasmic-ttp': () => <PlasmicTtp />,
  'ttp-course': () => <TtpCourse />,
  'indication-finder': () => <IndicationFinder />,
  'pe-evidence': () => <PeEvidence />,
  'rce-planner': () => <RcePlanner />,
  'leuko-check': () => <LeukoCheck />,
  'cd34-calc': () => <Cd34Calc />,
  'ecp-ldl': () => <EcpLdl />,
};
