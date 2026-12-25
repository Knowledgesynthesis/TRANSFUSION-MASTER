import { NOT_CONFIRMED, SOURCES } from '@/content/sources';
import { Link } from 'react-router-dom';
import { ELSEWHERE, NOTES } from '@/content/notes';
import { useProgress } from '@/store/progress';
import { Button } from '@/components/ui/Button';

export default function Sources() {
  const reset = useProgress((s) => s.reset);
  // the same paper can be cited by several sections under different ids; list it once
  const byUrl = new Map<string, (typeof SOURCES)[number]>();
  for (const s of SOURCES) {
    const prev = byUrl.get(s.url);
    if (!prev || (prev.note && !s.note)) byUrl.set(s.url, s);
  }
  const sorted = [...byUrl.values()].sort((a, b) => b.year - a.year || a.label.localeCompare(b.label));
  const partial = sorted.filter((s) => s.note).length;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Sources and how they were checked</h1>
        <p className="mt-1 text-muted-foreground">Thresholds, criteria, doses, storage rules, donor criteria, test performance and trial results were checked in December 2026 against the guideline, regulation, label, protocol or paper they come from: the Code of Federal Regulations and FDA guidance and product labels, the Circular of Information, the CDC haemovigilance protocol, AABB, ASH, ISTH, ICTMG, ASFA, ACOG, AAP, BSH, JPAC, ISBT and WHO documents, and the original trial or derivation paper for every number. AABB Standards, the Technical Manual, CAP checklists and CLSI documents are licensed, so they are described in our own words rather than reproduced, and every figure shown comes from an openly readable source. Every fact links to its source. An asterisk marks one of the {partial} sources read only as an abstract, a summary or a secondary quote.</p>
      </div>
      <section className="rounded-2xl border border-amber-500/40 bg-amber-500/5 p-4">
        <h2 className="font-semibold">Not confirmed in full text</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{NOT_CONFIRMED.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>
      <section className="rounded-2xl border p-4 text-sm">
        <h2 className="font-semibold">Not covered here</h2>
        <ul className="mt-2 space-y-1.5">
          {NOTES.map((n) => <li key={n.id}>{n.name}: guideline links only, on <Link to={`/learn/${n.id}`} className="font-medium text-primary hover:underline">its own page</Link>.</li>)}
          <li>Drug-induced immune hemolysis: its mechanisms and its laboratory work-up are not taught here. An automatic safety check stopped that section while it was being written, and it was left out rather than written another way.</li>
          <li>Blood group genotyping below the level of the predicted phenotype: the genotype reader shows the phenotype a report predicts and why it can disagree with serology, without the variant-by-variant allele table. A safety check stopped that part.</li>
          <li>The diseases themselves: this site teaches what to transfuse, when, and what goes wrong. The management of leukemia, sickle cell crises, liver disease or trauma beyond the transfusion decision belongs to the clinical sites.</li>
          {Object.values(ELSEWHERE).map((e) => <li key={e.text}>{e.text} {e.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">{l.label}</a>)}</li>)}
        </ul>
      </section>
      <section>
        <h2 className="mb-2 font-semibold">{sorted.length} sources</h2>
        <ul className="divide-y rounded-2xl border">
          {sorted.map((s) => (
            <li key={s.id} className="flex items-start gap-3 p-3 text-sm">
              <span className="w-12 shrink-0 font-semibold tabular-nums text-muted-foreground">{s.year}</span>
              <span className="min-w-0 flex-1">
                <a href={s.url} target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">{s.label}</a>
                {s.note && <span className="block text-xs text-muted-foreground">* {s.note}</span>}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-2xl border p-4 text-sm">
        <h2 className="font-semibold">Your progress</h2>
        <p className="mt-1 text-muted-foreground">Saved in this browser only. Works offline after the first visit.</p>
        <Button variant="outline" className="mt-3" onClick={() => { if (confirm('Clear all progress?')) reset(); }}>Reset progress</Button>
      </section>
    </div>
  );
}
