import type { CaseFile, Domain, Flashcard, Question, Source, Topic } from '../types';

/* ─────────────────────────── sources ───────────────────────────
   Every number a fact or a tool shows here is checked in transfusion-work/verified-aph.md.
   No ASFA table is reproduced: categories and grades are restated in plain words. */
const SOURCES: Source[] = [
  { id: 'ap-asfa9', label: 'Connelly-Smith L and others. Guidelines on the use of therapeutic apheresis in clinical practice: evidence-based approach from the Writing Committee of the American Society for Apheresis, the ninth special issue. J Clin Apher 2023;38:77-278', year: 2023, url: 'https://www.lifeservebloodcenter.org/webres/File/2023%20Apheresis%20Guidelines.pdf', note: 'the Wiley DOI page refused the fetch; read as the public full-text PDF. Per-disease technical notes were readable only for some fact sheets' },
  { id: 'ap-isth-ttp', label: 'Zheng XL and others. ISTH guidelines for treatment of thrombotic thrombocytopenic purpura. J Thromb Haemost 2020;18:2496-502', year: 2020, url: 'https://air.unimi.it/bitstream/2434/801979/2/jth.15010.pdf' },
  { id: 'ap-plasmic-val', label: 'External validation of the PLASMIC score for severe ADAMTS13 deficiency: validation cohort of 108 adults with microangiopathic haemolysis. J Thromb Haemost 2018', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5760324', note: 'read in PubMed Central; the derivation paper (Bendapudi, Lancet Haematol 2017) was not openly readable' },
  { id: 'ap-plasmic-items', label: 'PLASMIC score components and cut-offs (table). Research and Practice in Thrombosis and Haemostasis', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6332733/table/rth212160-tbl-0001', note: 'the component table alone was read in PubMed Central' },
  { id: 'ap-hercules', label: 'Scully M and others. Caplacizumab treatment for acquired thrombotic thrombocytopenic purpura (HERCULES). N Engl J Med 2019;380:335-46', year: 2019, url: 'https://air.unimi.it/bitstream/2434/622177/2/nejmoa1806311.pdf' },
  { id: 'ap-cablivi', label: 'FDA package insert: CABLIVI (caplacizumab-yhdp) for injection, revised 12/2025', year: 2026, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/761112s018lbl.pdf' },
  { id: 'ap-adzynma', label: 'FDA package insert: ADZYNMA (ADAMTS13, recombinant-krhn) for injection, revised 9/2026', year: 2026, url: 'https://fda.gov/media/173756/download' },
  { id: 'ap-pexivas', label: 'Walsh M and others. Plasma exchange and glucocorticoids in severe ANCA-associated vasculitis (PEXIVAS). N Engl J Med 2020;382:622-31', year: 2020, url: 'https://research.birmingham.ac.uk/files/94061154/nejmoa1803537.pdf' },
  { id: 'ap-larsen', label: 'Larsen FS and others. High-volume plasma exchange in patients with acute liver failure: an open randomised controlled trial. J Hepatol 2016;64:69-78', year: 2016, url: 'https://read.qxmd.com/read/26325537/high-volume-plasma-exchange-in-patients-with-acute-liver-failure-an-open-randomised-controlled-trial', note: 'the journal full text is paywalled; every number used here was read in the abstract record' },
  { id: 'ap-ambar', label: "Boada M and others. A randomized, controlled clinical trial of plasma exchange with albumin replacement for Alzheimer's disease: primary results of the AMBAR study. Alzheimers Dement 2020;16:1412-25", year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7984263' },
  { id: 'ap-williams', label: 'Williams ME, Balogun RA. Principles of separation: indications and therapeutic targets for plasma exchange. Clin J Am Soc Nephrol 2014;9:181-90', year: 2014, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3878701' },
  { id: 'ap-icu', label: 'Bauer PR and others. Plasma exchange in the intensive care unit: a narrative review. Intensive Care Med 2022', year: 2022, url: 'https://link.springer.com/content/pdf/10.1007/s00134-022-06793-z.pdf' },
  { id: 'ap-peds', label: 'Therapeutic apheresis: is it safe in children with kidney disease? Pediatr Nephrol 2024;39:2451-7', year: 2024, url: 'https://link.springer.com/article/10.1007/s00467-024-06346-0' },
  { id: 'ap-waa', label: 'Using the World Apheresis Association registry helps to improve the treatment quality of therapeutic apheresis. Transfus Med Hemother 2021;48:234-9', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8406346' },
  { id: 'ap-citrate', label: 'Lee G, Arepally GM. Anticoagulation techniques in apheresis: from heparin to citrate and beyond. J Clin Apher 2012;27:117-25', year: 2012, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3366026' },
  { id: 'ap-acei', label: 'Hemodynamic collapse following therapeutic plasma exchange in a patient receiving an angiotensin receptor blocker. Cureus 2020;12:e7028', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/7081960' },
  { id: 'ap-fib', label: 'A pilot study on the replacement of fibrinogen with fibrinogen concentrates during therapeutic plasma exchange with mild to moderate bleeding risk. J Clin Med 2024;13:7662', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11676064/' },
  { id: 'ap-ig', label: 'Properties of major serum immunoglobulin classes and subclasses (table). Journal of the Peripheral Nervous System 2018', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6033159/table/jns12262-tbl-0001' },
  { id: 'ap-rbcx', label: 'Kelly S. Automated red blood cell exchange for sickle cell disease: logistics, risks and benefits. Hematology Am Soc Hematol Educ Program 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10905321/' },
  { id: 'ap-po-rbcx', label: 'Red blood cell exchange: formulas, targets and technique (PathologyOutlines, transfusion medicine)', year: 2024, url: 'https://pathologyoutlines.com/topic/transfusionmedrbcexchange.html', note: 'secondary source, used for the exchange arithmetic because the primary derivation sits in licensed textbooks' },
  { id: 'ap-fcr', label: 'Red blood cell exchange: fraction of cells remaining, education handout (Terumo BCT)', year: 2025, url: 'https://www.terumobct.com/content/dam/terumo-bct/local-documents/access-point/ap-(ts)/RBCX%20FCR%20Education%20Handout.pdf', note: 'manufacturer education sheet; used only for the FCR definition the machine applies' },
  { id: 'ap-nadler', label: 'Nadler total blood volume equation, as stated in a clinical trial protocol (NCT03095391)', year: 2017, url: 'https://cdn.clinicaltrials.gov/large-docs/91/NCT03095391/Prot_000.pdf', note: 'the protocol prints the coefficients but mislabels the result "plasma volume"; the equation gives total blood volume in litres' },
  { id: 'ap-bvcalc', label: 'Blood volume: Nadler equation and blood volume per kg (Omni Calculator)', year: 2026, url: 'https://www.omnicalculator.com/health/blood-volume', note: 'secondary cross-check of the Nadler coefficients and of adult blood volume per kg' },
  { id: 'ap-leuko-meta', label: 'Leukapheresis for the management of hyperleukocytosis in acute myeloid leukemia: a systematic review and meta-analysis. Transfusion 2020;60:2360-9', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8631180' },
  { id: 'ap-cd34', label: 'Large volume leukapheresis is efficient and safe even in small children up to 15 kg body weight. Blood Transfus 2016;15:85-92', year: 2016, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5269433' },
  { id: 'ap-cd34b', label: 'Quantification of peripheral blood CD34+ cells prior to stem cell harvesting by leukapheresis: a single centre experience. Hematol Transfus Cell Ther 2018;40:213-8', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6098175' },
  { id: 'ap-cdc-babesia', label: 'CDC: clinical care of babesiosis', year: 2026, url: 'https://www.cdc.gov/babesiosis/hcp/clinical-care/' },
  { id: 'ap-cdc-malaria', label: 'CDC: treatment of severe malaria', year: 2026, url: 'https://www.cdc.gov/malaria/hcp/clinical-guidance/treatment-of-severe-malaria-1.html' },
  { id: 'ap-lipid', label: 'Lipoprotein apheresis: indications, devices and effect (Endotext)', year: 2024, url: 'https://www.endotext.org/wp-content/uploads/pdfs/lipoprotein-apheresis.pdf' },
  { id: 'ap-circular', label: 'Circular of Information for the Use of Human Blood and Blood Components, June 2024', year: 2024, url: 'https://weareblood.org/wp-content/uploads/2024/10/Circular-of-Information-for-the-Use-of-Human-Blood-and-Blood-Components-June-2024.pdf' },
];

/* ═══════════════════════ topic 1: how apheresis works ═══════════════════════ */

const BASICS: Topic = {
  id: 'aph-basics',
  name: 'How apheresis works',
  short: 'Basics',
  pillar: 'apheresis',
  hue: 225,
  icon: 'GitBranch',
  oneLiner: 'One exponential governs everything: each plasma volume exchanged removes the same FRACTION, never the same amount. Learn that curve and the rest of apheresis follows.',
  bigIdeas: [
    'Removal is exponential, not linear. One plasma volume takes out 63%, the second adds 23% and the third only 9%. That is why nobody exchanges three volumes: you pay triple for a tenth more.',
    'Only what is in the vessels can be reached. IgM is about 90% intravascular and comes out in one session; IgG keeps 30 to 45% of its pool outside the vessels and refills between sessions, which is why IgG diseases need a course and not a single run.',
    'The machine does not treat the disease. It buys time while an immunosuppressant, a chemotherapy or a transplant works. An exchange programme with no plan for what caused the antibody is a programme that never ends.',
    'Citrate is the commonest complication, and it is arithmetic: the citrate load is the inlet flow divided by the anticoagulant ratio, per kilogram. Slow the draw or widen the ratio and the tingling stops.',
    'Albumin replacement strips fibrinogen on the same exponential as the target. One plasma volume leaves about 37% of it, and it takes 96 to 120 h to come back.',
    'Children are not small adults here: a fixed 180 mL circuit is 4% of an adult blood volume and 22% of a 10 kg child, which is why the paediatric question is always "does this need a red cell prime?".',
  ],
  tools: ['tpe-circuit', 'removal-curve', 'fluid-chooser', 'citrate-watch'],
  facts: [
    {
      title: 'Terms: what each procedure actually removes',
      body: '- Therapeutic plasma exchange: plasma is separated, discarded, and replaced litre for litre with albumin or plasma. This is what "TPE" means and what almost every plasma indication uses.\n- Plasmapheresis: strictly, plasma removal without full replacement, as in donor plasma collection. In clinical speech the two words get swapped, which matters when a consult says "plasmapheresis" and means a 1.5-volume exchange with albumin.\n- Cytapheresis: a cell fraction is removed and the plasma returned. Named by the cell taken: erythrocytapheresis (red cells), leukocytapheresis, thrombocytapheresis.\n- Immunoadsorption: plasma is separated, run over a column that binds immunoglobulin, and the patient\u2019s own plasma is returned. No replacement fluid is needed, so there is no fibrinogen loss and no albumin bill, but the column is expensive and not available everywhere.\n- Extracorporeal photopheresis: mononuclear cells are collected, exposed to 8-methoxypsoralen and ultraviolet A, and returned.',
      src: ['ap-asfa9', 'ap-williams'],
      varies: true,
    },
    {
      title: 'Terms: the five numbers on every prescription',
      body: '- Plasma volume (the dose unit): blood volume x (1 - haematocrit). The prescription is written in plasma volumes, not in litres.\n- Volume processed: how much WHOLE BLOOD passes the separator. For cell procedures the prescription is in blood volumes processed, usually 1.5 to 2.\n- Extracorporeal volume: the blood sitting in the circuit at any moment, about 180 mL on a centrifugal machine and 125 mL on a membrane set.\n- Inlet-to-anticoagulant ratio: parts of whole blood drawn per part of citrate added, written 9:1 to 14:1. A LARGER first number means LESS citrate.\n- Replacement fluid: 5% albumin, plasma, or a mixture. Immunoadsorption and cell procedures need none.',
      src: ['ap-williams', 'ap-citrate', 'ap-peds'],
    },
    {
      title: 'Terms: the ASFA categories, and why the grade matters as much',
      body: 'The American Society for Apheresis grades 166 indications across 91 diseases in its ninth edition (2023), which is the current one: no tenth edition has appeared.\n- Category I: accepted first-line therapy, alone or with other treatment.\n- Category II: accepted second-line therapy.\n- Category III: the optimum role is not established, so each decision is individualised. This is the biggest group, 91 of the 166.\n- Category IV: published evidence shows it ineffective or harmful; ethics committee approval is advised if it is used anyway.\nThe counts are 27 category I, 44 II, 91 III and 4 IV, which is the real message: most of therapeutic apheresis is category III.\nEvery indication also carries a GRADE, where the number is the strength of the recommendation (1 strong, 2 weak) and the letter is the quality of the evidence (A high, B moderate, C low or very low). TTP is I, 1A and fulminant Wilson disease is I, 1C: both first line, but one rests on trials and the other on biology plus case series. Quoting a category without its grade throws away half the information.',
      src: ['ap-asfa9'],
    },
    {
      title: 'How the blood is split: centrifuge against membrane',
      body: '- Centrifugal separation sorts by DENSITY, spinning at 2000 to 2500 rpm. It extracts about 80% of the plasma presented, uses citrate, holds about 180 mL in the circuit and runs at inlet flows of 10 to 150 mL/min. It can take any cell fraction, so it is what a blood bank owns.\n- Membrane separation sorts by MOLECULAR SIZE. It extracts only about 30% of the plasma, so 3 to 4 times the calculated blood volume has to be processed; it uses heparin, holds about 125 mL and needs a dialysis-grade flow near 150 mL/min. It cannot do cell procedures at all.\nWhere a nephrology unit does plasma exchange on a dialysis platform, it is usually membrane separation, and that is why its runs look longer and its anticoagulation different.',
      src: ['ap-williams'],
      varies: true,
    },
    {
      title: 'Estimating the plasma volume',
      body: '- Adults: plasma volume = Nadler blood volume x (1 - haematocrit). Nadler, in litres, is 0.3669 x height(m)^3 + 0.03219 x weight(kg) + 0.6041 for men and 0.3561 x height(m)^3 + 0.03308 x weight(kg) + 0.1833 for women.\n- Bedside adult shortcut: 0.065 L/kg x (1 - haematocrit), which is blood volume taken as 65 mL/kg. For a 70 kg adult at a haematocrit of 0.40 that is 2730 mL against 2894 mL from Nadler, about 6% apart.\n- Children: 80 x weight(kg) x (1 - haematocrit) mL.\nAt a haematocrit of 0.40 the plasma volume is 60% of blood volume; at 0.20 it is 80%. An anaemic patient therefore needs MORE replacement fluid for the same prescription, which is the step people skip.',
      src: ['ap-nadler', 'ap-bvcalc', 'ap-peds'],
    },
    {
      title: 'The exponential, and why 1.5 volumes is the answer',
      body: 'Exchange removes a fixed fraction, not a fixed amount, because the replacement fluid dilutes what is left as you go. The fraction remaining is e to the power of minus the number of plasma volumes exchanged.\n- 1.0 plasma volume: 37% left, 63% removed.\n- 1.5 plasma volumes: 22% left, 78% removed.\n- 2.0 plasma volumes: 13.5% left, 86% removed.\n- 3.0 plasma volumes: 5% left.\nStated the other way, the first volume removes 63%, the second adds 23% and the third adds 9%. Almost every prescription is 1 to 1.5 plasma volumes because beyond that the extra albumin, the extra citrate and the extra hour buy single-figure percentages.',
      src: ['ap-williams', 'ap-peds'],
    },
    {
      title: 'What you can reach, and what rebounds',
      body: 'Only the intravascular pool is in the circuit.\n- IgM is about 90% intravascular, with a half-life of 5 to 6 days. One exchange of 1.2 plasma volumes removes about 0.3 g of it, and little redistributes back, which is why hyperviscosity from an IgM paraprotein often needs one or two procedures and no more.\n- IgG keeps 30 to 45% of its pool outside the vessels, with a half-life of 23 to 28 days for IgG1, IgG2 and IgG4. The same exchange removes about 10 g, and the extravascular pool then refills the plasma over the following day. Antibody-mediated disease therefore needs a course of 5 to 7 over 1 to 2 weeks, timed every other day so the compartments re-equilibrate between runs.\n- Fibrinogen is entirely intravascular, so it falls on exactly the same curve as the target.',
      src: ['ap-williams', 'ap-icu', 'ap-ig'],
      varies: true,
    },
    {
      title: 'Choosing the replacement fluid',
      body: '- 5% albumin is the default. It carries no transfusion-transmitted infection risk, no plasma protein allergy and no extra citrate, and it needs no blood group.\n- Plasma is the replacement when plasma itself is the treatment (immune TTP, where it supplies ADAMTS13) or when the patient cannot afford to lose clotting factors (high-volume exchange in acute liver failure, alveolar haemorrhage, a biopsy within 24 h).\n- Cryoprecipitate-poor plasma keeps ADAMTS13 and carries less von Willebrand factor, so it is an accepted alternative in TTP.\n- A mixture is common in practice: albumin for the first 70% and plasma for the last 30%, so the session ends with factors in the circulation.\nA litre of 5% albumin contains 50 g of albumin, so a 3 L exchange is about 150 g.',
      src: ['ap-isth-ttp', 'ap-larsen', 'ap-williams'],
      varies: true,
    },
    {
      title: 'The coagulopathy albumin leaves behind',
      body: 'Fibrinogen follows the same exponential as everything else intravascular, so one plasma volume of albumin leaves about 37% of it. A pilot study of exchange with electrolyte and albumin replacement worked on an assumed fall of about 60% per procedure, started from a mean fibrinogen of 1.62 g/L (162 mg/dL), and cites fibrinogen and factor XIII recovery over 96 to 120 h, incomplete even 48 to 96 h after the last exchange. A daily Monday-to-Friday course therefore never lets it return to baseline. Measure fibrinogen before the third and every later run, and either put plasma in the last part of the volume or move the exchange to alternate days.',
      src: ['ap-fib', 'ap-williams'],
    },
    {
      title: 'Citrate: the arithmetic of the commonest complication',
      body: 'ACD-A is 3% citrate: 112 mmol/L, 21.3 mg/mL. Citrate works by chelating ionised calcium, so the side effect is the mechanism.\n- Citrate load (mg/kg/min) = anticoagulant flow x 21.3 / weight, and the anticoagulant flow is the inlet flow divided by the ratio. At 60 mL/min with a 12:1 ratio in a 70 kg adult that is 1.52 mg/kg/min.\n- A load of 1 to 1.8 mg/kg/min lowers ionised calcium by 25 to 35%. Serum citrate above 2.5 mmol/L is linked to hypotension.\n- Citrate is cleared in the Krebs cycle in liver, kidney and skeletal muscle with a half-life of about 36 minutes, and 18 to 20% leaves unchanged in urine. Liver failure and renal failure both prolong that, so the same load produces a deeper fall.\n- Normal ionised calcium is 1.10 to 1.40 mmol/L. Tetany is described below 1.10, and fatal arrhythmia has been reported below 0.80 mmol/L (3.2 mg/dL).',
      src: ['ap-citrate'],
    },
    {
      title: 'Replacing the calcium',
      body: '- Measure IONISED calcium. Citrate binds calcium without destroying it, so total calcium can read normal or high while the ionised fraction is dangerously low.\n- Prophylaxis: oral calcium carbonate 2 g about 30 minutes before, for a patient who has reacted before. Routine prophylaxis for everyone is not advised.\n- Treatment: calcium gluconate 10%, 5 to 10 mL over 10 to 15 minutes, or 10 mL in 100 mL of saline piggybacked to the return line, repeated every 4 to 6 h by ionised calcium. Add 1 g of calcium gluconate per litre of albumin replacement.\n- Children: calcium gluconate 0.2 mmol/kg per dose when albumin-corrected calcium falls below 8 mg/dL.\n- A continuous infusion is standard for leukapheresis of 3 blood volumes or more; avoid it where there is significant cardiac disease. Magnesium sulfate 1 to 2 g helps cramps that persist after calcium, because citrate chelates magnesium too.\n- Never add calcium to a bag of citrated plasma.',
      src: ['ap-citrate', 'ap-peds'],
    },
    {
      title: 'Hold the ACE inhibitor',
      body: 'Blood meeting the circuit activates factor XII and the prekallikrein-bradykinin system. An ACE inhibitor blocks bradykinin breakdown, so the bradykinin accumulates and the patient flushes and drops their blood pressure, sometimes catastrophically. In one series of 299 patients, 4.7% were taking an ACE inhibitor and ALL of them reacted when albumin was the replacement. Withhold for 24 to 48 h before the exchange, up to 72 h for a long-acting drug. Data on angiotensin receptor blockers are limited to case reports. Overall, about 9% of plasma exchanges in that review produced some adverse reaction (range 1.5 to 25%).',
      src: ['ap-acei'],
    },
    {
      title: 'Access, complications and what the registry shows',
      body: 'Plasma exchange needs flows a standard cannula cannot give: two large peripheral veins where the patient has them, otherwise a rigid dual-lumen central catheter, or an arteriovenous fistula in a long programme. In a paediatric kidney series a central catheter was used in 79.8% and a fistula in 4.6%.\nThe World Apheresis Association registry covers about 104 000 procedures in 15 651 patients: adverse events occurred in 2.3% of procedures in 2018 (0.6% mild, 1.6% moderate, 0.1% severe), down from 11% in 2003. Severe events run at about 8 to 10 per 10 000 procedures, most often hypotension (26.8% of severe events) or urticaria and conjunctivitis (19.5%); 5 of 46 severe events were access problems. One death in about 104 000 treatments was judged possibly related.',
      src: ['ap-waa', 'ap-peds'],
      updated: 'Updated 2025',
    },
    {
      title: 'Children: the circuit is the problem',
      body: 'The circuit volume is fixed; the patient is not. A 180 mL centrifugal circuit is under 4% of a 70 kg adult\u2019s blood volume and about 22% of a 10 kg child\u2019s.\n- Prime the circuit with red cells when the extracorporeal volume exceeds 10 to 15% of total blood volume, when the child weighs under 30 kg, or when the predicted haematocrit after filling falls below 25%.\n- Estimate blood volume at 80 mL/kg and plasma volume at 80 x weight x (1 - haematocrit) mL. Prescribe 1 to 1.5 plasma volumes as in adults.\n- Replace calcium at 0.2 mmol/kg per dose of calcium gluconate for an albumin-corrected calcium below 8 mg/dL; small children on citrate need it more often, not less.\n- A red cell prime must be irradiated and fresh where the unit would otherwise sit in the circuit against a neonate.',
      src: ['ap-peds', 'ap-williams'],
    },
  ],
  traps: [
    'Prescribing 3 plasma volumes "to be sure". The third volume removes 9%, and costs an extra hour of citrate, a third more albumin and a measurable fibrinogen deficit.',
    'Reading the inlet-to-anticoagulant ratio backwards. 9:1 delivers MORE citrate than 14:1, so the Spectra number is not interchangeable with the Fresenius number.',
    'Chasing total calcium during a run. Citrate-bound calcium still counts in the total assay; only the ionised value falls.',
    'Treating an IgG-mediated disease with a single exchange. The extravascular pool refills the plasma within a day, so one run is a blood test, not a treatment.',
    'Forgetting the ACE inhibitor on the drug chart. It is the one medication that turns a routine albumin exchange into a hypotensive emergency.',
    'Running a child on an adult circuit without checking the extracorporeal share. The machine fills before anyone notices the haemoglobin it took to do so.',
  ],
};

const Q_BASICS: Question[] = [
  { id: 'aph-basics-1', topic: 'aph-basics', stem: 'A 70 kg man with a haematocrit of 0.40 is prescribed a 1.5 plasma volume exchange for myasthenic crisis. Roughly what proportion of his circulating IgG is removed by that single procedure, before any redistribution?', choices: ['37%', '50%', '63%', '78%', '95%'], answer: 3, why: 'The fraction remaining is e to the power of minus the plasma volumes exchanged, so 1.5 volumes leaves 22% and removes 78%. 37% is the fraction REMAINING after one volume and 63% the amount removed by one volume, which is the usual confusion. 95% would need about 3 plasma volumes, which nobody prescribes because the third volume contributes only 9%.', src: ['ap-williams'] },
  { id: 'aph-basics-2', topic: 'aph-basics', stem: 'During a plasma exchange a patient reports tingling round the mouth and in both hands. Total calcium on a sample sent 10 minutes earlier is 9.6 mg/dL. What explains the picture?', choices: ['The total calcium is reassuring, so these symptoms are anxiety on the machine', 'Citrate has chelated the calcium, so the ionised fraction is low', 'Albumin replacement has diluted the calcium, which the total calcium would show', 'Hypomagnesaemia alone, which does not affect calcium measurement at all', 'Hyperventilation, which raises the ionised calcium fraction'], answer: 1, why: 'Citrate binds calcium rather than removing it, so the chelated calcium is still counted in a total calcium assay while the ionised fraction, the physiologically active one, has fallen. The correct test is ionised calcium. Hyperventilation lowers ionised calcium by raising pH rather than raising it, and hypomagnesaemia from citrate contributes to cramps but does not explain a normal total with symptoms.', src: ['ap-citrate'] },
  { id: 'aph-basics-3', topic: 'aph-basics', stem: 'A 10 kg child needs plasma exchange for atypical haemolytic uraemic syndrome. The centrifugal circuit holds 180 mL. What does that figure drive?', choices: ['Whether the circuit must be primed with red cells', 'The number of plasma volumes that should be prescribed', 'The inlet-to-anticoagulant ratio that should be selected', 'The choice between albumin and plasma replacement', 'The maximum flow rate the vascular access can sustain'], answer: 0, why: 'At 80 mL/kg the child has 800 mL of blood, so a 180 mL circuit is about 22% of it: well above the 10 to 15% threshold at which the circuit is primed with red cells, and the child is also under 30 kg. The prescription stays at 1 to 1.5 plasma volumes whatever the child weighs, and the fluid choice follows the disease, not the circuit.', src: ['ap-peds'] },
  { id: 'aph-basics-4', topic: 'aph-basics', stem: 'Which statement about ASFA categories and grades is correct?', choices: ['Category I always carries the grade 1A, by definition', 'Category III means that apheresis has been shown to be harmful', 'Category IV indications have no published evidence either way', 'The grade letter gives the strength of the recommendation', 'A grade of 2C is weak, on low-quality evidence'], answer: 4, why: 'In the GRADE system the number is the strength of the recommendation (1 strong, 2 weak) and the letter is the quality of the evidence (A high, B moderate, C low or very low), so 2C is weak and low-quality. Category I spans 1A to 1C: TTP is 1A and fulminant Wilson disease 1C. Category III means the optimum role is not established, while category IV is the one where published evidence shows ineffectiveness or harm.', src: ['ap-asfa9'] },
  { id: 'aph-basics-5', topic: 'aph-basics', stem: 'A patient on a daily albumin exchange programme for anti-glomerular basement membrane disease is due a renal biopsy tomorrow. Fibrinogen today, before the fourth exchange, is 120 mg/dL. What should change?', choices: ['Nothing: a fibrinogen of 120 mg/dL is adequate for a renal biopsy', 'Give cryoprecipitate before the next exchange, then proceed', 'Switch to immunoadsorption for the remainder of the course', 'Replace part of the volume with plasma, or biopsy first', 'Stop the programme until fibrinogen is above 200 mg/dL'], answer: 3, why: 'Fibrinogen is wholly intravascular, so a further plasma volume of albumin would leave about 37% of 120 mg/dL, under 50 mg/dL, and it takes 96 to 120 h to recover. Giving plasma for the last part of the volume, or doing the biopsy first, solves it. Cryoprecipitate before an exchange simply gets removed, immunoadsorption is not available on a day\u2019s notice in most centres, and stopping treatment in active anti-GBM disease costs kidneys.', src: ['ap-fib', 'ap-williams'] },
  { id: 'aph-basics-6', topic: 'aph-basics', stem: 'A nephrology unit performs plasma exchange on a membrane separator. Compared with a centrifugal machine, what follows?', choices: ['It needs 3 to 4 times the blood volume processed', 'It can also perform a red cell or white cell exchange', 'It extracts about 80% of the plasma presented to it', 'It uses citrate anticoagulation rather than heparin', 'Its extracorporeal circuit volume is larger'], answer: 0, why: 'A membrane filter separates by size and takes only about 30% of the plasma presented, so 3 to 4 times the calculated blood volume must pass through it. It uses heparin rather than citrate, has a smaller circuit (about 125 mL against 180 mL) and cannot separate cells at all, so no red cell or white cell procedure is possible on it.', src: ['ap-williams'] },
  { id: 'aph-basics-7', topic: 'aph-basics', stem: 'Which drug on the admission list most needs to be stopped before a plasma exchange with albumin replacement?', choices: ['Atorvastatin', 'Lisinopril', 'Levothyroxine', 'Omeprazole', 'Amlodipine'], answer: 1, why: 'An ACE inhibitor blocks bradykinin breakdown while the circuit activates the prekallikrein-bradykinin system, and in one series every patient taking one reacted with flushing and hypotension during albumin exchange. It is withheld for 24 to 48 h, longer for a long-acting agent. None of the other drugs interacts with the circuit; amlodipine may contribute to hypotension but does not cause the bradykinin syndrome.', src: ['ap-acei'] },
  { id: 'aph-basics-8', topic: 'aph-basics', stem: 'A consultant asks for "two plasma volumes, to clear the antibody properly". What is the strongest argument against?', choices: ['The machine cannot process that volume safely in one run', 'Two plasma volumes cause irreversible hypogammaglobulinaemia', 'Albumin is never available in that quantity at short notice', 'The second volume adds 23% and the third 9%, at rising cost', 'Antibody removal is linear, so a second volume doubles the effect'], answer: 3, why: 'Removal is exponential: the first plasma volume takes 63%, the second adds 23% and the third 9%, so the marginal return collapses while citrate load, albumin cost and procedure time all rise linearly. Machines handle two volumes without difficulty, and the hypogammaglobulinaemia that follows a course is transient and expected rather than irreversible. The last option states the error the question is testing.', src: ['ap-williams'] },
];

const FC_BASICS: Flashcard[] = [
  { id: 'fc-aph-basics-1', topic: 'aph-basics', front: 'Fraction remaining after exchanging x plasma volumes', back: 'e to the power of minus x. 1.0 volume leaves 37%, 1.5 leaves 22%, 2.0 leaves 13.5%, 3.0 leaves 5%.' },
  { id: 'fc-aph-basics-2', topic: 'aph-basics', front: 'Removal by the first, second and third plasma volume', back: '63%, then a further 23%, then a further 9%. The reason almost every prescription is 1 to 1.5 volumes.' },
  { id: 'fc-aph-basics-3', topic: 'aph-basics', front: 'Estimated plasma volume, adult and child', back: 'Adult: Nadler blood volume x (1 - haematocrit), or the bedside 0.065 L/kg x (1 - Hct). Child: 80 x weight(kg) x (1 - Hct) mL.' },
  { id: 'fc-aph-basics-4', topic: 'aph-basics', front: 'Intravascular share and half-life of IgM and IgG', back: 'IgM about 90% intravascular, half-life 5 to 6 days. IgG has 30 to 45% extravascular, half-life 23 to 28 days for IgG1, IgG2 and IgG4.' },
  { id: 'fc-aph-basics-5', topic: 'aph-basics', front: 'ASFA categories I to IV', back: 'I first-line, II second-line, III role not established and individualised, IV ineffective or harmful. Of 166 indications, 91 are category III.' },
  { id: 'fc-aph-basics-6', topic: 'aph-basics', front: 'What the grade 1B means', back: 'Strong recommendation (1) on moderate-quality evidence (B). The number is strength, the letter is evidence quality.' },
  { id: 'fc-aph-basics-7', topic: 'aph-basics', front: 'Citrate load formula and the symptomatic band', back: 'Load (mg/kg/min) = (inlet flow / ratio) x 21.3 / weight. 1 to 1.8 mg/kg/min lowers ionised calcium by 25 to 35%.' },
  { id: 'fc-aph-basics-8', topic: 'aph-basics', front: 'Ionised calcium thresholds in apheresis', back: 'Normal 1.10 to 1.40 mmol/L. Tetany below 1.10. Fatal arrhythmia reported below 0.80 mmol/L (3.2 mg/dL).' },
  { id: 'fc-aph-basics-9', topic: 'aph-basics', front: 'When to prime the paediatric circuit with red cells', back: 'Extracorporeal volume above 10 to 15% of total blood volume, weight under 30 kg, or predicted haematocrit after filling below 25%.' },
  { id: 'fc-aph-basics-10', topic: 'aph-basics', front: 'ACE inhibitor before plasma exchange', back: 'Withhold 24 to 48 h (up to 72 h for long-acting). Bradykinin accumulates and causes flushing and hypotension, especially with albumin replacement.' },
  { id: 'fc-aph-basics-11', topic: 'aph-basics', front: 'Adverse event rate for therapeutic apheresis', back: 'World Apheresis Association registry: 2.3% of procedures in 2018, of which 0.1% severe; about 8 to 10 severe events per 10 000 procedures.' },
];

const C_BASICS: CaseFile[] = [
  {
    id: 'case-aph-basics-1',
    topic: 'aph-basics',
    title: 'The first exchange of a course',
    setting: 'A 64 kg woman, 1.62 m, haematocrit 0.33, is admitted with a 4-day history of ascending weakness and areflexia. Neurology asks for plasma exchange for Guillain-Barre syndrome. Her drug chart lists ramipril, metformin and atorvastatin.',
    steps: [
      {
        prompt: 'What do you prescribe for the first procedure?',
        data: [
          { label: 'Weight', value: '64 kg' },
          { label: 'Height', value: '1.62 m' },
          { label: 'Haematocrit', value: '0.33', flag: 'low' },
          { label: 'Fibrinogen', value: '310 mg/dL' },
        ],
        choices: [
          { text: '1 to 1.5 plasma volumes with albumin, every other day, 5 procedures', correct: true, feedback: 'Right. Guillain-Barre syndrome is ASFA category I grade 1A for exchange, prescribed at 1 to 1.5 plasma volumes, daily or every other day, with albumin or plasma. Five procedures over 1 to 2 weeks is the usual course, and alternate days let the extravascular IgG pool re-equilibrate between runs.' },
          { text: '2 plasma volumes daily for 5 days, with albumin', feedback: 'Too much. The second plasma volume adds 23% and doubles the citrate, the albumin and the fibrinogen loss. Daily runs for 5 days also leave fibrinogen no time to recover, as it needs 96 to 120 h.' },
          { text: '1 to 1.5 plasma volumes with plasma replacement', feedback: 'Plasma is not needed. The target is IgG and there is nothing to replace, so albumin avoids plasma protein allergy and transfusion-related lung injury for no loss of effect.' },
          { text: 'Immunoglobulin instead, because exchange is second line here', feedback: 'Immunoglobulin is a reasonable alternative, but not because exchange is second line: both are category I and equivalent in Guillain-Barre syndrome. Giving both adds nothing.' },
        ],
      },
      {
        prompt: 'Her plasma volume works out at about 2.2 L. What do you do about the drug chart before she goes on the machine?',
        choices: [
          { text: 'Hold the ramipril for 24 to 48 h', correct: true, feedback: 'Yes. The circuit activates factor XII and the prekallikrein-bradykinin system; an ACE inhibitor stops bradykinin being broken down. In one series every patient on an ACE inhibitor flushed and became hypotensive during albumin exchange.' },
          { text: 'Hold the atorvastatin, which is protein-bound and will be removed', feedback: 'Statins are not the problem. Removal of a highly protein-bound drug matters for dosing, not for safety during the run, and no reaction is described.' },
          { text: 'Hold the metformin because of the citrate load', feedback: 'Citrate does not interact with metformin. Metformin is held around contrast and acute kidney injury, not around apheresis.' },
          { text: 'Change nothing; she has taken all three for years', feedback: 'Tolerance over years says nothing about the first contact with an extracorporeal circuit. This is the single commonest avoidable cause of hypotension on the machine.' },
        ],
      },
      {
        prompt: 'Twenty minutes in, at an inlet flow of 55 mL/min on a 13:1 ratio, she reports tingling round her mouth. What is the first move?',
        data: [
          { label: 'Inlet flow', value: '55 mL/min' },
          { label: 'Ratio', value: '13:1' },
          { label: 'Citrate load', value: '1.41 mg/kg/min', flag: 'high' },
          { label: 'Blood pressure', value: '118/70 mmHg' },
        ],
        choices: [
          { text: 'Slow the inlet flow and widen the ratio, and give calcium', correct: true, feedback: 'Correct. The citrate load is the inlet flow divided by the ratio, so both levers cut it directly. A load of 1 to 1.8 mg/kg/min drops ionised calcium by 25 to 35%, which is exactly this picture.' },
          { text: 'Send a total calcium and wait for the result', feedback: 'Total calcium will read normal: citrate binds calcium without removing it. Waiting lets the tingling become carpopedal spasm.' },
          { text: 'Stop the procedure and abandon the course', feedback: 'An overreaction. Citrate reactions are managed by calcium and by cutting the load, not by abandoning a category I grade 1A treatment.' },
          { text: 'Give a fluid bolus', feedback: 'Her blood pressure is fine and this is not hypovolaemia. Fluid does nothing for chelated calcium.' },
        ],
      },
      {
        prompt: 'Before the third procedure, fibrinogen is 135 mg/dL. The plan is albumin again. What do you do?',
        data: [
          { label: 'Fibrinogen', value: '135 mg/dL', flag: 'low' },
          { label: 'Procedures so far', value: '2, on alternate days' },
          { label: 'Bleeding', value: 'none' },
          { label: 'Planned procedures', value: 'none' },
        ],
        choices: [
          { text: 'Proceed with albumin and recheck fibrinogen before the next run', correct: true, feedback: 'Reasonable. With no bleeding and no invasive procedure planned, a predicted post-exchange fibrinogen near 50 mg/dL recovers over 96 to 120 h on an alternate-day schedule. Rechecking before each run from here is the discipline that keeps it safe.' },
          { text: 'Replace the whole volume with plasma', feedback: 'Overtreatment. It exposes her to several units of plasma, with its allergy and lung injury risk, to correct a number that is not causing bleeding.' },
          { text: 'Give fibrinogen concentrate before the exchange', feedback: 'It would be removed by the procedure that follows. Anything given before an exchange follows the same exponential out.' },
          { text: 'Abandon the remaining procedures', feedback: 'Stopping a category I treatment halfway for an asymptomatic fibrinogen is the wrong trade. She has a neurological disease that is still progressing.' },
        ],
      },
    ],
    takeaway: 'Prescribe in plasma volumes, choose albumin unless plasma is itself the treatment, hold the ACE inhibitor, and remember that citrate load is a number you control with two dials.',
    src: ['ap-asfa9', 'ap-citrate', 'ap-acei', 'ap-fib'],
  },
  {
    id: 'case-aph-basics-2',
    topic: 'aph-basics',
    title: 'A 9 kg child on an adult machine',
    setting: 'A 9 kg girl of 14 months with atypical haemolytic uraemic syndrome is referred for plasma exchange while complement testing is pending. The unit has a centrifugal machine with a 180 mL circuit. Her haemoglobin is 6.8 g/dL (68 g/L) and her haematocrit 0.21.',
    steps: [
      {
        prompt: 'What is her estimated blood volume and plasma volume?',
        data: [
          { label: 'Weight', value: '9 kg' },
          { label: 'Haemoglobin', value: '6.8 g/dL (68 g/L)', flag: 'low' },
          { label: 'Haematocrit', value: '0.21', flag: 'low' },
          { label: 'Circuit volume', value: '180 mL' },
        ],
        choices: [
          { text: 'About 720 mL of blood and 569 mL of plasma', correct: true, feedback: 'Correct: 80 mL/kg gives 720 mL, and 80 x 9 x (1 - 0.21) is 569 mL of plasma. Note how anaemia raises the plasma share: at a haematocrit of 0.21, plasma is 79% of blood volume.' },
          { text: 'About 630 mL of blood and 410 mL of plasma', feedback: 'That uses 70 mL/kg and an adult-range haematocrit. The paediatric apheresis figure is 80 mL/kg, and her haematocrit of 0.21 leaves a much larger plasma fraction.' },
          { text: 'About 900 mL of blood and 450 mL of plasma', feedback: 'The blood volume is too high for 9 kg and the plasma fraction has been taken as half, which would need a haematocrit of 0.50.' },
          { text: 'Blood volume cannot be estimated without her height', feedback: 'Nadler needs height, but it is an adult equation. Under 25 kg the literature uses 80 mL/kg.' },
        ],
      },
      {
        prompt: 'The circuit holds 180 mL. What does that mean for this child?',
        choices: [
          { text: 'It is about 25% of her blood volume, so prime the circuit with red cells', correct: true, feedback: 'Yes: 180 of 720 mL is 25%, far above the 10 to 15% threshold. She is also under 30 kg and already at a haematocrit of 0.21, so all three triggers for a red cell prime are met.' },
          { text: 'It is acceptable because the machine returns the blood at the end', feedback: 'The problem is during the run, not at the end. Filling the circuit from an anaemic 9 kg child drops her circulating volume and haematocrit immediately.' },
          { text: 'Prime with 5% albumin instead, which avoids a donor exposure', feedback: 'An albumin prime fixes the volume but not the red cell mass. At a haematocrit of 0.21 she cannot afford to dilute further.' },
          { text: 'Halve the prescription to 0.5 plasma volumes to compensate', feedback: 'The prescription and the circuit are separate problems. Halving the dose undertreats the disease and does nothing about the 180 mL that fills the machine.' },
        ],
      },
      {
        prompt: 'Which red cell unit do you ask for to prime the circuit?',
        choices: [
          { text: 'Irradiated, fresh, group-compatible red cells', correct: true, feedback: 'Right. The prime sits in contact with a small child for the whole procedure, so fresh cells limit the potassium and lactate load, and irradiation is standard practice for a neonatal or small-infant prime.' },
          { text: 'The oldest unit in the fridge, to protect inventory', feedback: 'The wrong trade entirely. An older unit delivers the highest potassium and the lowest 2,3-DPG straight into a 9 kg child.' },
          { text: 'Washed cells only, to remove the additive solution', feedback: 'Washing is sometimes used for very small volumes, but it is not the primary requirement, and it shortens the unit\u2019s life to 24 h.' },
          { text: 'Any unit, since the prime is returned at the end', feedback: 'The prime is in her circulation throughout, and in a child this size that is a quarter of her blood volume.' },
        ],
      },
      {
        prompt: 'During the run her albumin-corrected calcium is 7.6 mg/dL and she is irritable. What do you give?',
        data: [
          { label: 'Corrected calcium', value: '7.6 mg/dL', flag: 'low' },
          { label: 'Weight', value: '9 kg' },
        ],
        choices: [
          { text: 'Calcium gluconate 0.2 mmol/kg, so about 1.8 mmol', correct: true, feedback: 'Correct. The paediatric figure is 0.2 mmol/kg per dose for an albumin-corrected calcium below 8 mg/dL, given into the return line or a separate vein.' },
          { text: 'Oral calcium carbonate 2 g', feedback: 'That is the adult prophylactic dose given 30 minutes before a procedure, not a treatment for symptoms during one, and it is far too much for 9 kg.' },
          { text: 'Nothing: citrate reactions settle when the procedure ends', feedback: 'Waiting it out is how a tingle becomes tetany. Small children on citrate need calcium more often, not less.' },
          { text: 'Add calcium to the replacement plasma bag', feedback: 'Never. Calcium added to citrated plasma clots the bag. It goes into the return line or a separate vein.' },
        ],
      },
    ],
    takeaway: 'In a small child the circuit, not the prescription, is the hazard: work out the extracorporeal share first, prime with fresh irradiated red cells above 10 to 15%, and dose calcium by weight.',
    src: ['ap-peds', 'ap-citrate'],
  },
];

/* ═══════════ topic 2: TTP and the other plasma exchange indications ═══════════ */

const TTP: Topic = {
  id: 'tpe-ttp',
  name: 'Thrombotic thrombocytopenic purpura and the other indications',
  short: 'TTP + list',
  pillar: 'apheresis',
  hue: 215,
  icon: 'Zap',
  oneLiner: 'Thrombocytopenia with schistocytes and no other cause is a medical emergency with a 90% mortality untreated. Start exchange on the clinical picture, not on the ADAMTS13 result.',
  bigIdeas: [
    'Two cells and a film make the diagnosis: thrombocytopenia plus microangiopathic haemolysis with no other explanation. Waiting for the pentad or for ADAMTS13 before starting is how patients die.',
    'The PLASMIC score turns the hunch into a number. In external validation, 0 of 49 low-score patients and 16 of 25 high-score patients had ADAMTS13 activity under 10%.',
    'Current first-line immune TTP is exchange PLUS a corticosteroid PLUS caplacizumab, with rituximab added. Exchange alone has not been standard of care since 2019.',
    'Caplacizumab is a brake, not a cure: it blocks the von Willebrand A1 domain so platelets stop sticking, while the immunosuppression does the real work. Stopping it before ADAMTS13 recovers invites exacerbation.',
    'Congenital TTP is a different disease with a different treatment: enzyme replacement or plasma infusion, not exchange, because there is no autoantibody to remove.',
    'Across the other 90 ASFA diseases the pattern is the same question: is there a circulating pathogenic molecule, is it big, and is it intravascular? If yes, exchange has a role. If the lesion is a gene or a cell, it does not.',
  ],
  tools: ['plasmic-ttp', 'ttp-course', 'indication-finder', 'pe-evidence'],
  facts: [
    {
      title: 'Terms: the thrombotic microangiopathies',
      body: '- Thrombotic microangiopathy: a pathological pattern, not a diagnosis. Platelet-rich thrombi in small vessels cause mechanical red cell destruction (schistocytes), consumption of platelets and organ ischaemia.\n- ADAMTS13: the metalloprotease that cleaves ultra-large von Willebrand factor multimers as they unfurl on endothelium. Without it the multimers stay long and sticky and catch platelets.\n- Immune TTP: an autoantibody inhibits or clears ADAMTS13. This is about 95% of adult cases and the only form plasma exchange treats.\n- Congenital TTP (Upshaw-Schulman syndrome): biallelic ADAMTS13 mutations. No antibody, so nothing to remove: the treatment is the enzyme or plasma.\n- Severe deficiency is conventionally activity below 10%, which is the cut-off the PLASMIC score was built to predict.',
      src: ['ap-isth-ttp', 'ap-plasmic-val'],
    },
    {
      title: 'Terms: response, remission, exacerbation, relapse, refractory',
      body: '- Clinical response: platelet count at or above 150 x10^9/L (150 000/microlitre) with a falling LDH, sustained for 2 consecutive days, allowing exchange to stop.\n- Exacerbation: recurrence within 30 days of stopping exchange. In HERCULES it struck 28 of 73 placebo patients (38%) against 3 of 72 on caplacizumab (4%).\n- Relapse: recurrence more than 30 days after stopping. Caplacizumab moves events from exacerbation to relapse rather than abolishing them: 8% relapsed on drug against 0% on placebo.\n- Refractory: no platelet rise, or a continuing fall, despite daily exchange and immunosuppression. Zero of 72 caplacizumab patients were refractory against 3 of 73 (4%) on placebo.',
      src: ['ap-hercules'],
    },
    {
      title: 'The PLASMIC score: the seven items',
      body: 'Each item scores one point.\n- Platelets under 30 x10^9/L (30 000/microlitre)\n- Creatinine under 2.0 mg/dL\n- Haemolysis: indirect bilirubin above 2 mg/dL, OR reticulocytes above 2.5%, OR undetectable haptoglobin\n- No active cancer in the past year\n- No solid organ or stem cell transplant\n- INR under 1.5\n- MCV under 90 fL\nThe logic is visible in the items: TTP consumes platelets hard, spares the kidney relative to haemolytic uraemic syndrome, does not consume fibrinogen or prolong the INR the way disseminated intravascular coagulation does, and is not what cancer and transplant patients usually have.',
      src: ['ap-plasmic-items'],
    },
    {
      title: 'What each PLASMIC band means',
      body: 'In an external validation cohort of 108 adults with microangiopathic haemolysis:\n- Low, 0 to 4 points: 0 of 49 had ADAMTS13 activity under 10%.\n- Intermediate, 5 points: 2 of 34 (6%).\n- High, 6 to 7 points: 16 of 25 (64%).\nThe c-statistic was 0.94 (95% CI 0.88 to 0.98). A low score is the useful end: it is good enough to look harder for another cause before committing a patient to a central line and daily exchange. A high score does not replace the assay, it justifies starting before the assay returns.',
      src: ['ap-plasmic-val'],
    },
    {
      title: 'The first six hours',
      body: '- Send ADAMTS13 activity and inhibitor BEFORE the first exchange, and do not wait for the result.\n- Start plasma exchange at 1 to 1.5 plasma volumes daily with plasma replacement. ASFA category I, grade 1A: the only plasma exchange indication in haematology at that strength.\n- Add a corticosteroid. ISTH makes this a STRONG recommendation on very low certainty evidence, and specifies no single agent or dose.\n- Add caplacizumab: conditional recommendation, moderate certainty, started early and ideally once the diagnosis is confirmed.\n- If exchange cannot start within hours, infuse plasma as a bridge. It supplies ADAMTS13 without removing antibody, so it is a holding measure, not a treatment.\n- Transfuse platelets only for life-threatening bleeding or before a critical procedure, not to correct a number.',
      src: ['ap-asfa9', 'ap-isth-ttp'],
    },
    {
      title: 'Caplacizumab: dose, and when to stop',
      body: 'Caplacizumab is a nanobody against the A1 domain of von Willebrand factor, so platelets cannot bind the multimers. The label was revised in December 2025 and now covers adults AND children of 12 years and older, given with plasma exchange and immunosuppression.\n- 11 mg intravenously at least 15 minutes before the first exchange, then 11 mg subcutaneously after that exchange.\n- 11 mg subcutaneously daily after each further exchange.\n- 11 mg subcutaneously daily for 30 days after the LAST exchange, extendable by up to 28 days if ADAMTS13 activity stays suppressed.\n- Stop the drug after more than 2 recurrences on treatment. Withhold it for 7 days before elective surgery or an invasive procedure.\nBleeding is the price: any bleeding event in 65% against 48% on placebo, serious bleeding in 11% against 1%, most often epistaxis and gum bleeding.',
      src: ['ap-cablivi', 'ap-hercules'],
      updated: 'Updated 2025',
    },
    {
      title: 'What HERCULES actually showed',
      body: '145 patients, 72 on caplacizumab and 73 on placebo, all receiving exchange and immunosuppression.\n- Primary endpoint, time to platelet normalisation: median 2.69 against 2.88 days, rate ratio 1.55 (95% CI 1.09 to 2.19, P = 0.01). The medians are close; the rate ratio is where the effect sits.\n- Composite of TTP-related death, recurrence or major thromboembolism during treatment: 9 of 72 (12%) against 36 of 73 (49%), P < 0.001.\n- Mean exchange days 5.8 against 9.4; mean hospital days 9.9 against 14.4.\nRead that together: the drug does not shorten the illness by much, it stops the illness coming back while the immunosuppression works, and it halves the number of exchanges a patient has to sit through.',
      src: ['ap-hercules'],
    },
    {
      title: 'Rituximab, pregnancy, and congenital disease',
      body: '- Rituximab added to corticosteroid and exchange: conditional recommendation, very low certainty, for a first event and for relapse. In remission with low ADAMTS13 activity and no clinical signs, pre-emptive rituximab is also conditional.\n- Pregnancy with immune TTP and reduced ADAMTS13 activity but no symptoms: STRONG recommendation to treat prophylactically, with an example threshold of activity under 30 U/dL.\n- Congenital TTP in remission: plasma infusion or watch-and-wait, conditional, with an example regimen of 10 to 15 mL/kg every 1 to 3 weeks. ISTH recommends AGAINST factor VIII concentrate.\n- Recombinant ADAMTS13 (ADZYNMA) is licensed for CONGENITAL TTP only, in adults and children: prophylaxis 40 IU/kg intravenously every other week, adjustable to weekly; on demand 40 IU/kg on day 1, 20 IU/kg on day 2, then 15 IU/kg daily until 2 days after the event resolves.',
      src: ['ap-isth-ttp', 'ap-adzynma'],
      updated: 'Updated 2026',
    },
    {
      title: 'Neurological indications',
      body: '- Guillain-Barre syndrome: category I, grade 1A for exchange and 1B for immunoadsorption. 1 to 1.5 plasma volumes, daily or every other day, albumin or plasma; immunoadsorption up to 3 plasma volumes with no replacement. Exchange and immunoglobulin are equivalent and are not combined; the ninth edition says data are insufficient on exchange after immunoglobulin fails.\n- Myasthenia gravis: category I, grade 1B for acute short-term treatment of moderate to severe disease, dropping to category II grade 2B for long-term treatment. Exchange works faster than immunoglobulin, which is what decides it in a crisis.\n- Chronic inflammatory demyelinating polyradiculoneuropathy: category I, grade 1B, alongside steroid and immunoglobulin.\n- Neuromyelitis optica spectrum disorder, acute attack: category II, grade 1B for exchange and 1C for immunoadsorption; maintenance is category III, grade 2C.\n- NMDA-receptor autoimmune encephalitis: category I, grade 1C.',
      src: ['ap-asfa9'],
      varies: true,
    },
    {
      title: 'Kidney indications, and what PEXIVAS changed',
      body: '- Anti-glomerular basement membrane disease: category I grade 1C with diffuse alveolar haemorrhage, category I grade 1B if dialysis-independent, and category III grade 2B if dialysis-dependent without haemorrhage. Three sub-lines, not one entry.\n- ANCA-associated vasculitis: the ninth edition places granulomatosis with polyangiitis and microscopic polyangiitis in category III, grade 1B, and eosinophilic granulomatosis in category III grade 2C. PEXIVAS randomised 704 patients with an eGFR under 50 mL/min/1.73 m2 or alveolar haemorrhage to 7 exchanges of 60 mL/kg albumin within 14 days: death or end-stage kidney disease occurred in 100 of 352 (28.4%) against 109 of 352 (31.0%), hazard ratio 0.86 (95% CI 0.65 to 1.13, P = 0.27).\n- Recurrent focal segmental glomerulosclerosis in a transplant: category I grade 1B.\n- Antibody-mediated rejection and living-donor desensitisation: category I grade 1B for ABO-compatible grafts; rejection in an ABO-incompatible graft is category II grade 1B.\n- Atypical haemolytic uraemic syndrome: category I grade 2C for factor H autoantibody, category III grade 2C for complement gene mutations.',
      src: ['ap-asfa9', 'ap-pexivas'],
      updated: 'Updated 2025',
    },
    {
      title: 'Liver, metabolic and the newest fact sheets',
      body: '- Acute liver failure: HIGH-VOLUME exchange is category I grade 1A; standard-volume exchange is category III grade 2B. Larsen randomised 182 patients to 3 days of exchange at 8 to 12% of ideal body weight with plasma: hospital survival 58.7% against 47.8%, hazard ratio 0.56 (95% CI 0.36 to 0.86, P = 0.0083), with no benefit in those who went on to transplant.\n- Fulminant Wilson disease: category I grade 1C. Free copper from a necrotic liver causes Coombs-negative haemolysis, and exchange removes albumin-bound copper far faster than a chelator.\n- Severe hypertriglyceridaemic pancreatitis: category III grade 1C acutely, 2C for relapse prevention. Triglycerides fall on insulin, fasting and fluids alone.\n- Hyperviscosity from a monoclonal gammopathy: category I grade 1B symptomatic, 1C as prophylaxis before rituximab.\n- Alzheimer disease is a NEW ninth-edition fact sheet: AMBAR randomised 347 patients, and the daily-living score declined 52% less (P = 0.03) while the cognitive score missed significance (66% less, P = 0.06); only the moderate subgroup gained on both.',
      src: ['ap-asfa9', 'ap-larsen', 'ap-ambar'],
      updated: 'Updated 2025',
    },
    {
      title: 'Where immunoglobulin is the equal, or the better, choice',
      body: '- Equivalent: Guillain-Barre syndrome, where exchange and immunoglobulin give the same outcome and combining them adds nothing.\n- Immunoglobulin preferred where access is the problem: a small child, a patient with no central access, a unit with no apheresis service out of hours.\n- Exchange preferred where speed decides: myasthenic crisis, hyperviscosity, fulminant anti-GBM disease with alveolar haemorrhage. Removal is immediate; immunomodulation is not.\n- Exchange preferred where immunoglobulin is contraindicated: IgA deficiency with anti-IgA, renal failure, thrombotic risk.\n- Important trap: an exchange performed within about 2 weeks of immunoglobulin removes the immunoglobulin as well. Sequence them deliberately or you undo the first treatment with the second.',
      src: ['ap-asfa9', 'ap-williams'],
      varies: true,
    },
    {
      title: 'When to stop, and what stopping means',
      body: 'Exchange stops when the platelet count has been at or above 150 x10^9/L for 2 consecutive days with a falling LDH. There is no tapering schedule with evidence behind it; stopping abruptly and watching the count daily is the usual practice. What must NOT stop at the same time is the immunosuppression: an exacerbation within 30 days happens because the autoantibody is still there. If ADAMTS13 activity is still under 10 U/dL, caplacizumab continues, which is why the label allows a further 28 days. The commonest serious error in the second week is declaring victory on a normal platelet count while ADAMTS13 activity has never been rechecked.',
      src: ['ap-isth-ttp', 'ap-cablivi'],
    },
  ],
  traps: [
    'Waiting for ADAMTS13 before starting exchange. The assay takes days in most centres, and untreated TTP has a mortality near 90%.',
    'Waiting for the classic pentad. Fever and renal failure are late and often absent; thrombocytopenia with schistocytes and no other cause is enough.',
    'Transfusing platelets to "cover" a count of 12 x10^9/L in untreated TTP. Platelets feed the microthrombi, and the indication is life-threatening bleeding only.',
    'Treating congenital TTP with plasma exchange. There is no antibody to remove: the treatment is recombinant ADAMTS13 or plasma infusion.',
    'Quoting ANCA-associated vasculitis as a category I indication. PEXIVAS found a hazard ratio of 0.86 with a confidence interval crossing 1, and the ninth edition reflects it.',
    'Stopping caplacizumab the day exchange stops while ADAMTS13 activity is still suppressed. That is the recipe for an exacerbation.',
  ],
};

const Q_TTP: Question[] = [
  { id: 'tpe-ttp-1', topic: 'tpe-ttp', stem: 'A 34-year-old woman has platelets 14 x10^9/L, haemoglobin 8.1 g/dL (81 g/L), creatinine 1.1 mg/dL, bilirubin 3.4 mg/dL, undetectable haptoglobin, INR 1.1, MCV 86 fL, no cancer and no transplant. Schistocytes are present. What is her PLASMIC score and the implication?', choices: ['5, intermediate risk, so wait for ADAMTS13', '6, high risk, so start exchange now', '7, high risk, so start exchange now', '7, but the score only applies after ADAMTS13 returns', '4, low risk, so look for another cause'], answer: 2, why: 'All seven items are met: platelets under 30, creatinine under 2.0, haemolysis, no cancer, no transplant, INR under 1.5 and MCV under 90. A score of 6 to 7 carried severe ADAMTS13 deficiency in 16 of 25 validation patients, which justifies starting exchange before the assay returns. The score is designed precisely to be used before the result, not after.', src: ['ap-plasmic-items', 'ap-plasmic-val'] },
  { id: 'tpe-ttp-2', topic: 'tpe-ttp', stem: 'Which combination is current first-line treatment for a first episode of immune TTP?', choices: ['Plasma exchange alone, daily until the count recovers', 'Plasma infusion with a corticosteroid, daily', 'Recombinant ADAMTS13 with a corticosteroid, daily', 'Plasma exchange with a corticosteroid, daily', 'Plasma exchange, a corticosteroid and caplacizumab'], answer: 4, why: 'ISTH recommends adding a corticosteroid to exchange (strong recommendation) and adding caplacizumab (conditional, moderate certainty), with rituximab conditionally added as well. Exchange alone has not been standard since 2019. Plasma infusion is only a bridge when exchange cannot start, and recombinant ADAMTS13 is licensed for congenital disease, not immune disease.', src: ['ap-isth-ttp'] },
  { id: 'tpe-ttp-3', topic: 'tpe-ttp', stem: 'In HERCULES, what was the effect of caplacizumab on the composite of TTP-related death, recurrence or major thromboembolic event during treatment?', choices: ['12% against 49%', '28% against 31%', '4% against 38%', '49% against 12%', 'No significant difference'], answer: 0, why: 'The composite occurred in 9 of 72 (12%) on caplacizumab against 36 of 73 (49%) on placebo, P < 0.001. The 4% against 38% figures are the exacerbation rates alone, a component of that composite, and 28% against 31% is the PEXIVAS primary outcome in ANCA vasculitis, a different trial entirely.', src: ['ap-hercules'] },
  { id: 'tpe-ttp-4', topic: 'tpe-ttp', stem: 'A 7-year-old with recurrent thrombocytopenia and haemolysis since infancy has ADAMTS13 activity under 5% with no detectable inhibitor, and both parents have intermediate activity. What is the treatment?', choices: ['Recombinant ADAMTS13, or regular plasma infusion', 'Daily plasma exchange until the platelet count normalises', 'Rituximab with a corticosteroid, then maintenance', 'Caplacizumab alongside daily plasma exchange', 'Eculizumab, a complement inhibitor'], answer: 0, why: 'Absent inhibitor with intermediate parental activity is congenital TTP, so there is no autoantibody to remove and exchange has nothing to do. ADZYNMA (recombinant ADAMTS13) is licensed for congenital disease at 40 IU/kg every other week for prophylaxis, and plasma infusion at 10 to 15 mL/kg every 1 to 3 weeks is the alternative. Immunosuppression and caplacizumab treat the immune form, and eculizumab treats complement-mediated disease.', src: ['ap-adzynma', 'ap-isth-ttp'] },
  { id: 'tpe-ttp-5', topic: 'tpe-ttp', stem: 'A 58-year-old with granulomatosis with polyangiitis has an eGFR of 22 mL/min/1.73 m2 and no alveolar haemorrhage. The registrar asks for plasma exchange as category I therapy. What do you say?', choices: ['Agree: this is a category I grade 1A indication', 'Agree, but only once dialysis is already needed', 'Refuse: it is category IV, meaning harmful', 'Agree, because exchange reduces serious infection', 'The ninth edition places it in category III after PEXIVAS'], answer: 4, why: 'PEXIVAS randomised 704 such patients and found death or end-stage kidney disease in 28.4% with exchange against 31.0% without, hazard ratio 0.86 with a confidence interval crossing 1, and the ninth edition accordingly lists granulomatosis with polyangiitis as category III grade 1B. It is not category IV, since harm was not shown. The infection reduction in that trial came from the reduced-dose glucocorticoid arm, not from exchange.', src: ['ap-asfa9', 'ap-pexivas'] },
  { id: 'tpe-ttp-6', topic: 'tpe-ttp', stem: 'A patient with acute liver failure from paracetamol is referred for plasma exchange. Which prescription has category I grade 1A support?', choices: ['Standard-volume exchange with albumin, daily for 5 days', 'High-volume exchange with plasma, daily for 3 days', 'Standard-volume exchange with plasma, on alternate days', 'High-volume exchange with albumin, daily until transplant', 'A single 2 plasma volume exchange with albumin replacement'], answer: 1, why: 'Larsen randomised 182 patients to high-volume exchange with plasma at 8 to 12% of ideal body weight on 3 consecutive days, and hospital survival rose from 47.8% to 58.7%, hazard ratio 0.56 (95% CI 0.36 to 0.86). Standard-volume exchange is only category III grade 2B. Albumin replacement would strip the clotting factors these patients barely make, and the benefit was confined to patients who did not go on to transplant.', src: ['ap-asfa9', 'ap-larsen'] },
  { id: 'tpe-ttp-7', topic: 'tpe-ttp', stem: 'A patient with Guillain-Barre syndrome has had 5 days of intravenous immunoglobulin with no improvement. Neurology now asks for plasma exchange "to add the second treatment". What is the problem?', choices: ['Plasma exchange becomes category III once immunoglobulin has failed', 'Exchange after immunoglobulin carries a high thrombotic risk', 'Exchange soon after immunoglobulin removes the immunoglobulin', 'Immunoglobulin blocks the separator membrane and stops the run', 'Nothing: combining the two is standard practice in this disease'], answer: 2, why: 'The two treatments are equivalent, combining them adds nothing, and an exchange performed soon after immunoglobulin simply removes it. The ninth edition states explicitly that there are insufficient data to conclude on efficacy after immunoglobulin has failed. There is no thrombotic contraindication to the sequence and immunoglobulin does not affect centrifugal separation.', src: ['ap-asfa9'] },
  { id: 'tpe-ttp-8', topic: 'tpe-ttp', stem: 'A patient with immune TTP has had platelets above 150 x10^9/L for two days with a falling LDH on exchange, steroid and caplacizumab. ADAMTS13 activity is 6 U/dL. What should happen?', choices: ['Stop the exchange and the caplacizumab together today', 'Stop exchange, continue caplacizumab and immunosuppression', 'Continue daily exchange until ADAMTS13 exceeds 50 U/dL', 'Stop exchange and give prophylactic platelet transfusions', 'Stop everything and arrange weekly outpatient blood counts'], answer: 1, why: 'The stopping rule for exchange is a platelet count at or above 150 x10^9/L for two days with a falling LDH, so exchange stops. Caplacizumab does not: activity under 10 U/dL means the autoantibody is still active, and the label allows up to 28 extra days of daily dosing for exactly this situation. Continuing exchange to an arbitrary ADAMTS13 level has no evidence behind it, and prophylactic platelets are never indicated in TTP.', src: ['ap-isth-ttp', 'ap-cablivi'] },
];

const FC_TTP: Flashcard[] = [
  { id: 'fc-tpe-ttp-1', topic: 'tpe-ttp', front: 'The seven PLASMIC items', back: 'Platelets under 30 x10^9/L; creatinine under 2.0 mg/dL; haemolysis (bilirubin above 2, reticulocytes above 2.5%, or absent haptoglobin); no cancer in a year; no transplant; INR under 1.5; MCV under 90 fL.' },
  { id: 'fc-tpe-ttp-2', topic: 'tpe-ttp', front: 'PLASMIC bands and severe ADAMTS13 deficiency in validation', back: '0 to 4 points: 0 of 49. 5 points: 2 of 34 (6%). 6 to 7 points: 16 of 25 (64%). C-statistic 0.94.' },
  { id: 'fc-tpe-ttp-3', topic: 'tpe-ttp', front: 'First-line immune TTP in 2026', back: 'Plasma exchange (category I, grade 1A) plus a corticosteroid (strong) plus caplacizumab (conditional, moderate certainty), with rituximab added.' },
  { id: 'fc-tpe-ttp-4', topic: 'tpe-ttp', front: 'Caplacizumab dosing', back: '11 mg IV before the first exchange, then 11 mg SC after each exchange, then 11 mg SC daily for 30 days after the last exchange, extendable 28 days if ADAMTS13 stays low.' },
  { id: 'fc-tpe-ttp-5', topic: 'tpe-ttp', front: 'HERCULES headline', back: 'TTP death, recurrence or major thromboembolism 12% against 49% (P < 0.001); exacerbation 4% against 38%; mean exchange days 5.8 against 9.4; serious bleeding 11% against 1%.' },
  { id: 'fc-tpe-ttp-6', topic: 'tpe-ttp', front: 'When plasma exchange stops in TTP', back: 'Platelets at or above 150 x10^9/L for 2 consecutive days with a falling LDH. Immunosuppression and caplacizumab continue.' },
  { id: 'fc-tpe-ttp-7', topic: 'tpe-ttp', front: 'Treatment of congenital TTP', back: 'Recombinant ADAMTS13 40 IU/kg every other week, or plasma infusion 10 to 15 mL/kg every 1 to 3 weeks. Not plasma exchange, and not factor VIII concentrate.' },
  { id: 'fc-tpe-ttp-8', topic: 'tpe-ttp', front: 'What PEXIVAS showed', back: '704 patients, 7 exchanges of 60 mL/kg albumin: death or end-stage kidney disease 28.4% against 31.0%, hazard ratio 0.86 (95% CI 0.65 to 1.13).' },
  { id: 'fc-tpe-ttp-9', topic: 'tpe-ttp', front: 'High-volume plasma exchange in acute liver failure', back: '8 to 12% of ideal body weight with plasma on 3 days. Survival 58.7% against 47.8%, hazard ratio 0.56 (95% CI 0.36 to 0.86). Category I grade 1A; standard volume is only III, 2B.' },
  { id: 'fc-tpe-ttp-10', topic: 'tpe-ttp', front: 'Anti-GBM disease: the three sub-lines', back: 'Alveolar haemorrhage I, 1C. Dialysis-independent I, 1B. Dialysis-dependent with no haemorrhage III, 2B.' },
  { id: 'fc-tpe-ttp-11', topic: 'tpe-ttp', front: 'Platelet transfusion in TTP', back: 'Only for life-threatening bleeding or before a critical procedure. Never to correct the count.' },
];

const C_TTP: CaseFile[] = [
  {
    id: 'case-tpe-ttp-1',
    topic: 'tpe-ttp',
    title: 'Confusion, bruising and a film',
    setting: 'A 41-year-old woman presents with 3 days of bruising, fatigue and intermittent confusion. She takes no medicines and has no past history. The film shows 4 to 6 schistocytes per high-power field.',
    steps: [
      {
        prompt: 'The first results are back. What is the next step?',
        data: [
          { label: 'Platelets', value: '11 x10^9/L (11 000/\u00b5L)', flag: 'low' },
          { label: 'Haemoglobin', value: '7.9 g/dL (79 g/L)', flag: 'low' },
          { label: 'Creatinine', value: '1.0 mg/dL' },
          { label: 'LDH', value: '1420 U/L', flag: 'high' },
          { label: 'INR', value: '1.1' },
          { label: 'Direct antiglobulin test', value: 'negative' },
        ],
        choices: [
          { text: 'Send ADAMTS13, then start plasma exchange and a corticosteroid without waiting for it', correct: true, feedback: 'Correct. The sample must be drawn before the first exchange, but nothing waits for the result: the PLASMIC score here is 7, and untreated TTP carries a mortality near 90%.' },
          { text: 'Transfuse platelets to cover the count of 11 x10^9/L', feedback: 'No. Platelets feed the microthrombi. The indication is life-threatening bleeding or a critical procedure, and bruising is neither.' },
          { text: 'Wait for ADAMTS13 before committing to a central line', feedback: 'The assay takes days in most centres. That delay is the single commonest avoidable cause of death in this disease.' },
          { text: 'Start eculizumab for atypical haemolytic uraemic syndrome', feedback: 'A normal creatinine with profound thrombocytopenia points to TTP, not to complement-mediated disease, which hits the kidney hardest.' },
        ],
      },
      {
        prompt: 'What do you prescribe for the exchange itself?',
        choices: [
          { text: '1 to 1.5 plasma volumes daily, with plasma replacement', correct: true, feedback: 'Yes. Plasma is the treatment here, not just the volume: it supplies the ADAMTS13 she lacks while the exchange removes the autoantibody and the ultra-large multimers. Cryoprecipitate-poor plasma is an acceptable alternative.' },
          { text: '1 to 1.5 plasma volumes daily, with 5% albumin', feedback: 'Albumin removes the antibody but replaces no enzyme. In TTP the replacement fluid is half the treatment.' },
          { text: '2 plasma volumes daily, with plasma', feedback: 'The second volume adds 23% removal for twice the plasma exposure and citrate. Daily 1 to 1.5 volumes is the standard prescription.' },
          { text: 'Plasma infusion alone at 15 mL/kg daily', feedback: 'Infusion supplies enzyme but removes no antibody, and the volume needed to match an exchange is unachievable. It is a bridge when exchange cannot start, not a substitute.' },
        ],
      },
      {
        prompt: 'ADAMTS13 returns at under 5% with a positive inhibitor. What else goes on the chart today?',
        data: [
          { label: 'ADAMTS13 activity', value: '<5%', flag: 'low' },
          { label: 'Inhibitor', value: 'present' },
          { label: 'Age', value: '41' },
        ],
        choices: [
          { text: 'Caplacizumab, and plan rituximab', correct: true, feedback: 'Right. Caplacizumab is a conditional recommendation on moderate certainty and should start early: 11 mg intravenously before an exchange, then 11 mg subcutaneously after each one. Rituximab is conditionally recommended alongside the corticosteroid.' },
          { text: 'Recombinant ADAMTS13, since activity is under 5%', feedback: 'ADZYNMA is licensed for congenital TTP. A positive inhibitor makes this immune disease, where the problem is an antibody rather than an absent gene.' },
          { text: 'Splenectomy', feedback: 'A historical salvage option for refractory disease, not a first-line step in 2026.' },
          { text: 'Nothing further; exchange and steroid are sufficient', feedback: 'That was the standard before 2019. Without caplacizumab, 38% of HERCULES placebo patients had an exacerbation against 4% on drug.' },
        ],
      },
      {
        prompt: 'On day 6 her platelets are 212 x10^9/L and have been above 150 for two days, with LDH falling to 240 U/L. ADAMTS13 is 7 U/dL. What now?',
        data: [
          { label: 'Platelets', value: '212 x10^9/L' },
          { label: 'LDH', value: '240 U/L' },
          { label: 'ADAMTS13 activity', value: '7 U/dL', flag: 'low' },
        ],
        choices: [
          { text: 'Stop exchange, continue caplacizumab and immunosuppression', correct: true, feedback: 'Correct. Exchange stops on the two-day platelet rule, but activity under 10 U/dL says the autoantibody is still active, and the label allows caplacizumab to continue up to 28 days beyond the usual 30 for exactly this.' },
          { text: 'Stop exchange and caplacizumab together, and discharge', feedback: 'That is the error that produces exacerbation. The count recovered because platelets stopped sticking, not because the antibody has gone.' },
          { text: 'Continue daily exchange until ADAMTS13 exceeds 50 U/dL', feedback: 'No evidence supports exchanging to an enzyme target, and each extra day is another central line day and another 3 L of plasma.' },
          { text: 'Switch to recombinant ADAMTS13', feedback: 'Not licensed for immune disease, and the problem is the antibody, which would inhibit the recombinant enzyme too.' },
        ],
      },
      {
        prompt: 'Three weeks later she returns with a platelet count of 48 x10^9/L, 20 days after her last exchange. What is this called, and what does it tell you?',
        data: [
          { label: 'Platelets', value: '48 x10^9/L', flag: 'low' },
          { label: 'Days since last exchange', value: '20' },
          { label: 'LDH', value: '610 U/L', flag: 'high' },
        ],
        choices: [
          { text: 'An exacerbation: recurrence within 30 days of stopping exchange', correct: true, feedback: 'Yes, and the definition matters. An exacerbation inside 30 days says the autoantibody was never controlled, so the answer is more immunosuppression, restarted exchange and a review of whether rituximab was actually given.' },
          { text: 'A relapse, which needs no change to immunosuppression', feedback: 'Relapse is recurrence more than 30 days after stopping. At 20 days this is an exacerbation, and either way the immunosuppression needs review.' },
          { text: 'Refractory disease', feedback: 'Refractory means the count never rose despite daily exchange. Hers normalised and then fell again.' },
          { text: 'Caplacizumab-related thrombocytopenia', feedback: 'Caplacizumab causes bleeding, not thrombocytopenia. A falling count with a rising LDH is recurrent microangiopathy.' },
        ],
      },
    ],
    takeaway: 'Score it, send ADAMTS13, start exchange with plasma plus steroid plus caplacizumab the same day, stop exchange on the two-day platelet rule, and never stop the immunosuppression while activity is still under 10 U/dL.',
    src: ['ap-plasmic-val', 'ap-isth-ttp', 'ap-hercules', 'ap-cablivi'],
  },
  {
    id: 'case-tpe-ttp-2',
    topic: 'tpe-ttp',
    title: 'Four referrals in one afternoon',
    setting: 'You cover the apheresis service. Four consults arrive together, and each asks for plasma exchange.',
    steps: [
      {
        prompt: 'A 29-year-old with a first attack of neuromyelitis optica has had 5 days of high-dose methylprednisolone with no recovery of vision. What do you advise?',
        choices: [
          { text: 'Plasma exchange: category II, grade 1B, 5 to 7 procedures, started as early in the attack as possible', correct: true, feedback: 'Correct. Acute NMOSD attacks are category II grade 1B for exchange, second line after steroid, and recovery is better the earlier it starts. Maintenance exchange is a different and much weaker indication, category III grade 2C.' },
          { text: 'Decline: NMOSD is category III', feedback: 'Maintenance is category III grade 2C. The acute attack is category II grade 1B.' },
          { text: 'Immunoadsorption only, as exchange is not indicated', feedback: 'Immunoadsorption is category II grade 1C, slightly weaker than exchange at 1B, and it is not available in most units.' },
          { text: 'Plasma exchange as maintenance from now on', feedback: 'That conflates the acute attack with maintenance. Long-term relapse prevention is a drug decision, not an apheresis one.' },
        ],
      },
      {
        prompt: 'A 62-year-old with IgM paraproteinaemia has blurred vision, sausage-shaped retinal veins and a serum viscosity of 5.2 centipoise. How many procedures and with what fluid?',
        data: [
          { label: 'IgM', value: '6.2 g/dL', flag: 'high' },
          { label: 'Serum viscosity', value: '5.2 cP', flag: 'high' },
          { label: 'Haemoglobin', value: '9.1 g/dL (91 g/L)', flag: 'low' },
        ],
        choices: [
          { text: 'One to three exchanges of 1 to 1.5 plasma volumes with albumin', correct: true, feedback: 'Right. Symptomatic hyperviscosity is category I grade 1B, and because IgM is about 90% intravascular one or two procedures usually clear the symptoms. Albumin is the fluid: there is nothing to replace.' },
          { text: 'Daily exchange for 5 days with plasma', feedback: 'Plasma adds immunoglobulin to a patient with too much of it, and five procedures are unnecessary when the target is 90% intravascular.' },
          { text: 'Transfuse red cells first for the haemoglobin of 9.1 g/dL', feedback: 'Transfusing before the exchange raises viscosity further. Red cells come after the paraprotein is down, if they are needed at all.' },
          { text: 'Decline until chemotherapy has started', feedback: 'The retinal findings are an emergency. Exchange buys the days that chemotherapy needs, and prophylaxis before rituximab is itself category I grade 1C.' },
        ],
      },
      {
        prompt: 'A 44-year-old 3 months after a kidney transplant has a rising creatinine, donor-specific HLA antibody and C4d-positive peritubular capillaries on biopsy. The biopsy was this morning. What is the plan?',
        data: [
          { label: 'Creatinine', value: '2.9 mg/dL', flag: 'high' },
          { label: 'Donor-specific antibody', value: 'present' },
          { label: 'C4d', value: 'positive' },
          { label: 'Biopsy', value: 'today' },
        ],
        choices: [
          { text: 'Exchange with albumin, but finish the volume with plasma because of the fresh biopsy', correct: true, feedback: 'Correct on both counts. Antibody-mediated rejection of an ABO-compatible graft is category I grade 1B and the target is HLA antibody, so albumin is the fluid; a biopsy within 24 h is the standard reason to put plasma in the last part of the volume.' },
          { text: 'Exchange with plasma throughout', feedback: 'Unnecessary exposure. Plasma also carries HLA antibody of its own, so it is not a neutral choice in this disease.' },
          { text: 'Exchange with albumin throughout, starting now', feedback: 'The indication and fluid are right but the timing ignores the biopsy. A plasma volume of albumin leaves about 37% of the fibrinogen in a kidney that was needled hours ago.' },
          { text: 'Wait 7 days after the biopsy before any exchange', feedback: 'A week of untreated antibody-mediated rejection costs the graft. The answer is to adjust the fluid, not to delay.' },
        ],
      },
      {
        prompt: 'A 71-year-old with granulomatosis with polyangiitis has an eGFR of 18 mL/min/1.73 m2, no haemoptysis, and the renal team quote "category I, exchange saves the kidney". What is your answer?',
        data: [
          { label: 'eGFR', value: '18 mL/min/1.73 m\u00b2', flag: 'low' },
          { label: 'Alveolar haemorrhage', value: 'none' },
          { label: 'ANCA', value: 'PR3 positive' },
        ],
        choices: [
          { text: 'The ninth edition lists it as category III grade 1B after PEXIVAS; discuss it as an individualised decision, not a standard one', correct: true, feedback: 'Correct. PEXIVAS randomised 704 patients with exactly these entry criteria and found death or end-stage kidney disease in 28.4% with exchange against 31.0% without, hazard ratio 0.86 (95% CI 0.65 to 1.13, P = 0.27). Category III means individualise.' },
          { text: 'Agree, and book 7 exchanges', feedback: 'Seven exchanges of 60 mL/kg is the PEXIVAS regimen, but that trial is the reason the indication is no longer category I.' },
          { text: 'Refuse: it is category IV and therefore harmful', feedback: 'Harm was not shown. Category IV is reserved for evidence of ineffectiveness or harm, and this is category III.' },
          { text: 'Agree only if the patient also receives reduced-dose glucocorticoid', feedback: 'That arm of PEXIVAS was about infection, not about exchange: reduced-dose steroid cut serious infections (rate ratio 0.69, 95% CI 0.52 to 0.93) and is a separate decision.' },
        ],
      },
    ],
    takeaway: 'Each consult has a category AND a grade AND a fluid, and the three change the answer. Quote the sub-line, not the disease name.',
    src: ['ap-asfa9', 'ap-pexivas'],
  },
];

/* ═══════════ topic 3: red cell exchange and the cell procedures ═══════════ */

const CELL: Topic = {
  id: 'cell-aph',
  name: 'Red cell exchange and the cell procedures',
  short: 'Cell aph',
  pillar: 'apheresis',
  hue: 235,
  icon: 'Droplets',
  oneLiner: 'Red cell exchange is one equation: FCR = target HbS / starting HbS, and the volumes to exchange is minus its natural logarithm. Everything else is which cell you are taking and why.',
  bigIdeas: [
    'The machine is set by FCR, not by HbS. FCR is the fraction of the patient\u2019s own cells left at the end, and it equals target HbS divided by starting HbS because donor cells carry no HbS.',
    'Red cells follow the same exponential as plasma, because they are strictly intravascular. Exchanging 1.1 red cell volumes takes HbS from 90% to 30%.',
    'An exchange that ends above a haematocrit of 33% has raised viscosity while lowering the sickle fraction, which is the wrong direction in every sickle complication.',
    'Isovolaemic haemodilution removes the patient\u2019s own cells for free before the exchange starts, which cuts donor units by roughly a quarter. It costs a mid-procedure haematocrit dip, so it suits a stable chronic patient.',
    'Leukocytapheresis for hyperleukocytosis is category III with a meta-analysis risk ratio of 0.88 (95% CI 0.69 to 1.13) for early death. Chemotherapy is the treatment; the machine is at best an adjunct.',
    'For stem cell collection the peripheral CD34 count predicts the yield before a drop of blood is processed: yield per kg = count per microlitre x litres processed x efficiency / weight.',
  ],
  tools: ['rce-planner', 'leuko-check', 'cd34-calc', 'ecp-ldl'],
  facts: [
    {
      title: 'Terms: the cell procedures, named by what they take',
      body: '- Erythrocytapheresis: red cells removed. With donor red cells returned it is a red cell EXCHANGE; with saline or albumin returned it is DEPLETION, which is the standard technique for polycythaemia vera and hereditary haemochromatosis.\n- Leukocytapheresis: granulocytes and blasts removed, plasma and red cells returned.\n- Thrombocytapheresis: platelets removed.\n- Extracorporeal photopheresis: mononuclear cells collected, exposed to 8-methoxypsoralen and ultraviolet A, and returned.\n- Lipoprotein apheresis: LDL and Lp(a) adsorbed or precipitated out of plasma, which is then returned.\n- Stem cell collection: mononuclear cells collected after mobilisation, counted as CD34-positive cells per kilogram of recipient weight.',
      src: ['ap-po-rbcx', 'ap-asfa9', 'ap-lipid'],
    },
    {
      title: 'Terms: fraction of cells remaining',
      body: 'FCR is the proportion of the patient\u2019s own red cells still circulating when the procedure ends, and it is the number the apheresis machine is actually set to. Because donor units contain no HbS, FCR equals target HbS divided by pre-procedure HbS: a manufacturer worked example takes a desired HbS of 10% from a starting 40% as an FCR of 25%. FCR equals the HbS percentage only when the starting HbS is 100%, which happens in a patient who has not been transfused for a long time. A lower FCR means a lower final HbS and a larger volume of donor cells.',
      src: ['ap-fcr', 'ap-rbcx'],
    },
    {
      title: 'The exchange arithmetic, step by step',
      body: '- Total blood volume: Nadler from height, weight and sex in adults; 70 to 80 mL/kg in children.\n- Red cell volume = total blood volume x haematocrit.\n- FCR = target HbS / starting HbS.\n- Red cell volumes to exchange, X = minus the natural logarithm of FCR, because the fraction remaining is e to the power of minus X.\n- Donor packed cell volume = X x red cell volume / unit haematocrit, taking a stored unit at about 0.60. Add (target haematocrit minus starting haematocrit) x blood volume if the haematocrit is also to rise.\nWorked: a 5 L blood volume at a haematocrit of 0.30 has a 1500 mL red cell volume; taking HbS from 90% to 30% gives FCR 0.333, X = 1.099, so 1648 mL of the patient\u2019s red cells and 2747 mL of packed cells, about 9 units of 300 mL.',
      src: ['ap-po-rbcx', 'ap-rbcx'],
    },
    {
      title: 'Targets, and the haematocrit ceiling',
      body: '- HbSS in an acute complication: bring HbS to about 30% or below.\n- HbSC and other compound heterozygotes: the HbS assay is less useful, so the target is written as HbA at or above 70%.\n- Chronic exchange for stroke prophylaxis: a PRE-transfusion HbS below 30%, which is the STOP trial regimen.\n- End haematocrit generally 33% or less and never above 36%, with 30% typical. Most acute procedures exchange about 1.0 red cell volume, because efficiency falls as the volume rises.\nThe clinical indications themselves (which sickle complication needs exchange rather than simple transfusion, the transcranial Doppler thresholds, the matching policy) sit in the sickle cell topic; this topic owns the procedure and its arithmetic.',
      src: ['ap-po-rbcx', 'ap-rbcx'],
      varies: true,
    },
    {
      title: 'Automated, manual and depletion-exchange compared',
      body: '- Automated exchange holds the haematocrit steady throughout and finishes in one sitting, but it needs a machine, large-bore access and the most donor units. A 30 kg child on a chronic programme may take 3 units a procedure; an adult acute exchange took 6 in a published case.\n- Manual partial exchange alternates phlebotomy and transfusion by hand, usually 5 to 10 mL/kg each way. The arithmetic is comparable, but the haematocrit swings between the halves of every cycle and it takes hours.\n- Depletion-exchange (isovolaemic haemodilution first) removes the patient\u2019s own red cells against saline or albumin, dropping the haematocrit before the donor cells go in, which cuts the units needed for the same FCR by roughly a quarter.\n- Iron: each unit carries about 250 mg of iron. Simple transfusion adds it with nothing removed; exchange removes iron-loaded cells as it goes, so an exchange programme usually needs less chelation. If the post-exchange haematocrit is set well above the pre-exchange one, the patient is still in positive iron balance.',
      src: ['ap-rbcx', 'ap-po-rbcx'],
    },
    {
      title: 'Malaria and babesiosis: the positions have moved',
      body: '- Severe malaria: CDC does NOT recommend exchange transfusion. It has not been shown to be effective, and intravenous artesunate, the first-line drug whatever the species, clears parasites rapidly on its own. ASFA lists it as category III, grade 2B.\n- Severe babesiosis: red cell exchange is category III grade 2C, downgraded from category II in the ninth edition. CDC describes it as typically used with parasitaemia above 10%, or with moderate to high parasitaemia plus severe haemolytic anaemia or declining pulmonary, renal or hepatic function, and gives no graded recommendation.\nThe difference between the two is instructive: babesiosis has no drug as fast as artesunate, so mechanical removal still has a place.',
      src: ['ap-cdc-malaria', 'ap-cdc-babesia', 'ap-asfa9'],
      updated: 'Updated 2025',
    },
    {
      title: 'Depletion without exchange: polycythaemia and haemochromatosis',
      body: 'Erythrocytapheresis with crystalloid or colloid replacement is the standard apheresis technique for polycythaemia vera and hereditary haemochromatosis. It removes a measured red cell volume in one sitting, where manual venesection removes a fixed 450 to 500 mL of whole blood, so fewer visits are needed; the trade is machine time, citrate and vascular access. Because the replacement is isovolaemic the patient does not become hypovolaemic the way a large venesection can make them, which matters in an older patient with cardiac disease.',
      src: ['ap-po-rbcx'],
      varies: true,
    },
    {
      title: 'Hyperleukocytosis: what the evidence supports',
      body: 'Hyperleukocytosis is a white cell count above 100 x10^9/L. Leukostasis is the clinical syndrome of dyspnoea, hypoxia, confusion or visual change that a minority of those patients develop, and the two words are not interchangeable.\n- ASFA places leukocytapheresis in category III, grade 2B, DOWNGRADED from category II in the eighth edition.\n- A meta-analysis of 13 retrospective studies and 1743 patients with AML (486 apheresed) found a risk ratio for early death of 0.88 (95% CI 0.69 to 1.13, P = 0.321). The authors argue against routine use, especially where it would delay chemotherapy.\n- What does help: start leukaemia-directed treatment immediately, hydrate, give a hypouricaemic agent, and hold red cell transfusion until the count falls, because added red cells raise whole blood viscosity while the white cell mass is high. Platelets do not raise viscosity and are not withheld.\n- Chronic leukaemias tolerate far higher counts, because their cells are smaller and more deformable than myeloid blasts.',
      src: ['ap-asfa9', 'ap-leuko-meta'],
      updated: 'Updated 2025',
    },
    {
      title: 'Thrombocytapheresis',
      body: 'Category II grade 2C for SYMPTOMATIC thrombocytosis and category III grade 2C when it is prophylactic or secondary. One or two procedures of 1.5 to 2 blood volumes drop the count quickly, which buys time for cytoreduction to work in a patient who is actively thrombosing or bleeding from acquired von Willebrand syndrome. It does nothing to the clone, so it is never the treatment, and a platelet count on its own, however high, is not an indication.',
      src: ['ap-asfa9'],
    },
    {
      title: 'Extracorporeal photopheresis',
      body: 'Mononuclear cells are collected, mixed with 8-methoxypsoralen, passed through an ultraviolet A chamber and returned. The psoralen cross-links DNA under ultraviolet light, the treated cells undergo apoptosis, and their uptake by antigen-presenting cells shifts the immune response, which is why one procedure treats a disease spread through the whole skin.\n- Erythrodermic cutaneous T-cell lymphoma (mycosis fungoides and Sezary syndrome): category I, grade 1B. The only category I photopheresis indication.\n- Chronic graft-versus-host disease: category II, grade 1B, for steroid-refractory or steroid-dependent disease. Its attraction is that it spares further immunosuppression in a patient already at risk of infection.\nIt is slow: response is judged over months, not weeks, so it is never the answer to an acute problem.',
      src: ['ap-asfa9'],
    },
    {
      title: 'Lipoprotein apheresis',
      body: 'US-approved thresholds, all on diet plus maximally tolerated drug therapy:\n- Homozygous familial hypercholesterolaemia: LDL-cholesterol above 500 mg/dL.\n- Heterozygous disease without vascular disease: LDL above 300 mg/dL.\n- Familial hypercholesterolaemia with established coronary or peripheral artery disease: LDL at or above 100 mg/dL (a separate category adds a raised Lp(a) as a criterion).\nEach session lowers LDL and Lp(a) by 50 to 85%; levels rebound over 8 to 13 days, which is why treatment is weekly or every two weeks and a session runs 1.5 to 4 hours. Chronic treatment lowers the pretreatment baseline itself by 20 to 40% in some patients. The two US devices are dextran sulfate adsorption and heparin-induced extracorporeal LDL precipitation. ASFA categories: homozygotes I grade 1A, heterozygotes II grade 1A.',
      src: ['ap-lipid', 'ap-asfa9'],
      varies: true,
    },
    {
      title: 'Stem cell collection: predicting the yield',
      body: 'Yield (x10^6 CD34 per kg) = peripheral blood CD34 per microlitre x litres processed x collection efficiency / weight in kg. The units cancel because a litre holds 10^6 microlitres.\n- A peripheral count of about 10 to 20 per microlitre is the usual cut-off band for an effective collection; below 10, add plerixafor or re-mobilise rather than spending a day on the machine.\n- Published autologous practice targets 5 x10^6/kg as optimal, with 3.5 x10^6/kg the minimum acceptable in one series and 2 to 5 x10^6/kg cited as the engraftment minimum.\n- Large-volume leukapheresis means processing at least 3 total blood volumes; a paediatric series reported a median of 5.4 and a median mononuclear cell collection efficiency of 65.1% (range 25.5 to 97.8%).\n- Each 5 cells/microlitre more in the blood predicted 0.38 x10^6 CD34/kg more per procedure (95% CI 0.32 to 0.44).',
      src: ['ap-cd34', 'ap-cd34b'],
    },
    {
      title: 'Collecting from small children',
      body: 'Collection has been done safely down to 15 kg and below using total blood volume taken as 80 mL/kg, with the same two paediatric questions as any apheresis procedure: does the extracorporeal volume exceed 10 to 15% of blood volume, and what will the haematocrit be once the circuit fills? Below that threshold the circuit is primed with red cells. Calcium is replaced at 0.2 mmol/kg per dose of calcium gluconate for an albumin-corrected calcium below 8 mg/dL, and small children on a 3-volume collection usually need a continuous infusion rather than boluses.',
      src: ['ap-cd34', 'ap-peds', 'ap-citrate'],
    },
    {
      title: 'Donor apheresis, and one number to correct',
      body: 'An apheresis platelet unit contains at least 3.0 x10^11 platelets in 250 to 300 mL, and a whole-blood-derived concentrate at least 5.5 x10^10 in 25 to 50 mL. The Circular of Information calls one apheresis unit roughly six whole-blood concentrates: the ratio is about 5 to 6, not the 6 to 8 that older teaching repeats. A red cell unit has a haematocrit of 65 to 80%, a usual volume of 225 to 350 mL and 160 to 275 mL of red cells, which is the figure that matters when converting an exchange prescription into units to order. Donor eligibility, collection intervals and the quality system belong to the donor and components topics.',
      src: ['ap-circular'],
    },
  ],
  traps: [
    'Setting the machine to the target HbS instead of the FCR. They are the same number only when the starting HbS is 100%.',
    'Ending an exchange at a haematocrit of 36% or more. You have raised viscosity in a disease whose problem is viscosity.',
    'Calling leukapheresis the treatment for hyperleukocytosis. It is category III grade 2B with a meta-analysis confidence interval that crosses 1; chemotherapy is the treatment.',
    'Transfusing red cells into untreated hyperleukocytosis to "correct" the haemoglobin. That raises whole blood viscosity while the white cell mass is still high.',
    'Offering exchange transfusion for severe malaria. CDC does not recommend it, and artesunate clears the parasites faster.',
    'Booking a stem cell collection with a peripheral CD34 count of 6 per microlitre. The day on the machine will not produce a usable product.',
  ],
};

const Q_CELL: Question[] = [
  { id: 'cell-aph-1', topic: 'cell-aph', stem: 'A man with sickle cell disease has a starting HbS of 80% and a target of 20% after automated exchange. What FCR should the machine be set to, and how many red cell volumes does that take?', choices: ['FCR 0.20 and 1.61 red cell volumes', 'FCR 0.25 and 1.39 red cell volumes', 'FCR 0.25 and 0.75 red cell volumes', 'FCR 0.60 and 0.51 red cell volumes', 'FCR 0.80 and 0.22 red cell volumes'], answer: 1, why: 'FCR is the target HbS divided by the starting HbS, so 20/80 = 0.25, and the red cell volumes to exchange is minus the natural logarithm of that, which is 1.39. Setting the machine to 0.20 would use the target HbS as if the patient started at 100%, which is the classic error, and 0.60 or 0.80 would leave the HbS far above target.', src: ['ap-fcr', 'ap-po-rbcx'] },
  { id: 'cell-aph-2', topic: 'cell-aph', stem: 'A 62-year-old with AML has a white cell count of 180 x10^9/L, no dyspnoea, no confusion and a normal chest film. The haematology registrar requests urgent leukapheresis. What is the best response?', choices: ['Proceed: any count above 100 x10^9/L is an indication', 'Proceed, but transfuse red cells first for the anaemia', 'Decline all treatment until the count falls on its own', 'Start chemotherapy, hydration and a hypouricaemic agent', 'Proceed with thrombocytapheresis rather than leukapheresis'], answer: 3, why: 'Hyperleukocytosis is a laboratory finding and leukostasis is a clinical syndrome; this patient has only the first. ASFA lists leukocytapheresis as category III grade 2B, and a meta-analysis of 1743 patients found a risk ratio for early death of 0.88 (95% CI 0.69 to 1.13). Transfusing red cells before the count falls raises whole blood viscosity, and thrombocytapheresis treats a different cell entirely.', src: ['ap-asfa9', 'ap-leuko-meta'] },
  { id: 'cell-aph-3', topic: 'cell-aph', stem: 'Before an autologous collection, a 70 kg patient has a peripheral CD34 count of 40 per microlitre. The plan is to process 15 L at a collection efficiency of 55%. What yield should be expected?', choices: ['0.47 x10^6/kg', '2.4 x10^6/kg', '4.7 x10^6/kg', '9.4 x10^6/kg', '47 x10^6/kg'], answer: 2, why: 'Yield per kg equals the peripheral count per microlitre times litres processed times efficiency divided by weight: 40 x 15 x 0.55 / 70 = 4.71 x10^6/kg, close to the commonly used optimal target of 5 x10^6/kg. The units cancel because a litre contains 10^6 microlitres; the other answers are that figure out by a factor of ten or two.', src: ['ap-cd34', 'ap-cd34b'] },
  { id: 'cell-aph-4', topic: 'cell-aph', stem: 'A traveller returns with Plasmodium falciparum malaria, a parasitaemia of 14% and acute kidney injury. What is the current recommendation on exchange transfusion?', choices: ['Exchange transfusion is first-line adjunctive therapy', 'Exchange transfusion is recommended above 10% parasitaemia', 'Exchange transfusion is recommended with cerebral involvement', 'Exchange transfusion is a category I indication in ASFA', 'CDC does not recommend it; artesunate clears parasites fast'], answer: 4, why: 'CDC states plainly that it does not recommend exchange transfusion as an adjunct in severe malaria: it has not been shown to be effective, and intravenous artesunate reduces the parasite load quickly on its own. ASFA lists severe malaria as category III, grade 2B. The 10% parasitaemia threshold belongs to babesiosis, where no equally fast drug exists.', src: ['ap-cdc-malaria', 'ap-cdc-babesia', 'ap-asfa9'] },
  { id: 'cell-aph-5', topic: 'cell-aph', stem: 'Which indication is the only category I indication for extracorporeal photopheresis?', choices: ['Chronic graft-versus-host disease, steroid-refractory', 'Acute graft-versus-host disease of the skin', 'Rejection of a solid organ transplant', 'Erythrodermic cutaneous T-cell lymphoma', 'Crohn disease with perianal involvement'], answer: 3, why: 'Erythrodermic mycosis fungoides and Sezary syndrome are category I, grade 1B for photopheresis. Chronic graft-versus-host disease is category II grade 1B, second line for steroid-refractory or steroid-dependent disease. The others are either category III or not photopheresis indications at all.', src: ['ap-asfa9'] },
  { id: 'cell-aph-6', topic: 'cell-aph', stem: 'A 24-year-old on a chronic exchange programme for secondary stroke prevention is to have isovolaemic haemodilution added before the exchange phase. What does that achieve?', choices: ['It raises the end haematocrit for the same number of units', 'It removes the patient’s own cells before the donor cells go in', 'It shortens the whole procedure by about half', 'It removes the need for extended red cell matching', 'It converts the exchange into a simple transfusion'], answer: 1, why: 'Depletion removes the patient\u2019s own HbS-containing cells against saline or albumin, with no donor exposure at all, so the exchange that follows starts from a smaller red cell mass and reaches the same FCR with roughly a quarter fewer units. The cost is a mid-procedure haematocrit dip, which is why it suits a stable chronic patient rather than someone with acute chest syndrome. It does not shorten the procedure, and matching is driven by alloimmunisation risk regardless of technique.', src: ['ap-po-rbcx', 'ap-rbcx'] },
  { id: 'cell-aph-7', topic: 'cell-aph', stem: 'A blood bank resident states that one apheresis platelet unit equals 6 to 8 whole-blood-derived units. What is the correct figure and why?', choices: ['About 5 to 6: 3.0 x10^11 against 5.5 x10^10 per unit', '6 to 8, because an apheresis unit holds 5 x10^11 platelets', 'About 3, because a whole-blood concentrate holds 1 x10^11', 'About 10, because apheresis units are collected larger', 'No comparison is possible, since the products differ'], answer: 0, why: 'The minimum contents are 3.0 x10^11 for an apheresis unit in 250 to 300 mL and 5.5 x10^10 for a whole-blood concentrate in 25 to 50 mL, a ratio of about 5.5, and the Circular of Information itself calls one apheresis unit roughly six whole-blood concentrates. The 6 to 8 figure is older teaching that overstates the top end, and the products are directly comparable by platelet content, which is how a dose is prescribed.', src: ['ap-circular'] },
  { id: 'cell-aph-8', topic: 'cell-aph', stem: 'A patient with heterozygous familial hypercholesterolaemia, established coronary disease and an LDL-cholesterol of 140 mg/dL on maximal tolerated therapy asks about lipoprotein apheresis. What applies?', choices: ['The LDL is below every US threshold, so apheresis is unavailable', 'Apheresis is approved only above 300 mg/dL in heterozygotes', 'It is approved at 100 mg/dL or more with vascular disease', 'Apheresis requires an LDL above 500 mg/dL in every patient', 'Apheresis lowers LDL by only 20 to 30% per session'], answer: 2, why: 'The US thresholds are above 500 mg/dL in homozygotes, above 300 mg/dL in heterozygotes with no vascular disease, and 100 mg/dL or more where coronary or peripheral artery disease is established, all on maximal drug therapy. Each session lowers LDL and Lp(a) by 50 to 85%, not 20 to 30%, with rebound over 8 to 13 days.', src: ['ap-lipid'] },
];

const FC_CELL: Flashcard[] = [
  { id: 'fc-cell-aph-1', topic: 'cell-aph', front: 'Fraction of cells remaining (FCR)', back: 'The share of the patient\u2019s own red cells left at the end of an exchange. FCR = target HbS / starting HbS, because donor cells carry no HbS.' },
  { id: 'fc-cell-aph-2', topic: 'cell-aph', front: 'Red cell volumes to exchange for a given FCR', back: 'X = minus the natural logarithm of FCR, since the fraction remaining is e to the power of minus X. HbS 90% to 30% needs 1.10 red cell volumes.' },
  { id: 'fc-cell-aph-3', topic: 'cell-aph', front: 'Donor packed cell volume for an exchange', back: 'X x red cell volume / unit haematocrit (about 0.60), plus (target Hct - starting Hct) x blood volume if the haematocrit is also to rise.' },
  { id: 'fc-cell-aph-4', topic: 'cell-aph', front: 'End haematocrit limit in sickle cell exchange', back: 'Generally 33% or less, never above 36%, typically 30%. Above that you have raised viscosity while lowering the sickle fraction.' },
  { id: 'fc-cell-aph-5', topic: 'cell-aph', front: 'Hyperleukocytosis against leukostasis', back: 'Hyperleukocytosis is a count above 100 x10^9/L, a laboratory finding. Leukostasis is the clinical syndrome. Only the second is ever an apheresis question.' },
  { id: 'fc-cell-aph-6', topic: 'cell-aph', front: 'Evidence for leukapheresis in AML hyperleukocytosis', back: 'Category III grade 2B, downgraded from II. Meta-analysis of 13 studies and 1743 patients: risk ratio for early death 0.88 (95% CI 0.69 to 1.13).' },
  { id: 'fc-cell-aph-7', topic: 'cell-aph', front: 'CD34 yield formula', back: 'Yield (x10^6/kg) = peripheral CD34 per microlitre x litres processed x collection efficiency / weight (kg).' },
  { id: 'fc-cell-aph-8', topic: 'cell-aph', front: 'CD34 targets and the peripheral count that predicts them', back: 'Optimal 5 x10^6/kg, minimum 2 to 3.5 x10^6/kg. A peripheral count of 10 to 20 per microlitre is the usual cut-off band for an effective collection.' },
  { id: 'fc-cell-aph-9', topic: 'cell-aph', front: 'Large-volume leukapheresis', back: 'Processing at least 3 total blood volumes; a paediatric series reported a median of 5.4 and a median mononuclear cell collection efficiency of 65.1%.' },
  { id: 'fc-cell-aph-10', topic: 'cell-aph', front: 'Exchange transfusion in malaria and babesiosis', back: 'Malaria: CDC does not recommend it; artesunate clears parasites rapidly. Babesiosis: category III grade 2C, CDC uses it above 10% parasitaemia or with organ failure.' },
  { id: 'fc-cell-aph-11', topic: 'cell-aph', front: 'Lipoprotein apheresis: US thresholds and effect', back: 'LDL above 500 mg/dL homozygous, above 300 heterozygous without vascular disease, 100 or more with coronary or peripheral disease. 50 to 85% fall per session, rebound over 8 to 13 days.' },
];

const C_CELL: CaseFile[] = [
  {
    id: 'case-cell-aph-1',
    topic: 'cell-aph',
    title: 'An exchange to order',
    setting: 'A 1.78 m, 70 kg man with HbSS disease has an acute ischaemic stroke. Haematocrit 0.30, HbS 90%. The stroke team asks for a red cell exchange and the blood bank asks how many units to issue.',
    steps: [
      {
        prompt: 'What are his blood volume and red cell volume?',
        data: [
          { label: 'Height', value: '1.78 m' },
          { label: 'Weight', value: '70 kg' },
          { label: 'Haematocrit', value: '0.30', flag: 'low' },
          { label: 'HbS', value: '90%', flag: 'high' },
        ],
        choices: [
          { text: 'About 4.9 L of blood and 1.48 L of red cells', correct: true, feedback: 'Correct. Nadler gives 0.3669 x 1.78^3 + 0.03219 x 70 + 0.6041 = 4.93 L, and the red cell volume is that times the haematocrit, 1.48 L.' },
          { text: 'About 4.9 L of blood and 3.45 L of red cells', feedback: 'That has multiplied by the plasma fraction instead of the haematocrit. Red cell volume is blood volume x haematocrit.' },
          { text: 'About 5.6 L of blood and 1.68 L of red cells', feedback: 'The blood volume is too high: 80 mL/kg is the paediatric figure, and Nadler is used in adults.' },
          { text: 'Blood volume cannot be calculated at this haematocrit', feedback: 'Nadler takes height, weight and sex only. The haematocrit enters at the next step.' },
        ],
      },
      {
        prompt: 'The target is an HbS of 30%. What FCR and how many red cell volumes?',
        choices: [
          { text: 'FCR 0.333, so 1.10 red cell volumes', correct: true, feedback: 'Yes: 30 divided by 90 is 0.333, and minus its natural logarithm is 1.099. That is about 1630 mL of his own red cells.' },
          { text: 'FCR 0.30, so 1.20 red cell volumes', feedback: 'That uses the target HbS as the FCR, which is only valid if the starting HbS were 100%.' },
          { text: 'FCR 0.667, so 0.41 red cell volumes', feedback: 'That is the fraction REMOVED rather than the fraction remaining. FCR is what stays, not what goes.' },
          { text: 'FCR 3.0, so 1.10 red cell volumes', feedback: 'The volumes figure is right but the FCR is inverted: it is target over starting, not starting over target.' },
        ],
      },
      {
        prompt: 'The target haematocrit is 0.30, the same as his starting value, and the units have a haematocrit of 0.60 in a volume of 300 mL. How many units?',
        data: [
          { label: 'Red cell volume to exchange', value: '1630 mL' },
          { label: 'Unit haematocrit', value: '0.60' },
          { label: 'Unit volume', value: '300 mL' },
        ],
        choices: [
          { text: 'About 9 units', correct: true, feedback: 'Correct: 1630 mL divided by 0.60 is 2717 mL of packed cells, which is 9.1 units of 300 mL. Order 9 and have a tenth available.' },
          { text: 'About 5 units', feedback: 'That forgets to divide by the unit haematocrit. A unit is not pure red cells.' },
          { text: 'About 15 units', feedback: 'That has multiplied rather than divided by the unit haematocrit somewhere. Check the arithmetic against the red cell volume.' },
          { text: 'About 3 units', feedback: 'Three units is a chronic exchange in a 30 kg child, not an acute 1.1 red cell volume exchange in a 70 kg adult.' },
        ],
      },
      {
        prompt: 'The requesting team asks whether to aim for a final haematocrit of 0.36 "since he is anaemic anyway". What do you advise?',
        choices: [
          { text: 'Keep the end haematocrit at or below 33%, and never above 36%', correct: true, feedback: 'Right. Pushing the haematocrit up raises whole blood viscosity, and in sickle cell disease the stiff cells make that curve steeper. The point of the procedure is to lower the sickle fraction, not to normalise the haemoglobin.' },
          { text: 'Aim for 0.36, which is still within the normal range', feedback: 'Normal for a person without sickle cell disease is not safe for a person with it. The ceiling exists because of viscosity.' },
          { text: 'Aim for 0.40, since donor cells do not sickle', feedback: 'Donor cells do not sickle, but viscosity rises with haematocrit whatever the cells are, and his own stiff cells are still 30% of the total.' },
          { text: 'The end haematocrit does not matter as long as HbS is below 30%', feedback: 'Both numbers matter, and raising one while lowering the other partly cancels the benefit.' },
        ],
      },
      {
        prompt: 'Afterwards the team asks whether this procedure has made his iron overload worse. What is the answer?',
        choices: [
          { text: 'An isovolaemic exchange removes iron-loaded cells as it adds them, so iron balance is close to neutral when the end haematocrit matches the start', correct: true, feedback: 'Exactly. Each unit carries about 250 mg of iron, so a simple transfusion adds it with nothing removed, while an exchange takes the patient\u2019s loaded cells out at the same time. The balance turns positive only when the post-exchange haematocrit is set well above the pre-exchange one.' },
          { text: 'Exchange always adds more iron than simple transfusion because it uses more units', feedback: 'More units go in, but the patient\u2019s own iron-containing cells come out at the same time. The number of units alone does not give the balance.' },
          { text: 'Exchange removes iron, so chelation can be stopped', feedback: 'It reduces accumulation rather than reversing existing overload, and chelation decisions are made on ferritin, liver iron and cardiac T2*.' },
          { text: 'Iron balance is unaffected by transfusion method', feedback: 'It is the main metabolic difference between simple transfusion and exchange.' },
        ],
      },
    ],
    takeaway: 'Blood volume from Nadler, red cell volume from the haematocrit, FCR from the two HbS values, volumes from minus its logarithm, units from the unit haematocrit, and never finish above a haematocrit of 33%.',
    src: ['ap-po-rbcx', 'ap-rbcx', 'ap-nadler'],
  },
  {
    id: 'case-cell-aph-2',
    topic: 'cell-aph',
    title: 'A 22 kg donor for her brother',
    setting: 'A 7-year-old girl weighing 22 kg is to donate peripheral blood stem cells to her 41 kg brother after mobilisation with G-CSF. Her peripheral CD34 count on day 5 is 48 per microlitre and her haematocrit is 0.34.',
    steps: [
      {
        prompt: 'The transplant team wants 5 x10^6 CD34/kg of recipient weight. How many litres must be processed, assuming 55% collection efficiency?',
        data: [
          { label: 'Donor weight', value: '22 kg' },
          { label: 'Recipient weight', value: '41 kg' },
          { label: 'Peripheral CD34', value: '48/\u00b5L' },
          { label: 'Collection efficiency', value: '55%' },
        ],
        choices: [
          { text: 'About 7.8 L', correct: true, feedback: 'Correct: the target dose is 5 x 41 = 205 x10^6 cells, and litres needed is 205 / (48 x 0.55) = 7.8 L. Note the target is set by the RECIPIENT\u2019s weight while the safety limits are set by the donor\u2019s.' },
          { text: 'About 4.2 L', feedback: 'That uses the donor\u2019s weight for the target. The CD34 dose is prescribed per kilogram of recipient.' },
          { text: 'About 15 L', feedback: 'That would be right for a peripheral count half as high. Check the division.' },
          { text: 'About 2 L', feedback: 'Two litres at this count and efficiency gives about 1.3 x10^6/kg of recipient, well under any engraftment target.' },
        ],
      },
      {
        prompt: 'Her blood volume is about 1760 mL at 80 mL/kg. What does processing 7.8 L mean, and what must be checked first?',
        data: [
          { label: 'Estimated blood volume', value: '1760 mL' },
          { label: 'Volume to process', value: '7.8 L' },
          { label: 'Circuit volume', value: '180 mL' },
        ],
        choices: [
          { text: 'About 4.4 blood volumes, which is large-volume leukapheresis; the circuit is 10% of her blood volume, so priming and continuous calcium must be considered', correct: true, feedback: 'Correct on both. Large-volume leukapheresis means at least 3 blood volumes, and a published paediatric median is 5.4. At 180 of 1760 mL the circuit is 10.2% of her blood volume, which is at the threshold for a red cell prime, and a 3-volume-plus run is where continuous calcium replaces boluses.' },
          { text: 'About 4.4 blood volumes, but the circuit is negligible at this weight', feedback: 'The circuit is 10.2% of her blood volume. In a 70 kg adult the same 180 mL is under 4%.' },
          { text: 'About 2 blood volumes, a standard-volume collection', feedback: 'Check the arithmetic: 7800 divided by 1760 is 4.4.' },
          { text: 'The volume is too large to attempt in a 22 kg child', feedback: 'Collections have been done safely below 15 kg. The answer is to prepare the circuit and the calcium, not to refuse.' },
        ],
      },
      {
        prompt: 'An hour in she becomes irritable and complains of tingling fingers. Albumin-corrected calcium is 7.4 mg/dL. What do you give?',
        data: [
          { label: 'Corrected calcium', value: '7.4 mg/dL', flag: 'low' },
          { label: 'Weight', value: '22 kg' },
        ],
        choices: [
          { text: 'Calcium gluconate 0.2 mmol/kg, about 4.4 mmol, and start a continuous infusion', correct: true, feedback: 'Correct. The paediatric dose is 0.2 mmol/kg for a corrected calcium below 8 mg/dL, and a continuous infusion is standard once the run passes 3 blood volumes.' },
          { text: 'Stop the collection and send her home', feedback: 'A citrate reaction is managed, not a reason to abandon a sibling donation. The brother has no other product.' },
          { text: 'Oral calcium carbonate 2 g now', feedback: 'That is the adult prophylactic dose given 30 minutes BEFORE a procedure, and it is far too much for 22 kg mid-run.' },
          { text: 'Magnesium alone', feedback: 'Magnesium helps cramps that persist after calcium, because citrate chelates it too, but calcium comes first.' },
        ],
      },
      {
        prompt: 'The collection yields 3.8 x10^6 CD34/kg of recipient weight. What next?',
        data: [
          { label: 'Yield', value: '3.8 x10^6/kg of recipient' },
          { label: 'Target', value: '5 x10^6/kg' },
          { label: 'Donor', value: 'well, day 5 of G-CSF' },
        ],
        choices: [
          { text: 'A second day of collection, since the yield is below target but she is mobilising well', correct: true, feedback: 'Right. 3.8 x10^6/kg is above the engraftment minimum cited in the literature (2 to 3.5 x10^6/kg) but below the 5 x10^6/kg optimum, and a donor with a peripheral count of 48 per microlitre on day 5 will give more on day 6.' },
          { text: 'Proceed to transplant: 3.8 x10^6/kg exceeds the optimal target', feedback: 'It does not. The published optimum for this setting is 5 x10^6/kg, with 2 to 3.5 as the minimum.' },
          { text: 'Add plerixafor to the donor', feedback: 'Plerixafor is for a poor mobiliser with a low peripheral count. At 48 per microlitre she is mobilising well.' },
          { text: 'Abandon the plan and use bone marrow harvest instead', feedback: 'A general anaesthetic and a marrow harvest for a 7-year-old, when a second apheresis day will reach target, is the wrong trade.' },
        ],
      },
    ],
    takeaway: 'Dose per kilogram of RECIPIENT, process by litres predicted from the peripheral count, and in a small donor check the extracorporeal share and plan the calcium before the needle goes in.',
    src: ['ap-cd34', 'ap-cd34b', 'ap-peds', 'ap-citrate'],
  },
];

const TOPICS: Topic[] = [BASICS, TTP, CELL];
const QUESTIONS: Question[] = [...Q_BASICS, ...Q_TTP, ...Q_CELL];
const FLASHCARDS: Flashcard[] = [...FC_BASICS, ...FC_TTP, ...FC_CELL];
const CASES: CaseFile[] = [...C_BASICS, ...C_TTP, ...C_CELL];

const NOT_CONFIRMED: string[] = [
  'The ninth-edition ASFA fact sheets give a "volume treated", "frequency" and "replacement fluid" line for every indication. The public full-text PDF converts in slices, so those three lines could be read in the primary text only for Guillain-Barre syndrome and acute liver failure (and for ANCA vasculitis, familial hypercholesterolaemia and Alzheimer disease from their trials). Elsewhere the volume, frequency and fluid shown here are the general prescription from the paediatric nephrology and intensive care reviews, 1 to 1.5 plasma volumes daily or on alternate days, and the indication finder marks which rows are source-verified.',
  'The bedside adult formula 0.065 L/kg x (1 - haematocrit) corresponds to a blood volume of 65 mL/kg. The Nadler coefficients were confirmed in two sources, and the adult 65 to 75 mL/kg range in a calculator reference rather than in a primary physiology paper. The two methods agree to about 6% in a 70 kg adult.',
  'The intravascular share of IgG is given here as 55 to 70% (30 to 45% extravascular) from the nephrology review. Other texts quote figures nearer 45%, so the exact value varies by source; the teaching point, that IgG redistributes between sessions and IgM does not, is not in doubt.',
  'The fall in fibrinogen per albumin exchange is given as about 60%, which is the value a 2024 pilot study assumed when dosing fibrinogen concentrate rather than a measured mean; the measured post-exchange values sat in a supplementary table that could not be opened. The recovery time of 96 to 120 h is that study citing earlier work. The exponential prediction (37% remaining after one plasma volume) agrees with the assumed figure.',
  'Lineage-specific white cell thresholds for leukostasis (the common teaching that monocytic AML becomes symptomatic at lower counts and that chronic leukaemias tolerate higher ones) are stated here qualitatively on purpose: the only numeric threshold confirmed in primary text is the definition of hyperleukocytosis at a count above 100 x10^9/L.',
  'The extracorporeal photopheresis schedule (two procedures on consecutive days, repeated every 2 to 4 weeks) and the buffy-coat volume are stated from general practice, not from a fact-sheet line that could be read in the primary PDF.',
  'The ADAMTS13 recovery curve in the TTP course simulator is an illustrative shape, not trial data: only the platelet normalisation times, the exacerbation, relapse, refractory, exchange-day, hospital-day and bleeding figures come from HERCULES.',
  'The PLASMIC derivation cohort figures (Bendapudi, Lancet Haematol 2017) were not openly readable; the band probabilities and the c-statistic of 0.94 quoted here come from an external validation cohort of 108 adults read in PubMed Central.',
  'Collection efficiency of 65.1% quoted for large-volume leukapheresis is a MONONUCLEAR CELL efficiency from a paediatric series; CD34-specific collection efficiency was not reported there, and the calculator therefore takes efficiency as an input rather than assuming one.',
];

export const DOMAIN: Domain = { sources: SOURCES, topics: TOPICS, questions: QUESTIONS, flashcards: FLASHCARDS, cases: CASES, notConfirmed: NOT_CONFIRMED };
