import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useProgress } from '@/store/progress';
import { topicMastery } from '@/lib/mastery';
import { PILLARS, PILLAR_ORDER as ORDER, TOPICS } from '@/content/topics';
import { QUESTIONS } from '@/content/questions';
import { CASES } from '@/content/cases';
import { NOTES } from '@/content/notes';
import { Card } from '@/components/ui/Card';
import { Ring } from '@/components/ui/Ring';
import { TopicIcon } from '@/components/ui/TopicIcon';

const CHANGED: string[] = [
  'Lung injury and overload are no longer separated by blood pressure and natriuretic peptide. The 2019 definitions give TRALI type I and type II, and a TRALI/TACO category for the cases where the two cannot be told apart; overload is judged on three or more criteria within 12 hours of the end of the transfusion.',
  'Red cell thresholds moved apart by population: 7 g/dL in most hospital patients, 7.5 in cardiac surgery, 8 in orthopedic surgery and cardiovascular disease, and 10 after myocardial infarction, where the 2023 and 2025 guidelines part company with the single number the old app taught.',
  'Platelet thresholds are no longer one ladder. The 2025 guideline keeps 10 x 10^9/L for prophylaxis, allows a central line at 20, and advises against platelets for intracranial hemorrhage on antiplatelet drugs.',
  'Delayed hemolysis runs from 24 hours to 28 days, not 3 to 14 days, and graft-versus-host disease from 2 days to 6 weeks. Surveillance stopped collecting both in 2026, but the definitions still decide what you call the case.',
  'Donor rules were rewritten between 2020 and 2026: three months after a tattoo or a transfusion rather than a year, individual risk assessment in place of the old blanket questions, most variant CJD deferrals withdrawn, Zika testing withdrawn, and babesiosis a two-year deferral with licensed testing in part of the country.',
  'A fatality is reported to the FDA as soon as possible with a written report inside 7 days. There is no 7-day report for a non-fatal serious event, which is where the old app had it.',
  'Weak D types 1, 2, 3, 4.0 and 4.1 are managed as RhD positive once genotyping has named the type, which keeps immune globulin and D-negative units for the patients who need them.',
  'Platelets are now protected against bacteria by large-volume delayed sampling, pathogen reduction or rapid testing, and may be stored cold for up to 14 days for actively bleeding patients.',
  'Anti-CD38 drugs make every antibody screen positive for up to six months, so the baseline phenotype or genotype has to be drawn before the first dose.',
  'Thrombotic thrombocytopenic purpura is no longer plasma exchange alone: steroids, caplacizumab and rituximab go with it, and congenital disease is treated with recombinant ADAMTS13 instead of exchange.',
];

export default function Home() {
  const p = useProgress();
  const ms = TOPICS.map((t) => ({ t, v: topicMastery(t.id, p) }));
  const overall = ms.reduce((a, m) => a + m.v, 0) / ms.length;
  const right = Object.entries(p.answers).filter(([, v]) => v).length;
  const next = ms.find((m) => m.v < 0.7)?.t ?? TOPICS[0];

  return (
    <div className="space-y-6">
      <Card className="relative overflow-hidden p-5 sm:p-7">
        <div className="absolute -right-12 -top-12 h-52 w-52 rounded-full bg-primary/10" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-bold tracking-tight">Transfusion Master</h1>
            <p className="mt-2 max-w-xl text-muted-foreground">Transfusion medicine from the donor to the bedside: build an ABO antigen sugar by sugar, read tube and gel reactions at every grade, work an 11-cell antibody panel with real rule-out logic, choose the unit a patient actually needs, set a threshold from the trial that produced it, run a massive transfusion minute by minute, tell overload from lung injury on the current criteria, work out an exchange volume for a newborn, and count vials of immune globulin off a drawn acid-elution field. Every number links to its source.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to={`/learn/${next.id}`} className="inline-flex items-center gap-1 rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground">{overall > 0 ? 'Continue' : 'Start'}: {next.name} <ArrowRight className="h-4 w-4" /></Link>
              <Link to="/practice" className="inline-flex items-center gap-1 rounded-xl border px-4 py-2 font-medium">Quiz me</Link>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Ring value={overall} size={96} stroke={9} label={`Mastery ${Math.round(overall * 100)}%`} />
            <div className="text-sm text-muted-foreground"><div className="font-semibold text-foreground">Mastery</div>{right}/{QUESTIONS.length} questions<br />{Object.values(p.cases).filter(Boolean).length}/{CASES.length} cases</div>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {ORDER.map((pid) => {
          const pl = PILLARS[pid];
          return (
            <Card key={pid} className="min-w-0 p-4">
              <div className="mb-3 flex items-baseline justify-between gap-4">
                <h2 className="shrink-0 font-semibold" style={{ color: `hsl(${pl.hue} 60% 42%)` }}>{pl.name}</h2>
                <span className="text-right text-xs text-muted-foreground">{pl.blurb}</span>
              </div>
              <div className="grid grid-cols-1 gap-1">
                {ms.filter((m) => m.t.pillar === pid).map(({ t, v }) => (
                  <Link key={t.id} to={`/learn/${t.id}`} className="flex min-w-0 items-center gap-3 rounded-xl p-1.5 hover:bg-muted">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `hsl(${t.hue} 70% 50% / .15)` }}><TopicIcon name={t.icon} className="h-5 w-5" style={{ color: `hsl(${t.hue} 65% 40%)` }} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{t.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{t.oneLiner}</span>
                    </span>
                    <Ring value={v} size={34} stroke={4} color={`hsl(${t.hue} 65% 45%)`} label={`${t.name} ${Math.round(v * 100)}%`} />
                  </Link>
                ))}
                {pid === 'groups' && NOTES.map((n) => (
                  <Link key={n.id} to={`/learn/${n.id}`} className="flex min-w-0 items-center gap-3 rounded-xl p-1.5 hover:bg-muted">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `hsl(${n.hue} 70% 50% / .15)` }}><TopicIcon name={n.icon} className="h-5 w-5" style={{ color: `hsl(${n.hue} 65% 40%)` }} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{n.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">Guideline links and the author's notes</span>
                    </span>
                  </Link>
                ))}
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="p-4">
        <h2 className="mb-3 font-semibold">What changed lately</h2>
        <ul className="grid gap-2 text-sm md:grid-cols-2">{CHANGED.map((c) => <li key={c} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{c}</li>)}</ul>
        <Link to="/sources" className="mt-3 inline-flex items-center gap-1 text-sm text-primary">Sources and what was checked <ArrowRight className="h-3 w-3" /></Link>
      </Card>
    </div>
  );
}
