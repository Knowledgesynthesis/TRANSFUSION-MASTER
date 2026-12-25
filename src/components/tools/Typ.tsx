/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { ArrowRight, Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { cn } from '@/lib/utils';
import * as T from '@/lib/clinical/typ';
import { Frame, Stat } from './Frame';
import { Tree, type TreeNode } from './Kit';

/* ═════════════ shared drawings ═════════════ */
const RED = 'hsl(355 72% 46%)';
const PLASMA = 'hsl(46 85% 58%)';
const GROUP_HUE: Record<T.Abo, number> = { O: 215, A: 42, B: 325, AB: 160 };
const groupFill = (g: T.Abo, a = 1) => `hsl(${GROUP_HUE[g]} 65% 50% / ${a})`;
const pct = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;
const oneIn = (p: number) => (p > 0 ? `1 in ${Math.round(1 / p).toLocaleString('en-US')}` : 'none');
const fmt = (v: number) => (v >= 100 ? Math.round(v).toLocaleString('en-US') : v >= 10 ? v.toFixed(1) : v.toFixed(2));

const CLUMPS: Record<string, [number, number, number][]> = {
  '4+': [[20, 64, 8.5]],
  '3+': [[15, 64, 5], [25, 62, 5.4], [20, 70, 4]],
  '2+': [[12, 60, 2.9], [19, 58, 2.7], [26, 61, 3], [15, 67, 3], [23, 68, 3], [20, 63, 2.4], [28, 54, 2.2], [13, 53, 2.2]],
  '1+': [[12, 56, 1.6], [17, 52, 1.5], [23, 55, 1.7], [28, 58, 1.5], [14, 63, 1.6], [20, 61, 1.7], [26, 65, 1.6], [18, 69, 1.6], [23, 71, 1.5], [12, 48, 1.4], [27, 48, 1.4], [21, 47, 1.4]],
  'w+': [[15, 58, 1], [22, 62, 1.1], [26, 56, 1], [18, 67, 1.1], [23, 70, 1], [13, 65, 1]],
  mf: [[14, 57, 3], [25, 60, 3.3], [19, 68, 3]],
  '0': [],
};
const CLOUD: Record<string, number> = { '4+': 0.03, '3+': 0.05, '2+': 0.07, '1+': 0.3, 'w+': 0.4, mf: 0.4, '0': 0.5 };

/** Test tube after spin and gentle shake: solid button, clumps or an even suspension. */
function Tube({ rx, label, empty = false }: { rx: T.Rx; label: string; empty?: boolean }) {
  const g = empty ? '' : T.gradeText(rx);
  return (
    <div className="flex min-w-0 flex-col items-center">
      <svg viewBox="0 0 40 84" className="h-20 w-auto sm:h-24" role="img" aria-label={empty ? `${label}: not run` : `${label}: ${g}`}>
        <path d="M6 4 V64 a14 14 0 0 0 28 0 V4" fill="hsl(var(--background))" stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.6} />
        <path d="M4 4 H36" stroke="currentColor" strokeOpacity={0.45} strokeWidth={2} strokeLinecap="round" />
        {!empty && <path d="M7 40 H33 V64 a13 13 0 0 1 -26 0 Z" fill={RED} fillOpacity={CLOUD[g] ?? 0.3} />}
        {!empty && <path d="M7 40 H33" stroke="currentColor" strokeOpacity={0.3} />}
        {!empty && (CLUMPS[g] ?? []).map(([x, y, r], i) => (rx.roul
          ? <g key={i} transform={`rotate(${i * 40} ${x} ${y})`}>{[0, 1, 2, 3].map((k) => <rect key={k} x={x - 3 + k * 1.7} y={y - 1.6} width={1.2} height={3.4} rx={0.5} fill={RED} />)}</g>
          : <circle key={i} cx={x} cy={y} r={r} fill={RED} />))}
      </svg>
      <span className="text-sm font-bold tabular-nums" aria-hidden>{empty ? '–' : g}</span>
      <span className="text-center text-[11px] leading-tight text-muted-foreground">{label}</span>
    </div>
  );
}

/** Gel column after centrifugation: agglutinates are held high, free cells reach the bottom. */
function Gel({ rx, label, empty = false }: { rx: T.Rx; label: string; empty?: boolean }) {
  const g = empty ? '' : T.gradeText(rx);
  const dots = (y0: number, y1: number, n: number, r: number) => Array.from({ length: n }, (_, i) => <circle key={`${y0}-${i}`} cx={14 + ((i * 5 + (i % 3) * 4 + (i % 2) * 3) % 13)} cy={y0 + ((i + 0.5) / n) * (y1 - y0)} r={r} fill={RED} />);
  return (
    <div className="flex min-w-0 flex-col items-center">
      <svg viewBox="0 0 40 84" className="h-20 w-auto sm:h-24" role="img" aria-label={empty ? `${label}: not run` : `${label}: ${g}`}>
        <path d="M4 4 H36 V16 L29 26 V72 a9 8 0 0 1 -18 0 V26 L4 16 Z" fill="hsl(var(--background))" stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.6} />
        <path d="M12 27 H28 V72 a8 7 0 0 1 -16 0 Z" fill="hsl(200 60% 60% / .18)" />
        {(g === '4+' || g === 'mf') && <rect x={12} y={27} width={16} height={5} rx={1.5} fill={RED} />}
        {g === '3+' && <><rect x={12} y={28} width={16} height={4} rx={1.5} fill={RED} />{dots(33, 46, 7, 1.5)}</>}
        {g === '2+' && dots(30, 70, 16, 1.5)}
        {g === '1+' && <>{dots(50, 72, 11, 1.4)}<rect x={13} y={73} width={14} height={2.5} rx={1.2} fill={RED} /></>}
        {g === 'w+' && <>{dots(62, 72, 5, 1.1)}<rect x={12.5} y={73} width={15} height={4} rx={2} fill={RED} /></>}
        {(g === '0' || g === 'mf') && <rect x={12.5} y={72} width={15} height={5.5} rx={2.7} fill={RED} />}
      </svg>
      <span className="text-sm font-bold tabular-nums" aria-hidden>{empty ? '–' : g}</span>
      <span className="text-center text-[11px] leading-tight text-muted-foreground">{label}</span>
    </div>
  );
}

function Choices({ items, onPick, picked, right }: { items: { v: string; l: string }[]; onPick: (v: string) => void; picked: string | null; right: string }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {items.map((o) => (
        <button key={o.v} type="button" disabled={!!picked} onClick={() => onPick(o.v)}
          className={cn('rounded-xl border p-2.5 text-left text-sm transition', !picked && 'hover:border-primary hover:bg-primary/5', picked && o.v === right && 'ring-2 ring-emerald-500', picked === o.v && o.v !== right && 'ring-2 ring-rose-500')}>
          {o.l}{picked && o.v === right && <span className="ml-1 font-semibold"> (right)</span>}
        </button>
      ))}
    </div>
  );
}

/* ═════════════ 1. wbit-sim ═════════════ */
type IdWay = 'state' | 'yes' | 'bed' | 'scan';
type Place = 'bedside' | 'station';
interface Round { want: string; other: string; scene: string; p: T.Abo; w: T.Abo; history: boolean; traps: { yes?: string; bed?: string; station?: string } }
const ROUNDS: Round[] = [
  { want: 'Elena Rivera', other: 'Ellen Reyes', scene: 'Bed 4 on the request. The ward moved two patients after breakfast.', p: 'O', w: 'A', history: false, traps: { bed: 'Bed 4 now holds Ellen Reyes.' } },
  { want: 'James Whitfield', other: 'John Whitley', scene: 'Man of 84 without his hearing aids, in a shared bay.', p: 'B', w: 'O', history: true, traps: { yes: 'He nodded at a name he did not hear.' } },
  { want: 'Baby Boy A Okafor', other: 'Baby Boy B Okafor', scene: 'Twins, day 1, cots side by side. Mother is asleep.', p: 'A', w: 'O', history: false, traps: { bed: 'The cot cards had been swapped at the last feed.', yes: 'The aunt said yes to "Baby Okafor?". There are two.' } },
  { want: 'Ana Duarte', other: 'Rosa Klein', scene: 'Two samples to draw before the operating list starts.', p: 'O', w: 'B', history: false, traps: { station: 'Both tubes went into one pocket and got their labels at the desk, crossed.' } },
  { want: 'Trauma Kilo 27', other: 'Trauma Kilo 28', scene: 'Two unconscious men from one crash, banded on arrival.', p: 'O', w: 'AB', history: false, traps: { bed: 'The trolleys had changed places after the CT scan.', station: 'Two unlabelled tubes on one tray.' } },
  { want: 'Marta Weiss', other: 'Maria Weisz', scene: 'Bed 11, routine sample, talking on the phone.', p: 'A', w: 'A', history: true, traps: { bed: 'Bed 11 is Maria Weisz.', yes: '"Mrs. Weiss?" sounded right to Mrs. Weisz.' } },
];
const FATE: Record<T.Fate, { l: string; hue: number; mark: string }> = {
  caught: { l: 'Caught: group does not match', hue: 145, mark: '✓' },
  silent: { l: 'Silent: same group by chance', hue: 215, mark: '=' },
  'missed-ok': { l: 'Missed, red cells happen to be compatible', hue: 42, mark: '!' },
  'missed-aboi': { l: 'Missed, red cells ABO-incompatible', hue: 350, mark: '✕' },
};

function WardScene({ r, wrong, done }: { r: Round; wrong: boolean; done: boolean }) {
  const person = (x: number, name: string, g: T.Abo, on: boolean) => (
    <g transform={`translate(${x} 0)`}>
      <rect x={0} y={46} width={96} height={30} rx={6} fill="hsl(210 40% 60% / .22)" stroke="currentColor" strokeOpacity={0.3} />
      <circle cx={16} cy={42} r={10} fill="hsl(28 45% 62%)" />
      <rect x={24} y={44} width={64} height={20} rx={8} fill={done ? groupFill(g, 0.35) : 'hsl(200 45% 55% / .35)'} />
      <rect x={62} y={52} width={22} height={7} rx={2} fill="hsl(var(--background))" stroke="currentColor" strokeOpacity={0.5} />
      <path d="M0 76 V86 M96 76 V86" stroke="currentColor" strokeOpacity={0.4} strokeWidth={3} />
      <text x={48} y={99} textAnchor="middle" fontSize={8.5} fill="currentColor">{name}</text>
      {done && <text x={48} y={110} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="currentColor">group {g}</text>}
      {on && <path d="M48 40 C48 16 120 8 156 26" transform={x > 100 ? 'translate(96 0) scale(-1 1)' : undefined} fill="none" stroke={RED} strokeWidth={2} strokeDasharray="4 3" />}
    </g>
  );
  return (
    <svg viewBox="0 0 330 116" className="h-auto w-full" role="img" aria-label={done ? `Tube labelled ${r.want} holds blood of ${wrong ? r.other : r.want}` : `Two patients: ${r.want} and ${r.other}`}>
      {person(4, r.want, r.p, done && !wrong)}
      {person(230, r.other, r.w, done && wrong)}
      <g transform="translate(147 18)">
        <rect x={8} y={0} width={20} height={9} rx={2} fill="hsl(300 45% 50%)" />
        <path d="M10 9 V62 a8 8 0 0 0 16 0 V9 Z" fill="hsl(var(--background))" stroke="currentColor" strokeOpacity={0.5} />
        {done && <path d="M11 24 H25 V62 a7 7 0 0 1 -14 0 Z" fill={RED} fillOpacity={0.85} />}
        <rect x={7} y={32} width={22} height={20} fill="hsl(var(--background))" stroke="currentColor" strokeOpacity={0.5} />
        <path d="M9 37 H27 M9 41 H24 M9 45 H26" stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.2} />
      </g>
      <text x={165} y={102} textAnchor="middle" fontSize={8} fill="currentColor">label: {r.want.split(' ').slice(-2).join(' ')}</text>
    </svg>
  );
}

function WbitSim(): ReactElement {
  const [i, setI] = useState(0);
  const [way, setWay] = useState<IdWay>('bed');
  const [place, setPlace] = useState<Place>('bedside');
  const [second, setSecond] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const [log, setLog] = useState<boolean[]>([]);
  const r = ROUNDS[Math.min(i, ROUNDS.length - 1)];
  const over = i >= ROUNDS.length;
  const trap = way === 'bed' ? r.traps.bed : way === 'yes' ? r.traps.yes : undefined;
  const stTrap = way !== 'scan' && place === 'station' ? r.traps.station : undefined;
  const wrong = !!(trap || stTrap);
  const fate = T.fateOf(r.p, r.w, r.history, second ? 'separate' : 'none');
  const draw = () => { setDrawn(true); setLog([...log, !wrong]); };

  const [n, setN] = useState<'10000' | '100000' | '1000000'>('100000');
  const [electronic, setElectronic] = useState(false);
  const [always, setAlways] = useState(false);
  const [sec, setSec] = useState<T.SecondSample>('none');
  const [hist, setHist] = useState(50);
  const [run, setRun] = useState(1);
  const [pop, setPop] = useState<'us' | 'nhs'>('us');
  const N = Number(n);
  const set = useMemo<T.WbitSettings>(() => ({ electronic, alwaysBedside: always, second: sec, history: hist / 100, freq: pop === 'us' ? T.FREQ_US_WHITE : T.FREQ_NHS }), [electronic, always, sec, hist, pop]);
  const ev = useMemo(() => T.simulateWbit(N, set, run * 7919 + N), [N, set, run]);
  const ex = useMemo(() => T.expectedWbit(N, set), [N, set]);
  const count = (f: T.Fate) => ev.filter((e) => e.fate === f).length;
  const undetected = ev.length - count('caught');
  const exp: Record<T.Fate, number> = { caught: ex.caught, silent: ex.silent, 'missed-ok': ex.missedOk, 'missed-aboi': ex.missedAboi };

  return (
    <Frame id="wbit-sim" title="Wrong blood in tube: the ward round" sub="Collect six samples your way, then run the same habits on up to a million" src={['ty-kaufman2019', 'ty-shot-wbit2025']}>
      {!over ? (
        <>
          <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground"><span>Collection {i + 1} of {ROUNDS.length}</span><span>{log.filter(Boolean).length} right tubes</span></div>
          <p className="text-sm"><b>Request: {r.want}, type and screen.</b> {r.scene}</p>
          <div className="my-2 rounded-xl bg-muted/50 p-2"><WardScene r={r} wrong={wrong} done={drawn} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <fieldset disabled={drawn} className="min-w-0 space-y-1.5">
              <legend className="mb-1 text-sm font-medium">1. Identify</legend>
              {([['bed', 'Go to the bed on the request'], ['yes', 'Ask "Are you ..., please?"'], ['state', 'Stated name and birth date, against band and request'], ['scan', 'Scan the wristband, print the label there']] as [IdWay, string][]).map(([v, l]) => (
                <button key={v} type="button" aria-pressed={way === v} onClick={() => setWay(v)} className={cn('w-full rounded-lg border px-2.5 py-1.5 text-left text-sm', way === v ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>{l}</button>
              ))}
            </fieldset>
            <fieldset disabled={drawn} className="min-w-0 space-y-1.5">
              <legend className="mb-1 text-sm font-medium">2. Label</legend>
              {([['bedside', 'At the patient\'s side, before leaving'], ['station', 'At the desk, with the other tubes']] as [Place, string][]).map(([v, l]) => (
                <button key={v} type="button" aria-pressed={place === v} disabled={drawn || way === 'scan'} onClick={() => setPlace(v)} className={cn('w-full rounded-lg border px-2.5 py-1.5 text-left text-sm disabled:opacity-60', (way === 'scan' ? v === 'bedside' : place === v) ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>{l}</button>
              ))}
              <Toggle label="Second sample, drawn separately" on={second} onChange={(v) => { if (!drawn) setSecond(v); }} hint="Asked for when no group is on file" />
            </fieldset>
          </div>
          {!drawn ? <Button className="mt-3" onClick={draw}>Draw and send the tube</Button> : (
            <div className="mt-3 space-y-2">
              {!wrong
                ? <Verdict tone="ok" title="Right blood in the tube">{way === 'bed' || way === 'yes' ? 'The shortcut happened to work here. Had the wrong person been in front of you, nothing would have shown it.' : `Your check held. What was waiting here: ${r.traps.bed ?? r.traps.yes ?? r.traps.station}`}</Verdict>
                : <Verdict tone={fate === 'caught' ? 'warn' : 'stop'} title={`Wrong blood in tube: ${FATE[fate].l.toLowerCase()}`}>
                    {trap ?? stTrap} The tube says {r.want} (group {r.p}) and holds blood of {r.other} (group {r.w}).{' '}
                    {fate === 'caught' ? (r.history ? `An earlier record says group ${r.p}, so the laboratory stops and asks for a new sample.` : `The separate second sample types as ${r.p}, so the laboratory stops.`)
                      : fate === 'silent' ? 'Both are the same group, so no ABO check can see it. The antibody screen on file now belongs to someone else.'
                      : fate === 'missed-aboi' ? `No earlier group on file: the laboratory reports ${r.w} and issues ${r.w} red cells to a group ${r.p} patient.`
                      : `No earlier group on file: the laboratory reports ${r.w}. ${r.w} red cells happen to be safe for group ${r.p}, but plasma chosen for group ${r.w} would not be.`}
                  </Verdict>}
              <Button onClick={() => { setI(i + 1); setDrawn(false); }}>{i + 1 === ROUNDS.length ? 'See the round' : 'Next patient'} <ArrowRight className="h-4 w-4" /></Button>
            </div>
          )}
        </>
      ) : (
        <Verdict tone={log.every(Boolean) ? 'ok' : 'warn'} title={`${log.filter(Boolean).length} of ${ROUNDS.length} tubes hold the right blood`}>
          Stated identity against the band, or a scan, plus labelling at the side of the patient beats every trap in this round.
          <div className="mt-2"><Button variant="outline" onClick={() => { setI(0); setLog([]); setDrawn(false); }}><RotateCcw className="h-4 w-4" /> New round</Button></div>
        </Verdict>
      )}

      <div className="mt-5 border-t pt-4">
        <h4 className="font-semibold">Now multiply it</h4>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <Segmented label="Samples" value={n} options={[{ v: '10000', l: '10,000' }, { v: '100000', l: '100,000' }, { v: '1000000', l: '1 million' }]} onChange={setN} />
          <Segmented label="Second sample when no group is on file" value={sec} options={[{ v: 'none', l: 'None' }, { v: 'same', l: 'Same draw' }, { v: 'separate', l: 'Separate draw' }]} onChange={setSec} />
          <Toggle label="Electronic identification" on={electronic} onChange={setElectronic} hint={`Published rate ${electronic ? '1 in 14,606' : 'by hand 1 in 3,046'}`} />
          <Toggle label="Nobody labels away from the patient" on={always && !electronic} onChange={(v) => { if (!electronic) setAlways(v); }} hint={electronic ? 'Already part of printing at the bedside' : 'Removes the 33.8% of reports with this cause'} />
          <Slider label="Patients with an earlier group on file" value={hist} min={0} max={100} step={5} unit="%" onChange={setHist} hint="Your hospital's figure: an assumption, not a published rate" />
          <Segmented label="Group frequencies" value={pop} options={[{ v: 'us', l: 'US white' }, { v: 'nhs', l: 'US nurses cohort' }]} onChange={setPop} />
        </div>
        <div className="mt-3 rounded-xl bg-muted/50 p-3" aria-live="polite">
          <div className="mb-2 text-sm"><b>{ev.length}</b> wrong tubes in {N.toLocaleString('en-US')} samples (expected {fmt(ex.total)}). <b>{undetected}</b> not seen by the laboratory.</div>
          <div className="flex flex-wrap gap-0.5" aria-hidden>
            {ev.slice(0, 360).map((e) => <span key={e.at} title={`Sample ${e.at}: label ${e.patient}, blood ${e.actual}`} className="flex h-4 w-3 items-end justify-center rounded-b-full text-[9px] font-bold leading-[14px] text-white" style={{ background: `hsl(${FATE[e.fate].hue} 62% 42%)` }}>{FATE[e.fate].mark}</span>)}
            {ev.length === 0 && <span className="text-sm text-muted-foreground">No event in this run. Rates this low need many samples to show themselves.</span>}
          </div>
          <table className="mt-3 w-full text-sm">
            <thead><tr className="text-left text-xs text-muted-foreground"><th className="font-medium">What happened</th><th className="text-right font-medium">This run</th><th className="text-right font-medium">Expected</th></tr></thead>
            <tbody>{(Object.keys(FATE) as T.Fate[]).map((f) => (
              <tr key={f} className="border-t"><td className="py-1"><span className="mr-1.5 inline-block w-3 text-center font-bold" style={{ color: `hsl(${FATE[f].hue} 62% 45%)` }}>{FATE[f].mark}</span>{FATE[f].l}</td><td className="text-right tabular-nums">{count(f)}</td><td className="text-right tabular-nums">{fmt(exp[f])}</td></tr>
            ))}</tbody>
          </table>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2"><Button variant="outline" onClick={() => setRun(run + 1)}><RotateCcw className="h-4 w-4" /> Another run</Button></div>
        <p className="mt-2 text-sm text-muted-foreground">
          With these groups a wrong tube holds the same ABO group {pct(T.pSameGroup(set.freq), 0)} of the time and leads to incompatible red cells {pct(T.pWrongIncompatible(set.freq), 0)} of the time. SHOT counted 46.7% in its 2025 reports, where same-group errors are seldom noticed. Two tubes from one draw share the error, so they catch nothing.
        </p>
      </div>
    </Frame>
  );
}

/* ═════════════ 2. label-check ═════════════ */
type F = 'name' | 'dob' | 'mrn' | 'time' | 'by';
interface LabelItem { form: Record<F, string>; tube: Record<F, string>; ok: boolean; bad?: F[]; note?: string; why: string }
const same = (o: Record<F, string>): Pick<LabelItem, 'form' | 'tube'> => ({ form: o, tube: { ...o } });
const LABELS: LabelItem[] = [
  { ...same({ name: 'RIVERA, Elena', dob: '12 Mar 1961', mrn: '4471 0926', time: 'Mon 08:10', by: 'KT' }), ok: true, why: 'Two identifiers agree, letter for letter. Time and collector can be traced.' },
  { form: { name: 'CHEN, Wei', dob: '02 Jul 1978', mrn: '4471 3358', time: 'Mon 08:25', by: 'KT' }, tube: { name: 'CHEN, Wei', dob: '02 Jul 1978', mrn: '4471 3385', time: 'Mon 08:25', by: 'KT' }, ok: false, bad: ['mrn'], why: 'Two digits are swapped. The number may belong to another Wei Chen. Any disagreement means a new sample.' },
  { form: { name: 'HOLT, Peter', dob: '19 Oct 1949', mrn: '4470 1177', time: 'Mon 09:02', by: 'SA' }, tube: { name: '(no label)', dob: '', mrn: '', time: '', by: '' }, ok: false, bad: ['name', 'dob', 'mrn'], note: 'The nurse calls: "It is his, I can come down and label it."', why: 'An unlabelled tube is never labelled later. Nobody can know whose blood it is, however sure the caller sounds.' },
  { ...same({ name: 'TRAUMA KILO 27', dob: 'unknown', mrn: 'E 2027 0088', time: 'Mon 09:40', by: 'RL' }), ok: true, why: 'An emergency alias with its own unique number is a full identity when band, request and tube carry it. Keep it until the visit is over; merging names halfway creates errors.' },
  { form: { name: 'Baby Boy A OKAFOR', dob: '28 Feb 2027', mrn: '4480 5521', time: 'Mon 10:05', by: 'MB' }, tube: { name: 'Baby Boy B OKAFOR', dob: '28 Feb 2027', mrn: '4480 5522', time: 'Mon 10:05', by: 'MB' }, ok: false, bad: ['name', 'mrn'], why: 'Twins share surname and birth date. One letter and one digit are the only signs. New sample from the right baby, taken as a small volume.' },
  { form: { name: 'SANTOS, Maria', dob: '05 May 1990', mrn: '4469 8830', time: 'Mon 10:30', by: 'JD' }, tube: { name: 'SANTOS, Maria', dob: '', mrn: '', time: 'Mon 10:30', by: 'JD' }, ok: false, bad: ['dob', 'mrn'], why: 'One identifier. A label needs two independent ones, and a name is shared by many.' },
  { form: { name: 'BERGMAN, Ida', dob: '14 Jan 1955', mrn: '4471 6604', time: 'Mon 11:00', by: 'KT' }, tube: { name: 'BERGMAN, Ida', dob: '14 Jan 1955', mrn: '4471 6604', time: '', by: '' }, ok: false, bad: ['time', 'by'], note: 'No electronic collection record exists for this tube.', why: 'Without a collection time the 3-day clock has no start, and without a collector nobody can answer for the check. An electronic record would have supplied both.' },
  { ...same({ name: 'O\'BRIEN, Sean', dob: '30 Aug 1938', mrn: '4468 2219', time: 'Mon 11:20', by: 'PW' }), ok: true, note: 'The label is crooked and has a coffee stain, but every character can be read.', why: 'Cosmetic faults are not identity faults. Complete, correct and legible is the test.' },
  { form: { name: 'NGUYEN, Linh', dob: '21 Nov 1984', mrn: '4471 0043', time: 'Wed 14:00', by: 'SA' }, tube: { name: 'NGUYEN, Linh', dob: '21 Nov 1984', mrn: '4471 0043', time: 'Wed 14:00', by: 'SA' }, ok: false, bad: ['time'], note: 'Today is Monday, 5 days later. She had 2 units three weeks ago.', why: 'The identity is right, the plasma is too old. Transfused within 3 months: the sample is good to the end of day 3, which was Saturday.' },
  { form: { name: 'KOWALSKI, Jon', dob: '09 Apr 1966', mrn: '4471 7712', time: 'Mon 12:10', by: 'RL' }, tube: { name: 'KOWALSKI, John', dob: '09 Apr 1966', mrn: '4471 7712', time: 'Mon 12:10', by: 'RL' }, ok: false, bad: ['name'], note: 'The ward says the registration desk always gets it wrong.', why: 'The spelling differs, so the identifiers do not agree. Of rejected samples like this, 1 in 28 (adjusted) held the wrong blood. Recollect, and have registration correct the record.' },
];
const FIELD: Record<F, string> = { name: 'Name', dob: 'Birth date', mrn: 'Number', time: 'Collected', by: 'By' };

function LabelCheck(): ReactElement {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const done = i >= LABELS.length;
  const it = LABELS[Math.min(i, LABELS.length - 1)];
  const card = (title: string, o: Record<F, string>, tube: boolean) => (
    <div className={cn('min-w-0 rounded-xl border p-3', tube ? 'bg-card' : 'bg-muted/50')}>
      <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        {tube && <span aria-hidden className="inline-block h-5 w-2.5 rounded-b-full border" style={{ background: RED, borderTop: '5px solid hsl(300 45% 50%)' }} />}{title}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 font-mono text-[13px]">
        {(Object.keys(FIELD) as F[]).map((f) => (
          <div key={f} className={cn('contents', pick !== null && it.bad?.includes(f) && 'font-bold')}>
            <dt className="text-muted-foreground">{FIELD[f]}</dt>
            <dd className={cn('min-w-0 break-words rounded px-1', pick !== null && it.bad?.includes(f) && 'bg-rose-500/20')}>{o[f] || '(blank)'}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
  return (
    <Frame id="label-check" title="At the receiving bench" sub="Ten tubes arrive. Accept or reject each one" src={['ty-aabb-fund', 'ty-kaufman2019']}>
      {done ? (
        <div className="space-y-3 text-center">
          <div className="text-lg font-semibold">{score} / {LABELS.length} right</div>
          <p className="text-sm text-muted-foreground">Rejecting feels like bureaucracy. In 2,844 rejected samples with minor label errors, 1 in 71 visibly held another person&apos;s blood, 1 in 28 after correcting for chance matches.</p>
          <Button variant="outline" onClick={() => { setI(0); setPick(null); setScore(0); }}><RotateCcw className="h-4 w-4" /> Again</Button>
        </div>
      ) : (
        <>
          <div className="mb-2 flex justify-between text-xs text-muted-foreground"><span>Tube {i + 1} of {LABELS.length}</span><span>{score} right</span></div>
          <div className="grid gap-2 sm:grid-cols-2">{card('Request and wristband', it.form, false)}{card('Tube label', it.tube, true)}</div>
          {it.note && <p className="mt-2 rounded-lg border-l-4 border-amber-500 bg-amber-500/10 px-3 py-2 text-sm">{it.note}</p>}
          {pick === null ? (
            <div className="mt-3 flex gap-2">
              <Button onClick={() => { setPick(true); if (it.ok) setScore(score + 1); }}>Accept</Button>
              <Button variant="outline" onClick={() => { setPick(false); if (!it.ok) setScore(score + 1); }}>Reject and recollect</Button>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              <Verdict tone={pick === it.ok ? 'ok' : 'stop'} title={`${pick === it.ok ? 'Right' : 'No'}: ${it.ok ? 'accept' : 'reject'}`}>{it.why}</Verdict>
              <Button onClick={() => { setI(i + 1); setPick(null); }}>{i + 1 === LABELS.length ? 'Score' : 'Next tube'}</Button>
            </div>
          )}
        </>
      )}
    </Frame>
  );
}

/* ═════════════ 3. sample-clock ═════════════ */
const BASE = '2027-03-01';
const nice = (iso: string) => `${T.weekday(iso)} ${Number(iso.slice(8))} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(iso.slice(5, 7)) - 1]}`;
const CLOCK_PRESETS: { l: string; exp: T.SampleHistory['exposure']; infant: boolean; age: number; policy: '3' | '14' | '30' | '90'; surgery: number; during: boolean }[] = [
  { l: 'Transfused 3 weeks ago', exp: 'transfused', infant: false, age: 30, policy: '30', surgery: 5, during: false },
  { l: 'Pre-admission clinic, never exposed', exp: 'none', infant: false, age: 30, policy: '30', surgery: 21, during: false },
  { l: 'Postpartum day 10', exp: 'pregnant', infant: false, age: 30, policy: '3', surgery: 3, during: false },
  { l: 'Preterm, 20 days old', exp: 'transfused', infant: true, age: 20, policy: '3', surgery: 40, during: false },
];
function SampleClock(): ReactElement {
  const [exp, setExp] = useState<T.SampleHistory['exposure']>('transfused');
  const [infant, setInfant] = useState(false);
  const [clean, setClean] = useState(true);
  const [age, setAge] = useState(30);
  const [policy, setPolicy] = useState<'3' | '14' | '30' | '90'>('30');
  const [offset, setOffset] = useState(3);
  const [surgery, setSurgery] = useState(5);
  const [during, setDuring] = useState(false);
  const drawDay = T.addDays(BASE, offset);
  const opDay = T.addDays(drawDay, surgery);
  const exposure = during && !infant ? 'transfused' : exp;
  const rule = T.sampleRule({ exposure, ageDays: infant ? age : 9999, infantClean: clean, policyDays: Number(policy) });
  const last = T.addDays(drawDay, rule.lastDay);
  const ok = surgery <= rule.lastDay;
  const span = Math.max(surgery, Math.min(rule.lastDay, surgery + 20), 5) + 1.5;
  const X = (d: number) => 14 + (Math.min(d, span) / span) * 322;
  const step = span <= 9 ? 1 : span <= 24 ? 3 : span <= 50 ? 7 : 14;
  const earliest = Math.max(0, surgery - 3);
  return (
    <Frame id="sample-clock" title="Is this sample still good?" sub="History sets the rule, the rule sets the last day" src={['ty-cfr606151', 'ty-aabb-fund', 'ty-michigan', 'ty-bcsh2012']}>
      <div className="mb-3 flex flex-wrap gap-2">{CLOCK_PRESETS.map((p) => <Button key={p.l} variant="soft" className="px-3 py-1.5 text-xs" onClick={() => { setExp(p.exp); setInfant(p.infant); setAge(p.age); setPolicy(p.policy); setSurgery(p.surgery); setDuring(p.during); setClean(true); }}>{p.l}</Button>)}</div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented label="Last 3 months" value={exp} options={[{ v: 'none', l: 'Neither' }, { v: 'transfused', l: 'Transfused' }, { v: 'pregnant', l: 'Pregnant' }, { v: 'unknown', l: 'Not sure' }]} onChange={setExp} />
        <Segmented label="Laboratory policy if never exposed" value={policy} options={[{ v: '3', l: '3 d' }, { v: '14', l: '14 d' }, { v: '30', l: '30 d' }, { v: '90', l: '3 mo' }]} onChange={setPolicy} />
        <Slider label="Collected on" value={offset} min={0} max={13} onChange={setOffset} hint={nice(drawDay)} />
        <Slider label="Transfusion or surgery, days after the draw" value={surgery} min={0} max={60} onChange={setSurgery} hint={nice(opDay)} />
        <Toggle label="Infant under 4 months" on={infant} onChange={setInfant} />
        {infant ? <Toggle label="No antibody in screen, DAT negative" on={clean} onChange={setClean} hint="Maternal antibody or a positive DAT ends the exemption" /> : <Toggle label="Gets red cells the day after this draw" on={during} onChange={setDuring} hint="A new exposure starts the 3-day rule" />}
        {infant && <Slider label="Age on the day of the draw" value={age} min={0} max={119} unit=" d" onChange={setAge} />}
      </div>
      <svg viewBox="0 0 350 96" className="mt-3 h-auto w-full text-muted-foreground" role="img" aria-label={`Sample drawn ${nice(drawDay)}, last usable day ${nice(last)}, planned ${nice(opDay)}`}>
        <rect x={X(0)} y={34} width={Math.max(2, X(rule.lastDay + 1) - X(0))} height={16} rx={4} fill="hsl(150 55% 42%)" fillOpacity={0.35} stroke="hsl(150 55% 42%)" />
        <text x={X(0) + 5} y={45.5} fontSize={9} fill="currentColor">sample usable</text>
        <line x1={14} x2={336} y1={58} y2={58} stroke="currentColor" strokeOpacity={0.5} />
        {Array.from({ length: Math.floor(span / step) + 1 }, (_, k) => k * step).map((d) => (
          <g key={d}><line x1={X(d)} x2={X(d)} y1={55} y2={61} stroke="currentColor" /><text x={X(d) + 1} y={71} textAnchor={d === 0 ? 'start' : 'middle'} fontSize={8} fill="currentColor">{d === 0 ? 'day 0' : d}</text><text x={X(d) + 1} y={81} textAnchor={d === 0 ? 'start' : 'middle'} fontSize={7.5} fill="currentColor">{nice(T.addDays(drawDay, d)).slice(4)}</text></g>
        ))}
        <g className="text-foreground">
          <path d={`M${X(0)} 34 V18`} stroke={RED} strokeWidth={1.5} /><circle cx={X(0)} cy={15} r={4} fill={RED} /><text x={X(0) + 7} y={18} fontSize={9} fill="currentColor">draw</text>
          <path d={`M${X(surgery + 0.4)} 58 V14`} stroke={ok ? 'hsl(150 55% 38%)' : 'hsl(350 70% 50%)'} strokeWidth={2} /><text x={Math.min(300, Math.max(42, X(surgery + 0.4)))} y={10} textAnchor="middle" fontSize={9} fontWeight={700} fill="currentColor">planned {ok ? '(in)' : '(out)'}</text>
        </g>
      </svg>
      <div className="mt-2 space-y-2">
        <Verdict tone={ok ? 'ok' : 'stop'} title={ok ? `Good through ${nice(last)}, 23:59` : `Expired ${nice(last)}, 23:59. Draw again`}>
          <b>{rule.rule}.</b> {rule.why}{!ok && ` Draw the new sample from ${nice(T.addDays(drawDay, earliest))} on, early enough to work up a positive screen.`}
        </Verdict>
        <p className="text-sm text-muted-foreground">The day of the draw is day 0. UK guidance counts 72 hours instead, so the same tube would stop at its collection time on {nice(T.addDays(drawDay, 3))}; Canada allows 96 hours.</p>
      </div>
    </Frame>
  );
}

/* ═════════════ 4. type-bench ═════════════ */
type D3 = 'pos' | 'neg' | 'open';
function TypeBench(): ReactElement {
  const [idx, setIdx] = useState(2);
  const [gel, setGel] = useState<'tube' | 'gel'>('tube');
  const [run, setRun] = useState<T.BaseTest[]>([]);
  const [call, setCall] = useState<T.Call | null>(null);
  const [dCall, setDCall] = useState<D3 | null>(null);
  const [extra, setExtra] = useState<T.ExtraTest[]>([]);
  const [solved, setSolved] = useState<string[]>([]);
  const p = T.PATIENTS[idx];
  const truth = T.callPatient(p);
  const all = run.length === T.BASE_TESTS.length;
  const needs = p.solve.length > 0;
  const found = extra.find((x) => p.solve.includes(x));
  const callOk = call === truth;
  const ctrlBad = T.react(p, 'ctrl').g > 0;
  const dTruth: D3 = ctrlBad ? 'open' : p.d;
  const finished = call !== null && dCall !== null && (!needs || !!found);
  const go = (n: number) => { setIdx(n); setRun([]); setCall(null); setDCall(null); setExtra([]); };
  const V = gel === 'tube' ? Tube : Gel;
  const addExtra = (x: T.ExtraTest) => {
    if (extra.includes(x)) return;
    setExtra([...extra, x]);
    if (p.solve.includes(x) && callOk && !solved.includes(p.id)) setSolved([...solved, p.id]);
  };
  const doCall = (c: T.Call) => { setCall(c); if (!needs && c === truth && !solved.includes(p.id)) setSolved([...solved, p.id]); };
  return (
    <Frame id="type-bench" title="ABO and RhD typing bench" sub="Add, spin, read, call the group. Eleven of the sixteen patients do not add up" src={['ty-clia1271', 'ty-nscc-anom', 'ty-nscc-grade', 'ty-statpearls-disc']}>
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Patient">
        {T.PATIENTS.map((q, k) => <button key={q.id} type="button" aria-pressed={k === idx} aria-label={`Patient ${k + 1}${solved.includes(q.id) ? ', solved' : ''}`} onClick={() => go(k)} className={cn('h-8 w-8 rounded-lg border text-xs font-semibold', k === idx ? 'border-primary bg-primary/15' : 'hover:bg-muted', solved.includes(q.id) && 'ring-1 ring-emerald-500')}>{solved.includes(q.id) ? '✓' : k + 1}</button>)}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0"><div className="font-semibold">{p.name}</div><div className="text-sm text-muted-foreground">{p.brief}</div></div>
        <div className="w-40"><Segmented value={gel} options={[{ v: 'tube', l: 'Tubes' }, { v: 'gel', l: 'Gel' }]} onChange={setGel} /></div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-x-1 gap-y-3 rounded-xl bg-muted/50 p-3 sm:grid-cols-6">
        {T.BASE_TESTS.map((b) => (
          <button key={b.key} type="button" onClick={() => { if (!run.includes(b.key)) setRun([...run, b.key]); }} aria-label={run.includes(b.key) ? `${b.label} done` : `Add ${b.what} to ${b.label} and spin`} className={cn('rounded-lg p-1', !run.includes(b.key) && 'border border-dashed hover:border-primary')}>
            <V rx={T.react(p, b.key)} label={b.label} empty={!run.includes(b.key)} />
            <span className="block text-[10px] text-muted-foreground">{b.what}</span>
          </button>
        ))}
      </div>
      {!all ? <div className="mt-3 flex flex-wrap items-center gap-2"><Button onClick={() => setRun(T.BASE_TESTS.map((b) => b.key))}>Run all six</Button><span className="text-sm text-muted-foreground">or tap one tube at a time</span></div> : (
        <div className="mt-3 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><div className="mb-1 text-sm font-medium">ABO group</div><div className="flex flex-wrap gap-1.5">{([...T.ABOS, 'discrepancy'] as T.Call[]).map((c) => <button key={c} type="button" disabled={call !== null} aria-pressed={call === c} onClick={() => doCall(c)} className={cn('rounded-lg border px-3 py-1.5 text-sm font-medium', call === null && 'hover:border-primary', call !== null && c === truth && 'ring-2 ring-emerald-500', call === c && c !== truth && 'ring-2 ring-rose-500')}>{c === 'discrepancy' ? 'Does not add up' : c}</button>)}</div></div>
            <div><div className="mb-1 text-sm font-medium">RhD</div><div className="flex flex-wrap gap-1.5">{([['pos', 'Positive'], ['neg', 'Negative'], ['open', 'Cannot be read']] as [D3, string][]).map(([v, l]) => <button key={v} type="button" disabled={dCall !== null} aria-pressed={dCall === v} onClick={() => setDCall(v)} className={cn('rounded-lg border px-3 py-1.5 text-sm font-medium', dCall === null && 'hover:border-primary', dCall !== null && v === dTruth && 'ring-2 ring-emerald-500', dCall === v && v !== dTruth && 'ring-2 ring-rose-500')}>{l}</button>)}</div></div>
          </div>
          {call !== null && (
            <Verdict tone={callOk ? 'ok' : 'stop'} title={callOk ? (truth === 'discrepancy' ? 'Right: forward and reverse disagree' : `Right: the pattern reads group ${truth}`) : truth === 'discrepancy' ? 'Look again: the two halves do not agree' : `The pattern reads group ${truth}`}>
              {truth === 'discrepancy' ? 'A clear type needs strong forward reactions, the opposite antibodies in the plasma and a negative control. Report nothing yet, choose a test below.' : 'Forward and reverse are mirror images and the control is negative.'}
              {ctrlBad && ' The control is positive, so no forward result counts, the RhD type included.'}
            </Verdict>
          )}
          {call !== null && needs && (
            <div>
              {p.id === 'p12' && <p className="mb-2 rounded-lg border-l-4 border-amber-500 bg-amber-500/10 px-3 py-2 text-sm">The type is clean, yet every screening cell, all of them group O, reacts 4+. Why?</p>}
              <div className="mb-1 text-sm font-medium">Which test explains it?</div>
              <div className="grid gap-1.5 sm:grid-cols-2">{T.EXTRA_TESTS.map((x) => <button key={x.key} type="button" onClick={() => addExtra(x.key)} aria-pressed={extra.includes(x.key)} className={cn('rounded-lg border px-2.5 py-1.5 text-left text-sm', extra.includes(x.key) ? (p.solve.includes(x.key) ? 'border-emerald-500 bg-emerald-500/10' : 'bg-muted opacity-80') : 'hover:border-primary')}><b>{x.label}</b><span className="block text-xs text-muted-foreground">{x.does}</span></button>)}</div>
            </div>
          )}
          {extra.map((x) => { const e = T.runExtra(p, x); return (
            <div key={x} className="fade-in rounded-xl border p-3">
              <div className="mb-1 text-sm font-semibold">{T.EXTRA_TESTS.find((q) => q.key === x)!.label}</div>
              {e.rows.length > 0 && <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">{e.rows.map((r) => <V key={r.label} rx={r.rx} label={r.label} />)}</div>}
              <p className="mt-1 text-sm">{e.reading}</p>
            </div>); })}
          {finished && (
            <div className="fade-in space-y-2 rounded-xl border-2 border-emerald-500/40 p-3 text-sm" aria-live="polite">
              <div className="text-base font-semibold">{p.truth}</div>
              <p>{p.why}</p>
              <div className="grid gap-2 sm:grid-cols-2"><div className="rounded-lg bg-muted/60 p-2"><div className="text-xs text-muted-foreground">Red cells</div><b>{p.cells}</b></div><div className="rounded-lg bg-muted/60 p-2"><div className="text-xs text-muted-foreground">Plasma and platelets</div><b>{p.plasma}</b></div></div>
              <Button onClick={() => go((idx + 1) % T.PATIENTS.length)}>Next patient <ArrowRight className="h-4 w-4" /></Button>
            </div>
          )}
          {!finished && call !== null && dCall === null && <p className="text-sm text-muted-foreground">Now call the RhD type.</p>}
        </div>
      )}
      <p className="mt-3 text-xs text-muted-foreground">Grades: 4+ one solid clump, 3+ a few large, 2+ many medium, 1+ many small in cloudy fluid, w+ barely visible, mf clumps among free cells, 0 even suspension. In gel the clumps stay high and free cells reach the bottom.</p>
    </Frame>
  );
}

/* ═════════════ 5. discrepancy-tree ═════════════ */
const TREE: Record<string, TreeNode> = {
  start: { q: 'Is the control (or autocontrol) negative?', help: 'The control tube holds patient cells and diluent without antibody.', options: [{ label: 'Negative', next: 'forward' }, { label: 'Positive', next: 'ctrl' }] },
  ctrl: { q: 'What do the clumps look like under the microscope?', options: [
    { label: 'Stacks of coins', result: { tone: 'warn', title: 'Rouleaux', body: 'High protein (myeloma, macroglobulinemia, high fibrinogen) or a colloid. Wash the cells for the forward type; replace plasma with saline for the reverse type. Rouleaux falls apart, true agglutination stays.', src: ['ty-nscc-anom', 'ty-statpearls-disc'] } },
    { label: 'Irregular clumps, worse in the cold', result: { tone: 'warn', title: 'Cold autoagglutinin', body: 'Wash the cells three times with saline at 37 °C and retype. Read the reverse type at 37 °C or with autoadsorbed plasma. If the control is still positive, use the reference laboratory or a genotype.', src: ['ty-nscc-anom', 'ty-statpearls-disc'] } },
    { label: 'Clumps held by jelly, cord sample', result: { tone: 'info', title: 'Wharton jelly', body: 'Wash the cord cells several times, or take a heel-stick or venous sample.', src: ['ty-ualberta-extra', 'ty-statpearls-disc'] } },
  ] },
  forward: { q: 'Which half looks wrong?', options: [{ label: 'Forward: weak or missing', next: 'weakF' }, { label: 'Forward: extra reaction', next: 'extraF' }, { label: 'Forward: mixed field', next: 'mixed' }, { label: 'Reverse: weak or missing', next: 'weakR' }, { label: 'Reverse: extra reaction', next: 'extraR' }] },
  weakF: { q: 'What does the record say?', options: [
    { label: 'Acute leukemia or similar', result: { tone: 'info', title: 'Antigen weakened by disease', body: 'The reverse type and the old record show the real group. Give O red cells or the historical group; plasma by the antigen still on the cells.', src: ['ty-desai2023', 'ty-statpearls-disc'] } },
    { label: 'Healthy, always typed oddly', result: { tone: 'info', title: 'A or B subgroup', body: 'Incubate longer at room temperature, then at 4 °C with O cells and an autocontrol. Adsorption and elution or genotyping proves the antigen. Safe red cells: group O.', src: ['ty-nscc-anom'] } },
  ] },
  extraF: { q: 'Which extra reaction, in whom?', options: [
    { label: 'Weak anti-B in a group A patient with bowel disease or sepsis', result: { tone: 'stop', title: 'Acquired B', body: 'Bacterial deacetylase makes galactosamine from the A sugar; the ES-4 anti-B clone reads it as B. Repeat with another clone. Give A or O red cells, never AB.', src: ['ty-acqb'] } },
    { label: 'Weak anti-A in a healthy group B person', result: { tone: 'info', title: 'B(A) phenotype', body: 'A trace of A made by the B enzyme. Another anti-A clone is negative and the plasma holds strong anti-A. Treat as group B.', src: ['ty-statpearls-disc'] } },
    { label: 'Positive with everything, bacterial infection', result: { tone: 'warn', title: 'Polyagglutination (T activation)', body: 'Neuraminidase uncovers the T antigen, and almost all adult plasma holds anti-T. Monoclonal reagents avoid it. Send to a reference laboratory.', src: ['ty-ualberta-extra'] } },
  ] },
  mixed: { q: 'What happened in the last months?', options: [
    { label: 'Red cells of another group', result: { tone: 'info', title: 'Donor cells among patient cells', body: 'Common after emergency group O. Use the pre-transfusion sample if one exists. Stay with group O red cells until a clean type returns.', src: ['ty-nscc-anom', 'ty-shot-indet'] } },
    { label: 'Stem cell transplant', result: { tone: 'warn', title: 'Changing group', body: 'Choose products that suit recipient and donor, from the written transplant plan. Take the patient off electronic issue.', src: ['ty-shot-indet', 'ty-bcsh2012'] } },
    { label: 'Nothing, a twin', result: { tone: 'info', title: 'Chimera', body: 'Blood vessels shared before birth left two cell lines for life. Separate the populations or genotype.', src: ['ty-nscc-anom', 'ty-statpearls-disc'] } },
  ] },
  weakR: { q: 'How old is the patient?', options: [
    { label: 'Under 4 months', result: { tone: 'ok', title: 'Expected: no reverse type', body: 'Babies make their own antibodies from about 3 to 6 months. What is found earlier came from the mother. Report the forward type.', src: ['ty-cbs2019', 'ty-nscc-anom'] } },
    { label: 'Child or adult', result: { tone: 'info', title: 'Too little antibody', body: 'Hypogammaglobulinemia, chronic lymphocytic leukemia, B-cell drugs, transplant, sometimes great age. Use more plasma, longer incubation, then 4 °C with O cells and an autocontrol. Check first that the tube is from the right patient.', src: ['ty-statpearls-disc', 'ty-nscc-anom'] } },
  ] },
  extraR: { q: 'Do group O cells react as well?', options: [
    { label: 'No, only A1 cells (or AB cells)', result: { tone: 'info', title: 'Anti-A1 in an A2 or A2B person', body: 'Dolichos lectin negative, A2 cells negative. The commonest reason for this pattern. Give A2 or O red cells only if the antibody reacts at 37 °C.', src: ['ty-saboor2020', 'ty-nscc-anom'] } },
    { label: 'Some O cells', result: { tone: 'info', title: 'Cold alloantibody (anti-M, -P1, -Leᵃ, -Leᵇ)', body: 'The A1 or B cell carries the antigen. Identify it on the panel, then repeat the reverse type with antigen-negative cells.', src: ['ty-nscc-anom'] } },
    { label: 'All O cells, strongly, autocontrol negative', result: { tone: 'stop', title: 'Think of Bombay (Oh)', body: 'Test the patient cells with anti-H (Ulex europaeus). If negative, only Bombay or autologous red cells are safe; group O would hemolyze.', src: ['ty-bombay'] } },
  ] },
};
const DiscrepancyTree = () => <Tree id="discrepancy-tree" title="Walk a discrepancy to its cause" sub="Control first, then the half that looks wrong" src={['ty-statpearls-disc', 'ty-nscc-anom']} start="start" nodes={TREE} />;

/* ═════════════ 6. rouleaux-lab ═════════════ */
const FIELDS: { v: T.FieldKind; l: string; why: string }[] = [
  { v: 'rouleaux', l: 'Rouleaux', why: 'Protein between the cells stacks them like coins. No antibody holds them, so saline pulls them apart.' },
  { v: 'aggl', l: 'True agglutination', why: 'IgM bridges antigens on neighboring cells. Neither saline nor 37 °C separates anti-A from A cells.' },
  { v: 'cold', l: 'Cold agglutinate', why: 'IgM that binds in the cold and lets go near body temperature. Saline does nothing, warmth frees the cells.' },
  { v: 'mixed', l: 'Mixed field', why: 'Two populations: one is agglutinated, the other lies free. It stays that way whatever you add.' },
];
const UNKNOWN: T.FieldKind[] = ['aggl', 'rouleaux', 'mixed', 'cold', 'rouleaux', 'aggl', 'cold', 'mixed'];
function RouleauxLab(): ReactElement {
  const [kind, setKind] = useState<T.FieldKind>('rouleaux');
  const [saline, setSaline] = useState(0);
  const [temp, setTemp] = useState(22);
  const [quiz, setQuiz] = useState(false);
  const [q, setQ] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [play, setPlay] = useState(false);
  const raf = useRef(0);
  useEffect(() => {
    if (!play) return;
    let last = performance.now();
    const tick = (t: number) => {
      if (!document.hidden) setSaline((s) => { const n = s + ((t - last) / 1000) * 25; if (n >= 100) { setPlay(false); return 100; } return n; });
      last = t;
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [play]);
  const now = quiz ? UNKNOWN[q % UNKNOWN.length] : kind;
  const cells = useMemo(() => T.field(now, saline, temp, 11 + (quiz ? q : 0)), [now, saline, temp, quiz, q]);
  const d = T.dispersal(now, saline, temp);
  const reset = () => { setSaline(0); setTemp(22); setPlay(false); };
  const state = now === 'mixed' ? 'clumps among free cells' : d > 0.95 ? 'all cells free' : d > 0.3 ? 'coming apart' : 'clumped';
  return (
    <Frame id="rouleaux-lab" title="Under the microscope: is it really agglutination?" sub="Add saline, warm the slide, watch what lets go" src={['ty-nscc-anom', 'ty-nscc-grade']}>
      <div className="flex flex-wrap items-end gap-2">
        {!quiz && <div className="min-w-0 flex-1"><Segmented label="Sample" value={kind} options={FIELDS.map((f) => ({ v: f.v, l: f.l }))} onChange={(v) => { setKind(v); reset(); }} /></div>}
        <Button variant="soft" onClick={() => { setQuiz(!quiz); setPick(null); reset(); }}>{quiz ? 'Back to known samples' : 'Give me unknowns'}</Button>
      </div>
      <svg viewBox="0 0 330 190" className="mt-3 h-auto w-full rounded-xl" role="img" aria-label={`Microscope field: ${state}`}>
        <rect width={330} height={190} rx={12} fill={PLASMA} fillOpacity={0.22 * (1 - saline / 130)} />
        <rect width={330} height={190} rx={12} fill="none" stroke="currentColor" strokeOpacity={0.25} />
        {cells.map((c, i) => (
          <g key={i} transform={`translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${c.rot.toFixed(1)})`}>
            <ellipse rx={9 * c.squash} ry={9} fill={RED} fillOpacity={0.78} stroke="hsl(355 70% 30%)" strokeWidth={0.7} />
            {c.squash > 0.6 && <ellipse rx={3.6 * c.squash} ry={3.6} fill="hsl(var(--background))" fillOpacity={0.45} />}
          </g>
        ))}
      </svg>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Plasma replaced by saline" value={Math.round(saline)} min={0} max={100} unit="%" onChange={(v) => { setPlay(false); setSaline(v); }} />
        <Slider label="Slide temperature" value={temp} min={4} max={37} unit=" °C" onChange={setTemp} />
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => { if (!play && saline >= 100) setSaline(0); setPlay(!play); }}>{play ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Run saline in</>}</Button>
        <Button variant="outline" onClick={() => { setPlay(false); setTemp(temp < 37 ? 37 : 22); }}>{temp < 37 ? 'Warm to 37 °C' : 'Back to 22 °C'}</Button>
      </div>
      <div className="mt-3">
        {!quiz ? <Verdict tone={d > 0.95 ? 'ok' : 'info'} title={`${FIELDS.find((f) => f.v === kind)!.l}: ${state}`}>{FIELDS.find((f) => f.v === kind)!.why}</Verdict> : (
          <>
            <p className="mb-2 text-sm font-medium">Unknown {(q % UNKNOWN.length) + 1}: test it with both controls, then name it.</p>
            <Choices items={FIELDS.map((f) => ({ v: f.v, l: f.l }))} picked={pick} right={now} onPick={setPick} />
            {pick && <div className="mt-2 space-y-2"><Verdict tone={pick === now ? 'ok' : 'stop'} title={pick === now ? 'Right' : `It is ${FIELDS.find((f) => f.v === now)!.l.toLowerCase()}`}>{FIELDS.find((f) => f.v === now)!.why}</Verdict><Button onClick={() => { setQ(q + 1); setPick(null); reset(); }}>Next unknown</Button></div>}
          </>
        )}
      </div>
    </Frame>
  );
}

/* ═════════════ 7. screen-reader ═════════════ */
const PHASES: { v: T.Phase; l: string; hint: string }[] = [
  { v: 'is', l: 'Immediate spin', hint: 'room temperature: IgM' },
  { v: 'warm', l: '37 °C', hint: 'incubation: IgG coats' },
  { v: 'ahg', l: 'Antiglobulin', hint: 'washed, then anti-IgG' },
];
const KIND_WHY: Record<T.ScreenKind, string> = {
  negative: 'No cell reacts at any phase. Antibodies to antigens missing from these three cells, or too weak to see, are not excluded.',
  allo: 'Some cells react, others do not, and the autocontrol is negative: the plasma recognizes an antigen that only some cells carry.',
  'warm-auto': 'All cells and the autocontrol react alike at the antiglobulin phase: IgG against an antigen everybody has, the patient included.',
  'cold-auto': 'All cells and the autocontrol are strongest at immediate spin and fade with warmth: an IgM autoagglutinin.',
  rouleaux: 'Weak stacks at both phases read in the patient plasma, nothing after washing for the antiglobulin phase. Washing removed the protein.',
  cd38: 'All cells react weakly, only at the antiglobulin phase, with a negative autocontrol here: the drug binds CD38 on every reagent cell, while the patient cells have lost most of theirs.',
  high: 'All cells react at the same strength and the autocontrol is negative: an alloantibody to an antigen nearly everybody has except this patient.',
};
const AG_HELP: Record<T.AgStatus, string> = {
  fits: 'Every reacting cell carries it and no silent cell does: this antibody alone could explain the screen.',
  excluded: 'A silent cell carries it (in double dose where dose matters): an antibody would have shown.',
  weakly: 'Only a single-dose cell is silent. A weak antibody could still be missed.',
  open: 'Present only on reacting cells, or on too few of them: it cannot explain everything, but it could hide underneath.',
};
const AG_CLS: Record<T.AgStatus, string> = { fits: 'bg-rose-500/20 border-rose-500 font-bold', open: 'bg-amber-500/20 border-amber-500', weakly: 'bg-sky-500/15 border-sky-500 border-dashed', excluded: 'opacity-50 line-through' };

function ScreenReader(): ReactElement {
  const [n, setN] = useState(0);
  const [phase, setPhase] = useState<T.Phase>('ahg');
  const [seen, setSeen] = useState<T.Phase[]>(['ahg']);
  const [pick, setPick] = useState<T.ScreenKind | null>(null);
  const [score, setScore] = useState([0, 0]);
  const [ag, setAg] = useState<T.Ag | null>(null);
  const s = useMemo(() => T.screenCase(n), [n]);
  const lot = T.LOTS[s.lot];
  const reacts = [0, 1, 2].map((i) => T.cellReacts(s, i));
  const status = (a: T.Ag) => T.agStatus(lot, reacts, a);
  const next = () => { setN((n + 1) % 42); setPick(null); setAg(null); setPhase('ahg'); setSeen(['ahg']); };
  const showPhase = (v: T.Phase) => { setPhase(v); if (!seen.includes(v)) setSeen([...seen, v]); };
  const group = (st: T.AgStatus) => T.SCREEN_AG.filter((a) => status(a) === st);
  return (
    <Frame id="screen-reader" title="Read the antibody screen" sub="Three group O cells, three phases, one autocontrol" src={['ty-cfr660', 'ty-bcsh2012', 'ty-aabb-fund']}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm"><span><b>Patient {(n % T.SCREEN_COUNT) + 1}.</b> {s.hx}</span><span className="text-xs text-muted-foreground">{score[0]} of {score[1]} read right</span></div>
      <Segmented value={phase} options={PHASES.map((p) => ({ v: p.v, l: `${p.l}${seen.includes(p.v) ? '' : ' ?'}` }))} onChange={showPhase} label={`Phase: ${PHASES.find((p) => p.v === phase)!.hint}`} />
      <div className="mt-3 grid grid-cols-4 gap-2 rounded-xl bg-muted/50 p-3">
        {[0, 1, 2, 3].map((i) => <Tube key={i} rx={T.screenGrade(s, i, phase)} label={i < 3 ? `Cell ${lot[i].name} (${lot[i].rh})` : 'Autocontrol'} />)}
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-center text-xs tabular-nums">
          <caption className="pb-1 text-left text-xs text-muted-foreground">Antigram, lot {s.lot + 1}. Bold + = double dose. {pick ? 'Tap an antigen for the reason.' : ''}</caption>
          <thead><tr><th className="p-1 text-left">Cell</th>{T.SCREEN_AG.map((a) => <th key={a} className="p-0.5">{pick ? <button type="button" onClick={() => setAg(a)} aria-label={`${a}: ${status(a)}`} className={cn('w-full rounded border px-0.5 py-1', AG_CLS[status(a)], ag === a && 'ring-2 ring-primary')}>{T.agName(a)}</button> : <span className="px-0.5">{T.agName(a)}</span>}</th>)}<th className="p-1">IS</th><th className="p-1">37</th><th className="p-1">AHG</th></tr></thead>
          <tbody>
            {lot.map((c, i) => <tr key={c.name} className={cn('border-t', reacts[i] && pick && 'bg-rose-500/5')}><th className="p-1 text-left">{c.name}</th>{T.SCREEN_AG.map((a) => <td key={a} className={cn('p-1', T.has(c, a) ? (T.doubleDose(c, a) ? 'font-bold' : '') : 'text-muted-foreground')}>{T.has(c, a) ? '+' : '0'}</td>)}{PHASES.map((p) => <td key={p.v} className="p-1 font-semibold">{seen.includes(p.v) || pick ? T.gradeText(T.screenGrade(s, i, p.v)) : '·'}</td>)}</tr>)}
            <tr className="border-t"><th className="p-1 text-left">Auto</th><td colSpan={18} className="text-left text-muted-foreground">patient cells + patient plasma</td>{PHASES.map((p) => <td key={p.v} className="p-1 font-semibold">{seen.includes(p.v) || pick ? T.gradeText(T.screenGrade(s, 3, p.v)) : '·'}</td>)}</tr>
          </tbody>
        </table>
      </div>
      <div className="mt-3">
        <div className="mb-1 text-sm font-medium">Your reading{seen.length < 3 && !pick ? ' (look at all three phases first)' : ''}</div>
        <Choices items={T.KINDS} picked={pick} right={s.kind} onPick={(v) => { setPick(v as T.ScreenKind); setScore([score[0] + (v === s.kind ? 1 : 0), score[1] + 1]); }} />
      </div>
      {pick && (
        <div className="fade-in mt-3 space-y-3">
          <Verdict tone={pick === s.kind ? 'ok' : 'stop'} title={`${T.KINDS.find((k) => k.v === s.kind)!.l}${s.ab ? ` (made with anti-${T.agName(s.ab)})` : ''}`}>{KIND_WHY[s.kind]}{s.ab === 'E' || s.ab === 'Fya' ? ' Note the weaker grade where the cell carries a single dose.' : ''}</Verdict>
          {s.kind === 'allo' && (
            <div className="rounded-xl border p-3 text-sm">
              <div className="font-semibold">Still possible after three cells</div>
              <p><b>Explains all of it alone:</b> {group('fits').map((a) => `anti-${T.agName(a)}`).join(', ') || 'none'}</p>
              <p><b>Could hide underneath:</b> {group('open').map((a) => `anti-${T.agName(a)}`).join(', ') || 'none'}</p>
              <p><b>Only weakly excluded:</b> {group('weakly').map((a) => `anti-${T.agName(a)}`).join(', ') || 'none'}</p>
              <p className="mt-1 text-muted-foreground">Three cells find an antibody. Naming it takes a panel.</p>
            </div>
          )}
          {ag && <p className="rounded-lg bg-muted/60 px-3 py-2 text-sm" aria-live="polite"><b>Anti-{T.agName(ag)}:</b> {AG_HELP[status(ag)]}</p>}
          <p className="text-sm"><b>Next step.</b> {s.next}</p>
          <Button onClick={next}>Next patient <ArrowRight className="h-4 w-4" /></Button>
        </div>
      )}
    </Frame>
  );
}

/* ═════════════ 8. xm-picker ═════════════ */
const XM: Record<T.XmKind, { name: string; tone: 'ok' | 'info' | 'warn' | 'stop'; how: string; sees: string; misses: string }> = {
  electronic: { name: 'Electronic (computer) crossmatch', tone: 'ok', how: 'The system compares the unit label with two recipient types and blocks a mismatch.', sees: 'ABO incompatibility, as long as both the tube and the label are right.', misses: 'Antibody to a low-prevalence antigen, donor cells with a positive DAT, a wrong label.' },
  is: { name: 'Immediate-spin crossmatch', tone: 'ok', how: 'Patient plasma and donor cells, mixed, spun and read at once.', sees: 'ABO incompatibility by direct agglutination.', misses: 'IgG antibodies. Very weak anti-A or anti-B can slip through; rouleaux and cold antibodies give false alarms.' },
  ahg: { name: 'Antiglobulin (full) crossmatch', tone: 'info', how: 'Immediate spin, 37 °C incubation, wash, anti-IgG.', sees: 'ABO incompatibility and IgG antibodies against this donor.', misses: 'Antibodies too weak to see today, and any new antibody the unit will provoke.' },
  emergency: { name: 'Emergency release first', tone: 'warn', how: 'Issue uncrossmatched units now and finish the tests while they run.', sees: 'Nothing yet.', misses: 'Everything the pending tests would show. A signature from the requesting physician is due, before or after issue.' },
};
const XM_PRESETS: { l: string; v: T.XmInput }[] = [
  { l: 'Elective, clean history', v: { screen: 'neg', history: false, twoTypes: true, computer: true, discrepancy: false, special: false, minutes: 60 } },
  { l: 'Anti-K on record, screen negative', v: { screen: 'neg', history: true, twoTypes: true, computer: true, discrepancy: false, special: false, minutes: 60 } },
  { l: 'Bleeding, screen not started', v: { screen: 'none', history: false, twoTypes: false, computer: true, discrepancy: false, special: false, minutes: 10 } },
  { l: 'First visit, one sample', v: { screen: 'neg', history: false, twoTypes: false, computer: true, discrepancy: false, special: false, minutes: 30 } },
];
function XmPicker(): ReactElement {
  const [v, setV] = useState<T.XmInput>(XM_PRESETS[0].v);
  const up = (o: Partial<T.XmInput>) => setV({ ...v, ...o });
  const r = T.xmPick(v);
  const m = XM[r.kind];
  const bar = [{ k: 'screen', l: 'type and screen', t: v.screen === 'none' ? 45 : 0 }, { k: 'xm', l: XM[r.wanted].name.split(' ')[0].toLowerCase(), t: r.need - (v.screen === 'none' ? 45 : 0) }].filter((b) => b.t > 0);
  const max = Math.max(60, r.need, v.minutes) * 1.05;
  const x = (t: number) => 8 + (t / max) * 324;
  return (
    <Frame id="xm-picker" title="Which crossmatch?" sub="Screen, history, computer and clock decide" src={['ty-fda-cxm2011', 'ty-aabb-fund', 'ty-cfr606151', 'ty-childrens-mn']}>
      <div className="mb-3 flex flex-wrap gap-2">{XM_PRESETS.map((p) => <Button key={p.l} variant="soft" className="px-3 py-1.5 text-xs" onClick={() => setV(p.v)}>{p.l}</Button>)}</div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Segmented label="Antibody screen on a valid sample" value={v.screen} options={[{ v: 'neg', l: 'Negative' }, { v: 'pos', l: 'Positive' }, { v: 'none', l: 'Not done' }]} onChange={(s) => up({ screen: s })} />
        <Slider label="Minutes until blood must run" value={v.minutes} min={0} max={120} step={5} unit=" min" onChange={(t) => up({ minutes: t })} />
        <Toggle label="Significant antibody on record" on={v.history} onChange={(h) => up({ history: h })} />
        <Toggle label="Two ABO determinations agree" on={v.twoTypes} onChange={(h) => up({ twoTypes: h })} />
        <Toggle label="Validated computer system, running" on={v.computer} onChange={(h) => up({ computer: h })} />
        <Toggle label="Open ABO discrepancy" on={v.discrepancy} onChange={(h) => up({ discrepancy: h })} />
        <Toggle label="Transplant or infant rule applies" on={v.special} onChange={(h) => up({ special: h })} hint="ABO-incompatible stem cells, recent mismatched organ, baby with maternal IgG antibody" />
      </div>
      <svg viewBox="0 0 340 62" className="mt-3 h-auto w-full text-foreground" role="img" aria-label={`Testing needs about ${r.need} minutes, ${v.minutes} available`}>
        <line x1={8} x2={332} y1={35} y2={35} stroke="currentColor" strokeOpacity={0.3} />
        {bar.map((b, i) => { const s = i === 0 ? 0 : bar[0].t; return <g key={b.k}><rect x={x(s)} y={16} width={Math.max(3, x(s + b.t) - x(s))} height={18} rx={4} fill={b.k === 'screen' ? 'hsl(200 60% 50%)' : 'hsl(265 50% 55%)'} fillOpacity={0.65} />{x(s + b.t) - x(s) > 70 && <text x={x(s) + 6} y={28.5} fontSize={9.5} fill="currentColor">{b.l}</text>}</g>; })}
        <line x1={x(v.minutes)} x2={x(v.minutes)} y1={8} y2={42} stroke={RED} strokeWidth={2.5} />
        <text x={Math.min(290, Math.max(38, x(v.minutes)))} y={7} fontSize={8.5} textAnchor="middle" fill="currentColor">needed at {v.minutes} min</text>
        <text x={8} y={54} fontSize={9.5} fill="currentColor">tests done after about {r.need} min</text>
      </svg>
      <Verdict tone={m.tone} title={m.name}>{m.how}{r.kind === 'emergency' && ` The right test here is the ${XM[r.wanted].name.toLowerCase()}, and it cannot be ready in time.`}</Verdict>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{r.reasons.map((t) => <li key={t}>{t}</li>)}</ul>
      <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2"><div className="rounded-xl bg-emerald-500/10 p-2.5"><b>Detects.</b> {m.sees}</div><div className="rounded-xl bg-rose-500/10 p-2.5"><b>Misses.</b> {m.misses}</div></div>
      {(v.screen === 'pos' || v.history) && r.kind !== 'emergency' && <p className="mt-2 text-sm">Pick antigen-negative units as well. A compatible antiglobulin crossmatch alone can miss a weak antibody or a single-dose donor cell.</p>}
      <p className="mt-2 text-xs text-muted-foreground">Times: screen with typing 45 min, immediate spin 5 min, full crossmatch 45 min (15 min more when it runs beside a new screen). Rounded from published hospital tables; transport comes on top.</p>
    </Frame>
  );
}

/* ═════════════ 9. emergency-issue ═════════════ */
function Bag({ g, d, kind }: { g: T.Abo; d?: 'pos' | 'neg'; kind: 'cells' | 'plasma' }) {
  return (
    <svg viewBox="0 0 54 76" className="h-20 w-auto shrink-0" role="img" aria-label={`${kind === 'cells' ? 'Red cells' : 'Plasma'} group ${g}${d ? `, RhD-${d === 'pos' ? 'positive' : 'negative'}` : ''}`}>
      <path d="M22 2 h10 v7 h-10 Z" fill="hsl(var(--background))" stroke="currentColor" strokeOpacity={0.5} />
      <path d="M6 12 Q27 5 48 12 V58 Q27 72 6 58 Z" fill={kind === 'cells' ? RED : PLASMA} fillOpacity={0.85} stroke="currentColor" strokeOpacity={0.5} />
      <rect x={10} y={20} width={34} height={30} rx={2} fill="hsl(var(--background))" />
      <text x={27} y={36} textAnchor="middle" fontSize={g === 'AB' ? 15 : 18} fontWeight={800} fill={groupFill(g)}>{g}</text>
      <text x={27} y={46} textAnchor="middle" fontSize={7} fontWeight={700} fill="currentColor">{kind === 'plasma' ? 'plasma' : d === 'pos' ? 'RhD pos' : 'RhD neg'}</text>
      <path d="M20 66 V74 M34 66 V74" stroke="currentColor" strokeOpacity={0.5} strokeWidth={2} />
    </svg>
  );
}
function EmergencyIssue(): ReactElement {
  const [sex, setSex] = useState<'F' | 'M'>('F');
  const [age, setAge] = useState(24);
  const [known, setKnown] = useState<T.EmInput['known']>('none');
  const [group, setGroup] = useState<T.Abo>('A');
  const [dPos, setDPos] = useState(false);
  const [stock, setStock] = useState(true);
  const [t, setT] = useState<'0' | '10' | '20' | '45'>('0');
  const [allo, setAllo] = useState(43);
  const plan = T.emergencyPlan({ sex, age, known, group, dPos, rhNegStock: stock });
  const s = plan.find((p) => String(p.at) === t)!;
  const protect = T.childbearing(sex, age);
  const typed = known === 'sample' || Number(t) >= 10;
  const givesDPos = s.cellD === 'pos';
  const risky = givesDPos && (typed ? !dPos : true);
  const pNeg = typed ? (dPos ? 0 : 1) : 0.17;
  const anti = T.antiDRisk(pNeg, allo / 100);
  return (
    <Frame id="emergency-issue" title="Bleeding now: what leaves the refrigerator?" sub="Set the patient, then move the clock" src={['ty-aabb1902', 'ty-aabb-fund', 'ty-childrens-mn', 'ty-stat2017', 'ty-acs2026', 'ty-redcross']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented label="Sex recorded" value={sex} options={[{ v: 'F', l: 'Female' }, { v: 'M', l: 'Male' }]} onChange={setSex} />
        <Slider label="Age" value={age} min={1} max={90} unit=" y" onChange={setAge} hint={protect ? 'Counts as childbearing potential, now or later' : 'No future pregnancy to protect'} />
        <Segmented label="What is known about the type" value={known} options={[{ v: 'none', l: 'Nothing' }, { v: 'record', l: 'Old record or card' }, { v: 'sample', l: 'Valid screen, negative' }]} onChange={setKnown} />
        <Segmented label="True group (the laboratory will find)" value={group} options={T.ABOS.map((g) => ({ v: g, l: g }))} onChange={setGroup} />
        <Toggle label="Truly RhD-positive" on={dPos} onChange={setDPos} />
        <Toggle label="RhD-negative red cells in stock" on={stock} onChange={setStock} />
      </div>
      <div className="mt-3"><Segmented label="Minutes since the sample reached the laboratory" value={t} options={[{ v: '0', l: '0' }, { v: '10', l: '10' }, { v: '20', l: '20' }, { v: '45', l: '45' }]} onChange={setT} /></div>
      <div className="mt-3 flex items-center gap-3 rounded-xl bg-muted/50 p-3" aria-live="polite">
        <div className="flex shrink-0 gap-2"><Bag g={s.cellGroup} d={s.cellD} kind="cells" /><Bag g={s.plasmaGroup} kind="plasma" /></div>
        <div className="min-w-0 text-sm"><p><b>Red cells:</b> {s.cells}</p><p><b>Plasma:</b> {s.plasma}</p><p className="mt-1 text-muted-foreground">{s.note}</p></div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat label="Acute hemolysis, uncrossmatched" value={Number(t) >= 20 || known === 'sample' ? 'tested' : '0.06%'} />
        <Stat label="RhD-negative patient" value={typed ? (dPos ? 'no' : 'yes') : '17%'} />
        <Stat label="Chance of anti-D" value={risky ? pct(anti) : '0%'} tone={risky && protect ? 'hsl(350 70% 50%)' : undefined} />
      </div>
      {risky && <div className="mt-2"><Slider label="Anti-D after RhD-positive red cells, if RhD-negative" value={allo} min={8} max={43} unit="%" onChange={setAllo} hint="Trauma studies range from 7.8% to 42.7%" /></div>}
      {risky && protect && (
        <Verdict tone="warn" title="RhD-positive red cells for a patient who may carry a pregnancy later">
          Use them if nothing else is there: withholding blood kills sooner than anti-D harms. For a female of unknown type the modelled chance of a later perinatal death from hemolytic disease is 0.04%, and of death or serious illness 0.24%. Record the exposure, consider RhIG when the volume was small, screen for anti-D at about 14 weeks and by 6 months, and tell the patient.
        </Verdict>
      )}
      {!protect && givesDPos && Number(t) < 10 && known !== 'sample' && <Verdict tone="ok" title="RhD-positive is the first choice here">Men and women past childbearing get group O RhD-positive in an emergency. It saves group O RhD-negative units, from 7% of the population, for the girls and women who need them.</Verdict>}
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm">
        <li><b>Sample first</b>, labelled at the bedside, before the first unit runs.</li>
        <li><b>Tag</b> on each uncrossmatched unit: compatibility testing not completed.</li>
        <li><b>Signature</b> of the requesting physician, before or after release (21 CFR 606.160). Blood does not wait for it.</li>
        <li><b>Finish</b> the screen and crossmatch from the unit segments, and call the bedside with any incompatible result.</li>
      </ol>
    </Frame>
  );
}

/* ═════════════ 10. xm-odds ═════════════ */
const ODDS_PRESETS: { l: string; ags: string[]; n: number; k: number; mix: number }[] = [
  { l: 'Old quiz: anti-K, 5 in a row', ags: ['K'], n: 5, k: 2, mix: 0 },
  { l: 'Anti-Jkᵃ', ags: ['Jka'], n: 8, k: 2, mix: 13 },
  { l: 'Anti-E + anti-K + anti-Fyᵃ', ags: ['E', 'K', 'Fya'], n: 10, k: 2, mix: 13 },
  { l: 'Anti-e', ags: ['e'], n: 20, k: 1, mix: 0 },
];
const ANTITHETICAL: Record<string, string> = { C: 'c', c: 'C', E: 'e', e: 'E', Jka: 'Jkb', Jkb: 'Jka', S: 's', s: 'S' };
function XmOdds(): ReactElement {
  const [ags, setAgs] = useState<string[]>(['K']);
  const [n, setN] = useState(5);
  const [k0, setK] = useState(2);
  const [mixv, setMix] = useState(0);
  const k = Math.min(k0, n);
  const p = T.compatibleFraction(ags, mixv / 100);
  const none = T.allIncompatible(n, p);
  const bars = Array.from({ length: n + 1 }, (_, i) => T.binom(n, i, p));
  const top = Math.max(...bars);
  const w = 316 / (n + 1);
  const need = T.unitsToScreen(k, p);
  // one person does not lack both partners of a pair, so the second choice replaces the first
  const toggle = (a: string) => setAgs(ags.includes(a) ? (ags.length > 1 ? ags.filter((x) => x !== a) : ags) : [...ags.filter((x) => x !== ANTITHETICAL[a]), a].slice(-4));
  const rhPairs = ['C', 'c', 'E', 'e'].filter((a) => ags.includes(a)).length > 1;
  const sci = (v: number) => (v >= 0.001 ? pct(v, v >= 0.1 ? 0 : 1) : `${v.toExponential(1).replace('e-', ' × 10^-')}`);
  return (
    <Frame id="xm-odds" title="How many units until one fits?" sub="ABO-compatible units, picked at random, against a known antibody" src={['ty-arup-freq', 'ty-learnserology-k']}>
      <div className="mb-3 flex flex-wrap gap-2">{ODDS_PRESETS.map((o) => <Button key={o.l} variant="soft" className="px-3 py-1.5 text-xs" onClick={() => { setAgs(o.ags); setN(o.n); setK(o.k); setMix(o.mix); }}>{o.l}</Button>)}</div>
      <div className="mb-1 text-sm font-medium">Antibodies in the patient (up to 4)</div>
      <div className="flex flex-wrap gap-1.5">{Object.entries(T.AG_FREQ).map(([a, f]) => <button key={a} type="button" aria-pressed={ags.includes(a)} onClick={() => toggle(a)} className={cn('rounded-lg border px-2.5 py-1 text-sm', ags.includes(a) ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted')}>{f.label}</button>)}</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Slider label="Units crossmatched" value={n} min={1} max={20} onChange={setN} />
        <Slider label="Compatible units wanted" value={k} min={1} max={Math.max(2, n)} onChange={(v) => setK(Math.min(v, n))} />
        <Slider label="Black donors in the pool" value={mixv} min={0} max={100} unit="%" onChange={setMix} hint="The rest: white donors" />
      </div>
      <svg viewBox="0 0 340 150" className="mt-3 h-auto w-full" role="img" aria-label={`Probability of each number of compatible units among ${n}`}>
        {bars.map((b, i) => { const h = top > 0 ? (b / top) * 100 : 0; const good = i >= k; return (
          <g key={i}><rect x={12 + i * w + w * 0.12} y={118 - h} width={w * 0.76} height={Math.max(0.8, h)} rx={2} fill={i === 0 ? 'hsl(350 70% 50%)' : good ? 'hsl(150 55% 42%)' : 'hsl(42 80% 50%)'} fillOpacity={0.8} />{b >= 0.005 && n <= 10 && <text x={12 + i * w + w / 2} y={113 - h} textAnchor="middle" fontSize={8.5} fill="currentColor">{pct(b, 0)}</text>}<text x={12 + i * w + w / 2} y={130} textAnchor="middle" fontSize={9} fill="currentColor">{i}</text></g>); })}
        <line x1={12} x2={328} y1={118} y2={118} stroke="currentColor" strokeOpacity={0.5} />
        <text x={170} y={144} textAnchor="middle" fontSize={9.5} fill="currentColor">compatible units among {n} (red 0, green {k} or more)</text>
      </svg>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="One unit fits" value={pct(p, p < 0.1 ? 1 : 0)} />
        <Stat label={`At least ${k} of ${n} fit`} value={sci(T.atLeast(n, k, p))} />
        <Stat label={`All ${n} incompatible`} value={sci(none)} tone={none < 0.001 ? 'hsl(350 70% 50%)' : undefined} />
        <Stat label={`Units for ${k} (95% sure)`} value={Number.isFinite(need) ? need : '> 2000'} />
      </div>
      <p className="mt-2 text-sm text-muted-foreground">Formula: fraction compatible p = product of (1 - antigen frequency); all {n} incompatible = (1 - p)^{n} = {(1 - p).toFixed(3)}^{n}, or {oneIn(none)}.{rhPairs && ' Rh antigens travel together in haplotypes, so multiplying two of them is only a rough guess.'}</p>
      <div className="mt-2">
        <Verdict tone={none < 0.001 ? 'stop' : none < 0.05 ? 'warn' : 'info'} title={none < 0.001 ? `${n} incompatible units in a row are not bad luck` : none < 0.05 ? `${n} misses in a row are unusual: look again` : `${n} misses in a row can be chance`}>
          {none < 0.05 ? `The antibody you named does not explain them. Look for a second antibody, one against a high-prevalence antigen (if 98% of donors carried it, ${n} misses would happen ${pct(0.98 ** n, 0)} of the time), an autoantibody, a drug such as anti-CD38, or an ABO error.` : 'Type units for the antigen first and crossmatch only the negative ones. It saves reagent and time.'}
        </Verdict>
      </div>
    </Frame>
  );
}

export const TOOLS_TYP: Record<string, () => ReactElement> = {
  'wbit-sim': () => <WbitSim />,
  'label-check': () => <LabelCheck />,
  'sample-clock': () => <SampleClock />,
  'type-bench': () => <TypeBench />,
  'discrepancy-tree': () => <DiscrepancyTree />,
  'rouleaux-lab': () => <RouleauxLab />,
  'screen-reader': () => <ScreenReader />,
  'xm-picker': () => <XmPicker />,
  'emergency-issue': () => <EmergencyIssue />,
  'xm-odds': () => <XmOdds />,
};
