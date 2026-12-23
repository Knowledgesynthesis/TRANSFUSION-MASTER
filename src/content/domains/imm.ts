import type { CaseFile, Domain, Flashcard, Question, Source, Topic } from '../types';

/* ─────────────────────────── sources ───────────────────────────
   No AABB Standards, Technical Manual table or textbook figure is reproduced.
   Every number below was read in the regulation, label, guideline, trial or
   derivation paper named here. */
const SOURCES: Source[] = [
  { id: 'im-flegel', label: 'Flegel WA. Pathogenesis and mechanisms of antibody-mediated hemolysis. Transfusion 2015;55 Suppl 2:S47-58', year: 2015, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4503931' },
  { id: 'im-vidarsson', label: 'Vidarsson G, Dekkers G, Rispens T. IgG subclasses and allotypes: from structure to effector functions. Front Immunol 2014;5:520', year: 2014, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4202688/' },
  { id: 'im-barcellini-mark', label: 'Barcellini W, Fattizzo B. Clinical applications of hemolytic markers in the differential diagnosis and management of hemolytic anemia. Dis Markers 2015;2015:635670', year: 2015, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4706896/' },
  { id: 'im-smith', label: 'Smith A, McCulloh RJ. Hemopexin and haptoglobin: allies against heme toxicity from hemoglobin not contenders. Front Physiol 2015;6:187', year: 2015, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4485156' },
  { id: 'im-schaer', label: 'Schaer DJ and others. Hemolysis and free hemoglobin revisited: exploring hemoglobin and hemin scavengers as a novel class of therapeutic proteins. Blood 2013;121:1276-84', year: 2013, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3578950', note: 'free hemoglobin half-life figures are animal data' },
  { id: 'im-mayo-hp', label: 'Mayo Clinic Laboratories test catalog: haptoglobin, serum (reference values and interpretation)', year: 2026, url: 'https://www.mayocliniclabs.com/test-catalog/overview/9168' },
  { id: 'im-tormey', label: 'Tormey CA, Hendrickson JE. Transfusion-related red blood cell alloantibodies: induction and consequences. Blood 2019;133:1821-30', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6484385' },
  { id: 'im-stack', label: 'Stack G, Tormey CA. Detection rate of blood group alloimmunization based on real-world testing practices and kinetics of antibody induction and evanescence. Transfusion 2016;56:2662-7', year: 2016, url: 'https://doi.org/10.1111/trf.13704', note: 'abstract only' },
  { id: 'im-gehrie', label: 'Gehrie EA, Tormey CA. The influence of clinical and biological factors on transfusion-associated non-ABO antigen alloimmunization: responders, hyper-responders, and non-responders. Transfus Med Hemother 2014;41:420-9', year: 2014, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4280450' },
  { id: 'im-silvy', label: 'Silvy M and others. Red blood cell immunization in sickle cell disease: evidence of a large responder group and a low rate of anti-Rh linked to partial Rh phenotype. Haematologica 2014;99:e115-7', year: 2014, url: 'https://haematologica.org/article/view/7101' },
  { id: 'im-lifeblood', label: 'Australian Red Cross Lifeblood: delayed haemolytic transfusion reactions (DHTR)', year: 2026, url: 'https://www.lifeblood.com.au/health-professionals/clinical-practice/adverse-events/dhtr' },
  { id: 'im-cfr606', label: '21 CFR 606.151 Compatibility testing (fresh recipient sample less than 3 days old; expedited transfusion in a life-threatening emergency)', year: 2026, url: 'https://www.law.cornell.edu/cfr/text/21/606.151' },
  { id: 'im-titre', label: 'NSCC Transfusion Science (open textbook): antibody titration, endpoint, parallel testing of the previous sample', year: 2023, url: 'https://pressbooks.nscc.ca/transfusion/?p=223' },
  { id: 'im-grades', label: 'NSCC Transfusion Science (open textbook): reading, grading and recording reactions, with titration scores', year: 2023, url: 'https://pressbooks.nscc.ca/transfusion/?p=81' },
  { id: 'im-ualberta', label: 'University of Alberta transfusion medicine modules: titration, two-tube rule for a significant difference', year: 2023, url: 'https://sites.ualberta.ca/~pletendr/tm-modules/methods/70met-titrate.html' },
  { id: 'im-ahg-insert', label: 'Anti-Human Globulin, Anti-IgG,-C3d; Polyspecific, for tube technique: FDA-approved package insert (Alba Bioscience Z350U, amended 2017)', year: 2017, url: 'https://fda.gov/media/108359/download' },
  { id: 'im-chaudhary', label: 'Chaudhary RK, Das SS. Autoimmune hemolytic anemia: from lab to bedside. Asian J Transfus Sci 2014;8:5-12', year: 2014, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3943148' },
  { id: 'im-kalfa', label: 'Kalfa TA. Warm antibody autoimmune hemolytic anemia. Hematology Am Soc Hematol Educ Program 2016;2016:690-7', year: 2016, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6142448/' },
  { id: 'im-lopez', label: 'Lopez J and others. Critical analysis of the routine use of the direct antiglobulin test in 22,517 cross-matching tests. Sangre (Barc) 1990;35:15-7', year: 1990, url: 'https://pubmed.ncbi.nlm.nih.gov/2333579/', note: 'English abstract only' },
  { id: 'im-clark', label: 'Clark JA, Tanley PC, Wallas CH. Evaluation of patients with positive direct antiglobulin tests and nonreactive eluates discovered during pretransfusion testing. Immunohematology 1992;8:9-12', year: 1992, url: 'https://reference-global.com/article/10.21307/immunohematology-2019-974', note: 'abstract only' },
  { id: 'im-jager', label: 'Jager U, Barcellini W, Broome CM and others. Diagnosis and treatment of autoimmune hemolytic anemia in adults: recommendations from the First International Consensus Meeting. Blood Rev 2020;41:100648', year: 2020, url: 'https://www.openaccessrepository.it/record/33010/files/fulltext.pdf' },
  { id: 'im-bsh-primary', label: 'Hill QA and others. Guidelines on the management of drug-induced immune and secondary autoimmune haemolytic anaemia: primary AIHA guideline, British Society for Haematology', year: 2017, url: 'https://b-s-h.org.uk/media/2636/aiha_primary_guideline_bsh_website.pdf' },
  { id: 'im-bsh-secondary', label: 'Hill QA and others. Management of drug-induced immune and secondary autoimmune haemolytic anaemia, British Society for Haematology guideline', year: 2017, url: 'https://b-s-h.org.uk/media/2642/aiha_secondary_guideline_bsh_website.pdf' },
  { id: 'im-berentsen', label: 'Berentsen S. New insights in the pathogenesis and therapy of cold agglutinin-mediated autoimmune hemolytic anemia. Front Immunol 2020;11:590', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7154122' },
  { id: 'im-jacobs', label: 'Jacobs JW and others. Clinical and epidemiological features of paroxysmal cold hemoglobinuria: a systematic review. Blood Adv 2023;7:2520-7', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10248093' },
  { id: 'im-johnson', label: 'Johnson ST, Puca KE. Evaluating patients with autoimmune hemolytic anemia in the transfusion service and immunohematology reference laboratory. Hematology Am Soc Hematol Educ Program 2022;2022:96-104', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9820620' },
  { id: 'im-voulgaridou', label: 'Voulgaridou A, Kalfa TA. Autoimmune hemolytic anemia in the pediatric setting. J Clin Med 2021;10:216', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7828053' },
  { id: 'im-ladogana', label: 'Ladogana S and others. Diagnosis and management of newly diagnosed childhood autoimmune haemolytic anaemia: recommendations from the Red Cell Study Group of the Paediatric Haemato-Oncology Italian Association. Blood Transfus 2017;15:259-67', year: 2017, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5448833' },
  { id: 'im-imaavy', label: 'Imaavy (nipocalimab-aahu) US prescribing information, revised 08/2026 (wAIHA indication)', year: 2026, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/761430s002lbl.pdf' },
  { id: 'im-fda-waiha', label: 'FDA: FDA approves first drug for warm autoimmune hemolytic anemia (25 August 2026)', year: 2026, url: 'https://www.fda.gov/drugs/news-events-human-drugs/fda-approves-first-drug-warm-autoimmune-hemolytic-anemia' },
  { id: 'im-enjaymo', label: 'Enjaymo (sutimlimab-jome) US prescribing information, revised 02/2024 (cold agglutinin disease)', year: 2024, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/761164s004lbl.pdf' },
  { id: 'im-garratty07', label: 'Garratty G, Arndt PA. An update on drug-induced immune hemolytic anemia. Immunohematology 2007;23:105-19', year: 2007, url: 'https://core.ac.uk/download/388350607.pdf' },
  { id: 'im-garratty10', label: 'Garratty G. Immune hemolytic anemia caused by drugs (Hematology & Oncology review of the Los Angeles reference series)', year: 2010, url: 'https://www.hematologyandoncology.net/files/2013/11/ho0210_hem1.pdf' },
  { id: 'im-leaf', label: 'Leaf RK and others. Clinical and laboratory features of autoimmune hemolytic anemia associated with immune checkpoint inhibitors. Am J Hematol 2019;94:563-74', year: 2019, url: 'https://doi.org/10.1002/ajh.25448', note: 'abstract only' },
];

/* ─────────────────────────── topic 1: antibodies ─────────────────────────── */

const T_ANTIBODIES: Topic = {
  id: 'antibodies',
  name: 'Antibodies and how red cells die',
  short: 'Antibodies',
  pillar: 'groups',
  hue: 345,
  icon: 'Shield',
  oneLiner: 'What a red cell antibody is, how it kills, and why the one that caused the reaction was invisible last week.',
  bigIdeas: [
    'Class and subclass decide the mechanism: one IgM pentamer fixes C1q, two IgG molecules have to land side by side to do the same.',
    'Intravascular and extravascular are two ends of one spectrum, not two diseases: Kidd antibodies do both, and haptoglobin falls in both.',
    'The extravascular machinery has a ceiling, about 0.25 mL of red cells per kg per hour; intravascular lysis has none.',
    'Antibodies fade. Half of the ones that are found are undetectable six months later, so the history outranks today\'s screen.',
    'A secondary response is fast: 3 to 14 days, which is exactly the window of the delayed hemolytic transfusion reaction.',
  ],
  tools: ['hemolysis-lab', 'titer-lab', 'anamnestic-curve'],
  facts: [
    {
      title: 'The words, defined',
      body: '- Alloantibody: against an antigen the patient lacks, made after transfusion, pregnancy or transplant.\n- Autoantibody: against an antigen on the patient\'s own cells.\n- Naturally occurring: present without a known red cell exposure, usually IgM, anti-A and anti-B the model.\n- Sensitization: antibody bound to the cell with no visible clumping yet. The antiglobulin test exists to see it.\n- Agglutination: cells bridged into clumps, the endpoint you grade.\n- Hemolysin: an antibody that lyses cells in the tube, which only shows with fresh serum.\n- Opsonization: coating a cell with IgG or C3b so a macrophage will eat it.\n- Avidity: how fast and how firmly the antibody holds, as opposed to how much there is.\n- Titer: the reciprocal of the highest dilution still giving 1+.\n- Thermal amplitude: the highest temperature at which the antibody still binds.\n- Zeta potential: the negative charge that keeps cells about 25 nm apart; enhancement media work by reducing it.\n- Anamnestic response: the fast rise on re-exposure.\n- Evanescence: an identified antibody fading below the detection limit.',
      src: ['im-flegel', 'im-tormey', 'im-berentsen', 'im-titre'],
    },
    {
      title: 'IgM and IgG do different jobs',
      body: 'IgM is a pentamer: ten binding sites, a span wide enough to bridge cells across their charge barrier, so it agglutinates in saline and reacts best in the cold. IgG is a monomer that binds but rarely clumps cells by itself, so it needs an antiglobulin reagent to be seen. Serum IgG is 60% IgG1, 32% IgG2, 4% IgG3 and 4% IgG4; half-life is 21 days for all but IgG3, which is 7 days.',
      src: ['im-vidarsson', 'im-flegel'],
    },
    {
      title: 'Complement: one IgM, or two IgG side by side',
      body: 'C1q has to engage two Fc regions at once. One bound IgM pentamer presents that geometry on its own; IgG has to be dense enough that two molecules land within reach, which is why antigen site number matters as much as antibody titer. C1 then makes C4b2a, which makes C3b. CD55 accelerates decay of the C3 convertase and CD59 blocks C9 insertion, so most activation stops at C3b.',
      src: ['im-flegel', 'im-vidarsson'],
    },
    {
      title: 'Subclass ranks the damage',
      body: '- C1q binding: IgG3 +++, IgG1 ++, IgG2 + (and then only at high antigen density), IgG4 none.\n- Fc receptor work: IgG3 and IgG1 strong, IgG2 weak, IgG4 almost none.\n- Macrophages have no IgM Fc receptor, so an IgM antibody can only act through complement.\nAn IgG4 autoantibody can coat cells heavily, give a 3+ DAT and destroy almost nothing.',
      src: ['im-vidarsson', 'im-flegel'],
    },
    {
      title: 'Intravascular destruction',
      body: 'Complement runs to C5b-9 and the cell bursts in the vessel. There is no ceiling: intravascular hemolysis can destroy 200 mL of red cells or more in an hour. Free hemoglobin is bound by haptoglobin, which is consumed once plasma hemoglobin passes about 50 to 200 mg/dL; above that the 32 kDa dimer passes the glomerulus and the urine goes red-brown. LDH runs 4 to 5 times the upper limit.',
      src: ['im-flegel', 'im-smith', 'im-barcellini-mark'],
    },
    {
      title: 'Extravascular destruction',
      body: 'IgG Fc tails are read by splenic macrophages, which bite membrane away and leave spherocytes before eating the cell whole; C3b-coated cells go to the liver, which carries the C3b receptor and sees the whole cardiac output. The work is capped by the reticuloendothelial system at 0.25 mL of packed red cells per kg per hour, which is 17.5 mL/h in a 70 kg adult and 2.5 mL/h in a 10 kg child. Unconjugated bilirubin rises but rarely above 4 mg/dL; LDH is only slightly raised.',
      src: ['im-flegel', 'im-barcellini-mark'],
    },
    {
      title: 'The overlap most teaching leaves out',
      body: 'Saying IgG equals extravascular and IgM equals intravascular is a useful first pass and wrong at the edges. Kidd antibodies are IgG and fix complement well, so they do both, and anti-Jka, anti-Jkb, anti-Vel, anti-PP1Pk and anti-Lea can all lyse cells in the vessel. Brisk extravascular hemolysis spills enough hemoglobin to colour the plasma. Haptoglobin falls in both patterns and is the most sensitive single marker, and the last to come back.',
      src: ['im-flegel', 'im-barcellini-mark'],
    },
    {
      title: 'Reading the marker panel',
      body: '- Haptoglobin: adult reference 30-200 mg/dL. A value of 25 mg/dL or less was 83% sensitive and 96% specific for hemolysis. Neonates usually have none measurable, and a low level is normal for the first 3 to 6 months, so it is useless in a newborn.\n- It returns to normal about a week after hemolysis stops, so a normal haptoglobin does not exclude a reaction that ended ten days ago.\n- Hemoglobinuria clears fast; hemosiderinuria appears at 3 to 4 days and persists for weeks, which makes it the marker that catches a reaction after the fact.\n- Reticulocytes take 3 to 5 days to answer, and 39% of children with AIHA are reticulocytopenic at presentation.',
      src: ['im-mayo-hp', 'im-barcellini-mark'],
    },
    {
      title: 'How often an alloantibody actually forms',
      body: 'Retrospective hospital series find detectable alloantibodies in 1% to 3% of transfused patients, and 2% to 5% overall; prospective studies that look properly find 8% to 10% after Rh(D)-matched red cells. Among D-negative patients given D-positive blood, 20% to 30% make anti-D. Inflammation at the time of exposure matters: patients with inflammatory bowel disease had a 2 to 3 fold higher risk.',
      src: ['im-gehrie', 'im-tormey'],
      varies: true,
    },
    {
      title: 'Responders, and why some patients collect antibodies',
      body: 'Exposure is not the whole story: a minority of patients make most of the antibodies. Applying the responder model to 403 D-positive patients with sickle cell disease, 69% behaved as responders, 42.1% were already immunized, and once a patient had made one antibody the chance of making another was 61%. The practical consequence is the rule of thumb that the second antibody is easier to make than the first.',
      src: ['im-silvy', 'im-gehrie'],
    },
    {
      title: 'Evanescence, in numbers',
      body: 'About a quarter of induced antibodies are undetectable within a month of being found, half by six months, and 60% to 70% by five years. By specificity the mean evanescence rate was anti-Jkb 54%, anti-Jka 49%, anti-E 38%, anti-K 32%, anti-c 27%, anti-C 19% and anti-D 12%; in sickle cell disease the rates run higher still (anti-Fyb 78%, anti-Jsa 80%). Modelling real testing practice, only about 31.6% of alloantibodies are ever detected, because nearly half of transfusions get no follow-up screen or one drawn inside 30 days.',
      src: ['im-tormey', 'im-stack'],
    },
    {
      title: 'Primary and secondary response timing',
      body: 'A primary response needs weeks: nothing is detectable for the first fortnight and the peak comes around a month or two. A secondary response needs days, because memory B cells are already there: the titer climbs within 3 to 14 days of re-exposure. That is exactly the window of the delayed hemolytic transfusion reaction, reported from 24 hours to 28 days after the transfusion, with Kidd, Duffy, Kell and MNS antibodies at the top of the list.',
      src: ['im-tormey', 'im-lifeblood'],
    },
    {
      title: 'What the rules do about fading antibodies',
      body: 'Two safeguards exist because antibodies disappear while memory does not. First, a patient pregnant or transfused within the preceding 3 months must be tested on a sample less than 3 days old, so the serum is as new as the exposure. Second, an antibody once identified is honoured for the patient\'s life: antigen-negative units are issued whether or not today\'s screen finds it. Checking the historical record before issue is part of the test, not an optional extra.',
      src: ['im-cfr606', 'im-tormey'],
    },
    {
      title: 'Titer, score and what counts as a change',
      body: 'Doubling dilutions are made in parallel with the previous, thawed sample. The titer is the reciprocal of the highest dilution still giving 1+, reported as a bare number. The score adds the grades: 4+ = 12, 3+ = 10, 2+ = 8, 1+ = 5, w = 2. A difference of two or more dilutions is a real change; one tube is technique. The score is the tie-breaker when the endpoint tube is borderline, because it uses the whole row rather than one tube.',
      src: ['im-titre', 'im-grades', 'im-ualberta'],
    },
  ],
  traps: [
    'Calling a negative antibody screen a clean slate in a patient with a recorded antibody: half of identified antibodies are gone from view within six months.',
    'Deciding the mechanism from the immunoglobulin class alone. Kidd antibodies are IgG and lyse cells in the vessel.',
    'Treating haptoglobin as an intravascular marker only. It falls in both patterns, and in a newborn it is absent anyway.',
    'Reading a normal haptoglobin a week after the event as proof that nothing happened, instead of looking for hemosiderinuria.',
    'Comparing a titer against a number in an old report rather than running the thawed previous sample in parallel.',
    'Reporting the neat tube as negative without reading the rest of the row: prozone hides strong antibodies in the undiluted tube.',
  ],
};

const Q_ANTIBODIES: Question[] = [
  {
    id: 'antibodies-1', topic: 'antibodies',
    stem: 'A 24-year-old woman with group O blood is transfused one unit of group A red cells in error. Within 10 minutes she has loin pain, fever and red-brown urine. Which feature of the antibody best explains the speed and the urine?',
    choices: [
      'Anti-A is IgG1 and binds Fc receptors on splenic macrophages',
      'Anti-A has a thermal amplitude below 30 °C, so binding is confined to the acral circulation',
      'Anti-A is IgG4 and coats the cells without activating complement',
      'Anti-A is IgM, and one pentamer can fix C1q on a very dense antigen',
    ],
    answer: 3,
    why: 'A single bound IgM pentamer presents C1q with two Fc regions at once, and the A antigen is present in hundreds of thousands of copies per cell, so the cascade runs through to C5b-9 and the cells lyse in the vessel: intravascular hemolysis can destroy 200 mL of red cells in an hour, which is why hemoglobin reaches the urine. IgG1 and Fc-driven splenic clearance are capped at about 0.25 mL/kg/h and give jaundice rather than hemoglobinuria; a thermal amplitude under 30 °C would confine binding to the acral circulation; and IgG4 does not fix C1q at all.',
    src: ['im-flegel', 'im-vidarsson'],
  },
  {
    id: 'antibodies-2', topic: 'antibodies',
    stem: 'A 70 kg man is clearing antigen-positive cells purely extravascularly at the maximum rate his reticuloendothelial system allows. Roughly how long will 200 mL of red cells take to disappear?',
    choices: ['About 1 hour', 'About 4 hours', 'About 11 hours', 'About 36 hours', 'About 5 days'],
    answer: 2,
    why: 'The extravascular ceiling is 0.25 mL of packed red cells per kg per hour, which is 17.5 mL/h at 70 kg, so 200 mL takes about 11.4 hours. One hour is the intravascular figure, where there is no ceiling; the longer answers would require a rate well below the maximum.',
    src: ['im-flegel'],
  },
  {
    id: 'antibodies-3', topic: 'antibodies',
    stem: 'A prenatal anti-D titer was 16 four weeks ago and is 32 today. The previous sample was thawed and run beside the current one. What should the report say?',
    choices: [
      'No significant change; one doubling dilution is within technique variation',
      'A significant rise; repeat in two weeks and refer',
      'The titer is invalid because frozen samples cannot be used for comparison',
      'A significant rise, because the score has gone up',
    ],
    answer: 0,
    why: 'A real change needs two or more doubling dilutions, so 16 to 32 is within the variation of technique and reader. The parallel run is exactly what makes that judgement possible, and the score helps only when the endpoint tube is borderline, not as an independent criterion for a one-tube move.',
    src: ['im-titre', 'im-ualberta'],
  },
  {
    id: 'antibodies-4', topic: 'antibodies',
    stem: 'A patient with sickle cell disease has a recorded anti-Jka from four years ago. Today\'s antibody screen is negative. What should the blood bank issue for the planned transfusion?',
    choices: [
      'Crossmatch-compatible units, since the screen is negative',
      'Jk(a-) units, because an identified antibody is honoured for life',
      'Jk(a-) units only if the DAT is also positive',
      'Electronically issued units, since there is no detectable antibody',
    ],
    answer: 1,
    why: 'Kidd antibodies evanesce faster than most: the mean evanescence rate for anti-Jka is about 49%, and overall half of identified antibodies are undetectable at six months while memory B cells persist. Re-exposure gives an anamnestic response in 3 to 14 days and a delayed hemolytic reaction, so the historical record governs issue, not today\'s screen, and electronic issue is not available to a patient with a known antibody.',
    src: ['im-tormey', 'im-lifeblood'],
  },
  {
    id: 'antibodies-5', topic: 'antibodies',
    stem: 'Ten days after a transfusion a man has a hemoglobin that has fallen by 2 g/dL, LDH 320 U/L (upper limit 250), bilirubin 2.1 mg/dL, haptoglobin 8 mg/dL, no hemoglobinuria and spherocytes on the film. Which pattern fits?',
    choices: [
      'Intravascular hemolysis from an IgM antibody that has driven complement to C5b-9',
      'No hemolysis: a normal LDH excludes it',
      'Extravascular hemolysis; haptoglobin falls in that pattern too',
      'Bleeding, since haptoglobin is an acute phase protein',
    ],
    answer: 2,
    why: 'Spherocytes, a slightly raised LDH and a bilirubin under 4 mg/dL with no hemoglobinuria are the extravascular picture, and the low haptoglobin fits because haptoglobin falls in extravascular hemolysis too. An intravascular event would push LDH to 4 or 5 times the upper limit and colour the urine, and the LDH here is in fact above its reference limit, so hemolysis is not excluded.',
    src: ['im-barcellini-mark', 'im-flegel'],
  },
  {
    id: 'antibodies-6', topic: 'antibodies',
    stem: 'Which antibody is most likely to be missed by a screen drawn 3 weeks after the transfusion that induced it?',
    choices: [
      'Anti-D, which has the lowest evanescence rate of the common specificities',
      'Anti-K, because Kell antigens are poorly immunogenic',
      'An IgM antibody, because IgM does not react in the antiglobulin phase',
      'Any of them: a primary response takes more than two weeks',
    ],
    answer: 3,
    why: 'A primary response produces nothing detectable for roughly the first fortnight and peaks weeks later, so a screen drawn too early misses every new antibody: in one analysis almost half of transfusions had no follow-up screen or one taken within 30 days, and the modelled detection rate was 31.6%. Anti-D does have the lowest evanescence of the common specificities, Kell is strongly immunogenic, and IgM antibodies agglutinate directly rather than being invisible.',
    src: ['im-stack', 'im-tormey'],
  },
  {
    id: 'antibodies-7', topic: 'antibodies',
    stem: 'A titration row reads, from neat to 1 in 512: w, 1+, 3+, 4+, 3+, 2+, 1+, 0, 0, 0. What is the titer and what does the pattern show?',
    choices: [
      'Titer 1, with hemolysis in the neat tube',
      'Titer 64, with prozone in the undiluted tubes',
      'Titer 8, because the strongest reaction defines the endpoint',
      'Invalid: the row must fall monotonically',
    ],
    answer: 1,
    why: 'The titer is the reciprocal of the highest dilution still reading 1+, which here is tube 7 at 1 in 64. The weak neat tube with a stronger reaction further along is prozone from antibody excess, which is a real and well-recognised pattern rather than an invalid run, and the strongest reaction never defines the endpoint.',
    src: ['im-titre', 'im-grades'],
  },
  {
    id: 'antibodies-8', topic: 'antibodies',
    stem: 'A 4-day-old term baby is being investigated for jaundice. The haptoglobin is reported as undetectable. How should this be read?',
    choices: [
      'Uninterpretable: neonates have no measurable haptoglobin until about 6 months',
      'It confirms brisk intravascular hemolysis',
      'It indicates congenital anhaptoglobinemia, which should be confirmed after the first year',
      'It suggests hepatic failure, since haptoglobin is made in the liver',
    ],
    answer: 0,
    why: 'Neonatal plasma usually contains no measurable haptoglobin and a low level is normal through the first 3 to 6 months, so the result carries no information about hemolysis in a newborn; the DAT, film, bilirubin and reticulocyte count carry it instead. Congenital anhaptoglobinemia exists and is common in people of African ancestry, but it cannot be diagnosed from a newborn sample, and liver failure is not the first inference from an age-appropriate absence.',
    src: ['im-mayo-hp'],
  },
];

const F_ANTIBODIES: Flashcard[] = [
  { id: 'fc-antibodies-1', topic: 'antibodies', front: 'Thermal amplitude', back: 'The highest temperature at which an antibody still binds its antigen. Above 28-30 °C it reaches blood that is actually flowing, which is what makes a cold antibody pathological.' },
  { id: 'fc-antibodies-2', topic: 'antibodies', front: 'Why does IgM agglutinate in saline but IgG does not?', back: 'IgM is a pentamer with ten binding sites and enough span to bridge cells across the 25 nm gap kept open by their negative charge. IgG is a monomer and needs an antiglobulin bridge to be seen.' },
  { id: 'fc-antibodies-3', topic: 'antibodies', front: 'How many IgG molecules are needed to fix C1q?', back: 'Two, landing close enough together on the membrane. One bound IgM pentamer does it alone. That is why antigen site density matters as much as titer.' },
  { id: 'fc-antibodies-4', topic: 'antibodies', front: 'Rank the IgG subclasses for complement activation', back: 'IgG3 +++, IgG1 ++, IgG2 + (high antigen density only), IgG4 none. IgG3 and IgG1 are also the strongest Fc receptor ligands.' },
  { id: 'fc-antibodies-5', topic: 'antibodies', front: 'Extravascular clearance ceiling', back: '0.25 mL of packed red cells per kg per hour: 17.5 mL/h at 70 kg, 2.5 mL/h at 10 kg. Intravascular lysis has no ceiling and can take 200 mL in an hour.' },
  { id: 'fc-antibodies-6', topic: 'antibodies', front: 'Which antibodies break the IgG-equals-extravascular rule?', back: 'Kidd above all: anti-Jka and anti-Jkb are IgG, fix complement, and can lyse cells in the vessel. Anti-Vel, anti-PP1Pk and anti-Lea can too.' },
  { id: 'fc-antibodies-7', topic: 'antibodies', front: 'When is haptoglobin used up?', back: 'Once plasma hemoglobin passes about 50 to 200 mg/dL. It falls in extravascular hemolysis as well, and returns to normal about a week after hemolysis stops.' },
  { id: 'fc-antibodies-8', topic: 'antibodies', front: 'Haptoglobin cut-off for hemolysis', back: '25 mg/dL or less: 83% sensitive, 96% specific. Adult reference 30-200 mg/dL. Useless under 6 months of age and in congenital anhaptoglobinemia.' },
  { id: 'fc-antibodies-9', topic: 'antibodies', front: 'Hemoglobinuria against hemosiderinuria', back: 'Hemoglobinuria clears within hours to a day. Hemosiderinuria appears at 3 to 4 days and lasts weeks, so it is the marker that proves a hemolytic episode after the fact.' },
  { id: 'fc-antibodies-10', topic: 'antibodies', front: 'Evanescence in numbers', back: 'A quarter of identified antibodies are gone within a month, half by 6 months, 60-70% by 5 years. Anti-Jkb 54%, anti-Jka 49%, anti-K 32%, anti-D 12%.' },
  { id: 'fc-antibodies-11', topic: 'antibodies', front: 'Significant titer change', back: 'Two or more doubling dilutions, with the thawed previous sample run in parallel. Scores: 4+ = 12, 3+ = 10, 2+ = 8, 1+ = 5, w = 2.' },
];

const C_ANTIBODIES: CaseFile[] = [
  {
    id: 'case-antibodies-1', topic: 'antibodies',
    title: 'Hemoglobin that will not hold',
    setting: 'A 58-year-old woman had 2 units of red cells after a hip revision. She comes back on day 9 feeling tired, slightly jaundiced, with a hemoglobin of 8.1 g/dL (81 g/L) after leaving hospital at 10.4.',
    steps: [
      {
        prompt: 'The post-operative screen was negative and the units were crossmatch compatible. What do you ask for first?',
        data: [
          { label: 'Hemoglobin', value: '8.1 g/dL (81 g/L)', flag: 'low' },
          { label: 'Day since transfusion', value: '9' },
          { label: 'Screen before transfusion', value: 'Negative' },
        ],
        choices: [
          { text: 'DAT, repeat antibody screen, LDH, bilirubin, haptoglobin and a film', correct: true, feedback: 'Right. This is the window of a delayed hemolytic reaction, 24 hours to 28 days, and the work-up is the hemolysis panel plus a fresh screen and a DAT.' },
          { text: 'A bone marrow examination for post-operative marrow failure', feedback: 'Too early and too invasive. A falling hemoglobin inside the reaction window gets a serological work-up first.' },
          { text: 'Nothing: the pre-transfusion screen was negative, so immune hemolysis is excluded', feedback: 'A negative screen on the day of transfusion does not exclude an antibody that was below the detection limit then and is being restimulated now.' },
          { text: 'Repeat endoscopy for occult bleeding before any serology', feedback: 'Bleeding is worth considering, but jaundice with a fall of this size inside the reaction window puts hemolysis first, and the serology costs little.' },
        ],
      },
      {
        prompt: 'The DAT is 2+ with anti-IgG and mixed field on the film; the screen is now positive. What single step names the antibody fastest?',
        data: [
          { label: 'DAT (anti-IgG)', value: '2+, mixed field', flag: 'high' },
          { label: 'DAT (anti-C3d)', value: 'w', flag: 'high' },
          { label: 'LDH', value: '540 U/L', flag: 'high' },
          { label: 'Haptoglobin', value: '<10 mg/dL', flag: 'low' },
        ],
        choices: [
          { text: 'An eluate tested against a panel', correct: true, feedback: 'Right. The eluate strips antibody off the transfused cells and names it even when the serum is only weakly positive. A pattern, not a panagglutinin, is what you expect here.' },
          { text: 'A cold agglutinin titer at 4 °C', feedback: 'The DAT is IgG-led and the clinical picture is a delayed reaction. A cold titer answers a different question.' },
          { text: 'Flow cytometry for IgG molecules per cell', feedback: 'It measures how much is bound, not what it is against. The eluate gives the specificity.' },
          { text: 'A Donath-Landsteiner test', feedback: 'That is for a C3-only DAT with hemoglobinuria after a viral illness, usually in a child.' },
        ],
      },
      {
        prompt: 'The eluate and the serum both give anti-Jka. Her file from another hospital, obtained later, records anti-Jka from 6 years ago. What went wrong?',
        choices: [
          { text: 'The antibody had evanesced and no historical record was available at issue', correct: true, feedback: 'Right. Anti-Jka evanesces in about half of cases. The screen was honestly negative; what was missing was the history. This is the reason antibody records are kept for life and shared between sites.' },
          { text: 'The crossmatch was performed incorrectly', feedback: 'An antiglobulin crossmatch against an antibody below the detection limit is compatible. The method was not at fault.' },
          { text: 'The units were too old and had hemolysed in storage', feedback: 'Storage lesion does not produce a positive DAT, a new antibody and mixed field cells.' },
          { text: 'She developed the antibody de novo in 9 days', feedback: 'A true primary response takes weeks. Nine days with a strong titer is the signature of a secondary response to an antibody made years ago.' },
        ],
      },
      {
        prompt: 'What goes in the record and the plan?',
        choices: [
          { text: 'Report it and flag anti-Jka for life', correct: true, feedback: 'Right. Report it to hemovigilance, record the antibody so that no future screen result can overrule it, and issue antigen-negative units from now on.' },
          { text: 'Record the event but let future issue follow the screen', feedback: 'That recreates exactly the failure that caused this reaction.' },
          { text: 'Start prednisone and plan rituximab', feedback: 'This is an alloantibody, not an autoantibody. The treatment is antigen-negative blood and supportive care.' },
          { text: 'Repeat the screen monthly and stop flagging once it is negative twice', feedback: 'Evanescence is expected. A negative screen never retires an identified antibody.' },
        ],
      },
    ],
    takeaway: 'A negative screen means the antibody is not detectable today, not that it is gone. The record outranks the screen, and 3 to 14 days after re-exposure is when the price is paid.',
    src: ['im-tormey', 'im-lifeblood', 'im-stack'],
  },
  {
    id: 'case-antibodies-2', topic: 'antibodies',
    title: 'Dark urine in the first minutes',
    setting: 'A 9-year-old boy, 30 kg, is being transfused on the ward for anemia. Fifteen minutes in he complains of back pain and a burning drip arm, then passes dark urine. The nurse stops the unit.',
    steps: [
      {
        prompt: 'The unit label says group A and the patient is group O. What is happening at the cell surface?',
        data: [
          { label: 'Volume transfused', value: 'about 40 mL' },
          { label: 'Temperature', value: '38.9 °C', flag: 'high' },
          { label: 'Urine', value: 'Red-brown' },
        ],
        choices: [
          { text: 'IgM anti-A has fixed C1q and the cascade has run to C5b-9', correct: true, feedback: 'Right. A single bound pentamer can present C1q with two Fc regions, and with hundreds of thousands of A sites per cell the cascade goes through to lysis.' },
          { text: 'IgG anti-A is being read by splenic macrophages', feedback: 'Splenic clearance is slower and produces jaundice over hours, not hemoglobinuria in fifteen minutes. It is also capped at 0.25 mL/kg/h.' },
          { text: 'A cold agglutinin is binding in the cold infusion line and lysing the cells', feedback: 'A cold agglutinin does not cause acute hemoglobinuria and fever like this; its antibody leaves the cell at 37 °C.' },
          { text: 'The cells have been damaged by the storage lesion', feedback: 'Storage lesion does not cause loin pain, fever and immediate hemoglobinuria in a mismatched transfusion.' },
        ],
      },
      {
        prompt: 'About 40 mL of unit has gone in, roughly 24 mL of red cells. At the intravascular rate those cells can be destroyed in under an hour. What does the laboratory expect on the first post-reaction sample?',
        choices: [
          { text: 'Pink plasma, no haptoglobin, a sharply raised LDH and a weak DAT', correct: true, feedback: 'Right. The plasma hemoglobin passes the 50 to 200 mg/dL band that exhausts haptoglobin, LDH runs 4 to 5 times the upper limit, and the DAT may be only weakly positive because the coated cells have already been destroyed.' },
          { text: 'A strongly positive DAT with 4+ anti-IgG', feedback: 'An acute ABO reaction is IgM and complement driven; the DAT is often weak or mixed field, and can even be negative once the incompatible cells are gone.' },
          { text: 'A normal haptoglobin, since it takes several days to fall after an acute event', feedback: 'Haptoglobin is consumed within minutes to hours of brisk intravascular hemolysis. It is recovery that takes about a week.' },
          { text: 'An isolated rise in conjugated bilirubin', feedback: 'Hemolysis raises unconjugated bilirubin, and rarely above 4 mg/dL.' },
        ],
      },
      {
        prompt: 'Which bedside action matters most in the next five minutes?',
        data: [{ label: 'Blood pressure', value: '84/44 mmHg', flag: 'low' }, { label: 'Urine output', value: 'minimal' }],
        choices: [
          { text: 'Keep the line open with crystalloid and protect the circulation', correct: true, feedback: 'Right. The immediate threats are shock, renal injury from free hemoglobin and disseminated coagulation. The serology can wait a few minutes; the circulation cannot.' },
          { text: 'Give the planned second unit more slowly', feedback: 'No further transfusion until the error is understood and compatible blood is confirmed.' },
          { text: 'Send the unit to the laboratory and wait for the result before treating', feedback: 'Return the unit and the giving set, but treat in parallel. Waiting costs kidneys.' },
          { text: 'Give intravenous steroid as the first intervention', feedback: 'This is not an immune process steroids can stop in time. Volume and perfusion come first.' },
        ],
      },
      {
        prompt: 'The family asks how a 30 kg child could be harmed by 40 mL. What is the honest answer?',
        choices: [
          { text: 'Because intravascular lysis has no ceiling: mechanism, not volume', correct: true, feedback: 'Right. The extravascular route is capped at 0.25 mL/kg/h, which for this child is 7.5 mL/h, but complement-driven lysis can destroy 200 mL in an hour and releases hemoglobin straight into plasma.' },
          { text: 'Because 40 mL is a large transfusion for a child of this size', feedback: '40 mL is a small volume for 30 kg. The mechanism, not the volume, is the problem.' },
          { text: 'Because children have less haptoglobin than adults', feedback: 'Haptoglobin reaches adult levels by about 6 months. A 9-year-old has a normal level.' },
          { text: 'Because the antibody was IgG and children clear IgG-coated cells faster', feedback: 'Anti-A here is IgM, and children do not clear coated cells faster.' },
        ],
      },
    ],
    takeaway: 'ABO incompatibility is dangerous because of what the antibody does, not how much blood was given: one pentamer, a very dense antigen, complement to C5b-9, and free hemoglobin in the plasma within minutes.',
    src: ['im-flegel', 'im-barcellini-mark', 'im-smith'],
  },
];

/* ─────────────────────────── topic 2: dat ─────────────────────────── */

const T_DAT: Topic = {
  id: 'dat',
  name: 'The antiglobulin test',
  short: 'DAT and IAT',
  pillar: 'groups',
  hue: 325,
  icon: 'FlaskConical',
  oneLiner: 'One reagent, two questions: what is already on the cells, and what the serum will put on them.',
  bigIdeas: [
    'The antiglobulin reagent is a bridge. Everything that goes wrong goes wrong because the bridge was neutralised, diluted or never added.',
    'Washing is the test. Free globulin in the supernatant soaks up the antiglobulin before it reaches the cell.',
    'A positive DAT is a finding, not a diagnosis: it was positive in 1.4% of pretransfusion samples, and only 1.8% of those positives meant anything clinically.',
    'The monospecific pattern splits the differential: IgG points one way, C3d alone points to the cold, and the eluate settles auto against allo.',
    'A negative DAT does not exclude immune hemolysis: 3% to 11% of autoimmune hemolytic anemia sits below the reagent threshold.',
  ],
  tools: ['ahg-bench', 'grade-reader', 'dat-tree'],
  facts: [
    {
      title: 'The words, defined',
      body: '- Direct antiglobulin test (DAT): antiglobulin added to the patient\'s washed red cells, to show globulin already bound in vivo.\n- Indirect antiglobulin test (IAT): serum incubated with reagent cells first, then washed and tested. The screen, the panel and the antiglobulin crossmatch are all indirect tests.\n- Polyspecific reagent: anti-IgG plus anti-C3d. Monospecific: one or the other alone.\n- Check cells (Coombs control): IgG-coated cells added to a negative tube; they must agglutinate or the result is void.\n- Eluate: antibody stripped off the red cells and tested against a panel. Elution is the procedure.\n- Adsorption: removing antibody from serum using red cells, to uncover what is underneath.\n- LISS and PEG: enhancement media that cut incubation to about 15 minutes by reducing the charge barrier or excluding water.\n- Prozone: antibody excess making the neat tube weaker than a dilution further along.\n- Gel (column agglutination) and solid phase: alternatives to the tube with standardised reading and a stable endpoint.',
      src: ['im-ahg-insert', 'im-chaudhary', 'im-johnson'],
    },
    {
      title: 'The tube method, step by step',
      body: 'For an indirect test: serum plus reagent cells, incubate 30 to 60 minutes at 37 °C in saline (15 with LISS or PEG), wash 3 to 4 times with a large excess of saline, decant hard, add 2 drops of antiglobulin, spin 900 to 1000 g for 10 seconds, resuspend gently and grade. A DAT skips the incubation: the cells come straight from the EDTA tube and are washed. Every negative tube gets check cells.',
      src: ['im-ahg-insert'],
    },
    {
      title: 'Why washing is the whole test',
      body: 'Antiglobulin is an antibody against human globulin. Any unbound IgG still in the supernatant will neutralise it before it reaches the cell-bound IgG, so an unwashed or under-washed test reads negative on heavily coated cells. Carried-over saline dilutes the reagent below its working concentration, which is why the insert says to leave a dry cell button. Delay between the last wash and adding the reagent lets low-affinity antibody drop off again.',
      src: ['im-ahg-insert', 'im-chaudhary'],
    },
    {
      title: 'How much has to be there to be seen',
      body: '- Tube DAT: about 100 to 500 IgG molecules per cell.\n- The commercial reagent could not call a sample positive below roughly 500 molecules per cell.\n- Healthy red cells carry about 33 (SD 13) IgG molecules per cell by immunoradiometric assay.\n- Patients with DAT-negative AIHA averaged 179 molecules per cell against 1397 in DAT-positive patients: real antibody, under the reading threshold.\n- Flow cytometry reaches about 35 molecules per cell.',
      src: ['im-chaudhary', 'im-kalfa'],
    },
    {
      title: 'Tube against gel against solid phase',
      body: 'Gel cards hold the antiglobulin in the column, so the cells meet it as they are centrifuged through: there is no wash phase and a negative card needs no check cells. Reading is by how high the cells stop, which is stable for hours and easy to photograph and review; reported DAT sensitivity by column agglutination was 93.5%. Solid phase binds reagent cells or antibody to the well and reads adherence, and is readily automated. The tube keeps two advantages: it can be prewarmed or run cold at will, and hemolysis in the tube is itself a readable positive.',
      src: ['im-chaudhary', 'im-johnson'],
      varies: true,
    },
    {
      title: 'False negatives and false positives',
      body: 'False negatives, in order of frequency:\n- Too few washes, or none.\n- Antiglobulin added late after washing, or omitted.\n- Inactive reagent, which is exactly what check cells detect.\n- Low-affinity antibody washed off: repeat using ice-cold saline in a refrigerated centrifuge.\n- Under-centrifugation, or shaking the button so hard that weak agglutinates break up.\n- An antibody the reagent does not see: IgA, monomeric IgM, or IgG below the reading threshold.\nFalse positives: over-centrifugation packs the button so that it comes up in clumps, and non-specific uptake of reagent or a contaminated reagent does the same. A DAT is taken into EDTA because chelating calcium stops complement fixing in the tube after the draw: a clotted or refrigerated sample invites a C3d-positive DAT that means nothing.',
      src: ['im-ahg-insert', 'im-chaudhary', 'im-bsh-primary'],
    },
    {
      title: 'Grading and scoring',
      body: '- 4+ one solid agglutinate, no free cells, score 12.\n- 3+ a few large agglutinates in a clear background, 10.\n- 2+ many medium agglutinates, clear background, 8.\n- 1+ many small agglutinates in a cloudy background, 5. This is the titration endpoint.\n- w barely visible, 2.\n- Mixed field: agglutinates floating among free cells. Think recent transfusion, transplant, a subgroup such as A3, or a fading delayed reaction.\n- Hemolysis counts as a positive reaction, and only with fresh serum.',
      src: ['im-grades'],
    },
    {
      title: 'When to order a DAT, and when not to',
      body: 'Order it for suspected immune hemolysis, a transfusion reaction work-up, suspected hemolytic disease of the fetus and newborn, and suspected drug-induced hemolysis. Do not order it as a screen: in 22 517 crossmatch samples the DAT was positive in 330 (1.4%), and the predictive value of a positive was 1.8% of those positives and 0.02% of all tests. A positive DAT with no anemia, no reticulocytosis, normal LDH and a normal haptoglobin is a laboratory finding and not a disease.',
      src: ['im-lopez', 'im-clark'],
    },
    {
      title: 'The monospecific pattern, read properly',
      body: 'A monospecific DAT is mandatory in the work-up of autoimmune hemolysis.\n- IgG alone or IgG with weak C3: warm autoantibody, hemolytic disease of the newborn, a delayed hemolytic reaction, a drug, or passenger IgG.\n- C3d alone: cold agglutinin disease or syndrome, paroxysmal cold hemoglobinuria, or complement fixed in the tube by a benign cold agglutinin.\n- In an acute hemolytic transfusion reaction the DAT is often only weakly positive or mixed field, and may be negative once the incompatible cells have been destroyed. Calling C3d-positive an acute reaction pattern is a common teaching error.',
      src: ['im-jager', 'im-garratty10', 'im-berentsen'],
    },
    {
      title: 'The eluate and the last wash control',
      body: 'The eluate answers the one question the DAT cannot: is the bound IgG an autoantibody or an alloantibody on transfused cells? A panagglutinating eluate means auto; a pattern means allo. The last wash must be tested alongside: if it reacts, serum antibody was carried through, and neither a positive nor a negative eluate can be interpreted. A non-reactive eluate with a valid last wash is a real result, usually benign, and DAT strength tracks the serum IgG concentration in those patients.',
      src: ['im-jager', 'im-clark', 'im-johnson'],
    },
    {
      title: 'DAT-negative autoimmune hemolytic anemia',
      body: '3% to 11% of warm AIHA is DAT negative; the paediatric literature puts it up to 11% and the adult consensus at 5% to 10%, and in one gel-based series 3% were caught only by elution. Causes are IgG below the reading threshold, low-affinity IgG washed off during the procedure, IgA-only or monomeric IgM antibodies. If the clinical picture fits, treat for AIHA and ask the reference laboratory for elution, cold-wash technique, more sensitive reagents or flow cytometry rather than waiting for a positive DAT.',
      src: ['im-kalfa', 'im-jager', 'im-bsh-primary', 'im-voulgaridou'],
      varies: true,
    },
    {
      title: 'Drug-induced immune hemolysis: four mechanisms',
      body: '- Drug adsorption (hapten): the drug sits on the membrane and antibody binds it. Penicillin at high intravenous dose is the model. DAT IgG, extravascular.\n- Immune complex or ternary complex: antibody recognises drug and membrane together. Ceftriaxone and piperacillin behave this way, with C3 on the cells and brisk intravascular hemolysis.\n- True autoantibody, drug independent: fludarabine, and the checkpoint inhibitors. The serology cannot be told from warm AIHA and drug-specific testing is not indicated.\n- Non-immunological protein adsorption: the drug modifies the membrane so that plasma proteins stick. Cefotetan and beta-lactamase inhibitors do this; the DAT is positive without hemolysis.',
      src: ['im-garratty07', 'im-bsh-secondary'],
    },
    {
      title: 'Drug work-up in practice',
      body: 'In the Los Angeles reference series of the last decade, 67% of cases were cephalosporins and 17% piperacillin; between 1995 and 2004, 82% were second and third generation cephalosporins and 72% of those cefotetan. The DAT is almost always positive for IgG and/or C3 and the routine eluate is usually non-reactive, because the antibody needs the drug. Reference testing uses drug-treated cells or the drug in the test system; ceftriaxone-coated cells cannot be made, so it needs the immune-complex method, and serum for cefotetan is diluted 1 in 100 because normal sera react at 1 in 20. Stop the drug: recovery usually takes 1 to 2 weeks, and about 55% of these patients need transfusion.',
      src: ['im-garratty07', 'im-garratty10', 'im-bsh-secondary'],
    },
    {
      title: 'Checkpoint inhibitors, and a 2026 wrinkle',
      body: 'In 14 reported cases of checkpoint-inhibitor AIHA the median onset was 55 days after the first dose (IQR 22 to 110), the hemoglobin nadir was 6.3 g/dL (63 g/L), and the DAT was negative in 5 of 13 tested: a negative DAT does not clear the drug. Separately, nipocalimab blocks the neonatal Fc receptor and the 2026 label reports a reduction in total IgG and in anti-red-cell IgG autoantibody; the label does not report an effect on DAT strength, so do not assume a weakening DAT on treatment means anything about the hemolysis.',
      src: ['im-leaf', 'im-imaavy'],
      updated: 'Updated 2026',
    },
  ],
  traps: [
    'Reporting a negative tube test without check cells. Until they agglutinate you have not shown the antiglobulin was active.',
    'Chasing a positive DAT in a patient with no anemia, normal LDH and normal haptoglobin. Its predictive value is about 2%.',
    'Taking a polyspecific positive as the answer. Monospecific testing is what splits IgG from C3d, and the consensus calls it mandatory.',
    'Reading a non-reactive eluate without the last wash control: a reactive last wash makes the whole elution uninterpretable.',
    'Treating a negative DAT as proof that hemolysis is not immune: 3% to 11% of warm AIHA is DAT negative.',
    'Sending a clotted or refrigerated sample for a DAT, then explaining the C3d as cold agglutinin disease.',
  ],
};

const Q_DAT: Question[] = [
  {
    id: 'dat-1', topic: 'dat',
    stem: 'A technologist runs a DAT on a patient with brisk hemolysis and heavily coated cells, and gets a clean negative. Check cells added to the tube fail to agglutinate. What happened?',
    choices: [
      'The antibody is IgA and the reagent does not detect it',
      'The cells were over-centrifuged',
      'The antiglobulin was not active: the result is void',
      'The patient has DAT-negative autoimmune hemolytic anemia with low-affinity IgG',
    ],
    answer: 2,
    why: 'Check cells are IgG-coated cells that must agglutinate in a negative tube; when they do not, active antiglobulin was not present, usually because the washing was inadequate and free globulin neutralised the reagent, or because the reagent was omitted or inactive. The result cannot be reported at all, so no conclusion about IgA, centrifugation or DAT-negative disease can be drawn until the test is repeated.',
    src: ['im-ahg-insert'],
  },
  {
    id: 'dat-2', topic: 'dat',
    stem: 'A woman with clear hemolysis, spherocytes and a reticulocytosis has a repeatedly negative DAT by tube and by gel. What is the most useful next step?',
    choices: [
      'Conclude the hemolysis is not immune and investigate a red cell membrane disorder',
      'Ask the reference laboratory for elution and more sensitive methods',
      'Repeat the DAT weekly until it turns positive',
      'Start rituximab and repeat the DAT in a month',
    ],
    answer: 1,
    why: 'DAT-negative AIHA accounts for 3% to 11% of cases: patients averaged 179 IgG molecules per cell against a reagent threshold near 500, and low-affinity antibody can be washed off during a standard procedure. The reference laboratory can elute, wash in ice-cold saline and use flow cytometry, whereas repeating the same insensitive test or jumping to second-line treatment answers nothing.',
    src: ['im-kalfa', 'im-chaudhary'],
  },
  {
    id: 'dat-3', topic: 'dat',
    stem: 'A monospecific DAT on a 62-year-old with anemia and acrocyanosis is anti-IgG negative and anti-C3d 4+. The cold agglutinin titer at 4 °C is 512. Which single result tells you whether this antibody harms the patient?',
    choices: [
      'The titer of 512',
      'The strength of the C3d reaction',
      'The eluate result',
      'The thermal amplitude',
    ],
    answer: 3,
    why: 'A titer measured at 4 °C says how much antibody is present, not whether it binds at temperatures the blood actually reaches; thermal amplitude above 28 to 30 °C is what makes a cold agglutinin pathological. The C3d grade reflects complement already fixed rather than ongoing activity, and the eluate is non-reactive in cold agglutinin disease because IgM leaves the cell on warming.',
    src: ['im-berentsen', 'im-johnson'],
  },
  {
    id: 'dat-4', topic: 'dat',
    stem: 'A man on day 6 of piperacillin-tazobactam for a foot infection becomes acutely anemic with hemoglobinuria. The DAT is IgG 1+ and C3d 3+; the eluate is non-reactive and the last wash is negative. What is the best explanation?',
    choices: [
      'A drug-dependent antibody that needs the drug present',
      'Warm autoimmune hemolytic anemia with a weak autoantibody',
      'A delayed hemolytic transfusion reaction',
      'Non-immunological protein adsorption from the tazobactam',
    ],
    answer: 0,
    why: 'A drug-dependent antibody only reacts when the drug is in the test system, so the routine eluate made without drug is non-reactive while the DAT is positive, and piperacillin characteristically causes complement-mediated intravascular hemolysis. A warm autoantibody would give a panagglutinating eluate, a delayed reaction needs a transfusion to restimulate, and non-immunological adsorption gives a positive DAT without hemolysis.',
    src: ['im-garratty07', 'im-bsh-secondary'],
  },
  {
    id: 'dat-5', topic: 'dat',
    stem: 'Which statement about gel column testing is correct?',
    choices: [
      'The cells are washed inside the column before the antiglobulin is added',
      'A negative gel card still requires check cells',
      'The antiglobulin is already in the gel, so there is no wash phase',
      'Hemolysis in the column is read as a positive reaction',
    ],
    answer: 2,
    why: 'In column agglutination the antiglobulin is suspended in the gel and the cells meet it as they are centrifuged through, which removes the wash step and with it the commonest cause of a false negative, and makes check cells unnecessary. Hemolysis as a readable positive belongs to the tube method with fresh serum.',
    src: ['im-chaudhary', 'im-ahg-insert'],
  },
  {
    id: 'dat-6', topic: 'dat',
    stem: 'A hospital proposes adding a DAT to every pretransfusion sample to improve safety. What does the evidence say?',
    choices: [
      'It would detect most delayed reactions before they happen',
      'It is required by 21 CFR 606.151 for all recipients',
      'It should replace the antibody screen in patients who have been transfused before',
      'Low yield: positive in 1.4% of samples, and only 1.8% of those mattered',
    ],
    answer: 3,
    why: 'In a series of 22 517 crossmatch samples the DAT was positive in 330 (1.4%) and the predictive value of a positive result was 1.8% of positives, 0.02% of all tests, so routine testing mostly generates investigation of findings with no clinical meaning. The regulation specifies compatibility testing and the 3-day sample rule but does not mandate a routine DAT, and the DAT cannot substitute for a screen because it looks at cells rather than serum.',
    src: ['im-lopez', 'im-cfr606'],
  },
  {
    id: 'dat-7', topic: 'dat',
    stem: 'An indirect antiglobulin test is set up with PEG and read after 5 minutes of incubation at 37 °C instead of 15. A weak anti-Jka is present. What is the likely result and why?',
    choices: [
      'Negative or weaker: sensitization is incomplete at 5 minutes',
      'Falsely strong, because PEG concentrates the antibody in the tube',
      'Unchanged, because PEG acts immediately on contact with the cells',
      'Hemolysis, because Kidd antibodies fix complement',
    ],
    answer: 0,
    why: 'Enhancement media shorten the required incubation to about 15 minutes but do not abolish it, so cutting the time reduces the antibody actually bound and a weak Kidd antibody is exactly the one that then disappears. PEG works by excluding water to favour antibody uptake rather than by concentrating antibody, and complement-mediated hemolysis in the tube needs fresh serum and is not the expected reading here.',
    src: ['im-ahg-insert', 'im-chaudhary'],
  },
  {
    id: 'dat-8', topic: 'dat',
    stem: 'A patient transfused 8 days ago has a DAT showing mixed-field agglutination with anti-IgG. What does mixed field tell you?',
    choices: [
      'The reagent was contaminated with human globulin during its preparation',
      'Two red cell populations: coated donor cells among the patient\'s own',
      'Both IgG and complement are bound',
      'The antibody is a cold agglutinin active at 30 °C',
    ],
    answer: 1,
    why: 'Mixed field means agglutinates floating among free cells, which is the appearance of two populations, and after a recent transfusion it points to antibody coating the donor cells, as in a delayed hemolytic reaction; a transplant or an ABO subgroup such as A3 does the same. It is not a reagent fault, says nothing about which globulins are bound, and has no bearing on thermal amplitude.',
    src: ['im-grades', 'im-lifeblood'],
  },
];

const F_DAT: Flashcard[] = [
  { id: 'fc-dat-1', topic: 'dat', front: 'DAT against IAT', back: 'DAT: antiglobulin on the patient\'s washed cells, asking what is bound in vivo. IAT: serum incubated with reagent cells first. The screen, panel and antiglobulin crossmatch are all indirect tests.' },
  { id: 'fc-dat-2', topic: 'dat', front: 'What do check cells prove?', back: 'That active antiglobulin was in the tube. They are IgG-coated cells added to every negative tube test; if they do not agglutinate the result is void. A negative gel card does not need them.' },
  { id: 'fc-dat-3', topic: 'dat', front: 'Why wash 3 to 4 times?', back: 'Unbound serum globulin neutralises the antiglobulin before it reaches cell-bound IgG. Carried-over saline dilutes the reagent, so the button must be decanted dry.' },
  { id: 'fc-dat-4', topic: 'dat', front: 'DAT detection thresholds', back: 'Tube about 100-500 IgG molecules per cell; the commercial reagent misses below about 500; normal cells carry about 33; flow cytometry reaches about 35.' },
  { id: 'fc-dat-5', topic: 'dat', front: 'Grades and scores', back: '4+ one solid clump (12), 3+ a few large (10), 2+ many medium (8), 1+ many small in a cloudy background (5), w barely visible (2). 1+ is the titration endpoint.' },
  { id: 'fc-dat-6', topic: 'dat', front: 'Mixed field means', back: 'Two populations: recent transfusion, a transplant, an ABO subgroup such as A3, or a fading delayed hemolytic reaction.' },
  { id: 'fc-dat-7', topic: 'dat', front: 'What does an eluate answer?', back: 'Auto or allo. Panagglutinin equals autoantibody; a pattern equals alloantibody on transfused cells. The last wash control must be negative or the elution cannot be read.' },
  { id: 'fc-dat-8', topic: 'dat', front: 'Predictive value of a positive DAT', back: 'In 22 517 pretransfusion samples the DAT was positive in 1.4%, and only 1.8% of those positives mattered clinically. It is not a screening test.' },
  { id: 'fc-dat-9', topic: 'dat', front: 'DAT-negative AIHA', back: '3% to 11% of warm AIHA. Causes: IgG under the reading threshold (mean 179 molecules per cell), low-affinity IgG washed off, IgA or monomeric IgM. Treat on the clinical picture.' },
  { id: 'fc-dat-10', topic: 'dat', front: 'Four drug mechanisms', back: 'Hapten (penicillin), immune complex (ceftriaxone, piperacillin, often intravascular), drug-independent autoantibody (fludarabine, checkpoint inhibitors), non-immunological protein adsorption (cefotetan).' },
  { id: 'fc-dat-11', topic: 'dat', front: 'Why is the DAT sample EDTA?', back: 'Chelating calcium stops complement fixing in the tube after the draw. A clotted or refrigerated sample can give a meaningless C3d-positive DAT.' },
];

const C_DAT: CaseFile[] = [
  {
    id: 'case-dat-1', topic: 'dat',
    title: 'The negative that was not',
    setting: 'A 34-year-old woman is admitted with a hemoglobin of 6.2 g/dL (62 g/L), jaundice, reticulocytes 9% and spherocytes on the film. The night technologist reports the DAT as negative.',
    steps: [
      {
        prompt: 'Before accepting the result, what do you check in the worksheet?',
        data: [
          { label: 'Hemoglobin', value: '6.2 g/dL (62 g/L)', flag: 'low' },
          { label: 'Reticulocytes', value: '9%', flag: 'high' },
          { label: 'LDH', value: '460 U/L', flag: 'high' },
          { label: 'Haptoglobin', value: '<10 mg/dL', flag: 'low' },
        ],
        choices: [
          { text: 'Whether check cells were added and agglutinated, and how many washes were done', correct: true, feedback: 'Right. A negative tube test is only a result if check cells agglutinated. Wash count and the time between washing and adding reagent explain most false negatives.' },
          { text: 'Whether the patient has been transfused in the past year', feedback: 'Useful history, but it does not validate tonight\'s negative result.' },
          { text: 'The ABO and Rh type', feedback: 'Relevant for issue, not for whether the DAT was technically valid.' },
          { text: 'Whether the sample was more than 3 days old', feedback: 'The 3-day rule governs compatibility testing in recently transfused or pregnant patients, not DAT validity.' },
        ],
      },
      {
        prompt: 'Check cells were not added. On repeat with 4 washes and check cells, the DAT is still negative with polyspecific and monospecific reagents, and the last wash is negative. What now?',
        choices: [
          { text: 'Ask for an eluate and send to the reference laboratory', correct: true, feedback: 'Right. In one gel-based series 3% of AIHA was diagnosable only by elution, and low-affinity IgG is retained by washing with ice-cold saline in a refrigerated centrifuge.' },
          { text: 'Report no evidence of immune hemolysis', feedback: 'With this degree of hemolysis and spherocytosis, a negative DAT does not exclude AIHA: 3% to 11% is DAT negative.' },
          { text: 'Give a unit of red cells and repeat the DAT once it has been transfused', feedback: 'Transfusion will add donor cells and confuse the serology without answering the question.' },
          { text: 'Request hereditary spherocytosis testing instead', feedback: 'Worth considering later, but first exclude the far commoner immune cause properly.' },
        ],
      },
      {
        prompt: 'Flow cytometry at the reference laboratory finds 210 IgG molecules per red cell. How do you explain this to the clinical team?',
        choices: [
          { text: 'Antibody is on the cells, below what the routine reagent can read', correct: true, feedback: 'Right. DAT-negative patients averaged 179 molecules per cell against 1397 in DAT-positive patients, with normal cells carrying about 33. The reagent threshold is about 500.' },
          { text: 'The flow result is a false positive, since the DAT is the gold standard', feedback: 'The DAT is the routine test, not a gold standard for the amount bound. Flow reaches about 35 molecules per cell.' },
          { text: '210 molecules per cell is within the normal range', feedback: 'Normal is about 33 with a standard deviation of 13. 210 is well above that.' },
          { text: 'It proves a drug-dependent antibody', feedback: 'Flow quantifies bound IgG. It says nothing about drug dependence.' },
        ],
      },
      {
        prompt: 'She needs blood tonight. What does the serology mean for issue?',
        choices: [
          { text: 'Phenotype or genotype her and issue the best matched units', correct: true, feedback: 'Right. A warm autoantibody, detectable or not, makes crossmatches incompatible. Match at least RH and K, run adsorptions to look for alloantibodies, and transfuse on clinical need.' },
          { text: 'Issue only crossmatch-compatible units', feedback: 'With an autoantibody there may be none, and waiting does not make the patient safer.' },
          { text: 'Electronic issue is appropriate since the screen is negative', feedback: 'Not with active hemolysis under investigation and an autoantibody suspected.' },
          { text: 'Withhold transfusion until steroids have worked', feedback: 'Steroids take days. A hemoglobin of 6.2 g/dL with ongoing hemolysis does not wait.' },
        ],
      },
    ],
    takeaway: 'A negative DAT is a statement about the reagent threshold, not about the patient. Validate it with check cells, then stop believing it if the clinical picture says otherwise.',
    src: ['im-ahg-insert', 'im-kalfa', 'im-chaudhary', 'im-johnson'],
  },
  {
    id: 'case-dat-2', topic: 'dat',
    title: 'Day 8 of cefotetan',
    setting: 'A 52-year-old man had bowel surgery with cefotetan prophylaxis. On day 8 his hemoglobin has fallen from 11.8 to 6.9 g/dL (118 to 69 g/L), he is jaundiced, and the blood bank reports a DAT of IgG 3+ and C3d 2+.',
    steps: [
      {
        prompt: 'He was transfused 2 units during surgery. Which two possibilities head the list?',
        data: [
          { label: 'Hemoglobin', value: '6.9 g/dL (69 g/L)', flag: 'low' },
          { label: 'LDH', value: '890 U/L', flag: 'high' },
          { label: 'Bilirubin, unconjugated', value: '3.4 mg/dL', flag: 'high' },
          { label: 'Antibody screen', value: 'Negative' },
        ],
        choices: [
          { text: 'A delayed hemolytic transfusion reaction and drug-induced immune hemolysis', correct: true, feedback: 'Right. Both present on about day 8 with a positive DAT, and the surgical transfusion plus a cephalosporin puts both firmly on the list.' },
          { text: 'Cold agglutinin disease and paroxysmal cold hemoglobinuria', feedback: 'Both would show C3d without IgG, and neither fits a post-operative course on a cephalosporin.' },
          { text: 'Hereditary spherocytosis and G6PD deficiency', feedback: 'Neither gives a positive DAT.' },
          { text: 'Sepsis and disseminated intravascular coagulation', feedback: 'Possible contributors, but they do not explain an IgG-positive DAT.' },
        ],
      },
      {
        prompt: 'The eluate is non-reactive against the panel; the last wash is negative. How does that change the balance?',
        choices: [
          { text: 'It favours a drug-dependent antibody', correct: true, feedback: 'Right. Drug-dependent antibodies need the drug in the system, so the standard eluate is typically non-reactive while the DAT is positive. In the reference series 67% of cases were cephalosporins.' },
          { text: 'It excludes immune hemolysis altogether', feedback: 'The DAT is 3+ with ongoing hemolysis. A non-reactive eluate narrows the cause; it does not remove it.' },
          { text: 'It confirms a delayed hemolytic reaction', feedback: 'A delayed reaction usually gives a pattern in the eluate, often before the serum screen turns positive.' },
          { text: 'It proves non-immunological protein adsorption', feedback: 'Cefotetan can do that, but non-immunological adsorption characteristically gives a positive DAT without hemolysis.' },
        ],
      },
      {
        prompt: 'What do you ask the reference laboratory for, and what do you tell the surgical team to do now?',
        choices: [
          { text: 'Test with drug-treated cells and with drug present; stop the cefotetan today', correct: true, feedback: 'Right. Cefotetan-treated cells are tested with serum diluted 1 in 100 because normal sera react at 1 in 20. Stopping the drug is the treatment: recovery usually takes 1 to 2 weeks.' },
          { text: 'Test with drug-treated cells, but continue the antibiotic until cultures return', feedback: 'Continuing the drug continues the hemolysis. Change to a structurally unrelated agent if cover is still needed.' },
          { text: 'Request a Donath-Landsteiner test and keep the patient warm', feedback: 'That is the PCH work-up, and the DAT pattern here is IgG-led.' },
          { text: 'Start plasma exchange', feedback: 'There is no role for exchange here. Stopping the drug and supporting the patient is the treatment.' },
        ],
      },
      {
        prompt: 'He is symptomatic at 6.9 g/dL. What about transfusion?',
        choices: [
          { text: 'Transfuse as clinically needed; about 55% of these patients do need red cells', correct: true, feedback: 'Right. The antibody is directed at the drug on the membrane, not at a red cell antigen, so donor cells survive normally once the drug is stopped.' },
          { text: 'Avoid transfusion: the donor cells will be destroyed as fast as his own', feedback: 'Not true for a drug-dependent antibody once the drug is withdrawn.' },
          { text: 'Give only washed red cells', feedback: 'Washing has no role here; it removes plasma proteins, not drug from the patient.' },
          { text: 'Transfuse only antigen-negative units', feedback: 'There is no red cell antigen to avoid: the target is the drug.' },
        ],
      },
      {
        prompt: 'What goes in the discharge summary?',
        choices: [
          { text: 'Cefotetan-induced immune hemolytic anemia, with a drug allergy alert', correct: true, feedback: 'Right. The alert is the whole point: re-exposure can reproduce the event, and the next team will not re-derive this from a positive DAT.' },
          { text: 'Autoimmune hemolytic anemia, treated', feedback: 'Wrong mechanism and wrong implication: it suggests immunosuppression rather than drug avoidance.' },
          { text: 'Delayed hemolytic transfusion reaction with an antibody that was never identified', feedback: 'It would trigger pointless antigen-negative issue for life while leaving the real culprit unrecorded.' },
          { text: 'Anemia of unknown cause for outpatient follow-up', feedback: 'The cause is known and the record is what prevents a recurrence.' },
        ],
      },
    ],
    takeaway: 'A positive DAT with a non-reactive eluate in a patient on a cephalosporin is drug-induced until proved otherwise. Stopping the drug is the treatment, and the allergy record is the prevention.',
    src: ['im-garratty07', 'im-garratty10', 'im-bsh-secondary'],
  },
];

/* ─────────────────────────── topic 3: aiha ─────────────────────────── */

const T_AIHA: Topic = {
  id: 'aiha',
  name: 'Autoimmune hemolytic anemia and transfusion',
  short: 'AIHA',
  pillar: 'groups',
  hue: 310,
  icon: 'Thermometer',
  oneLiner: 'Five entities, one bench, and the decision that matters: whether to transfuse a patient whose crossmatch will never be compatible.',
  bigIdeas: [
    'Temperature sorts the diagnosis: where the antibody binds decides the DAT pattern, the organ that clears the cells and the treatment.',
    'Thermal amplitude, not titer, decides whether a cold antibody harms the patient.',
    'Incompatible is not the same as unsafe. Life-threatening anemia is transfused with ABO, Rh and K matched blood rather than delayed.',
    'The real risk under an autoantibody is the alloantibody it hides: 12% to 54% of warm AIHA patients have one, mostly against RH and K.',
    'Children are different: paroxysmal cold hemoglobinuria dominates in small children, Evans syndrome is common, and an underlying immune defect must be looked for.',
  ],
  tools: ['aiha-lab', 'thermal-amp', 'aiha-transfuse'],
  facts: [
    {
      title: 'The five entities, defined',
      body: '- Warm AIHA: IgG autoantibody with optimal binding at 37 °C, DAT IgG with or without C3, panagglutinating eluate. 65% of AIHA.\n- Cold agglutinin disease (CAD): a clonal IgM cold agglutinin with no overt lymphoma, DAT strongly C3d with no IgG, titer 64 or more at 4 °C. 29%.\n- Cold agglutinin syndrome (CAS): the same serology secondary to infection (Mycoplasma pneumoniae, Epstein-Barr virus) or aggressive lymphoma.\n- Mixed AIHA: IgG and C3 positive with a high-titer cold agglutinin still active at 30 °C and above. 5%.\n- Paroxysmal cold hemoglobinuria (PCH): a biphasic IgG, usually anti-P, binding in the cold and lysing on rewarming. 1% of AIHA overall, but a leading cause in small children.\n- Evans syndrome: AIHA with immune thrombocytopenia, at the same time or consecutively.',
      src: ['im-bsh-primary', 'im-jager', 'im-berentsen', 'im-bsh-secondary'],
    },
    {
      title: 'Cold agglutinin numbers that actually mean something',
      body: 'Healthy people carry cold agglutinins: at 4 °C the titer is usually below 1:64 and rarely exceeds 1:256. In cold hemagglutinin disease the titer is usually above 1:500 with a thermal amplitude of 30 °C or more; the consensus definition uses a titer above 64 at 4 °C, and a CAD series found a median titer of 512 (range 16 to 819 200). Occasional CAD has a titer under 64, which is why amplitude is the discriminating test: a titer measured at 4 °C cannot say whether an antibody binds in flowing blood.',
      src: ['im-bsh-primary', 'im-jager', 'im-berentsen', 'im-johnson'],
      varies: true,
    },
    {
      title: 'Why cold disease looks the way it does',
      body: 'IgM binds in the acral circulation, fixes C1 and makes C3b. On return to 37 °C the IgM falls off but C3b stays, so the monospecific DAT reads C3d with no IgG and the eluate is non-reactive. C3b-coated cells are cleared by liver macrophages, which carry the C3b receptor: extravascular hemolysis is the main mechanism in stable disease, with hemoglobinuria in about 15% during exacerbations. After Mycoplasma the agglutinin is usually anti-I; after infectious mononucleosis it is often anti-i, and only i is expressed on neonatal cells, with I predominating from about 18 months.',
      src: ['im-berentsen'],
    },
    {
      title: 'Paroxysmal cold hemoglobinuria',
      body: 'In a systematic review of 230 cases the median age was 5 years (IQR 2.6 to 51) with 51.7% aged 5 or under; upper respiratory infection preceded 88 cases, with onset about 2 weeks later. Median hemoglobin at presentation was 6.5 g/dL (65 g/L) and the nadir 5.5; dark urine was the commonest presenting sign at 68.8%. The DAT was C3-positive without IgG in about two thirds and negative in about 10%, so the Donath-Landsteiner test is what makes the diagnosis: patient serum with P-positive cells, 30 minutes in melting ice then 37 °C, lyses, while the same serum held at 37 °C throughout does not. IgG anti-P was found in 83% of the 71 cases in which specificity was reported.',
      src: ['im-jacobs'],
    },
    {
      title: 'Children are not small adults here',
      body: 'Childhood AIHA runs at about 0.8 per 100 000 under 18 years. Warm AIHA is diagnosed in more than half of episodes, but paroxysmal cold hemoglobinuria dominates the youngest group. Mortality reaches 4%. Reticulocytopenia with an absolute reticulocyte count below 120 x10^9/L was present in 39% at a median of 6 days, so an inadequate reticulocyte count does not argue against hemolysis. Evans syndrome accounts for up to 30% of childhood AIHA, and 65% of one 80-patient Evans cohort received a genetic diagnosis: screen for primary immunodeficiency and ALPS before committing to long-term immunosuppression. Giant cell hepatitis with AIHA presents in infancy, as early as the neonatal period.',
      src: ['im-voulgaridou', 'im-bsh-secondary'],
    },
    {
      title: 'Diagnostic work-up the consensus asks for',
      body: 'A monospecific DAT is mandatory: polyspecific positivity alone does not separate warm from cold disease. Every case needs a search for the cause behind it, because secondary AIHA changes the treatment: lymphoproliferative disease, lupus and other autoimmune disease, infection, immunodeficiency, drugs and, after transplant, alloimmune and autoimmune hemolysis together. Hemolysis is confirmed with hemoglobin, reticulocytes, LDH, haptoglobin, unconjugated bilirubin and the film, remembering that haptoglobin is the most sensitive marker and the last to recover.',
      src: ['im-jager', 'im-barcellini-mark'],
    },
    {
      title: 'First-line treatment',
      body: 'Warm AIHA: prednisolone 1 mg/kg/day, with about 80% responding at an equivalent of 60 to 100 mg/day; the consensus advises adding rituximab early in severe disease or when there is no prompt response to steroids. Standard rituximab is 375 mg/m2 weekly for 4 weeks. Cold agglutinin disease needing treatment: rituximab with or without bendamustine first line, not steroids, which work poorly in cold disease. Folic acid supplementation for all. Children: prednisone 1 to 2 mg/kg/day in the Italian paediatric recommendations, 2 to 6 mg/kg/day divided 8 to 12 hourly in a paediatric review, with a steroid response rate up to 80%.',
      src: ['im-bsh-primary', 'im-jager', 'im-ladogana', 'im-voulgaridou'],
      varies: true,
    },
    {
      title: 'What changed by 2026',
      body: 'Nipocalimab (Imaavy) was approved in August 2026 as the first drug licensed for warm AIHA, for adults and children aged 12 and over already treated with corticosteroids: 30 mg/kg intravenously, repeated every 4 weeks. It blocks the neonatal Fc receptor and lowers circulating IgG. In the pivotal trial a durable hemoglobin response, defined as hemoglobin 10 g/dL or more with a rise of at least 2 g/dL at three consecutive visits, occurred in 9 of 38 (23.7%) against 3 of 39 (7.7%) on placebo, a difference of 16.0 points (95% CI 0.1 to 31.9). Live vaccines are not recommended during treatment and dosing is delayed during active infection.',
      src: ['im-imaavy', 'im-fda-waiha'],
      updated: 'Updated 2026',
    },
    {
      title: 'Complement blockade in cold agglutinin disease',
      body: 'Sutimlimab, an anti-C1s antibody that blocks the classical pathway without touching the lectin or alternative pathways, is approved for hemolysis in adults with CAD: 6 500 mg for 39 to under 75 kg and 7 500 mg at 75 kg or more, weekly for two doses then every two weeks. In CADENZA 16 of 22 (72.7%) met the response criteria against 3 of 20 (15.0%) on placebo; in CARDINAL 13 of 24 (54%) responded. Vaccinate against encapsulated organisms at least 2 weeks before starting. Hemolysis returns after stopping: nine weeks after the last dose hemoglobin had fallen by about 2.4 g/dL.',
      src: ['im-enjaymo'],
      updated: 'Updated 2024',
    },
    {
      title: 'Thrombosis is part of the disease',
      body: 'A thrombotic event was recorded in 11% of patients in two large AIHA series, with an incidence of 19 per 1000 person-years against 1.9 in controls. Low molecular weight heparin prophylaxis is recommended for inpatients with an acute exacerbation. The risk tracks the activity of the hemolysis, not the steroid dose.',
      src: ['im-jager', 'im-bsh-primary'],
    },
    {
      title: 'Transfusion: never withheld for incompatibility',
      body: 'Presenting hemoglobin predicts the course: hazard ratios of 2.7, 2.4 and 2.2 were reported for a hemoglobin below 6 g/dL, 6.1 to 8 g/dL and 8.1 to 10 g/dL, and about two thirds of mixed AIHA presented below 6 g/dL. Where anemia is life threatening, ABO, Rh and K matched blood given now is more appropriate than delaying for a compatible crossmatch. In critical cases transfusion should not be avoided or delayed because of uncertainty in matching. Give a volume that relieves symptoms rather than several units at once, and use the in vivo biological test: 20 mL infused rapidly, 20 minutes of observation, then the remainder at the usual rate if nothing happens. In 450 transfused AIHA patients reactions occurred in 1.6% and none were hemolytic. For a stable patient with no cardiac symptoms the ordinary restrictive threshold below 7 g/dL (70 g/L) applies.',
      src: ['im-bsh-primary', 'im-jager', 'im-johnson'],
    },
    {
      title: 'The "least incompatible" fallacy',
      body: 'Crossmatching to find the least incompatible unit should be discouraged: the strength of a crossmatch reaction against a panreactive autoantibody does not predict how the cells will survive, and the phrase distracts from the only question that matters, which is whether an alloantibody is hiding underneath. Report what you did instead: phenotype or genotype matched at least for RH and K, adsorption studies performed or pending, and no alloantibody detected to date.',
      src: ['im-johnson'],
    },
    {
      title: 'The alloantibody under the autoantibody',
      body: 'About 30% of AIHA patients have an underlying alloantibody, most often Rh or K; in warm AIHA series the figure ranges from 12% to 54% with a mean of 38%, and at least half of those antibodies are directed at RH and K antigens. Autologous adsorption takes 3 to 4 hours and is not valid within about 3 months of transfusion; allogeneic adsorption takes 4 to 8 hours. Genotyping is a send-out of 48 to 72 hours but works after a recent transfusion, because the DNA comes from white cells. Send the sample before the next unit goes in.',
      src: ['im-bsh-primary', 'im-johnson'],
    },
    {
      title: 'Cold disease at the bedside and at the bench',
      body: 'Keep the patient warm, warm the room and the limbs, and use an in-line blood warmer in cold AIHA, which covers cold agglutinin disease, mixed AIHA and paroxysmal cold hemoglobinuria. The laboratory needs strict 37 °C and prewarmed technique to type and screen at all, and the sample must be kept warm in transit. In paroxysmal cold hemoglobinuria 72.6% of reviewed cases were transfused, a median of 2 units; P-negative blood is effectively unobtainable and is not required, and corticosteroids made no difference to length of stay in that review.',
      src: ['im-bsh-primary', 'im-berentsen', 'im-jacobs'],
    },
  ],
  traps: [
    'Asking the laboratory for the "least incompatible" unit. The grade of an autoantibody crossmatch predicts nothing about survival.',
    'Withholding red cells from a patient with life-threatening anemia because nothing is compatible.',
    'Judging a cold agglutinin by its titer. Healthy people have titers up to 1:256 at 4 °C; thermal amplitude is what matters.',
    'Forgetting the Donath-Landsteiner test in a small child with dark urine and a C3-only DAT, and calling it cold agglutinin disease.',
    'Transfusing cold blood through a cold line in cold AIHA.',
    'Treating a child for warm AIHA without screening for primary immunodeficiency or ALPS, when Evans syndrome is up to 30% of childhood cases.',
  ],
};

const Q_AIHA: Question[] = [
  {
    id: 'aiha-1', topic: 'aiha',
    stem: 'A 68-year-old woman has a hemoglobin of 5.1 g/dL (51 g/L), angina at rest, a 3+ IgG DAT and a panagglutinating eluate. No unit in the fridge is crossmatch compatible. What do you do?',
    choices: [
      'Wait for the reference laboratory genotype before transfusing anything',
      'Ask for the least incompatible unit and transfuse that',
      'Give intravenous immunoglobulin and withhold red cells',
      'Transfuse ABO, Rh and K matched units now, under observation',
    ],
    answer: 3,
    why: 'Where anemia is life threatening, matched blood now beats delaying for a compatibility that will never come, and in 450 transfused AIHA patients only 1.6% had any reaction and none were hemolytic. A genotype takes 48 to 72 hours, searching for the least incompatible unit predicts nothing about cell survival, and IVIG has a modest response rate and does nothing for oxygen delivery tonight.',
    src: ['im-bsh-primary', 'im-johnson'],
  },
  {
    id: 'aiha-2', topic: 'aiha',
    stem: 'A 5-year-old passes dark urine two weeks after a cold. Hemoglobin 6.1 g/dL (61 g/L), DAT anti-C3d 3+ and anti-IgG negative, cold agglutinin titer 4 at 4 °C. Which test confirms the diagnosis?',
    choices: [
      'Cold agglutinin titer repeated at 30 °C',
      'An eluate tested against a panel',
      'The Donath-Landsteiner biphasic test',
      'Flow cytometry for IgG molecules per red cell',
    ],
    answer: 2,
    why: 'A C3-only DAT with a low cold agglutinin titer and hemoglobinuria after a viral illness in a small child is paroxysmal cold hemoglobinuria, and the Donath-Landsteiner test demonstrates the biphasic antibody: lysis when the serum and P-positive cells are chilled then warmed, no lysis when kept at 37 °C throughout. The eluate is non-reactive at 37 °C because the antibody binds only in the cold, a cold titer at any temperature cannot show biphasic behaviour, and quantifying IgG per cell does not address specificity.',
    src: ['im-jacobs', 'im-bsh-primary'],
  },
  {
    id: 'aiha-3', topic: 'aiha',
    stem: 'A man with cold agglutinin disease has a titer of 1024 at 4 °C and a thermal amplitude of 22 °C. He is anemic but has no acrocyanosis and his hemolytic markers are mild. What should the report emphasise?',
    choices: [
      'The narrow amplitude: his blood never gets that cold',
      'The high titer, which predicts the severity of the hemolysis',
      'That a blood warmer is contraindicated in cold agglutinin disease',
      'That the DAT should be repeated with a monospecific anti-IgG reagent',
    ],
    answer: 0,
    why: 'Thermal amplitude decides clinical relevance, and an antibody that stops binding at 22 °C has little access to flowing blood even if the 4 °C titer is high, which is why the cold titer is considered an overused test. A warmer is helpful rather than contraindicated in cold disease, and repeating the DAT with anti-IgG will stay negative because IgM leaves the cell on warming.',
    src: ['im-berentsen', 'im-johnson'],
  },
  {
    id: 'aiha-4', topic: 'aiha',
    stem: 'Which first-line treatment pairing is correct?',
    choices: [
      'Warm AIHA: rituximab. Cold agglutinin disease: prednisolone',
      'Warm AIHA: prednisolone. CAD: rituximab, with or without bendamustine',
      'Both: high-dose steroid followed by splenectomy if there is no response',
      'Both: sutimlimab',
    ],
    answer: 1,
    why: 'Corticosteroids remain first line in warm AIHA at 1 mg/kg/day with about 80% responding, and the consensus adds rituximab early in severe disease or when the steroid response is not prompt; cold agglutinin disease responds poorly to steroids, so rituximab with or without bendamustine is first line there. Sutimlimab is licensed for hemolysis in adults with CAD rather than as a first-line agent for both, and splenectomy is not a first-line option.',
    src: ['im-jager', 'im-bsh-primary', 'im-enjaymo'],
  },
  {
    id: 'aiha-5', topic: 'aiha',
    stem: 'A 14-year-old with warm AIHA has failed steroids and rituximab. Which licensed option exists in 2026?',
    choices: [
      'Nipocalimab, 30 mg/kg every 4 weeks, from age 12',
      'Sutimlimab, 6 500 mg weekly',
      'Eculizumab, licensed for warm AIHA since 2025',
      'No drug is licensed for warm autoimmune hemolytic anemia at any age',
    ],
    answer: 0,
    why: 'Nipocalimab was approved in August 2026 as the first drug licensed for warm AIHA, for patients aged 12 and over already treated with corticosteroids, at 30 mg/kg every 4 weeks after an initial dose. Sutimlimab is licensed for hemolysis in adults with cold agglutinin disease and not for warm disease, and no complement inhibitor carries a warm AIHA licence.',
    src: ['im-imaavy', 'im-fda-waiha', 'im-enjaymo'],
  },
  {
    id: 'aiha-6', topic: 'aiha',
    stem: 'A patient with warm AIHA is to be transfused. What is the most important laboratory step before the unit is issued?',
    choices: [
      'Repeat the DAT to see whether the autoantibody has weakened since admission',
      'Perform a cold agglutinin titer',
      'Phenotype or genotype, and look for a hidden alloantibody',
      'Measure IgG molecules per cell by flow cytometry',
    ],
    answer: 2,
    why: 'The autoantibody reacts with everything and hides alloantibodies: 12% to 54% of warm AIHA patients carry one, mean 38%, and at least half are against RH and K antigens, so phenotyping or genotyping and adsorption studies are what make the next unit safer. Repeating the DAT, titrating cold agglutinins or quantifying bound IgG changes nothing about which unit to select.',
    src: ['im-johnson', 'im-bsh-primary'],
  },
  {
    id: 'aiha-7', topic: 'aiha',
    stem: 'An 8-year-old with new warm AIHA and a platelet count of 22 x10^9/L (22 000/µL) is started on prednisone. What else should be arranged?',
    choices: [
      'Immediate splenectomy for Evans syndrome',
      'Plasma exchange while waiting for the steroid to take effect',
      'Lifelong antigen-matched red cells',
      'Screening for primary immunodeficiency and ALPS',
    ],
    answer: 3,
    why: 'AIHA with immune thrombocytopenia is Evans syndrome, which accounts for up to 30% of childhood AIHA, and 65% of one 80-patient cohort received a genetic diagnosis, ALPS prominent among them, so screening changes both the treatment and the counselling. Splenectomy is not a first step in a child, matched red cells are a transfusion decision rather than a lifelong rule, and plasma exchange has no established role here.',
    src: ['im-voulgaridou', 'im-bsh-secondary'],
  },
  {
    id: 'aiha-8', topic: 'aiha',
    stem: 'A patient admitted with an acute exacerbation of warm AIHA, hemoglobin 6.0 g/dL (60 g/L), is started on steroids. Which supportive measure is specifically recommended?',
    choices: [
      'Aspirin for the duration of the steroid course',
      'Low molecular weight heparin prophylaxis',
      'Routine iron supplementation',
      'Prophylactic antibiotics while on steroids',
    ],
    answer: 1,
    why: 'Thrombosis complicated 11% of patients in two large AIHA series, at 19 events per 1000 person-years against 1.9 in controls, and low molecular weight heparin prophylaxis is recommended for inpatients with an acute exacerbation. Aspirin is not the recommended agent, iron is usually not deficient in hemolysis and folic acid is the supplement that is advised, and antibiotic prophylaxis is not a general recommendation for steroid treatment here.',
    src: ['im-jager', 'im-bsh-primary'],
  },
];

const F_AIHA: Flashcard[] = [
  { id: 'fc-aiha-1', topic: 'aiha', front: 'Shares of AIHA', back: 'Warm 65%, cold hemagglutinin disease 29%, mixed 5%, paroxysmal cold hemoglobinuria 1%. In small children PCH dominates.' },
  { id: 'fc-aiha-2', topic: 'aiha', front: 'Serology of cold agglutinin disease', back: 'Monospecific DAT strongly C3d with no IgG, cold agglutinin titer above 64 at 4 °C (median 512 in a CAD series), non-reactive eluate, thermal amplitude the test of relevance.' },
  { id: 'fc-aiha-3', topic: 'aiha', front: 'Cold agglutinins in healthy people', back: 'Titer usually below 1:64 at 4 °C and rarely above 1:256, reacting only in the cold. In cold hemagglutinin disease the titer is usually above 1:500 with amplitude 30 °C or more.' },
  { id: 'fc-aiha-4', topic: 'aiha', front: 'Donath-Landsteiner test', back: 'Patient serum with P-positive cells: 30 minutes in melting ice then 37 °C lyses; the same serum held at 37 °C does not. Confirms paroxysmal cold hemoglobinuria, usually IgG anti-P.' },
  { id: 'fc-aiha-5', topic: 'aiha', front: 'Paroxysmal cold hemoglobinuria in numbers', back: 'Median age 5 years, 51.7% aged 5 or under, onset about 2 weeks after an upper respiratory infection, median hemoglobin 6.5 g/dL, dark urine in 69%, 72.6% transfused, most acute cases over in about 2 weeks.' },
  { id: 'fc-aiha-6', topic: 'aiha', front: 'First-line treatment', back: 'Warm AIHA: prednisolone 1 mg/kg/day, about 80% respond; add rituximab 375 mg/m2 weekly x4 early if severe or no prompt response. CAD: rituximab with or without bendamustine, not steroids. Folic acid for all.' },
  { id: 'fc-aiha-7', topic: 'aiha', front: 'First drug licensed for warm AIHA', back: 'Nipocalimab, August 2026, age 12 and over after corticosteroids: 30 mg/kg IV every 4 weeks. Durable hemoglobin response 23.7% against 7.7% on placebo.' },
  { id: 'fc-aiha-8', topic: 'aiha', front: 'Sutimlimab', back: 'Anti-C1s, blocks the classical pathway only. 6 500 mg (39 to under 75 kg) or 7 500 mg (75 kg and over), weekly twice then every 2 weeks, for hemolysis in adults with CAD. Vaccinate 2 weeks ahead; hemolysis returns on stopping.' },
  { id: 'fc-aiha-9', topic: 'aiha', front: 'In vivo biological test', back: '20 mL of red cells infused rapidly, then 20 minutes of observation; if nothing happens, run the rest of the unit at the usual rate.' },
  { id: 'fc-aiha-10', topic: 'aiha', front: 'Alloantibody beneath a warm autoantibody', back: 'About 30% of AIHA patients overall, 12% to 54% in warm AIHA series (mean 38%), at least half against RH and K. Autologous adsorption 3-4 h, allogeneic 4-8 h, genotype 48-72 h.' },
  { id: 'fc-aiha-11', topic: 'aiha', front: 'Thrombosis in AIHA', back: '11% in two large series, 19 per 1000 person-years against 1.9 in controls. Low molecular weight heparin prophylaxis for inpatients in acute exacerbation.' },
];

const C_AIHA: CaseFile[] = [
  {
    id: 'case-aiha-1', topic: 'aiha',
    title: 'Nothing is compatible',
    setting: 'A 71-year-old man is admitted confused, with a hemoglobin of 4.8 g/dL (48 g/L) that was 7.9 four days ago. The blood bank reports a panreactive screen, an autocontrol positive, DAT IgG 4+ and C3d 1+, and no compatible unit.',
    steps: [
      {
        prompt: 'He has chest pain and is tachycardic at 124. What is the first decision?',
        data: [
          { label: 'Hemoglobin', value: '4.8 g/dL (48 g/L)', flag: 'low' },
          { label: 'Reticulocytes', value: '11%', flag: 'high' },
          { label: 'LDH', value: '510 U/L', flag: 'high' },
          { label: 'Haptoglobin', value: '<10 mg/dL', flag: 'low' },
          { label: 'Bilirubin, unconjugated', value: '3.1 mg/dL', flag: 'high' },
        ],
        choices: [
          { text: 'Transfuse ABO, Rh and K matched red cells now and start steroids', correct: true, feedback: 'Right. Life-threatening anemia is transfused with matched blood rather than delayed, and a presenting hemoglobin below 6 g/dL carries the highest hazard ratio for a poor course.' },
          { text: 'Hold transfusion until adsorption studies are complete', feedback: 'Autologous adsorption takes 3 to 4 hours and allogeneic 4 to 8. He has chest pain now.' },
          { text: 'Transfuse only after a compatible crossmatch is found', feedback: 'With a panreactive autoantibody there will be no compatible crossmatch. That is not a reason to withhold blood.' },
          { text: 'Give steroids alone and reassess in 24 hours', feedback: 'Steroids take days to work. Oxygen delivery is the immediate problem.' },
        ],
      },
      {
        prompt: 'The resident asks for "the least incompatible unit". How do you answer?',
        choices: [
          { text: 'Crossmatch strength predicts nothing; select the best phenotype match', correct: true, feedback: 'Right. Searching for the least incompatible unit should be discouraged, and the phrase hides the real question of whether an alloantibody is underneath.' },
          { text: 'Agree, and issue the unit with the weakest reaction', feedback: 'The weakest reaction does not mean the longest survival, and it gives false reassurance.' },
          { text: 'Explain that all units are equally unsafe and that none of them should be given', feedback: 'That is the opposite error: the units are usually survivable, and the anemia is not.' },
          { text: 'Ask for group O negative units, which bypass the problem', feedback: 'An autoantibody is not an ABO or D problem. Group O D-negative units are just as incompatible in the autocontrol.' },
        ],
      },
      {
        prompt: 'What should the laboratory start in parallel, and what has to be sent before the unit goes in?',
        choices: [
          { text: 'Send a sample for phenotype or genotype and start adsorptions', correct: true, feedback: 'Right. Genotyping works even after transfusion because the DNA comes from white cells, but a pre-transfusion phenotype is still worth having, and adsorptions are what uncover an alloantibody.' },
          { text: 'A cold agglutinin titer and thermal amplitude study', feedback: 'The DAT is IgG-led with only weak C3. Cold studies answer a different question.' },
          { text: 'Quantify IgG per cell by flow cytometry to grade the autoantibody', feedback: 'It confirms what the 4+ DAT already shows and does not help choose a unit.' },
          { text: 'A Donath-Landsteiner test', feedback: 'Reserved for a C3-only DAT with hemoglobinuria, usually in a child.' },
        ],
      },
      {
        prompt: 'The first unit is given over 2 hours with the biological test. He has no reaction. What else belongs in the admission orders?',
        choices: [
          { text: 'Folic acid and low molecular weight heparin prophylaxis', correct: true, feedback: 'Right. Folate is consumed by the marrow response, and thrombosis complicated 11% of patients in two large series, so prophylaxis is recommended during an acute exacerbation.' },
          { text: 'Iron infusion and aspirin', feedback: 'Iron is not depleted in hemolysis and aspirin is not the recommended prophylaxis.' },
          { text: 'Erythropoietin and a statin', feedback: 'Neither addresses immune destruction or the thrombotic risk.' },
          { text: 'Prophylactic broad-spectrum antibiotics', feedback: 'Not a general recommendation here; the specific gap is thromboprophylaxis.' },
        ],
      },
      {
        prompt: 'Four days of prednisolone 1 mg/kg have produced no rise and he has needed two further units. What does the consensus advise?',
        choices: [
          { text: 'Add rituximab early rather than waiting out the steroid', correct: true, feedback: 'Right. The consensus adds rituximab early in severe disease or where there is no prompt response to steroids; the standard course is 375 mg/m2 weekly for 4 weeks.' },
          { text: 'Double the steroid dose and wait another week', feedback: 'Routine escalation to high-dose steroid is not recommended and delays effective treatment.' },
          { text: 'Proceed to splenectomy this admission', feedback: 'Splenectomy comes later in the sequence, not after four days.' },
          { text: 'Start sutimlimab', feedback: 'Sutimlimab is licensed for hemolysis in adults with cold agglutinin disease, not for warm AIHA.' },
        ],
      },
    ],
    takeaway: 'In warm AIHA the serology is never the reason to withhold blood. Match what you can, transfuse what the patient needs, look for the alloantibody underneath, and escalate treatment early when steroids are not working.',
    src: ['im-bsh-primary', 'im-jager', 'im-johnson'],
  },
  {
    id: 'case-aiha-2', topic: 'aiha',
    title: 'Dark urine after a cold',
    setting: 'A 4-year-old girl, 16 kg, is brought in pale and listless. She had a runny nose and fever a fortnight ago. Her mother says the nappy this morning was "like cola".',
    steps: [
      {
        prompt: 'Hemoglobin 5.4 g/dL (54 g/L), DAT anti-C3d 3+, anti-IgG negative. What are you thinking?',
        data: [
          { label: 'Hemoglobin', value: '5.4 g/dL (54 g/L)', flag: 'low' },
          { label: 'DAT anti-C3d', value: '3+', flag: 'high' },
          { label: 'DAT anti-IgG', value: 'Negative' },
          { label: 'Cold agglutinin titer, 4 °C', value: '8' },
          { label: 'Urine dipstick', value: 'Blood +++, no red cells on microscopy' },
        ],
        choices: [
          { text: 'Paroxysmal cold hemoglobinuria: ask for a Donath-Landsteiner test', correct: true, feedback: 'Right. A C3-only DAT with a low cold agglutinin titer and hemoglobinuria after a viral illness in a child of this age is PCH until proved otherwise; the median age in 230 reviewed cases was 5 years.' },
          { text: 'Cold agglutinin disease: titrate the agglutinin at several temperatures', feedback: 'The titer of 8 is far below the 64 in the CAD definition, and CAD is a disease of older adults with a clonal IgM.' },
          { text: 'Warm AIHA with a weak autoantibody', feedback: 'Anti-IgG is negative and the eluate in PCH is non-reactive at 37 °C. The pattern does not fit.' },
          { text: 'Hemolytic uremic syndrome', feedback: 'Dipstick blood without red cells is hemoglobinuria, not hematuria, and HUS does not give a C3-positive DAT.' },
        ],
      },
      {
        prompt: 'How should the Donath-Landsteiner test be set up and read?',
        choices: [
          { text: 'Serum with P-positive cells, chilled then warmed, with a 37 °C control', correct: true, feedback: 'Right. The biphasic behaviour is the diagnosis: the antibody binds in the cold and the complement sequence completes on rewarming.' },
          { text: 'Serum with P-negative cells, kept at 4 °C and read for agglutination only', feedback: 'P-negative cells carry no target, and agglutination at 4 °C is a cold agglutinin test, not a DL test.' },
          { text: 'Patient cells with normal serum, incubated at 37 °C', feedback: 'That tests the cells, not the biphasic antibody in the serum.' },
          { text: 'An eluate from the patient\'s cells tested against a panel at 37 °C', feedback: 'It will be non-reactive, because the antibody only binds in the cold.' },
        ],
      },
      {
        prompt: 'She is tachycardic and needs red cells. What do you order?',
        data: [{ label: 'Weight', value: '16 kg' }, { label: 'Heart rate', value: '158', flag: 'high' }],
        choices: [
          { text: 'A small volume of ordinary matched red cells through an in-line blood warmer, slowly', correct: true, feedback: 'Right. Nearly three quarters of reviewed PCH cases were transfused, a median of 2 units. Keep the child and the blood warm; the paediatric recommendation is a volume that relieves symptoms, 3 to 5 mL/kg, over no more than 4 hours.' },
          { text: 'P-negative red cells, ordered from the national frozen bank', feedback: 'P-negative units are effectively unobtainable and are not required: ordinary units survive.' },
          { text: 'Washed red cells at room temperature', feedback: 'Washing does not help, and cold blood is exactly what provokes further hemolysis.' },
          { text: 'No transfusion: PCH is self-limiting', feedback: 'It usually is self-limiting, but not before a hemoglobin of 5.4 g/dL with tachycardia has been corrected.' },
        ],
      },
      {
        prompt: 'The parents ask whether she needs steroids and how long this lasts.',
        choices: [
          { text: 'Most acute cases settle in about two weeks, with or without steroids', correct: true, feedback: 'Right. Of 230 cases, 52 of 59 recent acute cases resolved after a median of 14 days, and corticosteroids made no significant difference to length of stay.' },
          { text: 'Lifelong prednisolone is needed to prevent relapse', feedback: 'PCH in children is typically a single post-infectious episode.' },
          { text: 'Rituximab is first line in children with PCH', feedback: 'Rituximab was used in only 10 of 230 cases, and most needed nothing beyond transfusion.' },
          { text: 'She will need a splenectomy if the urine is still dark in a week\'s time', feedback: 'Splenectomy has no place here: the clearance in PCH is complement-driven and the disease is self-limiting.' },
        ],
      },
      {
        prompt: 'What goes in the discharge letter for the general practitioner?',
        choices: [
          { text: 'Confirmed PCH with the DL result and advice to keep warm', correct: true, feedback: 'Right. The diagnosis, the test that made it, and what to watch for are what the next clinician needs; a recurrence after another virus is uncommon but recognised.' },
          { text: 'Autoimmune hemolytic anemia on steroids, follow up in a year', feedback: 'Wrong entity and wrong treatment record, and the follow-up interval is too long after a hemoglobin of 5.4 g/dL.' },
          { text: 'Cold agglutinin disease, avoid cold exposure permanently', feedback: 'The titer excludes CAD, and permanent restriction is not what this child needs.' },
          { text: 'Hematuria of uncertain cause, for urology review', feedback: 'There were no red cells in the urine. This was hemoglobinuria.' },
        ],
      },
    ],
    takeaway: 'In a small child with dark urine after a virus and a C3-only DAT, ask for the Donath-Landsteiner test, transfuse warmed ordinary blood if the anemia demands it, and expect resolution in about two weeks.',
    src: ['im-jacobs', 'im-ladogana', 'im-voulgaridou'],
  },
];

// @@EXPORT
export const DOMAIN: Domain = {
  sources: SOURCES,
  topics: [T_ANTIBODIES, T_DAT, T_AIHA],
  questions: [...Q_ANTIBODIES, ...Q_DAT, ...Q_AIHA],
  flashcards: [...F_ANTIBODIES, ...F_DAT, ...F_AIHA],
  cases: [...C_ANTIBODIES, ...C_DAT, ...C_AIHA],
  notConfirmed: [
    'The marker curves in the hemolysis tool are a teaching model built on sourced landmarks (reticuloendothelial ceiling, intravascular ceiling, the haptoglobin depletion band, LDH fold-rise, the 4 mg/dL bilirubin ceiling). The shapes themselves are not a validated pharmacokinetic model.',
    'Two modelling constants are not taken from a primary source in this domain: hemoglobin in packed red cells at 0.33 g/mL (from a normal MCHC of about 33 g/dL) and plasma volume at 40 mL/kg.',
    'Antigen site numbers per red cell are used only as orders of magnitude (ABO hundreds of thousands, Rh and Kidd tens of thousands). Site counts belong to the blood group domain and were not verified here.',
    'The half-life of free plasma hemoglobin (about 10 to 60 minutes) and of the hemoglobin-haptoglobin complex (about 12 hours) are animal data from dog and guinea pig studies.',
    'The mapping from molecules of IgG per cell to a reaction grade in the antiglobulin tool is a teaching scale. Only the reading thresholds are sourced: about 100 to 500 per cell for the tube, about 500 for the commercial reagent, about 33 on normal cells, about 35 for flow cytometry.',
    'The primary and secondary antibody curves are fitted to published landmarks (a quarter of antibodies gone within a month, half at 6 months, 60 to 70% at 5 years, a 31.6% real-world detection rate, a reaction window of 24 hours to 28 days). No published equation was used.',
    'The British Society for Haematology AIHA guidelines used here are the 2017 versions. A December 2026 search found no later BSH AIHA guideline.',
    'The haptoglobin cut-off of 25 mg/dL or less (83% sensitive, 96% specific) comes from a single 100-patient study quoted in a review, not from the primary report.',
    'A column agglutination DAT sensitivity of 93.5% is quoted from a review rather than from the primary method evaluation.',
    'Three sources were read in abstract or summary only: the 22 517-sample DAT audit (Sangre 1990, English abstract), the positive DAT with non-reactive eluate series (Immunohematology 1992, abstract), the real-world alloantibody detection rate paper (Transfusion 2016, abstract) and the checkpoint inhibitor AIHA series (Am J Hematol 2019, abstract).',
    'The First International Consensus full text was read as an open-access PDF of which the final portion, including the response criteria tables, could not be opened. Response definitions are therefore not quoted anywhere in this domain.',
    'Paediatric steroid dosing differs between sources: 1 to 2 mg/kg/day of prednisone in the Italian paediatric recommendations against 2 to 6 mg/kg/day divided 8 to 12 hourly in a paediatric review. Both are given, attributed.',
    'The cold agglutinin titre threshold for mixed AIHA is written as above 40 in the consensus text and as 1:64 or above elsewhere; the figure used in the tools is the consensus definition for cold agglutinin disease, above 64 at 4 °C.',
    'The statement that about two thirds presented with a hemoglobin below 6 g/dL appears in the consensus text beside the mixed-AIHA discussion; the exact population it describes is not stated unambiguously there.',
    'NCBI Bookshelf (StatPearls on the direct antiglobulin test) served a robot check and was not read; no attempt was made to reach it another way.',
  ],
};
