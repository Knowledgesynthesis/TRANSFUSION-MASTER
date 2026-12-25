/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import { Sorter } from './Kit';
import {
  ANTICOAG, BLOOD_VOLUME, LEUKO_EFFECT, LOD, PLASMA, STRATEGIES, TRIALS, WASHED_K,
  attributesFor, bacterialCfu, cellShape, clamp, doseMap, factorAfterThaw, fibrinogenNeed, hemolysisVerdict, irradiationExpiry, leukoVerdict, plateletPool, pltSafety, potassiumLoad, rankPlatelets, separation, storageLesion,
  type Abo, type Anticoag, type AttrLevel, type AttrPatient, type PlasmaProduct, type PltUnit, type SepMethod, type Strategy,
} from '@/lib/clinical/comp';

/* ───────────────────────── shared pieces ───────────────────────── */

const HUE = { rbc: 0, plt: 35, plasma: 48, k: 275, irr: 195 } as const;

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
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2 border-b py-1.5 text-sm last:border-0">
      <span className="text-muted-foreground">{k}</span>
      <span className="min-w-0">{children}</span>
    </div>
  );
}

/** A play/pause control for a stepped animation. Starts paused when the user asked for reduced motion. */
function usePlayer(step: number, setStep: (n: number) => void, max: number) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => {
      if (document.hidden) {
        setPlaying(false);
        return;
      }
      if (step >= max) setPlaying(false);
      else setStep(step + 1);
    }, 1100);
    return () => window.clearTimeout(t);
  }, [playing, step, max, setStep]);
  return { playing, setPlaying };
}

function PlayBar({ playing, setPlaying, step, setStep, max, labels }: { playing: boolean; setPlaying: (b: boolean) => void; step: number; setStep: (n: number) => void; max: number; labels: string[] }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <div className="min-w-0 flex-1">
        <Segmented value={String(step)} options={labels.map((l, i) => ({ v: String(i), l }))} onChange={(v) => { setStep(Number(v)); setPlaying(false); }} />
      </div>
      <Button variant="outline" onClick={() => { if (step >= max) setStep(0); setPlaying(!playing); }} aria-label={playing ? 'Pause' : 'Play'}>
        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />} {playing ? 'Pause' : 'Play'}
      </Button>
    </div>
  );
}

/* ───────────────────────── 1. bag-spinner ───────────────────────── */

const METHODS: { v: SepMethod; l: string }[] = [
  { v: 'prp', l: 'Soft then hard spin (PRP)' },
  { v: 'buffy', l: 'Hard spin (buffy coat)' },
  { v: 'apheresis', l: 'Apheresis' },
];
const ANTICOAGS: { v: Anticoag; l: string }[] = (['cpd', 'cpda1', 'as1', 'as3', 'as7'] as Anticoag[]).map((v) => ({ v, l: ANTICOAG[v].label.split(' (')[0] }));

const BAND_FILL = ['hsl(48 85% 60%)', 'hsl(0 0% 92%)', 'hsl(0 72% 42%)'];
const BAND_NAME = ['Plasma', 'Buffy coat', 'Red cells'];

/** The donation bag, its layers and the satellite bags it is expressed into. */
function BagDrawing({ step, method, products }: { step: number; method: SepMethod; products: ReturnType<typeof separation> }) {
  const spun = step >= 1;
  const moved = step >= 2;
  // band tops and heights inside the 120-unit tall bag body
  const bands = method === 'buffy' ? [{ y: 0, h: 58 }, { y: 58, h: 6 }, { y: 64, h: 56 }] : [{ y: 0, h: 55 }, { y: 55, h: 4 }, { y: 59, h: 61 }];
  return (
    <svg viewBox="0 0 360 210" className="h-auto w-full" role="img" aria-label="Whole blood bag separating into components">
      <title>{`Donation bag at step ${step + 1}: ${['collected', 'centrifuged', 'expressed', 'labelled'][step]}`}</title>
      {/* main bag */}
      <g transform="translate(16 28)">
        <rect x={0} y={-16} width={86} height={16} rx={4} fill="hsl(var(--muted))" stroke="currentColor" strokeOpacity={0.4} />
        <text x={43} y={-5} fontSize={9} textAnchor="middle" fill="currentColor">{method === 'apheresis' ? 'Apheresis set' : 'Collection bag'}</text>
        <rect x={0} y={0} width={86} height={120} rx={8} fill="hsl(var(--card))" stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.2} />
        {!spun ? (
          <rect x={3} y={3} width={80} height={114} rx={6} fill="hsl(0 70% 45%)" opacity={0.9} />
        ) : (
          bands.map((b, i) => (
            <rect key={BAND_NAME[i]} x={3} y={3 + b.y * 0.95} width={80} height={b.h * 0.95} fill={BAND_FILL[i]} opacity={moved && i !== 2 ? 0.25 : 0.95} className="transition-all duration-500" />
          ))
        )}
        {spun && bands.map((b, i) => (
          <text key={`l${BAND_NAME[i]}`} x={43} y={3 + (b.y + b.h / 2) * 0.95 + 3} fontSize={8} fontWeight={700} textAnchor="middle" fill={i === 2 ? 'white' : 'hsl(var(--foreground))'} opacity={moved && i !== 2 ? 0.4 : 1}>
            {b.h > 8 ? BAND_NAME[i] : ''}
          </text>
        ))}
      </g>
      {/* satellite bags */}
      {products.map((p, i) => {
        const y = 10 + i * 64;
        const filled = moved;
        return (
          <g key={p.key} transform={`translate(190 ${y})`}>
            <line x1={-78} y1={28} x2={-6} y2={28} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="3 3" />
            <rect x={0} y={0} width={64} height={54} rx={7} fill="hsl(var(--card))" stroke="currentColor" strokeOpacity={0.5} />
            <rect x={3} y={3} width={58} height={48} rx={5} fill={BAND_FILL[p.band]} opacity={filled ? 0.9 : 0.12} className="transition-opacity duration-700" />
            <text x={32} y={30} fontSize={8} fontWeight={700} textAnchor="middle" fill={p.band === 2 ? 'white' : 'hsl(var(--foreground))'} opacity={filled ? 1 : 0.4}>
              {p.name.split(',')[0].split(' (')[0]}
            </text>
            {step >= 3 && <text x={32} y={41} fontSize={7} textAnchor="middle" fill={p.band === 2 ? 'white' : 'hsl(var(--foreground))'}>{p.store}</text>}
          </g>
        );
      })}
    </svg>
  );
}

function BagSpinner() {
  const [method, setMethod] = useState<SepMethod>('prp');
  const [anticoag, setAnticoag] = useState<Anticoag>('as1');
  const [step, setStep] = useState(3);
  const { playing, setPlaying } = usePlayer(step, setStep, 3);
  const products = useMemo(() => separation(method, anticoag), [method, anticoag]);
  const text = [
    method === 'apheresis'
      ? 'The donor is connected to a cell separator. Blood is anticoagulated with citrate at the needle and spun continuously inside the machine.'
      : `One donation of about 450 to 500 mL is drawn into ${ANTICOAG[anticoag].label}. Nothing is separated yet.`,
    method === 'apheresis'
      ? 'The bowl separates by density in real time. The operator collects the layer the protocol asks for and returns the rest to the donor.'
      : method === 'prp'
        ? 'A soft spin leaves the platelets suspended in the plasma above the red cells. A hard spin of that platelet-rich plasma then pellets the platelets.'
        : 'A hard spin drives the red cells down and the plasma up, leaving the platelets and white cells as a thin buffy coat between them.',
    'Each layer is expressed into its own satellite bag through the integral tubing, so the system stays closed and the components keep their full dating.',
    'Each component is labelled with its own volume, content, storage temperature and expiry. One donation, three products, three different fridges.',
  ][step];
  return (
    <Frame
      id="bag-spinner"
      title="Spin one donation into its components"
      sub="Pick the separation method and the anticoagulant, then step through the centrifuge and read the label each component ends up with."
      src={['co-circular', 'co-cfr61053', 'co-cfr64024', 'co-as']}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented label="Separation method" value={method} options={METHODS} onChange={(m) => { setMethod(m); setPlaying(false); }} />
        <Segmented label="Anticoagulant-preservative" value={anticoag} options={ANTICOAGS} onChange={setAnticoag} />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{ANTICOAG[anticoag].note}</p>
      <PlayBar playing={playing} setPlaying={setPlaying} step={step} setStep={setStep} max={3} labels={['1 Collect', '2 Spin', '3 Express', '4 Label']} />
      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="min-w-0">
          <BagDrawing step={step} method={method} products={products} />
          <p className="mt-1 text-sm" aria-live="polite">{text}</p>
        </div>
        <div className="min-w-0 space-y-2">
          {products.map((p) => (
            <div key={p.key} className="rounded-xl border p-2.5" style={{ borderColor: `hsl(${p.band === 2 ? HUE.rbc : p.band === 1 ? HUE.plt : HUE.plasma} 60% 50% / .45)`, background: `hsl(${p.band === 2 ? HUE.rbc : p.band === 1 ? HUE.plt : HUE.plasma} 70% 50% / .07)` }}>
              <div className="font-semibold">{p.name}</div>
              <Row k="Volume">{p.volume}</Row>
              <Row k="Content">{p.content}</Row>
              <Row k="Store">{p.store}</Row>
              <Row k="Expires">{p.expiry}</Row>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3">
        <Verdict tone="info" title={`A pool of 5 whole-blood platelet units holds ${(plateletPool(5).total / 1e11).toFixed(2)} x 10^11 platelets`}>
          That is {Math.round(plateletPool(5).apheresisEquivalent * 100)}% of the 3.0 x 10^11 minimum for one apheresis unit, which is why a pool is usually 4 to 6 units and why one apheresis collection is said to equal about 6 whole-blood units.
        </Verdict>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 2. storage-lesion ───────────────────────── */

/** A red cell whose shape follows the day of storage. */
function CellDrawing({ day }: { day: number }) {
  const shape = cellShape(day);
  const spikes = day <= 7 ? 0 : day <= 14 ? 10 : day <= 28 ? 16 : 6;
  const r = day <= 14 ? 26 : day <= 28 ? 24 : 23;
  const dimple = day <= 7 ? 11 : day <= 14 ? 7 : day <= 28 ? 3 : 0;
  return (
    <svg viewBox="0 0 120 92" className="h-auto w-full" role="img" aria-label={`Stored red cell on day ${day}`}>
      <title>{`${shape.name} on day ${day} of storage`}</title>
      <g transform="translate(60 40)">
        {Array.from({ length: spikes }, (_, i) => {
          const a = (i / spikes) * Math.PI * 2;
          const len = day <= 28 ? 7 : 4;
          return <line key={i} x1={Math.cos(a) * (r - 1)} y1={Math.sin(a) * (r - 1)} x2={Math.cos(a) * (r + len)} y2={Math.sin(a) * (r + len)} stroke="hsl(0 72% 42%)" strokeWidth={2.2} strokeLinecap="round" />;
        })}
        <circle cx={0} cy={0} r={r} fill="hsl(0 70% 48%)" />
        {dimple > 0 && <circle cx={0} cy={0} r={dimple} fill="hsl(0 60% 62%)" />}
        {day > 28 && Array.from({ length: 5 }, (_, i) => <circle key={`v${i}`} cx={(i - 2) * 11} cy={34} r={2.6} fill="hsl(0 70% 48%)" opacity={0.7} />)}
      </g>
      <text x={60} y={84} fontSize={10} fontWeight={700} textAnchor="middle" fill="currentColor">{shape.name}</text>
    </svg>
  );
}

const K_PATIENTS: { v: string; l: string; kg: number; ml: number }[] = [
  { v: 'neo', l: 'Neonate 3 kg', kg: 3, ml: 15 },
  { v: 'child', l: 'Child 20 kg', kg: 20, ml: 12 },
  { v: 'adult', l: 'Adult 70 kg', kg: 70, ml: 4 },
];

function StorageLesion() {
  const [anticoag, setAnticoag] = useState<Anticoag>('as1');
  const maxDay = ANTICOAG[anticoag].days;
  const [day, setDay] = useState(21);
  const [irr, setIrr] = useState(false);
  const [irrDay, setIrrDay] = useState(14);
  const [who, setWho] = useState('neo');
  const [mlPerKg, setMlPerKg] = useState(15);
  const [hours, setHours] = useState(2);
  // re-clamp when the shelf life changes under the sliders
  const d = Math.min(day, maxDay);
  const iDay = Math.min(irrDay, d);
  useEffect(() => {
    setDay((v) => Math.min(v, maxDay));
    setIrrDay((v) => Math.min(v, maxDay));
  }, [maxDay]);

  const now = storageLesion(d, irr ? iDay : null);
  const hct = 0.65;
  const p = K_PATIENTS.find((x) => x.v === who) ?? K_PATIENTS[0];
  const load = potassiumLoad(p.kg, mlPerKg, hct, now.k, hours);
  const hv = hemolysisVerdict(now.hemolysis);
  const kPts = useMemo(() => Array.from({ length: maxDay + 1 }, (_, i) => [i, storageLesion(i, irr ? iDay : null).k] as [number, number]), [maxDay, irr, iDay]);
  const dpgPts = useMemo(() => Array.from({ length: maxDay + 1 }, (_, i) => [i, storageLesion(i).dpg] as [number, number]), [maxDay]);
  const atpPts = useMemo(() => Array.from({ length: maxDay + 1 }, (_, i) => [i, storageLesion(i).atp] as [number, number]), [maxDay]);

  return (
    <Frame
      id="storage-lesion"
      title="The storage lesion, day by day"
      sub="Measured values from stored units: potassium, 2,3-DPG, ATP, pH and haemolysis, with the potassium load that volume delivers to a patient of your choosing."
      src={['co-storage', 'co-fresh', 'co-bg2007', 'co-k', 'co-cfr61053']}
    >
      <Presets
        items={[
          { l: 'Day 2, fresh', v: { a: 'as1' as Anticoag, d: 2, irr: false } },
          { l: 'Day 42, outdate', v: { a: 'as1' as Anticoag, d: 42, irr: false } },
          { l: 'Irradiated day 14, used day 21', v: { a: 'as1' as Anticoag, d: 21, irr: true } },
          { l: 'CPD, day 21', v: { a: 'cpd' as Anticoag, d: 21, irr: false } },
        ]}
        onPick={(v) => { setAnticoag(v.a); setDay(v.d); setIrr(v.irr); setIrrDay(14); }}
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Segmented label="Anticoagulant or additive solution" value={anticoag} options={ANTICOAGS} onChange={setAnticoag} />
        <Slider label="Day of storage" value={d} min={0} max={maxDay} onChange={setDay} unit={` of ${maxDay}`} accent={`hsl(${HUE.rbc} 70% 50%)`} hint={`${ANTICOAG[anticoag].label}: dating ${maxDay} days at 1 to 6 °C`} />
        <Toggle label="Irradiated" on={irr} onChange={setIrr} hint="Doubles supernatant potassium, and it doubles again within 24 hours" />
        {irr && <Slider label="Day it was irradiated" value={iDay} min={0} max={d} onChange={setIrrDay} accent={`hsl(${HUE.irr} 70% 45%)`} />}
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_7rem]">
        <div className="min-w-0">
          <Plot w={360} h={190} x={[0, maxDay]} y={[0, 62]} xLabel="Day of storage" yLabel="Potassium (mmol/L)" xTicks={[0, 7, 14, 21, 28, 35, 42].filter((t) => t <= maxDay)} yTicks={[0, 20, 40, 60]} title="Supernatant potassium against day of storage">
            {(sx, sy) => (
              <>
                <line x1={sx(0)} x2={sx(maxDay)} y1={sy(60)} y2={sy(60)} stroke={`hsl(${HUE.k} 70% 50%)`} strokeDasharray="4 3" strokeOpacity={0.6} />
                <text x={sx(maxDay)} y={sy(60) - 4} fontSize={9} textAnchor="end" fill="currentColor" className="text-muted-foreground">plateau 60</text>
                <path d={pathOf(kPts, sx, sy)} fill="none" stroke={`hsl(${HUE.k} 70% 50%)`} strokeWidth={2.4} />
                {irr && <line x1={sx(iDay)} x2={sx(iDay)} y1={sy(0)} y2={sy(62)} stroke={`hsl(${HUE.irr} 70% 45%)`} strokeWidth={1.5} strokeDasharray="3 3" />}
                <circle cx={sx(d)} cy={sy(now.k)} r={4.5} fill={`hsl(${HUE.k} 70% 45%)`} />
              </>
            )}
          </Plot>
        </div>
        <div className="min-w-0"><CellDrawing day={d} /></div>
      </div>
      <p className="text-xs text-muted-foreground">{cellShape(d).note}</p>

      <div className="mt-3">
        <Plot w={360} h={170} x={[0, maxDay]} y={[0, 11]} xLabel="Day of storage" yLabel="micromol / g Hb" xTicks={[0, 7, 14, 21, 28, 35, 42].filter((t) => t <= maxDay)} yTicks={[0, 2, 4, 6, 8, 10]} title="2,3-DPG and ATP against day of storage">
          {(sx, sy) => (
            <>
              <path d={pathOf(dpgPts, sx, sy)} fill="none" stroke="hsl(210 75% 50%)" strokeWidth={2.4} />
              <path d={pathOf(atpPts, sx, sy)} fill="none" stroke="hsl(145 60% 40%)" strokeWidth={2.4} strokeDasharray="5 3" />
              <circle cx={sx(d)} cy={sy(now.dpg)} r={4} fill="hsl(210 75% 45%)" />
              <circle cx={sx(d)} cy={sy(now.atp)} r={4} fill="hsl(145 60% 35%)" />
              <text x={sx(maxDay * 0.55)} y={sy(9.6)} fontSize={10} fill="hsl(210 75% 50%)">2,3-DPG</text>
              <text x={sx(maxDay * 0.55)} y={sy(8.2)} fontSize={10} fill="hsl(145 60% 40%)">ATP (dashed)</text>
            </>
          )}
        </Plot>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Potassium" value={`${now.k.toFixed(1)} mmol/L`} tone={`hsl(${HUE.k} 70% 45%)`} />
        <Stat label="2,3-DPG" value={`${now.dpg.toFixed(1)}`} />
        <Stat label="pH at 37 °C" value={now.ph.toFixed(2)} />
        <Stat label="Haemolysis" value={`${now.hemolysis.toFixed(2)}%`} />
      </div>
      <div className="mt-2"><Verdict tone={hv.tone} title={hv.text}>Measured in SAGM: pH 6.93 on day 2 falling to 6.38 on day 42, ATP 6.0 to 4.0 micromol/g Hb, haemolysis 0.01% to 0.20%. 2,3-DPG was 10.5 micromol/g Hb on day 0, 7.2 on day 7 and about 2 by day 14, so a unit past two weeks releases oxygen poorly until the cell makes more.</Verdict></div>

      <div className="mt-4 rounded-xl border p-3">
        <div className="text-sm font-semibold">What that potassium means for a patient</div>
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
          <Segmented label="Patient" value={who} options={K_PATIENTS.map((x) => ({ v: x.v, l: x.l }))} onChange={(v) => { setWho(v); const q = K_PATIENTS.find((x) => x.v === v); if (q) setMlPerKg(q.ml); }} />
          <Slider label="Volume" value={mlPerKg} min={2} max={30} onChange={setMlPerKg} unit=" mL/kg" />
          <Slider label="Given over" value={hours} min={0.5} max={4} step={0.5} onChange={setHours} unit=" h" />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Volume" value={`${load.volumeMl.toFixed(0)} mL`} />
          <Stat label="Supernatant" value={`${load.supernatantMl.toFixed(0)} mL`} />
          <Stat label="Potassium delivered" value={`${load.mmol.toFixed(2)} mmol`} tone={`hsl(${HUE.k} 70% 45%)`} />
          <Stat label="Per kg" value={`${load.mmolPerKg.toFixed(2)} mmol/kg`} />
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {load.volumeMl.toFixed(0)} mL at a haematocrit of 65% leaves {load.supernatantMl.toFixed(0)} mL of supernatant; at {now.k.toFixed(1)} mmol/L that is {load.mmol.toFixed(2)} mmol, or {load.mmolPerKg.toFixed(2)} mmol/kg, delivered over {hours} h ({load.mmolPerKgPerHour.toFixed(2)} mmol/kg/h). Only the supernatant carries free potassium, so the haematocrit is part of the sum. One red cell transfusion can double an infant plasma potassium; washing an irradiated unit cut supernatant potassium from over 20 to 0.8 mmol/L.
        </p>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 3. age-of-blood ───────────────────────── */

const SCALES = {
  diff: { nullAt: 0, min: -6, max: 8, ticks: [-5, 0, 5], unit: 'percentage points' },
  ratio: { nullAt: 1, min: 0.75, max: 1.3, ticks: [0.8, 1.0, 1.2], unit: 'ratio' },
  other: { nullAt: 0, min: -1, max: 1, ticks: [-1, 0, 1], unit: 'MODS points' },
} as const;

function ForestRow({ kind, point, lo, hi, selected }: { kind: 'diff' | 'ratio' | 'other'; point: number; lo: number; hi: number; selected: boolean }) {
  const s = SCALES[kind];
  const w = 300;
  const sx = (v: number) => 8 + ((clamp(v, s.min, s.max) - s.min) / (s.max - s.min)) * (w - 16);
  return (
    <svg viewBox={`0 0 ${w} 40`} className="h-auto w-full" role="img" aria-label={`Effect ${point} with confidence interval ${lo} to ${hi}`}>
      <title>{`Point estimate ${point}, 95% CI ${lo} to ${hi}`}</title>
      <line x1={8} x2={w - 8} y1={22} y2={22} stroke="currentColor" strokeOpacity={0.25} />
      {s.ticks.map((t) => (
        <g key={t}>
          <line x1={sx(t)} x2={sx(t)} y1={18} y2={26} stroke="currentColor" strokeOpacity={0.35} />
          <text x={sx(t)} y={37} fontSize={9} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{t}</text>
        </g>
      ))}
      <line x1={sx(s.nullAt)} x2={sx(s.nullAt)} y1={6} y2={28} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="3 2" />
      <line x1={sx(lo)} x2={sx(hi)} y1={14} y2={14} stroke={`hsl(${selected ? 275 : 210} 70% 50%)`} strokeWidth={3} strokeLinecap="round" />
      <line x1={sx(lo)} x2={sx(lo)} y1={9} y2={19} stroke={`hsl(${selected ? 275 : 210} 70% 50%)`} strokeWidth={2} />
      <line x1={sx(hi)} x2={sx(hi)} y1={9} y2={19} stroke={`hsl(${selected ? 275 : 210} 70% 50%)`} strokeWidth={2} />
      <circle cx={sx(point)} cy={14} r={5} fill={`hsl(${selected ? 275 : 210} 70% 45%)`} />
    </svg>
  );
}

function AgeOfBlood() {
  const [pick, setPick] = useState('able');
  const t = TRIALS.find((x) => x.id === pick) ?? TRIALS[0];
  return (
    <Frame
      id="age-of-blood"
      title="Age of blood: six randomised trials"
      sub="Every interval crosses the line of no difference. Tap a trial for its population, comparison and numbers."
      src={['co-able', 'co-inform', 'co-recess', 'co-transfuse', 'co-aripi', 'co-abcpicu']}
    >
      <div className="space-y-1">
        {TRIALS.map((x) => (
          <button
            key={x.id}
            type="button"
            onClick={() => setPick(x.id)}
            aria-pressed={pick === x.id}
            className={cn('grid w-full grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-2 rounded-xl border px-2 py-1 text-left transition', pick === x.id ? 'border-primary bg-primary/5' : 'hover:bg-muted')}
          >
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{x.name}</span>
              <span className="block text-[10px] text-muted-foreground">{x.year} · {x.kind === 'diff' ? 'risk difference' : x.kind === 'ratio' ? 'ratio' : 'MODS'}</span>
            </span>
            <span className="min-w-0"><ForestRow kind={x.kind} point={x.point} lo={x.lo} hi={x.hi} selected={pick === x.id} /></span>
          </button>
        ))}
      </div>
      <div className="mt-3 rounded-xl border p-3">
        <div className="font-semibold">{t.name} ({t.year})</div>
        <Row k="Population">{t.population}</Row>
        <Row k="Comparison">{t.comparison}</Row>
        <Row k="Outcome">{t.outcome}</Row>
        <Row k="Result">{t.result}</Row>
      </div>
      <div className="mt-3">
        <Verdict tone="ok" title="Standard issue, oldest compatible unit first, is correct practice">
          Three scales are drawn here because the trials reported three measures: absolute risk difference in percentage points (ABLE, TRANSFUSE, ABC-PICU), a ratio (INFORM odds ratio, ARIPI relative risk) and a difference in organ dysfunction score (RECESS). Each row is drawn against its own axis with the null value marked. Ask for fresh red cells only where the reason is the potassium load in a rapid large-volume transfusion, or an intrauterine or exchange transfusion.
        </Verdict>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 4. plt-safety ───────────────────────── */

const ORGANISMS: { v: string; l: string; doubling: number; lag: number; note: string }[] = [
  { v: 'cons', l: 'Skin flora, slow', doubling: 6, lag: 12, note: 'Coagulase-negative staphylococcus from the venepuncture site: a long lag, then slow doubling. The commonest contaminant and the one a 24-hour culture misses.' },
  { v: 'staph', l: 'Staphylococcus aureus', doubling: 3, lag: 6, note: 'Faster, and able to reach a dangerous concentration inside the dating period.' },
  { v: 'gneg', l: 'Gram-negative, fast', doubling: 1, lag: 2, note: 'Serratia or Klebsiella from asymptomatic donor bacteraemia or a contaminated collection. It reaches 10^9 CFU/mL within two days and is the organism that kills.' },
];

function PltSafety() {
  const [org, setOrg] = useState('cons');
  const [inoculum, setInoculum] = useState(1);
  const [strategy, setStrategy] = useState<Strategy>('lvds36');
  const o = ORGANISMS.find((x) => x.v === org) ?? ORGANISMS[0];
  const s = STRATEGIES[strategy];
  const r = pltSafety(strategy, inoculum, o.doubling, o.lag);
  const pts = useMemo(
    () => Array.from({ length: 85 }, (_, i) => [i * 2, Math.log10(Math.max(0.1, bacterialCfu(i * 2, inoculum, o.doubling, o.lag)))] as [number, number]),
    [inoculum, o.doubling, o.lag],
  );
  const fmt = (v: number) => (v >= 1e6 ? `${(v / 1e6).toFixed(0)} x 10^6` : v >= 1000 ? `${(v / 1000).toFixed(1)} x 10^3` : v.toFixed(1));
  return (
    <Frame
      id="plt-safety"
      title="Seed a platelet unit and test it"
      sub="Set the organism and the inoculum at collection, choose an FDA bacterial risk control strategy, and see whether the test catches it before the unit is issued."
      src={['co-fdabact', 'co-pltsepsis', 'co-intercept']}
    >
      <Presets
        items={[
          { l: 'One skin organism, culture at 36 h', v: { o: 'cons', i: 1, s: 'lvds36' as Strategy } },
          { l: 'One skin organism, 7-day dating', v: { o: 'cons', i: 1, s: 'twoRapid' as Strategy } },
          { l: 'Fast gram-negative', v: { o: 'gneg', i: 1, s: 'twoCulture3' as Strategy } },
          { l: 'Pathogen reduction', v: { o: 'gneg', i: 10, s: 'pathogen' as Strategy } },
        ]}
        onPick={(v) => { setOrg(v.o); setInoculum(v.i); setStrategy(v.s); }}
      />
      <div className="mt-3 grid gap-3">
        <Segmented label="Organism" value={org} options={ORGANISMS.map((x) => ({ v: x.v, l: x.l }))} onChange={setOrg} />
        <Slider label="Inoculum at collection" value={inoculum} min={1} max={100} onChange={setInoculum} unit=" CFU/mL" hint={o.note} accent={`hsl(${HUE.plt} 80% 45%)`} />
        <Segmented label="Risk control strategy" value={strategy} options={(Object.keys(STRATEGIES) as Strategy[]).map((k) => ({ v: k, l: STRATEGIES[k].label }))} onChange={setStrategy} />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{s.detail}{s.apheresisOnly ? ' Apheresis collections only.' : ''}</p>

      <div className="mt-3">
        <Plot w={360} h={210} x={[0, 168]} y={[-1, 9]} xLabel="Hours after collection" yLabel="log10 CFU/mL" xTicks={[0, 24, 48, 72, 96, 120, 144, 168]} yTicks={[0, 2, 4, 6, 8]} title="Bacterial growth against the detection limits of the tests">
          {(sx, sy) => (
            <>
              <rect x={sx(s.shelf * 24)} y={sy(9)} width={Math.max(0, sx(168) - sx(s.shelf * 24))} height={sy(-1) - sy(9)} fill="currentColor" opacity={0.06} />
              <line x1={sx(0)} x2={sx(168)} y1={sy(Math.log10(LOD.culture))} y2={sy(Math.log10(LOD.culture))} stroke="hsl(145 60% 40%)" strokeDasharray="4 3" />
              <text x={sx(2)} y={sy(Math.log10(LOD.culture)) - 4} fontSize={9} fill="hsl(145 60% 40%)">culture 1 to 10 CFU/mL</text>
              <line x1={sx(0)} x2={sx(168)} y1={sy(Math.log10(LOD.rapid))} y2={sy(Math.log10(LOD.rapid))} stroke="hsl(35 85% 45%)" strokeDasharray="4 3" />
              <text x={sx(2)} y={sy(Math.log10(LOD.rapid)) - 4} fontSize={9} fill="hsl(35 85% 45%)">rapid test 10^3 to 10^5</text>
              <line x1={sx(0)} x2={sx(168)} y1={sy(5)} y2={sy(5)} stroke="hsl(355 75% 50%)" strokeDasharray="2 2" strokeOpacity={0.7} />
              <path d={pathOf(pts, sx, sy)} fill="none" stroke={`hsl(${HUE.plt} 85% 42%)`} strokeWidth={2.4} />
              {s.primaryH !== null && (
                <g>
                  <line x1={sx(s.primaryH)} x2={sx(s.primaryH)} y1={sy(-1)} y2={sy(9)} stroke="hsl(145 60% 40%)" strokeWidth={1.5} />
                  <text x={sx(s.primaryH)} y={sy(8.6)} fontSize={9} textAnchor="middle" fill="hsl(145 60% 40%)">{s.primaryH} h</text>
                </g>
              )}
              {s.secondary && (
                <g>
                  <line x1={sx(s.secondary.h)} x2={sx(s.secondary.h)} y1={sy(-1)} y2={sy(9)} stroke={s.secondary.kind === 'rapid' ? 'hsl(35 85% 45%)' : 'hsl(145 60% 40%)'} strokeWidth={1.5} strokeDasharray="3 2" />
                  <text x={sx(s.secondary.h)} y={sy(7.8)} fontSize={9} textAnchor="middle" fill={s.secondary.kind === 'rapid' ? 'hsl(35 85% 45%)' : 'hsl(145 60% 40%)'}>{s.secondary.h} h</text>
                </g>
              )}
              <line x1={sx(s.shelf * 24)} x2={sx(s.shelf * 24)} y1={sy(-1)} y2={sy(9)} stroke="currentColor" strokeOpacity={0.5} />
              <text x={sx(s.shelf * 24) - 3} y={sy(0.2)} fontSize={9} textAnchor="end" fill="currentColor" className="text-muted-foreground">outdate, day {s.shelf}</text>
            </>
          )}
        </Plot>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="At 24 h" value={`${fmt(bacterialCfu(24, inoculum, o.doubling, o.lag))}`} />
        <Stat label="At 36 h" value={`${fmt(bacterialCfu(36, inoculum, o.doubling, o.lag))}`} />
        <Stat label="At 48 h" value={`${fmt(bacterialCfu(48, inoculum, o.doubling, o.lag))}`} />
        <Stat label={`On day ${s.shelf}`} value={`${fmt(r.cfuAtOutdate)}`} tone={r.cfuAtOutdate >= 1e5 ? 'hsl(355 75% 45%)' : undefined} />
      </div>

      <div className="mt-3">
        <Verdict
          tone={r.verdict}
          title={
            r.detectedBy === 'pathogen reduction'
              ? 'Inactivated before storage: nothing grows'
              : r.detectedAtH !== null
                ? `Caught by the ${r.detectedBy} at ${r.detectedAtH} h, and the unit earns ${s.shelf}-day dating`
                : `Missed: this unit would be issued with ${fmt(r.cfuAtOutdate)} CFU/mL on day ${s.shelf}`
          }
        >
          {r.detectedBy === 'pathogen reduction'
            ? 'Amotosalen and UVA cross-link nucleic acid, so bacteria, viruses, parasites and donor T cells cannot replicate. The label also names it an alternative to gamma irradiation for TA-GVHD, and marks CMV as not tested.'
            : r.detectedAtH !== null
              ? `At ${r.detectedAtH} h the bag held ${fmt(bacterialCfu(r.detectedAtH, inoculum, o.doubling, o.lag))} CFU/mL, above the limit of the test used. Delay and volume are what make a culture work: ${s.primaryMl} mL into both bottles, taken late enough for the organism to have multiplied.`
              : `The sample was taken while the bag held too few organisms. With a ${o.doubling}-hour doubling time and a ${o.lag}-hour lag, the concentration at sampling was below the detection limit, and the unit then had days to grow. This is the gap that delayed large-volume sampling, a secondary test or pathogen reduction is designed to close.`}
        </Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">About 4 to 7 platelet septic fatalities a year are reported to the FDA, with likely under-reporting. FDA set 1 October 2021 as a reasonable date for implementing these strategies. The growth model is a doubling curve with a stationary phase at 10^9 CFU/mL; the detection limits are those reported for culture and for rapid Pan Genera detection.</p>
    </Frame>
  );
}

/* ───────────────────────── 5. swirl-bag ───────────────────────── */

interface BagCase {
  id: string;
  label: string;
  swirl: boolean;
  hue: number;
  sat: number;
  bubbles: boolean;
  clumps: boolean;
  issue: boolean;
  why: string;
}
const BAG_CASES: BagCase[] = [
  { id: 'b1', label: 'Day 3 apheresis unit, agitated until now', swirl: true, hue: 42, sat: 70, bubbles: false, clumps: false, issue: true, why: 'Swirling is the shimmer of discoid platelets. A unit that swirls has a pH above 6.2 and intact discs: issue it.' },
  { id: 'b2', label: 'Day 5 unit, no swirl, bag feels distended', swirl: false, hue: 30, sat: 45, bubbles: true, clumps: false, issue: false, why: 'Loss of swirling with gas-related distension is the classic look of bacterial growth with a falling pH. Quarantine, culture the bag and tell the blood centre.' },
  { id: 'b3', label: 'Day 4 unit with visible white clumps', swirl: false, hue: 44, sat: 60, bubbles: false, clumps: true, issue: false, why: 'Visible aggregates mean the platelets have clumped, often after a cold excursion or a failed agitator. The increment would be poor and the clumps could be fibrin: quarantine.' },
  { id: 'b4', label: 'Day 2 unit in platelet additive solution, paler than usual', swirl: true, hue: 46, sat: 28, bubbles: false, clumps: false, issue: true, why: 'Additive solution replaces about two thirds of the plasma, so the unit looks pale. It still swirls, so issue it: pale is not the same as discoloured.' },
  { id: 'b5', label: 'Day 5 unit, dark and brownish, no swirl', swirl: false, hue: 18, sat: 65, bubbles: false, clumps: false, issue: false, why: 'Discolouration with loss of swirling is a reject. Do not warm it, do not resuspend it, and do not rely on a negative rapid test, which sees only 10^3 to 10^5 CFU/mL.' },
];

function BagPicture({ c, t }: { c: BagCase; t: number }) {
  const off = c.swirl ? Math.sin(t / 420) * 6 : 0;
  return (
    <svg viewBox="0 0 160 150" className="h-auto w-full" role="img" aria-label={c.label}>
      <title>{`${c.label}: ${c.swirl ? 'swirling present' : 'no swirling'}`}</title>
      <rect x={38} y={6} width={84} height={14} rx={4} fill="hsl(var(--muted))" stroke="currentColor" strokeOpacity={0.4} />
      <rect x={34} y={20} width={92} height={116} rx={10} fill="hsl(var(--card))" stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.2} />
      <rect x={38} y={24} width={84} height={108} rx={8} fill={`hsl(${c.hue} ${c.sat}% ${c.sat > 50 ? 55 : 72}%)`} />
      {c.swirl &&
        [0, 1, 2].map((i) => (
          <ellipse key={i} cx={80 + off} cy={50 + i * 28} rx={30 - i * 3} ry={8} fill="white" opacity={0.3} />
        ))}
      {c.clumps && [0, 1, 2, 3, 4].map((i) => <circle key={i} cx={52 + ((i * 37) % 60)} cy={44 + ((i * 53) % 74)} r={4.5 + (i % 2)} fill="white" opacity={0.85} />)}
      {c.bubbles && [0, 1, 2, 3].map((i) => <circle key={i} cx={56 + i * 16} cy={32 + (i % 2) * 7} r={5} fill="white" opacity={0.5} stroke="currentColor" strokeOpacity={0.3} />)}
      <text x={80} y={146} fontSize={9} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{c.swirl ? 'swirling present' : 'no swirling'}</text>
    </svg>
  );
}

function SwirlBag() {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(0);
  const [t, setT] = useState(0);
  const [paused, setPaused] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true);
  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let stop = false;
    const loop = () => {
      if (stop) return;
      if (document.hidden) {
        setPaused(true);
        return;
      }
      setT((v) => v + 16);
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => {
      stop = true;
      window.cancelAnimationFrame(raf);
    };
  }, [paused]);
  const c = BAG_CASES[i];
  const choose = (v: boolean) => {
    if (pick !== null) return;
    setPick(v);
    setDone((d) => d + 1);
    if (v === c.issue) setScore((s) => s + 1);
  };
  return (
    <Frame id="swirl-bag" title="Inspect the bag before it hangs" sub="The last filter before the patient. Decide issue or quarantine, then read why." src={['co-pltsepsis', 'co-circular', 'co-cfr64024']}>
      <div className="grid gap-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
        <div className="min-w-0">
          <BagPicture c={c} t={t} />
          <Button variant="ghost" className="mt-1 w-full text-xs" onClick={() => setPaused(!paused)}>{paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />} {paused ? 'Animate the swirl' : 'Pause'}</Button>
        </div>
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">Unit {i + 1} of {BAG_CASES.length} · {score} of {done} right</div>
          <div className="mt-1 rounded-xl border-2 border-dashed p-3 text-sm font-medium">{c.label}</div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" disabled={pick !== null} onClick={() => choose(true)} className={cn('rounded-xl border p-2.5 text-sm font-semibold transition', pick === null && 'hover:border-primary hover:bg-primary/5', pick !== null && c.issue && 'ring-2 ring-emerald-500', pick === true && !c.issue && 'ring-2 ring-rose-500 opacity-80')}>
              Issue it
            </button>
            <button type="button" disabled={pick !== null} onClick={() => choose(false)} className={cn('rounded-xl border p-2.5 text-sm font-semibold transition', pick === null && 'hover:border-primary hover:bg-primary/5', pick !== null && !c.issue && 'ring-2 ring-emerald-500', pick === false && c.issue && 'ring-2 ring-rose-500 opacity-80')}>
              Quarantine
            </button>
          </div>
          {pick !== null && (
            <div className="fade-in mt-3 rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite">
              <span className="font-semibold">{pick === c.issue ? 'Right: ' : `It should be ${c.issue ? 'issued' : 'quarantined'}: `}</span>
              {c.why}
              <div className="mt-2 flex justify-end gap-2">
                {i + 1 < BAG_CASES.length ? (
                  <Button onClick={() => { setI(i + 1); setPick(null); }}>Next unit</Button>
                ) : (
                  <Button variant="outline" onClick={() => { setI(0); setPick(null); setScore(0); setDone(0); }}><RotateCcw className="h-4 w-4" /> Again</Button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 6. plt-choice ───────────────────────── */

const SHELF: PltUnit[] = [
  { id: 'A-101', abo: 'A', rhd: false, plasmaMl: 100, irradiated: true, hlaMatched: false, dayOfShelf: 4, shelf: 5 },
  { id: 'A-102', abo: 'A', rhd: true, plasmaMl: 280, irradiated: false, hlaMatched: false, dayOfShelf: 2, shelf: 7 },
  { id: 'O-103', abo: 'O', rhd: false, plasmaMl: 300, irradiated: true, hlaMatched: false, dayOfShelf: 1, shelf: 5 },
  { id: 'O-104', abo: 'O', rhd: false, plasmaMl: 95, irradiated: true, hlaMatched: true, dayOfShelf: 3, shelf: 5 },
  { id: 'B-105', abo: 'B', rhd: true, plasmaMl: 270, irradiated: true, hlaMatched: false, dayOfShelf: 2, shelf: 7 },
  { id: 'AB-106', abo: 'AB', rhd: true, plasmaMl: 260, irradiated: false, hlaMatched: false, dayOfShelf: 1, shelf: 5 },
];
const ABOS: { v: Abo; l: string }[] = [{ v: 'O', l: 'O' }, { v: 'A', l: 'A' }, { v: 'B', l: 'B' }, { v: 'AB', l: 'AB' }];

function PltChoice() {
  const [abo, setAbo] = useState<Abo>('A');
  const [rhd, setRhd] = useState(false);
  const [weightKg, setWeightKg] = useState(62);
  const [needsIrradiation, setNeedsIrradiation] = useState(true);
  const [hlaRefractory, setHlaRefractory] = useState(false);
  const [childbearing, setChildbearing] = useState(true);
  const ranked = useMemo(
    () => rankPlatelets({ abo, rhd, weightKg, needsIrradiation, hlaRefractory, childbearing }, SHELF),
    [abo, rhd, weightKg, needsIrradiation, hlaRefractory, childbearing],
  );
  return (
    <Frame
      id="plt-choice"
      title="Rank the platelet shelf for this patient"
      sub="Six units, one patient. The tool ranks them and gives a reason for every point gained or lost."
      src={['co-circular', 'co-antid', 'co-scot', 'co-intercept']}
    >
      <Presets
        items={[
          { l: 'Woman on fludarabine, 62 kg', v: { abo: 'A' as Abo, rhd: false, w: 62, irr: true, hla: false, cb: true } },
          { l: 'Child 9 kg, group A', v: { abo: 'A' as Abo, rhd: true, w: 9, irr: false, hla: false, cb: false } },
          { l: 'Refractory man, group O', v: { abo: 'O' as Abo, rhd: true, w: 80, irr: false, hla: true, cb: false } },
          { l: 'Group AB, no requirements', v: { abo: 'AB' as Abo, rhd: true, w: 75, irr: false, hla: false, cb: false } },
        ]}
        onPick={(v) => { setAbo(v.abo); setRhd(v.rhd); setWeightKg(v.w); setNeedsIrradiation(v.irr); setHlaRefractory(v.hla); setChildbearing(v.cb); }}
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Segmented label="Patient ABO group" value={abo} options={ABOS} onChange={setAbo} />
        <Slider label="Weight" value={weightKg} min={3} max={110} onChange={setWeightKg} unit=" kg" hint="The plasma hazard of an out-of-group bag is measured per kg" />
        <Toggle label="RhD positive" on={rhd} onChange={setRhd} />
        <Toggle label="Needs irradiated components" on={needsIrradiation} onChange={setNeedsIrradiation} hint="Purine analogue, transplant, Hodgkin, HLA-selected units" />
        <Toggle label="Immune refractory, HLA antibodies" on={hlaRefractory} onChange={setHlaRefractory} />
        <Toggle label="Could become pregnant" on={childbearing} onChange={setChildbearing} hint="Changes the weight given to RhD" />
      </div>
      <div className="mt-3 space-y-2" aria-live="polite">
        {ranked.map((r, k) => (
          <div key={r.unit.id} className={cn('rounded-xl border p-2.5', k === 0 && !r.blocked && 'border-emerald-500/50 bg-emerald-500/5', r.blocked && 'opacity-70')}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold">
                {k === 0 && !r.blocked ? 'Issue first: ' : ''}
                {r.unit.id} · group {r.unit.abo} {r.unit.rhd ? 'RhD positive' : 'RhD negative'}
              </span>
              <span className="text-xs text-muted-foreground">
                {r.unit.plasmaMl} mL plasma · {r.unit.irradiated ? 'irradiated' : 'not irradiated'}
                {r.unit.hlaMatched ? ' · HLA selected' : ''} · day {r.unit.dayOfShelf} of {r.unit.shelf}
              </span>
            </div>
            <ul className="mt-1 space-y-0.5 text-sm">
              {r.reasons.map((x, j) => (
                <li key={j} className="flex gap-1.5">
                  <span className={cn('mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full', x.tone === 'ok' ? 'bg-emerald-500' : x.tone === 'warn' ? 'bg-amber-500' : 'bg-rose-500')} />
                  <span className="min-w-0">{x.text}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Frame>
  );
}

/* ───────────────────────── 7. factor-shelf ───────────────────────── */

const PLASMA_KEYS = Object.keys(PLASMA) as PlasmaProduct[];
const FACTOR_ORDER = ['Fibrinogen', 'Factor V', 'Factor VIII', 'Factor IX', 'von Willebrand factor', 'ADAMTS13', 'Protein C', 'Protein S'];

function FactorShelf() {
  const [product, setProduct] = useState<PlasmaProduct>('thawed');
  const [hours, setHours] = useState(24);
  const spec = PLASMA[product];
  const maxH = Math.min(120, spec.windowH);
  const h = Math.min(hours, maxH);
  useEffect(() => {
    setHours((v) => Math.min(v, Math.min(120, PLASMA[product].windowH)));
  }, [product]);
  const levels = factorAfterThaw(h, product);
  const expired = h >= spec.windowH && spec.windowH <= 120;
  return (
    <Frame
      id="factor-shelf"
      title="What is left in the bag, and for how long"
      sub="Pick a plasma or cryoprecipitate product and move the clock after thawing. The bars are activity as a percentage of the fresh value."
      src={['co-thawed', 'co-circular', 'co-cfr61053', 'co-octaplas', 'co-prcryo']}
    >
      <Segmented label="Product" value={product} options={PLASMA_KEYS.map((k) => ({ v: k, l: PLASMA[k].label.split(' (')[0].split(', ')[0] }))} onChange={setProduct} />
      <div className="mt-3">
        <Slider label="Hours since thawing" value={h} min={0} max={maxH} onChange={setHours} unit=" h" accent={`hsl(${HUE.plasma} 80% 45%)`} hint={`${spec.label}. ${spec.afterThaw}`} />
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-1.5">
          {FACTOR_ORDER.map((f) => {
            const v = levels[f] ?? 100;
            const low = v < 70;
            return (
              <div key={f} className="grid grid-cols-[9.5rem_minmax(0,1fr)_3rem] items-center gap-2 text-sm">
                <span className="min-w-0 truncate text-muted-foreground" title={f}>{f}</span>
                <span className="h-3 min-w-0 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full transition-all duration-500" style={{ width: `${clamp(v, 0, 100)}%`, background: `hsl(${low ? 10 : 145} ${low ? 80 : 55}% ${low ? 50 : 40}%)` }} />
                </span>
                <span className="tabular-nums text-right font-semibold">{v.toFixed(0)}%</span>
              </div>
            );
          })}
        </div>
        <div className="min-w-0">
          <div className="rounded-xl border p-3">
            <div className="font-semibold">{spec.label}</div>
            <Row k="Frozen">{spec.frozen}</Row>
            <Row k="After thaw">{spec.afterThaw}</Row>
            <Row k="Dose">{spec.dose}</Row>
          </div>
          <ul className="mt-2 space-y-1 text-sm">
            {spec.uses.map((u) => (
              <li key={u} className="flex gap-1.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                <span className="min-w-0">{u}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-3">
        <Verdict
          tone={expired ? 'stop' : levels['Factor VIII'] < 70 ? 'warn' : 'ok'}
          title={
            expired
              ? `Past the window: ${spec.afterThaw.toLowerCase()}`
              : product === 'cryopoor'
                ? 'Cryoprecipitate reduced plasma is short of fibrinogen, factor VIII and von Willebrand factor by design'
                : levels['Factor VIII'] < 70
                  ? `Factor VIII is down to ${levels['Factor VIII'].toFixed(0)}% and factor V to ${levels['Factor V'].toFixed(0)}%`
                  : 'Every factor still near its starting activity'
          }
        >
          Across 5 days at 2 to 6 °C, factor V falls from 98.7% to 78.7% and factor VIII from 97.7% to 55.5%, while factor IX, von Willebrand factor and fibrinogen do not fall significantly. That is why 5-day thawed plasma suits a bleeding trauma patient and does not suit congenital factor V or factor VIII replacement, and why factor IX replacement is unaffected by the age of the thawed unit.
        </Verdict>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 8. cryo-dose ───────────────────────── */

function CryoDose() {
  const [weightKg, setWeightKg] = useState(68);
  const [bv, setBv] = useState(70);
  const [hct, setHct] = useState(30);
  const [current, setCurrent] = useState(90);
  const [target, setTarget] = useState(200);
  const [mgPerUnit, setMgPerUnit] = useState(250);
  const r = fibrinogenNeed(weightKg, bv, hct / 100, current, Math.max(current, target), mgPerUnit);
  const prPools = Math.max(1, Math.ceil(r.mgNeeded / 778));
  return (
    <Frame
      id="cryo-dose"
      title="Fibrinogen: how much, from which product"
      sub="The plasma-volume method for cryoprecipitate beside the labelled formula for concentrate, with every assumption on the screen."
      src={['co-circular', 'co-cfr64054', 'co-riastap', 'co-prcryo']}
    >
      <Presets
        items={[
          { l: 'Postpartum, 68 kg', v: { w: 68, bv: 70, hct: 30, c: 90, t: 200 } },
          { l: 'Trauma, 85 kg', v: { w: 85, bv: 70, hct: 28, c: 120, t: 200 } },
          { l: 'Child 18 kg', v: { w: 18, bv: 75, hct: 32, c: 80, t: 150 } },
          { l: 'Term newborn 3.4 kg', v: { w: 3.4, bv: 85, hct: 45, c: 70, t: 150 } },
        ]}
        onPick={(v) => { setWeightKg(v.w); setBv(v.bv); setHct(v.hct); setCurrent(v.c); setTarget(v.t); }}
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Weight" value={weightKg} min={1} max={120} step={0.5} onChange={setWeightKg} unit=" kg" />
        <Segmented label="Blood volume" value={String(bv)} options={BLOOD_VOLUME.map((b) => ({ v: String(b.v), l: `${b.v} mL/kg` }))} onChange={(v) => setBv(Number(v))} />
        <Slider label="Haematocrit" value={hct} min={15} max={60} onChange={setHct} unit=" %" hint="Fibrinogen distributes in the plasma, so this correction is part of the sum" />
        <Slider label="Assumed fibrinogen per cryoprecipitate unit" value={mgPerUnit} min={150} max={400} step={10} onChange={setMgPerUnit} unit=" mg" hint="At least 150 mg is the stated content; the typical unit holds more. There is no federal fibrinogen minimum." />
        <Slider label="Current fibrinogen" value={current} min={20} max={300} step={5} onChange={setCurrent} unit=" mg/dL" accent="hsl(10 80% 50%)" />
        <Slider label="Target fibrinogen" value={Math.max(current, target)} min={100} max={300} step={5} onChange={setTarget} unit=" mg/dL" accent="hsl(145 55% 40%)" />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Plasma volume" value={`${r.plasmaVolumeMl.toFixed(0)} mL`} />
        <Stat label="Deficit" value={`${r.deficitMgPerDl.toFixed(0)} mg/dL`} />
        <Stat label="Fibrinogen needed" value={`${(r.mgNeeded / 1000).toFixed(2)} g`} tone={`hsl(${HUE.plasma} 80% 40%)`} />
        <Stat label="Cryoprecipitate" value={`${r.cryoUnits} units`} />
      </div>
      <div className="mt-2 rounded-xl bg-muted/60 p-3 text-sm">
        <div className="font-semibold">The arithmetic, line by line</div>
        <Row k="Plasma volume">{weightKg} kg x {bv} mL/kg x (1 - {(hct / 100).toFixed(2)}) = {r.plasmaVolumeMl.toFixed(0)} mL, which is {(r.plasmaVolumeMl / 100).toFixed(1)} dL</Row>
        <Row k="Deficit">{Math.max(current, target)} - {current} = {r.deficitMgPerDl.toFixed(0)} mg/dL</Row>
        <Row k="Milligrams">{r.deficitMgPerDl.toFixed(0)} mg/dL x {(r.plasmaVolumeMl / 100).toFixed(1)} dL = {r.mgNeeded.toFixed(0)} mg</Row>
        <Row k="Cryoprecipitate">{r.mgNeeded.toFixed(0)} mg / {mgPerUnit} mg per unit = {r.cryoUnits} units, that is {Math.ceil(r.cryoUnits / 5)} pool{Math.ceil(r.cryoUnits / 5) === 1 ? '' : 's'} of 5</Row>
        <Row k="Pathogen reduced">{prPools} pool{prPools === 1 ? '' : 's'} of 2 components, at 1556 mg of fibrinogen per pool of 2 and 2845 mg per pool of 4</Row>
        <Row k="Concentrate">({Math.max(current, target)} - {current}) / 1.7 = {r.concentrateMgPerKg.toFixed(1)} mg/kg, that is {(r.concentrateMg / 1000).toFixed(2)} g</Row>
      </div>
      <div className="mt-3">
        <Verdict tone="info" title="Why the two routes disagree">
          The cryoprecipitate arithmetic assumes every milligram you give stays in the plasma, so the real rise is usually smaller than it predicts. The concentrate formula uses a measured median incremental in vivo recovery of 1.7 mg/dL per mg/kg (range 1.30 to 2.73), so it asks for more milligrams to reach the same level. When the fibrinogen level is unknown the label gives 70 mg/kg, which here would be {(weightKg * 70 / 1000).toFixed(1)} g, with a target of 100 mg/dL until haemostasis.
        </Verdict>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 9. product-match ───────────────────────── */

function ProductMatch() {
  return (
    <Sorter
      id="product-match"
      title="Which product replaces what is missing"
      sub="Put each clinical need with the product that replaces it."
      src={['co-riastap', 'co-kcentra', 'co-circular', 'co-prcryo', 'co-octaplas']}
      buckets={[
        { id: 'fib', label: 'Fibrinogen product', hue: 48, hint: 'Concentrate, pathogen-reduced complex or cryoprecipitate' },
        { id: 'plasma', label: 'Plasma', hue: 200, hint: 'FFP, PF24 or thawed plasma' },
        { id: 'pcc', label: 'Prothrombin complex concentrate', hue: 275, hint: 'Factors II, VII, IX and X' },
        { id: 'specific', label: 'Specific factor concentrate', hue: 145, hint: 'The licensed single-factor product' },
      ]}
      items={[
        { text: 'Warfarin, INR 5.2, intracerebral haemorrhage', bucket: 'pcc', why: '35 units of factor IX/kg for an INR of 4 to 6, up to 3500 units, always with vitamin K because the concentrate is cleared long before the liver recovers.' },
        { text: 'Fibrinogen 90 mg/dL in postpartum haemorrhage', bucket: 'fib', why: 'Fibrinogen falls first in obstetric haemorrhage. Concentrate, pathogen-reduced cryoprecipitated fibrinogen complex or cryoprecipitate, dosed from the plasma volume and the deficit.' },
        { text: 'Congenital factor V deficiency, bleeding after dental extraction', bucket: 'plasma', why: 'No factor V concentrate is licensed, so plasma is the only replacement, and the freshest available plasma is preferred because factor V falls about a fifth across 5 days of thawed storage.' },
        { text: 'Factor XI deficiency before surgery', bucket: 'plasma', why: 'Plasma, or a factor XI concentrate where one is licensed. Cryoprecipitate does not contain factor XI.' },
        { text: 'Severe haemophilia A with a joint bleed', bucket: 'specific', why: 'Recombinant or plasma-derived factor VIII. Cryoprecipitate is the historical fallback where no concentrate exists, not the treatment of choice.' },
        { text: 'Type 3 von Willebrand disease with epistaxis, desmopressin unsuitable', bucket: 'specific', why: 'A factor VIII and von Willebrand factor concentrate. Cryoprecipitate contains von Willebrand factor but is the fallback when no concentrate is available.' },
        { text: 'Congenital afibrinogenaemia, bleeding, fibrinogen level not back', bucket: 'fib', why: 'Fibrinogen concentrate at 70 mg/kg when the level is unknown, with a target of 100 mg/dL until haemostasis.' },
        { text: 'Thrombotic thrombocytopenic purpura needing a plasma exchange', bucket: 'plasma', why: 'Plasma is both the replacement fluid and the source of ADAMTS13: FFP, Octaplas at 40 to 60 mL/kg for one plasma volume, or cryoprecipitate-reduced plasma where the multimers are not wanted.' },
        { text: 'Factor XIII deficiency, no concentrate in the hospital', bucket: 'fib', why: 'Cryoprecipitate carries factor XIII as well as fibrinogen, factor VIII and von Willebrand factor, and is the accepted fallback when no factor XIII concentrate is at hand.' },
        { text: 'Liver disease, INR 1.6, liver biopsy planned, no bleeding', bucket: 'plasma', why: 'The answer is no product at all: a unit of plasma has an INR near 1.1 to 1.3 itself, so the achievable fall is small and the volume is not. Plasma is the only product that could even be argued for, and the argument fails.' },
      ]}
    />
  );
}

/* ───────────────────────── 10. attribute-picker ───────────────────────── */

const DIAGNOSES: { v: AttrPatient['diagnosis']; l: string }[] = [
  { v: 'none', l: 'None' },
  { v: 'leukemia', l: 'Acute leukaemia' },
  { v: 'hodgkin', l: 'Hodgkin lymphoma' },
  { v: 'hsct', l: 'Allogeneic transplant' },
  { v: 'scid', l: 'SCID' },
  { v: 'aplastic', l: 'Aplastic anaemia' },
  { v: 'sickle', l: 'Sickle cell disease' },
];
const AGES: { v: AttrPatient['age']; l: string }[] = [
  { v: 'fetus', l: 'Fetus' },
  { v: 'neonate', l: 'Neonate' },
  { v: 'child', l: 'Child' },
  { v: 'adult', l: 'Adult' },
];
const LEVEL_STYLE: Record<AttrLevel, { label: string; cls: string; dot: string }> = {
  required: { label: 'Required', cls: 'border-emerald-500/50 bg-emerald-500/5', dot: 'bg-emerald-500' },
  optional: { label: 'Arguable', cls: 'border-amber-500/50 bg-amber-500/5', dot: 'bg-amber-500' },
  useless: { label: 'Not indicated', cls: 'border-border', dot: 'bg-muted-foreground/40' },
};

const BLANK: AttrPatient = {
  age: 'adult',
  diagnosis: 'none',
  purine: false,
  alemtuzumabHaem: false,
  alemtuzumabMs: false,
  carT: false,
  relativeDonor: false,
  hlaSelected: false,
  granulocytes: false,
  intrauterine: false,
  exchange: false,
  cmvNegativePregnant: false,
  allergicSevere: false,
  antiIgA: false,
  largeVolumeFast: false,
};

function AttributePicker() {
  const [p, setP] = useState<AttrPatient>({ ...BLANK, purine: true });
  const set = (q: Partial<AttrPatient>) => setP({ ...p, ...q });
  const attrs = useMemo(() => attributesFor(p), [p]);
  const order: AttrLevel[] = ['required', 'optional', 'useless'];
  return (
    <Frame
      id="attribute-picker"
      title="Build a patient, get the component attributes"
      sub="Which modifications this patient needs, which are arguable, which are not indicated, each with its reason and the date the requirement ends."
      src={['co-scot', 'co-bowden', 'co-wash', 'co-fdairr', 'co-circular', 'co-jpac', 'co-lifeblood', 'co-k', 'co-able', 'co-aripi', 'co-circularfp']}
    >
      <Presets
        items={[
          { l: 'On fludarabine', v: { ...BLANK, purine: true } },
          { l: 'Day 40 after allogeneic transplant', v: { ...BLANK, age: 'child' as const, diagnosis: 'hsct' as const } },
          { l: 'Alemtuzumab for MS', v: { ...BLANK, alemtuzumabMs: true } },
          { l: 'Neonatal exchange transfusion', v: { ...BLANK, age: 'neonate' as const, exchange: true, largeVolumeFast: true } },
          { l: 'Anti-IgA with anaphylaxis', v: { ...BLANK, antiIgA: true, allergicSevere: true } },
          { l: 'Well adult, first transfusion', v: { ...BLANK } },
        ]}
        onPick={setP}
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Segmented label="Age" value={p.age} options={AGES} onChange={(age) => set({ age })} />
        <Segmented label="Diagnosis" value={p.diagnosis} options={DIAGNOSES} onChange={(diagnosis) => set({ diagnosis })} />
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Toggle label="Purine analogue" on={p.purine} onChange={(purine) => set({ purine })} hint="Fludarabine, cladribine, bendamustine" />
        <Toggle label="Alemtuzumab, haematological" on={p.alemtuzumabHaem} onChange={(alemtuzumabHaem) => set({ alemtuzumabHaem })} />
        <Toggle label="Alemtuzumab for MS or a solid organ" on={p.alemtuzumabMs} onChange={(alemtuzumabMs) => set({ alemtuzumabMs })} />
        <Toggle label="CAR-T therapy" on={p.carT} onChange={(carT) => set({ carT })} />
        <Toggle label="Donation from a blood relative" on={p.relativeDonor} onChange={(relativeDonor) => set({ relativeDonor })} />
        <Toggle label="HLA selected platelets" on={p.hlaSelected} onChange={(hlaSelected) => set({ hlaSelected })} />
        <Toggle label="Granulocytes" on={p.granulocytes} onChange={(granulocytes) => set({ granulocytes })} />
        <Toggle label="Intrauterine transfusion" on={p.intrauterine} onChange={(intrauterine) => set({ intrauterine })} />
        <Toggle label="Exchange transfusion" on={p.exchange} onChange={(exchange) => set({ exchange })} />
        <Toggle label="CMV negative or unknown in pregnancy" on={p.cmvNegativePregnant} onChange={(cmvNegativePregnant) => set({ cmvNegativePregnant })} />
        <Toggle label="Severe or recurrent allergic reactions" on={p.allergicSevere} onChange={(allergicSevere) => set({ allergicSevere })} />
        <Toggle label="Documented anti-IgA with anaphylaxis" on={p.antiIgA} onChange={(antiIgA) => set({ antiIgA })} />
        <Toggle label="Rapid large-volume transfusion in a small child" on={p.largeVolumeFast} onChange={(largeVolumeFast) => set({ largeVolumeFast })} />
      </div>
      <div className="mt-3 space-y-2" aria-live="polite">
        {order.map((lv) =>
          attrs.filter((a) => a.level === lv).map((a) => (
            <div key={a.name} className={cn('rounded-xl border p-2.5', LEVEL_STYLE[lv].cls)}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold">{a.name}</span>
                <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                  <span className={cn('h-2 w-2 rounded-full', LEVEL_STYLE[lv].dot)} />
                  {LEVEL_STYLE[lv].label}
                </span>
              </div>
              <p className="mt-1 text-sm">{a.why}</p>
              {a.duration && <p className="mt-1 text-sm font-medium">How long: {a.duration}</p>}
            </div>
          )),
        )}
      </div>
    </Frame>
  );
}

/* ───────────────────────── 11. leuko-filter ───────────────────────── */

function LeukoFilter() {
  const [beforeExp, setBeforeExp] = useState(9);
  const [logRed, setLogRed] = useState(3.2);
  const [run, setRun] = useState(true);
  const before = Math.pow(10, beforeExp);
  const after = before / Math.pow(10, logRed);
  const v = leukoVerdict(after);
  const shown = run ? after : before;
  const fmt = (x: number) => {
    const e = Math.floor(Math.log10(x));
    return `${(x / Math.pow(10, e)).toFixed(1)} x 10^${e}`;
  };
  const dots = 42;
  return (
    <Frame
      id="leuko-filter"
      title="Run the leukoreduction filter"
      sub="Set the leukocyte count going in and the log reduction the filter achieves, then check the result against the US and UK limits."
      src={['co-circular', 'co-jpac', 'co-trap', 'co-bowden', 'co-fdairr', 'co-wash']}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Leukocytes before filtration" value={beforeExp} min={7} max={10} step={0.1} onChange={setBeforeExp} unit="" hint={`10^${beforeExp.toFixed(1)} per unit, that is ${fmt(before)}. Set this yourself: the typical pre-filtration count is not asserted here.`} />
        <Slider label="Log reduction achieved" value={logRed} min={1} max={5} step={0.1} onChange={setLogRed} unit=" log" accent="hsl(200 70% 45%)" />
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <div className="min-w-0">
          <svg viewBox="0 0 160 190" className="h-auto w-full" role="img" aria-label="Leukoreduction filter with counts before and after">
            <title>{`Filter reducing ${fmt(before)} leukocytes to ${fmt(after)} per unit`}</title>
            <rect x={34} y={6} width={92} height={54} rx={8} fill="hsl(0 70% 45%)" opacity={0.85} />
            {Array.from({ length: dots }, (_, i) => (
              <circle key={`a${i}`} cx={40 + ((i * 29) % 80) } cy={12 + ((i * 17) % 42)} r={2.4} fill="white" opacity={0.85} />
            ))}
            <path d="M34,60 L126,60 L104,96 L56,96 Z" fill="hsl(200 60% 55%)" opacity={0.35} stroke="currentColor" strokeOpacity={0.4} />
            {Array.from({ length: 9 }, (_, i) => (
              <line key={`m${i}`} x1={48 + i * 8} y1={64} x2={58 + i * 8} y2={92} stroke="hsl(200 60% 40%)" strokeOpacity={0.5} strokeWidth={1} />
            ))}
            <text x={80} y={82} fontSize={9} fontWeight={700} textAnchor="middle" fill="currentColor">filter</text>
            <rect x={34} y={100} width={92} height={60} rx={8} fill="hsl(0 70% 45%)" opacity={0.85} />
            {Array.from({ length: Math.max(0, Math.round(dots / Math.pow(10, run ? logRed : 0))) }, (_, i) => (
              <circle key={`b${i}`} cx={52 + ((i * 41) % 60)} cy={116 + ((i * 23) % 36)} r={2.4} fill="white" opacity={0.9} />
            ))}
            <text x={80} y={176} fontSize={9} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{run ? 'after filtration' : 'before filtration'}</text>
          </svg>
          <Button variant="outline" className="mt-1 w-full text-xs" onClick={() => setRun(!run)}>{run ? 'Show the unit before the filter' : 'Run the filter'}</Button>
        </div>
        <div className="min-w-0">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Before" value={fmt(before)} />
            <Stat label="After" value={fmt(after)} tone={v.uk ? 'hsl(145 55% 35%)' : v.us ? 'hsl(35 85% 40%)' : 'hsl(355 75% 45%)'} />
            <Stat label="Shown in the bag" value={fmt(shown)} />
            <Stat label="Log reduction" value={`${logRed.toFixed(1)} log`} />
          </div>
          <div className="mt-2"><Verdict tone={v.uk ? 'ok' : v.us ? 'warn' : 'stop'} title={v.text}>US: below 5.0 x 10^6 per unit with at least 85% of the original component retained. UK: at least 90% of components below 1 x 10^6 and more than 99% below 5 x 10^6, both with 95% confidence; above 5 x 10^6 the component is discarded.</Verdict></div>
        </div>
      </div>
      <div className="mt-4">
        <div className="text-sm font-semibold">What falls, and what does not</div>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {LEUKO_EFFECT.map((e) => (
            <div key={e.item} className={cn('rounded-xl border p-2.5 text-sm', e.falls ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-rose-500/40 bg-rose-500/5')}>
              <div className="font-semibold">{e.falls ? 'Falls: ' : 'Unchanged: '}{e.item}</div>
              <div className="text-muted-foreground">{e.why}</div>
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 12. irradiation-dose ───────────────────────── */

function IrradiationDose() {
  const [centre, setCentre] = useState(25);
  const [uniformity, setUniformity] = useState(0.7);
  const [anticoag, setAnticoag] = useState<Anticoag>('as1');
  const base = ANTICOAG[anticoag].days;
  const [irrDay, setIrrDay] = useState(14);
  useEffect(() => {
    setIrrDay((v) => Math.min(v, ANTICOAG[anticoag].days));
  }, [anticoag]);
  const day = Math.min(irrDay, base);
  const m = doseMap(centre, uniformity);
  const exp = irradiationExpiry(day, base);
  const kPlain = storageLesion(day).k;
  const kIrr = storageLesion(day, day).k;
  const neo = potassiumLoad(3, 15, 0.65, kIrr, 1);
  const neoPlain = potassiumLoad(3, 15, 0.65, kPlain, 1);
  const neoWashed = potassiumLoad(3, 15, 0.65, WASHED_K, 1);
  const rings = [0, 0.25, 0.5, 0.75, 1];
  return (
    <Frame
      id="irradiation-dose"
      title="Irradiation: the dose across the bag, and what it costs"
      sub="Irradiators are not uniform. Set the centre dose and the edge-to-centre ratio, then check the unit against the US and the UK and Australian rules."
      src={['co-fdairr', 'co-lifeblood', 'co-cfr61053', 'co-k', 'co-circularfp']}
    >
      <Presets
        items={[
          { l: 'US target: 25 Gy centre, 15 at the edge', v: { c: 25, u: 0.6 } },
          { l: 'Uniform 30 Gy', v: { c: 30, u: 0.95 } },
          { l: 'Under-dosed centre', v: { c: 18, u: 0.8 } },
          { l: 'Over 50 Gy at the centre', v: { c: 55, u: 0.9 } },
        ]}
        onPick={(v) => { setCentre(v.c); setUniformity(v.u); }}
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Dose to the central portion" value={centre} min={0} max={60} onChange={setCentre} unit=" Gy" accent={`hsl(${HUE.irr} 70% 45%)`} />
        <Slider label="Edge dose as a fraction of the centre" value={uniformity} min={0.3} max={1} step={0.05} onChange={setUniformity} unit="" hint={`Edge receives ${m.min.toFixed(1)} Gy`} />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <div className="min-w-0">
          <svg viewBox="0 0 160 160" className="h-auto w-full" role="img" aria-label="Dose distribution across the component">
            <title>{`Dose map: ${m.max.toFixed(0)} Gy at the centre, ${m.min.toFixed(1)} Gy at the edge`}</title>
            <rect x={20} y={14} width={120} height={128} rx={10} fill="hsl(var(--card))" stroke="currentColor" strokeOpacity={0.5} />
            {rings
              .slice()
              .reverse()
              .map((r) => {
                const d = m.at(r);
                const good = d >= 25;
                const low = d < 15;
                return (
                  <rect
                    key={r}
                    x={24 + r * 36}
                    y={18 + r * 38}
                    width={112 - r * 72}
                    height={120 - r * 76}
                    rx={8 - r * 4}
                    fill={low ? 'hsl(355 75% 55%)' : good ? `hsl(${HUE.irr} 70% 45%)` : 'hsl(35 85% 55%)'}
                    opacity={0.25 + 0.6 * (1 - r)}
                  />
                );
              })}
            <text x={80} y={82} fontSize={13} fontWeight={700} textAnchor="middle" fill="white">{m.max.toFixed(0)} Gy</text>
            <text x={80} y={134} fontSize={10} fontWeight={700} textAnchor="middle" fill="currentColor">{m.min.toFixed(1)} Gy at the edge</text>
          </svg>
        </div>
        <div className="min-w-0 space-y-2">
          <Verdict tone={m.usOk ? 'ok' : 'stop'} title={m.usOk ? 'Meets the US rule' : 'Fails the US rule'}>
            2500 cGy (25 Gy) targeted to the central portion of the container, with at least 1500 cGy (15 Gy) delivered to any other point. Here the centre receives {m.max.toFixed(0)} Gy and the edge {m.min.toFixed(1)} Gy.
          </Verdict>
          <Verdict tone={m.intlOk ? 'ok' : 'warn'} title={m.intlOk ? 'Meets the UK and Australian rule' : 'Fails the UK and Australian rule'}>
            At least 25 Gy to all parts of the unit, with no part above 50 Gy. {m.min < 25 ? `The edge at ${m.min.toFixed(1)} Gy is short of 25.` : m.max > 50 ? `The centre at ${m.max.toFixed(0)} Gy is over the 50 Gy ceiling.` : 'Every part of the bag is inside the window.'} X-ray and gamma irradiation are considered equivalent for preventing TA-GVHD.
          </Verdict>
        </div>
      </div>

      <div className="mt-4 rounded-xl border p-3">
        <div className="text-sm font-semibold">What it costs: dating and potassium</div>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <Segmented label="Anticoagulant or additive solution" value={anticoag} options={ANTICOAGS} onChange={setAnticoag} />
          <Slider label="Day the unit is irradiated" value={day} min={0} max={base} onChange={setIrrDay} unit={` of ${base}`} accent={`hsl(${HUE.irr} 70% 45%)`} />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="New expiry" value={`day ${exp.expiryDay}`} />
          <Stat label="Dating lost" value={`${exp.lost} days`} tone={exp.lost > 0 ? 'hsl(35 85% 40%)' : undefined} />
          <Stat label="Potassium, not irradiated" value={`${kPlain.toFixed(1)} mmol/L`} />
          <Stat label="Potassium, irradiated" value={`${kIrr.toFixed(1)} mmol/L`} tone={`hsl(${HUE.k} 70% 45%)`} />
        </div>
        <p className="mt-2 text-sm">
          Irradiating on day {day} sets the expiry at 28 days from irradiation, day {day + 28}, against the original day {base}: the earlier of the two wins, so this unit expires on day {exp.expiryDay} and {exp.lost > 0 ? `${exp.lost} days of dating are thrown away` : 'no dating is lost'} ({exp.limitedBy === 'irradiation' ? 'irradiation is the limit' : 'the original dating is the limit'}). Platelets lose no dating at all.
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <Stat label="3 kg, 15 mL/kg, plain" value={`${neoPlain.mmol.toFixed(2)} mmol`} />
          <Stat label="Irradiated" value={`${neo.mmol.toFixed(2)} mmol`} tone={`hsl(${HUE.k} 70% 45%)`} />
          <Stat label="Irradiated, then washed" value={`${neoWashed.mmol.toFixed(2)} mmol`} tone="hsl(145 55% 35%)" />
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          A 3 kg neonate given 15 mL/kg over an hour from this unit receives {neo.mmolPerKg.toFixed(2)} mmol/kg once it is irradiated, against {neoPlain.mmolPerKg.toFixed(2)} mmol/kg before. Washing an irradiated unit cut supernatant potassium from over 20 to 0.8 mmol/L, which is the {neoWashed.mmol.toFixed(2)} mmol figure. Red cells for intrauterine or exchange transfusion should be under 5 days old at irradiation and used within 24 hours of it.
        </p>
      </div>
    </Frame>
  );
}

export const TOOLS_COMP: Record<string, () => ReactElement> = {
  'bag-spinner': () => <BagSpinner />,
  'storage-lesion': () => <StorageLesion />,
  'age-of-blood': () => <AgeOfBlood />,
  'plt-safety': () => <PltSafety />,
  'swirl-bag': () => <SwirlBag />,
  'plt-choice': () => <PltChoice />,
  'factor-shelf': () => <FactorShelf />,
  'cryo-dose': () => <CryoDose />,
  'product-match': () => <ProductMatch />,
  'attribute-picker': () => <AttributePicker />,
  'leuko-filter': () => <LeukoFilter />,
  'irradiation-dose': () => <IrradiationDose />,
};
