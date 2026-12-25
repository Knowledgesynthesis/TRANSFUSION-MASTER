/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Cite } from '@/components/ui/Cite';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import { Sorter } from './Kit';
import {
  COURSE_META, LUNG_PRESETS, TACO_FLAGS, WINDOWS,
  activeOnDay, classifyDelay, delayCourse, gvhdMatch, hbaExpected, ironLoad, lungCase, pfCorrected, ptpOrNot, tacoPlan, twoHit, volumeForRise,
  type ArdsRisk, type DelayCourse, type Diuresis, type Hap, type Imaging, type Lah, type LungInput, type Peptide,
} from '@/lib/clinical/rxd';

const HUE = { taco: 212, trali: 15, gvhd: 45, ptp: 285, iron: 30 } as const;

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

/** A criterion line with a drawn box, the text and the reason. Colour is never the only signal. */
function Crit({ met, label, detail, hue }: { met: boolean; label: string; detail: string; hue: number }) {
  return (
    <li className="flex gap-2 py-1 text-sm">
      <span
        aria-hidden
        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[11px] font-bold"
        style={met ? { background: `hsl(${hue} 70% 50% / .18)`, borderColor: `hsl(${hue} 65% 45%)` } : undefined}
      >
        {met ? '✓' : '–'}
      </span>
      <span className="min-w-0">
        <span className="font-medium">{label}</span>
        <span className="sr-only">{met ? ': met.' : ': not met.'}</span>
        <span className="block text-xs text-muted-foreground">{detail}</span>
      </span>
    </li>
  );
}

function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-2 border-b py-1.5 text-sm last:border-0">
      <span className="text-muted-foreground">{k}</span><span className="min-w-0">{children}</span>
    </div>
  );
}

/* ═══════════════════ 1. criteria-matrix ═══════════════════ */

type EntityId = 'taco' | 'trali1' | 'trali2' | 'both' | 'tad';
const ENTITIES: { id: EntityId; label: string; hue: number }[] = [
  { id: 'taco', label: 'TACO', hue: HUE.taco },
  { id: 'trali1', label: 'TRALI I', hue: HUE.trali },
  { id: 'trali2', label: 'TRALI II', hue: HUE.trali },
  { id: 'both', label: 'TRALI/TACO', hue: 300 },
  { id: 'tad', label: 'Dyspnea', hue: 150 },
];

interface CritRow { id: string; label: string; cells: Record<EntityId, { mark: 'yes' | 'no' | 'either' | 'na'; text: string; src: string[] }> }

const MATRIX: CritRow[] = [
  {
    id: 'window', label: 'Time window from the END of transfusion',
    cells: {
      taco: { mark: 'yes', text: 'Within 12 hours. The ISBT, IHN and AABB wording is the same; SHOT keeps accepting reports up to 24 hours, so UK and US counts are not identical.', src: ['rd-nhsn', 'rd-taco18'] },
      trali1: { mark: 'yes', text: 'During or within 6 hours. There is no delayed TRALI.', src: ['rd-trali19'] },
      trali2: { mark: 'yes', text: 'During or within 6 hours, and breathing must have been stable in the 12 hours before the transfusion.', src: ['rd-trali19'] },
      both: { mark: 'yes', text: 'Within 6 hours, because the TRALI arm of the case has to be satisfiable.', src: ['rd-trali19'] },
      tad: { mark: 'yes', text: 'Within 24 hours, once the allergic, TACO and TRALI definitions have been excluded.', src: ['rd-nhsn'] },
    },
  },
  {
    id: 'hypox', label: 'Hypoxemia (P/F 300 or less, or SpO2 under 90% in air)',
    cells: {
      taco: { mark: 'either', text: 'Respiratory distress is required, and a falling saturation counts; the formal P/F threshold belongs to TRALI.', src: ['rd-nhsn'] },
      trali1: { mark: 'yes', text: 'Required. Above 1000 m the P/F is multiplied by barometric pressure over 760.', src: ['rd-trali19'] },
      trali2: { mark: 'yes', text: 'Required, identically.', src: ['rd-trali19'] },
      both: { mark: 'yes', text: 'Required.', src: ['rd-trali19'] },
      tad: { mark: 'either', text: 'Respiratory distress is required; a formal hypoxemia threshold is not part of the definition.', src: ['rd-nhsn'] },
    },
  },
  {
    id: 'imaging', label: 'Bilateral pulmonary oedema on imaging',
    cells: {
      taco: { mark: 'yes', text: 'One of the two criteria from which at least one must be present: radiographic OR clinical evidence of acute or worsening pulmonary oedema.', src: ['rd-nhsn'] },
      trali1: { mark: 'yes', text: 'Clear evidence of bilateral oedema on radiograph, CT or lung ultrasound, documented up to 24 hours after onset.', src: ['rd-trali19'] },
      trali2: { mark: 'yes', text: 'Identical.', src: ['rd-trali19'] },
      both: { mark: 'yes', text: 'Present by definition: it is the finding the two share and the reason the films look the same.', src: ['rd-trali19'] },
      tad: { mark: 'no', text: 'If bilateral oedema is present inside the windows, one of the other definitions should fit instead.', src: ['rd-nhsn'] },
    },
  },
  {
    id: 'lah', label: 'Left atrial hypertension (raised filling pressures)',
    cells: {
      taco: { mark: 'yes', text: 'This is the mechanism: hydrostatic pressure pushes fluid out of an intact capillary.', src: ['rd-roubinian'] },
      trali1: { mark: 'no', text: 'Absent, or present but judged not the main contributor to the hypoxemia. Echocardiography is the suggested objective test.', src: ['rd-trali19'] },
      trali2: { mark: 'no', text: 'Same requirement.', src: ['rd-trali19'] },
      both: { mark: 'either', text: 'The judgement that filling pressures are raised but not dominant is what creates most cases in this box.', src: ['rd-trali19'] },
      tad: { mark: 'na', text: 'Not part of the definition.', src: ['rd-nhsn'] },
    },
  },
  {
    id: 'ards', label: 'Another ARDS risk factor',
    cells: {
      taco: { mark: 'na', text: 'Not part of the definition. A patient with pneumonia can still be fluid overloaded.', src: ['rd-nhsn'] },
      trali1: { mark: 'no', text: 'None, and no temporal relationship to one. Massive transfusion was removed from the list in 2019, so volume alone keeps a case in type I.', src: ['rd-trali19'] },
      trali2: { mark: 'yes', text: 'An ARDS risk factor or mild existing ARDS is present. Moderate or severe established ARDS excludes both types.', src: ['rd-trali19'] },
      both: { mark: 'either', text: 'Either type may coexist with TACO.', src: ['rd-trali19'] },
      tad: { mark: 'na', text: 'Not part of the definition.', src: ['rd-nhsn'] },
    },
  },
  {
    id: 'bnp', label: 'Natriuretic peptide',
    cells: {
      taco: { mark: 'yes', text: 'A supporting criterion: a post/pre ratio of 1.5 or more, or a raised absolute value. A LOW value (BNP under 300, NT-proBNP under 2000 pg/mL) argues against TACO. Only 3 of 110 SHOT cases had any result.', src: ['rd-nhsn', 'rd-trali19', 'rd-shotpulm'] },
      trali1: { mark: 'na', text: 'Not a criterion. Median BNP was still 252 pg/mL in TRALI, so a raised value proves nothing.', src: ['rd-roubinian'] },
      trali2: { mark: 'na', text: 'Not a criterion; median BNP in possible TRALI was 693 pg/mL, overlapping TACO.', src: ['rd-roubinian'] },
      both: { mark: 'either', text: 'Often raised, which is exactly why it cannot arbitrate.', src: ['rd-roubinian'] },
      tad: { mark: 'na', text: 'Not a criterion, though a low value helps rule TACO out and leave dyspnea as the label.', src: ['rd-nhsn'] },
    },
  },
  {
    id: 'cv', label: 'Cardiovascular change and fluid overload',
    cells: {
      taco: { mark: 'yes', text: 'Two separate criteria: a cardiovascular change not explained by the underlying condition, and evidence of fluid overload. Hypertension fits, but shock before transfusion was recorded in 39% of TACO cases.', src: ['rd-nhsn', 'rd-roubinian'] },
      trali1: { mark: 'na', text: 'Not a criterion. Shock was recorded in 44% of TRALI cases, so hypotension does not define it either.', src: ['rd-roubinian'] },
      trali2: { mark: 'na', text: 'Not a criterion. A positive fluid balance is an independent TRALI RISK factor (OR 1.15 per litre), which is the opposite of a discriminator.', src: ['rd-toy'] },
      both: { mark: 'either', text: 'A positive balance with a leaking lung is the commonest reason a case ends up here.', src: ['rd-toy'] },
      tad: { mark: 'na', text: 'Not a criterion.', src: ['rd-nhsn'] },
    },
  },
  {
    id: 'rx', label: 'What the diagnosis changes',
    cells: {
      taco: { mark: 'yes', text: 'Oxygen, sit up, loop diuretic, fluid balance chart. Next time: one unit, weight-adjusted dose, slower rate, review.', src: ['rd-bsh-atr', 'rd-shotpulm2'] },
      trali1: { mark: 'yes', text: 'Ventilatory support is the treatment. A loop diuretic may increase harm when the intravascular volume is depleted. Report the donors.', src: ['rd-bsh-atr', 'rd-circular'] },
      trali2: { mark: 'yes', text: 'Same, plus treatment of the underlying ARDS risk factor.', src: ['rd-bsh-atr'] },
      both: { mark: 'yes', text: 'Support ventilation and manage volume at once, and report it as TRALI/TACO rather than guessing.', src: ['rd-trali19'] },
      tad: { mark: 'yes', text: 'Work up the alternatives: pneumonia, embolism, aspiration. Reclassify if the picture completes itself.', src: ['rd-nhsn'] },
    },
  },
];

const MARK_TEXT = { yes: 'Required or typical', no: 'Must be absent', either: 'May be either', na: 'Not part of the definition' } as const;
const MARK_GLYPH = { yes: '●', no: '✕', either: '◐', na: '·' } as const;

function CriteriaMatrix() {
  const [sel, setSel] = useState<{ r: number; e: EntityId } | null>({ r: 0, e: 'taco' });
  const cell = sel ? MATRIX[sel.r].cells[sel.e] : null;
  const ent = sel ? ENTITIES.find((x) => x.id === sel.e)! : null;
  return (
    <Frame id="criteria-matrix" title="Criteria matrix: five entities, one grid" sub="Tap any cell for the wording in plain words and its source." src={['rd-nhsn', 'rd-trali19']}>
      <div className="-mx-1 overflow-x-auto px-1">
        <table className="w-full min-w-[32rem] border-collapse text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-card p-1 text-left text-xs font-medium text-muted-foreground">Criterion</th>
              {ENTITIES.map((e) => (
                <th key={e.id} className="p-1 text-center text-xs font-semibold" style={{ color: `hsl(${e.hue} 65% 42%)` }}>{e.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MATRIX.map((row, ri) => (
              <tr key={row.id} className="border-t">
                <th scope="row" className="sticky left-0 z-10 max-w-[11rem] bg-card p-1 text-left text-xs font-normal">{row.label}</th>
                {ENTITIES.map((e) => {
                  const c = row.cells[e.id];
                  const on = sel?.r === ri && sel?.e === e.id;
                  return (
                    <td key={e.id} className="p-0.5 text-center">
                      <button
                        type="button"
                        onClick={() => setSel({ r: ri, e: e.id })}
                        aria-label={`${row.label}, ${e.label}: ${MARK_TEXT[c.mark]}`}
                        className={cn('h-8 w-full rounded-lg border text-base font-bold transition hover:border-primary', on && 'ring-2 ring-primary')}
                        style={{ background: c.mark === 'na' ? undefined : `hsl(${e.hue} 70% 50% / ${c.mark === 'yes' ? 0.18 : c.mark === 'either' ? 0.1 : 0.05})` }}
                      >
                        <span aria-hidden>{MARK_GLYPH[c.mark]}</span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {(['yes', 'no', 'either', 'na'] as const).map((m) => <span key={m}><span className="font-bold text-foreground">{MARK_GLYPH[m]}</span> {MARK_TEXT[m]}</span>)}
      </div>
      {cell && ent && (
        <div className="fade-in mt-3 rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite">
          <div className="font-semibold">{ent.label} — {MATRIX[sel!.r].label}</div>
          <div className="mt-0.5 text-xs font-medium" style={{ color: `hsl(${ent.hue} 65% 42%)` }}>{MARK_TEXT[cell.mark]}</div>
          <p className="mt-1">{cell.text}</p>
          <Cite ids={cell.src} className="mt-2" />
        </div>
      )}
    </Frame>
  );
}

/* ═══════════════════ 2. taco-trali-engine (showpiece) ═══════════════════ */

/** The beam tilts with the weight of the evidence. Findings hang on the pan they favour. */
function Balance({ tilt, verdict }: { tilt: number; verdict: string }) {
  const deg = Math.max(-18, Math.min(18, tilt * 0.18));
  const rad = (deg * Math.PI) / 180;
  const arm = 92;
  const lx = 150 - Math.cos(rad) * arm;
  const ly = 58 + Math.sin(rad) * arm;
  const rx = 150 + Math.cos(rad) * arm;
  const ry = 58 - Math.sin(rad) * arm;
  return (
    <svg viewBox="0 0 300 150" className="h-auto w-full" role="img" aria-label={`Evidence balance. ${verdict}. Tilt ${Math.round(tilt)} on a scale from minus 100, overload, to plus 100, lung injury.`}>
      <title>{`Evidence balance: ${verdict}`}</title>
      <line x1={150} y1={58} x2={150} y2={132} stroke="currentColor" strokeOpacity={0.5} strokeWidth={3} />
      <path d="M128,134 H172 L178,142 H122 Z" fill="currentColor" fillOpacity={0.35} />
      <line x1={lx} y1={ly} x2={rx} y2={ry} stroke="currentColor" strokeWidth={4} strokeLinecap="round" />
      <circle cx={150} cy={58} r={6} fill="currentColor" fillOpacity={0.6} />
      {([[lx, ly, HUE.taco, 'TACO'], [rx, ry, HUE.trali, 'TRALI']] as const).map(([x, y, hue, label]) => (
        <g key={label}>
          <line x1={x} x2={x} y1={y} y2={y + 22} stroke="currentColor" strokeOpacity={0.4} />
          <path d={`M${x - 26},${y + 22} q26,22 52,0 Z`} fill={`hsl(${hue} 70% 50% / .25)`} stroke={`hsl(${hue} 65% 45%)`} />
          <text x={x} y={y + 16} fontSize={11} fontWeight={700} textAnchor="middle" fill={`hsl(${hue} 60% 42%)`}>{label}</text>
        </g>
      ))}
      <text x={150} y={20} fontSize={11} textAnchor="middle" fill="currentColor" className="text-muted-foreground">
        {tilt === 0 ? 'nothing tips it' : tilt < 0 ? `tips to overload (${tilt})` : `tips to lung injury (+${tilt})`}
      </text>
    </svg>
  );
}

function TacoTraliEngine() {
  const [i, setI] = useState<LungInput>(LUNG_PRESETS[2].v);
  const [tab, setTab] = useState<'taco' | 'trali' | 'why'>('why');
  const r = useMemo(() => lungCase(i), [i]);
  const patch = (p: Partial<LungInput>) => setI((s) => ({ ...s, ...p }));
  const useSat = i.pf === 0;
  return (
    <Frame id="taco-trali-engine" title="Lung injury and overload: the evidence board" sub="Enter the findings. Each one ticks criteria and tips the balance; the engine says why no single finding decides." src={['rd-nhsn', 'rd-trali19', 'rd-roubinian', 'rd-toy']}>
      <Presets items={LUNG_PRESETS} onPick={(v) => setI(v)} label="Scenarios" />
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2.5">
          <Slider label="Onset after the END of transfusion" value={i.onsetH} min={0} max={24} step={0.5} unit=" h" onChange={(v) => patch({ onsetH: v })} hint="TRALI closes at 6 h, TACO at 12 h, dyspnea at 24 h" accent={`hsl(${HUE.trali} 70% 50%)`} />
          <Segmented label="Oxygenation evidence" value={useSat ? 'sat' : 'pf'} options={[{ v: 'pf', l: 'Blood gas (P/F)' }, { v: 'sat', l: 'Saturation only' }]} onChange={(v) => patch(v === 'sat' ? { pf: 0, spo2: 88 } : { pf: 190, spo2: 100 })} />
          {useSat
            ? <Slider label="SpO2 on room air" value={i.spo2} min={70} max={100} onChange={(v) => patch({ spo2: v })} unit="%" hint="under 90% satisfies the hypoxemia criterion" />
            : <Slider label="PaO2 / FiO2" value={i.pf} min={60} max={500} step={10} onChange={(v) => patch({ pf: v })} hint="300 or less satisfies the hypoxemia criterion" />}
          <Slider label="Altitude" value={i.altitude} min={0} max={3500} step={100} unit=" m" onChange={(v) => patch({ altitude: v })} hint={i.altitude > 1000 && i.pf > 0 ? `P/F ${i.pf} corrects to ${pfCorrected(i.pf, i.altitude)}` : 'above 1000 m the P/F ratio is corrected downward'} />
          <Segmented label="Chest imaging" value={i.imaging} options={[{ v: 'bilateral' as Imaging, l: 'Bilateral oedema' }, { v: 'unilateral' as Imaging, l: 'One side' }, { v: 'clear' as Imaging, l: 'Clear' }]} onChange={(v) => patch({ imaging: v })} />
          <Segmented label="Left atrial hypertension" value={i.lah} options={[{ v: 'none' as Lah, l: 'None' }, { v: 'minor' as Lah, l: 'Not dominant' }, { v: 'main' as Lah, l: 'Main cause' }]} onChange={(v) => patch({ lah: v })} />
          <Segmented label="ARDS risk factor" value={i.ards} options={[{ v: 'none' as ArdsRisk, l: 'None' }, { v: 'risk' as ArdsRisk, l: 'Present' }, { v: 'mildArds' as ArdsRisk, l: 'Mild ARDS' }, { v: 'ards' as ArdsRisk, l: 'Moderate+' }]} onChange={(v) => patch({ ards: v })} />
          {(i.ards === 'risk' || i.ards === 'mildArds') && <Toggle label="Breathing stable in the 12 h before transfusion" on={i.stableBefore} onChange={(v) => patch({ stableBefore: v })} hint="required for type II" />}
        </div>
        <div className="min-w-0 space-y-2.5">
          <Slider label="Positive fluid balance" value={i.fluidL} min={0} max={6} step={0.1} unit=" L" onChange={(v) => patch({ fluidL: v })} hint="a TACO criterion AND a TRALI risk factor" accent={`hsl(${HUE.taco} 70% 50%)`} />
          <Slider label="Systolic change during transfusion" value={i.bpChange} min={-60} max={60} step={5} unit=" mmHg" onChange={(v) => patch({ bpChange: v })} hint="20 mmHg either way ticks the cardiovascular criterion" />
          <Slider label="Natriuretic peptide, post / pre ratio" value={i.peptideRatio} min={0} max={6} step={0.1} onChange={(v) => patch({ peptideRatio: v })} hint="0 = not measured; 1.5 or more supports TACO" />
          <Segmented label="Absolute post-transfusion value" value={i.peptide} options={[{ v: 'none' as Peptide, l: 'Not done' }, { v: 'lowBnp' as Peptide, l: 'BNP <300' }, { v: 'lowNt' as Peptide, l: 'NT-proBNP <2000' }, { v: 'high' as Peptide, l: 'Raised' }]} onChange={(v) => patch({ peptide: v })} />
          <Segmented label="Response to a diuretic" value={i.diuresis} options={[{ v: 'untested' as Diuresis, l: 'Not given' }, { v: 'better' as Diuresis, l: 'Better' }, { v: 'none' as Diuresis, l: 'No change' }, { v: 'worse' as Diuresis, l: 'Worse' }]} onChange={(v) => patch({ diuresis: v })} />
          <Toggle label="Fever" on={i.fever} onChange={(v) => patch({ fever: v })} hint="happens in both: it sorts nothing" />
          <Toggle label="Tachycardia, raised venous pressure or a gallop" on={i.cvChange} onChange={(v) => patch({ cvChange: v })} />
          <Balance tilt={r.tilt} verdict={r.verdict} />
        </div>
      </div>

      <div className="mt-3">
        <Verdict tone={r.tone} title={r.verdict}>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-background/60 px-2 py-0.5">TACO criteria {r.tacoCount}/5{r.tacoAnchor ? '' : ', no respiratory anchor'}</span>
            <span className="rounded-full bg-background/60 px-2 py-0.5">{r.tacoWindow ? 'inside' : 'outside'} the 12 h window</span>
            <span className="rounded-full bg-background/60 px-2 py-0.5">TRALI core {r.traliTicks.filter((t) => t.met).length}/5</span>
          </div>
        </Verdict>
      </div>

      <div className="mt-3">
        <Segmented value={tab} options={[{ v: 'why' as const, l: 'Why' }, { v: 'taco' as const, l: 'TACO criteria' }, { v: 'trali' as const, l: 'TRALI criteria' }]} onChange={setTab} />
        <div className="mt-2 rounded-xl bg-muted/50 p-3" aria-live="polite">
          {tab === 'taco' && <ul>{r.tacoTicks.map((t) => <Crit key={t.label} {...t} hue={HUE.taco} />)}</ul>}
          {tab === 'trali' && <ul>{r.traliTicks.map((t) => <Crit key={t.label} {...t} hue={HUE.trali} />)}</ul>}
          {tab === 'why' && (
            <div className="space-y-2 text-sm">
              {r.why.map((w) => <p key={w}>{w}</p>)}
              {r.leans.length > 0 && (
                <div>
                  <div className="mb-1 mt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">What each finding is worth</div>
                  <ul className="space-y-1.5">
                    {r.leans.map((l) => (
                      <li key={l.label} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-2">
                        <span className="tabular-nums text-xs font-bold" style={{ color: l.tilt === 0 ? undefined : `hsl(${l.tilt < 0 ? HUE.taco : HUE.trali} 60% 42%)` }}>
                          {l.tilt === 0 ? 'neutral' : l.tilt < 0 ? `${l.tilt} TACO` : `+${l.tilt} TRALI`}
                        </span>
                        <span className="text-xs"><b>{l.label}.</b> {l.why}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {r.next.length > 0 && (
                <div>
                  <div className="mb-1 mt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Next</div>
                  <ul className="list-disc space-y-0.5 pl-4 text-sm">{r.next.map((n) => <li key={n}>{n}</li>)}</ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">No single finding on this board decides the case. The window and the filling pressures carry the most weight, a low natriuretic peptide is the most useful negative, and fever and blood pressure carry almost none.</p>
    </Frame>
  );
}

/* ═══════════════════ 3. two-hit ═══════════════════ */

function Capillary({ phase, prime, delivered, injured }: { phase: number; prime: number; delivered: number; injured: boolean }) {
  const stuck = Math.round((prime / 100) * 5 + (delivered / 100) * 5);
  const leak = injured ? Math.min(1, (prime + delivered - 100) / 40 + 0.3) : 0;
  return (
    <svg viewBox="0 0 320 130" className="h-auto w-full" role="img" aria-label={`A lung capillary. ${stuck} neutrophils are stuck to the endothelium and the wall is ${injured ? 'leaking' : 'intact'}.`}>
      <title>{`Lung capillary: ${stuck} neutrophils adherent, wall ${injured ? 'leaking' : 'intact'}`}</title>
      <rect x={10} y={46} width={300} height={38} rx={19} fill={`hsl(205 80% 55% / .12)`} stroke="currentColor" strokeOpacity={0.45} />
      <rect x={10} y={46} width={300} height={5} fill={`hsl(${HUE.trali} 70% 50% / ${0.15 + leak * 0.5})`} />
      <rect x={10} y={79} width={300} height={5} fill={`hsl(${HUE.trali} 70% 50% / ${0.15 + leak * 0.5})`} />
      {Array.from({ length: 6 }, (_, k) => {
        const on = k < stuck;
        const x = 36 + k * 48;
        return (
          <g key={k}>
            <circle cx={x} cy={on ? 54 : 65} r={8} fill={on ? `hsl(${HUE.trali} 70% 52% / .8)` : 'hsl(205 60% 60% / .5)'} stroke="currentColor" strokeOpacity={0.3} />
            {on && <circle cx={x} cy={54} r={11} fill="none" stroke={`hsl(${HUE.trali} 70% 50%)`} strokeOpacity={0.4} strokeDasharray="2 3" />}
          </g>
        );
      })}
      {Array.from({ length: 4 }, (_, k) => {
        const x = 20 + ((phase * 70 + k * 80) % 300);
        return <circle key={`rbc${k}`} cx={x} cy={70} r={6.5} fill="hsl(0 70% 48% / .75)" />;
      })}
      {leak > 0 && Array.from({ length: 5 }, (_, k) => (
        <g key={`leak${k}`}>
          <path d={`M${50 + k * 55},84 q4,${10 + leak * 14} 0,${18 + leak * 16}`} stroke={`hsl(${HUE.trali} 70% 50% / ${leak})`} fill="none" strokeWidth={2} />
          <circle cx={50 + k * 55} cy={104 + leak * 16} r={2.6} fill={`hsl(${HUE.trali} 70% 50% / ${leak})`} />
        </g>
      ))}
      <text x={14} y={122} fontSize={10} fill="currentColor" className="text-muted-foreground">{injured ? 'protein-rich fluid crossing into the alveolus' : 'wall intact: no leak'}</text>
      <text x={14} y={38} fontSize={10} fill="currentColor" className="text-muted-foreground">alveolar side</text>
    </svg>
  );
}

function TwoHit() {
  const [prime, setPrime] = useState(55);
  const [ab, setAb] = useState(70);
  const [vol, setVol] = useState(280);
  const [policy, setPolicy] = useState<'any' | 'malePlasma' | 'screened'>('any');
  const [playing, setPlaying] = useState(false);
  const [phase, setPhase] = useState(0);
  const r = useMemo(() => twoHit({ prime, antibody: ab, volume: vol, policy }), [prime, ab, vol, policy]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) setPlaying(false);
  }, []);
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const step = (t: number) => {
      if (document.hidden) { setPlaying(false); return; }
      const dt = (t - last) / 1000; last = t;
      setPhase((p) => (p + dt * 0.5) % 1000);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const ticks = [0, 1, 2, 3, 4, 5, 6];
  return (
    <Frame id="two-hit" title="The two hits" sub="A primed endothelium plus a cognate antibody load. Neither alone crosses the threshold." src={['rd-toy', 'rd-trali19']}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2.5">
          <Slider label="First hit: patient inflammation" value={prime} min={0} max={100} onChange={setPrime} hint="shock OR 4.2, alcohol 5.9, liver surgery 6.7, smoking 3.4, peak airway pressure over 30 cmH2O 3.6" accent={`hsl(${HUE.trali} 70% 50%)`} />
          <Slider label="Second hit: cognate antibody strength" value={ab} min={0} max={100} onChange={setAb} hint="cognate anti-HLA class II OR 3.2 per 10-fold rise; class I carried no measurable risk" />
          <Slider label="Plasma volume in the component" value={vol} min={0} max={600} step={20} unit=" mL" onChange={setVol} hint="risk rose per 100 mL of strong cognate antibody" />
          <Segmented label="Donor policy" value={policy} options={[{ v: 'any' as const, l: 'Any donor' }, { v: 'malePlasma' as const, l: 'Male plasma' }, { v: 'screened' as const, l: 'Antibody screened' }]} onChange={setPolicy} />
          <div className="grid grid-cols-3 gap-2">
            <Stat label="First hit" value={prime} />
            <Stat label="Delivered second hit" value={r.delivered} />
            <Stat label="Total" value={r.total} tone={r.injured ? `hsl(${HUE.trali} 65% 45%)` : undefined} />
          </div>
          <Verdict tone={r.injured ? 'stop' : 'ok'} title={r.injured ? 'Threshold crossed: lung injury' : 'Below threshold: no injury'}>
            {r.note}
          </Verdict>
        </div>
        <div className="min-w-0">
          <Capillary phase={phase} prime={prime} delivered={r.delivered} injured={r.injured} />
          <Plot w={340} h={190} x={[0, 6]} y={[0, 140]} xLabel="hours after the transfusion" yLabel="endothelial insult" xTicks={ticks} yTicks={[0, 50, 100]} title="Insult against time, with the injury threshold">
            {(sx, sy) => (
              <>
                <line x1={sx(0)} x2={sx(6)} y1={sy(100)} y2={sy(100)} stroke={`hsl(${HUE.trali} 70% 50%)`} strokeDasharray="4 3" />
                <text x={sx(6)} y={sy(100) - 4} fontSize={9} textAnchor="end" fill={`hsl(${HUE.trali} 60% 45%)`}>injury threshold</text>
                <line x1={sx(0)} x2={sx(6)} y1={sy(prime * 0.35)} y2={sy(prime * 0.35)} stroke="currentColor" strokeOpacity={0.3} strokeDasharray="2 4" />
                <path d={pathOf(r.curve, sx, sy)} fill="none" stroke={`hsl(${HUE.trali} 70% 48%)`} strokeWidth={2.5} />
              </>
            )}
          </Plot>
          <div className="mt-1 flex items-center justify-between">
            <Button variant="outline" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause the flow' : 'Animate the flow'}>
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />} {playing ? 'Pause' : 'Animate'}
            </Button>
            <span className="text-xs text-muted-foreground">Donor policy changed TRALI more than anything done at the bedside.</span>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ═══════════════════ 4. taco-risk ═══════════════════ */

function TacoRisk() {
  const [weight, setWeight] = useState(62);
  const [units, setUnits] = useState(2);
  const [unitVol, setUnitVol] = useState(300);
  const [hours, setHours] = useState(2);
  const [flags, setFlags] = useState<string[]>(['hf', 'diur', 'renal']);
  const [rise, setRise] = useState(1);
  const r = useMemo(() => tacoPlan({ weight, units, unitVol, hoursPerUnit: hours, flags }), [weight, units, unitVol, hours, flags]);
  const toggle = (id: string) => setFlags((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
  const tone = r.band === 'high' ? 'stop' : r.band === 'raised' ? 'warn' : 'ok';
  const dropsPerMin = Math.round((unitVol / (hours * 60)) * 20 / 10) * 10;
  return (
    <Frame id="taco-risk" title="Before you transfuse: the checklist, the dose and the rate" sub="Weight-adjusted dosing, one unit at a time, and the arithmetic that makes it concrete." src={['rd-shotpulm2', 'rd-taco18', 'rd-bsh-admin']}>
      <Presets
        label="Patients"
        items={[
          { l: '62 kg, heart failure', v: { w: 62, u: 2, v: 300, h: 2, f: ['hf', 'diur', 'renal'] } },
          { l: '85 kg, well', v: { w: 85, u: 2, v: 300, h: 2, f: [] as string[] } },
          { l: '16 kg child', v: { w: 16, u: 1, v: 160, h: 3, f: ['anaemia'] } },
          { l: '3.2 kg neonate', v: { w: 3.2, u: 1, v: 48, h: 3, f: [] as string[] } },
        ]}
        onPick={(p) => { setWeight(p.w); setUnits(p.u); setUnitVol(p.v); setHours(p.h); setFlags(p.f); }}
      />
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2.5">
          <Slider label="Weight" value={weight} min={2} max={140} step={0.5} unit=" kg" onChange={setWeight} />
          <Slider label="Units or bags ordered" value={units} min={1} max={6} onChange={setUnits} />
          <Slider label="Volume per bag" value={unitVol} min={20} max={350} step={5} unit=" mL" onChange={setUnitVol} hint="a paediatric pack is split from a full unit" />
          <Slider label="Hours allowed per bag" value={hours} min={0.5} max={4} step={0.5} unit=" h" onChange={setHours} hint="a component must finish within 4 h of leaving controlled storage" accent={`hsl(${HUE.taco} 70% 50%)`} />
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Total volume" value={`${r.mlTotal} mL`} />
            <Stat label="Load" value={`${r.mlPerKg} mL/kg`} />
            <Stat label="Rate" value={`${r.mlPerKgPerH} mL/kg/h`} tone={r.mlPerKgPerH > 5 ? `hsl(${HUE.taco} 65% 45%)` : undefined} />
            <Stat label="Drip rate" value={`~${dropsPerMin}/min`} />
          </div>
          <p className="text-xs text-muted-foreground">{r.rateNote} Drip rate assumes a 20 drops/mL blood giving set.</p>
          <div className="rounded-xl bg-muted/60 p-3 text-sm">
            <Slider label="Hemoglobin rise wanted" value={rise} min={0.5} max={4} step={0.5} unit=" g/dL" onChange={setRise} hint="about 4 mL/kg of red cells per 1 g/dL" />
            <div className="mt-1">Weight-adjusted dose: <b>{volumeForRise(weight, rise)} mL</b> ({(volumeForRise(weight, rise) / unitVol).toFixed(1)} bags of {unitVol} mL). In g/L that is a {Math.round(rise * 10)} g/L rise.</div>
          </div>
        </div>
        <div className="min-w-0">
          <div className="text-sm font-medium">Pre-transfusion checklist</div>
          <div className="mt-1 space-y-1.5">
            {TACO_FLAGS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="switch"
                aria-checked={flags.includes(f.id)}
                onClick={() => toggle(f.id)}
                className={cn('flex w-full items-start gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition', flags.includes(f.id) ? 'border-primary bg-primary/10' : 'hover:bg-muted')}
              >
                <span aria-hidden className="mt-px font-bold">{flags.includes(f.id) ? '✓' : '○'}</span>
                <span>{f.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3">
        <Verdict tone={tone} title={`${r.risk} of 10 checklist items positive: ${r.band === 'low' ? 'standard care' : r.band === 'raised' ? 'raised risk' : 'high risk'}`}>
          <ul className="list-disc space-y-0.5 pl-4">{r.plan.map((p) => <li key={p}>{p}</li>)}</ul>
        </Verdict>
      </div>
    </Frame>
  );
}

/* ═══════════════════ 5. dhtr-timeline (showpiece) ═══════════════════ */

type AbHistory = 'none' | 'faded' | 'hyper';
type AgStatus = 'negative' | 'positive';

function courseFor(hist: AbHistory, ag: AgStatus): DelayCourse {
  if (hist === 'hyper') return 'hyper';
  if (ag === 'negative') return 'expected';
  return hist === 'faded' ? 'dhtr' : 'dstr';
}

/** A tube of blood with the day's antiglobulin result drawn as agglutinates. */
function DatTube({ dat }: { dat: 'negative' | 'weak' | 'positive' }) {
  const n = dat === 'positive' ? 1 : dat === 'weak' ? 6 : 14;
  const rr = dat === 'positive' ? 8 : dat === 'weak' ? 3 : 1.1;
  return (
    <svg viewBox="0 0 34 92" className="h-20 w-auto" role="img" aria-label={`Antiglobulin test: ${dat}`}>
      <title>{`Direct antiglobulin test: ${dat}`}</title>
      <path d="M5,2 V52 A12,12 0 0 0 29,52 V2" fill="hsl(var(--card))" stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.2} />
      <path d="M6,24 V52 A11,11 0 0 0 28,52 V24 Z" fill={`hsl(0 70% 50% / ${dat === 'negative' ? 0.42 : dat === 'weak' ? 0.26 : 0.1})`} />
      {Array.from({ length: n }, (_, k) => (
        <circle key={k} cx={n === 1 ? 17 : 9 + ((k * 7.3) % 16)} cy={n === 1 ? 54 : 32 + ((k * 11.7) % 26)} r={rr} fill="hsl(0 72% 42%)" />
      ))}
      <text x={17} y={80} fontSize={9} fontWeight={700} textAnchor="middle" fill="currentColor">{dat === 'negative' ? '0' : dat === 'weak' ? '1+' : '3+'}</text>
      <text x={17} y={89} fontSize={7} textAnchor="middle" fill="currentColor" className="text-muted-foreground">DAT</text>
    </svg>
  );
}

function DhtrTimeline() {
  const [hist, setHist] = useState<AbHistory>('faded');
  const [ag, setAg] = useState<AgStatus>('positive');
  const [day, setDay] = useState(10);
  const kind = courseFor(hist, ag);
  const series = useMemo(() => delayCourse(kind, 35), [kind]);
  const pt = series[Math.min(35, Math.max(0, Math.round(day)))];
  const meta = COURSE_META[kind];
  const preHb = 7.5;
  const call = useMemo(() => classifyDelay({
    hbVsPre: pt.hb - preHb,
    retic: pt.retic,
    newAb: pt.abStrength > 0,
    dat: pt.dat,
    hbaFell: pt.hbaPct < series[0].hbaPct * 0.4,
    bili: pt.bili,
  }), [pt, series]);
  const hbPts = series.map((p) => [p.day, p.hb] as [number, number]);
  const hbaPts = series.map((p) => [p.day, p.hbaPct] as [number, number]);
  return (
    <Frame id="dhtr-timeline" title="Day 0 to day 35 after one transfusion" sub="Choose the antibody history and the antigen status of the unit, then scrub the day and read the tests." src={['rd-coleman', 'rd-yee', 'rd-nhsn', 'rd-hyperproto']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented label="Antibody history" value={hist} options={[{ v: 'none' as AbHistory, l: 'Never immunised' }, { v: 'faded' as AbHistory, l: 'Faded antibody' }, { v: 'hyper' as AbHistory, l: 'Past hyperhemolysis' }]} onChange={setHist} />
        <Segmented label="Unit antigen status" value={ag} options={[{ v: 'negative' as AgStatus, l: 'Antigen negative' }, { v: 'positive' as AgStatus, l: 'Antigen positive' }]} onChange={setAg} />
      </div>
      <div className="mt-2 rounded-xl p-3 text-sm" style={{ background: `hsl(${HUE.iron} 70% 50% / .1)` }}>
        <span className="font-semibold">{meta.label}.</span> {meta.blurb}
      </div>

      <div className="mt-3">
        <Slider label="Day after the transfusion" value={day} min={0} max={35} onChange={setDay} unit={day === 1 ? ' day' : ' days'} hint="the delayed window is 24 h to 28 days" accent={`hsl(${HUE.iron} 70% 50%)`} />
      </div>

      <div className="mt-2 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <Plot w={340} h={180} x={[0, 35]} y={[2, 12]} xLabel="days" yLabel="hemoglobin g/dL" xTicks={[0, 7, 14, 21, 28, 35]} yTicks={[4, 6, 8, 10, 12]} title="Total hemoglobin by day">
            {(sx, sy) => (
              <>
                <line x1={sx(0)} x2={sx(35)} y1={sy(preHb)} y2={sy(preHb)} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="4 3" />
                <text x={sx(35)} y={sy(preHb) - 4} fontSize={9} textAnchor="end" fill="currentColor" className="text-muted-foreground">pre-transfusion 7.5</text>
                <path d={pathOf(hbPts, sx, sy)} fill="none" stroke={`hsl(0 70% 48%)`} strokeWidth={2.5} />
                <line x1={sx(day)} x2={sx(day)} y1={sy(12)} y2={sy(2)} stroke={`hsl(${HUE.iron} 70% 45%)`} strokeWidth={1.5} />
                <circle cx={sx(day)} cy={sy(pt.hb)} r={4.5} fill={`hsl(0 72% 42%)`} />
              </>
            )}
          </Plot>
          <Plot w={340} h={160} x={[0, 35]} y={[0, 32]} xLabel="days" yLabel="hemoglobin A %" xTicks={[0, 7, 14, 21, 28, 35]} yTicks={[0, 10, 20, 30]} title="Donor hemoglobin A as a percentage of total hemoglobin">
            {(sx, sy) => (
              <>
                <path d={pathOf(hbaPts, sx, sy)} fill="none" stroke={`hsl(${HUE.taco} 70% 48%)`} strokeWidth={2.5} />
                <line x1={sx(day)} x2={sx(day)} y1={sy(32)} y2={sy(0)} stroke={`hsl(${HUE.iron} 70% 45%)`} strokeWidth={1.5} />
                <circle cx={sx(day)} cy={sy(pt.hbaPct)} r={4.5} fill={`hsl(${HUE.taco} 65% 42%)`} />
              </>
            )}
          </Plot>
        </div>
        <div className="min-w-0">
          <div className="flex items-start gap-3">
            <DatTube dat={pt.dat} />
            <div className="min-w-0 flex-1">
              <Row k={`Day ${pt.day}`}><b>{pt.hb} g/dL</b> ({Math.round(pt.hb * 10)} g/L){pt.hb < preHb ? ', below the pre-transfusion value' : ''}</Row>
              <Row k="Hemoglobin A">{pt.hbaPct}% of total</Row>
              <Row k="Reticulocytes">{pt.retic}%{pt.retic < 3 ? ' — falling' : ''}</Row>
              <Row k="Bilirubin">{pt.bili} mg/dL</Row>
              <Row k="LDH">{pt.ldh} U/L</Row>
              <Row k="Antibody screen">{pt.abStrength === 0 ? 'negative' : `${pt.abStrength}+`}</Row>
            </div>
          </div>
          <div className="mt-2">
            <Verdict tone={meta.tone} title={`Findings on day ${pt.day} read as: ${call.call === 'bleeding' ? 'blood loss' : COURSE_META[call.call].label}`}>
              {call.why}
            </Verdict>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Stat label="Hemoglobin vs pre-transfusion" value={`${pt.hb - preHb > 0 ? '+' : ''}${(pt.hb - preHb).toFixed(1)} g/dL`} tone={pt.hb < preHb ? 'hsl(0 65% 45%)' : undefined} />
            <Stat label="Reticulocyte direction" value={pt.retic < 3 ? 'falling' : pt.retic > 8 ? 'rising' : 'baseline'} tone={pt.retic < 3 ? 'hsl(0 65% 45%)' : undefined} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">An antigen-negative unit chosen from the antibody HISTORY produces the expected line even when today antibody screen is negative. That is the whole argument for a permanent record.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ═══════════════════ 6. hba-nomogram ═══════════════════ */

function HbaNomogram() {
  const [post, setPost] = useState(2.6);
  const [day, setDay] = useState(14);
  const [meas, setMeas] = useState(1.3);
  const r = useMemo(() => hbaExpected(post, day, meas), [post, day, meas]);
  const mid: [number, number][] = [];
  const lo: [number, number][] = [];
  const hi: [number, number][] = [];
  for (let d = 0; d <= 35; d++) {
    mid.push([d, Math.max(0, post - (2.5 / 28) * d)]);
    lo.push([d, Math.max(0, post - (2.87 / 28) * d)]);
    hi.push([d, Math.max(0, post - (2.28 / 28) * d)]);
  }
  const tone = r.verdict === 'far below expected' ? 'stop' : r.verdict === 'low for the day' ? 'warn' : r.verdict === 'above expected' ? 'info' : 'ok';
  return (
    <Frame id="hba-nomogram" title="Is this hemoglobin A low for the day?" sub="Measured clearance in chronically transfused children: 2.5 g/dL per 28 days, with the published subgroup rates as the band." src={['rd-yee']}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2.5">
          <Slider label="Hemoglobin A straight after the transfusion" value={post} min={0.5} max={6} step={0.1} unit=" g/dL" onChange={setPost} />
          <Slider label="Days since the transfusion" value={day} min={0} max={35} onChange={setDay} />
          <Slider label="Hemoglobin A measured today" value={meas} min={0} max={6} step={0.05} unit=" g/dL" onChange={setMeas} />
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Expected" value={`${r.expected}`} />
            <Stat label="Band" value={`${r.lo}–${r.hi}`} />
            <Stat label="Share of expected" value={`${Math.round(r.ratio * 100)}%`} />
          </div>
          <Verdict tone={tone} title={r.verdict}>{r.why}</Verdict>
          <p className="text-xs text-muted-foreground">The band is not a confidence interval: it spans the measured subgroup rates, 2.28 g/dL per 28 days after splenectomy to 2.87 with splenomegaly. Antibodies pushed clearance to 2.70 against 2.45 g/dL per 28 days. Antigen mismatches made no difference.</p>
        </div>
        <div className="min-w-0">
          <Plot w={340} h={240} x={[0, 35]} y={[0, 6]} xLabel="days since transfusion" yLabel="hemoglobin A g/dL" xTicks={[0, 7, 14, 21, 28, 35]} yTicks={[0, 1, 2, 3, 4, 5, 6]} title="Expected hemoglobin A with its clearance band">
            {(sx, sy) => (
              <>
                <path d={`${pathOf(hi, sx, sy)} L${sx(35)},${sy(lo[35][1])} ${pathOf([...lo].reverse(), sx, sy).slice(1)} Z`} fill={`hsl(${HUE.taco} 70% 50% / .14)`} stroke="none" />
                <path d={pathOf(mid, sx, sy)} fill="none" stroke={`hsl(${HUE.taco} 70% 45%)`} strokeWidth={2} />
                <line x1={sx(day)} x2={sx(day)} y1={sy(6)} y2={sy(0)} stroke="currentColor" strokeOpacity={0.35} />
                <circle cx={sx(day)} cy={sy(Math.min(6, meas))} r={5} fill={`hsl(${tone === 'stop' ? 0 : tone === 'warn' ? 35 : 150} 70% 45%)`} />
                <text x={sx(day) + 6} y={sy(Math.min(6, meas)) - 6} fontSize={9} fill="currentColor">measured {meas.toFixed(2)}</text>
              </>
            )}
          </Plot>
        </div>
      </div>
    </Frame>
  );
}

/* ═══════════════════ 7. delay-sort ═══════════════════ */

function DelaySort() {
  return (
    <Sorter
      id="delay-sort"
      title="Sort the late picture"
      sub="One patient, several ways a hemoglobin can fall after a transfusion."
      src={['rd-nhsn', 'rd-coleman', 'rd-yee', 'rd-hyperproto']}
      buckets={[
        { id: 'dhtr', label: 'Delayed hemolytic', hue: 30, hint: '24 h to 28 days, donor cells go' },
        { id: 'dstr', label: 'Delayed serologic', hue: 200, hint: 'new antibody, no hemolysis' },
        { id: 'hyper', label: 'Hyperhemolysis', hue: 0, hint: 'own cells go too' },
        { id: 'expected', label: 'Expected survival', hue: 150, hint: 'no reaction at all' },
        { id: 'bleed', label: 'Bleeding', hue: 265, hint: 'cells leave whole' },
      ]}
      items={[
        { text: 'Day 10: hemoglobin 6.4 g/dL (was 9.8 after transfusion, 7.1 before), hemoglobin A 1%, reticulocytes 15%, bilirubin 4 mg/dL, eluate anti-Jka.', bucket: 'dhtr', why: 'Donor cells destroyed inside the window, with a reticulocyte response and a named antibody on the eluate. The hemoglobin is still above the pre-transfusion value.' },
        { text: 'Day 8: hemoglobin 5.1 g/dL (was 7.8 before transfusion), reticulocytes 0.9% from a baseline of 9%, bilirubin 6.2 mg/dL, antiglobulin test negative, no alloantibody found.', bucket: 'hyper', why: 'Below the pre-transfusion value with FALLING reticulocytes, and silent serology. Transfusing again here makes it worse.' },
        { text: 'Day 12: hemoglobin unchanged, bilirubin and LDH normal, a new anti-E on the screen, antiglobulin test negative.', bucket: 'dstr', why: 'A new alloantibody with no clinical hemolysis. It still changes every future crossmatch.' },
        { text: 'Day 14: hemoglobin A 1.3 g/dL from 2.6 immediately after transfusion, total hemoglobin steady, no hemolysis markers.', bucket: 'expected', why: 'Right on the 2.5 g/dL per 28 day clearance line. Calling this a reaction withholds blood for nothing.' },
        { text: 'Day 6 after hip revision: hemoglobin down 2.4 g/dL, bilirubin and LDH normal, haptoglobin normal, hemoglobin A unchanged, drain output 700 mL.', bucket: 'bleed', why: 'The red cells are leaving whole: donor hemoglobin is still present and nothing is being destroyed.' },
        { text: 'Day 20 in a chronically transfused child with a palpable spleen: hemoglobin A 0.9 g/dL from 2.6, total hemoglobin and bilirubin unchanged.', bucket: 'expected', why: 'Splenomegaly speeds clearance to about 2.87 g/dL per 28 days, which puts day 20 near 0.75 g/dL. Still the expected line.' },
        { text: 'Day 9: hemoglobin 7.9 g/dL (9.9 after transfusion, 8.0 before), hemoglobin A 2% from 30%, LDH 1100 U/L, antiglobulin test positive 2+, screen negative.', bucket: 'dhtr', why: 'A positive antiglobulin test with a negative plasma screen is the classic delayed reaction: the antibody is on the cells, which is why an eluate is needed.' },
        { text: 'Day 11: hemoglobin 4.3 g/dL (7.0 before transfusion), hemoglobin S risen from 40% to 95%, reticulocytes 1.2%, LDH 2200 U/L, no antibody.', bucket: 'hyper', why: 'Donor cells gone, own cells going, marrow suppressed. This is the reaction where further transfusion is withheld unless the anaemia is profound and symptomatic.' },
      ]}
    />
  );
}

/* ═══════════════════ 8. gvhd-match (showpiece) ═══════════════════ */

const HAP_COLOR: Record<Hap, number> = { a: 265, b: 150, c: 35, d: 320 };
const HAP_LABEL: Record<Hap, string> = { a: 'A', b: 'B', c: 'C', d: 'D' };

/** Two lymphocytes with their haplotype flags, and what each can see. */
function HaploPair({ recip, donor, oneWay, engrafts }: { recip: [Hap, Hap]; donor: [Hap, Hap]; oneWay: boolean; engrafts: boolean }) {
  const cell = (x: number, haps: [Hap, Hap], label: string) => (
    <g>
      <circle cx={x} cy={62} r={34} fill="hsl(var(--card))" stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.5} />
      <circle cx={x} cy={62} r={16} fill="currentColor" fillOpacity={0.12} />
      {haps.map((h, k) => {
        const ang = k === 0 ? -0.75 : 0.75;
        const hx = x + Math.sin(ang) * 34;
        const hy = 62 - Math.cos(ang) * 34;
        return (
          <g key={`${label}${k}`}>
            <line x1={x + Math.sin(ang) * 26} y1={62 - Math.cos(ang) * 26} x2={hx} y2={hy} stroke={`hsl(${HAP_COLOR[h]} 65% 48%)`} strokeWidth={2.5} />
            <circle cx={hx} cy={hy} r={9} fill={`hsl(${HAP_COLOR[h]} 70% 50% / .3)`} stroke={`hsl(${HAP_COLOR[h]} 65% 45%)`} strokeWidth={2} />
            <text x={hx} y={hy + 3.5} fontSize={10} fontWeight={700} textAnchor="middle" fill={`hsl(${HAP_COLOR[h]} 55% 38%)`}>{HAP_LABEL[h]}</text>
          </g>
        );
      })}
      <text x={x} y={113} fontSize={10} fontWeight={600} textAnchor="middle" fill="currentColor">{label}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 300 125" className="h-auto w-full" role="img" aria-label={`Recipient haplotypes ${recip.map((h) => HAP_LABEL[h]).join(' and ')}, donor haplotypes ${donor.map((h) => HAP_LABEL[h]).join(' and ')}. ${oneWay ? 'One-way match.' : 'Not a one-way match.'}`}>
      <title>{`Recipient ${recip.map((h) => HAP_LABEL[h]).join('/')} against donor ${donor.map((h) => HAP_LABEL[h]).join('/')}`}</title>
      {cell(62, recip, 'Recipient')}
      {cell(238, donor, 'Donor lymphocyte')}
      <g>
        <path d="M196,52 H108" stroke={oneWay ? 'currentColor' : `hsl(150 60% 42%)`} strokeOpacity={oneWay ? 0.2 : 0.9} strokeWidth={2} strokeDasharray={oneWay ? '3 4' : undefined} />
        <path d={`M108,52 l9,-4 v8 Z`} fill={oneWay ? 'currentColor' : 'hsl(150 60% 42%)'} fillOpacity={oneWay ? 0.2 : 0.9} />
        <text x={152} y={46} fontSize={8.5} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{oneWay ? 'recipient sees nothing foreign' : 'recipient clears the donor cells'}</text>
        <path d="M196,76 H104" stroke={engrafts ? `hsl(${HUE.gvhd} 70% 45%)` : 'currentColor'} strokeOpacity={engrafts ? 1 : 0.25} strokeWidth={2} strokeDasharray={engrafts ? undefined : '3 4'} />
        <path d="M192,76 l-9,-4 v8 Z" fill={engrafts ? `hsl(${HUE.gvhd} 70% 45%)` : 'currentColor'} fillOpacity={engrafts ? 1 : 0.25} />
        <text x={148} y={90} fontSize={8.5} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{engrafts ? 'donor cells attack recipient tissue' : 'donor cells cannot divide'}</text>
      </g>
    </svg>
  );
}

const HAPS: Hap[] = ['a', 'b', 'c', 'd'];

function GvhdMatch() {
  const [recip, setRecip] = useState<[Hap, Hap]>(['a', 'b']);
  const [donor, setDonor] = useState<[Hap, Hap]>(['a', 'a']);
  const [relation, setRelation] = useState<'unrelated' | 'firstDegree'>('firstDegree');
  const [freq, setFreq] = useState(0.05);
  const [mod, setMod] = useState<'none' | 'irradiated' | 'pathogenReduced' | 'leukoreduced'>('none');
  const r = useMemo(() => gvhdMatch({ recip, donor, relation, hapFreq: freq, modification: mod }), [recip, donor, relation, freq, mod]);
  const pick = (which: 'r' | 'd', idx: 0 | 1, h: Hap) => {
    if (which === 'r') setRecip((s) => (idx === 0 ? [h, s[1]] : [s[0], h]));
    else setDonor((s) => (idx === 0 ? [h, s[1]] : [s[0], h]));
  };
  const picker = (which: 'r' | 'd', idx: 0 | 1, cur: Hap) => (
    <div className="flex gap-1" role="radiogroup" aria-label={`${which === 'r' ? 'Recipient' : 'Donor'} haplotype ${idx + 1}`}>
      {HAPS.map((h) => (
        <button
          key={h}
          type="button"
          role="radio"
          aria-checked={cur === h}
          onClick={() => pick(which, idx, h)}
          className={cn('h-8 w-8 rounded-lg border text-xs font-bold transition', cur === h && 'ring-2 ring-primary')}
          style={{ background: `hsl(${HAP_COLOR[h]} 70% 50% / ${cur === h ? 0.3 : 0.08})`, borderColor: `hsl(${HAP_COLOR[h]} 60% 50% / .5)` }}
        >
          {HAP_LABEL[h]}
        </button>
      ))}
    </div>
  );
  return (
    <Frame id="gvhd-match" title="One-way match: why a relative is the dangerous donor" sub="Set the haplotypes. A donor homozygous for a haplotype the recipient carries cannot be seen as foreign." src={['rd-kopolovic', 'rd-circular', 'rd-fdairrad', 'rd-lifeblood']}>
      <Presets
        label="Pairs"
        items={[
          { l: 'Father to son', v: { r: ['a', 'b'] as [Hap, Hap], d: ['a', 'a'] as [Hap, Hap], rel: 'firstDegree' as const } },
          { l: 'Unrelated, no sharing', v: { r: ['a', 'b'] as [Hap, Hap], d: ['c', 'd'] as [Hap, Hap], rel: 'unrelated' as const } },
          { l: 'Sibling, one shared', v: { r: ['a', 'b'] as [Hap, Hap], d: ['a', 'c'] as [Hap, Hap], rel: 'firstDegree' as const } },
          { l: 'HLA identical', v: { r: ['a', 'b'] as [Hap, Hap], d: ['a', 'b'] as [Hap, Hap], rel: 'firstDegree' as const } },
        ]}
        onPick={(p) => { setRecip(p.r); setDonor(p.d); setRelation(p.rel); }}
      />
      <div className="mt-3"><HaploPair recip={recip} donor={donor} oneWay={r.oneWay} engrafts={r.engrafts} /></div>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <div className="text-sm font-medium">Recipient haplotypes</div>
          {picker('r', 0, recip[0])}
          {picker('r', 1, recip[1])}
        </div>
        <div className="space-y-2">
          <div className="text-sm font-medium">Donor haplotypes</div>
          {picker('d', 0, donor[0])}
          {picker('d', 1, donor[1])}
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Segmented label="Donor relationship" value={relation} options={[{ v: 'unrelated' as const, l: 'Unrelated' }, { v: 'firstDegree' as const, l: 'First-degree relative' }]} onChange={setRelation} />
        <Segmented label="Component modification" value={mod} options={[{ v: 'none' as const, l: 'None' }, { v: 'leukoreduced' as const, l: 'Leukoreduced' }, { v: 'irradiated' as const, l: 'Irradiated' }, { v: 'pathogenReduced' as const, l: 'Pathogen reduced' }]} onChange={setMod} />
      </div>
      <div className="mt-3">
        <Verdict tone={r.tone} title={r.verdict}>
          <ul className="list-disc space-y-1 pl-4">{r.why.map((w) => <li key={w}>{w}</li>)}</ul>
        </Verdict>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Course</div>
          <ul className="space-y-1 text-sm">
            {r.course.map((c) => <li key={c.day} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2"><span className="text-xs font-semibold text-muted-foreground">{c.day}</span><span>{c.sign}</span></li>)}
          </ul>
        </div>
        <div className="min-w-0 rounded-xl bg-muted/60 p-3 text-sm">
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">The arithmetic, not an epidemiological estimate</div>
          <Slider label="Frequency of the shared haplotype" value={freq} min={0.005} max={0.2} step={0.005} onChange={setFreq} hint="set it yourself: published population figures for this risk could not be verified" />
          <Row k="Unrelated donor"><b>{(r.pUnrelated * 100).toFixed(3)}%</b>, about 1 in {Math.round(1 / r.pUnrelated).toLocaleString()} — the chance a random donor is homozygous for a haplotype of this frequency (f squared)</Row>
          <Row k="Sibling">25% HLA identical, 50% sharing exactly one haplotype, by Mendelian inheritance</Row>
          <Row k="Parent or child">One haplotype is shared by descent; a one-way match then needs the donor to be homozygous for it</Row>
          <Row k="What is measured">Related donors in 14.4% of 348 reported cases; a one-way match in 60 of the 84 cases with HLA data (71%)</Row>
        </div>
      </div>
    </Frame>
  );
}

/* ═══════════════════ 9. ptp-or-not ═══════════════════ */

function PtpOrNot() {
  const [day, setDay] = useState(8);
  const [count, setCount] = useState(6);
  const [pre, setPre] = useState(245);
  const [prior, setPrior] = useState(true);
  const [heparin, setHeparin] = useState(false);
  const [newDrug, setNewDrug] = useState(false);
  const [hpa, setHpa] = useState<'notSent' | 'negative' | 'positive'>('positive');
  const [bleeding, setBleeding] = useState(true);
  const [poor, setPoor] = useState(false);
  const [consumption, setConsumption] = useState(false);
  const r = useMemo(() => ptpOrNot({ day, count, pre, priorPregnancyOrTransfusion: prior, heparin, newDrug, antiHpa: hpa, bleeding, poorIncrement: poor, consumption }), [day, count, pre, prior, heparin, newDrug, hpa, bleeding, poor, consumption]);
  return (
    <Frame id="ptp-or-not" title="Thrombocytopenia after a transfusion: which one is it?" sub="Six causes share one blood count. The day number and the share of baseline separate most of them." src={['rd-ptp', 'rd-nhsn']}>
      <Presets
        label="Pictures"
        items={[
          { l: 'Purpura', v: { d: 8, c: 6, p: 245, pr: true, h: false, nd: false, hp: 'positive' as const, bl: true, pi: false, cs: false } },
          { l: 'Heparin', v: { d: 7, c: 62, p: 230, pr: false, h: true, nd: false, hp: 'notSent' as const, bl: false, pi: false, cs: false } },
          { l: 'Refractory', v: { d: 1, c: 14, p: 16, pr: true, h: false, nd: false, hp: 'notSent' as const, bl: false, pi: true, cs: false } },
          { l: 'Sepsis', v: { d: 4, c: 38, p: 180, pr: false, h: false, nd: false, hp: 'notSent' as const, bl: false, pi: false, cs: true } },
          { l: 'Drug', v: { d: 16, c: 11, p: 220, pr: false, h: false, nd: true, hp: 'negative' as const, bl: true, pi: false, cs: false } },
        ]}
        onPick={(v) => { setDay(v.d); setCount(v.c); setPre(v.p); setPrior(v.pr); setHeparin(v.h); setNewDrug(v.nd); setHpa(v.hp); setBleeding(v.bl); setPoor(v.pi); setConsumption(v.cs); }}
      />
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2.5">
          <Slider label="Days since the platelet-containing component" value={day} min={0} max={21} onChange={setDay} hint="the purpura window is 5 to 12 days" accent={`hsl(${HUE.ptp} 70% 50%)`} />
          <Slider label="Platelet count now" value={count} min={0} max={300} step={1} unit=" x10⁹/L" onChange={setCount} hint={`${count * 1000} per microlitre`} />
          <Slider label="Pre-transfusion count" value={pre} min={5} max={450} step={5} unit=" x10⁹/L" onChange={setPre} />
          <Segmented label="Platelet antibody (anti-HPA)" value={hpa} options={[{ v: 'notSent' as const, l: 'Not sent' }, { v: 'negative' as const, l: 'Negative' }, { v: 'positive' as const, l: 'Positive' }]} onChange={setHpa} />
          <Stat label="Share of the pre-transfusion count" value={`${r.pctOfPre}%`} tone={r.pctOfPre < 20 ? `hsl(${HUE.ptp} 60% 45%)` : undefined} />
          <p className="text-xs text-muted-foreground">Definitive purpura: an anti-HPA antibody with a fall below 20% of baseline. A fall of 20 to 80% is probable.</p>
        </div>
        <div className="min-w-0 space-y-1.5">
          <Toggle label="Previous pregnancy or transfusion" on={prior} onChange={setPrior} hint="44 of 45 reported cases had been pregnant" />
          <Toggle label="Heparin in the last 14 days" on={heparin} onChange={setHeparin} hint="the HIT window overlaps exactly" />
          <Toggle label="A new drug started" on={newDrug} onChange={setNewDrug} hint="quinine, vancomycin, piperacillin, sulfonamides" />
          <Toggle label="Mucosal bleeding or purpura" on={bleeding} onChange={setBleeding} />
          <Toggle label="Platelets given and the count did not rise" on={poor} onChange={setPoor} hint="refractoriness, measured within an hour" />
          <Toggle label="Sepsis, DIC, bleeding or splenomegaly" on={consumption} onChange={setConsumption} />
        </div>
      </div>
      <div className="mt-3">
        <Verdict tone={r.tone} title={`${r.call}${r.level !== '-' ? ` (case definition: ${r.level})` : ''}`}>
          <ul className="list-disc space-y-1 pl-4">{r.why.map((w) => <li key={w}>{w}</li>)}</ul>
        </Verdict>
        <div className="mt-2 rounded-xl bg-muted/60 p-3 text-sm">
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Next</div>
          <ul className="list-disc space-y-0.5 pl-4">{r.next.map((n) => <li key={n}>{n}</li>)}</ul>
        </div>
      </div>
    </Frame>
  );
}

/* ═══════════════════ 10. iron-count ═══════════════════ */

function IronCount() {
  const [mode, setMode] = useState<'units' | 'perKg'>('units');
  const [weight, setWeight] = useState(60);
  const [units, setUnits] = useState(20);
  const [mlPerKg, setMlPerKg] = useState(15);
  const [perYear, setPerYear] = useState(13);
  const r = useMemo(() => ironLoad({ weight, units, mlPerKg, mode, perYear }), [weight, units, mlPerKg, mode, perYear]);
  const years = 6;
  const proj: [number, number][] = [];
  for (let y = 0; y <= years * 4; y++) {
    const t = y / 4;
    proj.push([t, (r.mgTotal + r.mgPerYear * t) / 1000]);
  }
  const bags = Math.min(24, Math.round(r.unitsEquivalent));
  const yMax = Math.max(4, Math.ceil((r.mgTotal + r.mgPerYear * years) / 1000 / 4) * 4);
  const yTicks = [0, yMax / 4, yMax / 2, (yMax * 3) / 4, yMax];
  return (
    <Frame id="iron-count" title="Counting the iron" sub="About 250 mg a unit, with no route out of the body." src={['rd-circular', 'rd-tif']}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2.5">
          <Segmented label="How the dose is written" value={mode} options={[{ v: 'units' as const, l: 'Adult: units' }, { v: 'perKg' as const, l: 'Child: mL/kg' }]} onChange={setMode} />
          <Slider label="Weight" value={weight} min={2} max={140} step={0.5} unit=" kg" onChange={setWeight} />
          {mode === 'units'
            ? <Slider label="Units transfused so far" value={units} min={0} max={120} onChange={setUnits} />
            : <Slider label="Volume per episode" value={mlPerKg} min={5} max={25} unit=" mL/kg" onChange={setMlPerKg} hint="0.83 mg of iron per mL, derived from 250 mg in a 300 mL unit" />}
          <Slider label="Episodes per year from now" value={perYear} min={0} max={30} onChange={setPerYear} />
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Iron delivered" value={`${(r.mgTotal / 1000).toFixed(2)} g`} tone={r.measureLic ? `hsl(${HUE.iron} 60% 42%)` : undefined} />
            <Stat label="Per kilogram" value={`${r.mgPerKg} mg/kg`} />
            <Stat label="Unit equivalents" value={r.unitsEquivalent} />
            <Stat label="Per year from now" value={`${(r.mgPerYear / 1000).toFixed(2)} g`} />
          </div>
          <Verdict tone={r.measureLic ? 'warn' : 'info'} title={r.measureLic ? 'Past the point where liver iron is measured' : 'Below the first measurement point'}>
            <ul className="list-disc space-y-0.5 pl-4">{r.note.map((n) => <li key={n}>{n}</li>)}</ul>
          </Verdict>
        </div>
        <div className="min-w-0">
          <svg viewBox="0 0 300 92" className="h-auto w-full" role="img" aria-label={`${bags} blood bags drawn, representing ${r.unitsEquivalent} unit equivalents of iron`}>
            <title>{`${bags} units drawn: ${r.mgTotal} mg of iron`}</title>
            {Array.from({ length: bags }, (_, k) => {
              const x = 8 + (k % 12) * 24;
              const y = 8 + Math.floor(k / 12) * 42;
              return (
                <g key={k}>
                  <rect x={x} y={y} width={18} height={30} rx={4} fill={`hsl(0 70% 48% / .55)`} stroke="currentColor" strokeOpacity={0.35} />
                  <rect x={x + 4} y={y - 4} width={10} height={5} rx={2} fill="currentColor" fillOpacity={0.3} />
                </g>
              );
            })}
            {r.unitsEquivalent > 24 && <text x={8} y={88} fontSize={10} fill="currentColor" className="text-muted-foreground">{`+ ${Math.round(r.unitsEquivalent - 24)} more`}</text>}
          </svg>
          <Plot w={340} h={190} x={[0, years]} y={[0, yMax]} xLabel="years from now" yLabel="cumulative iron, g" xTicks={[0, 1, 2, 3, 4, 5, 6]} yTicks={yTicks} title="Cumulative transfusional iron over time">
            {(sx, sy) => (
              <>
                <path d={pathOf(proj, sx, sy)} fill="none" stroke={`hsl(${HUE.iron} 70% 45%)`} strokeWidth={2.5} />
                <line x1={sx(0)} x2={sx(years)} y1={sy(3)} y2={sy(3)} stroke="currentColor" strokeOpacity={0.3} strokeDasharray="4 3" />
                <text x={sx(0.1)} y={sy(3) - 4} fontSize={9} fill="currentColor" className="text-muted-foreground">3 g, about 12 units</text>
              </>
            )}
          </Plot>
          <p className="mt-1 text-xs text-muted-foreground">Chelation drugs, their monitoring and the cardiac magnetic resonance targets belong to the special patients topic. What belongs here is the counting: it starts with the first unit.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ═══════════════════ 11. delayed-table ═══════════════════ */

function DelayedTable() {
  const [day, setDay] = useState(9);
  const r = useMemo(() => activeOnDay(day), [day]);
  const maxD = 60;
  return (
    <Frame id="delayed-table" title="What is still possible on day N" sub="Move the day and watch the windows close. Reading the day number removes most of the differential before any test is sent." src={['rd-nhsn']}>
      <Slider label="Days since the end of the transfusion" value={day} min={0} max={maxD} onChange={setDay} unit={day === 1 ? ' day' : ' days'} accent={`hsl(${HUE.gvhd} 70% 50%)`} />
      <svg viewBox="0 0 320 180" className="mt-2 h-auto w-full" role="img" aria-label={`Timeline of reaction windows. On day ${day}, ${r.open.length} window${r.open.length === 1 ? ' is' : 's are'} open: ${r.open.map((w) => w.label).join(', ')}.`}>
        <title>{`Reaction windows on day ${day}`}</title>
        {[0, 7, 14, 21, 28, 42, 60].map((d) => (
          <g key={d}>
            <line x1={48 + (d / maxD) * 262} x2={48 + (d / maxD) * 262} y1={12} y2={160} stroke="currentColor" strokeOpacity={0.12} />
            <text x={48 + (d / maxD) * 262} y={172} fontSize={8} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{d}</text>
          </g>
        ))}
        {WINDOWS.filter((w) => w.id !== 'iron').map((w, k) => {
          const open = r.open.some((o) => o.id === w.id);
          const x1 = 48 + (w.from / maxD) * 262;
          const x2 = 48 + (Math.min(w.to, maxD) / maxD) * 262;
          const y = 18 + k * 18;
          return (
            <g key={w.id} opacity={open ? 1 : 0.35}>
              <text x={45} y={y + 8} fontSize={8} textAnchor="end" fill="currentColor">{w.label.length > 18 ? `${w.label.slice(0, 17)}…` : w.label}</text>
              <rect x={x1} y={y} width={Math.max(3, x2 - x1)} height={11} rx={5} fill={`hsl(${open ? HUE.gvhd : 210} 70% 50% / ${open ? 0.75 : 0.25})`} />
            </g>
          );
        })}
        <line x1={48 + (day / maxD) * 262} x2={48 + (day / maxD) * 262} y1={12} y2={162} stroke={`hsl(${HUE.gvhd} 75% 42%)`} strokeWidth={2} />
      </svg>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Open on day {day}</div>
          <ul className="space-y-1 text-sm">
            {r.open.map((w) => <li key={w.id} className="rounded-lg p-2" style={{ background: `hsl(${HUE.gvhd} 70% 50% / .12)` }}><b>{w.label}.</b> <span className="text-xs">{w.note}</span></li>)}
            {r.open.length === 0 && <li className="text-sm text-muted-foreground">Nothing in this list is open.</li>}
          </ul>
        </div>
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Closed</div>
          <ul className="space-y-1 text-xs text-muted-foreground">
            {r.closed.map((w) => <li key={w.id}><b>{w.label}.</b> {w.note}</li>)}
          </ul>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">Iron has no window: it is cumulative from the first unit.</span>
        <Button variant="outline" onClick={() => setDay(9)}><RotateCcw className="h-4 w-4" /> Day 9</Button>
      </div>
    </Frame>
  );
}

export const TOOLS_RXD: Record<string, () => ReactElement> = {
  'criteria-matrix': () => <CriteriaMatrix />,
  'taco-trali-engine': () => <TacoTraliEngine />,
  'two-hit': () => <TwoHit />,
  'taco-risk': () => <TacoRisk />,
  'dhtr-timeline': () => <DhtrTimeline />,
  'hba-nomogram': () => <HbaNomogram />,
  'delay-sort': () => <DelaySort />,
  'gvhd-match': () => <GvhdMatch />,
  'ptp-or-not': () => <PtpOrNot />,
  'iron-count': () => <IronCount />,
  'delayed-table': () => <DelayedTable />,
};
