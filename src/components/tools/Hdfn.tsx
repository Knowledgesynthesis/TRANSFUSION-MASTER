/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  ANTIBODIES, HPA_SYSTEMS, ROSETTE_LIMIT_ML, aboIncompatible, bandForVials, clamp, cordWorkup, dilutionIndex,
  fmhFromPercent, fnaitPlan, kbField, maternalBloodVolume, mcaCurve, mcaMedian, nextPregnancy, normalFetalHb,
  passiveTiter, passiveVerdict, pathway, phototherapyRisk, placenta, rhigDecision, rosette, titerSeries, vialsClassic, vialsLabel,
  type AbKey, type CordIn, type FetalAntigen, type Group, type RhigEvent, type Zygosity,
} from '@/lib/clinical/hdfn';

/* ───────────────────────── shared pieces ───────────────────────── */

const HUE = { mother: 315, fetus: 200, plt: 300, rhig: 330, warn: 35 } as const;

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
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2 border-b py-1.5 text-sm last:border-0">
      <span className="text-muted-foreground">{k}</span>
      <span className="min-w-0">{children}</span>
    </div>
  );
}

/** Stepped player: starts paused (so reduced motion is respected), stops when the tab is hidden. */
function usePlayer(step: number, setStep: (n: number) => void, max: number, ms = 900) {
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

function PlayButton({ playing, setPlaying, atEnd, onRestart }: { playing: boolean; setPlaying: (b: boolean) => void; atEnd: boolean; onRestart: () => void }) {
  return (
    <Button variant="outline" onClick={() => { if (atEnd) onRestart(); setPlaying(!playing); }} aria-label={playing ? 'Pause' : 'Play'}>
      {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />} {playing ? 'Pause' : 'Play'}
    </Button>
  );
}

const AB_OPTIONS: { v: AbKey; l: string }[] = [
  { v: 'D', l: 'anti-D' }, { v: 'c', l: 'anti-c' }, { v: 'K', l: 'anti-K' }, { v: 'E', l: 'anti-E' }, { v: 'A', l: 'anti-A/B' },
];

/* ───────────────────────── 1. placenta-lab ───────────────────────── */

/** The placenta in section: maternal lake on the left, fetal villous circulation on the right,
 *  IgG drawn as Y shapes crossing through the neonatal Fc receptor, IgM as a pentamer that cannot. */
function PlacentaDrawing({ weeks, ratio, blocked, ab }: { weeks: number; ratio: number; blocked: boolean; ab: AbKey }) {
  const crossing = Math.round(clamp(ratio * 7, 0, 7));
  const ys = [16, 34, 52, 70, 88, 106, 124];
  return (
    <svg viewBox="0 0 360 170" className="h-auto w-full" role="img" aria-label="Placental transport of maternal IgG by gestational age">
      <title>{`At ${weeks} weeks the fetal to maternal IgG ratio is ${ratio.toFixed(2)}${blocked ? ' with the receptor blocked' : ''}`}</title>
      {/* maternal side */}
      <rect x={0} y={8} width={112} height={140} rx={10} fill={`hsl(${HUE.mother} 70% 50% / .13)`} stroke="currentColor" strokeOpacity={0.25} />
      <text x={56} y={24} fontSize={9} textAnchor="middle" fill="currentColor" fontWeight={700}>Maternal blood</text>
      {/* syncytiotrophoblast barrier */}
      <rect x={122} y={8} width={34} height={140} rx={6} fill="hsl(var(--muted))" stroke="currentColor" strokeOpacity={0.4} />
      <text x={139} y={80} fontSize={8} textAnchor="middle" fill="currentColor" transform="rotate(-90 139 80)">Syncytiotrophoblast</text>
      {/* fetal side */}
      <rect x={166} y={8} width={110} height={140} rx={10} fill={`hsl(${HUE.fetus} 70% 50% / .13)`} stroke="currentColor" strokeOpacity={0.25} />
      <text x={221} y={24} fontSize={9} textAnchor="middle" fill="currentColor" fontWeight={700}>Fetal blood</text>
      {/* IgG molecules */}
      {ys.map((y, k) => {
        const across = k < crossing;
        const x = across ? 190 + (k % 3) * 24 : 30 + (k % 3) * 26;
        return (
          <g key={`igg${y}`} transform={`translate(${x} ${y + 14})`} className="transition-all duration-700">
            <path d="M0 8 L0 0 M0 0 L-6 -7 M0 0 L6 -7" stroke={`hsl(${HUE.mother} 70% 45%)`} strokeWidth={2.2} fill="none" strokeLinecap="round" />
            <circle cx={0} cy={9} r={2} fill={`hsl(${HUE.mother} 70% 45%)`} />
          </g>
        );
      })}
      {/* receptor row */}
      {[40, 76, 112].map((y) => (
        <g key={`fcrn${y}`} transform={`translate(139 ${y})`}>
          <rect x={-9} y={-6} width={18} height={12} rx={3} fill={blocked ? 'hsl(0 72% 50% / .8)' : 'hsl(150 60% 42% / .8)'} />
          <text x={0} y={3} fontSize={6} textAnchor="middle" fill="white" fontWeight={700}>{blocked ? 'X' : 'FcRn'}</text>
        </g>
      ))}
      {/* IgM pentamer, never crosses */}
      <g transform="translate(66 128)">
        {[0, 72, 144, 216, 288].map((a) => (
          <path key={`igm${a}`} d="M0 0 L0 -9" stroke="currentColor" strokeOpacity={0.55} strokeWidth={2} transform={`rotate(${a})`} strokeLinecap="round" />
        ))}
        <circle r={2.4} fill="currentColor" fillOpacity={0.6} />
        <text x={0} y={18} fontSize={7} textAnchor="middle" fill="currentColor">IgM stays</text>
      </g>
      <text x={221} y={142} fontSize={8} textAnchor="middle" fill="currentColor">{ANTIBODIES[ab].label} crossing: {(ratio * 100).toFixed(0)}% of the maternal level</text>
      <text x={316} y={80} fontSize={9} textAnchor="middle" fill="currentColor" fontWeight={700}>{weeks} wk</text>
    </svg>
  );
}

function PlacentaLab() {
  const [ab, setAb] = useState<AbKey>('D');
  const [titer, setTiter] = useState(6);
  const [weeks, setWeeks] = useState(28);
  const [block, setBlock] = useState(false);
  const { playing, setPlaying } = usePlayer(weeks, setWeeks, 38, 700);
  const titerValue = 2 ** titer;
  const out = useMemo(() => placenta({ ab, titer: titerValue, weeks, fcrnBlock: block }), [ab, titerValue, weeks, block]);
  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    const norm: [number, number][] = [];
    for (let w = 16; w <= 38; w++) {
      pts.push([w, placenta({ ab, titer: titerValue, weeks: w, fcrnBlock: block }).fetalHb]);
      norm.push([w, normalFetalHb(w)]);
    }
    return { pts, norm };
  }, [ab, titerValue, block]);

  return (
    <Frame id="placenta-lab" title="Placenta lab: what crosses, and what it does" sub="IgG transport by gestational week, and the fetal response to it. The hemoglobin and bilirubin curves are a schematic model of the described biology, not measured data." src={['hd-murray', 'hd-unity', 'hd-vaughan']}>
      <PlacentaDrawing weeks={weeks} ratio={out.ratio} blocked={block} ab={ab} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-3">
          <Segmented label="Maternal antibody" value={ab} options={AB_OPTIONS} onChange={setAb} />
          <Slider label="Maternal titer" value={titerValue} min={2} max={1024} step={1} onChange={(v) => setTiter(dilutionIndex(v))} hint="Doubling dilutions: each step is one tube" accent={`hsl(${HUE.mother} 70% 50%)`} />
          <Slider label="Gestation" value={weeks} min={16} max={38} unit=" wk" onChange={(v) => { setWeeks(v); setPlaying(false); }} accent={`hsl(${HUE.fetus} 70% 50%)`} />
          <Toggle label="Block the neonatal Fc receptor" on={block} onChange={setBlock} hint="Nipocalimab: stops IgG recycling and transport" />
          <div className="flex items-center gap-2">
            <PlayButton playing={playing} setPlaying={setPlaying} atEnd={weeks >= 38} onRestart={() => setWeeks(16)} />
            <Button variant="ghost" onClick={() => { setWeeks(28); setTiter(6); setBlock(false); setAb('D'); setPlaying(false); }}><RotateCcw className="h-4 w-4" /> Reset</Button>
          </div>
        </div>
        <div className="min-w-0 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Fetal : maternal IgG" value={out.ratio.toFixed(2)} />
            <Stat label="Fetal hemoglobin" value={`${out.fetalHb} g/dL`} tone={out.fetalHb < normalFetalHb(weeks) - 2 ? 'hsl(0 72% 45%)' : undefined} />
            <Stat label="Bilirubin (cord)" value={`${out.bilirubin} mg/dL`} />
            <Stat label="Reticulocytes" value={`${out.reticulocytes}%`} tone={out.reticulocytes < 1.5 ? 'hsl(35 85% 40%)' : undefined} />
          </div>
          <Plot w={330} h={190} x={[16, 38]} y={[0, 18]} xLabel="Gestational age (weeks)" yLabel="Fetal Hb (g/dL)" xTicks={[16, 22, 28, 34, 38]} yTicks={[0, 6, 12, 18]} title="Fetal hemoglobin against gestation">
            {(sx, sy) => (
              <g>
                <path d={pathOf(curve.norm, sx, sy)} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeDasharray="4 3" strokeWidth={1.6} />
                <path d={pathOf(curve.pts, sx, sy)} fill="none" stroke={`hsl(${HUE.mother} 70% 50%)`} strokeWidth={2.4} />
                <circle cx={sx(weeks)} cy={sy(out.fetalHb)} r={4} fill={`hsl(${HUE.mother} 70% 45%)`} />
              </g>
            )}
          </Plot>
          <Verdict tone={out.hydrops ? 'stop' : out.fetalHb < normalFetalHb(weeks) - 2 ? 'warn' : 'ok'} title={out.hydrops ? 'Deficit consistent with hydrops' : out.fetalHb < normalFetalHb(weeks) - 2 ? 'Anemia developing' : 'Fetal hemoglobin near the expected median'}>
            {out.comment} {ANTIBODIES[ab].note}
          </Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 2. hdfn-pathway (showpiece) ───────────────────────── */

const STAGE_LABEL: Record<string, string> = {
  typing: 'Type father and fetus', titers: 'Serial titers', doppler: 'Doppler surveillance', transfuse: 'Intrauterine transfusion', deliver: 'Deliver', abo: 'Nursery only',
};

/** The pregnancy timeline: booking, titers, the Doppler window, delivery and the first 3 months. */
function Timeline({ weeks, stage }: { weeks: number; stage: string }) {
  const marks: { w: number; l: string; k: string }[] = [
    { w: 10, l: 'Booking screen', k: 'typing' },
    { w: 16, l: 'Doppler usable', k: 'doppler' },
    { w: 28, l: '28 wk screen', k: 'titers' },
    { w: 32, l: 'IUT limit', k: 'transfuse' },
    { w: 37, l: 'Delivery', k: 'deliver' },
    { w: 41, l: '3 months', k: 'abo' },
  ];
  const sx = (w: number) => 18 + ((clamp(w, 8, 41) - 8) / 33) * 324;
  return (
    <svg viewBox="0 0 360 86" className="h-auto w-full" role="img" aria-label="Pregnancy timeline with the current gestation marked">
      <title>{`Current gestation ${weeks} weeks, stage: ${STAGE_LABEL[stage] ?? stage}`}</title>
      <rect x={18} y={34} width={324} height={8} rx={4} fill="hsl(var(--muted))" />
      <rect x={sx(16)} y={34} width={sx(37) - sx(16)} height={8} rx={4} fill={`hsl(${HUE.fetus} 70% 50% / .35)`} />
      {marks.map((m) => (
        <g key={m.l}>
          <line x1={sx(m.w)} x2={sx(m.w)} y1={28} y2={48} stroke="currentColor" strokeOpacity={0.45} />
          <text x={sx(m.w)} y={62} fontSize={7.5} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{m.l}</text>
          <text x={sx(m.w)} y={22} fontSize={7} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{m.w === 41 ? 'birth+' : `${m.w}w`}</text>
        </g>
      ))}
      <g transform={`translate(${sx(weeks)} 38)`} className="transition-transform duration-500">
        <circle r={7} fill={`hsl(${HUE.mother} 70% 48%)`} />
        <circle r={11} fill="none" stroke={`hsl(${HUE.mother} 70% 48%)`} strokeOpacity={0.4} />
        <text x={0} y={30} fontSize={8} textAnchor="middle" fill="currentColor" fontWeight={700}>{weeks} wk</text>
      </g>
    </svg>
  );
}

function HdfnPathway() {
  const [ab, setAb] = useState<AbKey>('D');
  const [titerIdx, setTiterIdx] = useState(2);
  const [prevIdx, setPrevIdx] = useState(1);
  const [critical, setCritical] = useState(16);
  const [fetal, setFetal] = useState<FetalAntigen>('pos');
  const [weeks, setWeeks] = useState(24);
  const [mom, setMom] = useState(1.2);
  const [prior, setPrior] = useState(false);
  const titer = 2 ** titerIdx;
  const prevTiter = 2 ** prevIdx;
  const psv = useMemo(() => Math.round(mcaMedian(weeks) * mom * 10) / 10, [weeks, mom]);
  const out = useMemo(() => pathway({ ab, titer, prevTiter, criticalTiter: critical, fetal, weeks, psv, priorAffected: prior }), [ab, titer, prevTiter, critical, fetal, weeks, psv, prior]);
  const curve = useMemo(() => mcaCurve(16, 40, 1), []);

  const apply = (p: { ab: AbKey; t: number; pt: number; f: FetalAntigen; w: number; m: number; prior: boolean }) => {
    setAb(p.ab); setTiterIdx(dilutionIndex(p.t)); setPrevIdx(dilutionIndex(p.pt)); setFetal(p.f); setWeeks(p.w); setMom(p.m); setPrior(p.prior);
  };

  return (
    <Frame id="hdfn-pathway" title="Pathway engine: booking to three months of life" sub="Enter the antibody, the titer trend, the fetal antigen, the gestation and the Doppler value. The engine gives the next step, the interval and the reason." src={['hd-akron', 'hd-mari', 'hd-moise24', 'hd-runkel']}>
      <Presets
        items={[
          { l: 'Anti-D, titer 4, fetus D-positive, 22 wk', v: { ab: 'D' as AbKey, t: 4, pt: 4, f: 'pos' as FetalAntigen, w: 22, m: 1.1, prior: false } },
          { l: 'Anti-D, titer 64, 1.7 MoM at 28 wk', v: { ab: 'D' as AbKey, t: 64, pt: 16, f: 'pos' as FetalAntigen, w: 28, m: 1.7, prior: false } },
          { l: 'Anti-K, titer 8, 18 wk', v: { ab: 'K' as AbKey, t: 8, pt: 8, f: 'pos' as FetalAntigen, w: 18, m: 1.1, prior: false } },
          { l: 'Anti-c, fetus c-negative', v: { ab: 'c' as AbKey, t: 32, pt: 32, f: 'neg' as FetalAntigen, w: 20, m: 1.0, prior: false } },
          { l: 'Prior hydrops, 1.6 MoM at 36 wk', v: { ab: 'D' as AbKey, t: 256, pt: 128, f: 'pos' as FetalAntigen, w: 36, m: 1.6, prior: true } },
        ]}
        onPick={apply}
      />
      <div className="mt-3"><Timeline weeks={weeks} stage={out.stage} /></div>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <div className="space-y-3">
          <Segmented label="Antibody" value={ab} options={AB_OPTIONS} onChange={setAb} />
          <Segmented label="Fetal antigen status" value={fetal} options={[{ v: 'pos' as FetalAntigen, l: 'Positive' }, { v: 'neg' as FetalAntigen, l: 'Negative' }, { v: 'unknown' as FetalAntigen, l: 'Unknown' }]} onChange={setFetal} />
          <Slider label="Titer now" value={titer} min={2} max={1024} onChange={(v) => setTiterIdx(dilutionIndex(v))} hint={`Dilution series: ${titerSeries(titer).slice(-4).map((t) => `1:${t}`).join(', ')}`} accent={`hsl(${HUE.mother} 70% 50%)`} />
          <Slider label="Previous titer" value={prevTiter} min={2} max={1024} onChange={(v) => setPrevIdx(dilutionIndex(v))} accent={`hsl(${HUE.mother} 40% 50%)`} />
          <Slider label="Laboratory critical titer" value={critical} min={4} max={64} step={4} onChange={setCritical} hint="Usually 8 to 32, most often 16" />
          <Slider label="Gestation" value={weeks} min={10} max={40} unit=" wk" onChange={setWeeks} accent={`hsl(${HUE.fetus} 70% 50%)`} />
          <Slider label="MCA peak systolic velocity" value={mom} min={0.8} max={2.2} step={0.05} unit=" MoM" onChange={setMom} hint={`${psv.toFixed(1)} cm/s against a median of ${mcaMedian(weeks).toFixed(1)} cm/s`} accent="hsl(0 72% 50%)" />
          <Toggle label="Previously affected fetus or neonate" on={prior} onChange={setPrior} hint="Overrides the titer: surveillance from 15 weeks" />
        </div>
        <div className="min-w-0 space-y-2">
          <Verdict tone={out.tone} title={out.step}>
            <div className="font-semibold">{out.interval}</div>
            <div className="mt-1">{out.reason}</div>
          </Verdict>
          <div className="rounded-xl border p-2">
            <Row k="Stage">{STAGE_LABEL[out.stage]}</Row>
            <Row k="MoM now">{out.mom.toFixed(2)} {out.mom >= 1.5 ? <span className="font-semibold text-rose-600 dark:text-rose-400">above 1.5</span> : <span className="text-muted-foreground">below 1.5</span>}</Row>
            <Row k="Titer change">{dilutionIndex(titer) - dilutionIndex(prevTiter) === 0 ? 'unchanged' : `${dilutionIndex(titer) - dilutionIndex(prevTiter) > 0 ? '+' : ''}${dilutionIndex(titer) - dilutionIndex(prevTiter)} dilution(s)`}{Math.abs(dilutionIndex(titer) - dilutionIndex(prevTiter)) >= 2 ? ', which counts' : ', which does not count'}</Row>
            <Row k="Titer useful?">{ANTIBODIES[ab].titerUseful ? 'Yes, until the critical titer' : 'No: this antibody suppresses erythropoiesis'}</Row>
            <Row k="Fetal typing">{ANTIBODIES[ab].cffDna ? 'Cell-free DNA typing available' : 'No cell-free DNA assay in routine use'}</Row>
          </div>
          <Plot w={330} h={200} x={[16, 40]} y={[15, 100]} xLabel="Gestational age (weeks)" yLabel="MCA PSV (cm/s)" xTicks={[16, 22, 28, 34, 40]} yTicks={[20, 40, 60, 80, 100]} title="Middle cerebral artery velocity against gestation">
            {(sx, sy) => (
              <g>
                <path d={pathOf(curve.map((c) => [c.w, c.median] as [number, number]), sx, sy)} fill="none" stroke="currentColor" strokeOpacity={0.4} strokeWidth={1.6} />
                <path d={pathOf(curve.map((c) => [c.w, c.threshold] as [number, number]), sx, sy)} fill="none" stroke="hsl(0 72% 50%)" strokeWidth={2} strokeDasharray="5 3" />
                <circle cx={sx(clamp(weeks, 16, 40))} cy={sy(clamp(psv, 15, 100))} r={4.5} fill={out.mom >= 1.5 ? 'hsl(0 72% 45%)' : `hsl(${HUE.fetus} 70% 45%)`} />
                <text x={sx(31)} y={sy(95)} fontSize={9} fill="hsl(0 72% 50%)" textAnchor="middle">1.5 MoM</text>
                <text x={sx(34)} y={sy(44)} fontSize={9} fill="currentColor" fillOpacity={0.6} textAnchor="middle">median</text>
              </g>
            )}
          </Plot>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 3. cord-workup ───────────────────────── */

const GROUPS: { v: Group; l: string }[] = [{ v: 'O', l: 'O' }, { v: 'A', l: 'A' }, { v: 'B', l: 'B' }, { v: 'AB', l: 'AB' }];

/** A newborn with the depth of jaundice drawn from the bilirubin, beside the two tubes that answer the question. */
function NewbornDrawing({ bili, dat, eluate }: { bili: number; dat: number; eluate: string }) {
  const jaundice = clamp((bili - 4) / 16, 0, 1);
  return (
    <svg viewBox="0 0 360 120" className="h-auto w-full" role="img" aria-label="Newborn with jaundice, maternal sample and newborn sample">
      <title>{`Newborn with a bilirubin of ${bili} mg/dL and a ${dat}+ direct antiglobulin test`}</title>
      {/* baby */}
      <g transform="translate(14 14)">
        <ellipse cx={42} cy={28} rx={22} ry={24} fill={`hsl(48 ${Math.round(30 + jaundice * 60)}% ${Math.round(88 - jaundice * 22)}%)`} stroke="currentColor" strokeOpacity={0.45} />
        <ellipse cx={42} cy={74} rx={28} ry={22} fill={`hsl(48 ${Math.round(28 + jaundice * 60)}% ${Math.round(90 - jaundice * 22)}%)`} stroke="currentColor" strokeOpacity={0.45} />
        <circle cx={34} cy={25} r={2} fill="currentColor" />
        <circle cx={50} cy={25} r={2} fill="currentColor" />
        <path d="M34 36 Q42 41 50 36" stroke="currentColor" strokeOpacity={0.6} fill="none" strokeWidth={1.4} />
        <text x={42} y={110} fontSize={8} textAnchor="middle" fill="currentColor" className="text-muted-foreground">Bilirubin {bili} mg/dL</text>
      </g>
      {/* maternal tube */}
      <g transform="translate(130 10)">
        <rect x={0} y={0} width={34} height={86} rx={16} fill={`hsl(${HUE.mother} 70% 50% / .18)`} stroke="currentColor" strokeOpacity={0.4} />
        <rect x={4} y={44} width={26} height={38} rx={13} fill={`hsl(${HUE.mother} 70% 45% / .55)`} />
        <text x={17} y={-2} fontSize={8} textAnchor="middle" fill="currentColor" fontWeight={700}>Mother</text>
        <text x={17} y={104} fontSize={7.5} textAnchor="middle" fill="currentColor" className="text-muted-foreground">group, screen,</text>
        <text x={17} y={113} fontSize={7.5} textAnchor="middle" fill="currentColor" className="text-muted-foreground">RhIG date</text>
      </g>
      {/* baby tube */}
      <g transform="translate(196 10)">
        <rect x={0} y={0} width={34} height={86} rx={16} fill={`hsl(${HUE.fetus} 70% 50% / .18)`} stroke="currentColor" strokeOpacity={0.4} />
        <rect x={4} y={44} width={26} height={38} rx={13} fill={`hsl(${HUE.fetus} 70% 45% / .55)`} />
        <text x={17} y={-2} fontSize={8} textAnchor="middle" fill="currentColor" fontWeight={700}>Baby</text>
        <text x={17} y={104} fontSize={7.5} textAnchor="middle" fill="currentColor" className="text-muted-foreground">group, D, DAT</text>
      </g>
      {/* the coated cell and the eluate */}
      <g transform="translate(290 46)">
        <circle r={20} fill="hsl(0 70% 45% / .75)" />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <g key={`ab${a}`} transform={`rotate(${a}) translate(0 -20)`} opacity={dat > 0 ? 1 : 0.15}>
            <path d="M0 0 L0 -7 M0 -7 L-4 -12 M0 -7 L4 -12" stroke="currentColor" strokeWidth={1.8} fill="none" strokeLinecap="round" />
          </g>
        ))}
        <text x={0} y={42} fontSize={8} textAnchor="middle" fill="currentColor" fontWeight={700}>{dat > 0 ? `DAT ${dat}+` : 'DAT negative'}</text>
        <text x={0} y={52} fontSize={7.5} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{eluate === 'none' ? 'eluate not done' : `eluate: ${eluate === 'antiD' ? 'anti-D' : eluate === 'antiAB' ? 'anti-A/B' : 'other'}`}</text>
      </g>
    </svg>
  );
}

function CordWorkup() {
  const [motherGroup, setMotherGroup] = useState<Group>('O');
  const [motherD, setMotherD] = useState<'pos' | 'neg'>('neg');
  const [screen, setScreen] = useState<CordIn['screen']>('neg');
  const [rhigGiven, setRhigGiven] = useState(true);
  const [rhigWeeks, setRhigWeeks] = useState(11);
  const [babyGroup, setBabyGroup] = useState<Group>('A');
  const [babyD, setBabyD] = useState<'pos' | 'neg'>('pos');
  const [dat, setDat] = useState(2);
  const [eluate, setEluate] = useState<CordIn['eluate']>('none');
  const [bili, setBili] = useState(11.8);

  const out = useMemo(() => cordWorkup({
    motherGroup, motherD, screen,
    rhigWeeksAgo: rhigGiven ? rhigWeeks : null,
    babyGroup, babyD,
    dat: clamp(dat, 0, 4) as 0 | 1 | 2 | 3 | 4,
    eluate,
  }), [motherGroup, motherD, screen, rhigGiven, rhigWeeks, babyGroup, babyD, dat, eluate]);
  const top = out.causes[0];
  const maxScore = Math.max(...out.causes.map((c) => c.score), 1);

  return (
    <Frame id="cord-workup" title="The antiglobulin-positive newborn, answered properly" sub="The old teaching called this ABO disease on the group combination alone. Work it in the order that actually answers it." src={['hd-murray', 'hd-walhof', 'hd-acog181']}>
      <NewbornDrawing bili={bili} dat={clamp(dat, 0, 4)} eluate={eluate} />
      <Presets
        items={[
          { l: 'The old case: O-neg mother, A-pos baby, RhIG at 28 wk', v: { mg: 'O' as Group, md: 'neg' as const, sc: 'neg' as CordIn['screen'], rg: true, rw: 11, bg: 'A' as Group, bd: 'pos' as const, d: 2, el: 'none' as CordIn['eluate'], b: 11.8 } },
          { l: 'Same case, eluate anti-D', v: { mg: 'O' as Group, md: 'neg' as const, sc: 'antiD' as CordIn['screen'], rg: true, rw: 11, bg: 'A' as Group, bd: 'pos' as const, d: 3, el: 'antiD' as CordIn['eluate'], b: 14.2 } },
          { l: 'True ABO disease', v: { mg: 'O' as Group, md: 'pos' as const, sc: 'neg' as CordIn['screen'], rg: false, rw: 0, bg: 'B' as Group, bd: 'pos' as const, d: 1, el: 'antiAB' as CordIn['eluate'], b: 12.6 } },
          { l: 'Anti-K on the maternal screen', v: { mg: 'A' as Group, md: 'pos' as const, sc: 'other' as CordIn['screen'], rg: false, rw: 0, bg: 'A' as Group, bd: 'pos' as const, d: 4, el: 'other' as CordIn['eluate'], b: 9.4 } },
        ]}
        onPick={(p) => { setMotherGroup(p.mg); setMotherD(p.md); setScreen(p.sc); setRhigGiven(p.rg); setRhigWeeks(p.rw); setBabyGroup(p.bg); setBabyD(p.bd); setDat(p.d); setEluate(p.el); setBili(p.b); }}
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2.5">
          <Segmented label="Mother: ABO group" value={motherGroup} options={GROUPS} onChange={setMotherGroup} />
          <Segmented label="Mother: D type" value={motherD} options={[{ v: 'neg' as const, l: 'D-negative' }, { v: 'pos' as const, l: 'D-positive' }]} onChange={setMotherD} />
          <Segmented label="Mother: current antibody screen" value={screen} options={[{ v: 'neg' as CordIn['screen'], l: 'Negative' }, { v: 'antiD' as CordIn['screen'], l: 'Anti-D' }, { v: 'other' as CordIn['screen'], l: 'Other antibody' }]} onChange={setScreen} />
          <Toggle label="Rh immune globulin given this pregnancy" on={rhigGiven} onChange={setRhigGiven} hint="The single most useful fact on the request form" />
          {rhigGiven && <Slider label="Weeks since the dose" value={rhigWeeks} min={0} max={30} unit=" wk" onChange={setRhigWeeks} accent={`hsl(${HUE.rhig} 70% 50%)`} />}
          <Segmented label="Baby: ABO group" value={babyGroup} options={GROUPS} onChange={setBabyGroup} />
          <Segmented label="Baby: D type" value={babyD} options={[{ v: 'pos' as const, l: 'D-positive' }, { v: 'neg' as const, l: 'D-negative' }]} onChange={setBabyD} />
          <Slider label="Direct antiglobulin test" value={dat} min={0} max={4} onChange={setDat} hint={dat === 0 ? 'negative' : `${dat}+ by tube`} />
          <Segmented label="Eluate" value={eluate} options={[{ v: 'none' as CordIn['eluate'], l: 'Not done' }, { v: 'antiD' as CordIn['eluate'], l: 'Anti-D' }, { v: 'antiAB' as CordIn['eluate'], l: 'Anti-A/B' }, { v: 'other' as CordIn['eluate'], l: 'Other' }]} onChange={setEluate} />
          <Slider label="Total bilirubin" value={bili} min={2} max={24} step={0.2} unit=" mg/dL" onChange={setBili} />
        </div>
        <div className="min-w-0 space-y-2">
          {out.warning && <Verdict tone="stop" title="Stop before you write the diagnosis">{out.warning}</Verdict>}
          <div className="space-y-2">
            {out.causes.map((c) => (
              <div key={c.name} className="rounded-xl border p-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold">{c.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{c === top ? 'best fit' : 'consider'}</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.round((c.score / maxScore) * 100)}%`, background: `hsl(${c === top ? HUE.mother : 220} 65% 50%)` }} />
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">{c.why}</p>
              </div>
            ))}
          </div>
          <Verdict tone="info" title="Next step">{out.nextStep}</Verdict>
          <div className="rounded-xl bg-muted/60 p-2.5 text-xs">
            <div className="font-semibold">Phototherapy risk from the antiglobulin test alone</div>
            <div className="mt-0.5 text-muted-foreground">About {phototherapyRisk(clamp(dat, 0, 4) as 0 | 1 | 2 | 3 | 4)}% at this strength, interpolated between the two published anchors: 23% of all screen-positive newborns and 100% of those reacting 4+.</div>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 4. abo-setup ───────────────────────── */

function AboSetup() {
  const [mother, setMother] = useState<Group>('O');
  const [baby, setBaby] = useState<Group>('A');
  const [dat, setDat] = useState(2);
  const pair = aboIncompatible(mother, baby);
  const risk = phototherapyRisk(clamp(dat, 0, 4) as 0 | 1 | 2 | 3 | 4);
  return (
    <Frame id="abo-setup" title="ABO set-up: which pairs can make disease" sub="Incompatibility is a group combination. Disease is a titer, and the two are not the same question." src={['hd-murray']}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[20rem] border-collapse text-center text-sm">
          <caption className="sr-only">Mother ABO group against newborn ABO group, marking incompatible combinations</caption>
          <thead>
            <tr>
              <th scope="col" className="p-1 text-xs font-medium text-muted-foreground">mother \ baby</th>
              {GROUPS.map((g) => <th key={`h${g.v}`} scope="col" className="p-1 text-xs font-semibold">{g.l}</th>)}
            </tr>
          </thead>
          <tbody>
            {GROUPS.map((m) => (
              <tr key={`r${m.v}`}>
                <th scope="row" className="p-1 text-xs font-semibold">{m.l}</th>
                {GROUPS.map((b) => {
                  const inc = aboIncompatible(m.v, b.v).incompatible;
                  const sel = m.v === mother && b.v === baby;
                  return (
                    <td key={`c${m.v}${b.v}`} className="p-0.5">
                      <button
                        type="button"
                        onClick={() => { setMother(m.v); setBaby(b.v); }}
                        aria-label={`Mother ${m.l}, baby ${b.l}: ${inc ? 'incompatible' : 'compatible'}`}
                        className={cn('w-full rounded-lg border px-1 py-2 text-xs font-semibold transition', sel && 'ring-2 ring-primary')}
                        style={{ background: inc ? `hsl(${HUE.warn} 85% 50% / .18)` : 'hsl(var(--muted))' }}
                      >
                        {inc ? 'ABO incompatible' : 'compatible'}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Newborn direct antiglobulin test" value={dat} min={0} max={4} onChange={setDat} hint={dat === 0 ? 'negative' : `${dat}+ by tube`} />
          <div className="grid grid-cols-2 gap-2">
            <Stat label="This pair" value={pair.incompatible ? 'Incompatible' : 'Compatible'} tone={pair.incompatible ? `hsl(${HUE.warn} 85% 38%)` : undefined} />
            <Stat label="Antibody that could act" value={pair.antibodies.join(' / ') || 'none'} />
          </div>
          <Verdict tone={pair.incompatible ? 'warn' : 'ok'} title={pair.incompatible ? `A ${mother} mother can have IgG ${pair.antibodies.join(' and ')}` : 'No ABO antibody can act here'}>
            {pair.incompatible
              ? 'Incompatibility alone is common and almost always harmless. Disease needs high-titre IgG, which is why it is confined to about 1% of group O women.'
              : 'A group A mother has only anti-B, a group B mother only anti-A, and a group AB mother neither. Jaundice in this pair needs another explanation.'}
          </Verdict>
        </div>
        <div className="min-w-0 space-y-2">
          <div className="rounded-xl border p-2">
            <Row k="Incompatible pairs">15 to 25% of all mother and newborn pairs</Row>
            <Row k="Disease">about 1% of group O women, those with high-titre IgG anti-A or anti-B</Row>
            <Row k="Group O in the US">44% of the population (37% O-positive, 7% O-negative)</Row>
            <Row k="Phototherapy">{risk}% at a {clamp(dat, 0, 4)}+ test, interpolated from the published 23% for any positive test and 100% at 4+</Row>
            <Row k="Hydrops">not caused by ABO disease</Row>
            <Row k="Next pregnancy">no antenatal surveillance, no Doppler, no titers</Row>
          </div>
          <Verdict tone="info" title="Why ABO disease stays mild">
            A and B antigens are weakly expressed on fetal red cells and are also present on other tissues and in soluble form in plasma, which absorbs much of the antibody before it reaches the cells. The result is jaundice with spherocytes and a weak or negative antiglobulin test, treated with phototherapy.
          </Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 5. rhig-decider ───────────────────────── */

const EVENTS: { v: RhigEvent; l: string }[] = [
  { v: 'antenatal28', l: '28-week dose' }, { v: 'delivery', l: 'Delivery' }, { v: 'miscarriage', l: 'Miscarriage' },
  { v: 'termination', l: 'Termination / ectopic' }, { v: 'procedure', l: 'Amniocentesis / CVS' }, { v: 'version', l: 'External version' },
  { v: 'trauma', l: 'Trauma / bleed' }, { v: 'transfusion', l: 'D-positive transfusion' },
];

function RhigDecider() {
  const [event, setEvent] = useState<RhigEvent>('delivery');
  const [weeks, setWeeks] = useState(39);
  const [motherD, setMotherD] = useState<'pos' | 'neg' | 'weak'>('neg');
  const [weakType, setWeakType] = useState<'1' | '2' | '3' | 'other'>('1');
  const [screen, setScreen] = useState<'neg' | 'immuneAntiD' | 'passiveAntiD'>('neg');
  const [fetalDna, setFetalDna] = useState<FetalAntigen>('unknown');
  const [babyD, setBabyD] = useState<'pos' | 'neg' | 'unknown'>('pos');
  const [hours, setHours] = useState(8);
  const out = useMemo(() => rhigDecision({ event, weeks, motherD, weakType, screen, fetalDna, babyD, hoursSinceEvent: hours }), [event, weeks, motherD, weakType, screen, fetalDna, babyD, hours]);

  return (
    <Frame id="rhig-decider" title="Give it or not: the decision, the dose and the tests" sub="Event, gestation, maternal D type, screen, fetal DNA result, newborn type and the clock." src={['hd-acog181', 'hd-rhogam', 'hd-winrho', 'hd-weakd']}>
      <Presets
        items={[
          { l: 'Routine 28 weeks', v: { e: 'antenatal28' as RhigEvent, w: 28, md: 'neg' as const, wt: 'other' as const, s: 'neg' as const, f: 'unknown' as FetalAntigen, b: 'unknown' as const, h: 0 } },
          { l: 'Delivery, 5 days late', v: { e: 'delivery' as RhigEvent, w: 39, md: 'neg' as const, wt: 'other' as const, s: 'passiveAntiD' as const, f: 'pos' as FetalAntigen, b: 'pos' as const, h: 120 } },
          { l: 'Already immunized', v: { e: 'antenatal28' as RhigEvent, w: 28, md: 'neg' as const, wt: 'other' as const, s: 'immuneAntiD' as const, f: 'pos' as FetalAntigen, b: 'unknown' as const, h: 0 } },
          { l: 'Weak D type 2 mother', v: { e: 'delivery' as RhigEvent, w: 39, md: 'weak' as const, wt: '2' as const, s: 'neg' as const, f: 'unknown' as FetalAntigen, b: 'pos' as const, h: 6 } },
          { l: 'Bleeding at 9 weeks', v: { e: 'miscarriage' as RhigEvent, w: 9, md: 'neg' as const, wt: 'other' as const, s: 'neg' as const, f: 'unknown' as FetalAntigen, b: 'unknown' as const, h: 4 } },
        ]}
        onPick={(p) => { setEvent(p.e); setWeeks(p.w); setMotherD(p.md); setWeakType(p.wt); setScreen(p.s); setFetalDna(p.f); setBabyD(p.b); setHours(p.h); }}
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2.5">
          <Segmented label="Event" value={event} options={EVENTS} onChange={setEvent} />
          <Slider label="Gestation" value={weeks} min={4} max={42} unit=" wk" onChange={setWeeks} accent={`hsl(${HUE.fetus} 70% 50%)`} />
          <Segmented label="Mother: D type" value={motherD} options={[{ v: 'neg' as const, l: 'D-negative' }, { v: 'weak' as const, l: 'Serologic weak D' }, { v: 'pos' as const, l: 'D-positive' }]} onChange={setMotherD} />
          {motherD === 'weak' && <Segmented label="RHD genotype" value={weakType} options={[{ v: '1' as const, l: 'Weak D 1' }, { v: '2' as const, l: 'Weak D 2' }, { v: '3' as const, l: 'Weak D 3' }, { v: 'other' as const, l: 'Other / partial D' }]} onChange={setWeakType} />}
          <Segmented label="Maternal antibody screen" value={screen} options={[{ v: 'neg' as const, l: 'Negative' }, { v: 'passiveAntiD' as const, l: 'Anti-D after a dose' }, { v: 'immuneAntiD' as const, l: 'Immune anti-D' }]} onChange={setScreen} />
          <Segmented label="Fetal RHD by cell-free DNA" value={fetalDna} options={[{ v: 'unknown' as FetalAntigen, l: 'Not done' }, { v: 'pos' as FetalAntigen, l: 'RHD-positive' }, { v: 'neg' as FetalAntigen, l: 'RHD-negative' }]} onChange={setFetalDna} />
          {event === 'delivery' && <Segmented label="Newborn D type" value={babyD} options={[{ v: 'pos' as const, l: 'D-positive' }, { v: 'neg' as const, l: 'D-negative' }, { v: 'unknown' as const, l: 'Unknown' }]} onChange={setBabyD} />}
          {(event === 'delivery' || event === 'trauma' || event === 'transfusion') && <Slider label="Hours since the event" value={hours} min={0} max={240} step={2} unit=" h" onChange={setHours} hint={hours > 72 ? 'Past 72 hours: still give it, up to 28 days' : 'Inside the 72-hour window'} accent={`hsl(${HUE.warn} 85% 45%)`} />}
        </div>
        <div className="min-w-0 space-y-2">
          <Verdict tone={out.tone} title={out.give ? 'Give Rh immune globulin' : 'No Rh immune globulin'}>
            <div className="font-semibold">{out.dose}</div>
            <div className="mt-1">{out.reason}</div>
          </Verdict>
          {out.tests.length > 0 && (
            <div className="rounded-xl border p-2.5">
              <div className="text-sm font-semibold">Tests to order</div>
              <ul className="mt-1 space-y-0.5 text-sm text-muted-foreground">
                {out.tests.map((t) => <li key={t}>- {t}</li>)}
              </ul>
            </div>
          )}
          {out.varies && <Verdict tone="info" title="Where practice differs">{out.varies}</Verdict>}
          <div className="rounded-xl bg-muted/60 p-2.5 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">Unit check: </span>300 micrograms = 1500 IU covers under 15 mL of D-positive red cells, about 30 mL of fetal whole blood. 50 micrograms = 250 IU covers 2.5 mL of red cells.
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 6. rosette ───────────────────────── */

/** The rosette screen: indicator D-positive cells cluster around each anti-D-coated fetal cell. */
function RosetteDrawing({ positive, rosettes, falsePositive }: { positive: boolean; rosettes: number; falsePositive: boolean }) {
  const spots = Array.from({ length: clamp(rosettes, 0, 6) }, (_, k) => ({ x: 52 + (k % 3) * 100, y: 44 + Math.floor(k / 3) * 70 }));
  return (
    <svg viewBox="0 0 320 130" className="h-auto w-full" role="img" aria-label="Rosette screen field">
      <title>{`Rosette screen: ${positive ? `${spots.length} rosettes seen, positive` : 'no rosettes, negative'}`}</title>
      <rect x={2} y={2} width={316} height={126} rx={10} fill="hsl(var(--muted))" fillOpacity={0.5} stroke="currentColor" strokeOpacity={0.2} />
      {/* background maternal cells */}
      {Array.from({ length: 40 }, (_, k) => {
        const r = (k * 2654435761) % 1000;
        return <circle key={`bg${k}`} cx={12 + ((r * 7) % 296)} cy={12 + ((r * 13) % 106)} r={3.2} fill="currentColor" fillOpacity={0.12} />;
      })}
      {spots.map((s) => (
        <g key={`rose${s.x}-${s.y}`} transform={`translate(${s.x} ${s.y})`} className="fade-in">
          <circle r={6} fill="hsl(0 72% 45%)" />
          {[0, 51, 102, 153, 204, 255, 306].map((a) => (
            <circle key={`ind${a}`} r={4.4} cx={Math.cos((a * Math.PI) / 180) * 10.5} cy={Math.sin((a * Math.PI) / 180) * 10.5} fill="hsl(0 72% 60%)" fillOpacity={0.85} stroke="currentColor" strokeOpacity={0.25} />
          ))}
        </g>
      ))}
      {!positive && <text x={160} y={70} fontSize={11} textAnchor="middle" fill="currentColor" className="text-muted-foreground">no rosettes</text>}
      {falsePositive && <text x={160} y={122} fontSize={8.5} textAnchor="middle" fill="hsl(35 85% 40%)" fontWeight={700}>pattern unreadable: maternal weak D or positive DAT</text>}
    </svg>
  );
}

function RosetteTool() {
  const [ml, setMl] = useState(14);
  const [pitfall, setPitfall] = useState(false);
  const res = rosette(ml);
  const pct = Math.round((ml / 50) * 1000) / 10;
  const vials = vialsClassic(ml);
  return (
    <Frame id="rosette" title="Rosette screen: over 10 mL or not" sub="A qualitative screen with one job: decide who needs counting." src={['hd-fmh', 'hd-acog181']}>
      <RosetteDrawing positive={res.positive && !pitfall} rosettes={Math.round(clamp(ml / 6, 0, 6))} falsePositive={pitfall} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Fetomaternal hemorrhage" value={ml} min={0} max={50} unit=" mL whole blood" onChange={setMl} hint={`${pct}% of a 5000 mL maternal volume would be ${fmhFromPercent((ml / 5000) * 100).wholeBloodMl} mL`} accent={`hsl(${HUE.rhig} 70% 50%)`} />
          <Toggle label="Maternal weak D or positive direct antiglobulin test" on={pitfall} onChange={setPitfall} hint="Both make the screen unreadable" />
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Detection point" value={`${ROSETTE_LIMIT_ML} mL`} />
            <Stat label="Screen" value={pitfall ? 'Uninterpretable' : res.positive ? 'Positive' : 'Negative'} tone={pitfall ? 'hsl(35 85% 40%)' : res.positive ? 'hsl(0 72% 45%)' : undefined} />
          </div>
        </div>
        <div className="min-w-0 space-y-2">
          <Verdict tone={pitfall ? 'warn' : res.positive ? 'warn' : 'ok'} title={pitfall ? 'Go straight to a quantitative method' : res.positive ? 'Positive: quantify the bleed' : 'Negative: one standard dose is enough'}>
            {pitfall
              ? 'A maternal weak D phenotype or a positive maternal direct antiglobulin test makes the indicator cells cluster regardless, so the screen cannot be read. Quantify by acid elution or flow cytometry instead.'
              : res.next}
          </Verdict>
          <div className="rounded-xl border p-2">
            <Row k="How it works">Maternal cells are incubated with anti-D, washed, then D-positive indicator cells are added. Any D-positive fetal cell coated with anti-D becomes the centre of a rosette.</Row>
            <Row k="If positive">{vials.vials} vial{vials.vials === 1 ? '' : 's'} would be needed for a bleed of {ml} mL, by the bench rule</Row>
            <Row k="What it cannot do">Give a volume, or work when the mother is D-positive or weak D</Row>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 7. kb-lab (showpiece) ───────────────────────── */

const PITFALLS: { v: 'none' | 'hpfh' | 'sickle'; l: string }[] = [
  { v: 'none', l: 'Normal mother' }, { v: 'hpfh', l: 'Hereditary persistence of HbF' }, { v: 'sickle', l: 'Maternal sickle trait' },
];

/** The acid-elution field: adult cells are washed-out ghosts, fetal cells keep their hemoglobin and stain darkly. */
function KbFieldDrawing({ cells, marked, onMark, reveal }: { cells: ReturnType<typeof kbField>; marked: Set<number>; onMark: (i: number) => void; reveal: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className="h-auto w-full rounded-xl border bg-card" role="img" aria-label="Acid elution field: dark fetal cells among adult ghost cells">
      <title>{`Acid elution field with ${cells.length} cells; ${cells.filter((c) => c.kind === 'fetal').length} are fetal`}</title>
      {cells.map((c, i) => {
        const isFetal = c.kind === 'fetal';
        const isF = c.kind === 'fcell';
        const fill = isFetal ? 'hsl(330 65% 32%)' : isF ? 'hsl(330 45% 62%)' : 'none';
        return (
          <g key={`cell-${i}-${c.x}-${c.y}`}>
            <circle
              cx={c.x} cy={c.y} r={c.r}
              fill={fill}
              stroke={isFetal ? 'hsl(330 65% 24%)' : 'currentColor'}
              strokeOpacity={isFetal ? 0.9 : 0.3}
              strokeWidth={0.35}
            />
            {(marked.has(i) || (reveal && isFetal)) && (
              <circle cx={c.x} cy={c.y} r={c.r + 1.2} fill="none" stroke={reveal && isFetal && !marked.has(i) ? 'hsl(0 72% 50%)' : 'hsl(150 60% 40%)'} strokeWidth={0.6} />
            )}
            <circle cx={c.x} cy={c.y} r={Math.max(c.r, 2.6)} fill="transparent" onClick={() => onMark(i)} style={{ cursor: 'pointer' }}>
              <title>{`${isFetal ? 'Darkly staining fetal cell' : isF ? 'Faintly staining maternal F cell' : 'Adult ghost cell'} at ${c.x}, ${c.y}`}</title>
            </circle>
          </g>
        );
      })}
    </svg>
  );
}

function KbLab() {
  const [seed, setSeed] = useState(7);
  const [pct, setPct] = useState(1.2);
  const [pitfall, setPitfall] = useState<'none' | 'hpfh' | 'sickle'>('none');
  const [weight, setWeight] = useState(70);
  const [useWeight, setUseWeight] = useState(false);
  const [marked, setMarked] = useState<Set<number>>(new Set());
  const [reveal, setReveal] = useState(false);

  const cells = useMemo(() => kbField(seed, pct, 180, pitfall), [seed, pct, pitfall]);
  useEffect(() => { setMarked(new Set()); setReveal(false); }, [seed, pct, pitfall]);
  const trueFetal = cells.filter((c) => c.kind === 'fetal').length;
  const fCells = cells.filter((c) => c.kind === 'fcell').length;
  const mbv = useWeight ? maternalBloodVolume(weight) : 5000;
  const fmh = fmhFromPercent(pct, mbv);
  const bench = vialsClassic(fmh.wholeBloodMl);
  const label = vialsLabel(fmh.rbcMl);
  const band = bandForVials(bench.vials, mbv);
  const mark = (i: number) => setMarked((prev) => { const n = new Set(prev); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  const countedFetal = [...marked].filter((i) => cells[i]?.kind === 'fetal').length;
  const wrong = marked.size - countedFetal;

  return (
    <Frame id="kb-lab" title="Acid elution bench: count, convert, dose" sub="Click the darkly staining cells, then check your count. The field is generated from the seed, so the same seed always gives the same field." src={['hd-fmh', 'hd-rhogam']}>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <KbFieldDrawing cells={cells} marked={marked} onMark={mark} reveal={reveal} />
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-muted-foreground" aria-live="polite">Marked {marked.size}: {countedFetal} fetal{wrong > 0 ? `, ${wrong} not fetal` : ''}</span>
            <Button variant="outline" onClick={() => setReveal(!reveal)}>{reveal ? 'Hide answer' : `Check my count (${trueFetal} fetal in field)`}</Button>
            <Button variant="ghost" onClick={() => { setSeed((s) => (s % 97) + 13); }}><RotateCcw className="h-4 w-4" /> New field</Button>
          </div>
          {reveal && (
            <p className="mt-1 text-xs text-muted-foreground">
              {trueFetal} of {cells.length} cells are fetal, which is {((trueFetal / cells.length) * 100).toFixed(1)}% in this field. The laboratory counts at least 2000 cells for exactly this reason: one small field is not a percentage.
              {fCells > 0 && ` ${fCells} cells stain faintly: those are maternal F cells, and counting them as fetal is how the percentage is inflated.`}
            </p>
          )}
        </div>
        <div className="min-w-0 space-y-2.5">
          <Segmented label="Maternal red cell picture" value={pitfall} options={PITFALLS} onChange={setPitfall} />
          <Slider label="Reported fetal cells" value={pct} min={0} max={5} step={0.1} unit=" %" onChange={setPct} accent={`hsl(${HUE.rhig} 70% 50%)`} />
          <Toggle label="Use her weight instead of 5000 mL" on={useWeight} onChange={setUseWeight} hint="70 mL/kg" />
          {useWeight && <Slider label="Maternal weight" value={weight} min={40} max={160} unit=" kg" onChange={setWeight} />}
          <div className="rounded-xl border p-2 text-sm">
            <div className="mb-1 font-semibold">The calculation, step by step</div>
            <Row k="1. Blood volume">{mbv} mL{useWeight ? ` (70 mL/kg x ${weight} kg)` : ' (conventional estimate)'}</Row>
            <Row k="2. Fetal blood">{pct}% x {mbv} / 100 = <b>{fmh.wholeBloodMl} mL</b> whole blood, {fmh.rbcMl} mL red cells</Row>
            <Row k="3. Divide by 30">{fmh.wholeBloodMl} / 30 = {bench.raw.toFixed(2)} vials</Row>
            <Row k="4. Round">{bench.raw.toFixed(2)} rounds to {bench.rounded} ({(bench.raw - Math.floor(bench.raw)).toFixed(2)} is {bench.raw - Math.floor(bench.raw) < 0.5 ? 'under' : 'at or over'} 0.5)</Row>
            <Row k="5. Add one">{bench.rounded} + 1 = <b>{bench.vials} vial{bench.vials === 1 ? '' : 's'}</b> = {bench.vials * 300} micrograms</Row>
          </div>
          <Verdict tone={pitfall === 'none' ? 'ok' : 'warn'} title={`${bench.vials} vial${bench.vials === 1 ? '' : 's'} (${bench.vials * 300} micrograms) by the bench rule`}>
            The label calculation, 20 micrograms per mL of red cells, gives {label.micrograms} micrograms, so {label.vials} syringe{label.vials === 1 ? '' : 's'}: the extra vial in the bench rule is deliberate margin for a count made by eye.
            {' '}Any percentage from {band.lo}% up to just below {band.hi}% gives the same {bench.vials} vials.
            {pitfall === 'hpfh' && ' With hereditary persistence of fetal hemoglobin the acid elution overcounts: confirm by flow cytometry with anti-hemoglobin F before dosing from this number.'}
            {pitfall === 'sickle' && ' Maternal sickle trait and beta thalassemia raise hemoglobin F across many cells, so this percentage is likely inflated: confirm by flow cytometry.'}
          </Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 8. passive-anti-d ───────────────────────── */

function PassiveAntiD() {
  const [weeksSince, setWeeksSince] = useState(6);
  const [titerIdx, setTiterIdx] = useState(2);
  const [trend, setTrend] = useState<'falling' | 'static' | 'rising'>('static');
  const [vials, setVials] = useState(1);
  const titer = 2 ** titerIdx;
  const out = useMemo(() => passiveVerdict({ weeksSince, titer, trend, vials }), [weeksSince, titer, trend, vials]);
  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    for (let w = 0; w <= 26; w += 0.5) pts.push([w, passiveTiter(w, vials)]);
    return pts;
  }, [vials]);

  return (
    <Frame id="passive-anti-d" title="Passive or immune anti-D" sub="The decay curve is a schematic model of the described persistence; the verdict follows the published rule that no single draw can tell them apart." src={['hd-walhof', 'hd-akron']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Weeks since the dose" value={weeksSince} min={0} max={30} unit=" wk" onChange={setWeeksSince} accent={`hsl(${HUE.rhig} 70% 50%)`} />
          <Slider label="Vials given" value={vials} min={1} max={6} onChange={setVials} hint={`${vials * 300} micrograms`} />
          <Slider label="Anti-D titer now" value={titer} min={1} max={512} onChange={(v) => setTiterIdx(dilutionIndex(v))} hint={`1:${titer}`} accent={`hsl(${HUE.mother} 70% 50%)`} />
          <Segmented label="Compared with the previous sample" value={trend} options={[{ v: 'falling' as const, l: 'Falling' }, { v: 'static' as const, l: 'First or unchanged' }, { v: 'rising' as const, l: 'Rising' }]} onChange={setTrend} />
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Expected if passive" value={`1:${out.expected}`} />
            <Stat label="Measured" value={`1:${titer}`} tone={titer > out.expected * 2 ? 'hsl(0 72% 45%)' : undefined} />
          </div>
        </div>
        <div className="min-w-0 space-y-2">
          <Plot w={330} h={190} x={[0, 26]} y={[0, 18]} xLabel="Weeks since the dose" yLabel="Titer (reciprocal)" xTicks={[0, 8, 16, 26]} yTicks={[0, 4, 8, 16]} title="Expected decay of passive anti-D">
            {(sx, sy) => (
              <g>
                <path d={pathOf(curve, sx, sy)} fill="none" stroke={`hsl(${HUE.rhig} 70% 50%)`} strokeWidth={2.2} />
                <line x1={sx(0)} x2={sx(26)} y1={sy(16)} y2={sy(16)} stroke="hsl(0 72% 50%)" strokeDasharray="5 3" strokeWidth={1.6} />
                <text x={sx(13)} y={sy(17)} fontSize={9} textAnchor="middle" fill="hsl(0 72% 50%)">titer 16: treat as immune</text>
                <circle cx={sx(clamp(weeksSince, 0, 26))} cy={sy(clamp(titer, 0, 18))} r={4.5} fill={out.tone === 'ok' ? 'hsl(150 60% 38%)' : 'hsl(0 72% 45%)'} />
              </g>
            )}
          </Plot>
          <Verdict tone={out.tone} title={out.verdict}>{out.why}</Verdict>
          <div className="rounded-xl bg-muted/60 p-2.5 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">The published rule: </span>passive anti-D persists 3 to 4 months, up to 6 after large doses, and only 6% of samples attributed to immune globulin reached 3+. No serologic test on one draw separates them, so the report says what it is consistent with and the repeat settles it.
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 9. hpa-map ───────────────────────── */

const GP_POS: Record<string, { x: number; y: number; label: string }> = {
  'HPA-1a': { x: 96, y: 26, label: 'GPIIb/IIIa' },
  'HPA-4b': { x: 150, y: 20, label: 'GPIIb/IIIa' },
  'HPA-3a': { x: 204, y: 26, label: 'GPIIb/IIIa' },
  'HPA-5b': { x: 54, y: 40, label: 'GPIa/IIa' },
  'HPA-15b': { x: 252, y: 40, label: 'CD109' },
};

/** A platelet in section with its glycoprotein complexes, each carrying its polymorphic antigen. */
function PlateletDrawing({ selected, onSelect }: { selected: string; onSelect: (id: string) => void }) {
  return (
    <svg viewBox="0 0 320 128" className="h-auto w-full" role="img" aria-label="Platelet surface glycoproteins carrying the human platelet antigens">
      <title>{`Platelet surface with ${HPA_SYSTEMS.length} human platelet antigen systems; ${selected} selected`}</title>
      <ellipse cx={160} cy={92} rx={140} ry={34} fill={`hsl(${HUE.plt} 60% 50% / .18)`} stroke="currentColor" strokeOpacity={0.3} />
      <text x={160} y={118} fontSize={9} textAnchor="middle" fill="currentColor" className="text-muted-foreground">platelet cytoplasm</text>
      {HPA_SYSTEMS.map((s) => {
        const p = GP_POS[s.id] ?? { x: 160, y: 30, label: '' };
        const on = s.id === selected;
        return (
          <g key={s.id} transform={`translate(${p.x} 0)`}>
            <line x1={0} y1={62} x2={0} y2={p.y + 14} stroke="currentColor" strokeOpacity={0.45} strokeWidth={2} />
            <line x1={10} y1={62} x2={10} y2={p.y + 20} stroke="currentColor" strokeOpacity={0.3} strokeWidth={2} />
            <g transform={`translate(0 ${p.y})`}>
              <circle r={on ? 11 : 8} fill={`hsl(${HUE.plt} 65% ${on ? 42 : 58}%)`} stroke="currentColor" strokeOpacity={on ? 0.8 : 0.3} strokeWidth={on ? 1.4 : 0.8} className="transition-all duration-300" />
              <text x={0} y={-15} fontSize={8} textAnchor="middle" fill="currentColor" fontWeight={on ? 700 : 500}>{s.id}</text>
              <text x={0} y={30} fontSize={7} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{p.label}</text>
            </g>
            <circle cx={5} cy={p.y + 6} r={20} fill="transparent" onClick={() => onSelect(s.id)} style={{ cursor: 'pointer' }}>
              <title>{`Select ${s.id} on ${p.label}`}</title>
            </circle>
          </g>
        );
      })}
    </svg>
  );
}

function HpaMap() {
  const [sel, setSel] = useState('HPA-1a');
  const s = HPA_SYSTEMS.find((x) => x.id === sel) ?? HPA_SYSTEMS[0];
  return (
    <Frame id="hpa-map" title="The platelet surface: which antigen, which disease" sub="Each polymorphism sits on a glycoprotein complex. Which one matters depends on ancestry." src={['hd-fnait25', 'hd-kjaer17']}>
      <PlateletDrawing selected={sel} onSelect={setSel} />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {HPA_SYSTEMS.map((x) => (
          <button key={x.id} type="button" onClick={() => setSel(x.id)} aria-pressed={x.id === sel}
            className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition', x.id === sel ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>
            {x.id}
          </button>
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border p-2">
          <Row k="Glycoprotein">{s.glycoprotein}</Row>
          <Row k="Mother must be">{s.negPhenotype}</Row>
          <Row k="How common">{s.negFrequency}</Row>
          <Row k="Share of cases">{s.shareOfCases}</Row>
          <Row k="Severity">{s.severity}</Row>
          <Row k="Population">{s.population}</Row>
        </div>
        <div className="min-w-0 space-y-2">
          <Verdict tone={s.severity === 'severe' ? 'warn' : 'info'} title={`${s.id}: what it means in practice`}>{s.note}</Verdict>
          <div className="rounded-xl bg-muted/60 p-2.5 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">Arithmetic of a screening programme: </span>of 1000 pregnant women about 21 are HPA-1a negative, about 2 make anti-HPA-1a, and well under one has a severely affected baby. That ratio is why universal screening is not recommended: treating 55% of immunized women to prevent hemorrhage in 1.2% is judged too heavy a burden.
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 10. fnait-engine (showpiece) ───────────────────────── */

/** Platelet count against the two thresholds that matter. */
function PlateletBar({ plt, threshold }: { plt: number; threshold: number }) {
  const sx = (v: number) => 14 + (clamp(v, 0, 300) / 300) * 292;
  return (
    <svg viewBox="0 0 320 56" className="h-auto w-full" role="img" aria-label="Newborn platelet count against the transfusion threshold">
      <title>{`Platelet count ${Math.round(plt)} x10^9/L against a threshold of ${threshold} x10^9/L`}</title>
      <rect x={14} y={20} width={292} height={12} rx={6} fill="hsl(var(--muted))" />
      <rect x={14} y={20} width={sx(threshold) - 14} height={12} rx={6} fill="hsl(0 72% 50% / .25)" />
      <rect x={14} y={20} width={Math.max(2, sx(plt) - 14)} height={12} rx={6} fill={plt < threshold ? 'hsl(0 72% 48%)' : `hsl(${HUE.plt} 60% 48%)`} className="transition-all duration-500" />
      <line x1={sx(threshold)} x2={sx(threshold)} y1={14} y2={38} stroke="hsl(0 72% 50%)" strokeWidth={2} />
      <text x={sx(threshold)} y={50} fontSize={8} textAnchor="middle" fill="hsl(0 72% 50%)" fontWeight={700}>{threshold}</text>
      <text x={14} y={14} fontSize={8} fill="currentColor" className="text-muted-foreground">0</text>
      <text x={306} y={14} fontSize={8} textAnchor="end" fill="currentColor" className="text-muted-foreground">300 x10^9/L</text>
      <text x={Math.min(290, sx(plt))} y={50} fontSize={8} textAnchor="middle" fill="currentColor" fontWeight={700}>{Math.round(plt)}</text>
    </svg>
  );
}

function FnaitEngine() {
  const [plt, setPlt] = useState(18);
  const [mat, setMat] = useState(260);
  const [bleeding, setBleeding] = useState<'none' | 'petechiae' | 'major' | 'ich'>('petechiae');
  const [well, setWell] = useState(true);
  const [priorIch, setPriorIch] = useState(false);
  const [day, setDay] = useState(1);
  const [weight, setWeight] = useState(3.3);
  const out = useMemo(() => fnaitPlan({ platelets: plt, bleeding, maternalPlatelets: mat, priorIch, wellBaby: well, dayOfLife: day, weightKg: weight }), [plt, bleeding, mat, priorIch, well, day, weight]);

  return (
    <Frame id="fnait-engine" title="Newborn thrombocytopenia engine" sub="Count, bleeding, the mother's count and the history give the cause, the urgency, the product now, the product later and the imaging." src={['hd-fnait25', 'hd-ictmg', 'hd-burrows']}>
      <Presets
        items={[
          { l: 'Well first baby, 18, mother 260', v: { p: 18, m: 260, b: 'petechiae' as const, w: true, i: false, d: 1, kg: 3.3 } },
          { l: 'Previous sibling with hemorrhage, count 42', v: { p: 42, m: 250, b: 'none' as const, w: true, i: true, d: 1, kg: 3.4 } },
          { l: 'Mother with immune thrombocytopenia', v: { p: 44, m: 70, b: 'none' as const, w: true, i: false, d: 2, kg: 3.1 } },
          { l: 'Unwell, septic-looking baby', v: { p: 52, m: 240, b: 'none' as const, w: false, i: false, d: 3, kg: 2.6 } },
          { l: 'Hemorrhage on imaging', v: { p: 12, m: 265, b: 'ich' as const, w: true, i: false, d: 1, kg: 3.5 } },
        ]}
        onPick={(v) => { setPlt(v.p); setMat(v.m); setBleeding(v.b); setWell(v.w); setPriorIch(v.i); setDay(v.d); setWeight(v.kg); }}
      />
      <div className="mt-3"><PlateletBar plt={plt} threshold={out.threshold} /></div>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2.5">
          <Slider label="Newborn platelet count" value={plt} min={3} max={300} unit=" x10^9/L" onChange={setPlt} accent={`hsl(${HUE.plt} 60% 50%)`} />
          <Slider label="Maternal platelet count" value={mat} min={10} max={400} unit=" x10^9/L" onChange={setMat} hint={mat < 150 ? 'thrombocytopenic mother: think maternal immune thrombocytopenia' : 'normal maternal count'} accent={`hsl(${HUE.mother} 70% 50%)`} />
          <Segmented label="Bleeding" value={bleeding} options={[{ v: 'none' as const, l: 'None' }, { v: 'petechiae' as const, l: 'Petechiae' }, { v: 'major' as const, l: 'Major' }, { v: 'ich' as const, l: 'Intracranial' }]} onChange={setBleeding} />
          <Toggle label="Otherwise well baby" on={well} onChange={setWell} hint="Unwell points to sepsis, asphyxia or placental insufficiency" />
          <Toggle label="Previous pregnancy with intracranial hemorrhage" on={priorIch} onChange={setPriorIch} hint="Raises the threshold to 50 x10^9/L" />
          <Slider label="Day of life" value={day} min={0} max={14} unit=" d" onChange={setDay} />
          <Slider label="Birth weight" value={weight} min={0.6} max={5} step={0.1} unit=" kg" onChange={setWeight} />
        </div>
        <div className="min-w-0 space-y-2">
          <Verdict tone={out.urgency} title={out.cause}>{out.causeWhy}</Verdict>
          <div className="rounded-xl border p-2">
            <Row k="Threshold">{out.threshold} x10^9/L ({out.threshold}000/microlitre){priorIch || bleeding !== 'none' ? ', raised' : ''}</Row>
            <Row k="Transfuse now?">{out.transfuse ? 'Yes' : 'No'}</Row>
            <Row k="Product now">{out.productNow}</Row>
            <Row k="Product later">{out.productLater}</Row>
            <Row k="Immunoglobulin">{out.ivig}</Row>
            <Row k="Imaging">{out.imaging}</Row>
            <Row k="Family testing">{out.family}</Row>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 11. next-pregnancy ───────────────────────── */

function NextPregnancy() {
  const [priorIch, setPriorIch] = useState(true);
  const [zyg, setZyg] = useState<Zygosity>('heterozygous');
  const [fetalTyped, setFetalTyped] = useState<FetalAntigen>('unknown');
  const [weeks, setWeeks] = useState(9);
  const out = useMemo(() => nextPregnancy({ priorIch, zygosity: zyg, weeks, fetalTyped }), [priorIch, zyg, weeks, fetalTyped]);
  const bars = [
    { l: 'Fetus carries the antigen', v: out.antigenRisk * 100, hue: HUE.plt },
    { l: 'Severe thrombocytopenia recurs', v: out.severeRecurrence, hue: HUE.warn },
    { l: 'Intracranial hemorrhage, untreated', v: out.ichRecurrence, hue: 0 },
  ];
  return (
    <Frame id="next-pregnancy" title="The next pregnancy: risk and plan" sub="Paternal zygosity sets whether the fetus is at risk at all; the previous child's outcome sets how hard the plan has to be." src={['hd-fnait25', 'hd-ictmg']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-3">
          <Toggle label="Previous child had an intracranial hemorrhage" on={priorIch} onChange={setPriorIch} />
          <Segmented label="Father, for the implicated antigen" value={zyg} options={[{ v: 'homozygous' as Zygosity, l: 'Homozygous' }, { v: 'heterozygous' as Zygosity, l: 'Heterozygous' }, { v: 'negative' as Zygosity, l: 'Antigen-negative' }, { v: 'unknown' as Zygosity, l: 'Unknown' }]} onChange={setZyg} />
          <Segmented label="Fetal HPA typing" value={fetalTyped} options={[{ v: 'unknown' as FetalAntigen, l: 'Not done' }, { v: 'pos' as FetalAntigen, l: 'Antigen-positive' }, { v: 'neg' as FetalAntigen, l: 'Antigen-negative' }]} onChange={setFetalTyped} />
          <Slider label="Gestation now" value={weeks} min={4} max={38} unit=" wk" onChange={setWeeks} accent={`hsl(${HUE.fetus} 70% 50%)`} />
          <div className="space-y-2">
            {bars.map((b) => (
              <div key={b.l}>
                <div className="flex items-baseline justify-between text-xs"><span>{b.l}</span><span className="font-semibold tabular-nums">{Math.round(b.v * 10) / 10}%</span></div>
                <div className="mt-0.5 h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${clamp(b.v, 0, 100)}%`, background: `hsl(${b.hue} 70% 48%)` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="min-w-0 space-y-2">
          <Verdict tone={out.antigenRisk === 0 ? 'ok' : priorIch ? 'stop' : 'warn'} title={out.plan}>{out.typing}</Verdict>
          <div className="rounded-xl border p-2">
            <Row k="Hemorrhage risk">{out.ichRange}</Row>
            <Row k="Invasive tests">{out.invasive}</Row>
            <Row k="Delivery">{out.delivery}</Row>
            <Row k="Why start early">54% of hemorrhages in one series happened before 28 weeks, and the first-born was affected in about 60% of hemorrhage cases</Row>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── tool map ───────────────────────── */

export const TOOLS_HDFN: Record<string, () => ReactElement> = {
  'placenta-lab': () => <PlacentaLab />,
  'hdfn-pathway': () => <HdfnPathway />,
  'cord-workup': () => <CordWorkup />,
  'abo-setup': () => <AboSetup />,
  'rhig-decider': () => <RhigDecider />,
  'rosette': () => <RosetteTool />,
  'kb-lab': () => <KbLab />,
  'passive-anti-d': () => <PassiveAntiD />,
  'hpa-map': () => <HpaMap />,
  'fnait-engine': () => <FnaitEngine />,
  'next-pregnancy': () => <NextPregnancy />,
};
