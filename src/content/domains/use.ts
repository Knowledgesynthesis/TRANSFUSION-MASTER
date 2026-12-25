import type { CaseFile, Domain, Flashcard, Question, Source, Topic } from '../types';

/* ─────────────────────────── sources ───────────────────────────
   Every number a fact or a tool in this domain shows is checked in
   transfusion-work/verified-use.md. No table from a licensed standard is copied. */
const SOURCES: Source[] = [
  { id: 'us-aabb23', label: 'Carson JL and others. Red blood cell transfusion: 2023 AABB international guidelines. JAMA 2023;330:1892-1902', year: 2023, url: 'https://doi.org/10.1001/jama.2023.12914', note: 'recommendations read in the published abstract; the full text is paywalled' },
  { id: 'us-tricc', label: 'Hebert PC and others. A multicenter, randomized, controlled clinical trial of transfusion requirements in critical care (TRICC). N Engl J Med 1999;340:409-17', year: 1999, url: 'https://professionaleducation.blood.ca/fr/media/5769/download', note: 'numbers read in the Canadian Blood Services trial summary' },
  { id: 'us-cochrane21', label: 'Carson JL and others. Transfusion thresholds for guiding red blood cell transfusion. Cochrane Database Syst Rev 2021;12:CD002042', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8691808' },
  { id: 'us-trics', label: 'Mazer CD and others. Restrictive or liberal red-cell transfusion for cardiac surgery (TRICS III). N Engl J Med 2017;377:2133-44', year: 2017, url: 'https://www.acc.org/Latest-in-Cardiology/Clinical-Trials/2017/11/10/21/51/TRICS-III', note: 'results read in the American College of Cardiology trial summary' },
  { id: 'us-focus', label: 'Carson JL and others. Liberal or restrictive transfusion in high-risk patients after hip surgery (FOCUS). N Engl J Med 2011;365:2453-62', year: 2011, url: 'https://www.nih.gov/node/12961', note: 'design read on NHLBI BioLINCC, outcome percentages in the NIH news release' },
  { id: 'us-cw', label: 'AABB Choosing Wisely: five things physicians and patients should question', year: 2024, url: 'https://www.aabb.org/pbm/Documents/Choosing-Wisely-Five-Things-Physicians-and-Patients-Should-Question.PDF' },
  { id: 'us-pbm', label: 'Tolich D. How do I select evidence-based transfusion thresholds for implementing patient blood management with red blood cells? AABB 2023', year: 2023, url: 'https://www.aabb.org/docs/default-source/default-document-library/resources/how-do-i-select-evidence-based-transfusion-thresholds-for-implementing-patient-blood-management-with-red-blood-cells.pdf' },
  { id: 'us-mint', label: 'Carson JL and others. Restrictive or liberal transfusion strategy in patients with acute myocardial infarction and anemia: 6-month mortality in the MINT trial. Circulation 2024;150:1064-6', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11548830' },
  { id: 'us-hemotion', label: 'Turgeon AF and others. Liberal or restrictive transfusion strategy in patients with traumatic brain injury (HEMOTION). N Engl J Med 2024', year: 2024, url: 'https://www.nejm.org/doi/10.1056/NEJMoa2404360', note: 'numbers read in the Australian Red Cross Lifeblood summary of the trial' },
  { id: 'us-train', label: 'Taccone FS and others. Restrictive vs liberal transfusion strategy in patients with acute brain injury (TRAIN). JAMA 2024', year: 2024, url: 'https://www.aabb.org/news-resources/news/article/2024/10/14/following-acute-brain-injury--poor-neurologic-outcomes-may-be-less-likely-with-liberal-transfusion', note: 'numbers read in the AABB report of the trial' },
  { id: 'us-train-tbi', label: 'TRAIN prespecified subgroup of patients with traumatic brain injury. JAMA Netw Open 2026', year: 2026, url: 'https://www.aabb.org/news-resources/news/article/2026/09/15/liberal-transfusion-strategy-associated-with-fewer-unfavorable-neurological-outcomes-in-tbi', note: 'numbers read in the AABB report' },
  { id: 'us-acg21', label: 'Laine L and others. ACG clinical guideline: upper gastrointestinal and ulcer bleeding. Am J Gastroenterol 2021;116:899-917', year: 2021, url: 'https://docs.bvsalud.org/biblioref/2021/07/1281327/acg_clinical_guideline__upper_gastrointestinal_and14.pdf' },
  { id: 'us-villanueva', label: 'Villanueva C and others. Transfusion strategies for acute upper gastrointestinal bleeding. N Engl J Med 2013;368:11-21', year: 2013, url: 'https://immattersacp.org/weekly/archives/2013/01/08/5.htm', note: 'numbers read in the American College of Physicians summary' },
  { id: 'us-triss', label: 'Holst LB and others. Lower versus higher hemoglobin threshold for transfusion in septic shock (TRISS). N Engl J Med 2014;371:1381-91', year: 2014, url: 'https://www.cedars-sinai.edu/content/dam/cedars-sinai/education/documents/fellowships/trauma-journal/2015/sept-2-2015-lower-versus-higher-hemoglobin.pdf', note: 'full text read as the PDF posted for a hospital journal club' },
  { id: 'us-plt25', label: 'Metcalf RA and others. Platelet transfusion: 2025 AABB and ICTMG international clinical practice guidelines. JAMA 2025 (doi:10.1001/jama.2025.7529)', year: 2025, url: 'https://www.aabb.org/news-resources/news/article/2025/05/29/aabb-develops-new-platelet-transfusion-guidelines', note: 'the 11 recommendations were read in the AABB announcement; the JAMA text is paywalled' },
  { id: 'us-plt25slides', label: 'Metcalf RA. The 2025 AABB and ICTMG platelet transfusion guidelines (ARUP lecture slides)', year: 2025, url: 'https://arup.utah.edu/media/metcalf-platelet-2025/lecture-slides.pdf', note: 'lecture slides: scope and rationale only' },
  { id: 'us-plado', label: 'Slichter SJ and others. Dose of prophylactic platelet transfusions and prevention of hemorrhage (PLADO). N Engl J Med 2010;362:600-13', year: 2010, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2951321' },
  { id: 'us-pacer', label: 'van Baarle FLF and others. Platelet transfusion before CVC placement in patients with thrombocytopenia (PACER). N Engl J Med 2023;388:1956-65', year: 2023, url: 'https://www.aabb.org/news-resources/news/article/2023/06/06/platelet-transfusion-before-central-venous-catheter-placement-may-reduce-risk-of-bleeding-in-patients-with-thrombocytopenia', note: 'numbers read in the AABB report of the trial' },
  { id: 'us-patch', label: 'Baharoglu MI and others. Platelet transfusion versus standard care after acute stroke due to spontaneous cerebral haemorrhage associated with antiplatelet therapy (PATCH). Lancet 2016;387:2605-13', year: 2016, url: 'https://www.acc.org/Latest-in-Cardiology/Clinical-Trials/2016/07/20/15/57/PATCH', note: 'results read in the American College of Cardiology trial summary' },
  { id: 'us-bsh21', label: 'British Society for Haematology platelet transfusion guidelines, summary table 2021', year: 2021, url: 'https://b-s-h.org.uk/media/20677/bsh-platelet-transfusion-guidelines-summary-2021.pdf' },
  { id: 'us-nice24', label: 'NICE guideline NG24: blood transfusion, platelet transfusion', year: 2015, url: 'https://www.nice.org.uk/guidance/ng24/chapter/Platelet-transfusion' },
  { id: 'us-cbs18', label: 'Canadian Blood Services clinical guide to transfusion, chapter 18: platelet transfusion, alloimmunization and management of platelet refractoriness', year: 2024, url: 'https://profedu.blood.ca/en/node/239' },
  { id: 'us-ptr20', label: 'Platelet transfusion refractoriness: how do I diagnose and manage? Hematology Am Soc Hematol Educ Program 2020', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7727584' },
  { id: 'us-ptr22', label: 'Youk HJ, Hwang SH, Oh HB, Ko DH. Evaluation and management of platelet transfusion refractoriness. Blood Res 2022;57(Suppl 1):6-10', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9057673' },
  { id: 'us-circ24', label: 'Circular of Information for the Use of Human Blood and Blood Components, June 2024', year: 2024, url: 'https://weareblood.org/wp-content/uploads/2024/10/Circular-of-Information-for-the-Use-of-Human-Blood-and-Blood-Components-June-2024.pdf' },
  { id: 'us-kcentra', label: 'Kcentra (prothrombin complex concentrate, human) prescribing information', year: 2024, url: 'https://drugs.com/pro/kcentra.html', note: 'FDA label text read through the Drugs.com professional monograph' },
  { id: 'us-sarode', label: 'Sarode R and others. Efficacy and safety of a 4-factor prothrombin complex concentrate in patients on vitamin K antagonists presenting with major bleeding. Circulation 2013;128:1234-43', year: 2013, url: 'https://fritsmafactor.com/content/user_files/sites/3/2014/02/Circulation-2013-Sarode-1234-43.pdf' },
  { id: 'us-fares2', label: 'Karkouti K and others. Four-factor prothrombin complex concentrate versus frozen plasma in bleeding adult cardiac surgery patients (FARES-II). JAMA 2025 (doi:10.1001/jama.2025.3501)', year: 2025, url: 'https://www.acc.org/latest-in-cardiology/journal-scans/2025/03/24/16/30/sat-1130am-faresii-acc-2025', note: 'results read in the American College of Cardiology journal scan' },
  { id: 'us-fibres', label: 'Callum J and others. Effect of fibrinogen concentrate vs cryoprecipitate on blood component transfusion after cardiac surgery: the FIBRES randomized clinical trial. JAMA 2019;322:1966-76', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6822637' },
  { id: 'us-soundar', label: 'Soundar EP and others. Plasma is ineffective in correcting mildly elevated PT-INR in critically ill children. J Intensive Care 2014;2:64', year: 2014, url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4336132/' },
  { id: 'us-versiti24', label: 'Versiti blood utilization guidelines: plasma (adult), 2024', year: 2024, url: 'https://versiti.org/getmedia/d5ecefc2-5a92-4285-a4f1-71a2141b614a/blood-utilization-guidelines-plasma-2024.pdf', note: 'blood-centre utilisation guideline' },
  { id: 'us-cap11', label: 'International normalized ratio versus plasma levels of coagulation factors in patients on vitamin K antagonist therapy. Arch Pathol Lab Med 2011;135:490-4', year: 2011, url: 'https://documents.cap.org/documents/2011-v135-arpa.2009-0474-oa.1-vitamin-k-therapy.pdf' },
  { id: 'us-do2', label: 'Tomic Mahecic T, Dunser M, Meier J. RBC transfusion triggers: is there anything new? Transfus Med Hemother 2020;47:361-8', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7590774' },
  { id: 'us-o2er', label: 'Life in the Fast Lane: oxygen extraction ratio', year: 2024, url: 'https://litfl.com/oxygen-extraction-ratio/', note: 'teaching page, used for the normal and critical extraction ratios' },
  { id: 'us-annexa1', label: 'Connolly SJ and others. Andexanet for factor Xa inhibitor-associated acute intracerebral hemorrhage (ANNEXA-I). N Engl J Med 2024', year: 2024, url: 'https://acc.org/latest-in-cardiology/journal-scans/2024/05/22/16/18/andexanet-for-factor-xa', note: 'results read in the American College of Cardiology journal scan' },
  { id: 'us-corifact', label: 'Corifact (factor XIII concentrate, human) FDA prescribing information', year: 2023, url: 'https://fda.gov/media/80181/download' },
  { id: 'us-fv', label: 'Rare Coagulation Disorders Resource Room: factor V deficiency, medication and treatment', year: 2024, url: 'https://rarecoagulationdisorders.org/disorder/factor-v-deficiency/medication-treatment/', note: 'clinician resource of the rare bleeding disorder community' },
  { id: 'us-nadler', label: 'Nadler SB, Hidalgo JU, Bloch T. Prediction of blood volume in normal human adults. Surgery 1962;51:224-32', year: 1962, url: 'https://wba.omnicalculator.com/health/blood-volume', note: 'the coefficients were read on a calculator page; the 1962 paper is not openly readable' },
];

/* ─────────────────────────── topic 1: red cell thresholds ─────────────────────────── */
const RBC: Topic = {
  id: 'rbc-when', name: 'Red cell thresholds', short: 'Red cells', pillar: 'use', hue: 155, icon: 'Gauge',
  oneLiner: 'The haemoglobin is a surrogate. Trials, not symptoms alone, set the number at which a unit helps.',
  bigIdeas: [
    'Oxygen delivery normally runs about four times above demand, so a falling haemoglobin is met first by cardiac output and extraction, not by harm.',
    'Thirty years of trials found that waiting until 7 g/dL costs nothing in mortality and saves half the units: 30-day mortality RR 0.99 (0.86-1.15) across 31 trials.',
    'Every exception is a population where a trial either was not done or pointed the other way: acute myocardial infarction, acute brain injury, the chronically transfused.',
    'A threshold describes a patient whose haemoglobin is standing still. In bleeding it is already out of date when it is reported.',
    'One unit, then recheck. A unit holds 50 to 80 g of haemoglobin, so the rise depends on the patient\u2019s blood volume, not on a rule of thumb.',
  ],
  tools: ['threshold-engine', 'do2-lab', 'trial-forest', 'unit-response'],
  facts: [
    {
      title: 'The words',
      body: '- Restrictive strategy: transfuse only when the haemoglobin falls below a stated trigger.\n- Liberal strategy: transfuse to keep the haemoglobin above a higher number.\n- Single-unit policy: order one unit, then reassess the patient and the haemoglobin before a second.\n- Compensated anaemia: a low haemoglobin with normal oxygen consumption, held there by cardiac output and extraction.\n- Transfusion trigger: the number, not the plan. The plan is trigger plus dose plus a recheck.',
      src: ['us-cw', 'us-pbm'],
    },
    {
      title: 'Oxygen delivery is the quantity the threshold stands in for',
      body: 'DO2 = cardiac output x (1.34 x Hb x SaO2 + 0.0031 x PaO2). Haemoglobin, saturation and cardiac output are multiplied, not added, so halving the haemoglobin halves delivery unless cardiac output rises. Dissolved oxygen contributes about 0.3 of the 20 mL/dL carried at a normal haemoglobin, which is why 100% oxygen does not substitute for red cells.',
      src: ['us-do2'],
    },
    {
      title: 'Why a haemoglobin of 7 g/dL is survivable',
      body: 'At rest, delivery exceeds demand roughly fourfold. As delivery falls, extraction rises from about 25% towards a ceiling near 70%, and cardiac output rises. Mixed venous saturation rarely falls below 40%, so only about 60% of delivered oxygen can ever be taken up: that ceiling, not the haemoglobin, is the real limit.',
      src: ['us-do2', 'us-o2er'],
    },
    {
      title: 'Critical oxygen delivery',
      body: 'Below a critical delivery, consumption becomes supply-dependent and lactate rises. Animal models put it near 9-11 mL/kg/min for anaemia, hypoxia or low output alike. For a 70 kg adult that is roughly 700 mL/min, which at a cardiac output of 5 L/min needs a haemoglobin of about 10 g/dL and at 8 L/min about 6 g/dL: the number that matters moves with the heart.',
      src: ['us-do2'],
    },
    {
      title: 'The general threshold: 7 g/dL (70 g/L)',
      body: 'AABB 2023 recommends transfusing hospitalised, haemodynamically stable adults when the haemoglobin is below 7 g/dL (strong recommendation, moderate-certainty evidence). The same 7 g/dL applies to adults with haematological or oncological disorders (conditional, low certainty).',
      src: ['us-aabb23'],
    },
    {
      title: 'The two numbers above it are options, not separate rules',
      body: '- 7.5 g/dL: clinicians may choose this for cardiac surgery (TRICS III).\n- 8 g/dL: clinicians may choose this for orthopaedic surgery or pre-existing cardiovascular disease (FOCUS).\nThe guideline words them as choices inside recommendation 1, which is why an audit should not score 7.4 g/dL after a bypass as a breach.',
      src: ['us-aabb23', 'us-trics', 'us-focus'],
    },
    {
      title: 'Acute myocardial infarction: the one place a liberal target is defensible',
      body: 'MINT randomised 3504 patients with acute MI and a haemoglobin below 10 g/dL to a restrictive (8 g/dL) or liberal (10 g/dL) strategy. Death or recurrent MI at 30 days was 16.9% versus 14.5%, RR 1.15 (0.99-1.34), P=0.07; cardiac death at 6 months was 9.0% versus 6.1%, HR 1.52 (1.19-1.94). The primary outcome missed significance, so 10 g/dL here is a reasonable choice rather than a proven one.',
      src: ['us-mint'], updated: 'Updated 2024',
    },
    {
      title: 'Acute brain injury: two trials, two directions',
      body: '- HEMOTION (n=742, moderate to severe traumatic brain injury): unfavourable outcome at 6 months 68.4% with a 10 g/dL trigger versus 73.5% with 7 g/dL, adjusted difference 5.4 points (-2.9 to 13.7).\n- TRAIN (n=820, traumatic brain injury, subarachnoid or intracerebral haemorrhage): unfavourable neurological outcome at 180 days 62.6% with a 9 g/dL trigger versus 72.6% with 7 g/dL.\nThe 2026 TRAIN subgroup of 475 patients with traumatic brain injury reported RR 0.86 (0.75-1.00) favouring 9 g/dL with a fragility index of 1. Nine is the number most units have settled on; it is not guideline-backed.',
      src: ['us-hemotion', 'us-train', 'us-train-tbi'], varies: true, updated: 'Updated 2026',
    },
    {
      title: 'Upper gastrointestinal bleeding: restrictive wins outright',
      body: 'Villanueva randomised 889 patients with severe acute upper gastrointestinal bleeding. Six-week survival was 95% at a 7 g/dL trigger against 91% at 9 g/dL (HR for death 0.55, 0.33-0.92), further bleeding 10% versus 16%, adverse events 40% versus 48%. The benefit was largest in Child-Pugh A or B cirrhosis (HR 0.30, 0.11-0.85): transfusion raises portal pressure. ACG 2021 sets 7 g/dL, with 8 g/dL reasonable in pre-existing cardiovascular disease.',
      src: ['us-villanueva', 'us-acg21'],
    },
    {
      title: 'Critical care and septic shock',
      body: 'TRICC (n=838) found 30-day mortality of 18.7% at a 7 g/dL trigger versus 23.3% at 10 g/dL (P=0.11), with the restrictive arm ahead among patients under 55 (5.7% versus 13.0%) and those with an APACHE II score of 20 or less (8.7% versus 16.1%). TRISS (n=998, septic shock) found 90-day mortality of 43.0% versus 45.0%, RR 0.94 (0.78-1.09), on a median of 1 versus 4 units. Shock is not a reason to transfuse a haemoglobin of 8 g/dL.',
      src: ['us-tricc', 'us-triss'],
    },
    {
      title: 'Children in one line, and where the rest lives',
      body: 'AABB 2023 recommends 7 g/dL for critically ill children who are stable and have no haemoglobinopathy, cyanotic cardiac condition or severe hypoxaemia (strong, moderate certainty), and a lesion-based threshold for congenital heart disease: 7 g/dL after biventricular repair, 9 g/dL for single-ventricle palliation, 7-9 g/dL uncorrected (conditional, low certainty). Neonatal thresholds, volumes and the preterm evidence belong to the newborn topic.',
      src: ['us-aabb23'],
    },
    {
      title: 'Dose, rate and the recheck',
      body: '- One unit of red cells holds 160-275 mL of red cells, 50-80 g of haemoglobin.\n- Expected rise = grams of haemoglobin / blood volume in dL. Sixty grams into a 5 L volume is 1.2 g/dL; the same unit gives 1.9 g/dL to a 45 kg adult and 0.7 g/dL to a 120 kg adult.\n- Single unit, then recheck: AABB Choosing Wisely calls this the standard for non-bleeding hospitalised patients.\n- Children: 5-15 mL/kg; 10-15 mL/kg raises the haemoglobin by about 2-3 g/dL.\n- A unit may run over up to 4 hours; there is no evidence-based minimum rate for a stable patient.',
      src: ['us-circ24', 'us-cw'],
    },
    {
      title: 'When the number does not decide',
      body: '- Active bleeding: transfuse to the rate of loss, not to a trigger.\n- Symptoms above the threshold: chest pain, breathlessness at rest, syncope or a rising lactate justify a unit; if the symptom does not change, it was not the anaemia.\n- Iron deficiency without instability: iron, not red cells (AABB Choosing Wisely).\n- Chronic transfusion dependence, acute coronary syndrome and haematology patients at risk of bleeding sit outside the threshold studies.\n- Haemoglobin "does not measure oxygen delivery or metabolic demand": the AABB patient blood management guidance says so in those words.',
      src: ['us-cw', 'us-pbm'],
    },
  ],
  traps: [
    'Ordering two units reflexively. The second unit is prescribed before anyone knows what the first did.',
    'Transfusing a haemodynamically stable patient with iron deficiency anaemia at 6.8 g/dL on the number alone, without asking whether iron would do.',
    'Treating 7 g/dL as a target. It is a trigger: nobody is topped up to 7.',
    'Calling a haemoglobin taken during active bleeding reassuring. Dilution lags loss by hours.',
    'Using the 7 g/dL rule for a patient with acute MI, where MINT points the other way, or for a chronically transfused patient, who was never studied.',
    'Expecting 1 g/dL per unit in everyone: the rise is set by the blood volume, so a small patient rises twice as far.',
  ],
};

/* questions, flashcards and cases for topic 1 */
const Q_RBC: Question[] = [
  {
    id: 'rbc-when-1', topic: 'rbc-when',
    stem: 'A 68-year-old woman is admitted with pneumonia. She is normotensive, has no chest pain and no bleeding. Haemoglobin is 6.8 g/dL (68 g/L) on the morning count, down from 9.1 g/dL a week ago. What does the 2023 AABB guideline support?',
    choices: ['Transfuse one unit and recheck the haemoglobin', 'Transfuse two units to reach 9 g/dL', 'Withhold transfusion until the haemoglobin is below 6 g/dL', 'Transfuse only if the lactate is raised', 'Give intravenous iron instead of red cells'],
    answer: 0,
    why: 'The threshold for a hospitalised, haemodynamically stable adult is 7 g/dL, a strong recommendation on moderate-certainty evidence, and a single unit followed by reassessment is the AABB Choosing Wisely standard. Two units to a target of 9 g/dL is the liberal strategy the trials rejected; there is no trial support for waiting until 6 g/dL; a raised lactate is one reason to transfuse above the threshold, not a requirement below it; and iron is the right answer for iron deficiency without anaemia this deep or without symptoms, but it does not replace a unit at 6.8 g/dL in an unwell patient.',
    src: ['us-aabb23', 'us-cw'],
  },
  {
    id: 'rbc-when-2', topic: 'rbc-when',
    stem: 'A 74-year-old man with a non-ST-elevation myocardial infarction has a haemoglobin of 8.4 g/dL (84 g/L) on day 2. He has no bleeding and no chest pain at rest. Which statement about transfusion here is correct?',
    choices: ['The 2023 AABB guideline recommends 7 g/dL for acute myocardial infarction', 'MINT showed a significant reduction in death or recurrent infarction with a liberal strategy', 'MINT favoured a 10 g/dL target without reaching significance on its primary outcome', 'Transfusion is contraindicated in acute coronary syndromes', 'Only patients with a haemoglobin below 7 g/dL benefit'],
    answer: 2,
    why: 'MINT found death or recurrent MI at 30 days in 16.9% with a restrictive strategy and 14.5% with a liberal one, RR 1.15 (0.99-1.34), P=0.07, with 6-month cardiac death favouring the liberal arm; the direction supports 10 g/dL but the primary outcome was not significant. The 2023 AABB guideline made no recommendation for acute myocardial infarction, so the first choice misstates it; transfusion is not contraindicated; and restricting benefit to a haemoglobin below 7 g/dL ignores the trial, which enrolled patients up to 10 g/dL.',
    src: ['us-mint', 'us-aabb23'],
  },
  {
    id: 'rbc-when-3', topic: 'rbc-when',
    stem: 'A 52-year-old man with Child-Pugh B cirrhosis is vomiting blood. Pulse 104, blood pressure 108/70, haemoglobin 7.6 g/dL (76 g/L) and endoscopy is booked for the morning. Which strategy does the evidence support?',
    choices: ['Transfuse to a haemoglobin of 9-11 g/dL before endoscopy', 'Transfuse one unit now and a second if the haemoglobin stays under 9 g/dL', 'Give plasma to cover the raised INR first', 'Hold transfusion unless the haemoglobin falls below 7 g/dL', 'Transfuse to 10 g/dL because he has portal hypertension'],
    answer: 3,
    why: 'Villanueva randomised exactly this patient and found better 6-week survival with a 7 g/dL trigger (95% versus 91%, HR 0.55), with the clearest benefit in Child-Pugh A and B cirrhosis (HR 0.30), because transfusion raises portal pressure and provokes further bleeding. The 9-11 g/dL and 10 g/dL answers describe the liberal arm that did worse; a second unit chasing 9 g/dL is the same error in smaller steps; and plasma for the INR of liver disease corrects a number that does not predict bleeding in rebalanced haemostasis.',
    src: ['us-villanueva', 'us-acg21'],
  },
  {
    id: 'rbc-when-4', topic: 'rbc-when',
    stem: 'A 45 kg woman and a 120 kg man each receive one unit of red cells containing 60 g of haemoglobin. Neither is bleeding. What happens to their haemoglobin?',
    choices: ['Both rise by about 1 g/dL, because a unit is a unit', 'She rises about 1.9 g/dL and he about 0.7 g/dL', 'She rises about 0.7 g/dL and he about 1.9 g/dL', 'Both rise by about 3% in haematocrit and 2 g/dL in haemoglobin', 'The rise cannot be predicted without a reticulocyte count'],
    answer: 1,
    why: 'The rise is the transfused haemoglobin mass divided by the blood volume: 60 g into her 3.2 L (32 dL) is 1.9 g/dL, and into his 8.4 L (84 dL) is 0.7 g/dL. The "a unit is a unit" answer is the rule of thumb that makes a small patient look like a non-responder and a large one look haemolysed; the third choice reverses the relationship; and a reticulocyte count tells you about marrow output, not about the arithmetic of dilution.',
    src: ['us-circ24', 'us-nadler'],
  },
  {
    id: 'rbc-when-5', topic: 'rbc-when',
    stem: 'A patient with septic shock on noradrenaline has a haemoglobin of 8.2 g/dL (82 g/L), a lactate of 1.4 mmol/L and no bleeding. What does TRISS support?',
    choices: ['No transfusion: the trigger in septic shock is 7 g/dL', 'Transfusion to keep the haemoglobin above 9 g/dL while vasopressors run', 'Transfusion only if the central venous oxygen saturation is below 70%', 'Two units now, since delivery is the limiting factor in shock', 'Transfusion to a haematocrit of 30%'],
    answer: 0,
    why: 'TRISS randomised 998 patients with septic shock and found 90-day mortality of 43.0% at a 7 g/dL trigger and 45.0% at 9 g/dL, RR 0.94 (0.78-1.09), with a median of 1 versus 4 units, so a haemoglobin of 8.2 g/dL calls for nothing. Keeping the haemoglobin above 9 g/dL and the haematocrit of 30% answers are the liberal strategies that gave no benefit; two units compounds it; and venous saturation did not define the trial population or change its result.',
    src: ['us-triss'],
  },
  {
    id: 'rbc-when-6', topic: 'rbc-when',
    stem: 'An intensivist asks why a haemoglobin of 7 g/dL is tolerated when oxygen content has fallen by half. Which single statement explains it best?',
    choices: ['Dissolved oxygen replaces most of what the haemoglobin stops carrying', 'Anaemia lowers blood viscosity enough to double cardiac output', 'The oxygen dissociation curve shifts so much that tissue delivery is unchanged', 'Oxygen delivery normally exceeds consumption about fourfold, and extraction can rise from 25% towards 70%', 'Erythropoietin raises the haemoglobin within hours'],
    answer: 3,
    why: 'The reserve is in the ratio between delivery and consumption and in the extraction ratio, which rises from about 25% towards a ceiling near 70% before consumption becomes supply-dependent. Dissolved oxygen is about 0.3 of 20 mL/dL and cannot replace haemoglobin; the dissociation curve shift from 2,3-DPG is real but small beside extraction and output; viscosity falls and output rises, but not twofold; and erythropoietin acts over days.',
    src: ['us-do2', 'us-o2er'],
  },
  {
    id: 'rbc-when-7', topic: 'rbc-when',
    stem: 'A 9-year-old in intensive care after appendicitis is stable, has no cyanotic heart disease and no haemoglobinopathy. Haemoglobin is 7.4 g/dL (74 g/L). What does the 2023 AABB paediatric recommendation say?',
    choices: ['Transfuse at a haemoglobin below 8 g/dL in any critically ill child', 'Do not transfuse: the threshold is 7 g/dL, a strong recommendation', 'Transfuse 10 mL/kg because the child is in intensive care', 'Use a 9 g/dL threshold for every child under 12 years', 'There is no paediatric recommendation'],
    answer: 1,
    why: 'Recommendation 3 covers critically ill children who are haemodynamically stable and lack a haemoglobinopathy, cyanotic cardiac condition or severe hypoxaemia: transfuse below 7 g/dL, a strong recommendation on moderate-certainty evidence, so 7.4 g/dL needs nothing. The 8 and 9 g/dL answers are older ward habits; 9 g/dL is reserved for single-ventricle palliation under recommendation 4; and dosing by mL/kg answers a question about dose, not about indication.',
    src: ['us-aabb23'],
  },
  {
    id: 'rbc-when-8', topic: 'rbc-when',
    stem: 'A hospital audits red cell use and finds that 38% of transfusions are two units ordered together in stable, non-bleeding patients. Which change has the strongest published support?',
    choices: ['Raising the hospital-wide threshold to 8 g/dL so that fewer patients need a second unit at all', 'Adding erythropoietin to every anaemia pathway', 'Requiring a consultant signature for every transfusion', 'Switching to fresher units to improve the increment', 'Defaulting the order set to a single unit with a mandatory post-transfusion count'],
    answer: 4,
    why: 'AABB Choosing Wisely states that single-unit red cell transfusions should be the standard for non-bleeding hospitalised patients, with further units only after reassessment, and the AABB patient blood management guidance names the single-unit default in the order set as the practical lever. Raising the threshold increases use; signatures slow care without changing the decision; unit age has not changed outcomes in the storage trials; and erythropoietin is a narrow indication, not a transfusion policy.',
    src: ['us-cw', 'us-pbm'],
  },
];

const F_RBC: Flashcard[] = [
  { id: 'fc-rbc-when-1', topic: 'rbc-when', front: 'Restrictive versus liberal strategy', back: 'Restrictive: transfuse only below a stated trigger. Liberal: transfuse to hold the haemoglobin above a higher number. The trials compared strategies, not single decisions.' },
  { id: 'fc-rbc-when-2', topic: 'rbc-when', front: 'AABB 2023 threshold for a stable hospitalised adult', back: 'Below 7 g/dL (70 g/L): strong recommendation, moderate-certainty evidence.' },
  { id: 'fc-rbc-when-3', topic: 'rbc-when', front: 'The two optional higher numbers in AABB 2023', back: '7.5 g/dL for cardiac surgery and 8 g/dL for orthopaedic surgery or pre-existing cardiovascular disease: options inside recommendation 1, not separate rules.' },
  { id: 'fc-rbc-when-4', topic: 'rbc-when', front: 'Oxygen delivery equation', back: 'DO2 = cardiac output x (1.34 x Hb x SaO2 + 0.0031 x PaO2). About 1 L/min in a resting 75 kg adult against a consumption of 250 mL/min.' },
  { id: 'fc-rbc-when-5', topic: 'rbc-when', front: 'Normal and critical oxygen extraction ratio', back: 'Normal about 25%; the ceiling is near 70%, beyond which consumption follows delivery and lactate rises.' },
  { id: 'fc-rbc-when-6', topic: 'rbc-when', front: 'MINT result in one line', back: '3504 patients with acute MI: death or recurrent MI 16.9% restrictive (8 g/dL) versus 14.5% liberal (10 g/dL), RR 1.15 (0.99-1.34), P=0.07; 6-month cardiac death 9.0% versus 6.1%.' },
  { id: 'fc-rbc-when-7', topic: 'rbc-when', front: 'Villanueva 2013 result', back: '889 patients with upper gastrointestinal bleeding: 6-week survival 95% at 7 g/dL versus 91% at 9 g/dL, HR for death 0.55 (0.33-0.92); further bleeding 10% versus 16%.' },
  { id: 'fc-rbc-when-8', topic: 'rbc-when', front: 'Haemoglobin content of one red cell unit', back: '50 to 80 g in 160-275 mL of red cells; apheresis red cells about 60 g.' },
  { id: 'fc-rbc-when-9', topic: 'rbc-when', front: 'Expected rise per unit', back: 'Grams of haemoglobin divided by blood volume in dL. 60 g into 5 L is 1.2 g/dL; a 45 kg adult gains about 1.9 g/dL, a 120 kg adult about 0.7 g/dL.' },
  { id: 'fc-rbc-when-10', topic: 'rbc-when', front: 'Paediatric red cell dose', back: '5-15 mL/kg; 10-15 mL/kg raises the haemoglobin by roughly 2-3 g/dL. The newborn topic holds the neonatal thresholds.' },
  { id: 'fc-rbc-when-11', topic: 'rbc-when', front: 'Brain injury thresholds in 2026', back: 'No guideline recommendation. TRAIN favoured a 9 g/dL trigger (62.6% versus 72.6% unfavourable outcome), HEMOTION at 10 g/dL did not reach significance (adjusted difference 5.4 points, -2.9 to 13.7).' },
];

const C_RBC: CaseFile[] = [
  {
    id: 'case-rbc-when-1', topic: 'rbc-when', title: 'Two units on the post-take round',
    setting: 'A 71-year-old woman admitted with community-acquired pneumonia. Day 3: she is afebrile, saturating 94% on 2 L, eating, with no melaena and no bleeding. The night team has ordered two units of red cells for a haemoglobin of 7.4 g/dL (74 g/L).',
    steps: [
      {
        prompt: 'The order is on the screen, unsigned. What do you do first?',
        data: [
          { label: 'Haemoglobin', value: '7.4 g/dL (74 g/L)', flag: 'low' },
          { label: 'Heart rate', value: '88/min' },
          { label: 'Blood pressure', value: '126/74 mmHg' },
          { label: 'Lactate', value: '1.1 mmol/L' },
        ],
        choices: [
          { text: 'Cancel both units: she is above the 7 g/dL threshold and has no anaemic symptoms', correct: true, feedback: 'Right. Stable, no bleeding, no symptoms, haemoglobin above the threshold: the AABB recommendation and the trials behind it say no unit.' },
          { text: 'Give one unit, cancel the second', feedback: 'Better than two, but still a unit for a number that does not call for one. Ask first whether any unit is indicated.' },
          { text: 'Give both: she is elderly and septic', feedback: 'TRISS and TRICC tested exactly this instinct in sicker patients and found no benefit. Age is not a threshold.' },
          { text: 'Repeat the haemoglobin in 6 hours before deciding', feedback: 'Serial counts in a stable patient are themselves a Choosing Wisely target. The first value of the day decides unless she bleeds or destabilises.' },
        ],
      },
      {
        prompt: 'The night registrar asks what to do instead. What is the next step for the anaemia?',
        data: [
          { label: 'MCV', value: '74 fL', flag: 'low' },
          { label: 'Ferritin', value: '9 ng/mL', flag: 'low' },
          { label: 'Transferrin saturation', value: '8%', flag: 'low' },
        ],
        choices: [
          { text: 'Intravenous iron, and look for the source of loss', correct: true, feedback: 'Correct. Iron deficiency without haemodynamic instability is an explicit Choosing Wisely "do not transfuse", and a microcytic anaemia in a 71-year-old needs a source.' },
          { text: 'Oral iron only, no further work-up', feedback: 'Oral iron is reasonable treatment, but stopping there leaves a possible colonic source unexamined.' },
          { text: 'Erythropoietin', feedback: 'No indication here: her marrow will respond to iron.' },
          { text: 'Transfuse now and give iron later', feedback: 'That reverses the order the evidence sets. The unit is what iron is meant to avoid.' },
        ],
      },
      {
        prompt: 'Day 5: she develops chest pain at rest with new ST depression. Haemoglobin is now 7.9 g/dL. What changes?',
        data: [
          { label: 'Haemoglobin', value: '7.9 g/dL (79 g/L)', flag: 'low' },
          { label: 'Troponin', value: 'Rising', flag: 'high' },
          { label: 'ECG', value: 'New lateral ST depression', flag: 'high' },
        ],
        choices: [
          { text: 'Transfuse towards 10 g/dL, following MINT', correct: true, feedback: 'Right. She is now a MINT patient: acute MI with a haemoglobin below 10 g/dL. The trial favoured the liberal target, short of significance, and 6-month cardiac death was higher in the restrictive arm.' },
          { text: 'Hold at 7 g/dL: the guideline threshold has not changed', feedback: 'The 2023 guideline makes no recommendation in acute MI, and the trial that does exist points the other way.' },
          { text: 'Transfuse only if the pain persists after nitrates', feedback: 'Delays a step the trial applied at randomisation, not after other treatments failed.' },
          { text: 'Give two units and stop regardless of the count', feedback: 'The liberal arm transfused to a target; stopping at a fixed number of units ignores the target.' },
        ],
      },
      {
        prompt: 'One unit has run. What do you measure, and when?',
        choices: [
          { text: 'A haemoglobin after the unit, before deciding on the next one', correct: true, feedback: 'Correct. Single unit, then reassess: the expected rise in a 62 kg woman is about 1.4 g/dL, so one unit may already reach the target.' },
          { text: 'Nothing: the target needs three units in anyone', feedback: 'Three units is a guess. The rise depends on her blood volume.' },
          { text: 'A reticulocyte count', feedback: 'Does not answer whether the next unit is needed.' },
          { text: 'A haemoglobin in 24 hours', feedback: 'Too late to guide the second unit, which is the decision in front of you.' },
        ],
      },
    ],
    takeaway: 'Two units ordered together is the commonest avoidable transfusion. The same patient can need no unit on Tuesday and a liberal target on Thursday: the population changed, not the number.',
    src: ['us-aabb23', 'us-cw', 'us-mint'],
  },
  {
    id: 'case-rbc-when-2', topic: 'rbc-when', title: 'The haemoglobin that did not rise',
    setting: 'A 58-year-old man with alcohol-related cirrhosis, 118 kg, is admitted with melaena. After endoscopic banding the bleeding has stopped. He received two units overnight for a haemoglobin of 6.4 g/dL and the morning count is 7.0 g/dL. The resident asks whether he is haemolysing.',
    steps: [
      {
        prompt: 'Two units raised the haemoglobin by 0.6 g/dL. What is the first explanation to test?',
        data: [
          { label: 'Weight', value: '118 kg' },
          { label: 'Haemoglobin before', value: '6.4 g/dL (64 g/L)', flag: 'low' },
          { label: 'Haemoglobin after 2 units', value: '7.0 g/dL (70 g/L)', flag: 'low' },
          { label: 'Crystalloid overnight', value: '2.5 L' },
        ],
        choices: [
          { text: 'The denominator: 8.3 L of blood volume plus 2.5 L of crystalloid dilutes the same haemoglobin mass', correct: true, feedback: 'Right. Two units carry about 120 g of haemoglobin; spread through 83 dL that is 1.4 g/dL, and the crystalloid takes a further bite. Nothing here needs a haemolysis work-up yet.' },
          { text: 'A delayed haemolytic transfusion reaction', feedback: 'Possible in a transfused patient, but it would come with a positive DAT, a rising LDH and bilirubin; start with the arithmetic.' },
          { text: 'Continued bleeding, so repeat endoscopy now', feedback: 'Worth watching for, but his pulse, pressure and stool have settled, and the maths already explains the figure.' },
          { text: 'Poor-quality units near outdate', feedback: 'Storage age has not explained increments of this kind in the storage trials.' },
        ],
      },
      {
        prompt: 'What is the target haemoglobin now that the bleeding has stopped?',
        data: [
          { label: 'Child-Pugh', value: 'Class B' },
          { label: 'Heart rate', value: '78/min' },
          { label: 'Blood pressure', value: '118/68 mmHg' },
        ],
        choices: [
          { text: 'Transfuse only below 7 g/dL and stop there', correct: true, feedback: 'Correct. Villanueva showed better survival and less rebleeding at a 7 g/dL trigger, with the largest gain in Child-Pugh A and B cirrhosis, because raising the haemoglobin raises portal pressure.' },
          { text: 'Keep the haemoglobin above 9 g/dL for 48 hours after banding', feedback: 'That is the liberal arm: more rebleeding (16% versus 10%) and worse survival.' },
          { text: 'Keep it above 8 g/dL because he has cirrhosis', feedback: 'Cirrhosis is the reason to be more restrictive, not less.' },
          { text: 'Transfuse to a haematocrit of 30%', feedback: 'A target from an era the trials closed.' },
        ],
      },
      {
        prompt: 'His INR is 1.9 and the team wants plasma before a planned central line. What do you advise?',
        data: [
          { label: 'INR', value: '1.9', flag: 'high' },
          { label: 'Platelets', value: '64 x10^9/L (64 000/µL)', flag: 'low' },
          { label: 'Fibrinogen', value: '180 mg/dL' },
        ],
        choices: [
          { text: 'No plasma: in cirrhosis the INR does not predict bleeding, and a compressible-site line needs no correction', correct: true, feedback: 'Right. Haemostasis is rebalanced in liver disease, the INR measures procoagulants only, and plasma adds volume and portal pressure. The plasma topic has the numbers.' },
          { text: 'Two units of plasma to bring the INR below 1.5', feedback: 'Four units barely move an INR below 1.7, and the target itself is not evidence-based.' },
          { text: 'Vitamin K 10 mg and wait 12 hours', feedback: 'Reasonable if he is deficient, but it does not change the line decision and should not delay it.' },
          { text: 'Prothrombin complex concentrate before the line', feedback: 'Concentrate for a procedure that does not bleed, in a patient who is not bleeding, adds thrombotic risk for nothing.' },
        ],
      },
      {
        prompt: 'He asks how long the benefit of the two units will last. What is true?',
        choices: [
          { text: 'Transfused red cells survive for weeks, so the question is whether the bleeding has stopped', correct: true, feedback: 'Correct. Unlike platelets, which last 3-4 days, red cells persist; a falling haemoglobin later means loss or haemolysis, not expiry.' },
          { text: 'The cells last about 5 days, so counts will fall by the weekend', feedback: 'That is the platelet lifespan, not the red cell one.' },
          { text: 'The haemoglobin will keep rising for 72 hours as the cells mature', feedback: 'Transfused cells are mature; there is no late rise.' },
          { text: 'A fall of 1 g/dL a day after transfusion is expected', feedback: 'Not expected: it signals bleeding, haemolysis or dilution and should be investigated.' },
        ],
      },
    ],
    takeaway: 'Before invoking haemolysis for a disappointing increment, divide the transfused haemoglobin mass by the patient\u2019s blood volume. In cirrhosis the ceiling is lower than elsewhere, because transfusion raises portal pressure.',
    src: ['us-villanueva', 'us-circ24', 'us-versiti24'],
  },
];

/* ─────────────────────────── topic 2: platelet thresholds and refractoriness ─────────────────────────── */
const PLT: Topic = {
  id: 'plt-when', name: 'Platelet thresholds and refractoriness', short: 'Platelets', pillar: 'use', hue: 170, icon: 'Zap',
  oneLiner: 'A count below the trigger buys a dose. A dose that does not work asks a different question.',
  bigIdeas: [
    'The 2025 AABB and ICTMG guideline moved almost every number down: 10 x10^9/L for a compressible-site central line, 20 for a lumbar puncture, and no platelets at all for several situations that used to get them.',
    'Dose does not change bleeding. PLADO gave 1.1, 2.2 or 4.4 x10^11 per m2 and found grade 2 or worse bleeding in 71%, 69% and 70%.',
    'Three states are treated by stopping the cause, not by transfusing: thrombotic thrombocytopenic purpura, heparin-induced thrombocytopenia and immune thrombocytopenia.',
    'Refractoriness is a pair of numbers, not one: a poor 1-hour increment points at antibody, a good 1-hour with a poor 24-hour increment points at consumption.',
    'Selected platelets answer only the immune half, and non-immune causes are 60-80% of cases.',
  ],
  tools: ['plt-engine', 'cci-lab', 'hla-selector', 'plado-sim'],
  facts: [
    {
      title: 'The words',
      body: '- Prophylactic transfusion: given for a count, in a patient who is not bleeding.\n- Therapeutic transfusion: given for bleeding, whatever the count.\n- Corrected count increment (CCI): the rise in count corrected for the dose given and the patient\u2019s body surface area.\n- Percent platelet recovery (PPR): the same idea corrected for blood volume instead of surface area.\n- Refractoriness: a repeated response below what the dose should produce.\n- Calculated panel-reactive antibody (cPRA): the share of donors expected to carry at least one antigen this patient has an antibody against.',
      src: ['us-cbs18', 'us-ptr20'],
    },
    {
      title: 'What one dose contains',
      body: '- Apheresis platelets: at least 3.0 x10^11 platelets in 250-300 mL of plasma or additive solution; a measured Canadian unit holds 254-304 x10^9, and pathogen-reduced units 210-276 x10^9.\n- Whole-blood-derived platelets: at least 5.5 x10^10 each; a pool of about six is the therapeutic adult equivalent of one apheresis unit.\n- Transfused platelets live 3-4 days, so prophylaxis is repeated every 1-3 days.',
      src: ['us-circ24', 'us-cbs18'],
    },
    {
      title: 'What one dose should do, and what it does',
      body: 'Arithmetic: 3 x10^11 platelets spread through a 5 L blood volume with about two thirds staying in the circulation gives roughly 40 x10^9/L. The Circular quotes an expected 1-hour increment of 30 000-60 000/µL (30-60 x10^9/L). Canadian Blood Services measures 15-25 x10^9/L in practice in a 70 kg adult, because fever, sepsis and splenomegaly are the rule on a haematology ward, not the exception.',
      src: ['us-circ24', 'us-cbs18'],
    },
    {
      title: '2025 guideline: the strong recommendations',
      body: '- Chemotherapy or allogeneic transplant, not bleeding: transfuse below 10 x10^9/L (10 000/µL).\n- Lumbar puncture: below 20 x10^9/L.\n- Neonate with consumptive thrombocytopenia and no major bleeding: below 25 x10^9/L.\n- Dengue with consumptive thrombocytopenia and no major bleeding: do not transfuse.\nAll four rest on high or moderate-certainty evidence.',
      src: ['us-plt25'], updated: 'Updated 2025',
    },
    {
      title: '2025 guideline: the conditional recommendations',
      body: '- No prophylaxis after autologous transplant or in aplastic anaemia.\n- Consumptive thrombocytopenia in an adult without major bleeding: below 10 x10^9/L.\n- Central venous catheter at a compressible site: below 10 x10^9/L.\n- Interventional radiology: below 20 x10^9/L for low-risk and below 50 x10^9/L for high-risk procedures.\n- Major non-neuraxial surgery: below 50 x10^9/L.\n- Cardiovascular surgery including bypass, normal count, no major haemorrhage: do not transfuse.\n- Non-operative intracranial haemorrhage with a count above 100 x10^9/L, antiplatelet drugs included: do not transfuse.\nAll on low or very low-certainty evidence, all pointing the same way: fewer platelets.',
      src: ['us-plt25'], updated: 'Updated 2025',
    },
    {
      title: 'Why the central line threshold is 10 and not zero',
      body: 'PACER randomised 373 patients with counts of 10-50 x10^9/L to one platelet dose or none before an ultrasound-guided line placed by an experienced operator. Catheter-related grade 2-4 bleeding was 4.8% (9/188) with a dose and 11.9% (22/185) without: no transfusion was inferior, not merely non-inferior. The guideline reads this as a reason to keep a low trigger rather than to abandon prophylaxis.',
      src: ['us-pacer', 'us-plt25'],
    },
    {
      title: 'Platelets for intracranial haemorrhage on antiplatelet drugs do harm',
      body: 'PATCH randomised 190 adults on antiplatelet drugs (73% aspirin) with supratentorial intracerebral haemorrhage and a Glasgow Coma Scale of 8 or more to platelets within 6 hours or standard care. Death or dependence at 3 months was worse with transfusion: adjusted odds ratio 2.05 (1.18-3.56), P=0.011, with serious adverse events in 42% versus 29%. Operative evacuation was not studied and is not covered by the recommendation.',
      src: ['us-patch', 'us-plt25'],
    },
    {
      title: 'Dose: PLADO settled it',
      body: 'PLADO transfused at a morning count of 10 x10^9/L or below, at 1.1, 2.2 or 4.4 x10^11 platelets per m2. WHO grade 2 or worse bleeding occurred in 71%, 69% and 70% of the 1272 transfused patients, and the median 4-hour corrected count increment was 10 000, 10 000 and 11 000. The low-dose arm used fewer total platelets (9.25 versus 19.63 x10^11) but needed more transfusion episodes. Bleeding is not dose-responsive above the trigger.',
      src: ['us-plado'],
    },
    {
      title: 'Where platelets are withheld',
      body: '- Thrombotic thrombocytopenic purpura: contraindicated unless bleeding is life-threatening. Plasma exchange, steroids and caplacizumab are the treatment; a count of 8 x10^9/L is not an indication.\n- Heparin-induced thrombocytopenia: stop heparin, start a non-heparin anticoagulant; platelets only for bleeding or an urgent procedure.\n- Immune thrombocytopenia: steroids, IVIG or a thrombopoietin agonist. For critical bleeding give IVIG and platelets together, since transfused platelets survive minutes alone.\nPost-transfusion purpura belongs to the delayed-reaction topic: there platelets make it worse and IVIG is first line.',
      src: ['us-bsh21', 'us-nice24'],
    },
    {
      title: 'Refractoriness: the definition and the two cut-offs',
      body: 'CCI = (count increment per µL x body surface area in m2) / platelets transfused in units of 10^11. Take the post-transfusion count 10-60 minutes after the dose ends (platelets need about an hour to equilibrate) and again at 18-24 hours.\n- 1-hour CCI below 7500, or PPR below 30%, on two sequential fresh ABO-identical doses: refractory.\n- Most studies use a CCI below 5000 on two sequential transfusions; the Circular quotes a CCI below 5000 at 10 minutes to 1 hour as a marker of an immune state.\n- 24-hour CCI below about 4800 with a good 1-hour value: consumption, not antibody.\n- The 2025 guideline does not cover refractoriness at all: it is an explicit scope exclusion, so these cut-offs come from the transfusion literature and blood-service guidance.',
      src: ['us-cbs18', 'us-ptr20', 'us-ptr22', 'us-circ24', 'us-plt25slides'], varies: true,
    },
    {
      title: 'Immune against non-immune, by share',
      body: 'Non-immune causes account for 60-80% of refractoriness and immune causes for 10-25%. Non-immune list: fever, infection or sepsis, active bleeding, accelerated consumption (DIC, microangiopathy), splenic sequestration, graft-versus-host disease, amphotericin B, vancomycin, antithymocyte globulin, interferons, and stored or poor-quality units. Work-up order: confirm the increments on two fresh ABO-identical doses, treat the obvious consumer, then test for HLA class I antibodies and calculate the cPRA; if that is negative and suspicion persists, test for HPA antibodies.',
      src: ['us-ptr20', 'us-cbs18'],
    },
    {
      title: 'How a selected unit is chosen',
      body: '- Platelet crossmatch: donor platelets against patient serum; results in up to 24 hours and covers both HLA and HPA antibodies, but fails in the highly immunised.\n- HLA match: a donor sharing all four HLA-A and -B antigens ("four of four"), which needs genotyping and a large typed donor pool.\n- Antigen-negative by specificity: units lacking the antigens this patient has antibodies against. This gives the largest donor pool and is now the usual approach; it does not cover HPA antibodies.\n- HPA-typed donors when HPA antibodies are found.\nThe old letter grades (A, BU, B2U, BX, C, D) are obsolete and should not be used.',
      src: ['us-ptr20', 'us-cbs18'],
    },
    {
      title: 'cPRA decides whether selection is worth ordering',
      body: '- Below 20%: a random pool should already contain a compatible unit, so selected units are usually not issued.\n- 20-95%: order HLA-selected or crossmatch-selected apheresis units and expect days while a typed donor is found.\n- Above 95%: few donors are compatible, so permissive mismatches against the weakest antibodies, ranked by mean fluorescence intensity, are the practical answer.\nPrevention beats selection: leukoreduction cut HLA alloimmunisation from 19% to 7%, and alloimmunisation runs at 11% after one pregnancy, 32% after four or more, and 23% in the multiply transfused.',
      src: ['us-cbs18', 'us-ptr20'],
    },
  ],
  traps: [
    'Transfusing platelets for a count of 15 x10^9/L in a febrile neutropenic patient. Fever is no longer a threshold: 10 x10^9/L is.',
    'Giving platelets to "reverse aspirin" before a non-operative intracranial bleed, which PATCH showed doubles the odds of death or dependence.',
    'Calling a patient refractory on one poor increment, or on a count drawn the next morning, without a 10-60 minute count on two fresh ABO-identical doses.',
    'Ordering HLA-selected units for a febrile septic patient with a good 1-hour increment: that pattern is consumption and selection will not change it.',
    'Treating thrombotic thrombocytopenic purpura or heparin-induced thrombocytopenia with platelets because the count looks frightening.',
    'Doubling the dose when the increment disappoints, when PLADO showed bleeding is flat from 1.1 to 4.4 x10^11 per m2.',
  ],
};

const Q_PLT: Question[] = [
  {
    id: 'plt-when-1', topic: 'plt-when',
    stem: 'A 34-year-old man on induction chemotherapy for acute myeloid leukaemia is febrile at 38.4 C, not bleeding, with a platelet count of 14 x10^9/L (14 000/µL). What do the 2025 AABB and ICTMG guidelines support?',
    choices: ['One apheresis dose now, because fever raises the threshold to 20 x10^9/L', 'Two doses now and daily counts', 'No platelets: the threshold is 10 x10^9/L', 'Platelets only if the count falls below 5 x10^9/L', 'A dose before each antibiotic change'],
    answer: 2,
    why: 'The 2025 guideline keeps 10 x10^9/L for patients on chemotherapy or after allogeneic transplant who are not bleeding, as a strong recommendation on moderate-certainty evidence, and fever does not appear as a separate trigger. The 20 x10^9/L answer is the older rule it replaced; a count of 5 x10^9/L has never been a trigger in any trial; two doses contradicts PLADO; and tying transfusion to antibiotic changes has no basis at all.',
    src: ['us-plt25'],
  },
  {
    id: 'plt-when-2', topic: 'plt-when',
    stem: 'A patient with a platelet count of 28 x10^9/L needs an internal jugular central line, placed under ultrasound by an experienced operator. Which statement matches the PACER trial and the 2025 guideline?',
    choices: ['No prophylaxis is needed at any count above 10 x10^9/L when ultrasound is used', 'One dose before the line, since omitting it was inferior in PACER', 'Two doses before the line to reach 50 x10^9/L', 'Prophylaxis only for femoral access', 'Plasma should be given with the platelets if the INR is above 1.5'],
    answer: 1,
    why: 'PACER randomised counts of 10-50 x10^9/L and found catheter-related grade 2-4 bleeding in 4.8% with one dose and 11.9% without, so no transfusion was inferior; the guideline sets the compressible-site trigger at 10 x10^9/L but a count of 28 x10^9/L sits inside the randomised range where one dose reduced bleeding. Reaching 50 x10^9/L is the old target, femoral access was not the distinguishing feature, and plasma for an INR before a compressible-site line has never been shown to reduce bleeding.',
    src: ['us-pacer', 'us-plt25'],
  },
  {
    id: 'plt-when-3', topic: 'plt-when',
    stem: 'A 79-year-old on clopidogrel has a 14 mL spontaneous basal ganglia haemorrhage, Glasgow Coma Scale 13, platelet count 210 x10^9/L. No surgery is planned. The admitting team asks for one platelet dose. What is the evidence-based answer?',
    choices: ['Give one dose to shorten the effect of clopidogrel', 'Give desmopressin and platelets together', 'Give platelets only if the haematoma grows on repeat imaging', 'Do not give platelets: PATCH found worse death or dependence with transfusion', 'Give platelets before any transfer to a neurosurgical unit'],
    answer: 3,
    why: 'PATCH randomised exactly this patient and found an adjusted odds ratio of 2.05 (1.18-3.56) for death or dependence at 3 months in the transfused arm, which is why the 2025 guideline recommends against platelets for non-operative intracranial haemorrhage with a count above 100 x10^9/L, antiplatelet drugs included. Shortening the drug effect was the hypothesis the trial tested and refuted; desmopressin has not been shown to change outcome here; waiting for growth or for transfer simply delays the same harmful intervention.',
    src: ['us-patch', 'us-plt25'],
  },
  {
    id: 'plt-when-4', topic: 'plt-when',
    stem: 'A patient with body surface area 1.8 m2 has a pre-transfusion count of 12 x10^9/L. One hour after a 3.0 x10^11 apheresis dose the count is 19 x10^9/L. What is the corrected count increment and what does it mean?',
    choices: ['4200, consistent with an immune refractory pattern', '7000, an adequate response', '21 000, an adequate response', '4200, which is explained by splenic sequestration alone', '12 600, which needs no further action'],
    answer: 0,
    why: 'The increment is 7 x10^9/L, which is 7000 per µL; multiplied by 1.8 m2 and divided by 3 gives a CCI of 4200, below the 7500 cut-off and below the 5000 figure used by most studies, so an immune cause heads the list once the result repeats on a second fresh ABO-identical dose. The 7000 and 21 000 answers come from forgetting either the body surface area or the dose; splenic sequestration can blunt a 1-hour increment but is a non-immune cause that cannot be assumed from one number.',
    src: ['us-cbs18', 'us-ptr20'],
  },
  {
    id: 'plt-when-5', topic: 'plt-when',
    stem: 'A septic patient on amphotericin B has a 1-hour corrected count increment of 11 000 and a 24-hour increment of 2200 after two consecutive doses. What is the next step?',
    choices: ['Order HLA-selected apheresis platelets', 'Send HLA class I antibody testing and calculate the cPRA before the next dose', 'Treat the sepsis and review the drugs: this is consumption, not antibody', 'Double the platelet dose', 'Switch to whole-blood-derived pooled platelets'],
    answer: 2,
    why: 'An adequate 1-hour increment with a poor 24-hour increment means the platelets arrived and were then consumed, which is the non-immune pattern that covers 60-80% of refractoriness: sepsis, fever, DIC, splenomegaly, amphotericin B and vancomycin. Antibody testing and selected units answer the immune half and will not change this course; doubling the dose contradicts PLADO; and the component type is not the variable.',
    src: ['us-ptr20', 'us-cbs18', 'us-plado'],
  },
  {
    id: 'plt-when-6', topic: 'plt-when',
    stem: 'A woman with four previous pregnancies is refractory with a 1-hour CCI of 3100 on two fresh doses. HLA class I antibodies are present and the cPRA is 92%. What should the blood bank provide?',
    choices: ['Random apheresis units, since a cPRA below 95% predicts compatibility', 'HLA-selected or crossmatch-selected apheresis units, accepting a delay of days', 'Irradiated pooled platelets', 'HPA-1a negative platelets', 'Washed platelets'],
    answer: 1,
    why: 'Between a cPRA of 20% and 95% the answer is HLA-selected or crossmatch-selected apheresis units from typed donors, which usually take days to arrive; below 20% a random pool should already contain a compatible unit, so the first choice inverts the rule. Irradiation prevents graft-versus-host disease and does not improve increments; HPA-1a negative units are for HPA antibodies, which are tested only after a negative HLA screen; and washing removes plasma proteins for allergic reactions, at the cost of platelet loss.',
    src: ['us-cbs18', 'us-ptr20'],
  },
  {
    id: 'plt-when-7', topic: 'plt-when',
    stem: 'A 41-year-old woman has thrombotic thrombocytopenic purpura with a platelet count of 9 x10^9/L, no bleeding, and needs a dialysis catheter for plasma exchange. What is the correct approach to platelets?',
    choices: ['One dose before the line, then exchange', 'Transfuse to above 50 x10^9/L before any central line is placed', 'Place the line without platelets and start exchange', 'Give platelets only after the first exchange', 'Give platelets with intravenous immunoglobulin'],
    answer: 2,
    why: 'Platelet transfusion in thrombotic thrombocytopenic purpura is contraindicated unless bleeding is life-threatening, because transfused platelets feed the microvascular thrombosis, and the catheter can be placed without them while exchange is started without delay. Transfusing before or after the line, or chasing 50 x10^9/L, applies a surgical threshold to a thrombotic disease; IVIG with platelets is the strategy for immune thrombocytopenia with critical bleeding, not for TTP.',
    src: ['us-bsh21', 'us-nice24'],
  },
  {
    id: 'plt-when-8', topic: 'plt-when',
    stem: 'A haematology unit asks whether giving larger prophylactic doses would reduce bleeding and transfusion episodes. What did PLADO show?',
    choices: ['Higher doses reduced grade 2 or worse bleeding from 71% to 55%', 'Bleeding was the same at 1.1, 2.2 and 4.4 x10^11/m2, while low doses meant more episodes and fewer total platelets', 'Lower doses increased mortality', 'Higher doses shortened the time to platelet recovery', 'Dose had no effect on the corrected count increment'],
    answer: 1,
    why: 'PLADO found WHO grade 2 or worse bleeding in 71%, 69% and 70% across the three doses, while the low-dose arm used fewer total platelets (9.25 versus 19.63 x10^11) and more transfusion episodes, which is the basis for one standard dose. There was no bleeding reduction to 55% and no mortality signal; dose does not change marrow recovery; and the increment did rise slightly with dose (median 4-hour CCI 10 000, 10 000 and 11 000), so the last choice is wrong.',
    src: ['us-plado'],
  },
];

const F_PLT: Flashcard[] = [
  { id: 'fc-plt-when-1', topic: 'plt-when', front: 'Corrected count increment formula', back: 'CCI = (count increment per µL x body surface area in m2) / platelets transfused in units of 10^11. Post-count 10-60 minutes after the dose, repeated at 18-24 hours.' },
  { id: 'fc-plt-when-2', topic: 'plt-when', front: 'CCI cut-offs', back: '1-hour CCI below 7500 (many studies use 5000) or PPR below 30% on two sequential fresh ABO-identical doses: refractory. 24-hour CCI below about 4800 with a good 1-hour value: consumption.' },
  { id: 'fc-plt-when-3', topic: 'plt-when', front: 'Immune versus non-immune refractoriness', back: 'Non-immune 60-80%, immune 10-25%. Immune destroys the platelets within the hour; consumption shows up by 24 hours.' },
  { id: 'fc-plt-when-4', topic: 'plt-when', front: '2025 threshold: chemotherapy or allogeneic transplant', back: 'Transfuse below 10 x10^9/L (10 000/µL) when not bleeding. Strong recommendation, moderate certainty. Fever is not a separate trigger.' },
  { id: 'fc-plt-when-5', topic: 'plt-when', front: '2025 threshold: lumbar puncture', back: '20 x10^9/L (strong, moderate certainty), down from 50 in older US practice. UK guidance still uses 40.' },
  { id: 'fc-plt-when-6', topic: 'plt-when', front: '2025 situations with no platelets at all', back: 'Autologous transplant and aplastic anaemia without bleeding; dengue without major bleeding; non-thrombocytopenic cardiac surgery; non-operative intracranial haemorrhage above 100 x10^9/L.' },
  { id: 'fc-plt-when-7', topic: 'plt-when', front: 'PATCH', back: '190 patients on antiplatelet drugs with intracerebral haemorrhage: platelet transfusion gave an adjusted OR of 2.05 (1.18-3.56) for death or dependence at 3 months.' },
  { id: 'fc-plt-when-8', topic: 'plt-when', front: 'PACER', back: '373 patients with counts of 10-50 x10^9/L before a central line: grade 2-4 bleeding 4.8% with one dose, 11.9% without. No transfusion was inferior.' },
  { id: 'fc-plt-when-9', topic: 'plt-when', front: 'Platelet dose and content', back: 'Apheresis unit at least 3.0 x10^11 platelets; whole-blood-derived at least 5.5 x10^10, pooled about six. Expected 1-hour rise 30-60 x10^9/L, measured 15-25 x10^9/L in practice.' },
  { id: 'fc-plt-when-10', topic: 'plt-when', front: 'cPRA and selection', back: 'Below 20%: random units suffice. 20-95%: HLA- or crossmatch-selected units, days of delay. Above 95%: permissive mismatches against the weakest antibodies.' },
  { id: 'fc-plt-when-11', topic: 'plt-when', front: 'Preventing alloimmunisation', back: 'Leukoreduction cut HLA alloimmunisation from 19% to 7%. Risk is 11% after one pregnancy, 32% after four or more, 23% in the multiply transfused.' },
];

const C_PLT: CaseFile[] = [
  {
    id: 'case-plt-when-1', topic: 'plt-when', title: 'The count that will not rise',
    setting: 'A 44-year-old woman with acute myeloid leukaemia, day 14 of induction, three previous pregnancies. She has had platelets on five of the last eight days and the morning count is 6 x10^9/L with petechiae on her shins.',
    steps: [
      {
        prompt: 'An apheresis dose runs. One hour afterwards the count is 9 x10^9/L. Body surface area 1.7 m2, dose 3.1 x10^11. What is the first thing to establish?',
        data: [
          { label: 'Pre-transfusion count', value: '6 x10^9/L (6000/µL)', flag: 'low' },
          { label: 'One-hour count', value: '9 x10^9/L (9000/µL)', flag: 'low' },
          { label: 'Temperature', value: '36.8 C' },
          { label: 'Dose on the bag', value: '3.1 x10^11' },
        ],
        choices: [
          { text: 'The corrected count increment, and whether it repeats on a second fresh ABO-identical dose', correct: true, feedback: 'Right. The CCI is 3000 x 1.7 / 3.1 = about 1645, far below 7500, but refractoriness is defined on two sequential fresh ABO-identical transfusions.' },
          { text: 'Whether she needs irradiated units', feedback: 'Irradiation prevents transfusion-associated graft-versus-host disease; it has nothing to do with the increment.' },
          { text: 'Her HLA type, ordered now', feedback: 'Typing may come, but only after the increments are confirmed and the obvious non-immune causes are excluded.' },
          { text: 'Whether the platelets were ABO-identical', feedback: 'A fair question and part of a repeat dose, but on its own it does not answer whether she is refractory.' },
        ],
      },
      {
        prompt: 'A second fresh ABO-identical dose gives a 1-hour CCI of 1900 and a 24-hour CCI of 900. She is afebrile, has no splenomegaly, no DIC and takes no amphotericin. What now?',
        data: [
          { label: '1-hour CCI, dose 1', value: '1645', flag: 'low' },
          { label: '1-hour CCI, dose 2', value: '1900', flag: 'low' },
          { label: '24-hour CCI', value: '900', flag: 'low' },
          { label: 'Fibrinogen', value: '310 mg/dL' },
        ],
        choices: [
          { text: 'Test for HLA class I antibodies and calculate the cPRA', correct: true, feedback: 'Correct. Both increments are poor with no consumer in sight, and three pregnancies put her alloimmunisation risk around 23-32%. HLA class I antibodies and the cPRA come first; HPA testing follows a negative screen.' },
          { text: 'Give two doses at a time from now on', feedback: 'Doubling the dose does not overcome antibody, and PLADO showed bleeding is flat across a fourfold dose range.' },
          { text: 'Start tranexamic acid and stop transfusing', feedback: 'Antifibrinolytics have a role in mucosal bleeding but do not replace the diagnostic step in front of you.' },
          { text: 'Assume sepsis and start broad antibiotics', feedback: 'She is afebrile with no focus; inventing a consumer to explain an immune pattern delays the right test.' },
        ],
      },
      {
        prompt: 'HLA class I antibodies are present with a cPRA of 88%. What should be ordered, and what should the team expect?',
        data: [
          { label: 'cPRA', value: '88%', flag: 'high' },
          { label: 'HPA antibodies', value: 'Not detected' },
          { label: 'Platelet count', value: '7 x10^9/L (7000/µL)', flag: 'low' },
        ],
        choices: [
          { text: 'HLA-selected or crossmatch-selected apheresis units, with days of delay before the first arrives', correct: true, feedback: 'Right. Between 20% and 95% selection is worth ordering, and the units come from typed apheresis donors, so plan cover for the interval.' },
          { text: 'Random units, since her cPRA is below 95%', feedback: 'Below 20% is the figure at which random units suffice; 88% means most donors carry a target antigen.' },
          { text: 'HPA-selected units', feedback: 'HPA antibodies were not detected, and HPA selection does not address HLA antibodies.' },
          { text: 'Plasma exchange to remove the antibodies', feedback: 'Not a recognised treatment for platelet refractoriness; the apheresis topic covers where exchange does apply.' },
        ],
      },
      {
        prompt: 'While the selected units are sourced she has epistaxis that packs control, with a count of 5 x10^9/L. What is reasonable in the interval?',
        choices: [
          { text: 'Keep transfusing random units for bleeding, since a poor increment still beats none', correct: true, feedback: 'Correct. In a refractory patient who is bleeding, transfusion is therapeutic rather than prophylactic: even a short-lived rise supports haemostasis while selected units are found.' },
          { text: 'Stop all platelets until selected units arrive', feedback: 'Withholding platelets from a bleeding refractory patient is the one place the increment stops mattering.' },
          { text: 'Give one dose a day at a fixed time regardless of bleeding', feedback: 'A ritual rather than a plan; prophylaxis in a refractory patient has not been shown to help.' },
          { text: 'Switch to pooled whole-blood-derived platelets, which are less immunogenic', feedback: 'Pooled units expose her to more donors, not fewer; leukoreduction, not the component type, is what reduces alloimmunisation.' },
        ],
      },
      {
        prompt: 'Her sister asks how this could have been prevented. What is true?',
        choices: [
          { text: 'Universal leukoreduction cut HLA alloimmunisation from 19% to 7%, but pregnancy sensitises independently of transfusion', correct: true, feedback: 'Right. Leukoreduction is the single measure with a measured effect, and her three pregnancies carried a risk no transfusion policy could remove.' },
          { text: 'Irradiating every unit would have prevented it', feedback: 'Irradiation prevents graft-versus-host disease, not alloimmunisation.' },
          { text: 'Using only male donors would have prevented it', feedback: 'Male-predominant plasma reduces TRALI risk, not recipient alloimmunisation.' },
          { text: 'Nothing: alloimmunisation is unavoidable', feedback: 'Too fatalistic: leukoreduction halves it, which is why it is universal in the US, Canada and the UK.' },
        ],
      },
    ],
    takeaway: 'Refractoriness is diagnosed on two increments, not one, and the 1-hour and 24-hour pair separates antibody from consumption before a single selected unit is ordered.',
    src: ['us-cbs18', 'us-ptr20', 'us-plado'],
  },
  {
    id: 'case-plt-when-2', topic: 'plt-when', title: 'A lumbar puncture in a 7-year-old',
    setting: 'A 7-year-old girl, 24 kg, with B-cell acute lymphoblastic leukaemia is due an intrathecal methotrexate dose. She is well, afebrile and not bleeding. The morning platelet count is 24 x10^9/L and the ward protocol, written in 2014, says to transfuse below 50 x10^9/L before any lumbar puncture.',
    steps: [
      {
        prompt: 'What does the current guideline say about her count?',
        data: [
          { label: 'Platelets', value: '24 x10^9/L (24 000/µL)', flag: 'low' },
          { label: 'Weight', value: '24 kg' },
          { label: 'Temperature', value: '36.9 C' },
          { label: 'INR', value: '1.1' },
        ],
        choices: [
          { text: 'Proceed: the 2025 threshold for lumbar puncture is 20 x10^9/L', correct: true, feedback: 'Right. The 2025 AABB and ICTMG guideline sets 20 x10^9/L as a strong recommendation on moderate-certainty evidence, so 24 x10^9/L needs no dose.' },
          { text: 'Transfuse to above 50 x10^9/L as the protocol says', feedback: 'That is the number the 2025 guideline replaced; following it exposes her to a transfusion with no measured benefit.' },
          { text: 'Transfuse to above 40 x10^9/L as UK guidance suggests', feedback: 'BSH does use 40 x10^9/L, which is a real difference worth knowing, but in a US unit the 2025 guideline governs and her count clears it either way.' },
          { text: 'Postpone the procedure until the count recovers', feedback: 'Delaying intrathecal therapy for a count above the threshold risks the leukaemia, not the spine.' },
        ],
      },
      {
        prompt: 'The following month her count before the next dose is 12 x10^9/L. What is the dose, and when should it run?',
        data: [
          { label: 'Platelets', value: '12 x10^9/L (12 000/µL)', flag: 'low' },
          { label: 'Weight', value: '24 kg' },
          { label: 'Blood volume estimate', value: '1.8 L' },
        ],
        choices: [
          { text: '10-15 mL/kg, timed so a count can be taken before the needle goes in', correct: true, feedback: 'Correct. A paediatric dose is 5-10 mL/kg by the Circular, commonly 10-15 mL/kg in practice, and the point of timing it close to the procedure is that a post-dose count confirms the threshold was reached.' },
          { text: 'One adult apheresis unit the night before', feedback: 'Transfused platelets live 3-4 days but the increment peaks within the hour; a dose the night before wastes most of the rise and may still leave her below 20 x10^9/L at the needle.' },
          { text: 'Two adult units to be safe', feedback: 'In a 24 kg child that is a large volume for no benefit, and PLADO showed bleeding does not fall with dose.' },
          { text: 'No dose: the count is close enough to 20 x10^9/L', feedback: 'Twelve is below the threshold, and a traumatic tap in a child with circulating blasts can seed the central nervous system.' },
        ],
      },
      {
        prompt: 'In her 1.8 L blood volume, what rise should one 3 x10^11 dose produce, and why does it matter here?',
        data: [
          { label: 'Dose', value: '3 x10^11 platelets' },
          { label: 'Blood volume', value: '1.8 L' },
        ],
        choices: [
          { text: 'About 110 x10^9/L: a child gains far more from the same dose than an adult', correct: true, feedback: 'Right. The dose divided by the blood volume, with two thirds staying in circulation, gives about 110 x10^9/L: the reason paediatric dosing is by mL/kg rather than by units.' },
          { text: 'About 40 x10^9/L, the same as in an adult', feedback: 'That is the adult figure for a 5 L volume; the same platelets in 1.8 L go much further.' },
          { text: 'About 15 x10^9/L, because children consume platelets faster', feedback: 'There is no such paediatric penalty; this is arithmetic, not physiology.' },
          { text: 'It cannot be predicted in children', feedback: 'It can: increment equals dose over blood volume, corrected for splenic pooling.' },
        ],
      },
      {
        prompt: 'A nurse asks why the ward protocol still says 50 x10^9/L. What is the right response?',
        choices: [
          { text: 'Have the protocol updated to the 2025 thresholds, naming the guideline and the date', correct: true, feedback: 'Correct. The numbers moved in May 2025, and a 2014 protocol will keep generating unnecessary transfusions until it is rewritten.' },
          { text: 'Follow the protocol: local policy outranks a guideline', feedback: 'Local policy should implement current evidence, and an out-of-date number is not protected by being local.' },
          { text: 'Use 50 x10^9/L for children and 20 x10^9/L for adults', feedback: 'The guideline makes no such split for lumbar puncture; its separate paediatric recommendation is the neonatal one at 25 x10^9/L.' },
          { text: 'Ask the proceduralist to decide each time', feedback: 'Case-by-case guessing is what a threshold exists to prevent.' },
        ],
      },
    ],
    takeaway: 'Thresholds are only as current as the protocol that carries them. In children the same dose gives a much larger increment, so dose by mL/kg and count before the needle.',
    src: ['us-plt25', 'us-circ24', 'us-bsh21'],
  },
];

/* ─────────────────────────── topic 3: plasma, factor concentrates and when not to ─────────────────────────── */
const PLASMA: Topic = {
  id: 'plasma-when', name: 'Plasma, factor concentrates and when not to', short: 'Plasma', pillar: 'use', hue: 140, icon: 'Droplets',
  oneLiner: 'The INR is a reciprocal curve, so the same bag of plasma does almost nothing at 1.5 and a great deal at 6.',
  bigIdeas: [
    'Factor activity and INR are reciprocally related: activity in percent multiplied by INR is roughly 100, so the whole dynamic range of plasma therapy sits above an INR of about 2.',
    'A mildly raised INR neither predicts procedural bleeding nor responds to plasma: given at an INR of 1.3-1.5, plasma moved the median INR by 0.15 and normalised it in 15%.',
    'Concentrates beat plasma for warfarin: 4F-PCC brought the INR to 1.3 or below in 62.2% against 9.6%, in 99 mL instead of 814 mL.',
    'Liver disease rebalances haemostasis. The INR measures procoagulants only, so it reads abnormal in a patient who is not bleeding and may be thrombotic.',
    'Plasma is a last resort for a single-factor deficiency: use it when no concentrate exists, as in factor V.',
  ],
  tools: ['inr-curve', 'pcc-dose', 'procedure-check', 'plasma-audit'],
  facts: [
    {
      title: 'The words',
      body: '- INR: the prothrombin time ratio raised to the reagent\u2019s international sensitivity index, calibrated for vitamin K antagonists and for nothing else.\n- Rebalanced haemostasis: in liver disease, procoagulant and anticoagulant factors fall together, so a long INR does not mean a bleeding tendency.\n- Reversal: restoring factor activity, by giving the missing factors (concentrate or plasma) or by letting the liver remake them (vitamin K).\n- 4F-PCC: a concentrate of factors II, VII, IX and X with proteins C and S, dosed in units of factor IX.\n- Cryoprecipitate: the cold-insoluble fraction of plasma, at least 150 mg of fibrinogen and 80 IU of factor VIII per unit.',
      src: ['us-kcentra', 'us-circ24', 'us-versiti24'],
    },
    {
      title: 'What the INR is actually telling you',
      body: 'In patients on vitamin K antagonists, measured activity falls roughly as the reciprocal of the INR: factor II was about 50% at an INR of 1.6-2.0, 33% at 2.1-3.0 and 22% at 3.1-3.5, and at an INR of 3.6 or more most specimens had all four vitamin K-dependent factors below 30%. Factor X runs lower at the same INR (23% at 1.6-2.5, 13% at 2.6-3.5). Haemostasis needs roughly 30% of most factors, which is why an INR of 1.5 is rarely a bleeding risk.',
      src: ['us-cap11'],
    },
    {
      title: 'Plasma does not correct a mildly raised INR',
      body: 'Given to critically ill children for an INR of 1.3-1.5 at a median of 11 mL/kg, plasma moved the median INR from 1.30 to 1.40 (P=0.42), normalised it in 15.4% and changed it by a median of 0.15. In adults on warfarin given weight-based plasma, only 9.6% reached an INR of 1.3 or below 30 minutes after the infusion. Blood-centre guidance states plainly that "plasma therapy is not indicated for a mildly elevated INR value".',
      src: ['us-soundar', 'us-sarode', 'us-versiti24'],
    },
    {
      title: 'Dose, and what a dose buys',
      body: '- Adults: 10-20 mL/kg raises coagulation factor levels by about 30-40%; the Circular quotes 10-15 mL/kg for a 15-20% rise assuming ideal recovery.\n- One unit of plasma is about 250 mL, so an adult dose is 3-5 units: never "two units" by habit.\n- Arithmetic: 15 mL/kg into a plasma volume of about 49 mL/kg (70 mL/kg blood volume at a haematocrit of 0.30) can at best lift a 30% level to 46%, because the transfused plasma is itself only 100%.\n- Volume load: 1000 mL is about 20% of an adult blood volume. Transfusion-associated circulatory overload is the commonest harm of plasma.',
      src: ['us-versiti24', 'us-circ24', 'us-sarode'],
    },
    {
      title: 'Warfarin reversal with major bleeding: concentrate first',
      body: 'Sarode randomised 216 patients on vitamin K antagonists with major bleeding to 4F-PCC or weight-based plasma. Haemostatic efficacy was 72.4% versus 65.4% (difference 7.1%, -5.8 to 19.9: non-inferior), while rapid INR reduction to 1.3 or below was 62.2% versus 9.6% (difference 52.6%, 39.4-65.9: superior). Median volume was 99.4 mL against 813.5 mL and median infusion time 17 against 148 minutes; fluid-overload events were 4.9% versus 12.8%.',
      src: ['us-sarode'],
    },
    {
      title: '4F-PCC dosing and the two caps',
      body: 'Kcentra is dosed on the pre-treatment INR in units of factor IX per kg: 25 units/kg for an INR of 2 to below 4 (maximum 2500 units), 35 units/kg for 4 to 6 (maximum 3500) and 50 units/kg above 6 (maximum 5000). Dose on actual body weight up to but not exceeding 100 kg, so a 120 kg patient is dosed as 100 kg and may then also hit the band cap. Infuse at 0.12 mL/kg/min (about 3 units/kg/min), to a maximum of 8.4 mL/min.',
      src: ['us-kcentra'],
    },
    {
      title: 'Vitamin K is not optional',
      body: 'The Kcentra label directs that vitamin K be given concurrently, because the concentrate lasts hours and the vitamin K antagonist lasts days: without it the INR rebounds. In the trial that led to approval, 5-10 mg was given intravenously in both arms. Vitamin K alone, without a concentrate, is the right answer for a raised INR with no bleeding and no procedure.',
      src: ['us-kcentra', 'us-sarode', 'us-cw'],
    },
    {
      title: 'Cardiac surgery: FARES-II changed the default',
      body: 'FARES-II randomised 420 cardiac surgery patients bleeding from coagulation factor deficiency to 4F-PCC (1500 or 2000 IU by weight) or frozen plasma (3 or 4 units). Freedom from further haemostatic intervention within 24 hours was 77.9% with concentrate against 60.4% with plasma, a relative risk of haemostatic failure of 0.56 (0.41-0.75), P<0.001. Concentrate is now a first-line option for factor replacement in bleeding after bypass.',
      src: ['us-fares2'], updated: 'Updated 2025',
    },
    {
      title: 'Fibrinogen: concentrate and cryoprecipitate are interchangeable',
      body: 'FIBRES randomised 735 patients bleeding after bypass with hypofibrinogenaemia to fibrinogen concentrate (median 4 g) or cryoprecipitate (median 10 units, about 4 g of fibrinogen). Components transfused in 24 hours were 16.3 against 17.0 units, ratio 0.96 with a non-inferiority margin of 1.2. Treat a fibrinogen below about 150 mg/dL (1.5 g/L) in a bleeding patient; cryoprecipitate carries at least 150 mg per unit and 60-100 mg/dL is the expected rise from a paediatric dose.',
      src: ['us-fibres', 'us-circ24'],
    },
    {
      title: 'Procedures: the question is the procedure, not the number',
      body: '- Compressible-site central line, paracentesis, diagnostic endoscopy, bronchoalveolar lavage: no INR threshold. Correcting the INR has never been shown to reduce bleeding at these sites.\n- Liver biopsy, transbronchial biopsy, major surgery: correct an INR at or above about 1.8 and a fibrinogen below 150 mg/dL if bleeding, with platelets at or above 50 x10^9/L.\n- Neuraxial and posterior-segment eye surgery: the tightest numbers, platelets 100 x10^9/L and INR below 1.5, on consensus rather than trials.\n- Cirrhosis: the INR does not predict bleeding, and plasma raises portal pressure as well as volume.',
      src: ['us-versiti24', 'us-plt25', 'us-bsh21'], varies: true,
    },
    {
      title: 'Factor V: the deficiency that still needs plasma',
      body: 'No factor V concentrate is FDA-approved, so congenital factor V deficiency is treated with plasma, about 15-20 mL/kg daily, aiming to hold factor V above 20%; its half-life is 12-36 hours. Platelets carry factor Va and are used instead in platelet-type deficiency or where an inhibitor has formed, at about 1 unit per 10 kg. Combined factor V and VIII deficiency needs plasma plus a factor VIII product.',
      src: ['us-fv'],
    },
    {
      title: 'Factor XIII: a concentrate, not plasma',
      body: 'Congenital factor XIII deficiency is treated with factor XIII concentrate at 40 IU/kg every 28 days, adjusted by 5 IU/kg steps to hold a trough activity of 5-20%, infused at no more than 4 mL/min. Factor XIII is missed by the PT and the aPTT: delayed bleeding after a normal screen, or poor wound healing, is what prompts the assay.',
      src: ['us-corifact'],
    },
    {
      title: 'Direct oral anticoagulants in one line',
      body: 'Plasma does not reverse a direct oral anticoagulant. Idarucizumab reverses dabigatran; andexanet alfa reverses apixaban and rivaroxaban, and in ANNEXA-I (n=530, intracerebral haemorrhage) gave haemostatic efficacy of 67.0% against 53.1% for usual care, which was mostly PCC, with thrombotic events in 10.3% against 5.6%. Drug choice, dosing and the assays belong to the anticoagulation site; what belongs here is that neither plasma nor cryoprecipitate has a role.',
      src: ['us-annexa1'], updated: 'Updated 2024',
    },
    {
      title: 'Where plasma is simply the wrong product',
      body: '- Volume expansion or nutritional support: explicitly not an indication.\n- A raised INR with no bleeding and no procedure: vitamin K, not plasma.\n- Warfarin reversal without severe bleeding: vitamin K, and 4F-PCC when the procedure cannot wait.\n- An isolated prolonged aPTT with no bleeding: investigate it; a lupus anticoagulant needs no plasma.\n- A single-factor deficiency with a licensed concentrate: give the concentrate.\n- Thrombotic thrombocytopenic purpura is the exception where plasma is the treatment, as the replacement fluid for exchange: the apheresis topic owns it.',
      src: ['us-versiti24', 'us-cw'],
    },
  ],
  traps: [
    'Ordering two units of plasma. An adult dose is 10-20 mL/kg, which is 3-5 units; two units is a volume load with almost no factor effect.',
    'Chasing an INR of 1.5 before a procedure that does not bleed, and giving a litre of plasma to move the number by 0.2.',
    'Giving 4F-PCC without vitamin K, so the INR rebounds when the concentrate clears.',
    'Dosing 4F-PCC on the true weight of a 130 kg patient: the label caps the dosing weight at 100 kg and caps each INR band as well.',
    'Treating the INR of cirrhosis as a bleeding risk, when the same patient may be thrombotic and plasma raises portal pressure.',
    'Reaching for plasma to reverse a direct oral anticoagulant: it does nothing, and the specific agents or PCC are what act.',
  ],
};

const Q_PLASMA: Question[] = [
  {
    id: 'plasma-when-1', topic: 'plasma-when',
    stem: 'A 70 kg patient with an INR of 1.6 and no bleeding is listed for an ultrasound-guided internal jugular line. The team asks for four units of plasma to "cover" the INR. What should you expect from that plasma?',
    choices: ['The INR will fall by roughly 0.2, with about a litre of volume given', 'The INR will fall to about 1.0', 'The INR will not change at all', 'The INR will fall below 1.3 in most patients', 'The effect cannot be estimated'],
    answer: 0,
    why: 'At an INR of 1.6 the factor activity is already about 60%, and a litre of plasma (about 14 mL/kg) can only dilute that towards the donor level of 100%, so the modelled fall is about 0.2 and measured studies show even less: a median change of 0.15 at an INR of 1.3-1.5 and only 9.6% of warfarin patients reaching 1.3 or below. Reaching 1.0 is impossible, "no change at all" overstates it, and the effect is entirely estimable from the plasma volume.',
    src: ['us-soundar', 'us-sarode', 'us-cap11'],
  },
  {
    id: 'plasma-when-2', topic: 'plasma-when',
    stem: 'A 130 kg man on warfarin presents with a large intracerebral haemorrhage. The INR is 4.8. What is the correct 4F-PCC dose by the US label?',
    choices: ['35 units/kg of the true 130 kg weight = 4550 units', '25 units/kg of 130 kg = 3250 units', '50 units/kg of 100 kg = 5000 units', '35 units/kg of 100 kg = 3500 units', '2000 units as a fixed dose'],
    answer: 3,
    why: 'An INR of 4 to 6 is the 35 units/kg band, dosing weight is capped at 100 kg, and that band is also capped at 3500 units, so 3500 units is both the weight-capped and the band-capped answer. Using the true weight ignores the 100 kg cap; 50 units/kg belongs to an INR above 6; 25 units/kg belongs to an INR of 2 to below 4; and fixed dosing, although used in some protocols, is not what the label states.',
    src: ['us-kcentra'],
  },
  {
    id: 'plasma-when-3', topic: 'plasma-when',
    stem: 'Which outcome did 4F-PCC achieve against plasma in the randomised trial of vitamin K antagonist reversal for major bleeding?',
    choices: ['Superior haemostatic efficacy at 24 hours', 'Superior rapid INR reduction and non-inferior haemostatic efficacy', 'Lower mortality at 30 days', 'Fewer thromboembolic events', 'No advantage beyond the convenience of storage and rapid administration'],
    answer: 1,
    why: 'Sarode reported haemostatic efficacy of 72.4% versus 65.4%, a difference of 7.1% (-5.8 to 19.9) which met non-inferiority but not superiority, while INR reduction to 1.3 or below at 30 minutes was 62.2% versus 9.6%, a difference of 52.6% (39.4-65.9) which was superior. Mortality was not the endpoint, thromboembolic events were similar at 7.8% against 6.4%, and the advantage is more than convenience: fluid-overload events were 4.9% against 12.8%.',
    src: ['us-sarode'],
  },
  {
    id: 'plasma-when-4', topic: 'plasma-when',
    stem: 'A patient bleeding after cardiopulmonary bypass has a fibrinogen of 120 mg/dL (1.2 g/L). The blood bank offers fibrinogen concentrate or cryoprecipitate. What does FIBRES support?',
    choices: ['Cryoprecipitate, which gives a larger fibrinogen rise per gram', 'Neither: fibrinogen below 150 mg/dL needs no treatment in this setting', 'Concentrate only, since cryoprecipitate is no longer licensed', 'Plasma first, with cryoprecipitate reserved for failure', 'Either: concentrate was non-inferior to cryoprecipitate for 24-hour component use'],
    answer: 4,
    why: 'FIBRES compared a median of 4 g of fibrinogen concentrate with a median of 10 units of cryoprecipitate, which contain about the same fibrinogen, and found 16.3 against 17.0 components transfused in 24 hours, a ratio of 0.96 within a non-inferiority margin of 1.2. Cryoprecipitate remains licensed and gives no larger rise per gram; plasma is a poor fibrinogen source at tolerable volumes; and a bleeding patient below 150 mg/dL is exactly who is treated.',
    src: ['us-fibres', 'us-circ24'],
  },
  {
    id: 'plasma-when-5', topic: 'plasma-when',
    stem: 'A 54-year-old with decompensated cirrhosis has an INR of 2.2, platelets of 48 x10^9/L and tense ascites needing paracentesis. She is not bleeding. What is the correct preparation?',
    choices: ['Plasma 15 mL/kg before the tap', 'Prothrombin complex concentrate before the tap', 'Proceed with no component support', 'Platelets to above 50 x10^9/L first', 'Vitamin K 10 mg intravenously and delay 24 hours'],
    answer: 2,
    why: 'Paracentesis in cirrhosis has no INR threshold: haemostasis is rebalanced, the INR measures procoagulants only, and plasma adds volume and portal pressure without reducing bleeding. The 2025 platelet threshold for a low-risk procedure is 20 x10^9/L, so her count of 48 x10^9/L also needs nothing. Concentrate adds thrombotic risk in a patient who is not bleeding, and delaying a tense ascitic tap for vitamin K treats a laboratory value rather than the patient.',
    src: ['us-versiti24', 'us-plt25', 'us-soundar'],
  },
  {
    id: 'plasma-when-6', topic: 'plasma-when',
    stem: 'A 3-year-old with congenital factor V deficiency and a bleeding tongue laceration needs replacement. What is correct?',
    choices: ['Factor V concentrate 40 IU/kg', '4F-PCC, which contains factor V', 'Cryoprecipitate, which is rich in factor V', 'Plasma 15-20 mL/kg, aiming to hold factor V above 20%', 'Recombinant factor VIIa as the first-line replacement product'],
    answer: 3,
    why: 'There is no FDA-approved factor V concentrate, so plasma at about 15-20 mL/kg with a target above 20% is the treatment, and platelets are an alternative source of factor Va. Cryoprecipitate carries fibrinogen, factor VIII, von Willebrand factor and factor XIII, not factor V; 4F-PCC contains factors II, VII, IX and X; and recombinant factor VIIa is reserved for inhibitors rather than used first line.',
    src: ['us-fv', 'us-circ24'],
  },
  {
    id: 'plasma-when-7', topic: 'plasma-when',
    stem: 'A patient on apixaban has an intracerebral haemorrhage. The resident orders four units of plasma. What is the correct response?',
    choices: ['Plasma is a reasonable holding measure while andexanet alfa is being sourced from the pharmacy', 'Plasma does not reverse a factor Xa inhibitor; andexanet or PCC is what acts', 'Plasma works but needs 30 mL/kg to be effective', 'Cryoprecipitate should be given instead of plasma', 'Vitamin K 10 mg reverses apixaban within an hour'],
    answer: 1,
    why: 'Plasma contains the same factors the drug is inhibiting, so it does not reverse a direct oral anticoagulant at any dose; ANNEXA-I compared andexanet with usual care, which was PCC in 85.5% of the control arm, and found haemostatic efficacy of 67.0% against 53.1%. Cryoprecipitate replaces fibrinogen and has no role here, and vitamin K acts on the vitamin K-dependent factors a direct inhibitor does not touch.',
    src: ['us-annexa1', 'us-versiti24'],
  },
  {
    id: 'plasma-when-8', topic: 'plasma-when',
    stem: 'An 82-year-old on warfarin for atrial fibrillation has an INR of 6.5 found on a routine check. She has no bleeding and no planned procedure. What should be given?',
    choices: ['4F-PCC 50 units/kg', 'Plasma 15 mL/kg', 'Vitamin K, with the dose and route by local protocol, and no blood product', 'Nothing at all for now, with a repeat INR in 24 hours unless the value exceeds 9', 'Cryoprecipitate'],
    answer: 2,
    why: 'Without bleeding and without a procedure, the answer is to withhold the anticoagulant and give vitamin K: AABB Choosing Wisely states that blood products should not be used routinely to reverse warfarin, and that concentrate or plasma is for serious bleeding or emergency surgery. Concentrate carries thrombotic risk and is for bleeding; plasma is both ineffective and a volume load; waiting for an INR of 9 is not a recognised rule; and cryoprecipitate contains no vitamin K-dependent factors.',
    src: ['us-cw', 'us-kcentra', 'us-versiti24'],
  },
];

const F_PLASMA: Flashcard[] = [
  { id: 'fc-plasma-when-1', topic: 'plasma-when', front: 'Factor activity against INR', back: 'Roughly reciprocal: activity (%) x INR is about 100. Measured factor II was 50% at INR 1.6-2.0, 33% at 2.1-3.0, 22% at 3.1-3.5; at INR 3.6 or more most factors are below 30%.' },
  { id: 'fc-plasma-when-2', topic: 'plasma-when', front: 'Adult plasma dose', back: '10-20 mL/kg, which is 3-5 units of about 250 mL, for a 30-40% rise in factor levels. The Circular quotes 10-15 mL/kg for a 15-20% rise.' },
  { id: 'fc-plasma-when-3', topic: 'plasma-when', front: 'Does plasma correct a mild INR?', back: 'No. At an INR of 1.3-1.5 the median change was 0.15 and 15.4% normalised; in warfarin reversal only 9.6% of plasma patients reached an INR of 1.3 or below.' },
  { id: 'fc-plasma-when-4', topic: 'plasma-when', front: '4F-PCC dose bands (Kcentra)', back: 'INR 2 to <4: 25 units/kg, max 2500. INR 4-6: 35 units/kg, max 3500. INR >6: 50 units/kg, max 5000. Dosing weight capped at 100 kg; give vitamin K concurrently.' },
  { id: 'fc-plasma-when-5', topic: 'plasma-when', front: 'Sarode 2013 headline', back: 'INR to 1.3 or below at 30 minutes: 62.2% with 4F-PCC versus 9.6% with plasma; haemostatic efficacy 72.4% versus 65.4% (non-inferior); 99 mL versus 814 mL infused.' },
  { id: 'fc-plasma-when-6', topic: 'plasma-when', front: 'FARES-II', back: '420 bleeding cardiac surgery patients: no further haemostatic intervention in 77.9% with 4F-PCC versus 60.4% with frozen plasma; RR of failure 0.56 (0.41-0.75).' },
  { id: 'fc-plasma-when-7', topic: 'plasma-when', front: 'Cryoprecipitate content and trigger', back: 'At least 150 mg fibrinogen and 80 IU factor VIII per unit. Treat a fibrinogen below about 150 mg/dL in a bleeding patient; FIBRES showed concentrate is non-inferior.' },
  { id: 'fc-plasma-when-8', topic: 'plasma-when', front: 'Rebalanced haemostasis', back: 'In liver disease procoagulants and anticoagulants fall together, so a long INR neither predicts bleeding nor calls for plasma.' },
  { id: 'fc-plasma-when-9', topic: 'plasma-when', front: 'Congenital factor V deficiency', back: 'No licensed concentrate: plasma 15-20 mL/kg daily, target above 20%, half-life 12-36 hours. Platelets supply factor Va when plasma fails or an inhibitor is present.' },
  { id: 'fc-plasma-when-10', topic: 'plasma-when', front: 'Congenital factor XIII deficiency', back: 'Factor XIII concentrate 40 IU/kg every 28 days, adjusted in 5 IU/kg steps to a trough activity of 5-20%. PT and aPTT are normal.' },
  { id: 'fc-plasma-when-11', topic: 'plasma-when', front: 'Plasma: not indications', back: 'Volume expansion, nutrition, a raised INR without bleeding or a procedure, warfarin reversal without severe bleeding, an isolated raised aPTT, and any single-factor deficiency with a licensed concentrate.' },
];

const C_PLASMA: CaseFile[] = [
  {
    id: 'case-plasma-when-1', topic: 'plasma-when', title: 'An INR of 5.9 at 2 a.m.',
    setting: 'A 78-year-old woman, 62 kg, on warfarin for a mechanical mitral valve, arrives with a right-sided weakness and a 22 mL left putaminal haemorrhage on CT. The INR is 5.9 and she last took warfarin this morning.',
    steps: [
      {
        prompt: 'What do you give first, and in what order?',
        data: [
          { label: 'INR', value: '5.9', flag: 'high' },
          { label: 'Weight', value: '62 kg' },
          { label: 'Blood pressure', value: '186/98 mmHg', flag: 'high' },
          { label: 'Platelets', value: '244 x10^9/L' },
        ],
        choices: [
          { text: '4F-PCC 35 units/kg with vitamin K, started before any transfer', correct: true, feedback: 'Right. An INR of 4 to 6 is the 35 units/kg band, which is 2170 units at 62 kg, under the 3500 cap. Vitamin K goes with it because the concentrate lasts hours and warfarin lasts days.' },
          { text: 'Plasma 15 mL/kg, since it replaces all the factors', feedback: 'Nearly a litre of plasma over more than two hours, and only about one in ten patients reaches an INR of 1.3; the concentrate does it in 99 mL and 17 minutes.' },
          { text: 'Vitamin K 10 mg alone and repeat the INR in 6 hours', feedback: 'Vitamin K is essential but takes hours. In an expanding intracranial bleed the factors must be replaced now.' },
          { text: 'Platelets, because she takes aspirin as well', feedback: 'PATCH showed platelets worsen outcome in antiplatelet-associated intracerebral haemorrhage, and her count is normal.' },
        ],
      },
      {
        prompt: 'The pharmacist asks what dose to dispense for a patient of this weight at this INR.',
        data: [
          { label: 'INR band', value: '4 to 6' },
          { label: 'Weight', value: '62 kg' },
          { label: 'Band maximum', value: '3500 units' },
        ],
        choices: [
          { text: '2170 units, which is 35 units/kg and below the band cap', correct: true, feedback: 'Correct: 35 x 62 = 2170 units of factor IX. The weight cap at 100 kg and the 3500-unit band cap do not bite here.' },
          { text: '3500 units, the band maximum, for speed', feedback: 'The maximum is a ceiling, not a standard dose; over-dosing adds thrombotic risk in a patient with a mechanical valve.' },
          { text: '3100 units, at 50 units/kg', feedback: 'That is the band for an INR above 6.' },
          { text: '1550 units, at 25 units/kg', feedback: 'That is the band for an INR of 2 to below 4 and would leave her under-reversed.' },
        ],
      },
      {
        prompt: 'Thirty minutes after the infusion the INR is 1.2. The neurosurgeon asks whether the reversal will hold.',
        data: [
          { label: 'INR after PCC', value: '1.2' },
          { label: 'Vitamin K given', value: '10 mg intravenously' },
        ],
        choices: [
          { text: 'Yes for hours, and the vitamin K is what keeps it from rebounding', correct: true, feedback: 'Right. The concentrate has a short life beside warfarin; without vitamin K the INR climbs again as the transfused factors clear.' },
          { text: 'Yes permanently: the concentrate replaces the factors for days', feedback: 'Factor VII has a half-life of hours, which is why the label pairs the concentrate with vitamin K.' },
          { text: 'No: a repeat PCC dose is always needed at 12 hours', feedback: 'Routine repeat dosing is not labelled; follow the INR and the clinical course.' },
          { text: 'It will hold only if plasma is given as well', feedback: 'Adding plasma adds volume and no useful factor rise once the INR is 1.2.' },
        ],
      },
      {
        prompt: 'Day 3: the haematoma is stable and the team must decide about her mechanical valve.',
        choices: [
          { text: 'A thrombotic risk now runs against a rebleeding risk, so the decision is a multidisciplinary one about when to restart', correct: true, feedback: 'Correct. Reversal created a prothrombotic window in a patient with a mechanical valve; timing of restart is weighed by cardiology, neurology and neurosurgery together.' },
          { text: 'Restart warfarin at the old dose tonight', feedback: 'Too early without a joint decision on the rebleeding risk.' },
          { text: 'Never anticoagulate again after an intracerebral haemorrhage', feedback: 'A mechanical valve usually requires anticoagulation to resume; the question is when, not whether.' },
          { text: 'Switch to a direct oral anticoagulant, which is safer here', feedback: 'Direct oral anticoagulants are contraindicated with mechanical valves.' },
        ],
      },
    ],
    takeaway: 'Reversal is a dose, a cap and a partner drug: the right band by INR, the 100 kg weight cap, and vitamin K alongside, because the concentrate wears off before the warfarin does.',
    src: ['us-kcentra', 'us-sarode', 'us-patch'],
  },
  {
    id: 'case-plasma-when-2', topic: 'plasma-when', title: 'Ten plasma orders in one night',
    setting: 'You are the transfusion resident on call. Ten plasma orders arrive between 10 p.m. and 6 a.m., and the on-call technologist asks you to review them before thawing, since each thawed unit must be used within 5 days.',
    steps: [
      {
        prompt: 'Order 1: two units of plasma for an INR of 1.5 in a patient listed for a peripherally inserted central catheter in the morning. What do you do?',
        data: [
          { label: 'INR', value: '1.5', flag: 'high' },
          { label: 'Platelets', value: '96 x10^9/L' },
          { label: 'Procedure', value: 'PICC line tomorrow' },
        ],
        choices: [
          { text: 'Refuse and explain: no INR threshold applies to a compressible-site line, and two units would move the INR by about 0.1', correct: true, feedback: 'Right on both counts: the procedure does not need correction, and the dose ordered is not even a dose (an adult dose is 10-20 mL/kg).' },
          { text: 'Approve, since 1.5 is the usual procedural cut-off', feedback: 'That cut-off has never been shown to reduce bleeding at compressible sites, and plasma barely moves an INR of 1.5.' },
          { text: 'Approve but increase the order to 4 units', feedback: 'Correcting the dose of an unindicated product is the wrong half of the problem.' },
          { text: 'Suggest prothrombin complex concentrate instead', feedback: 'A concentrate for an unnecessary indication adds thrombotic risk and cost.' },
        ],
      },
      {
        prompt: 'Order 2: plasma for a 24 kg child with an INR of 1.4 in septic shock, to "cover" a femoral line. The intensivist cites a falling INR trend.',
        data: [
          { label: 'INR', value: '1.4', flag: 'high' },
          { label: 'Weight', value: '24 kg' },
          { label: 'Fibrinogen', value: '240 mg/dL' },
          { label: 'Platelets', value: '88 x10^9/L' },
        ],
        choices: [
          { text: 'Refuse: plasma given at an INR of 1.3-1.5 in critically ill children moved the median INR by 0.15', correct: true, feedback: 'Correct. The paediatric study is specific: 41 transfusions at a median of 11 mL/kg, INR 1.30 before and 1.40 after, 15.4% normalised. The line can be placed.' },
          { text: 'Approve 10 mL/kg, since children respond better than adults', feedback: 'They do not: this is the population in which the lack of effect was measured.' },
          { text: 'Approve and add cryoprecipitate', feedback: 'The fibrinogen is normal, so cryoprecipitate has no target.' },
          { text: 'Approve only if the INR rises above 1.5', feedback: 'Moving the refusal threshold by 0.1 changes nothing about whether plasma works.' },
        ],
      },
      {
        prompt: 'Order 3: plasma as the replacement fluid for plasma exchange in a new diagnosis of thrombotic thrombocytopenic purpura, platelets 11 x10^9/L.',
        data: [
          { label: 'Platelets', value: '11 x10^9/L (11 000/µL)', flag: 'low' },
          { label: 'Haemoglobin', value: '7.9 g/dL (79 g/L)', flag: 'low' },
          { label: 'Schistocytes', value: 'Present', flag: 'high' },
          { label: 'ADAMTS13', value: 'Sent' },
        ],
        choices: [
          { text: 'Approve at once: this is the one setting where plasma is the treatment', correct: true, feedback: 'Right. Plasma as the exchange replacement fluid is a core indication, and the exchange should not wait for the ADAMTS13 result. Platelet transfusion, by contrast, is contraindicated unless bleeding is life-threatening.' },
          { text: 'Approve plasma and add a platelet dose for the count of 11', feedback: 'Platelets feed the microvascular thrombosis in TTP; the low count alone is not an indication.' },
          { text: 'Refuse and suggest 4F-PCC', feedback: 'A concentrate replaces vitamin K-dependent factors; it does not supply ADAMTS13 or remove the autoantibody.' },
          { text: 'Defer until ADAMTS13 returns', feedback: 'Delay in TTP costs lives; treat on the clinical picture and the film.' },
        ],
      },
      {
        prompt: 'Order 4: 4 units of plasma for a 90 kg man bleeding after cardiac surgery, with a point-of-care test showing a coagulation factor deficiency. What do you advise?',
        data: [
          { label: 'Weight', value: '90 kg' },
          { label: 'Chest drain output', value: '280 mL/h', flag: 'high' },
          { label: 'Fibrinogen', value: '190 mg/dL' },
          { label: 'Platelets', value: '140 x10^9/L' },
        ],
        choices: [
          { text: 'Offer 4F-PCC instead: FARES-II showed less need for further intervention than with plasma', correct: true, feedback: 'Correct. In FARES-II, 77.9% of concentrate patients needed no further haemostatic intervention against 60.4% with plasma, a relative risk of failure of 0.56 (0.41-0.75).' },
          { text: 'Approve the plasma: it is the licensed product for this indication', feedback: 'Plasma is licensed, but the head-to-head trial in this exact population favoured the concentrate.' },
          { text: 'Give cryoprecipitate first', feedback: 'The fibrinogen is 190 mg/dL, above the treatment threshold.' },
          { text: 'Give platelets first', feedback: 'The count is 140 x10^9/L, and the 2025 guideline recommends against platelets for non-thrombocytopenic cardiac surgery.' },
        ],
      },
      {
        prompt: 'By morning you have refused four of the ten orders. What is the most useful way to report this?',
        choices: [
          { text: 'Feed the pattern back as an audit with the indication, the dose and the alternative for each refusal', correct: true, feedback: 'Right. Plasma overuse is driven by habit and by order sets; an audit that names the indication and the alternative changes practice where a single refusal does not.' },
          { text: 'Record the refusals in the laboratory system only', feedback: 'Invisible to the people writing the orders.' },
          { text: 'Report the numbers without the indications', feedback: 'A count of refusals teaches nothing about which habit to change.' },
          { text: 'Escalate each refusal to the medical director individually', feedback: 'Unsustainable overnight and no substitute for a systematic look at the pattern.' },
        ],
      },
    ],
    takeaway: 'Most plasma orders fail on one of two questions: does this procedure need correcting, and is this a dose? Thrombotic thrombocytopenic purpura and bleeding factor deficiency are where plasma earns its place.',
    src: ['us-versiti24', 'us-soundar', 'us-fares2'],
  },
];

const NOT_CONFIRMED: string[] = [
  'The 2023 AABB red cell guideline and the 2025 AABB and ICTMG platelet guideline are both paywalled in JAMA. The red cell recommendations, their strength and their certainty were read in the published abstract; the 11 platelet recommendations were read in the AABB guideline announcement of 29 May 2025. The wording of each recommendation in the full text was not checked.',
  'The curve the INR tool draws (factor activity in percent multiplied by INR is about 100) is a teaching fit to the measured factor II values of patients on vitamin K antagonists, not a published equation. The measured points for factors II, VII, IX and X are drawn beside the curve so the data behind it stay visible.',
  'The plasma tool models an ideal-recovery dilution: patient plasma volume from the blood volume and haematocrit, transfused plasma at 100% factor activity. Measured responses are smaller, which the tool states beside the model, quoting the median INR change of 0.15 in children and the 9.6% of warfarin patients reaching an INR of 1.3 or below.',
  'Critical oxygen delivery of 9-11 mL/kg/min comes from animal models quoted in a 2020 review; no human trial has defined it, and the critical extraction ratio of about 70% is taken from a teaching page rather than a primary physiology paper.',
  'Nadler\u2019s 1962 blood volume coefficients were read on a calculator page because the original paper is not openly readable; the units (height in metres, weight in kilograms, volume in litres) follow standard usage.',
  'HEMOTION, TRAIN, the 2026 TRAIN subgroup, MINT\u2019s 30-day outcome, PACER, PATCH, TRICC, TRICS III, FOCUS, Villanueva, FARES-II and ANNEXA-I were read in society summaries, trial pages or secondary reports where the journal text is paywalled; each source carries a note saying which.',
  'The expected platelet increment is quoted twice because the sources differ: the Circular of Information gives 30 000-60 000/µL at 1 hour for an apheresis dose, while Canadian Blood Services reports a measured 15-25 x10^9/L in a 70 kg adult.',
  'Vitamin K dosing for warfarin reversal is given as "per local protocol": the Kcentra label directs concurrent administration without stating a dose, and the 5-10 mg intravenous figure comes from the trial protocol that supported approval.',
];

export const DOMAIN: Domain = {
  sources: SOURCES,
  topics: [RBC, PLT, PLASMA],
  questions: [...Q_RBC, ...Q_PLT, ...Q_PLASMA],
  flashcards: [...F_RBC, ...F_PLT, ...F_PLASMA],
  cases: [...C_RBC, ...C_PLT, ...C_PLASMA],
  notConfirmed: NOT_CONFIRMED,
};
