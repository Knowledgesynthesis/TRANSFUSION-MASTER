import type { CaseFile, Domain, Flashcard, Question, Source, Topic } from '../types';

/* ─────────────────────────── sources ───────────────────────────
   Every number shown by a fact, a question, a case or a tool in this domain is
   checked in transfusion-work/verified-bleed.md. No table from a licensed
   standard is copied; rules are described in our own words. */
const SOURCES: Source[] = [
  { id: 'bl-proppr', label: 'Holcomb JB and others. Transfusion of plasma, platelets, and red blood cells in a 1:1:1 vs a 1:1:2 ratio and mortality in patients with severe trauma: the PROPPR randomized clinical trial. JAMA 2015;313:471-82', year: 2015, url: 'https://doi.org/10.1001/jama.2015.12' },
  { id: 'bl-crash2', label: 'CRASH-2 trial collaborators. Effects of tranexamic acid on death, vascular occlusive events, and blood transfusion in trauma patients with significant haemorrhage (CRASH-2). Lancet 2010;376:23-32', year: 2010, url: 'https://doi.org/10.1016/S0140-6736(10)60835-5', note: 'published abstract read in full; the Lancet full text is not openly readable' },
  { id: 'bl-crash2t', label: 'CRASH-2 collaborators. The importance of early treatment with tranexamic acid in bleeding trauma patients: an exploratory analysis of the CRASH-2 randomised controlled trial. Lancet 2011;377:1096-101', year: 2011, url: 'https://doi.org/10.1016/S0140-6736(11)60278-X', note: 'published abstract read in full' },
  { id: 'bl-crash3', label: 'CRASH-3 trial collaborators. Effects of tranexamic acid on death, disability, vascular occlusive events and other morbidities in patients with acute traumatic brain injury (CRASH-3). Lancet 2019;394:1713-23', year: 2019, url: 'https://doi.org/10.1016/S0140-6736(19)32233-0' },
  { id: 'bl-woman', label: 'WOMAN Trial Collaborators. Effect of early tranexamic acid administration on mortality, hysterectomy, and other morbidities in women with post-partum haemorrhage (WOMAN). Lancet 2017;389:2105-16', year: 2017, url: 'https://doi.org/10.1016/S0140-6736(17)30638-4' },
  { id: 'bl-patch', label: 'PATCH-Trauma Investigators. Prehospital tranexamic acid for severe trauma. N Engl J Med 2023;389:127-36', year: 2023, url: 'https://doi.org/10.1056/NEJMoa2215457', note: 'published abstract read in full' },
  { id: 'bl-cryostat2', label: 'Davenport R and others. Early and empirical high-dose cryoprecipitate for hemorrhage after traumatic injury: the CRYOSTAT-2 randomized clinical trial. JAMA 2023;330:1882-91', year: 2023, url: 'https://doi.org/10.1001/jama.2023.21019' },
  { id: 'bl-procoag', label: 'Bouzat P and others. Efficacy and safety of early administration of 4-factor prothrombin complex concentrate in patients with trauma at risk of massive transfusion: the PROCOAG randomized clinical trial. JAMA 2023;329:1367-75', year: 2023, url: 'https://doi.org/10.1001/jama.2023.4080' },
  { id: 'bl-pamper', label: 'Sperry JL and others. Prehospital plasma during air medical transport in trauma patients at risk for hemorrhagic shock (PAMPer). N Engl J Med 2018;379:315-26', year: 2018, url: 'https://doi.org/10.1056/NEJMoa1802345', note: 'published abstract read in full' },
  { id: 'bl-combat', label: 'Moore HB and others. Plasma-first resuscitation to treat haemorrhagic shock during emergency ground transportation in an urban area (COMBAT). Lancet 2018;392:283-91', year: 2018, url: 'https://doi.org/10.1016/S0140-6736(18)31553-8' },
  { id: 'bl-itactic', label: 'Baksaas-Aasen K and others. Viscoelastic haemostatic assay augmented protocols for major trauma haemorrhage (ITACTIC): a randomized, controlled trial. Intensive Care Med 2021;47:49-59', year: 2021, url: 'https://doi.org/10.1007/s00134-020-06266-1' },
  { id: 'bl-haltit', label: 'HALT-IT Trial Collaborators. Effects of a high-dose 24-h infusion of tranexamic acid on death and thromboembolic events in patients with acute gastrointestinal bleeding (HALT-IT). Lancet 2020;395:1927-36', year: 2020, url: 'https://doi.org/10.1016/S0140-6736(20)30848-5' },
  { id: 'bl-emotive', label: 'Gallos I and others. Randomized trial of early detection and treatment of postpartum hemorrhage (E-MOTIVE). N Engl J Med 2023;389:11-21', year: 2023, url: 'https://doi.org/10.1056/NEJMoa2303966', note: 'published abstract read in full' },
  { id: 'bl-eutrauma', label: 'Rossaint R and others. The European guideline on management of major bleeding and coagulopathy following trauma: sixth edition. Crit Care 2023;27:80', year: 2023, url: 'https://doi.org/10.1186/s13054-023-04327-7' },
  { id: 'bl-cat', label: 'Savage SA and others. The new metric to define large-volume hemorrhage: results of a prospective study of the critical administration threshold. J Trauma Acute Care Surg 2015;78:224-9', year: 2015, url: 'https://doi.org/10.1097/TA.0000000000000502', note: 'published abstract read in full' },
  { id: 'bl-pedmt', label: 'Neff LP and others. Clearly defining pediatric massive transfusion: cutting through the fog and friction with combat data. J Trauma Acute Care Surg 2015;78:22-8', year: 2015, url: 'https://doi.org/10.1097/TA.0000000000000488', note: 'published abstract read in full' },
  { id: 'bl-abc', label: 'Nunez TC and others. Early prediction of massive transfusion in trauma: simple as ABC (assessment of blood consumption)? J Trauma 2009;66:346-52', year: 2009, url: 'https://doi.org/10.1097/TA.0b013e3181961c35', note: 'published abstract read in full' },
  { id: 'bl-si', label: 'Schroll R and others. Accuracy of shock index versus ABC score to predict need for massive transfusion in trauma patients. Injury 2018;49:15-19', year: 2018, url: 'https://doi.org/10.1016/j.injury.2017.09.015', note: 'published abstract read in full' },
  { id: 'bl-caratio', label: 'Alghanem H and others. Ratios of calcium to citrate administration in blood transfusion for traumatic hemorrhage: a retrospective cohort study. Transfusion 2024', year: 2024, url: 'https://doi.org/10.1111/trf.18029' },
  { id: 'bl-citrate', label: 'Schriner JB and others. Impact of transfused citrate on pathophysiology in massive transfusion. Crit Care Explor 2023;5:e0925', year: 2023, url: 'https://doi.org/10.1097/CCE.0000000000000925' },
  { id: 'bl-cacl', label: 'US prescribing information: calcium chloride injection 10% (American Regent), revised 03/2024', year: 2024, url: 'https://americanregent.com/media/3g1br4ah/10-calcium-chloride-insert-rq1071-a-rev-03-2024.pdf' },
  { id: 'bl-cagluc', label: 'US prescribing information: calcium gluconate injection 10% (DailyMed label)', year: 2026, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=13d7cfc9-ff7a-437e-8c21-d9709ac07d48' },
  { id: 'bl-whopph2025', label: 'WHO and partners: global health agencies issue new recommendations to help end deaths from postpartum haemorrhage, 5 October 2025', year: 2025, url: 'https://www.who.int/news/item/05-10-2025-global-health-agencies-issue-new-recommendations-to-help-end-deaths-from-postpartum-haemorrhage', note: 'the launch statement; the full guideline text was not opened' },
  { id: 'bl-acogpph', label: 'Wang MJ, Oyelese Y. Postpartum hemorrhage. Matern Fetal Med 2025;7:38-48 (used for the ACOG and FIGO definitions it quotes)', year: 2025, url: 'https://doi.org/10.1097/FM9.0000000000000261', note: 'secondary source for the ACOG 2017 definition, which is behind a paywall' },
  { id: 'bl-tictoc', label: 'Nishijima DK and others. Traumatic injury clinical trial evaluating tranexamic acid in children (TIC-TOC): study protocol for a pilot randomized controlled trial. Trials 2018;19:593', year: 2018, url: 'https://doi.org/10.1186/s13063-018-2974-z' },
  { id: 'bl-visco', label: 'Volod O and others. Viscoelastic hemostatic assays: a primer on legacy and new generation devices. J Clin Med 2022;11:860', year: 2022, url: 'https://doi.org/10.3390/jcm11030860' },
  { id: 'bl-bsh', label: 'Curry NS and others. The use of viscoelastic haemostatic assays in the management of major bleeding: a British Society for Haematology guideline. Br J Haematol 2018;182:789-806', year: 2018, url: 'https://doi.org/10.1111/bjh.15524' },
  { id: 'bl-cochrane', label: 'Kvisselgaard AD and others. Thromboelastography (TEG) or thromboelastometry (ROTEM) to monitor haemostatic treatment versus usual care in adults or children with bleeding. Cochrane Database Syst Rev 2026;5:CD007871', year: 2026, url: 'https://doi.org/10.1002/14651858.CD007871.pub4', note: 'published abstract read in full' },
  { id: 'bl-teg2016', label: 'Gonzalez E and others. Goal-directed hemostatic resuscitation of trauma-induced coagulopathy: a pragmatic randomized clinical trial comparing a viscoelastic assay to conventional coagulation assays. Ann Surg 2016;263:1051-9', year: 2016, url: 'https://doi.org/10.1097/SLA.0000000000001608', note: 'published abstract read in full' },
  { id: 'bl-pbmdef', label: 'Shander A and others. A global definition of patient blood management. Anesth Analg 2022;135:476-88', year: 2022, url: 'https://doi.org/10.1213/ANE.0000000000005873', note: 'definition text read on the ISBT page that reproduces it' },
  { id: 'bl-who2021', label: 'WHO. The urgent need to implement patient blood management: policy brief, 19 October 2021', year: 2021, url: 'https://www.who.int/publications/i/item/9789240035744' },
  { id: 'bl-who2025pbm', label: 'WHO. Guidance on implementing patient blood management to improve global blood health status, 23 April 2025', year: 2025, url: 'https://www.who.int/publications/i/item/9789240104662', note: 'publication page read; the full document was not opened' },
  { id: 'bl-nata', label: 'Munoz M and others. International consensus statement on the peri-operative management of anaemia and iron deficiency. Anaesthesia 2017;72:233-47', year: 2017, url: 'https://doi.org/10.1111/anae.13773' },
  { id: 'bl-iron', label: 'Stoffel NU and others. Iron absorption from oral iron supplements given on consecutive versus alternate days and as single morning doses versus twice-daily split dosing in iron-depleted women. Lancet Haematol 2017;4:e524-33', year: 2017, url: 'https://doi.org/10.1016/S2352-3026(17)30182-5', note: 'published abstract read in full' },
  { id: 'bl-iron2', label: 'Stoffel NU and others. Iron absorption from supplements is greater with alternate day than with consecutive day dosing in iron-deficient anemic women. Haematologica 2020;105:1232-9', year: 2020, url: 'https://doi.org/10.3324/haematol.2019.220830' },
  { id: 'bl-preventt', label: 'Richards T and others. Preoperative intravenous iron to treat anaemia before major abdominal surgery (PREVENTT): a randomised, double-blind, controlled trial. Lancet 2020;396:1353-61', year: 2020, url: 'https://doi.org/10.1016/S0140-6736(20)31539-7' },
  { id: 'bl-poise3', label: 'Devereaux PJ and others. Tranexamic acid in patients undergoing noncardiac surgery (POISE-3). N Engl J Med 2022;386:1986-97', year: 2022, url: 'https://doi.org/10.1056/NEJMoa2201171', note: 'published abstract read in full' },
  { id: 'bl-fcm', label: 'US prescribing information: Injectafer (ferric carboxymaltose) injection, revised 08/2026, with the boxed warning for severe prolonged hypophosphatemia', year: 2026, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/203565s030lbl.pdf' },
  { id: 'bl-fdi', label: 'US prescribing information: Monoferric (ferric derisomaltose) injection, revised 10/2026', year: 2026, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=55859d2d-0456-4fa9-b41f-f535accc97db' },
  { id: 'bl-esa', label: 'US prescribing information: epoetin alfa (Procrit/Epogen), revised 4/2024, boxed warning and the perisurgery indication', year: 2024, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/103234s5378lbl.pdf' },
  { id: 'bl-salvo', label: 'Khan KS and others. Cell salvage and donor blood transfusion during cesarean section: a pragmatic, multicentre randomised controlled trial (SALVO). PLoS Med 2017;14:e1002471', year: 2017, url: 'https://doi.org/10.1371/journal.pmed.1002471' },
  { id: 'bl-stratus', label: 'Siegal DM and others. Small-volume blood collection tubes to reduce transfusions in intensive care: the STRATUS randomized clinical trial. JAMA 2023;330:1872-81', year: 2023, url: 'https://doi.org/10.1001/jama.2023.20820' },
  { id: 'bl-phleb', label: 'Helmer P and others. Avoidable blood loss in critical care and patient blood management: scoping review of diagnostic blood loss. J Clin Med 2022;11:320', year: 2022, url: 'https://doi.org/10.3390/jcm11020320' },
  { id: 'bl-mabl', label: 'University of Iowa Iowa Head and Neck Protocols: maximum allowable blood loss, with its estimated blood volume table', year: 2017, url: 'https://iowaprotocols.medicine.uiowa.edu/node/649', note: 'the printed formula omits the division by the starting haematocrit; the page\u2019s own worked example only resolves with it, and the corrected form is used here' },
  { id: 'bl-ct', label: 'Hall TC and others. Blood transfusion policies in elective general surgery: how to optimise cross-match-to-transfusion ratios. Transfus Med Hemother 2013;40:27-31', year: 2013, url: 'https://doi.org/10.1159/000345660' },
  { id: 'bl-msbos', label: 'Australian Red Cross Lifeblood: maximum surgical blood order schedules', year: 2026, url: 'https://lifeblood.com.au/health-professionals/inventory-management/MSBOS' },
  { id: 'bl-hboc', label: 'UCSF Clinical Laboratories: blood substitutes, HBOC-201 (Hemopure) ordering process and directions for use', year: 2026, url: 'https://clinlab.ucsf.edu/node/236', note: 'an academic centre protocol, used for the regulatory status and handling of a product with no FDA licence' },
  { id: 'bl-cds', label: 'Sardar M and others. Improving blood transfusion practices in a community hospital setting: our experience with real-time clinical decision support. Med Sci 2018;6:67', year: 2018, url: 'https://doi.org/10.3390/medsci6030067', note: 'the paper reports two different cost figures for the Stanford programme and does not reconcile them, so no cost figure is quoted in the app' },
];

/* ─────────────────────────── topic 1: massive transfusion ─────────────────────────── */
const MTP: Topic = {
  id: 'mtp',
  name: 'Massive transfusion',
  short: 'Massive Tx',
  pillar: 'bleeding',
  hue: 355,
  icon: 'HeartPulse',
  oneLiner: 'Replace what is leaving, in the proportions it leaves, before the clock beats you.',
  bigIdeas: [
    'Ten units in 24 hours is a survivor\u2019s number. Three units in any one hour, the critical administration threshold, finds the patient while there is still time to act.',
    'Ratio is about not making the coagulopathy worse. PROPPR did not show that 1:1:1 saves lives; it showed fewer patients bled to death and more reached haemostasis, with no extra complications.',
    'The cheapest and strongest thing in the protocol is tranexamic acid, and only inside 3 hours. Beyond that CRASH-2 measured more deaths from bleeding, not fewer.',
    'Citrate comes in every bag. Calcium is the one electrolyte you treat before the result comes back.',
    'Fibrinogen and core temperature fall before haemoglobin does, and both are invisible unless you measure them.',
    'The protocol has two risks: too little product early, too much product late. Deactivating it is a clinical decision, not a tidying-up job.',
  ],
  tools: ['activation-score', 'mtp-sim', 'citrate-lab', 'ratio-trials'],
  facts: [
    {
      title: 'Terms: what counts as massive',
      body: '- Massive transfusion, adults: 10 or more red cell units in 24 hours, the historical definition. It is retrospective and it has survivor bias, because a patient who dies in 40 minutes never reaches 10 units.\n- Critical administration threshold (CAT): 3 or more red cell units in any 60-minute period. Prospectively validated in 316 patients; CAT-positive patients carried about twice the risk of death, hazard ratio 1.809 (95% CI 1.020 to 3.209).\n- Of 161 CAT-positive patients, 91 never received 10 units, so the old definition would have missed them. CAT is counted again for each 60-minute window reached: CAT1, CAT2, CAT3, CAT4 or more.\n- Massive transfusion, children: 40 mL/kg of ALL blood products in the first 24 hours, not red cells alone.',
      src: ['bl-cat', 'bl-pedmt'],
    },
    {
      title: 'Terms: the rest of the vocabulary',
      body: '- Damage control resuscitation: stop the bleeding surgically or radiologically while giving blood components rather than crystalloid, tolerating a lower blood pressure until control.\n- Balanced or haemostatic ratio: plasma, platelets and red cells given together, approaching the composition of what is being lost, instead of red cells first and plasma later.\n- The lethal triad: hypothermia, acidosis and coagulopathy, each worsening the other two. Hypocalcaemia is often added as a fourth point, making the lethal diamond, because citrate arrives with every unit.\n- Low titre group O whole blood: one bag giving red cells, plasma and some platelet function with one ABO decision. The product itself belongs to the components topic.',
      src: ['bl-eutrauma', 'bl-proppr', 'bl-caratio'],
    },
    {
      title: 'The paediatric definition, and why it is different',
      body: 'Derived in 1113 transfused combat-injured children: sensitivity and specificity for death were best at 40.1 mL/kg for 24-hour death and 38.6 mL/kg for in-hospital death, so 40 mL/kg became the working threshold. Above it, 24-hour death odds ratio 2.50 (1.28 to 4.88) and in-hospital 2.58 (1.70 to 3.92). An 18 kg four-year-old reaches it at 720 mL, which is barely two adult red cell units. Children above that line were more often in shock (68.1% against 47.0%), hypothermic (13.0% against 3.4%) and coagulopathic (45.0% against 29.6%) on arrival.',
      src: ['bl-pedmt'],
    },
    {
      title: 'Activation triggers: what each one is worth',
      body: '- ABC score: 1 point each for penetrating mechanism, positive FAST, arrival systolic blood pressure 90 mmHg or lower, arrival heart rate 120/min or higher. Score 2 or more was 75% sensitive and 86% specific in the derivation cohort of 596 patients (AUROC 0.842).\n- Shock index = heart rate / systolic blood pressure. At 1 or more it was 67.7% sensitive and 81.3% specific (AUROC 0.83) in 645 patients; in that same cohort ABC 2 or more managed 47.0% sensitivity with 89.8% specificity (AUROC 0.74).\n- TASH and McLaughlin scores performed no better than ABC on AUROC (0.842 and 0.846 against 0.842) and need laboratory values and weighted arithmetic.\n- No score is good enough to override clinical judgement: all of them miss about a quarter to a half of the patients who end up needing blood.',
      src: ['bl-abc', 'bl-si'],
      varies: true,
    },
    {
      title: 'What PROPPR actually showed',
      body: '680 severely injured patients at 12 level I centres, 1:1:1 against 1:1:2. Mortality did not differ: 24 hours 12.7% against 17.0% (difference -4.2 percentage points, 95% CI -9.6 to 1.1, P=0.12); 30 days 22.4% against 26.1% (P=0.26). What did differ: death from exsanguination at 24 hours 9.2% against 14.6% (difference -5.4, -10.4 to -0.5, P=0.03) and haemostasis achieved 86% against 78% (P=0.006). The 1:1:1 arm received more plasma (median 7 against 5 units) and more platelets (12 against 6) for the same 9 red cell units, with no difference in any of 23 prespecified complications.',
      src: ['bl-proppr'],
    },
    {
      title: 'Prehospital plasma: two trials, two answers',
      body: 'PAMPer gave two units of thawed plasma during air medical transport to 501 patients: 30-day death 23.2% against 33.0% (difference -9.8 percentage points, 95% CI -18.6 to -1.0, P=0.03). COMBAT gave plasma during urban ground transport with a median 19-minute journey to 125 patients and found 28-day death 15% against 10% (p=0.37), stopping for futility. The difference between them is time, not product: plasma helps when the patient is far from a trauma centre.',
      src: ['bl-pamper', 'bl-combat'],
    },
    {
      title: 'Tranexamic acid: dose, timing, and why late is harmful',
      body: 'Adults: 1 g over 10 minutes, then 1 g over 8 hours (European guideline Grade 1A, as soon as possible and within 3 hours), and do not wait for a viscoelastic result before giving it. CRASH-2, 20,211 patients: all-cause death 14.5% against 16.0%, RR 0.91 (0.85 to 0.97), p=0.0035. The timing analysis is the part that matters at the bedside: within 1 hour RR 0.68 (0.57 to 0.82), 1 to 3 hours RR 0.79 (0.64 to 0.97), after 3 hours RR 1.44 (1.12 to 1.84), interaction p<0.0001. Late treatment is not neutral, it is harmful.',
      src: ['bl-crash2', 'bl-crash2t', 'bl-eutrauma'],
    },
    {
      title: 'Tranexamic acid elsewhere: brain injury, prehospital, children, and the gut',
      body: 'CRASH-3 (12,737 patients, GCS 12 or lower or intracranial blood on CT, within 3 hours): head-injury death 18.5% against 19.8%, RR 0.94 (0.86 to 1.02); excluding GCS 3 and bilateral unreactive pupils, RR 0.89 (0.80 to 1.00), with the benefit in mild to moderate injury. PATCH-Trauma (1310 patients, prehospital) found fewer deaths at 28 days (17.3% against 21.8%, RR 0.79) but identical survival with favourable function at 6 months (53.7% against 53.5%, RR 1.00). In children the dose studied in TIC-TOC was 15 mg/kg over 20 minutes, maximum 1000 mg, then 2 mg/kg/h for 8 hours, maximum 1000 mg: a weight-scaled copy of CRASH-2. And where it does not work at all: HALT-IT gave 1 g then 3 g over 24 hours to 12,009 patients with gastrointestinal bleeding, and death due to bleeding at 5 days was 4% in both arms, RR 0.99 (0.82 to 1.18). A drug that works in trauma and in postpartum haemorrhage did nothing there, at a higher total dose.',
      src: ['bl-crash3', 'bl-patch', 'bl-tictoc', 'bl-haltit'],
      varies: true,
    },
    {
      title: 'Fibrinogen: the first factor to run out',
      body: 'Trigger: fibrinogen under 1.5 g/L, or viscoelastic evidence of a functional fibrinogen deficit. Initial supplementation 3 to 4 g, which is 3 to 4 g of fibrinogen concentrate or 15 to 20 single-donor cryoprecipitate units (Grade 2C). In obstetric bleeding the trigger is higher, under 2 g/L (200 mg/dL), because pregnancy raises fibrinogen: a "normal" 2.6 g/L in a bleeding mother is already low. CRYOSTAT-2 tested the other approach, 6 g of fibrinogen as cryoprecipitate to everyone on a major haemorrhage protocol within 3 hours: 28-day death 25.3% against 26.1%, odds ratio 0.96 (0.75 to 1.23). Replace fibrinogen when it is measured low, do not pour it in empirically.',
      src: ['bl-eutrauma', 'bl-cryostat2', 'bl-acogpph'],
      varies: true,
    },
    {
      title: 'The prothrombin complex concentrate warning',
      body: 'PROCOAG gave 4-factor PCC 1 mL/kg (25 IU of factor IX per kg) on top of ratio-based transfusion to 324 trauma patients. 24-hour blood product use did not fall: 12 units against 11 (absolute difference 0.2 units, 95% CI -2.99 to 3.33, P=0.72). Thromboembolic events rose: 35% against 24% (difference 11 percentage points, 95% CI 1 to 21; relative risk 1.48, 1.04 to 2.10, P=0.03). The guideline position is narrow: PCC only when fibrinogen is already normal and a viscoelastic method shows delayed clot initiation, and 25 to 50 U/kg for reversing an anticoagulant. Recombinant factor VIIa is not first-line (Grade 1B).',
      src: ['bl-procoag', 'bl-eutrauma'],
    },
    {
      title: 'Citrate and calcium: the numbers, and the two salts',
      body: 'Measured citrate per unit: red cells 1.32 mmol, plasma 5.15 mmol, apheresis platelets 4.14 mmol, whole blood 7.35 mmol. Plasma is the citrate problem, not red cells. A healthy liver clears citrate within minutes (half-life 36 minutes in non-cirrhotic ICU patients, 69 minutes in cirrhosis). Target ionised calcium 1.1 to 1.3 mmol/L (Grade 1C); under 0.9 mmol/L was the definition of severe hypocalcaemia in a 506-patient trauma cohort, in which no calcium-to-citrate or calcium-to-product ratio predicted it (p=0.178 and p=0.225), so dose to the measured level.\n- Calcium chloride 10%: 27 mg (1.4 mEq) of elemental calcium per mL, so a 10 mL vial gives 270 mg = 14 mEq = about 6.8 mmol. Maximum rate 1 mL/min; the label asks for a central or deep vein.\n- Calcium gluconate 10%: 9.3 mg (0.465 mEq) per mL, so the same 10 mL gives 93 mg = 4.65 mEq = about 2.3 mmol, roughly a third. Three vials are needed to match one of chloride, so "an amp of calcium" without naming the salt is a threefold dosing error waiting to happen.\n- Paediatric labels: calcium chloride 2.7 to 5 mg/kg of the salt; calcium gluconate 29 to 60 mg/kg over 1 month of age, 100 to 200 mg/kg in neonates, maximum bolus rate 100 mg/min in children.',
      src: ['bl-caratio', 'bl-citrate', 'bl-eutrauma', 'bl-cacl', 'bl-cagluc'],
    },
    {
      title: 'Temperature, potassium and the physics of cold product',
      body: 'Body heat capacity is about 3.5 kJ per kg per degree. Warming 500 mL from 4 to 37 degrees takes 0.5 x 4.18 x 33 = 69 kJ, which in a 70 kg adult costs about 0.28 degrees of core temperature, and about 1.1 degrees in an 18 kg child. The guideline asks for 36 to 37 degrees (Grade 1C), so a warmer is not a comfort measure. Potassium rises in the supernatant of stored red cells and matters in small children and fast central infusions; the storage numbers sit in the components topic. Haemoglobin target while bleeding is 70 to 90 g/L (7 to 9 g/dL), platelets above 50 x10^9/L (50,000/uL), or above 100 x10^9/L (100,000/uL) with a brain injury.',
      src: ['bl-eutrauma'],
    },
    {
      title: 'The obstetric bundle',
      body: 'ACOG defines postpartum haemorrhage as cumulative blood loss of 1000 mL or more, or any blood loss with signs of hypovolaemia, within 24 hours of birth whatever the mode of delivery. In October 2025 WHO and partners moved the trigger again: treat at 500 mL, and at 300 mL if any vital sign is abnormal, with blood measured in a calibrated drape rather than estimated by eye. E-MOTIVE is the evidence: 210,132 births, the drape plus a first-response bundle (uterine massage, oxytocic drugs, tranexamic acid, intravenous fluids, genital tract examination, escalation) cut severe haemorrhage, laparotomy for bleeding or death from bleeding from 4.3% to 1.6%, RR 0.40 (0.32 to 0.50). Detection rose from 51.1% to 93.1%. Tranexamic acid within 3 hours of birth: WOMAN RR 0.69 (0.52 to 0.91).',
      src: ['bl-acogpph', 'bl-whopph2025', 'bl-emotive', 'bl-woman'],
      updated: 'Updated 2025',
    },
    {
      title: 'Stopping the protocol, and what follows the bleed',
      body: 'Switch from fixed ratio packs to goal-directed replacement once surgical or radiological control is achieved and the patient is warm, perfusing and no longer acidotic: from then on each product should answer a measured number. Deactivate explicitly, by a single call to the blood bank, so unopened units go back into inventory instead of sitting in a cooler until they expire. Then the risk flips from bleeding to clotting: thromboprophylaxis should start as soon as bleeding is controlled, iron stores are empty after a litre of blood loss, and the ferritin can be checked before discharge rather than at a clinic visit nobody books.',
      src: ['bl-eutrauma', 'bl-procoag'],
    },
  ],
  traps: [
    'Waiting for 10 units before calling it massive. Three units in an hour is the threshold that finds the patient in time.',
    'Using an adult red cell count in a child. The paediatric line is 40 mL/kg of all products, which an 18 kg child crosses at 720 mL.',
    'Giving tranexamic acid at hour 4 "because it cannot hurt". After 3 hours CRASH-2 measured death from bleeding at RR 1.44.',
    'Saying "give an amp of calcium". Calcium gluconate 10 mL carries 2.3 mmol, calcium chloride 10 mL carries 6.8 mmol.',
    'Reading a fibrinogen of 2.6 g/L in a bleeding mother as normal. Pregnancy raises it; the obstetric trigger is 2 g/L.',
    'Running the protocol on after the bleeding stops. PROCOAG is the reminder that a prothrombotic resuscitation has its own body count.',
  ],
};

const Q_MTP: Question[] = [
  {
    id: 'mtp-1', topic: 'mtp',
    stem: 'A 34-year-old man arrives after a stabbing. In the first hour of resuscitation he receives 4 units of red cells, then over the next 5 hours another 3 units, 7 units in total. Using the published definitions, how is his transfusion classified?',
    choices: [
      'Not a massive transfusion, because he received fewer than 10 units in 24 hours',
      'Massive transfusion by the volume definition, counted over the full 24 hours',
      'Critical administration threshold positive, which 10 units would have missed',
      'Neither, because these definitions apply only to blunt trauma mechanisms',
    ],
    answer: 2,
    why: 'The critical administration threshold is 3 or more red cell units in any 60-minute period, and he received 4 in the first hour. In the validation cohort 91 of 161 CAT-positive patients never reached 10 units, which is exactly this patient. The 10-unit definition is retrospective and biased towards survivors, so answer A is the error the metric was designed to fix; answer B is wrong because 7 units never meets the volume definition; mechanism does not enter either definition.',
    src: ['bl-cat'],
  },
  {
    id: 'mtp-2', topic: 'mtp',
    stem: 'A woman arrives after a motorcycle crash: heart rate 128/min, systolic blood pressure 86 mmHg, blunt mechanism, FAST positive. What is her ABC score and what does that score predict?',
    choices: [
      '4 points; the score then rules massive transfusion in with 98% specificity',
      '2 points; below the threshold, so protocol activation is not indicated',
      '3 points; at 2 or more it was 75% sensitive and 86% specific',
      '3 points; the score was validated only to predict death, not transfusion',
      '1 point; blunt mechanism scores nothing and vital signs are not counted',
    ],
    answer: 2,
    why: 'Three of the four unweighted items are present: positive FAST, systolic 90 mmHg or lower, heart rate 120/min or higher. Blunt mechanism scores nothing, so the maximum here is 3, not 4. The published performance at a cut-off of 2 or more was 75% sensitivity and 86% specificity with an AUROC of 0.842, for massive transfusion rather than death.',
    src: ['bl-abc'],
  },
  {
    id: 'mtp-3', topic: 'mtp',
    stem: 'A colleague states that PROPPR proved a 1:1:1 ratio saves lives in major trauma. What did the trial actually find?',
    choices: [
      'Twenty-four-hour mortality fell from 17.0% to 12.7%, P=0.02',
      'Thirty-day mortality fell by 3.7 percentage points, P=0.04',
      'No difference in mortality, but significantly more complications in the 1:1:1 arm',
      'No mortality difference; exsanguination deaths and haemostasis favoured 1:1:1',
    ],
    answer: 3,
    why: 'Neither primary outcome reached significance: 12.7% against 17.0% at 24 hours (P=0.12) and 22.4% against 26.1% at 30 days (P=0.26). The secondary findings were the useful ones: exsanguination deaths 9.2% against 14.6% (P=0.03) and haemostasis in 86% against 78% (P=0.006). None of the 23 prespecified complications differed, so the arm that received twice the platelets did not pay for it, which rules out the third option.',
    src: ['bl-proppr'],
  },
  {
    id: 'mtp-4', topic: 'mtp',
    stem: 'A patient is brought in 4 hours after a fall with ongoing pelvic bleeding. No tranexamic acid has been given. What should happen now?',
    choices: [
      'Give 1 g over 10 minutes, since tranexamic acid is safe at any time point',
      'Give a double dose now to make up for the delay since injury',
      'Give it only if a viscoelastic trace shows hyperfibrinolysis',
      'Do not give it: beyond 3 hours the trial measured more bleeding deaths',
    ],
    answer: 3,
    why: 'In the CRASH-2 timing analysis, treatment after 3 hours carried a risk ratio for death due to bleeding of 1.44 (1.12 to 1.84), against 0.68 within the first hour, with a strong interaction (p<0.0001). The harm signal is why the window is a window. Doubling the dose has never been tested, and waiting for a viscoelastic result is specifically advised against within the window (Grade 1B) because the tests are insensitive to mild and moderate lysis.',
    src: ['bl-crash2t', 'bl-eutrauma', 'bl-bsh'],
  },
  {
    id: 'mtp-5', topic: 'mtp',
    stem: 'An 18 kg four-year-old has received 400 mL of red cells and 250 mL of plasma in 3 hours after a car-versus-pedestrian injury. Has she met the paediatric massive transfusion threshold?',
    choices: [
      'Not yet: the threshold is 720 mL and she has had 650 mL',
      'No, because she has had fewer than 2 adult units of red cells so far',
      'Only if the red cells alone exceed 40 mL/kg of body weight',
      'Yes: 650 mL of all products is already above the 720 mL threshold',
      'The paediatric definition applies only above 10 kg of body weight',
    ],
    answer: 0,
    why: 'The threshold is 40 mL/kg of all blood products in the first 24 hours, which is 720 mL for an 18 kg child; she has had 650 mL, so she is just short of it and heading there. The definition counts every product, not red cells alone, which rules out the second option, and 650 is less than 720, which rules out the third. The derivation found optimal cut-offs of 40.1 and 38.6 mL/kg across a cohort of children of all sizes.',
    src: ['bl-pedmt'],
  },
  {
    id: 'mtp-6', topic: 'mtp',
    stem: 'During a massive transfusion the ionised calcium is 0.84 mmol/L. The nurse asks which calcium to draw up and how much. Which statement is correct?',
    choices: [
      'The two salts are interchangeable millilitre for millilitre at 10%',
      'Calcium gluconate 10% delivers more elemental calcium per mL, because gluconate is the larger molecule',
      '10 mL of calcium chloride 10% gives about three times the calcium of 10 mL of gluconate',
      'Neither should be given until the total citrate load is calculated from the units transfused',
    ],
    answer: 2,
    why: 'Calcium chloride 10% carries 27 mg (1.4 mEq) of elemental calcium per mL and gluconate 9.3 mg (0.465 mEq) per mL, so the same volume delivers about three times as much from the chloride: the larger gluconate molecule means less calcium per gram, not more. In the 506-patient cohort no calcium-to-citrate ratio predicted severe hypocalcaemia, so dosing by calculated citrate load is not the answer either: treat the measured level, which at 0.84 mmol/L is below the 0.9 mmol/L severe band.',
    src: ['bl-cacl', 'bl-cagluc', 'bl-caratio'],
  },
  {
    id: 'mtp-7', topic: 'mtp',
    stem: 'A trauma team wants to add 4-factor prothrombin complex concentrate to its massive haemorrhage pack for every activation, arguing it will reduce product use. What does PROCOAG show?',
    choices: [
      'Product use fell by about 4 units a patient with no safety signal',
      'Product use was unchanged and thromboembolic events rose to 35%',
      'Mortality fell but 24-hour product use was unchanged in both arms',
      'The trial was stopped early for benefit in the PCC arm',
      'It reduced product use only in patients already on warfarin',
    ],
    answer: 1,
    why: 'Median 24-hour consumption was 12 units with PCC against 11 with saline, an absolute difference of 0.2 units (95% CI -2.99 to 3.33, P=0.72), while at least one thromboembolic event occurred in 35% against 24% (relative risk 1.48, 1.04 to 2.10). The trial completed and reported against the intervention, so it was not stopped for benefit, and it studied trauma patients at risk of massive transfusion rather than an anticoagulant-reversal population, where 25 to 50 U/kg remains appropriate.',
    src: ['bl-procoag', 'bl-eutrauma'],
  },
  {
    id: 'mtp-8', topic: 'mtp',
    stem: 'A hospital in a low-resource setting can afford one change to its postpartum haemorrhage care. Which has the largest published effect?',
    choices: [
      'Stocking fibrinogen concentrate for early empirical replacement',
      'A calibrated drape with a bundled first response at diagnosis',
      'Adding 4-factor prothrombin complex concentrate to the obstetric pack',
      'Routine cell salvage at every caesarean section in the hospital',
    ],
    answer: 1,
    why: 'E-MOTIVE measured blood objectively with a calibrated drape and triggered a bundle at once in 210,132 births: the composite of severe haemorrhage, laparotomy for bleeding or death from bleeding fell from 4.3% to 1.6%, risk ratio 0.40 (0.32 to 0.50), with detection rising from 51.1% to 93.1%. Early empirical fibrinogen was tested in CRYOSTAT-2 and changed nothing, PCC increased thrombosis in PROCOAG, and routine cell salvage in SALVO did not significantly reduce donor transfusion (2.5% against 3.5%, p=0.056).',
    src: ['bl-emotive', 'bl-cryostat2', 'bl-procoag', 'bl-salvo'],
  },
];

const FC_MTP: Flashcard[] = [
  { id: 'fc-mtp-1', topic: 'mtp', front: 'Critical administration threshold', back: '3 or more red cell units in any 60-minute period. CAT-positive patients had about twice the risk of death, hazard ratio 1.809 (1.020 to 3.209); 91 of 161 never reached 10 units.' },
  { id: 'fc-mtp-2', topic: 'mtp', front: 'Paediatric massive transfusion threshold', back: '40 mL/kg of all blood products in the first 24 hours. Derived at 40.1 mL/kg for 24-hour death; 24-hour death odds ratio 2.50 above it.' },
  { id: 'fc-mtp-3', topic: 'mtp', front: 'The four ABC score items', back: 'Penetrating mechanism, positive FAST, arrival systolic blood pressure 90 mmHg or lower, arrival heart rate 120/min or higher. One point each, 2 or more is positive: 75% sensitive, 86% specific.' },
  { id: 'fc-mtp-4', topic: 'mtp', front: 'Shock index, and its cut-off', back: 'Heart rate divided by systolic blood pressure. At 1 or more: 67.7% sensitive, 81.3% specific, AUROC 0.83 for massive transfusion.' },
  { id: 'fc-mtp-5', topic: 'mtp', front: 'PROPPR in one line', back: 'No mortality difference between 1:1:1 and 1:1:2 at 24 hours or 30 days, but fewer exsanguination deaths (9.2% against 14.6%) and more patients reaching haemostasis (86% against 78%), with no extra complications.' },
  { id: 'fc-mtp-6', topic: 'mtp', front: 'Tranexamic acid dose and window in adult trauma', back: '1 g over 10 minutes then 1 g over 8 hours, within 3 hours of injury. Inside 1 hour RR 0.68 for death from bleeding; after 3 hours RR 1.44, meaning harm.' },
  { id: 'fc-mtp-7', topic: 'mtp', front: 'Tranexamic acid dose in children (TIC-TOC)', back: '15 mg/kg over 20 minutes, maximum 1000 mg, then 2 mg/kg/h for 8 hours, maximum 1000 mg.' },
  { id: 'fc-mtp-8', topic: 'mtp', front: 'Fibrinogen trigger and initial dose in trauma', back: 'Under 1.5 g/L, or viscoelastic evidence of functional fibrinogen deficit. Give 3 to 4 g: 3 to 4 g of concentrate or 15 to 20 single-donor cryoprecipitate units. In obstetric bleeding the trigger is 2 g/L.' },
  { id: 'fc-mtp-9', topic: 'mtp', front: 'Citrate per unit, by component', back: 'Red cells 1.32 mmol, plasma 5.15 mmol, apheresis platelets 4.14 mmol, whole blood 7.35 mmol. Plasma carries the citrate load.' },
  { id: 'fc-mtp-10', topic: 'mtp', front: 'Elemental calcium in 10 mL of each 10% salt', back: 'Calcium chloride 270 mg = 14 mEq = about 6.8 mmol. Calcium gluconate 93 mg = 4.65 mEq = about 2.3 mmol. Roughly 3:1.' },
  { id: 'fc-mtp-11', topic: 'mtp', front: 'Targets during trauma haemorrhage', back: 'Haemoglobin 70 to 90 g/L, platelets above 50 x10^9/L (above 100 with brain injury), fibrinogen above 1.5 g/L, ionised calcium 1.1 to 1.3 mmol/L, core temperature 36 to 37 degrees C.' },
];

const CASES_MTP: CaseFile[] = [
  {
    id: 'case-mtp-1', topic: 'mtp', title: 'Four units in the first hour',
    setting: 'A 41-year-old man, 80 kg, arrives 35 minutes after a single stab wound to the left flank. Systolic 84 mmHg, heart rate 126/min, FAST positive in the left upper quadrant. He has had 4 units of red cells in the first 50 minutes and is going to theatre.',
    steps: [
      {
        prompt: 'The team asks whether this is a massive transfusion and whether to activate the protocol.',
        data: [
          { label: 'Red cells in the first hour', value: '4 units', flag: 'high' },
          { label: 'Systolic blood pressure', value: '84 mmHg', flag: 'low' },
          { label: 'Heart rate', value: '126/min', flag: 'high' },
          { label: 'FAST', value: 'Positive' },
        ],
        choices: [
          { text: 'Activate: CAT positive, and his ABC score is 4 of 4', correct: true, feedback: 'Right on both counts. Four units in one 60-minute window is CAT-positive, and all four ABC items are present: penetrating mechanism, positive FAST, systolic 90 or lower, heart rate 120 or higher.' },
          { text: 'Wait until he has had 10 units before activating', feedback: 'That is the definition the critical administration threshold was built to replace. In the validation cohort 91 of 161 CAT-positive patients never reached 10 units.' },
          { text: 'Do not activate: penetrating trauma usually needs surgery, not blood', feedback: 'Surgical control and massive transfusion are not alternatives. Damage control resuscitation means giving components while the bleeding is being controlled.' },
        ],
      },
      {
        prompt: 'The first pack arrives. Which order matches the trial evidence and the guideline?',
        data: [{ label: 'Time since injury', value: '55 minutes' }, { label: 'Products given so far', value: '4 red cells, no plasma, no platelets' }],
        choices: [
          { text: 'Plasma and platelets with the next red cells, and tranexamic acid', correct: true, feedback: 'Correct. The plasma to red cell ratio should be at least 1:2, and tranexamic acid inside the first hour carried a risk ratio of 0.68 for death from bleeding.' },
          { text: 'Red cells only until the coagulation results return', feedback: 'Waiting for numbers is how the ratio drifts. PROPPR compared 1:1:1 with 1:1:2, not with red cells alone, and the guideline asks for at least 1:2 while bleeding.' },
          { text: 'Red cells plus 4-factor prothrombin complex concentrate', feedback: 'PROCOAG tested exactly that addition: no reduction in 24-hour product use and thromboembolic events in 35% against 24%.' },
          { text: 'Red cells plus 6 g of fibrinogen as cryoprecipitate, given empirically', feedback: 'CRYOSTAT-2 gave that empirically to 799 patients and found 28-day mortality of 25.3% against 26.1%, odds ratio 0.96.' },
        ],
      },
      {
        prompt: 'After 8 red cell units, 6 plasma and 1 platelet dose, the gas shows these values.',
        data: [
          { label: 'Ionised calcium', value: '0.82 mmol/L', flag: 'low' },
          { label: 'Core temperature', value: '35.1 degrees C', flag: 'low' },
          { label: 'Fibrinogen', value: '1.3 g/L', flag: 'low' },
          { label: 'Platelets', value: '88 x10^9/L', flag: 'low' },
          { label: 'Haemoglobin', value: '8.4 g/dL (84 g/L)' },
        ],
        choices: [
          { text: 'Calcium, active warming, and 3 to 4 g of fibrinogen', correct: true, feedback: 'All three are below target and all three are fixable in minutes. Ionised calcium under 0.9 mmol/L was the severe band, the guideline asks for 36 to 37 degrees, and fibrinogen under 1.5 g/L is the replacement trigger.' },
          { text: 'More red cells: the haemoglobin of 8.4 g/dL should be above 10', feedback: 'The target while bleeding is 70 to 90 g/L, so 84 g/L is where it should be. The abnormal numbers here are calcium, temperature and fibrinogen.' },
          { text: 'Platelets alone, since 88 x10^9/L is the lowest value relative to normal', feedback: 'It is above the 50 x10^9/L threshold for a bleeding trauma patient without brain injury. Calcium, temperature and fibrinogen are the ones outside target.' },
          { text: 'Recombinant factor VIIa', feedback: 'It is not recommended as first-line treatment (Grade 1B), and the three correctable derangements in front of you have not been corrected yet.' },
        ],
      },
      {
        prompt: 'Which calcium, at which dose, through which line?',
        data: [{ label: 'Access', value: 'Right internal jugular central line and two large peripheral cannulae' }],
        choices: [
          { text: '10 mL of calcium chloride 10% centrally, no faster than 1 mL/min', correct: true, feedback: 'That is 270 mg, 14 mEq, about 6.8 mmol of elemental calcium. The label caps the rate at 1 mL/min and asks for a central or deep vein. Recheck the ionised calcium rather than giving a second dose blind.' },
          { text: '10 mL of calcium gluconate 10%, which gives the same dose', feedback: 'It gives 93 mg, 4.65 mEq, about 2.3 mmol: roughly a third. Three vials would be needed to match.' },
          { text: 'Calcium chloride into a peripheral cannula as a fast push', feedback: 'The label asks for a central or deep vein and caps the rate at 1 mL/min. Extravasation of calcium chloride causes tissue necrosis.' },
          { text: 'Calculate the total citrate load from the units given and dose to that', feedback: 'In the 506-patient trauma cohort neither a calcium-to-citrate nor a calcium-to-product ratio predicted severe hypocalcaemia. Treat the measured level.' },
        ],
      },
      {
        prompt: 'The spleen is removed, bleeding stops, and he is warm and perfusing in intensive care. The blood bank asks about the protocol.',
        data: [{ label: 'Lactate', value: '1.8 mmol/L' }, { label: 'Temperature', value: '36.8 degrees C' }, { label: 'Uncrossmatched units in the cooler', value: '4' }],
        choices: [
          { text: 'Deactivate it, return the unopened units, plan thromboprophylaxis', correct: true, feedback: 'Exactly. Unopened units go back into inventory instead of expiring in a cooler, and the risk has flipped from bleeding to clotting. Further products should now answer measured numbers.' },
          { text: 'Keep the protocol running overnight in case he starts to bleed again', feedback: 'That is how units are wasted and how an already prothrombotic patient gets more product. Switch to goal-directed replacement and keep the blood bank informed.' },
          { text: 'Give the remaining 4 units to normalise his haemoglobin to 12 g/dL', feedback: 'Nothing supports a haemoglobin of 12 g/dL here, and the four units are needed elsewhere in the hospital.' },
        ],
      },
    ],
    takeaway: 'CAT-positive at one hour, ratio from the first pack, tranexamic acid inside the window, then the three numbers everyone forgets: calcium, temperature, fibrinogen. Deactivate deliberately, and remember the clotting risk starts when the bleeding stops.',
    src: ['bl-cat', 'bl-abc', 'bl-proppr', 'bl-crash2t', 'bl-eutrauma', 'bl-cacl', 'bl-procoag'],
  },
  {
    id: 'case-mtp-2', topic: 'mtp', title: 'A 16 kg child, and the arithmetic nobody does',
    setting: 'A 4-year-old girl weighing 16 kg is hit by a car. On arrival: heart rate 165/min, systolic 72 mmHg, Glasgow Coma Scale 13, a distended abdomen and an obvious femoral deformity. She has had 20 mL/kg of red cells in the emergency department.',
    steps: [
      {
        prompt: 'What volume of product would make this a massive transfusion in her, and how much has she had?',
        data: [
          { label: 'Weight', value: '16 kg' },
          { label: 'Red cells given', value: '320 mL (20 mL/kg)' },
          { label: 'Heart rate', value: '165/min', flag: 'high' },
          { label: 'Systolic blood pressure', value: '72 mmHg', flag: 'low' },
        ],
        choices: [
          { text: '640 mL of all products; she has had half of that', correct: true, feedback: 'Right: 40 mL/kg x 16 kg = 640 mL, and 320 mL is exactly half. Two adult red cell units would take her past the threshold.' },
          { text: '10 units of red cells, as in adults', feedback: 'Ten adult units is roughly 3 litres, about three times her entire blood volume. The paediatric definition exists because the adult number is meaningless in a child.' },
          { text: '40 mL/kg of red cells alone, so 640 mL of red cells', feedback: 'The threshold counts all blood products in the first 24 hours, not red cells alone.' },
          { text: 'There is no paediatric definition, so use clinical judgement alone', feedback: 'There is one: 40 mL/kg, derived from 1113 transfused injured children, with a 24-hour death odds ratio of 2.50 above the line.' },
        ],
      },
      {
        prompt: 'She is 50 minutes from injury. What about tranexamic acid?',
        data: [{ label: 'Time since injury', value: '50 minutes' }, { label: 'Glasgow Coma Scale', value: '13' }],
        choices: [
          { text: '15 mg/kg = 240 mg over 20 minutes, then 2 mg/kg/h for 8 hours', correct: true, feedback: 'That is the TIC-TOC regimen, a weight-scaled copy of CRASH-2, with maxima of 1000 mg for each part. She is inside the 3-hour window, where the effect lives.' },
          { text: 'An adult 1 g bolus, since the dose is not weight-dependent', feedback: '1 g in a 16 kg child is more than four times the studied bolus. The paediatric regimen scales by weight to a 1000 mg cap.' },
          { text: 'Hold it: her Glasgow Coma Scale of 13 makes bleeding into the brain more likely', feedback: 'CRASH-3 found the benefit in mild to moderate head injury, with the sensitivity analysis giving RR 0.89 (0.80 to 1.00). A high coma score is not a reason to withhold it.' },
          { text: 'Wait for a viscoelastic trace showing lysis', feedback: 'Giving it should not wait for a viscoelastic result (Grade 1B), and the tests are insensitive to mild and moderate lysis.' },
        ],
      },
      {
        prompt: 'After 2 more red cell units and 1 plasma unit, she is cold.',
        data: [
          { label: 'Core temperature', value: '34.6 degrees C', flag: 'low' },
          { label: 'Volume of unwarmed product', value: 'about 850 mL' },
          { label: 'Ionised calcium', value: '0.95 mmol/L', flag: 'low' },
        ],
        choices: [
          { text: 'A fluid warmer for everything from now on, plus calcium', correct: true, feedback: 'Physics, not preference: warming 850 mL from 4 to 37 degrees takes about 117 kJ, and a 16 kg child has only about 56 kJ per degree to give, so cold product alone explains roughly 2 degrees. Her calcium is also below the 1.1 to 1.3 mmol/L target.' },
          { text: 'Warm blankets alone; the blood is only a small volume', feedback: 'For her size it is not small. Per kilogram she has received more than 50 mL/kg, and the temperature arithmetic above is the result.' },
          { text: 'Accept 34.6 degrees: mild hypothermia protects the injured brain', feedback: 'Not during active haemorrhage. Hypothermia is one corner of the lethal triad and the guideline asks for 36 to 37 degrees here.' },
        ],
      },
      {
        prompt: 'The surgeons control the splenic bleeding. Her fibrinogen comes back at 1.1 g/L.',
        data: [{ label: 'Fibrinogen', value: '1.1 g/L', flag: 'low' }, { label: 'Platelets', value: '110 x10^9/L' }, { label: 'Haemoglobin', value: '8.9 g/dL (89 g/L)' }],
        choices: [
          { text: 'Replace fibrinogen: it is below the 1.5 g/L trigger', correct: true, feedback: 'Correct. Fibrinogen falls first in dilutional coagulopathy. The platelet count is above 50 x10^9/L and the haemoglobin is inside the 70 to 90 g/L target, so neither needs product.' },
          { text: 'More red cells to bring the haemoglobin above 10 g/dL', feedback: 'The target while bleeding is 70 to 90 g/L. Transfusing to 10 g/dL adds citrate, potassium and cold without a reason.' },
          { text: 'Platelets, because the count has fallen from 280 to 110', feedback: 'A falling trend matters, but 110 x10^9/L is well above the 50 x10^9/L threshold, and the fibrinogen is the value below its trigger.' },
          { text: 'Prothrombin complex concentrate to cover everything at once', feedback: 'The guideline restricts PCC to a normal fibrinogen with viscoelastic evidence of delayed initiation, and here fibrinogen is 1.1 g/L.' },
        ],
      },
    ],
    takeaway: 'In a child every threshold is a weight calculation: 40 mL/kg of all products defines massive transfusion, 15 mg/kg caps at 1000 mg for tranexamic acid, and the same 500 mL of cold blood costs four times the core temperature it costs an adult.',
    src: ['bl-pedmt', 'bl-tictoc', 'bl-crash3', 'bl-eutrauma'],
  },
];

/* ─────────────────────────── topic 2: viscoelastic testing ─────────────────────────── */
const VISCO: Topic = {
  id: 'visco',
  name: 'Viscoelastic tests at the bedside',
  short: 'Visco tests',
  pillar: 'bleeding',
  hue: 340,
  icon: 'Waves',
  oneLiner: 'One curve, four questions: does it start, does it build, how strong, does it hold.',
  bigIdeas: [
    'The trace answers four questions in order: initiation, build rate, final strength, and whether the clot holds. Each question points at one product.',
    'TEG and ROTEM measure the same physics and report it with different names, different units and different reference ranges. The numbers do not convert.',
    'Maximum clot strength is about 80% platelets and 20% fibrin. The fibrinogen channel (functional fibrinogen or FIBTEM) is what separates a platelet problem from a fibrinogen problem.',
    'What the tests cannot see matters as much as what they show: antiplatelet drugs, von Willebrand factor, apixaban, and mild or moderate fibrinolysis.',
    'The evidence is real but thin: a 2026 Cochrane update of 35 trials found a possible mortality reduction with very low certainty, mostly in elective cardiac surgery, while in trauma ITACTIC found no difference.',
    'The trace is run at 37 degrees. A patient at 34 degrees has a worse coagulopathy than the trace shows.',
  ],
  tools: ['teg-generator', 'teg-rotem-map', 'visco-quiz'],
  facts: [
    {
      title: 'Terms: the devices and their channels',
      body: '- Thromboelastography (TEG): a cup rotates around a stationary pin; the clot couples them. Legacy device TEG 5000, cartridge device TEG 6s.\n- Rotational thromboelastometry (ROTEM): the pin rotates inside a stationary cup. Legacy device ROTEM delta, cartridge device ROTEM sigma.\n- ROTEM channels: EXTEM (tissue factor, the extrinsic route), INTEM (contact activation, the intrinsic route), FIBTEM (EXTEM plus cytochalasin D to block platelets, leaving fibrin alone), APTEM (EXTEM plus aprotinin, to expose fibrinolysis), HEPTEM (INTEM plus heparinase, to expose heparin).\n- TEG equivalents: kaolin cup, rapid TEG with tissue factor, functional fibrinogen channel, heparinase cup.\n- Sonorheometry devices such as the Quantra use ultrasound resonance rather than a rotating cup and report their own parameter names.',
      src: ['bl-visco'],
    },
    {
      title: 'Terms: what the trace itself is',
      body: 'The analyser plots clot amplitude against time, mirrored about the time axis, which is why the trace is shaped like a leaf. Amplitude is a measure of clot firmness in millimetres. The curve is read as four events: the flat line before any clot (initiation), the steep climb (build rate), the widest point (strength), and the narrowing tail (lysis). A5 and A10 are simply the amplitude at 5 and 10 minutes after clotting starts, used because waiting for the widest point takes 20 minutes or more that a bleeding patient does not have.',
      src: ['bl-visco', 'bl-bsh'],
    },
    {
      title: 'The parameters, side by side',
      body: '- Initiation: TEG R (min) = ROTEM CT (s). Thrombin generation.\n- Build rate: TEG K (min) = ROTEM CFT (s), the time from 2 mm to 20 mm; and the alpha angle in both, the tangent where amplitude passes 2 mm.\n- Strength: TEG MA (mm) = ROTEM MCF (mm).\n- Fibrin alone: TEG functional fibrinogen MA = ROTEM FIBTEM MCF.\n- Lysis: TEG LY30 (% fall in amplitude 30 min after the widest point) against ROTEM ML (% lysed) and CLI30 (% of MCF still there). These two count opposite things, so a LY30 of 6% and a CLI30 of 94% describe the same clot.\n- rapid-TEG ACT (s) = ROTEM EXTEM CT (s).',
      src: ['bl-visco'],
    },
    {
      title: 'Reference ranges, named with their device',
      body: '- TEG 5000, kaolin: R 4.6 to 9.1 min, K 0.8 to 2.1 min, angle 53 to 72 degrees, MA 50 to 70 mm, LY30 0 to 7.5%.\n- Rapid TEG: ACT 86 to 118 s, K 1 to 2 min, angle 64 to 80 degrees, MA 52 to 71 mm, functional fibrinogen MA 15 to 32 mm.\n- ROTEM delta: EXTEM CT 42 to 74 s, CFT 46 to 148 s, angle 63 to 81 degrees, MCF 49 to 71 mm; INTEM CT 137 to 246 s, CFT 40 to 100 s, angle 71 to 82 degrees, MCF 52 to 72 mm; FIBTEM MCF 9 to 25 mm; CLI30 94 to 100%; maximum lysis under 15%.\n- ROTEM sigma is comparable to delta, but TEG 6s and TEG 5000 values are not interchangeable in absolute terms, and every laboratory is expected to establish its own intervals.',
      src: ['bl-visco'],
      varies: true,
    },
    {
      title: 'Reading a trace in four steps',
      body: '1. Does it start? A long R or CT with a normal MA means thrombin generation is slow: plasma, or heparin if the heparinase channel corrects it.\n2. Does it build? A flat angle and a long K usually travel with a weak clot and point at fibrinogen.\n3. How strong? A low MA or MCF with a LOW fibrin channel is a fibrinogen problem; a low MA with a NORMAL fibrin channel is a platelet problem. This single comparison is the main reason to run the test.\n4. Does it hold? A narrowing tail is lysis. LY30 of 3% or more counts as clinically important.',
      src: ['bl-bsh', 'bl-visco'],
    },
    {
      title: 'Trauma thresholds',
      body: 'EXTEM A5 of 35 mm or less marks a high bleeding risk in trauma, the value the BSH guideline quotes from Davenport; one later study used 40 mm or less. TEG LY30 of 3% or more indicates clinically important lysis. For fibrinogen the guideline gives a rule rather than a cut-off: give cryoprecipitate or fibrinogen concentrate when the fibrin channel is at the lower end of, or below, its normal range; for plasma, when initiation is above the upper limit of normal. These are early-amplitude decisions precisely because the trace reaches its widest point too late to be useful.',
      src: ['bl-bsh'],
      varies: true,
    },
    {
      title: 'Thresholds in the other three settings',
      body: '- Obstetric haemorrhage: fibrinogen replacement if FIBTEM is under 7 mm, or under 12 mm in severe bleeding; above an A5 of 12 mm replacement is unlikely to help. Plasma if initiation is above the normal range; one observational study used EXTEM CT over 100 s.\n- Liver transplantation: FIBTEM under 7 mm for fibrinogen; a cohort used EXTEM CT of 80 s or more for prothrombin complex concentrate and INTEM CT of 240 s or more for plasma. Lysis at reperfusion (LY30 over 8%, LI30 over 15%) may correct on its own.\n- Cardiac surgery: plasma if results are more than 15% above the upper limit of normal; a change of more than 15% in any variable is what most often travels with increased bleeding.\n- The thresholds are not interchangeable between settings, and none of them is a licensed cut-off.',
      src: ['bl-bsh'],
      varies: true,
    },
    {
      title: 'What the tests cannot see',
      body: '- Antiplatelet drugs: viscoelastic tests are generally insensitive to them, with the exception of alphaIIbbeta3 blockers. A patient on ticagrelor can have a normal MA.\n- Direct oral anticoagulants: standard ROTEM CT detects dabigatran, edoxaban and rivaroxaban at therapeutic levels but appears insensitive to apixaban.\n- Von Willebrand disease: not detected.\n- Fibrinolysis: insensitive to mild and moderate lysis, which is why the guideline states that tranexamic acid should not be withheld on the strength of a TEG or ROTEM parameter.\n- Temperature: the sample is warmed to 37 degrees, so the trace of a patient at 34 degrees understates the coagulopathy at the bedside.\n- Precision is poor and there is no consensus normal range, so the same blood can give different numbers on two analysers.',
      src: ['bl-bsh'],
    },
    {
      title: 'The evidence for: Cochrane 2026',
      body: 'The Cochrane review was updated on 18 May 2026 with 35 randomised trials and 3096 participants, most of them elective cardiac surgery. Viscoelastic-guided algorithms may reduce mortality, risk ratio 0.76 (95% CI 0.63 to 0.92, 19 trials, 1865 participants, I2 0%), plasma use RR 0.52 (0.35 to 0.76), platelet use RR 0.69 (0.55 to 0.87) and surgical re-intervention RR 0.63 (0.45 to 0.88), with no effect on red cell use, RR 0.94 (0.87 to 1.01). The certainty of the evidence is very low for every one of those outcomes, and the trial sequential analysis had reached 64% of the required information size.',
      src: ['bl-cochrane'],
      updated: 'Updated 2026',
    },
    {
      title: 'The evidence against, and the one positive trauma trial',
      body: 'ITACTIC randomised 396 trauma patients to a viscoelastic-augmented or a conventional-test-augmented major haemorrhage protocol: alive and free of massive transfusion at 24 hours in 67% against 64%, odds ratio 1.15 (0.76 to 1.73), with no difference in 28-day death (25% against 28%). The prespecified 74-patient traumatic brain injury subgroup pointed the other way, 64% against 46%, odds ratio 2.12 (0.84 to 5.34), which is hypothesis-generating and nothing more. The single-centre trial by Gonzalez and colleagues randomised 111 patients on a massive transfusion protocol and found deaths of 19.6% with thromboelastography against 36.4% with conventional assays (P=0.049), using less plasma and fewer platelets in the first 2 hours. One small positive single-centre trial and one neutral multicentre trial is the honest summary in trauma.',
      src: ['bl-itactic', 'bl-teg2016'],
    },
    {
      title: 'Why it is still worth running',
      body: 'Not because it predicts death, but because it answers a question no conventional panel answers quickly: is this clot weak because of platelets or because of fibrinogen. A prothrombin time and a platelet count cannot separate those, a Clauss fibrinogen takes too long in a bleeding theatre, and the answer changes the product. The consistent finding across the Cochrane review is less plasma and fewer platelets given, which is a patient blood management result even where mortality is uncertain.',
      src: ['bl-cochrane', 'bl-bsh'],
    },
    {
      title: 'Children, and where the full laboratory lives',
      body: 'The Cochrane update states plainly that its results come mainly from adults having elective cardiac surgery, and lists paediatric and neonatal populations among those still needing adequately powered trials. There are no consensus paediatric reference intervals: neonatal traces differ from adult traces because neonatal haemostasis itself differs, and the laboratory is expected to set its own intervals for the ages it serves, which is why a paediatric value should never be read against an adult range printed on a cartridge insert. The prothrombin time, activated partial thromboplastin time, mixing studies, factor assays and platelet function testing are taught in full on the coagulation site; here the trace is the subject.',
      src: ['bl-cochrane', 'bl-visco'],
      varies: true,
    },
    {
      title: 'Practical traps at the analyser',
      body: 'Blood for a citrated cartridge must fill the tube, because an underfilled citrate tube over-anticoagulates the sample and prolongs initiation. A sample taken from a line flushed with heparin produces a heparin trace; the heparinase channel tells you which it was. Running the test but not acting on it inside the window it was ordered for turns a point-of-care test into a retrospective one. And the result belongs to the patient of five minutes ago: in active bleeding, repeat it.',
      src: ['bl-bsh', 'bl-visco'],
    },
  ],
  traps: [
    'Converting a TEG number into a ROTEM number. They measure the same physics with different activators, units and ranges; the primer says explicitly that they are not interchangeable.',
    'Treating a low maximum amplitude with platelets without looking at the fibrin channel. If the fibrin channel is low, platelets will not fix it.',
    'Reading LY30 and CLI30 as the same scale. LY30 6% and CLI30 94% describe the same clot.',
    'Withholding tranexamic acid because the trace shows no lysis. The tests are insensitive to mild and moderate lysis and the guideline says so.',
    'Trusting a normal maximum amplitude in a patient on ticagrelor or with von Willebrand disease. Neither shows up.',
    'Quoting the Cochrane mortality figure without its certainty. Risk ratio 0.76 at very low certainty, mostly from elective cardiac surgery.',
  ],
};

const Q_VISCO: Question[] = [
  {
    id: 'visco-1', topic: 'visco',
    stem: 'A bleeding patient in theatre has a TEG with R 6.2 min, angle 58 degrees, MA 41 mm and functional fibrinogen MA 24 mm. Which product does this pattern point to?',
    choices: [
      'Plasma, because initiation is slow',
      'One apheresis platelet dose',
      'Fibrinogen concentrate 3 to 4 g',
      'Tranexamic acid 1 g',
      'No product: all values are within range',
    ],
    answer: 1,
    why: 'Maximum amplitude of 41 mm is below the 50 to 70 mm range while the functional fibrinogen MA of 24 mm sits inside its 15 to 32 mm range, so the fibrin mesh is intact and the missing contribution is platelet. R at 6.2 min is normal, which excludes plasma, and nothing here shows lysis. Comparing total strength with the fibrin channel is the single most useful move on the trace.',
    src: ['bl-visco', 'bl-bsh'],
  },
  {
    id: 'visco-2', topic: 'visco',
    stem: 'A ROTEM report shows EXTEM CT 68 s, EXTEM MCF 44 mm, FIBTEM MCF 4 mm in a woman bleeding after a vaginal birth. What should be given?',
    choices: [
      'Cryoprecipitate or fibrinogen concentrate',
      'Plasma, guided by the EXTEM CT',
      'Platelets, since EXTEM MCF is low',
      'Nothing: FIBTEM is not interpretable in pregnancy',
    ],
    answer: 0,
    why: 'FIBTEM MCF of 4 mm is far below the 9 to 25 mm range and below the obstetric trigger of 7 mm, so fibrinogen is the deficit. EXTEM CT of 68 s is within 42 to 74 s, so initiation is normal and plasma is not indicated. The low EXTEM MCF is explained by the fibrin deficit rather than by platelets, and FIBTEM is in fact the channel the obstetric algorithms are built around.',
    src: ['bl-bsh', 'bl-visco'],
  },
  {
    id: 'visco-3', topic: 'visco',
    stem: 'Which statement about TEG LY30 and ROTEM CLI30 is correct?',
    choices: [
      'They are the same measurement, reported in different units',
      'A CLI30 above 100% is the signal of hyperfibrinolysis on ROTEM',
      'LY30 is measured 30 minutes after the sample is loaded into the cup',
      'LY30 of 6% and CLI30 of 94% describe the same clot',
      'Both are reported in millimetres of amplitude at 30 minutes',
    ],
    answer: 3,
    why: 'LY30 is the percentage fall in amplitude 30 minutes after maximum amplitude, and CLI30 is the percentage of maximum clot firmness still present, so they count opposite things and 6% lysed is 94% remaining. The clock starts at maximum amplitude, not at loading, and both are percentages rather than millimetres. A normal CLI30 is 94 to 100%, so a value above 100% is not a lysis signal.',
    src: ['bl-visco'],
  },
  {
    id: 'visco-4', topic: 'visco',
    stem: 'A patient on apixaban for atrial fibrillation is bleeding after a fall. The ROTEM EXTEM CT is 58 s. What does that tell you?',
    choices: [
      'The measured apixaban level must be subtherapeutic',
      'Apixaban has already been reversed by the plasma that was given',
      'Very little: standard ROTEM CT is insensitive to apixaban',
      'The sample was taken from a heparinised arterial line',
    ],
    answer: 2,
    why: 'The BSH guideline states that standard ROTEM CT detects dabigatran, edoxaban and rivaroxaban at therapeutic levels but appears insensitive to apixaban, so a normal CT says nothing about the drug level. A normal trace cannot be used as evidence of reversal, and a heparinised sample would prolong initiation, not normalise it; that possibility is tested with the heparinase channel.',
    src: ['bl-bsh'],
  },
  {
    id: 'visco-5', topic: 'visco',
    stem: 'What did the 2026 Cochrane update of 35 randomised trials conclude about viscoelastic-guided transfusion?',
    choices: [
      'A possible mortality reduction, risk ratio 0.76, at very low certainty',
      'High-certainty evidence of reduced mortality across all bleeding patients',
      'No effect on any outcome in the pooled analysis of 35 trials',
      'Reduced red cell use but no change in plasma or platelet use',
      'Benefit confined to trauma patients, with none in cardiac surgery',
    ],
    answer: 0,
    why: 'The review found a risk ratio for mortality of 0.76 (0.63 to 0.92) across 19 trials, with plasma use RR 0.52 and platelet use RR 0.69, but graded the certainty very low for every outcome and noted that the trials were mainly elective cardiac surgery. Red cell use was the one product that did not fall, RR 0.94 (0.87 to 1.01), which is the reverse of the fourth option, and trauma is where the multicentre evidence is weakest.',
    src: ['bl-cochrane'],
  },
  {
    id: 'visco-6', topic: 'visco',
    stem: 'A trauma patient has a TEG R of 19 min with an MA of 62 mm. The heparinase cup gives an R of 6 min. What is the diagnosis and the treatment?',
    choices: [
      'Heparin effect; consider protamine',
      'Factor deficiency; give plasma',
      'Fibrinogen deficit; give cryoprecipitate',
      'Hyperfibrinolysis; give tranexamic acid',
    ],
    answer: 0,
    why: 'Initiation is prolonged in the standard cup but normal when heparinase is present, which localises the problem to heparin rather than to clotting factors; a true factor deficiency would be prolonged in both. The maximum amplitude of 62 mm is normal, so neither fibrinogen nor platelets are short, and nothing in the trace suggests lysis.',
    src: ['bl-visco', 'bl-bsh'],
  },
  {
    id: 'visco-7', topic: 'visco',
    stem: 'Why do trauma and obstetric algorithms act on A5 rather than on maximum clot firmness?',
    choices: [
      'A5 is more reproducible between analysers than the widest point',
      'A5 is available in minutes; the widest point takes 20 or more',
      'Maximum clot firmness is not reported by the cartridge devices',
      'A5 reflects platelet function while maximum firmness reflects fibrinogen',
    ],
    answer: 1,
    why: 'A5 is simply the amplitude 5 minutes after clotting starts, and it predicts the eventual strength well enough to act on while the trace is still running; waiting for the widest point costs 20 minutes or more in a patient bleeding now. Cartridge devices do report maximum clot firmness, and both A5 and maximum firmness reflect the same mixture of platelets and fibrin, which is why the fibrin channel is still needed to separate them.',
    src: ['bl-bsh', 'bl-visco'],
  },
  {
    id: 'visco-8', topic: 'visco',
    stem: 'A 2-month-old infant has a ROTEM run on a cartridge whose insert prints adult reference intervals. How should the result be interpreted?',
    choices: [
      'Against the adult intervals, which apply from 1 month of age',
      'Only the lysis parameters can be interpreted in infants',
      'Against the laboratory\u2019s own age-appropriate intervals',
      'It cannot be interpreted at all below 1 year of age',
    ],
    answer: 2,
    why: 'There are no consensus paediatric reference intervals, neonatal and infant haemostasis differs from adult haemostasis, and each laboratory is expected to establish intervals for the population it serves, so the adult numbers on an insert are the wrong comparator. The test still works in children; the Cochrane update lists paediatric and neonatal populations among those needing adequately powered trials, which is a statement about the evidence for acting on it, not about whether a trace can be read.',
    src: ['bl-cochrane', 'bl-visco'],
  },
];

const FC_VISCO: Flashcard[] = [
  { id: 'fc-visco-1', topic: 'visco', front: 'TEG R, and its ROTEM partner', back: 'R is the reaction time to the first measurable clot, 4.6 to 9.1 min on TEG 5000 kaolin. Its partner is ROTEM CT: EXTEM 42 to 74 s, INTEM 137 to 246 s.' },
  { id: 'fc-visco-2', topic: 'visco', front: 'TEG MA, and its ROTEM partner', back: 'Maximum amplitude, 50 to 70 mm, is final clot strength: about 80% platelets, 20% fibrin. The partner is ROTEM MCF, EXTEM 49 to 71 mm.' },
  { id: 'fc-visco-3', topic: 'visco', front: 'Which channel isolates fibrin?', back: 'ROTEM FIBTEM, which is EXTEM plus cytochalasin D to block platelets (MCF 9 to 25 mm), and the TEG functional fibrinogen channel (MA 15 to 32 mm).' },
  { id: 'fc-visco-4', topic: 'visco', front: 'Low MA with a normal fibrin channel means what?', back: 'A platelet problem. Give platelets. Low MA with a LOW fibrin channel means fibrinogen: give cryoprecipitate or fibrinogen concentrate.' },
  { id: 'fc-visco-5', topic: 'visco', front: 'The lysis threshold that counts', back: 'TEG LY30 of 3% or more indicates clinically important lysis. ROTEM reports maximum lysis (normal under 15%) and CLI30 (normal 94 to 100%), which counts what is left rather than what is lost.' },
  { id: 'fc-visco-6', topic: 'visco', front: 'The obstetric FIBTEM triggers', back: 'Fibrinogen replacement if FIBTEM is under 7 mm, or under 12 mm in severe bleeding; above an A5 of 12 mm replacement is unlikely to help.' },
  { id: 'fc-visco-7', topic: 'visco', front: 'Four things a viscoelastic test misses', back: 'Antiplatelet drugs (except alphaIIbbeta3 blockers), apixaban, von Willebrand factor, and mild to moderate fibrinolysis. It also runs at 37 degrees, so it understates a cold patient.' },
  { id: 'fc-visco-8', topic: 'visco', front: 'Cochrane 2026 headline', back: '35 trials, 3096 participants, mostly elective cardiac surgery: mortality RR 0.76 (0.63 to 0.92), plasma RR 0.52, platelets RR 0.69, re-intervention RR 0.63, red cells unchanged. Certainty very low throughout.' },
  { id: 'fc-visco-9', topic: 'visco', front: 'ITACTIC result', back: '396 trauma patients: alive and free of massive transfusion at 24 h, 67% with viscoelastic guidance against 64% with conventional tests, odds ratio 1.15 (0.76 to 1.73). No difference.' },
  { id: 'fc-visco-10', topic: 'visco', front: 'Heparinase cup or HEPTEM: what does it answer?', back: 'Whether a prolonged initiation is heparin or factor deficiency. Correction with heparinase means heparin; no correction means factors.' },
  { id: 'fc-visco-11', topic: 'visco', front: 'Can a normal trace justify withholding tranexamic acid?', back: 'No. The BSH guideline states that tranexamic acid should not be withheld on the basis of TEG or ROTEM parameters, because the tests are insensitive to mild and moderate lysis.' },
];

const CASES_VISCO: CaseFile[] = [
  {
    id: 'case-visco-1', topic: 'visco', title: 'A soft uterus and a FIBTEM of 5 mm',
    setting: 'A 31-year-old woman, 78 kg, is bleeding 40 minutes after a vaginal birth. The drape reads 1300 mL, the uterus is atonic, and she has had oxytocin, misoprostol, uterine massage and 1 g of tranexamic acid. A ROTEM sigma is running.',
    steps: [
      {
        prompt: 'The first results appear. What do they say?',
        data: [
          { label: 'EXTEM CT', value: '61 s' },
          { label: 'EXTEM A5', value: '28 mm', flag: 'low' },
          { label: 'FIBTEM A5', value: '5 mm', flag: 'low' },
          { label: 'Platelets (laboratory)', value: '184 x10^9/L' },
          { label: 'Measured blood loss', value: '1300 mL', flag: 'high' },
        ],
        choices: [
          { text: 'Fibrinogen deficit: give cryoprecipitate', correct: true, feedback: 'FIBTEM A5 of 5 mm is below the obstetric trigger of 7 mm, and the platelet count is normal, so the weak clot is fibrin. Pregnancy raises fibrinogen, so a low FIBTEM in a bleeding mother is a late and serious finding.' },
          { text: 'Platelets, because EXTEM A5 is low', feedback: 'EXTEM A5 is low because the fibrin contribution has collapsed. With a platelet count of 184 x10^9/L, platelets would add volume and citrate without correcting the clot.' },
          { text: 'Plasma, guided by the EXTEM CT', feedback: 'EXTEM CT of 61 s is within the 42 to 74 s range, so initiation is normal. Plasma is indicated when initiation is above the normal range.' },
          { text: 'Repeat the test, since FIBTEM is unreliable in pregnancy', feedback: 'FIBTEM is the channel the obstetric algorithms are built on. Repeating it costs minutes she does not have.' },
        ],
      },
      {
        prompt: 'How much fibrinogen, and what should the FIBTEM be afterwards?',
        data: [{ label: 'FIBTEM A5', value: '5 mm', flag: 'low' }, { label: 'Laboratory fibrinogen', value: '1.4 g/L', flag: 'low' }],
        choices: [
          { text: 'Enough to take the fibrinogen above 2 g/L, then recheck', correct: true, feedback: 'The obstetric trigger for urgent replacement is a fibrinogen under 200 mg/dL (2 g/L), and the guideline notes that above a FIBTEM A5 of 12 mm replacement is unlikely to add anything. Measure again rather than giving a second empirical dose.' },
          { text: 'Give 6 g empirically to every mother on the protocol', feedback: 'CRYOSTAT-2 tested empirical 6 g in trauma and found no mortality benefit. Replace what is measured low.' },
          { text: 'No replacement needed: 1.4 g/L is normal outside pregnancy', feedback: 'It is below the trauma trigger of 1.5 g/L and well below the obstetric trigger of 2 g/L. Pregnancy raises fibrinogen, so her baseline was higher.' },
        ],
      },
      {
        prompt: 'Bleeding continues. A junior asks whether the normal maximum lysis means the tranexamic acid was unnecessary.',
        data: [{ label: 'Maximum lysis', value: '4%' }, { label: 'Time since birth', value: '55 minutes' }],
        choices: [
          { text: 'No: the tests are insensitive to mild and moderate lysis', correct: true, feedback: 'Correct. WOMAN showed a reduction in death from bleeding when it was given within 3 hours of birth, risk ratio 0.69, and that decision is made clinically, not from a trace.' },
          { text: 'Yes: a normal maximum lysis rules out hyperfibrinolysis', feedback: 'It rules out severe lysis only. The guideline states explicitly that tranexamic acid should not be withheld on the strength of these parameters.' },
          { text: 'Yes, and a second dose should be cancelled for that reason', feedback: 'A second 1 g dose in postpartum haemorrhage is given when bleeding continues after 30 minutes or restarts within 24 hours, by the clinical course rather than the trace.' },
        ],
      },
      {
        prompt: 'She stabilises after 3 units of red cells, 2 pools of cryoprecipitate and no plasma. The consultant asks what this case shows about viscoelastic testing.',
        data: [{ label: 'FIBTEM A5 after replacement', value: '14 mm' }, { label: 'EXTEM A5 after replacement', value: '42 mm' }, { label: 'Plasma transfused', value: '0 units' }],
        choices: [
          { text: 'It separated platelets from fibrinogen, and saved her the plasma', correct: true, feedback: 'That is the consistent finding of the Cochrane review: less plasma (RR 0.52) and fewer platelets (RR 0.69) given, even though the certainty for mortality is very low. The clinical value was product selection, not prognosis.' },
          { text: 'It proved that viscoelastic guidance reduces mortality in obstetric haemorrhage', feedback: 'The Cochrane evidence is very low certainty and comes mainly from elective cardiac surgery. One good outcome proves nothing about mortality.' },
          { text: 'It showed the laboratory tests were unnecessary', feedback: 'The laboratory fibrinogen and platelet count were what confirmed the interpretation. The two sets of tests answer different questions at different speeds.' },
        ],
      },
    ],
    takeaway: 'In obstetric bleeding the fibrin channel is the decision. FIBTEM under 7 mm means fibrinogen, a normal platelet count means platelets will not help, and a normal lysis parameter never cancels tranexamic acid.',
    src: ['bl-bsh', 'bl-visco', 'bl-woman', 'bl-cryostat2', 'bl-cochrane', 'bl-acogpph'],
  },
  {
    id: 'case-visco-2', topic: 'visco', title: 'Oozing after bypass',
    setting: 'A 68-year-old man is bleeding diffusely from the surgical field 20 minutes after coming off cardiopulmonary bypass. Protamine has been given. He took ticagrelor until 2 days before surgery. A TEG 5000 with a heparinase cup is running.',
    steps: [
      {
        prompt: 'The kaolin cup shows R 21 min; the heparinase cup shows R 7 min. MA is 59 mm in both.',
        data: [
          { label: 'Kaolin R', value: '21 min', flag: 'high' },
          { label: 'Heparinase R', value: '7 min' },
          { label: 'MA', value: '59 mm' },
          { label: 'Functional fibrinogen MA', value: '19 mm' },
        ],
        choices: [
          { text: 'Residual heparin: give more protamine', correct: true, feedback: 'Initiation is prolonged in the kaolin cup and normal with heparinase, which localises it to heparin. Clot strength is normal in both, so no component is missing.' },
          { text: 'Factor deficiency: give plasma', feedback: 'A factor deficiency would prolong R in both cups. Correction by heparinase is the point of running the second channel.' },
          { text: 'Fibrinogen deficit: give cryoprecipitate', feedback: 'MA of 59 mm and functional fibrinogen MA of 19 mm are both within range.' },
          { text: 'Platelet deficit from ticagrelor: give platelets', feedback: 'Antiplatelet drugs are largely invisible to these tests, so a normal MA does not exclude ticagrelor effect; but the abnormality in front of you is initiation, and it corrects with heparinase.' },
        ],
      },
      {
        prompt: 'More protamine is given. Bleeding continues from the field with a normal repeat trace.',
        data: [{ label: 'Kaolin R', value: '7.5 min' }, { label: 'MA', value: '58 mm' }, { label: 'LY30', value: '1%' }, { label: 'Chest drain', value: '280 mL in 30 minutes', flag: 'high' }],
        choices: [
          { text: 'Ticagrelor, or a surgical bleeder: the trace misses both', correct: true, feedback: 'Right. Viscoelastic tests are generally insensitive to antiplatelet drugs other than alphaIIbbeta3 blockers, and a normal trace never excludes a bleeding vessel. Platelet transfusion for a drug effect, and re-exploration, are both clinical decisions here.' },
          { text: 'Give plasma, since something in the cascade must be missing', feedback: 'The trace says nothing is missing, and the Cochrane finding is that viscoelastic guidance reduces plasma use by about half. Giving plasma against the trace is the habit the test is meant to break.' },
          { text: 'Give fibrinogen concentrate empirically', feedback: 'The fibrin channel is normal. Empirical fibrinogen was tested in CRYOSTAT-2 and did not improve survival.' },
          { text: 'Repeat the trace in an hour before acting', feedback: 'He is losing 280 mL in 30 minutes. The trace has already answered its question, and the next decision is surgical.' },
        ],
      },
      {
        prompt: 'A trainee asks why cardiac surgery acts on a 15% change rather than on a cut-off.',
        data: [{ label: 'Preoperative MA', value: '68 mm' }, { label: 'Current MA', value: '58 mm' }],
        choices: [
          { text: 'Because a fall of more than 15% from his own baseline is the signal', correct: true, feedback: 'His MA has fallen 15% from his own preoperative value while staying inside the published range, which is exactly why the cardiac algorithms use change rather than an absolute cut-off, and why plasma there is triggered at more than 15% above the upper limit of normal.' },
          { text: 'Because the reference ranges were derived in trauma patients', feedback: 'The ranges come from healthy reference populations, not from trauma cohorts.' },
          { text: 'Because cardiac surgery patients are always outside the reference range', feedback: 'Many are inside it, which is the problem: an absolute cut-off misses a meaningful fall from a high baseline.' },
        ],
      },
      {
        prompt: 'He goes back to theatre and an internal mammary artery branch is found and tied. Bleeding stops. What is the lesson for the unit audit?',
        data: [{ label: 'Total products', value: '3 red cells, 0 plasma, 1 platelet dose' }, { label: 'Re-exploration', value: 'Yes, bleeding point found' }],
        choices: [
          { text: 'A normal trace in a bleeding patient points at the surgeon', correct: true, feedback: 'Correct. In the Cochrane review viscoelastic algorithms reduced surgical re-intervention overall, risk ratio 0.63, but that is an average: for this patient the trace said correctly that no product would stop the bleeding.' },
          { text: 'Viscoelastic testing failed and should be removed from the pathway', feedback: 'It gave two correct answers: residual heparin, then no missing component. That is the test working.' },
          { text: 'Empirical plasma should be added to the protocol to avoid re-exploration', feedback: 'The opposite of what the evidence supports: plasma use fell by about half under viscoelastic guidance, with no signal of harm.' },
        ],
      },
    ],
    takeaway: 'Run the heparinase channel before you call a long initiation a factor deficiency. And when the trace is normal in a patient who is still bleeding, the next step is the surgeon or an antiplatelet drug the test cannot see.',
    src: ['bl-visco', 'bl-bsh', 'bl-cochrane', 'bl-cryostat2'],
  },
];

/* ─────────────────────────── topic 3: patient blood management ─────────────────────────── */
const PBM: Topic = {
  id: 'pbm',
  name: 'Patient blood management',
  short: 'PBM',
  pillar: 'bleeding',
  hue: 5,
  icon: 'Shield',
  oneLiner: 'Treat the anaemia, keep the blood in the patient, and order only what will be used.',
  bigIdeas: [
    'Patient blood management is about managing the patient\u2019s own blood, not about refusing transfusion. Fewer units is the consequence, not the aim.',
    'An anaemic patient booked for major surgery has a diagnosis to make, not a transfusion to plan. Ferritin, transferrin saturation and C-reactive protein answer it in one blood draw.',
    'Iron works when it is given to the right patient with enough time. PREVENTT gave 1000 mg to unselected anaemic patients 10 to 42 days before abdominal surgery and changed nothing.',
    'Oral iron given daily raises hepcidin and blocks the next dose. Alternate-day single doses absorb more in total: 175 mg against 131 mg over the same course.',
    'The intensive care unit takes blood out faster than most patients make it: 10 to 377 mL a day, of which only about a tenth is actually analysed.',
    'Ordering is a patient blood management intervention. A crossmatch-to-transfusion ratio above 2 means units sat in a cooler instead of being available to someone else.',
  ],
  tools: ['anemia-clinic', 'blood-budget', 'phleb-loss', 'msbos-ct'],
  facts: [
    {
      title: 'Terms: what patient blood management is',
      body: 'The definition agreed by the international societies: "a patient-centered, systematic, evidence-based approach to improve patient outcomes by managing and preserving a patient\u2019s own blood, while promoting patient safety and empowerment". Its three aims, usually taught as the three pillars, are to screen for, diagnose and treat anaemia; to minimise surgical, procedural and iatrogenic blood loss and manage coagulopathic bleeding; and to support the patient while that treatment takes effect. WHO called it a patient-centred approach to iron deficiency, anaemia, coagulopathy and blood loss in its 2021 policy brief and published implementation guidance on 23 April 2025 aimed at postpartum haemorrhage, traumatic haemorrhage and anaemia in resource-limited settings.',
      src: ['bl-pbmdef', 'bl-who2021', 'bl-who2025pbm'],
      updated: 'Updated 2025',
    },
    {
      title: 'Terms: the vocabulary of the pathway',
      body: '- Absolute iron deficiency: the store is empty. Ferritin under 30 ug/L, or under 100 ug/L when C-reactive protein is above 5 mg/L or transferrin saturation is under 20%.\n- Functional iron deficiency: ferritin 100 to 500 ug/L with transferrin saturation under 20%. There is iron, but it cannot reach the marrow.\n- Cell salvage: shed blood is aspirated, anticoagulated, washed and returned as the patient\u2019s own red cells.\n- Acute normovolaemic haemodilution: whole blood is taken off at the start of surgery and replaced with fluid, so the blood lost during surgery is dilute, and the patient\u2019s own units go back at the end.\n- Maximum surgical blood order schedule: an agreed list of how many units to crossmatch for each operation.\n- Crossmatch-to-transfusion ratio: units crossmatched divided by units transfused; 2.0 or less is the accepted mark.\n- Single-unit policy: transfuse one unit, then reassess, outside active bleeding.\n- Iatrogenic or diagnostic anaemia: the anaemia caused by taking blood for tests.',
      src: ['bl-nata', 'bl-ct', 'bl-msbos', 'bl-phleb'],
    },
    {
      title: 'Diagnosing the anaemia before surgery',
      body: 'Anaemia is a haemoglobin under 130 g/L (13 g/dL) in men and under 120 g/L (12 g/dL) in non-pregnant women by the WHO definition; the perioperative consensus statement adds that the female threshold "may not be reliable" before an operation with moderate to high blood loss, since a woman at 120 g/L starts with less reserve than a man at 130 g/L for the same operation. Ferritin under 30 ug/L is 92% sensitive and 98% specific for an empty store. Because ferritin is an acute phase protein, with inflammation the cut-off moves to 100 ug/L. One draw settles it: full blood count, ferritin, transferrin saturation, C-reactive protein, creatinine, B12 and folate.',
      src: ['bl-nata'],
      varies: true,
    },
    {
      title: 'Oral or intravenous, and how many weeks',
      body: 'Assessment and treatment should begin as soon as the decision to operate is made. Oral iron is for patients whose surgery is at least 6 to 8 weeks away: 40 to 60 mg of elemental iron daily, or 80 to 100 mg on alternate days, with haemoglobin rechecked at least 4 weeks before surgery. Intravenous iron is first-line when surgery is inside 6 weeks, or when oral iron has failed or is not tolerated; the response is 50% at 5 days, 75% at 10 to 14 days and maximal at 3 weeks. For benign major surgery the consensus suggests postponing about 4 weeks to treat the anaemia, which is a conversation with a surgeon, not a cancellation.',
      src: ['bl-nata'],
    },
    {
      title: 'Why alternate-day oral iron absorbs more',
      body: 'A dose of oral iron raises serum hepcidin for about 24 hours, and hepcidin blocks the next dose. In 40 iron-depleted women, cumulative fractional absorption was 21.8% on alternate days against 16.3% on consecutive days (p=0.0013), and total absorbed 175.3 mg against 131.0 mg (p=0.0010). Splitting a daily dose into two made it worse: hepcidin rose further and absorption did not improve. In 19 women with iron-deficiency anaemia the same pattern held, with fractional absorption 40 to 50% higher on the alternate day. Fewer tablets, more iron, and fewer gastrointestinal complaints to stop treatment.',
      src: ['bl-iron', 'bl-iron2'],
    },
    {
      title: 'How much intravenous iron, which one, and the 2026 warning',
      body: 'Total iron deficit by the published formula = (target haemoglobin minus actual haemoglobin, in g/L) x 0.24 x body weight in kg, plus 500 mg for stores; simplified, 200 mg for each 10 g/L of deficit plus 500 mg.\n- Ferric carboxymaltose: 750 mg twice at least 7 days apart (1500 mg per course), or 15 mg/kg up to 1000 mg as a single dose, and 15 mg/kg twice under 50 kg, licensed from 1 year of age. Its US label was revised in August 2026 and now carries a BOXED WARNING: it "can cause severe, prolonged hypophosphatemia", and in most cases the phosphate recovered within three months.\n- Ferric derisomaltose: 1000 mg over at least 20 minutes as a single dose, or 20 mg/kg under 50 kg. Its October 2026 label carries no boxed warning and reports hypophosphataemia (phosphate under 2.0 mg/dL) in 3.5% of treated patients in the two registration trials.\n- That asymmetry is the practical reason to prefer derisomaltose for repeated courses, for osteomalacia or fracture risk, or after symptomatic hypophosphataemia. Check phosphate in anyone who stays tired or develops bone pain after ferric carboxymaltose.',
      src: ['bl-nata', 'bl-fcm', 'bl-fdi'],
      updated: 'Updated 2026',
    },
    {
      title: 'PREVENTT: iron to the wrong patient, too late',
      body: '487 anaemic patients received a single 1000 mg dose of ferric carboxymaltose or placebo 10 to 42 days before major open abdominal surgery. Death or transfusion by 30 days: 29% against 28%, risk ratio 1.03 (0.78 to 1.37, p=0.84). Transfusions: 105 against 111, rate ratio 0.98 (0.68 to 1.43). The trial recruited anaemia of any cause, gave one dose, and gave it as little as 10 days before surgery. It is not evidence that iron does not work; it is evidence that a single untargeted dose given late does not, which is why the pathway starts with ferritin and transferrin saturation and with weeks on the calendar.',
      src: ['bl-preventt', 'bl-nata'],
    },
    {
      title: 'Erythropoiesis-stimulating agents: a narrow and warned indication',
      body: 'The epoetin alfa label carries a boxed warning for death, myocardial infarction, stroke, venous thromboembolism, thrombosis of vascular access and tumour progression or recurrence. For surgery it states: "Due to increased risk of Deep Venous Thrombosis (DVT), DVT prophylaxis is recommended". The licensed perisurgical indication is narrow: a perioperative haemoglobin above 10 and up to 13 g/dL (100 to 130 g/L) with high risk of blood loss, dosed 300 units/kg daily for 15 days, or 600 units/kg weekly on days 21, 14 and 7 before surgery plus the day of surgery. It is a last resort after iron, not a substitute for diagnosing the anaemia.',
      src: ['bl-esa'],
    },
    {
      title: 'Tranexamic acid in elective surgery',
      body: 'POISE-3 gave 1 g at the start and 1 g at the end of noncardiac surgery to 9535 patients. The composite bleeding outcome fell from 11.7% to 9.1%, hazard ratio 0.76 (0.67 to 0.87), an absolute difference of 2.6 percentage points. The safety composite of myocardial injury, nonhaemorrhagic stroke, peripheral arterial thrombosis or proximal venous thromboembolism was 14.2% against 13.9%, hazard ratio 1.02 (0.92 to 1.14) - but the upper confidence bound of 1.14 crossed the prespecified noninferiority margin of 1.125, so noninferiority was not established. The honest summary is a clear bleeding benefit with a cardiovascular signal that could not be excluded.',
      src: ['bl-poise3'],
    },
    {
      title: 'Cell salvage: where it works and where it does not',
      body: 'Salvage suits operations with predictable large loss and a clean field: cardiac, major vascular, complex spinal, hepatic and some orthopaedic surgery, and it is the one red cell source acceptable to many patients who decline donor blood if the circuit stays continuous with them. It is avoided, or used with a leucodepletion filter and caution, where the field is infected or contains malignant cells, and it returns red cells only, so a patient given several salvaged litres still needs plasma, platelets and fibrinogen. In obstetrics SALVO randomised 3028 women at caesarean section: salvaged blood was returned in 50.8% (mean 259.9 mL), donor transfusion was 2.5% against 3.5% (adjusted odds ratio 0.65, 0.42 to 1.01, p=0.056), with no amniotic fluid embolism - but fetomaternal haemorrhage of 2 mL or more in RhD-negative women with RhD-positive babies rose from 10.5% to 25.6% (adjusted odds ratio 5.63, 1.43 to 22.14). The practical consequence is a Kleihauer or flow cytometry test and anti-D dosing after obstetric salvage.',
      src: ['bl-salvo'],
      varies: true,
    },
    {
      title: 'The blood budget: allowable loss and haemodilution',
      body: 'Maximum allowable blood loss = estimated blood volume x (starting haematocrit minus the lowest acceptable haematocrit) / starting haematocrit. Estimated blood volume: preterm neonate 90 to 100 mL/kg, term neonate 80 to 90, infant 70 to 80, child 70 to 75, adult 65 to 70. A 5 kg infant with a starting haematocrit of 36% and a floor of 25% has 400 mL of blood and 122 mL of allowable loss - less than the volume in a single adult syringe of salvage. Acute normovolaemic haemodilution takes off blood volume x (starting minus target haematocrit) / the mean of the two, keeps it at the patient\u2019s side, and returns it at the end; the blood lost in between is dilute, so fewer red cells leave the body per millilitre spilled.',
      src: ['bl-mabl'],
    },
    {
      title: 'Iatrogenic anaemia, and what small tubes changed',
      body: 'Daily phlebotomy in adult intensive care runs from a mean of 9.8 mL to 377 mL per patient per day, and only about 10% of what is drawn is used for the test. Fill volumes, standard against reduced: serum chemistry 7.5 against 4.7 mL, citrate 4.3 against 1.8 mL, EDTA 2.7 against 1.6 mL; a blood gas takes about 2 mL. The discard taken before each sample is 3.9 mL from an arterial line, 5.5 mL from a central line and 6.3 mL from a peripheral cannula. Paediatric-size tubes cut the volume by up to half. STRATUS switched 25 Canadian ICUs to small-volume tubes: the primary outcome, red cell units per patient per ICU stay, gave a risk ratio of 0.91 (0.79 to 1.05, P=0.19), while the prespecified secondary analysis of 27,411 patients reached 0.88 (0.77 to 1.00, P=0.04), about 10 fewer units per 100 patients. Specimens with insufficient volume stayed at or under 0.03%.',
      src: ['bl-phleb', 'bl-stratus'],
      updated: 'Updated 2025',
    },
    {
      title: 'Ordering: the schedule, the ratio and the alert',
      body: 'A maximum surgical blood order schedule lists the units that 80 to 90% of patients needing transfusion require for a given operation; ordering above that only raises the chance units expire unused. An operation in which patients receive 0 or 1 unit can be managed with a group and screen, and with a negative antibody screen an electronic crossmatch issues units on demand. Audit the crossmatch-to-transfusion ratio, units crossmatched divided by units transfused, and keep it at 2.0 or less. Computerised alerts help modestly: in one community hospital, real-time decision support was followed by a fall from 313.5 to 293.2 red cell units a month, 6.5%, which did not reach statistical significance, and review of the transfusions given despite the alert judged 48% of them inappropriate. The single-unit policy and the haemoglobin thresholds themselves are taught in the thresholds and dose topic.',
      src: ['bl-msbos', 'bl-ct', 'bl-cds'],
    },
    {
      title: 'The patient who declines blood, and what is left',
      body: 'Ask what is declined rather than assuming. Red cells, plasma, platelets and whole blood are generally refused by Jehovah\u2019s Witnesses; albumin, immunoglobulin, clotting factor concentrates including fibrinogen concentrate and prothrombin complex concentrate, erythropoiesis-stimulating agents, and circuits such as cell salvage, cardiopulmonary bypass and haemodilution that stay continuous with the patient\u2019s circulation are a matter of personal choice. Record the answer product by product in the notes. A competent adult\u2019s refusal stands; for a child the parents\u2019 refusal does not decide the matter, and the route runs through the hospital\u2019s legal and ethics process before the emergency, not during it. There is no licensed haemoglobin-based oxygen carrier: HBOC-201 is "an investigational drug that has not been approved by the FDA as being safe and effective for human use" and reaches a patient only through expanded access with a single-patient investigational new drug application, usually within 1 to 2 days, with a half-life of about 19 hours, a pressor effect, a rise in methaemoglobin, and unreliable pulse oximetry.',
      src: ['bl-hboc', 'bl-pbmdef'],
      varies: true,
    },
  ],
  traps: [
    'Reading patient blood management as "do not transfuse". It is the management of the patient\u2019s own blood; the definition says nothing about avoiding transfusion.',
    'Giving intravenous iron to an anaemic patient with a normal ferritin and transferrin saturation. PREVENTT is what that looks like in a trial: risk ratio 1.03.',
    'Prescribing oral iron three times a day. Each dose raises hepcidin and blocks the next; alternate-day single doses absorbed 175 mg against 131 mg.',
    'Treating the two intravenous irons as interchangeable. Only ferric carboxymaltose carries a boxed warning for severe prolonged hypophosphataemia, added in 2026.',
    'Forgetting the Kleihauer after obstetric cell salvage in an RhD-negative woman. Fetomaternal haemorrhage rose from 10.5% to 25.6% in SALVO.',
    'Crossmatching for an operation whose patients receive 0 or 1 unit. A group and screen covers it, and a crossmatch-to-transfusion ratio above 2 is the audit trail of the error.',
  ],
};

const Q_PBM: Question[] = [
  {
    id: 'pbm-1', topic: 'pbm',
    stem: 'A 62-year-old woman is listed for a right hemicolectomy in 7 weeks. Haemoglobin 10.4 g/dL (104 g/L), ferritin 18 ug/L, transferrin saturation 12%, C-reactive protein 3 mg/L. What is the best plan?',
    choices: [
      'Transfuse 1 unit of red cells in the week before surgery',
      'Intravenous iron today, since all preoperative anaemia needs it',
      'Oral iron 80 to 100 mg of elemental iron on alternate days',
      'Epoetin alfa 600 units/kg weekly for the four doses before surgery',
      'Proceed without treatment and plan to transfuse in theatre if needed',
    ],
    answer: 2,
    why: 'Ferritin of 18 ug/L with a normal C-reactive protein is absolute iron deficiency, and 7 weeks is inside the 6 to 8 week window in which oral iron can work; alternate-day single doses absorb more in total than daily or split dosing because they avoid the hepcidin rise, and haemoglobin is rechecked at least 4 weeks before surgery. A preoperative transfusion treats the number rather than the cause, intravenous iron is reserved for surgery inside 6 weeks or oral failure, and an erythropoiesis-stimulating agent is licensed only above a haemoglobin of 10 g/dL with its boxed warning and a thromboprophylaxis requirement.',
    src: ['bl-nata', 'bl-iron', 'bl-esa'],
  },
  {
    id: 'pbm-2', topic: 'pbm',
    stem: 'PREVENTT gave a single 1000 mg dose of ferric carboxymaltose 10 to 42 days before major open abdominal surgery. What did it find, and what is the right conclusion?',
    choices: [
      'Fewer transfusions, so a single 1000 mg dose should be standard',
      'No difference in death or transfusion, risk ratio 1.03',
      'No difference, so iron deficiency should not be treated before surgery',
      'Higher mortality with iron, so it should be avoided before surgery',
    ],
    answer: 1,
    why: 'Death or transfusion occurred in 29% with iron against 28% with placebo, risk ratio 1.03 (0.78 to 1.37, p=0.84), and the number of transfusions did not differ either. The trial enrolled anaemia of any cause, gave one dose, and allowed as little as 10 days: it tests untargeted late iron, not iron therapy as such, so the broad conclusion in the third option goes further than the data, and no safety signal of excess mortality was reported.',
    src: ['bl-preventt'],
  },
  {
    id: 'pbm-3', topic: 'pbm',
    stem: 'A 70 kg man has a haemoglobin of 90 g/L and needs iron before surgery. Using the published total iron deficit formula with a target of 130 g/L, what dose is needed?',
    choices: [
      'About 670 mg',
      'About 1172 mg',
      'About 2400 mg',
      'About 500 mg, for the stores only',
    ],
    answer: 1,
    why: 'The formula is (target minus actual haemoglobin in g/L) x 0.24 x weight in kg, plus 500 mg for stores: (130 - 90) x 0.24 x 70 = 672 mg, plus 500 mg = 1172 mg. Answer A is the calculation with the store component left out, which is the common error, and 500 mg is the store component alone.',
    src: ['bl-nata'],
  },
  {
    id: 'pbm-4', topic: 'pbm',
    stem: 'An RhD-negative woman has intraoperative cell salvage used at caesarean section, with 300 mL of salvaged red cells returned. Which step does SALVO make necessary?',
    choices: [
      'Quantify fetomaternal haemorrhage and dose anti-D accordingly',
      'Nothing extra: salvaged blood is the mother\u2019s own',
      'Screen for amniotic fluid embolism with a chest radiograph and echo',
      'Give prophylactic platelets, since salvage removes them',
    ],
    answer: 0,
    why: 'In SALVO, fetomaternal haemorrhage of 2 mL or more in RhD-negative women with RhD-positive babies rose from 10.5% to 25.6% (adjusted odds ratio 5.63, 1.43 to 22.14), because fetal red cells in the operative field are returned with the mother\u2019s own. No case of amniotic fluid embolism was seen, so routine imaging for it is not the issue. Salvage does return red cells only, so plasma and platelets may be needed for bleeding, but they are not given prophylactically for the salvage itself.',
    src: ['bl-salvo'],
  },
  {
    id: 'pbm-5', topic: 'pbm',
    stem: 'A hospital audits an operation with a transfusion probability of 30% and a mean use of 2.4 units. Its crossmatch-to-transfusion ratio for that operation is 4.5. What does that mean and what should change?',
    choices: [
      'The ratio is acceptable, so no change to the schedule is needed',
      'Patients are being under-transfused relative to their measured need',
      'The hospital should switch this operation to a group and screen',
      'Four times as many units are crossmatched as used; order about 3',
    ],
    answer: 3,
    why: 'Crossmatched divided by transfused is 4.5 against an accepted mark of 2.0 or less, so units are being reserved and then released unused, which keeps them out of the shared inventory and raises the chance they expire. A mean use of 2.4 units is too high for a group and screen, since that rule applies where patients receive 0 or 1 unit, so the fix is a maximum surgical blood order schedule set near 3 units rather than a change of policy.',
    src: ['bl-ct', 'bl-msbos'],
  },
  {
    id: 'pbm-6', topic: 'pbm',
    stem: 'Which statement about the two intravenous irons in the 2026 US labels is correct?',
    choices: [
      'Only ferric carboxymaltose carries a boxed warning for it',
      'Both carry boxed warnings for severe prolonged hypophosphataemia',
      'Ferric derisomaltose is given as 750 mg twice, 7 days apart',
      'Neither may be used in a patient weighing under 50 kg',
      'Ferric carboxymaltose is licensed only from 18 years of age',
    ],
    answer: 0,
    why: 'The August 2026 ferric carboxymaltose label added a boxed warning that it can cause severe, prolonged hypophosphataemia, resolving within three months in most cases, while the October 2026 ferric derisomaltose label has no boxed warning and reports phosphate under 2.0 mg/dL in 3.5% of treated patients. The two-dose 750 mg schedule belongs to carboxymaltose, derisomaltose is a single 1000 mg infusion, both have weight-based dosing under 50 kg (15 and 20 mg/kg), and carboxymaltose is licensed from 1 year of age.',
    src: ['bl-fcm', 'bl-fdi'],
  },
  {
    id: 'pbm-7', topic: 'pbm',
    stem: 'A 3.2 kg term neonate in intensive care has 6 blood draws a day from an arterial line, each taking a 2 mL gas syringe and a 2.7 mL EDTA tube. Roughly what share of her blood volume leaves per day?',
    choices: [
      'About 2%',
      'About 6%',
      'About 19%',
      'About 40% of her blood volume',
    ],
    answer: 2,
    why: 'Each draw is 3.9 mL of arterial line discard plus 2 mL plus 2.7 mL of tubes, which is 8.6 mL; six draws is 51.6 mL. Her blood volume at 85 mL/kg is about 272 mL, so 51.6 mL is about 19% of it in one day, and only about a tenth of what was drawn is actually analysed. That is why reduced-fill tubes, which would take this closer to 11%, and a hard look at the number of draws, matter more in a neonate than any transfusion threshold.',
    src: ['bl-phleb', 'bl-mabl'],
  },
  {
    id: 'pbm-8', topic: 'pbm',
    stem: 'A patient who is a Jehovah\u2019s Witness is booked for hip revision and says he will accept "nothing from another person". Which option is consistent with that and with his likely position?',
    choices: [
      'A single unit of autologous blood predonated and stored for 3 weeks',
      'Fresh frozen plasma only, on the grounds that it contains no cells',
      'A haemoglobin-based oxygen carrier, which is licensed for this indication',
      'Cell salvage on a continuous circuit, with tranexamic acid and iron',
    ],
    answer: 3,
    why: 'Cell salvage with an unbroken circuit, tranexamic acid and treated preoperative anaemia are all accepted by many patients who decline donor blood, and salvage is specifically a matter of personal choice rather than a product from another person. Predonated autologous blood leaves the circulation and is usually declined, plasma is a donor product, and there is no licensed haemoglobin-based oxygen carrier: HBOC-201 is investigational and available only under single-patient expanded access.',
    src: ['bl-hboc', 'bl-salvo', 'bl-poise3'],
  },
];

const FC_PBM: Flashcard[] = [
  { id: 'fc-pbm-1', topic: 'pbm', front: 'The agreed definition of patient blood management', back: 'A patient-centred, systematic, evidence-based approach to improve patient outcomes by managing and preserving a patient\u2019s own blood, while promoting patient safety and empowerment.' },
  { id: 'fc-pbm-2', topic: 'pbm', front: 'The three aims (pillars)', back: 'Screen for, diagnose and treat anaemia; minimise surgical, procedural and iatrogenic blood loss and manage coagulopathic bleeding; support the patient while treatment takes effect.' },
  { id: 'fc-pbm-3', topic: 'pbm', front: 'Ferritin cut-offs for iron deficiency', back: 'Under 30 ug/L: absolute iron deficiency, 92% sensitive and 98% specific. Under 100 ug/L counts when C-reactive protein is above 5 mg/L or transferrin saturation is under 20%. Functional: ferritin 100 to 500 ug/L with saturation under 20%.' },
  { id: 'fc-pbm-4', topic: 'pbm', front: 'Total iron deficit formula', back: '(Target haemoglobin minus actual, in g/L) x 0.24 x weight in kg, plus 500 mg for stores. Simplified: 200 mg per 10 g/L of deficit plus 500 mg.' },
  { id: 'fc-pbm-5', topic: 'pbm', front: 'Alternate-day oral iron, with the numbers', back: 'Cumulative fractional absorption 21.8% against 16.3% consecutive-day (p=0.0013); total absorbed 175.3 mg against 131.0 mg. Splitting a daily dose raises hepcidin and does not help.' },
  { id: 'fc-pbm-6', topic: 'pbm', front: 'Intravenous iron response time course', back: '50% of the response at 5 days, 75% at 10 to 14 days, maximal at 3 weeks. Intravenous iron is first-line when surgery is inside 6 weeks.' },
  { id: 'fc-pbm-7', topic: 'pbm', front: 'The 2026 difference between the two intravenous irons', back: 'Ferric carboxymaltose carries a boxed warning for severe, prolonged hypophosphataemia (resolving within 3 months in most cases). Ferric derisomaltose has no boxed warning and reported phosphate under 2.0 mg/dL in 3.5% of trial patients.' },
  { id: 'fc-pbm-8', topic: 'pbm', front: 'Maximum allowable blood loss', back: 'Estimated blood volume x (starting haematocrit minus minimum acceptable) / starting haematocrit. Blood volume: preterm 90 to 100, term neonate 80 to 90, infant 70 to 80, child 70 to 75, adult 65 to 70 mL/kg.' },
  { id: 'fc-pbm-9', topic: 'pbm', front: 'SALVO, in one line', back: '3028 women at caesarean section: donor transfusion 2.5% against 3.5% (p=0.056), no amniotic fluid embolism, but fetomaternal haemorrhage of 2 mL or more rose from 10.5% to 25.6%.' },
  { id: 'fc-pbm-10', topic: 'pbm', front: 'Crossmatch-to-transfusion ratio, and the group-and-screen rule', back: 'Units crossmatched divided by units transfused; 2.0 or less is acceptable. An operation in which patients receive 0 or 1 unit can be managed with a group and screen plus electronic crossmatch.' },
  { id: 'fc-pbm-11', topic: 'pbm', front: 'STRATUS', back: 'Small-volume tubes in 25 ICUs: primary outcome red cell units per patient per ICU stay, risk ratio 0.91 (0.79 to 1.05, P=0.19); prespecified secondary analysis of 27,411 patients 0.88 (0.77 to 1.00, P=0.04). Insufficient-volume specimens stayed at or under 0.03%.' },
];

const CASES_PBM: CaseFile[] = [
  {
    id: 'case-pbm-1', topic: 'pbm', title: 'Six weeks to a knee replacement',
    setting: 'A 68-year-old woman, 72 kg, is listed for a primary total knee replacement in 6 weeks. The preoperative clinic sends: haemoglobin 10.1 g/dL (101 g/L), mean cell volume 78 fL, ferritin 112 ug/L, transferrin saturation 14%, C-reactive protein 11 mg/L, creatinine 0.9 mg/dL, B12 410 pg/mL.',
    steps: [
      {
        prompt: 'What is the diagnosis?',
        data: [
          { label: 'Haemoglobin', value: '10.1 g/dL (101 g/L)', flag: 'low' },
          { label: 'Ferritin', value: '112 ug/L' },
          { label: 'Transferrin saturation', value: '14%', flag: 'low' },
          { label: 'C-reactive protein', value: '11 mg/L', flag: 'high' },
          { label: 'Mean cell volume', value: '78 fL', flag: 'low' },
        ],
        choices: [
          { text: 'Functional iron deficiency with inflammation', correct: true, feedback: 'Ferritin 100 to 500 ug/L with a transferrin saturation under 20% is the functional pattern, and the raised C-reactive protein explains why the ferritin looks reassuring. The low mean cell volume says the marrow has been iron-starved for a while.' },
          { text: 'No iron deficiency: ferritin is above 100 ug/L', feedback: 'Ferritin is an acute phase protein. With C-reactive protein above 5 mg/L or saturation under 20%, a ferritin of 112 ug/L does not exclude deficiency, and a saturation of 14% is the finding that matters.' },
          { text: 'B12 deficiency', feedback: 'B12 of 410 pg/mL is normal, and B12 deficiency raises the mean cell volume rather than lowering it.' },
          { text: 'Renal anaemia', feedback: 'Creatinine of 0.9 mg/dL is normal.' },
        ],
      },
      {
        prompt: 'What treatment, and how much?',
        data: [{ label: 'Weeks to surgery', value: '6' }, { label: 'Weight', value: '72 kg' }],
        choices: [
          { text: 'Intravenous iron, and treat the inflammation', correct: true, feedback: 'Functional iron deficiency does not respond well to oral iron, and at 6 weeks the intravenous route is first-line. Her calculated deficit at a target of 120 g/L is (120 - 101) x 0.24 x 72 + 500 = 828 mg, which one 1000 mg infusion covers.' },
          { text: 'Oral iron 65 mg three times a day', feedback: 'Two errors: oral iron works poorly in functional deficiency, and three daily doses raise hepcidin so that each dose blocks the next. Alternate-day single dosing absorbs more.' },
          { text: 'Epoetin alfa 600 units/kg weekly', feedback: 'Not before iron, and not on a ferritin alone. The label carries a boxed warning for death, myocardial infarction, stroke and venous thromboembolism, and the surgical indication requires thromboprophylaxis.' },
          { text: 'Transfuse 2 units of red cells the day before surgery', feedback: 'That is the outcome the pathway exists to avoid, and it treats neither the iron block nor the inflammation.' },
        ],
      },
      {
        prompt: 'Three weeks later her haemoglobin is 11.4 g/dL. The anaesthetist asks what the blood budget looks like for the operation.',
        data: [
          { label: 'Haemoglobin', value: '11.4 g/dL (114 g/L)' },
          { label: 'Haematocrit', value: '34%' },
          { label: 'Expected blood loss', value: '500 to 700 mL' },
          { label: 'Weight', value: '72 kg' },
        ],
        choices: [
          { text: 'Blood volume about 5040 mL, allowable loss about 1335 mL', correct: true, feedback: 'At 70 mL/kg she has about 5040 mL, and 5040 x (34 - 25) / 34 is about 1335 mL. The 3 g/L she gained on iron is worth roughly another 130 mL of allowable loss, which is the point of treating before the knife.' },
          { text: 'Crossmatch 4 units, since knee replacement is a bloody operation', feedback: 'Primary knee replacement transfuses few patients and few units; a group and screen is the usual answer, and over-crossmatching is what pushes the crossmatch-to-transfusion ratio above 2.' },
          { text: 'Arrange acute normovolaemic haemodilution', feedback: 'With an expected loss of 500 to 700 mL and a haematocrit of 34%, the volume that could be taken off is small and the gain is marginal. It suits larger expected losses and a higher starting haematocrit.' },
        ],
      },
      {
        prompt: 'What else belongs in the plan on the day?',
        data: [{ label: 'Planned anaesthetic', value: 'Spinal with sedation' }, { label: 'History', value: 'No coronary disease, no stroke, no thrombosis' }],
        choices: [
          { text: 'Tranexamic acid 1 g at the start and at the end', correct: true, feedback: 'POISE-3 found the composite bleeding outcome fell from 11.7% to 9.1%, hazard ratio 0.76. Its cardiovascular composite was 14.2% against 13.9% with an upper bound of 1.14 against a 1.125 margin, so noninferiority was not established and the decision is weighed in patients with vascular disease; she has none.' },
          { text: 'Prophylactic platelets', feedback: 'There is no indication: her platelet count and function are normal.' },
          { text: 'A single unit of red cells on induction to raise her reserve', feedback: 'Transfusing a patient who is not bleeding and has an adequate allowable loss is the practice the pathway replaced.' },
          { text: 'Routine cell salvage', feedback: 'With 500 to 700 mL of expected loss the salvaged volume is small; salvage earns its place where loss is predictably large.' },
        ],
      },
    ],
    takeaway: 'A ferritin above 100 ug/L does not exclude iron deficiency when C-reactive protein is up or saturation is under 20%. Diagnose first, give intravenous iron when the clock is short, and spend the gained haemoglobin as allowable blood loss.',
    src: ['bl-nata', 'bl-fcm', 'bl-fdi', 'bl-esa', 'bl-mabl', 'bl-poise3', 'bl-ct'],
  },
  {
    id: 'case-pbm-2', topic: 'pbm', title: 'The 900 g baby who was never bleeding',
    setting: 'A 900 g preterm infant on day 12 of intensive care has had no bleeding and no surgery. The team notices her haemoglobin has fallen from 15.8 to 9.6 g/dL. She has an umbilical arterial line, and has had 5 blood draws a day since admission: a 2 mL gas syringe and a 2.7 mL EDTA tube each time.',
    steps: [
      {
        prompt: 'Where did the blood go?',
        data: [
          { label: 'Weight', value: '900 g' },
          { label: 'Estimated blood volume at 95 mL/kg', value: 'about 86 mL' },
          { label: 'Draws', value: '5 a day for 12 days' },
          { label: 'Haemoglobin', value: '9.6 g/dL (96 g/L)', flag: 'low' },
        ],
        choices: [
          { text: 'Into the laboratory: about 516 mL over 12 days, six blood volumes', correct: true, feedback: 'That arithmetic is the diagnosis. The discard before each arterial sample is 3.9 mL on its own, more than 4% of her total blood volume, and only about a tenth of what is drawn is actually analysed.' },
          { text: 'Occult gastrointestinal bleeding until proven otherwise', feedback: 'Worth excluding, but the phlebotomy arithmetic already accounts for the entire fall several times over and should be addressed first.' },
          { text: 'Normal physiological anaemia of prematurity, which needs no action', feedback: 'Physiological anaemia is real, but it does not explain removing six blood volumes in 12 days. Both can be true, and only one is modifiable today.' },
          { text: 'Haemolysis from the arterial line', feedback: 'Line haemolysis affects individual samples, not the circulating haemoglobin over 12 days.' },
        ],
      },
      {
        prompt: 'What single change gives the largest reduction?',
        data: [{ label: 'Current per draw', value: '3.9 mL discard + 2 mL gas + 2.7 mL EDTA = 8.6 mL' }],
        choices: [
          { text: 'Fewer draws, then reduced-fill tubes and a closed-loop system', correct: true, feedback: 'Asking whether each test will change management is the biggest lever, because the discard is charged per draw regardless of tube size. Paediatric tubes then cut the drawn volume by up to half: 1 mL and 1.6 mL in place of 2 and 2.7 mL.' },
          { text: 'Transfuse to a haemoglobin of 13 g/dL and continue the current schedule', feedback: 'That replaces the loss without stopping it, and the neonatal transfusion thresholds themselves belong to the newborn topic.' },
          { text: 'Switch the EDTA tube to a citrate tube', feedback: 'A citrate tube has a larger standard fill, 4.3 mL against 2.7 mL, so that makes it worse.' },
          { text: 'Change the arterial line to a peripheral cannula', feedback: 'The discard from a peripheral cannula is larger, 6.3 mL against 3.9 mL from an arterial line.' },
        ],
      },
      {
        prompt: 'A trainee cites STRATUS as proof that small tubes prevent transfusion. What did it actually show?',
        data: [{ label: 'Trial', value: '25 adult ICUs, stepped wedge' }, { label: 'Primary analysis', value: '21,201 patients' }],
        choices: [
          { text: 'The primary outcome was not significant', correct: true, feedback: 'Exactly, and it was done in adult ICUs, not in neonates. Its most reassuring finding for practice was that specimens with insufficient volume stayed at or under 0.03%, so the laboratory did not suffer.' },
          { text: 'It showed a 30% reduction in red cell transfusion overall', feedback: 'The effect was about 10 fewer units per 100 patients in the secondary analysis, and the primary analysis did not reach significance.' },
          { text: 'It was a neonatal intensive care trial', feedback: 'It studied 25 adult medical-surgical intensive care units in Canada.' },
          { text: 'It found more rejected samples with small tubes', feedback: 'The opposite: insufficient-volume specimens were rare, at or under 0.03%, before and after the switch.' },
        ],
      },
      {
        prompt: 'What goes in the unit\u2019s patient blood management plan for babies like her?',
        data: [{ label: 'Current practice', value: 'Daily routine gas and full blood count for every ventilated infant' }],
        choices: [
          { text: 'A daily question instead of a daily order, plus small tubes', correct: true, feedback: 'All four attack pillar two, minimising iatrogenic loss. Tracking the cumulative total against estimated blood volume is what makes the problem visible, since no single 8.6 mL draw looks dangerous.' },
          { text: 'A standing order for a weekly transfusion', feedback: 'That is the third pillar used to excuse failure of the second.' },
          { text: 'Erythropoietin for every infant under 1000 g', feedback: 'Not a substitute for stopping the loss, and the agent carries a boxed warning with a narrow licensed indication.' },
          { text: 'Nothing: these losses are unavoidable in neonatal intensive care', feedback: 'The published range is 10 to 377 mL a day in adults, a 37-fold spread between units. Most of that spread is practice, not necessity.' },
        ],
      },
    ],
    takeaway: 'In a 900 g infant the laboratory is the main bleeding site. Count the discard as well as the tube, track the cumulative volume against her 86 mL blood volume, and remember STRATUS was an adult trial with a non-significant primary outcome.',
    src: ['bl-phleb', 'bl-stratus', 'bl-mabl', 'bl-esa'],
  },
];

const NOT_CONFIRMED: string[] = [
  'The bleeding simulator, the ionised calcium curve and the generated viscoelastic trace are transparent teaching models, not validated physiology. Their inputs and constants are sourced, but no published model predicts a haemoglobin, an ionised calcium or a trace from these inputs, so the numbers they produce teach the direction and the size of a change, not a patient\u2019s next result.',
  'No consensus paediatric or neonatal viscoelastic reference intervals were found in a primary source. The 2026 Cochrane update lists paediatric and neonatal populations among those still needing trials, and laboratories are expected to establish their own age-appropriate intervals.',
  'TEG 6s, ROTEM sigma and sonorheometry (Quantra) reference ranges were not found in an openly readable primary source. The primer used here states that ROTEM sigma is comparable to delta but that TEG 6s and TEG 5000 values are not interchangeable in absolute terms, so only the TEG 5000 and ROTEM delta ranges are printed in this domain.',
  'Citrate per unit is given from the measured mmol figures of a 2024 cohort (red cells 1.32, plasma 5.15, platelets 4.14, whole blood 7.35 mmol). An older review quotes about 3000 mg per red cell unit while calling that figure "likely an overestimate", and the two cannot be reconciled from what is published, so the mmol values are the ones used.',
  'The citrate clearance figures used in the calcium engine come from ICU patients (half-life 36 min non-cirrhotic, 69 min cirrhotic); no half-life in healthy volunteers was found, and the source states only that healthy people clear transfused citrate "within minutes".',
  'No cost-per-unit figure is quoted anywhere in this domain. The decision-support paper read for the ordering fact gives two different savings figures for the same programme, 6.4 million dollars over four years in its introduction and 1.6 million dollars in its discussion, and does not reconcile them.',
  'The tranexamic acid effect used in the blood-budget tool is the learner\u2019s own assumption, shown as an adjustable percentage. POISE-3 measured a composite bleeding outcome (9.1% against 11.7%, hazard ratio 0.76), not a percentage reduction in millilitres lost, and no trial here measured units avoided directly.',
  'The ACOG 1000 mL definition of postpartum haemorrhage is taken from a 2025 review that quotes it, because the ACOG practice bulletin itself is behind a paywall. The WHO 2025 thresholds come from the launch statement rather than the full guideline text.',
  'The per-operation transfusion probabilities and mean units in the blood order schedule exercise are illustrative figures for the exercise, not published audit data. The rules applied to them (a group and screen where patients receive 0 or 1 unit, a schedule set to what 80 to 90% of transfused patients need, a crossmatch-to-transfusion ratio of 2.0 or less) are sourced; the per-operation numbers come from a hospital\u2019s own audit.',
  'The TASH and McLaughlin scores are reported here only by their area under the receiver operating characteristic curve (0.842 and 0.846) from the ABC validation paper; their item lists and weightings were not read in a primary source, so neither score is computed in the app.',
];

export const DOMAIN: Domain = {
  sources: SOURCES,
  topics: [MTP, VISCO, PBM],
  questions: [...Q_MTP, ...Q_VISCO, ...Q_PBM],
  flashcards: [...FC_MTP, ...FC_VISCO, ...FC_PBM],
  cases: [...CASES_MTP, ...CASES_VISCO, ...CASES_PBM],
  notConfirmed: NOT_CONFIRMED,
};
