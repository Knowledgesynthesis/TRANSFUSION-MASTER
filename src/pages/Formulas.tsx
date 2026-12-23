import { useEffect } from 'react';
import { Cite } from '@/components/ui/Cite';
import { TOOLS } from '@/components/tools';
import { useProgress } from '@/store/progress';

interface F { name: string; formula: string; example: string; note?: string }
const GROUPS: { title: string; src: string[]; items: F[] }[] = [
  { title: 'Counts and volumes', src: ['fo-smi-b41', 'pl-asm-urine', 'pl-aap-uti', 'cl-cdc-bc-collect'], items: [
    { name: 'Colony count to CFU/mL', formula: 'CFU/mL = colonies counted / loop volume in mL', example: '68 colonies with a 0.001 mL loop: 68 000 CFU/mL', note: 'A 0.01 mL loop divides by 0.01, so the same plate reads 6800 CFU/mL. Report to one significant figure.' },
    { name: 'Urine thresholds', formula: 'significant growth depends on how the urine was taken', example: 'Clean catch with symptoms: 10 000 CFU/mL or more of one organism; suprapubic aspirate: any growth', note: 'A symptomatic woman with 100 CFU/mL of Escherichia coli has cystitis. Thresholds differ between guidelines and by collection method.' },
    { name: 'Quantitative lower respiratory culture', formula: 'bronchoalveolar lavage 10^4 CFU/mL; protected brush 10^3 CFU/mL', example: '2 x 10^4 CFU/mL of Pseudomonas aeruginosa in lavage fluid is above the threshold' },
    { name: 'Blood culture volume', formula: '8 to 10 mL per bottle in adults; by weight in children', example: 'Two sets from two sites give 32 to 40 mL in an adult', note: 'Yield rises with volume, not with the interval between draws. A 10 kg child has about 800 mL of blood, so take 1 to 3 mL per bottle.' },
    { name: 'Differential time to positivity', formula: 'time to positivity of the line bottle subtracted from the peripheral bottle', example: 'Line flags at 9 h, peripheral at 11.5 h: 2.5 h, which supports a catheter source', note: '2 h or more, with both bottles filled equally.' },
  ] },
  { title: 'Microscopy', src: ['st-nugent1991', 'pa-benchaid-parasitemia', 'pa-dpdx-malaria'], items: [
    { name: 'Specimen quality on a sputum smear', formula: 'count squamous cells and neutrophils per low-power field', example: 'More than 10 squamous cells per field: contaminated with saliva, reject', note: 'Grading scales differ between laboratories; the principle is the same.' },
    { name: 'Parasitemia from a thin film', formula: 'infected red cells / red cells counted x 100', example: '25 infected cells in 1000: 2.5%' },
    { name: 'Parasitemia from a thick film', formula: 'parasites per 200 white cells x white cell count / 200', example: '40 parasites per 200 white cells with 8000 white cells/µL: 1600 parasites/µL' },
    { name: 'Acid-fast smear grade', formula: 'organisms per field at the stated magnification', example: '1 to 9 bacilli per 100 fields at 1000x: report the count, not a grade', note: 'A negative smear excludes nothing: culture detects far fewer organisms per mL than a smear.' },
  ] },
  { title: 'Susceptibility', src: ['as-eucast-bp', 'as-eucast-sir', 'as-eucast-dd'], items: [
    { name: 'MIC read', formula: 'the lowest concentration with no visible growth, in a doubling dilution series', example: 'Growth in 0.5 and 1 mg/L, clear at 2 mg/L: the MIC is 2 mg/L', note: 'A value between two dilutions is rounded up to the next one tested.' },
    { name: 'Essential agreement', formula: 'two methods agree when their MICs lie within one doubling dilution', example: '4 mg/L against 8 mg/L agrees; 4 against 16 does not' },
    { name: 'Category from a zone', formula: 'compare the zone diameter in mm with the breakpoint for that organism and disk', example: 'A 20 mm zone against a susceptible breakpoint of 22 mm is not susceptible', note: 'Zones shrink with a heavy inoculum and a thick plate, so a technical error reads as resistance.' },
    { name: 'Antibiogram percentage', formula: 'susceptible isolates / isolates tested x 100, first isolate per patient only', example: '164 susceptible of 220 first isolates: 75%', note: 'At least 30 isolates per organism, surveillance isolates excluded.' },
  ] },
  { title: 'Molecular tests', src: ['mo-miqe2', 'mb-who-ultra'], items: [
    { name: 'Cycle threshold to copies', formula: 'copies = 10^((Cq - intercept) / slope) from the standard curve', example: 'A Cq of 30 on a curve with slope -3.32 and intercept 40: about 1000 copies/reaction' },
    { name: 'Amplification efficiency', formula: 'efficiency = 10^(-1/slope) - 1', example: 'A slope of -3.32 gives 100%', note: 'A slope outside -3.1 to -3.6 means the curve cannot be trusted for quantification.' },
    { name: 'Log change in viral load', formula: 'log10(second result) - log10(first result)', example: '400 000 down to 4000 IU/mL: a 2 log10 fall', note: 'Only a change of about 0.5 log10 is bigger than assay noise.' },
    { name: 'Dilution series for a detection limit', formula: 'each tenfold dilution moves the Cq by about 3.3 cycles', example: 'A limit of detection at 50 copies/mL is 3.3 cycles later than 500 copies/mL' },
  ] },
  { title: 'Surveillance', src: ['ip-cdc-precautions', 'ip-cdc-appendixa'], items: [
    { name: 'Device-associated rate', formula: 'infections / device days x 1000', example: '6 infections in 1500 central line days: 4.0 per 1000 line days' },
    { name: 'Device utilisation', formula: 'device days / patient days', example: '1500 line days in 3000 patient days: 0.50' },
    { name: 'Attack rate', formula: 'cases / people at risk x 100', example: '12 cases among 40 patients on the unit: 30%' },
    { name: 'Contamination rate', formula: 'contaminated sets / sets drawn x 100', example: '38 of 1200 sets: 3.2%', note: 'Most laboratories hold the rate at or below 3%.' },
  ] },
];

const CALCS: string[] = ['cfu-calc', 'blood-volume', 'urine-plate', 'dtp-lab', 'parasitemia-calc', 'mic-panel', 'zone-lab', 'antibiogram-lab', 'ct-lab', 'rate-calc', 'igra-reader', 'tst-reader'];

export default function Formulas() {
  const visit = useProgress((s) => s.visit);
  useEffect(() => visit('formulas'), [visit]);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Formulas</h1>
        <p className="mt-1 text-muted-foreground">The bench numbers and rules, each with a worked example. Calculators sit at the bottom.</p>
      </div>
      {GROUPS.map((g) => (
        <section key={g.title}>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{g.title}</h2><Cite ids={g.src} /></div>
          <div className="overflow-hidden rounded-2xl border">
            {g.items.map((f) => (
              <div key={f.name} className="grid gap-1 border-b p-3 last:border-b-0 sm:grid-cols-[11rem_1fr]">
                <div className="text-sm font-semibold">{f.name}</div>
                <div className="space-y-0.5 text-sm">
                  <code className="block rounded bg-muted px-2 py-1 font-mono text-[13px]">{f.formula}</code>
                  <div className="text-muted-foreground">e.g. {f.example}</div>
                  {f.note && <div className="text-xs text-muted-foreground">{f.note}</div>}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Calculators</h2>
        {CALCS.map((k) => <div key={k}>{TOOLS[k]?.()}</div>)}
      </section>
    </div>
  );
}
