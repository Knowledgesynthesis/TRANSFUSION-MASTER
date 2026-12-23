/* eslint-disable react-refresh/only-export-components -- this file is a tool registry: it exports TOOLS_IMM alongside the tool components. */
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import * as I from '@/lib/clinical/imm';
import { Frame, Stat } from './Frame';
import { Tree } from './Kit';

const RED = 'hsl(2 70% 48%)';
const PLASMA = 'hsl(45 80% 55%)';
const BLUE = 'hsl(212 65% 50%)';
const GREEN = 'hsl(150 50% 40%)';
const VIOLET = 'hsl(280 55% 52%)';
const PINK = 'hsl(330 65% 52%)';

/** Deterministic 0-1 from an integer seed. */
const rnd = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

/** A drawn red cell, flat or as a sphere. */
function Cell({ x, y, r = 5, spherocyte = false, lysed = false, coat }: { x: number; y: number; r?: number; spherocyte?: boolean; lysed?: boolean; coat?: 'igg' | 'c3' | 'igm' | 'none' }) {
  if (lysed) {
    return (
      <g>
        <circle cx={x} cy={y} r={r} fill="none" stroke={RED} strokeOpacity={0.5} strokeDasharray="2 2" />
        {[0, 1, 2, 3].map((k) => (
          <circle key={k} cx={x + (rnd(k + x) - 0.5) * r * 3} cy={y + (rnd(k + y + 9) - 0.5) * r * 3} r={1.3} fill={RED} fillOpacity={0.8} />
        ))}
      </g>
    );
  }
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={RED} fillOpacity={spherocyte ? 0.95 : 0.75} />
      {!spherocyte && <circle cx={x} cy={y} r={r * 0.45} fill="hsl(2 60% 30%)" fillOpacity={0.35} />}
      {coat === 'igg' && [0, 1, 2].map((k) => <AbY key={k} x={x + Math.cos((k * 2.1) + 0.4) * r} y={y + Math.sin((k * 2.1) + 0.4) * r} s={0.75} color={BLUE} />)}
      {coat === 'igm' && <AbStar x={x} y={y - r - 3} color={VIOLET} />}
      {coat === 'c3' && [0, 1, 2, 3].map((k) => <circle key={k} cx={x + Math.cos(k * 1.6) * r} cy={y + Math.sin(k * 1.6) * r} r={1.8} fill={GREEN} />)}
    </g>
  );
}

/** IgG drawn as a Y. */
function AbY({ x, y, s = 1, color = BLUE }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke={color} strokeWidth={1.6} fill="none" strokeLinecap="round">
      <line x1={0} y1={0} x2={0} y2={-4} />
      <line x1={0} y1={-4} x2={-3} y2={-7.5} />
      <line x1={0} y1={-4} x2={3} y2={-7.5} />
    </g>
  );
}

/** IgM drawn as a pentamer. */
function AbStar({ x, y, color = VIOLET }: { x: number; y: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={color} strokeWidth={1.4} fill="none">
      <circle cx={0} cy={0} r={2.2} fill={color} fillOpacity={0.25} />
      {[0, 1, 2, 3, 4].map((k) => {
        const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
        return <line key={k} x1={Math.cos(a) * 2.2} y1={Math.sin(a) * 2.2} x2={Math.cos(a) * 6} y2={Math.sin(a) * 6} strokeLinecap="round" />;
      })}
    </g>
  );
}

/* ═══════════════════════ 1. hemolysis-lab ═══════════════════════ */

type Preset = { label: string; cls: I.AbClass; amount: number; thermalC: number; sitesK: number; hint: string };
const HEM_PRESETS: Preset[] = [
  { label: 'ABO mismatch', cls: 'IgM', amount: 10, thermalC: 37, sitesK: 800, hint: 'Anti-A or anti-B: IgM, works at 37 C, hundreds of thousands of sites per cell' },
  { label: 'Anti-Jka, restimulated', cls: 'IgG3', amount: 7, thermalC: 37, sitesK: 14, hint: 'Kidd: complement fixing IgG, few sites, and the classic delayed reaction' },
  { label: 'Anti-D, delayed', cls: 'IgG1', amount: 6, thermalC: 37, sitesK: 15, hint: 'Rh antibodies rarely fix complement: splenic clearance, no hemoglobinuria' },
  { label: 'Cold agglutinin', cls: 'IgM', amount: 8, thermalC: 31, sitesK: 500, hint: 'High titre IgM that only binds below 31 C: C3b and the liver' },
];

function HemolysisLab(): ReactElement {
  const [p, setP] = useState(0);
  const base = HEM_PRESETS[p];
  const [cls, setCls] = useState<I.AbClass>(base.cls);
  const [amount, setAmount] = useState(base.amount);
  const [thermalC, setThermalC] = useState(base.thermalC);
  const [sitesK, setSitesK] = useState(base.sitesK);
  const [weight, setWeight] = useState(70);
  const [marker, setMarker] = useState<'plasmaHb' | 'hapto' | 'ldh' | 'bili'>('plasmaHb');
  const [playing, setPlaying] = useState(false);
  const [hour, setHour] = useState(72);
  const raf = useRef(0);

  const out = useMemo(() => I.hemolysis({ cls, amount, thermalC, sitesK, weightKg: weight, volumeMl: 200 }), [cls, amount, thermalC, sitesK, weight]);
  const pts = useMemo(() => I.markers(out, weight, 72, 1), [out, weight]);

  useEffect(() => {
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) setPlaying(false);
  }, []);
  useEffect(() => {
    if (!playing) return undefined;
    let last = performance.now();
    const loop = (now: number) => {
      if (!document.hidden) {
        const dt = (now - last) / 1000;
        setHour((h) => (h >= 72 ? 0 : Math.min(72, h + dt * 12)));
      }
      last = now;
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [playing]);

  const apply = (k: number) => {
    const q = HEM_PRESETS[k];
    setP(k); setCls(q.cls); setAmount(q.amount); setThermalC(q.thermalC); setSitesK(q.sitesK);
  };

  const at = pts[Math.min(pts.length - 1, Math.max(0, Math.round(hour)))] ?? pts[0];
  const peak = pts.reduce((m, q) => Math.max(m, q[marker]), 0);
  const MARK: Record<typeof marker, { label: string; unit: string; color: string; ref: string; max: number }> = {
    plasmaHb: { label: 'Plasma free hemoglobin', unit: ' mg/dL', color: RED, ref: 'Haptoglobin is used up between 50 and 200 mg/dL; above that hemoglobin reaches the urine', max: Math.max(60, peak * 1.2) },
    hapto: { label: 'Haptoglobin', unit: ' mg/dL', color: PLASMA, ref: 'Adult reference 30-200 mg/dL. Falls in intravascular AND extravascular hemolysis, and is the last marker to come back', max: 110 },
    ldh: { label: 'LDH', unit: ' U/L', color: BLUE, ref: 'Intravascular hemolysis runs 4-5 times the upper limit; extravascular only slightly raised', max: Math.max(400, peak * 1.15) },
    bili: { label: 'Unconjugated bilirubin', unit: ' mg/dL', color: PLASMA, ref: 'Hemolysis alone rarely passes 4 mg/dL: above that look at the liver', max: Math.max(2, peak * 1.2) },
  };
  const m = MARK[marker];
  const ivCells = Math.round(out.ivShare * 8);

  return (
    <Frame id="hemolysis-lab" title="How a red cell dies" sub="Pick the antibody, then watch where the cells go and what the laboratory sees over 72 hours" src={['im-flegel', 'im-vidarsson', 'im-barcellini-mark', 'im-smith']}>
      <div className="mb-3 flex flex-wrap gap-1">
        {HEM_PRESETS.map((q, k) => (
          <button key={q.label} type="button" onClick={() => apply(k)} aria-pressed={p === k}
            className={cn('min-w-0 flex-1 rounded-xl border px-2 py-1.5 text-xs font-medium transition', p === k ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>
            {q.label}
          </button>
        ))}
      </div>
      <p className="mb-3 text-xs text-muted-foreground">{base.hint}</p>

      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented label="Antibody class" value={cls} onChange={setCls}
          options={[{ v: 'IgM' as const, l: 'IgM' }, { v: 'IgG1' as const, l: 'IgG1' }, { v: 'IgG2' as const, l: 'IgG2' }, { v: 'IgG3' as const, l: 'IgG3' }, { v: 'IgG4' as const, l: 'IgG4' }]} />
        <Slider label="Amount on the cell" value={amount} min={0} max={10} step={1} onChange={setAmount} hint="1 = a trace, 10 = titre 1024 and above" accent={PINK} />
        <Slider label="Thermal amplitude" value={thermalC} min={20} max={37} step={1} unit=" °C" onChange={setThermalC} hint="Highest temperature at which it still binds" accent={BLUE} />
        <Slider label="Antigen sites per cell" value={sitesK} min={5} max={900} step={5} unit="k" onChange={setSitesK} hint="Rh and Kidd: tens of thousands. ABO: hundreds of thousands" accent={VIOLET} />
        <Slider label="Patient weight" value={weight} min={3} max={100} step={1} unit=" kg" onChange={setWeight} hint="Sets the extravascular ceiling and the plasma volume" accent={GREEN} />
        <div className="flex items-end gap-2">
          <Button variant="outline" onClick={() => setPlaying((v) => !v)} aria-label={playing ? 'Pause the clock' : 'Run the clock'}>
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{playing ? 'Pause' : 'Run 72 h'}
          </Button>
          <Slider label="Hour" value={Math.round(hour)} min={0} max={72} step={1} unit=" h" onChange={(v) => { setPlaying(false); setHour(v); }} />
        </div>
      </div>

      <svg viewBox="0 0 340 170" className="mt-3 h-auto w-full" role="img" aria-label="Vessel with complement attack on the left, spleen and liver macrophages on the right">
        <title>{`${out.label}: ${out.ivRate.toFixed(0)} mL/h lysed in the vessel, ${out.evRate.toFixed(1)} mL/h cleared by macrophages`}</title>
        <g className="text-muted-foreground" fontSize={8.5}>
          {/* vessel */}
          <rect x={4} y={22} width={168} height={52} rx={10} fill="hsl(2 60% 50% / .07)" stroke="currentColor" strokeOpacity={0.3} />
          <text x={4} y={16} fill="currentColor" className="font-semibold">In the vessel: complement</text>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
            const x = 20 + k * 19;
            const lysed = k < ivCells;
            return (
              <g key={k}>
                <Cell x={x} y={48} r={6} lysed={lysed} coat={cls === 'IgM' ? 'igm' : out.opsonin > 0.1 ? 'c3' : 'igg'} />
                {lysed && <text x={x - 6} y={70} fill={RED} fontSize={7}>lysed</text>}
              </g>
            );
          })}
          {out.mac > 0 && (
            <g>
              <text x={176} y={34} fill="currentColor">C1 → C4b2a → C3b → C5b-9</text>
              <text x={176} y={46} fill={RED} className="font-semibold">Membrane attack complex: pores</text>
              <text x={176} y={58} fill="currentColor">Free hemoglobin into plasma</text>
            </g>
          )}
          {out.mac === 0 && out.opsonin > 0.05 && (
            <g>
              <text x={176} y={34} fill="currentColor">C1 → C4b2a → C3b, then stop</text>
              <text x={176} y={46} fill={GREEN} className="font-semibold">CD55 and CD59 hold the cascade</text>
              <text x={176} y={58} fill="currentColor">C3b-coated cells go to the liver</text>
            </g>
          )}
          {out.mac === 0 && out.opsonin <= 0.05 && <text x={176} y={40} fill="currentColor">No usable complement signal</text>}

          {/* spleen and liver */}
          <rect x={4} y={88} width={332} height={74} rx={10} fill="hsl(280 50% 50% / .07)" stroke="currentColor" strokeOpacity={0.3} />
          <text x={8} y={100} fill="currentColor" className="font-semibold">Spleen (IgG Fc) and liver (C3b): ceiling {out.resCap.toFixed(1)} mL/h</text>
          {/* macrophage */}
          <g transform="translate(40 130)">
            <circle cx={0} cy={0} r={18} fill={VIOLET} fillOpacity={0.2} stroke={VIOLET} />
            <circle cx={-4} cy={-3} r={6} fill={VIOLET} fillOpacity={0.45} />
            <text x={-16} y={30} fill="currentColor" fontSize={8}>macrophage</text>
            {[0, 1, 2, 3, 4, 5].map((k) => {
              const a = (k / 6) * Math.PI * 2;
              return <line key={k} x1={Math.cos(a) * 18} y1={Math.sin(a) * 18} x2={Math.cos(a) * 24} y2={Math.sin(a) * 24} stroke={VIOLET} strokeWidth={2} strokeLinecap="round" />;
            })}
          </g>
          <Cell x={78} y={124} r={6} coat={cls === 'IgM' ? 'c3' : 'igg'} />
          <text x={92} y={118} fill="currentColor">bitten</text>
          <path d="M104 124 L118 124" stroke="currentColor" strokeOpacity={0.5} />
          <Cell x={130} y={124} r={5} spherocyte />
          <text x={120} y={142} fill="currentColor">spherocyte</text>
          <path d="M142 124 L156 124" stroke="currentColor" strokeOpacity={0.5} />
          <text x={162} y={120} fill="currentColor">then eaten whole: no free hemoglobin,</text>
          <text x={162} y={132} fill="currentColor">bilirubin and LDH rise, haptoglobin still falls</text>
        </g>
      </svg>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Intravascular" value={`${out.ivRate.toFixed(0)} mL/h`} tone={RED} />
        <Stat label="Extravascular" value={`${out.evRate.toFixed(1)} mL/h`} tone={VIOLET} />
        <Stat label="200 mL cleared in" value={Number.isFinite(out.hours) ? `${out.hours.toFixed(1)} h` : 'not cleared'} />
        <Stat label="Urine now" value={at.urine === 2 ? 'Hemoglobinuria' : at.urine === 1 ? 'Pink plasma' : 'Clear'} tone={at.urine ? RED : undefined} />
      </div>

      <div className="mt-3">
        <Segmented label="Marker" value={marker} onChange={setMarker}
          options={[{ v: 'plasmaHb' as const, l: 'Free Hb' }, { v: 'hapto' as const, l: 'Haptoglobin' }, { v: 'ldh' as const, l: 'LDH' }, { v: 'bili' as const, l: 'Bilirubin' }]} />
      </div>
      <Plot w={360} h={190} x={[0, 72]} y={[0, m.max]} xLabel="hours" yLabel={`${m.label}${m.unit}`} xTicks={[0, 12, 24, 36, 48, 60, 72]} yTicks={[0, m.max / 2, m.max]} title={`${m.label} over 72 hours`}>
        {(sx, sy) => (
          <g>
            {marker === 'plasmaHb' && (
              <rect x={sx(0)} y={sy(Math.min(m.max, I.HP_BAND[1]))} width={sx(72) - sx(0)} height={Math.max(0, sy(I.HP_BAND[0]) - sy(Math.min(m.max, I.HP_BAND[1])))} fill={PLASMA} fillOpacity={0.18} />
            )}
            <path d={pathOf(pts.map((q) => [q.t, q[marker]]), sx, sy)} fill="none" stroke={m.color} strokeWidth={2.2} />
            <line x1={sx(Math.round(hour))} x2={sx(Math.round(hour))} y1={sy(0)} y2={sy(m.max)} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="3 3" />
            <circle cx={sx(Math.round(hour))} cy={sy(at[marker])} r={3.5} fill={m.color} />
          </g>
        )}
      </Plot>
      <p className="text-xs text-muted-foreground">{m.ref}. At hour {Math.round(hour)}: {at[marker]}{m.unit}.</p>

      <div className="mt-3">
        <Verdict tone={out.pattern === 'intravascular' ? 'stop' : out.pattern === 'mixed' ? 'warn' : out.pattern === 'none' ? 'info' : 'warn'} title={out.label}>
          <ul className="list-disc space-y-1 pl-4">{out.why.map((w) => <li key={w}>{w}</li>)}</ul>
        </Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Rates and ceilings are the published ones. The marker curves are a teaching model built on them, not a validated pharmacokinetic model.
      </p>
    </Frame>
  );
}

/* ═══════════════════════ 2. titer-lab ═══════════════════════ */

const TITRE_SETS: { label: string; row: I.GradeKey[]; prev: I.GradeKey[]; note: string }[] = [
  { label: 'Anti-D in pregnancy', row: ['4+', '3+', '3+', '2+', '1+', 'w', '0', '0', '0', '0'], prev: ['4+', '3+', '2+', '1+', 'w', '0', '0', '0', '0', '0'], note: 'Current sample against the frozen sample from four weeks ago, run side by side in the same session.' },
  { label: 'Real rise', row: ['4+', '4+', '3+', '3+', '2+', '2+', '1+', 'w', '0', '0'], prev: ['4+', '3+', '2+', '1+', 'w', '0', '0', '0', '0', '0'], note: 'Two doubling dilutions apart: this is a change, not technique.' },
  { label: 'Cold agglutinin at 4 °C', row: ['4+', '4+', '4+', '3+', '3+', '2+', '2+', '1+', '1+', 'w'], prev: ['0', '0', '0', '0', '0', '0', '0', '0', '0', '0'], note: 'A titre of 64 or more at 4 C belongs to the cold agglutinin disease definition. It says nothing about thermal amplitude.' },
  { label: 'Prozone', row: ['w', '1+', '3+', '4+', '3+', '2+', '1+', '0', '0', '0'], prev: ['w', '1+', '3+', '4+', '3+', '2+', '1+', '0', '0', '0'], note: 'Weak neat, strongest at 1 in 8: antibody excess. Read the whole row before you call a sample negative.' },
];

function gradeFill(g: I.GradeKey) {
  const s = I.GRADE_SCORE[g];
  if (g === 'H') return 'hsl(2 75% 45%)';
  return s === 0 ? 'hsl(0 0% 50% / .25)' : `hsl(330 65% ${62 - s * 2}%)`;
}

/** One drawn tube with a graded button at the bottom. */
function TubeGlyph({ grade, x, label }: { grade: I.GradeKey; x: number; label: string }) {
  const s = I.GRADE_SCORE[grade];
  const clumps = grade === 'H' ? 0 : s === 0 ? 0 : s <= 2 ? 7 : s <= 5 ? 5 : s <= 8 ? 3 : s <= 10 ? 2 : 1;
  const r = s <= 5 ? 2.2 : s <= 8 ? 3.4 : s <= 10 ? 4.6 : 6.5;
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M0 4 L0 40 Q0 50 8 50 Q16 50 16 40 L16 4 Z" fill={grade === 'H' ? 'hsl(2 75% 45% / .35)' : 'hsl(210 40% 70% / .18)'} stroke="currentColor" strokeOpacity={0.35} />
      {s === 0 && grade !== 'H' && <ellipse cx={8} cy={44} rx={6} ry={3.4} fill={RED} fillOpacity={0.75} />}
      {grade === 'mf' && <ellipse cx={8} cy={44} rx={6} ry={3.4} fill={RED} fillOpacity={0.5} />}
      {Array.from({ length: clumps }).map((_, k) => (
        <circle key={k} cx={8 + (rnd(k + x) - 0.5) * (clumps > 2 ? 8 : 3)} cy={34 - k * (clumps > 4 ? 4 : 7) + (clumps === 1 ? 8 : 0)} r={r} fill={gradeFill(grade)} />
      ))}
      <text x={8} y={60} textAnchor="middle" fontSize={8} fill="currentColor">{label}</text>
      <text x={8} y={70} textAnchor="middle" fontSize={8.5} fill="currentColor" className="font-semibold">{grade}</text>
    </g>
  );
}

function TitreRow({ row, onTap, idLabel }: { row: I.GradeKey[]; onTap?: (i: number) => void; idLabel: string }) {
  const read = I.readTitre(row);
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${row.length * 24 + 8} 78`} className="h-auto w-full min-w-[320px]" role="img" aria-label={`${idLabel}: titre ${read.titer}`}>
        <title>{`${idLabel}: titre ${read.titer}, score ${read.score}`}</title>
        <g className="text-muted-foreground">
          {row.map((g, i) => <TubeGlyph key={`${idLabel}-${i}`} grade={g} x={4 + i * 24} label={`1:${I.dilutionAt(i)}`} />)}
          {read.endpoint >= 0 && <rect x={2 + read.endpoint * 24} y={2} width={20} height={52} rx={6} fill="none" stroke={PINK} strokeWidth={2} />}
        </g>
      </svg>
      {onTap && (
        <div className="mt-1 flex min-w-[320px] gap-1">
          {row.map((g, i) => (
            <button key={`b-${i}`} type="button" onClick={() => onTap(i)} style={{ width: 24 }}
              className="rounded-md border py-0.5 text-[10px] hover:bg-muted"
              aria-label={`Tube ${i + 1}, dilution 1 in ${I.dilutionAt(i)}, currently ${g}. Tap to change.`}>
              {g}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function TiterLab(): ReactElement {
  const [set, setSet] = useState(0);
  const [row, setRow] = useState<I.GradeKey[]>(TITRE_SETS[0].row);
  const [prev, setPrev] = useState<I.GradeKey[]>(TITRE_SETS[0].prev);
  const [parallel, setParallel] = useState(true);
  const cur = I.readTitre(row);
  const old = I.readTitre(prev);
  const steps = I.dilutionSteps(old.titer, cur.titer);
  const real = I.titreChangeReal(old.titer, cur.titer);
  const cycle = (which: 'cur' | 'prev') => (i: number) => {
    const next = [...(which === 'cur' ? row : prev)];
    const order = I.TITRE_GRADES;
    next[i] = order[(order.indexOf(next[i] as I.GradeKey) + 1) % order.length];
    (which === 'cur' ? setRow : setPrev)(next);
  };
  const load = (k: number) => { setSet(k); setRow(TITRE_SETS[k].row); setPrev(TITRE_SETS[k].prev); };

  return (
    <Frame id="titer-lab" title="Titration bench" sub="Read the endpoint, add up the score, and decide whether a change is real" src={['im-titre', 'im-grades', 'im-ualberta']}>
      <div className="mb-3 flex flex-wrap gap-1">
        {TITRE_SETS.map((q, k) => (
          <button key={q.label} type="button" onClick={() => load(k)} aria-pressed={set === k}
            className={cn('min-w-0 flex-1 rounded-xl border px-2 py-1.5 text-xs font-medium transition', set === k ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>{q.label}</button>
        ))}
      </div>
      <div className="mb-1 text-sm font-semibold">Current sample — tap a tube to regrade it</div>
      <TitreRow row={row} onTap={cycle('cur')} idLabel="Current sample" />
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Stat label="Titre" value={cur.titer === 0 ? 'none' : cur.titer} tone={PINK} />
        <Stat label="Score" value={cur.score} />
        <Stat label="Endpoint tube" value={cur.endpoint < 0 ? '-' : `1:${I.dilutionAt(cur.endpoint)}`} />
      </div>
      <div className="mt-4 mb-1 text-sm font-semibold">Previous sample, thawed and run in the same session</div>
      <TitreRow row={prev} onTap={cycle('prev')} idLabel="Previous sample" />
      <div className="mt-2">
        <Toggle label="Both samples run in parallel, same technologist, same reagent lot" on={parallel} onChange={setParallel} hint="Without parallel testing a one-tube difference means nothing" />
      </div>
      <div className="mt-3">
        <Verdict tone={!parallel ? 'info' : real ? 'stop' : 'ok'} title={!parallel ? 'Cannot compare' : real ? `Real change: ${steps} doubling dilutions` : `No real change: ${steps} dilution${steps === 1 ? '' : 's'}`}>
          {!parallel
            ? 'Run the thawed previous sample beside the current one. Titres move one tube on technique and reader alone, so a comparison against a number written in an old report is not a comparison.'
            : real
              ? `${old.titer} to ${cur.titer}. Two or more dilutions is the accepted threshold for a real rise; the score moved from ${old.score} to ${cur.score}, which supports it.`
              : `${old.titer} to ${cur.titer}. One dilution sits inside normal technique variation. The score (${old.score} against ${cur.score}) is the tie-breaker when the endpoint tube is borderline.`}
        </Verdict>
      </div>
      {cur.prozone && <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">Prozone in the current row: the neat tube is weaker than a dilution further along. Antibody excess can hide a strong antibody in the undiluted tube.</p>}
      <p className="mt-2 text-xs text-muted-foreground">{TITRE_SETS[set].note} The titre is the reciprocal of the highest dilution still giving 1+, reported as a bare number.</p>
    </Frame>
  );
}

/* ═══════════════════════ 3. anamnestic-curve ═══════════════════════ */

function AnamnesticCurve(): ReactElement {
  const [secondDay, setSecondDay] = useState(240);
  const [halfLifeDays, setHalfLife] = useState(45);
  const [peak1, setPeak1] = useState(64);
  const [screenDay, setScreenDay] = useState(230);
  const cfg: I.AbCurveIn = useMemo(() => ({ ...I.AB_DEFAULT, secondDay, halfLifeDays, peak1 }), [secondDay, halfLifeDays, peak1]);
  const days = useMemo(() => Array.from({ length: 121 }, (_, k) => k * 6), []);
  const lg = (v: number) => (v <= 1 ? 0 : Math.log2(v));
  const pts = useMemo(() => days.map((d) => [d, lg(I.abLevel(d, cfg))] as [number, number]), [days, cfg]);
  const lost = I.dayLostFromView(cfg, 40);
  const atScreen = I.abLevel(screenDay, cfg);
  const visible = atScreen >= cfg.limit;
  const restimulated = screenDay >= secondDay;

  return (
    <Frame id="anamnestic-curve" title="Primary, evanescence, anamnestic" sub="Move the second transfusion and see when the screen misses the antibody that is about to cause a delayed reaction" src={['im-tormey', 'im-stack', 'im-lifeblood', 'im-cfr606']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Second transfusion on day" value={secondDay} min={60} max={700} step={10} onChange={setSecondDay} accent={PINK} />
        <Slider label="Antibody half-life" value={halfLifeDays} min={10} max={180} step={5} unit=" d" onChange={setHalfLife} hint="Kidd antibodies fade fastest: about half of Jka and Jkb go" accent={BLUE} />
        <Slider label="Primary peak titre" value={peak1} min={4} max={256} step={4} onChange={setPeak1} accent={VIOLET} />
        <Slider label="Antibody screen drawn on day" value={screenDay} min={0} max={700} step={5} onChange={setScreenDay} accent={GREEN} />
      </div>
      <Plot w={360} h={210} x={[0, 720]} y={[0, 11]} xLabel="days from the first transfusion" yLabel="titre, doubling dilutions" xTicks={[0, 120, 240, 360, 480, 600, 720]} yTicks={[0, 2, 4, 6, 8, 10]} title="Antibody strength against the detection limit of the screen">
        {(sx, sy) => (
          <g>
            <rect x={sx(0)} y={sy(1)} width={sx(720) - sx(0)} height={Math.max(0, sy(0) - sy(1))} fill="hsl(0 0% 50% / .18)" />
            <text x={sx(6)} y={sy(0.35)} fontSize={9} fill="currentColor" className="text-muted-foreground">below the screen&apos;s detection limit</text>
            <path d={pathOf(pts, sx, sy)} fill="none" stroke={PINK} strokeWidth={2.2} />
            <line x1={sx(0)} x2={sx(0)} y1={sy(0)} y2={sy(11)} stroke={RED} strokeOpacity={0.5} strokeDasharray="3 3" />
            <text x={sx(4)} y={sy(10.6)} fontSize={8.5} fill={RED}>first transfusion</text>
            <line x1={sx(secondDay)} x2={sx(secondDay)} y1={sy(0)} y2={sy(11)} stroke={RED} strokeOpacity={0.5} strokeDasharray="3 3" />
            <text x={sx(secondDay) + 3} y={sy(9.6)} fontSize={8.5} fill={RED}>second transfusion</text>
            <line x1={sx(screenDay)} x2={sx(screenDay)} y1={sy(0)} y2={sy(11)} stroke={GREEN} strokeWidth={1.6} />
            <circle cx={sx(screenDay)} cy={sy(lg(atScreen))} r={4} fill={GREEN} />
            <text x={sx(Math.min(screenDay, 640)) + 3} y={sy(1.2)} fontSize={8.5} fill={GREEN}>screen</text>
          </g>
        )}
      </Plot>
      <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Detectable from" value={`day ${I.AB_DEFAULT.firstDay + 14}`} />
        <Stat label="Falls out of view" value={`day ${lost}`} />
        <Stat label="Titre on screen day" value={atScreen < 1 ? 'not detected' : Math.round(atScreen)} tone={visible ? undefined : RED} />
        <Stat label="Sample age rule" value="< 3 days" />
      </div>
      <div className="mt-3">
        <Verdict tone={restimulated ? 'warn' : visible ? 'ok' : 'stop'}
          title={restimulated ? 'After the second transfusion: anamnestic response running' : visible ? 'The screen would catch it' : 'The screen is negative and the antibody is still there'}>
          {restimulated
            ? 'Re-exposure restimulates memory B cells and the titre climbs within 3 to 14 days. That is the delayed hemolytic transfusion reaction: 24 hours to 28 days after the transfusion, with a positive DAT, a rising LDH and a falling hemoglobin. Kidd, Duffy, Kell and MNS antibodies dominate the list.'
            : visible
              ? 'The antibody is above the detection limit on the day the sample was drawn, so the screen finds it, the panel names it and antigen-negative units are issued.'
              : 'Evanescence is why the antibody history matters more than today\'s screen. About a quarter of induced antibodies are undetectable within a month of first being found, half by six months and 60-70% by five years; modelled against real testing practice, only about a third of all alloantibodies are ever detected. A patient transfused or pregnant in the last 3 months needs a sample less than 3 days old, and a previously identified antibody is honoured for life whatever today\'s screen says.'}
        </Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Curve shapes are a teaching model fitted to published landmarks; the landmarks themselves (evanescence shares, detection rate, reaction window, sample rule) are sourced.</p>
    </Frame>
  );
}

/* ═══════════════════════ 4. ahg-bench ═══════════════════════ */

const BENCH_PRESETS: { label: string; v: Partial<I.BenchIn>; note: string }[] = [
  { label: 'DAT, warm AIHA', v: { test: 'DAT', method: 'tube', reagent: 'poly', washes: 4, checkCells: true, igg: 1400, c3d: 150, delayAfterWash: false }, note: 'Heavily IgG-coated cells: about 1400 molecules per cell, well above what the reagent reads.' },
  { label: 'DAT-negative AIHA', v: { test: 'DAT', method: 'tube', reagent: 'poly', washes: 4, checkCells: true, igg: 180, c3d: 20, delayAfterWash: false }, note: 'Hemolysis with about 180 IgG molecules per cell: real disease, negative routine DAT. Normal cells carry about 33.' },
  { label: 'Cold agglutinin disease', v: { test: 'DAT', method: 'tube', reagent: 'c3d', washes: 4, checkCells: true, igg: 15, c3d: 1600, delayAfterWash: false }, note: 'C3d only. Switch the reagent to anti-IgG and the same cells read negative: that is why monospecific testing is mandatory.' },
  { label: 'IAT, anti-Jka', v: { test: 'IAT', method: 'tube', reagent: 'igg', minutes: 30, tempC: 37, enhance: 'liss', washes: 4, checkCells: true, igg: 420, c3d: 0, delayAfterWash: false }, note: 'A weak Kidd antibody: it needs the full incubation and enhancement to show at all.' },
];

function GelColumn({ grade, x, label }: { grade: I.GradeKey; x: number; label: string }) {
  const s = I.GRADE_SCORE[grade];
  const top = 10;
  const bottom = 56;
  const band = grade === 'mf' ? -1 : s === 0 ? bottom : top + ((12 - s) / 12) * (bottom - top);
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x={0} y={6} width={16} height={54} rx={3} fill="hsl(210 40% 70% / .2)" stroke="currentColor" strokeOpacity={0.35} />
      <rect x={0} y={14} width={16} height={46} rx={3} fill="hsl(150 25% 55% / .25)" />
      {grade === 'mf' ? (
        <g>
          <rect x={2} y={top} width={12} height={4} rx={2} fill={gradeFill('2+')} />
          <ellipse cx={8} cy={bottom} rx={6} ry={3} fill={RED} fillOpacity={0.8} />
        </g>
      ) : s === 0 ? (
        <ellipse cx={8} cy={bottom} rx={6} ry={3} fill={RED} fillOpacity={0.8} />
      ) : (
        <rect x={2} y={band} width={12} height={s >= 10 ? 5 : 8} rx={2} fill={gradeFill(grade)} />
      )}
      <text x={8} y={70} textAnchor="middle" fontSize={8} fill="currentColor">{label}</text>
    </g>
  );
}

function AhgBench(): ReactElement {
  const [s, setS] = useState<I.BenchIn>({ test: 'DAT', method: 'tube', reagent: 'poly', minutes: 30, tempC: 37, enhance: 'none', washes: 4, checkCells: true, igg: 1400, c3d: 150, delayAfterWash: false });
  const [p, setP] = useState(0);
  const out = I.bench(s);
  const set = <K extends keyof I.BenchIn>(k: K, v: I.BenchIn[K]) => setS((q) => ({ ...q, [k]: v }));
  const load = (k: number) => { setP(k); setS((q) => ({ ...q, minutes: 30, tempC: 37, enhance: 'none', ...BENCH_PRESETS[k].v } as I.BenchIn)); };
  const washDots = Math.max(0, 4 - Math.min(4, s.washes));

  return (
    <Frame id="ahg-bench" title="Antiglobulin bench" sub="Run a DAT or an indirect test step by step, then break it on purpose and see which fault you caused" src={['im-ahg-insert', 'im-chaudhary', 'im-kalfa', 'im-jager']}>
      <div className="mb-3 flex flex-wrap gap-1">
        {BENCH_PRESETS.map((q, k) => (
          <button key={q.label} type="button" onClick={() => load(k)} aria-pressed={p === k}
            className={cn('min-w-0 flex-1 rounded-xl border px-2 py-1.5 text-xs font-medium transition', p === k ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>{q.label}</button>
        ))}
      </div>
      <p className="mb-3 text-xs text-muted-foreground">{BENCH_PRESETS[p].note}</p>

      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented label="Test" value={s.test} onChange={(v) => set('test', v)} options={[{ v: 'DAT' as const, l: 'DAT (cells already coated)' }, { v: 'IAT' as const, l: 'IAT (coat them first)' }]} />
        <Segmented label="Method" value={s.method} onChange={(v) => set('method', v)} options={[{ v: 'tube' as const, l: 'Tube' }, { v: 'gel' as const, l: 'Gel' }, { v: 'solid' as const, l: 'Solid phase' }]} />
        <Segmented label="Antiglobulin" value={s.reagent} onChange={(v) => set('reagent', v)} options={[{ v: 'poly' as const, l: 'Polyspecific' }, { v: 'igg' as const, l: 'Anti-IgG' }, { v: 'c3d' as const, l: 'Anti-C3d' }]} />
        <Segmented label="Enhancement (IAT only)" value={s.enhance} onChange={(v) => set('enhance', v)} options={[{ v: 'none' as const, l: 'Saline' }, { v: 'liss' as const, l: 'LISS' }, { v: 'peg' as const, l: 'PEG' }]} />
        {s.test === 'IAT' && <Slider label="Incubation" value={s.minutes} min={0} max={60} step={5} unit=" min" onChange={(v) => set('minutes', v)} hint="Saline needs 30-60 min; LISS or PEG 15" accent={BLUE} />}
        {s.test === 'IAT' && <Slider label="Temperature" value={s.tempC} min={20} max={37} step={1} unit=" °C" onChange={(v) => set('tempC', v)} accent={RED} />}
        <Slider label="Washes" value={s.washes} min={0} max={5} step={1} onChange={(v) => set('washes', v)} hint="The insert says 3-4 times with a large excess of saline" accent={GREEN} />
        <Slider label="IgG molecules per cell" value={s.igg} min={0} max={2000} step={20} onChange={(v) => set('igg', v)} hint="Normal cells about 33; tube reads from 100-500" accent={VIOLET} />
        <Slider label="C3d molecules per cell" value={s.c3d} min={0} max={2000} step={20} onChange={(v) => set('c3d', v)} accent={PINK} />
        <Toggle label="Check cells added to a negative test" on={s.checkCells} onChange={(v) => set('checkCells', v)} hint="IgG-coated cells prove the antiglobulin was active" />
        <Toggle label="Antiglobulin added late (phone call mid-test)" on={s.delayAfterWash} onChange={(v) => set('delayAfterWash', v)} hint="Washed cells shed low-affinity antibody" />
      </div>

      <svg viewBox="0 0 340 120" className="mt-3 h-auto w-full" role="img" aria-label={`Reaction tube reading ${out.grade}`}>
        <title>{`${s.test} by ${s.method}: ${out.grade}${out.valid ? '' : ', void'}`}</title>
        <g className="text-muted-foreground" fontSize={8.5}>
          <text x={4} y={10} fill="currentColor" className="font-semibold">{s.method === 'gel' ? 'Gel column' : 'Reaction tube'}</text>
          {s.method === 'gel'
            ? <g transform="translate(10 20)"><GelColumn grade={out.grade} x={0} label={out.grade} /></g>
            : <g transform="translate(10 20)"><TubeGlyph grade={out.grade} x={0} label="read" /></g>}
          {/* supernatant globulin */}
          {s.method !== 'gel' && Array.from({ length: washDots * 4 }).map((_, k) => (
            <AbY key={k} x={44 + (k % 8) * 9} y={32 + Math.floor(k / 8) * 11} s={0.7} color={BLUE} />
          ))}
          <text x={44} y={24} fill="currentColor">{s.method === 'gel' ? 'No wash phase: the antiglobulin lives in the gel' : washDots > 0 ? `Unbound globulin still in the supernatant after ${s.washes} wash${s.washes === 1 ? '' : 'es'}` : 'Supernatant clean after 4 washes'}</text>
          <text x={44} y={66} fill="currentColor">Detected: about {out.detected} molecules per cell</text>
          <text x={44} y={78} fill="currentColor">Reading threshold for this system: about {out.threshold}</text>
          {/* bridging */}
          <g transform="translate(200 92)">
            <Cell x={0} y={0} r={7} />
            <Cell x={30} y={0} r={7} />
            <AbY x={8} y={-6} s={1} color={BLUE} />
            <AbY x={22} y={-6} s={1} color={BLUE} />
            <line x1={8} y1={-13} x2={22} y2={-13} stroke={PINK} strokeWidth={2.4} />
            <text x={44} y={-10} fill="currentColor" fontSize={8}>antiglobulin bridges two coated cells</text>
            <text x={44} y={2} fill="currentColor" fontSize={8}>= the agglutination you grade</text>
          </g>
        </g>
      </svg>

      <ol className="mt-2 space-y-1 text-sm">
        {out.steps.map((st, k) => (
          <li key={st} className="flex gap-2"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-bold">{k + 1}</span><span>{st}</span></li>
        ))}
      </ol>

      <div className="mt-3">
        <Verdict tone={!out.valid ? 'stop' : I.GRADE_SCORE[out.grade] === 0 ? 'info' : 'warn'} title={out.valid ? `Reads ${out.grade}` : 'Result void'}>
          <p>{out.why}</p>
          {out.faults.length > 0 && <ul className="mt-1 list-disc space-y-1 pl-4">{out.faults.map((f) => <li key={f}>{f}</li>)}</ul>}
        </Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        A DAT asks what is already on the patient&apos;s cells. An IAT asks whether the patient&apos;s serum will coat someone else&apos;s cells: the screen, the panel and the antiglobulin crossmatch are all indirect tests. Molecules-per-cell thresholds are published values; the mapping from molecules to grade is a teaching scale.
      </p>
    </Frame>
  );
}

/* ═══════════════════════ 5. grade-reader ═══════════════════════ */

const READER_GRADES: I.GradeKey[] = ['0', 'w', '1+', '2+', '3+', '4+', 'mf', 'H'];
const GRADE_MEANS: Record<string, string> = {
  '0': 'Negative. In a crossmatch that is what you want; in a DAT it does not exclude AIHA.',
  w: 'Weak. Repeat, and consider a more sensitive method before you call it nothing.',
  '1+': 'The titration endpoint: the titre is the reciprocal of the last dilution reading 1+.',
  '2+': 'Solidly positive.',
  '3+': 'Strong. In an ABO forward type anything under 3+ deserves a second look.',
  '4+': 'As strong as it goes. Typical of anti-A or anti-B against their own antigen.',
  mf: 'Mixed field: two populations. Think recent transfusion, a transplant, a subgroup such as A3, or a fading delayed reaction.',
  H: 'Hemolysis is a positive reaction, and only counts with fresh serum. Think ABO, anti-Vel, anti-PP1Pk or anti-Lea.',
};

function GradeReader(): ReactElement {
  const [mode, setMode] = useState<'atlas' | 'quiz'>('atlas');
  const [seed, setSeed] = useState(3);
  const [pick, setPick] = useState<I.GradeKey | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const answer = READER_GRADES[Math.floor(rnd(seed) * READER_GRADES.length) % READER_GRADES.length];

  const choose = (g: I.GradeKey) => {
    if (pick) return;
    setPick(g);
    setScore((q) => ({ right: q.right + (g === answer ? 1 : 0), total: q.total + 1 }));
  };

  return (
    <Frame id="grade-reader" title="Reading the reaction" sub="Every grade in a tube and in a gel column, then prove you can call them" src={['im-grades', 'im-titre']}>
      <Segmented label="Mode" value={mode} onChange={(v) => { setMode(v); setPick(null); }} options={[{ v: 'atlas' as const, l: 'Atlas' }, { v: 'quiz' as const, l: 'Quiz' }]} />
      {mode === 'atlas' ? (
        <>
          <div className="mt-3 overflow-x-auto">
            <svg viewBox="0 0 208 150" className="h-auto w-full min-w-[320px]" role="img" aria-label="Tubes and gel columns at every grade">
              <title>Tube and gel appearance from 0 to 4+, mixed field and hemolysis</title>
              <g className="text-muted-foreground">
                {READER_GRADES.map((g, i) => <TubeGlyph key={`t${g}`} grade={g} x={4 + i * 25} label={`${I.GRADE_SCORE[g]}`} />)}
                <g transform="translate(0 76)">{READER_GRADES.map((g, i) => <GelColumn key={`g${g}`} grade={g} x={4 + i * 25} label={g} />)}</g>
              </g>
            </svg>
          </div>
          <p className="text-xs text-muted-foreground">Top row: tubes, with the titration score under each. Bottom row: the same grades in a gel card, where strength is read as how high the cells stop in the column.</p>
          <dl className="mt-2 space-y-1 text-sm">
            {READER_GRADES.map((g) => (
              <div key={g} className="flex gap-2">
                <dt className="w-10 shrink-0 font-semibold tabular-nums">{g}</dt>
                <dd><span className="text-muted-foreground">{I.GRADE_LOOK[g]}.</span> {GRADE_MEANS[g]}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <>
          <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
            <span>Grade the tube and the column</span><span>{score.right} / {score.total} right</span>
          </div>
          <svg viewBox="0 0 120 80" className="mx-auto h-auto w-40" role="img" aria-label="Unknown reaction to grade">
            <title>{pick ? `Reaction graded ${answer}` : 'Reaction to grade'}</title>
            <g className="text-muted-foreground">
              <TubeGlyph grade={answer} x={14} label="tube" />
              <GelColumn grade={answer} x={70} label="gel" />
            </g>
          </svg>
          <div className="mt-2 flex flex-wrap gap-1">
            {READER_GRADES.map((g) => (
              <button key={g} type="button" disabled={!!pick} onClick={() => choose(g)}
                className={cn('min-w-[40px] flex-1 rounded-xl border px-2 py-1.5 text-sm font-semibold transition',
                  pick && g === answer && 'border-emerald-500 bg-emerald-500/15',
                  pick === g && g !== answer && 'border-rose-500 bg-rose-500/15',
                  !pick && 'hover:bg-muted')}>{g}</button>
            ))}
          </div>
          {pick && (
            <div className="fade-in mt-3 rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite">
              <span className="font-semibold">{pick === answer ? 'Right: ' : `It is ${answer}: `}</span>{I.GRADE_LOOK[answer]}. {GRADE_MEANS[answer]}
              <div className="mt-2 flex justify-end"><Button onClick={() => { setPick(null); setSeed((x) => x + 7); }}>Next</Button></div>
            </div>
          )}
          <div className="mt-2 flex justify-end"><Button variant="outline" onClick={() => { setScore({ right: 0, total: 0 }); setPick(null); setSeed(3); }}><RotateCcw className="h-4 w-4" /> Reset</Button></div>
        </>
      )}
    </Frame>
  );
}

/* ═══════════════════════ 6. dat-tree ═══════════════════════ */

function DatTree(): ReactElement {
  return (
    <Tree
      id="dat-tree"
      title="A positive DAT: what next"
      sub="Walk the work-up the way the laboratory does, from the monospecific pattern to the cause"
      src={['im-jager', 'im-bsh-secondary', 'im-lopez', 'im-garratty07']}
      start="pattern"
      nodes={{
        pattern: {
          q: 'Monospecific DAT: what is on the cells?',
          help: 'Polyspecific reagent tells you something is there. Monospecific testing is mandatory in the work-up, because IgG and C3 point in different directions.',
          options: [
            { label: 'IgG only', next: 'igg-hx' },
            { label: 'C3d only', next: 'c3-cold' },
            { label: 'IgG and C3d', next: 'igg-hx' },
            { label: 'Neither (polyspecific was the only positive)', result: { tone: 'info', title: 'Repeat before you chase it', body: 'A polyspecific positive with both monospecific reagents negative is usually a technical artefact: over-centrifugation, non-specific binding, or antiglobulin added late. Repeat on a fresh EDTA sample. Separately, a negative DAT does not exclude AIHA: 3-11% of cases sit below the reagent threshold of about 500 IgG molecules per cell.', src: ['im-kalfa'] } },
          ],
        },
        'igg-hx': {
          q: 'Transfused in the last 3 months?',
          help: 'This single question splits alloantibody from autoantibody.',
          options: [
            { label: 'Yes, within 3 months', next: 'dhtr' },
            { label: 'No', next: 'drug' },
          ],
        },
        dhtr: {
          q: 'Hemoglobin falling, LDH rising, new antibody on the screen?',
          options: [
            { label: 'Yes, and the DAT is mixed field', result: { tone: 'stop', title: 'Delayed hemolytic transfusion reaction', body: 'An anamnestic response against an antigen on the transfused cells: 24 hours to 28 days after the transfusion, Kidd, Duffy, Kell and MNS leading the list. The eluate names the antibody when the serum screen is still negative. Report it, record the antibody for life, and issue antigen-negative units from now on.', src: ['im-lifeblood', 'im-tormey'] } },
            { label: 'No hemolysis, DAT weak, eluate non-reactive', result: { tone: 'info', title: 'Serological reaction only, or passenger IgG', body: 'A positive DAT with a non-reactive eluate is common and usually means nothing: cytophilic IgG, a high serum IgG, or passively transfused plasma antibody. Across 22 517 pretransfusion tests the DAT was positive in 1.4% and the predictive value of a positive was 1.8%. Do not start an autoimmune work-up on this alone.', src: ['im-lopez', 'im-clark'] } },
            { label: 'Hemolysis but no new antibody and the eluate reacts with everything', next: 'drug' },
          ],
        },
        drug: {
          q: 'Any of cefotetan, ceftriaxone, piperacillin, penicillin, fludarabine or a checkpoint inhibitor?',
          help: 'Between 1995 and 2004, 82% of drug-induced immune hemolytic anemia came from second and third generation cephalosporins, 72% of those from cefotetan.',
          options: [
            { label: 'Yes, a cephalosporin or piperacillin', result: { tone: 'stop', title: 'Drug-dependent antibody', body: 'The DAT is almost always positive for IgG and/or C3 and the routine eluate is usually non-reactive, because the antibody needs the drug to be present. Reference testing uses drug-treated cells, or the drug in the test system: ceftriaxone-coated cells cannot be made, so it needs the immune-complex method. Stop the drug; recovery usually takes 1-2 weeks. About 55% of these patients need transfusion.', src: ['im-garratty07', 'im-bsh-secondary'] } },
            { label: 'Yes, fludarabine or a checkpoint inhibitor', result: { tone: 'warn', title: 'Drug-independent autoantibody', body: 'These drugs push the immune system into making a true warm autoantibody: the serology is indistinguishable from warm AIHA and drug-specific serology is not indicated. With checkpoint inhibitors the median onset was 55 days and the DAT was negative in 5 of 13 patients, so a negative DAT does not clear the drug.', src: ['im-bsh-secondary', 'im-leaf'] } },
            { label: 'No relevant drug', next: 'eluate' },
          ],
        },
        eluate: {
          q: 'What does the eluate do?',
          help: 'Elution strips the antibody off the cells and tests it against a panel. It is the step that separates auto from allo.',
          options: [
            { label: 'Reacts with every panel cell', result: { tone: 'stop', title: 'Warm autoantibody', body: 'A panagglutinating eluate with an IgG-positive DAT is warm AIHA until proved otherwise: check the hemoglobin, reticulocytes, LDH, haptoglobin and bilirubin, look for the disease behind it, and get an extended phenotype or genotype before any transfusion. Warm type is 65% of AIHA and about 30% of patients also carry an alloantibody, mostly Rh or K.', src: ['im-bsh-primary', 'im-johnson'] } },
            { label: 'Reacts with some panel cells in a pattern', result: { tone: 'warn', title: 'Alloantibody in the eluate', body: 'A pattern, not a panagglutinin: an alloantibody coating transfused cells. Identify it, record it, and issue antigen-negative units. The patient\'s own cells will type negative for that antigen once the transfused cells have cleared.', src: ['im-tormey'] } },
            { label: 'Non-reactive, and the last wash control is negative', result: { tone: 'info', title: 'Positive DAT, non-reactive eluate', body: 'With a valid last wash control this is a real finding and usually benign: autoimmune disease, renal disease, myeloma or a high serum IgG. DAT strength tracks the serum IgG concentration. Follow the hemolysis markers rather than the DAT.', src: ['im-clark'] } },
            { label: 'Non-reactive, last wash control positive', result: { tone: 'stop', title: 'The eluate cannot be read', body: 'A reactive last wash means serum antibody was carried through the washes, so any reaction in the eluate could be carry-over and any negative is uninterpretable. Wash again and repeat the elution.', src: ['im-jager'] } },
          ],
        },
        'c3-cold': {
          q: 'C3d only. Cold agglutinin titre at 4 °C, and dark urine?',
          options: [
            { label: 'Titre 64 or more, no dark urine', result: { tone: 'stop', title: 'Cold agglutinin disease or syndrome', body: 'C3d-only DAT with a titre of 64 or more at 4 C is the consensus serology; the median titre in a CAD series was 512. Thermal amplitude, not titre, decides whether it harms the patient. Look for Mycoplasma, Epstein-Barr virus or a lymphoproliferative clone behind it, and keep the patient and the line warm.', src: ['im-berentsen', 'im-jager'] } },
            { label: 'Low or absent titre, dark urine after a viral illness in a small child', result: { tone: 'stop', title: 'Ask for a Donath-Landsteiner test', body: 'C3-only DAT, low cold agglutinin titre and hemoglobinuria is paroxysmal cold hemoglobinuria. In a review of 230 cases the median age was 5 years, median presenting hemoglobin 6.5 g/dL, dark urine in 69%, and the DAT was C3 without IgG in about two thirds. Most acute cases settle in about two weeks.', src: ['im-jacobs'] } },
            { label: 'Low titre, no hemolysis, sample sat on the bench overnight', result: { tone: 'info', title: 'In vitro complement, not disease', body: 'Complement fixed in the tube by a benign cold autoagglutinin, helped along by a clotted or cooled sample. Healthy people carry agglutinins reacting only at 4 C below 1:64. Redraw into EDTA, keep it at 37 C, and look at the patient instead of the tube.', src: ['im-bsh-primary'] } },
          ],
        },
      }}
    />
  );
}

/* ═══════════════════════ 7. aiha-lab ═══════════════════════ */

const AIHA_KINDS: { v: I.AihaKind; l: string }[] = [
  { v: 'warm', l: 'Warm' }, { v: 'cad', l: 'CAD' }, { v: 'cas', l: 'CAS' }, { v: 'mixed', l: 'Mixed' }, { v: 'pch', l: 'PCH' }, { v: 'none', l: 'DAT negative' },
];

function AihaLab(): ReactElement {
  const [kind, setKind] = useState<I.AihaKind>('warm');
  const [guess, setGuess] = useState<I.AihaKind | null>(null);
  const [quiz, setQuiz] = useState(false);
  const p = I.aihaPanel(kind);
  const shown = quiz && !guess ? '?' : p.entity;

  return (
    <Frame id="aiha-lab" title="The AIHA bench" sub="Thermal tubes, monospecific DAT, eluate, cold titre and the Donath-Landsteiner test for each type" src={['im-jager', 'im-bsh-primary', 'im-berentsen', 'im-jacobs']}>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-0 flex-1">
          <Segmented label={quiz ? 'Hidden: guess it from the bench' : 'Autoantibody type'} value={kind} onChange={(v) => { setKind(v); setGuess(null); }} options={AIHA_KINDS} />
        </div>
        <Button variant="outline" onClick={() => { setQuiz((q) => !q); setGuess(null); }}>{quiz ? 'Show labels' : 'Quiz me'}</Button>
      </div>

      <svg viewBox="0 0 340 200" className="mt-3 h-auto w-full" role="img" aria-label={`Bench picture of ${p.entity}`}>
        <title>{`${p.entity}: DAT IgG ${p.dat.igg}, C3d ${p.dat.c3d}, cold titre ${p.coldTitre4}`}</title>
        <g className="text-muted-foreground" fontSize={8.5}>
          <text x={4} y={10} fill="currentColor" className="font-semibold">Patient serum against normal cells at four temperatures</text>
          <g transform="translate(0 14)">
            {p.tubes.map((t, i) => <TubeGlyph key={t.tempC} grade={t.grade} x={6 + i * 26} label={`${t.tempC}°C`} />)}
          </g>
          <text x={118} y={40} fill="currentColor">Direct antiglobulin test, monospecific</text>
          <g transform="translate(118 44)">
            <TubeGlyph grade={p.dat.igg} x={0} label="anti-IgG" />
            <TubeGlyph grade={p.dat.c3d} x={52} label="anti-C3d" />
          </g>
          <text x={230} y={40} fill="currentColor">Donath-Landsteiner</text>
          <g transform="translate(228 44)">
            <TubeGlyph grade={p.dl === 'positive' ? 'H' : '0'} x={0} label="ice→37" />
            <TubeGlyph grade="0" x={26} label="37 only" />
            <TubeGlyph grade="0" x={52} label="4 only" />
          </g>
          <text x={4} y={126} fill="currentColor" className="font-semibold">Eluate</text>
          <text x={4} y={138} fill="currentColor">{p.eluate}</text>
          <text x={4} y={156} fill="currentColor" className="font-semibold">Cold agglutinin titre at 4 °C: {p.coldTitre4}</text>
          <text x={4} y={168} fill="currentColor">Thermal amplitude about {p.thermalC} °C {p.thermalC >= 30 ? '(reaches flowing blood)' : '(cold room only)'}</text>
          <text x={4} y={186} fill="currentColor" className="font-semibold">{shown} {quiz && !guess ? '' : `— ${p.share}`}</text>
        </g>
      </svg>

      {quiz && !guess && (
        <div className="mt-2 flex flex-wrap gap-1">
          {AIHA_KINDS.map((k) => (
            <button key={k.v} type="button" onClick={() => setGuess(k.v)} className="min-w-0 flex-1 rounded-xl border px-2 py-1.5 text-xs font-medium hover:bg-muted">{k.l}</button>
          ))}
        </div>
      )}
      {quiz && guess && (
        <div className="fade-in mt-2 rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite">
          <span className="font-semibold">{guess === kind ? 'Right: ' : `It is ${p.entity}: `}</span>
          {p.why[0]}
          <div className="mt-2 flex justify-end"><Button onClick={() => { const next = AIHA_KINDS[(AIHA_KINDS.findIndex((a) => a.v === kind) + 3) % AIHA_KINDS.length].v; setKind(next); setGuess(null); }}>Next case</Button></div>
        </div>
      )}

      <div className="mt-3">
        <Verdict tone={kind === 'none' ? 'info' : kind === 'warm' ? 'warn' : 'stop'} title={p.entity}>
          <ul className="list-disc space-y-1 pl-4">{p.why.map((w) => <li key={w}>{w}</li>)}</ul>
        </Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Shares of AIHA: warm 65%, cold agglutinin disease 29%, mixed 5%, paroxysmal cold hemoglobinuria 1%. The monospecific DAT is the one test the consensus calls mandatory.
      </p>
    </Frame>
  );
}

/* ═══════════════════════ 8. thermal-amp ═══════════════════════ */

function ThermalAmp(): ReactElement {
  const [skin, setSkin] = useState(24);
  const [core, setCore] = useState(37);
  const [amp, setAmp] = useState(31);
  const [titre, setTitre] = useState(512);
  const [warmer, setWarmer] = useState(false);
  const segs = I.circulation(skin, core, amp, warmer);
  const v = I.coldVerdict(amp, titre);
  const reach = I.coldReach(amp);
  const tempFill = (t: number) => `hsl(${Math.round(220 - (I.clamp(t, 4, 40) - 4) * 5.5)} 70% 55%)`;

  return (
    <Frame id="thermal-amp" title="Thermal amplitude along the circulation" sub="Cool the fingers, warm the line, and see where a cold antibody can actually bind" src={['im-berentsen', 'im-johnson', 'im-bsh-primary']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Skin temperature, fingers" value={skin} min={8} max={37} step={1} unit=" °C" onChange={setSkin} hint="Bare hands in winter reach the teens" accent={BLUE} />
        <Slider label="Core temperature" value={core} min={32} max={40} step={1} unit=" °C" onChange={setCore} hint="Hypothermia on bypass drops the whole circulation" accent={RED} />
        <Slider label="Antibody thermal amplitude" value={amp} min={4} max={37} step={1} unit=" °C" onChange={setAmp} hint="Above 28-30 °C is what makes a cold agglutinin pathological" accent={VIOLET} />
        <Slider label="Titre at 4 °C" value={titre} min={1} max={2048} step={1} onChange={setTitre} hint="64 or more belongs to the CAD definition" accent={PINK} />
        <Toggle label="In-line blood warmer" on={warmer} onChange={setWarmer} hint="Recommended for brisk cold-driven hemolysis" />
      </div>

      <svg viewBox="0 0 340 180" className="mt-3 h-auto w-full" role="img" aria-label="Temperature along the circulation with the antibody's binding range marked">
        <title>{`Thermal amplitude ${amp} °C reaches about ${Math.round(reach * 100)}% of the circulation`}</title>
        <g className="text-muted-foreground" fontSize={8.5}>
          {/* arm and hand */}
          <path d="M20 96 L120 96 L120 120 L20 120 Z" fill={tempFill((skin + core) / 2)} fillOpacity={0.35} />
          <path d="M120 88 L150 88 Q166 88 166 104 Q166 128 140 128 L120 128 Z" fill={tempFill(Math.min(core, skin + 2))} fillOpacity={0.4} />
          {[0, 1, 2, 3].map((k) => (
            <rect key={k} x={166} y={90 + k * 10} width={26} height={7} rx={3.5} fill={tempFill(skin)} fillOpacity={0.55} />
          ))}
          <text x={168} y={86} fill="currentColor">fingers {skin} °C</text>
          <text x={24} y={92} fill="currentColor">forearm {Math.round((skin + core) / 2)} °C</text>
          <rect x={4} y={60} width={120} height={30} rx={8} fill={tempFill(core)} fillOpacity={0.35} />
          <text x={10} y={78} fill="currentColor">trunk, liver, spleen {core} °C</text>
          {/* the line */}
          <rect x={4} y={132} width={120} height={12} rx={6} fill={warmer ? tempFill(37) : tempFill(20)} fillOpacity={0.5} />
          <text x={8} y={141} fill="currentColor" fontSize={8}>{warmer ? 'warmed line 37 °C' : 'line at room temperature'}</text>
          {/* binding marks */}
          {segs.map((s, i) => (
            <g key={s.name} transform={`translate(200 ${12 + i * 24})`}>
              <rect x={0} y={-9} width={136} height={20} rx={6} fill={s.agglutinates ? 'hsl(330 65% 52% / .18)' : 'hsl(0 0% 50% / .08)'} stroke={s.agglutinates ? PINK : 'currentColor'} strokeOpacity={s.agglutinates ? 0.6 : 0.2} />
              <text x={6} y={-1} fill="currentColor" fontSize={7.6}>{s.name}</text>
              <text x={6} y={8} fill="currentColor" fontSize={7.6} className="font-semibold">{s.tempC.toFixed(0)} °C — {s.agglutinates ? 'binds, C3 fixed' : 'no binding'}</text>
              {s.agglutinates && <AbStar x={126} y={0} color={VIOLET} />}
            </g>
          ))}
        </g>
      </svg>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat label="Circulation in range" value={`${Math.round(reach * 100)}%`} tone={reach > 0.4 ? RED : undefined} />
        <Stat label="Segments binding" value={`${segs.filter((s) => s.agglutinates).length} / ${segs.length}`} />
        <Stat label="Titre at 4 °C" value={titre} />
      </div>
      <div className="mt-3"><Verdict tone={v.tone} title={v.title}>{v.body}</Verdict></div>
      <p className="mt-2 text-xs text-muted-foreground">
        IgM binds in the cool periphery, fixes C3, then falls off as the cell returns to 37 °C. C3b stays behind, which is why the DAT reads C3d with no IgG and why the liver, not the spleen, does the clearing. A titre measured at 4 °C cannot tell you any of that: amplitude can.
      </p>
    </Frame>
  );
}

/* ═══════════════════════ 9. aiha-transfuse ═══════════════════════ */

function AihaTransfuse(): ReactElement {
  return (
    <Tree
      id="aiha-transfuse"
      title="Transfusing through an autoantibody"
      sub="Give now, give matched, or wait: decide with the hemoglobin, the speed of the fall and the time the laboratory has"
      src={['im-johnson', 'im-bsh-primary', 'im-jager', 'im-ladogana']}
      start="acuity"
      nodes={{
        acuity: {
          q: 'How sick is the patient right now?',
          help: 'Autoantibody serology never decides this. Oxygen delivery does.',
          options: [
            { label: 'Angina, syncope, heart failure or shock', next: 'emergency' },
            { label: 'Hemoglobin falling more than 1 g/dL a day, symptomatic on movement', next: 'brisk' },
            { label: 'Stable, hemoglobin 7-9 g/dL, no cardiac symptoms', result: { tone: 'ok', title: 'Do not transfuse yet', body: 'Treat the disease, not the number: steroids first, folate, and let the laboratory finish the adsorptions. For a stable patient a restrictive threshold below 7 g/dL applies as it does to anyone else, and every unit given adds alloimmunisation risk on top of an autoantibody that already hides alloantibodies.', src: ['im-johnson'] } },
          ],
        },
        emergency: {
          q: 'The crossmatch is incompatible with every unit in the fridge. Now what?',
          options: [
            { label: 'Transfuse ABO, Rh and K matched units now and keep the work-up running', result: { tone: 'ok', title: 'Right: transfuse', body: 'Where anemia is life threatening, ABO, Rh and K matched blood given now beats delaying for a compatible crossmatch that will never come. Give it slowly under observation, start with one unit, and reassess. In a series of 450 transfused AIHA patients reactions occurred in 1.6% and none were hemolytic. Tell the clinical team what is incompatible and what you are doing about it.', src: ['im-bsh-primary', 'im-johnson'] } },
            { label: 'Ask the laboratory for the least incompatible unit', result: { tone: 'stop', title: 'There is no such thing', body: 'Hunting for the weakest crossmatch reaction should be discouraged: the grade of an autoantibody crossmatch does not predict survival of the cells, and the phrase hides the only question that matters, which is whether an alloantibody is lurking under the autoantibody. Select the best phenotype match available and say so in the report.', src: ['im-johnson'] } },
            { label: 'Wait for the reference laboratory genotype', result: { tone: 'stop', title: 'The patient will not wait', body: 'Genotyping is a send-out: 48 to 72 hours. Autologous adsorption takes 3 to 4 hours and allogeneic adsorption 4 to 8. Start those in parallel, but transfuse now.', src: ['im-johnson'] } },
            { label: 'Give IVIG instead and hold off', result: { tone: 'stop', title: 'Not a substitute for red cells', body: 'IVIG has a modest response rate in AIHA (about 40% overall, 55% in children) and does nothing for oxygen delivery tonight. Steroids and transfusion are the emergency treatment.', src: ['im-ladogana'] } },
          ],
        },
        brisk: {
          q: 'Is the autoantibody warm or cold?',
          options: [
            { label: 'Warm, IgG on the DAT', next: 'warm-plan' },
            { label: 'Cold, C3d on the DAT, agglutinin active at 30 °C or above', result: { tone: 'warn', title: 'Transfuse warm, keep the patient warm', body: 'Use an in-line blood warmer and keep the room and the limbs warm: the hemolysis follows the thermal amplitude, not the titre. The bench must work at 37 °C with prewarmed technique to type and screen at all. For cold agglutinin disease that needs treatment, the consensus puts rituximab, with or without bendamustine, first; sutimlimab, a C1s inhibitor, is approved for hemolysis in adults with CAD at 6 500 mg under 75 kg and 7 500 mg at 75 kg or more, weekly twice then every two weeks.', src: ['im-berentsen', 'im-jager', 'im-enjaymo'] } },
            { label: 'Paroxysmal cold hemoglobinuria in a small child', result: { tone: 'warn', title: 'Transfuse, warmed, and expect it to settle', body: 'Nearly three quarters of the 230 reviewed cases were transfused, a median of 2 units. P-negative blood is almost unobtainable and is not needed: ordinary units survive. Keep the child and the blood warm. Steroids did not shorten hospital stay in that review, and most acute cases resolve in about two weeks.', src: ['im-jacobs'] } },
          ],
        },
        'warm-plan': {
          q: 'What has the laboratory got time to do before the next unit?',
          options: [
            { label: 'Extended phenotype or genotype, and adsorptions', result: { tone: 'ok', title: 'The best available plan', body: 'Phenotype or genotype at least RH and K, adsorb out the autoantibody to look for alloantibodies underneath, and issue the best matched units. About 30% of AIHA patients carry an alloantibody, and in warm AIHA series the figure runs 12-54% with a mean of 38%, at least half of them against RH and K antigens. Genotyping works even after a recent transfusion, because the DNA comes from white cells.', src: ['im-bsh-primary', 'im-johnson'] } },
            { label: 'Nothing: the patient needs blood within the hour', result: { tone: 'warn', title: 'Give it, with a biological test', body: 'Infuse 20 mL quickly, then watch for 20 minutes; if nothing happens, run the rest of the unit at the usual rate. Send the phenotype or genotype sample before the unit goes in, and avoid transfusing several units at once: a small volume that relieves symptoms is the aim.', src: ['im-jager', 'im-ladogana'] } },
            { label: 'Child under 20 kg', result: { tone: 'ok', title: 'Small, slow, extensively matched', body: 'The Italian paediatric recommendations transfuse only for very severe anemia with impaired vital signs, about 3 to 5 mL/kg, slowly, over no more than 4 hours, with leucodepleted units matched for C, c, D, E, e, K, Jka, Jkb, Fya, Fyb, S and s where possible. First-line prednisone is 1-2 mg/kg/day; in a severe case methylprednisolone 1-2 mg/kg every 6-8 hours for 1-3 days. Screen for primary immunodeficiency and ALPS before committing to long treatment: Evans syndrome accounts for up to 30% of childhood AIHA.', src: ['im-ladogana', 'im-voulgaridou', 'im-bsh-secondary'] } },
          ],
        },
      }}
    />
  );
}

export const TOOLS_IMM: Record<string, () => ReactElement> = {
  'hemolysis-lab': () => <HemolysisLab />,
  'titer-lab': () => <TiterLab />,
  'anamnestic-curve': () => <AnamnesticCurve />,
  'ahg-bench': () => <AhgBench />,
  'grade-reader': () => <GradeReader />,
  'dat-tree': () => <DatTree />,
  'aiha-lab': () => <AihaLab />,
  'thermal-amp': () => <ThermalAmp />,
  'aiha-transfuse': () => <AihaTransfuse />,
};
