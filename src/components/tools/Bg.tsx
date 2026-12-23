/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Cite } from '@/components/ui/Cite';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import { Sorter } from './Kit';
import {
  ABOS, ABO_FREQ, HAPLOS, NEG_AGS, POP3_LABEL, POP4_LABEL,
  aboAntibodies, aboAntigens, aboBuild, aboCompat, atLeast, combinedNeg, crossAbo, crossRhD, dCall, dGenoClass, dManage, dZygosity,
  gradeText, phenoOf, redCellDonorPct, rhNegFor, rhPosterior, unitsToScreen,
  type Abo, type AboAllele, type AboInput, type DGeno, type DPerson, type NegAg, type Pop3, type Pop4, type Product, type RhAg, type RhPattern, type Tip,
} from '@/lib/clinical/bg';

/* ───────────────────────── shared drawing pieces ───────────────────────── */

const HUE = { A: 205, B: 38, H: 350, D: 265 } as const;

/** Deterministic pseudo-random in [0,1): the same tube always looks the same. */
function rnd(seed: number) {
  const x = Math.sin((seed + 1) * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
const pct = (p: number) => { const v = p * 100; return v > 0 && v < 0.1 ? '<0.1%' : `${v < 10 ? Number(v.toFixed(1)) : Math.round(v)}%`; };

/** A test tube after spinning and gentle shaking, with the clump size that fits its grade. */
function Tube({ g, label, x = 0, y = 0, dim = false }: { g: number; label: string; x?: number; y?: number; dim?: boolean }) {
  const n = g <= 0 ? 0 : g < 1 ? 16 : g < 1.5 ? 13 : g < 2.5 ? 8 : g < 3.5 ? 4 : 1;
  const r = g <= 0 ? 0 : g < 1 ? 1.1 : g < 1.5 ? 1.7 : g < 2.5 ? 2.6 : g < 3.5 ? 4 : 8;
  const cloudy = g < 3 ? (g <= 0 ? 0.5 : g < 1 ? 0.4 : g < 2 ? 0.28 : 0.14) : 0;
  return (
    <g transform={`translate(${x} ${y})`} opacity={dim ? 0.3 : 1}>
      <path d="M4,0 V44 A12,12 0 0 0 28,44 V0" fill="hsl(var(--card))" stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.2} />
      <path d="M5,18 V44 A11,11 0 0 0 27,44 V18 Z" fill={`hsl(0 70% 50% / ${cloudy})`} />
      {Array.from({ length: n }, (_, k) => (
        <circle key={k} cx={n === 1 ? 16 : 8.5 + rnd(k * 3 + n) * 15} cy={n === 1 ? 46 : 27 + rnd(k * 7 + n) * 22} r={r} fill="hsl(0 72% 42%)" />
      ))}
      <text x={16} y={70} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{gradeText(g)}</text>
      <text x={16} y={82} fontSize={8} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{label}</text>
    </g>
  );
}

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
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2 border-b py-1.5 text-sm last:border-0">
      <span className="text-muted-foreground">{k}</span><span className="min-w-0">{children}</span>
    </div>
  );
}

/* ───────────────────────── 1. abo-builder ───────────────────────── */

const ALLELES: { v: AboAllele; l: string }[] = [{ v: 'A1', l: 'A1' }, { v: 'A2', l: 'A2' }, { v: 'B', l: 'B' }, { v: 'O', l: 'O' }, { v: 'cisAB', l: 'cis-AB' }];
const TIP_LABEL: Record<Tip, string> = { pre: '', H: 'H', A: 'A', B: 'B' };

/** One sugar chain standing on the membrane at (x, y). */
function Chain({ x, y, tip, n }: { x: number; y: number; tip: Tip; n: number }) {
  const s = (k: number) => y - 9 - k * 13;
  return (
    <g className={n > 0 ? 'fade-in' : undefined}>
      <line x1={x} x2={x} y1={y} y2={s(tip === 'A' || tip === 'B' ? 3 : 2)} stroke="currentColor" strokeOpacity={0.45} />
      <circle cx={x} cy={s(0)} r={5} fill="hsl(48 90% 50%)" stroke="currentColor" strokeOpacity={0.4} />
      <rect x={x - 4.5} y={s(1) - 4.5} width={9} height={9} fill="hsl(215 75% 52%)" stroke="currentColor" strokeOpacity={0.4} />
      <circle cx={x} cy={s(2)} r={5} fill="hsl(48 90% 50%)" stroke="currentColor" strokeOpacity={0.4} />
      {tip !== 'pre' && <><line x1={x} x2={x + 11} y1={s(2)} y2={s(2)} stroke="currentColor" strokeOpacity={0.45} /><path d={`M${x + 13},${s(2) - 6} l5.5,10 h-11 Z`} fill="hsl(355 78% 50%)" /></>}
      {tip === 'A' && <rect x={x - 5} y={s(3) - 5} width={10} height={10} fill="hsl(48 90% 50%)" stroke={`hsl(${HUE.A} 80% 40%)`} strokeWidth={2} />}
      {tip === 'B' && <circle cx={x} cy={s(3)} r={5.5} fill="hsl(48 90% 50%)" stroke={`hsl(${HUE.B} 90% 38%)`} strokeWidth={2} />}
      <text x={x} y={s(tip === 'A' || tip === 'B' ? 3 : 2) - 10} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{TIP_LABEL[tip]}</text>
    </g>
  );
}

const ABO_PRESETS: { l: string; v: AboInput }[] = [
  { l: 'A1', v: { a: 'A1', b: 'O', fut1: true, fut2: true, antiA1: false } },
  { l: 'Group O', v: { a: 'O', b: 'O', fut1: true, fut2: true, antiA1: false } },
  { l: 'A2 + anti-A1', v: { a: 'A2', b: 'O', fut1: true, fut2: true, antiA1: true } },
  { l: 'A2B', v: { a: 'A2', b: 'B', fut1: true, fut2: true, antiA1: true } },
  { l: 'cis-AB', v: { a: 'cisAB', b: 'O', fut1: true, fut2: true, antiA1: false } },
  { l: 'Bombay', v: { a: 'A1', b: 'O', fut1: false, fut2: false, antiA1: false } },
  { l: 'Para-Bombay', v: { a: 'B', b: 'O', fut1: false, fut2: true, antiA1: false } },
];

function AboBuilder() {
  const [i, setI] = useState<AboInput>(ABO_PRESETS[0].v);
  const [step, setStep] = useState(3);
  const [playing, setPlaying] = useState(false);
  const r = useMemo(() => aboBuild(i), [i]);
  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => {
      if (document.hidden) { setPlaying(false); return; }
      if (step >= 3) setPlaying(false); else setStep(step + 1);
    }, 1100);
    return () => window.clearTimeout(t);
  }, [playing, step]);
  const patch = (p: Partial<AboInput>) => setI({ ...i, ...p });
  const canA1 = i.fut1 && i.a !== 'A1' && i.b !== 'A1' && (i.a === 'A2' || i.b === 'A2') && i.a !== 'cisAB' && i.b !== 'cisAB';
  const tips: Tip[] = step === 1 ? r.tips.map(() => 'pre' as Tip) : step === 2 ? r.tips.map(() => (i.fut1 ? 'H' : 'pre') as Tip) : r.tips;
  const sec: Tip[] = !i.fut2 || step === 1 ? ['pre', 'pre', 'pre'] : step === 2 ? ['H', 'H', 'H'] : ['H', r.saliva.includes('A') ? 'A' : r.saliva.includes('B') ? 'B' : 'H', r.saliva.includes('B') ? 'B' : r.saliva.includes('A') ? 'A' : 'H'];
  const stepText = [
    'Precursor: galactose, N-acetylglucosamine, galactose. No blood group yet.',
    i.fut1 ? 'FUT1 adds fucose to the type 2 chains of the red cell. The chain is now H.' : 'FUT1 does not work: no fucose, no H, and nothing for the A or B enzyme to build on.',
    !i.fut1 ? (i.fut2 ? 'FUT2 still builds H, A and B on type 1 chains in secretions; a trace sticks to the red cell from plasma.' : 'Neither enzyme works: the red cell and the saliva stay bare. This is Bombay.') : r.fwd.A || r.fwd.B ? 'The A enzyme caps H with N-acetylgalactosamine, the B enzyme with galactose. That one sugar is the whole difference.' : 'The O allele makes no working enzyme: the chain stops at H.',
  ][step - 1];
  return (
    <Frame id="abo-builder" title="Build an ABO blood group" sub="Set the genes. Watch the sugar chain grow, then read the four forward and four reverse tubes the bench would see." src={['bg-h', 'bg-cooling', 'bg-a2', 'bg-cisab']}>
      <Presets items={ABO_PRESETS} onPick={(v) => { setI(v); setStep(3); setPlaying(false); }} label="Presets" />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Segmented label="ABO allele from one parent" value={i.a} options={ALLELES} onChange={(a) => patch({ a })} />
        <Segmented label="ABO allele from the other parent" value={i.b} options={ALLELES} onChange={(b) => patch({ b })} />
        <Toggle label="FUT1 works (H gene)" on={i.fut1} onChange={(fut1) => patch({ fut1 })} hint="Builds H on red cells" />
        <Toggle label="FUT2 works (secretor gene)" on={i.fut2} onChange={(fut2) => patch({ fut2 })} hint="Builds H in saliva and plasma" />
      </div>
      {canA1 && <div className="mt-2"><Toggle label="This patient made anti-A1" on={i.antiA1} onChange={(antiA1) => patch({ antiA1 })} hint="1 to 8% of A2 and 22 to 35% of A2B people do" /></div>}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1"><Segmented value={String(step)} options={[{ v: '1', l: '1 Precursor' }, { v: '2', l: '2 Add H' }, { v: '3', l: '3 Add A or B' }]} onChange={(v) => { setStep(Number(v)); setPlaying(false); }} /></div>
        <Button variant="outline" onClick={() => { if (playing) setPlaying(false); else { setStep(1); setPlaying(true); } }}>{playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{playing ? 'Pause' : 'Play'}</Button>
      </div>

      <svg viewBox="0 0 360 176" className="mt-2 h-auto w-full" role="img" aria-label={`Red cell chains for ${r.name}: ${tips.filter((t) => t === 'A').length} A, ${tips.filter((t) => t === 'B').length} B, ${tips.filter((t) => t === 'H').length} H and ${tips.filter((t) => t === 'pre').length} bare chains of 8 drawn`}>
        <rect x={0} y={90} width={250} height={34} rx={6} fill="hsl(0 70% 50% / .16)" stroke="hsl(0 60% 50%)" strokeOpacity={0.5} />
        <text x={125} y={111} fontSize={10} textAnchor="middle" fill="currentColor">red cell surface (type 2 chains)</text>
        {tips.map((t, k) => <Chain key={`${k}-${t}-${step}`} x={18 + k * 30} y={90} tip={t} n={step} />)}
        <rect x={262} y={6} width={96} height={118} rx={8} fill="hsl(200 80% 55% / .10)" stroke="hsl(200 60% 50%)" strokeOpacity={0.4} strokeDasharray="4 3" />
        <text x={310} y={117} fontSize={8} textAnchor="middle" fill="currentColor">saliva, plasma (type 1)</text>
        {sec.map((t, k) => <Chain key={`s${k}-${t}-${step}`} x={280 + k * 27} y={98} tip={t} n={step} />)}
        <g fontSize={8.5} className="text-muted-foreground">
          <circle cx={8} cy={140} r={4.5} fill="hsl(48 90% 50%)" /><text x={16} y={143} fill="currentColor">galactose</text>
          <rect x={68} y={135.5} width={9} height={9} fill="hsl(215 75% 52%)" /><text x={81} y={143} fill="currentColor">N-acetylglucosamine</text>
          <path d="M180,134.5 l5.5,10 h-11 Z" fill="hsl(355 78% 50%)" /><text x={190} y={143} fill="currentColor">fucose (makes H)</text>
          <rect x={3.5} y={153.5} width={9} height={9} fill="hsl(48 90% 50%)" stroke={`hsl(${HUE.A} 80% 40%)`} strokeWidth={2} /><text x={18} y={161} fill="currentColor">N-acetylgalactosamine (A)</text>
          <circle cx={184} cy={158} r={4.5} fill="hsl(48 90% 50%)" stroke={`hsl(${HUE.B} 90% 38%)`} strokeWidth={2} /><text x={194} y={161} fill="currentColor">end galactose (B)</text>
        </g>
      </svg>
      <p className="text-sm" aria-live="polite">{stepText}</p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border p-2">
          <div className="text-xs font-semibold">Forward type: patient cells + reagent</div>
          <svg viewBox="0 0 170 88" className="h-auto w-full" role="img" aria-label={`Forward type: anti-A ${gradeText(r.fwd.A)}, anti-B ${gradeText(r.fwd.B)}, anti-A1 lectin ${gradeText(r.fwd.A1)}, anti-H lectin ${gradeText(r.fwd.H)}`}>
            <Tube g={r.fwd.A} label="anti-A" x={4} /><Tube g={r.fwd.B} label="anti-B" x={46} /><Tube g={r.fwd.A1} label="A1 lectin" x={88} /><Tube g={r.fwd.H} label="H lectin" x={130} />
          </svg>
        </div>
        <div className="rounded-xl border p-2">
          <div className="text-xs font-semibold">Reverse type: patient plasma + cells</div>
          <svg viewBox="0 0 170 88" className="h-auto w-full" role="img" aria-label={`Reverse type: A1 cells ${gradeText(r.rev.A1)}, A2 cells ${gradeText(r.rev.A2)}, B cells ${gradeText(r.rev.B)}, O cells ${gradeText(r.rev.O)}`}>
            <Tube g={r.rev.A1} label="A1 cells" x={4} /><Tube g={r.rev.A2} label="A2 cells" x={46} /><Tube g={r.rev.B} label="B cells" x={88} /><Tube g={r.rev.O} label="O cells" x={130} />
          </svg>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={r.short === 'Oh' || r.name.startsWith('Para') ? 'stop' : r.name.includes('cis') || r.antibodies.includes('anti-A1') ? 'warn' : 'info'} title={r.name}>{r.note}</Verdict></div>
      <div className="mt-2 rounded-xl bg-muted/50 px-3 py-1">
        <Row k="Genotype">{i.a}/{i.b}, FUT1 {i.fut1 ? 'working' : 'null'}, FUT2 {i.fut2 ? 'working' : 'null'}</Row>
        <Row k="Plasma">{r.antibodies.length ? r.antibodies.join(', ') : 'no ABO antibody'}</Row>
        <Row k="Saliva">{r.saliva.length ? r.saliva.join(', ') : 'no A, B or H substance'}</Row>
        <Row k="Red cells">{r.red}</Row>
        <Row k="Donor plasma">{r.plasma}</Row>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 2. abo-compat ───────────────────────── */

const PRODUCTS: { v: Product; l: string }[] = [{ v: 'rbc', l: 'Red cells' }, { v: 'plasma', l: 'Plasma' }, { v: 'plt', l: 'Platelets' }, { v: 'cryo', l: 'Cryo' }, { v: 'wb', l: 'Whole blood' }];
const LEVEL_MARK = { ok: '✓', warn: '!', stop: '✕' } as const;
const LEVEL_HUE = { ok: 150, warn: 42, stop: 352 } as const;

/** A cell with its ABO antigens, and five-armed IgM antibodies floating in plasma or bound. */
function Meet({ y, title, cellOf, cellLabel, plasmaLabel, plasmaOf, hits, absent, platelet }: { y: number; title: string; cellOf: Abo; cellLabel: string; plasmaLabel: string; plasmaOf: Abo; hits: string[]; absent?: string; platelet?: boolean }) {
  const ags = aboAntigens(cellOf);
  const abs = aboAntibodies(plasmaOf);
  const knobs = ags.length ? Array.from({ length: 8 }, (_, k) => ({ t: ags[k % ags.length], a: (k / 8) * Math.PI * 2 + 0.2 })) : [];
  return (
    <g transform={`translate(0 ${y})`}>
      <text x={4} y={12} fontSize={10.5} fontWeight={700} fill="currentColor">{title}</text>
      {absent ? <text x={180} y={56} fontSize={10.5} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{absent}</text> : (
        <>
          <circle cx={74} cy={58} r={platelet ? 18 : 27} fill={platelet ? 'hsl(45 70% 60% / .5)' : 'hsl(0 70% 50% / .28)'} stroke={platelet ? 'hsl(40 60% 45%)' : 'hsl(0 65% 45%)'} strokeWidth={1.5} />
          <text x={74} y={61.5} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{cellOf}</text>
          {knobs.map((k, i) => {
            const R = platelet ? 23 : 32;
            const x = 74 + Math.cos(k.a) * R; const yy = 58 + Math.sin(k.a) * R;
            return (
              <g key={i}>
                {k.t === 'A' ? <rect x={x - 6} y={yy - 6} width={12} height={12} rx={2} fill={`hsl(${HUE.A} 75% 45%)`} /> : <circle cx={x} cy={yy} r={6.5} fill={`hsl(${HUE.B} 90% 40%)`} />}
                <text x={x} y={yy + 3} fontSize={8} fontWeight={700} textAnchor="middle" fill="white">{k.t}</text>
              </g>
            );
          })}
          <text x={74} y={106} fontSize={9} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{cellLabel}</text>
          {abs.length === 0 && <text x={250} y={60} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">no ABO antibody</text>}
          {abs.map((t, i) => {
            const hit = hits.includes(t);
            const x = hit ? 124 : hits.length ? 322 : 218 + i * 56; const yy = hit ? 44 + i * 26 : 56;
            return (
              <g key={t} transform={`translate(${x} ${yy})`}>
                {Array.from({ length: 5 }, (_, k) => {
                  const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
                  return <path key={k} d={`M0,0 L${(Math.cos(a) * 11).toFixed(1)},${(Math.sin(a) * 11).toFixed(1)} m${(Math.cos(a - 0.9) * 6).toFixed(1)},${(Math.sin(a - 0.9) * 6).toFixed(1)} L${(Math.cos(a) * 11).toFixed(1)},${(Math.sin(a) * 11).toFixed(1)} l${(Math.cos(a + 0.9) * 6).toFixed(1)},${(Math.sin(a + 0.9) * 6).toFixed(1)}`} fill="none" stroke={`hsl(${t === 'A' ? HUE.A : HUE.B} 80% 45%)`} strokeWidth={2} />;
                })}
                <text x={hit ? 24 : 0} y={hit ? 4 : 28} fontSize={9.5} fontWeight={hit ? 700 : 400} textAnchor={hit ? 'start' : 'middle'} fill="currentColor">{hit ? `anti-${t} binds the ${t} antigen` : `anti-${t}`}</text>
              </g>
            );
          })}
          <text x={250} y={106} fontSize={9} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{plasmaLabel}</text>
        </>
      )}
    </g>
  );
}

function rhAdvice(p: Product, rp: boolean, dp: boolean, small: boolean): { tone: 'ok' | 'warn' | 'info'; text: string } {
  if (p === 'plasma' || p === 'cryo') return { tone: 'ok', text: 'RhD: ignored for this component.' };
  if (rp || !dp) return { tone: 'ok', text: rp && !dp ? 'RhD: compatible, but it spends a scarce RhD-negative unit on a patient who does not need it.' : 'RhD: matched.' };
  if (p === 'plt') return { tone: 'info', text: 'RhD: RhD-positive platelets are often given to RhD-negative patients. The risk is the few red cells in the unit; consider RhIG for a girl or a woman who may become pregnant.' };
  return { tone: 'warn', text: `RhD: an RhD-positive red cell dose immunizes. About 20 to 30% of RhD-negative hospital patients made anti-D, and 42.7% in one trauma cohort. ${small ? 'Keep girls on RhD-negative units.' : 'Reserve RhD-negative units for girls and women who may become pregnant and for anyone with anti-D.'}` };
}

const COMPAT_PRESETS: { l: string; v: { p: Product; r: Abo; d: Abo; e: boolean; s: boolean } }[] = [
  { l: 'B patient, A plasma, trauma', v: { p: 'plasma', r: 'B', d: 'A', e: true, s: false } },
  { l: 'A toddler, O platelets', v: { p: 'plt', r: 'A', d: 'O', e: false, s: true } },
  { l: 'A patient, O whole blood, trauma', v: { p: 'wb', r: 'A', d: 'O', e: true, s: false } },
  { l: 'O patient, A red cells', v: { p: 'rbc', r: 'O', d: 'A', e: true, s: false } },
];

function AboCompat() {
  const [p, setP] = useState<Product>('rbc');
  const [r, setR] = useState<Abo>('B');
  const [d, setD] = useState<Abo>('O');
  const [rp, setRp] = useState(false);
  const [dp, setDp] = useState(true);
  const [e, setE] = useState(false);
  const [s, setS] = useState(false);
  const c = aboCompat(p, r, d, e, s);
  const rh = rhAdvice(p, rp, dp, s);
  const noCells = p === 'plasma' || p === 'cryo';
  return (
    <Frame id="abo-compat" title="Which antigen meets which antibody?" sub="Pick the component, the patient and the donor. The drawing shows both directions, then the rule." src={['bg-circular', 'bg-stat', 'bg-shen']}>
      <Presets items={COMPAT_PRESETS} onPick={(v) => { setP(v.p); setR(v.r); setD(v.d); setE(v.e); setS(v.s); }} />
      <div className="mt-3 grid gap-3">
        <Segmented label="Component" value={p} options={PRODUCTS} onChange={setP} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Segmented label="Recipient" value={r} options={ABOS.map((x) => ({ v: x, l: x }))} onChange={setR} />
          <Segmented label="Donor unit" value={d} options={ABOS.map((x) => ({ v: x, l: x }))} onChange={setD} />
          <Toggle label={`Recipient is RhD ${rp ? 'positive' : 'negative'}`} on={rp} onChange={setRp} />
          <Toggle label={`Unit is RhD ${dp ? 'positive' : 'negative'}`} on={dp} onChange={setDp} />
          <Toggle label="Life-threatening bleeding" on={e} onChange={setE} hint="Opens the emergency exceptions" />
          <Toggle label="Neonate or small child" on={s} onChange={setS} hint="Donor plasma weighs more" />
        </div>
      </div>
      <svg viewBox="0 0 360 232" className="mt-3 h-auto w-full" role="img" aria-label={`Major side: ${c.major.length ? `recipient anti-${c.major.join(' and anti-')} binds donor cells` : 'no reaction'}. Minor side: ${c.minor.length ? `donor anti-${c.minor.join(' and anti-')} binds recipient cells` : 'no reaction'}.`}>
        <rect x={1} y={1} width={358} height={112} rx={8} fill="none" stroke={c.major.length && !noCells ? 'hsl(352 70% 50%)' : 'currentColor'} strokeOpacity={c.major.length && !noCells ? 0.9 : 0.25} />
        <Meet y={2} title="Major side: donor cells in recipient plasma" cellOf={d} plasmaOf={r} hits={c.major} cellLabel={p === 'plt' ? 'donor platelet' : 'donor red cell'} plasmaLabel="recipient plasma" absent={noCells ? 'No red cells in this bag: nothing to attack' : undefined} platelet={p === 'plt'} />
        <rect x={1} y={118} width={358} height={112} rx={8} fill="none" stroke={c.minor.length ? 'hsl(38 85% 45%)' : 'currentColor'} strokeOpacity={c.minor.length ? 0.9 : 0.25} />
        <Meet y={119} title={`Minor side: donor plasma (${p === 'rbc' ? 'small residue' : p === 'cryo' ? 'small volume' : 'full volume'}) on recipient cells`} cellOf={r} plasmaOf={d} hits={c.minor} cellLabel="recipient red cell" plasmaLabel="donor plasma" />
      </svg>
      <div className="mt-3 space-y-2">
        <Verdict tone={c.level} title={`${LEVEL_MARK[c.level]} ${c.title}`}>{c.why}</Verdict>
        <Verdict tone={rh.tone} title={rh.text} />
      </div>
      <div className="mt-3">
        <div className="mb-1 text-sm font-medium">{PRODUCTS.find((x) => x.v === p)?.l}: the whole table for these settings</div>
        <div className="grid grid-cols-5 gap-1 text-center text-xs">
          <div className="self-end text-left text-muted-foreground">patient / unit</div>
          {ABOS.map((x) => <div key={x} className="font-semibold">{x}</div>)}
          {ABOS.map((row) => [
            <div key={`h${row}`} className="self-center text-left font-semibold">{row}</div>,
            ...ABOS.map((col) => {
              const q = aboCompat(p, row, col, e, s);
              return (
                <button key={`${row}${col}`} type="button" onClick={() => { setR(row); setD(col); }} aria-label={`Patient ${row}, unit ${col}: ${q.title}`}
                  className={cn('rounded-lg border py-1.5 text-base font-bold', row === r && col === d && 'ring-2 ring-primary')}
                  style={{ background: `hsl(${LEVEL_HUE[q.level]} 70% 50% / .16)` }}>{LEVEL_MARK[q.level]}</button>
              );
            }),
          ])}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">✓ usual choice, ! accepted under conditions, ✕ do not give. The plasma table is the red cell table turned round.</p>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 3. abo-inherit ───────────────────────── */

const INH: { v: AboAllele; l: string }[] = [{ v: 'A1', l: 'A' }, { v: 'B', l: 'B' }, { v: 'O', l: 'O' }, { v: 'cisAB', l: 'cis-AB' }];
interface ParentPair { m: [AboAllele, AboAllele]; f: [AboAllele, AboAllele]; dm: number; df: number }
const INH_PRESETS: { l: string; v: ParentPair }[] = [
  { l: 'AO × BO', v: { m: ['A1', 'O'], f: ['B', 'O'], dm: 1, df: 1 } },
  { l: 'O− mother, A+ father', v: { m: ['O', 'O'], f: ['A1', 'O'], dm: 0, df: 1 } },
  { l: 'O × AB', v: { m: ['O', 'O'], f: ['A1', 'B'], dm: 1, df: 2 } },
  { l: 'O × cis-AB', v: { m: ['O', 'O'], f: ['cisAB', 'O'], dm: 2, df: 2 } },
];
const alleleName = (a: AboAllele) => (a === 'A1' ? 'A' : a === 'cisAB' ? 'cis-AB' : a);

function AboInherit() {
  const [q, setQ] = useState<ParentPair>(INH_PRESETS[0].v);
  const [child, setChild] = useState<Abo>('A');
  const [childD, setChildD] = useState(true);
  const [pop, setPop] = useState<Pop4>('white');
  const x = crossAbo(q.m, q.f);
  const pd = crossRhD(q.dm, q.df);
  const cis = [...q.m, ...q.f].includes('cisAB');
  const donors = redCellDonorPct(child, childD, pop);
  const parent = (key: 'm' | 'f', dkey: 'dm' | 'df', name: string) => (
    <div className="rounded-xl border p-3">
      <div className="mb-2 flex items-center justify-between text-sm"><span className="font-semibold">{name}</span><span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">types as {phenoOf(q[key][0], q[key][1])} {q[dkey] ? 'RhD+' : 'RhD−'}</span></div>
      <div className="space-y-2">
        <Segmented value={q[key][0]} options={INH} onChange={(v) => setQ({ ...q, [key]: [v, q[key][1]] })} />
        <Segmented value={q[key][1]} options={INH} onChange={(v) => setQ({ ...q, [key]: [q[key][0], v] })} />
        <Segmented value={String(q[dkey])} options={[{ v: '2', l: 'D/D' }, { v: '1', l: 'D/−' }, { v: '0', l: '−/−' }]} onChange={(v) => setQ({ ...q, [dkey]: Number(v) })} />
      </div>
    </div>
  );
  const best = ABOS.filter((g) => x.prob[g] > 0);
  return (
    <Frame id="abo-inherit" title="From parents to child to donor pool" sub="Two alleles each, four boxes, then the share of donors who could give this child red cells." src={['bg-redcross', 'bg-garratty', 'bg-cisab']}>
      <Presets items={INH_PRESETS} onPick={setQ} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">{parent('m', 'dm', 'Mother')}{parent('f', 'df', 'Father')}</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)]">
        <div className="mx-auto grid w-full max-w-[260px] grid-cols-3 gap-1 text-center text-sm">
          <div className="self-center text-[10px] text-muted-foreground">mother ↓ father →</div>
          {q.f.map((a, k) => <div key={k} className="rounded-lg bg-muted py-1 font-semibold">{alleleName(a)}</div>)}
          {q.m.map((a, r) => [
            <div key={`m${r}`} className="flex items-center justify-center rounded-lg bg-muted font-semibold">{alleleName(a)}</div>,
            ...q.f.map((_, c) => {
              const cell = x.cells[r * 2 + c];
              return <div key={`${r}${c}`} className="rounded-lg border py-2"><div className="text-base font-bold">{cell.pheno}</div><div className="text-[10px] text-muted-foreground">{alleleName(cell.from1)}/{alleleName(cell.from2)}</div></div>;
            }),
          ])}
        </div>
        <div className="space-y-1.5">
          {ABOS.map((g) => (
            <div key={g} className="flex items-center gap-2 text-sm">
              <span className="w-8 font-semibold">{g}</span>
              <span className="h-4 flex-1 overflow-hidden rounded bg-muted"><span className="block h-full rounded bg-primary/70" style={{ width: `${x.prob[g] * 100}%` }} /></span>
              <span className="w-10 text-right tabular-nums">{Math.round(x.prob[g] * 100)}%</span>
            </div>
          ))}
          <div className="text-sm">RhD-positive child: <b className="tabular-nums">{Math.round(pd * 100)}%</b> <span className="text-muted-foreground">= 1 − (1 − {q.dm}/2) × (1 − {q.df}/2)</span></div>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={cis ? 'warn' : 'info'} title={cis ? 'One allele can carry both A and B' : `Possible groups: ${best.join(', ')}`}>
        {cis ? 'A cis-AB parent passes A and B together, so a group O parent can have an AB child. Think of cis-AB and RHD-negative haplotypes before you doubt a family.' : 'A group O parent cannot have an AB child, and an AB parent cannot have an O child, unless cis-AB, a weak subgroup or a missing H gene is in play.'}
      </Verdict></div>
      <div className="mt-4 rounded-xl border p-3">
        <div className="mb-2 text-sm font-semibold">Red cell donors for this child</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Segmented value={child} options={ABOS.map((g) => ({ v: g, l: g }))} onChange={setChild} label="Child ABO" />
          <Segmented value={pop} options={(Object.keys(POP4_LABEL) as Pop4[]).map((k) => ({ v: k, l: POP4_LABEL[k] }))} onChange={setPop} label="Donor population" />
        </div>
        <div className="mt-2"><Toggle label={`Child is RhD ${childD ? 'positive' : 'negative'}`} on={childD} onChange={setChildD} /></div>
        <div className="mt-3 grid grid-cols-[repeat(25,minmax(0,1fr))] gap-[2px]" role="img" aria-label={`${Number(donors.toFixed(1))} of 100 donors are compatible`}>
          {Array.from({ length: 100 }, (_, k) => <span key={k} className={cn('aspect-square rounded-full border', k < Math.round(donors) ? 'border-rose-600 bg-rose-500' : 'border-muted-foreground/40')} />)}
        </div>
        <p className="mt-2 text-sm" aria-live="polite"><b className="tabular-nums">{Number(donors.toFixed(1))}%</b> of {POP4_LABEL[pop]} donors have red cells this child can receive: {ABOS.filter((g) => aboAntigens(g).every((a) => aboAntigens(child).includes(a))).map((g) => `${g} ${childD ? `${Number((ABO_FREQ[pop][`${g}+`] + ABO_FREQ[pop][`${g}-`]).toFixed(1))}%` : `RhD− ${ABO_FREQ[pop][`${g}-`]}%`}`).join(', ')}.</p>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 4. rh-decoder ───────────────────────── */

const RH_KEYS: RhAg[] = ['D', 'C', 'E', 'c', 'e'];
const pat = (s: string): RhPattern => ({ D: s.includes('D'), C: s.includes('C'), E: s.includes('E'), c: s.includes('c'), e: s.includes('e') });
const RH_PRESETS: { l: string; v: RhPattern }[] = [
  { l: 'D+C+E−c+e+', v: pat('DCce') }, { l: 'D+C+E+c+e+', v: pat('DCEce') }, { l: 'D+C−E−c+e+', v: pat('Dce') }, { l: 'D−C−E−c+e+', v: pat('ce') }, { l: 'D+C−E+c+e−', v: pat('DEc') },
];

/** One chromosome with its RHD and RHCE genes. */
function Chromosome({ y, id, pop }: { y: number; id: string; pop: Pop3 }) {
  const h = HAPLOS.find((x) => x.id === id) ?? HAPLOS[0];
  return (
    <g transform={`translate(0 ${y})`}>
      <line x1={12} x2={348} y1={20} y2={20} stroke="currentColor" strokeOpacity={0.4} strokeWidth={3} strokeLinecap="round" />
      <rect x={56} y={6} width={104} height={28} rx={6} fill={h.D ? `hsl(${HUE.D} 60% 50%)` : 'hsl(var(--card))'} stroke="currentColor" strokeOpacity={0.5} strokeDasharray={h.D ? undefined : '4 3'} />
      <text x={108} y={24} fontSize={11} fontWeight={700} textAnchor="middle" fill={h.D ? 'white' : 'currentColor'}>{h.D ? 'RHD: D' : pop === 'black' ? 'RHD silent or gone' : 'RHD deleted'}</text>
      <rect x={196} y={6} width={104} height={28} rx={6} fill={`hsl(${h.C ? 160 : 25} 60% 40%)`} />
      <text x={248} y={24} fontSize={11} fontWeight={700} textAnchor="middle" fill="white">{`RHCE: ${h.C ? 'C' : 'c'}${h.E ? 'E' : 'e'}`}</text>
      <text x={30} y={14} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{h.id}</text>
      <text x={328} y={14} fontSize={10} textAnchor="middle" fill="currentColor">{h.fr}</text>
    </g>
  );
}

function RhDecoder() {
  const [p, setP] = useState<RhPattern>(RH_PRESETS[0].v);
  const [pop, setPop] = useState<Pop3>('white');
  const [need, setNeed] = useState(2);
  const { list, phenoFreq } = useMemo(() => rhPosterior(p, pop), [p, pop]);
  const z = dZygosity(list);
  const absent = RH_KEYS.filter((k) => !p[k]);
  const match = rhNegFor(absent, pop);
  const units = unitsToScreen(need, match);
  const top = list[0];
  const dosage = top ? (['C', 'c', 'E', 'e'] as const).filter((k) => (k === 'C' ? top.h1.C && top.h2.C : k === 'c' ? !top.h1.C && !top.h2.C : k === 'E' ? top.h1.E && top.h2.E : !top.h1.E && !top.h2.E)) : [];
  return (
    <Frame id="rh-decoder" title="Rh decoder: five tubes to a genotype" sub="Tap each antiserum to flip its result. The tool lists every genotype that fits and ranks them by haplotype frequency." src={['bg-rhfreq', 'bg-rh']}>
      <Presets items={RH_PRESETS} onPick={setP} label="Phenotypes" />
      <div className="mt-3 grid grid-cols-5 gap-1">
        {RH_KEYS.map((k) => (
          <button key={k} type="button" aria-pressed={p[k]} aria-label={`anti-${k}: ${p[k] ? 'positive, 4+' : 'negative, 0'}. Tap to flip.`} onClick={() => setP({ ...p, [k]: !p[k] })} className={cn('rounded-xl border p-1 transition hover:border-primary', p[k] && 'bg-primary/5')}>
            <svg viewBox="0 0 32 88" className="mx-auto h-auto w-full max-w-[64px]" aria-hidden><Tube g={p[k] ? 4 : 0} label={`anti-${k}`} /></svg>
          </button>
        ))}
      </div>
      <div className="mt-3"><Segmented label="Patient and donor population" value={pop} options={(Object.keys(POP3_LABEL) as Pop3[]).map((k) => ({ v: k, l: POP3_LABEL[k] }))} onChange={setPop} /></div>

      {top ? (
        <>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Most probable" value={`${top.h1.id}${top.h2.id}`} />
            <Stat label="Fisher-Race" value={`${top.h1.fr}/${top.h2.fr}`} />
            <Stat label="Probability" value={pct(top.p)} />
            <Stat label="Phenotype in donors" value={pct(phenoFreq)} />
          </div>
          <svg viewBox="0 0 360 92" className="mt-3 h-auto w-full" role="img" aria-label={`Two chromosomes: ${top.h1.fr} and ${top.h2.fr}`}>
            <Chromosome y={2} id={top.h1.id} pop={pop} /><Chromosome y={48} id={top.h2.id} pop={pop} />
          </svg>
          <div className="mt-2 space-y-1">
            {list.slice(0, 6).map((g) => (
              <div key={`${g.h1.id}${g.h2.id}`} className="flex items-center gap-2 text-sm">
                <span className="w-24 shrink-0 font-medium">{g.h1.id}{g.h2.id} <span className="text-xs text-muted-foreground">{g.h1.fr}/{g.h2.fr}</span></span>
                <span className="h-4 flex-1 overflow-hidden rounded bg-muted"><span className="block h-full rounded" style={{ width: `${g.p * 100}%`, background: `hsl(${HUE.D} 60% 55%)` }} /></span>
                <span className="w-12 text-right tabular-nums">{pct(g.p)}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 space-y-2">
            <Verdict tone="info" title={p.D ? `Two copies of D: ${pct(z.DD)}. One copy: ${pct(z.Dd)}.` : 'No D on either chromosome'}>
              {p.D ? 'Serology cannot tell D/D from D/−: anti-D reacts with both. A father with one copy passes D to half of his children, so zygosity needs an RHD genotype.' : 'Any C or E here comes from an RHCE gene with no working RHD beside it.'}
              {dosage.length > 0 && ` Double dose of ${dosage.join(' and ')}: a weak antibody reacts more strongly with these cells.`}
            </Verdict>
            {pop === 'black' && p.D && p.C && <Verdict tone="warn" title="C typing can mislead here">The hybrid RHD*DIIIa-CE(4-7)-D haplotype makes a partial C and no D. The patient types C+ and can still make anti-C. RH genotyping settles it.</Verdict>}
          </div>
          <div className="mt-4 rounded-xl border p-3">
            <div className="text-sm font-semibold">Find Rh-matched units</div>
            <p className="text-sm text-muted-foreground">{absent.length ? `The unit must lack ${absent.join(', ')}.` : 'This patient has all five antigens, so no Rh antigen is foreign.'}</p>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <Slider label="Units needed" value={need} min={1} max={10} onChange={setNeed} />
              <div className="grid grid-cols-2 gap-2"><Stat label="Donors that match" value={pct(match)} /><Stat label="Units to screen" value={units ?? 'rare donor'} /></div>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">{units === null ? 'Fewer than 1 in 20,000 donors fit: ask the rare donor program.' : `${need} ÷ ${match.toFixed(4)} = ${(need / match).toFixed(1)}, rounded up. ABO is not counted here.`}</p>
          </div>
        </>
      ) : (
        <div className="mt-3"><Verdict tone="stop" title="No common genotype fits this pattern">
          {!p.C && !p.c && !p.E && !p.e ? (p.D ? 'D+ with no C, c, E or e is the deletion phenotype D−−.' : 'No Rh antigen at all is Rh null: these patients need Rh null blood. First repeat the test, because failed antisera are far more likely.') : 'Every RHCE gene makes C or c, and E or e. A cell that lacks both of a pair has a deletion or a variant RHCE gene, or a reagent failed. Repeat the typing, then send RH genotyping.'}
        </Verdict></div>
      )}
      <p className="mt-3 text-xs text-muted-foreground">White and Black haplotype frequencies come from a US table. For Asian donors only DCe (70%) is published in the source; the other values are worked back from the C, E, c and D antigen frequencies.</p>
    </Frame>
  );
}

/* ───────────────────────── 5. weak-d ───────────────────────── */

const WHO: { v: DPerson; l: string }[] = [{ v: 'pregnant', l: 'Pregnant patient' }, { v: 'recipient', l: 'Transfusion recipient' }, { v: 'donor', l: 'Blood donor' }, { v: 'newborn', l: 'Newborn' }];
const GENO_L: Record<DGeno, string> = { pending: 'Not done yet', wt: 'Normal RHD', t1: 'Weak D 1', t2: 'Weak D 2', t3: 'Weak D 3', t40: 'Weak D 4.0', t41: 'Weak D 4.1', t42: 'Weak D 4.2 (DAR)', del: 'Asian-type DEL', dvi: 'Partial DVI', diiia: 'Partial DIIIa', neg: 'No RHD gene' };
const GENO_FOR: Record<string, DGeno[]> = {
  pos: ['pending', 'wt', 'diiia', 't40'], neg: ['pending', 'neg', 'del'],
  weak: ['pending', 't1', 't2', 't3', 't40', 't41', 't42', 'dvi', 'diiia'], conflict: ['pending', 'wt', 't1', 't2', 't3', 't40', 't42', 'dvi', 'diiia'],
};
const CALL_TEXT = { pos: 'Both strong: RhD positive', neg: 'Both negative: RhD negative', weak: 'Weak first, positive later: serologic weak D', conflict: 'The two results disagree' } as const;
const GRADES = [0, 1, 2, 3, 4];

/** A red cell with its D sites: many, few, almost none, or altered. */
function DCell({ geno, call }: { geno: DGeno; call: string }) {
  const n = geno === 'del' ? 1 : geno === 'neg' || (geno === 'pending' && call === 'neg') ? 0 : ['t1', 't2', 't3', 't40', 't41', 't42'].includes(geno) || (geno === 'pending' && call !== 'pos') ? 7 : 26;
  const partial = geno === 'dvi' || geno === 'diiia' || geno === 't42';
  const count = geno === 'dvi' ? 9 : n;
  const text = geno === 'del' ? 'DEL: fewer than 22 sites' : count === 0 ? 'no D' : partial ? 'epitopes missing' : count < 10 ? 'weak D: 1,000 to 4,000 sites' : 'normal D: 9,900 to 33,300 sites';
  return (
    <svg viewBox="0 0 150 120" className="h-auto w-full" role="img" aria-label={`Drawn red cell: ${text}`}>
      <circle cx={75} cy={52} r={44} fill="hsl(0 70% 50% / .22)" stroke="hsl(0 65% 45%)" strokeWidth={1.5} />
      {Array.from({ length: count }, (_, k) => {
        const a = rnd(k * 5 + 2) * Math.PI * 2; const R = 10 + rnd(k * 11 + 3) * 30;
        const x = 75 + Math.cos(a) * R; const y = 52 + Math.sin(a) * R;
        return partial
          ? <path key={k} d={`M${x - 4},${y - 4} h8 v4 h-4 v4 h-4 Z`} fill={`hsl(${HUE.D} 65% 50%)`} />
          : <rect key={k} x={x - 4} y={y - 4} width={8} height={8} rx={1.5} fill={`hsl(${HUE.D} 65% 50%)`} />;
      })}
      <text x={75} y={112} fontSize={9.5} textAnchor="middle" fill="currentColor">{text}</text>
    </svg>
  );
}

interface WeakState { who: DPerson; g1: number; g2: number; geno: DGeno }
const WEAK_PRESETS: { l: string; v: WeakState }[] = [
  { l: 'Pregnant, 1+ then 3+', v: { who: 'pregnant', g1: 1, g2: 3, geno: 'pending' } },
  { l: 'Same, type 2 found', v: { who: 'pregnant', g1: 1, g2: 3, geno: 't2' } },
  { l: '0 then 3+, DVI', v: { who: 'pregnant', g1: 0, g2: 3, geno: 'dvi' } },
  { l: 'Donor, 0 then 2+', v: { who: 'donor', g1: 0, g2: 2, geno: 'pending' } },
  { l: 'Newborn of RhD− mother', v: { who: 'newborn', g1: 1, g2: 3, geno: 'pending' } },
];

function WeakD() {
  const [s, setS] = useState<WeakState>(WEAK_PRESETS[0].v);
  const call = dCall(s.g1, s.g2);
  const showGeno = s.who === 'pregnant' || s.who === 'recipient';
  const allowed = GENO_FOR[call];
  const geno: DGeno = showGeno && allowed.includes(s.geno) ? s.geno : 'pending';
  const plan = dManage(s.who, call, geno);
  const grade = (key: 'g1' | 'g2', label: string) => (
    <div>
      <div className="mb-1 text-sm font-medium">{label}</div>
      <div className="flex gap-1">
        {GRADES.map((g) => <button key={g} type="button" aria-pressed={s[key] === g} onClick={() => setS({ ...s, [key]: g })} className={cn('flex-1 rounded-lg border py-1.5 text-sm font-semibold', s[key] === g ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>{gradeText(g)}</button>)}
      </div>
    </div>
  );
  return (
    <Frame id="weak-d" title="Weak D desk" sub="The same two tubes mean different things for a pregnant patient, a recipient, a donor and a newborn." src={['bg-sandler', 'bg-flegel20', 'bg-aabb15', 'bg-del']}>
      <Presets items={WEAK_PRESETS} onPick={setS} />
      <div className="mt-3 grid gap-3">
        <Segmented label="Whose sample?" value={s.who} options={WHO} onChange={(who) => setS({ ...s, who })} />
        <div className="grid gap-3 sm:grid-cols-2">{grade('g1', 'Anti-D, first reading')}{grade('g2', 'Antiglobulin phase or second reagent')}</div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <svg viewBox="0 0 130 92" className="h-auto w-full" role="img" aria-label={`First reading ${gradeText(s.g1)}, second reading ${gradeText(s.g2)}`}><Tube g={s.g1} label="first" x={20} y={4} /><Tube g={s.g2} label="AHG / second" x={78} y={4} /></svg>
        <DCell geno={geno} call={call} />
      </div>
      <p className="mt-1 text-center text-sm font-semibold" aria-live="polite">{CALL_TEXT[call]}</p>
      {showGeno && (
        <div className="mt-3">
          <div className="mb-1 text-sm font-medium">RHD genotype result</div>
          <div className="flex flex-wrap gap-1.5">
            {allowed.map((g) => <button key={g} type="button" aria-pressed={geno === g} onClick={() => setS({ ...s, geno: g })} className={cn('rounded-full border px-3 py-1 text-xs font-medium', geno === g ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>{GENO_L[g]}</button>)}
          </div>
        </div>
      )}
      <div className="mt-3"><Verdict tone={plan.tone} title={plan.label}>{geno === 'pending' ? 'Decision on serology alone' : dGenoClass(geno) === 1 ? 'The genotype allows RhD-positive management' : 'The genotype keeps the patient RhD negative'}</Verdict></div>
      <div className="mt-2 rounded-xl bg-muted/50 px-3 py-1">
        <Row k="Red cells">{plan.units}</Row><Row k="RhIG">{plan.rhig}</Row><Row k="Genotyping">{plan.geno}</Row>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 6. d-epitope ───────────────────────── */

type Spot = { helix?: number; loop?: number; inner?: number; end?: 'N' | 'C'; label: string };
interface DVar { id: string; l: string; kind: 'normal' | 'weak' | 'partial' | 'del'; g: [number, number]; spots: Spot[]; swap?: [number, number]; what: string; anti: string; manage: string; src: string[] }
const DVARS: DVar[] = [
  { id: 'wt', l: 'Normal D', kind: 'normal', g: [4, 4], spots: [], what: 'All epitopes, 9,900 to 33,300 copies per cell. D differs from the RhCE protein at about 35 amino acids, which is why it is so immunogenic.', anti: 'No alloanti-D: the whole protein is self.', manage: 'RhD positive.', src: ['bg-del', 'bg-rh'] },
  { id: 't1', l: 'Weak D 1', kind: 'weak', g: [2, 3], spots: [{ helix: 9, label: 'codon 270' }], what: 'c.809T>G changes one amino acid inside the membrane. The protein inserts poorly, so there are fewer copies, but the outside is normal.', anti: 'None documented.', manage: 'RhD positive. No RhIG.', src: ['bg-del', 'bg-flegel11', 'bg-flegel20'] },
  { id: 't2', l: 'Weak D 2', kind: 'weak', g: [1, 3], spots: [{ helix: 12, label: 'codon 385' }], what: 'c.1154G>C, again inside the membrane.', anti: 'None documented.', manage: 'RhD positive. No RhIG.', src: ['bg-del', 'bg-flegel11', 'bg-flegel20'] },
  { id: 't3', l: 'Weak D 3', kind: 'weak', g: [2, 3], spots: [{ end: 'N', label: 'codon 3' }], what: 'c.8C>G at the very start of the protein, inside the cell.', anti: 'None documented.', manage: 'RhD positive. No RhIG.', src: ['bg-del', 'bg-flegel11', 'bg-flegel20'] },
  { id: 't40', l: 'Weak D 4.0', kind: 'weak', g: [2, 3], spots: [{ inner: 3, label: 'codon 201' }, { helix: 7, label: 'codon 223' }], what: 'c.602C>G and c.667T>G. Allele frequency 0.02 in African Americans.', anti: 'Rare reports of anti-D in carriers, so the 2020 work group added a note of caution for pregnancy.', manage: 'RhD positive; RhD-negative units and RhIG are an accepted cautious choice in pregnancy.', src: ['bg-del', 'bg-flegel20'] },
  { id: 't42', l: 'Weak D 4.2 (DAR)', kind: 'partial', g: [1, 3], spots: [{ inner: 3, label: 'exon 4' }, { helix: 7, label: 'exon 5' }, { helix: 11, label: 'exon 7' }], what: 'Weak by name, partial by behavior: changes in exons 4, 5 and 7 alter the outside of the protein.', anti: 'Yes, documented.', manage: 'RhD negative as a patient; RhIG in pregnancy.', src: ['bg-flegel11'] },
  { id: 'dvi', l: 'Partial DVI', kind: 'partial', g: [0, 3], spots: [], swap: [4, 10], what: 'A hybrid gene: in DVI type 3, exons 3 to 6 come from RHCE. A large part of the outer surface is no longer D. US-licensed monoclonal reagents are built to miss it on the first reading.', anti: 'Yes. Fatal hemolytic disease of the newborn has followed.', manage: 'RhD negative as a patient, RhD positive as a donor.', src: ['bg-flegel11', 'bg-sandler'] },
  { id: 'dnb', l: 'Partial DNB', kind: 'partial', g: [3, 4], spots: [{ loop: 6, label: 'G355S' }], what: 'One change on the outer surface, in the last loop. Most reagents type it as plain RhD positive.', anti: 'Yes; found in Central Europe.', manage: 'RhD negative as a patient once recognized.', src: ['bg-flegel11'] },
  { id: 'diiia', l: 'Partial DIIIa', kind: 'partial', g: [3, 4], spots: [], what: 'One of the most common partial D types in African Americans. Several changes, not drawn here. It usually types as RhD positive, so the first clue is often anti-D in an "RhD-positive" patient.', anti: 'Yes: 18% of patients with sickle cell disease and partial D had anti-D, against 3% with normal D.', manage: 'RhD negative as a patient.', src: ['bg-ipe'] },
  { id: 'del', l: 'Asian-type DEL', kind: 'del', g: [0, 0], spots: [{ end: 'C', label: 'c.1227G>A' }], what: 'c.1227G>A leaves fewer than 22 copies per cell. Both tubes are negative; only adsorption and elution, or a genotype, finds it.', anti: 'None in 1,032 pregnant carriers.', manage: 'RhD positive in Korean guidance: RhIG can be omitted. In the US the label is still RhD negative unless genotyped.', src: ['bg-del'] },
];

function DEpitope() {
  const [id, setId] = useState('t1');
  const v = DVARS.find((x) => x.id === id) ?? DVARS[0];
  const hx = (k: number) => 20 + (k - 1) * 28;
  const hue = v.kind === 'weak' ? 210 : v.kind === 'partial' ? 352 : v.kind === 'del' ? 42 : HUE.D;
  const swapped = (k: number) => !!v.swap && k >= v.swap[0] && k <= v.swap[1];
  const loops = [1, 3, 5, 7, 9, 11];
  const inner = [2, 4, 6, 8, 10];
  return (
    <Frame id="d-epitope" title="Where is the change? Weak D inside, partial D outside" sub="The RhD protein crosses the membrane 12 times. An antibody sees only the six outer loops." src={['bg-flegel11', 'bg-rh']}>
      <div className="flex flex-wrap gap-1.5">
        {DVARS.map((d) => <button key={d.id} type="button" aria-pressed={id === d.id} onClick={() => setId(d.id)} className={cn('rounded-full border px-3 py-1 text-xs font-medium', id === d.id ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>{d.l}</button>)}
      </div>
      <svg viewBox="0 0 360 212" className="mt-3 h-auto w-full" role="img" aria-label={`RhD protein drawn with 12 membrane passes; ${v.l}: ${v.spots.length ? v.spots.map((s) => s.label).join(', ') : v.swap ? 'passes 4 to 10 replaced by RHCE sequence' : 'no change drawn'}`}>
        <rect x={0} y={78} width={360} height={56} fill="hsl(45 80% 60% / .18)" stroke="currentColor" strokeOpacity={0.2} />
        <text x={356} y={14} fontSize={9.5} textAnchor="end" fill="currentColor" className="text-muted-foreground">outside: antibodies reach here</text>
        <text x={180} y={206} fontSize={9.5} textAnchor="middle" fill="currentColor" className="text-muted-foreground">inside the cell</text>
        {loops.map((k, i) => {
          const sw = swapped(k) && swapped(k + 1);
          return (
            <g key={`o${k}`}>
              <path d={`M${hx(k)},78 C${hx(k)},36 ${hx(k + 1)},36 ${hx(k + 1)},78`} fill="none" stroke={sw ? 'hsl(352 75% 50%)' : `hsl(${HUE.D} 60% 55%)`} strokeWidth={sw ? 5 : 4} strokeDasharray={sw ? '5 3' : undefined} />
              <text x={hx(k) + 14} y={66} fontSize={9} textAnchor="middle" fill="currentColor">{i + 1}</text>
              {sw && <text x={hx(k) + 14} y={36} fontSize={9} fontWeight={700} textAnchor="middle" fill="hsl(352 75% 50%)">not D</text>}
            </g>
          );
        })}
        {inner.map((k) => <path key={`i${k}`} d={`M${hx(k)},134 C${hx(k)},162 ${hx(k + 1)},162 ${hx(k + 1)},134`} fill="none" stroke={swapped(k) && swapped(k + 1) ? 'hsl(352 75% 50%)' : `hsl(${HUE.D} 60% 55%)`} strokeWidth={4} />)}
        <path d={`M${hx(1)},134 q0,34 -12,40`} fill="none" stroke={`hsl(${HUE.D} 60% 55%)`} strokeWidth={4} />
        <path d={`M${hx(12)},134 q0,34 14,40`} fill="none" stroke={`hsl(${HUE.D} 60% 55%)`} strokeWidth={4} />
        <text x={6} y={190} fontSize={10} fill="currentColor">N</text><text x={344} y={190} fontSize={10} fill="currentColor">C</text>
        {Array.from({ length: 12 }, (_, i) => i + 1).map((k) => (
          <g key={`h${k}`}>
            <rect x={hx(k) - 8} y={78} width={16} height={56} rx={7} fill={swapped(k) ? 'hsl(352 75% 50%)' : `hsl(${HUE.D} 60% 55%)`} />
            <text x={hx(k)} y={110} fontSize={9} fontWeight={700} textAnchor="middle" fill="white">{k}</text>
          </g>
        ))}
        {v.spots.map((s) => {
          const x = s.helix ? hx(s.helix) : s.loop ? hx(s.loop * 2 - 1) + 14 : s.inner ? hx(s.inner * 2) + 14 : s.end === 'N' ? 12 : 344;
          const y = s.helix ? 92 : s.loop ? 47 : s.inner ? 155 : 172;
          const ty = s.helix ? 26 : s.loop ? 30 : s.inner ? 180 : 198;
          const anchor = s.end === 'N' ? 'start' : s.end === 'C' ? 'end' : x > 300 ? 'end' : 'middle';
          return (
            <g key={s.label} className="fade-in">
              {s.helix && <line x1={x} x2={x} y1={30} y2={86} stroke={`hsl(${hue} 80% 45%)`} strokeDasharray="2 2" />}
              <circle cx={x} cy={y} r={7} fill={`hsl(${hue} 85% 50%)`} stroke="white" strokeWidth={2} />
              <text x={s.end === 'N' ? 22 : s.end === 'C' ? 334 : x} y={ty} fontSize={10} fontWeight={700} textAnchor={anchor} fill={`hsl(${hue} 75% 45%)`}>{s.label}</text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 grid items-center gap-3 sm:grid-cols-[150px_minmax(0,1fr)]">
        <svg viewBox="0 0 130 88" className="mx-auto h-auto w-full max-w-[170px]" role="img" aria-label={`Typical reactions: first reading ${gradeText(v.g[0])}, antiglobulin ${gradeText(v.g[1])}`}><Tube g={v.g[0]} label="first" x={16} /><Tube g={v.g[1]} label="AHG" x={76} /></svg>
        <div className="text-sm">{v.what}</div>
      </div>
      <div className="mt-3"><Verdict tone={v.kind === 'partial' ? 'stop' : v.id === 't40' || v.kind === 'del' ? 'warn' : 'ok'} title={v.kind === 'partial' ? 'Can make anti-D against the part that is missing' : v.kind === 'normal' ? 'Reference protein' : 'Outside surface intact: managed as RhD positive'}>Anti-D: {v.anti} Management: {v.manage}</Verdict></div>
      <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><Cite ids={v.src} /> Helix positions are schematic. Reaction strengths are typical and change with the reagent and the method.</div>
    </Frame>
  );
}

/* ───────────────────────── 7. antigen-atlas ───────────────────────── */

type Shape = 'sugar' | 'single' | 'multi' | 'gpi' | 'free';
interface Sys { id: string; l: string; isbt: string; gene: string; shape: Shape; hue: number; ags: string; freq: string; ab: string; enz: string; dtt: string; htr: string; hdfn: string; unit: string; link: string; src: string[] }
const SYS: Sys[] = [
  { id: 'abo', l: 'ABO, H', isbt: '001, 018', gene: 'ABO; FUT1, FUT2', shape: 'sugar', hue: 205, ags: 'A, B, A1; H is the chain they are built on', freq: 'US donors, group O: White 45%, Black 51%, Asian 40%, Latino 57%', ab: 'IgM without any exposure, active from cold to 37 °C, fixes complement; group O people make more IgG', enz: 'Enhanced', dtt: 'Not affected', htr: 'Immediate, intravascular, can be fatal', hdfn: 'Possible, from the IgG of group O mothers', unit: 'ABO compatible, always', link: 'Weak or lost in some acute leukemias, back in remission. No H at all is Bombay.', src: ['bg-cooling', 'bg-h', 'bg-aml'] },
  { id: 'le', l: 'Lewis', isbt: '007', gene: 'FUT3 (with FUT2)', shape: 'free', hue: 140, ags: 'Lea, Leb', freq: 'Le(a−b−): White 6%, Black 22%', ab: 'Mostly IgM, naturally occurring', enz: 'Enhanced', dtt: 'Not affected', htr: 'Rare, only if reactive at 37 °C', hdfn: 'No: fetal cells carry no Lewis antigen', unit: 'IAT-compatible at 37 °C', link: 'Made in secretions, carried in plasma, adsorbed onto red cells. Levels fall in pregnancy, so a Leb+ woman can type as Le(a−b−) for a while.', src: ['bg-lewis', 'bg-cbs', 'bg-gandhi'] },
  { id: 'p', l: 'P1PK, GLOB', isbt: '003, 028', gene: 'A4GALT; B3GALNT1', shape: 'sugar', hue: 300, ags: 'P1, Pk, P', freq: 'P1+ about 75 to 80% of White donors; p phenotype very rare', ab: 'Anti-P1: cold IgM. Anti-PP1Pk of p people: naturally occurring, hemolytic', enz: 'Enhanced (P1)', dtt: 'Not affected', htr: 'Anti-PP1Pk and anti-P: yes. Anti-P1: only if active at 37 °C', hdfn: 'Anti-PP1Pk is linked to early abortion: the placenta is rich in these antigens', unit: 'Anti-P1: IAT-compatible. Anti-P, anti-PP1Pk: antigen-negative rare units', link: 'P is the receptor of parvovirus B19; Pk binds Shiga toxin. Biphasic IgG auto-anti-P causes paroxysmal cold hemoglobinuria.', src: ['bg-p1pk', 'bg-cooling', 'bg-snbts'] },
  { id: 'i', l: 'I and i', isbt: '027', gene: 'GCNT2', shape: 'sugar', hue: 60, ags: 'i on fetal cells, I on adult cells', freq: 'Nearly all adults are I+; adult i is rare', ab: 'Auto-anti-I is a cold IgM; allo-anti-I is rare', enz: 'Enhanced', dtt: 'Not affected', htr: 'Allo-anti-I active at 37 °C counts as significant', hdfn: 'No: fetal cells carry i, not I', unit: 'Auto-anti-I: IAT-compatible at 37 °C', link: 'i turns into I in the first 18 months. Adult i can come with congenital cataract.', src: ['bg-gcnt2', 'bg-snbts'] },
  { id: 'rh', l: 'Rh', isbt: '004 (RhAG 030)', gene: 'RHD, RHCE; RHAG', shape: 'multi', hue: 265, ags: 'D, C, c, E, e and about 50 more', freq: 'White/Black/Asian: D 85/92/99%, C 68/27/93%, E 29/22/39%, c 80/96/47%, e 98/98/96%', ab: 'IgG, 37 °C, after exposure', enz: 'Enhanced', dtt: 'Not affected', htr: 'Mild to severe, often delayed, extravascular', hdfn: 'Anti-D and anti-c can be severe', unit: 'Antigen-negative (IAT-compatible is enough for anti-Cw)', link: 'Rh null red cells are stomatocytes and spherocytes; about 43 people were known by 2010.', src: ['bg-rh', 'bg-snbts', 'bg-rhfreq'] },
  { id: 'kel', l: 'Kell, Kx', isbt: '006, 019', gene: 'KEL; XK', shape: 'single', hue: 15, ags: 'K/k, Kpa/Kpb, Jsa/Jsb; Kx on the partner protein', freq: 'K: White 9%, Black 2%, up to 25% of Arabs. Kpa 2%. Jsa: Black 20%, White 0.01%. k, Kpb, Jsb: nearly all', ab: 'IgG, 37 °C', enz: 'Not affected by papain or ficin', dtt: 'Destroyed: K− typing of DTT cells means nothing', htr: 'Moderate to severe', hdfn: 'Severe: anti-K also shuts down fetal red cell production', unit: 'Antigen-negative (Kpa: IAT-compatible is enough)', link: 'K0 cells lack all Kell antigens and need K0 blood. No Kx: McLeod phenotype, with weak Kell antigens, acanthocytes, muscle and nerve disease, sometimes chronic granulomatous disease.', src: ['bg-kell', 'bg-mcleod', 'bg-dtt'] },
  { id: 'fy', l: 'Duffy', isbt: '008', gene: 'ACKR1', shape: 'multi', hue: 185, ags: 'Fya, Fyb, Fy3', freq: 'White/Black/Asian: Fya 66/10/99%, Fyb 83/23/18.5%. Fy(a−b−): 68% of Black Americans', ab: 'IgG, 37 °C', enz: 'Fya and Fyb destroyed', dtt: 'Not affected', htr: 'Mild to severe, usually delayed', hdfn: 'Usually mild, rarely severe', unit: 'Antigen-negative', link: 'Most Fy(a−b−) people of African ancestry have a promoter change (−33T>C) that silences FYB in red cells only, so they rarely make anti-Fyb. Low P. vivax risk, not zero.', src: ['bg-duffy', 'bg-vivax'] },
  { id: 'jk', l: 'Kidd', isbt: '009', gene: 'SLC14A1', shape: 'multi', hue: 330, ags: 'Jka, Jkb, Jk3', freq: 'White/Black/Asian: Jka 77/92/73%, Jkb 74/49/76%. Jk(a−b−) 0.9% of Polynesians', ab: 'IgG, fixes complement, fades fast', enz: 'Enhanced', dtt: 'Not affected', htr: 'Anti-Jka causes over a third of delayed reactions; can be intravascular', hdfn: 'Usually mild', unit: 'Antigen-negative, for life, even when the screen is negative', link: 'The protein is the urea transporter. Jk(a−b−) cells take 30 minutes or more to lyse in urea; other cells burst within 2.', src: ['bg-kidd', 'bg-jknull', 'bg-tormey19'] },
  { id: 'mns', l: 'MNS', isbt: '002', gene: 'GYPA, GYPB', shape: 'single', hue: 100, ags: 'M/N on glycophorin A; S/s and U on glycophorin B', freq: 'White/Black: M 78/74%, N 72/75%, S 55/31%, s 89/93%. S−s− about 0.5% of Black Americans', ab: 'Anti-M, anti-N: mostly cold IgM. Anti-S, -s, -U: IgG', enz: 'M and N destroyed; S and s variable', dtt: 'Not affected', htr: 'Anti-S, -s, -U: yes. Anti-M: only if active at 37 °C', hdfn: 'Anti-S, -s, -U: can be severe. Anti-M: rare', unit: 'Antigen-negative for S, s, U and for anti-M active by IAT', link: 'GP.Mur, a glycophorin hybrid, is on red cells of 7.3% of people in Taiwan and 9.6% of Thai people. Antibodies to it cause delayed reactions and HDFN.', src: ['bg-mns', 'bg-mur', 'bg-snbts'] },
  { id: 'di', l: 'Diego', isbt: '010', gene: 'SLC4A1 (band 3)', shape: 'multi', hue: 45, ags: 'Dia/Dib, Wra/Wrb', freq: 'Dia: 0.01% in most groups, 12% Japanese, 2 to 54% in some South American Indigenous groups. Wra <0.01%', ab: 'IgG or IgM', enz: 'Not affected by most', dtt: 'Not affected', htr: 'Reported', hdfn: 'Yes, anti-Dia and anti-Wra', unit: 'Anti-Dia, anti-Wra: IAT-compatible. Anti-Dib: Di(b−) for strong examples', link: 'Band 3 is the anion exchanger. Up to 2% of donors carry anti-Wra, yet it matters only for the rare Wr(a+) unit.', src: ['bg-cbs', 'bg-snbts'] },
  { id: 'lu', l: 'Lutheran', isbt: '005', gene: 'BCAM', shape: 'single', hue: 215, ags: 'Lua, Lub', freq: 'Lua 7.7% and Lub 99.8% of Australian donors', ab: 'Anti-Lua often IgM; anti-Lub IgG', enz: 'Destroyed by trypsin and chymotrypsin', dtt: 'Sensitive', htr: 'Mild, delayed', hdfn: 'None to mild', unit: 'Anti-Lua: IAT-compatible. Anti-Lub: antigen-negative', link: 'About 92% of units are Lu(a−), so a compatible crossmatch is easy to find.', src: ['bg-life', 'bg-snbts', 'bg-dtt'] },
  { id: 'do', l: 'Dombrock', isbt: '014', gene: 'ART4', shape: 'gpi', hue: 280, ags: 'Doa, Dob, Gya, Hy, Joa', freq: 'Doa 67%, Dob 82% of Australian donors', ab: 'IgG, weak, fades fast', enz: 'Doa and Dob destroyed by trypsin and chymotrypsin', dtt: 'Destroyed', htr: 'Immediate and delayed', hdfn: 'None reported', unit: 'Antigen-negative where possible', link: 'Easily missed: weak antibodies that still destroy cells.', src: ['bg-lejon', 'bg-life', 'bg-dtt'] },
  { id: 'co', l: 'Colton', isbt: '015', gene: 'AQP1', shape: 'multi', hue: 160, ags: 'Coa, Cob', freq: 'Coa 99.5%, Cob 10% of Australian donors', ab: 'IgG', enz: 'Not listed', dtt: 'Not among the sensitive systems', htr: 'None to moderate', hdfn: 'Anti-Coa: mild to severe', unit: 'Anti-Coa: Co(a−). Anti-Cob: IAT-compatible, 90% of donors fit', link: 'The carrier is aquaporin 1, the water channel.', src: ['bg-lejon', 'bg-life'] },
  { id: 'yt', l: 'Yt', isbt: '011', gene: 'ACHE', shape: 'gpi', hue: 25, ags: 'Yta, Ytb', freq: 'Yta 99.7%, Ytb 8.1% of Australian donors', ab: 'IgG', enz: 'Variable', dtt: 'Destroyed', htr: 'Anti-Yta varies from none to significant', hdfn: 'None expected', unit: 'Anti-Yta: least incompatible, Yt(a−) for strong examples', link: 'The carrier is acetylcholinesterase, held by a GPI anchor that is missing in PNH cells.', src: ['bg-gandhi', 'bg-life', 'bg-snbts'] },
  { id: 'crom', l: 'Cromer', isbt: '021', gene: 'CD55', shape: 'gpi', hue: 195, ags: 'Cra and other common antigens', freq: 'Cra: nearly all donors', ab: 'IgG', enz: 'Not listed', dtt: 'Sensitive', htr: 'None to severe, varies', hdfn: 'None', unit: 'Antigen-negative not usually required', link: 'CD55 (decay-accelerating factor) protects from complement; about 20,000 copies per cell, lost in PNH.', src: ['bg-lejon', 'bg-cooling'] },
  { id: 'kn', l: 'Knops', isbt: '022', gene: 'CR1', shape: 'single', hue: 0, ags: 'Kna, McCa, Sla, Yka', freq: 'Kna 98 to 99%', ab: 'IgG, weak and variable from cell to cell', enz: 'Not listed', dtt: 'Destroyed', htr: 'None', hdfn: 'None', unit: 'Antigen-negative not indicated', link: 'CR1 copy number runs from 20 to 1,500 per cell, which explains reactions that vary for no clear reason.', src: ['bg-lejon', 'bg-cooling'] },
  { id: 'vel', l: 'Vel', isbt: '034', gene: 'SMIM1', shape: 'single', hue: 340, ags: 'Vel', freq: 'Vel−: about 1 in 2,000 to 1 in 4,000 Europeans', ab: 'IgM or IgG, fixes complement', enz: 'Variable', dtt: 'Variable', htr: 'Severe, intravascular', hdfn: 'Reported', unit: 'Vel− from the rare donor program', link: 'A 17-base-pair deletion in SMIM1 explains Vel− blood.', src: ['bg-vel', 'bg-snbts'] },
  { id: 'jr', l: 'Jr', isbt: '032', gene: 'ABCG2', shape: 'multi', hue: 120, ags: 'Jra', freq: 'Nearly all donors; Jr(a−) mostly in East Asia', ab: 'IgG', enz: 'Not listed', dtt: 'Not among the sensitive systems', htr: 'Rare', hdfn: 'Severe and fatal cases reported', unit: 'Least incompatible; Jr(a−) for strong examples', link: 'A drug and urate transporter.', src: ['bg-jr', 'bg-snbts'] },
  { id: 'lan', l: 'Lan', isbt: '033', gene: 'ABCB6', shape: 'multi', hue: 75, ags: 'Lan', freq: 'Nearly all donors', ab: 'IgG', enz: 'Not listed', dtt: 'Not among the sensitive systems', htr: 'Reported', hdfn: 'Few data', unit: 'Least incompatible; Lan− for strong examples', link: 'Another transporter; anti-Lan is found when every panel cell reacts.', src: ['bg-mogh', 'bg-snbts'] },
  { id: 'aug', l: 'Augustine', isbt: '036', gene: 'SLC29A1', shape: 'multi', hue: 230, ags: 'AUG2 (Ata) and others', freq: 'AUG2 over 99%', ab: 'IgG', enz: 'Not listed', dtt: 'Not among the sensitive systems', htr: 'Few data', hdfn: 'Few data', unit: 'Anti-Ata: least incompatible; At(a−) for strong examples', link: 'The carrier is the nucleoside transporter ENT1.', src: ['bg-isbt10', 'bg-life', 'bg-snbts'] },
  { id: 'ge', l: 'Gerbich', isbt: '020', gene: 'GYPC', shape: 'single', hue: 170, ags: 'Ge2, Ge3, Ge4', freq: 'Over 99.9% of donors', ab: 'IgG or IgM', enz: 'Not listed', dtt: 'Not among the sensitive systems', htr: 'None to moderate', hdfn: 'Anti-Ge3: positive DAT to severe', unit: 'Not usually required; consider for strong examples', link: 'Glycophorins C and D tie the skeleton to the membrane; the null type has elliptocytes.', src: ['bg-lejon', 'bg-life'] },
  { id: 'lw', l: 'LW', isbt: '016', gene: 'ICAM4', shape: 'single', hue: 250, ags: 'LWa, LWb', freq: 'LW(a+b−) 97%', ab: 'IgG; auto or allo', enz: 'Not listed', dtt: 'Destroyed', htr: 'None to mild', hdfn: 'None to mild', unit: 'RhD-negative units: they carry less LW', link: 'Adult RhD+ cells carry more LW, so anti-LW looks like a weak anti-D. DTT sorts them: LW goes, D stays.', src: ['bg-lejon', 'bg-dtt', 'bg-life'] },
  { id: 'chrg', l: 'Ch/Rg', isbt: '017', gene: 'C4A, C4B', shape: 'free', hue: 90, ags: 'Ch, Rg', freq: 'Ch about 96%, Rg about 98%', ab: 'IgG, weak', enz: 'Destroyed', dtt: 'Not among the sensitive systems', htr: 'No hemolysis', hdfn: 'None reported', unit: 'Antigen-negative not required', link: 'Pieces of complement C4 stuck to the red cell. Rarely, plasma or platelets cause anaphylaxis in these patients.', src: ['bg-lejon', 'bg-life'] },
  { id: 'cd59', l: 'CD59', isbt: '035', gene: 'CD59', shape: 'gpi', hue: 310, ags: 'CD59.1', freq: 'Nearly all people', ab: 'Very rare', enz: 'Not listed', dtt: 'Not listed', htr: 'Few data', hdfn: 'Few data', unit: 'Reference laboratory decides', link: 'Blocks the membrane attack complex. Its loss with CD55 makes PNH cells lyse.', src: ['bg-intech', 'bg-isbt10'] },
];

function Carrier({ s, x, y, on }: { s: Sys; x: number; y: number; on: boolean }) {
  const c = `hsl(${s.hue} 65% ${on ? 48 : 52}%)`;
  return (
    <g transform={`translate(${x} ${y})`} opacity={on ? 1 : 0.85}>
      {s.shape === 'sugar' && <><line x1={0} x2={0} y1={0} y2={-26} stroke={c} strokeWidth={2} /><circle cx={0} cy={-8} r={4} fill={c} /><rect x={-4} y={-21} width={8} height={8} fill={c} /><circle cx={0} cy={-28} r={4.5} fill={c} /><circle cx={8} cy={-20} r={3} fill={c} /></>}
      {s.shape === 'single' && <><line x1={0} x2={0} y1={-14} y2={26} stroke={c} strokeWidth={4} strokeLinecap="round" /><ellipse cx={0} cy={-21} rx={9} ry={11} fill={c} /></>}
      {s.shape === 'multi' && <path d="M-14,22 V-2 C-14,-14 -7,-14 -7,-2 V18 C-7,26 0,26 0,18 V-2 C0,-14 7,-14 7,-2 V18 C7,26 14,26 14,18 V-8" fill="none" stroke={c} strokeWidth={4} strokeLinecap="round" />}
      {s.shape === 'gpi' && <><ellipse cx={0} cy={-20} rx={11} ry={9} fill={c} /><path d="M0,-11 V-2 M-4,8 V-1 M4,8 V-1" stroke={c} strokeWidth={2.5} fill="none" /></>}
      {s.shape === 'free' && <><path d="M-9,-20 L0,-28 L9,-20 L5,-10 L-5,-10 Z" fill={c} /><path d="M0,-9 V0" stroke={c} strokeWidth={2} strokeDasharray="2 2" /></>}
    </g>
  );
}

function AntigenAtlas() {
  const [id, setId] = useState('kel');
  const s = SYS.find((x) => x.id === id) ?? SYS[0];
  const cols = 6;
  return (
    <Frame id="antigen-atlas" title="Atlas of the red cell surface" sub="Tap a carrier. Shape shows how it sits in the membrane; the card shows what its antibodies do and which unit to give." src={['bg-isbt10', 'bg-snbts', 'bg-gandhi']}>
      <svg viewBox={`0 0 360 ${Math.ceil(SYS.length / cols) * 82}`} className="h-auto w-full" role="group" aria-label="Red cell membrane with 24 blood group carriers">
        {Array.from({ length: Math.ceil(SYS.length / cols) }, (_, r) => <rect key={r} x={0} y={r * 82 + 38} width={360} height={20} fill="hsl(0 70% 50% / .14)" stroke="hsl(0 60% 50%)" strokeOpacity={0.35} />)}
        {SYS.map((x, k) => {
          const cx = 30 + (k % cols) * 60; const top = Math.floor(k / cols) * 82;
          const on = x.id === id;
          return (
            <g key={x.id} role="button" tabIndex={0} aria-pressed={on} aria-label={`${x.l} system`} className="cursor-pointer focus:outline-none" onClick={() => setId(x.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setId(x.id); } }}>
              <rect x={cx - 28} y={top + 1} width={56} height={79} rx={8} fill="hsl(var(--primary))" fillOpacity={on ? 0.12 : 0} stroke="hsl(var(--primary))" strokeOpacity={on ? 1 : 0} strokeWidth={1.5} />
              <Carrier s={x} x={cx} y={top + 40} on={on} />
              <text x={cx} y={top + 76} fontSize={9.5} fontWeight={on ? 700 : 500} textAnchor="middle" fill="currentColor">{x.l}</text>
            </g>
          );
        })}
      </svg>
      <p className="mt-1 text-xs text-muted-foreground">Bead chains are sugars; one line is a single-pass protein; a zigzag crosses the membrane many times; a blob on short legs is GPI-anchored; a dotted link means adsorbed from plasma.</p>
      <div className="mt-3 rounded-xl border p-3" aria-live="polite">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h4 className="text-base font-semibold">{s.l}</h4><span className="text-xs text-muted-foreground">ISBT {s.isbt} · {s.gene}</span></div>
        <Row k="Antigens">{s.ags}</Row><Row k="Frequency">{s.freq}</Row><Row k="Antibody">{s.ab}</Row>
        <Row k="Papain, ficin">{s.enz}</Row><Row k="DTT">{s.dtt}</Row>
        <Row k="Transfusion">{s.htr}</Row><Row k="Fetus, newborn">{s.hdfn}</Row><Row k="Unit to give"><b>{s.unit}</b></Row><Row k="Link">{s.link}</Row>
        <Cite ids={s.src} className="mt-2" />
      </div>
    </Frame>
  );
}

/* ───────────────────────── 8. significance-sort ───────────────────────── */

function SignificanceSort() {
  return (
    <Sorter id="significance-sort" title="Which unit does this antibody need?" sub="Three buckets, following the Scottish and Canadian selection policies." src={['bg-snbts', 'bg-cbs', 'bg-gandhi']}
      buckets={[
        { id: 'neg', label: 'Antigen-negative and crossmatch-compatible', hue: 352 },
        { id: 'xm', label: 'Crossmatch-compatible at 37 °C is enough', hue: 42 },
        { id: 'ign', label: 'Antigen-negative not needed', hue: 150, hint: 'Transfuse even if least incompatible' },
      ]}
      items={[
        { text: 'Anti-Jka, found two years ago, screen now negative', bucket: 'neg', why: 'About half of anti-Jka fades from detection. The memory response after a Jk(a+) unit causes a delayed reaction, so the history decides.' },
        { text: 'Anti-Lea, reactive at room temperature only', bucket: 'xm', why: 'Lewis substance in donor plasma neutralizes it and Lewis antigen washes off the cells. An IAT-compatible unit at 37 °C is safe.' },
        { text: 'Anti-K in a man of 60', bucket: 'neg', why: 'Anti-K is IgG and causes moderate to severe reactions. About 91% of White donors are K negative, so units are easy to find.' },
        { text: 'Anti-Kna, weak and variable with nearly every cell', bucket: 'ign', why: 'Knops antibodies cause neither hemolysis nor HDFN. The danger is the clinically important antibody they may hide.' },
        { text: 'Anti-M, positive in the antiglobulin phase at 37 °C', bucket: 'neg', why: 'The Scottish policy asks for M-negative units when anti-M is active by IAT. Canadian policy accepts IAT-compatible units. Cold-only anti-M needs neither.' },
        { text: 'Anti-Kpa', bucket: 'xm', why: 'About 98% of donors are Kp(a−), so an IAT crossmatch finds a safe unit without typing.' },
        { text: 'Anti-Cha', bucket: 'ign', why: 'Ch is a piece of complement C4 on the red cell. No hemolysis is reported. Plasma-rich products have rarely caused anaphylaxis.' },
        { text: 'Anti-Fya', bucket: 'neg', why: 'IgG, active at 37 °C, mild to severe reactions. About a third of White donors, 90% of Black donors and 1% of Asian donors are Fy(a−).' },
        { text: 'Anti-Lua', bucket: 'xm', why: 'About 92% of donors are Lu(a−), and the antibody rarely does harm. An IAT-compatible unit is enough.' },
        { text: 'Anti-U in a woman with sickle cell disease', bucket: 'neg', why: 'Anti-U causes severe reactions and HDFN. U− donors are found almost only among people of African ancestry: call the rare donor program early.' },
        { text: 'Anti-JMH in a man of 80', bucket: 'ign', why: 'JMH antibodies are listed as clinically insignificant. Rule out other antibodies, then give ABO/RhD-compatible units.' },
        { text: 'Anti-Wra', bucket: 'xm', why: 'Fewer than 1 in 10,000 people are Wr(a+). The crossmatch catches the rare positive unit.' },
        { text: 'Anti-Vel', bucket: 'neg', why: 'Anti-Vel fixes complement and causes severe intravascular hemolysis. Only Vel− units, about 1 in 2,000 to 4,000 Europeans, will do.' },
      ]} />
  );
}

/* ───────────────────────── 9. antigen-freq ───────────────────────── */

const FREQ_PRESETS: { l: string; v: { neg: NegAg[]; pop: Pop3 } }[] = [
  { l: 'Anti-E + anti-K', v: { neg: ['E', 'K'], pop: 'white' } },
  { l: 'Anti-c', v: { neg: ['c'], pop: 'white' } },
  { l: 'Anti-Jka + anti-Fya', v: { neg: ['Jka', 'Fya'], pop: 'black' } },
  { l: 'S− s− (anti-U)', v: { neg: ['S', 's'], pop: 'black' } },
  { l: 'Sickle cell: C− E− K−', v: { neg: ['C', 'E', 'K'], pop: 'black' } },
];
const O_SHARE: Record<Pop3, number> = { white: 0.45, black: 0.51, asian: 0.4 };

function AntigenFreq() {
  const [q, setQ] = useState(FREQ_PRESETS[0].v);
  const [need, setNeed] = useState(2);
  const [typed, setTyped] = useState(8);
  const [onlyO, setOnlyO] = useState(false);
  const c = useMemo(() => combinedNeg(q.neg, q.pop), [q]);
  const o = onlyO ? O_SHARE[q.pop] : 1;
  const p = c.linked * o;
  const units = unitsToScreen(need, p);
  const chance = atLeast(need, typed, p);
  const gap = Math.abs(c.naive - c.linked) > 0.005;
  const flip = (a: NegAg) => setQ({ ...q, neg: q.neg.includes(a) ? q.neg.filter((x) => x !== a) : [...q.neg, a] });
  return (
    <Frame id="antigen-freq" title="How many units must I type?" sub="Pick the antigens the unit must lack and the donor population. The tool multiplies, then corrects for linked antigens." src={['bg-rh', 'bg-rhfreq', 'bg-kell', 'bg-duffy', 'bg-kidd', 'bg-mns', 'bg-korea']}>
      <Presets items={FREQ_PRESETS} onPick={(v) => { setQ(v); setOnlyO(false); }} />
      <div className="mt-3 text-sm font-medium">The unit must be negative for</div>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {NEG_AGS.map((a) => <button key={a} type="button" aria-pressed={q.neg.includes(a)} onClick={() => flip(a)} className={cn('min-w-[3rem] rounded-lg border px-2.5 py-1.5 text-sm font-semibold', q.neg.includes(a) ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>{a}</button>)}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Segmented label="Donor population" value={q.pop} options={(Object.keys(POP3_LABEL) as Pop3[]).map((k) => ({ v: k, l: POP3_LABEL[k] }))} onChange={(pop) => setQ({ ...q, pop })} />
        <Slider label="Units needed" value={need} min={1} max={10} onChange={setNeed} />
        <Toggle label="Unit must also be group O" on={onlyO} onChange={setOnlyO} hint={`Group O share of these donors: ${Math.round(O_SHARE[q.pop] * 100)}%`} />
        <Slider label="Units typed today" value={typed} min={1} max={60} onChange={setTyped} />
      </div>
      <div className="mt-3 space-y-1">
        {c.per.map((x) => (
          <div key={x.ag} className="flex items-center gap-2 text-sm">
            <span className="w-12 font-semibold">{x.ag}−</span>
            <span className="h-4 flex-1 overflow-hidden rounded bg-muted"><span className="block h-full rounded bg-sky-500/70" style={{ width: `${Math.min(100, x.f * 100)}%` }} /></span>
            <span className="w-14 text-right tabular-nums">{pct(x.f)}</span>
          </div>
        ))}
        {!c.per.length && <p className="text-sm text-muted-foreground">No antigen chosen: every unit fits.</p>}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Plain multiplication" value={pct(c.naive * o)} />
        <Stat label="Linkage-aware" value={pct(p)} tone="hsl(var(--primary))" />
        <Stat label={`Units to type for ${need}`} value={units ?? 'rare donor'} />
        <Stat label={`Chance of ${need} in ${typed}`} value={pct(chance)} />
      </div>
      <div className="mt-3 grid grid-cols-[repeat(25,minmax(0,1fr))] gap-[2px]" role="img" aria-label={`${Number((p * 100).toFixed(1))} of 100 donors fit`}>
        {Array.from({ length: 100 }, (_, k) => <span key={k} className={cn('aspect-square rounded-full border', k < Math.round(p * 100) ? 'border-sky-600 bg-sky-500' : 'border-muted-foreground/40')} />)}
      </div>
      <div className="mt-3"><Verdict tone={units === null ? 'stop' : units > 40 ? 'warn' : 'info'} title={units === null ? 'Not in this donor population: use the rare donor program' : units > 40 ? 'Too many to type on the shelf: ask the supplier for typed units' : `${need} ÷ ${Number(p.toFixed(4))} = ${(need / p).toFixed(1)}: type about ${units} units`}>
        {gap ? `Multiplication gives ${pct(c.naive * o)}, the true share is ${pct(p)}. ${c.broken.join(' and ')} antigens travel together: C/c and E/e sit in one RHCE gene, S/s sits beside M/N, and Jka and Jkb or Fya and Fyb are two forms of one gene.` : c.broken.length ? `${c.broken.join(' and ')} antigens are linked, but here the correction is small.` : 'Genes of different systems are inherited independently, so their frequencies multiply.'}
        {q.pop === 'asian' && q.neg.some((a) => ['M', 'N', 'S', 's'].includes(a)) ? ' Asian MNS values are Korean genotype data (252 people) without a joint table.' : ''}
      </Verdict></div>
    </Frame>
  );
}

export const TOOLS_BG: Record<string, () => ReactElement> = {
  'abo-builder': () => <AboBuilder />,
  'abo-compat': () => <AboCompat />,
  'abo-inherit': () => <AboInherit />,
  'rh-decoder': () => <RhDecoder />,
  'weak-d': () => <WeakD />,
  'd-epitope': () => <DEpitope />,
  'antigen-atlas': () => <AntigenAtlas />,
  'significance-sort': () => <SignificanceSort />,
  'antigen-freq': () => <AntigenFreq />,
};
