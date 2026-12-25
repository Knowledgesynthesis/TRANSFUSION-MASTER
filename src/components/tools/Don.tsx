/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { AlertTriangle, CalendarDays, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import { Order, Tree } from './Kit';
import {
  AGENTS, AGENT_BY_ID, BABESIA_STATES, BARRIERS, BEDSIDE, DEFERRALS, DESK_TODAY, DONORS, INTERVALS, IRON, REPORT_DUTIES, RISK_ANCHORS, SHOT, STORAGE, VITALS,
  addMonthsISO, assessDonor, clamp, daysBetween, decodeDin, decodeProductCode, deferralEnd, detectProb, donationVerdict, ironProjection, lineResult, natWindowDay, prettyDate, ratePlan, residualRisk, round, shotPyramid, storageVerdict, viralLoad,
  type Agent, type DeskFinding, type LineFluid, type Product,
} from '@/lib/clinical/don';

/* ───────────────────────── shared pieces ───────────────────────── */

const HUE = { elig: 115, test: 95, bed: 130, qa: 145, stop: 0, warn: 38, ok: 150 } as const;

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

/** A small month grid with one date marked. Drawn, not a date picker. */
function MiniCalendar({ targetISO, label, hue }: { targetISO: string; label: string; hue: number }) {
  const [y, m, d] = targetISO.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return (
    <svg viewBox="0 0 168 136" className="h-auto w-full max-w-[16rem]" role="img" aria-label={`${label}: ${prettyDate(targetISO)}`}>
      <title>{`${label}: ${prettyDate(targetISO)}`}</title>
      <text x={84} y={11} textAnchor="middle" fontSize={10} fontWeight={700} fill="currentColor">{`${names[m - 1]} ${y}`}</text>
      {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((n, i) => (
        <text key={`h${i}`} x={12 + i * 24} y={26} textAnchor="middle" fontSize={8} fill="currentColor" opacity={0.55}>{n}</text>
      ))}
      {cells.map((c, i) => {
        if (c === null) return null;
        const col = i % 7;
        const rowI = Math.floor(i / 7);
        const cx = 12 + col * 24;
        const cy = 40 + rowI * 16;
        const hit = c === d;
        return (
          <g key={`c${i}`}>
            {hit && <rect x={cx - 10} y={cy - 9} width={20} height={14} rx={4} fill={`hsl(${hue} 70% 50% / .9)`} />}
            <text x={cx} y={cy + 1} textAnchor="middle" fontSize={8} fontWeight={hit ? 700 : 400} fill={hit ? 'white' : 'currentColor'} opacity={hit ? 1 : 0.8}>{c}</text>
          </g>
        );
      })}
    </svg>
  );
}

/* ═══════════════════════ 1. donor desk (showpiece) ═══════════════════════ */

function DonorDesk() {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<'accept' | 'temporary' | 'permanent' | null>(null);
  const [score, setScore] = useState({ right: 0, done: 0 });
  const d = DONORS[clamp(i, 0, DONORS.length - 1)];
  const out = useMemo(() => assessDonor(d, DESK_TODAY), [d]);
  const choose = (v: 'accept' | 'temporary' | 'permanent') => {
    if (pick) return;
    setPick(v);
    setScore((s) => ({ right: s.right + (v === out.verdict ? 1 : 0), done: s.done + 1 }));
  };
  const next = () => { setPick(null); setI((k) => (k + 1) % DONORS.length); };
  const v = d.vitals;
  const bad = (ok: boolean) => (ok ? 'currentColor' : `hsl(${HUE.stop} 72% 50%)`);
  const vitalOk = {
    temp: v.tempC <= VITALS.tempMaxC,
    pulse: v.pulse >= VITALS.pulseMin && v.pulse <= VITALS.pulseMax,
    bp: v.sbp <= VITALS.sbpMax && v.sbp >= VITALS.sbpMin && v.dbp <= VITALS.dbpMax && v.dbp >= VITALS.dbpMin,
    weight: v.weightKg >= VITALS.weightMinKg,
    hb: v.hb >= (v.sex === 'F' ? VITALS.hbF : VITALS.hbM),
  };
  const toneOf = (x: DeskFinding['verdict']): 'ok' | 'warn' | 'stop' => (x === 'accept' ? 'ok' : x === 'temporary' ? 'warn' : 'stop');

  return (
    <Frame id="donor-desk" title="The donor desk" sub={`Twelve donors, one screening day (${prettyDate(DESK_TODAY)}). Read the questionnaire and the vital signs, then decide.`} src={['do-cfr63010', 'do-cfr63015', 'do-irba', 'do-cjd']}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-muted-foreground">Donor {i + 1} of {DONORS.length}</span>
        <span className="tabular-nums text-muted-foreground">{score.right} / {score.done} right</span>
      </div>
      <div className="flex flex-wrap gap-1">
        {DONORS.map((x, k) => (
          <button key={x.id} type="button" onClick={() => { setI(k); setPick(null); }} aria-label={`Go to ${x.name}`}
            className={cn('h-6 w-6 rounded-md border text-[10px] font-semibold transition', k === i ? 'border-primary bg-primary/15' : 'hover:bg-muted')}>{k + 1}</button>
        ))}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)]">
        {/* drawn donor chair + vitals */}
        <svg viewBox="0 0 200 210" className="h-auto w-full" role="img" aria-label={`${d.name}, vital signs panel`}>
          <title>{`${d.name}: haemoglobin ${v.hb.toFixed(1)} g/dL, pulse ${v.pulse}, blood pressure ${v.sbp}/${v.dbp}, temperature ${v.tempC.toFixed(1)} °C, weight ${v.weightKg} kg`}</title>
          {/* reclining chair */}
          <path d="M18 150 L18 120 Q18 112 26 112 L96 112 Q104 112 104 120 L104 150 Z" fill="currentColor" opacity={0.08} />
          <path d="M96 112 L150 84 Q157 79 162 86 L166 92" stroke="currentColor" strokeOpacity={0.35} strokeWidth={6} fill="none" strokeLinecap="round" />
          <rect x={26} y={150} width={8} height={30} rx={3} fill="currentColor" opacity={0.25} />
          <rect x={88} y={150} width={8} height={30} rx={3} fill="currentColor" opacity={0.25} />
          {/* donor */}
          <circle cx={142} cy={86} r={13} fill={`hsl(${HUE.elig} 45% 55%)`} />
          <path d="M60 112 Q60 96 80 94 L128 88 Q140 86 142 96 L142 106 Q120 112 96 112 Z" fill={`hsl(${HUE.elig} 45% 55%)`} opacity={0.75} />
          {/* arm + needle + bag */}
          <path d="M96 104 L58 118" stroke={`hsl(${HUE.elig} 45% 48%)`} strokeWidth={9} strokeLinecap="round" />
          <line x1={58} y1={118} x2={44} y2={124} stroke="currentColor" strokeWidth={2} />
          <path d="M28 124 h18 v30 a9 9 0 0 1 -9 9 h0 a9 9 0 0 1 -9 -9 Z" fill={`hsl(${HUE.stop} 70% 45% / .75)`} />
          <rect x={28} y={124} width={18} height={6} fill="currentColor" opacity={0.3} />
          <text x={37} y={176} textAnchor="middle" fontSize={7} fill="currentColor" opacity={0.6}>unit</text>
          {/* vitals block */}
          <g fontSize={9} fill="currentColor">
            <text x={6} y={16} fontWeight={700}>{d.name}</text>
            <text x={6} y={30} fill={bad(vitalOk.hb)}>{`Hb ${v.hb.toFixed(1)} g/dL`}</text>
            <text x={6} y={43} fill={bad(vitalOk.pulse)}>{`Pulse ${v.pulse}/min`}</text>
            <text x={6} y={56} fill={bad(vitalOk.bp)}>{`BP ${v.sbp}/${v.dbp} mmHg`}</text>
            <text x={6} y={69} fill={bad(vitalOk.temp)}>{`Temp ${v.tempC.toFixed(1)} °C`}</text>
            <text x={6} y={82} fill={bad(vitalOk.weight)}>{`${v.weightKg} kg, ${v.sex === 'F' ? 'female' : 'male'}, ${v.ageY} y`}</text>
            <text x={122} y={196} textAnchor="middle" fontSize={8} opacity={0.7}>{`wants: ${d.wants}`}</text>
          </g>
        </svg>

        <div className="min-w-0">
          <p className="rounded-xl bg-muted/60 p-2.5 text-sm">{d.story}</p>
          <div className="mt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Questionnaire</div>
          {d.answers.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing declared.</p>
          ) : (
            <ul className="mt-1 space-y-1 text-sm">
              {d.answers.map((a) => (
                <li key={a.ruleId} className="flex gap-2"><span aria-hidden className="text-muted-foreground">&bull;</span><span>{DEFERRALS.find((r) => r.id === a.ruleId)?.event} <span className="text-muted-foreground">({prettyDate(a.onISO)})</span></span></li>
              ))}
            </ul>
          )}
          {d.lastWholeBlood && <p className="mt-2 text-sm text-muted-foreground">{`Last whole blood donation ${prettyDate(d.lastWholeBlood)}, ${daysBetween(d.lastWholeBlood, DESK_TODAY)} days ago.`}</p>}
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {([['accept', 'Accept'], ['temporary', 'Defer temporarily'], ['permanent', 'Defer permanently']] as const).map(([val, label]) => (
          <button key={val} type="button" disabled={!!pick} onClick={() => choose(val)}
            className={cn('rounded-xl border p-2.5 text-sm font-semibold transition',
              !pick && 'hover:border-primary hover:bg-primary/5',
              pick && val === out.verdict && 'ring-2 ring-emerald-500',
              pick === val && val !== out.verdict && 'opacity-80 ring-2 ring-rose-500')}>
            {label}
          </button>
        ))}
      </div>

      {pick && (
        <div className="fade-in mt-3 space-y-2" aria-live="polite">
          <Verdict tone={toneOf(out.verdict)} title={out.verdict === 'accept' ? 'Accept: every criterion is met' : out.verdict === 'temporary' ? `Defer temporarily${out.eligibleISO ? `, eligible ${prettyDate(out.eligibleISO)}` : ''}` : 'Defer permanently'}>
            {pick === out.verdict ? 'Your decision matches the engine.' : `You chose "${pick === 'accept' ? 'accept' : pick === 'temporary' ? 'defer temporarily' : 'defer permanently'}".`}
          </Verdict>
          {out.findings.length === 0 ? (
            <p className="text-sm text-muted-foreground">No finding on any criterion in 21 CFR 630.10(f), no interval problem and nothing declared.</p>
          ) : (
            <ul className="space-y-2">
              {out.findings.map((f, k) => (
                <li key={`${f.what}-${k}`} className={cn('rounded-xl border p-2.5 text-sm',
                  f.verdict === 'permanent' ? 'border-rose-500/40 bg-rose-500/5' : f.verdict === 'temporary' ? 'border-amber-500/40 bg-amber-500/5' : 'border-emerald-500/40 bg-emerald-500/5')}>
                  <div className="font-semibold">{f.what}</div>
                  <div className="text-muted-foreground">{f.rule}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span className="rounded-md bg-muted px-1.5 py-0.5 font-medium">{f.reg}</span>
                    {f.endISO && <span className="tabular-nums">eligible {prettyDate(f.endISO)}</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {out.eligibleISO && (
            <div className="flex flex-col items-center gap-1 rounded-xl bg-muted/50 p-2">
              <MiniCalendar targetISO={out.eligibleISO} label="Eligible again" hue={HUE.elig} />
              <span className="text-xs text-muted-foreground">{`${daysBetween(DESK_TODAY, out.eligibleISO)} days from today`}</span>
            </div>
          )}
          <div className="flex justify-end"><Button onClick={next}>Next donor</Button></div>
        </div>
      )}
    </Frame>
  );
}

/* ═══════════════════════ 2. deferral clock ═══════════════════════ */

function DeferralClock() {
  const [ruleId, setRuleId] = useState('tattoo');
  const [offset, setOffset] = useState(30);
  const rule = DEFERRALS.find((r) => r.id === ruleId) ?? DEFERRALS[0];
  const today = DESK_TODAY;
  const eventISO = addMonthsISO(today, 0);
  const onISO = useMemo(() => {
    const t = new Date(Date.parse(`${today}T00:00:00Z`) - clamp(offset, 0, 1095) * 86400000);
    return t.toISOString().slice(0, 10);
  }, [today, offset]);
  const end = deferralEnd(onISO, rule);
  const left = end.endISO ? daysBetween(today, end.endISO) : null;
  const tone = rule.unit === 'permanent' ? 'stop' : rule.n === 0 ? 'ok' : left !== null && left > 0 ? 'warn' : 'ok';

  return (
    <Frame id="deferral-clock" title="Deferral clock" sub="Pick the event and how long ago it happened. The engine gives the date the donor is eligible again, and the rule that used to apply." src={['do-irba', 'do-cjd', 'do-malaria22', 'do-babesia', 'do-wnv']}>
      <label className="block text-sm">
        <span className="font-medium">Event declared</span>
        <select value={ruleId} onChange={(e) => setRuleId(e.target.value)} className="mt-1 w-full rounded-xl border bg-background p-2 text-sm">
          {DEFERRALS.map((r) => <option key={r.id} value={r.id}>{r.event}</option>)}
        </select>
      </label>
      <div className="mt-3">
        <Slider label="Days ago" value={offset} min={0} max={1095} step={1} unit=" d" onChange={setOffset} accent={`hsl(${HUE.elig} 70% 45%)`} hint={`Event on ${prettyDate(onISO)}; today is ${prettyDate(eventISO)}`} />
      </div>
      <Presets items={[{ l: '1 week ago', v: 7 }, { l: '2 months', v: 60 }, { l: '6 months', v: 183 }, { l: '2 years', v: 730 }]} onPick={setOffset} />

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <Stat label="Deferral length" value={rule.unit === 'permanent' ? 'permanent' : rule.unit === 'conditional' ? 'conditional' : rule.n === 0 ? 'none' : `${rule.n} ${rule.unit}`} />
        <Stat label="Eligible again" value={end.endISO ? prettyDate(end.endISO) : '—'} />
        <Stat label="Days still to run" value={left === null ? '—' : Math.max(0, left)} tone={left && left > 0 ? `hsl(${HUE.warn} 80% 42%)` : undefined} />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,16rem)]">
        <div className="min-w-0 space-y-2">
          <Verdict tone={tone} title={end.text}>{rule.reason}</Verdict>
          <Row k="Regulation">{rule.reg}</Row>
          {rule.old && <Row k="Used to be"><span className="text-rose-600 dark:text-rose-400">{rule.old}</span>{rule.changed ? ` — changed ${rule.changed}` : ''}</Row>}
          {!rule.old && <Row k="Used to be">{rule.changed ? `New in ${rule.changed}; there was no equivalent rule before.` : 'Unchanged by the 2020 to 2023 revisions.'}</Row>}
        </div>
        {end.endISO && rule.n > 0 && (
          <div className="flex flex-col items-center gap-1 rounded-xl bg-muted/50 p-2">
            <MiniCalendar targetISO={end.endISO} label="Eligible again" hue={HUE.elig} />
          </div>
        )}
      </div>
    </Frame>
  );
}

/* ═══════════════════════ 3. donor iron ═══════════════════════ */

function DonorIron() {
  const [perYear, setPerYear] = useState(4);
  const [sex, setSex] = useState<'F' | 'M'>('F');
  const [start, setStart] = useState(30);
  const [iron, setIron] = useState(false);
  const r = useMemo(() => ironProjection({ donationsPerYear: perYear, sex, startFerritin: start, takesIron: iron, months: 24 }), [perYear, sex, start, iron]);
  const hbFloor = sex === 'F' ? VITALS.hbF : VITALS.hbM;
  const maxDay = r.points[r.points.length - 1]?.day ?? 730;
  const fPts = r.points.map((p) => [p.day, p.ferritin] as [number, number]);
  const hPts = r.points.map((p) => [p.day, p.hb] as [number, number]);

  return (
    <Frame id="donor-iron" title="Donor iron over two years" sub="A model of the donor iron cycle fitted to the STRIDE trial. Ferritin on the left axis, haemoglobin drawn on the same panel in its own scale." src={['do-stride', 'do-stride2', 'do-ab1702']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Whole blood donations a year" value={perYear} min={1} max={6} onChange={setPerYear} accent={`hsl(${HUE.stop} 70% 45%)`} hint={`One donation every ${Math.max(INTERVALS.wholeBloodDays, Math.round(365 / perYear))} days`} />
        <Slider label="Starting ferritin" value={start} min={5} max={120} unit=" ng/mL" onChange={setStart} accent={`hsl(${HUE.elig} 70% 40%)`} hint={`${IRON.ferritinLow} ng/mL was the STRIDE cut-off; under ${IRON.ferritinAbsent} is absent iron stores`} />
        <Segmented label="Donor" value={sex} options={[{ v: 'F', l: 'Female' }, { v: 'M', l: 'Male' }]} onChange={setSex} />
        <Toggle label="Takes oral iron after each donation" on={iron} onChange={setIron} hint="37.5 mg elemental iron daily in STRIDE; AABB advises at least 18 mg for 60 days" />
      </div>
      <Presets
        label="Scenarios"
        items={[
          { l: 'Teenage first-timer', v: { p: 2, s: 'F' as const, f: 22, i: false } },
          { l: 'Frequent male donor', v: { p: 6, s: 'M' as const, f: 45, i: false } },
          { l: 'Same donor on iron', v: { p: 6, s: 'M' as const, f: 45, i: true } },
          { l: 'Twice a year', v: { p: 2, s: 'F' as const, f: 60, i: false } },
        ]}
        onPick={(v) => { setPerYear(v.p); setSex(v.s); setStart(v.f); setIron(v.i); }}
      />

      <div className="mt-3">
        <Plot w={360} h={230} x={[0, maxDay]} y={[0, Math.max(60, start + 10)]} xLabel="Days" yLabel="Ferritin (ng/mL)" xTicks={[0, 180, 365, 545, 730]} yTicks={[0, 12, 26, 40, 60]} title="Ferritin and haemoglobin across two years of donating">
          {(sx, sy) => {
            const hbToY = (hb: number) => sy(((hb - 8) / (17 - 8)) * Math.max(60, start + 10));
            return (
              <g>
                <rect x={sx(0)} y={sy(IRON.ferritinLow)} width={sx(maxDay) - sx(0)} height={Math.max(0, sy(0) - sy(IRON.ferritinLow))} fill={`hsl(${HUE.warn} 80% 50% / .08)`} />
                <line x1={sx(0)} x2={sx(maxDay)} y1={sy(IRON.ferritinLow)} y2={sy(IRON.ferritinLow)} stroke={`hsl(${HUE.warn} 80% 45%)`} strokeDasharray="4 3" />
                <line x1={sx(0)} x2={sx(maxDay)} y1={sy(IRON.ferritinAbsent)} y2={sy(IRON.ferritinAbsent)} stroke={`hsl(${HUE.stop} 72% 48%)`} strokeDasharray="2 3" />
                {r.donationDays.map((day) => (
                  <line key={`d${day}`} x1={sx(day)} x2={sx(day)} y1={sy(0)} y2={sy(0) - 7} stroke={`hsl(${HUE.stop} 70% 45%)`} strokeWidth={2} />
                ))}
                <path d={pathOf(fPts, sx, sy)} fill="none" stroke={`hsl(${HUE.elig} 70% 40%)`} strokeWidth={2.2} />
                <path d={pathOf(hPts.map(([d2, h]) => [d2, h] as [number, number]), sx, hbToY)} fill="none" stroke={`hsl(260 70% 55%)`} strokeWidth={1.8} strokeDasharray="5 3" />
                <line x1={sx(0)} x2={sx(maxDay)} y1={hbToY(hbFloor)} y2={hbToY(hbFloor)} stroke="hsl(260 70% 55%)" strokeOpacity={0.45} strokeDasharray="1 3" />
                <text x={sx(maxDay) - 2} y={sy(IRON.ferritinLow) - 3} textAnchor="end" fontSize={8} fill={`hsl(${HUE.warn} 80% 38%)`}>{`ferritin ${IRON.ferritinLow}`}</text>
                <text x={sx(maxDay) - 2} y={hbToY(hbFloor) - 3} textAnchor="end" fontSize={8} fill="hsl(260 70% 50%)">{`Hb floor ${hbFloor} g/dL`}</text>
              </g>
            );
          }}
        </Plot>
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><svg width="16" height="4" aria-hidden><rect width="16" height="3" rx="1.5" fill={`hsl(${HUE.elig} 70% 40%)`} /></svg> ferritin</span>
          <span className="flex items-center gap-1"><svg width="16" height="4" aria-hidden><rect width="16" height="3" rx="1.5" fill="hsl(260 70% 55%)" /></svg> haemoglobin (8 to 17 g/dL across the panel)</span>
          <span className="flex items-center gap-1"><svg width="4" height="10" aria-hidden><rect width="3" height="10" fill={`hsl(${HUE.stop} 70% 45%)`} /></svg> donation</span>
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-4">
        <Stat label="Ferritin at 2 years" value={`${r.endFerritin}`} tone={r.endFerritin < IRON.ferritinAbsent ? `hsl(${HUE.stop} 70% 45%)` : undefined} />
        <Stat label="Haemoglobin at 2 years" value={`${r.endHb.toFixed(1)}`} />
        <Stat label="Donations given" value={r.donationDays.length} />
        <Stat label="Visits deferred on Hb" value={r.deferredCount} tone={r.deferredCount ? `hsl(${HUE.warn} 80% 42%)` : undefined} />
      </div>

      <div className="mt-3">
        <Verdict
          tone={r.endFerritin < IRON.ferritinAbsent ? 'stop' : r.endFerritin < IRON.ferritinLow ? 'warn' : 'ok'}
          title={
            r.firstAbsentDay !== null ? `Iron stores run out on day ${r.firstAbsentDay}`
            : r.firstLowDay !== null ? `Ferritin falls below the 26 ng/mL cut-off on day ${r.firstLowDay}`
            : 'Iron stores hold across two years'
          }
        >
          {r.deferredCount > 0
            ? `${r.deferredCount} visit${r.deferredCount === 1 ? '' : 's'} would be deferred on haemoglobin alone, which is how iron depletion usually presents: the donor is turned away months after the stores went. `
            : 'No visit is deferred on haemoglobin, which is the point: a normal haemoglobin does not mean the iron is there. '}
          {iron
            ? 'With oral iron, STRIDE recovered 80% of the haemoglobin fall in a mean of 32 days and iron stores in a median of 76 days.'
            : 'Without iron, 67% of STRIDE donors had not recovered iron stores by 168 days, and recovery of the haemoglobin fall took a mean of 158 days in iron-depleted donors.'}
        </Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">This is a teaching model fitted to the STRIDE medians (1 ng/mL ferritin taken as 8 mg of storage iron, 250 mg of iron per 500 mL donation, exponential recovery). It is not a validated clinical predictor.</p>
    </Frame>
  );
}

/* ═══════════════════════ 4. window lab (showpiece) ═══════════════════════ */

function WindowLab() {
  const [agentId, setAgentId] = useState<'hiv' | 'hcv' | 'hbv'>('hbv');
  const [day, setDay] = useState(20);
  const [pool, setPool] = useState(16);
  const a: Agent = AGENT_BY_ID[agentId];
  const maxDay = Math.max(40, Math.ceil(a.serologyD * 1.25));
  const dClamped = clamp(day, 0, maxDay);
  const vd = donationVerdict(a, dClamped, pool);
  const natDay = natWindowDay(a, pool);
  const idDay = natWindowDay(a, 1);
  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    for (let t = 0; t <= maxDay; t += 0.5) {
      const c = viralLoad(a, t);
      pts.push([t, c > 0 ? Math.log10(Math.max(c, 0.1)) : -1]);
    }
    return pts;
  }, [a, maxDay]);
  const abCurve = useMemo(() => {
    const pts: [number, number][] = [];
    for (let t = 0; t <= maxDay; t += 0.5) {
      const x = (t - a.serologyD) / (a.serologyD * 0.12);
      pts.push([t, 1 / (1 + Math.exp(-x))]);
    }
    return pts;
  }, [a, maxDay]);
  const yTop = Math.ceil(Math.log10(Math.max(viralLoad(a, maxDay), 10)));

  return (
    <Frame id="window-lab" title="The window period, built from the virus up" sub="Set the day the donor was infected, then move the donation day. Nucleic acid grows from the eclipse phase at the agent's own doubling time; the antibody arrives much later." src={['do-window', 'do-vermeulen', 'do-lewin', 'do-busch12']}>
      <Segmented label="Agent" value={agentId} options={AGENTS.map((x) => ({ v: x.id, l: x.name }))} onChange={setAgentId} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Donation on day" value={dClamped} min={0} max={maxDay} onChange={setDay} unit=" d" accent={`hsl(${HUE.test} 70% 40%)`} hint="days after infection" />
        <Segmented label="Test format" value={String(pool)} options={[{ v: '1', l: 'Individual' }, { v: '6', l: 'Pool of 6' }, { v: '16', l: 'Pool of 16' }, { v: '96', l: 'Pool of 96' }]} onChange={(v) => setPool(Number(v))} />
      </div>
      <Presets
        label="Jump to"
        items={[
          { l: 'Eclipse phase', v: Math.max(0, Math.floor(a.eclipseD - 1)) },
          { l: 'Just before NAT catches it', v: Math.max(0, Math.floor(natDay - 1)) },
          { l: 'Just after NAT catches it', v: Math.ceil(natDay + 1) },
          { l: 'Seroconversion', v: Math.round(a.serologyD) },
        ]}
        onPick={setDay}
      />

      <div className="mt-3">
        <Plot w={360} h={240} x={[0, maxDay]} y={[-1, yTop]} xLabel="Days after infection" yLabel={`log10 ${a.marker} (copies/mL)`} xTicks={[0, Math.round(maxDay / 4), Math.round(maxDay / 2), Math.round((3 * maxDay) / 4), maxDay]} yTicks={Array.from({ length: yTop + 2 }, (_, k) => k - 1)} title={`${a.name}: nucleic acid and antibody against time`}>
          {(sx, sy) => {
            const lod = Math.log10(a.lod95 * pool);
            const lodId = Math.log10(a.lod95);
            return (
              <g>
                <rect x={sx(0)} y={sy(yTop)} width={Math.max(0, sx(a.eclipseD) - sx(0))} height={Math.max(0, sy(-1) - sy(yTop))} fill="currentColor" opacity={0.07} />
                <text x={sx(a.eclipseD / 2)} y={sy(yTop) + 11} textAnchor="middle" fontSize={8} fill="currentColor" opacity={0.6}>eclipse</text>
                <line x1={sx(0)} x2={sx(maxDay)} y1={sy(lodId)} y2={sy(lodId)} stroke={`hsl(${HUE.ok} 60% 40%)`} strokeDasharray="2 3" />
                <line x1={sx(0)} x2={sx(maxDay)} y1={sy(lod)} y2={sy(lod)} stroke={`hsl(${HUE.test} 70% 38%)`} strokeDasharray="5 3" />
                <text x={sx(maxDay) - 2} y={sy(lod) - 3} textAnchor="end" fontSize={8} fill={`hsl(${HUE.test} 70% 35%)`}>{pool === 1 ? 'detection limit' : `limit x ${pool}`}</text>
                <path d={pathOf(curve, sx, sy)} fill="none" stroke={`hsl(${HUE.test} 70% 40%)`} strokeWidth={2.4} />
                <path d={pathOf(abCurve.map(([t, f]) => [t, -1 + f * (yTop + 1) * 0.55] as [number, number]), sx, sy)} fill="none" stroke="hsl(275 70% 58%)" strokeWidth={1.8} strokeDasharray="6 3" />
                <text x={sx(a.serologyD)} y={sy(yTop) + 22} textAnchor="middle" fontSize={8} fill="hsl(275 70% 50%)">{`${a.serologyName.split(' ')[0]} day ${a.serologyD}`}</text>
                <line x1={sx(dClamped)} x2={sx(dClamped)} y1={sy(yTop)} y2={sy(-1)} stroke="currentColor" strokeWidth={1.5} />
                <circle cx={sx(dClamped)} cy={sy(vd.copies > 0 ? Math.log10(Math.max(vd.copies, 0.1)) : -1)} r={4} fill={vd.caught ? `hsl(${HUE.ok} 60% 42%)` : `hsl(${HUE.stop} 72% 50%)`} />
                <text x={sx(dClamped)} y={sy(-1) + 11} textAnchor="middle" fontSize={8} fill="currentColor">{`day ${dClamped}`}</text>
              </g>
            );
          }}
        </Plot>
      </div>

      <div className="grid gap-2 sm:grid-cols-4">
        <Stat label={a.marker} value={vd.copies < 0.1 ? 'undetectable' : vd.copies > 1e6 ? `${(vd.copies / 1e6).toFixed(1)}M/mL` : `${Math.round(vd.copies)}/mL`} />
        <Stat label="Chance this test detects it" value={`${(vd.detectProb * 100).toFixed(1)}%`} tone={vd.detectProb >= 0.95 ? `hsl(${HUE.ok} 60% 38%)` : `hsl(${HUE.stop} 70% 45%)`} />
        <Stat label={`${a.serologyName.split(' ')[0]}`} value={vd.serologyPositive ? 'reactive' : 'negative'} />
        <Stat label="This format catches it from day" value={natDay} />
      </div>

      <div className="mt-3">
        <Verdict
          tone={vd.tone}
          title={
            !vd.infectious ? 'Not yet infected on this day: nothing to catch'
            : vd.caught ? 'Caught: this donation would not be released'
            : 'Missed: an infectious unit that passes every required test'
          }
        >
          {!vd.infectious
            ? `Infection has happened but the eclipse phase runs to day ${a.eclipseD}. No assay of any sensitivity detects anything here, and no change of format helps.`
            : vd.caught
              ? `At ${Math.round(vd.copies)} copies/mL the ${pool === 1 ? 'individual' : `pool of ${pool}`} test is reactive ${(vd.detectProb * 100).toFixed(1)}% of the time${vd.serologyPositive ? `, and the ${a.serologyName} is reactive as well` : ''}.`
              : `The donor is infectious and the ${pool === 1 ? 'individual test' : `pool of ${pool}`} would detect this sample only ${(vd.detectProb * 100).toFixed(1)}% of the time. Individual testing closes the gap on day ${idDay}; the pool of ${pool} closes it on day ${natDay}, which is ${round(natDay - idDay, 1)} days later.`}
        </Verdict>
      </div>

      <div className="mt-3 rounded-xl bg-muted/60 p-3 text-sm">
        <div className="font-semibold">{`Chance of detection on day ${dClamped}, by pool size`}</div>
        <div className="mt-1 grid grid-cols-2 gap-1 sm:grid-cols-4">
          {[1, 6, 16, 96].map((ps) => {
            const prob = detectProb(vd.copies, a.lod95, ps);
            return (
              <div key={ps} className="flex items-baseline justify-between gap-1 rounded-lg bg-background/70 px-2 py-1">
                <span className="text-xs text-muted-foreground">{ps === 1 ? 'individual' : `pool of ${ps}`}</span>
                <span className={cn('tabular-nums font-semibold', prob >= 0.95 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400')}>{(prob * 100).toFixed(1)}%</span>
              </div>
            );
          })}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{`A pool divides the sample by its size, so the donation must reach ${a.lod95} copies/mL multiplied by the pool size before the pool turns reactive. Four doublings make up a pool of 16, which is ${round(4 * a.doublingD, 1)} days for this agent.`}</p>
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[22rem] text-left text-sm">
          <thead><tr className="border-b text-xs uppercase tracking-wide text-muted-foreground"><th className="py-1 pr-2">Agent</th><th className="py-1 pr-2">Doubling</th><th className="py-1 pr-2">Individual</th><th className="py-1 pr-2">Pool of 16</th><th className="py-1">Published NAT</th></tr></thead>
          <tbody>
            {AGENTS.map((x) => (
              <tr key={x.id} className={cn('border-b last:border-0', x.id === agentId && 'bg-muted/50')}>
                <td className="py-1 pr-2 font-medium">{x.name}</td>
                <td className="py-1 pr-2 tabular-nums">{x.doublingD} d</td>
                <td className="py-1 pr-2 tabular-nums">day {natWindowDay(x, 1)}</td>
                <td className="py-1 pr-2 tabular-nums">day {natWindowDay(x, 16)}</td>
                <td className="py-1 tabular-nums">{x.publishedNatD} d</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">The doubling times are measured values (HIV 0.85 days, hepatitis B 2.6 days; hepatitis C is taken as 0.45 days and could not be confirmed in primary text). The eclipse lengths are fitted so each curve reproduces the published minipool-of-16 window period, so they are model parameters, not measurements.</p>
    </Frame>
  );
}

/* ═══════════════════════ 5. residual risk ═══════════════════════ */

function ResidualRisk() {
  const [inc, setInc] = useState(1.5);
  const [win, setWin] = useState(9);
  const r = residualRisk(inc, win);
  const anchors = [...RISK_ANCHORS, { label: 'This estimate', oneIn: r.oneIn === Infinity ? 1e9 : r.oneIn, src: [] as string[] }];
  const logOf = (n: number) => Math.log10(clamp(n, 10, 1e9));

  return (
    <Frame id="residual-risk" title="Residual risk, from incidence and window" sub="Risk per donation is incidence multiplied by the infectious window period as a fraction of a year. Both numbers have to be measured." src={['do-ttims', 'do-nsc', 'do-lifeblood', 'do-cbs']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Donor incidence" value={inc} min={0.1} max={20} step={0.1} unit=" /100k py" onChange={setInc} accent={`hsl(${HUE.test} 70% 40%)`} hint="new infections per 100,000 donor person-years" />
        <Slider label="Infectious window" value={win} min={1} max={60} unit=" d" onChange={setWin} accent={`hsl(${HUE.stop} 70% 45%)`} hint="days of infectivity that testing does not cover" />
      </div>
      <Presets
        label="Set to"
        items={[
          { l: 'HIV window, individual testing', v: { i: 1.5, w: 9 } },
          { l: 'HIV window, pool of 16', v: { i: 1.5, w: 12 } },
          { l: 'Hepatitis B window, pool of 16', v: { i: 1.5, w: 29 } },
          { l: 'Ten times the incidence', v: { i: 15, w: 29 } },
        ]}
        onPick={(v) => { setInc(v.i); setWin(v.w); }}
      />

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <Stat label="Risk per million donations" value={r.perMillion < 0.01 ? r.perMillion.toExponential(2) : r.perMillion.toFixed(3)} />
        <Stat label="About 1 in" value={r.oneIn === Infinity ? '—' : r.oneIn.toLocaleString()} />
        <Stat label="Window as a fraction of a year" value={`${(win / 365.25 * 100).toFixed(2)}%`} />
      </div>

      <div className="mt-3 rounded-xl bg-muted/60 p-3 text-sm">
        <div className="font-semibold">The arithmetic, in full</div>
        <div className="mt-1 font-mono text-xs leading-relaxed">
          risk = ({inc} / 100,000) &times; ({win} / 365.25)<br />
          &nbsp;&nbsp;&nbsp;&nbsp; = {(inc / 1e5).toExponential(2)} &times; {(win / 365.25).toExponential(3)}<br />
          &nbsp;&nbsp;&nbsp;&nbsp; = {(r.perMillion / 1e6).toExponential(3)} per donation<br />
          &nbsp;&nbsp;&nbsp;&nbsp; = {r.perMillion < 0.01 ? r.perMillion.toExponential(2) : r.perMillion.toFixed(3)} per million, about 1 in {r.oneIn === Infinity ? '—' : r.oneIn.toLocaleString()}
        </div>
      </div>

      <div className="mt-3">
        <div className="mb-1 text-sm font-medium">On a log scale, against everyday risks</div>
        <svg viewBox="0 0 360 180" className="h-auto w-full" role="img" aria-label="Risks on a logarithmic scale, 1 in 10 to 1 in a billion">
          <title>{`Estimated risk 1 in ${r.oneIn === Infinity ? 'very many' : r.oneIn.toLocaleString()} against published everyday risks on a log scale`}</title>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((p) => (
            <g key={`g${p}`}>
              <line x1={20 + ((p - 1) / 8) * 320} x2={20 + ((p - 1) / 8) * 320} y1={22} y2={150} stroke="currentColor" strokeOpacity={0.12} />
              <text x={20 + ((p - 1) / 8) * 320} y={164} textAnchor="middle" fontSize={8} fill="currentColor" opacity={0.6}>{`10^${p}`}</text>
            </g>
          ))}
          <text x={180} y={176} textAnchor="middle" fontSize={8} fill="currentColor" opacity={0.6}>1 in N (log scale)</text>
          {anchors.map((x, k) => {
            const px = 20 + ((logOf(x.oneIn) - 1) / 8) * 320;
            const py = 32 + k * 15;
            const mine = x.label === 'This estimate';
            return (
              <g key={x.label}>
                <line x1={20} x2={px} y1={py} y2={py} stroke="currentColor" strokeOpacity={0.12} />
                <circle cx={px} cy={py} r={mine ? 5 : 3.5} fill={mine ? `hsl(${HUE.stop} 72% 50%)` : `hsl(${HUE.test} 60% 45%)`} />
                <text x={Math.min(px + 7, 250)} y={py + 3} fontSize={8} fontWeight={mine ? 700 : 400} fill="currentColor">{x.label.length > 44 ? `${x.label.slice(0, 43)}…` : x.label}</text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-2">
        <Verdict tone="info" title="What the published US figures are">
          TTIMS puts HIV per transfusion at 1 in 23.3 million under the indefinite deferral for men who have sex with men, 1 in 29.5 million under the 12-month deferral, 1 in 49.5 million under the 3-month deferral and 1 in 36.5 million after individual donor assessment, with no evidence of higher HIV incidence after the 2023 change. Lifeblood in Australia reports less than 1 in 1 million per unit for each of HIV, hepatitis C, hepatitis B and HTLV; Canadian Blood Services published 1 in 8 million, 1 in 6.7 million and 1 in 1.7 million. Compare the window period and the pool size before comparing the risk.
        </Verdict>
      </div>
    </Frame>
  );
}

/* ═══════════════════════ 6. regional testing map ═══════════════════════ */

type MapAgent = 'babesia' | 'wnv' | 'chagas' | 'malaria';
const MAP_ROWS: { y: number; cells: (string | null)[] }[] = [
  { y: 0, cells: [null, null, null, null, null, null, null, null, null, null, 'ME'] },
  { y: 1, cells: ['AK', null, null, null, null, null, null, 'WI', null, 'VT', 'NH'] },
  { y: 2, cells: [null, 'WA', 'ID', 'MT', 'ND', 'MN', 'IL', 'MI', 'NY', 'MA', 'RI'] },
  { y: 3, cells: [null, 'OR', 'NV', 'WY', 'SD', 'IA', 'IN', 'OH', 'PA', 'NJ', 'CT'] },
  { y: 4, cells: [null, 'CA', 'UT', 'CO', 'NE', 'MO', 'KY', 'WV', 'VA', 'MD', 'DE'] },
  { y: 5, cells: [null, null, 'AZ', 'NM', 'KS', 'AR', 'TN', 'NC', 'SC', 'DC', null] },
  { y: 6, cells: [null, null, null, null, 'OK', 'LA', 'MS', 'AL', 'GA', null, null] },
  { y: 7, cells: ['HI', null, null, null, 'TX', null, null, null, null, 'FL', null] },
];

function TtiMap() {
  const [agent, setAgent] = useState<MapAgent>('babesia');
  const [tap, setTap] = useState<string | null>('MA');
  const inSet = (st: string) => (BABESIA_STATES as readonly string[]).includes(st);
  const info: Record<MapAgent, { title: string; rule: string; marked: (st: string) => boolean; legend: string; src: string[] }> = {
    babesia: {
      title: 'Babesia: regional year-round nucleic acid testing',
      rule: 'Every donation collected in these 14 states and the District of Columbia is tested year-round with a licensed nucleic acid test, or the platelets and plasma are pathogen reduced. A reactive donor is deferred at least 2 years and may be requalified.',
      marked: inSet,
      legend: 'tested year-round',
      src: ['do-babesia'],
    },
    wnv: {
      title: 'West Nile virus: national, with a local switch',
      rule: 'Screening is year-round everywhere. Each establishment validates its own definition of high local activity and its own threshold, then moves from minipool to individual donation testing within 48 hours of reaching it, reverting when activity subsides. There is no national trigger. A reactive donor is deferred 120 days.',
      marked: () => true,
      legend: 'year-round screening',
      src: ['do-wnv'],
    },
    chagas: {
      title: 'Chagas: once per donor, everywhere',
      rule: 'One-time antibody testing of each donor, nationally. A non-reactive donor is never tested again. A positive or indeterminate supplemental test defers permanently; a negative one opens reentry after at least 6 months.',
      marked: () => true,
      legend: 'one-time testing',
      src: ['do-chagas'],
    },
    malaria: {
      title: 'Malaria: no licensed test, so deferral only',
      rule: 'No licensed donor screening test exists in the United States, which is why 21 CFR 610.40(a)(3) does not require testing. Risk is managed by deferral: 3 months after travel, 3 years for a former resident or a history of malaria. A January 2025 draft would replace this with licensed nucleic acid testing.',
      marked: () => false,
      legend: 'no state is tested',
      src: ['do-malaria22', 'do-malaria25', 'do-cfr61040'],
    },
  };
  const cur = info[agent];

  return (
    <Frame id="tti-map" title="Which agent is tested where" sub="A tile map of the United States. Tap a tile to see whether a donation collected there is screened for the selected agent." src={['do-babesia', 'do-wnv', 'do-chagas', 'do-malaria22']}>
      <Segmented value={agent} options={[{ v: 'babesia', l: 'Babesia' }, { v: 'wnv', l: 'West Nile' }, { v: 'chagas', l: 'Chagas' }, { v: 'malaria', l: 'Malaria' }]} onChange={setAgent} label="Agent" />
      <div className="mt-3">
        <svg viewBox="0 0 268 200" className="h-auto w-full" role="img" aria-label={`Tile map of the United States showing where donations are screened for ${agent}`}>
          <title>{`${cur.title}: ${cur.legend}`}</title>
          {MAP_ROWS.map((row) =>
            row.cells.map((st, cx) => {
              if (!st) return null;
              const x = 4 + cx * 24;
              const y = 4 + row.y * 24;
              const on = cur.marked(st);
              const sel = tap === st;
              return (
                <g key={`${st}`} role="button" tabIndex={0} aria-label={`${st}: ${on ? 'screened' : 'not screened'}`}
                  onClick={() => setTap(st)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setTap(st); } }}
                  style={{ cursor: 'pointer' }}>
                  <rect x={x} y={y} width={21} height={21} rx={4}
                    fill={on ? `hsl(${HUE.test} 65% 45% / ${agent === 'babesia' ? 0.85 : 0.45})` : 'currentColor'}
                    fillOpacity={on ? undefined : 0.08}
                    stroke={sel ? 'currentColor' : 'none'} strokeWidth={sel ? 2 : 0} />
                  <text x={x + 10.5} y={y + 14} textAnchor="middle" fontSize={8} fontWeight={on ? 700 : 400} fill={on ? 'white' : 'currentColor'} opacity={on ? 1 : 0.75} pointerEvents="none">{st}</text>
                </g>
              );
            }),
          )}
        </svg>
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><svg width="12" height="12" aria-hidden><rect width="12" height="12" rx="3" fill={`hsl(${HUE.test} 65% 45%)`} /></svg>{cur.legend}</span>
          <span>Tiles are a schematic layout, not a geographic projection.</span>
        </div>
      </div>
      {tap && (
        <div className="mt-2" aria-live="polite">
          <Verdict tone={cur.marked(tap) ? 'ok' : 'warn'} title={`${tap}: ${cur.marked(tap) ? 'screened' : 'not screened for this agent'}`}>
            {agent === 'babesia' && !inSet(tap) ? 'Outside the 14 states and DC, donations are not Babesia tested. A donor who reports a past positive Babesia test here is deferred indefinitely or for at least 2 years, because there is no test to clear them on the day.' : cur.rule}
          </Verdict>
        </div>
      )}
      <div className="mt-2 rounded-xl bg-muted/60 p-3 text-sm">
        <div className="font-semibold">{cur.title}</div>
        <p className="mt-1 text-muted-foreground">{cur.rule}</p>
      </div>
    </Frame>
  );
}

/* ═══════════════════════ 7. reactive result pathway ═══════════════════════ */

function ReactiveResult() {
  return (
    <Tree
      id="reactive-result"
      title="A repeat reactive donor, step by step"
      sub="One reactive screening test, five separate decisions: the unit, the donor, the supplemental test, reentry and look-back."
      src={['do-chagas', 'do-cfr61040', 'do-cfr606171', 'do-babesia']}
      start="q1"
      nodes={{
        q1: {
          q: 'The initial screening test is reactive. What happens before anything else?',
          help: 'The sample is retested in duplicate from the same specimen.',
          options: [
            { label: 'Repeat the test in duplicate and quarantine every component', next: 'q2' },
            { label: 'Release the components while the repeat is pending', result: { tone: 'stop', title: 'No. The unit comes off the shelf first.', body: 'A reactive result that turns out to be false costs a donor visit. A released reactive unit cannot be recovered. Quarantine, then investigate.', src: ['do-cfr61040'] } },
            { label: 'Notify the donor of a positive result', result: { tone: 'stop', title: 'Too early, and it is the harm this pathway exists to prevent.', body: 'At a prevalence of a few per 100,000 most initially reactive results are false. Counselling waits for the supplemental test, and then says three things: the screen was reactive, the supplemental test says you are not infected, here is the reentry route.', src: ['do-chagas'] } },
          ],
        },
        q2: {
          q: 'Both repeats are reactive, so this is a repeat reactive donation. What is the status of the donor and the unit?',
          options: [
            { label: 'Unit not released; donor deferred under 21 CFR 610.41(a)', next: 'q3' },
            { label: 'Donor deferred only if the supplemental test is positive', result: { tone: 'warn', title: 'The deferral does not wait for the supplemental test.', body: 'A repeat reactive donor is deferred on the screening result. What the supplemental test decides is whether the deferral becomes permanent or opens into reentry.', src: ['do-cfr61040', 'do-chagas'] } },
            { label: 'Unit may be used for plasma fractionation', result: { tone: 'warn', title: 'Only in the specific case 610.40(h) allows.', body: 'An anti-HBc reactive donation that is otherwise non-reactive may go to plasma derivatives without prior FDA approval. That is a narrow exception, not a general route for reactive units.', src: ['do-cfr61040'] } },
          ],
        },
        q3: {
          q: 'The licensed supplemental test is run. Which result are you looking at?',
          options: [
            { label: 'Positive or indeterminate', next: 'q4pos' },
            { label: 'Negative', next: 'q4neg' },
          ],
        },
        q4pos: {
          q: 'Supplemental test positive. What follows for the donor and for the previous donations?',
          options: [
            { label: 'Permanent deferral, counselling, and look-back on previous donations', result: { tone: 'stop', title: 'Right: permanent deferral plus look-back', body: 'For Chagas, a positive or indeterminate supplemental test means permanent deferral. Look-back traces previous donations back from the last negative, quarantines anything in inventory, notifies consignees and arranges recipient testing. Because a component was distributed, a biological product deviation report goes to FDA no later than 45 calendar days from the information arriving.', src: ['do-chagas', 'do-cfr606171'] } },
            { label: 'Permanent deferral only; previous donations were negative so no trace is needed', result: { tone: 'stop', title: 'The previous donations are exactly what look-back is for.', body: 'A donation drawn inside the window period tests negative and still transmits. Trace back from the last negative donation.', src: ['do-cfr606171'] } },
            { label: 'Two-year deferral with requalification', result: { tone: 'warn', title: 'That is the Babesia rule, not the Chagas rule.', body: 'A Babesia NAT-reactive donor is deferred at least 2 years and may be requalified. A Chagas donor with a positive supplemental test is deferred permanently.', src: ['do-babesia', 'do-chagas'] } },
          ],
        },
        q4neg: {
          q: 'Supplemental test negative, and the signal-to-cutoff ratio was 1.3. What can the donor be offered?',
          options: [
            { label: 'Reentry after at least 6 months, with two screening tests and a supplemental test on a new sample', result: { tone: 'ok', title: 'Right: the reentry algorithm', body: 'After at least 6 months a new sample is tested by two licensed screening tests, one of them the assay that was originally reactive, plus a licensed supplemental test. All must be negative, and all other eligibility criteria must be met. Later donations then need no further testing for that agent. A ratio of 1.3, just above the cut-off, with a negative supplemental test is the classic false reactive.', src: ['do-chagas'] } },
            { label: 'Immediate reinstatement, since the supplemental test is negative', result: { tone: 'warn', title: 'Not immediate.', body: 'Reentry has a defined interval and a defined test set. A negative supplemental test opens the route; it does not reinstate the donor on the spot.', src: ['do-chagas'] } },
            { label: 'Nothing: a repeat reactive donor can never donate again', result: { tone: 'warn', title: 'Reentry exists precisely because most reactive screens are false.', body: 'Permanently excluding every repeat reactive donor would discard a large number of uninfected people for no gain in safety.', src: ['do-chagas'] } },
          ],
        },
      }}
    />
  );
}

/* ═══════════════════════ 8. bedside check (showpiece) ═══════════════════════ */

interface CheckCase {
  id: string;
  setting: string;
  band: { name: string; dob: string; mrn: string };
  bag: { name: string; dob: string; mrn: string; din: string; group: string; expiry: string; irradiated: boolean };
  tag: { din: string; group: string; patientGroup: string };
  order: { component: string; needsIrradiation: boolean };
  /** field ids that do not match */
  faults: string[];
  consequence: string;
  rate: string;
  src: string[];
}

const CHECK_CASES: CheckCase[] = [
  {
    id: 'c1',
    setting: 'Routine 2-unit transfusion on a medical ward, 14:10.',
    band: { name: 'Ahmed Hassan', dob: '14 Mar 1961', mrn: '884120' },
    bag: { name: 'Ahmed Hassan', dob: '14 Mar 1961', mrn: '884120', din: 'W123426000417', group: 'O RhD positive', expiry: '14 Jul 2026 23:59', irradiated: false },
    tag: { din: 'W123426000417', group: 'O RhD positive', patientGroup: 'O RhD positive' },
    order: { component: 'Red cells, 2 units', needsIrradiation: false },
    faults: [],
    consequence: 'Everything matches. Start the transfusion, run the first 15 minutes slowly and under observation.',
    rate: 'This is what 4046 SHOT reports are measured against: most transfusions are like this one.',
    src: ['do-circular'],
  },
  {
    id: 'c2',
    setting: 'Two patients called Rivera in adjacent bays, 14:00.',
    band: { name: 'Marisa Rivera', dob: '30 Jul 1958', mrn: '884201' },
    bag: { name: 'Maria Rivera', dob: '3 Jul 1958', mrn: '884120', din: 'W123426000502', group: 'O RhD positive', expiry: '20 Jul 2026 23:59', irradiated: false },
    tag: { din: 'W123426000502', group: 'O RhD positive', patientGroup: 'A RhD positive' },
    order: { component: 'Red cells, 1 unit', needsIrradiation: false },
    faults: ['name', 'dob', 'mrn'],
    consequence: 'The wrong patient\u2019s unit. Group O cells into a group A patient would be serologically tolerated, so this error could pass unnoticed while the reciprocal error kills the patient in the next bay.',
    rate: 'There were 5 ABO-incompatible red cell transfusions and 3 ABO-incompatible plasma transfusions in the 2025 SHOT report.',
    src: ['do-shot'],
  },
  {
    id: 'c3',
    setting: 'Theatre recovery, patient drowsy after surgery, 11:20.',
    band: { name: 'Grace Okonjo', dob: '2 Nov 1979', mrn: '771043' },
    bag: { name: 'Grace Okonjo', dob: '2 Nov 1979', mrn: '771043', din: 'W123426000733', group: 'B RhD negative', expiry: '19 Jun 2026 23:59', irradiated: false },
    tag: { din: 'W123426000741', group: 'B RhD negative', patientGroup: 'B RhD negative' },
    order: { component: 'Red cells, 1 unit', needsIrradiation: false },
    faults: ['din'],
    consequence: 'The donation number on the bag is not the number on the compatibility tag. The bag in your hand was not the bag crossmatched and labelled for this patient, whatever the names say.',
    rate: 'Laboratory and component-selection errors are a large share of the 3358 error reports in the 2025 SHOT data.',
    src: ['do-shot', 'do-iccbba'],
  },
  {
    id: 'c4',
    setting: 'Haematology day unit. The patient is on fludarabine, 09:40.',
    band: { name: 'Peter Lindqvist', dob: '7 Jan 1952', mrn: '660918' },
    bag: { name: 'Peter Lindqvist', dob: '7 Jan 1952', mrn: '660918', din: 'W123426001188', group: 'A RhD positive', expiry: '2 Aug 2026 23:59', irradiated: false },
    tag: { din: 'W123426001188', group: 'A RhD positive', patientGroup: 'A RhD positive' },
    order: { component: 'Red cells, irradiated, 1 unit', needsIrradiation: true },
    faults: ['irradiation'],
    consequence: 'Identity, group and donation number all match, and the unit is still wrong: it is not irradiated, and this patient is on a purine analogue. Transfusion-associated graft-versus-host disease is close to uniformly fatal and entirely preventable.',
    rate: 'A missing special requirement is the commonest harm-carrying laboratory error in UK haemovigilance.',
    src: ['do-shot'],
  },
  {
    id: 'c5',
    setting: 'Evening shift, unit collected from the issue refrigerator at 23:30.',
    band: { name: 'Dana Whitfield', dob: '22 Sep 1990', mrn: '905514' },
    bag: { name: 'Dana Whitfield', dob: '22 Sep 1990', mrn: '905514', din: 'W123426001904', group: 'AB RhD positive', expiry: '15 Jun 2026 23:59', irradiated: false },
    tag: { din: 'W123426001904', group: 'AB RhD positive', patientGroup: 'AB RhD positive' },
    order: { component: 'Red cells, 1 unit', needsIrradiation: false },
    faults: ['expiry'],
    consequence: 'The unit expires at 23:59 today. A transfusion must start before the component expires, and this one cannot be started and completed inside that minute. Return it and ask for another.',
    rate: 'Expiry and time-limit breaches sit in the near miss category, a third of all SHOT reports.',
    src: ['do-circular', 'do-shot'],
  },
  {
    id: 'c6',
    setting: 'Obstetric haemorrhage, group O RhD negative emergency units, 03:15.',
    band: { name: 'Lucia Ferraro', dob: '11 Apr 1994', mrn: '812377' },
    bag: { name: 'EMERGENCY STOCK', dob: 'n/a', mrn: 'n/a', din: 'W123426002255', group: 'O RhD negative', expiry: '28 Jul 2026 23:59', irradiated: false },
    tag: { din: 'W123426002255', group: 'O RhD negative', patientGroup: 'unknown, sample in transit' },
    order: { component: 'Emergency group O RhD negative red cells, 2 units', needsIrradiation: false },
    faults: [],
    consequence: 'Emergency uncrossmatched units carry no patient name by design. The check here is the donation number against the issue record and the emergency release documentation, plus the group on the bag. Do not delay for a name that was never on it.',
    rate: 'Emergency issue in major haemorrhage is taught in the massive transfusion domain; the bedside point is that an absent name is expected and a wrong donation number is not.',
    src: ['do-circular'],
  },
];

function BedsideCheck() {
  const [ci, setCi] = useState(0);
  const [seen, setSeen] = useState<string[]>([]);
  const [acted, setActed] = useState<'start' | 'stop' | null>(null);
  const c = CHECK_CASES[clamp(ci, 0, CHECK_CASES.length - 1)];
  const fields: { id: string; label: string; band: string; bag: string }[] = [
    { id: 'name', label: 'Surname and forename', band: c.band.name, bag: c.bag.name },
    { id: 'dob', label: 'Date of birth', band: c.band.dob, bag: c.bag.dob },
    { id: 'mrn', label: 'Identification number', band: c.band.mrn, bag: c.bag.mrn },
    { id: 'din', label: 'Donation identification number', band: c.tag.din, bag: c.bag.din },
    { id: 'group', label: 'ABO and RhD', band: c.tag.patientGroup, bag: c.bag.group },
    { id: 'expiry', label: 'Expiry', band: 'today is 15 Jun 2026', bag: c.bag.expiry },
    { id: 'irradiation', label: 'Special requirement', band: c.order.needsIrradiation ? 'irradiated required' : 'none required', bag: c.bag.irradiated ? 'IRRADIATED label present' : 'no irradiation label' },
  ];
  const isFault = (id: string) => c.faults.includes(id);
  const reset = () => { setSeen([]); setActed(null); };
  const right = acted === (c.faults.length ? 'stop' : 'start');
  const missed = c.faults.filter((f) => !seen.includes(f));

  return (
    <Frame id="bedside-check" title="The bedside check" sub="Tap each line to compare the wristband or the compatibility tag with the bag. Then start the transfusion, or stop it." src={['do-circular', 'do-shot']}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">Scenario {ci + 1} of {CHECK_CASES.length}</span>
        <div className="flex flex-wrap gap-1">
          {CHECK_CASES.map((x, k) => (
            <button key={x.id} type="button" onClick={() => { setCi(k); reset(); }} aria-label={`Scenario ${k + 1}`}
              className={cn('h-6 w-6 rounded-md border text-[10px] font-semibold transition', k === ci ? 'border-primary bg-primary/15' : 'hover:bg-muted')}>{k + 1}</button>
          ))}
        </div>
      </div>
      <p className="rounded-xl bg-muted/60 p-2.5 text-sm">{c.setting}</p>

      {/* drawn wristband and bag */}
      <svg viewBox="0 0 340 150" className="mt-3 h-auto w-full" role="img" aria-label="Wristband and blood bag labels">
        <title>{`Wristband: ${c.band.name}, ${c.band.dob}, ${c.band.mrn}. Bag: ${c.bag.name}, donation ${c.bag.din}, ${c.bag.group}, expires ${c.bag.expiry}`}</title>
        {/* wristband */}
        <path d="M8 44 q-5 26 0 52 h120 v-52 Z" fill="currentColor" opacity={0.07} />
        <rect x={8} y={44} width={120} height={52} rx={6} fill="currentColor" opacity={0.07} />
        <rect x={8} y={44} width={120} height={52} rx={6} fill="none" stroke="currentColor" strokeOpacity={0.3} />
        <text x={14} y={38} fontSize={8} fontWeight={700} fill="currentColor" opacity={0.65}>WRISTBAND</text>
        <text x={14} y={58} fontSize={9} fontWeight={700} fill="currentColor">{c.band.name.slice(0, 20)}</text>
        <text x={14} y={71} fontSize={8} fill="currentColor" opacity={0.8}>{c.band.dob}</text>
        <text x={14} y={84} fontSize={8} fill="currentColor" opacity={0.8}>{`MRN ${c.band.mrn}`}</text>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((k) => (
          <rect key={`bc${k}`} x={88 + k * 3} y={60} width={k % 3 === 0 ? 2 : 1} height={26} fill="currentColor" opacity={0.6} />
        ))}
        {/* bag */}
        <path d="M184 22 h120 a6 6 0 0 1 6 6 v96 a14 14 0 0 1 -14 14 h-104 a14 14 0 0 1 -14 -14 v-96 a6 6 0 0 1 6 -6 Z" fill={`hsl(${HUE.stop} 65% 45% / .14)`} stroke="currentColor" strokeOpacity={0.3} />
        <rect x={214} y={14} width={60} height={10} rx={3} fill="currentColor" opacity={0.25} />
        <rect x={188} y={30} width={112} height={56} rx={4} fill="hsl(0 0% 100% / .8)" className="dark:fill-black/40" stroke="currentColor" strokeOpacity={0.25} />
        <text x={192} y={40} fontSize={7} fontWeight={700} fill="currentColor" opacity={0.65}>COMPATIBILITY LABEL</text>
        <text x={192} y={51} fontSize={8} fontWeight={700} fill="currentColor">{c.bag.name.slice(0, 22)}</text>
        <text x={192} y={61} fontSize={7} fill="currentColor" opacity={0.85}>{`${c.bag.dob}  MRN ${c.bag.mrn}`}</text>
        <text x={192} y={72} fontSize={7} fill="currentColor" opacity={0.85}>{c.bag.din}</text>
        <text x={192} y={82} fontSize={7} fontWeight={700} fill="currentColor">{c.bag.group}</text>
        <text x={192} y={100} fontSize={7} fill="currentColor" opacity={0.8}>{`Expires ${c.bag.expiry}`}</text>
        {c.bag.irradiated && <text x={192} y={112} fontSize={7} fontWeight={700} fill={`hsl(195 70% 42%)`}>IRRADIATED</text>}
        {c.order.needsIrradiation && !c.bag.irradiated && seen.includes('irradiation') && (
          <text x={192} y={112} fontSize={7} fontWeight={700} fill={`hsl(${HUE.stop} 72% 48%)`}>no irradiation label</text>
        )}
        <text x={136} y={73} fontSize={14} fill="currentColor" opacity={0.4}>&harr;</text>
      </svg>

      <div className="mt-2 divide-y rounded-xl border">
        {fields.map((f) => {
          const open = seen.includes(f.id);
          const fault = isFault(f.id);
          return (
            <button key={f.id} type="button" onClick={() => setSeen((s) => (s.includes(f.id) ? s : [...s, f.id]))}
              className={cn('flex w-full items-start gap-2 p-2.5 text-left text-sm transition', !open && 'hover:bg-muted/60', open && (fault ? 'bg-rose-500/10' : 'bg-emerald-500/10'))}>
              <span aria-hidden className="mt-0.5">
                {open ? (fault ? <XCircle className="h-4 w-4 text-rose-500" /> : <CheckCircle2 className="h-4 w-4 text-emerald-500" />) : <span className="block h-4 w-4 rounded-full border" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="font-medium">{f.label}</span>
                {open && (
                  <span className="mt-0.5 block text-xs">
                    <span className="text-muted-foreground">band / tag: </span>{f.band}
                    <span className="text-muted-foreground"> &nbsp;|&nbsp; bag: </span>{f.bag}
                    <span className={cn('ml-1 font-semibold', fault ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400')}>{fault ? 'MISMATCH' : 'match'}</span>
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Button disabled={!!acted} onClick={() => setActed('start')}>Start the transfusion</Button>
        <Button variant="outline" disabled={!!acted} onClick={() => setActed('stop')}>Stop and return the unit</Button>
      </div>

      {acted && (
        <div className="fade-in mt-3 space-y-2" aria-live="polite">
          <Verdict tone={right ? 'ok' : 'stop'} title={right ? (c.faults.length ? 'Right: stop' : 'Right: start') : c.faults.length ? `Wrong: ${c.faults.length} mismatch${c.faults.length === 1 ? '' : 'es'} on this unit` : 'Wrong: this unit was correct'}>
            {c.consequence}
          </Verdict>
          {missed.length > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-2.5 text-sm">
              <div className="flex items-center gap-1.5 font-semibold"><AlertTriangle className="h-4 w-4" /> Not checked before you acted</div>
              <ul className="mt-1 list-inside list-disc text-muted-foreground">
                {missed.map((m) => <li key={m}>{fields.find((f) => f.id === m)?.label}</li>)}
              </ul>
            </div>
          )}
          <p className="text-xs text-muted-foreground">{c.rate}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={reset}><RotateCcw className="h-4 w-4" /> Check again</Button>
            <Button onClick={() => { setCi((k) => (k + 1) % CHECK_CASES.length); reset(); }}>Next scenario</Button>
          </div>
        </div>
      )}
    </Frame>
  );
}

/* ═══════════════════════ 9. the check in order ═══════════════════════ */

function CheckOrderTool() {
  return (
    <Order
      id="check-order"
      title="The check, in order"
      sub="Tap the steps in the sequence they are done at the bedside."
      src={['do-circular', 'do-shot']}
      seed={11}
      steps={[
        { label: 'Confirm consent and the order', detail: 'Consent documented, and the order names the component, the volume or units, the rate and any special requirement.' },
        { label: 'Record baseline observations', detail: 'Temperature, pulse, blood pressure and respiratory rate before anything is spiked, so a change has something to be measured against.' },
        { label: 'Ask the patient to state name and date of birth', detail: 'Stated by the patient, not read to them. Where they cannot answer, the wristband is the source.' },
        { label: 'Compare the wristband with the compatibility label', detail: 'Surname, forename, date of birth and identification number, one at a time.' },
        { label: 'Compare the donation number on the bag with the issue record', detail: 'This is the step that proves the bag in your hand is the bag that was crossmatched for this patient.' },
        { label: 'Check the group, the expiry and any special requirement', detail: 'ABO and RhD against the patient record, expiry date and time, and the irradiated, washed or CMV-negative label the order asked for.' },
        { label: 'Inspect the unit and spike it', detail: 'Leaks, clots, haemolysis, discoloration. Spiking starts the 4-hour clock.' },
        { label: 'Run the first 15 minutes slowly, in the room', detail: 'An acute haemolytic or septic reaction usually declares itself in the first 50 mL.' },
        { label: 'Repeat observations and complete the record', detail: 'Observations during and at the end, then component, donation number, times, volume, who checked, who gave it and the outcome.' },
      ]}
    />
  );
}

/* ═══════════════════════ 10. rate planner ═══════════════════════ */

function RatePlanner() {
  const [mode, setMode] = useState<'adult' | 'paediatric'>('adult');
  const [product, setProduct] = useState<Product>('red cells');
  const [weight, setWeight] = useState(70);
  const [mlPerKg, setMlPerKg] = useState(15);
  const [volume, setVolume] = useState(300);
  const [hours, setHours] = useState(2);
  const [start, setStart] = useState('13:00');
  const [dropFactor, setDropFactor] = useState(10);
  const p = ratePlan({ product, mode, weightKg: weight, mlPerKg, volumeMl: volume, hours, startHHMM: start, dropFactor });
  const frac = clamp(p.hours / BEDSIDE.maxHours, 0, 1.5);

  return (
    <Frame id="rate-planner" title="Rate planner" sub="Volume, rate, drops per minute, the cautious first 15 minutes and the two deadlines." src={['do-circular']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented label="Patient" value={mode} options={[{ v: 'adult', l: 'Adult' }, { v: 'paediatric', l: 'By weight' }]} onChange={setMode} />
        <Segmented label="Component" value={product} options={[{ v: 'red cells', l: 'Red cells' }, { v: 'platelets', l: 'Platelets' }, { v: 'plasma', l: 'Plasma' }, { v: 'cryoprecipitate', l: 'Cryo' }]} onChange={(v) => setProduct(v as Product)} />
        {mode === 'paediatric' ? (
          <>
            <Slider label="Weight" value={weight} min={1} max={60} step={0.1} unit=" kg" onChange={setWeight} accent={`hsl(${HUE.bed} 70% 40%)`} />
            <Slider label="Dose" value={mlPerKg} min={5} max={20} unit=" mL/kg" onChange={setMlPerKg} accent={`hsl(${HUE.bed} 70% 40%)`} hint={`${round(mlPerKg * weight, 0)} mL in total`} />
          </>
        ) : (
          <Slider label="Volume" value={volume} min={50} max={600} step={5} unit=" mL" onChange={setVolume} accent={`hsl(${HUE.bed} 70% 40%)`} />
        )}
        <Slider label="Duration" value={hours} min={0.5} max={6} step={0.25} unit=" h" onChange={setHours} accent={`hsl(${HUE.warn} 80% 45%)`} />
        <label className="block text-sm">
          <span className="font-medium">Time the container was entered</span>
          <input type="time" value={start} onChange={(e) => setStart(e.target.value || '13:00')} className="mt-1 w-full rounded-xl border bg-background p-2 text-sm" aria-label="Time the container was entered" />
        </label>
        <Segmented label="Administration set" value={String(dropFactor)} options={[{ v: '10', l: '10 drops/mL' }, { v: '15', l: '15 drops/mL' }, { v: '20', l: '20 drops/mL' }, { v: '60', l: '60 (micro)' }]} onChange={(v) => setDropFactor(Number(v))} />
      </div>
      <Presets
        label="Scenarios"
        items={[
          { l: 'Adult, 1 unit over 2 h', v: { m: 'adult' as const, w: 70, k: 15, vol: 300, h: 2, df: 10 } },
          { l: 'Heart failure, 1 unit over 4 h', v: { m: 'adult' as const, w: 70, k: 15, vol: 300, h: 4, df: 10 } },
          { l: 'Neonate 3.2 kg, 15 mL/kg', v: { m: 'paediatric' as const, w: 3.2, k: 15, vol: 300, h: 3, df: 60 } },
          { l: 'Child 18 kg, 10 mL/kg', v: { m: 'paediatric' as const, w: 18, k: 10, vol: 300, h: 3, df: 60 } },
          { l: 'Six-hour order', v: { m: 'adult' as const, w: 70, k: 15, vol: 300, h: 6, df: 10 } },
        ]}
        onPick={(v) => { setMode(v.m); setWeight(v.w); setMlPerKg(v.k); setVolume(v.vol); setHours(v.h); setDropFactor(v.df); }}
      />

      <div className="mt-3 grid gap-2 sm:grid-cols-4">
        <Stat label="Volume" value={`${p.volumeMl} mL`} />
        <Stat label="Rate" value={`${p.mlPerHour} mL/h`} />
        <Stat label="Drops per minute" value={p.dropsPerMin} />
        <Stat label="Finishes" value={p.endHHMM} tone={p.overFourHours ? `hsl(${HUE.stop} 72% 48%)` : undefined} />
      </div>

      <div className="mt-3">
        <svg viewBox="0 0 340 92" className="h-auto w-full" role="img" aria-label="Timeline from spiking to the four-hour limit">
          <title>{`Spiked at ${start}; planned finish ${p.endHHMM}; four-hour limit at ${p.mustFinishHHMM}`}</title>
          <rect x={16} y={34} width={300} height={16} rx={8} fill="currentColor" opacity={0.1} />
          <rect x={16} y={34} width={Math.min(300, 300 * frac)} height={16} rx={8} fill={p.overFourHours ? `hsl(${HUE.stop} 70% 48% / .75)` : `hsl(${HUE.bed} 65% 42% / .8)`} />
          <line x1={16} x2={16} y1={26} y2={58} stroke="currentColor" strokeWidth={1.5} />
          <line x1={316} x2={316} y1={26} y2={58} stroke={`hsl(${HUE.stop} 72% 48%)`} strokeWidth={2} />
          <text x={16} y={22} fontSize={8} textAnchor="start" fill="currentColor">{`spiked ${start}`}</text>
          <text x={316} y={22} fontSize={8} textAnchor="end" fill={`hsl(${HUE.stop} 72% 45%)`}>{`4-hour limit ${p.mustFinishHHMM}`}</text>
          <text x={Math.min(312, 16 + 300 * frac)} y={70} fontSize={8} textAnchor={frac > 0.8 ? 'end' : 'middle'} fill="currentColor">{`finish ${p.endHHMM}`}</text>
          <rect x={16} y={34} width={Math.max(2, (300 * 0.25) / BEDSIDE.maxHours)} height={16} fill="currentColor" opacity={0.35} />
          <text x={16 + 300 * 0.0625} y={84} fontSize={7} textAnchor="middle" fill="currentColor" opacity={0.7}>first 15 min</text>
        </svg>
      </div>

      <div className="mt-2 space-y-2">
        <Verdict tone={p.overFourHours ? 'stop' : 'ok'} title={p.overFourHours ? `Over the limit by ${round((p.hours - BEDSIDE.maxHours) * 60, 0)} minutes` : 'Inside the 4-hour limit'}>
          {p.note}
        </Verdict>
        <div className="rounded-xl bg-muted/60 p-3 text-sm">
          <div className="font-semibold">The arithmetic</div>
          <div className="mt-1 font-mono text-xs leading-relaxed">
            {mode === 'paediatric' ? <>volume = {mlPerKg} mL/kg &times; {weight} kg = {p.volumeMl} mL<br /></> : null}
            rate = {p.volumeMl} mL / {p.hours} h = {p.mlPerHour} mL/h<br />
            drops = {p.mlPerHour} mL/h &times; {dropFactor} drops/mL / 60 = {p.dropsPerMin} drops/min<br />
            first 15 min at {p.firstFifteenRate} mL/h delivers {p.firstFifteenMl} mL
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Drop factor is a property of the administration set, printed on its packet: 10 to 20 drops/mL for a standard blood set, 60 for a paediatric microdrip. The first 15 minutes are run slowly because an acute haemolytic or septic reaction usually declares itself in the first 50 mL.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ═══════════════════════ 11. line lab ═══════════════════════ */

function LineLab() {
  const [fluid, setFluid] = useState<LineFluid>('saline');
  const [gauge, setGauge] = useState(20);
  const [warmer, setWarmer] = useState(37);
  const [pressure, setPressure] = useState(0);
  const r = lineResult({ fluid, gauge, warmerC: warmer, pressureMmHg: pressure, product: 'red cells' });
  const h = clamp(r.haemolysis, 0, 1);

  return (
    <Frame id="line-lab" title="The line, and what reaches the tube" sub="Set the co-infused fluid, the cannula, the warmer and the pressure. The drawn tube shows what the supernatant would look like." src={['do-circular']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented label="Fluid in the same line" value={fluid} options={[{ v: 'none', l: 'Nothing' }, { v: 'saline', l: '0.9% saline' }, { v: 'lactated-ringer', l: "Lactated Ringer's" }, { v: 'dextrose5', l: '5% dextrose' }]} onChange={(v) => setFluid(v as LineFluid)} />
        <Slider label="Cannula" value={gauge} min={14} max={26} step={2} unit=" G" onChange={setGauge} accent={`hsl(${HUE.bed} 70% 40%)`} hint="higher number, narrower lumen" />
        <Slider label="Blood warmer" value={warmer} min={20} max={48} unit=" °C" onChange={setWarmer} accent={`hsl(${HUE.warn} 80% 45%)`} hint="red cells haemolyse above about 42 °C" />
        <Slider label="Pressure device" value={pressure} min={0} max={400} step={10} unit=" mmHg" onChange={setPressure} accent={`hsl(${HUE.stop} 70% 45%)`} hint="limit 300 mmHg, applied evenly over the whole bag" />
      </div>
      <Presets
        label="Try"
        items={[
          { l: 'Correct set-up', v: { f: 'saline' as LineFluid, g: 20, w: 37, p: 0 } },
          { l: "Lactated Ringer's", v: { f: 'lactated-ringer' as LineFluid, g: 18, w: 37, p: 0 } },
          { l: '5% dextrose', v: { f: 'dextrose5' as LineFluid, g: 18, w: 37, p: 0 } },
          { l: 'Warmer at 45 °C', v: { f: 'saline' as LineFluid, g: 18, w: 45, p: 0 } },
          { l: '26 G under pressure', v: { f: 'saline' as LineFluid, g: 26, w: 37, p: 350 } },
          { l: 'Neonatal 24 G, gravity', v: { f: 'saline' as LineFluid, g: 24, w: 37, p: 0 } },
        ]}
        onPick={(v) => { setFluid(v.f); setGauge(v.g); setWarmer(v.w); setPressure(v.p); }}
      />

      <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)]">
        <svg viewBox="0 0 110 180" className="h-auto w-full max-w-[9rem]" role="img" aria-label={`Centrifuged tube: haemolysis index ${h.toFixed(2)}`}>
          <title>{`Centrifuged sample after this line set-up. Haemolysis index ${h.toFixed(2)} on a 0 to 1 teaching scale; ${r.clot ? 'a clot is present in the filter' : 'no clot'}`}</title>
          <path d="M34 16 h42 v120 a21 21 0 0 1 -42 0 Z" fill="currentColor" opacity={0.05} stroke="currentColor" strokeOpacity={0.3} />
          {/* packed cells */}
          <path d="M34 110 h42 v26 a21 21 0 0 1 -42 0 Z" fill={`hsl(${HUE.stop} 62% ${34 + h * 8}%)`} />
          {/* supernatant, coloured by the haemolysis index */}
          <rect x={34} y={32} width={42} height={78} fill={`hsl(${h > 0.05 ? HUE.stop : 48} ${h > 0.05 ? 70 : 60}% ${h > 0.05 ? 62 - h * 18 : 72}% / ${h > 0.05 ? 0.25 + h * 0.7 : 0.45})`} />
          <rect x={34} y={16} width={42} height={16} fill="currentColor" opacity={0.12} />
          <text x={55} y={28} textAnchor="middle" fontSize={7} fill="currentColor" opacity={0.7}>plasma</text>
          <text x={55} y={126} textAnchor="middle" fontSize={7} fill="white" opacity={0.9}>cells</text>
          <text x={55} y={156} textAnchor="middle" fontSize={8} fontWeight={700} fill="currentColor">{h < 0.05 ? 'clear' : h < 0.2 ? 'faint pink' : h < 0.5 ? 'pink' : 'red'}</text>
          <text x={55} y={168} textAnchor="middle" fontSize={7} fill="currentColor" opacity={0.65}>{`index ${h.toFixed(2)}`}</text>
          {r.clot && <circle cx={55} cy={96} r={7} fill="currentColor" opacity={0.55} />}
          {r.clot && <text x={55} y={99} textAnchor="middle" fontSize={6} fill="white">clot</text>}
        </svg>
        <div className="min-w-0 space-y-2">
          <Verdict tone={r.tone} title={r.title}>{r.why}</Verdict>
          <Row k="Allowed fluid">{BEDSIDE.compatibleFluid}</Row>
          <Row k="Filter">{`${BEDSIDE.filterMinUm} to ${BEDSIDE.filterMaxUm} micron, in every set`}</Row>
          <Row k="Warmer">{warmer <= 42 ? `${warmer} °C: within range for a purpose-built device` : `${warmer} °C: above the safe range`}</Row>
          <Row k="Pressure">{pressure === 0 ? 'Gravity' : pressure <= 300 ? `${pressure} mmHg: within the 300 mmHg limit` : `${pressure} mmHg: above the 300 mmHg limit`}</Row>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">The index is a qualitative 0 to 1 teaching scale, not a measured percentage of lysis. The in vitro literature on rapid co-infusion of lactated Ringer\u2019s finds little visible clotting; the labelled instruction in the Circular is still unambiguous, and the practical answer is a second line.</p>
    </Frame>
  );
}

/* ═══════════════════════ 12. the reporting pyramid (showpiece) ═══════════════════════ */

function ShotPyramid() {
  const [barrierId, setBarrierId] = useState('none');
  const res = useMemo(() => shotPyramid(barrierId), [barrierId]);
  const widthFor = (n: number) => clamp(28 + 268 * Math.log10(Math.max(n, 1) + 1) / Math.log10(SHOT.nearMiss + 1), 24, 296);

  return (
    <Frame id="shot-pyramid" title="The reporting pyramid, and what a barrier removes" sub={`Annual SHOT Report ${SHOT.year}: ${SHOT.total.toLocaleString()} reports analysed. Choose a barrier and see which layer it acts on.`} src={['do-shot']}>
      <label className="block text-sm">
        <span className="font-medium">Barrier in place</span>
        <select value={barrierId} onChange={(e) => setBarrierId(e.target.value)} className="mt-1 w-full rounded-xl border bg-background p-2 text-sm">
          {BARRIERS.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
        </select>
      </label>

      <div className="mt-3">
        <svg viewBox="0 0 330 210" className="h-auto w-full" role="img" aria-label="Pyramid of haemovigilance reports from near misses to deaths">
          <title>{`Near misses ${SHOT.nearMiss}, error reports ${res.layers[1].n}, major morbidity ${res.layers[2].n}, ABO-incompatible red cell transfusions ${res.layers[3].n}, deaths ${res.layers[4].n}`}</title>
          {res.layers.slice().reverse().map((l, k) => {
            const idx = 4 - k;
            const w = widthFor(l.n);
            const y = 8 + k * 39;
            const hue = [HUE.stop, HUE.stop, HUE.warn, HUE.warn, HUE.ok][k];
            return (
              <g key={l.id}>
                <rect x={165 - w / 2} y={y} width={w} height={32} rx={5} fill={`hsl(${hue} 68% 46% / ${0.25 + idx * 0.08})`} stroke={`hsl(${hue} 60% 42% / .55)`} />
                <text x={165} y={y + 14} textAnchor="middle" fontSize={10} fontWeight={700} fill="currentColor">{l.n.toLocaleString()}</text>
                <text x={165} y={y + 26} textAnchor="middle" fontSize={7.5} fill="currentColor" opacity={0.85}>{l.label.length > 46 ? `${l.label.slice(0, 45)}…` : l.label}</text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <Stat label="Error reports" value={res.layers[1].n.toLocaleString()} />
        <Stat label="Reports this barrier removes" value={res.prevented.toLocaleString()} tone={res.prevented ? `hsl(${HUE.ok} 60% 38%)` : undefined} />
        <Stat label="Deaths, all imputability" value={res.layers[4].n} />
      </div>

      <div className="mt-3 space-y-2">
        <Verdict tone={res.barrier.id === 'none' ? 'info' : 'ok'} title={res.barrier.id === 'none' ? 'The pyramid as reported' : `${res.barrier.label}: ${res.barrier.what}`}>
          {res.barrier.note}
        </Verdict>
        <div className="rounded-xl bg-muted/60 p-3 text-sm">
          <div className="font-semibold">What the {SHOT.year} report found</div>
          <ul className="mt-1 space-y-0.5 text-muted-foreground">
            <li>{`${SHOT.total.toLocaleString()} reports analysed, of which ${SHOT.error.toLocaleString()} (${SHOT.errorPct}%) were due to error.`}</li>
            <li>{`${SHOT.nearMiss.toLocaleString()} (${SHOT.nearMissPct}%) were near misses, caught before the patient was reached.`}</li>
            <li>{`${SHOT.majorMorbidity} cases of major morbidity; ${SHOT.aboRedCell} ABO-incompatible red cell and ${SHOT.aboPlasma} ABO-incompatible plasma transfusions.`}</li>
            <li>{`${SHOT.deaths} deaths related to transfusion across all imputability grades, ${SHOT.deathsDefinite} of them definite, following an acute haemolytic reaction.`}</li>
          </ul>
        </div>
        <p className="text-xs text-muted-foreground">The split of error reports between the sample, laboratory and administration steps, and the share each barrier intercepts, are teaching estimates built from the structure of the report rather than figures quoted from it. The five layer counts are the report&rsquo;s own.</p>
      </div>
    </Frame>
  );
}

/* ═══════════════════════ 13. report clock ═══════════════════════ */

function ReportClock() {
  const [id, setId] = useState('fatality');
  const duty = REPORT_DUTIES.find((d) => d.id === id) ?? REPORT_DUTIES[0];
  const dayFor = (text: string) => {
    const m = text.match(/(\d+)\s*(?:calendar\s*)?days?/);
    return m ? Number(m[1]) : null;
  };
  const days = dayFor(duty.written);

  return (
    <Frame id="report-clock" title="Who must be told, and by when" sub="Pick the event. The two FDA clocks are different, and neither is 24 hours." src={['do-cfr606170', 'do-cfr606171', 'do-nhsn', 'do-cfr60721']}>
      <div className="flex flex-wrap gap-1.5">
        {REPORT_DUTIES.map((d) => (
          <button key={d.id} type="button" onClick={() => setId(d.id)}
            className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition', d.id === id ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>
            {d.id === 'fatality' ? 'Transfusion fatality' : d.id === 'donor-fatality' ? 'Donor fatality' : d.id === 'reaction' ? 'Non-fatal reaction' : d.id === 'bpdr' ? 'Product deviation' : d.id === 'nhsn' ? 'Surveillance' : 'Registration'}
          </button>
        ))}
      </div>

      <div className="mt-3 rounded-xl border p-3">
        <div className="text-sm font-semibold">{duty.event}</div>
        <div className="mt-2 divide-y">
          <Row k="Who reports">{duty.who}</Row>
          <Row k="To whom">{duty.toWhom}</Row>
          <Row k="First contact">{duty.initial}</Row>
          <Row k="Written">{duty.written}</Row>
          <Row k="Regulation"><span className="rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium">{duty.reg}</span></Row>
        </div>
      </div>

      <div className="mt-3">
        <svg viewBox="0 0 330 96" className="h-auto w-full" role="img" aria-label={`Timeline for ${duty.event}`}>
          <title>{`${duty.event}: ${duty.initial}; ${duty.written}`}</title>
          <line x1={18} x2={312} y1={54} y2={54} stroke="currentColor" strokeOpacity={0.3} strokeWidth={2} />
          {[0, 7, 15, 30, 45].map((d) => (
            <g key={`t${d}`}>
              <line x1={18 + (d / 45) * 294} x2={18 + (d / 45) * 294} y1={48} y2={60} stroke="currentColor" strokeOpacity={0.3} />
              <text x={18 + (d / 45) * 294} y={74} textAnchor="middle" fontSize={8} fill="currentColor" opacity={0.6}>{`day ${d}`}</text>
            </g>
          ))}
          <circle cx={18} cy={54} r={5} fill={`hsl(${HUE.stop} 70% 48%)`} />
          <text x={18} y={40} textAnchor="start" fontSize={8} fill="currentColor">event</text>
          {days !== null ? (
            <>
              <rect x={18} y={48} width={(days / 45) * 294} height={12} rx={6} fill={`hsl(${HUE.qa} 62% 44% / .35)`} />
              <circle cx={18 + (days / 45) * 294} cy={54} r={5} fill={`hsl(${HUE.qa} 62% 40%)`} />
              <text x={Math.min(308, 18 + (days / 45) * 294)} y={40} textAnchor={days > 30 ? 'end' : 'middle'} fontSize={8} fontWeight={700} fill="currentColor">{`written report, day ${days}`}</text>
            </>
          ) : (
            <text x={165} y={40} textAnchor="middle" fontSize={8} fill="currentColor" opacity={0.7}>no statutory deadline</text>
          )}
          <text x={165} y={90} textAnchor="middle" fontSize={7.5} fill="currentColor" opacity={0.65}>{duty.initial}</text>
        </svg>
      </div>

      {duty.trap && (
        <div className="mt-1">
          <Verdict tone="warn" title="The trap">{duty.trap}</Verdict>
        </div>
      )}

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[20rem] text-left text-sm">
          <thead><tr className="border-b text-xs uppercase tracking-wide text-muted-foreground"><th className="py-1 pr-2">Event</th><th className="py-1 pr-2">Deadline</th><th className="py-1">Regulation</th></tr></thead>
          <tbody>
            <tr className="border-b"><td className="py-1 pr-2">Fatality, first contact</td><td className="py-1 pr-2">as soon as possible</td><td className="py-1">606.170(b)</td></tr>
            <tr className="border-b"><td className="py-1 pr-2">Fatality, written report</td><td className="py-1 pr-2 tabular-nums">7 days</td><td className="py-1">606.170(b)</td></tr>
            <tr className="border-b"><td className="py-1 pr-2">Non-fatal reaction</td><td className="py-1 pr-2">internal record only</td><td className="py-1">606.170(a)</td></tr>
            <tr className="border-b"><td className="py-1 pr-2">Product deviation</td><td className="py-1 pr-2 tabular-nums">45 calendar days</td><td className="py-1">606.171(c)</td></tr>
            <tr><td className="py-1 pr-2">Establishment registration</td><td className="py-1 pr-2">annually, 1 Oct to 31 Dec</td><td className="py-1">607.21</td></tr>
          </tbody>
        </table>
      </div>
    </Frame>
  );
}

/* ═══════════════════════ 14. ISBT 128 label ═══════════════════════ */

const LABEL = { din: 'W123426000417', product: 'E0382V00', group: 'A RhD POSITIVE', expiry: '2026-07-14 23:59' };
const QUIZ: { q: string; options: string[]; answer: number; why: string }[] = [
  { q: 'Which part of W1234 26 000417 is the facility identification number?', options: ['W1234', '26', '000417', '000417 plus the year'], answer: 0, why: 'Five alphanumeric characters issued by ICCBBA. The next two are the year and the last six are the sequence number.' },
  { q: 'How many characters is a donation identification number?', options: ['8', '11', '13', '16'], answer: 2, why: 'Thirteen: 5 for the facility, 2 for the year, 6 for the sequence.' },
  { q: 'In the product code E0382 V 00, what is V?', options: ['The division code', 'The donation type', 'A check character', 'The component class'], answer: 1, why: 'One character for the donation type, such as volunteer, autologous or directed. The two characters after it are the division code.' },
  { q: 'Which quadrant carries the ABO and RhD group?', options: ['Upper left', 'Lower left', 'Upper right', 'Lower right'], answer: 2, why: 'Upper left is the donation number, lower left the product code, upper right the group, lower right the expiry date and time.' },
  { q: 'A paedipack is split into four aliquots from one donation. What distinguishes them on the label?', options: ['A new donation number for each', 'The division code in the product code', 'A suffix on the expiry date', 'A separate ABO label'], answer: 1, why: 'The 2-character division code. The donation number stays the same, which is what keeps every aliquot traceable to the parent unit.' },
];

function Label128() {
  const [quad, setQuad] = useState<'din' | 'product' | 'group' | 'expiry' | null>('din');
  const [qi, setQi] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const d = decodeDin(LABEL.din);
  const p = decodeProductCode(LABEL.product);
  const q = QUIZ[clamp(qi, 0, QUIZ.length - 1)];
  const answer = (k: number) => { if (pick !== null) return; setPick(k); if (k === q.answer) setScore((s) => s + 1); };

  const detail: Record<string, { title: string; rows: [string, string][]; note: string }> = {
    din: {
      title: 'Upper left: donation identification number',
      rows: [['Facility identification number', d.fin], ['Year', `20${d.year}`], ['Sequence number', d.serial]],
      note: d.why,
    },
    product: {
      title: 'Lower left: product code',
      rows: [['Product description code', p.description], ['Donation type', p.donationType], ['Division code', p.division]],
      note: 'Eight characters. The division code distinguishes aliquots split from the same donation, which is why a paedipack keeps its parent donation number.',
    },
    group: {
      title: 'Upper right: ABO and RhD',
      rows: [['Group', LABEL.group]],
      note: 'Printed so that RhD negative is visually distinct from RhD positive, and carried in its own data structure for the scanner.',
    },
    expiry: {
      title: 'Lower right: expiry date and time',
      rows: [['Expires', LABEL.expiry]],
      note: 'ISO 8601 extended format, or day with a three-letter month and year; times on a 24-hour clock. The time matters for a 4-hour thawed or 24-hour washed component.',
    },
  };

  return (
    <Frame id="label-128" title="Reading an ISBT 128 label" sub="Tap a quadrant to decode it, then answer the five questions." src={['do-iccbba']}>
      <svg viewBox="0 0 300 180" className="h-auto w-full" role="img" aria-label="ISBT 128 base label with four quadrants">
        <title>{`ISBT 128 label: donation ${LABEL.din}, product ${LABEL.product}, ${LABEL.group}, expires ${LABEL.expiry}`}</title>
        <rect x={4} y={4} width={292} height={172} rx={6} fill="currentColor" opacity={0.04} stroke="currentColor" strokeOpacity={0.25} />
        <line x1={150} x2={150} y1={4} y2={176} stroke="currentColor" strokeOpacity={0.2} />
        <line x1={4} x2={296} y1={90} y2={90} stroke="currentColor" strokeOpacity={0.2} />
        {([
          ['din', 8, 8, 'DONATION IDENTIFICATION NUMBER', LABEL.din],
          ['group', 154, 8, 'ABO / RhD', LABEL.group],
          ['product', 8, 94, 'PRODUCT CODE', LABEL.product],
          ['expiry', 154, 94, 'EXPIRATION', LABEL.expiry],
        ] as const).map(([id, x, y, head, val]) => {
          const on = quad === id;
          return (
            <g key={id} role="button" tabIndex={0} aria-label={`${head}: ${val}`}
              onClick={() => setQuad(id)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setQuad(id); } }}
              style={{ cursor: 'pointer' }}>
              <rect x={x} y={y} width={138} height={78} rx={4} fill={on ? `hsl(${HUE.qa} 60% 45% / .16)` : 'transparent'} stroke={on ? `hsl(${HUE.qa} 60% 42%)` : 'transparent'} strokeWidth={1.5} />
              <text x={x + 6} y={y + 14} fontSize={6.5} fontWeight={700} fill="currentColor" opacity={0.65}>{head}</text>
              {[...Array(14)].map((_, k) => (
                <rect key={`b${id}${k}`} x={x + 6 + k * 5} y={y + 20} width={k % 3 === 0 ? 2.6 : 1.3} height={22} fill="currentColor" opacity={0.6} />
              ))}
              <text x={x + 6} y={y + 58} fontSize={id === 'group' ? 11 : 9} fontWeight={700} fill="currentColor" fontFamily="monospace">{val}</text>
              {id === 'group' && <text x={x + 6} y={y + 70} fontSize={6.5} fill="currentColor" opacity={0.6}>printed to distinguish RhD negative</text>}
            </g>
          );
        })}
      </svg>

      {quad && (
        <div className="mt-2 rounded-xl border p-3" aria-live="polite">
          <div className="text-sm font-semibold">{detail[quad].title}</div>
          <div className="mt-1 divide-y">
            {detail[quad].rows.map(([k, v]) => <Row key={k} k={k}><span className="font-mono">{v}</span></Row>)}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{detail[quad].note}</p>
        </div>
      )}

      <div className="mt-3 rounded-xl bg-muted/50 p-3">
        <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
          <span>Question {qi + 1} of {QUIZ.length}</span>
          <span className="tabular-nums">{score} right</span>
        </div>
        <div className="text-sm font-medium">{q.q}</div>
        <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
          {q.options.map((o, k) => (
            <button key={o} type="button" disabled={pick !== null} onClick={() => answer(k)}
              className={cn('rounded-xl border p-2 text-left text-sm transition',
                pick === null && 'hover:border-primary hover:bg-primary/5',
                pick !== null && k === q.answer && 'ring-2 ring-emerald-500',
                pick === k && k !== q.answer && 'opacity-80 ring-2 ring-rose-500')}>
              {o}
            </button>
          ))}
        </div>
        {pick !== null && (
          <div className="fade-in mt-2 flex flex-wrap items-center justify-between gap-2 text-sm" aria-live="polite">
            <span className="min-w-0 flex-1 text-muted-foreground">{q.why}</span>
            <Button onClick={() => { setPick(null); setQi((k) => (k + 1) % QUIZ.length); }}>{qi + 1 === QUIZ.length ? 'Start again' : 'Next'}</Button>
          </div>
        )}
      </div>
    </Frame>
  );
}

/* ═══════════════════════ 15. storage guard ═══════════════════════ */

function StorageGuard() {
  const [productId, setProductId] = useState('rbc');
  const [peak, setPeak] = useState(9);
  const [minutes, setMinutes] = useState(20);
  const [pick, setPick] = useState<'keep' | 'quarantine' | 'discard' | null>(null);
  const spec = STORAGE.find((s) => s.id === productId) ?? STORAGE[0];
  const peakMin = spec.lowC - 5;
  const peakMax = spec.highC + 24;
  const peakC = clamp(peak, peakMin, peakMax);
  const points = 16;
  const perPoint = 10;
  const outPoints = clamp(Math.round(minutes / perPoint), 0, points - 2);
  const trace = useMemo(() => {
    const base = (spec.lowC + spec.highC) / 2;
    const arr: number[] = [];
    for (let k = 0; k < points; k++) {
      if (k >= 4 && k < 4 + outPoints) {
        const rise = (k - 3) / Math.max(1, outPoints);
        arr.push(round(spec.highC + (peakC - spec.highC) * Math.min(1, rise + 0.35), 1));
      } else if (k >= 4 + outPoints && k < 6 + outPoints) {
        arr.push(round(spec.highC - 0.4, 1));
      } else {
        arr.push(round(base + ((k % 3) - 1) * 0.3, 1));
      }
    }
    return arr;
  }, [spec, peakC, outPoints]);
  const v = storageVerdict(productId, trace, perPoint);
  const right = pick === v.action;
  const lo = Math.min(spec.lowC - 2, ...trace) - 1;
  const hi = Math.max(spec.highC + 2, peakC) + 1;

  return (
    <Frame id="storage-guard" title="Temperature excursion: keep, quarantine or discard" sub="Set the device, the peak temperature and how long the excursion lasted, read the trace, then decide." src={['do-cfr60015', 'do-30min', 'do-cfr606171']}>
      <Segmented label="Device and product" value={productId} options={STORAGE.map((s) => ({ v: s.id, l: s.product }))} onChange={(x) => {
        const next = STORAGE.find((s) => s.id === x) ?? STORAGE[0];
        setProductId(x);
        setPeak(clamp(peak, next.lowC - 5, next.highC + 24));
        setPick(null);
      }} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Peak temperature" value={peakC} min={peakMin} max={peakMax} step={0.5} unit=" °C" onChange={(x) => { setPeak(clamp(x, peakMin, peakMax)); setPick(null); }} accent={`hsl(${HUE.stop} 70% 45%)`} />
        <Slider label="Minutes out of range" value={minutes} min={0} max={140} step={10} unit=" min" onChange={(x) => { setMinutes(x); setPick(null); }} accent={`hsl(${HUE.warn} 80% 45%)`} />
      </div>
      <Presets
        label="Scenarios"
        items={[
          { l: 'Ward worktop, 20 min', v: { p: 'rbc', t: 9, m: 20 } },
          { l: 'Ward worktop, 90 min', v: { p: 'rbc', t: 15, m: 90 } },
          { l: 'Refrigerator door ajar', v: { p: 'rbc', t: 12.5, m: 60 } },
          { l: 'Platelet incubator warm', v: { p: 'plt', t: 32, m: 60 } },
          { l: 'Plasma freezer failure', v: { p: 'ffp', t: -11, m: 120 } },
        ]}
        onPick={(x) => { setProductId(x.p); setPeak(x.t); setMinutes(x.m); setPick(null); }}
      />

      <div className="mt-3">
        <Plot w={360} h={200} x={[0, (points - 1) * perPoint]} y={[lo, hi]} xLabel="Minutes" yLabel="°C" xTicks={[0, 40, 80, 120, 150]} yTicks={[spec.lowC, spec.highC, round((spec.lowC + spec.highC) / 2, 0), round(hi - 1, 0)].filter((x, i, arr) => arr.indexOf(x) === i).sort((a, b) => a - b)} title={`${spec.product} temperature trace with an excursion to ${v.peakC} °C`}>
          {(sx, sy) => (
            <g>
              <rect x={sx(0)} y={sy(spec.highC)} width={sx((points - 1) * perPoint) - sx(0)} height={Math.max(0, sy(spec.lowC) - sy(spec.highC))} fill={`hsl(${HUE.ok} 60% 45% / .12)`} />
              <line x1={sx(0)} x2={sx((points - 1) * perPoint)} y1={sy(spec.highC)} y2={sy(spec.highC)} stroke={`hsl(${HUE.ok} 60% 38%)`} strokeDasharray="4 3" />
              <line x1={sx(0)} x2={sx((points - 1) * perPoint)} y1={sy(spec.lowC)} y2={sy(spec.lowC)} stroke={`hsl(${HUE.ok} 60% 38%)`} strokeDasharray="4 3" />
              {productId === 'rbc' && (
                <>
                  <line x1={sx(0)} x2={sx((points - 1) * perPoint)} y1={sy(spec.transitHighC)} y2={sy(spec.transitHighC)} stroke={`hsl(${HUE.warn} 80% 45%)`} strokeDasharray="2 3" />
                  <text x={sx((points - 1) * perPoint) - 2} y={sy(spec.transitHighC) - 3} textAnchor="end" fontSize={8} fill={`hsl(${HUE.warn} 80% 38%)`}>transit limit 10 °C</text>
                </>
              )}
              <path d={pathOf(trace.map((t, k) => [k * perPoint, t] as [number, number]), sx, sy)} fill="none" stroke={`hsl(${HUE.qa} 60% 42%)`} strokeWidth={2.2} />
              {trace.map((t, k) => (
                <circle key={`pt${k}`} cx={sx(k * perPoint)} cy={sy(t)} r={2.6} fill={t > spec.highC || t < spec.lowC ? `hsl(${HUE.stop} 70% 48%)` : `hsl(${HUE.qa} 60% 42%)`} />
              ))}
              <text x={sx(2)} y={sy(spec.highC) - 4} fontSize={8} fill={`hsl(${HUE.ok} 60% 35%)`}>{`in range ${spec.lowC} to ${spec.highC} °C`}</text>
            </g>
          )}
        </Plot>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <Stat label="Peak" value={`${v.peakC} °C`} tone={v.peakC > spec.highC ? `hsl(${HUE.stop} 70% 45%)` : undefined} />
        <Stat label="Time out of range" value={`${v.minutesOut} min`} />
        <Stat label="Storage range" value={`${spec.lowC} to ${spec.highC} °C`} />
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {([['keep', 'Keep'], ['quarantine', 'Quarantine'], ['discard', 'Discard']] as const).map(([val, label]) => (
          <button key={val} type="button" disabled={!!pick} onClick={() => setPick(val)}
            className={cn('rounded-xl border p-2.5 text-sm font-semibold transition',
              !pick && 'hover:border-primary hover:bg-primary/5',
              pick && val === v.action && 'ring-2 ring-emerald-500',
              pick === val && val !== v.action && 'opacity-80 ring-2 ring-rose-500')}>
            {label}
          </button>
        ))}
      </div>

      {pick && (
        <div className="fade-in mt-3 space-y-2" aria-live="polite">
          <Verdict tone={v.action === 'keep' ? 'ok' : v.action === 'quarantine' ? 'warn' : 'stop'} title={`${right ? 'Right' : 'Not quite'}: ${v.title}`}>
            {v.why}
          </Verdict>
          <Row k="Regulation">{spec.reg}</Row>
          {v.action === 'discard' && <Row k="If it was distributed">A biological product deviation report goes to FDA no later than 45 calendar days from the day the information arrived (21 CFR 606.171(c)).</Row>}
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-muted-foreground" aria-hidden />
            <span className="text-sm text-muted-foreground">Record the trace, the decision and who made it, whichever way it went.</span>
          </div>
          <div className="flex justify-end"><Button variant="outline" onClick={() => setPick(null)}><RotateCcw className="h-4 w-4" /> Decide again</Button></div>
        </div>
      )}
    </Frame>
  );
}

export const TOOLS_DON: Record<string, () => ReactElement> = {
  'donor-desk': () => <DonorDesk />,
  'deferral-clock': () => <DeferralClock />,
  'donor-iron': () => <DonorIron />,
  'window-lab': () => <WindowLab />,
  'residual-risk': () => <ResidualRisk />,
  'tti-map': () => <TtiMap />,
  'reactive-result': () => <ReactiveResult />,
  'bedside-check': () => <BedsideCheck />,
  'check-order': () => <CheckOrderTool />,
  'rate-planner': () => <RatePlanner />,
  'line-lab': () => <LineLab />,
  'shot-pyramid': () => <ShotPyramid />,
  'report-clock': () => <ReportClock />,
  'label-128': () => <Label128 />,
  'storage-guard': () => <StorageGuard />,
};
