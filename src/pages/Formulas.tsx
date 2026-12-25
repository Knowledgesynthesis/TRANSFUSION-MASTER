import { useEffect } from 'react';
import { Cite } from '@/components/ui/Cite';
import { TOOLS } from '@/components/tools';
import { useProgress } from '@/store/progress';

interface F { name: string; formula: string; example: string; note?: string }
const GROUPS: { title: string; src: string[]; items: F[] }[] = [
  { title: 'Dose and response', src: ['us-aabb23', 'ne-cpg24', 'co-circular'], items: [
    { name: 'Red cell dose in a child', formula: 'volume (mL) = weight (kg) x desired rise (g/dL) x 3 to 5', example: 'A 12 kg child from 7.0 to 10.0 g/dL: 12 x 3 x 4 = about 144 mL', note: 'The factor depends on the hematocrit of the unit: 3 for a unit at about 60%, 5 for one at about 40%. Never exceed one unit.' },
    { name: 'Expected rise in an adult', formula: 'rise (g/dL) = hemoglobin in the unit (g) / blood volume (dL)', example: 'A 70 kg man has about 49 dL of blood; a unit carrying 55 g of hemoglobin raises him by about 1.1 g/dL', note: 'A small patient rises more from the same unit. No rise after two units means bleeding, hemolysis or a wrong sample.' },
    { name: 'Neonatal top-up', formula: '10 to 20 mL/kg over 3 to 4 hours', example: 'A 900 g infant at 15 mL/kg: 13.5 mL', note: '15 mL/kg raises hemoglobin by roughly 3 g/dL in a neonate.' },
    { name: 'Platelet dose', formula: 'one apheresis unit in an adult; 5 to 10 mL/kg in a child under 10 to 15 kg', example: 'A 9 kg infant at 10 mL/kg: 90 mL', note: 'One apheresis unit raises an average adult by 30 to 50 x 10^9/L.' },
    { name: 'Corrected count increment', formula: 'CCI = (post - pre count in 10^9/L) x body surface area (m2) / platelets given (x 10^11)', example: '24 - 10 = 14, x 1.8 m2 / 3.0 = 8400', note: 'Under 7500 at 10 to 60 minutes, twice, is refractoriness. Measure at 10 to 60 minutes for the immune question and at 18 to 24 hours for consumption.' },
  ] },
  { title: 'Plasma, fibrinogen and reversal', src: ['us-aabb23', 'co-circular'], items: [
    { name: 'Plasma dose', formula: '10 to 20 mL/kg', example: 'A 70 kg patient: 700 to 1400 mL, which is 3 to 6 units', note: 'That raises factor levels by roughly 20 to 30%. Four units will not move an INR of 1.6.' },
    { name: 'Cryoprecipitate dose', formula: 'units = (target - current fibrinogen in mg/dL) x plasma volume (dL) / fibrinogen per unit (mg)', example: 'From 90 to 200 mg/dL in a 70 kg adult with about 27 dL of plasma, at 250 mg per unit: about 12 units', note: 'A pool of 5 raises an adult by roughly 40 to 50 mg/dL. Fibrinogen concentrate is dosed in grams by weight instead.' },
    { name: 'Prothrombin complex concentrate', formula: 'units/kg by the INR band on the label, capped by weight at 100 kg', example: 'INR 4.5 at 90 kg: 35 units/kg x 90 = 3150 units', note: 'Give vitamin K with it, or the INR climbs again in 12 to 24 hours.' },
  ] },
  { title: 'Massive transfusion and calcium', src: ['bl-proppr', 'bl-crash2'], items: [
    { name: 'Massive transfusion in a child', formula: '40 mL/kg of any blood product in 24 hours', example: 'A 20 kg child: 800 mL, which is about 2.5 units', note: 'The adult definition of 10 units in 24 hours does not scale to children.' },
    { name: 'Blood volume', formula: '80 to 105 mL/kg in a neonate, 75 to 80 in an infant, 70 in a child, 65 to 70 in an adult', example: 'A 3.5 kg term newborn: about 290 mL in total', note: 'Everything in pediatric transfusion is a share of this number.' },
    { name: 'Calcium replacement', formula: '1 g of calcium chloride = 13.6 mmol; 1 g of calcium gluconate = 2.2 mmol of calcium', example: 'A 10 mL ampoule of 10% calcium chloride gives 13.6 mmol, three times the gluconate ampoule', note: 'Ionized calcium below 1.0 mmol/L during a massive transfusion predicts death; check it every few units.' },
    { name: 'Tranexamic acid in trauma', formula: '1 g over 10 minutes then 1 g over 8 hours, within 3 hours of injury', example: 'Given at 30 minutes it cuts death from bleeding; after 3 hours it does not', note: 'In children, 15 mg/kg to a maximum of 1 g.' },
  ] },
  { title: 'Exchange and the newborn', src: ['ne-cpg24', 'hd-mari'], items: [
    { name: 'Residual fraction in an exchange', formula: 'fraction remaining = e^-(volume exchanged / blood volume)', example: 'A double volume exchange (2 x blood volume) leaves about 13.5% of the original cells', note: 'A single volume leaves about 37%. Bilirubin falls less, roughly by half, because it comes back out of the tissues.' },
    { name: 'Reconstituted unit', formula: 'red cell volume = total volume x target hematocrit / unit hematocrit', example: '160 mL at a target of 0.50 from a unit at 0.60: 133 mL of cells and 27 mL of plasma' },
    { name: 'Intrauterine transfusion volume', formula: 'volume = fetoplacental volume x (target - starting hematocrit) / donor hematocrit', example: 'A 1.8 kg fetus with about 260 mL of fetoplacental blood, from 0.20 to 0.45 with a donor unit at 0.80: about 81 mL' },
    { name: 'Peak middle cerebral artery velocity', formula: 'multiples of the median by gestational age; 1.5 or more means significant fetal anemia', example: 'At 24 weeks the median is about 39.5 cm/s, so 1.5 multiples is about 59 cm/s', note: 'Sensitive but not specific: about one in eight positive results is a false alarm.' },
  ] },
  { title: 'Immune globulin and fetomaternal hemorrhage', src: ['hd-acog181'], items: [
    { name: 'Fetal bleed from an acid elution count', formula: 'fetal blood (mL) = percentage of fetal cells x maternal blood volume / 100', example: '1.2% of 5000 mL: 60 mL of fetal whole blood', note: 'Take the maternal volume as 5000 mL unless the weight says otherwise.' },
    { name: 'Vials of immune globulin', formula: 'vials = fetal blood (mL) / 30, rounded, then one more', example: '60 mL: 2 vials by arithmetic, so give 3', note: 'Round up when the first decimal is 5 or more, then add one vial either way. A standard 300 microgram vial covers 30 mL of fetal whole blood, which is 15 mL of cells.' },
  ] },
  { title: 'Apheresis and exchange', src: ['ap-asfa9'], items: [
    { name: 'Estimated plasma volume', formula: 'plasma volume (L) = 0.065 x weight (kg) x (1 - hematocrit)', example: '70 kg at a hematocrit of 0.40: 2.73 L', note: 'One plasma volume removes about 63% of what is in the plasma, 1.5 volumes about 78% and 2 volumes about 86%: the reason nobody exchanges more than 1.5.' },
    { name: 'Red cell exchange for sickle cell disease', formula: 'fraction of cells remaining = e^-(red cell volume exchanged / patient red cell volume)', example: 'To take hemoglobin S from 90% to 30%, exchange about 1.2 red cell volumes' },
    { name: 'Stem cell yield', formula: 'CD34 collected = peripheral CD34 (per microlitre) x volume processed (L) x efficiency / recipient weight', example: '40 per microlitre, 15 L processed at 50% efficiency in a 70 kg recipient: about 4.3 x 10^6/kg', note: '2 x 10^6/kg is the usual minimum, 5 x 10^6/kg the target.' },
  ] },
  { title: 'Finding units and reading a panel', src: ['ai-harris', 'ai-bcsh'], items: [
    { name: 'Antigen-negative units to screen', formula: 'units to screen = units needed / combined antigen-negative frequency', example: 'Anti-K with 91% of donors K-negative: 2 units need about 2.2 screened; add anti-Fya at 34% negative and it becomes about 6.5' },
    { name: 'Probability a panel conclusion is chance', formula: 'Fisher exact probability from the reactive and non-reactive cells', example: '3 positive and 3 negative cells fitting one antigen: p = 0.05, the accepted minimum', note: '5 positive and 3 negative gives p = 0.018, and 2 and 2 gives 0.167, which is why two cells each is not enough on its own.' },
    { name: 'Chance of an incompatible run', formula: 'p = (antigen-positive frequency)^n', example: 'Five K-positive units in a row at 9% positive: 0.09^5, about 1 in 169 000', note: 'The old version of this app taught that this happens. It does not: incompatibility across several units points at a second antibody or an autoantibody.' },
  ] },
  { title: 'Iron and donors', src: ['co-cfr61053', 'do-cfr63010'], items: [
    { name: 'Iron in a transfusion', formula: 'about 1 mg of iron per mL of transfused red cells, which is 200 to 250 mg per adult unit', example: '20 units over two years: about 4 to 5 g, enough to need monitoring', note: 'Chelation is considered after 10 to 20 transfusions or a ferritin above 1000 nanograms/mL.' },
    { name: 'Donation intervals', formula: 'whole blood 56 days, double red cells 112 days, platelets 2 days apart to 24 times a year', example: 'A donor who gave whole blood on 1 March may give again on 26 April' },
    { name: 'Residual infectious risk', formula: 'risk per unit = incidence per person-year x window period in days / 365', example: 'An incidence of 3 per 100 000 person-years with a 9-day window: about 1 in 1 350 000 units' },
  ] },
];

const CALCS: string[] = ['unit-response', 'peds-dose', 'neo-dose', 'cci-lab', 'cryo-dose', 'pcc-dose', 'reconstitute', 'iut-calc', 'kb-lab', 'hbs-calc', 'rce-planner', 'cd34-calc', 'k-load', 'iron-count', 'antigen-freq', 'xm-odds', 'p-value-lab', 'blood-budget', 'rate-planner', 'residual-risk'];

export default function Formulas() {
  const visit = useProgress((s) => s.visit);
  useEffect(() => visit('formulas'), [visit]);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Formulas</h1>
        <p className="mt-1 text-muted-foreground">Every number the blood bank and the bedside work with, each with a worked example. The calculators from across the site are collected at the bottom.</p>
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
