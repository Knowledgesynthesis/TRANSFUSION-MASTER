/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Cite } from '@/components/ui/Cite';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import { Sorter } from './Kit';
import {
  INR_FACTOR_POINTS, PLT_RULES, PROC_RULES, RISE_FAILURES,
  bloodVolumeNadler, bloodVolumeSimple, bsaMosteller, cPra, cPraAdvice, caO2, cci, criticalHb, do2, do2Compare, do2Crit,
  expectedIncrement, factorFromInr, hbRisePerUnit, o2er, pccDose, plasmaEffect, plateletCurve, pladoRun, pltDecide, ppr,
  procedureCheck, ptrVerdict, rankUnits, rbcDecide, svO2,
  type DonorUnit, type PltSit, type Proc, type RbcPop,
} from '@/lib/clinical/use';

/* ───────────────────────── shared pieces ───────────────────────── */

const HUE = { rbc: 155, plt: 170, plasma: 140 } as const;

function Presets<T>({ items, onPick, label = 'Try' }: { items: { l: string; v: T }[]; onPick: (v: T) => void; label?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">{label}:</span>
      {items.map((p) => (
        <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>
      ))}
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

/** A labelled bar, used for volumes and deliveries. */
function Bar({ label, value, max, unit, hue, note }: { label: string; value: number; max: number; unit: string; hue: number; note?: string }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1e-6, max)) * 100));
  return (
    <div>
      <div className="flex items-baseline justify-between text-xs"><span>{label}</span><span className="tabular-nums font-semibold">{Math.round(value).toLocaleString()} {unit}</span></div>
      <div className="mt-0.5 h-3 w-full overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: `hsl(${hue} 70% 45%)` }} />
      </div>
      {note && <div className="text-[11px] text-muted-foreground">{note}</div>}
    </div>
  );
}

const POPS: { v: RbcPop; l: string }[] = [
  { v: 'medical', l: 'Medical' }, { v: 'cardiacSurg', l: 'Cardiac surgery' }, { v: 'orthoSurg', l: 'Orthopaedic' },
  { v: 'cvd', l: 'Cardiovascular disease' }, { v: 'hemonc', l: 'Haem-onc' }, { v: 'ami', l: 'Acute MI' },
  { v: 'brain', l: 'Brain injury' }, { v: 'gib', l: 'GI bleeding' }, { v: 'septic', l: 'Septic shock' },
  { v: 'palliative', l: 'Palliative' }, { v: 'childCrit', l: 'Critically ill child' }, { v: 'childCHD', l: 'Child with CHD' },
];

/* ───────────────────────── 1. threshold-engine ───────────────────────── */

/** A drawn haemoglobin gauge with every guideline threshold marked on the same arc. */
function Gauge({ hb, threshold }: { hb: number; threshold: number }) {
  const lo = 4;
  const hi = 14;
  const ang = (v: number) => Math.PI * (1 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo));
  const pt = (v: number, r: number) => [100 + r * Math.cos(ang(v)), 96 - r * Math.sin(ang(v))] as const;
  const arc = (from: number, to: number, r: number) => {
    const [x1, y1] = pt(from, r);
    const [x2, y2] = pt(to, r);
    return `M${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 0 1 ${x2.toFixed(1)},${y2.toFixed(1)}`;
  };
  const marks = [7, 7.5, 8, 9, 10];
  const [nx, ny] = pt(hb, 62);
  return (
    <svg viewBox="0 0 200 118" className="h-auto w-full" role="img" aria-label={`Haemoglobin ${hb} g/dL against a threshold of ${threshold} g/dL`}>
      <title>{`Haemoglobin gauge: ${hb} g/dL, threshold ${threshold} g/dL`}</title>
      <path d={arc(lo, hi, 74)} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth={16} />
      <path d={arc(lo, threshold, 74)} fill="none" stroke={`hsl(0 70% 50% / .35)`} strokeWidth={16} />
      <path d={arc(threshold, hi, 74)} fill="none" stroke={`hsl(${HUE.rbc} 60% 45% / .3)`} strokeWidth={16} />
      {marks.map((m) => {
        const [x1, y1] = pt(m, 66);
        const [x2, y2] = pt(m, 82);
        const [tx, ty] = pt(m, 90);
        const on = Math.abs(m - threshold) < 0.01;
        return (
          <g key={m}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeOpacity={on ? 0.9 : 0.35} strokeWidth={on ? 2 : 1} />
            <text x={tx} y={ty + 3} fontSize={8} textAnchor="middle" fill="currentColor" className={on ? 'font-bold' : 'text-muted-foreground'}>{m}</text>
          </g>
        );
      })}
      <line x1={100} y1={96} x2={nx} y2={ny} stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" />
      <circle cx={100} cy={96} r={5} fill="currentColor" />
      <text x={100} y={62} fontSize={20} fontWeight={700} textAnchor="middle" fill="currentColor">{hb.toFixed(1)}</text>
      <text x={100} y={74} fontSize={8} textAnchor="middle" fill="currentColor" className="text-muted-foreground">g/dL haemoglobin</text>
    </svg>
  );
}

function ThresholdEngine() {
  const [pop, setPop] = useState<RbcPop>('medical');
  const [hb, setHb] = useState(7.4);
  const [weight, setWeight] = useState(70);
  const [symptoms, setSymptoms] = useState(false);
  const [bleeding, setBleeding] = useState(false);
  const v = rbcDecide(pop, hb, symptoms, bleeding, weight);
  const rule = v.rule;
  const changes: string[] = [];
  if (!bleeding) changes.push('Active bleeding would replace the threshold with a rate-of-loss decision.');
  if (!symptoms && hb >= rule.threshold) changes.push(`Chest pain, breathlessness at rest, syncope or a rising lactate would justify a unit up to about ${(rule.threshold + 1.5).toFixed(1)} g/dL.`);
  if (pop !== 'ami') changes.push('An acute myocardial infarction moves the target to 10 g/dL on MINT.');
  if (pop !== 'gib') changes.push('Upper gastrointestinal bleeding moves it down: liberal transfusion worsened survival.');
  changes.push(`A ${Math.round(weight)} kg patient gains about ${hbRisePerUnit(bloodVolumeSimple(weight, 'adultM')).toFixed(1)} g/dL per unit, so the recheck matters more than the order.`);

  return (
    <Frame id="threshold-engine" title="Threshold engine" sub="Build the patient, read the threshold, the guideline behind it and what would change the answer." src={['us-aabb23', 'us-mint', 'us-cochrane21']}>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="min-w-0 space-y-3">
          <Segmented label="Population" value={pop} options={POPS} onChange={setPop} />
          <Slider label="Haemoglobin" value={hb} min={3} max={13} step={0.1} unit=" g/dL" onChange={setHb} hint={`${Math.round(hb * 10)} g/L`} accent={`hsl(${HUE.rbc} 70% 45%)`} />
          <Slider label="Weight" value={weight} min={3} max={150} step={1} unit=" kg" onChange={setWeight} />
          <Toggle label="Anaemic symptoms" on={symptoms} onChange={setSymptoms} hint="Chest pain, breathlessness at rest, syncope, rising lactate" />
          <Toggle label="Active bleeding" on={bleeding} onChange={setBleeding} hint="Turns the threshold off" />
          <Presets
            items={[
              { l: 'Stable pneumonia 6.8', v: { pop: 'medical' as RbcPop, hb: 6.8, sym: false, bl: false, w: 70 } },
              { l: 'NSTEMI 8.4', v: { pop: 'ami' as RbcPop, hb: 8.4, sym: false, bl: false, w: 80 } },
              { l: 'Variceal bleed 7.6', v: { pop: 'gib' as RbcPop, hb: 7.6, sym: false, bl: true, w: 72 } },
              { l: 'Child in ICU 7.4', v: { pop: 'childCrit' as RbcPop, hb: 7.4, sym: false, bl: false, w: 24 } },
            ]}
            onPick={(p) => { setPop(p.pop); setHb(p.hb); setSymptoms(p.sym); setBleeding(p.bl); setWeight(p.w); }}
          />
        </div>
        <div className="min-w-0 space-y-3">
          <Gauge hb={hb} threshold={rule.threshold} />
          <Verdict tone={v.tone} title={v.transfuse ? `Transfuse ${v.units} unit${v.units > 1 ? 's' : ''}` : 'No transfusion'}>
            {v.reason} <span className="block mt-1 font-medium">{v.nextStep}</span>
          </Verdict>
          <div className="rounded-xl bg-muted/60 p-3 text-sm">
            <Row k="Guideline">{rule.guide}</Row>
            <Row k="Strength">{rule.strength}{rule.strength !== 'No guideline recommendation' ? `, ${rule.certainty.toLowerCase()}-certainty evidence` : ''}</Row>
            {rule.band && <Row k="Band">{rule.band}</Row>}
            <Row k="Trial behind it">{rule.trial}</Row>
            <Row k="Still unknown">{rule.unknown}</Row>
          </div>
          <div>
            <div className="text-sm font-semibold">What would change the answer</div>
            <ul className="mt-1 space-y-1 text-sm text-muted-foreground">
              {changes.slice(0, 4).map((c) => <li key={c} className="flex gap-2"><span aria-hidden>·</span><span>{c}</span></li>)}
            </ul>
          </div>
          <Cite ids={rule.src} />
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 2. do2-lab ───────────────────────── */

function Do2Lab() {
  const [hb, setHb] = useState(9);
  const [co, setCo] = useState(5);
  const [sao2, setSao2] = useState(97);
  const [pao2, setPao2] = useState(90);
  const [vo2, setVo2] = useState(250);
  const [weight, setWeight] = useState(70);
  const s = sao2 / 100;
  const content = caO2(hb, s, pao2);
  const delivery = do2(hb, s, pao2, co);
  const extraction = o2er(vo2, delivery);
  const venous = svO2(hb, s, pao2, co, vo2);
  const crit = do2Crit(weight);
  const critHb = criticalHb(s, pao2, co, weight);
  const cmp = do2Compare(hb, s, pao2, co, hbRisePerUnit(bloodVolumeSimple(weight, 'adultM')));
  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    for (let h = 3; h <= 15.001; h += 0.25) pts.push([h, do2(h, s, pao2, co)]);
    return pts;
  }, [s, pao2, co]);

  const tone = extraction > 0.7 ? 'stop' : extraction > 0.5 ? 'warn' : 'ok';
  return (
    <Frame id="do2-lab" title="Oxygen cascade laboratory" sub="Delivery, extraction and the critical point: compare a unit of red cells with a 20% rise in cardiac output." src={['us-do2', 'us-o2er']}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Haemoglobin" value={hb} min={3} max={15} step={0.1} unit=" g/dL" onChange={setHb} accent={`hsl(${HUE.rbc} 70% 45%)`} />
          <Slider label="Cardiac output" value={co} min={2} max={12} step={0.1} unit=" L/min" onChange={setCo} />
          <Slider label="SaO2" value={sao2} min={60} max={100} step={1} unit="%" onChange={setSao2} />
          <Slider label="PaO2" value={pao2} min={30} max={500} step={5} unit=" mmHg" onChange={setPao2} hint="Dissolved oxygen: 0.0031 mL/dL per mmHg" />
          <Slider label="Oxygen consumption" value={vo2} min={100} max={800} step={10} unit=" mL/min" onChange={setVo2} />
          <Slider label="Weight" value={weight} min={3} max={150} step={1} unit=" kg" onChange={setWeight} hint="Sets the critical delivery at 10 mL/kg/min" />
          <Presets
            items={[
              { l: 'Normal', v: { hb: 14, co: 5, s: 98, p: 95, v: 250 } },
              { l: 'Anaemia 7', v: { hb: 7, co: 6.5, s: 97, p: 90, v: 250 } },
              { l: 'Septic', v: { hb: 8, co: 8, s: 94, p: 70, v: 400 } },
              { l: 'Low output', v: { hb: 9, co: 2.8, s: 96, p: 85, v: 250 } },
            ]}
            onPick={(p) => { setHb(p.hb); setCo(p.co); setSao2(p.s); setPao2(p.p); setVo2(p.v); }}
          />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="CaO2" value={`${content.toFixed(1)} mL/dL`} />
            <Stat label="DO2" value={`${Math.round(delivery)} mL/min`} />
            <Stat label="Extraction ratio" value={`${Math.round(extraction * 100)}%`} tone={extraction > 0.7 ? 'hsl(0 70% 45%)' : undefined} />
            <Stat label="SvO2 (estimated)" value={`${Math.round(venous * 100)}%`} />
          </div>
          <div className="space-y-2 rounded-xl bg-muted/60 p-3">
            <Bar label="Oxygen delivered" value={delivery} max={Math.max(delivery, 1400)} unit="mL/min" hue={HUE.rbc} />
            <Bar label="Oxygen consumed" value={vo2} max={Math.max(delivery, 1400)} unit="mL/min" hue={20} note={`Reserve: delivery is ${(delivery / Math.max(1, vo2)).toFixed(1)}x consumption (about 4x at rest)`} />
            <Bar label="Critical delivery at 10 mL/kg/min" value={crit} max={Math.max(delivery, 1400)} unit="mL/min" hue={0} note={`Below this, consumption follows delivery and lactate rises`} />
          </div>
          <Verdict tone={tone} title={`Extraction ${Math.round(extraction * 100)}% of a ceiling near 70%`}>
            {extraction > 0.7
              ? 'Extraction is already past the ceiling: delivery is now the limiting factor, and this is the physiology a transfusion is for.'
              : `Compensated. Critical haemoglobin at this output and saturation is ${critHb.toFixed(1)} g/dL; raising cardiac output moves that number more than any transfusion does.`}
          </Verdict>
        </div>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <Plot w={360} h={220} x={[3, 15]} y={[0, Math.max(1600, delivery * 1.2)]} xLabel="Haemoglobin (g/dL)" yLabel="DO2 (mL/min)" xTicks={[3, 5, 7, 9, 11, 13, 15]} yTicks={[0, 400, 800, 1200, 1600]} title="Oxygen delivery against haemoglobin">
            {(sx, sy) => (
              <g>
                <line x1={sx(3)} x2={sx(15)} y1={sy(crit)} y2={sy(crit)} stroke="hsl(0 70% 50%)" strokeDasharray="4 3" />
                <text x={sx(3) + 4} y={sy(crit) - 4} fontSize={9} fill="hsl(0 70% 45%)">critical DO2</text>
                <path d={pathOf(curve, sx, sy)} fill="none" stroke={`hsl(${HUE.rbc} 70% 45%)`} strokeWidth={2} />
                <circle cx={sx(hb)} cy={sy(delivery)} r={4.5} fill={`hsl(${HUE.rbc} 70% 40%)`} />
                <circle cx={sx(critHb)} cy={sy(crit)} r={3.5} fill="hsl(0 70% 50%)" />
              </g>
            )}
          </Plot>
        </div>
        <div className="min-w-0 space-y-2 rounded-xl border p-3 text-sm">
          <div className="font-semibold">Three ways to raise delivery</div>
          <Bar label={`One unit of red cells (+${hbRisePerUnit(bloodVolumeSimple(weight, 'adultM')).toFixed(1)} g/dL)`} value={cmp.withUnit - cmp.base} max={Math.max(1, cmp.withCo - cmp.base, cmp.withUnit - cmp.base, cmp.withO2 - cmp.base)} unit="mL/min gained" hue={HUE.rbc} />
          <Bar label="Cardiac output up 20%" value={cmp.withCo - cmp.base} max={Math.max(1, cmp.withCo - cmp.base, cmp.withUnit - cmp.base, cmp.withO2 - cmp.base)} unit="mL/min gained" hue={210} />
          <Bar label="SaO2 up 5 points and PaO2 up 40" value={Math.max(0, cmp.withO2 - cmp.base)} max={Math.max(1, cmp.withCo - cmp.base, cmp.withUnit - cmp.base, cmp.withO2 - cmp.base)} unit="mL/min gained" hue={45} />
          <p className="text-muted-foreground">Haemoglobin, saturation and output multiply. In a patient who can raise output, the heart usually buys more than the bag does; in a patient who cannot, the bag is what is left.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 3. trial-forest ───────────────────────── */

interface TrialRow { id: string; name: string; pop: RbcPop; n: number; arms: string; outcome: string; measure: 'RR' | 'HR' | 'OR'; point: number; lo: number; hi: number; src: string[] }
interface RateRow { id: string; name: string; pop: RbcPop; n: number; arms: string; outcome: string; restrictive: number; liberal: number; note: string; src: string[] }

const TRIALS: TrialRow[] = [
  { id: 'mint', name: 'MINT 2023', pop: 'ami', n: 3504, arms: '8 vs 10 g/dL', outcome: 'Death or recurrent MI at 30 days', measure: 'RR', point: 1.15, lo: 0.99, hi: 1.34, src: ['us-mint'] },
  { id: 'triss', name: 'TRISS 2014', pop: 'septic', n: 998, arms: '7 vs 9 g/dL', outcome: '90-day mortality', measure: 'RR', point: 0.94, lo: 0.78, hi: 1.09, src: ['us-triss'] },
  { id: 'trics', name: 'TRICS III 2017', pop: 'cardiacSurg', n: 5092, arms: '7.5 vs 9.5/8.5 g/dL', outcome: 'Death, MI, stroke or dialysis', measure: 'OR', point: 0.9, lo: 0.76, hi: 1.07, src: ['us-trics'] },
  { id: 'vill', name: 'Villanueva 2013', pop: 'gib', n: 889, arms: '7 vs 9 g/dL', outcome: 'Death at 6 weeks', measure: 'HR', point: 0.55, lo: 0.33, hi: 0.92, src: ['us-villanueva'] },
  { id: 'vill-cirr', name: 'Villanueva, Child-Pugh A/B', pop: 'gib', n: 277, arms: '7 vs 9 g/dL', outcome: 'Death at 6 weeks in cirrhosis', measure: 'HR', point: 0.3, lo: 0.11, hi: 0.85, src: ['us-villanueva'] },
  { id: 'train-tbi', name: 'TRAIN TBI subgroup 2026', pop: 'brain', n: 475, arms: '9 vs 7 g/dL', outcome: 'Unfavourable neurological outcome', measure: 'RR', point: 0.86, lo: 0.75, hi: 1.0, src: ['us-train-tbi'] },
  { id: 'cochrane', name: 'Cochrane 2021, 31 trials', pop: 'medical', n: 16729, arms: 'restrictive vs liberal', outcome: '30-day mortality', measure: 'RR', point: 0.99, lo: 0.86, hi: 1.15, src: ['us-cochrane21'] },
];

const RATES: RateRow[] = [
  { id: 'tricc', name: 'TRICC 1999', pop: 'medical', n: 838, arms: '7 vs 10 g/dL', outcome: '30-day mortality', restrictive: 18.7, liberal: 23.3, note: 'P=0.11; restrictive better under 55 years (5.7% vs 13.0%) and at APACHE II 20 or less (8.7% vs 16.1%)', src: ['us-tricc'] },
  { id: 'focus', name: 'FOCUS 2011', pop: 'orthoSurg', n: 2016, arms: 'symptoms or 8 vs 10 g/dL', outcome: '60-day mortality', restrictive: 6.6, liberal: 7.6, note: '28% of both groups could not walk 10 feet unaided', src: ['us-focus'] },
  { id: 'hemotion', name: 'HEMOTION 2024', pop: 'brain', n: 742, arms: '7 vs 10 g/dL', outcome: 'Unfavourable GOS-E at 6 months', restrictive: 73.5, liberal: 68.4, note: 'Adjusted absolute difference 5.4 points (-2.9 to 13.7): not significant', src: ['us-hemotion'] },
  { id: 'train', name: 'TRAIN 2024', pop: 'brain', n: 820, arms: '7 vs 9 g/dL', outcome: 'Unfavourable outcome at 180 days', restrictive: 72.6, liberal: 62.6, note: 'Liberal arm better by 10 percentage points', src: ['us-train'] },
  { id: 'plado-rbc', name: 'MINT 6-month', pop: 'ami', n: 3504, arms: '8 vs 10 g/dL', outcome: 'Cardiac death at 6 months', restrictive: 9.0, liberal: 6.1, note: 'HR 1.52 (1.19-1.94), most of it within 30 days', src: ['us-mint'] },
];

function TrialForest() {
  const [filter, setFilter] = useState<'all' | RbcPop>('all');
  const [picked, setPicked] = useState<string | null>('mint');
  const rows = TRIALS.filter((t) => filter === 'all' || t.pop === filter);
  const rates = RATES.filter((t) => filter === 'all' || t.pop === filter);
  const detail = TRIALS.find((t) => t.id === picked) ?? null;
  const h = Math.max(120, rows.length * 30 + 46);
  const sx = (v: number) => 108 + ((Math.log(Math.max(0.1, Math.min(4, v))) - Math.log(0.1)) / (Math.log(4) - Math.log(0.1))) * 232;

  return (
    <Frame id="trial-forest" title="The threshold trials, side by side" sub="Point estimate and confidence interval where the report gives one; event rates where it does not." src={['us-cochrane21', 'us-mint', 'us-villanueva']}>
      <Segmented
        label="Population"
        value={filter}
        options={[{ v: 'all' as const, l: 'All' }, { v: 'medical' as const, l: 'Medical' }, { v: 'cardiacSurg' as const, l: 'Cardiac' }, { v: 'orthoSurg' as const, l: 'Ortho' }, { v: 'ami' as const, l: 'Acute MI' }, { v: 'brain' as const, l: 'Brain' }, { v: 'gib' as const, l: 'GI bleed' }, { v: 'septic' as const, l: 'Sepsis' }]}
        onChange={(v) => setFilter(v)}
      />
      {rows.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <svg viewBox={`0 0 360 ${h}`} className="h-auto w-full min-w-[320px]" role="img" aria-label="Forest plot of transfusion threshold trials">
            <title>{`Forest plot: ${rows.length} trial estimates, restrictive versus liberal`}</title>
            <g className="text-muted-foreground" fontSize={9}>
              {[0.25, 0.5, 1, 2, 4].map((t) => (
                <g key={t}>
                  <line x1={sx(t)} x2={sx(t)} y1={16} y2={h - 26} stroke="currentColor" strokeOpacity={t === 1 ? 0.6 : 0.15} strokeDasharray={t === 1 ? '' : '3 3'} />
                  <text x={sx(t)} y={h - 14} textAnchor="middle" fill="currentColor">{t}</text>
                </g>
              ))}
              <text x={sx(0.35)} y={h - 2} textAnchor="middle" fill="currentColor">restrictive better</text>
              <text x={sx(2.6)} y={h - 2} textAnchor="middle" fill="currentColor">liberal better</text>
            </g>
            {rows.map((t, i) => {
              const y = 30 + i * 30;
              const size = 3 + Math.min(7, Math.sqrt(t.n) / 18);
              const on = picked === t.id;
              return (
                <g key={t.id} onClick={() => setPicked(t.id)} className="cursor-pointer">
                  <rect x={0} y={y - 13} width={360} height={26} fill={on ? `hsl(${HUE.rbc} 60% 50% / .10)` : 'transparent'} />
                  <text x={2} y={y + 3} fontSize={9} fill="currentColor" className={on ? 'font-semibold' : ''}>{t.name}</text>
                  <line x1={sx(t.lo)} x2={sx(t.hi)} y1={y} y2={y} stroke="currentColor" strokeOpacity={0.75} strokeWidth={1.4} />
                  <line x1={sx(t.lo)} x2={sx(t.lo)} y1={y - 4} y2={y + 4} stroke="currentColor" strokeOpacity={0.75} />
                  <line x1={sx(t.hi)} x2={sx(t.hi)} y1={y - 4} y2={y + 4} stroke="currentColor" strokeOpacity={0.75} />
                  <rect x={sx(t.point) - size / 2} y={y - size / 2} width={size} height={size} fill={`hsl(${t.hi < 1 ? HUE.rbc : t.lo > 1 ? 0 : 215} 70% 45%)`} />
                </g>
              );
            })}
          </svg>
        </div>
      )}
      {detail && (
        <div className="fade-in mt-2 rounded-xl bg-muted/60 p-3 text-sm">
          <Row k="Trial">{detail.name} ({detail.n.toLocaleString()} patients)</Row>
          <Row k="Arms">{detail.arms}</Row>
          <Row k="Outcome">{detail.outcome}</Row>
          <Row k="Effect">{detail.measure} {detail.point.toFixed(2)} (95% CI {detail.lo.toFixed(2)} to {detail.hi.toFixed(2)})</Row>
          <Cite ids={detail.src} className="mt-1" />
        </div>
      )}
      {rates.length > 0 && (
        <div className="mt-4">
          <div className="text-sm font-semibold">Reported as event rates</div>
          <div className="mt-1 space-y-2">
            {rates.map((t) => {
              const max = Math.max(t.restrictive, t.liberal, 10);
              return (
                <div key={t.id} className="rounded-xl border p-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm"><span className="font-medium">{t.name}</span><span className="text-xs text-muted-foreground">{t.arms}, n={t.n.toLocaleString()}</span></div>
                  <div className="mt-1 space-y-1">
                    <Bar label={`Restrictive: ${t.outcome}`} value={t.restrictive} max={max} unit="%" hue={HUE.rbc} />
                    <Bar label="Liberal" value={t.liberal} max={max} unit="%" hue={215} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{t.note}</p>
                  <Cite ids={t.src} className="mt-1" />
                </div>
              );
            })}
          </div>
        </div>
      )}
      {rows.length === 0 && rates.length === 0 && <Verdict tone="info" title="No trial in this population">That is the finding: the threshold here comes from physiology and from trials in other groups.</Verdict>}
    </Frame>
  );
}

/* ───────────────────────── 4. unit-response ───────────────────────── */

function UnitResponse() {
  const [sex, setSex] = useState<'m' | 'f'>('f');
  const [height, setHeight] = useState(163);
  const [weight, setWeight] = useState(58);
  const [gHb, setGHb] = useState(60);
  const [units, setUnits] = useState(2);
  const [startHb, setStartHb] = useState(6.6);
  const bvN = bloodVolumeNadler(sex, height, weight);
  const bvK = bloodVolumeSimple(weight, sex === 'm' ? 'adultM' : 'adultF');
  const rise = hbRisePerUnit(bvN, gHb);
  const steps = useMemo(() => Array.from({ length: units + 1 }, (_, k) => [k, startHb + k * rise] as [number, number]), [units, startHb, rise]);
  const big = hbRisePerUnit(bloodVolumeSimple(120, 'adultM'), gHb);
  const small = hbRisePerUnit(bloodVolumeSimple(45, 'adultF'), gHb);

  return (
    <Frame id="unit-response" title="What one unit will do" sub="Blood volume by Nadler's equation, the rise it predicts, and why the rise sometimes fails." src={['us-nadler', 'us-circ24', 'us-cw']}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented label="Sex at birth (for the equation)" value={sex} options={[{ v: 'f' as const, l: 'Female' }, { v: 'm' as const, l: 'Male' }]} onChange={setSex} />
          <Slider label="Height" value={height} min={120} max={205} step={1} unit=" cm" onChange={setHeight} />
          <Slider label="Weight" value={weight} min={35} max={150} step={1} unit=" kg" onChange={setWeight} />
          <Slider label="Starting haemoglobin" value={startHb} min={3} max={10} step={0.1} unit=" g/dL" onChange={setStartHb} />
          <Slider label="Units transfused" value={units} min={1} max={4} step={1} unit="" onChange={setUnits} hint="A single unit then a recheck is the AABB standard" />
          <Slider label="Haemoglobin per unit" value={gHb} min={50} max={80} step={1} unit=" g" onChange={setGHb} hint="A unit holds 50-80 g (Circular of Information)" />
          <Presets
            items={[
              { l: '45 kg woman', v: { sex: 'f' as const, h: 152, w: 45 } },
              { l: '70 kg man', v: { sex: 'm' as const, h: 175, w: 70 } },
              { l: '120 kg man', v: { sex: 'm' as const, h: 183, w: 120 } },
            ]}
            onPick={(p) => { setSex(p.sex); setHeight(p.h); setWeight(p.w); }}
          />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Blood volume (Nadler)" value={`${bvN.toFixed(2)} L`} />
            <Stat label="Blood volume (per kg)" value={`${bvK.toFixed(2)} L`} />
            <Stat label="Rise per unit" value={`${rise.toFixed(2)} g/dL`} tone={`hsl(${HUE.rbc} 70% 40%)`} />
            <Stat label={`After ${units} unit${units > 1 ? 's' : ''}`} value={`${(startHb + units * rise).toFixed(1)} g/dL`} />
          </div>
          <Plot w={360} h={190} x={[0, 4]} y={[Math.max(2, startHb - 1), startHb + 4 * rise + 1]} xLabel="Units given" yLabel="Hb (g/dL)" xTicks={[0, 1, 2, 3, 4]} yTicks={[4, 6, 8, 10, 12]} title="Haemoglobin after each unit">
            {(sx, sy) => (
              <g>
                <path d={pathOf(steps, sx, sy)} fill="none" stroke={`hsl(${HUE.rbc} 70% 45%)`} strokeWidth={2} />
                {steps.map(([x, y]) => <circle key={x} cx={sx(x)} cy={sy(y)} r={4} fill={`hsl(${HUE.rbc} 70% 40%)`} />)}
                <line x1={sx(0)} x2={sx(4)} y1={sy(7)} y2={sy(7)} stroke="hsl(0 70% 50%)" strokeDasharray="4 3" />
                <text x={sx(3.2)} y={sy(7) - 4} fontSize={9} fill="hsl(0 70% 45%)">7 g/dL</text>
              </g>
            )}
          </Plot>
          <div className="rounded-xl bg-muted/60 p-3 text-sm">
            <div className="font-semibold">Same unit, two patients</div>
            <p className="mt-1 text-muted-foreground">{gHb} g of haemoglobin gives <b>{small.toFixed(1)} g/dL</b> to a 45 kg woman and <b>{big.toFixed(1)} g/dL</b> to a 120 kg man. The rule of 1 g/dL per unit is only true near a 5-6 L blood volume.</p>
          </div>
          <div>
            <div className="text-sm font-semibold">When the rise fails</div>
            <ul className="mt-1 space-y-1 text-sm">
              {RISE_FAILURES.map((f) => (
                <li key={f.cause} className="rounded-lg border px-2.5 py-1.5"><b>{f.cause}.</b> <span className="text-muted-foreground">{f.clue}</span></li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 5. plt-engine ───────────────────────── */

const PLT_GROUPS: { l: string; items: PltSit[] }[] = [
  { l: 'Prophylaxis', items: ['chemo', 'autoSCT', 'aplastic', 'consumptive', 'neonate'] },
  { l: 'Procedures', items: ['lp', 'cvcCompressible', 'irLow', 'irHigh', 'surgery', 'neuraxialSurg'] },
  { l: 'Do not transfuse', items: ['cardiac', 'ich', 'ttp', 'hit', 'itp', 'dengue'] },
];

/** A ladder of the thresholds with the patient's count on it. */
function CountLadder({ count, threshold }: { count: number; threshold: number | null }) {
  const marks = [10, 20, 25, 50, 100];
  const y = (v: number) => 118 - (Math.min(120, Math.max(0, v)) / 120) * 100;
  return (
    <svg viewBox="0 0 320 132" className="h-auto w-full" role="img" aria-label={`Platelet count ${count} against the guideline thresholds`}>
      <title>{`Platelet count ${count} x10^9/L against the 2025 thresholds`}</title>
      <g className="text-muted-foreground" fontSize={9}>
        {marks.map((m) => (
          <g key={m}>
            <line x1={34} x2={300} y1={y(m)} y2={y(m)} stroke="currentColor" strokeOpacity={threshold === m ? 0.7 : 0.18} strokeDasharray={threshold === m ? '' : '4 3'} />
            <text x={30} y={y(m) + 3} textAnchor="end" fill="currentColor" className={threshold === m ? 'font-bold' : ''}>{m}</text>
          </g>
        ))}
        <text x={8} y={14} fill="currentColor">x10^9/L</text>
      </g>
      {threshold !== null && <rect x={34} y={y(threshold)} width={266} height={Math.max(0, 118 - y(threshold))} fill={`hsl(0 70% 50% / .12)`} />}
      <rect x={120} y={y(count)} width={90} height={Math.max(2, 118 - y(count))} rx={3} fill={`hsl(${HUE.plt} 65% 45% / .75)`} />
      <text x={165} y={Math.max(12, y(count) - 5)} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{Math.round(count)}</text>
      <line x1={34} x2={300} y1={118} y2={118} stroke="currentColor" strokeOpacity={0.6} />
    </svg>
  );
}

function PltEngine() {
  const [sit, setSit] = useState<PltSit>('chemo');
  const [count, setCount] = useState(14);
  const [bleeding, setBleeding] = useState(false);
  const [weight, setWeight] = useState(70);
  const bv = bloodVolumeSimple(weight, weight < 40 ? 'child' : 'adultM');
  const v = pltDecide(sit, count, bleeding, bv, 3);
  const rule = v.rule;
  return (
    <Frame id="plt-engine" title="Platelet threshold engine" sub="The 2025 AABB and ICTMG number, the strength of the evidence, the older number beside it, and the dose." src={['us-plt25', 'us-bsh21']}>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="min-w-0 space-y-3">
          {PLT_GROUPS.map((g) => (
            <div key={g.l}>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{g.l}</div>
              <div className="flex flex-wrap gap-1.5">
                {g.items.map((s) => (
                  <button
                    key={s} type="button" onClick={() => setSit(s)}
                    aria-pressed={sit === s}
                    className={cn('rounded-lg border px-2 py-1 text-left text-xs transition', sit === s ? 'border-primary bg-primary/10 font-semibold' : 'hover:bg-muted')}
                  >
                    {PLT_RULES[s].label.split(',')[0]}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <Slider label="Platelet count" value={count} min={1} max={150} step={1} unit=" x10^9/L" onChange={setCount} hint={`${count * 1000} per µL`} accent={`hsl(${HUE.plt} 65% 45%)`} />
          <Slider label="Weight" value={weight} min={3} max={150} step={1} unit=" kg" onChange={setWeight} />
          <Toggle label="Major bleeding" on={bleeding} onChange={setBleeding} hint="Switches prophylaxis to therapy" />
        </div>
        <div className="min-w-0 space-y-3">
          <CountLadder count={count} threshold={rule.threshold} />
          <Verdict tone={v.tone} title={v.transfuse ? 'Transfuse one dose' : 'No platelets'}>
            {v.reason}
          </Verdict>
          <div className="rounded-xl bg-muted/60 p-3">
            <Row k="Situation">{rule.label}</Row>
            <Row k="2025 guidance">{rule.guide}</Row>
            <Row k="Strength">{rule.strength}{rule.strength !== 'Good practice' ? `, ${rule.certainty.toLowerCase()} certainty` : ' (outside the 2025 scope)'}</Row>
            <Row k="Older number">{rule.old}</Row>
            <Row k="Dose">{rule.dose}</Row>
            <Row k="Expected">{v.expected}</Row>
          </div>
          <Cite ids={rule.src} />
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 6. cci-lab ───────────────────────── */

function CciLab() {
  const [pre, setPre] = useState(8);
  const [post1, setPost1] = useState(14);
  const [post24, setPost24] = useState(10);
  const [dose, setDose] = useState(3);
  const [height, setHeight] = useState(168);
  const [weight, setWeight] = useState(64);
  const bsa = bsaMosteller(height, weight);
  const bv = bloodVolumeSimple(weight, 'adultM');
  const c1 = cci(pre, post1, dose, bsa);
  const c24 = cci(pre, post24, dose, bsa);
  const recovery = ppr(pre, post1, dose, bv);
  const v = ptrVerdict(c1, c24);
  const expected = expectedIncrement(dose, bv);
  const peak = expected;
  const curves = useMemo(() => ({
    normal: plateletCurve('normal', peak),
    immune: plateletCurve('immune', peak),
    nonimmune: plateletCurve('nonimmune', peak),
  }), [peak]);
  const yMax = Math.max(peak * 1.2, post1 - pre + 4, 10);

  return (
    <Frame id="cci-lab" title="Corrected count increment laboratory" sub="Two counts, one dose and a body surface area decide whether this is antibody or consumption." src={['us-cbs18', 'us-ptr20', 'us-circ24']}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Pre-transfusion count" value={pre} min={1} max={60} step={1} unit=" x10^9/L" onChange={(x) => { setPre(x); if (post1 < x) setPost1(x); if (post24 < x) setPost24(x); }} />
          <Slider label="Count 10-60 minutes after" value={post1} min={1} max={150} step={1} unit=" x10^9/L" onChange={setPost1} />
          <Slider label="Count at 18-24 hours" value={post24} min={1} max={150} step={1} unit=" x10^9/L" onChange={setPost24} />
          <Slider label="Platelets in the dose" value={dose} min={1} max={6} step={0.1} unit=" x10^11" onChange={setDose} hint="Printed on the bag; apheresis units hold at least 3.0 x10^11" />
          <Slider label="Height" value={height} min={100} max={200} step={1} unit=" cm" onChange={setHeight} />
          <Slider label="Weight" value={weight} min={15} max={140} step={1} unit=" kg" onChange={setWeight} />
          <Presets
            items={[
              { l: 'Adequate', v: { pre: 8, p1: 48, p24: 32 } },
              { l: 'Immune', v: { pre: 8, p1: 11, p24: 9 } },
              { l: 'Consumption', v: { pre: 8, p1: 44, p24: 12 } },
            ]}
            onPick={(p) => { setPre(p.pre); setPost1(p.p1); setPost24(p.p24); }}
          />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Body surface area" value={`${bsa.toFixed(2)} m²`} />
            <Stat label="Expected increment" value={`${expected.toFixed(0)} x10^9/L`} />
            <Stat label="1-hour CCI" value={Math.round(c1).toLocaleString()} tone={c1 < 7500 ? 'hsl(0 70% 45%)' : undefined} />
            <Stat label="24-hour CCI" value={Math.round(c24).toLocaleString()} tone={c24 < 4800 ? 'hsl(35 85% 40%)' : undefined} />
          </div>
          <div className="rounded-xl bg-muted/60 p-3 text-sm">
            <Row k="Formula">CCI = (increment per µL x BSA) / platelets in units of 10^11</Row>
            <Row k="Worked">({(post1 - pre) * 1000} x {bsa.toFixed(2)}) / {dose.toFixed(1)} = {Math.round(c1).toLocaleString()}</Row>
            <Row k="Recovery">{recovery.toFixed(0)}% of the dose still circulating at 1 hour (below 30% supports refractoriness)</Row>
          </div>
          <Verdict tone={v.tone} title={v.title}>{v.why} <span className="mt-1 block font-medium">{v.next}</span></Verdict>
        </div>
      </div>
      <div className="mt-4">
        <Plot w={360} h={210} x={[0, 24]} y={[0, yMax]} xLabel="Hours after the dose" yLabel="Increment (x10^9/L)" xTicks={[0, 4, 8, 12, 16, 20, 24]} yTicks={[0, Math.round(yMax / 2), Math.round(yMax)]} title="Platelet survival patterns">
          {(sx, sy) => (
            <g>
              <path d={pathOf(curves.normal, sx, sy)} fill="none" stroke={`hsl(${HUE.plt} 65% 40%)`} strokeWidth={2} />
              <path d={pathOf(curves.nonimmune, sx, sy)} fill="none" stroke="hsl(35 85% 45%)" strokeWidth={2} strokeDasharray="5 3" />
              <path d={pathOf(curves.immune, sx, sy)} fill="none" stroke="hsl(0 70% 50%)" strokeWidth={2} strokeDasharray="2 3" />
              <circle cx={sx(1)} cy={sy(Math.max(0, post1 - pre))} r={4.5} fill="currentColor" />
              <circle cx={sx(24)} cy={sy(Math.max(0, post24 - pre))} r={4.5} fill="currentColor" />
              <text x={sx(12)} y={sy(curves.normal[48]?.[1] ?? 0) - 5} fontSize={9} fill={`hsl(${HUE.plt} 65% 35%)`}>normal survival</text>
              <text x={sx(9)} y={sy(curves.nonimmune[36]?.[1] ?? 0) + 12} fontSize={9} fill="hsl(35 85% 38%)">consumption</text>
              <text x={sx(3)} y={sy(curves.immune[8]?.[1] ?? 0) - 6} fontSize={9} fill="hsl(0 70% 45%)">immune</text>
            </g>
          )}
        </Plot>
        <p className="text-xs text-muted-foreground">The two dark circles are this patient. The curves are schematic: an immune pattern has already lost the platelets by the 1-hour count, consumption loses them across the day.</p>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 7. hla-selector ───────────────────────── */

const DONORS: DonorUnit[] = [
  { id: 'D-141', a: ['A1', 'A2'], b: ['B7', 'B8'], ageDays: 1 },
  { id: 'D-207', a: ['A1', 'A3'], b: ['B7', 'B44'], ageDays: 2 },
  { id: 'D-318', a: ['A2', 'A24'], b: ['B8', 'B35'], ageDays: 1 },
  { id: 'D-402', a: ['A1', 'A2'], b: ['B7', 'B44'], ageDays: 3 },
  { id: 'D-515', a: ['A3', 'A24'], b: ['B35', 'B51'], ageDays: 2 },
  { id: 'D-666', a: ['A1', 'A1'], b: ['B8', 'B8'], ageDays: 4 },
];
const AG_FREQ: Record<string, number> = { A1: 0.28, A2: 0.47, A3: 0.2, A24: 0.17, B7: 0.19, B8: 0.16, B35: 0.14, B44: 0.2, B51: 0.09 };
const AB_CHOICES = ['A3', 'A24', 'B35', 'B44', 'B51', 'B8'];

/** A drawn platelet bag with its HLA label. */
function Bag({ unit, usable, shared, on }: { unit: DonorUnit; usable: boolean; shared: number; on: boolean }) {
  const hue = usable ? HUE.plt : 0;
  return (
    <svg viewBox="0 0 108 86" className="h-auto w-full" role="img" aria-label={`${unit.id}: HLA-A ${unit.a.join(' ')}, HLA-B ${unit.b.join(' ')}, ${usable ? 'antigen negative' : 'carries a target antigen'}`}>
      <title>{`${unit.id}, ${shared} of 4 antigens shared, ${usable ? 'usable' : 'carries a target antigen'}`}</title>
      <rect x={8} y={10} width={92} height={66} rx={9} fill={`hsl(${hue} 70% 50% / ${on ? 0.3 : 0.16})`} stroke={`hsl(${hue} 60% 45%)`} strokeWidth={on ? 2 : 1} />
      <rect x={44} y={4} width={20} height={9} rx={2} fill="currentColor" opacity={0.35} />
      <text x={54} y={30} fontSize={10} fontWeight={700} textAnchor="middle" fill="currentColor">{unit.id}</text>
      <text x={54} y={44} fontSize={9} textAnchor="middle" fill="currentColor">A: {unit.a.join(', ')}</text>
      <text x={54} y={56} fontSize={9} textAnchor="middle" fill="currentColor">B: {unit.b.join(', ')}</text>
      <text x={54} y={69} fontSize={8} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{shared}/4 shared · day {unit.ageDays}</text>
    </svg>
  );
}

function HlaSelector() {
  const patient = { a: ['A1', 'A2'] as [string, string], b: ['B7', 'B8'] as [string, string] };
  const [abs, setAbs] = useState<string[]>(['A3', 'B44']);
  const ranked = rankUnits(DONORS, patient, abs);
  const pra = cPra(abs, AG_FREQ);
  const advice = cPraAdvice(pra);
  const best = ranked[0];
  const toggle = (ag: string) => setAbs((cur) => (cur.includes(ag) ? cur.filter((x) => x !== ag) : [...cur, ag]));

  return (
    <Frame id="hla-selector" title="Choosing a platelet unit for an alloimmunised patient" sub="Patient HLA-A1, A2, B7, B8. Add antibodies and watch the donor pool close." src={['us-ptr20', 'us-cbs18']}>
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="text-muted-foreground">Antibodies detected:</span>
        {AB_CHOICES.map((ag) => (
          <button
            key={ag} type="button" onClick={() => toggle(ag)} aria-pressed={abs.includes(ag)}
            className={cn('rounded-full border px-2.5 py-1 font-semibold transition', abs.includes(ag) ? 'border-rose-500 bg-rose-500/15' : 'hover:bg-muted')}
          >
            anti-{ag}
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {ranked.map((m) => (
          <div key={m.unit.id} className="min-w-0">
            <Bag unit={m.unit} usable={m.usable} shared={m.shared} on={m.unit.id === best?.unit.id} />
          </div>
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Stat label="Calculated panel-reactive antibody" value={`${pra.toFixed(0)}%`} tone={pra > 95 ? 'hsl(0 70% 45%)' : undefined} />
          <Verdict tone={advice.tone} title={`cPRA ${pra.toFixed(0)}%`}>{advice.text}</Verdict>
        </div>
        <div className="rounded-xl bg-muted/60 p-3 text-sm">
          <div className="font-semibold">Ranking, best first</div>
          <ol className="mt-1 space-y-1">
            {ranked.slice(0, 4).map((m) => (
              <li key={m.unit.id} className="flex gap-2">
                <span className={cn('font-semibold', m.usable ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400')}>{m.unit.id}</span>
                <span className="min-w-0 text-muted-foreground">{m.grade}. {m.why}</span>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-xs text-muted-foreground">A four of four HLA-A and -B match is ideal, but an antigen-negative unit mismatched elsewhere works just as well: the antibody can only attack what it recognises. The old letter grades are obsolete.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 8. plado-sim ───────────────────────── */

const DOSE_OPTS = [{ v: 1.1, l: 'Low 1.1' }, { v: 2.2, l: 'Medium 2.2' }, { v: 4.4, l: 'High 4.4' }];

function PladoSim() {
  const [perM2, setPerM2] = useState(2.2);
  const [threshold, setThreshold] = useState(10);
  const [nadir, setNadir] = useState(4);
  const bsa = 1.8;
  const dose = perM2 * bsa;
  const run = useMemo(() => pladoRun(dose, threshold, nadir, 5, 11), [dose, threshold, nadir]);
  const pts = useMemo(() => run.days.map((d) => [d.day, d.count] as [number, number]), [run]);

  return (
    <Frame id="plado-sim" title="A 30-day neutropenic course" sub="Change the dose and the trigger: count the units, the days below the trigger and the bleeding days." src={['us-plado', 'us-plt25']}>
      <div className="grid gap-3 sm:grid-cols-3">
        <Segmented label="Dose (x10^11 per m²)" value={String(perM2)} options={DOSE_OPTS.map((d) => ({ v: String(d.v), l: d.l }))} onChange={(v) => setPerM2(Number(v))} />
        <Slider label="Trigger" value={threshold} min={5} max={30} step={1} unit=" x10^9/L" onChange={setThreshold} />
        <Slider label="Marrow nadir" value={nadir} min={1} max={15} step={1} unit=" x10^9/L" onChange={setNadir} />
      </div>
      <p className="mt-1 text-xs text-muted-foreground">At a body surface area of {bsa} m², that dose is {dose.toFixed(1)} x10^11 platelets, expected to raise the count by about {expectedIncrement(dose, 5).toFixed(0)} x10^9/L.</p>
      <div className="mt-3">
        <Plot w={360} h={220} x={[1, 30]} y={[0, 60]} xLabel="Day" yLabel="Platelets (x10^9/L)" xTicks={[1, 5, 10, 15, 20, 25, 30]} yTicks={[0, 10, 20, 30, 40, 50, 60]} title="Platelet count over a neutropenic course">
          {(sx, sy) => (
            <g>
              <line x1={sx(1)} x2={sx(30)} y1={sy(threshold)} y2={sy(threshold)} stroke="hsl(0 70% 50%)" strokeDasharray="4 3" />
              <path d={pathOf(pts, sx, sy)} fill="none" stroke={`hsl(${HUE.plt} 65% 42%)`} strokeWidth={2} />
              {run.days.filter((d) => d.transfused).map((d) => (
                <rect key={`t${d.day}`} x={sx(d.day) - 1.5} y={sy(0) - 8} width={3} height={8} fill={`hsl(${HUE.plt} 65% 45%)`} />
              ))}
              {run.days.filter((d) => d.bleeding).map((d) => (
                <circle key={`b${d.day}`} cx={sx(d.day)} cy={sy(d.count)} r={3} fill="hsl(0 75% 50%)" />
              ))}
            </g>
          )}
        </Plot>
        <p className="text-xs text-muted-foreground">Bars along the axis are transfusion days; red dots are days with WHO grade 2 or worse bleeding in this simulation.</p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Transfusion episodes" value={run.units} />
        <Stat label="Platelets used" value={`${run.platelets.toFixed(1)} x10^11`} />
        <Stat label="Days below the trigger" value={run.daysBelow} />
        <Stat label="Bleeding days" value={run.bleedDays} tone={run.bleedDays > 6 ? 'hsl(0 70% 45%)' : undefined} />
      </div>
      <Verdict tone="info" title="What the trial found">
        PLADO randomised 1272 transfused patients to 1.1, 2.2 or 4.4 x10^11/m² at a trigger of 10 x10^9/L. WHO grade 2 or worse bleeding was 71%, 69% and 70%: no difference. Low dosing used fewer platelets in total (9.25 versus 19.63 x10^11) and more transfusion episodes, which is what this simulation reproduces. Dose changes the logistics, the trigger changes the risk.
      </Verdict>
    </Frame>
  );
}

/* ───────────────────────── 9. inr-curve ───────────────────────── */

function InrCurve() {
  const [inr, setInr] = useState(1.6);
  const [mlkg, setMlkg] = useState(15);
  const [weight, setWeight] = useState(70);
  const [hct, setHct] = useState(30);
  const r = plasmaEffect(inr, mlkg, weight, hct / 100);
  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    for (let i = 1; i <= 8.001; i += 0.1) pts.push([Number(i.toFixed(2)), factorFromInr(i)]);
    return pts;
  }, []);
  const tone = r.deltaInr < 0.3 ? 'stop' : r.deltaInr < 1 ? 'warn' : 'ok';

  return (
    <Frame id="inr-curve" title="The INR curve, and what plasma does to it" sub="Factor activity against INR, with the patient's point before and after the plasma you order." src={['us-cap11', 'us-soundar', 'us-versiti24']}>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="min-w-0 space-y-3">
          <Slider label="Starting INR" value={inr} min={1} max={8} step={0.1} unit="" onChange={setInr} accent={`hsl(${HUE.plasma} 70% 40%)`} />
          <Slider label="Plasma dose" value={mlkg} min={0} max={30} step={1} unit=" mL/kg" onChange={setMlkg} hint="An adult dose is 10-20 mL/kg; 2 units is about 7 mL/kg" />
          <Slider label="Weight" value={weight} min={3} max={150} step={1} unit=" kg" onChange={setWeight} />
          <Slider label="Haematocrit" value={hct} min={18} max={50} step={1} unit="%" onChange={setHct} hint="Sets the plasma volume the dose has to dilute" />
          <Presets
            items={[
              { l: '4 units at INR 1.6', v: { inr: 1.6, ml: 14, w: 70 } },
              { l: '15 mL/kg at INR 6', v: { inr: 6, ml: 15, w: 70 } },
              { l: '2 units at INR 2.0', v: { inr: 2, ml: 7, w: 70 } },
              { l: 'Child 12 kg, INR 1.4', v: { inr: 1.4, ml: 11, w: 12 } },
            ]}
            onPick={(p) => { setInr(p.inr); setMlkg(p.ml); setWeight(p.w); }}
          />
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Volume" value={`${r.volumeMl} mL`} />
            <Stat label="Units of plasma" value={`${r.units}`} />
            <Stat label="INR after" value={r.inrAfter.toFixed(2)} tone={`hsl(${HUE.plasma} 70% 35%)`} />
            <Stat label="Change" value={`-${r.deltaInr.toFixed(2)}`} />
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <Plot w={360} h={250} x={[1, 8]} y={[0, 100]} xLabel="INR" yLabel="Factor activity (% of normal)" xTicks={[1, 2, 3, 4, 5, 6, 7, 8]} yTicks={[0, 20, 30, 40, 60, 80, 100]} title="Factor activity against INR with the measured points">
            {(sx, sy) => (
              <g>
                <rect x={sx(1)} y={sy(100)} width={sx(8) - sx(1)} height={sy(30) - sy(100)} fill={`hsl(${HUE.plasma} 60% 50% / .07)`} />
                <line x1={sx(1)} x2={sx(8)} y1={sy(30)} y2={sy(30)} stroke="hsl(0 70% 50%)" strokeDasharray="4 3" />
                <text x={sx(6.1)} y={sy(30) - 4} fontSize={9} fill="hsl(0 70% 45%)">30%: haemostatic floor</text>
                <path d={pathOf(curve, sx, sy)} fill="none" stroke={`hsl(${HUE.plasma} 70% 40%)`} strokeWidth={2} />
                {INR_FACTOR_POINTS.map((p) => (
                  <g key={p.inr}>
                    <circle cx={sx(p.inr)} cy={sy(p.ii)} r={3} fill="currentColor" opacity={0.75} />
                    <circle cx={sx(p.inr)} cy={sy(p.vii)} r={2.6} fill="hsl(215 70% 50%)" />
                    <circle cx={sx(p.inr)} cy={sy(p.ix)} r={2.6} fill="hsl(275 60% 55%)" />
                    <circle cx={sx(p.inr)} cy={sy(p.x)} r={2.6} fill="hsl(35 80% 50%)" />
                  </g>
                ))}
                <circle cx={sx(r.inrBefore)} cy={sy(r.factorBefore)} r={5} fill="hsl(0 75% 50%)" />
                <circle cx={sx(r.inrAfter)} cy={sy(r.factorAfter)} r={5} fill={`hsl(${HUE.plasma} 70% 38%)`} />
                <line x1={sx(r.inrBefore)} y1={sy(r.factorBefore)} x2={sx(r.inrAfter)} y2={sy(r.factorAfter)} stroke="currentColor" strokeWidth={1.4} strokeDasharray="3 2" />
              </g>
            )}
          </Plot>
          <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full bg-current" />factor II measured</span>
            <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full" style={{ background: 'hsl(215 70% 50%)' }} />VII</span>
            <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full" style={{ background: 'hsl(275 60% 55%)' }} />IX</span>
            <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full" style={{ background: 'hsl(35 80% 50%)' }} />X</span>
          </div>
          <div className="rounded-xl bg-muted/60 p-3 text-sm">
            <Row k="Factor level">{r.factorBefore}% before, {r.factorAfter}% after (transfused plasma is itself only 100%)</Row>
            <Row k="Plasma volume">{r.plasmaVolMl} mL at a haematocrit of {hct}%: the dose has to dilute this</Row>
            <Row k="Volume load">{r.volumeLoadPct}% of the blood volume, which is where circulatory overload comes from</Row>
          </div>
          <Verdict tone={tone} title={`INR ${r.inrBefore.toFixed(2)} to ${r.inrAfter.toFixed(2)}`}>
            {r.deltaInr < 0.3
              ? `Almost nothing, for ${r.volumeMl} mL. The curve is flat below an INR of about 2 because the factor level is already near normal. Measured studies find even less: a median change of 0.15 at an INR of 1.3-1.5, and only 9.6% of warfarin patients reaching 1.3 or below.`
              : `A real move, because the starting factor level was ${r.factorBefore}% and the same volume now lifts it steeply. This model assumes ideal recovery, so treat it as the best case.`}
          </Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 10. pcc-dose ───────────────────────── */

function PccDose() {
  const [inr, setInr] = useState(4.8);
  const [weight, setWeight] = useState(130);
  const d = pccDose(inr, weight);
  const volumeMl = d.dose / 25; // the label's 0.12 mL/kg/min equals about 3 units/kg/min, so about 25 units/mL
  const rateMl = Math.min(8.4, 0.12 * Math.min(100, weight));
  const minutes = volumeMl > 0 ? Math.ceil(volumeMl / Math.max(0.5, rateMl)) : 0;
  return (
    <Frame id="pcc-dose" title="4F-PCC dose, with both caps" sub="Band by INR, dosing weight capped at 100 kg, band capped in units, and the plasma volume that would be needed instead." src={['us-kcentra', 'us-sarode']}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Pre-treatment INR" value={inr} min={1} max={9} step={0.1} unit="" onChange={setInr} accent={`hsl(${HUE.plasma} 70% 40%)`} />
          <Slider label="Weight" value={weight} min={10} max={180} step={1} unit=" kg" onChange={setWeight} hint="The label caps the dosing weight at 100 kg" />
          <Presets
            items={[
              { l: 'INR 2.6, 70 kg', v: { i: 2.6, w: 70 } },
              { l: 'INR 4.8, 130 kg', v: { i: 4.8, w: 130 } },
              { l: 'INR 7.2, 85 kg', v: { i: 7.2, w: 85 } },
              { l: 'INR 1.6, 70 kg', v: { i: 1.6, w: 70 } },
            ]}
            onPick={(p) => { setInr(p.i); setWeight(p.w); }}
          />
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Band" value={`${d.unitsPerKg || '-'} units/kg`} />
            <Stat label="Dosing weight" value={`${d.dosingWeight} kg`} tone={weight > 100 ? 'hsl(35 85% 40%)' : undefined} />
            <Stat label="Dose" value={d.dose ? `${d.dose.toLocaleString()} units` : 'none'} tone={`hsl(${HUE.plasma} 70% 35%)`} />
            <Stat label="Band maximum" value={d.cap ? d.cap.toLocaleString() : '-'} />
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl bg-muted/60 p-3 text-sm">
            <Row k="Label band">{d.band}</Row>
            <Row k="Arithmetic">{d.unitsPerKg ? `${d.unitsPerKg} units/kg x ${d.dosingWeight} kg = ${(d.unitsPerKg * d.dosingWeight).toLocaleString()} units${d.capped ? `, cut to the band maximum of ${d.cap.toLocaleString()}` : ''}` : 'No labelled dose below an INR of 2: give vitamin K and look for a reason to treat at all.'}</Row>
            <Row k="Infusion">{d.dose ? `${volumeMl.toFixed(0)} mL at ${rateMl.toFixed(1)} mL/min, about ${minutes} minutes` : '-'}</Row>
            <Row k="Vitamin K">Give concurrently. The concentrate lasts hours and the vitamin K antagonist lasts days, so without it the INR rebounds.</Row>
          </div>
          {d.dose > 0 && (
            <div className="space-y-2 rounded-xl border p-3">
              <div className="text-sm font-semibold">Volume, concentrate against plasma</div>
              <Bar label="4F-PCC" value={volumeMl} max={Math.max(volumeMl, d.plasmaMlForSame, 100)} unit="mL" hue={HUE.plasma} note={`about ${minutes} minutes`} />
              <Bar label="Plasma for the same factor rise" value={d.plasmaMlForSame} max={Math.max(volumeMl, d.plasmaMlForSame, 100)} unit="mL" hue={215} note={`${d.plasmaUnits} units, hours of infusion, and the thawing time first`} />
              <p className="text-xs text-muted-foreground">In the randomised comparison the medians were 99.4 mL over 17 minutes for concentrate against 813.5 mL over 148 minutes for plasma, with fluid-overload events in 4.9% against 12.8% and an INR of 1.3 or below reached in 62.2% against 9.6%.</p>
            </div>
          )}
          {weight > 100 && <Verdict tone="warn" title="Weight capped">Dosed as 100 kg, not {Math.round(weight)} kg: the label says the dose is based on body weight up to but not exceeding 100 kg.</Verdict>}
          {d.capped && <Verdict tone="warn" title="Band capped">{(d.unitsPerKg * d.dosingWeight).toLocaleString()} units would exceed the {d.cap.toLocaleString()}-unit maximum for this INR band, so the dose is cut to the maximum.</Verdict>}
          {inr < 2 && <Verdict tone="info" title="Below the labelled bands">An INR under 2 has no labelled 4F-PCC dose. If there is no bleeding and no procedure, the answer is vitamin K and withholding the anticoagulant.</Verdict>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 11. procedure-check ───────────────────────── */

const PROC_OPTS: { v: Proc; l: string }[] = [
  { v: 'centralLine', l: 'Central line' }, { v: 'lp', l: 'Lumbar puncture' }, { v: 'paracentesis', l: 'Paracentesis' },
  { v: 'liverBiopsy', l: 'Liver biopsy' }, { v: 'bronchLavage', l: 'Lavage' }, { v: 'bronchBiopsy', l: 'Transbronchial biopsy' },
  { v: 'majorSurgery', l: 'Major surgery' }, { v: 'neurosurgery', l: 'Neurosurgery' }, { v: 'dentalExtraction', l: 'Dental extraction' },
  { v: 'endoscopyDiagnostic', l: 'Diagnostic endoscopy' },
];

function ProcedureCheck() {
  const [proc, setProc] = useState<Proc>('centralLine');
  const [plt, setPlt] = useState(28);
  const [inr, setInr] = useState(1.6);
  const [fib, setFib] = useState(220);
  const rule = PROC_RULES[proc];
  const v = procedureCheck(proc, plt, inr, fib);
  return (
    <Frame id="procedure-check" title="Before the procedure: what actually needs correcting" sub="Platelets, INR and fibrinogen against the threshold that belongs to this procedure." src={['us-plt25', 'us-versiti24', 'us-bsh21']}>
      <Segmented label="Procedure" value={proc} options={PROC_OPTS} onChange={setProc} />
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Slider label="Platelets" value={plt} min={1} max={200} step={1} unit=" x10^9/L" onChange={setPlt} accent={`hsl(${HUE.plt} 65% 45%)`} />
        <Slider label="INR" value={inr} min={0.9} max={6} step={0.1} unit="" onChange={setInr} accent={`hsl(${HUE.plasma} 70% 40%)`} />
        <Slider label="Fibrinogen" value={fib} min={50} max={500} step={10} unit=" mg/dL" onChange={setFib} hint={`${(fib / 100).toFixed(1)} g/L`} />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-2">
          <Verdict tone={v.tone} title={v.go ? 'Go ahead: nothing to correct' : v.actions.length > 1 ? 'Correct two things first' : 'Correct one thing first'}>
            {v.go ? 'Every threshold that applies to this procedure is met.' : <ul className="list-disc pl-4">{v.actions.map((a) => <li key={a}>{a}</li>)}</ul>}
          </Verdict>
          <div className="rounded-xl bg-muted/60 p-3 text-sm">
            <div className="font-semibold">Thresholds for {rule.label.toLowerCase()}</div>
            <ul className="mt-1 space-y-0.5 text-muted-foreground">
              <li>Platelets: {rule.plt === null ? 'no threshold' : `${rule.plt} x10^9/L`}</li>
              <li>INR: {rule.inr === null ? 'no threshold' : `below ${rule.inr}`}</li>
              <li>Fibrinogen: {rule.fib === null ? 'no threshold' : `${rule.fib} mg/dL if bleeding`}</li>
            </ul>
          </div>
        </div>
        <div className="space-y-2">
          <div className="rounded-xl border p-3 text-sm">
            <div className="font-semibold">Why</div>
            <p className="mt-1 text-muted-foreground">{rule.note}</p>
            <ul className="mt-2 space-y-0.5 text-muted-foreground">{v.reasons.map((x) => <li key={x}>· {x}</li>)}</ul>
            <Cite ids={rule.src} className="mt-2" />
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 12. plasma-audit ───────────────────────── */

function PlasmaAudit() {
  return (
    <Sorter
      id="plasma-audit"
      title="Ten plasma orders: approve, change the product, or refuse"
      sub="The night shift's orders. Decide each one and read why."
      src={['us-versiti24', 'us-cw', 'us-kcentra']}
      buckets={[
        { id: 'approve', label: 'Approve', hue: HUE.plasma, hint: 'Right product, right dose' },
        { id: 'change', label: 'Change the product', hue: 35, hint: 'Indication stands, plasma is not the answer' },
        { id: 'refuse', label: 'Refuse', hue: 0, hint: 'No indication' },
      ]}
      items={[
        { text: '2 units of plasma for an INR of 1.5 before a peripherally inserted central catheter.', bucket: 'refuse', why: 'No INR threshold applies to a compressible-site line, and 2 units in an adult is about 7 mL/kg: it would move the INR by roughly 0.1.' },
        { text: 'Plasma 15 mL/kg for a patient on warfarin with an INR of 5.4 and an expanding intracerebral haemorrhage.', bucket: 'change', why: '4F-PCC with vitamin K: 62.2% of patients reach an INR of 1.3 or below against 9.6% with plasma, in 99 mL instead of 814 mL.' },
        { text: 'Plasma as the replacement fluid for plasma exchange in new thrombotic thrombocytopenic purpura.', bucket: 'approve', why: 'A core indication. Exchange with plasma replacement starts before the ADAMTS13 result returns.' },
        { text: '4 units of plasma for a 90 kg man bleeding after bypass with a point-of-care factor deficiency.', bucket: 'change', why: 'FARES-II: 77.9% needed no further haemostatic intervention with 4F-PCC against 60.4% with plasma, a relative risk of failure of 0.56 (0.41-0.75).' },
        { text: 'Plasma 10 mL/kg for a child with congenital factor V deficiency and a bleeding tongue laceration.', bucket: 'approve', why: 'No factor V concentrate is licensed, so plasma at 15-20 mL/kg aiming for a factor V above 20% is the treatment. Consider the higher end of the dose.' },
        { text: 'Plasma for an INR of 2.1 in decompensated cirrhosis before paracentesis, no bleeding.', bucket: 'refuse', why: 'Haemostasis is rebalanced: the INR measures procoagulants only, and plasma adds volume and portal pressure without reducing bleeding.' },
        { text: 'Plasma 12 mL/kg for a bleeding patient with a fibrinogen of 90 mg/dL after a postpartum haemorrhage.', bucket: 'change', why: 'Fibrinogen is the deficit: cryoprecipitate or fibrinogen concentrate, which FIBRES showed are interchangeable. Plasma cannot raise fibrinogen at a tolerable volume.' },
        { text: 'Plasma for an isolated prolonged aPTT found before surgery, no bleeding history, no bleeding now.', bucket: 'refuse', why: 'Investigate it: a lupus anticoagulant prolongs the aPTT and is prothrombotic. An isolated raised aPTT without bleeding is not a plasma indication.' },
        { text: 'Plasma 4 units for a patient on apixaban with a gastrointestinal bleed.', bucket: 'change', why: 'Plasma does not reverse a factor Xa inhibitor. Andexanet alfa or PCC is what acts, alongside endoscopic control.' },
        { text: 'Plasma 15 mL/kg for a bleeding patient with an INR of 2.4 in acute liver failure awaiting transplant assessment.', bucket: 'approve', why: 'Bleeding with a documented coagulopathy and no licensed single-factor alternative. Give a full dose, not two units, and watch the volume.' },
      ]}
    />
  );
}

/* ───────────────────────── exported map ───────────────────────── */

export const TOOLS_USE: Record<string, () => ReactElement> = {
  'threshold-engine': () => <ThresholdEngine />,
  'do2-lab': () => <Do2Lab />,
  'trial-forest': () => <TrialForest />,
  'unit-response': () => <UnitResponse />,
  'plt-engine': () => <PltEngine />,
  'cci-lab': () => <CciLab />,
  'hla-selector': () => <HlaSelector />,
  'plado-sim': () => <PladoSim />,
  'inr-curve': () => <InrCurve />,
  'pcc-dose': () => <PccDose />,
  'procedure-check': () => <ProcedureCheck />,
  'plasma-audit': () => <PlasmaAudit />,
};
