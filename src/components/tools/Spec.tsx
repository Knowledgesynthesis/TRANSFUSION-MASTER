/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Cite } from '@/components/ui/Cite';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  CHELATORS, GENOTYPES, MISMATCH_TEXT, PHASE_TEXT, SCENARIOS,
  antibodiesOf, antigensOf, bloodVolumePerKg, chelatorOptions, clamp, dopplerTrace, exchangePlan,
  granulocyteCheck, hvr, ironFromT2, ironProjection, licBand, mismatchClass, optimumHct, phaseFromResults,
  plsRisk, relViscosity, scdPlan, selectComponents, simpleTransfusion, t2Band, t2Decay, t2FromTwoEchoes,
  tcdCategory, tdtPlan, typeSwitchSeries, viscosityCurve,
  type Abo, type Chelator, type Genotype, type Phase, type Scenario, type Tone,
} from '@/lib/clinical/spec';

/* ───────────────────────── shared pieces ───────────────────────── */

const HUE = { scd: 260, iron: 275, tx: 245, warn: 35, bad: 0, good: 150 } as const;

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

const toneHue: Record<Tone, number> = { ok: 150, warn: 35, stop: 0, info: 205 };

/** A labelled band on a scale, drawn as a coloured strip. */
function BandStrip({ bands, value, min, max, unit, reverse }: {
  bands: { to: number; label: string; hue: number }[]; value: number; min: number; max: number; unit: string; reverse?: boolean;
}) {
  const pos = (v: number) => {
    const f = (clamp(v, min, max) - min) / (max - min);
    return (reverse ? 1 - f : f) * 100;
  };
  let prev = min;
  const segs = bands.map((b) => {
    const seg = { from: prev, to: b.to, label: b.label, hue: b.hue };
    prev = b.to;
    return seg;
  });
  return (
    <div className="mt-2">
      <div className="relative h-6 w-full overflow-hidden rounded-lg border">
        {segs.map((s) => {
          const a = pos(s.from);
          const b = pos(s.to);
          return (
            <div
              key={`${s.label}-${s.from}`}
              className="absolute inset-y-0"
              style={{ left: `${Math.min(a, b)}%`, width: `${Math.abs(b - a)}%`, background: `hsl(${s.hue} 70% 50% / .25)` }}
            />
          );
        })}
        <div className="absolute inset-y-0 w-0.5 bg-foreground" style={{ left: `${pos(value)}%` }} aria-hidden />
      </div>
      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
        {segs.map((s) => (
          <span key={`lab-${s.label}`} className="inline-flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-sm" style={{ background: `hsl(${s.hue} 70% 50% / .7)` }} />
            {s.label}
          </span>
        ))}
        <span className="font-semibold text-foreground">Now: {Math.round(value * 10) / 10}{unit}</span>
      </div>
    </div>
  );
}

/* ───────────────────────── 1. scd-engine ───────────────────────── */

function ScdEngine() {
  const [scenario, setScenario] = useState<Scenario>('tcd-abnormal');
  const [hb, setHb] = useState(7.8);
  const [hbs, setHbs] = useState(86);
  const [genotype, setGenotype] = useState<Genotype>('ss');
  const [spo2, setSpo2] = useState(96);
  const [age, setAge] = useState(9);
  const [chronic, setChronic] = useState(false);

  const plan = useMemo(() => scdPlan({ scenario, hb, hbs, genotype, spo2, ageYears: age, chronic }), [scenario, hb, hbs, genotype, spo2, age, chronic]);
  const groups = [...new Set(SCENARIOS.map((s) => s.group))];

  const presets: { l: string; v: () => void }[] = [
    { l: '9-year-old, velocity 212 cm/s', v: () => { setScenario('tcd-abnormal'); setHb(7.8); setHbs(86); setGenotype('ss'); setSpo2(98); setAge(9); setChronic(false); } },
    { l: 'HbSC, severe chest syndrome', v: () => { setScenario('acs-severe'); setHb(10.8); setHbs(52); setGenotype('sc'); setSpo2(88); setAge(24); setChronic(false); } },
    { l: 'Painful crisis at baseline', v: () => { setScenario('pain'); setHb(7.6); setHbs(84); setGenotype('ss'); setSpo2(98); setAge(19); setChronic(false); } },
    { l: 'Pre-op, 90-minute case', v: () => { setScenario('surgery'); setHb(8.2); setHbs(78); setGenotype('ss'); setSpo2(98); setAge(31); setChronic(false); } },
  ];

  return (
    <Frame id="scd-engine" title="Sickle cell transfusion engine" sub="Set the complication and the patient, and see whether to transfuse, by which method, to what targets, with the evidence behind each line." src={['sp-ash-transfusion', 'sp-ash-cerebro', 'sp-nhlbi']}>
      <Presets items={presets.map((p) => ({ l: p.l, v: p.v }))} onPick={(f) => f()} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <div>
            <div className="mb-1 text-sm font-medium">Presentation</div>
            <select
              value={scenario}
              onChange={(e) => setScenario(e.target.value as Scenario)}
              aria-label="Presentation"
              className="w-full rounded-xl border bg-background px-3 py-2 text-sm"
            >
              {groups.map((g) => (
                <optgroup key={g} label={g}>
                  {SCENARIOS.filter((s) => s.group === g).map((s) => (
                    <option key={s.v} value={s.v}>{s.l}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <Segmented label="Genotype" value={genotype} options={GENOTYPES.map((g) => ({ v: g.v, l: g.l }))} onChange={setGenotype} />
          <p className="text-xs text-muted-foreground">{GENOTYPES.find((g) => g.v === genotype)?.note}</p>
        </div>
        <div className="space-y-2">
          <Slider label="Haemoglobin" value={hb} min={3} max={14} step={0.1} unit=" g/dL" onChange={setHb} accent={`hsl(${HUE.scd} 70% 50%)`} hint={`${Math.round(hb * 10)} g/L`} />
          <Slider label="HbS" value={hbs} min={0} max={95} unit="%" onChange={setHbs} accent={`hsl(${HUE.scd} 70% 50%)`} />
          <Slider label="Oxygen saturation" value={spo2} min={75} max={100} unit="%" onChange={setSpo2} hint="On supplemental oxygen where one is running" />
          <Slider label="Age" value={age} min={1} max={60} unit=" years" onChange={setAge} />
          <Toggle label="Already on a chronic transfusion programme" on={chronic} onChange={setChronic} hint="Lifts the 10 g/dL ceiling warning" />
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Transfuse?" value={plan.transfuse ? 'Yes' : 'No'} tone={`hsl(${plan.transfuse ? toneHue[plan.tone] : 0} 70% 45%)`} />
        <Stat label="Method" value={plan.modeLabel} />
        <Stat label="Haemoglobin target" value={plan.hbTarget} />
        <Stat label="HbS target" value={plan.hbsTarget} />
      </div>

      <div className="mt-3">
        <Verdict tone={plan.tone} title={`${plan.modeLabel}${plan.volume !== '\u2014' ? ` \u2014 ${plan.volume}` : ''}`}>
          <ul className="list-disc space-y-1 pl-4">
            {plan.reasons.map((r) => <li key={r}>{r}</li>)}
          </ul>
        </Verdict>
      </div>
      {plan.ceilingWarning && (
        <div className="mt-2">
          <Verdict tone="warn" title="Ceiling check">{plan.ceilingWarning}</Verdict>
        </div>
      )}
      <div className="mt-3 rounded-xl bg-muted/60 p-3 text-sm">
        <Row k="Evidence">{plan.evidence}</Row>
        <Row k="Units">{plan.matching}</Row>
        <Row k="Sources"><Cite ids={plan.src} /></Row>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 2. tcd-reader ───────────────────────── */

function TcdReader() {
  const [velocity, setVelocity] = useState(212);
  const [imaging, setImaging] = useState(false);
  const [repeated, setRepeated] = useState(true);
  const read = tcdCategory(velocity, imaging, repeated);
  const trace = useMemo(() => dopplerTrace(velocity, 3, 44), [velocity]);
  const hue = toneHue[read.tone];

  const bands = imaging
    ? [{ to: 185, label: 'Not abnormal', hue: 150 }, { to: 205, label: 'Abnormal on two readings', hue: 35 }, { to: 300, label: 'Abnormal on one reading', hue: 0 }]
    : [{ to: 170, label: 'Normal', hue: 150 }, { to: 200, label: 'Conditional 170-199', hue: 35 }, { to: 220, label: 'Abnormal on two readings', hue: 20 }, { to: 300, label: 'Abnormal on one reading', hue: 0 }];

  return (
    <Frame id="tcd-reader" title="Transcranial Doppler reader" sub="Move the velocity along the drawn envelope and read the category, with the action it triggers." src={['sp-ash-cerebro', 'sp-stop']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Time-averaged mean velocity" value={velocity} min={60} max={280} unit=" cm/s" onChange={setVelocity} accent={`hsl(${hue} 70% 50%)`} />
        <div className="space-y-2">
          <Segmented label="Machine" value={imaging ? 'i' : 'n'} options={[{ v: 'n', l: 'Non-imaging (TAMMV)' }, { v: 'i', l: 'Imaging (TAMX)' }]} onChange={(v) => setImaging(v === 'i')} />
          <Toggle label="Confirmed on a second study" on={repeated} onChange={setRepeated} hint="Two readings use the lower threshold" />
        </div>
      </div>

      <div className="mt-3 rounded-xl border bg-card p-2">
        <Plot
          w={360} h={190}
          x={[0, 3]} y={[0, 280]}
          xTicks={[0, 1, 2, 3]} yTicks={[0, 70, 140, 170, 200, 220, 280]}
          xLabel="Cardiac cycles" yLabel="cm/s"
          title={`Drawn Doppler envelope with a peak of ${Math.round(velocity)} cm per second`}
        >
          {(sx, sy) => (
            <g>
              <line x1={sx(0)} x2={sx(3)} y1={sy(170)} y2={sy(170)} stroke="hsl(35 70% 50%)" strokeDasharray="4 3" strokeWidth={1.5} />
              <line x1={sx(0)} x2={sx(3)} y1={sy(200)} y2={sy(200)} stroke="hsl(0 70% 50%)" strokeDasharray="4 3" strokeWidth={1.5} />
              <text x={sx(2.98)} y={sy(170) - 3} textAnchor="end" fontSize={9} fill="hsl(35 70% 40%)">170 conditional</text>
              <text x={sx(2.98)} y={sy(200) - 3} textAnchor="end" fontSize={9} fill="hsl(0 70% 45%)">200 abnormal</text>
              <path d={pathOf(trace.map((p) => [p.t, p.v] as [number, number]), sx, sy)} fill={`hsl(${hue} 70% 50% / .25)`} stroke={`hsl(${hue} 70% 45%)`} strokeWidth={1.8} />
              <line x1={sx(0)} x2={sx(3)} y1={sy(velocity)} y2={sy(velocity)} stroke={`hsl(${hue} 70% 45%)`} strokeWidth={1} strokeOpacity={0.6} />
            </g>
          )}
        </Plot>
      </div>

      <BandStrip bands={bands} value={velocity} min={60} max={280} unit=" cm/s" />

      <div className="mt-3">
        <Verdict tone={read.tone} title={read.label}>
          <p>{read.detail}</p>
          <p className="mt-1 font-medium">{read.action}</p>
        </Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        The envelope is an original drawing of a normal arterial waveform scaled to the chosen peak: systolic upstroke, dicrotic shoulder, diastolic decay. The categories are the ASH 2020 thresholds; the measurement site is the distal internal carotid or proximal middle cerebral artery.
      </p>
    </Frame>
  );
}

/* ───────────────────────── 3. hbs-calc ───────────────────────── */

function HbsCalc() {
  const [weight, setWeight] = useState(70);
  const [age, setAge] = useState(30);
  const [hb, setHb] = useState(7);
  const [hbs, setHbs] = useState(80);
  const [units, setUnits] = useState(2);
  const [target, setTarget] = useState(30);

  const componentMl = units * 300;
  const simple = simpleTransfusion(weight, age, hb, hbs, componentMl, 0.6);
  const exch = exchangePlan(weight, age, hb, hbs, target, 165);
  const ceilingBreach = simple.hbAfter > 10 && hbs >= 30;

  return (
    <Frame id="hbs-calc" title="HbS arithmetic: simple transfusion against exchange" sub="The same patient, both routes. Simple transfusion dilutes; exchange replaces." src={['sp-rbcx', 'sp-nhlbi']}>
      <Presets
        items={[
          { l: '70 kg adult, Hb 7, HbS 80%', v: { w: 70, a: 30, h: 7, s: 80, u: 2, t: 30 } },
          { l: '21 kg child, Hb 7.2, HbS 81%', v: { w: 21, a: 6, h: 7.2, s: 81, u: 1, t: 30 } },
          { l: 'HbSC, Hb 10.6, HbS 49%', v: { w: 64, a: 28, h: 10.6, s: 49, u: 2, t: 30 } },
        ]}
        onPick={(v) => { setWeight(v.w); setAge(v.a); setHb(v.h); setHbs(v.s); setUnits(v.u); setTarget(v.t); }}
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Slider label="Weight" value={weight} min={5} max={120} unit=" kg" onChange={setWeight} />
          <Slider label="Age" value={age} min={1} max={60} unit=" years" onChange={setAge} hint={`Blood volume ${bloodVolumePerKg(age)} mL/kg`} />
          <Slider label="Haemoglobin" value={hb} min={3} max={14} step={0.1} unit=" g/dL" onChange={setHb} />
          <Slider label="HbS before" value={hbs} min={5} max={95} unit="%" onChange={setHbs} />
        </div>
        <div className="space-y-2">
          <Slider label="Simple transfusion: adult units" value={units} min={0} max={4} step={1} unit={units === 1 ? ' unit' : ' units'} onChange={setUnits} hint={`${componentMl} mL at haematocrit 0.60`} accent={`hsl(${HUE.scd} 70% 50%)`} />
          <Slider label="Exchange: target HbS" value={target} min={5} max={60} unit="%" onChange={setTarget} accent={`hsl(${HUE.tx} 70% 50%)`} />
          <div className="rounded-xl bg-muted/60 p-2 text-xs">
            <div>Red cell volume = weight x blood volume per kg x haematocrit = <b>{Math.round(simple.rbcVolumeMl)} mL</b>.</div>
            <div className="mt-1">Fraction of cells remaining = target HbS / starting HbS, because donor cells carry no HbS.</div>
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border p-3">
          <div className="mb-2 font-semibold" style={{ color: `hsl(${HUE.scd} 70% 45%)` }}>Simple transfusion</div>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Haemoglobin after" value={`${simple.hbAfter.toFixed(1)} g/dL`} tone={ceilingBreach ? 'hsl(0 70% 45%)' : undefined} />
            <Stat label="HbS after" value={`${simple.hbsAfter.toFixed(1)}%`} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {units === 0 ? 'No units given.' : `${componentMl} mL at haematocrit 0.60 adds ${Math.round(simple.donorRbcMl)} mL of red cells to the ${Math.round(simple.rbcVolumeMl)} mL already there, so HbS falls to ${(hbs * simple.rbcVolumeMl / (simple.rbcVolumeMl + simple.donorRbcMl)).toFixed(1)}%.`}
          </p>
          {ceilingBreach && <div className="mt-2"><Verdict tone="stop" title="Above the 10 g/dL ceiling with HbS at or above 30%">Viscosity has risen without the sickle fraction falling far enough. Exchange, or give fewer units.</Verdict></div>}
        </div>
        <div className="rounded-xl border p-3">
          <div className="mb-2 font-semibold" style={{ color: `hsl(${HUE.tx} 70% 45%)` }}>Red cell exchange</div>
          {exch.feasible ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                <Stat label="Fraction remaining" value={exch.fcr.toFixed(2)} />
                <Stat label="Donor red cells" value={`${Math.round(exch.modelVolumeMl)} mL`} />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Volume = red cell volume x ln(1 / fraction remaining) = {Math.round(exch.rbcVolumeMl)} x {Math.log(1 / exch.fcr).toFixed(2)} = {Math.round(exch.modelVolumeMl)} mL, about <b>{exch.unitsModel} unit{exch.unitsModel === 1 ? '' : 's'}</b> at 165 mL of red cells each. The rule of thumb when the device inputs are missing is 1.5 x the red cell volume, {Math.round(exch.ruleOfThumbMl)} mL or {exch.unitsRule} units, which corresponds to a deeper fraction remaining of 0.22.
              </p>
            </>
          ) : (
            <Verdict tone="info" title="Target is not below the starting HbS">Set a target below {Math.round(hbs)}% for the exchange arithmetic to mean anything.</Verdict>
          )}
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Simple transfusion is exact mass balance. The exchange volume assumes perfect mixing, which is the idealisation the apheresis software refines with the patient’s measured haematocrit and the device’s own efficiency.
      </p>
    </Frame>
  );
}

/* ───────────────────────── 4. visco-curve ───────────────────────── */

function ViscoCurve() {
  const [hbs, setHbs] = useState(80);
  const [hct, setHct] = useState(21);
  const [show, setShow] = useState<'hvr' | 'visc'>('hvr');

  const curves = useMemo(() => [0, 0.3, 0.6, 0.9].map((f) => ({ f, pts: viscosityCurve(f, 60) })), []);
  const frac = hbs / 100;
  const opt = optimumHct(frac);
  const here = hvr(hct / 100, frac);
  const best = hvr(opt, frac);
  const lost = best > 0 ? (1 - here / best) * 100 : 0;

  return (
    <Frame id="visco-curve" title="Viscosity and oxygen transport against haematocrit" sub="Why the ceiling exists: above the optimum, adding red cells costs more in viscosity than it gains in carrying capacity." src={['sp-detterich', 'sp-nhlbi']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="HbS fraction" value={hbs} min={0} max={95} unit="%" onChange={setHbs} accent={`hsl(${HUE.scd} 70% 50%)`} />
        <Slider label="Haematocrit" value={hct} min={10} max={55} unit="%" onChange={setHct} hint={`Haemoglobin about ${(hct / 3).toFixed(1)} g/dL`} />
      </div>
      <div className="mt-2">
        <Segmented value={show} options={[{ v: 'hvr', l: 'Oxygen transport' }, { v: 'visc', l: 'Relative viscosity' }]} onChange={setShow} />
      </div>

      <div className="mt-3 rounded-xl border bg-card p-2">
        <Plot
          w={360} h={230}
          x={[0, 60]} y={show === 'hvr' ? [0, 0.16] : [1, 12]}
          xTicks={[0, 15, 30, 45, 60]} yTicks={show === 'hvr' ? [0, 0.04, 0.08, 0.12, 0.16] : [1, 4, 8, 12]}
          xLabel="Haematocrit (%)" yLabel={show === 'hvr' ? 'Haematocrit : viscosity' : 'Relative viscosity'}
          title={show === 'hvr' ? 'Oxygen transport index against haematocrit at four HbS fractions' : 'Relative viscosity against haematocrit at four HbS fractions'}
        >
          {(sx, sy) => (
            <g>
              {curves.map((c) => (
                <path
                  key={c.f}
                  d={pathOf(c.pts.map((p) => [p.hct * 100, show === 'hvr' ? p.hvr : p.visc] as [number, number]), sx, sy)}
                  fill="none"
                  stroke={`hsl(${HUE.scd} 70% ${30 + c.f * 45}%)`}
                  strokeWidth={Math.abs(c.f - frac) < 0.08 ? 2.6 : 1.2}
                  strokeOpacity={Math.abs(c.f - frac) < 0.08 ? 1 : 0.45}
                />
              ))}
              <path
                d={pathOf(viscosityCurve(frac, 60).map((p) => [p.hct * 100, show === 'hvr' ? p.hvr : p.visc] as [number, number]), sx, sy)}
                fill="none" stroke={`hsl(${HUE.scd} 80% 45%)`} strokeWidth={3}
              />
              {show === 'hvr' && (
                <g>
                  <line x1={sx(opt * 100)} x2={sx(opt * 100)} y1={sy(0)} y2={sy(0.16)} stroke="hsl(150 70% 40%)" strokeDasharray="4 3" />
                  <text x={sx(opt * 100) + 3} y={sy(0.15)} fontSize={9} fill="hsl(150 70% 35%)">optimum {Math.round(opt * 100)}%</text>
                </g>
              )}
              <circle cx={sx(hct)} cy={sy(show === 'hvr' ? here : relViscosity(hct / 100, frac))} r={5} fill={`hsl(${HUE.scd} 80% 45%)`} stroke="hsl(var(--background))" strokeWidth={2} />
              <line x1={sx(30)} x2={sx(30)} y1={sy(show === 'hvr' ? 0 : 1)} y2={sy(show === 'hvr' ? 0.16 : 12)} stroke="currentColor" strokeOpacity={0.25} strokeDasharray="2 3" />
              <text x={sx(30) + 3} y={sy(show === 'hvr' ? 0.012 : 1.6)} fontSize={9} className="text-muted-foreground" fill="currentColor">Hb 10 g/dL</text>
            </g>
          )}
        </Plot>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Optimum haematocrit" value={`${Math.round(opt * 100)}%`} tone="hsl(150 70% 40%)" />
        <Stat label="Relative viscosity here" value={relViscosity(hct / 100, frac).toFixed(1)} />
        <Stat label="Oxygen transport here" value={here.toFixed(3)} />
        <Stat label="Below best" value={`${Math.max(0, lost).toFixed(0)}%`} tone={lost > 15 ? 'hsl(0 70% 45%)' : undefined} />
      </div>

      <div className="mt-3">
        <Verdict tone={hct / 100 > opt + 0.06 ? 'stop' : hct / 100 > opt ? 'warn' : 'info'} title={hct / 100 > opt ? 'Past the optimum' : 'Below the optimum'}>
          {hct / 100 > opt
            ? `At an HbS of ${Math.round(hbs)}% the index peaks near a haematocrit of ${Math.round(opt * 100)}%. Adding cells beyond that raises viscosity faster than it raises carrying capacity, which is the mechanism behind the 10 g/dL ceiling. Exchange moves the patient left along the HbS axis to a flatter curve, so a higher haematocrit becomes tolerable.`
            : `There is room to add red cells: the index is still climbing. At an HbS of ${Math.round(hbs)}% it peaks near a haematocrit of ${Math.round(opt * 100)}%, which is about ${(opt * 100 / 3).toFixed(1)} g/dL.`}
        </Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        A teaching model, not measured data: relative viscosity rises exponentially with haematocrit and the exponent is steepened by the HbS fraction. Its one external anchor is that the optimum for HbS-free blood falls at 33%, the figure the rheology literature gives. Use it for the shape, not for absolute viscosity.
      </p>
    </Frame>
  );
}

/* ───────────────────────── 5. tdt-plan ───────────────────────── */

function TdtPlan() {
  const [weight, setWeight] = useState(30);
  const [pre, setPre] = useState(95);
  const [target, setTarget] = useState(140);
  const [interval, setInterval] = useState(4);
  const [factor, setFactor] = useState(0.35);

  const p = tdtPlan(weight, pre, target, interval, factor, 0.6);

  return (
    <Frame id="tdt-plan" title="Chronic transfusion plan and its iron bill" sub="Volume per visit, the annual red cell load, and the iron it delivers in mg/kg/day." src={['sp-spah', 'sp-ukts', 'sp-circular']}>
      <Presets
        items={[
          { l: '30 kg child, trough 95', v: { w: 30, p: 95, t: 140, i: 4, f: 0.35 } },
          { l: '58 kg adult, trough 100', v: { w: 58, p: 100, t: 145, i: 3, f: 0.35 } },
          { l: 'Pre-transplant trough 130', v: { w: 45, p: 130, t: 150, i: 3, f: 0.35 } },
        ]}
        onPick={(v) => { setWeight(v.w); setPre(v.p); setTarget(v.t); setInterval(v.i); setFactor(v.f); }}
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Slider label="Weight" value={weight} min={5} max={100} unit=" kg" onChange={setWeight} />
          <Slider label="Pretransfusion (trough) haemoglobin" value={pre} min={50} max={135} unit=" g/L" onChange={(v) => { setPre(v); if (v > target) setTarget(v); }} accent={`hsl(${HUE.iron} 70% 50%)`} hint={`${(pre / 10).toFixed(1)} g/dL. Target band 95 to 105 g/L`} />
          <Slider label="Post-transfusion target" value={target} min={pre} max={160} unit=" g/L" onChange={setTarget} hint="Usual range 130 to 150 g/L" />
        </div>
        <div className="space-y-2">
          <Slider label="Interval" value={interval} min={2} max={6} unit=" weeks" onChange={setInterval} hint="Standard 3 to 4 weeks" />
          <Slider label="Formula factor" value={factor} min={0.3} max={0.4} step={0.01} onChange={setFactor} hint="Volume (mL) = (desired - actual Hb in g/L) x weight x 0.3 to 0.4" />
          <div className="rounded-xl bg-muted/60 p-2 text-xs">
            ({target} - {pre}) x {weight} x {factor.toFixed(2)} = <b>{Math.round(p.volumeMl)} mL</b>, that is {p.mlPerKg.toFixed(1)} mL/kg.
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Volume per visit" value={`${Math.round(p.volumeMl)} mL`} tone={p.inBand ? 'hsl(150 70% 40%)' : 'hsl(35 70% 45%)'} />
        <Stat label="Per kg" value={`${p.mlPerKg.toFixed(1)} mL/kg`} tone={p.inBand ? 'hsl(150 70% 40%)' : 'hsl(35 70% 45%)'} />
        <Stat label="Annual blood" value={`${Math.round(p.annualMlPerKg)} mL/kg/yr`} tone={p.hypersplenism ? 'hsl(0 70% 45%)' : undefined} />
        <Stat label="Iron delivered" value={`${p.ironMgPerKgPerDay.toFixed(2)} mg/kg/day`} tone={`hsl(${HUE.iron} 70% 45%)`} />
      </div>

      <div className="mt-3 space-y-2 text-sm">
        <Verdict tone={p.inBand ? 'ok' : 'warn'} title={`${p.mlPerKg.toFixed(1)} mL/kg per visit, ${p.visitsPerYear.toFixed(1)} visits a year`}>
          {p.inBand
            ? `Inside the 15 to 20 mL/kg band. At 5 mL/kg/hour, capped at 150 mL/hour, the infusion rate is ${Math.round(p.rateMlPerHour)} mL/hour and the transfusion takes about ${p.hoursNeeded.toFixed(1)} hours.`
            : `Outside the usual 15 to 20 mL/kg band. ${p.mlPerKg > 20 ? 'Either the trough has been allowed to fall too far or the target is too high: consider splitting across two visits.' : 'A smaller volume suits a shorter interval, but check that the trough is actually being held.'} At ${Math.round(p.rateMlPerHour)} mL/hour the infusion takes about ${p.hoursNeeded.toFixed(1)} hours.`}
        </Verdict>
        {p.hypersplenism && (
          <Verdict tone="stop" title={`${Math.round(p.annualMlPerKg)} mL/kg/year is above the 200 mL/kg/year review point`}>
            Above 200 mL/kg/year, splenectomy may be considered to reduce the requirement. Transfusing more feeds the spleen and the iron burden without holding the trough, so ask whether hypersplenism is consuming the programme.
          </Verdict>
        )}
        <div className="rounded-xl bg-muted/60 p-3 text-xs">
          <Row k="Pure red cells">{Math.round(p.pureRbcAnnualMlPerKg)} mL/kg/year at haematocrit 0.60</Row>
          <Row k="Iron">{Math.round(p.pureRbcAnnualMlPerKg)} mL/kg/year x 1.08 mg/mL = {Math.round(p.pureRbcAnnualMlPerKg * 1.08)} mg/kg/year, that is {p.ironMgPerKgPerDay.toFixed(2)} mg/kg/day, or about {Math.round(p.ironMgPerYear / 1000 * 10) / 10} g a year for this patient</Row>
          <Row k="Derived">1.08 mg of iron per mL of pure red cells comes from 3.47 mg of iron per g of haemoglobin at a corpuscular haemoglobin concentration of 31 g/dL, and is stated as derived. The UK standard gives 0.3 to 0.5 mg/kg/day for a standard regimen, which this reproduces.</Row>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 6. iron-sim ───────────────────────── */

function IronSim() {
  const [weight, setWeight] = useState(30);
  const [mlPerKg, setMlPerKg] = useState(16);
  const [interval, setInterval] = useState(4);
  const [chelator, setChelator] = useState<Chelator>('dfx');
  const [adherence, setAdherence] = useState(85);
  const [startLic, setStartLic] = useState(1);

  const annual = mlPerKg * (52 / clamp(interval, 2, 6));
  const pure = annual * 0.6;
  const intake = (pure * 1.08) / 365;
  const years = 15;
  const series = useMemo(
    () => ironProjection({ ironMgPerKgPerDay: intake, chelator, adherence: adherence / 100, years, startLic }),
    [intake, chelator, adherence, startLic],
  );
  const end = series[series.length - 1];
  const lb = licBand(end.lic);
  const tb = t2Band(end.t2star);
  const firstOver7 = series.find((s) => s.lic > 7);
  const firstUnder10 = series.find((s) => s.t2star < 10);

  return (
    <Frame id="iron-sim" title="Fifteen years of iron" sub="The transfusion load goes in, the chelator takes some out, and the liver fills before the heart does." src={['sp-angelucci', 'sp-carpenter', 'sp-kirk', 'sp-circular']}>
      <Presets
        items={[
          { l: 'Good adherence, deferasirox', v: { c: 'dfx' as Chelator, a: 95, m: 16, i: 4, l: 1 } },
          { l: 'Partial adherence (60%)', v: { c: 'dfx' as Chelator, a: 60, m: 16, i: 4, l: 1 } },
          { l: 'No chelation', v: { c: 'none' as Chelator, a: 0, m: 16, i: 4, l: 1 } },
          { l: 'Already loaded, starting late', v: { c: 'dfo' as Chelator, a: 70, m: 18, i: 3, l: 9 } },
        ]}
        onPick={(v) => { setChelator(v.c); setAdherence(v.a); setMlPerKg(v.m); setInterval(v.i); setStartLic(v.l); }}
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Slider label="Weight" value={weight} min={5} max={100} unit=" kg" onChange={setWeight} />
          <Slider label="Volume per visit" value={mlPerKg} min={8} max={25} unit=" mL/kg" onChange={setMlPerKg} accent={`hsl(${HUE.iron} 70% 50%)`} />
          <Slider label="Interval" value={interval} min={2} max={6} unit=" weeks" onChange={setInterval} hint={`${Math.round(annual)} mL/kg a year, ${intake.toFixed(2)} mg/kg/day of iron`} />
          <Slider label="Liver iron at the start" value={startLic} min={0} max={20} step={0.5} unit=" mg/g dw" onChange={setStartLic} />
        </div>
        <div className="space-y-2">
          <Segmented label="Chelator" value={chelator} options={(['none', 'dfx', 'dfp', 'dfo'] as Chelator[]).map((c) => ({ v: c, l: CHELATORS[c].short }))} onChange={setChelator} />
          <Slider label="Adherence" value={adherence} min={0} max={100} unit="%" onChange={setAdherence} accent={`hsl(${adherence > 80 ? 150 : adherence > 50 ? 35 : 0} 70% 50%)`} />
          <div className="rounded-xl bg-muted/60 p-2 text-xs">
            Iron in {intake.toFixed(2)} mg/kg/day, taken out {(chelator === 'none' ? 0 : 0.42 * adherence / 100).toFixed(2)} mg/kg/day.
            Net <b>{(intake - (chelator === 'none' ? 0 : 0.42 * adherence / 100)).toFixed(2)} mg/kg/day</b>.
            Removal is expressed as the fraction of a standard load that a labelled dose offsets at full adherence, because no label states a removal rate.
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="rounded-xl border bg-card p-2">
          <Plot
            w={360} h={210} x={[0, years]} y={[0, 45]}
            xTicks={[0, 3, 6, 9, 12, 15]} yTicks={[0, 3, 7, 15, 30, 45]}
            xLabel="Years" yLabel="Liver iron (mg/g dw)"
            title={`Liver iron over ${years} years with the target and action bands drawn`}
          >
            {(sx, sy) => (
              <g>
                <rect x={sx(0)} y={sy(7)} width={sx(years) - sx(0)} height={sy(3) - sy(7)} fill="hsl(150 70% 45% / .18)" />
                <rect x={sx(0)} y={sy(15)} width={sx(years) - sx(0)} height={sy(7) - sy(15)} fill="hsl(35 70% 50% / .15)" />
                <rect x={sx(0)} y={sy(45)} width={sx(years) - sx(0)} height={sy(15) - sy(45)} fill="hsl(0 70% 50% / .14)" />
                <text x={sx(0.2)} y={sy(5)} fontSize={9} fill="hsl(150 60% 35%)">target 3-7</text>
                <text x={sx(0.2)} y={sy(11)} fontSize={9} fill="hsl(35 70% 38%)">intensify above 7</text>
                <text x={sx(0.2)} y={sy(22)} fontSize={9} fill="hsl(0 70% 45%)">over 15</text>
                <path d={pathOf(series.map((s) => [s.year, Math.min(45, s.lic)] as [number, number]), sx, sy)} fill="none" stroke={`hsl(${HUE.iron} 75% 45%)`} strokeWidth={2.6} />
                {firstOver7 && <circle cx={sx(firstOver7.year)} cy={sy(Math.min(45, firstOver7.lic))} r={4} fill="hsl(35 80% 45%)" />}
              </g>
            )}
          </Plot>
        </div>
        <div className="rounded-xl border bg-card p-2">
          <Plot
            w={360} h={210} x={[0, years]} y={[0, 40]}
            xTicks={[0, 3, 6, 9, 12, 15]} yTicks={[0, 6, 10, 20, 30, 40]}
            xLabel="Years" yLabel="Cardiac T2* (ms)"
            title={`Cardiac T2* over ${years} years with the risk bands drawn`}
          >
            {(sx, sy) => (
              <g>
                <rect x={sx(0)} y={sy(40)} width={sx(years) - sx(0)} height={sy(20) - sy(40)} fill="hsl(150 70% 45% / .18)" />
                <rect x={sx(0)} y={sy(20)} width={sx(years) - sx(0)} height={sy(10) - sy(20)} fill="hsl(35 70% 50% / .15)" />
                <rect x={sx(0)} y={sy(10)} width={sx(years) - sx(0)} height={sy(6) - sy(10)} fill="hsl(0 70% 50% / .16)" />
                <rect x={sx(0)} y={sy(6)} width={sx(years) - sx(0)} height={sy(0) - sy(6)} fill="hsl(0 80% 40% / .22)" />
                <text x={sx(0.2)} y={sy(31)} fontSize={9} fill="hsl(150 60% 35%)">normal, 20+</text>
                <text x={sx(0.2)} y={sy(14)} fontSize={9} fill="hsl(35 70% 38%)">10-20 mild to moderate</text>
                <text x={sx(0.2)} y={sy(7.6)} fontSize={9} fill="hsl(0 70% 45%)">under 10: heart failure RR 160</text>
                <path d={pathOf(series.map((s) => [s.year, clamp(s.t2star, 0, 40)] as [number, number]), sx, sy)} fill="none" stroke="hsl(205 75% 45%)" strokeWidth={2.6} />
                {firstUnder10 && <circle cx={sx(firstUnder10.year)} cy={sy(clamp(firstUnder10.t2star, 0, 40))} r={4} fill="hsl(0 80% 45%)" />}
              </g>
            )}
          </Plot>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Liver iron at 15 years" value={`${end.lic.toFixed(1)} mg/g dw`} tone={`hsl(${toneHue[lb.tone]} 70% 45%)`} />
        <Stat label="Total body iron" value={`${Math.round(end.bodyIronMgPerKg)} mg/kg`} />
        <Stat label="Cardiac T2*" value={`${end.t2star.toFixed(1)} ms`} tone={`hsl(${toneHue[tb.tone]} 70% 45%)`} />
        <Stat label="Whole-body iron" value={`${(end.bodyIronMgPerKg * weight / 1000).toFixed(1)} g`} />
      </div>

      <div className="mt-3 space-y-2">
        <Verdict tone={lb.tone} title={`Liver: ${lb.label}`}>
          {lb.note} {firstOver7 ? `On these settings the liver crosses 7 mg/g dry weight at about year ${firstOver7.year}.` : 'The liver stays at or below 7 mg/g dry weight throughout.'} Total body iron is about 10.6 times the liver value, which is how one measurement becomes a whole-body figure.
        </Verdict>
        <Verdict tone={tb.tone} title={`Heart: ${tb.label}`}>
          {tb.note} Arrhythmia relative risk against 20 ms or more: {tb.arrhythmiaRr}. {firstUnder10 ? `T2* falls below 10 ms at about year ${firstUnder10.year}, years after the liver loaded.` : 'T2* stays at or above 10 ms, so heart failure within a year is not the immediate risk.'}
        </Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Liver iron from Angelucci: total body iron (mg/kg) = 10.6 x liver iron (mg/g dry weight), r = 0.98. T2* from Carpenter: myocardial iron = 45.0 x (T2*)^-1.22, calibrated in 12 human hearts. The coupling between the two organs, a partition of about 0.12 with a 3-year lag, is a teaching model, which is why the heart curve moves slowly.
      </p>
    </Frame>
  );
}

/* ───────────────────────── 7. mri-iron ───────────────────────── */

const ECHOES = [1.1, 2.5, 4.0, 6.0, 8.5, 11.5, 15.0, 19.0];

function MriIron() {
  const [t2, setT2] = useState(11);
  const [guess, setGuess] = useState(20);
  const [revealed, setRevealed] = useState(false);

  const pts = useMemo(() => t2Decay(t2, ECHOES, 100), [t2]);
  const band = t2Band(t2);
  const fitted = t2FromTwoEchoes(ECHOES[1], pts[1].signal, ECHOES[5], pts[5].signal);
  const err = Math.abs(guess - t2);

  return (
    <Frame id="mri-iron" title="Read a cardiac T2* decay curve" sub="Signal falls as exp(-TE / T2*). Estimate the decay time from the drawn echoes, then grade it." src={['sp-carpenter', 'sp-kirk']}>
      <Presets
        items={[
          { l: 'Normal, 32 ms', v: 32 },
          { l: 'Mild to moderate, 14 ms', v: 14 },
          { l: 'Severe, 8 ms', v: 8 },
          { l: 'Critical, 4.5 ms', v: 4.5 },
        ]}
        onPick={(v) => { setT2(v); setRevealed(false); }}
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="True T2* (hidden answer)" value={t2} min={3} max={45} step={0.5} unit=" ms" onChange={(v) => { setT2(v); setRevealed(false); }} accent="hsl(205 70% 50%)" />
        <Slider label="Your estimate from the curve" value={guess} min={3} max={45} step={0.5} unit=" ms" onChange={setGuess} />
      </div>

      <div className="mt-3 rounded-xl border bg-card p-2">
        <Plot
          w={360} h={220} x={[0, 20]} y={[0, 105]}
          xTicks={[0, 5, 10, 15, 20]} yTicks={[0, 25, 50, 75, 100]}
          xLabel="Echo time TE (ms)" yLabel="Signal (arbitrary)"
          title={`Gradient-echo signal decay with a T2 star of ${t2} milliseconds`}
        >
          {(sx, sy) => (
            <g>
              <path
                d={pathOf(Array.from({ length: 61 }, (_, i) => [i / 3, 100 * Math.exp(-(i / 3) / t2)] as [number, number]), sx, sy)}
                fill="none" stroke="hsl(205 70% 45%)" strokeWidth={2.4}
              />
              {revealed && (
                <g>
                  <line x1={sx(t2)} x2={sx(t2)} y1={sy(0)} y2={sy(100 * Math.exp(-1))} stroke="hsl(150 70% 40%)" strokeDasharray="3 3" />
                  <line x1={sx(0)} x2={sx(t2)} y1={sy(100 * Math.exp(-1))} y2={sy(100 * Math.exp(-1))} stroke="hsl(150 70% 40%)" strokeDasharray="3 3" />
                  <text x={sx(t2) + 3} y={sy(100 * Math.exp(-1)) - 4} fontSize={9} fill="hsl(150 70% 35%)">37% of signal at TE = T2*</text>
                </g>
              )}
              {pts.map((p) => (
                <g key={p.te}>
                  <circle cx={sx(p.te)} cy={sy(p.signal)} r={4} fill="hsl(205 75% 45%)" stroke="hsl(var(--background))" strokeWidth={1.5} />
                  <text x={sx(p.te)} y={sy(p.signal) - 7} fontSize={8} textAnchor="middle" className="text-muted-foreground" fill="currentColor">{Math.round(p.signal)}</text>
                </g>
              ))}
            </g>
          )}
        </Plot>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={() => setRevealed(!revealed)}>{revealed ? 'Hide the answer' : 'Check my estimate'}</Button>
        <span className="text-xs text-muted-foreground">Two-echo fit from TE {ECHOES[1]} and {ECHOES[5]} ms: {fitted.toFixed(1)} ms</span>
      </div>

      {revealed && (
        <div className="mt-2">
          <Verdict tone={err <= 2 ? 'ok' : err <= 5 ? 'warn' : 'stop'} title={`True T2* ${t2} ms; you said ${guess} ms`}>
            {err <= 2 ? 'Within 2 ms. ' : err <= 5 ? 'Within 5 ms, which can straddle a band boundary. ' : 'Off by more than 5 ms, which here crosses a management boundary. '}
            The shortcut is the 37% point: the signal falls to 37% of its start at TE = T2*, so find where the curve crosses 37 and read off the echo time. Two echoes also give it exactly: T2* = (TE2 - TE1) / ln(S1/S2) = ({ECHOES[5]} - {ECHOES[1]}) / ln({Math.round(pts[1].signal)}/{Math.round(pts[5].signal)}) = {fitted.toFixed(1)} ms.
          </Verdict>
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="T2*" value={`${t2} ms`} tone={`hsl(${toneHue[band.tone]} 70% 45%)`} />
        <Stat label="Myocardial iron" value={`${ironFromT2(t2).toFixed(2)} mg/g dw`} />
        <Stat label="Band" value={band.label.split(',')[0]} tone={`hsl(${toneHue[band.tone]} 70% 45%)`} />
        <Stat label="Arrhythmia RR" value={band.arrhythmiaRr.split(' ')[0]} />
      </div>
      <BandStrip
        bands={[{ to: 6, label: 'Under 6: critical', hue: 0 }, { to: 10, label: '6-10: severe', hue: 15 }, { to: 20, label: '10-20: mild to moderate', hue: 35 }, { to: 45, label: '20+: normal', hue: 150 }]}
        value={t2} min={3} max={45} unit=" ms"
      />
      <div className="mt-2">
        <Verdict tone={band.tone} title={band.label}>{band.note} Myocardial iron = 45.0 x (T2*)^-1.22 gives {ironFromT2(t2).toFixed(2)} mg/g dry weight, against a normal of about 0.34.</Verdict>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 8. chelator-pick ───────────────────────── */

const VERDICT_STYLE: Record<string, { label: string; hue: number }> = {
  first: { label: 'First choice here', hue: 150 },
  usable: { label: 'An option', hue: 205 },
  caution: { label: 'Caution', hue: 35 },
  contra: { label: 'Label contraindication', hue: 0 },
};

function ChelatorPick() {
  const [age, setAge] = useState(14);
  const [crcl, setCrcl] = useState(95);
  const [creatRatio, setCreatRatio] = useState(1);
  const [anc, setAnc] = useState(2.8);
  const [platelets, setPlatelets] = useState(220);
  const [ferritin, setFerritin] = useState(1800);
  const [t2, setT2] = useState(24);
  const [lic, setLic] = useState(9);
  const [pregnant, setPregnant] = useState(false);

  const opts = chelatorOptions({ ageYears: age, crcl, creatinineRatio: creatRatio, anc, platelets, ferritin, t2star: t2, lic, pregnant });
  const lb = licBand(lic);
  const tb = t2Band(t2);

  return (
    <Frame id="chelator-pick" title="Which chelator, and what it needs watching for" sub="Label criteria only: age floors, contraindications, boxed warnings and the monitoring calendar each one brings." src={['sp-jadenu', 'sp-ferriprox', 'sp-desferal']}>
      <Presets
        items={[
          { l: '3-year-old, liver iron 9', v: { a: 3, c: 95, r: 1, n: 3.2, p: 240, f: 1500, t: 30, l: 9, g: false } },
          { l: 'T2* 8 ms', v: { a: 14, c: 95, r: 1, n: 2.8, p: 220, f: 4000, t: 8, l: 11, g: false } },
          { l: 'Creatinine clearance 38', v: { a: 22, c: 38, r: 1.6, n: 2.5, p: 180, f: 1800, t: 26, l: 10, g: false } },
          { l: 'Neutrophils 1.1', v: { a: 19, c: 90, r: 1, n: 1.1, p: 150, f: 2200, t: 22, l: 8, g: false } },
          { l: 'Pregnant', v: { a: 28, c: 100, r: 1, n: 3, p: 200, f: 2500, t: 25, l: 7, g: true } },
        ]}
        onPick={(v) => { setAge(v.a); setCrcl(v.c); setCreatRatio(v.r); setAnc(v.n); setPlatelets(v.p); setFerritin(v.f); setT2(v.t); setLic(v.l); setPregnant(v.g); }}
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Slider label="Age" value={age} min={1} max={60} unit=" years" onChange={setAge} />
          <Slider label="Creatinine clearance" value={crcl} min={15} max={140} unit=" mL/min" onChange={setCrcl} accent={`hsl(${crcl < 40 ? 0 : crcl < 60 ? 35 : 150} 70% 50%)`} />
          <Slider label="Creatinine, multiple of the upper limit" value={creatRatio} min={0.5} max={3} step={0.1} unit=" x ULN" onChange={setCreatRatio} />
          <Slider label="Neutrophils" value={anc} min={0.2} max={8} step={0.1} unit=" x10^9/L" onChange={setAnc} accent={`hsl(${anc < 0.5 ? 0 : anc < 1.5 ? 20 : 150} 70% 50%)`} />
          <Slider label="Platelets" value={platelets} min={20} max={400} unit=" x10^9/L" onChange={setPlatelets} accent={`hsl(${platelets < 50 ? 0 : 150} 70% 50%)`} />
        </div>
        <div className="space-y-2">
          <Slider label="Liver iron" value={lic} min={0} max={35} step={0.5} unit=" mg/g dw" onChange={setLic} accent={`hsl(${HUE.iron} 70% 50%)`} />
          <Slider label="Cardiac T2*" value={t2} min={3} max={45} step={0.5} unit=" ms" onChange={setT2} accent="hsl(205 70% 50%)" />
          <Slider label="Ferritin" value={ferritin} min={200} max={6000} step={50} unit=" mcg/L" onChange={setFerritin} />
          <Toggle label="Pregnant" on={pregnant} onChange={setPregnant} />
        </div>
      </div>

      <div className="mt-3 grid gap-2">
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Liver" value={lb.label.split(',')[0]} tone={`hsl(${toneHue[lb.tone]} 70% 45%)`} />
          <Stat label="Heart" value={tb.label.split(',')[0]} tone={`hsl(${toneHue[tb.tone]} 70% 45%)`} />
        </div>
        {lic > 7 && <Verdict tone="warn" title="Chelation is due">Liver iron above about 7 mg/g dry weight is where chelation starts or the dose goes up. The target band is 3 to 7.</Verdict>}
        {ferritin < 500 && <Verdict tone="info" title="Ferritin under 500 mcg/L">The deferiprone label suggests considering a temporary interruption if ferritin falls consistently below 500 mcg/L. Over-chelation has its own toxicity, particularly to eyes and ears with deferoxamine.</Verdict>}
      </div>

      <div className="mt-3 space-y-2">
        {opts.map((o) => {
          const c = CHELATORS[o.key];
          const vs = VERDICT_STYLE[o.verdict];
          return (
            <div key={o.key} className="rounded-xl border p-3" style={{ borderColor: `hsl(${vs.hue} 60% 50% / .5)`, background: `hsl(${vs.hue} 70% 50% / .07)` }}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold">{c.label}</span>
                <span className="rounded-full px-2 py-0.5 text-xs font-semibold" style={{ background: `hsl(${vs.hue} 70% 50% / .18)`, color: `hsl(${vs.hue} 70% 35%)` }}>{vs.label}</span>
              </div>
              <p className="mt-1 text-sm">{o.reason}</p>
              {o.verdict !== 'contra' && (
                <div className="mt-2 text-xs">
                  <Row k="Route">{c.route}</Row>
                  <Row k="Dose">{c.dose}</Row>
                  <Row k="Boxed warning">{c.boxed}</Row>
                  <Row k="Monitoring">
                    <ul className="list-disc space-y-0.5 pl-4">
                      {c.watch.map((w) => <li key={w}>{w}</li>)}
                    </ul>
                  </Row>
                  <Row k="Source"><Cite ids={c.src} /></Row>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        This reads the labels, not a treatment guideline: it says what is contraindicated, what the age floors are and what has to be monitored. Combination therapy for a T2* under 10 ms is deferoxamine by infusion with deferiprone.
      </p>
    </Frame>
  );
}

/* ───────────────────────── 9. hsct-phase ───────────────────────── */

const ABO_OPTS: { v: Abo; l: string }[] = [{ v: 'O', l: 'O' }, { v: 'A', l: 'A' }, { v: 'B', l: 'B' }, { v: 'AB', l: 'AB' }];

/** A drawn blood bag with its group label. */
function Bag({ group, kind, hue, note }: { group: string; kind: string; hue: number; note?: string }) {
  return (
    <div className="min-w-0 flex-1">
      <svg viewBox="0 0 90 120" className="h-auto w-full" role="img" aria-label={`${kind} bag labelled group ${group}`}>
        <title>{`${kind} bag labelled group ${group}`}</title>
        <rect x={16} y={4} width={58} height={10} rx={3} fill="currentColor" className="text-muted-foreground" opacity={0.4} />
        <rect x={10} y={12} width={70} height={84} rx={9} fill={`hsl(${hue} 70% 50% / .22)`} stroke={`hsl(${hue} 60% 45%)`} strokeWidth={2} />
        <rect x={16} y={20} width={58} height={22} rx={3} fill="hsl(var(--background))" stroke="currentColor" strokeOpacity={0.25} />
        <text x={45} y={36} textAnchor="middle" fontSize={17} fontWeight="700" fill={`hsl(${hue} 70% 40%)`}>{group}</text>
        <path d={`M14 ${96} L76 ${96} L70 ${52} L20 ${52} Z`} fill={`hsl(${hue} 70% 48% / .55)`} />
        <rect x={40} y={96} width={10} height={18} rx={3} fill="currentColor" className="text-muted-foreground" opacity={0.45} />
      </svg>
      <div className="mt-1 text-center text-xs font-semibold">{kind}</div>
      {note && <div className="text-center text-[11px] text-muted-foreground">{note}</div>}
    </div>
  );
}

function HsctPhase() {
  const [donor, setDonor] = useState<Abo>('A');
  const [recipient, setRecipient] = useState<Abo>('O');
  const [day, setDay] = useState(12);
  const [forwardDonor, setForwardDonor] = useState(false);
  const [reverseDonor, setReverseDonor] = useState(false);
  const [dat, setDat] = useState(true);
  const [titre, setTitre] = useState(true);

  const mm = mismatchClass(donor, recipient);
  const ph = phaseFromResults(day, forwardDonor, reverseDonor, dat, titre);
  const sel = selectComponents(donor, recipient, ph.phase);
  const tone: Tone = mm === 'identical' ? 'ok' : mm === 'bidirectional' ? 'stop' : 'warn';

  return (
    <Frame id="hsct-phase" title="Which group to issue, and why" sub="Set the pair, the day and the serology. The rule is applied from first principles, not read off a table." src={['sp-nhsscot', 'sp-aob', 'sp-odonghaile']}>
      <Presets
        items={[
          { l: 'A into O, day +12', v: { d: 'A' as Abo, r: 'O' as Abo, day: 12, f: false, rv: false, dt: true, t: true } },
          { l: 'O into A, day +10', v: { d: 'O' as Abo, r: 'A' as Abo, day: 10, f: false, rv: false, dt: true, t: false } },
          { l: 'A into B (bidirectional)', v: { d: 'A' as Abo, r: 'B' as Abo, day: 30, f: false, rv: false, dt: false, t: true } },
          { l: 'AB into A, day -14', v: { d: 'AB' as Abo, r: 'A' as Abo, day: -14, f: false, rv: false, dt: false, t: true } },
          { l: 'Converted, day +120', v: { d: 'A' as Abo, r: 'O' as Abo, day: 120, f: true, rv: true, dt: false, t: false } },
        ]}
        onPick={(v) => { setDonor(v.d); setRecipient(v.r); setDay(v.day); setForwardDonor(v.f); setReverseDonor(v.rv); setDat(v.dt); setTitre(v.t); }}
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Segmented label="Recipient group" value={recipient} options={ABO_OPTS} onChange={setRecipient} />
          <Segmented label="Donor group" value={donor} options={ABO_OPTS} onChange={setDonor} />
          <Slider label="Day relative to the stem cell infusion" value={day} min={-20} max={200} onChange={setDay} unit={day >= 0 ? ' (day +)' : ' (day -)'} accent={`hsl(${HUE.tx} 70% 50%)`} />
        </div>
        <div className="space-y-2">
          <Toggle label="Forward type is the donor group" on={forwardDonor} onChange={setForwardDonor} hint="The red cells now type as the donor" />
          <Toggle label="Reverse type is the donor group" on={reverseDonor} onChange={setReverseDonor} hint="The plasma now shows the donor's isohaemagglutinins" />
          <Toggle label="Direct antiglobulin test positive" on={dat} onChange={setDat} />
          <Toggle label="Recipient isohaemagglutinin still detectable" on={titre} onChange={setTitre} />
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Mismatch" value={mm === 'identical' ? 'None' : mm[0].toUpperCase() + mm.slice(1)} tone={`hsl(${toneHue[tone]} 70% 45%)`} />
        <Stat label="Phase" value={`Phase ${ph.phase}`} tone={`hsl(${HUE.tx} 70% 45%)`} />
        <Stat label="Red cells" value={sel.rbc.join(' or ')} tone={`hsl(0 70% 45%)`} />
        <Stat label="Platelets and plasma" value={sel.plasma.join(' or ')} tone={`hsl(48 70% 40%)`} />
      </div>

      <div className="mt-3 flex gap-3 rounded-xl border bg-card p-3">
        <Bag group={sel.rbc[0]} kind="Red cells" hue={0} note={sel.rbc.length > 1 ? `or ${sel.rbc.slice(1).join(', ')}` : undefined} />
        <Bag group={sel.plasma[0]} kind="Platelets" hue={35} note={sel.plasma.length > 1 ? `or ${sel.plasma.slice(1).join(', ')}` : undefined} />
        <Bag group={sel.plasma[0]} kind="Plasma" hue={48} note={sel.plasma.length > 1 ? `or ${sel.plasma.slice(1).join(', ')}` : undefined} />
      </div>

      <div className="mt-3 space-y-2">
        <Verdict tone={tone} title={`${mm === 'identical' ? 'ABO identical or compatible both ways' : `${mm[0].toUpperCase() + mm.slice(1)} mismatch`}: ${PHASE_TEXT[ph.phase].name}`}>
          <p>{MISMATCH_TEXT[mm]}</p>
          <p className="mt-1">{ph.why}</p>
        </Verdict>
        <div className="rounded-xl bg-muted/60 p-3 text-sm">
          <Row k="Antigens present">{(ph.phase === 2 ? [...new Set([...antigensOf(donor), ...antigensOf(recipient)])] : antigensOf(ph.phase === 3 ? donor : recipient)).join(' and ') || 'none'}</Row>
          <Row k="Antibodies present">{(ph.phase === 2 ? [...new Set([...antibodiesOf(donor), ...antibodiesOf(recipient)])] : antibodiesOf(ph.phase === 3 ? donor : recipient)).join(' and ') || 'none'}</Row>
          <Row k="Red cells">{sel.rbcWhy}</Row>
          <Row k="Plasma">{sel.plasmaWhy}</Row>
          <Row k="Phase boundary">{PHASE_TEXT[ph.phase].from}</Row>
        </div>
        <div className="rounded-xl bg-muted/60 p-3 text-sm">
          <Row k="RhD">
            A D-positive donor into a D-negative recipient takes D-negative components until D-positive red cells are detected and the change is authorised, then D-positive. A D-negative donor into a D-positive recipient takes D-negative components throughout.
          </Row>
          <Row k="Attributes">Irradiated from 3 months before to at least 6 months after an allogeneic transplant, longer while immunosuppressed. CMV-seronegative plus leukoreduced for a seronegative patient before transplant.</Row>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 10. type-switch ───────────────────────── */

function TypeSwitch() {
  const [donor, setDonor] = useState<Abo>('A');
  const [recipient, setRecipient] = useState<Abo>('O');
  const [day, setDay] = useState(45);

  const t = typeSwitchSeries(donor, recipient, day);
  const mm = mismatchClass(donor, recipient);
  const days = useMemo(() => Array.from({ length: 43 }, (_, i) => -10 + i * 5), []);
  const fracs = useMemo(() => days.map((d) => ({ d, f: typeSwitchSeries(donor, recipient, d).donorFraction, t: typeSwitchSeries(donor, recipient, d).titre })), [days, donor, recipient]);
  const phase: Phase = day < 0 ? 1 : t.donorFraction >= 0.98 && t.titre < 4 && day >= 28 ? 3 : 2;

  return (
    <Frame id="type-switch" title="Scrub the type through a transplant" sub="Forward type, reverse type, antiglobulin test and titre from day -10 to day +200, with the discrepancy named." src={['sp-nhsscot', 'sp-aob']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Segmented label="Recipient group" value={recipient} options={ABO_OPTS} onChange={setRecipient} />
          <Segmented label="Donor group" value={donor} options={ABO_OPTS} onChange={setDonor} />
        </div>
        <div className="space-y-2">
          <Slider label="Day" value={day} min={-10} max={200} onChange={setDay} accent={`hsl(${HUE.tx} 70% 50%)`} hint={`${mm === 'identical' ? 'ABO identical' : `${mm} mismatch`}`} />
          <Presets items={[{ l: 'Day -10', v: -10 }, { l: 'Day +10', v: 10 }, { l: 'Day +28', v: 28 }, { l: 'Day +60', v: 60 }, { l: 'Day +150', v: 150 }]} onPick={setDay} label="Jump to" />
        </div>
      </div>

      <div className="mt-3 rounded-xl border bg-card p-2">
        <Plot
          w={360} h={200} x={[-10, 200]} y={[0, 100]}
          xTicks={[-10, 28, 60, 100, 150, 200]} yTicks={[0, 25, 50, 75, 100]}
          xLabel="Day relative to infusion" yLabel="% donor cells / titre"
          title="Donor red cell fraction and recipient isohaemagglutinin titre across the transplant"
        >
          {(sx, sy) => (
            <g>
              <line x1={sx(28)} x2={sx(28)} y1={sy(0)} y2={sy(100)} stroke="hsl(150 70% 40%)" strokeDasharray="4 3" />
              <text x={sx(28) + 3} y={sy(96)} fontSize={9} fill="hsl(150 70% 35%)">day +28, earliest switch</text>
              <path d={pathOf(fracs.map((p) => [p.d, p.f * 100] as [number, number]), sx, sy)} fill="none" stroke={`hsl(${HUE.tx} 75% 45%)`} strokeWidth={2.6} />
              <path d={pathOf(fracs.map((p) => [p.d, Math.min(100, p.t)] as [number, number]), sx, sy)} fill="none" stroke="hsl(0 70% 45%)" strokeWidth={2.2} strokeDasharray="5 3" />
              <circle cx={sx(day)} cy={sy(t.donorFraction * 100)} r={5} fill={`hsl(${HUE.tx} 80% 45%)`} stroke="hsl(var(--background))" strokeWidth={2} />
              <circle cx={sx(day)} cy={sy(Math.min(100, t.titre))} r={4} fill="hsl(0 70% 45%)" stroke="hsl(var(--background))" strokeWidth={2} />
              <text x={sx(-8)} y={sy(92)} fontSize={9} fill={`hsl(${HUE.tx} 70% 40%)`}>donor cells</text>
              <text x={sx(-8)} y={sy(80)} fontSize={9} fill="hsl(0 70% 45%)">titre (1:n)</text>
            </g>
          )}
        </Plot>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Day" value={day >= 0 ? `+${day}` : `${day}`} />
        <Stat label="Donor red cells" value={`${Math.round(t.donorFraction * 100)}%`} tone={`hsl(${HUE.tx} 70% 45%)`} />
        <Stat label="Titre" value={t.titre >= 1 ? `1:${t.titre}` : 'None'} tone={t.titre >= 4 ? 'hsl(0 70% 45%)' : 'hsl(150 70% 40%)'} />
        <Stat label="Phase" value={`Phase ${phase}`} />
      </div>

      <div className="mt-3 rounded-xl bg-muted/60 p-3 text-sm">
        <Row k="Forward type">{t.forward}</Row>
        <Row k="Reverse type">{t.reverse}</Row>
        <Row k="Antiglobulin test">{t.dat}</Row>
        <Row k="Issue now">{selectComponents(donor, recipient, phase).rbc[0]} red cells, {selectComponents(donor, recipient, phase).plasma[0]} platelets and plasma</Row>
      </div>
      <div className="mt-2">
        <Verdict tone={t.note.includes('passenger') ? 'stop' : t.note.includes('aplasia') ? 'stop' : t.note.includes('mixed field') ? 'info' : t.note.includes('forward type alone') ? 'warn' : 'ok'} title="What the discrepancy means">
          {t.note}
        </Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        The curves are a deterministic teaching model of a typical course: donor red cells appear from about day +14 and reach the mid point near day +55, while the recipient’s antibody decays as the plasma cells that make it are lost. Real patients vary, and it is the serology, not the day, that authorises a group change.
      </p>
    </Frame>
  );
}

/* ───────────────────────── 11. pls-watch ───────────────────────── */

function PlsWatch() {
  const [donor, setDonor] = useState<Abo>('O');
  const [recipient, setRecipient] = useState<Abo>('A');
  const [day, setDay] = useState(10);
  const [graft, setGraft] = useState<'hsct' | 'organ'>('hsct');

  const r = plsRisk(donor, recipient, day, graft);
  const win = [5, 24];

  return (
    <Frame id="pls-watch" title="Passenger lymphocyte watch" sub="Which pairs carry the risk, when the window opens, what to order in it and which unit to give." src={['sp-aob']}>
      <Presets
        items={[
          { l: 'O into A, day +10', v: { d: 'O' as Abo, r: 'A' as Abo, day: 10, g: 'hsct' as const } },
          { l: 'A into O (major)', v: { d: 'A' as Abo, r: 'O' as Abo, day: 10, g: 'hsct' as const } },
          { l: 'O into B liver graft', v: { d: 'O' as Abo, r: 'B' as Abo, day: 9, g: 'organ' as const } },
          { l: 'A into B, day +30', v: { d: 'A' as Abo, r: 'B' as Abo, day: 30, g: 'hsct' as const } },
        ]}
        onPick={(v) => { setDonor(v.d); setRecipient(v.r); setDay(v.day); setGraft(v.g); }}
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Segmented label="Recipient group" value={recipient} options={ABO_OPTS} onChange={setRecipient} />
          <Segmented label="Donor group" value={donor} options={ABO_OPTS} onChange={setDonor} />
        </div>
        <div className="space-y-2">
          <Segmented label="Graft" value={graft} options={[{ v: 'hsct', l: 'Stem cells' }, { v: 'organ', l: 'Solid organ' }]} onChange={setGraft} />
          <Slider label="Day after the graft" value={day} min={0} max={40} onChange={setDay} accent={`hsl(${toneHue[r.tone]} 70% 50%)`} />
        </div>
      </div>

      <div className="mt-3 rounded-xl border bg-card p-2">
        <svg viewBox="0 0 360 80" className="h-auto w-full" role="img" aria-label="Timeline of the passenger lymphocyte window">
          <title>{`Timeline from day 0 to day 40 with the haemolysis window marked and the current day at ${day}`}</title>
          <rect x={20} y={34} width={320} height={10} rx={5} fill="currentColor" className="text-muted-foreground" opacity={0.18} />
          {r.atRisk && (
            <rect x={20 + (win[0] / 40) * 320} y={30} width={((win[1] - win[0]) / 40) * 320} height={18} rx={5} fill="hsl(0 70% 50% / .25)" stroke="hsl(0 70% 45%)" />
          )}
          {r.atRisk && (
            <rect x={20 + (7 / 40) * 320} y={26} width={(7 / 40) * 320} height={26} rx={5} fill="hsl(0 75% 50% / .35)" />
          )}
          {[0, 7, 14, 21, 28, 35].map((d) => (
            <g key={d}>
              <line x1={20 + (d / 40) * 320} x2={20 + (d / 40) * 320} y1={48} y2={54} stroke="currentColor" strokeOpacity={0.4} />
              <text x={20 + (d / 40) * 320} y={66} fontSize={9} textAnchor="middle" className="text-muted-foreground" fill="currentColor">{d}</text>
            </g>
          ))}
          {r.atRisk && <text x={20 + (10.5 / 40) * 320} y={20} fontSize={9} textAnchor="middle" fill="hsl(0 70% 45%)">peak +7 to +14</text>}
          <circle cx={20 + (clamp(day, 0, 40) / 40) * 320} cy={39} r={7} fill={`hsl(${toneHue[r.tone]} 75% 45%)`} stroke="hsl(var(--background))" strokeWidth={2} />
        </svg>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Mismatch" value={r.mismatch === 'identical' ? 'None' : r.mismatch[0].toUpperCase() + r.mismatch.slice(1)} />
        <Stat label="At risk?" value={r.atRisk ? 'Yes' : 'No'} tone={`hsl(${r.atRisk ? 0 : 150} 70% 45%)`} />
        <Stat label="Peak window" value={r.peak} />
        <Stat label="In the window?" value={r.atRisk && r.inWindow ? 'Yes' : 'No'} tone={`hsl(${r.atRisk && r.inWindow ? 0 : 150} 70% 45%)`} />
      </div>

      <div className="mt-3 space-y-2">
        <Verdict tone={r.tone} title={r.atRisk ? (r.inWindow ? 'In the haemolysis window' : 'At risk, outside the usual window') : 'This pair does not carry the risk'}>
          {r.atRisk
            ? `The donor\u2019s plasma and lymphocytes carry ${antibodiesOf(donor).join(' and ')}, and the recipient\u2019s red cells carry ${antigensOf(recipient).join(' and ') || 'no A or B antigen'}. ${r.note}`
            : `The donor\u2019s plasma carries ${antibodiesOf(donor).join(' and ') || 'no isohaemagglutinin'}, which has nothing to attack on the recipient\u2019s ${recipient} cells. ${recipient !== donor && mismatchClass(donor, recipient) === 'major' ? 'This is a major mismatch, so the late problem to watch for is pure red cell aplasia instead: myeloid and platelet recovery with a reticulocyte count near zero.' : ''}`}
        </Verdict>
        <div className="rounded-xl bg-muted/60 p-3 text-sm">
          <Row k="Order">
            <ul className="list-disc space-y-0.5 pl-4">{r.tests.map((x) => <li key={x}>{x}</li>)}</ul>
          </Row>
          <Row k="Give">{r.give}</Row>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 12. granulocyte-check ───────────────────────── */

function GranulocyteCheck() {
  const [anc, setAnc] = useState(0.1);
  const [weight, setWeight] = useState(70);
  const [onAb, setOnAb] = useState(true);
  const [recovery, setRecovery] = useState<'expected' | 'unlikely'>('expected');
  const [cmvNeg, setCmvNeg] = useState(true);

  const g = granulocyteCheck({ anc, onAntimicrobials: onAb, marrowRecovery: recovery, cmvNegative: cmvNeg, weightKg: weight });

  return (
    <Frame id="granulocyte-check" title="Granulocyte transfusion: criteria, dose and evidence" sub="Three criteria, a dose in cells per kg, four non-negotiable attributes, and a trial that was neutral and underpowered." src={['sp-ring', 'sp-aob']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Slider label="Neutrophils" value={anc} min={0} max={2} step={0.05} unit=" x10^9/L" onChange={setAnc} accent={`hsl(${anc < 0.5 ? 150 : 0} 70% 50%)`} />
          <Slider label="Weight" value={weight} min={10} max={120} unit=" kg" onChange={setWeight} />
        </div>
        <div className="space-y-2">
          <Toggle label="Infection progressing on appropriate antimicrobials" on={onAb} onChange={setOnAb} />
          <Segmented label="Marrow recovery" value={recovery} options={[{ v: 'expected', l: 'Expected' }, { v: 'unlikely', l: 'Unlikely' }]} onChange={setRecovery} />
          <Toggle label="Recipient CMV seronegative" on={cmvNeg} onChange={setCmvNeg} />
        </div>
      </div>

      <ul className="mt-3 space-y-1.5">
        {g.criteria.map((c) => (
          <li key={c.text} className={cn('flex items-start gap-2 rounded-xl border p-2 text-sm', c.met ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-rose-500/40 bg-rose-500/10')}>
            <span className="mt-0.5 font-bold" aria-hidden>{c.met ? '\u2713' : '\u2715'}</span>
            <span className="min-w-0"><b>{c.text}</b> <span className="text-muted-foreground">— {c.detail}</span></span>
          </li>
        ))}
      </ul>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat label="Criteria met" value={`${g.criteria.filter((c) => c.met).length} of 3`} tone={`hsl(${toneHue[g.tone]} 70% 45%)`} />
        <Stat label="Target dose" value={`${Math.round(g.perKgTarget * 10) / 10} x10^9`} />
        <Stat label="Per kg" value="0.6 x10^9/kg" />
      </div>

      <div className="mt-3 space-y-2">
        <Verdict tone={g.tone} title={g.met ? 'All three criteria are met' : `${g.criteria.filter((c) => c.met).length} of 3 criteria met`}>
          {g.met
            ? 'The usual criteria are satisfied. The evidence is still weak, so the conversation is about whether a dose large enough to matter can actually be collected and delivered daily.'
            : recovery === 'unlikely'
              ? 'Marrow recovery is not expected, so the transfusions bridge to nothing. That is the criterion most often quietly ignored, and the one that makes the intervention futile.'
              : 'Not all criteria are met. Granulocytes are not the next step while an unmet criterion can be addressed.'}
        </Verdict>
        <div className="rounded-xl bg-muted/60 p-3 text-sm">
          <Row k="Dose">{g.dose}</Row>
          <Row k="Per kg">{g.perKg}</Row>
          <Row k="CMV">{g.cmvNote}</Row>
          <Row k="Attributes">
            <ul className="list-disc space-y-0.5 pl-4">{g.attributes.map((a) => <li key={a}>{a}</li>)}</ul>
          </Row>
          <Row k="Evidence">{g.evidence}</Row>
        </div>
      </div>
    </Frame>
  );
}

export const TOOLS_SPEC: Record<string, () => ReactElement> = {
  'scd-engine': () => <ScdEngine />,
  'tcd-reader': () => <TcdReader />,
  'hbs-calc': () => <HbsCalc />,
  'visco-curve': () => <ViscoCurve />,
  'tdt-plan': () => <TdtPlan />,
  'iron-sim': () => <IronSim />,
  'mri-iron': () => <MriIron />,
  'chelator-pick': () => <ChelatorPick />,
  'hsct-phase': () => <HsctPhase />,
  'type-switch': () => <TypeSwitch />,
  'pls-watch': () => <PlsWatch />,
  'granulocyte-check': () => <GranulocyteCheck />,
};
