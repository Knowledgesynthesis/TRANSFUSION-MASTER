/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { RotateCcw, Thermometer, Timer } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  CA_SALT, EBV, LINE_WASTE, PACKS, PATIENTS, SCORE_PERF, TEG_REF, TEG_ROTEM_MAP, TRIALS, TUBES,
  abcScore, allowableBloodLoss, anemiaClinic, anhVolume, calciumDose, catEpisodes, citrateCurve, citrateLoad,
  clamp, ctRatio, icaVerdict, ivIronDose, msbosDecision, pedMtVolume,
  phlebotomyLoss, shockIndex, simInit, simScore, simStep, tegTrace, tempDrop, vitals, volumeForMmol,
  type AgeBand, type CaSalt, type LineType, type PackKey, type Patient, type SimState, type SimVitals, type TegResult,
} from '@/lib/clinical/bleed';

/* ───────────────────────── shared pieces ───────────────────────── */

const HUE = { mtp: 355, visco: 340, pbm: 5 } as const;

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

/** A labelled value with an in-range / out-of-range marker that does not rely on colour alone. */
function Val({ label, value, unit, state, hint }: { label: string; value: string; unit?: string; state: 'low' | 'ok' | 'high'; hint?: string }) {
  const mark = state === 'ok' ? 'in range' : state === 'low' ? 'LOW' : 'HIGH';
  return (
    <div className={cn('rounded-xl border px-3 py-2', state === 'ok' ? 'border-emerald-500/40 bg-emerald-500/5' : state === 'low' ? 'border-sky-500/50 bg-sky-500/10' : 'border-rose-500/50 bg-rose-500/10')}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="text-[10px] font-bold uppercase tracking-wide">{mark}</span>
      </div>
      <div className="text-lg font-bold tabular-nums">{value}<span className="ml-0.5 text-xs font-medium text-muted-foreground">{unit}</span></div>
      {hint && <div className="text-[11px] text-muted-foreground">{hint}</div>}
    </div>
  );
}

/* ───────────────────────── 1. activation-score ───────────────────────── */

function PerfBars({ rows }: { rows: { label: string; sens: number; spec: number; auroc: number; note: string }[] }) {
  const w = 360;
  const barW = 190;
  return (
    <svg viewBox={`0 0 ${w} ${rows.length * 44 + 26}`} className="h-auto w-full" role="img" aria-label="Sensitivity and specificity of each activation trigger">
      <title>{`Published sensitivity and specificity of ${rows.length} massive transfusion triggers`}</title>
      <g className="text-muted-foreground" fontSize={9}>
        <text x={118} y={9} fill="currentColor">0%</text>
        <text x={118 + barW - 14} y={9} fill="currentColor">100%</text>
      </g>
      {rows.map((r, i) => {
        const y = 20 + i * 44;
        return (
          <g key={r.label}>
            <text x={0} y={y + 10} fontSize={9.5} fill="currentColor" className="font-semibold">{r.label.length > 22 ? `${r.label.slice(0, 21)}\u2026` : r.label}</text>
            <text x={0} y={y + 22} fontSize={8} className="text-muted-foreground" fill="currentColor">AUROC {r.auroc.toFixed(3)}</text>
            <text x={0} y={y + 33} fontSize={8} className="text-muted-foreground" fill="currentColor">{r.note}</text>
            <rect x={118} y={y} width={barW} height={11} rx={3} fill="currentColor" opacity={0.08} />
            <rect x={118} y={y} width={Math.max(2, (r.sens / 100) * barW)} height={11} rx={3} fill={`hsl(${HUE.mtp} 70% 50%)`} />
            <text x={118 + barW + 4} y={y + 9} fontSize={9} fill="currentColor" className="tabular-nums">{r.sens}% sens</text>
            <rect x={118} y={y + 15} width={barW} height={11} rx={3} fill="currentColor" opacity={0.08} />
            <rect x={118} y={y + 15} width={Math.max(2, (r.spec / 100) * barW)} height={11} rx={3} fill={`hsl(200 70% 45%)`} />
            <text x={118 + barW + 4} y={y + 24} fontSize={9} fill="currentColor" className="tabular-nums">{r.spec}% spec</text>
          </g>
        );
      })}
    </svg>
  );
}

function ActivationScore() {
  const [who, setWho] = useState<'adult' | 'child'>('adult');
  const [penetrating, setPen] = useState(true);
  const [fast, setFast] = useState(true);
  const [sbp, setSbp] = useState(86);
  const [hr, setHr] = useState(124);
  const [weight, setWeight] = useState(18);
  const [mlGiven, setMl] = useState(400);
  const [hours, setHours] = useState<number[]>([4, 2, 1, 0]);

  const abc = abcScore({ penetrating, fast, sbp, hr });
  const si = shockIndex(hr, sbp);
  const cat = catEpisodes(hours);
  const pedThreshold = pedMtVolume(weight);
  const pedPct = clamp((mlGiven / Math.max(pedThreshold, 1)) * 100, 0, 150);

  const bars = [
    { label: SCORE_PERF.abc.label, sens: SCORE_PERF.abc.sens, spec: SCORE_PERF.abc.spec, auroc: SCORE_PERF.abc.auroc, note: `n=${SCORE_PERF.abc.n}, ${SCORE_PERF.abc.note}` },
    { label: 'ABC 2+, 2nd cohort', sens: SCORE_PERF.abcHead.sens, spec: SCORE_PERF.abcHead.spec, auroc: SCORE_PERF.abcHead.auroc, note: `n=${SCORE_PERF.abcHead.n}, ${SCORE_PERF.abcHead.note}` },
    { label: SCORE_PERF.si.label, sens: SCORE_PERF.si.sens, spec: SCORE_PERF.si.spec, auroc: SCORE_PERF.si.auroc, note: `n=${SCORE_PERF.si.n}, ${SCORE_PERF.si.note}` },
  ];

  return (
    <Frame id="activation-score" title="Should this protocol be activated?" sub="ABC score, shock index, the critical administration threshold and the paediatric volume, each with the performance its own paper reported" src={['bl-abc', 'bl-si', 'bl-cat', 'bl-pedmt']}>
      <Segmented value={who} options={[{ v: 'adult', l: 'Adult' }, { v: 'child', l: 'Child' }]} onChange={setWho} label="Patient" />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Toggle label="Penetrating mechanism" on={penetrating} onChange={setPen} hint="1 ABC point" />
          <Toggle label="Positive FAST" on={fast} onChange={setFast} hint="1 ABC point" />
          <Slider label="Arrival systolic blood pressure" value={sbp} min={40} max={180} unit=" mmHg" onChange={setSbp} hint="1 ABC point at 90 or lower" accent={`hsl(${HUE.mtp} 70% 50%)`} />
          <Slider label="Arrival heart rate" value={hr} min={40} max={200} unit="/min" onChange={setHr} hint="1 ABC point at 120 or higher" accent={`hsl(${HUE.mtp} 70% 50%)`} />
        </div>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="ABC score" value={`${abc.score} / 4`} tone={abc.positive ? `hsl(${HUE.mtp} 70% 45%)` : undefined} />
            <Stat label="Shock index" value={si.toFixed(2)} tone={si >= 1 ? `hsl(${HUE.mtp} 70% 45%)` : undefined} />
          </div>
          <ul className="space-y-1 text-sm">
            {abc.items.map((it) => (
              <li key={it.label} className="flex items-start gap-2">
                <span className={cn('mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] font-bold', it.on ? 'border-rose-500 bg-rose-500/15' : 'border-muted-foreground/40')}>{it.on ? '1' : '0'}</span>
                <span className={it.on ? 'font-medium' : 'text-muted-foreground'}>{it.label}</span>
              </li>
            ))}
          </ul>
          <Verdict tone={abc.positive || si >= 1 ? 'stop' : 'info'} title={abc.positive || si >= 1 ? 'Activate the protocol' : 'Neither trigger is positive'}>
            {abc.positive && si >= 1 && 'Both triggers fire. '}
            {abc.positive && si < 1 && 'ABC is positive while the shock index is not: ABC is the more specific of the two. '}
            {!abc.positive && si >= 1 && 'The shock index is positive while ABC is not: shock index is the more sensitive of the two. '}
            {!abc.positive && si < 1 && 'Both are negative, which still leaves about a quarter to a half of patients who go on to need blood. Clinical judgement outranks both scores. '}
            Neither score was built to be used alone.
          </Verdict>
        </div>
      </div>

      {who === 'child' ? (
        <div className="mt-4 rounded-xl border p-3">
          <div className="mb-2 text-sm font-semibold">Paediatric threshold: 40 mL/kg of ALL products in 24 hours</div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Slider label="Weight" value={weight} min={2} max={60} unit=" kg" onChange={(v) => { setWeight(v); setMl((m) => clamp(m, 0, pedMtVolume(v) * 1.5)); }} accent={`hsl(${HUE.mtp} 70% 50%)`} />
            <Slider label="All products given so far" value={mlGiven} min={0} max={Math.max(100, Math.round(pedThreshold * 1.5))} step={10} unit=" mL" onChange={setMl} accent={`hsl(${HUE.mtp} 70% 50%)`} />
          </div>
          <svg viewBox="0 0 360 54" className="mt-2 h-auto w-full" role="img" aria-label="Products given against the paediatric massive transfusion threshold">
            <title>{`${mlGiven} mL given against a threshold of ${pedThreshold} mL for a ${weight} kg child`}</title>
            <rect x={4} y={14} width={352} height={18} rx={5} fill="currentColor" opacity={0.08} />
            <rect x={4} y={14} width={Math.max(2, (clamp(pedPct, 0, 100) / 100) * 352)} height={18} rx={5} fill={`hsl(${HUE.mtp} 72% 48%)`} />
            <line x1={4 + 352 * (100 / 150)} x2={4 + 352 * (100 / 150)} y1={8} y2={38} stroke="currentColor" strokeWidth={1.5} strokeDasharray="3 2" />
            <g fontSize={9} fill="currentColor" className="text-muted-foreground">
              <text x={4} y={10}>0 mL</text>
              <text x={4 + 352 * (100 / 150)} y={48} textAnchor="middle">{`threshold ${pedThreshold} mL`}</text>
              <text x={356} y={10} textAnchor="end">{`${Math.round(pedThreshold * 1.5)} mL`}</text>
            </g>
          </svg>
          <div className="mt-1 text-sm" aria-live="polite">
            {mlGiven >= pedThreshold
              ? `${mlGiven} mL is ${(mlGiven / Math.max(weight, 0.1)).toFixed(0)} mL/kg: above 40 mL/kg, so this is a paediatric massive transfusion. Above that line, 24-hour death odds ratio was 2.50 (1.28 to 4.88).`
              : `${mlGiven} mL is ${(mlGiven / Math.max(weight, 0.1)).toFixed(0)} mL/kg. The threshold for this child is ${pedThreshold} mL, which is only ${(pedThreshold / 300).toFixed(1)} adult red cell units.`}
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-xl border p-3">
          <div className="mb-2 text-sm font-semibold">Critical administration threshold: 3 or more red cell units in any one hour</div>
          <div className="grid grid-cols-4 gap-2">
            {hours.map((u, i) => (
              <label key={`h${i}`} className="block text-xs">
                <span className="text-muted-foreground">{`Hour ${i + 1}`}</span>
                <input type="number" min={0} max={12} value={u} aria-label={`Red cell units in hour ${i + 1}`}
                  onChange={(e) => { const v = clamp(Math.round(Number(e.target.value) || 0), 0, 12); setHours(hours.map((x, j) => (j === i ? v : x))); }}
                  className="mt-0.5 w-full rounded-lg border bg-background px-2 py-1 tabular-nums" />
              </label>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm" aria-live="polite">
            <span className={cn('rounded-full px-2.5 py-1 text-xs font-bold', cat.positive ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300' : 'bg-muted')}>{cat.label}</span>
            <span>{`Total ${hours.reduce((a, b) => a + b, 0)} units.`}</span>
            <span className="text-muted-foreground">
              {cat.positive
                ? `${cat.hits} hour(s) reached 3 units. CAT-positive carried a hazard ratio for death of 1.809 (1.020 to 3.209), and 91 of 161 such patients never reached the old 10-unit definition.`
                : 'No single hour reached 3 units.'}
            </span>
          </div>
        </div>
      )}

      <div className="mt-4 rounded-xl border p-3">
        <div className="mb-1 text-sm font-semibold">What each trigger is actually worth</div>
        <PerfBars rows={bars} />
        <p className="mt-1 text-xs text-muted-foreground">
          The same ABC cut-off gave 75% sensitivity in its derivation cohort and 47% in a later head-to-head cohort that excluded brain injury. TASH and McLaughlin reached AUROC 0.842 and 0.846 against ABC 0.842, needing laboratory values to do it, so neither is computed here.
        </p>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 2. mtp-sim (showpiece) ───────────────────────── */

const PACK_ORDER: PackKey[] = ['rbc', 'plasma', 'platelets', 'cryo', 'fibConc', 'wholeBlood', 'crystalloid'];

/** A drawn patient with a pool of blood that grows with the loss, and the bags given. */
function BleedScene({ s, v, patient }: { s: SimState; v: SimVitals; patient: Patient }) {
  const pool = clamp(v.lostPct, 0, 100);
  const kid = patient === 'child';
  const pregnant = patient === 'mother';
  return (
    <svg viewBox="0 0 360 150" className="h-auto w-full" role="img" aria-label="The patient, the blood lost and the products given">
      <title>{`Minute ${s.minute}: ${Math.round(s.lost)} mL lost, which is ${v.lostPct}% of the blood volume`}</title>
      <ellipse cx={120} cy={120} rx={20 + pool * 0.95} ry={7 + pool * 0.14} fill={`hsl(0 72% 42% / ${0.18 + pool / 170})`} />
      <g transform={kid ? 'translate(86 44) scale(0.72)' : 'translate(70 28)'}>
        <rect x={0} y={28} width={120} height={28} rx={13} fill="hsl(var(--card))" stroke="currentColor" strokeOpacity={0.5} />
        {pregnant && <ellipse cx={74} cy={42} rx={20} ry={17} fill="hsl(var(--card))" stroke="currentColor" strokeOpacity={0.5} />}
        <circle cx={-2} cy={42} r={15} fill="hsl(var(--card))" stroke="currentColor" strokeOpacity={0.5} />
        <rect x={112} y={34} width={34} height={9} rx={4} fill="hsl(var(--card))" stroke="currentColor" strokeOpacity={0.4} />
        <rect x={112} y={46} width={34} height={9} rx={4} fill="hsl(var(--card))" stroke="currentColor" strokeOpacity={0.4} />
        <circle cx={-2} cy={42} r={15} fill={`hsl(0 70% 45% / ${clamp((13.5 - v.hb) / 9, 0, 0.6)})`} />
        <rect x={54} y={58} width={10} height={26} rx={3} fill={`hsl(0 72% 42% / ${0.3 + pool / 150})`} />
      </g>
      <g transform="translate(248 10)">
        {PACK_ORDER.filter((k) => s.given[k] > 0).slice(0, 6).map((k, i) => (
          <g key={k} transform={`translate(${(i % 3) * 36} ${Math.floor(i / 3) * 46})`}>
            <rect x={0} y={0} width={28} height={36} rx={5} fill={`hsl(${PACKS[k].hue} 70% 50% / .25)`} stroke={`hsl(${PACKS[k].hue} 60% 45%)`} />
            <rect x={4} y={4} width={20} height={7} rx={2} fill={`hsl(${PACKS[k].hue} 60% 45%)`} opacity={0.55} />
            <text x={14} y={25} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{s.given[k]}</text>
            <text x={14} y={44} fontSize={7} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{PACKS[k].short}</text>
          </g>
        ))}
      </g>
      <g fontSize={9} fill="currentColor" className="text-muted-foreground">
        <text x={4} y={12}>{`Minute ${s.minute}`}</text>
        <text x={4} y={24}>{`${Math.round(s.lost)} mL lost (${v.lostPct}%)`}</text>
        <text x={4} y={36}>{s.warmer ? 'Fluid warmer ON' : 'No warmer'}</text>
        <text x={4} y={48}>{s.txaMin === null ? 'No tranexamic acid' : `TXA at minute ${s.txaMin}`}</text>
      </g>
    </svg>
  );
}

function Trend({ data, label, unit, lo, hi, hue }: { data: number[]; label: string; unit: string; lo: number; hi: number; hue: number }) {
  const w = 84;
  const h = 30;
  const n = Math.max(data.length, 2);
  const min = Math.min(lo, ...data);
  const max = Math.max(hi, ...data);
  const span = max - min || 1;
  const pts = data.map((d, i) => `${((i / (n - 1)) * w).toFixed(1)},${(h - ((d - min) / span) * h).toFixed(1)}`).join(' L');
  const last = data[data.length - 1] ?? 0;
  return (
    <div className="rounded-xl bg-muted/50 px-2 py-1.5">
      <div className="flex items-baseline justify-between gap-1">
        <span className="text-[10px] text-muted-foreground">{label}</span>
        <span className="text-sm font-bold tabular-nums">{last}<span className="text-[9px] font-medium text-muted-foreground">{unit}</span></span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-6 w-full" role="img" aria-label={`${label} trend, now ${last}${unit}`}>
        <title>{`${label} over time, now ${last}${unit}`}</title>
        <line x1={0} x2={w} y1={h - ((lo - min) / span) * h} y2={h - ((lo - min) / span) * h} stroke="currentColor" strokeOpacity={0.25} strokeDasharray="2 2" />
        <path d={`M${pts}`} fill="none" stroke={`hsl(${hue} 70% 50%)`} strokeWidth={1.8} />
      </svg>
    </div>
  );
}

function MtpSim() {
  const [patient, setPatient] = useState<Patient>('adult');
  const [rate, setRate] = useState(120);
  const [salt, setSalt] = useState<CaSalt>('chloride');
  const [state, setState] = useState<SimState>(() => simInit('adult'));
  const [hist, setHist] = useState<{ hb: number; fib: number; ica: number; temp: number }[]>(() => {
    const v = vitals(simInit('adult'));
    return [{ hb: v.hb, fib: v.fib, ica: v.ica, temp: v.temp }];
  });
  const [log, setLog] = useState<string[]>([]);

  const v = vitals(state);
  const score = simScore(state, v, patient);

  const reset = (p: Patient) => {
    const s = simInit(p);
    const nv = vitals(s);
    setState(s);
    setHist([{ hb: nv.hb, fib: nv.fib, ica: nv.ica, temp: nv.temp }]);
    setLog([]);
  };

  const advance = (packs: Partial<Record<PackKey, number>>, extra?: { calciumMl?: number; txa?: boolean }) => {
    const next = simStep(state, rate, { packs, calciumSalt: salt, ...extra }, patient);
    const nv = vitals(next);
    setState(next);
    setHist((h) => [...h.slice(-59), { hb: nv.hb, fib: nv.fib, ica: nv.ica, temp: nv.temp }]);
    const what = Object.keys(packs).length
      ? (Object.keys(packs) as PackKey[]).map((k) => `${packs[k]} x ${PACKS[k].short}`).join(', ')
      : extra?.calciumMl ? `${extra.calciumMl} mL ${CA_SALT[salt].label}` : extra?.txa ? 'tranexamic acid 1 g' : 'nothing given';
    const note = (() => {
      if (extra?.calciumMl) { const d = calciumDose(salt, extra.calciumMl); return `${d.mg} mg = ${d.mEq} mEq = ${d.mmol} mmol of elemental calcium.`; }
      if (extra?.txa) return next.txaMin !== null && next.txaMin === next.minute ? 'Given inside the window; in CRASH-2 treatment within 1 hour gave RR 0.68 for death from bleeding.' : 'Already given.';
      const k = (Object.keys(packs) as PackKey[])[0];
      if (!k) return `Bleeding at ${rate} mL/min with nothing replaced.`;
      const p = PACKS[k];
      const bits = [p.hbG ? `${p.hbG} g of haemoglobin` : '', p.fibG ? `${p.fibG} g of fibrinogen` : '', p.pltE11 ? `${p.pltE11} x10^11 platelets` : '', p.factorFrac ? `clotting factor at ${Math.round(p.factorFrac * 100)}% in ${p.volume} mL` : '', p.citrate ? `${p.citrate} mmol of citrate` : ''].filter(Boolean);
      const cold = next.warmer ? 'warmed, so no temperature cost' : `unwarmed, costing about ${tempDrop(PATIENTS[patient].weight, p.volume).toFixed(2)} degrees`;
      return `${bits.join(', ') || 'volume only'}; ${cold}.`;
    })();
    setLog((l) => [`Minute ${next.minute}: ${what}. ${note}`, ...l].slice(0, 7));
  };

  const flagOf = (x: number, lo: number, hi: number) => (x < lo ? 'low' : x > hi ? 'high' : 'ok') as 'low' | 'ok' | 'high';

  return (
    <Frame id="mtp-sim" title="Run the massive haemorrhage protocol" sub="Choose a product each minute and watch what it does. A transparent teaching model: the per-unit contents, the citrate, the temperature physics and every target are sourced, the physiology in between is simplified." src={['bl-proppr', 'bl-eutrauma', 'bl-caratio', 'bl-crash2t', 'bl-cacl']}>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <Segmented value={patient} options={(Object.keys(PATIENTS) as Patient[]).map((p) => ({ v: p, l: PATIENTS[p].label }))} onChange={(p) => { setPatient(p); reset(p); }} label="Patient" />
        <div className="flex items-end"><Button variant="outline" onClick={() => reset(patient)}><RotateCcw className="h-4 w-4" /> Restart</Button></div>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{PATIENTS[patient].note}</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <Slider label="Bleeding rate" value={rate} min={0} max={400} step={10} unit=" mL/min" onChange={setRate} hint="Surgical or radiological control is what changes this number" accent={`hsl(${HUE.mtp} 70% 50%)`} />
        <Segmented value={salt} options={[{ v: 'chloride' as CaSalt, l: 'Calcium chloride 10%' }, { v: 'gluconate' as CaSalt, l: 'Calcium gluconate 10%' }]} onChange={setSalt} label="Calcium salt on the trolley" />
      </div>

      <div className="mt-3 rounded-xl border p-2"><BleedScene s={state} v={v} patient={patient} /></div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Val label="Haemoglobin" value={v.hb.toFixed(1)} unit=" g/dL" state={flagOf(v.hb, 7, 10.5)} hint={`${Math.round(v.hb * 10)} g/L, target 70 to 90`} />
        <Val label="Platelets" value={String(v.plt)} unit=" x10^9/L" state={flagOf(v.plt, 50, 450)} hint="above 50, or 100 in brain injury" />
        <Val label="Fibrinogen" value={v.fib.toFixed(2)} unit=" g/L" state={flagOf(v.fib, patient === 'mother' ? 2 : 1.5, 7)} hint={patient === 'mother' ? 'obstetric trigger 2 g/L' : 'trigger 1.5 g/L'} />
        <Val label="INR" value={v.inr.toFixed(2)} unit="" state={flagOf(v.inr, 0, 1.5)} hint="plasma above 1.5 x normal" />
        <Val label="Ionised calcium" value={v.ica.toFixed(2)} unit=" mmol/L" state={flagOf(v.ica, 1.1, 1.35)} hint="target 1.1 to 1.3" />
        <Val label="Potassium" value={v.k.toFixed(1)} unit=" mmol/L" state={flagOf(v.k, 3.5, 5.5)} hint="supernatant load, see Components" />
        <Val label="Temperature" value={v.temp.toFixed(1)} unit=" C" state={flagOf(v.temp, 36, 37.6)} hint="target 36 to 37" />
        <Val label="Volume deficit" value={String(Math.max(0, v.volumeDeficit))} unit=" mL" state={v.volumeDeficit > 500 ? 'low' : 'ok'} hint={`${v.lostPct}% of blood volume lost`} />
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Trend data={hist.map((h) => h.hb)} label="Haemoglobin g/dL" unit="" lo={7} hi={14} hue={0} />
        <Trend data={hist.map((h) => h.fib)} label="Fibrinogen g/L" unit="" lo={1.5} hi={5} hue={200} />
        <Trend data={hist.map((h) => h.ica)} label="Ionised Ca mmol/L" unit="" lo={1.1} hi={1.3} hue={275} />
        <Trend data={hist.map((h) => h.temp)} label="Temperature C" unit="" lo={36} hi={37} hue={28} />
      </div>

      <div className="mt-3 text-sm font-semibold">Each action takes one minute. The bleeding carries on while you choose.</div>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {PACK_ORDER.map((k) => (
          <button key={k} type="button" onClick={() => advance({ [k]: 1 })}
            className="rounded-xl border px-2.5 py-1.5 text-xs font-medium transition hover:border-primary hover:bg-primary/5"
            style={{ borderColor: `hsl(${PACKS[k].hue} 60% 50% / .5)` }}>
            {`+ ${PACKS[k].short}`}
          </button>
        ))}
        <button type="button" onClick={() => advance({ rbc: 1, plasma: 1, platelets: 1 })} className="rounded-xl border-2 border-dashed px-2.5 py-1.5 text-xs font-semibold transition hover:bg-primary/5">+ 1:1:1 pack</button>
        <button type="button" onClick={() => advance({}, { calciumMl: 10 })} className="rounded-xl border px-2.5 py-1.5 text-xs font-medium transition hover:border-primary hover:bg-primary/5">{`+ 10 mL ${salt === 'chloride' ? 'CaCl2' : 'Ca gluconate'}`}</button>
        <button type="button" onClick={() => advance({}, { txa: true })} disabled={state.txaMin !== null} className={cn('rounded-xl border px-2.5 py-1.5 text-xs font-medium transition', state.txaMin !== null ? 'opacity-40' : 'hover:border-primary hover:bg-primary/5')}>+ Tranexamic acid</button>
        <button type="button" onClick={() => { setState({ ...state, warmer: !state.warmer }); }} className={cn('rounded-xl border px-2.5 py-1.5 text-xs font-medium transition', state.warmer && 'border-amber-500 bg-amber-500/10')}><Thermometer className="mr-1 inline h-3.5 w-3.5" />{state.warmer ? 'Warmer on' : 'Warmer off'}</button>
        <button type="button" onClick={() => advance({})} className="rounded-xl border px-2.5 py-1.5 text-xs font-medium transition hover:border-primary hover:bg-primary/5"><Timer className="mr-1 inline h-3.5 w-3.5" />Wait a minute</button>
      </div>

      {log.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs" aria-live="polite">
          {log.map((l, i) => <li key={`${state.minute}-${i}`} className={cn('rounded-lg px-2 py-1', i === 0 ? 'bg-muted font-medium' : 'text-muted-foreground')}>{l}</li>)}
        </ul>
      )}

      <div className="mt-3 rounded-xl border p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-semibold">Resuscitation score</span>
          <span className="text-sm font-bold tabular-nums">{score.score} / {score.items.length}</span>
        </div>
        <ul className="space-y-1 text-xs">
          {score.items.map((it) => (
            <li key={it.label} className="flex items-start gap-2">
              <span className={cn('mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white', it.ok ? 'bg-emerald-600' : 'bg-rose-600')}>{it.ok ? 'Y' : 'N'}</span>
              <span><b>{it.label}.</b> <span className="text-muted-foreground">{it.detail}</span></span>
            </li>
          ))}
        </ul>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 3. citrate-lab ───────────────────────── */

function CitrateLab() {
  const [rbc, setRbc] = useState(1);
  const [plasma, setPlasma] = useState(1);
  const [plt, setPlt] = useState(0.2);
  const [weight, setWeight] = useState(70);
  const [liver, setLiver] = useState<'normal' | 'cirrhosis'>('normal');
  const [caEvery, setCaEvery] = useState(0);
  const [salt, setSalt] = useState<CaSalt>('chloride');
  const [minutes] = useState(60);

  const perMin = { rbc, plasma, platelets: plt };
  const load = citrateLoad(perMin);
  const caMmol = caEvery > 0 ? calciumDose(salt, 10).mmol : 0;
  const curve = useMemo(() => citrateCurve({ minutes, productsPerMin: perMin, weightKg: weight, liver, startIca: 1.2, calciumMmolEvery: caMmol, calciumIntervalMin: caEvery }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rbc, plasma, plt, weight, liver, caMmol, caEvery, minutes]);
  const end = curve[curve.length - 1] ?? { ica: 1.2, citrate: 0, given: 0, min: 0 };
  const nadir = curve.reduce((m, p) => (p.ica < m.ica ? p : m), curve[0]);
  const vd = icaVerdict(end.ica);
  const need = Math.max(0, 1.2 - nadir.ica) * 0.2 * weight * 2;

  return (
    <Frame id="citrate-lab" title="Citrate in, calcium out" sub="How fast citrate arrives with the products, how fast the liver clears it, and what it takes to keep the ionised calcium in range" src={['bl-caratio', 'bl-citrate', 'bl-cacl', 'bl-cagluc', 'bl-eutrauma']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Slider label="Red cell units per minute" value={rbc} min={0} max={4} step={0.5} unit="" onChange={setRbc} hint="1.32 mmol of citrate each" accent="hsl(0 70% 50%)" />
          <Slider label="Plasma units per minute" value={plasma} min={0} max={4} step={0.5} unit="" onChange={setPlasma} hint="5.15 mmol each: this is the citrate problem" accent="hsl(48 80% 45%)" />
          <Slider label="Platelet doses per minute" value={plt} min={0} max={2} step={0.1} unit="" onChange={setPlt} hint="4.14 mmol each" accent="hsl(35 75% 50%)" />
          <Slider label="Weight" value={weight} min={3} max={120} unit=" kg" onChange={setWeight} hint="citrate spreads through about 0.2 L/kg" accent="hsl(275 60% 55%)" />
          <Segmented value={liver} options={[{ v: 'normal' as const, l: 'Normal liver (t1/2 36 min)' }, { v: 'cirrhosis' as const, l: 'Cirrhosis (t1/2 69 min)' }]} onChange={setLiver} label="Clearance" />
          <Slider label="Calcium: one 10 mL vial every" value={caEvery} min={0} max={20} unit={caEvery === 0 ? ' (none)' : ' min'} onChange={setCaEvery} hint={`${CA_SALT[salt].label}: ${calciumDose(salt, 10).mmol} mmol per vial`} accent="hsl(200 70% 45%)" />
          <Segmented value={salt} options={[{ v: 'chloride' as CaSalt, l: 'Chloride' }, { v: 'gluconate' as CaSalt, l: 'Gluconate' }]} onChange={setSalt} label="Salt" />
          <Presets items={[
            { l: '6 red cells + 6 plasma an hour', v: { rbc: 0.1, plasma: 0.1, plt: 0, ca: 0 } },
            { l: 'Full 1:1:1 at 2 packs/min', v: { rbc: 2, plasma: 2, plt: 0.7, ca: 0 } },
            { l: 'Same, with calcium every 10 min', v: { rbc: 2, plasma: 2, plt: 0.7, ca: 10 } },
            { l: 'Liver transplant, cirrhosis', v: { rbc: 1, plasma: 2, plt: 0.3, ca: 0 } },
          ]} onPick={(p) => { setRbc(p.rbc); setPlasma(p.plasma); setPlt(p.plt); setCaEvery(p.ca); if (p.plasma === 2 && p.rbc === 1) setLiver('cirrhosis'); }} />
        </div>
        <div className="min-w-0 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Citrate delivered" value={`${load} mmol/min`} />
            <Stat label="Ionised calcium at 60 min" value={`${end.ica.toFixed(2)}`} tone={end.ica < 1.1 ? 'hsl(0 70% 45%)' : undefined} />
          </div>
          <Plot w={360} h={190} x={[0, minutes]} y={[0.6, 1.4]} xLabel="minutes" yLabel="ionised Ca mmol/L" xTicks={[0, 15, 30, 45, 60]} yTicks={[0.6, 0.8, 0.9, 1.1, 1.3, 1.4]} title="Ionised calcium against time">
            {(sx, sy) => (
              <g>
                <rect x={sx(0)} y={sy(1.3)} width={sx(minutes) - sx(0)} height={sy(1.1) - sy(1.3)} fill="hsl(145 60% 45% / .12)" />
                <line x1={sx(0)} x2={sx(minutes)} y1={sy(0.9)} y2={sy(0.9)} stroke="hsl(0 72% 50%)" strokeWidth={1.2} strokeDasharray="4 3" />
                <text x={sx(1)} y={sy(0.9) - 3} fontSize={9} fill="hsl(0 72% 50%)">severe hypocalcaemia 0.90</text>
                <text x={sx(1)} y={sy(1.3) - 3} fontSize={9} className="text-muted-foreground" fill="currentColor">target band 1.10 to 1.30</text>
                <path d={pathOf(curve.map((p) => [p.min, p.ica] as [number, number]), sx, sy)} fill="none" stroke="hsl(275 65% 52%)" strokeWidth={2.4} />
                <circle cx={sx(nadir.min)} cy={sy(nadir.ica)} r={3.5} fill="hsl(275 65% 52%)" />
              </g>
            )}
          </Plot>
          <Plot w={360} h={120} x={[0, minutes]} y={[0, Math.max(10, Math.ceil(end.citrate * 1.2))]} xLabel="minutes" yLabel="citrate mmol" xTicks={[0, 30, 60]} yTicks={[...new Set([0, Math.ceil(end.citrate * 0.6), Math.max(10, Math.ceil(end.citrate * 1.2))])]} title="Circulating citrate against time">
            {(sx, sy) => <path d={pathOf(curve.map((p) => [p.min, p.citrate] as [number, number]), sx, sy)} fill="none" stroke="hsl(190 70% 42%)" strokeWidth={2.2} />}
          </Plot>
          <Verdict tone={vd.tone} title={vd.title}>{vd.body}</Verdict>
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div className="rounded-xl border p-3">
          <div className="mb-1 text-sm font-semibold">Same dose, two salts</div>
          <Row k="Chloride 10%">{`10 mL = 270 mg = 14 mEq = ${calciumDose('chloride', 10).mmol} mmol. Maximum 1 mL/min, central or deep vein.`}</Row>
          <Row k="Gluconate 10%">{`10 mL = 93 mg = 4.65 mEq = ${calciumDose('gluconate', 10).mmol} mmol. Maximum 200 mg/min of salt in adults.`}</Row>
          <Row k="To match">{`${volumeForMmol('gluconate', calciumDose('chloride', 10).mmol)} mL of gluconate equals one 10 mL vial of chloride.`}</Row>
          <Row k="This patient">{`The nadir was ${nadir.ica.toFixed(2)} mmol/L at minute ${nadir.min}. Returning to 1.20 would take roughly ${need.toFixed(1)} mmol: ${volumeForMmol('chloride', need).toFixed(0)} mL of chloride or ${volumeForMmol('gluconate', need).toFixed(0)} mL of gluconate, then measure again.`}</Row>
        </div>
        <div className="rounded-xl border p-3 text-sm">
          <div className="mb-1 font-semibold">Reading the curve</div>
          <p className="text-muted-foreground">
            Citrate accumulates whenever delivery outruns clearance, so the curve falls while the protocol runs and recovers between packs. Plasma carries four times the citrate of a red cell unit, which is why a 1:1:1 resuscitation drops the calcium faster than red cells alone. Halving clearance in cirrhosis roughly doubles the steady-state citrate for the same delivery.
          </p>
          <p className="mt-2 text-muted-foreground">
            In the 506-patient cohort behind these citrate figures, no calcium-to-citrate or calcium-to-product ratio predicted severe hypocalcaemia (p=0.178 and p=0.225). The curve shows you why a scheduled dose helps, not what the next gas will read: measure it.
          </p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 4. ratio-trials ───────────────────────── */

const TRIAL_GROUPS = [
  { id: 'all', label: 'All' },
  { id: 'ratio', label: 'Ratio and plasma', ids: ['proppr', 'pamper', 'combat'] },
  { id: 'txa', label: 'Tranexamic acid', ids: ['crash2', 'crash2t', 'crash3', 'woman', 'patch', 'haltit'] },
  { id: 'factor', label: 'Factor products', ids: ['cryostat2', 'procoag'] },
  { id: 'strategy', label: 'Strategy', ids: ['itactic', 'emotive'] },
] as const;

function RatioTrials() {
  const [group, setGroup] = useState<string>('all');
  const [sel, setSel] = useState<string>('proppr');
  const rows = TRIALS.filter((t) => {
    const g = TRIAL_GROUPS.find((x) => x.id === group);
    return !g || g.id === 'all' || (('ids' in g) && (g.ids as readonly string[]).includes(t.id));
  });
  const ratioRows = rows.filter((t) => t.measure !== 'RD');
  const rdRows = rows.filter((t) => t.measure === 'RD');
  const chosen = TRIALS.find((t) => t.id === sel) ?? TRIALS[0];

  const lx = (v: number) => {
    const lo = Math.log(0.3);
    const hi = Math.log(3);
    return 120 + ((Math.log(clamp(v, 0.3, 3)) - lo) / (hi - lo)) * 220;
  };
  const dx = (v: number) => 120 + ((clamp(v, -20, 20) + 20) / 40) * 220;

  return (
    <Frame id="ratio-trials" title="The trials, as effect sizes" sub="Every point is the published estimate with its confidence interval. Tap a trial for the population, the comparison and the lesson." src={['bl-proppr', 'bl-crash2', 'bl-crash2t', 'bl-crash3', 'bl-woman', 'bl-patch', 'bl-cryostat2', 'bl-procoag', 'bl-pamper', 'bl-combat', 'bl-itactic', 'bl-haltit', 'bl-emotive']}>
      <Segmented value={group} options={TRIAL_GROUPS.map((g) => ({ v: g.id as string, l: g.label }))} onChange={setGroup} label="Group" />

      {ratioRows.length > 0 && (
        <div className="mt-3 min-w-0 overflow-x-auto">
          <div className="mb-1 text-xs font-semibold text-muted-foreground">Ratio measures (risk ratio, odds ratio), log scale</div>
          <svg viewBox={`0 0 360 ${ratioRows.length * 26 + 30}`} className="h-auto w-full" role="img" aria-label="Forest plot of ratio measures">
            <title>{`Forest plot of ${ratioRows.length} trials reporting a ratio measure`}</title>
            <line x1={lx(1)} x2={lx(1)} y1={14} y2={ratioRows.length * 26 + 10} stroke="currentColor" strokeOpacity={0.5} />
            <g className="text-muted-foreground" fontSize={8.5} fill="currentColor">
              <text x={lx(0.3)} y={ratioRows.length * 26 + 24}>0.3</text>
              <text x={lx(1)} y={ratioRows.length * 26 + 24} textAnchor="middle">1.0</text>
              <text x={lx(3)} y={ratioRows.length * 26 + 24} textAnchor="end">3.0</text>
              <text x={lx(0.5)} y={10} textAnchor="middle">favours treatment</text>
              <text x={lx(2)} y={10} textAnchor="middle">favours control</text>
            </g>
            {ratioRows.map((t, i) => {
              const y = 24 + i * 26;
              const hue = t.favours === 'treatment' ? 145 : t.favours === 'control' ? 0 : 215;
              return (
                <g key={t.id} onClick={() => setSel(t.id)} style={{ cursor: 'pointer' }}>
                  <rect x={0} y={y - 11} width={360} height={23} fill={sel === t.id ? 'hsl(var(--muted))' : 'transparent'} rx={4} />
                  <text x={2} y={y + 2} fontSize={9.5} fontWeight={600} fill="currentColor">{t.name}</text>
                  <text x={2} y={y + 11} fontSize={7.5} className="text-muted-foreground" fill="currentColor">{`n=${t.n.toLocaleString('en-US')}`}</text>
                  <line x1={lx(t.lo)} x2={lx(t.hi)} y1={y} y2={y} stroke={`hsl(${hue} 65% 45%)`} strokeWidth={1.6} />
                  <line x1={lx(t.lo)} x2={lx(t.lo)} y1={y - 4} y2={y + 4} stroke={`hsl(${hue} 65% 45%)`} strokeWidth={1.6} />
                  <line x1={lx(t.hi)} x2={lx(t.hi)} y1={y - 4} y2={y + 4} stroke={`hsl(${hue} 65% 45%)`} strokeWidth={1.6} />
                  <rect x={lx(t.effect) - 4} y={y - 4} width={8} height={8} fill={`hsl(${hue} 65% 45%)`} transform={`rotate(45 ${lx(t.effect)} ${y})`} />
                  <text x={347} y={y + 3} fontSize={8} textAnchor="end" fill="currentColor" className="tabular-nums">{`${t.measure} ${t.effect.toFixed(2)}`}</text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {rdRows.length > 0 && (
        <div className="mt-2 min-w-0 overflow-x-auto">
          <div className="mb-1 text-xs font-semibold text-muted-foreground">Risk differences, percentage points</div>
          <svg viewBox={`0 0 360 ${rdRows.length * 26 + 30}`} className="h-auto w-full" role="img" aria-label="Forest plot of risk differences">
            <title>{`Forest plot of ${rdRows.length} trials reporting a risk difference`}</title>
            <line x1={dx(0)} x2={dx(0)} y1={14} y2={rdRows.length * 26 + 10} stroke="currentColor" strokeOpacity={0.5} />
            <g className="text-muted-foreground" fontSize={8.5} fill="currentColor">
              <text x={dx(-20)} y={rdRows.length * 26 + 24}>-20</text>
              <text x={dx(0)} y={rdRows.length * 26 + 24} textAnchor="middle">0</text>
              <text x={dx(20)} y={rdRows.length * 26 + 24} textAnchor="end">+20</text>
              <text x={dx(-10)} y={10} textAnchor="middle">fewer events</text>
              <text x={dx(10)} y={10} textAnchor="middle">more events</text>
            </g>
            {rdRows.map((t, i) => {
              const y = 24 + i * 26;
              const hue = t.favours === 'treatment' ? 145 : t.favours === 'control' ? 0 : 215;
              return (
                <g key={t.id} onClick={() => setSel(t.id)} style={{ cursor: 'pointer' }}>
                  <rect x={0} y={y - 11} width={360} height={23} fill={sel === t.id ? 'hsl(var(--muted))' : 'transparent'} rx={4} />
                  <text x={2} y={y + 2} fontSize={9.5} fontWeight={600} fill="currentColor">{t.name}</text>
                  <text x={2} y={y + 11} fontSize={7.5} className="text-muted-foreground" fill="currentColor">{`n=${t.n.toLocaleString('en-US')}`}</text>
                  <line x1={dx(t.lo)} x2={dx(t.hi)} y1={y} y2={y} stroke={`hsl(${hue} 65% 45%)`} strokeWidth={1.6} />
                  <line x1={dx(t.lo)} x2={dx(t.lo)} y1={y - 4} y2={y + 4} stroke={`hsl(${hue} 65% 45%)`} strokeWidth={1.6} />
                  <line x1={dx(t.hi)} x2={dx(t.hi)} y1={y - 4} y2={y + 4} stroke={`hsl(${hue} 65% 45%)`} strokeWidth={1.6} />
                  <rect x={dx(t.effect) - 4} y={y - 4} width={8} height={8} fill={`hsl(${hue} 65% 45%)`} transform={`rotate(45 ${dx(t.effect)} ${y})`} />
                  <text x={347} y={y + 3} fontSize={8} textAnchor="end" fill="currentColor" className="tabular-nums">{`${t.effect > 0 ? '+' : ''}${t.effect.toFixed(1)} pp`}</text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      <div className="mt-2 flex flex-wrap gap-1.5">
        {rows.map((t) => (
          <button key={`b-${t.id}`} type="button" onClick={() => setSel(t.id)} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition', sel === t.id ? 'border-primary bg-primary/10' : 'hover:border-primary')}>{t.name}</button>
        ))}
      </div>

      <div className="mt-3 rounded-xl border p-3" aria-live="polite">
        <div className="text-sm font-semibold">{chosen.name} ({chosen.year}), n = {chosen.n.toLocaleString('en-US')}</div>
        <Row k="Population">{chosen.population}</Row>
        <Row k="Comparison">{chosen.comparison}</Row>
        <Row k="Outcome">{chosen.outcome}</Row>
        <Row k="Effect">{chosen.measure === 'RD' ? `${chosen.effect > 0 ? '+' : ''}${chosen.effect} percentage points (95% CI ${chosen.lo} to ${chosen.hi})` : `${chosen.measure} ${chosen.effect.toFixed(2)} (95% CI ${chosen.lo.toFixed(2)} to ${chosen.hi.toFixed(2)})`}</Row>
        <Row k="Lesson">{chosen.lesson}</Row>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 5. teg-generator ───────────────────────── */

/** The mirrored trace, drawn from the model, with its parameters labelled on the curve. */
function TraceSvg({ t, showLabels = true, overlay }: { t: TegResult; showLabels?: boolean; overlay?: TegResult }) {
  const W = 360;
  const H = 200;
  const padL = 26;
  const mid = H / 2;
  const span = Math.max(t.points[t.points.length - 1]?.[0] ?? 60, overlay?.points[overlay.points.length - 1]?.[0] ?? 0, 40);
  const sx = (m: number) => padL + (clamp(m, 0, span) / span) * (W - padL - 8);
  const sy = (a: number) => mid - (clamp(a, -80, 80) / 80) * (mid - 10);
  const body = (r: TegResult) => {
    const up = r.points.map(([m, a]) => `${sx(m).toFixed(1)},${sy(a).toFixed(1)}`).join(' L');
    const down = [...r.points].reverse().map(([m, a]) => `${sx(m).toFixed(1)},${sy(-a).toFixed(1)}`).join(' L');
    return `M${up} L${down} Z`;
  };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Generated viscoelastic trace: ${t.pattern}`}>
      <title>{`${t.pattern}: R ${t.r} min, MA ${t.ma} mm, LY30 ${t.ly30}%`}</title>
      <g className="text-muted-foreground" fontSize={8.5} fill="currentColor">
        {[0, 20, 40, 60].filter((x) => x <= span).map((x) => (
          <g key={`gx${x}`}>
            <line x1={sx(x)} x2={sx(x)} y1={10} y2={H - 14} stroke="currentColor" strokeOpacity={0.12} />
            <text x={sx(x)} y={H - 3} textAnchor="middle">{x}</text>
          </g>
        ))}
        {[20, 40, 60].map((a) => (
          <g key={`gy${a}`}>
            <line x1={padL} x2={W - 8} y1={sy(a)} y2={sy(a)} stroke="currentColor" strokeOpacity={0.1} />
            <line x1={padL} x2={W - 8} y1={sy(-a)} y2={sy(-a)} stroke="currentColor" strokeOpacity={0.1} />
            <text x={padL - 3} y={sy(a) + 3} textAnchor="end">{a}</text>
          </g>
        ))}
        <text x={W / 2} y={H - 3} textAnchor="middle" opacity={0}>minutes</text>
        <line x1={padL} x2={W - 8} y1={mid} y2={mid} stroke="currentColor" strokeOpacity={0.45} />
      </g>
      {overlay && <path d={body(overlay)} fill="hsl(145 60% 45% / .18)" stroke="hsl(145 55% 40%)" strokeWidth={1.4} strokeDasharray="4 3" />}
      <path d={body(t)} fill={`hsl(${HUE.visco} 70% 50% / .3)`} stroke={`hsl(${HUE.visco} 65% 45%)`} strokeWidth={1.8} />
      {showLabels && (
        <g fontSize={8.5}>
          <line x1={sx(0)} x2={sx(t.r)} y1={mid} y2={mid} stroke="hsl(215 70% 50%)" strokeWidth={3} />
          <text x={sx(t.r / 2)} y={mid - 4} textAnchor="middle" fill="hsl(215 70% 50%)" fontWeight={700}>{`R ${t.r}`}</text>
          <line x1={sx(t.tMa)} x2={sx(t.tMa)} y1={sy(t.ma)} y2={sy(-t.ma)} stroke="hsl(275 65% 52%)" strokeWidth={1.4} strokeDasharray="3 2" />
          <text x={sx(t.tMa) - 3} y={sy(t.ma) - 4} textAnchor="end" fill="hsl(275 65% 52%)" fontWeight={700}>{`MA ${t.ma}`}</text>
          <line x1={sx(0)} x2={sx(span)} y1={sy(t.ffMa)} y2={sy(t.ffMa)} stroke="hsl(200 70% 42%)" strokeWidth={1.1} strokeDasharray="2 3" />
          <text x={W - 10} y={sy(t.ffMa) - 3} textAnchor="end" fill="hsl(200 70% 42%)" fontWeight={700}>{`fibrin only ${t.ffMa}`}</text>
          {t.ly30 >= 1 && (
            <>
              <line x1={sx(Math.min(t.tMa + 30, span))} x2={sx(Math.min(t.tMa + 30, span))} y1={mid - 14} y2={mid + 14} stroke="hsl(0 72% 50%)" strokeWidth={1.2} />
              <text x={sx(Math.min(t.tMa + 30, span)) - 2} y={mid + 24} textAnchor="end" fill="hsl(0 72% 50%)" fontWeight={700}>{`LY30 ${t.ly30}%`}</text>
            </>
          )}
          {t.k > 0 && <text x={sx(t.r) + 3} y={sy(-20) + 10} fill="hsl(35 80% 42%)" fontWeight={700}>{`K ${t.k} \u00b7 angle ${t.angle}\u00b0`}</text>}
        </g>
      )}
    </svg>
  );
}

const TEG_PRESETS = [
  { l: 'Normal', v: { factor: 1, fib: 350, plt: 220, lysis: 0, hep: 0 } },
  { l: 'Factor deficiency', v: { factor: 0.35, fib: 320, plt: 220, lysis: 0, hep: 0 } },
  { l: 'Fibrinogen deficit', v: { factor: 0.95, fib: 90, plt: 230, lysis: 0, hep: 0 } },
  { l: 'Platelet deficit', v: { factor: 0.95, fib: 330, plt: 40, lysis: 0, hep: 0 } },
  { l: 'Hyperfibrinolysis', v: { factor: 0.9, fib: 240, plt: 180, lysis: 35, hep: 0 } },
  { l: 'Heparin effect', v: { factor: 1, fib: 330, plt: 220, lysis: 0, hep: 0.8 } },
];

function TegGenerator() {
  const [factor, setFactor] = useState(1);
  const [fib, setFib] = useState(350);
  const [plt, setPlt] = useState(220);
  const [lysis, setLysis] = useState(0);
  const [hep, setHep] = useState(0);
  const [txa, setTxa] = useState(false);
  const t = tegTrace({ factor, fibMgDl: fib, plt, lysis, heparin: hep, txa });

  const paramRows: { name: string; teg: string; ref: string; state: 'low' | 'ok' | 'high'; rotem: string; rotemRef: string }[] = [
    { name: 'Initiation', teg: `R ${t.r} min`, ref: `${TEG_REF.r[0]} to ${TEG_REF.r[1]} min`, state: t.flags.r, rotem: `CT ${t.rotem.ct} s`, rotemRef: 'EXTEM 42 to 74 s' },
    { name: 'Build rate', teg: t.k > 0 ? `K ${t.k} min, angle ${t.angle} deg` : `angle ${t.angle} deg (20 mm never reached)`, ref: `K ${TEG_REF.k[0]} to ${TEG_REF.k[1]} min, angle ${TEG_REF.angle[0]} to ${TEG_REF.angle[1]} deg`, state: t.flags.angle, rotem: t.rotem.cft > 0 ? `CFT ${t.rotem.cft} s` : 'CFT not reached', rotemRef: 'EXTEM 46 to 148 s' },
    { name: 'Clot strength', teg: `MA ${t.ma} mm`, ref: `${TEG_REF.ma[0]} to ${TEG_REF.ma[1]} mm`, state: t.flags.ma, rotem: `MCF ${t.rotem.mcf} mm`, rotemRef: 'EXTEM 49 to 71 mm' },
    { name: 'Fibrin alone', teg: `functional fibrinogen MA ${t.ffMa} mm`, ref: `${TEG_REF.ffMa[0]} to ${TEG_REF.ffMa[1]} mm`, state: t.ffMa < TEG_REF.ffMa[0] ? 'low' : t.ffMa > TEG_REF.ffMa[1] ? 'high' : 'ok', rotem: `FIBTEM ${t.rotem.fibtem} mm`, rotemRef: '9 to 25 mm' },
    { name: 'Lysis', teg: `LY30 ${t.ly30}%`, ref: '0 to 7.5%, acting at 3%', state: t.flags.ly === 'high' ? 'high' : 'ok', rotem: `ML ${t.rotem.ml}%`, rotemRef: 'under 15%' },
  ];

  return (
    <Frame id="teg-generator" title="Draw a trace, read a trace" sub="Move the physiology and watch the curve and its labels follow. A teaching model, not a recording: the reference ranges and the treatment rules are sourced, the curve is generated." src={['bl-visco', 'bl-bsh']}>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <div className="space-y-2">
          <Slider label="Clotting factor activity" value={factor} min={0.1} max={1.3} step={0.05} unit=" x normal" onChange={setFactor} hint="drives R and CT" accent="hsl(215 70% 50%)" />
          <Slider label="Fibrinogen" value={fib} min={40} max={600} step={10} unit=" mg/dL" onChange={setFib} hint={`${(fib / 100).toFixed(1)} g/L; drives the fibrin channel and the angle`} accent="hsl(200 70% 42%)" />
          <Slider label="Platelet count" value={plt} min={5} max={450} step={5} unit=" x10^9/L" onChange={setPlt} hint="80% of maximum amplitude" accent="hsl(35 75% 50%)" />
          <Slider label="Fibrinolysis" value={lysis} min={0} max={80} step={1} unit=" % LY30" onChange={setLysis} hint="3% or more is clinically important" accent="hsl(0 72% 50%)" />
          <Slider label="Heparin effect" value={hep} min={0} max={1} step={0.05} unit="" onChange={setHep} hint="prolongs initiation only; the heparinase cup corrects it" accent="hsl(275 60% 55%)" />
          <Toggle label="Tranexamic acid given" on={txa} onChange={setTxa} hint="suppresses most of the measured lysis" />
          <Presets items={TEG_PRESETS} onPick={(p) => { setFactor(p.factor); setFib(p.fib); setPlt(p.plt); setLysis(p.lysis); setHep(p.hep); setTxa(false); }} />
        </div>
        <div className="min-w-0">
          <div className="rounded-xl border p-2"><TraceSvg t={t} /></div>
          <div className="mt-2 min-w-0 overflow-x-auto">
            <table className="w-full min-w-[30rem] text-left text-xs">
              <thead className="text-muted-foreground">
                <tr><th className="py-1 pr-2 font-medium">Question</th><th className="py-1 pr-2 font-medium">TEG 5000</th><th className="py-1 pr-2 font-medium">Reference</th><th className="py-1 pr-2 font-medium">ROTEM delta</th></tr>
              </thead>
              <tbody>
                {paramRows.map((r) => (
                  <tr key={r.name} className="border-t">
                    <td className="py-1 pr-2 font-semibold">{r.name}</td>
                    <td className={cn('py-1 pr-2 tabular-nums', r.state !== 'ok' && 'font-bold')}>{r.teg}{r.state !== 'ok' && <span className="ml-1 rounded bg-rose-500/15 px-1 text-[9px] font-bold uppercase">{r.state}</span>}</td>
                    <td className="py-1 pr-2 text-muted-foreground">{r.ref}</td>
                    <td className="py-1 pr-2 tabular-nums text-muted-foreground">{r.rotem} <span className="opacity-70">({r.rotemRef})</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-2">
            <Verdict tone={t.pattern === 'Normal trace' ? 'ok' : t.ly30 >= 3 ? 'stop' : 'warn'} title={`${t.pattern}: ${t.product}`}>{t.why}</Verdict>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 6. teg-rotem-map ───────────────────────── */

function TegRotemMap() {
  const [i, setI] = useState(3);
  const row = TEG_ROTEM_MAP[clamp(i, 0, TEG_ROTEM_MAP.length - 1)];
  const demo = tegTrace({ factor: 1, fibMgDl: 350, plt: 220, lysis: 2, heparin: 0, txa: false });
  return (
    <Frame id="teg-rotem-map" title="One physics, two vocabularies" sub="Tap a TEG parameter to see its ROTEM partner, both reference ranges, and the treatment threshold each setting uses" src={['bl-visco', 'bl-bsh']}>
      <div className="flex flex-wrap gap-1.5">
        {TEG_ROTEM_MAP.map((r, k) => (
          <button key={r.teg} type="button" onClick={() => setI(k)} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition', i === k ? 'border-primary bg-primary/10' : 'hover:border-primary')}>{r.teg}</button>
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border p-2">
          <div className="mb-1 text-center text-xs font-semibold">Where it is measured</div>
          <TraceSvg t={demo} showLabels={i === 3 || i === 0} />
          <p className="mt-1 text-center text-[11px] text-muted-foreground">{row.meaning}</p>
        </div>
        <div className="min-w-0 space-y-2" aria-live="polite">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border p-2">
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground">TEG</div>
              <div className="text-sm font-bold">{row.teg}</div>
              <div className="text-xs text-muted-foreground">{`measured in ${row.tegUnit}`}</div>
              <div className="mt-1 text-xs">{row.tegRef}</div>
            </div>
            <div className="rounded-xl border p-2">
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground">ROTEM</div>
              <div className="text-sm font-bold">{row.rotem}</div>
              <div className="text-xs text-muted-foreground">{`measured in ${row.rotemUnit}`}</div>
              <div className="mt-1 text-xs">{row.rotemRef}</div>
            </div>
          </div>
          <Verdict tone="info" title="Treatment threshold, by setting">{row.threshold}</Verdict>
          <p className="text-xs text-muted-foreground">
            The two devices use different activators, units and reference populations, so a TEG number never converts into a ROTEM number. Match the parameter, then read the threshold for the setting you are in.
          </p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 7. visco-quiz ───────────────────────── */

const QUIZ_CASES = [
  { setting: 'Blunt trauma, 25 minutes from injury, systolic 88 mmHg', p: { factor: 0.95, fibMgDl: 95, plt: 240, lysis: 1, heparin: 0, txa: false }, fix: { factor: 0.95, fibMgDl: 300, plt: 240, lysis: 1, heparin: 0, txa: false }, answer: 'cryo' },
  { setting: 'Day 3 of intensive care, platelet count falling, oozing from line sites', p: { factor: 0.95, fibMgDl: 330, plt: 32, lysis: 0, heparin: 0, txa: false }, fix: { factor: 0.95, fibMgDl: 330, plt: 150, lysis: 0, heparin: 0, txa: false }, answer: 'plt' },
  { setting: 'Pelvic fracture, 40 minutes from injury, lactate 7 mmol/L', p: { factor: 0.85, fibMgDl: 210, plt: 190, lysis: 42, heparin: 0, txa: false }, fix: { factor: 0.85, fibMgDl: 210, plt: 190, lysis: 42, heparin: 0, txa: true }, answer: 'txa' },
  { setting: 'Twenty minutes after cardiopulmonary bypass, protamine given, diffuse oozing', p: { factor: 1, fibMgDl: 330, plt: 210, lysis: 0, heparin: 0.75, txa: false }, fix: { factor: 1, fibMgDl: 330, plt: 210, lysis: 0, heparin: 0, txa: false }, answer: 'prot' },
  { setting: 'Warfarin, head injury, international normalised ratio 4.1', p: { factor: 0.3, fibMgDl: 320, plt: 210, lysis: 0, heparin: 0, txa: false }, fix: { factor: 0.95, fibMgDl: 320, plt: 210, lysis: 0, heparin: 0, txa: false }, answer: 'plasma' },
  { setting: 'Bleeding from a surgical field, all laboratory values reported normal', p: { factor: 1, fibMgDl: 340, plt: 230, lysis: 1, heparin: 0, txa: false }, fix: { factor: 1, fibMgDl: 340, plt: 230, lysis: 1, heparin: 0, txa: false }, answer: 'none' },
] as const;

const QUIZ_OPTIONS = [
  { id: 'cryo', label: 'Cryoprecipitate or fibrinogen concentrate' },
  { id: 'plt', label: 'One apheresis platelet dose' },
  { id: 'txa', label: 'Tranexamic acid' },
  { id: 'prot', label: 'Protamine' },
  { id: 'plasma', label: 'Plasma or prothrombin complex concentrate' },
  { id: 'none', label: 'No product: look for a surgical cause' },
] as const;

function ViscoQuiz() {
  const [n, setN] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const done = n >= QUIZ_CASES.length;
  const c = QUIZ_CASES[Math.min(n, QUIZ_CASES.length - 1)];
  const t = tegTrace(c.p);
  const fixed = tegTrace(c.fix);
  const right = pick === c.answer;

  return (
    <Frame id="visco-quiz" title="Name the product" sub="Six generated traces. Pick the product, then watch the correction drawn over the original." src={['bl-bsh', 'bl-visco']}>
      {done ? (
        <div className="flex flex-col items-center gap-2 py-4 text-center">
          <div className="text-lg font-semibold">{score} / {QUIZ_CASES.length} right</div>
          <p className="max-w-md text-sm text-muted-foreground">The move that answers most of them is comparing total clot strength with the fibrin-only channel, then checking initiation and the tail.</p>
          <Button variant="outline" onClick={() => { setN(0); setPick(null); setScore(0); }}><RotateCcw className="h-4 w-4" /> Again</Button>
        </div>
      ) : (
        <>
          <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground"><span>{`Trace ${n + 1} of ${QUIZ_CASES.length}`}</span><span>{`${score} right`}</span></div>
          <div className="rounded-xl border-2 border-dashed p-2 text-sm font-medium">{c.setting}</div>
          <div className="mt-2 rounded-xl border p-2"><TraceSvg t={t} showLabels={!!pick} overlay={pick ? fixed : undefined} /></div>
          {!pick && <p className="mt-1 text-xs text-muted-foreground">{`R ${t.r} min \u00b7 K ${t.k > 0 ? t.k : '-'} min \u00b7 angle ${t.angle} deg \u00b7 MA ${t.ma} mm \u00b7 fibrin-only MA ${t.ffMa} mm \u00b7 LY30 ${t.ly30}%`}</p>}
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {QUIZ_OPTIONS.map((o) => (
              <button key={o.id} type="button" disabled={!!pick}
                onClick={() => { setPick(o.id); if (o.id === c.answer) setScore((s) => s + 1); }}
                className={cn('rounded-xl border p-2 text-left text-sm transition', !pick && 'hover:border-primary hover:bg-primary/5',
                  pick && o.id === c.answer && 'ring-2 ring-emerald-500', pick === o.id && o.id !== c.answer && 'ring-2 ring-rose-500 opacity-80')}>
                {o.label}
              </button>
            ))}
          </div>
          {pick && (
            <div className="fade-in mt-3 rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite">
              <div className="font-semibold">{right ? 'Right: ' : `The answer is ${QUIZ_OPTIONS.find((o) => o.id === c.answer)?.label}. `}{t.pattern}</div>
              <p className="mt-1">{t.why}</p>
              {c.answer !== 'none' && <p className="mt-1 text-xs text-muted-foreground">The dashed green outline is the trace after the right product: {t.product}.</p>}
              <div className="mt-2 flex justify-end"><Button onClick={() => { setN(n + 1); setPick(null); }}>{n + 1 === QUIZ_CASES.length ? 'Score' : 'Next trace'}</Button></div>
            </div>
          )}
        </>
      )}
    </Frame>
  );
}

/* ───────────────────────── 8. anemia-clinic ───────────────────────── */

interface AnemiaPreset { hb: number; sex: 'male' | 'female'; ferritin: number; tsat: number; crp: number; creat: number; b12: number; weeks: number; weight: number }
const ANEMIA_PRESETS: { l: string; v: AnemiaPreset }[] = [
  { l: 'Absolute, 7 weeks', v: { hb: 10.4, sex: 'female', ferritin: 18, tsat: 12, crp: 3, creat: 0.9, b12: 410, weeks: 7, weight: 72 } },
  { l: 'Functional, inflamed', v: { hb: 10.1, sex: 'female', ferritin: 112, tsat: 14, crp: 11, creat: 0.9, b12: 410, weeks: 6, weight: 72 } },
  { l: 'Two weeks to theatre', v: { hb: 9.6, sex: 'male', ferritin: 14, tsat: 9, crp: 4, creat: 1.0, b12: 380, weeks: 2, weight: 80 } },
  { l: 'Anaemia, no iron deficit', v: { hb: 9.4, sex: 'male', ferritin: 240, tsat: 32, crp: 2, creat: 1.1, b12: 450, weeks: 6, weight: 78 } },
  { l: 'B12 deficiency', v: { hb: 10.8, sex: 'female', ferritin: 180, tsat: 28, crp: 2, creat: 0.8, b12: 120, weeks: 8, weight: 65 } },
];

function AnemiaClinic() {
  const [hb, setHb] = useState(10.4);
  const [sex, setSex] = useState<'male' | 'female'>('female');
  const [ferritin, setFerritin] = useState(18);
  const [tsat, setTsat] = useState(12);
  const [crp, setCrp] = useState(3);
  const [creat, setCreat] = useState(0.9);
  const [b12, setB12] = useState(410);
  const [weeks, setWeeks] = useState(7);
  const [weight, setWeight] = useState(72);

  const r = anemiaClinic({ hb, sex, ferritin, tsat, crp, creat, b12, weeks }, weight);
  const dose = ivIronDose(weight);
  const curve: [number, number][] = Array.from({ length: 13 }, (_, i) => {
    const d = i * 2;
    const frac = d >= 21 ? 1 : d >= 10 ? 0.75 : d >= 5 ? 0.5 : d >= 2 ? 0.2 : 0;
    return [d, Number((hb + (r.cause.startsWith('Absolute') || r.cause.startsWith('Functional') ? (r.reachable * frac) / 10 : 0)).toFixed(2))];
  });
  const limit = sex === 'male' ? 13 : 12;

  return (
    <Frame id="anemia-clinic" title="The preoperative anaemia clinic" sub="One blood draw decides the cause, the route and whether the date holds" src={['bl-nata', 'bl-iron', 'bl-preventt', 'bl-fcm', 'bl-fdi', 'bl-esa']}>
      <Presets items={ANEMIA_PRESETS} onPick={(p) => { setHb(p.hb); setSex(p.sex); setFerritin(p.ferritin); setTsat(p.tsat); setCrp(p.crp); setCreat(p.creat); setB12(p.b12); setWeeks(p.weeks); setWeight(p.weight); }} />
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="space-y-2">
          <Segmented value={sex} options={[{ v: 'female' as const, l: 'Woman (under 120 g/L)' }, { v: 'male' as const, l: 'Man (under 130 g/L)' }]} onChange={setSex} label="Anaemia threshold" />
          <Slider label="Haemoglobin" value={hb} min={5} max={16} step={0.1} unit=" g/dL" onChange={setHb} hint={`${Math.round(hb * 10)} g/L; threshold ${limit * 10} g/L`} accent={`hsl(${HUE.pbm} 70% 50%)`} />
          <Slider label="Ferritin" value={ferritin} min={2} max={600} step={2} unit=" ug/L" onChange={setFerritin} hint="under 30, or under 100 with inflammation" accent="hsl(28 75% 48%)" />
          <Slider label="Transferrin saturation" value={tsat} min={2} max={60} unit=" %" onChange={setTsat} hint="under 20% means iron is not reaching the marrow" accent="hsl(28 75% 48%)" />
          <Slider label="C-reactive protein" value={crp} min={0} max={120} unit=" mg/L" onChange={setCrp} hint="above 5 moves the ferritin cut-off to 100" accent="hsl(0 70% 50%)" />
          <Slider label="Creatinine" value={creat} min={0.4} max={4} step={0.1} unit=" mg/dL" onChange={setCreat} accent="hsl(215 60% 50%)" />
          <Slider label="B12" value={b12} min={60} max={800} step={10} unit=" pg/mL" onChange={setB12} accent="hsl(145 55% 42%)" />
          <Slider label="Weeks to surgery" value={weeks} min={0} max={14} unit=" weeks" onChange={setWeeks} hint="6 to 8 weeks is where oral iron works" accent="hsl(275 60% 55%)" />
          <Slider label="Weight" value={weight} min={30} max={140} unit=" kg" onChange={setWeight} accent="hsl(190 60% 45%)" />
        </div>
        <div className="min-w-0 space-y-2" aria-live="polite">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Anaemic?" value={r.anaemic ? 'Yes' : 'No'} tone={r.anaemic ? `hsl(${HUE.pbm} 70% 45%)` : undefined} />
            <Stat label="Total iron deficit" value={`${r.deficitMg} mg`} />
          </div>
          <Verdict tone={r.cause.startsWith('No iron') ? 'info' : 'warn'} title={r.cause}>{r.explain}</Verdict>
          <div className="rounded-xl border p-3 text-sm">
            <div className="font-semibold">Treatment</div>
            <p className="mt-0.5 text-muted-foreground">{r.treat}</p>
            <Row k="Ganzoni">{`(${limit * 10} - ${Math.round(hb * 10)}) x 0.24 x ${weight} + 500 = ${r.deficitMg} mg`}</Row>
            <Row k="One course">{`${dose.fdi.plan} (${dose.fdi.mg} mg), or ${dose.fcm.plan}`}</Row>
            <Row k="Hypophosphataemia">Only ferric carboxymaltose carries the 2026 boxed warning for severe, prolonged hypophosphataemia, resolving within three months in most cases. Derisomaltose reported phosphate under 2.0 mg/dL in 3.5% of trial patients.</Row>
          </div>
          <Plot w={360} h={160} x={[0, 24]} y={[Math.min(hb - 0.5, 8), Math.max(limit + 0.6, r.expectedHb + 0.6)]} xLabel="days from the first dose" yLabel="Hb g/dL" xTicks={[0, 5, 10, 14, 21]} yTicks={[...new Set([Math.round(hb * 10) / 10, limit])]} title="Expected haemoglobin response">
            {(sx, sy) => (
              <g>
                <line x1={sx(0)} x2={sx(24)} y1={sy(limit)} y2={sy(limit)} stroke={`hsl(${HUE.pbm} 70% 50%)`} strokeDasharray="4 3" />
                <path d={pathOf(curve, sx, sy)} fill="none" stroke="hsl(28 80% 45%)" strokeWidth={2.4} />
                {weeks * 7 <= 24 && <line x1={sx(weeks * 7)} x2={sx(weeks * 7)} y1={sy(hb - 0.5)} y2={sy(Math.max(limit, r.expectedHb))} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="2 2" />}
                {weeks * 7 <= 24 && <text x={sx(weeks * 7) - 3} y={sy(Math.max(limit, r.expectedHb)) - 4} fontSize={9} textAnchor="end" fill="currentColor">surgery</text>}
                <g fontSize={8.5} className="text-muted-foreground" fill="currentColor">
                  <text x={sx(5)} y={sy(hb - 0.4)} textAnchor="middle">50%</text>
                  <text x={sx(12)} y={sy(hb - 0.4)} textAnchor="middle">75%</text>
                  <text x={sx(21)} y={sy(hb - 0.4)} textAnchor="middle">max</text>
                </g>
              </g>
            )}
          </Plot>
          <Verdict tone={r.proceed} title={r.proceed === 'ok' ? 'Proceed as planned' : r.proceed === 'warn' ? 'Proceed, but the iron will only be part-way there' : 'Do not book this list yet'}>{r.proceedWhy}</Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 9. blood-budget ───────────────────────── */

function BloodBudget() {
  const [band, setBand] = useState<AgeBand>('adult');
  const [weight, setWeight] = useState(72);
  const [hct0, setHct0] = useState(34);
  const [hctMin, setHctMin] = useState(25);
  const [expected, setExpected] = useState(900);
  const [txa, setTxa] = useState(false);
  const [txaPct, setTxaPct] = useState(25);
  const [salvage, setSalvage] = useState(false);
  const [recovery, setRecovery] = useState(50);
  const [anh, setAnh] = useState(false);
  const [anhHct, setAnhHct] = useState(28);
  const [iron, setIron] = useState(false);
  const [ironGain, setIronGain] = useState(1.5);

  const hct0e = clamp(hct0 + (iron ? ironGain * 3 : 0), 10, 60);
  const base = allowableBloodLoss(weight, EBV[band].use, hct0e, hctMin);
  const loss = clamp(expected * (txa ? 1 - txaPct / 100 : 1), 0, 20000);
  const anhMl = anh ? anhVolume(base.ebv, hct0e, anhHct) : 0;
  const anhSaved = anh ? (loss * (hct0e - anhHct)) / Math.max(hct0e, 1) : 0;
  const salvaged = salvage ? (loss * (recovery / 100) * hct0e) / 60 : 0;
  const redCellMlLost = Math.max(0, (loss * hct0e) / 100 - (anhSaved * hct0e) / 100 - (salvaged * 60) / 100);
  const allowableRedCell = (base.mabl * hct0e) / 100;
  const deficit = Math.max(0, redCellMlLost - allowableRedCell);
  const unitsNeeded = deficit / ((300 * 0.6));
  const baseUnits = Math.max(0, ((expected * hct0 / 100) - (allowableBloodLoss(weight, EBV[band].use, hct0, hctMin).mabl * hct0 / 100)) / 180);

  const bars = [
    { l: 'Expected loss', v: expected, hue: 0 },
    { l: 'After tranexamic acid', v: loss, hue: 20 },
    { l: 'Allowable loss', v: base.mabl, hue: 145 },
  ];
  const maxBar = Math.max(...bars.map((b) => b.v), 1);

  return (
    <Frame id="blood-budget" title="The blood budget" sub="How much can be lost before the floor is reached, and what each measure adds to that budget" src={['bl-mabl', 'bl-poise3', 'bl-salvo', 'bl-nata']}>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="space-y-2">
          <Segmented value={band} options={(Object.keys(EBV) as AgeBand[]).map((b) => ({ v: b, l: EBV[b].label }))} onChange={(b) => { setBand(b); setWeight(b === 'preterm' ? 1 : b === 'term' ? 3.4 : b === 'infant' ? 9 : b === 'child' ? 20 : 72); }} label="Age band" />
          <Slider label="Weight" value={weight} min={0.5} max={140} step={0.5} unit=" kg" onChange={setWeight} hint={`${EBV[band].use} mL/kg (published range ${EBV[band].lo} to ${EBV[band].hi})`} accent={`hsl(${HUE.pbm} 70% 50%)`} />
          <Slider label="Starting haematocrit" value={hct0} min={15} max={55} unit=" %" onChange={setHct0} accent="hsl(0 70% 48%)" />
          <Slider label="Lowest acceptable haematocrit" value={hctMin} min={15} max={40} unit=" %" onChange={setHctMin} accent="hsl(215 60% 50%)" />
          <Slider label="Expected surgical blood loss" value={expected} min={0} max={4000} step={50} unit=" mL" onChange={setExpected} accent="hsl(0 70% 48%)" />
          <div className="space-y-1.5 rounded-xl border p-2">
            <Toggle label="Preoperative iron" on={iron} onChange={setIron} hint="raises the starting haematocrit, so raises the budget" />
            {iron && <Slider label="Haemoglobin gained" value={ironGain} min={0.5} max={3} step={0.1} unit=" g/dL" onChange={setIronGain} hint="about 3 haematocrit points per g/dL" accent="hsl(28 75% 48%)" />}
            <Toggle label="Tranexamic acid" on={txa} onChange={setTxa} hint="POISE-3: composite bleeding 9.1% against 11.7%, hazard ratio 0.76" />
            {txa && <Slider label="Assumed reduction in loss" value={txaPct} min={0} max={50} unit=" %" onChange={setTxaPct} hint="your assumption: no trial here measured millilitres" accent="hsl(20 75% 48%)" />}
            <Toggle label="Cell salvage" on={salvage} onChange={setSalvage} hint="returns red cells only, at about 60% haematocrit" />
            {salvage && <Slider label="Recovery of shed red cells" value={recovery} min={10} max={80} unit=" %" onChange={setRecovery} accent="hsl(145 55% 42%)" />}
            <Toggle label="Acute normovolaemic haemodilution" on={anh} onChange={setAnh} hint="the blood spilled is dilute, and the patient's own units go back" />
            {anh && <Slider label="Haematocrit after haemodilution" value={anhHct} min={18} max={38} unit=" %" onChange={setAnhHct} accent="hsl(190 60% 45%)" />}
          </div>
        </div>
        <div className="min-w-0 space-y-2" aria-live="polite">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Blood volume" value={`${base.ebv} mL`} />
            <Stat label="Allowable loss" value={`${base.mabl} mL`} tone={`hsl(145 55% 38%)`} />
          </div>
          <svg viewBox="0 0 360 96" className="h-auto w-full" role="img" aria-label="Expected loss against allowable loss">
            <title>{`Expected loss ${expected} mL against an allowable loss of ${base.mabl} mL`}</title>
            {bars.map((b, i) => (
              <g key={b.l}>
                <text x={0} y={14 + i * 31} fontSize={9} fill="currentColor" className="text-muted-foreground">{b.l}</text>
                <rect x={0} y={18 + i * 31} width={360} height={11} rx={3} fill="currentColor" opacity={0.07} />
                <rect x={0} y={18 + i * 31} width={Math.max(2, (b.v / maxBar) * 330)} height={11} rx={3} fill={`hsl(${b.hue} 68% 48%)`} />
                <text x={356} y={27 + i * 31} fontSize={9} textAnchor="end" fill="currentColor" className="tabular-nums">{`${Math.round(b.v)} mL`}</text>
              </g>
            ))}
          </svg>
          <div className="rounded-xl border p-3 text-sm">
            <Row k="Formula">{`${base.ebv} x (${hct0e.toFixed(0)} - ${hctMin}) / ${hct0e.toFixed(0)} = ${base.mabl} mL`}</Row>
            {anh && <Row k="Haemodilution">{`${anhMl} mL could be taken off to a haematocrit of ${anhHct}%, and the dilute blood spilled saves about ${Math.round((anhSaved * hct0e) / 100)} mL of red cells.`}</Row>}
            {salvage && <Row k="Salvage">{`About ${Math.round(salvaged)} mL of 60% haematocrit salvaged red cells returned, which is roughly ${(salvaged / 180).toFixed(1)} unit-equivalents. Red cells only: plasma, platelets and fibrinogen are not returned.`}</Row>}
            {iron && <Row k="Iron">{`+${ironGain.toFixed(1)} g/dL raises the starting haematocrit to ${hct0e.toFixed(0)}% and the budget by ${base.mabl - allowableBloodLoss(weight, EBV[band].use, hct0, hctMin).mabl} mL.`}</Row>}
            <Row k="Units">{deficit <= 0 ? 'The loss stays inside the budget, so no allogeneic red cells are predicted.' : `About ${unitsNeeded.toFixed(1)} allogeneic units would be needed, against ${baseUnits.toFixed(1)} with none of these measures.`}</Row>
          </div>
          <Verdict tone={deficit <= 0 ? 'ok' : 'warn'} title={deficit <= 0 ? 'Inside the budget' : 'Over the budget'}>
            {deficit <= 0
              ? `Expected red cell loss sits under the ${Math.round(allowableRedCell)} mL of red cells this patient can give up. A group and screen is usually enough for an operation like this.`
              : `Expected red cell loss exceeds the budget by about ${Math.round(deficit)} mL of red cells. Treat the anaemia first where there is time: a gram per decilitre is worth roughly ${Math.round((base.ebv * 3) / 100 * 0.6)} mL of red cells in hand.`}
          </Verdict>
          <p className="text-xs text-muted-foreground">The tranexamic acid slider is your own assumption. POISE-3 measured a composite bleeding outcome, hazard ratio 0.76 (0.67 to 0.87), not millilitres lost, and its cardiovascular noninferiority was not established.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 10. phleb-loss ───────────────────────── */

function PhlebLoss() {
  const [band, setBand] = useState<AgeBand>('term');
  const [weight, setWeight] = useState(3.2);
  const [draws, setDraws] = useState(6);
  const [days, setDays] = useState(12);
  const [small, setSmall] = useState(false);
  const [line, setLine] = useState<LineType>('arterial');
  const [counts, setCounts] = useState<Record<string, number>>({ gas: 1, chem: 0, citrate: 0, edta: 1 });
  const [hb, setHb] = useState(15.8);

  const r = phlebotomyLoss({ drawsPerDay: draws, days, weightKg: weight, band, small, line, tubesPerDraw: counts });
  const alt = phlebotomyLoss({ drawsPerDay: draws, days, weightKg: weight, band, small: !small, line, tubesPerDraw: counts });

  return (
    <Frame id="phleb-loss" title="What the laboratory takes" sub="Count the discard as well as the tube, then compare it with the blood volume it came from" src={['bl-phleb', 'bl-stratus', 'bl-mabl']}>
      <Presets items={[
        { l: 'Preterm 900 g, 5 draws', v: { band: 'preterm' as AgeBand, weight: 0.9, draws: 5, days: 12, line: 'arterial' as LineType, counts: { gas: 1, chem: 0, citrate: 0, edta: 1 }, hb: 15.8 } },
        { l: 'Term neonate, 6 draws', v: { band: 'term' as AgeBand, weight: 3.2, draws: 6, days: 7, line: 'arterial' as LineType, counts: { gas: 1, chem: 0, citrate: 0, edta: 1 }, hb: 16.5 } },
        { l: 'Adult ICU, 4 draws', v: { band: 'adult' as AgeBand, weight: 70, draws: 4, days: 7, line: 'arterial' as LineType, counts: { gas: 1, chem: 1, citrate: 1, edta: 1 }, hb: 11 } },
        { l: 'Adult ward, daily bloods', v: { band: 'adult' as AgeBand, weight: 70, draws: 1, days: 14, line: 'none' as LineType, counts: { gas: 0, chem: 1, citrate: 0, edta: 1 }, hb: 11.5 } },
      ]} onPick={(p) => { setBand(p.band); setWeight(p.weight); setDraws(p.draws); setDays(p.days); setLine(p.line); setCounts(p.counts); setHb(p.hb); }} />
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="space-y-2">
          <Segmented value={band} options={(Object.keys(EBV) as AgeBand[]).map((b) => ({ v: b, l: EBV[b].label }))} onChange={setBand} label="Age band" />
          <Slider label="Weight" value={weight} min={0.5} max={120} step={0.1} unit=" kg" onChange={setWeight} hint={`${EBV[band].use} mL/kg`} accent={`hsl(${HUE.pbm} 70% 50%)`} />
          <Slider label="Draws per day" value={draws} min={0} max={12} unit="" onChange={setDraws} accent="hsl(0 70% 48%)" />
          <Slider label="Days" value={days} min={1} max={30} unit="" onChange={setDays} accent="hsl(215 60% 50%)" />
          <Slider label="Starting haemoglobin" value={hb} min={6} max={22} step={0.1} unit=" g/dL" onChange={setHb} accent="hsl(0 70% 48%)" />
          <Segmented value={line} options={(Object.keys(LINE_WASTE) as LineType[]).map((l) => ({ v: l, l: `${l === 'none' ? 'Venepuncture' : l} ${LINE_WASTE[l] ? `(${LINE_WASTE[l]} mL)` : '(no discard)'}` }))} onChange={setLine} label="Discard taken before the sample" />
          <Toggle label="Reduced-fill (paediatric) tubes" on={small} onChange={setSmall} hint="cuts the drawn volume by up to half" />
          <div className="rounded-xl border p-2">
            <div className="mb-1 text-xs font-semibold">Tubes per draw</div>
            {TUBES.map((t) => (
              <div key={t.key} className="flex items-center justify-between gap-2 py-0.5 text-xs">
                <span>{t.label} <span className="text-muted-foreground">{`${small ? t.small : t.standard} mL`}</span></span>
                <div className="flex items-center gap-1">
                  <button type="button" aria-label={`One fewer ${t.label}`} onClick={() => setCounts({ ...counts, [t.key]: clamp((counts[t.key] ?? 0) - 1, 0, 6) })} className="h-6 w-6 rounded border font-bold">-</button>
                  <span className="w-5 text-center tabular-nums font-semibold">{counts[t.key] ?? 0}</span>
                  <button type="button" aria-label={`One more ${t.label}`} onClick={() => setCounts({ ...counts, [t.key]: clamp((counts[t.key] ?? 0) + 1, 0, 6) })} className="h-6 w-6 rounded border font-bold">+</button>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="min-w-0 space-y-2" aria-live="polite">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Per draw" value={`${r.perDraw} mL`} />
            <Stat label={`Over ${days} days`} value={`${r.total} mL`} tone={r.pct > 15 ? 'hsl(0 70% 45%)' : undefined} />
          </div>
          <svg viewBox="0 0 360 118" className="h-auto w-full" role="img" aria-label="Blood drawn against blood volume">
            <title>{`${r.total} mL drawn against a blood volume of ${r.ebv} mL, which is ${r.pct}%`}</title>
            <text x={0} y={10} fontSize={9} fill="currentColor" className="text-muted-foreground">One draw</text>
            <g transform="translate(0 14)">
              {LINE_WASTE[line] > 0 && (
                <g>
                  <rect x={0} y={0} width={Math.max(6, LINE_WASTE[line] * 7)} height={16} rx={3} fill="hsl(0 0% 50% / .35)" stroke="currentColor" strokeOpacity={0.3} />
                  <text x={3} y={11} fontSize={8} fill="currentColor">{`discard ${LINE_WASTE[line]}`}</text>
                </g>
              )}
              {TUBES.map((t, i) => {
                const n = counts[t.key] ?? 0;
                if (!n) return null;
                const before = TUBES.slice(0, i).reduce((a, x) => a + (counts[x.key] ?? 0) * (small ? x.small : x.standard), 0) + LINE_WASTE[line];
                const wdt = n * (small ? t.small : t.standard) * 7;
                return (
                  <g key={t.key}>
                    <rect x={before * 7} y={0} width={Math.max(5, wdt)} height={16} rx={3} fill={`hsl(${[200, 28, 48, 275][i]} 70% 50% / .45)`} stroke={`hsl(${[200, 28, 48, 275][i]} 60% 45%)`} />
                    <text x={before * 7 + 3} y={11} fontSize={8} fill="currentColor">{`${n}x ${t.label.split(' ')[0]}`}</text>
                  </g>
                );
              })}
            </g>
            <text x={0} y={52} fontSize={9} fill="currentColor" className="text-muted-foreground">{`Cumulative ${r.total} mL against blood volume ${r.ebv} mL`}</text>
            <rect x={0} y={58} width={340} height={18} rx={4} fill="hsl(0 70% 45% / .12)" stroke="currentColor" strokeOpacity={0.25} />
            <rect x={0} y={58} width={Math.max(2, Math.min(1, r.total / Math.max(r.ebv, 1)) * 340)} height={18} rx={4} fill="hsl(0 72% 45%)" />
            <text x={344} y={71} fontSize={9} fill="currentColor" className="tabular-nums">{`${r.pct}%`}</text>
            <text x={0} y={92} fontSize={9} fill="currentColor" className="text-muted-foreground">{`About ${r.usefulMl} mL of that was actually analysed; the rest is discard and unused fill.`}</text>
            <text x={0} y={106} fontSize={9} fill="currentColor" className="text-muted-foreground">{`${small ? 'Standard' : 'Reduced-fill'} tubes would give ${alt.total} mL (${alt.pct}%).`}</text>
          </svg>
          <Verdict tone={r.pct > 25 ? 'stop' : r.pct > 10 ? 'warn' : 'ok'} title={`${r.total} mL taken, ${r.pct}% of this patient\u2019s blood volume`}>
            {`If none of it were replaced or replaced by the marrow, that is about ${r.hbCost(hb)} g/dL of haemoglobin. Only about 10% of what is drawn is used for the test. `}
            {r.pct > 25 ? 'At this rate the laboratory is the main site of blood loss.' : r.pct > 10 ? 'Worth a daily question about which tests will change management.' : 'A reasonable rate for this patient.'}
          </Verdict>
          <p className="text-xs text-muted-foreground">STRATUS switched 25 adult ICUs to small-volume tubes: the primary outcome gave a risk ratio of 0.91 (0.79 to 1.05, P=0.19) and the prespecified secondary analysis 0.88 (0.77 to 1.00, P=0.04). Insufficient-volume specimens stayed at or under 0.03%.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 11. msbos-ct ───────────────────────── */

const SURGERIES = [
  { id: 'chole', name: 'Laparoscopic cholecystectomy', probability: 1, meanUnits: 0.02, note: 'Almost never transfused.' },
  { id: 'tka', name: 'Primary total knee replacement', probability: 6, meanUnits: 0.15, note: 'Few patients, and those who are get one unit.' },
  { id: 'hemi', name: 'Open right hemicolectomy', probability: 14, meanUnits: 0.6, note: 'Occasional single units.' },
  { id: 'revhip', name: 'Revision total hip replacement', probability: 42, meanUnits: 1.8, note: 'Most of the demand in elective orthopaedics.' },
  { id: 'whipple', name: 'Pancreaticoduodenectomy', probability: 48, meanUnits: 2.4, note: 'Predictable moderate loss.' },
  { id: 'aaa', name: 'Open abdominal aortic aneurysm repair', probability: 72, meanUnits: 3.6, note: 'Large and sometimes sudden loss.' },
] as const;

const CHOICES = [
  { id: 'none' as const, label: 'Nothing' },
  { id: 'screen' as const, label: 'Group and screen' },
  { id: 'crossmatch' as const, label: 'Crossmatch' },
];

function MsbosCt() {
  const [picks, setPicks] = useState<Record<string, 'none' | 'screen' | 'crossmatch'>>({});
  const [units, setUnits] = useState<Record<string, number>>({});
  const [show, setShow] = useState(false);

  const totals = SURGERIES.reduce((acc, s) => {
    const pick = picks[s.id];
    const u = pick === 'crossmatch' ? clamp(units[s.id] ?? Math.ceil(s.meanUnits), 0, 10) : 0;
    acc.crossmatched += u * 100;
    acc.transfused += s.meanUnits * 100;
    if (pick) acc.answered += 1;
    if (pick && pick === msbosDecision(s.probability, s.meanUnits).best) acc.right += 1;
    return acc;
  }, { crossmatched: 0, transfused: 0, answered: 0, right: 0 });
  const ratio = ctRatio(totals.crossmatched, totals.transfused);
  const released = totals.crossmatched > 0 ? Math.round(((totals.crossmatched - Math.min(totals.transfused, totals.crossmatched)) / totals.crossmatched) * 100) : 0;

  return (
    <Frame id="msbos-ct" title="Build the blood order schedule" sub="Decide for each operation, then audit what your list does to the crossmatch-to-transfusion ratio. The per-operation figures are illustrative: your own audit supplies the real ones." src={['bl-msbos', 'bl-ct', 'bl-cds']}>
      <div className="space-y-2">
        {SURGERIES.map((s) => {
          const pick = picks[s.id];
          const right = msbosDecision(s.probability, s.meanUnits);
          return (
            <div key={s.id} className="rounded-xl border p-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="text-sm font-semibold">{s.name}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{`${s.probability}% transfused \u00b7 mean ${s.meanUnits} units per patient`}</span>
              </div>
              <div className="mt-1.5 grid gap-1.5 sm:grid-cols-3">
                {CHOICES.map((c) => (
                  <button key={c.id} type="button" onClick={() => setPicks({ ...picks, [s.id]: c.id })}
                    className={cn('rounded-lg border px-2 py-1.5 text-xs font-medium transition',
                      pick === c.id ? 'border-primary bg-primary/10' : 'hover:border-primary',
                      show && c.id === right.best && 'ring-2 ring-emerald-500',
                      show && pick === c.id && c.id !== right.best && 'ring-2 ring-rose-500')}>
                    {c.label}
                  </button>
                ))}
              </div>
              {pick === 'crossmatch' && (
                <div className="mt-1.5">
                  <Slider label="Units to crossmatch" value={units[s.id] ?? Math.ceil(s.meanUnits)} min={1} max={8} unit="" onChange={(v) => setUnits({ ...units, [s.id]: v })} accent={`hsl(${HUE.pbm} 70% 50%)`} />
                </div>
              )}
              {show && (
                <p className="mt-1.5 text-xs" aria-live="polite">
                  <b>{pick === right.best ? 'Right: ' : `${CHOICES.find((c) => c.id === right.best)?.label}: `}</b>
                  <span className="text-muted-foreground">{right.why} {s.note}</span>
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button onClick={() => setShow(true)} disabled={totals.answered < SURGERIES.length}>{totals.answered < SURGERIES.length ? `Decide all ${SURGERIES.length} (${totals.answered} done)` : 'Audit my schedule'}</Button>
        <Button variant="outline" onClick={() => { setPicks({}); setUnits({}); setShow(false); }}><RotateCcw className="h-4 w-4" /> Clear</Button>
      </div>

      {show && (
        <div className="mt-3 space-y-2" aria-live="polite">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Right decisions" value={`${totals.right} / ${SURGERIES.length}`} />
            <Stat label="Units crossmatched" value={String(totals.crossmatched)} />
            <Stat label="Units transfused" value={String(Math.round(totals.transfused))} />
            <Stat label="C:T ratio" value={ratio ? ratio.toFixed(2) : 'n/a'} tone={ratio > 2 ? 'hsl(0 70% 45%)' : 'hsl(145 55% 38%)'} />
          </div>
          <svg viewBox="0 0 360 60" className="h-auto w-full" role="img" aria-label="Crossmatched units against transfused units">
            <title>{`${totals.crossmatched} units crossmatched for ${Math.round(totals.transfused)} transfused across 600 patients`}</title>
            <text x={0} y={10} fontSize={9} fill="currentColor" className="text-muted-foreground">Crossmatched</text>
            <rect x={90} y={0} width={Math.max(2, Math.min(1, totals.crossmatched / Math.max(totals.crossmatched, 1)) * 230)} height={14} rx={3} fill={`hsl(${HUE.pbm} 70% 48%)`} />
            <text x={326} y={11} fontSize={9} fill="currentColor" className="tabular-nums">{totals.crossmatched}</text>
            <text x={0} y={34} fontSize={9} fill="currentColor" className="text-muted-foreground">Transfused</text>
            <rect x={90} y={24} width={Math.max(2, (totals.transfused / Math.max(totals.crossmatched, 1)) * 230)} height={14} rx={3} fill="hsl(145 55% 40%)" />
            <text x={326} y={35} fontSize={9} fill="currentColor" className="tabular-nums">{Math.round(totals.transfused)}</text>
            <text x={0} y={54} fontSize={9} fill="currentColor" className="text-muted-foreground">{`${released}% of crossmatched units were released unused.`}</text>
          </svg>
          <Verdict tone={ratio === 0 ? 'info' : ratio <= 2 ? 'ok' : 'stop'} title={ratio === 0 ? 'No units crossmatched at all' : ratio <= 2 ? `C:T ratio ${ratio.toFixed(2)}: within the accepted mark of 2.0` : `C:T ratio ${ratio.toFixed(2)}: above the accepted mark of 2.0`}>
            {ratio === 0
              ? 'A group and screen for every operation only works where the laboratory can issue by electronic crossmatch and the antibody screen is negative; patients with antibodies need units held.'
              : ratio <= 2
                ? 'Units are being reserved roughly in proportion to what is used, so they stay available to the rest of the hospital. A schedule set to the units that 80 to 90% of transfused patients need is what keeps it there.'
                : `About ${released}% of what was crossmatched was released unused. Those units sat in a cooler, which raises the chance they expire before anyone receives them. Bring the schedule down towards the mean units per transfused patient.`}
          </Verdict>
          <p className="text-xs text-muted-foreground">Computerised decision support helps modestly on top of a schedule: in one community hospital it was followed by a fall from 313.5 to 293.2 red cell units a month, 6.5%, which did not reach statistical significance, and 48% of the transfusions given despite the alert were judged inappropriate on review.</p>
        </div>
      )}
    </Frame>
  );
}

export const TOOLS_BLEED: Record<string, () => ReactElement> = {
  'activation-score': () => <ActivationScore />,
  'mtp-sim': () => <MtpSim />,
  'citrate-lab': () => <CitrateLab />,
  'ratio-trials': () => <RatioTrials />,
  'teg-generator': () => <TegGenerator />,
  'teg-rotem-map': () => <TegRotemMap />,
  'visco-quiz': () => <ViscoQuiz />,
  'anemia-clinic': () => <AnemiaClinic />,
  'blood-budget': () => <BloodBudget />,
  'phleb-loss': () => <PhlebLoss />,
  'msbos-ct': () => <MsbosCt />,
};
