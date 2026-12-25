/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import { Tree } from './Kit';
import {
  BLOOD_VOLUME, COMPONENT_DOSE, NADIRS, TAXI,
  aliquotPlan, biliVerdict, bloodVolumeMl, clamp, cpg24Threshold, exchangeResidual, exchangeResidualContinuous, exchangeRun, expectedRise,
  hctToHb, impliedFactor, iutVolume, mcaMoM, mcaMedian, mtpPlan, nadirCurve, partialExchangeAnemia, partialExchangePoly,
  potassiumLoad, reboundFraction, reconstitute, redCellDose, supernatantK, thresholdPanel, txaDose,
  type AgeBand, type Support,
} from '@/lib/clinical/neo';

/* ───────────────────────── shared pieces ───────────────────────── */

const HUE = { rbc: 0, plt: 35, plasma: 48, k: 275, bili: 48, baby: 185, mum: 320 } as const;

function Presets<T>({ items, onPick, label = 'Presets' }: { items: { l: string; v: T }[]; onPick: (v: T) => void; label?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">{label}:</span>
      {items.map((p) => (
        <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">
          {p.l}
        </button>
      ))}
    </div>
  );
}

function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-2 border-b py-1.5 text-sm last:border-0">
      <span className="text-muted-foreground">{k}</span>
      <span className="min-w-0">{children}</span>
    </div>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{children}</p>;
}

/** Steps an animation, pausing when the tab is hidden and starting paused under reduced motion. */
function usePlayer(step: number, setStep: (n: number) => void, max: number, ms = 300) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => {
      if (document.hidden) { setPlaying(false); return; }
      if (step >= max) setPlaying(false);
      else setStep(step + 1);
    }, ms);
    return () => window.clearTimeout(t);
  }, [playing, step, max, setStep, ms]);
  return { playing, setPlaying };
}

/* ───────────────────────── 1. nadir-curve ───────────────────────── */

function NadirCurve() {
  const [which, setWhich] = useState('p10');
  const [phleb, setPhleb] = useState(6);
  const [showThresh, setShowThresh] = useState(true);
  const spec = NADIRS.find((n) => n.id === which) ?? NADIRS[0];
  const bvPerKg = which === 'term' ? 85 : 100;
  const clean = useMemo(() => nadirCurve(spec, 0, bvPerKg), [spec, bvPerKg]);
  const bled = useMemo(() => nadirCurve(spec, phleb, bvPerKg), [spec, phleb, bvPerKg]);
  const nadirWithLoss = bled.reduce((a, b) => (b[1] < a[1] ? b : a), bled[0]);
  const support: Support = 'off';
  return (
    <Frame id="nadir-curve" title="Physiological anaemia, and what sampling adds to it" sub="The nadir value and week are the cited figures; the shape between birth and nadir is schematic." src={['ne-msd', 'ne-cpg24', 'ne-bsh16']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented value={which} options={NADIRS.map((n) => ({ v: n.id, l: n.label }))} onChange={setWhich} label="Infant" />
        <Slider label="Phlebotomy loss" value={phleb} min={0} max={15} step={1} unit=" mL/kg/week" onChange={setPhleb} hint="Laboratory sampling, line flushes and discards" accent={`hsl(${HUE.rbc} 70% 50%)`} />
      </div>
      <div className="mt-3">
        <Toggle label="Show the 2024 guideline thresholds" on={showThresh} onChange={setShowThresh} hint="Off respiratory support: 10, 8.5 then 7 g/dL" />
      </div>
      <div className="mt-3 min-w-0">
        <Plot w={360} h={230} x={[0, 16]} y={[5, 17]} xLabel="Postnatal week" yLabel="Haemoglobin g/dL" xTicks={[0, 2, 4, 6, 8, 10, 12, 14, 16]} yTicks={[6, 8, 10, 12, 14, 16]} title={`Haemoglobin against postnatal week, ${spec.label}`}>
          {(sx, sy) => (
            <g>
              {showThresh && [1, 2, 3].map((wk) => {
                const t = cpg24Threshold(wk, support);
                const x0 = sx(wk === 1 ? 0 : wk === 2 ? 1 : 2);
                const x1 = sx(wk === 3 ? 16 : wk);
                return <line key={`t${wk}`} x1={x0} x2={x1} y1={sy(t)} y2={sy(t)} stroke={`hsl(${HUE.k} 70% 50%)`} strokeWidth={2} strokeDasharray="5 3" />;
              })}
              <path d={pathOf(clean, sx, sy)} fill="none" stroke="currentColor" strokeOpacity={0.4} strokeWidth={2} strokeDasharray="3 3" />
              <path d={pathOf(bled, sx, sy)} fill="none" stroke={`hsl(${HUE.rbc} 70% 50%)`} strokeWidth={2.5} />
              <circle cx={sx(nadirWithLoss[0])} cy={sy(nadirWithLoss[1])} r={4} fill={`hsl(${HUE.rbc} 70% 45%)`} />
              <text x={sx(nadirWithLoss[0]) + 6} y={sy(nadirWithLoss[1]) + 12} fontSize={10} fill="currentColor">{nadirWithLoss[1].toFixed(1)} at week {nadirWithLoss[0]}</text>
            </g>
          )}
        </Plot>
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><span className="inline-block h-0.5 w-5" style={{ background: `hsl(${HUE.rbc} 70% 50%)` }} /> with sampling</span>
        <span className="flex items-center gap-1"><span className="inline-block h-0.5 w-5 border-t border-dashed border-current" /> physiology alone</span>
        {showThresh && <span className="flex items-center gap-1"><span className="inline-block h-0.5 w-5" style={{ background: `hsl(${HUE.k} 70% 50%)` }} /> 2024 threshold, off support</span>}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Cited nadir" value={`${spec.nadirHb.toFixed(1)} g/dL`} />
        <Stat label="Cited nadir week" value={`${spec.nadirWeek}`} />
        <Stat label="With sampling" value={`${nadirWithLoss[1].toFixed(1)} g/dL`} tone={`hsl(${HUE.rbc} 70% 45%)`} />
        <Stat label="Blood volume" value={`${bvPerKg} mL/kg`} />
      </div>
      <Verdict tone={nadirWithLoss[1] < cpg24Threshold(3, 'off') ? 'warn' : 'ok'} title={nadirWithLoss[1] < cpg24Threshold(3, 'off') ? `Sampling pushes the nadir below the week 3 threshold of ${cpg24Threshold(3, 'off')} g/dL` : `The nadir stays above the week 3 threshold of ${cpg24Threshold(3, 'off')} g/dL`}>
        {phleb > 0
          ? `At ${phleb} mL/kg/week this infant loses ${(phleb * spec.nadirWeek).toFixed(0)} mL/kg of blood by the nadir week, which is ${((phleb * spec.nadirWeek / bvPerKg) * 100).toFixed(0)}% of one blood volume. Sampling is the part of the curve you can change.`
          : 'Set a sampling loss to see what the laboratory contributes. Microsampling, point-of-care gases and dropping an unnecessary crossmatch all move this line.'}
      </Verdict>
      <Note>Term nadir 9 to 11 g/dL (90 to 110 g/L) at 2 to 3 months; preterm 8 to 10 g/dL (80 to 100 g/L) at 4 to 12 weeks. The nadir alone is not an indication: the threshold rules decide.</Note>
    </Frame>
  );
}

/* ───────────────────────── 2. neo-xm (showpiece) ───────────────────────── */

type Abo = 'O' | 'A' | 'B' | 'AB';
const ABO: Abo[] = ['O', 'A', 'B', 'AB'];
/** Which ABO groups of red cells a recipient can receive. */
const RBC_OK: Record<Abo, Abo[]> = { O: ['O'], A: ['O', 'A'], B: ['O', 'B'], AB: ['O', 'A', 'B', 'AB'] };

function Triangle({ mum, baby, unit, antigen, rhMum, rhBaby, rhUnit }: { mum: Abo; baby: Abo; unit: Abo; antigen: string | null; rhMum: boolean; rhBaby: boolean; rhUnit: boolean }) {
  const node = (x: number, y: number, label: string, group: string, hue: number, sub: string) => (
    <g>
      <circle cx={x} cy={y} r={27} fill={`hsl(${hue} 70% 50% / .15)`} stroke={`hsl(${hue} 60% 45%)`} strokeWidth={1.5} />
      <text x={x} y={y - 4} textAnchor="middle" fontSize={14} fontWeight={700} fill="currentColor">{group}</text>
      <text x={x} y={y + 9} textAnchor="middle" fontSize={8} fill="currentColor" opacity={0.75}>{sub}</text>
      <text x={x} y={y + 42} textAnchor="middle" fontSize={10} fill="currentColor">{label}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 340 200" className="h-auto w-full" role="img" aria-label={`Mother group ${mum}, infant group ${baby}, unit group ${unit}`}>
      <title>{`Mother ${mum}${rhMum ? ' RhD positive' : ' RhD negative'}, infant ${baby}${rhBaby ? ' RhD positive' : ' RhD negative'}, unit ${unit}${rhUnit ? ' RhD positive' : ' RhD negative'}`}</title>
      <g className="text-muted-foreground">
        <line x1={60} y1={52} x2={170} y2={128} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="4 3" />
        <line x1={280} y1={52} x2={170} y2={128} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="4 3" />
        <line x1={60} y1={52} x2={280} y2={52} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="4 3" />
        <text x={170} y={44} textAnchor="middle" fontSize={9} fill="currentColor">antibody screen uses either sample</text>
        <text x={96} y={104} fontSize={9} fill="currentColor">IgG crosses</text>
        <text x={196} y={104} fontSize={9} fill="currentColor">must suit both</text>
      </g>
      {node(60, 52, 'Mother', `${mum}${rhMum ? '+' : '-'}`, HUE.mum, 'plasma')}
      {node(280, 52, 'Unit', `${unit}${rhUnit ? '+' : '-'}`, HUE.rbc, antigen ? `${antigen} neg` : 'red cells')}
      {node(170, 128, 'Infant', `${baby}${rhBaby ? '+' : '-'}`, HUE.baby, 'forward only')}
    </svg>
  );
}

function NeoXm() {
  const [mum, setMum] = useState<Abo>('O');
  const [baby, setBaby] = useState<Abo>('A');
  const [rhMum, setRhMum] = useState(false);
  const [rhBaby, setRhBaby] = useState(true);
  const [screen, setScreen] = useState<'neg' | 'antiD' | 'antiK'>('antiD');
  const [dat, setDat] = useState(true);
  const [days, setDays] = useState(3);
  const [largeVolume, setLargeVolume] = useState(false);

  const antigen = screen === 'antiD' ? 'D' : screen === 'antiK' ? 'K' : null;
  // Group O red cells are compatible with the infant and with any maternal anti-A or anti-B,
  // so they are the default for an infant under 4 months whatever the two groups are.
  const unitAbo: Abo = 'O';
  const groupSpecificPossible = RBC_OK[baby].includes(baby) && RBC_OK[mum].includes(baby);
  const unitRh = !(screen === 'antiD' || !rhBaby || !rhMum);
  const under4m = days < 120;
  const needRepeat = screen !== 'neg';

  const tests = [
    { t: 'Infant ABO, forward (red cell) group only', now: true, why: 'No predictable anti-A or anti-B, so there is no valid reverse group.' },
    { t: 'Infant RhD', now: true, why: 'Needed to choose the unit and, with the mother\u2019s type, to interpret the direct antiglobulin test.' },
    { t: 'Antibody screen, maternal sample preferred', now: true, why: 'Any antibody in the baby is maternal IgG. The maternal sample holds more of it and spares the baby blood.' },
    { t: 'Direct antiglobulin test on the infant', now: dat, why: 'Positive here points to maternal IgG coating infant cells: anti-A,B from a group O mother, or an alloantibody.' },
    { t: 'Infant plasma against A1 and B cells', now: mum === 'O' && baby !== 'O', why: 'Only needed if group-specific rather than group O red cells are planned, to look for passive maternal anti-A or anti-B.' },
    { t: 'Repeat screen before the next transfusion', now: needRepeat, why: needRepeat ? 'A positive screen must be followed until the maternal antibody has cleared.' : 'A negative screen covers the admission to 4 months of age.' },
    { t: 'Crossmatch', now: needRepeat || largeVolume, why: needRepeat ? 'Required while a maternal antibody is present, against maternal plasma where available.' : 'May be omitted while the screen stays negative, which is one way iatrogenic blood loss is cut.' },
  ];

  return (
    <Frame id="neo-xm" title="What the blood bank does for a baby under 4 months" sub="Mother, infant and unit: one triangle decides the group, the antigen and the tests." src={['ne-cbs', 'ne-bsh16', 'ne-hbs']}>
      <Presets
        items={[
          { l: 'Group O mother, group A baby, ABO HDFN', v: { mum: 'O' as Abo, baby: 'A' as Abo, rhMum: true, rhBaby: true, screen: 'neg' as const, dat: true, days: 2, lv: false } },
          { l: 'Anti-D, RhD negative mother', v: { mum: 'A' as Abo, baby: 'A' as Abo, rhMum: false, rhBaby: true, screen: 'antiD' as const, dat: true, days: 1, lv: false } },
          { l: 'Anti-K, exchange planned', v: { mum: 'O' as Abo, baby: 'O' as Abo, rhMum: true, rhBaby: true, screen: 'antiK' as const, dat: true, days: 1, lv: true } },
          { l: 'Stable preterm, 3rd top-up', v: { mum: 'B' as Abo, baby: 'B' as Abo, rhMum: true, rhBaby: true, screen: 'neg' as const, dat: false, days: 24, lv: false } },
        ]}
        onPick={(v) => { setMum(v.mum); setBaby(v.baby); setRhMum(v.rhMum); setRhBaby(v.rhBaby); setScreen(v.screen); setDat(v.dat); setDays(v.days); setLargeVolume(v.lv); }}
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Segmented value={mum} options={ABO.map((g) => ({ v: g, l: g }))} onChange={setMum} label="Mother ABO" />
        <Segmented value={baby} options={ABO.map((g) => ({ v: g, l: g }))} onChange={setBaby} label="Infant ABO" />
        <Toggle label="Mother RhD positive" on={rhMum} onChange={setRhMum} />
        <Toggle label="Infant RhD positive" on={rhBaby} onChange={setRhBaby} />
        <Segmented value={screen} options={[{ v: 'neg', l: 'Screen negative' }, { v: 'antiD', l: 'Anti-D' }, { v: 'antiK', l: 'Anti-K' }]} onChange={setScreen} label="Antibody screen" />
        <Slider label="Infant age" value={days} min={0} max={180} step={1} unit=" days" onChange={setDays} hint={under4m ? 'Under 4 months: the special rules apply' : 'Over 4 months: adult rules, reverse group and crossmatch'} />
        <Toggle label="Infant direct antiglobulin test positive" on={dat} onChange={setDat} />
        <Toggle label="Exchange or large-volume transfusion" on={largeVolume} onChange={setLargeVolume} hint="Changes the unit specification, not the serology" />
      </div>

      <div className="mt-4 rounded-xl bg-muted/50 p-3">
        <Triangle mum={mum} baby={baby} unit={unitAbo} antigen={antigen} rhMum={rhMum} rhBaby={rhBaby} rhUnit={unitRh} />
      </div>

      <div className="mt-3" aria-live="polite">
        <Verdict tone={under4m ? 'info' : 'warn'} title={under4m ? `Issue group ${unitAbo} ${unitRh ? 'RhD positive' : 'RhD negative'}${antigen ? `, ${antigen} negative` : ''} red cells` : 'Over 4 months: test as an adult'}>
          {under4m
            ? `Group O red cells are compatible with the infant and with any maternal anti-A or anti-B, which is why most services default to them under 4 months${groupSpecificPossible && mum !== 'O' ? `; group ${baby} units are also acceptable to both here, if the infant plasma shows no anti-A or anti-B` : ''}. ${antigen ? `The maternal anti-${antigen} means the unit must be ${antigen} negative and crossmatch compatible with maternal plasma until that antibody has cleared.` : 'With a negative screen no crossmatch is needed and the screen is not repeated during this admission.'}`
            : 'From 4 months the infant makes its own antibodies: full forward and reverse group, a screen on the infant sample within 3 days of transfusion, and a crossmatch.'}
        </Verdict>
      </div>

      <ul className="mt-3 space-y-1.5">
        {tests.map((t) => (
          <li key={t.t} className={cn('rounded-xl border p-2 text-sm', t.now ? 'border-primary/40 bg-primary/5' : 'opacity-60')}>
            <span className="font-semibold">{t.now ? 'Do it' : 'Not needed'}: </span>{t.t}
            <span className="block text-xs text-muted-foreground">{t.why}</span>
          </li>
        ))}
      </ul>

      {largeVolume && (
        <Verdict tone="warn" title="Large-volume or exchange: the unit specification changes">
          Fresh, before the end of day 5 after donation. Irradiated and used within 24 hours of irradiation, not the 14 days allowed for a standard-rate top-up. Haemoglobin S negative. Negative for high-titre anti-A and anti-B. Reconstituted to a haematocrit of 0.50 to 0.60. CMV-seronegative units are needed for intrauterine transfusion.
        </Verdict>
      )}
      <Note>US practice first. UK newborn policy additionally requires haemoglobin S negative red cells for top-ups as well as exchanges, and specifies an indirect antiglobulin crossmatch against maternal plasma for exchange units.</Note>
    </Frame>
  );
}

/* ───────────────────────── 3. aliquot-lab ───────────────────────── */

function AliquotLab() {
  const [weight, setWeight] = useState(0.9);
  const [mlPerKg, setMlPerKg] = useState(15);
  const [n, setN] = useState(4);
  const [intervalDays, setInterval] = useState(7);
  const [irradiate, setIrradiate] = useState(true);
  const plan = aliquotPlan(weight, mlPerKg, n);
  const perAliquot = plan.perTransfusionMl;
  const collectedOn = 2;
  const rows = Array.from({ length: plan.transfusions }, (_, i) => {
    const day = collectedOn + i * intervalDays;
    const unitIndex = Math.floor(i / plan.aliquotsPerUnit);
    const unitDay = day - unitIndex * plan.aliquotsPerUnit * intervalDays;
    const k = supernatantK(Math.min(42, unitDay), irradiate ? Math.min(42, unitDay) : null);
    const load = potassiumLoad(weight, mlPerKg, 0.6, k, 240, false);
    return { i, day, unitIndex, unitDay: Math.min(42, unitDay), k, load };
  });
  return (
    <Frame id="aliquot-lab" title="One unit, one baby: donor exposures and the potassium at each aliquot" sub="A dedicated unit keeps its original expiry, so the course comes from one donor." src={['ne-cbs', 'ne-circular', 'ne-k']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Weight" value={weight} min={0.4} max={4} step={0.1} unit=" kg" onChange={setWeight} />
        <Slider label="Volume" value={mlPerKg} min={10} max={20} step={1} unit=" mL/kg" onChange={setMlPerKg} />
        <Slider label="Transfusions over the course" value={n} min={1} max={8} step={1} unit="" onChange={setN} />
        <Slider label="Interval" value={intervalDays} min={2} max={14} step={1} unit=" days" onChange={setInterval} />
      </div>
      <div className="mt-3"><Toggle label="Irradiate each aliquot at issue" on={irradiate} onChange={setIrradiate} hint="Irradiation doubles supernatant potassium, and it doubles again over the next 24 hours" /></div>

      <div className="mt-4 min-w-0">
        <svg viewBox="0 0 340 120" className="h-auto w-full" role="img" aria-label={`One ${plan.unitVolumeMl} mL unit split into aliquots of ${perAliquot} mL`}>
          <title>{`One ${plan.unitVolumeMl} mL unit divided into ${plan.aliquotsPerUnit} aliquots of ${perAliquot.toFixed(0)} mL`}</title>
          <rect x={12} y={18} width={200} height={58} rx={8} fill={`hsl(${HUE.rbc} 70% 45% / .25)`} stroke={`hsl(${HUE.rbc} 60% 40%)`} />
          <rect x={92} y={8} width={40} height={12} rx={3} fill="none" stroke="currentColor" strokeOpacity={0.5} />
          {Array.from({ length: Math.min(14, plan.aliquotsPerUnit) }, (_, k) => (
            <line key={`sp${k}`} x1={12 + ((k + 1) * 200) / Math.min(14, plan.aliquotsPerUnit)} x2={12 + ((k + 1) * 200) / Math.min(14, plan.aliquotsPerUnit)} y1={18} y2={76} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="3 2" />
          ))}
          <text x={112} y={52} textAnchor="middle" fontSize={11} fontWeight={600} fill="currentColor">{plan.unitVolumeMl} mL unit</text>
          <text x={112} y={92} textAnchor="middle" fontSize={10} fill="currentColor" className="text-muted-foreground">{plan.aliquotsPerUnit} aliquots of {perAliquot.toFixed(0)} mL</text>
          {Array.from({ length: Math.min(3, plan.aliquotsPerUnit) }, (_, k) => (
            <g key={`sy${k}`}>
              <rect x={240} y={14 + k * 28} width={52} height={16} rx={3} fill={`hsl(${HUE.rbc} 70% 45% / .35)`} stroke={`hsl(${HUE.rbc} 60% 40%)`} />
              <rect x={292} y={18 + k * 28} width={16} height={8} rx={2} fill="currentColor" opacity={0.4} />
              <text x={266} y={26 + k * 28} textAnchor="middle" fontSize={8} fill="currentColor">{perAliquot.toFixed(0)} mL</text>
            </g>
          ))}
          <text x={266} y={110} textAnchor="middle" fontSize={9} fill="currentColor" className="text-muted-foreground">syringes, sterile connection</text>
        </svg>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Per transfusion" value={`${perAliquot.toFixed(0)} mL`} />
        <Stat label="Aliquots per unit" value={plan.aliquotsPerUnit} />
        <Stat label="Donors, dedicated unit" value={plan.dedicatedExposures} tone={`hsl(150 60% 38%)`} />
        <Stat label="Donors, fresh each time" value={plan.freshExposures} tone={`hsl(${HUE.rbc} 70% 45%)`} />
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[22rem] text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b text-left"><th className="py-1 pr-2">Transfusion</th><th className="pr-2">Postnatal day</th><th className="pr-2">Unit age</th><th className="pr-2">Supernatant K+</th><th>Load</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.i} className="border-b last:border-0">
                <td className="py-1 pr-2">#{r.i + 1} <span className="text-xs text-muted-foreground">unit {r.unitIndex + 1}</span></td>
                <td className="pr-2 tabular-nums">{r.day}</td>
                <td className="pr-2 tabular-nums">day {r.unitDay}</td>
                <td className="pr-2 tabular-nums">{r.k} mmol/L</td>
                <td className="tabular-nums">{r.load.mmolPerKg} mmol/kg</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Verdict tone={plan.dedicatedExposures < plan.freshExposures ? 'ok' : 'info'} title={`${plan.freshExposures - plan.dedicatedExposures} donor exposures avoided`}>
        A dedicated unit covers {plan.aliquotsPerUnit} aliquot{plan.aliquotsPerUnit === 1 ? '' : 's'} of {perAliquot.toFixed(0)} mL before its own expiry, so this course needs {plan.dedicatedExposures} donor{plan.dedicatedExposures === 1 ? '' : 's'} rather than {plan.freshExposures}. Asking for a unit under 7 days old for each transfusion forces a new donor every time, and ARIPI and ABC-PICU found no benefit from doing so. Even at the oldest aliquot the load here is {rows[rows.length - 1]?.load.mmolPerKg ?? 0} mmol/kg over 4 hours peripherally, which is why freshness is an exchange and bypass question rather than a top-up question.
      </Verdict>
    </Frame>
  );
}

/* ───────────────────────── 4. k-load ───────────────────────── */

function KLoadTool() {
  const [weight, setWeight] = useState(3);
  const [mlPerKg, setMlPerKg] = useState(25);
  const [minutes, setMinutes] = useState(20);
  const [unitDay, setUnitDay] = useState(26);
  const [irradDay, setIrradDay] = useState(22);
  const [unitHct, setUnitHct] = useState(0.6);
  const [washed, setWashed] = useState(false);
  const [central, setCentral] = useState(true);
  const irr = Math.min(irradDay, unitDay);
  const k = supernatantK(unitDay, irr, washed);
  const load = potassiumLoad(weight, mlPerKg, unitHct, k, minutes, central);
  const fresh = supernatantK(3, 3, false);
  const freshLoad = potassiumLoad(weight, mlPerKg, unitHct, fresh, minutes, central);
  return (
    <Frame id="k-load" title="Potassium: the load, the rate and the route" sub="Only the supernatant carries free potassium, so the haematocrit matters as much as the volume." src={['ne-k', 'ne-bsh16']}>
      <Presets
        items={[
          { l: 'Top-up, 15 mL/kg over 4 h', v: { w: 1.2, ml: 15, min: 240, d: 20, ir: 20, hct: 0.6, wash: false, c: false } },
          { l: 'Circuit prime, 25 mL/kg central', v: { w: 3, ml: 25, min: 20, d: 26, ir: 22, hct: 0.6, wash: false, c: true } },
          { l: 'Exchange, fresh and freshly irradiated', v: { w: 3, ml: 160, min: 120, d: 4, ir: 4, hct: 0.55, wash: false, c: true } },
          { l: 'Old irradiated unit, washed', v: { w: 3, ml: 25, min: 20, d: 30, ir: 20, hct: 0.6, wash: true, c: true } },
        ]}
        onPick={(v) => { setWeight(v.w); setMlPerKg(v.ml); setMinutes(v.min); setUnitDay(v.d); setIrradDay(v.ir); setUnitHct(v.hct); setWashed(v.wash); setCentral(v.c); }}
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Weight" value={weight} min={0.5} max={20} step={0.1} unit=" kg" onChange={setWeight} />
        <Slider label="Volume" value={mlPerKg} min={5} max={200} step={5} unit=" mL/kg" onChange={setMlPerKg} />
        <Slider label="Given over" value={minutes} min={5} max={240} step={5} unit=" min" onChange={setMinutes} />
        <Slider label="Unit age" value={unitDay} min={0} max={42} step={1} unit=" days" onChange={(v) => { setUnitDay(v); if (irradDay > v) setIrradDay(v); }} />
        <Slider label="Irradiated on storage day" value={irr} min={0} max={42} step={1} unit="" onChange={(v) => setIrradDay(Math.min(v, unitDay))} hint={`${unitDay - irr} day(s) since irradiation`} />
        <Slider label="Unit haematocrit" value={unitHct} min={0.5} max={0.8} step={0.01} unit="" onChange={setUnitHct} hint={`Supernatant is ${((1 - unitHct) * 100).toFixed(0)}% of the volume`} />
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Toggle label="Washed before issue" on={washed} onChange={setWashed} hint="Took supernatant potassium from over 20 to 0.8 mmol/L in a bypass series" />
        <Toggle label="Central line" on={central} onChange={setCentral} hint="Central delivery is more often implicated than peripheral, which allows reuptake on the way" />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Supernatant K+" value={`${k} mmol/L`} tone={`hsl(${HUE.k} 70% 45%)`} />
        <Stat label="Supernatant given" value={`${load.supernatantMl} mL`} />
        <Stat label="Potassium load" value={`${load.mmol} mmol`} />
        <Stat label="Per kilogram" value={`${load.mmolPerKg} mmol/kg`} tone={load.tone === 'stop' ? 'hsl(0 70% 45%)' : undefined} />
      </div>
      <div className="mt-3">
        <Verdict tone={load.tone} title={load.tone === 'stop' ? 'High load delivered fast' : load.tone === 'warn' ? 'Load worth a second look' : 'Load is small'}>
          {load.mmolPerKg} mmol/kg over {minutes} minutes is {load.mmolPerKgPerMin} mmol/kg/min {central ? 'into a central line' : 'peripherally'}. A fresh, freshly irradiated unit at the same volume would deliver {freshLoad.mmolPerKg} mmol/kg, and washing takes the supernatant to 0.8 mmol/L. One red cell transfusion can double an infant plasma potassium; what turns a load into an arrest is the combination of a high supernatant concentration, a large volume per kilogram, a fast rate and a central route. There is no published cut-off, so the bands here are a teaching scale, not a rule.
        </Verdict>
      </div>
      <Note>Freshness is worth asking for in four situations: exchange transfusion, intrauterine transfusion, cardiopulmonary bypass and rapid large-volume central transfusion. For a 15 mL/kg top-up at a standard rate the trials found nothing, and insisting on fresh units costs donor exposures.</Note>
    </Frame>
  );
}

/* ───────────────────────── 5. neo-threshold-engine (showpiece) ───────────────────────── */

function ThresholdEngine() {
  const [day, setDay] = useState(16);
  const [support, setSupport] = useState<Support>('on');
  const [critical, setCritical] = useState(false);
  const [hb, setHb] = useState(9.4);
  const [weight, setWeight] = useState(0.9);
  const [capillary, setCapillary] = useState(false);
  const [mlPerKg, setMlPerKg] = useState(15);
  const p = thresholdPanel(day, support, critical, hb);
  const dose = redCellDose(weight, hb, hb + 10, 4, 0.6, 100, mlPerKg, 4);
  const rise = expectedRise(weight, weight * mlPerKg, 0.6, 100);
  const cards: { k: string; name: string; value: string; verdict: string; tone: 'ok' | 'warn' | 'stop' | 'info'; note: string }[] = [
    { k: 'cpg', name: '2024 guideline', value: `${p.cpg} g/dL`, verdict: p.transfuseCpg ? 'Transfuse' : 'Hold', tone: p.transfuseCpg ? 'warn' : 'ok', note: 'Conditional recommendation, moderate certainty. This is the one to follow.' },
    { k: 'topl', name: 'TOP lower arm', value: `${p.topLower} g/dL`, verdict: p.transfuseTopLower ? 'Transfuse' : 'Hold', tone: p.transfuseTopLower ? 'warn' : 'ok', note: 'The arm that did no worse in 1824 infants, with fewer transfusions.' },
    { k: 'toph', name: 'TOP higher arm', value: `${p.topHigher} g/dL`, verdict: hb < p.topHigher ? 'Transfuse' : 'Hold', tone: 'info', note: 'The comparison arm. Equivalent outcomes, more transfusions: not a recommendation.' },
    { k: 'ettno', name: 'ETTNO restrictive', value: `Hct <${p.ettnoRestrictiveHct}% (about ${hctToHb(p.ettnoRestrictiveHct)} g/dL)`, verdict: hb < hctToHb(p.ettnoRestrictiveHct) ? 'Transfuse' : 'Hold', tone: 'info', note: `Haematocrit trigger, ${critical ? 'critical condition' : 'non-critical'}. The haemoglobin shown is a one-third conversion, not a trial figure.` },
  ];
  const max = 14;
  return (
    <Frame id="neo-threshold-engine" title="Transfuse or not: four published answers side by side" sub="Two coordinates decide: postnatal week, and whether the baby is on respiratory support." src={['ne-cpg24', 'ne-topprot', 'ne-ettno', 'ne-aabb24']}>
      <Presets
        items={[
          { l: 'Day 4, ventilated, 10.6 g/dL', v: { d: 4, s: 'on' as Support, c: true, h: 10.6, w: 0.71 } },
          { l: 'Day 12, CPAP, 10.6 g/dL', v: { d: 12, s: 'on' as Support, c: false, h: 10.6, w: 0.85 } },
          { l: 'Day 24, cannula 0.5 L/min, 7.8 g/dL', v: { d: 24, s: 'off' as Support, c: false, h: 7.8, w: 1.1 } },
          { l: 'Day 30, room air, 6.6 g/dL', v: { d: 30, s: 'off' as Support, c: false, h: 6.6, w: 1.25 } },
        ]}
        onPick={(v) => { setDay(v.d); setSupport(v.s); setCritical(v.c); setHb(v.h); setWeight(v.w); }}
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Postnatal day" value={day} min={1} max={60} step={1} unit="" onChange={setDay} hint={`Postnatal week ${p.week}`} />
        <Slider label="Haemoglobin" value={hb} min={5} max={16} step={0.1} unit=" g/dL" onChange={setHb} hint={`${(hb * 10).toFixed(0)} g/L`} accent={`hsl(${HUE.rbc} 70% 50%)`} />
        <Segmented value={support} options={[{ v: 'on', l: 'On respiratory support' }, { v: 'off', l: 'No or minimal support' }]} onChange={setSupport} label="Respiratory support" />
        <Slider label="Weight" value={weight} min={0.4} max={4} step={0.05} unit=" kg" onChange={setWeight} />
        <Toggle label="Critical condition (ETTNO definition)" on={critical} onChange={setCritical} hint="Invasive ventilation, or sepsis with circulatory failure: only ETTNO splits on this" />
        <Toggle label="Capillary (heel prick) sample" on={capillary} onChange={setCapillary} hint="Capillary haemoglobin reads higher than a central sample; no correction is applied here" />
      </div>

      <div className="mt-4 min-w-0">
        <Plot w={360} h={150} x={[0, max]} y={[0, 5]} xLabel="Haemoglobin g/dL" xTicks={[6, 8, 10, 12, 14]} pad={{ l: 8, r: 10, t: 10, b: 32 }} title="This haemoglobin against each published threshold">
          {(sx, sy) => (
            <g>
              {cards.map((c, i) => {
                const t = c.k === 'cpg' ? p.cpg : c.k === 'topl' ? p.topLower : c.k === 'toph' ? p.topHigher : hctToHb(p.ettnoRestrictiveHct);
                const y = sy(4.3 - i);
                return (
                  <g key={c.k}>
                    <rect x={sx(0)} y={y - 7} width={sx(t) - sx(0)} height={14} rx={3} fill={`hsl(${HUE.k} 70% 50% / .18)`} />
                    <line x1={sx(t)} x2={sx(t)} y1={y - 10} y2={y + 10} stroke={`hsl(${HUE.k} 70% 45%)`} strokeWidth={2} />
                    <text x={sx(0) + 4} y={y + 4} fontSize={9} fill="currentColor">{c.name}</text>
                  </g>
                );
              })}
              <line x1={sx(hb)} x2={sx(hb)} y1={sy(4.8)} y2={sy(0.4)} stroke={`hsl(${HUE.rbc} 70% 45%)`} strokeWidth={2.5} />
              <text x={sx(hb)} y={sy(4.95)} textAnchor="middle" fontSize={10} fontWeight={700} fill={`hsl(${HUE.rbc} 70% 45%)`}>{hb.toFixed(1)}</text>
            </g>
          )}
        </Plot>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {cards.map((c) => (
          <div key={c.k} className={cn('rounded-xl border p-2.5 text-sm', c.verdict === 'Transfuse' ? 'border-amber-500/50 bg-amber-500/10' : 'border-emerald-500/40 bg-emerald-500/5')}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold">{c.name}</span>
              <span className="text-xs font-bold uppercase tracking-wide">{c.verdict}</span>
            </div>
            <div className="tabular-nums">{c.value}</div>
            <div className="mt-0.5 text-xs text-muted-foreground">{c.note}</div>
          </div>
        ))}
      </div>

      <div className="mt-3" aria-live="polite">
        <Verdict tone={p.transfuseCpg ? 'warn' : 'ok'} title={p.transfuseCpg ? `Below the 2024 threshold of ${p.cpg} g/dL for week ${p.week} ${support === 'on' ? 'on support' : 'off support'}` : `At or above the 2024 threshold of ${p.cpg} g/dL`}>
          {p.transfuseCpg ? (
            <>Give {mlPerKg} mL/kg, which is {(weight * mlPerKg).toFixed(0)} mL over {dose.hours} hours at {(weight * mlPerKg / dose.hours).toFixed(0)} mL/h. Mass balance predicts a rise of about {rise} g/dL from a unit of haematocrit 0.60 at a blood volume of 100 mL/kg; the observed increment is often smaller, so measure it. {capillary && 'This haemoglobin came from a heel prick, which reads higher than a central sample: confirm on the same site you will use to judge the response.'}</>
          ) : (
            <>No transfusion by the 2024 guideline. The thresholds step down with each of the first three weeks, so the same haemoglobin can be transfusable one week and not the next. {capillary && 'A capillary sample reads higher than a central one, so a borderline value is worth repeating on the same site.'}</>
          )}
        </Verdict>
      </div>
      <div className="mt-3"><Slider label="Volume if transfusing" value={mlPerKg} min={10} max={20} step={1} unit=" mL/kg" onChange={setMlPerKg} hint="15 mL/kg over 4 hours is the default; 20 mL/kg is the cap for a top-up" /></div>
    </Frame>
  );
}

/* ───────────────────────── 6. neo-dose ───────────────────────── */

type Product = 'rbc' | 'plt' | 'plasma' | 'cryo';
function NeoDose() {
  const [weight, setWeight] = useState(1.1);
  const [product, setProduct] = useState<Product>('rbc');
  const [mlPerKg, setMlPerKg] = useState(15);
  const [hours, setHours] = useState(4);
  const [band, setBand] = useState<AgeBand>('preterm');
  const limits: Record<Product, { lo: number; hi: number; label: string; effect: (w: number, v: number) => string; hue: number }> = {
    rbc: { lo: 10, hi: 20, label: 'Red cells', hue: HUE.rbc, effect: (w, v) => `about ${expectedRise(w, v, 0.6, BLOOD_VOLUME[band].ml)} g/dL by mass balance (observed increment is often smaller: 15 mL/kg is usually quoted as about 2 g/dL)` },
    plt: { lo: 5, hi: 10, label: 'Platelets', hue: HUE.plt, effect: () => 'an increment of 50 to 100 x10^9/L (50,000 to 100,000/uL) in a term infant' },
    plasma: { lo: 10, hi: 20, label: 'Plasma', hue: HUE.plasma, effect: () => 'about a 20% rise in factor activity without ongoing consumption' },
    cryo: { lo: 5, hi: 10, label: 'Cryoprecipitate', hue: 20, effect: () => 'recheck the fibrinogen; 10 mL/kg with a maximum of 2 pools in major haemorrhage' },
  };
  const L = limits[product];
  useEffect(() => { setMlPerKg((v) => clamp(v, L.lo, L.hi)); }, [L.lo, L.hi]);
  const volume = weight * clamp(mlPerKg, L.lo, L.hi);
  const h = clamp(hours, 0.5, 4);
  const syringes = Math.max(1, Math.ceil(volume / 50));
  const bvShare = (volume / bloodVolumeMl(weight, band)) * 100;
  return (
    <Frame id="neo-dose" title="Dose, rate, syringes and the share of the circulation" sub="Every component in a newborn is a percentage of the blood volume." src={['ne-bsh16', 'ne-cbs', 'ne-circular']}>
      <Segmented value={product} options={(Object.keys(limits) as Product[]).map((k) => ({ v: k, l: limits[k].label }))} onChange={setProduct} label="Component" />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Weight" value={weight} min={0.4} max={10} step={0.1} unit=" kg" onChange={setWeight} />
        <Slider label="Dose" value={clamp(mlPerKg, L.lo, L.hi)} min={L.lo} max={L.hi} step={1} unit=" mL/kg" onChange={setMlPerKg} hint={`Published range ${L.lo} to ${L.hi} mL/kg`} accent={`hsl(${L.hue} 70% 50%)`} />
        <Slider label="Over" value={h} min={0.5} max={4} step={0.5} unit=" h" onChange={setHours} hint="Must finish within 4 hours of entering the bag" />
        <Segmented value={band} options={(Object.keys(BLOOD_VOLUME) as AgeBand[]).map((b) => ({ v: b, l: BLOOD_VOLUME[b].label }))} onChange={setBand} label="Blood volume" />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Volume" value={`${volume.toFixed(1)} mL`} tone={`hsl(${L.hue} 70% 45%)`} />
        <Stat label="Rate" value={`${(volume / h).toFixed(1)} mL/h`} />
        <Stat label="Syringes (50 mL)" value={syringes} />
        <Stat label="Share of blood volume" value={`${bvShare.toFixed(0)}%`} />
      </div>
      <div className="mt-3">
        <Verdict tone={bvShare > 25 ? 'warn' : 'info'} title={`${L.label}: ${volume.toFixed(1)} mL at ${(volume / h).toFixed(1)} mL/h`}>
          Expect {L.effect(weight, volume)}. At {BLOOD_VOLUME[band].ml} mL/kg this baby has {bloodVolumeMl(weight, band).toFixed(0)} mL of blood, so this dose is {bvShare.toFixed(0)}% of the circulation{bvShare > 25 ? ', which is large-volume territory: check the unit age, the irradiation time and the potassium, and consider warming.' : '.'} {product === 'rbc' && 'Donor exposures stay at one per unit if the same unit is aliquoted to its expiry.'}
        </Verdict>
      </div>
      <Note>{COMPONENT_DOSE.platelets.low} to {COMPONENT_DOSE.platelets.high} mL/kg platelets, {COMPONENT_DOSE.plasma.low} to {COMPONENT_DOSE.plasma.high} mL/kg plasma, {COMPONENT_DOSE.cryo.low} to {COMPONENT_DOSE.cryo.high} mL/kg cryoprecipitate. Above about 20 to 30 kg a child takes one adult platelet dose rather than a per-kilogram volume.</Note>
    </Frame>
  );
}

/* ───────────────────────── 7. planet2-lab ───────────────────────── */

const PLANET2 = {
  high: { label: 'Transfuse below 50 x10^9/L', n: 324, deathOrBleed: 85, death: 48, bpd: 169, bpdN: 269, transfused: 90 },
  low: { label: 'Transfuse below 25 x10^9/L', n: 329, deathOrBleed: 61, death: 34, bpd: 153, bpdN: 281, transfused: 53 },
};
function IconArray({ n, hit, hue, label }: { n: number; hit: number; hue: number; label: string }) {
  const cols = 20;
  const rows = Math.ceil(n / cols);
  const cells = Array.from({ length: n }, (_, i) => i);
  return (
    <svg viewBox={`0 0 ${cols * 8} ${rows * 8}`} className="h-auto w-full" role="img" aria-label={label}>
      <title>{label}</title>
      {cells.map((i) => (
        <circle key={i} cx={(i % cols) * 8 + 4} cy={Math.floor(i / cols) * 8 + 4} r={2.8} fill={i < hit ? `hsl(${hue} 70% 45%)` : 'currentColor'} opacity={i < hit ? 1 : 0.18} />
      ))}
    </svg>
  );
}
function Planet2Lab() {
  const [outcome, setOutcome] = useState<'deathOrBleed' | 'death' | 'bpd' | 'transfused'>('deathOrBleed');
  const [count, setCount] = useState(31);
  const [bleeding, setBleeding] = useState(false);
  const meta: Record<typeof outcome, { name: string; hue: number; stat: string }> = {
    deathOrBleed: { name: 'Death or major bleeding within 28 days', hue: HUE.rbc, stat: 'OR 1.57 (95% CI 1.06 to 2.32) for the 50 threshold' },
    death: { name: 'Death within 28 days', hue: 0, stat: 'OR 1.56 (0.95 to 2.55)' },
    bpd: { name: 'Bronchopulmonary dysplasia in survivors to 36 weeks', hue: 205, stat: 'OR 1.54 (1.03 to 2.30)' },
    transfused: { name: 'Received at least one platelet transfusion', hue: HUE.plt, stat: '90% against 53%' },
  };
  const pct = (arm: 'high' | 'low') => {
    const a = PLANET2[arm];
    if (outcome === 'transfused') return a.transfused;
    if (outcome === 'bpd') return Math.round((a.bpd / a.bpdN) * 100);
    return Math.round((a[outcome] / a.n) * 100);
  };
  const m = meta[outcome];
  const rule = bleeding ? 'bleeding' : count < 25 ? 'transfuse' : 'hold';
  return (
    <Frame id="planet2-lab" title="PlaNeT-2: what the higher platelet threshold cost" sub="100 babies in each arm. Filled circles are the outcome." src={['ne-planet2', 'ne-planet2risk', 'ne-plt2025']}>
      <Segmented value={outcome} options={[{ v: 'deathOrBleed', l: 'Death or bleed' }, { v: 'death', l: 'Death' }, { v: 'bpd', l: 'BPD' }, { v: 'transfused', l: 'Transfused' }]} onChange={setOutcome} label="Outcome" />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {(['high', 'low'] as const).map((arm) => (
          <div key={arm} className="rounded-xl border p-2.5">
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-semibold">{PLANET2[arm].label}</span>
              <span className="tabular-nums text-lg font-bold">{pct(arm)}%</span>
            </div>
            <div className="mt-2"><IconArray n={100} hit={pct(arm)} hue={m.hue} label={`${m.name}: ${pct(arm)} of 100 in the arm transfused ${PLANET2[arm].label}`} /></div>
          </div>
        ))}
      </div>
      <div className="mt-2 text-sm"><span className="font-semibold">{m.name}:</span> <span className="text-muted-foreground">{m.stat}</span></div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Slider label="This baby\u2019s platelet count" value={count} min={5} max={60} step={1} unit=" x10^9/L" onChange={setCount} hint={`${(count * 1000).toLocaleString()}/uL`} accent={`hsl(${HUE.plt} 70% 50%)`} />
        <Toggle label="Major bleeding, surgery or FNAIT with intracranial haemorrhage" on={bleeding} onChange={setBleeding} />
      </div>
      <div className="mt-3" aria-live="polite">
        <Verdict tone={rule === 'bleeding' ? 'warn' : rule === 'transfuse' ? 'warn' : 'ok'} title={rule === 'bleeding' ? 'Outside the 25 x10^9/L rule' : rule === 'transfuse' ? `Transfuse: ${count} x10^9/L is below 25` : `Hold: ${count} x10^9/L is at or above 25`}>
          {rule === 'bleeding'
            ? 'The 2025 AABB and ICTMG recommendation is for consumptive thrombocytopenia without major bleeding. Bleeding, major surgery and alloimmune thrombocytopenia with intracranial haemorrhage (hold 50 to 100 x10^9/L through the highest-risk period) are the exceptions.'
            : rule === 'transfuse'
              ? 'Transfusion below 25 x10^9/L in a neonate with consumptive thrombocytopenia and no major bleeding is a strong recommendation on high or moderate certainty evidence. Dose 5 to 10 mL/kg.'
              : 'The higher threshold arm had more death or major bleeding (26% against 19%) and more bronchopulmonary dysplasia. The risk-stratified reanalysis looked for a subgroup that benefited from the 50 threshold and found none: adjusted odds ratio 1.58 (1.08 to 2.33).'}
        </Verdict>
      </div>
      <Note>660 neonates under 34 weeks with a platelet count under 50 x10^9/L, median gestation 26.6 weeks. Percentages here are rounded to whole babies per hundred so the arrays can be read; the trial figures are 85/324 against 61/329 for death or major bleeding.</Note>
    </Frame>
  );
}

/* ───────────────────────── 8. neo-coag ───────────────────────── */

const COAG_REF = {
  d1: { pt: { mean: 13.0, lo: 10.6, hi: 16.2 }, aptt: { mean: 53.6, lo: 27.5, hi: 79.4 }, fib: { mean: 2.43, lo: 1.5, hi: 3.73 } },
  d5: { pt: { mean: 12.5, lo: 10.0, hi: 15.3 }, aptt: { mean: 50.5, lo: 29.6, hi: 74.1 }, fib: { mean: 2.8, lo: 1.6, hi: 4.18 } },
};
function RangeBar({ label, value, lo, hi, adultLo, adultHi, unit, max, hue }: { label: string; value: number; lo: number; hi: number; adultLo: number; adultHi: number; unit: string; max: number; hue: number }) {
  const pc = (v: number) => `${(clamp(v, 0, max) / max) * 100}%`;
  const inNeo = value >= lo && value <= hi;
  const inAdult = value >= adultLo && value <= adultHi;
  return (
    <div className="py-2">
      <div className="flex items-baseline justify-between text-sm"><span className="font-medium">{label}</span><span className="tabular-nums font-semibold">{value} {unit}</span></div>
      <div className="relative mt-1 h-7 rounded-md bg-muted">
        <div className="absolute top-0 h-3 rounded-sm" style={{ left: pc(adultLo), width: `calc(${pc(adultHi)} - ${pc(adultLo)})`, background: 'hsl(0 0% 50% / .35)' }} />
        <div className="absolute top-3.5 h-3 rounded-sm" style={{ left: pc(lo), width: `calc(${pc(hi)} - ${pc(lo)})`, background: `hsl(${hue} 70% 50% / .35)` }} />
        <div className="absolute top-0 h-7 w-0.5" style={{ left: pc(value), background: `hsl(${hue} 70% 40%)` }} />
      </div>
      <div className="mt-0.5 flex flex-wrap gap-x-3 text-xs">
        <span className={inNeo ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>{inNeo ? 'inside' : 'outside'} the 30 to 36 week range ({lo} to {hi})</span>
        <span className="text-muted-foreground">{inAdult ? 'inside' : 'outside'} the adult range ({adultLo} to {adultHi})</span>
      </div>
    </div>
  );
}
function NeoCoag() {
  const [dayBand, setDayBand] = useState<'d1' | 'd5'>('d1');
  const [pt, setPt] = useState(14);
  const [aptt, setAptt] = useState(61);
  const [fib, setFib] = useState(1.9);
  const [bleeding, setBleeding] = useState(false);
  const ref = COAG_REF[dayBand];
  const abnormalNeo = pt > ref.pt.hi || aptt > ref.aptt.hi || fib < ref.fib.lo;
  const abnormalAdult = pt > 14 || aptt > 35 || fib < 2;
  return (
    <Frame id="neo-coag" title="Is this coagulation screen abnormal for this baby?" sub="Reference ranges for 30 to 36 weeks, beside typical adult limits." src={['ne-coag', 'ne-bsh16', 'ne-taxicab']}>
      <Segmented value={dayBand} options={[{ v: 'd1', l: 'Day 1' }, { v: 'd5', l: 'Day 5' }]} onChange={setDayBand} label="Postnatal day" />
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Slider label="Prothrombin time" value={pt} min={8} max={30} step={0.5} unit=" s" onChange={setPt} />
        <Slider label="aPTT" value={aptt} min={20} max={120} step={1} unit=" s" onChange={setAptt} />
        <Slider label="Fibrinogen" value={fib} min={0.4} max={5} step={0.1} unit=" g/L" onChange={setFib} />
      </div>
      <div className="mt-2"><Toggle label="Clinically significant bleeding or an invasive procedure with real bleeding risk" on={bleeding} onChange={setBleeding} /></div>
      <div className="mt-3 divide-y">
        <RangeBar label="Prothrombin time" value={pt} lo={ref.pt.lo} hi={ref.pt.hi} adultLo={11} adultHi={14} unit="s" max={30} hue={HUE.plasma} />
        <RangeBar label="aPTT" value={aptt} lo={ref.aptt.lo} hi={ref.aptt.hi} adultLo={25} adultHi={35} unit="s" max={120} hue={HUE.plasma} />
        <RangeBar label="Fibrinogen" value={fib} lo={ref.fib.lo} hi={ref.fib.hi} adultLo={2} adultHi={4} unit="g/L" max={5} hue={20} />
      </div>
      <div className="mt-3" aria-live="polite">
        <Verdict tone={abnormalNeo && bleeding ? 'warn' : abnormalNeo ? 'info' : 'ok'} title={abnormalNeo ? 'Outside the range for this gestation' : abnormalAdult ? 'Normal for this baby, abnormal against an adult range' : 'Normal on both scales'}>
          {!abnormalNeo && abnormalAdult && 'This is the trap: an aPTT that would be investigated in an adult is inside the day 1 range of 27.5 to 79.4 s at 30 to 36 weeks. Vitamin K-dependent and contact factors are physiologically low, and the system is balanced because the inhibitors are low too. '}
          {abnormalNeo && !bleeding && 'Prolonged for gestation but the baby is not bleeding: plasma is not indicated for correcting a screen in a non-bleeding neonate, nor for volume, nor to prevent intraventricular haemorrhage. Look for the cause: vitamin K, sepsis, liver disease, disseminated coagulation, an inherited deficiency. '}
          {abnormalNeo && bleeding && `Bleeding with a screen prolonged for gestation is an indication: plasma 15 to 20 mL/kg${fib < ref.fib.lo ? ', and cryoprecipitate 5 to 10 mL/kg for the fibrinogen (trigger 1.0 g/L outside major bleeding, 1.5 g/L in major haemorrhage)' : ''}. `}
          {!abnormalNeo && !abnormalAdult && 'Nothing to correct. '}
          TAXI-CAB recommends no laboratory threshold for prophylactic plasma in critically ill children and finds plasma unlikely to help at an INR of 1.5 or less.
        </Verdict>
      </div>
      <Note>Ranges are for 30 to 36 weeks of gestation. Values at term and below 30 weeks differ and were not taken from a verified source here, so they are not shown. The adult limits are typical laboratory figures, not a cited reference interval: use your own laboratory\u2019s.</Note>
    </Frame>
  );
}

/* ───────────────────────── 9. aap-bili ───────────────────────── */

const RISK_FACTORS = [
  'Gestation under 38 weeks (risk rises as gestation falls)',
  'Albumin under 3.0 g/dL',
  'Isoimmune haemolytic disease (positive direct antiglobulin test), G6PD deficiency or other haemolysis',
  'Sepsis',
  'Significant clinical instability in the previous 24 hours',
];
function AapBili() {
  const [ga, setGa] = useState(36);
  const [hours, setHours] = useState(58);
  const [tsb, setTsb] = useState(20.4);
  const [albumin, setAlbumin] = useState(2.8);
  const [threshold, setThreshold] = useState(21.5);
  const [risks, setRisks] = useState<boolean[]>([true, true, true, false, false]);
  const [abe, setAbe] = useState(false);
  const riskCount = risks.filter(Boolean).length;
  const v = biliVerdict(tsb, albumin, threshold, ga, riskCount, abe);
  const toneOf: Record<typeof v.zone, 'ok' | 'warn' | 'stop' | 'info'> = { below: 'ok', escalation: 'warn', exchange: 'stop', urgent: 'stop' };
  return (
    <Frame id="aap-bili" title="AAP 2022: the three lines, and where this baby sits" sub="The hour-specific curves are figures in the guideline. Read the exchange threshold off the published figure and enter it here." src={['ne-aap22']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Gestation at birth" value={ga} min={35} max={41} step={1} unit=" weeks" onChange={setGa} />
        <Slider label="Age" value={hours} min={12} max={168} step={1} unit=" h" onChange={setHours} hint="Used only to find the right point on the published curve" />
        <Slider label="Total serum bilirubin" value={tsb} min={5} max={35} step={0.1} unit=" mg/dL" onChange={setTsb} accent={`hsl(${HUE.bili} 85% 45%)`} />
        <Slider label="Albumin" value={albumin} min={1.5} max={4.5} step={0.1} unit=" g/dL" onChange={setAlbumin} />
        <Slider label="Exchange threshold from the figure" value={threshold} min={10} max={30} step={0.5} unit=" mg/dL" onChange={setThreshold} hint="Gestation, hours and risk status decide it; the curve is not reproduced here" />
        <Toggle label="Intermediate or advanced acute bilirubin encephalopathy" on={abe} onChange={setAbe} hint="Hypertonia, arching, retrocollis, opisthotonos, high-pitched cry, recurrent apnoea" />
      </div>

      <div className="mt-3 rounded-xl border p-3">
        <div className="mb-1 text-sm font-medium">Neurotoxicity risk factors</div>
        <div className="grid gap-1.5">
          {RISK_FACTORS.map((f, i) => (
            <button key={f} type="button" aria-pressed={risks[i]} onClick={() => setRisks(risks.map((r, k) => (k === i ? !r : r)))}
              className={cn('rounded-lg border px-2 py-1.5 text-left text-xs transition', risks[i] ? 'border-amber-500/60 bg-amber-500/10 font-medium' : 'hover:bg-muted')}>
              {risks[i] ? '\u2713 ' : ''}{f}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 min-w-0">
        <svg viewBox="0 0 340 120" className="h-auto w-full" role="img" aria-label={`Bilirubin ${tsb} against the escalation threshold ${v.escalationThreshold} and exchange threshold ${threshold}`}>
          <title>{`Total serum bilirubin ${tsb} mg/dL, escalation of care at ${v.escalationThreshold} mg/dL, exchange at ${threshold} mg/dL`}</title>
          {(() => {
            const max = Math.max(threshold + 6, tsb + 3);
            const X = (val: number) => 20 + (clamp(val, 0, max) / max) * 300;
            return (
              <g>
                <rect x={20} y={40} width={X(v.escalationThreshold) - 20} height={26} fill="hsl(150 60% 45% / .18)" />
                <rect x={X(v.escalationThreshold)} y={40} width={X(threshold) - X(v.escalationThreshold)} height={26} fill="hsl(40 90% 50% / .25)" />
                <rect x={X(threshold)} y={40} width={320 - X(threshold)} height={26} fill="hsl(0 70% 50% / .22)" />
                <line x1={X(v.escalationThreshold)} x2={X(v.escalationThreshold)} y1={34} y2={72} stroke="hsl(40 90% 40%)" strokeWidth={2} />
                <line x1={X(threshold)} x2={X(threshold)} y1={34} y2={72} stroke="hsl(0 70% 45%)" strokeWidth={2} />
                <line x1={X(tsb)} x2={X(tsb)} y1={24} y2={82} stroke={`hsl(${HUE.bili} 85% 40%)`} strokeWidth={3} />
                <text x={X(tsb)} y={20} textAnchor="middle" fontSize={11} fontWeight={700} fill={`hsl(${HUE.bili} 85% 35%)`}>{tsb.toFixed(1)}</text>
                <text x={X(v.escalationThreshold)} y={92} textAnchor="middle" fontSize={9} fill="currentColor">escalate {v.escalationThreshold}</text>
                <text x={X(threshold)} y={106} textAnchor="middle" fontSize={9} fill="currentColor">exchange {threshold}</text>
                <text x={22} y={56} fontSize={9} fill="currentColor" className="text-muted-foreground">phototherapy</text>
              </g>
            );
          })()}
        </svg>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Escalation threshold" value={`${v.escalationThreshold} mg/dL`} tone="hsl(40 90% 38%)" />
        <Stat label="Gap to exchange" value={`${v.gapToExchange} mg/dL`} />
        <Stat label="Bilirubin / albumin" value={v.ratio} tone={v.ratioAtExchange ? 'hsl(0 70% 45%)' : undefined} />
        <Stat label="Ratio at exchange" value={`${v.ratioThreshold}`} />
      </div>

      <div className="mt-3" aria-live="polite">
        <Verdict tone={toneOf[v.zone]} title={v.zone === 'urgent' ? 'Urgent exchange transfusion' : v.zone === 'exchange' ? 'At or above the exchange threshold' : v.zone === 'escalation' ? 'Escalation of care' : 'Below the escalation threshold'}>
          <ul className="list-disc space-y-1 pl-4">
            {v.actions.map((a) => <li key={a}>{a}</li>)}
            <li>Bilirubin-to-albumin ratio {v.ratio} against {v.ratioThreshold} for {ga >= 38 ? '38 weeks or more' : '35 to 37 weeks'} {riskCount > 0 ? 'with at least one risk factor' : 'with no risk factor'}: {v.ratioAtExchange ? 'at or above the exchange ratio.' : 'below the exchange ratio.'} The ratio is used with the level, not instead of it.</li>
          </ul>
        </Verdict>
      </div>
      <Note>Only the openly readable rules are computed here: the 2 mg/dL escalation offset, the risk-factor list, the bilirubin-to-albumin ratios and the urgent-exchange criterion. The hour-specific phototherapy and exchange curves are figures and supplemental tables in the guideline and are not reproduced.</Note>
    </Frame>
  );
}

/* ───────────────────────── 10. exchange-sim (showpiece) ───────────────────────── */

function ExchangeSim() {
  const [weight, setWeight] = useState(3);
  const [bvPerKg, setBvPerKg] = useState(80);
  const [aliquotMl, setAliquot] = useState(15);
  const [volumes, setVolumes] = useState(2);
  const [unitK, setUnitK] = useState(12);
  const bv = weight * bvPerKg;
  const cycles = clamp(Math.max(1, Math.round((bv * volumes) / aliquotMl)), 1, 400);
  const run = useMemo(() => exchangeRun(bv, aliquotMl, cycles, weight, unitK, 0.55), [bv, aliquotMl, cycles, weight, unitK]);
  const [step, setStep] = useState(cycles);
  useEffect(() => { setStep(cycles); }, [cycles]);
  const s = run[clamp(step, 0, run.length - 1)];
  const { playing, setPlaying } = usePlayer(step, setStep, run.length - 1, 120);
  const rebound = reboundFraction(bv, aliquotMl, cycles);
  const quarters = [0.25, 0.5, 0.75, 1].map((q) => Math.round(q * cycles));
  const minutes = Math.max(120, Math.round(volumes * 60));
  return (
    <Frame id="exchange-sim" title="Exchange transfusion, cycle by cycle" sub="Red cells follow the exponential. Bilirubin does not, because most of it is in tissue." src={['ne-ucsf', 'ne-wa', 'ne-bsh16']}>
      <Presets
        items={[
          { l: 'Term 3 kg, double volume', v: { w: 3, bv: 80, a: 15, vol: 2, k: 12 } },
          { l: 'Preterm 1.4 kg, double volume', v: { w: 1.4, bv: 100, a: 5, vol: 2, k: 12 } },
          { l: 'Single volume only', v: { w: 3, bv: 80, a: 15, vol: 1, k: 12 } },
          { l: 'Old unit, high potassium', v: { w: 3, bv: 80, a: 15, vol: 2, k: 55 } },
        ]}
        onPick={(v) => { setWeight(v.w); setBvPerKg(v.bv); setAliquot(v.a); setVolumes(v.vol); setUnitK(v.k); }}
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Weight" value={weight} min={0.5} max={5} step={0.1} unit=" kg" onChange={setWeight} />
        <Slider label="Blood volume" value={bvPerKg} min={70} max={100} step={5} unit=" mL/kg" onChange={setBvPerKg} hint="80 mL/kg term, 100 mL/kg preterm" />
        <Slider label="Aliquot" value={aliquotMl} min={3} max={20} step={1} unit=" mL" onChange={setAliquot} hint="5 mL under 1500 g, 10 to 15 mL above" />
        <Slider label="Volumes exchanged" value={volumes} min={0.5} max={3} step={0.5} unit=" x blood volume" onChange={setVolumes} />
        <Slider label="Unit supernatant potassium" value={unitK} min={2} max={60} step={1} unit=" mmol/L" onChange={setUnitK} accent={`hsl(${HUE.k} 70% 50%)`} />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)]">
        <div className="min-w-0">
          <svg viewBox="0 0 170 180" className="h-auto w-full" role="img" aria-label={`Push-pull circuit at cycle ${s.cycle} of ${cycles}`}>
            <title>{`Push-pull circuit: cycle ${s.cycle} of ${cycles}, ${s.volumeMl} mL exchanged, ${(s.redCellFraction * 100).toFixed(0)}% of the infant red cells remaining`}</title>
            {/* baby */}
            <ellipse cx={52} cy={120} rx={34} ry={44} fill={`hsl(${HUE.baby} 60% 50% / .14)`} stroke={`hsl(${HUE.baby} 50% 45%)`} />
            <circle cx={52} cy={70} r={20} fill={`hsl(${HUE.baby} 60% 50% / .14)`} stroke={`hsl(${HUE.baby} 50% 45%)`} />
            <rect x={30} y={96} width={44} height={56} rx={6} fill="currentColor" opacity={0.06} />
            {/* residual red cells shown as a filled column inside the baby */}
            <rect x={34} y={100 + 48 * (1 - s.redCellFraction)} width={36} height={48 * s.redCellFraction} rx={4} fill={`hsl(${HUE.rbc} 70% 45% / .55)`} />
            <text x={52} y={128} textAnchor="middle" fontSize={10} fontWeight={700} fill="currentColor">{(s.redCellFraction * 100).toFixed(0)}%</text>
            <text x={52} y={172} textAnchor="middle" fontSize={9} fill="currentColor" className="text-muted-foreground">own red cells</text>
            {/* umbilical catheter */}
            <path d="M74 118 C 104 118, 104 56, 126 56" fill="none" stroke="currentColor" strokeOpacity={0.5} strokeWidth={3} />
            {/* syringe */}
            <rect x={110} y={30} width={52} height={18} rx={3} fill="none" stroke="currentColor" strokeOpacity={0.6} />
            <rect x={112} y={32} width={(s.cycle % 2 === 1 ? 34 : 10)} height={14} rx={2} fill={`hsl(${s.cycle % 2 === 1 ? HUE.rbc : 200} 70% 45% / .55)`} />
            <line x1={162} y1={39} x2={168} y2={39} stroke="currentColor" strokeOpacity={0.6} strokeWidth={3} />
            <text x={136} y={22} textAnchor="middle" fontSize={9} fill="currentColor">{s.cycle % 2 === 1 ? 'withdraw' : 'infuse'}</text>
            {/* donor bag */}
            <rect x={108} y={86} width={54} height={40} rx={6} fill={`hsl(${HUE.rbc} 70% 45% / .25)`} stroke={`hsl(${HUE.rbc} 60% 40%)`} />
            <text x={135} y={110} textAnchor="middle" fontSize={9} fill="currentColor">donor</text>
            <text x={135} y={140} textAnchor="middle" fontSize={9} fill="currentColor" className="text-muted-foreground">Hct 0.50 to 0.60</text>
          </svg>
        </div>
        <div className="min-w-0">
          <Plot w={360} h={200} x={[0, volumes]} y={[0, 1.05]} xLabel="Blood volumes exchanged" yLabel="Fraction of start" xTicks={[0, 0.5, 1, 1.5, 2, 2.5, 3].filter((t) => t <= volumes)} yTicks={[0, 0.25, 0.5, 0.75, 1]} title="Red cells, bilirubin and platelets against volumes exchanged">
            {(sx, sy) => (
              <g>
                {quarters.map((q) => run[q] && <line key={`q${q}`} x1={sx(run[q].volumesExchanged)} x2={sx(run[q].volumesExchanged)} y1={sy(0)} y2={sy(1.02)} stroke="currentColor" strokeOpacity={0.18} strokeDasharray="2 3" />)}
                <path d={pathOf(run.slice(0, step + 1).map((r) => [r.volumesExchanged, r.redCellFraction]), sx, sy)} fill="none" stroke={`hsl(${HUE.rbc} 70% 45%)`} strokeWidth={2.5} />
                <path d={pathOf(run.slice(0, step + 1).map((r) => [r.volumesExchanged, r.biliFraction]), sx, sy)} fill="none" stroke={`hsl(${HUE.bili} 85% 42%)`} strokeWidth={2.5} />
                <path d={pathOf(run.slice(0, step + 1).map((r) => [r.volumesExchanged, r.plateletFraction]), sx, sy)} fill="none" stroke={`hsl(${HUE.plt} 70% 45%)`} strokeWidth={2} strokeDasharray="4 3" />
                <circle cx={sx(s.volumesExchanged)} cy={sy(s.redCellFraction)} r={3.5} fill={`hsl(${HUE.rbc} 70% 45%)`} />
                <circle cx={sx(s.volumesExchanged)} cy={sy(s.biliFraction)} r={3.5} fill={`hsl(${HUE.bili} 85% 42%)`} />
                {step >= cycles && <circle cx={sx(volumes)} cy={sy(rebound)} r={4} fill="none" stroke={`hsl(${HUE.bili} 85% 42%)`} strokeWidth={2} />}
              </g>
            )}
          </Plot>
          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><span className="inline-block h-0.5 w-5" style={{ background: `hsl(${HUE.rbc} 70% 45%)` }} /> own red cells</span>
            <span className="flex items-center gap-1"><span className="inline-block h-0.5 w-5" style={{ background: `hsl(${HUE.bili} 85% 42%)` }} /> plasma bilirubin</span>
            <span className="flex items-center gap-1"><span className="inline-block h-0.5 w-5 border-t border-dashed" style={{ borderColor: `hsl(${HUE.plt} 70% 45%)` }} /> platelets, exchange kinetics only</span>
            <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full border-2" style={{ borderColor: `hsl(${HUE.bili} 85% 42%)` }} /> bilirubin after rebound</span>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1"><Slider label="Cycle" value={step} min={0} max={run.length - 1} step={1} unit={` of ${cycles}`} onChange={(v) => { setStep(v); setPlaying(false); }} /></div>
        <Button variant="outline" onClick={() => { if (step >= run.length - 1) setStep(0); setPlaying(!playing); }} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />} {playing ? 'Pause' : 'Play'}
        </Button>
        <Button variant="outline" onClick={() => { setStep(0); setPlaying(false); }} aria-label="Reset"><RotateCcw className="h-4 w-4" /></Button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Total volume" value={`${run[cycles].volumeMl.toFixed(0)} mL`} />
        <Stat label="Own red cells left" value={`${(run[cycles].redCellFraction * 100).toFixed(0)}%`} tone={`hsl(${HUE.rbc} 70% 45%)`} />
        <Stat label="Plasma bilirubin at the end" value={`${(run[cycles].biliFraction * 100).toFixed(0)}%`} tone={`hsl(${HUE.bili} 85% 38%)`} />
        <Stat label="After rebound" value={`${(rebound * 100).toFixed(0)}%`} />
      </div>
      <div className="mt-2 text-xs text-muted-foreground">
        Push-pull in {aliquotMl} mL aliquots leaves {(exchangeResidual(aliquotMl, cycles, bv) * 100).toFixed(1)}% of the infant red cells; a continuous isovolumetric exchange of the same volume would leave {(exchangeResidualContinuous(bv * volumes, bv) * 100).toFixed(1)}%. Push-pull removes slightly more, because each aliquot is withdrawn before it is diluted.
      </div>

      <div className="mt-3" aria-live="polite">
        <Verdict tone={volumes >= 2 ? 'ok' : 'warn'} title={`${cycles} cycles of ${aliquotMl} mL over at least ${minutes} minutes`}>
          Exchanging {volumes} blood volume{volumes === 1 ? '' : 's'} leaves {(run[cycles].redCellFraction * 100).toFixed(0)}% of the infant red cells: removal is exponential, so the first volume takes 63%, the second 23 more and the third only 9. Plasma bilirubin ends at about {(run[cycles].biliFraction * 100).toFixed(0)}% and rebounds to about {(rebound * 100).toFixed(0)}% within 4 hours as tissue bilirubin re-equilibrates, which is expected rather than a failed exchange. The potassium delivered is {run[cycles].kDeliveredMmolPerKg} mmol/kg, which is why the unit must be fresh and irradiated within 24 hours. Give dilute calcium gluconate 30 mg/kg over 5 minutes at each quarter, check glucose at the end and at 10, 30 and 60 minutes, and consider platelets at the end: the dashed line is what exchange kinetics alone predict, and the measured fall is usually less because of release from the spleen and marrow.
        </Verdict>
      </div>
      <Note>The bilirubin model is a two-compartment fit calibrated to the two cited figures: plasma bilirubin falls about half during a double volume exchange and rebounds to about two thirds of the starting value by 4 hours.</Note>
    </Frame>
  );
}

/* ───────────────────────── 11. reconstitute ───────────────────────── */

type ReconMode = 'exchange' | 'poly' | 'anaemia';
function Reconstitute() {
  const [mode, setMode] = useState<ReconMode>('exchange');
  const [weight, setWeight] = useState(3);
  const [bvPerKg, setBvPerKg] = useState(80);
  const [volumes, setVolumes] = useState(2);
  const [targetHct, setTarget] = useState(0.55);
  const [unitHct, setUnitHct] = useState(0.7);
  const [overfill, setOverfill] = useState(50);
  const [hctNow, setHctNow] = useState(mode === 'poly' ? 0.74 : 0.15);
  const total = weight * bvPerKg * volumes;
  const r = reconstitute(total + overfill, targetHct, unitHct);
  const polyMl = partialExchangePoly(weight, bvPerKg, Math.max(hctNow, 0.45), Math.min(targetHct, Math.max(hctNow, 0.45) - 0.01));
  const anaemiaMl = partialExchangeAnemia(weight, bvPerKg, Math.min(hctNow, 0.3), 0.35, unitHct);
  return (
    <Frame id="reconstitute" title="Reconstituting the unit, and the partial exchange" sub="Red cells plus plasma to a stated haematocrit, or a calculated swap to move the haematocrit." src={['ne-bsh16', 'ne-wa', 'ne-chop']}>
      <Segmented value={mode} options={[{ v: 'exchange', l: 'Exchange unit' }, { v: 'poly', l: 'Partial: polycythaemia' }, { v: 'anaemia', l: 'Partial: anaemia' }]} onChange={setMode} label="What are you making?" />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Weight" value={weight} min={0.5} max={5} step={0.1} unit=" kg" onChange={setWeight} />
        <Slider label="Blood volume" value={bvPerKg} min={70} max={100} step={5} unit=" mL/kg" onChange={setBvPerKg} />
        <Slider label="Volumes to exchange" value={volumes} min={0.5} max={2} step={0.5} unit=" x" onChange={setVolumes} />
        <Slider label="Target haematocrit" value={targetHct} min={0.4} max={0.65} step={0.01} unit="" onChange={setTarget} hint="BSH 0.50 to 0.60; NHSBT 0.50 to 0.55" />
        <Slider label="Red cell unit haematocrit" value={unitHct} min={0.55} max={0.85} step={0.01} unit="" onChange={setUnitHct} />
        <Slider label="Extra for priming the circuit" value={overfill} min={0} max={100} step={5} unit=" mL" onChange={setOverfill} />
        {mode !== 'exchange' && <Slider label="Patient haematocrit" value={hctNow} min={0.08} max={0.85} step={0.01} unit="" onChange={setHctNow} />}
      </div>
      <div className="mt-4 min-w-0">
        <svg viewBox="0 0 340 90" className="h-auto w-full" role="img" aria-label={`Reconstituted unit: ${r.rbcMl} mL red cells and ${r.plasmaMl} mL plasma`}>
          <title>{`${r.rbcMl} mL of red cells at haematocrit ${unitHct.toFixed(2)} plus ${r.plasmaMl} mL of plasma gives ${r.totalMl} mL at haematocrit ${r.achievedHct.toFixed(2)}`}</title>
          {(() => {
            const w = 300;
            const rbcW = (r.rbcMl / Math.max(r.totalMl, 1)) * w;
            return (
              <g>
                <rect x={20} y={22} width={w} height={34} rx={6} fill="none" stroke="currentColor" strokeOpacity={0.5} />
                <rect x={20} y={22} width={rbcW} height={34} rx={6} fill={`hsl(${HUE.rbc} 70% 45% / .5)`} />
                <rect x={20 + rbcW} y={22} width={w - rbcW} height={34} fill={`hsl(${HUE.plasma} 80% 55% / .4)`} />
                <text x={20 + rbcW / 2} y={43} textAnchor="middle" fontSize={10} fontWeight={600} fill="currentColor">{r.rbcMl} mL cells</text>
                <text x={20 + rbcW + (w - rbcW) / 2} y={43} textAnchor="middle" fontSize={10} fontWeight={600} fill="currentColor">{r.plasmaMl} mL plasma</text>
                <text x={170} y={76} textAnchor="middle" fontSize={10} fill="currentColor" className="text-muted-foreground">{r.totalMl} mL at haematocrit {r.achievedHct.toFixed(2)}</text>
              </g>
            );
          })()}
        </svg>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Exchange volume" value={`${total.toFixed(0)} mL`} />
        <Stat label="Red cells to order" value={`${r.rbcMl} mL`} tone={`hsl(${HUE.rbc} 70% 45%)`} />
        <Stat label="Plasma to order" value={`${r.plasmaMl} mL`} tone={`hsl(${HUE.plasma} 80% 40%)`} />
        <Stat label="Achieved haematocrit" value={r.achievedHct.toFixed(2)} />
      </div>
      {mode === 'exchange' ? (
        <Verdict tone="info" title={`${r.rbcMl} mL of red cells and ${r.plasmaMl} mL of plasma`}>
          Red cell volume = total x target haematocrit / unit haematocrit, and the rest is plasma. A double volume exchange in this baby is {(weight * bvPerKg * 2).toFixed(0)} mL, which is {(bvPerKg * 2).toFixed(0)} mL/kg, inside the 160 to 200 mL/kg range. The unit must be fresh (before the end of day 5), irradiated and used within 24 hours of irradiation, haemoglobin S negative, negative for high-titre anti-A and anti-B, and crossmatch compatible with maternal plasma.
        </Verdict>
      ) : mode === 'poly' ? (
        <Verdict tone="warn" title={`Remove and replace ${polyMl} mL with normal saline`}>
          Volume = weight x blood volume per kg x (patient haematocrit - target) / patient haematocrit, so {weight} x {bvPerKg} x ({Math.max(hctNow, 0.45).toFixed(2)} - {Math.min(targetHct, Math.max(hctNow, 0.45) - 0.01).toFixed(2)}) / {Math.max(hctNow, 0.45).toFixed(2)} = {polyMl} mL. CHOP uses a blood volume of 90 mL/kg at or under 1 month and 70 mL/kg after, with a target haematocrit of 55. Dividing by the target instead of the starting haematocrit is the usual slip and over-removes. Do this for symptomatic polycythaemia: it lowers the haematocrit and short-term symptoms, but it has not been shown to improve long-term neurodevelopment and carries a necrotising enterocolitis signal.
        </Verdict>
      ) : (
        <Verdict tone="warn" title={`Swap ${anaemiaMl} mL of red cells for the baby\u2019s own blood`}>
          Volume = (target - patient haematocrit) x weight x blood volume per kg / (unit haematocrit - patient haematocrit), so ({(0.35).toFixed(2)} - {Math.min(hctNow, 0.3).toFixed(2)}) x {weight} x {bvPerKg} / ({unitHct.toFixed(2)} - {Math.min(hctNow, 0.3).toFixed(2)}) = {anaemiaMl} mL, with a target haematocrit of 35. This is the route for severe anaemia with a failing circulation, where a straight top-up adds volume the heart cannot take: cells go in as the baby\u2019s own dilute blood comes out.
        </Verdict>
      )}
    </Frame>
  );
}

/* ───────────────────────── 12. iut-calc ───────────────────────── */

function IutCalc() {
  const [ga, setGa] = useState(26);
  const [efw, setEfw] = useState(850);
  const [psv, setPsv] = useState(64);
  const [hctNow, setHctNow] = useState(0.14);
  const [hctTarget, setTarget] = useState(0.45);
  const [donorHct, setDonor] = useState(0.78);
  const [fall, setFall] = useState(0.01);
  const median = mcaMedian(ga);
  const mom = mcaMoM(psv, ga);
  const r = iutVolume(efw, hctNow, hctTarget, donorHct, fall);
  const curve: [number, number][] = [];
  for (let g = 16; g <= 40; g += 0.5) curve.push([g, mcaMedian(g)]);
  const trigger: [number, number][] = curve.map(([g, m]) => [g, m * 1.5]);
  return (
    <Frame id="iut-calc" title="Intrauterine transfusion: the Doppler and the volume" sub="1.5 multiples of the median is the trigger; the haematocrit arithmetic is the dose." src={['ne-mca', 'ne-iut', 'ne-bsh16']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Gestation" value={ga} min={16} max={36} step={0.5} unit=" weeks" onChange={setGa} />
        <Slider label="MCA peak systolic velocity" value={psv} min={15} max={120} step={1} unit=" cm/s" onChange={setPsv} accent={`hsl(${HUE.rbc} 70% 50%)`} />
        <Slider label="Estimated fetal weight" value={efw} min={150} max={3000} step={10} unit=" g" onChange={setEfw} />
        <Slider label="Fetal haematocrit" value={hctNow} min={0.08} max={0.45} step={0.01} unit="" onChange={setHctNow} />
        <Slider label="Target haematocrit" value={hctTarget} min={0.35} max={0.5} step={0.01} unit="" onChange={setTarget} hint="BSH: aim to raise the fetal haematocrit to 0.45" />
        <Slider label="Donor haematocrit" value={donorHct} min={0.6} max={0.9} step={0.01} unit="" onChange={setDonor} />
      </div>
      <div className="mt-3 min-w-0">
        <Plot w={360} h={210} x={[16, 40]} y={[15, 110]} xLabel="Gestation (weeks)" yLabel="Peak systolic velocity cm/s" xTicks={[16, 20, 24, 28, 32, 36, 40]} yTicks={[20, 40, 60, 80, 100]} title="Peak systolic velocity against gestation, with the median and the 1.5 multiples of the median line">
          {(sx, sy) => (
            <g>
              <path d={pathOf(curve, sx, sy)} fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={2} />
              <path d={pathOf(trigger, sx, sy)} fill="none" stroke={`hsl(${HUE.rbc} 70% 45%)`} strokeWidth={2} strokeDasharray="5 3" />
              <circle cx={sx(ga)} cy={sy(clamp(psv, 15, 110))} r={4.5} fill={mom >= 1.5 ? `hsl(${HUE.rbc} 70% 45%)` : 'hsl(150 60% 40%)'} />
              <text x={sx(ga) + 6} y={sy(clamp(psv, 15, 110)) - 6} fontSize={10} fontWeight={700} fill="currentColor">{mom} MoM</text>
            </g>
          )}
        </Plot>
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><span className="inline-block h-0.5 w-5 bg-current opacity-50" /> expected median</span>
          <span className="flex items-center gap-1"><span className="inline-block h-0.5 w-5 border-t border-dashed" style={{ borderColor: `hsl(${HUE.rbc} 70% 45%)` }} /> 1.5 multiples of the median</span>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Expected median" value={`${median} cm/s`} />
        <Stat label="Multiples of the median" value={mom} tone={mom >= 1.5 ? `hsl(${HUE.rbc} 70% 45%)` : 'hsl(150 60% 35%)'} />
        <Stat label="Fetoplacental volume" value={`${r.fpvMl} mL`} />
        <Stat label="Donor volume" value={`${r.volumeMl} mL`} tone={`hsl(${HUE.rbc} 70% 45%)`} />
      </div>
      <div className="mt-3" aria-live="polite">
        <Verdict tone={mom >= 1.5 ? 'warn' : 'ok'} title={mom >= 1.5 ? `${mom} multiples of the median: at or above the transfusion trigger` : `${mom} multiples of the median: below the 1.5 trigger`}>
          {mom >= 1.5
            ? <>Confirm on repeat, then fetal blood sampling with the unit in the room, because the needle that samples is the needle that transfuses. Fetoplacental volume is 1.046 + ({efw} x 0.14) = {r.fpvMl} mL, and the donor volume is {r.fpvMl} x ({hctTarget.toFixed(2)} - {hctNow.toFixed(2)}) / {donorHct.toFixed(2)} = {r.volumeMl} mL. At a fall of {(fall * 100).toFixed(1)} haematocrit points a day the next transfusion falls at about {r.daysToRepeat} days. The unit is group O, antigen-negative for the maternal antibody, crossmatch compatible with maternal plasma, CMV seronegative, irradiated and used within 24 hours, haemoglobin S negative, high haematocrit, never maternal blood, and not transfused straight from 4 degrees Celsius.</>
            : <>Below the trigger: continue surveillance at the interval the maternal antibody and history dictate. The median rises with gestation, which is why the result is expressed as multiples of the median rather than in cm/s: {psv} cm/s is above the trigger at 20 weeks and well below it at 36.</>}
        </Verdict>
      </div>
      <div className="mt-3"><Slider label="Haematocrit fall after transfusion" value={fall} min={0.004} max={0.02} step={0.001} unit=" per day" onChange={setFall} hint="Adult cells suppress fetal erythropoiesis, so the fall continues and late hyporegenerative anaemia is common" /></div>
      <Note>The expected median comes from the regression e^(2.31 + 0.04643 x gestational age) used by the perinatology.com calculator, which gives it without a primary citation; the 1.5 multiples of the median trigger is from Mari and others, N Engl J Med 2000.</Note>
    </Frame>
  );
}

/* ───────────────────────── 13. peds-dose (showpiece) ───────────────────────── */

function PedsDose() {
  const [weight, setWeight] = useState(18);
  const [hbNow, setHbNow] = useState(6.5);
  const [hbTarget, setTarget] = useState(9.5);
  const [factor, setFactor] = useState(4);
  const [unitHct, setUnitHct] = useState(0.6);
  const [band, setBand] = useState<AgeBand>('child');
  const [chronic, setChronic] = useState(false);
  const cap = chronic ? 5 : 20;
  const hours = chronic ? 4 : 4;
  const d = redCellDose(weight, hbNow, hbTarget, factor, unitHct, BLOOD_VOLUME[band].ml, cap, hours);
  const bv = bloodVolumeMl(weight, band);
  const implied = impliedFactor(unitHct, BLOOD_VOLUME[band].ml);
  const wholeUnits = d.volumeMl / 280;
  const aliquot = weight < 50;
  const share = (d.volumeMl / bv) * 100;
  return (
    <Frame id="peds-dose" title="Paediatric red cell dose, three ways" sub="Weight x the rise you want x a factor, against mass balance and against whole units." src={['ne-bsh16', 'ne-cbs', 'ne-circular']}>
      <Presets
        items={[
          { l: '18 kg, 6.5 to 9.5 g/dL', v: { w: 18, a: 6.5, t: 9.5, f: 4, hct: 0.6, b: 'child' as AgeBand, c: false } },
          { l: '1.4 kg preterm, 7.2 to 10.5', v: { w: 1.4, a: 7.2, t: 10.5, f: 4, hct: 0.6, b: 'preterm' as AgeBand, c: false } },
          { l: '9 y, 3.1 g/dL, gallop', v: { w: 28, a: 3.1, t: 7, f: 4, hct: 0.6, b: 'child' as AgeBand, c: true } },
          { l: '55 kg teenager', v: { w: 55, a: 7, t: 8.5, f: 4, hct: 0.6, b: 'child' as AgeBand, c: false } },
        ]}
        onPick={(v) => { setWeight(v.w); setHbNow(v.a); setTarget(v.t); setFactor(v.f); setUnitHct(v.hct); setBand(v.b); setChronic(v.c); }}
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Weight" value={weight} min={2} max={80} step={1} unit=" kg" onChange={setWeight} />
        <Slider label="Current haemoglobin" value={hbNow} min={2} max={12} step={0.1} unit=" g/dL" onChange={(v) => { setHbNow(v); if (hbTarget < v) setTarget(v); }} hint={`${(hbNow * 10).toFixed(0)} g/L`} accent={`hsl(${HUE.rbc} 70% 50%)`} />
        <Slider label="Target haemoglobin" value={Math.max(hbTarget, hbNow)} min={hbNow} max={14} step={0.1} unit=" g/dL" onChange={setTarget} />
        <Slider label="Formula factor" value={factor} min={3} max={6} step={0.5} unit="" onChange={setFactor} hint={`BSH recommends 4. Mass balance for this unit and blood volume implies ${implied}`} />
        <Slider label="Unit haematocrit" value={unitHct} min={0.5} max={0.8} step={0.01} unit="" onChange={setUnitHct} />
        <Segmented value={band} options={(Object.keys(BLOOD_VOLUME) as AgeBand[]).map((b) => ({ v: b, l: BLOOD_VOLUME[b].label }))} onChange={setBand} label="Blood volume" />
      </div>
      <div className="mt-2"><Toggle label="Severe chronic anaemia with a failing circulation" on={chronic} onChange={setChronic} hint="Caps the aliquot at 5 mL/kg and slows the rate: the hazard is speed, not total volume" /></div>

      <div className="mt-4 min-w-0">
        <svg viewBox="0 0 340 108" className="h-auto w-full" role="img" aria-label={`Dose ${d.volumeMl} mL, ${d.mlPerKg} mL/kg, against a blood volume of ${bv.toFixed(0)} mL`}>
          <title>{`${d.volumeMl} mL is ${share.toFixed(0)} percent of this child's ${bv.toFixed(0)} mL blood volume`}</title>
          {(() => {
            const W = 300;
            const dw = Math.min(W, (d.volumeMl / Math.max(bv, 1)) * W);
            const capW = Math.min(W, ((weight * cap) / Math.max(bv, 1)) * W);
            return (
              <g>
                <rect x={20} y={28} width={W} height={30} rx={6} fill="currentColor" opacity={0.07} />
                <rect x={20} y={28} width={dw} height={30} rx={6} fill={`hsl(${HUE.rbc} 70% 45% / .55)`} />
                <line x1={20 + capW} x2={20 + capW} y1={22} y2={64} stroke="hsl(40 90% 45%)" strokeWidth={2} strokeDasharray="4 3" />
                <text x={20 + capW} y={16} textAnchor="middle" fontSize={9} fill="hsl(40 90% 40%)">{cap} mL/kg cap</text>
                <text x={20 + dw / 2} y={48} textAnchor="middle" fontSize={11} fontWeight={700} fill="currentColor">{d.volumeMl} mL</text>
                <text x={20} y={76} fontSize={9} fill="currentColor" className="text-muted-foreground">0</text>
                <text x={320} y={76} textAnchor="end" fontSize={9} fill="currentColor" className="text-muted-foreground">one blood volume, {bv.toFixed(0)} mL</text>
                {Array.from({ length: Math.min(6, Math.ceil(wholeUnits)) }, (_, i) => (
                  <rect key={`u${i}`} x={20 + i * 26} y={86} width={22} height={14} rx={3} fill={`hsl(${HUE.rbc} 70% 45% / ${i < wholeUnits ? 0.5 : 0.15})`} stroke={`hsl(${HUE.rbc} 60% 40% / .6)`} />
                ))}
                <text x={20 + Math.min(6, Math.ceil(wholeUnits)) * 26 + 6} y={97} fontSize={9} fill="currentColor" className="text-muted-foreground">{wholeUnits.toFixed(2)} adult units</text>
              </g>
            );
          })()}
        </svg>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Formula volume" value={`${d.volumeMl} mL`} tone={`hsl(${HUE.rbc} 70% 45%)`} />
        <Stat label="Per kilogram" value={`${d.mlPerKg} mL/kg`} />
        <Stat label="Rate" value={`${d.ratePerH} mL/h`} />
        <Stat label="Mass-balance rise" value={`${d.expectedRise} g/dL`} />
      </div>
      <div className="mt-3" aria-live="polite">
        <Verdict tone={d.capped ? 'warn' : chronic ? 'warn' : 'ok'} title={d.capped ? `Capped at ${cap} mL/kg: ${d.volumeMl} mL` : aliquot ? `${d.volumeMl} mL as a weight-based dose` : `${wholeUnits.toFixed(1)} adult unit${wholeUnits < 1.5 ? '' : 's'}`}>
          {weight} kg x a {(Math.max(hbTarget, hbNow) - hbNow).toFixed(1)} g/dL rise x factor {factor} = {(weight * (Math.max(hbTarget, hbNow) - hbNow) * factor).toFixed(0)} mL{d.capped ? `, which exceeds the ${cap} mL/kg cap of ${(weight * cap).toFixed(0)} mL, so give the cap and recheck.` : '.'} Mass balance for a unit of haematocrit {unitHct.toFixed(2)} at {BLOOD_VOLUME[band].ml} mL/kg predicts {d.expectedRise} g/dL from this volume, which is the implied factor of {implied}. Published factors run from 3 to 6 because they assume different unit haematocrits, and observed increments are often smaller than any of them, so measure the haemoglobin afterwards.
          {!aliquot && ' Above about 50 kg, order whole units and expect about 1 g/dL each.'}
          {chronic && ' In severe chronic anaemia the circulation is already expanded: give about 5 mL/kg slowly, with a diuretic where there is overload, and repeat rather than pushing the full calculated volume in one run.'}
          {aliquot && weight >= 30 && ` ${wholeUnits.toFixed(2)} of an adult unit: one unit and a repeat haemoglobin beats two units.`}
        </Verdict>
      </div>
      <Note>Each component must finish within 4 hours of the bag being entered, so a dose that will not run in 4 hours is split rather than slowed. Standard rate is about 5 mL/kg/h.</Note>
    </Frame>
  );
}

/* ───────────────────────── 14. taxi-engine ───────────────────────── */

const taxiResult = (id: string) => {
  const t = TAXI.find((x) => x.id === id) ?? TAXI[0];
  return {
    tone: (t.strength.startsWith('Strong') ? 'ok' : t.strength.startsWith('Consensus') ? 'info' : 'warn') as 'ok' | 'warn' | 'info',
    title: `${t.group}: ${t.hb}`,
    body: (
      <div className="space-y-1">
        <div>{t.body}</div>
        <div className="text-xs opacity-80">{t.strength}. Agreement {t.agreement}.</div>
      </div>
    ),
    src: ['ne-taxi', 'ne-tripicu'],
  };
};
function TaxiEngine() {
  return (
    <Tree
      id="taxi-engine"
      title="Which threshold for this child?"
      sub="TAXI split the PICU by condition, because TRIPICU excluded the groups people worry about."
      src={['ne-taxi', 'ne-tripicu']}
      start="root"
      nodes={{
        root: {
          q: 'What is the dominant problem?',
          help: 'TRIPICU randomised stable children aged 3 days to 14 years. Every other box here exists because that trial excluded them.',
          options: [
            { label: 'General critical illness, haemodynamically stable', next: 'stable' },
            { label: 'Respiratory failure or acute respiratory distress', next: 'resp' },
            { label: 'Shock', next: 'shock' },
            { label: 'Acute brain injury', result: taxiResult('brain') },
            { label: 'Congenital heart disease', next: 'cardiac' },
            { label: 'Oncology or stem cell transplant', result: taxiResult('onc') },
            { label: 'Extracorporeal membrane oxygenation', result: taxiResult('ecmo') },
          ],
        },
        stable: {
          q: 'What is the haemoglobin?',
          options: [
            { label: '7 g/dL or above', result: taxiResult('stable') },
            { label: 'Between 5 and 7 g/dL', result: { tone: 'info', title: 'Between 5 and 7 g/dL: judgement', body: 'TAXI leaves this band to clinical judgement: there is no trial answer. Look at the trajectory, the oxygen debt and whether the child is bleeding, rather than at the number alone.', src: ['ne-taxi'] } },
            { label: 'Below 5 g/dL', result: { tone: 'warn', title: 'Below 5 g/dL: transfuse', body: 'A strong recommendation (1C, 100% agreement). Dose by weight: volume = weight x the rise wanted x a factor of about 4, capped at 20 mL/kg.', src: ['ne-taxi', 'ne-bsh16'] } },
          ],
        },
        resp: {
          q: 'Is there severe hypoxaemia, chronic cyanosis or haemolytic anaemia, or haemodynamic instability?',
          options: [
            { label: 'No, none of those', result: taxiResult('ards') },
            { label: 'Yes, severe hypoxaemia', result: { tone: 'info', title: 'Severe hypoxaemia: no recommendation', body: 'TAXI gives no threshold here and marks it as consensus with insufficient evidence. Transfuse on the physiology of oxygen delivery rather than on a number, and record the reason.', src: ['ne-taxi'] } },
          ],
        },
        shock: {
          q: 'Which kind of shock, and is it stable?',
          options: [
            { label: 'Stable septic shock or severe sepsis', result: taxiResult('septic') },
            { label: 'Unstable non-haemorrhagic shock', result: { tone: 'info', title: 'Unstable non-haemorrhagic shock: no threshold recommended', body: 'The group found the evidence insufficient for a number. Resuscitate, find the cause, and judge transfusion on delivery rather than on a trigger.', src: ['ne-taxi'] } },
            { label: 'Haemorrhagic shock', result: { tone: 'stop', title: 'Haemorrhage: this is not a threshold question', body: 'Activate the paediatric massive transfusion pathway: 40 mL/kg of cellular products in 24 hours is the definition, an early 2:1:1 to 1:1:1 ratio is suggested in trauma, and calcium, temperature and potassium arrive early in a small child.', src: ['ne-taxicab', 'ne-shock'] } },
          ],
        },
        cardiac: {
          q: 'Which cardiac physiology?',
          options: [
            { label: 'Cyanotic or uncorrected', result: taxiResult('cyanotic') },
            { label: 'Single ventricle, stage 1 palliation', result: taxiResult('sv1') },
            { label: 'Single ventricle, stage 2 or 3', result: taxiResult('sv23') },
            { label: 'Corrected, now stable', result: { tone: 'ok', title: 'Corrected and stable: the general rule applies', body: 'Once the circulation is corrected and the child is stable, the stable critically ill recommendation applies: do not transfuse at 7 g/dL or above.', src: ['ne-taxi'] } },
          ],
        },
      }}
    />
  );
}

/* ───────────────────────── 15. peds-mtp ───────────────────────── */

function PedsMtp() {
  const [weight, setWeight] = useState(10);
  const [band, setBand] = useState<AgeBand>('child');
  const [given, setGiven] = useState(300);
  const [unitDay, setUnitDay] = useState(34);
  const [central, setCentral] = useState(true);
  const plan = mtpPlan(weight, band);
  const txa = txaDose(weight, 'trauma');
  const pctOfBv = (given / plan.ebvMl) * 100;
  const pctOf40 = (given / plan.line40Ml) * 100;
  const k = supernatantK(unitDay, null);
  const load = potassiumLoad(weight, given / weight, 0.6, k, 60, central);
  return (
    <Frame id="peds-mtp" title="Paediatric massive transfusion by the numbers" sub="40 mL/kg comes fast in a small child, and so do calcium, cold and potassium." src={['ne-shock', 'ne-taxicab', 'ne-txa', 'ne-k']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Weight" value={weight} min={2} max={70} step={1} unit=" kg" onChange={(v) => { setWeight(v); setGiven((g) => clamp(g, 0, v * 120)); }} />
        <Segmented value={band} options={(Object.keys(BLOOD_VOLUME) as AgeBand[]).map((b) => ({ v: b, l: BLOOD_VOLUME[b].label }))} onChange={setBand} label="Blood volume" />
        <Slider label="Red cells given so far" value={clamp(given, 0, weight * 120)} min={0} max={weight * 120} step={10} unit=" mL" onChange={setGiven} hint={`${(given / weight).toFixed(0)} mL/kg`} accent={`hsl(${HUE.rbc} 70% 50%)`} />
        <Slider label="Oldest unit in the fridge" value={unitDay} min={0} max={42} step={1} unit=" days" onChange={setUnitDay} />
      </div>
      <div className="mt-2"><Toggle label="Given centrally and fast" on={central} onChange={setCentral} /></div>

      <div className="mt-4 min-w-0">
        <svg viewBox="0 0 340 86" className="h-auto w-full" role="img" aria-label={`${given} mL given against a 40 mL/kg line of ${plan.line40Ml} mL and a blood volume of ${plan.ebvMl} mL`}>
          <title>{`${given} mL given: ${pctOf40.toFixed(0)} percent of the 40 mL/kg line and ${pctOfBv.toFixed(0)} percent of one blood volume`}</title>
          {(() => {
            const W = 300;
            const maxV = Math.max(plan.ebvMl * 1.6, plan.line40Ml * 1.4, given * 1.1, 1);
            const X = (v: number) => 20 + (clamp(v, 0, maxV) / maxV) * W;
            return (
              <g>
                <rect x={20} y={28} width={W} height={26} rx={5} fill="currentColor" opacity={0.07} />
                <rect x={20} y={28} width={X(given) - 20} height={26} rx={5} fill={`hsl(${HUE.rbc} 70% 45% / .55)`} />
                <line x1={X(plan.line40Ml)} x2={X(plan.line40Ml)} y1={22} y2={60} stroke="hsl(40 90% 45%)" strokeWidth={2} />
                <text x={X(plan.line40Ml)} y={16} textAnchor="middle" fontSize={9} fill="hsl(40 90% 40%)">40 mL/kg = {plan.line40Ml} mL</text>
                <line x1={X(plan.ebvMl)} x2={X(plan.ebvMl)} y1={22} y2={60} stroke="currentColor" strokeOpacity={0.6} strokeWidth={2} strokeDasharray="4 3" />
                <text x={X(plan.ebvMl)} y={74} textAnchor="middle" fontSize={9} fill="currentColor">1 blood volume = {plan.ebvMl} mL</text>
                <text x={24} y={46} fontSize={10} fontWeight={700} fill="currentColor">{given} mL</text>
              </g>
            );
          })()}
        </svg>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Blood volume" value={`${plan.ebvMl} mL`} />
        <Stat label="40 mL/kg line" value={`${plan.line40Ml} mL`} tone="hsl(40 90% 38%)" />
        <Stat label="Adult units equivalent" value={plan.unitsEquivalent} />
        <Stat label="Potassium load" value={`${load.mmolPerKg} mmol/kg`} tone={load.tone === 'stop' ? 'hsl(0 70% 45%)' : undefined} />
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div className="rounded-xl border p-2.5 text-sm">
          <div className="font-semibold">{plan.underThirty ? 'Under 30 kg: 30:20:20 mL/kg' : 'Over 30 kg: adult 1:1:1 units'}</div>
          <Row k="Red cells">{plan.rbcMl} mL</Row>
          <Row k="Plasma">{plan.plasmaMl} mL</Row>
          <Row k="Platelets">{plan.pltMl} mL</Row>
          <Row k="Cryoprecipitate">{plan.cryoMl} mL if bleeding continues or fibrinogen is under 1.0 to 1.5 g/L</Row>
          <div className="mt-1 text-xs text-muted-foreground">The under-30 kg ratio is convention: the source describes it as unvalidated. TAXI-CAB suggests an early 2:1:1 to 1:1:1 ratio in paediatric trauma with haemorrhagic shock.</div>
        </div>
        <div className="rounded-xl border p-2.5 text-sm">
          <div className="font-semibold">Drugs and the three early hazards</div>
          <Row k="Tranexamic acid">{txa.bolusMg} mg over 10 min, then {txa.infusionMgPerH} mg/h {txa.note}</Row>
          <Row k="Calcium">Citrate binds calcium, and the load per kilogram here is {(given / weight).toFixed(0)} mL/kg: measure ionised calcium and replace</Row>
          <Row k="Temperature">Warm every unit: a {weight} kg child cools on {plan.unitsEquivalent} units where an adult would not</Row>
          <Row k="Potassium">Oldest unit supernatant {k} mmol/L; this volume delivers {load.mmolPerKg} mmol/kg {central ? 'centrally' : 'peripherally'}</Row>
        </div>
      </div>

      <div className="mt-3" aria-live="polite">
        <Verdict tone={given >= plan.line40Ml ? 'stop' : given >= plan.line40Ml * 0.6 ? 'warn' : 'info'} title={given >= plan.line40Ml ? `Massive transfusion: ${(given / weight).toFixed(0)} mL/kg given` : `${pctOf40.toFixed(0)}% of the 40 mL/kg line`}>
          Massive transfusion in a child is 10 units or more, or over 40 mL/kg, of cellular products in 24 hours. {given} mL is {(given / weight).toFixed(0)} mL/kg, which is {pctOfBv.toFixed(0)}% of this child\u2019s {plan.ebvMl} mL blood volume and the equivalent of {plan.unitsEquivalent} adult units. {load.tone !== 'ok' && 'Pick a fresher unit for the rapid central boluses: supernatant potassium climbs about 1 mmol/L a day to a plateau near 60, and central rapid delivery is the pattern associated with hyperkalaemic arrest. '}
          {plan.underThirty && 'Order by millilitres, not by units, and say the millilitres out loud: a bag handed over as "one unit" in a 10 kg child is most of a blood volume.'}
        </Verdict>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 16. before-you-transfuse ───────────────────────── */

interface TubeSpec { cap: string; hue: number; label: string; tests: string[] }
const TUBES: TubeSpec[] = [
  { cap: 'EDTA', hue: 275, label: 'Full blood count and film', tests: ['Count, indices and red cell morphology', 'Reticulocyte count', 'Haemoglobinopathy screen or HPLC'] },
  { cap: 'EDTA', hue: 320, label: 'Group, screen and direct antiglobulin test', tests: ['ABO and RhD', 'Antibody screen', 'Direct antiglobulin test'] },
  { cap: 'Serum', hue: 35, label: 'Haemolysis and deficiency panel', tests: ['Bilirubin, LDH, haptoglobin', 'Ferritin and iron studies', 'B12 and folate'] },
  { cap: 'Heparin', hue: 150, label: 'Enzymes and membrane', tests: ['G6PD assay', 'Pyruvate kinase where suspected', 'EMA binding or osmotic fragility'] },
  { cap: 'Citrate', hue: 48, label: 'Coagulation', tests: ['PT, aPTT, fibrinogen against the gestational range'] },
];
const SCENARIOS = [
  { id: 'micro', label: 'Microcytic, thrombocytosis', need: [0, 1, 2], lost: 'Indices and the haemoglobinopathy fractions: a transfused child looks like a mixture of two populations, so a thalassaemia trait can be masked or invented for three months.' },
  { id: 'hemo', label: 'Jaundice, high reticulocytes', need: [0, 1, 2, 3], lost: 'The direct antiglobulin test, the G6PD and pyruvate kinase assays and the membrane studies. Donor cells are enzyme-replete and antibody-free, so a deficiency is diluted out of detection.' },
  { id: 'pan', label: 'Pancytopenia', need: [0, 1, 2, 4], lost: 'The reticulocyte count and the marrow picture that the counts point to, plus the chance to diagnose before the marrow is sampled.' },
  { id: 'neo', label: 'Newborn, anaemic and jaundiced', need: [0, 1, 2, 3], lost: 'The infant group and direct antiglobulin test once donor group O cells are circulating, and the enzyme assays. Take the cord or first infant sample before the first aliquot.' },
];
function BeforeYouTransfuse() {
  const [scenario, setScenario] = useState('micro');
  const [order, setOrder] = useState<'before' | 'after'>('before');
  const sc = SCENARIOS.find((s) => s.id === scenario) ?? SCENARIOS[0];
  const needed = new Set(sc.need);
  return (
    <Frame id="before-you-transfuse" title="Which tubes before the first unit" sub="Transfused cells make most red cell tests describe a mixture for about three months." src={['ne-bsh16', 'ne-cbs']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented value={scenario} options={SCENARIOS.map((s) => ({ v: s.id, l: s.label }))} onChange={setScenario} label="Presentation" />
        <Segmented value={order} options={[{ v: 'before', l: 'Samples first' }, { v: 'after', l: 'Transfuse first' }]} onChange={setOrder} label="Order of events" />
      </div>
      <div className="mt-4 grid grid-cols-5 gap-1.5">
        {TUBES.map((t, i) => {
          const need = needed.has(i);
          const usable = order === 'before' || !need;
          return (
            <div key={t.label} className={cn('rounded-xl border p-1.5 text-center transition', need ? 'border-primary/50' : 'opacity-45')}>
              <svg viewBox="0 0 40 84" className="mx-auto h-auto w-full max-w-[52px]" role="img" aria-label={`${t.label}: ${need ? 'needed' : 'not needed'} in this presentation`}>
                <title>{`${t.cap} tube for ${t.label}, ${need ? 'needed' : 'not needed'} here`}</title>
                <rect x={10} y={4} width={20} height={10} rx={3} fill={`hsl(${t.hue} 70% 50%)`} opacity={need ? 1 : 0.4} />
                <path d="M11 14 H29 V68 Q29 78 20 78 Q11 78 11 68 Z" fill={need ? `hsl(${t.hue} 70% 50% / .22)` : 'currentColor'} fillOpacity={need ? 1 : 0.06} stroke="currentColor" strokeOpacity={0.45} />
                {need && <path d="M11 40 H29 V68 Q29 78 20 78 Q11 78 11 68 Z" fill={usable ? `hsl(${HUE.rbc} 70% 45% / .6)` : 'hsl(0 0% 50% / .35)'} />}
              </svg>
              <div className="mt-1 text-[10px] font-semibold leading-tight">{t.cap}</div>
            </div>
          );
        })}
      </div>
      <ul className="mt-3 space-y-1.5">
        {TUBES.filter((_, i) => needed.has(i)).map((t) => (
          <li key={t.label} className="rounded-xl bg-muted/50 p-2 text-sm">
            <span className="font-semibold">{t.label}</span>
            <span className="block text-xs text-muted-foreground">{t.tests.join(' \u00b7 ')}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3" aria-live="polite">
        <Verdict tone={order === 'before' ? 'ok' : 'stop'} title={order === 'before' ? 'Samples drawn: every test still means something' : 'Transfused first: results now describe two cell populations'}>
          {order === 'before'
            ? 'Draw these before the first unit. The group and screen is needed anyway, so the extra cost is one or two more tubes and no extra needle. In a baby under 4 months, the screen on the maternal sample saves the infant blood.'
            : sc.lost}
          {' '}Donor red cells survive about three months, so the window does not close the moment the unit finishes; it closes for the three months that follow.
        </Verdict>
      </div>
      <Note>A group and screen is drawn before every transfusion regardless. The point of this tool is the other tubes, which cost nothing to add at the same draw and cannot be recovered afterwards.</Note>
    </Frame>
  );
}

/* ───────────────────────── registry ───────────────────────── */

export const TOOLS_NEO: Record<string, () => ReactElement> = {
  'nadir-curve': () => <NadirCurve />,
  'neo-xm': () => <NeoXm />,
  'aliquot-lab': () => <AliquotLab />,
  'k-load': () => <KLoadTool />,
  'neo-threshold-engine': () => <ThresholdEngine />,
  'neo-dose': () => <NeoDose />,
  'planet2-lab': () => <Planet2Lab />,
  'neo-coag': () => <NeoCoag />,
  'aap-bili': () => <AapBili />,
  'exchange-sim': () => <ExchangeSim />,
  'reconstitute': () => <Reconstitute />,
  'iut-calc': () => <IutCalc />,
  'peds-dose': () => <PedsDose />,
  'taxi-engine': () => <TaxiEngine />,
  'peds-mtp': () => <PedsMtp />,
  'before-you-transfuse': () => <BeforeYouTransfuse />,
};
