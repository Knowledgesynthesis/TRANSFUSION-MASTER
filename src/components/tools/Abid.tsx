/* eslint-disable react-refresh/only-export-components -- this file is a tool registry: it exports TOOLS_ABID alongside the tool components. */
import { useMemo, useState, type ReactElement } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { cn } from '@/lib/utils';
import { Order } from './Kit';
import { Frame, Stat } from './Frame';
import {
  ADS_CELLS, AG_LABEL, ALLO_RATE, ANTIGENS, FIND_AGS, GENO_REPORT, LOW_PREV, MUST_CLEAR,
  PANEL_CASES, PANREACTIVE, PHASES, RARE, SEARCH_LADDER, SYSTEMS, WHY_TEXT, WORK_STEPS,
  aliquot, aliquotRow, alloRisk, antibody, caseById, daraPhase, effect, evidence, fisher, fit,
  gradeText, isReactive, makeLibrary, makePanel, makePatient, negativeShare, orderCell, orderNegative,
  react, ruleOut, treatedRow, unitsFor95, unitsToType,
  type Ag, type AdsTarget, type Culprit, type MatchLevel, type Pop, type Target, type Treatment, type Why,
} from '@/lib/clinical/abid';

/* ───────────────────────── shared pieces ───────────────────────── */

const HUE = { ok: 150, warn: 40, stop: 352, info: 225 };
const hueOf = (ag: Ag): number => SYSTEMS.find((s) => s.ags.includes(ag))?.hue ?? 225;

/** One reaction grade as a drawn button of agglutinated cells, with its grade in text. */
function GradeCell({ g, title }: { g: number; title: string }) {
  const n = g <= 0 ? 0 : Math.min(4, Math.max(1, Math.round(g)));
  return (
    <span className="inline-flex items-center gap-1" title={title}>
      <svg viewBox="0 0 18 18" className="h-4 w-4" role="img" aria-label={title}>
        <title>{title}</title>
        <circle cx={9} cy={9} r={8} fill="none" stroke="currentColor" strokeOpacity={0.3} />
        {n === 0
          ? <circle cx={9} cy={9} r={3.2} fill="hsl(352 60% 45% / .85)" />
          : Array.from({ length: Math.max(2, n + 1) }, (_, i) => (
            <circle key={i} cx={9 + 4.2 * Math.cos((i * 2 * Math.PI) / Math.max(2, n + 1))} cy={9 + 4.2 * Math.sin((i * 2 * Math.PI) / Math.max(2, n + 1))} r={1.2 + n * 0.5} fill="hsl(352 60% 45% / .85)" />
          ))}
      </svg>
      <span className="tabular-nums text-xs font-semibold">{gradeText(g)}</span>
    </span>
  );
}

/* ───────────────────────── 1. panel-lab ───────────────────────── */

type Step = 'cross' | 'name' | 'select';

function PanelLab() {
  const [caseId, setCaseId] = useState('a');
  const [step, setStep] = useState<Step>('cross');
  const [crossed, setCrossed] = useState<Ag[]>([]);
  const [halves, setHalves] = useState<string[]>([]);
  const [named, setNamed] = useState<Ag[]>([]);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'warn' | 'stop' | 'info'; text: string } | null>(null);
  const [ordered, setOrdered] = useState<{ id: string; label: string; reactive: boolean; note: string }[]>([]);
  const [showPt, setShowPt] = useState(false);

  const pc = caseById(caseId);
  const panel = useMemo(() => makePanel(pc.seed), [pc.seed]);
  const abs = useMemo(() => pc.abs.map(antibody), [pc.abs]);
  const grades = useMemo(() => panel.map((c) => react(abs, c)), [panel, abs]);
  const reactive = useMemo(() => grades.map(isReactive), [grades]);
  const patient = useMemo(() => makePatient(pc.abs, pc.seed, pc.rh), [pc.abs, pc.seed, pc.rh]);
  const lib = useMemo(() => makeLibrary(pc.seed), [pc.seed]);
  const report = useMemo(() => fit(panel, reactive, named), [panel, reactive, named]);

  const reset = (id = caseId) => {
    setCaseId(id); setStep('cross'); setCrossed([]); setHalves([]); setNamed([]); setMsg(null); setOrdered([]); setShowPt(false);
  };

  const tap = (i: number, ag: Ag) => {
    const code = ruleOut(panel[i], reactive[i], ag);
    const label = AG_LABEL[ag];
    if (code === 'reactive') { setMsg({ tone: 'stop', text: `Cell ${panel[i].id} reacted, so it excludes nothing. Only non-reactive cells rule antibodies out.` }); return; }
    if (code === 'absent') { setMsg({ tone: 'warn', text: `Cell ${panel[i].id} is ${label}-negative, so it says nothing about anti-${label}.` }); return; }
    if (code === 'single') {
      setMsg({ tone: 'stop', text: `Cell ${panel[i].id} carries a single dose of ${label}. ${label} belongs to a system that shows dosage, so a weak antibody could react only with a double-dose cell. Find a homozygous ${label}-positive non-reactive cell.` });
      return;
    }
    if (code === 'half') {
      if (crossed.includes(ag)) { setMsg({ tone: 'info', text: 'K is already crossed out.' }); return; }
      if (halves.includes(panel[i].id)) { setMsg({ tone: 'warn', text: `Cell ${panel[i].id} is already counted towards K. Tap a different non-reactive K+k+ cell.` }); return; }
      const next = [...halves, panel[i].id];
      setHalves(next);
      if (next.length >= 2) {
        setCrossed([...crossed, ag]);
        setMsg({ tone: 'ok', text: `K crossed out on cells ${next.join(' and ')}. K+k− cells are hard to stock, so two non-reactive K+k+ cells are accepted in place of one double-dose cell.` });
      } else {
        const spare = panel.filter((c, k) => !reactive[k] && c.dose.K === 1 && c.id !== panel[i].id).length;
        setMsg({ tone: 'info', text: `Cell ${panel[i].id} counted towards K (single dose). Most laboratories want a second non-reactive K+k+ cell; ${spare > 0 ? `${spare} more ${spare === 1 ? 'is' : 'are'} on this panel.` : 'this panel has no second one, so order a selected cell.'}` });
      }
      return;
    }
    if (crossed.includes(ag)) { setMsg({ tone: 'info', text: `${label} is already crossed out.` }); return; }
    setCrossed([...crossed, ag]);
    setMsg({ tone: 'ok', text: `${label} crossed out on cell ${panel[i].id}${panel[i].dose[ag] === 2 ? ' (double dose)' : ''}.` });
  };

  const left = MUST_CLEAR.filter((a) => !crossed.includes(a));
  const toggleName = (ag: Ag) => setNamed(named.includes(ag) ? named.filter((a) => a !== ag) : [...named, ag]);
  const correct = named.length === pc.abs.length && pc.abs.every((a) => named.includes(a));

  const order = (pos: Ag) => {
    const got = orderCell(lib, { pos, neg: named.length ? named : [pos] }, ordered.map((o) => o.id));
    if (!got) { setMsg({ tone: 'warn', text: `No shelf cell is ${AG_LABEL[pos]}-positive and negative for everything you have named.` }); return; }
    const g = react(abs, got.cell);
    setOrdered([...ordered, {
      id: got.cell.id,
      label: `${AG_LABEL[pos]}+${got.single ? ' (single dose)' : ' (double dose)'}, negative for ${named.filter((a) => a !== pos).map((a) => AG_LABEL[a]).join(', ') || 'the other named antigens'}`,
      reactive: isReactive(g),
      note: isReactive(g) ? `Reacts ${gradeText(g[2])} at antiglobulin: counts for anti-${AG_LABEL[pos]}.` : `Non-reactive: counts against anti-${AG_LABEL[pos]}${got.single ? ', but a single-dose cell cannot exclude it' : ''}.`,
    }]);
  };
  const orderNeg = () => {
    const c = orderNegative(lib, named.length ? named : ['K'], ordered.map((o) => o.id));
    if (!c) { setMsg({ tone: 'warn', text: 'No shelf cell lacks every named antigen.' }); return; }
    const g = react(abs, c);
    setOrdered([...ordered, { id: c.id, label: `negative for ${named.map((a) => AG_LABEL[a]).join(', ') || 'K'}`, reactive: isReactive(g), note: isReactive(g) ? 'Reacts: something else is still unexplained.' : 'Non-reactive: counts as an antigen-negative cell.' }]);
  };

  const extra = ordered.reduce((acc, o) => ({ pos: acc.pos + (o.reactive ? 1 : 0), neg: acc.neg + (o.reactive ? 0 : 1) }), { pos: 0, neg: 0 });

  return (
    <Frame id="panel-lab" title="Panel laboratory: 11 cells, one plasma" sub="Cross out on the non-reactive cells, name what is left, then prove it with selected cells and a probability." src={['ai-bcsh', 'ai-anzsbt', 'ai-utoronto', 'ai-harris']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <div className="mb-1 text-sm font-medium">Patient</div>
          <div className="flex flex-wrap gap-1">
            {PANEL_CASES.map((c) => (
              <button key={c.id} type="button" onClick={() => reset(c.id)}
                className={cn('rounded-lg border px-2 py-1 text-xs font-medium transition', c.id === caseId ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>
                {c.tag}
              </button>
            ))}
          </div>
        </div>
        <Segmented label="Stage" value={step} onChange={(v) => setStep(v)} options={[{ v: 'cross' as Step, l: '1. Cross out' }, { v: 'name' as Step, l: '2. Name it' }, { v: 'select' as Step, l: '3. Prove it' }]} />
      </div>

      <p className="mt-3 rounded-xl bg-muted/60 p-3 text-sm">{pc.story}</p>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-[11px]">
          <caption className="sr-only">Antigram: 11 reagent cells with their antigens and the reactions of this plasma by phase</caption>
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 bg-card px-1 py-1 text-left">Cell</th>
              {ANTIGENS.map((a) => (
                <th key={a} scope="col" className="px-0.5 py-1 font-semibold" style={{ color: `hsl(${hueOf(a)} 60% 42%)` }}>
                  <span className={cn(crossed.includes(a) && 'line-through opacity-50')}>{AG_LABEL[a]}</span>
                </th>
              ))}
              {PHASES.map((ph) => <th key={ph} scope="col" className="px-1 py-1">{ph === '37' ? '37 °C' : ph}</th>)}
            </tr>
          </thead>
          <tbody>
            {panel.map((c, i) => (
              <tr key={c.id} className={cn('border-t', reactive[i] ? 'bg-rose-500/5' : 'bg-emerald-500/5')}>
                <th scope="row" className="sticky left-0 z-10 bg-card px-1 py-1 text-left font-medium">{c.id}<span className="ml-1 font-normal text-muted-foreground">{c.rh}</span></th>
                {ANTIGENS.map((a) => {
                  const d = c.dose[a];
                  const can = step === 'cross' && d > 0 && !reactive[i];
                  return (
                    <td key={a} className="px-0.5 py-0.5 text-center">
                      {d === 0 ? <span className="text-muted-foreground">0</span> : (
                        <button type="button" disabled={step !== 'cross'} onClick={() => tap(i, a)}
                          aria-label={`Cell ${c.id}, ${AG_LABEL[a]} ${d === 2 ? 'double dose' : 'single dose'}${can ? ', tap to cross out' : ''}`}
                          className={cn('rounded px-1 font-semibold tabular-nums', d === 2 ? 'text-foreground' : 'text-muted-foreground', can && 'hover:bg-primary/20')}>
                          {d === 2 ? '+' : '+ʷ'}
                        </button>
                      )}
                    </td>
                  );
                })}
                {PHASES.map((ph, k) => <td key={ph} className="px-1 py-0.5 text-center"><GradeCell g={grades[i][k]} title={`Cell ${c.id}, ${ph === '37' ? '37 °C' : ph}: ${gradeText(grades[i][k])}`} /></td>)}
              </tr>
            ))}
            <tr className="border-t-2">
              <th scope="row" className="sticky left-0 z-10 bg-card px-1 py-1 text-left font-medium">Auto</th>
              <td colSpan={ANTIGENS.length} className="px-1 py-1 text-muted-foreground">patient&rsquo;s own cells with their own plasma</td>
              {PHASES.map((ph) => <td key={ph} className="px-1 py-0.5 text-center"><GradeCell g={0} title={`Autocontrol ${ph === '37' ? '37 °C' : ph}: negative`} /></td>)}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">+ = double dose (homozygous), +ʷ = single dose (heterozygous), 0 = antigen absent. Low-prevalence antigens ({LOW_PREV.map((a) => AG_LABEL[a]).join(', ')}) are not expected to be excluded.</p>

      {msg && <div className="mt-3"><Verdict tone={msg.tone} title={msg.tone === 'ok' ? 'Crossed out' : msg.tone === 'stop' ? 'Not a valid exclusion' : 'Note'}>{msg.text}</Verdict></div>}

      {step === 'cross' && (
        <div className="mt-3 rounded-xl border p-3 text-sm">
          <div className="font-semibold">Still to exclude ({left.length})</div>
          <div className="mt-1 flex flex-wrap gap-1">
            {left.length === 0 ? <span className="text-emerald-600">Everything that can be excluded is excluded. Go to stage 2.</span>
              : left.map((a) => <span key={a} className="rounded-full px-2 py-0.5 text-xs font-semibold" style={{ background: `hsl(${hueOf(a)} 70% 50% / .14)`, color: `hsl(${hueOf(a)} 60% 35%)` }}>{AG_LABEL[a]}</span>)}
          </div>
          <div className="mt-2 text-xs text-muted-foreground">Tap a + in a green (non-reactive) row to cross that antigen out. {pc.teach}</div>
        </div>
      )}

      {step === 'name' && (
        <div className="mt-3 space-y-2">
          <div className="text-sm font-medium">Name the antibody or antibodies</div>
          <div className="flex flex-wrap gap-1">
            {ANTIGENS.filter((a) => a !== 'f').map((a) => (
              <button key={a} type="button" onClick={() => toggleName(a)}
                className={cn('rounded-lg border px-2 py-1 text-xs font-semibold transition', named.includes(a) ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>
                anti-{AG_LABEL[a]}
              </button>
            ))}
          </div>
          {named.length > 0 && (
            <Verdict tone={correct && !report.unexplained.length && !report.contradicted.length ? 'ok' : report.unexplained.length || report.contradicted.length ? 'stop' : 'warn'}
              title={correct ? `anti-${named.map((a) => AG_LABEL[a]).join(' + anti-')}: the pattern fits` : 'Check the pattern against the cells'}>
              <ul className="list-disc pl-4">
                {report.unexplained.length > 0 && <li>Reactive cells no named antibody explains: {report.unexplained.join(', ')}. Something is missing.</li>}
                {report.contradicted.length > 0 && <li>Non-reactive cells carrying a full dose of a named antigen: {report.contradicted.join(', ')}. That antibody cannot be there.</li>}
                {report.dosage.length > 0 && <li>Non-reactive cells with a single dose only: {report.dosage.join(', ')}. Dosage explains these.</li>}
                {report.unproven.length > 0 && <li>No cell proves anti-{report.unproven.map((a) => AG_LABEL[a]).join(', anti-')} on its own: order selected cells in stage 3.</li>}
                {!report.unexplained.length && !report.contradicted.length && !report.unproven.length && <li>Every reactive cell is explained and every named antibody has a cell of its own.</li>}
                {left.filter((a) => !named.includes(a)).length > 0 && <li>Not yet excluded: {left.filter((a) => !named.includes(a)).map((a) => AG_LABEL[a]).join(', ')}.</li>}
              </ul>
            </Verdict>
          )}
        </div>
      )}

      {step === 'select' && (
        <div className="mt-3 space-y-3">
          <div>
            <div className="text-sm font-medium">Order selected cells from the shelf</div>
            <div className="mt-1 flex flex-wrap gap-1">
              {(named.length ? named : pc.abs).map((a) => (
                <button key={a} type="button" onClick={() => order(a)} className="rounded-lg border px-2 py-1 text-xs font-medium hover:bg-muted">
                  {AG_LABEL[a]}+ , others negative
                </button>
              ))}
              <button type="button" onClick={orderNeg} className="rounded-lg border px-2 py-1 text-xs font-medium hover:bg-muted">negative for all named</button>
            </div>
          </div>
          {ordered.length > 0 && (
            <ul className="space-y-1 text-sm">
              {ordered.map((o, k) => (
                <li key={`${o.id}-${k}`} className={cn('rounded-xl p-2', o.reactive ? 'bg-rose-500/10' : 'bg-emerald-500/10')}>
                  <b>{o.id}</b> {o.label} &mdash; {o.note}
                </li>
              ))}
            </ul>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            {(named.length ? named : pc.abs).map((a) => {
              const t = evidence(panel, reactive, a, named.length ? named : pc.abs);
              const pos = t.a + extra.pos, neg = t.d + extra.neg;
              const pv = fisher({ a: pos, b: t.b, c: t.c, d: neg });
              const meets = pos >= 3 && neg >= 3;
              return (
                <div key={a} className="rounded-xl border p-3 text-sm">
                  <div className="font-semibold">anti-{AG_LABEL[a]}</div>
                  <div className="tabular-nums text-muted-foreground">{pos} reactive {AG_LABEL[a]}-positive, {neg} non-reactive {AG_LABEL[a]}-negative</div>
                  <div className="mt-1">Fisher exact p = <b className="tabular-nums">{pv < 0.001 ? pv.toExponential(1) : pv.toFixed(4)}</b></div>
                  <div className="text-xs text-muted-foreground">{meets ? 'Meets the three-and-three rule (p ≤ 0.05).' : pos >= 2 && neg >= 2 ? 'Meets the UK and ANZSBT two-and-two rule; add cells for three and three.' : 'Not yet enough cells either way.'}</div>
                </div>
              );
            })}
          </div>
          <div>
            <Button variant="outline" onClick={() => setShowPt(!showPt)}>{showPt ? 'Hide' : 'Type'} the patient</Button>
            {showPt && (
              <div className="fade-in mt-2 rounded-xl bg-muted/60 p-3 text-sm">
                <div className="font-semibold">Patient&rsquo;s own cells ({patient.rh})</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {ANTIGENS.filter((a) => a !== 'f').map((a) => (
                    <span key={a} className={cn('rounded px-1.5 py-0.5 text-xs tabular-nums', patient.dose[a] ? 'bg-foreground/10 font-semibold' : 'text-muted-foreground')}>
                      {AG_LABEL[a]}{patient.dose[a] ? '+' : '−'}
                    </span>
                  ))}
                </div>
                <p className="mt-2">{pc.abs.every((a) => patient.dose[a] === 0)
                  ? `The patient lacks ${pc.abs.map((a) => AG_LABEL[a]).join(' and ')}, which is what an alloantibody requires. Issue ${pc.abs.map((a) => `${AG_LABEL[a]}-negative`).join(' ')} units.`
                  : 'The patient types positive for a named antigen: look again for an autoantibody, a partial antigen or recent transfusion.'}</p>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-3 flex justify-end"><Button variant="outline" onClick={() => reset()}><RotateCcw className="h-4 w-4" /> Reset this panel</Button></div>
    </Frame>
  );
}

/* ───────────────────────── 2. enzyme-lab ───────────────────────── */

const ENZ_TARGETS: { v: Target; l: string }[] = [
  { v: 'Fya', l: 'anti-Fyᵃ' }, { v: 'M', l: 'anti-M' }, { v: 'S', l: 'anti-S' }, { v: 'Jka', l: 'anti-Jkᵃ' },
  { v: 'E', l: 'anti-E' }, { v: 'K', l: 'anti-K' }, { v: 'Lea', l: 'anti-Leᵃ' }, { v: 'Ch', l: 'anti-Chᵃ' },
];
const TREATS: { v: Treatment; l: string; note: string }[] = [
  { v: 'none', l: 'Untreated', note: 'The reference column.' },
  { v: 'ficin', l: 'Ficin', note: 'Cleaves the glycophorins: Fyᵃ, Fyᵇ, M, N, Ch and Rg go; Rh, Kidd, Lewis, P1 and I grow stronger; S and s vary.' },
  { v: 'dtt', l: '0.2 M DTT', note: 'Breaks disulfide bonds: Kell system antigens are destroyed; Rh, Kidd, Duffy, MNS and Lewis survive. It also denatures CD38 and inactivates IgM.' },
];

function EnzymeLab() {
  const [target, setTarget] = useState<Target>('Fya');
  const [seed, setSeed] = useState(5);
  const panel = useMemo(() => makePanel(seed), [seed]);
  const rows = useMemo(() => TREATS.map((t) => ({ t, row: treatedRow(panel, [target], t.v) })), [panel, target]);
  const eff = effect('ficin', target) === 'gone' ? 'ficin' : effect('dtt', target) === 'gone' ? 'dtt' : 'none';
  const label = target === 'Ch' ? 'Chᵃ' : AG_LABEL[target];

  return (
    <Frame id="enzyme-lab" title="Treated cells: ficin and DTT side by side" sub="The same plasma on untreated, ficin-treated and DTT-treated panel cells. What vanishes, what grows, and what that proves." src={['ai-nybc', 'ai-papain', 'ai-enzymes']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <div className="mb-1 text-sm font-medium">Antibody in the plasma</div>
          <div className="flex flex-wrap gap-1">
            {ENZ_TARGETS.map((o) => (
              <button key={o.v} type="button" onClick={() => setTarget(o.v)}
                className={cn('rounded-lg border px-2 py-1 text-xs font-semibold transition', o.v === target ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>{o.l}</button>
            ))}
          </div>
        </div>
        <Slider label="Panel lot" value={seed} min={1} max={12} onChange={setSeed} hint="A different lot of reagent cells, same rules" />
      </div>

      <svg viewBox="0 0 360 196" className="mt-3 h-auto w-full" role="img" aria-label={`Gel columns for anti-${label} on untreated, ficin-treated and DTT-treated cells`}>
        <title>{`Gel columns: anti-${label} on untreated, ficin and DTT-treated cells`}</title>
        {rows.map((r, ri) => (
          <g key={r.t.v}>
            <text x={4} y={24 + ri * 60} fontSize={10} fill="currentColor" className="text-muted-foreground">{r.t.l}</text>
            {r.row.slice(0, 11).map((g, i) => {
              const x = 72 + i * 26;
              const y = 10 + ri * 60;
              const n = Math.min(4, Math.round(g));
              return (
                <g key={i}>
                  <rect x={x} y={y} width={18} height={42} rx={3} fill="hsl(var(--muted))" stroke="currentColor" strokeOpacity={0.3} />
                  {g <= 0
                    ? <rect x={x + 3} y={y + 34} width={12} height={5} rx={2} fill="hsl(352 60% 45% / .8)" />
                    : <rect x={x + 3} y={y + 3 + (4 - n) * 7} width={12} height={5 + n * 2} rx={2} fill="hsl(352 60% 45% / .8)" />}
                  <text x={x + 9} y={y + 52} fontSize={8} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{gradeText(g)}</text>
                </g>
              );
            })}
          </g>
        ))}
        <text x={4} y={192} fontSize={8} fill="currentColor" className="text-muted-foreground">Cells 1 to 11. A band at the top of the column is a strong reaction; cells settled at the bottom are negative.</text>
      </svg>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {TREATS.map((t) => {
          const e = effect(t.v, target);
          return (
            <div key={t.v} className="rounded-xl border p-2 text-xs">
              <div className="font-semibold">{t.l}</div>
              <div className="text-muted-foreground">{e === 'gone' ? `${label} destroyed: no reaction` : e === 'up' ? `${label} enhanced: reactions one grade stronger, and silent single-dose cells can appear` : e === 'variable' ? `${label} partly destroyed: reactions weaken` : `${label} unchanged`}</div>
            </div>
          );
        })}
      </div>

      <div className="mt-3">
        <Verdict tone={eff === 'none' ? 'info' : 'ok'} title={eff === 'ficin' ? `Loss on ficin points to Duffy, MNS or Ch/Rg: anti-${label} fits` : eff === 'dtt' ? `Loss on DTT points to the Kell system: anti-${label} fits` : `anti-${label} survives both treatments`}>
          {eff === 'none'
            ? `Rh, Kidd, Lewis and P1 antigens survive DTT and are strengthened by ficin, so treated cells cannot exclude anti-${label}; they make it easier to see.`
            : eff === 'dtt'
              ? 'Because DTT destroys Kell antigens, a negative result on DTT-treated cells never excludes a Kell antibody, and patients worked up this way receive K-negative units.'
              : 'A reaction that survives ficin cannot be a Duffy or MNS antibody, which is how treated cells exclude specificities the untreated panel cannot.'}
        </Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{TREATS.find((t) => t.v === (eff === 'dtt' ? 'dtt' : 'ficin'))?.note}</p>
    </Frame>
  );
}

/* ───────────────────────── 3. p-value-lab ───────────────────────── */

const PV_PRESETS = [
  { l: '3 and 3', a: 3, d: 3, note: 'The North American rule of three: p = 1/20 = 0.05.' },
  { l: '2 and 2', a: 2, d: 2, note: 'The UK and ANZSBT minimum of two examples each way; Fisher gives p = 1/6 = 0.17, so it leans on the rest of the picture.' },
  { l: '5 and 3', a: 5, d: 3, note: 'A fuller panel: p = 1/56 = 0.018.' },
  { l: '3 and 9', a: 3, d: 9, note: 'A whole 11-cell panel with 3 antigen-positive cells: p = 1/220 = 0.0045.' },
];

function PValueLab() {
  const [a, setA] = useState(3);
  const [d, setD] = useState(3);
  const [b, setB] = useState(0);
  const [c, setC] = useState(0);
  const t = { a, b, c, d };
  const p = fisher(t);
  const clean = b === 0 && c === 0;
  return (
    <Frame id="p-value-lab" title="How much proof: the probability behind the rule of three" sub="Count the cells, build the 2x2 table, read the Fisher exact probability." src={['ai-harris', 'ai-utoronto', 'ai-bcsh']}>
      <div className="flex flex-wrap gap-1">
        {PV_PRESETS.map((pr) => (
          <button key={pr.l} type="button" onClick={() => { setA(pr.a); setD(pr.d); setB(0); setC(0); }}
            className={cn('rounded-lg border px-2 py-1 text-xs font-medium transition', a === pr.a && d === pr.d && clean ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>{pr.l}</button>
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Antigen-positive cells that reacted" value={a} min={0} max={11} onChange={setA} />
        <Slider label="Antigen-negative cells that did not react" value={d} min={0} max={14} onChange={setD} />
        <Slider label="Antigen-positive cells that did NOT react" value={b} min={0} max={6} onChange={setB} hint="Any of these contradicts the specificity unless dosage explains it" />
        <Slider label="Antigen-negative cells that DID react" value={c} min={0} max={6} onChange={setC} hint="Any of these means a second antibody" />
      </div>

      <svg viewBox="0 0 320 132" className="mt-3 h-auto w-full" role="img" aria-label={`Two by two table: ${a} reactive antigen-positive, ${b} non-reactive antigen-positive, ${c} reactive antigen-negative, ${d} non-reactive antigen-negative`}>
        <title>{`2x2 table: a=${a}, b=${b}, c=${c}, d=${d}`}</title>
        <g fontSize={9} className="text-muted-foreground">
          <text x={92} y={14} textAnchor="middle" fill="currentColor">reacted</text>
          <text x={188} y={14} textAnchor="middle" fill="currentColor">did not react</text>
          <text x={44} y={44} textAnchor="middle" fill="currentColor">antigen +</text>
          <text x={44} y={92} textAnchor="middle" fill="currentColor">antigen −</text>
        </g>
        {([[a, 'ok', 72, 22], [b, 'stop', 148, 22], [c, 'stop', 72, 70], [d, 'ok', 148, 70]] as [number, keyof typeof HUE, number, number][]).map(([v, tone, x, y], i) => (
          <g key={i}>
            <rect x={x} y={y} width={76} height={44} rx={6} fill={`hsl(${HUE[tone]} 70% 50% / ${v > 0 ? 0.16 : 0.04})`} stroke="currentColor" strokeOpacity={0.25} />
            <text x={x + 38} y={y + 28} textAnchor="middle" fontSize={16} fontWeight={700} fill="currentColor">{v}</text>
          </g>
        ))}
        <text x={232} y={50} fontSize={10} fill="currentColor">p = {p < 0.001 ? p.toExponential(1) : p.toFixed(4)}</text>
        <text x={232} y={66} fontSize={8} fill="currentColor" className="text-muted-foreground">one-sided Fisher</text>
        <text x={8} y={126} fontSize={8} fill="currentColor" className="text-muted-foreground">Green boxes support the specificity; red boxes argue against it.</text>
      </svg>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Cells counted" value={a + b + c + d} />
        <Stat label="Fisher p" value={p < 0.001 ? p.toExponential(1) : p.toFixed(4)} tone={p <= 0.05 ? 'hsl(150 60% 35%)' : 'hsl(40 70% 38%)'} />
        <Stat label="1 in" value={p > 0 ? Math.round(1 / p).toLocaleString() : '—'} />
        <Stat label="Rule met" value={a >= 3 && d >= 3 ? '3 and 3' : a >= 2 && d >= 2 ? '2 and 2' : 'neither'} />
      </div>

      <div className="mt-3">
        <Verdict tone={b > 0 || c > 0 ? 'stop' : p <= 0.05 ? 'ok' : 'warn'} title={b > 0 || c > 0 ? 'The table is not clean' : p <= 0.05 ? 'Enough to assign the specificity' : 'Not enough on counting alone'}>
          {c > 0 ? 'Antigen-negative cells that react mean another antibody: identify it before counting anything.'
            : b > 0 ? 'Antigen-positive cells that do not react either contradict the specificity or are single-dose cells, in which case recount with dosage in mind.'
              : p <= 0.05 ? `A probability of ${p.toFixed(4)} means this pattern would arise by chance about once in ${Math.round(1 / p)} times. The patient must still type antigen-negative.`
                : `At p = ${p.toFixed(2)} the pattern is not yet convincing on numbers alone. Order selected cells: each antigen-negative non-reactive cell you add lowers p sharply.`}
        </Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">One cell counts for one antigen only: a C+ Fy(a+) cell can prove anti-C or anti-Fyᵃ, not both. Harris and Hochman published a more permissive variant in 1986, which is why some laboratories accept two and two with supporting evidence.</p>
    </Frame>
  );
}

/* ───────────────────────── 4. find-units ───────────────────────── */

function FindUnits() {
  const [picked, setPicked] = useState<Ag[]>(['K', 'Jkb']);
  const [pop, setPop] = useState<Pop>('white');
  const [need, setNeed] = useState(2);
  const { share, parts } = useMemo(() => negativeShare(pop, picked), [pop, picked]);
  const avg = unitsToType(need, share);
  const p95 = unitsFor95(need, share);
  const impossible = picked.length > 0 && share <= 0;
  const rare = share > 0 && share < RARE;
  const toggle = (a: Ag) => setPicked(picked.includes(a) ? picked.filter((x) => x !== a) : [...picked, a]);

  return (
    <Frame id="find-units" title="Finding antigen-negative units" sub="Antibodies, donor population and how many units: the share of donors that fit, and how many to type." src={['ai-units', 'ai-rh-freq', 'ai-kell-freq', 'ai-duffy-freq', 'ai-kidd-freq', 'ai-mns-freq', 'ai-lifeblood', 'ai-ardp']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <div className="mb-1 text-sm font-medium">Antibodies identified</div>
          <div className="flex flex-wrap gap-1">
            {FIND_AGS.map((a) => (
              <button key={a} type="button" onClick={() => toggle(a)}
                className={cn('rounded-lg border px-2 py-1 text-xs font-semibold transition', picked.includes(a) ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>anti-{AG_LABEL[a]}</button>
            ))}
          </div>
        </div>
        <div className="grid gap-3">
          <Segmented label="Donor population" value={pop} onChange={(v) => setPop(v)} options={[{ v: 'white' as Pop, l: 'European descent' }, { v: 'black' as Pop, l: 'African descent' }]} />
          <Slider label="Units needed" value={need} min={1} max={10} onChange={setNeed} />
        </div>
      </div>

      {picked.length === 0 ? (
        <div className="mt-3"><Verdict tone="info" title="Pick at least one antibody">With no antibody, any ABO and D compatible unit will do.</Verdict></div>
      ) : (
        <>
          <svg viewBox="0 0 340 84" className="mt-3 h-auto w-full" role="img" aria-label={`Donor pool: ${(share * 100).toFixed(2)} per cent of donors are negative for the chosen antigens`}>
            <title>{`${(share * 100).toFixed(2)}% of donors lack all of ${picked.map((a) => AG_LABEL[a]).join(', ')}`}</title>
            {Array.from({ length: 100 }, (_, i) => {
              const hit = i < Math.max(share > 0 ? 1 : 0, Math.round(share * 100));
              return <rect key={i} x={6 + (i % 25) * 13.2} y={8 + Math.floor(i / 25) * 13} width={11} height={11} rx={2} fill={hit ? 'hsl(150 60% 45% / .9)' : 'hsl(var(--muted-foreground) / .18)'} />;
            })}
            <text x={6} y={78} fontSize={8} fill="currentColor" className="text-muted-foreground">100 donors; green squares are the ones whose units fit (rounded, at least one shown when the share is above zero).</text>
          </svg>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Antigen-negative share" value={share <= 0 ? '0' : share < 0.001 ? `${(share * 100).toExponential(1)}%` : `${(share * 100).toFixed(2)}%`} />
            <Stat label="1 unit in" value={share > 0 ? Math.round(1 / share).toLocaleString() : '—'} />
            <Stat label="Units to type (average)" value={avg === null ? '—' : avg.toLocaleString()} />
            <Stat label="For a 95% chance" value={p95 === null ? '—' : p95.toLocaleString()} />
          </div>

          <div className="mt-3 rounded-xl bg-muted/60 p-3 text-sm">
            <div className="font-semibold">How the share is built</div>
            <ul className="mt-1 space-y-0.5 tabular-nums">
              {parts.map((pt) => <li key={pt.label}>{pt.label}: {(pt.f * 100).toFixed(1)}% of donors</li>)}
              <li className="border-t pt-0.5">multiplied: {share <= 0 ? '0' : `${(share * 100).toFixed(3)}%`} &rarr; {need} / {share <= 0 ? '0' : share.toFixed(4)} = {avg === null ? 'no unit exists' : `${avg} units to type`}</li>
            </ul>
            <p className="mt-1 text-xs text-muted-foreground">Rh antigens are taken together from the donor phenotype table rather than multiplied, because C/c and E/e are not independent.</p>
          </div>

          <div className="mt-3">
            <Verdict tone={impossible ? 'stop' : rare ? 'warn' : 'ok'} title={impossible ? 'No donor can be negative for all of these' : rare ? 'Rare donor territory' : 'Within reach of ordinary typed stock'}>
              {impossible ? 'You have selected both partners of an allele pair (such as C and c, or Jkᵃ and Jkᵇ). Every donor carries at least one, so check the identification: this is the pattern of an antibody to a high-prevalence antigen or of a mixture that needs adsorption.'
                : rare ? `Below 1 in 1,000 is the American Rare Donor Program definition of rare. Open a registry search, type the siblings in parallel and consider frozen units, which keep for 10 years at −65 °C or colder.`
                  : `Ask the blood centre for typed or genotyped units first; typing ${avg} units in-house is the fallback. The average and the 95% figure differ because each unit is an independent draw.`}
            </Verdict>
          </div>
        </>
      )}
      <div className="mt-3 flex justify-end"><Button variant="outline" onClick={() => { setPicked(['K', 'Jkb']); setPop('white'); setNeed(2); }}><RotateCcw className="h-4 w-4" /> Reset</Button></div>
    </Frame>
  );
}

/* ───────────────────────── 5. panreactive-lab ───────────────────────── */

function PanreactiveLab() {
  const [who, setWho] = useState<Culprit>('warm');
  const [done, setDone] = useState<string[]>([]);
  const [guess, setGuess] = useState<Culprit | null>(null);
  const pt = PANREACTIVE.find((x) => x.id === who) ?? PANREACTIVE[0];
  const hours = done.reduce((s, id) => s + (WORK_STEPS.find((w) => w.id === id)?.hours ?? 0), 0);
  const plasma = done.reduce((s, id) => s + (WORK_STEPS.find((w) => w.id === id)?.plasma ?? 0), 0);
  const pick = (id: Culprit) => { setWho(id); setDone([]); setGuess(null); };

  return (
    <Frame id="panreactive-lab" title="Every cell is positive: the work-up bench" sub="Choose what to do next. Each test draws its result and costs time and plasma, and the sequence you choose decides how fast you get there." src={['ai-aihaed', 'ai-ab1602', 'ai-nybc', 'ai-htla', 'ai-reagent']}>
      <div className="flex flex-wrap gap-1">
        {PANREACTIVE.map((x, i) => (
          <button key={x.id} type="button" onClick={() => pick(x.id)}
            className={cn('rounded-lg border px-2 py-1 text-xs font-medium transition', x.id === who ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>Patient {i + 1}</button>
        ))}
      </div>
      <p className="mt-3 rounded-xl bg-muted/60 p-3 text-sm">{pt.story}</p>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[320px] text-sm">
          <tbody>
            <tr className="border-b"><th scope="row" className="py-1 pr-3 text-left font-medium">Panel</th><td className="py-1">All 11 cells reactive at the antiglobulin phase</td></tr>
            <tr className="border-b"><th scope="row" className="py-1 pr-3 text-left font-medium">Autocontrol</th><td className="py-1">{done.includes('auto') ? pt.auto : 'not yet done'}</td></tr>
            <tr><th scope="row" className="py-1 pr-3 text-left font-medium">DAT</th><td className="py-1">{done.includes('auto') ? pt.dat : 'not yet done'}</td></tr>
          </tbody>
        </table>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {WORK_STEPS.map((w) => (
          <button key={w.id} type="button" disabled={done.includes(w.id)} onClick={() => setDone([...done, w.id])}
            className={cn('rounded-xl border p-2 text-left text-xs transition', done.includes(w.id) ? 'border-primary/50 bg-primary/5 opacity-70' : 'hover:border-primary hover:bg-primary/5')}>
            <span className="font-semibold">{w.label}</span>
            <span className="block text-muted-foreground">{w.hours} h{w.plasma > 0 ? `, ${w.plasma} mL plasma` : ''}</span>
          </button>
        ))}
      </div>

      {done.length > 0 && (
        <ol className="mt-3 space-y-1.5 text-sm" aria-live="polite">
          {done.map((id, k) => {
            const w = WORK_STEPS.find((x) => x.id === id)!;
            return (
              <li key={`${id}-${k}`} className="rounded-xl bg-muted/60 p-2">
                <b>{k + 1}. {w.label}:</b> {pt.shows[id] ?? w.detail}
                <span className="block text-xs text-muted-foreground">{w.detail}</span>
              </li>
            );
          })}
        </ol>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Bench time" value={`${hours.toFixed(1)} h`} />
        <Stat label="Plasma used" value={`${plasma.toFixed(1)} mL`} />
        <Stat label="Steps taken" value={done.length} />
        <Stat label="Eluate" value={done.includes('eluate') ? (pt.eluate.startsWith('Reacts') ? 'pan-reactive' : pt.eluate.startsWith('Not') ? 'not indicated' : 'non-reactive') : '—'} />
      </div>

      <div className="mt-3">
        <div className="mb-1 text-sm font-medium">Name the cause</div>
        <div className="flex flex-wrap gap-1">
          {PANREACTIVE.map((x) => (
            <button key={x.id} type="button" onClick={() => setGuess(x.id)}
              className={cn('rounded-lg border px-2 py-1 text-xs font-medium transition', guess === x.id ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>{x.name.split(' (')[0]}</button>
          ))}
        </div>
      </div>

      {guess && (
        <div className="mt-3 space-y-2">
          <Verdict tone={guess === who ? 'ok' : 'stop'} title={guess === who ? pt.name : `Not this one: ${PANREACTIVE.find((x) => x.id === guess)?.name}`}>
            {guess === who ? pt.answer : `That cause would give a different picture. Compare it with the autocontrol, the DAT and the treated panels you have run; ${done.length < 3 ? 'you have not yet run enough of them.' : 'the results above do not fit it.'}`}
          </Verdict>
          {guess === who && (
            <>
              <Verdict tone="info" title="Units for this patient">{pt.units}</Verdict>
              {pt.underlying && <p className="text-xs text-muted-foreground">Underlying alloantibody found: anti-{pt.underlying.replace('anti-', '')}. That is what adsorption is for.</p>}
            </>
          )}
        </div>
      )}
      <div className="mt-3 flex justify-end"><Button variant="outline" onClick={() => pick(who)}><RotateCcw className="h-4 w-4" /> Start this patient again</Button></div>
    </Frame>
  );
}

/* ───────────────────────── 6. adsorption-sim ───────────────────────── */

const ADS_TARGETS: { v: AdsTarget; l: string }[] = [
  { v: 'Jka', l: 'anti-Jkᵃ' }, { v: 'E', l: 'anti-E' }, { v: 'Fya', l: 'anti-Fyᵃ' }, { v: 'S', l: 'anti-S' }, { v: 'K', l: 'anti-K' }, { v: 'Jsb', l: 'anti-Jsᵇ (high prevalence)' },
];

function AdsorptionSim() {
  const [target, setTarget] = useState<AdsTarget>('Jka');
  const [rounds, setRounds] = useState(3);
  const [enzyme, setEnzyme] = useState(true);
  const panel = useMemo(() => makePanel(7), []);
  const results = useMemo(() => ADS_CELLS.map((a) => ({ ...a, ...aliquot(a.cell, [target], enzyme, rounds) })), [target, enzyme, rounds]);
  const label = target === 'Jsb' ? 'Jsᵇ' : AG_LABEL[target];
  const anyLeft = results.some((r) => r.left.length > 0 && r.auto < 1);
  const allGone = results.every((r) => r.left.length === 0);

  return (
    <Frame id="adsorption-sim" title="Differential adsorption: three aliquots" sub="The autoantibody comes out of all three. The alloantibody survives only where the adsorbing cell lacked its antigen." src={['ai-aihaed', 'ai-utoronto-ads', 'ai-anzsbt']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <div className="mb-1 text-sm font-medium">Alloantibody hiding under the autoantibody</div>
          <div className="flex flex-wrap gap-1">
            {ADS_TARGETS.map((o) => (
              <button key={o.v} type="button" onClick={() => setTarget(o.v)}
                className={cn('rounded-lg border px-2 py-1 text-xs font-semibold transition', o.v === target ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>{o.l}</button>
            ))}
          </div>
        </div>
        <div className="grid gap-3">
          <Slider label="Adsorption rounds" value={rounds} min={0} max={4} onChange={setRounds} hint="Each round is 10 to 60 minutes at 37 °C with fresh cells" />
          <Toggle label="Cells treated with ZZAP or enzyme" on={enzyme} onChange={setEnzyme} hint="DTT with ficin or papain: more antigen exposed, so the autoantibody comes out in 2 to 3 rounds" />
        </div>
      </div>

      <svg viewBox="0 0 360 150" className="mt-3 h-auto w-full" role="img" aria-label={`Three adsorption tubes after ${rounds} rounds`}>
        <title>{`Adsorption tubes: R1R1, R2R2 and rr after ${rounds} rounds`}</title>
        {results.map((r, i) => {
          const x = 24 + i * 116;
          const strong = r.left.length > 0;
          return (
            <g key={r.id}>
              <path d={`M${x} 16 h56 v62 a28 28 0 0 1 -56 0 z`} fill="hsl(var(--muted))" stroke="currentColor" strokeOpacity={0.35} />
              <rect x={x + 4} y={78} width={48} height={18} rx={3} fill={`hsl(${strong ? 352 : 150} 60% 45% / .5)`} />
              <text x={x + 28} y={12} fontSize={10} textAnchor="middle" fill="currentColor" fontWeight={700}>{r.id}</text>
              {Array.from({ length: 6 }, (_, k) => (
                <circle key={k} cx={x + 12 + (k % 3) * 16} cy={34 + Math.floor(k / 3) * 16} r={5} fill="hsl(352 55% 48% / .8)" />
              ))}
              <text x={x + 28} y={110} fontSize={9} textAnchor="middle" fill="currentColor" fontWeight={600}>{strong ? `anti-${label} left` : 'nothing left'}</text>
              <text x={x + 28} y={122} fontSize={8} textAnchor="middle" fill="currentColor" className="text-muted-foreground">auto {gradeText(r.auto)}</text>
            </g>
          );
        })}
        <text x={8} y={142} fontSize={8} fill="currentColor" className="text-muted-foreground">Each tube: patient plasma plus treated donor cells of that phenotype. The band at the bottom is what the adsorbed plasma still does on the panel.</text>
      </svg>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {results.map((r) => (
          <div key={r.id} className="rounded-xl border p-2 text-xs">
            <div className="font-semibold">{r.id}</div>
            <div className="text-muted-foreground">{r.note}</div>
            <div className="mt-1">{r.left.length ? `anti-${label} remains` : `anti-${label} adsorbed out`} · autoantibody {gradeText(r.auto)}</div>
          </div>
        ))}
      </div>

      {rounds > 0 && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse text-[11px]">
            <caption className="sr-only">Antiglobulin grades of each adsorbed aliquot against the panel</caption>
            <thead><tr><th scope="col" className="px-1 py-1 text-left">Aliquot</th>{panel.map((c) => <th key={c.id} scope="col" className="px-1 py-1">{c.id}</th>)}</tr></thead>
            <tbody>
              {results.map((r) => {
                const row = aliquotRow(panel, r.left, r.auto);
                return (
                  <tr key={r.id} className="border-t">
                    <th scope="row" className="px-1 py-1 text-left font-medium">{r.id}</th>
                    {row.map((g, i) => <td key={panel[i].id} className="px-1 py-0.5 text-center tabular-nums">{gradeText(g)}</td>)}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-3">
        <Verdict tone={rounds === 0 ? 'info' : target === 'Jsb' ? 'stop' : anyLeft ? 'ok' : allGone ? 'warn' : 'info'}
          title={rounds === 0 ? 'Nothing adsorbed yet' : target === 'Jsb' ? 'Adsorption cannot show this antibody' : anyLeft ? `anti-${label} is visible in the aliquot whose cells lacked ${label}` : 'Everything has been adsorbed out'}>
          {rounds === 0 ? 'The unadsorbed plasma reacts with every cell, so no specificity can be read.'
            : target === 'Jsb' ? 'Every adsorbing cell carries a high-prevalence antigen, so the antibody is stripped from all three aliquots and nothing is proved. This is why adsorption cannot find an antibody to a high-prevalence antigen.'
              : anyLeft ? `The autoantibody is removed by all three cells, but anti-${label} only comes out where the cell carried ${label}. Rule out on the panel using the aliquot that still reacts.`
                : enzyme ? `All three adsorbing cells carry ${label}, so it was removed everywhere. Choose cells that differ for the antigen you suspect.`
                  : 'Without enzyme or ZZAP treatment the autoantibody comes out slowly, so more rounds are needed before anything can be read.'}
        </Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Autoadsorption with the patient&rsquo;s own cells is used only if they have not been transfused in the last 3 months; otherwise these three donor cells are used, which takes 4 to 8 hours.</p>
    </Frame>
  );
}

/* ───────────────────────── 7. dara-timeline ───────────────────────── */

function DaraTimeline() {
  const [start, setStart] = useState(0);
  const [last, setLast] = useState(5);
  const [today, setToday] = useState(7);
  const lastC = Math.max(start, last);
  const todayC = Math.max(start === 0 ? 0 : 0, today);
  const { phase, since } = daraPhase(start, lastC, todayC);
  const span = 24;
  const x = (m: number) => 28 + (Math.min(span, Math.max(0, m)) / span) * 304;

  const rows: [string, string][] = phase === 'before'
    ? [['Antibody screen', 'negative (no drug yet)'], ['DAT', 'negative'], ['Action', 'Take the baseline type and screen, and a phenotype or genotype, now']]
    : phase === 'clear'
      ? [['Antibody screen', `expected negative: ${since} months since the last dose`], ['DAT', 'usually negative'], ['Action', 'Test as normal, but keep the record flag in case a dose is restarted']]
      : [['Antibody screen', 'pan-reactive at the antiglobulin phase'], ['Immediate-spin crossmatch', 'unaffected'], ['ABO and D typing', 'unaffected'], ['DAT', 'may be weakly positive for IgG'], ['Action', 'Use 0.2 M DTT-treated cells, and issue K-negative units']];

  return (
    <Frame id="dara-timeline" title="Anti-CD38 timeline: what the tests will show" sub="Set when the drug started, the last dose and today. The interference outlasts the treatment by months." src={['ai-ab1602', 'ai-dara', 'ai-isa', 'ai-daraallo']}>
      <div className="grid gap-3 sm:grid-cols-3">
        <Slider label="Drug started (month)" value={start} min={0} max={18} onChange={(v) => { setStart(v); if (last < v) setLast(v); if (today < v) setToday(v); }} />
        <Slider label="Last dose (month)" value={lastC} min={0} max={20} onChange={(v) => { setLast(Math.max(start, v)); if (today < v) setToday(v); }} />
        <Slider label="Today (month)" value={todayC} min={0} max={24} onChange={setToday} />
      </div>

      <svg viewBox="0 0 360 120" className="mt-3 h-auto w-full" role="img" aria-label={`Timeline: drug from month ${start} to ${lastC}, today month ${todayC}, ${since} months since the last dose`}>
        <title>{`Anti-CD38 timeline: ${since} months since the last dose`}</title>
        <line x1={28} x2={332} y1={56} y2={56} stroke="currentColor" strokeOpacity={0.4} />
        <rect x={x(start)} y={44} width={Math.max(2, x(lastC) - x(start))} height={10} rx={3} fill="hsl(225 70% 50% / .7)" />
        <rect x={x(lastC)} y={44} width={Math.max(0, x(Math.min(span, lastC + 6)) - x(lastC))} height={10} rx={3} fill="hsl(40 80% 50% / .55)" />
        <g fontSize={8} className="text-muted-foreground">
          {[0, 6, 12, 18, 24].map((m) => (<g key={m}><line x1={x(m)} x2={x(m)} y1={52} y2={62} stroke="currentColor" strokeOpacity={0.4} /><text x={x(m)} y={74} textAnchor="middle" fill="currentColor">{m} mo</text></g>))}
          <text x={x(start)} y={38} textAnchor="middle" fill="currentColor">start</text>
          <text x={x(lastC)} y={28} textAnchor="middle" fill="currentColor">last dose</text>
          <text x={x(Math.min(span, lastC + 6))} y={38} textAnchor="middle" fill="currentColor">+6 mo</text>
        </g>
        <g>
          <line x1={x(todayC)} x2={x(todayC)} y1={16} y2={96} stroke={`hsl(${phase === 'clear' ? 150 : phase === 'before' ? 225 : 352} 65% 45%)`} strokeWidth={2} />
          <circle cx={x(todayC)} cy={96} r={4} fill={`hsl(${phase === 'clear' ? 150 : phase === 'before' ? 225 : 352} 65% 45%)`} />
          <text x={x(todayC)} y={110} fontSize={9} textAnchor="middle" fill="currentColor" fontWeight={700}>today</text>
        </g>
        <text x={6} y={14} fontSize={8} fill="currentColor" className="text-muted-foreground">Blue = on treatment. Amber = up to 6 months after the last dose, when antiglobulin tests can still be positive.</text>
      </svg>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[320px] text-sm">
          <tbody>
            {rows.map(([k, v]) => (<tr key={k} className="border-b last:border-0"><th scope="row" className="py-1 pr-3 text-left font-medium">{k}</th><td className="py-1">{v}</td></tr>))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl border p-2 text-xs"><div className="font-semibold">DTT-treated cells</div><div className="text-muted-foreground">CD38 denatured, so the drug stops reacting. Kell antigens are destroyed with it, and Lutheran, Yt, Dombrock, Knops, JMH and LW are weakened.</div></div>
        <div className="rounded-xl border p-2 text-xs"><div className="font-semibold">Still readable on DTT cells</div><div className="text-muted-foreground">Rh, Kidd, Duffy, MNS and Lewis antigens survive, so antibodies to them are both detected and excluded normally.</div></div>
        <div className="rounded-xl border p-2 text-xs"><div className="font-semibold">Units</div><div className="text-muted-foreground">ABO and D compatible, K-negative unless the patient is known K-positive. In an emergency, uncrossmatched ABO and D compatible red cells.</div></div>
      </div>

      <div className="mt-3">
        <Verdict tone={phase === 'tail' || phase === 'on' ? 'warn' : 'ok'} title={phase === 'on' ? 'On treatment: expect pan-reactivity' : phase === 'tail' ? `${since} months since the last dose: interference can persist to 6 months` : phase === 'before' ? 'Before the first dose: the window for a baseline profile' : `${since} months since the last dose: interference should have gone`}>
          {phase === 'before'
            ? 'A type and screen with a phenotype or genotype now saves days of work later, and tells the transfusion service what is coming.'
            : phase === 'clear'
              ? 'Beyond 6 months the published series no longer show positive indirect antiglobulin tests. Confirm with a current screen rather than assuming.'
              : 'New alloimmunisation in these patients is low (none in 106 transfused patients in one series, 0% to 9.7% across published series), so the pan-reactivity is handled as a reagent problem, not a reason to withhold blood.'}
        </Verdict>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 8. geno-reader ───────────────────────── */

const WHY_HUE: Record<Why, number> = { none: 150, gata: 280, null: 20, transfused: 225, weak: 40, partial: 352 };
const WHY_TAG: Record<Why, string> = { none: 'agrees', gata: 'GATA silencing', null: 'null or variant allele', transfused: 'recent transfusion', weak: 'weak expression', partial: 'partial antigen' };

function GenoReader() {
  const [open, setOpen] = useState<number | null>(1);
  const [quiz, setQuiz] = useState<Record<number, Why>>({});
  const mismatches = GENO_REPORT.map((l, i) => ({ l, i })).filter(({ l }) => l.why !== 'none');
  const right = mismatches.filter(({ l, i }) => quiz[i] === l.why).length;

  return (
    <Frame id="geno-reader" title="Reading a genotype report" sub="Ten systems, the predicted phenotype beside the serology. Tap a row that disagrees and say why." src={['ai-idcore', 'ai-idcore-insert', 'ai-gata', 'ai-ash-scd', 'ai-arupgeno']}>
      <div className="rounded-xl border">
        <div className="flex items-center justify-between gap-2 border-b bg-muted/60 px-3 py-2 text-xs">
          <span className="font-semibold">Red cell genotype, predicted phenotype</span>
          <span className="text-muted-foreground">Patient transfused 5 weeks ago</span>
        </div>
        <ul className="divide-y text-sm">
          {GENO_REPORT.map((l, i) => {
            const bad = l.why !== 'none';
            return (
              <li key={l.system}>
                <button type="button" onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-start gap-2 px-3 py-2 text-left hover:bg-muted/50" aria-expanded={open === i}>
                  <span aria-hidden className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: `hsl(${WHY_HUE[l.why]} 65% 48%)` }} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{l.system}</span>
                    <span className="block text-xs text-muted-foreground">predicted: {l.predicted}</span>
                    <span className="block text-xs">serology: {l.serology}</span>
                  </span>
                  <span className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: `hsl(${WHY_HUE[l.why]} 70% 50% / .15)`, color: `hsl(${WHY_HUE[l.why]} 60% 35%)` }}>{bad ? 'disagrees' : 'agrees'}</span>
                </button>
                {open === i && (
                  <div className="fade-in border-t bg-muted/40 px-3 py-2 text-sm">
                    {bad && (
                      <div className="mb-2">
                        <div className="mb-1 text-xs font-medium">Why do they disagree?</div>
                        <div className="flex flex-wrap gap-1">
                          {(['gata', 'null', 'transfused', 'weak', 'partial'] as Why[]).map((w) => (
                            <button key={w} type="button" onClick={() => setQuiz({ ...quiz, [i]: w })}
                              className={cn('rounded-lg border px-2 py-1 text-xs transition', quiz[i] === w ? (w === l.why ? 'border-emerald-500 bg-emerald-500/10' : 'border-rose-500 bg-rose-500/10') : 'hover:bg-muted')}>{WHY_TAG[w]}</button>
                          ))}
                        </div>
                      </div>
                    )}
                    {(!bad || quiz[i]) && <p>{WHY_TEXT[quiz[i] && quiz[i] !== l.why ? quiz[i] : l.why]}{quiz[i] && quiz[i] !== l.why ? ` That is not what happened here: this row is ${WHY_TAG[l.why]}. ${WHY_TEXT[l.why]}` : ''}</p>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Systems reported" value={GENO_REPORT.length} />
        <Stat label="Rows that disagree" value={mismatches.length} />
        <Stat label="Explained correctly" value={`${right} / ${mismatches.length}`} tone={right === mismatches.length ? 'hsl(150 60% 35%)' : undefined} />
        <Stat label="Turnaround" value="48-72 h" />
      </div>

      <div className="mt-3 space-y-2">
        <Verdict tone="info" title="What to order from this report">
          Fyᵇ is silenced on red cells only, so no Duffy-matched units are needed; partial C means C-negative units if an anti-C appears; the Kidd row should be repeated serologically once 3 months have passed since the transfusion.
        </Verdict>
        <p className="text-xs text-muted-foreground">A predicted phenotype is a prediction. &ldquo;+&rdquo; means normal expression, &ldquo;0&rdquo; undetectable, and &ldquo;unknown&rdquo; a combination never described. Fixed panels report only the variants they test, so an allele under a primer site can drop out, and a sample after allogeneic stem cell transplant is a mixture.</p>
      </div>
      <div className="mt-3 flex justify-end"><Button variant="outline" onClick={() => { setQuiz({}); setOpen(1); }}><RotateCcw className="h-4 w-4" /> Clear answers</Button></div>
    </Frame>
  );
}

/* ───────────────────────── 9. match-level ───────────────────────── */

const LEVELS: { v: MatchLevel; l: string; ags: Ag[] }[] = [
  { v: 'abod', l: 'ABO + D', ags: [] },
  { v: 'rhk', l: 'Rh + K', ags: ['C', 'E', 'K'] },
  { v: 'ext', l: 'Extended', ags: ['C', 'E', 'K', 'Fya', 'Jkb', 'S'] },
];

function MatchLevelTool() {
  const [level, setLevel] = useState<MatchLevel>('rhk');
  const [perYear, setPerYear] = useState(12);
  const [years, setYears] = useState(5);
  const [pop, setPop] = useState<Pop>('black');
  const cfg = LEVELS.find((l) => l.v === level) ?? LEVELS[1];
  const rate = ALLO_RATE[level];
  const units = Math.max(0, perYear * years);
  const mid = alloRisk(rate.mid, units);
  const lo = alloRisk(rate.lo, units);
  const hi = alloRisk(rate.hi, units);
  const { share } = negativeShare(pop, cfg.ags);
  const toType = unitsToType(perYear, share);

  return (
    <Frame id="match-level" title="Choosing a matching policy" sub="Published alloimmunisation rates against the size of the donor pool each policy needs." src={['ai-ash-scd', 'ai-ictmg', 'ai-chou13', 'ai-thal', 'ai-mds']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented label="Matching policy" value={level} onChange={(v) => setLevel(v)} options={LEVELS.map((l) => ({ v: l.v, l: l.l }))} />
        <Segmented label="Donor population" value={pop} onChange={(v) => setPop(v)} options={[{ v: 'black' as Pop, l: 'African descent' }, { v: 'white' as Pop, l: 'European descent' }]} />
        <Slider label="Units per year" value={perYear} min={2} max={40} onChange={setPerYear} hint="A monthly simple transfusion programme is about 12 to 24 units a year" />
        <Slider label="Years on the programme" value={years} min={1} max={20} onChange={setYears} />
      </div>

      <svg viewBox="0 0 360 132" className="mt-3 h-auto w-full" role="img" aria-label={`New antibodies per 100 units by matching policy; the chosen policy gives ${rate.mid} per 100 units`}>
        <title>{`Alloimmunisation by matching policy: ${rate.label} gives ${rate.mid} antibodies per 100 units`}</title>
        {LEVELS.map((l, i) => {
          const r = ALLO_RATE[l.v];
          const y = 20 + i * 34;
          const sc = (v: number) => 108 + (Math.min(3, v) / 3) * 216;
          const on = l.v === level;
          return (
            <g key={l.v}>
              <text x={4} y={y + 10} fontSize={9} fill="currentColor" fontWeight={on ? 700 : 400}>{l.l}</text>
              <line x1={sc(r.lo)} x2={sc(r.hi)} y1={y + 6} y2={y + 6} stroke={`hsl(255 60% 50% / ${on ? 0.9 : 0.35})`} strokeWidth={on ? 4 : 2} strokeLinecap="round" />
              <circle cx={sc(r.mid)} cy={y + 6} r={on ? 6 : 4} fill={`hsl(255 65% 45% / ${on ? 1 : 0.4})`} />
              <text x={sc(r.hi) + 8} y={y + 10} fontSize={9} fill="currentColor" className="text-muted-foreground">{r.mid} ({r.lo}-{r.hi})</text>
            </g>
          );
        })}
        <g fontSize={8} className="text-muted-foreground">
          {[0, 1, 2, 3].map((v) => (<g key={v}><line x1={108 + (v / 3) * 216} x2={108 + (v / 3) * 216} y1={14} y2={120} stroke="currentColor" strokeOpacity={0.12} /><text x={108 + (v / 3) * 216} y={130} textAnchor="middle" fill="currentColor">{v}</text></g>))}
          <text x={216} y={118} textAnchor="middle" fill="currentColor">new antibodies per 100 units (ASH 2020, with 95% limits)</text>
        </g>
      </svg>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Units in this plan" value={units.toLocaleString()} />
        <Stat label="Expected new antibodies" value={mid.expected.toFixed(2)} />
        <Stat label="Chance of at least one" value={`${Math.round(mid.any * 100)}%`} tone={`hsl(${mid.any > 0.5 ? 352 : mid.any > 0.2 ? 40 : 150} 60% 38%)`} />
        <Stat label="Range from the 95% limits" value={`${Math.round(lo.any * 100)}-${Math.round(hi.any * 100)}%`} />
      </div>

      <div className="mt-3 rounded-xl bg-muted/60 p-3 text-sm">
        <div className="font-semibold">Cost of this policy in donor units</div>
        {cfg.ags.length === 0
          ? <p className="mt-1">No antigen matching, so any ABO and D compatible unit fits. This is the comparator the guidelines recommend against for chronic transfusion.</p>
          : <p className="mt-1 tabular-nums">Matching {cfg.ags.map((a) => AG_LABEL[a]).join(', ')}-negative: {(share * 100).toFixed(1)}% of {pop === 'black' ? 'donors of African descent' : 'donors of European descent'} fit, so about {toType === null ? 'no' : toType.toLocaleString()} units must be typed to supply one year of this programme. Matching from a donor pool that resembles the patient is what makes extended policies possible.</p>}
      </div>

      <div className="mt-3">
        <Verdict tone={level === 'abod' ? 'stop' : 'ok'} title={`${rate.label}: ${rate.mid} antibodies per 100 units (${rate.studies} studies)`}>
          {level === 'abod' ? 'ASH gives a strong recommendation for prophylactic C/c, E/e and K matching over ABO and D alone, and ICTMG 2025 recommends ABO, RhD, RhCcEe and K matched units for sickle cell disease.'
            : level === 'rhk' ? 'This is the recommended policy. Even so, 58% of chronically transfused patients in the Chou series were alloimmunised with D, C, E and K matching, mostly to Rh, because about 90% carry variant RH alleles.'
              : 'Extended matching lowers the rate again, but ICTMG could make no recommendation for patients who already have antibodies, and each added antigen shrinks the pool. Thalassaemia pools at 11.4% alloimmunisation and myelodysplastic syndrome at 11%, both mostly Rh and Kell.'}
        </Verdict>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 10. rare-search ───────────────────────── */

function RareSearch() {
  return (
    <Order
      id="rare-search"
      title="No compatible unit: the search ladder"
      sub="Tap the steps in the order a transfusion service works through them, cheapest and fastest first."
      src={['ai-ardp', 'ai-frozen', 'ai-nybc']}
      seed={5}
      steps={SEARCH_LADDER.map((s) => ({ label: s.label, detail: `${s.detail} About ${s.hours < 24 ? `${s.hours} h` : `${Math.round(s.hours / 24)} day${s.hours >= 48 ? 's' : ''}`}.` }))}
    />
  );
}

/* ───────────────────────── registry ───────────────────────── */

export const TOOLS_ABID: Record<string, () => ReactElement> = {
  'panel-lab': () => <PanelLab />,
  'enzyme-lab': () => <EnzymeLab />,
  'p-value-lab': () => <PValueLab />,
  'find-units': () => <FindUnits />,
  'panreactive-lab': () => <PanreactiveLab />,
  'adsorption-sim': () => <AdsorptionSim />,
  'dara-timeline': () => <DaraTimeline />,
  'geno-reader': () => <GenoReader />,
  'match-level': () => <MatchLevelTool />,
  'rare-search': () => <RareSearch />,
};
