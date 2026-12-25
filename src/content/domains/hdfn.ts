import type { CaseFile, Domain, Flashcard, Question, Source, Topic } from '../types';

/* ─────────────────────────── sources ───────────────────────────
   Every number shown by a fact or a tool in this domain is checked in
   transfusion-work/verified-hdfn.md. Nothing from a copyrighted standard or
   practice bulletin is reproduced; rules are stated in our own words and cited. */
const SOURCES: Source[] = [
  { id: 'hd-acog181', label: 'Committee on Practice Bulletins. Practice Bulletin No. 181: Prevention of Rh D Alloimmunization. Obstet Gynecol 2017;130:e57-70', year: 2017, url: 'https://pubmed.ncbi.nlm.nih.gov/28742673/', note: 'copyrighted bulletin; the recommendations and rates were read in a hosted PDF copy and are restated here in our own words' },
  { id: 'hd-moise24', label: 'Management of red cell alloimmunization in pregnancy. Obstet Gynecol 2024;144:465-80', year: 2024, url: 'https://doi.org/10.1097/AOG.0000000000005709', note: 'abstract read in full on PubMed' },
  { id: 'hd-mari', label: 'Mari G and others. Noninvasive diagnosis by Doppler ultrasonography of fetal anemia due to maternal red-cell alloimmunization. N Engl J Med 2000;342:9-14', year: 2000, url: 'https://doi.org/10.1056/NEJM200001063420102', note: 'abstract read in full on PubMed' },
  { id: 'hd-psv', label: 'Perinatology.com middle cerebral artery peak systolic velocity calculator: expected median PSV = e^(2.31 + 0.04643 x gestational age in weeks)', year: 2026, url: 'https://perinatology.com/calculators/MCA.htm', note: 'secondary: the regression for the median used by the tool; the 1.5 MoM rule itself is from Mari 2000' },
  { id: 'hd-unity', label: 'Moise KJ and others. Nipocalimab in early-onset severe hemolytic disease of the fetus and newborn (UNITY). N Engl J Med 2024;391:526-37', year: 2024, url: 'https://doi.org/10.1056/NEJMoa2314466', note: 'abstract read in full on PubMed' },
  { id: 'hd-azalea', label: 'AZALEA: a study of nipocalimab in pregnancies at risk for severe hemolytic disease of the fetus and newborn, ClinicalTrials.gov NCT05912517', year: 2026, url: 'https://clinicaltrials.gov/study/NCT05912517' },
  { id: 'hd-imaavy', label: 'Johnson & Johnson: FDA approves IMAAVY (nipocalimab-aahu) for warm autoimmune hemolytic anemia, 24 August 2026 (gMG approved April 2025; HDFN still investigational)', year: 2026, url: 'https://www.jnj.com/media-center/press-releases/fda-approves-imaavy-nipocalimab-aahu-as-first-ever-treatment-for-warm-autoimmune-hemolytic-anemia-waiha-representing-a-landmark-advancement-for-patients', note: 'manufacturer announcement, used only for approval dates and indications' },
  { id: 'hd-murray', label: 'Murray NA, Roberts IAG. Haemolytic disease of the newborn. Arch Dis Child Fetal Neonatal Ed 2007;92:F83-8', year: 2007, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2675453' },
  { id: 'hd-rhogam', label: 'FDA package insert: RhoGAM Ultra-Filtered PLUS and MICRhoGAM, Rho(D) immune globulin (human)', year: 2026, url: 'https://www.fda.gov/media/190188/download' },
  { id: 'hd-winrho', label: 'FDA package insert: WinRho SDF, Rho(D) immune globulin intravenous (human)', year: 2026, url: 'https://fda.gov/media/77860/download' },
  { id: 'hd-runkel', label: 'Runkel B and others. Targeted antenatal anti-D prophylaxis for RhD-negative pregnant women: a systematic review. BMC Pregnancy Childbirth 2020;20:83', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7006196' },
  { id: 'hd-shortage', label: 'Rho(D) immune globulin shortage and fetal Rh(D) screening with cell-free DNA. Curr Opin Obstet Gynecol 2025;37:55-9', year: 2025, url: 'https://doi.org/10.1097/GCO.0000000000001011', note: 'abstract read in full on PubMed' },
  { id: 'hd-fmh', label: 'Li X, Li C, Liu T. Overview of detection methods of fetomaternal haemorrhage. Front Physiol 2025;16:1445757', year: 2025, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12021815' },
  { id: 'hd-weakd', label: 'AABB and College of American Pathologists Interorganizational Work Group on RHD Genotyping: joint statement on phasing in RHD genotyping for pregnant women and other females of childbearing potential with a serologic weak D phenotype', year: 2015, url: 'https://www.aabb.org/docs/default-source/default-document-library/positions/statement150722.pdf' },
  { id: 'hd-vaughan', label: 'Vaughan JI and others. Inhibition of erythroid progenitor cells by anti-Kell antibodies in fetal alloimmune anemia. N Engl J Med 1998;338:798-803', year: 1998, url: 'https://doi.org/10.1056/NEJM199803193381204', note: 'abstract read in full on PubMed' },
  { id: 'hd-kell24', label: 'Aykut S and others. Approach to pregnancy affected by Kell alloimmunization. Case Rep Obstet Gynecol 2024;2024:1929147', year: 2024, url: 'https://doi.org/10.1155/2024/1929147' },
  { id: 'hd-akron', label: 'Akron Children\u2019s maternal-fetal medicine practice guideline: management of the alloimmunized pregnancy, May 2024 (restating SMFM clinical guideline 8 and ACOG Practice Bulletin 192)', year: 2024, url: 'https://www.akronchildrens.org/files/2015576/file/mfm-management-of-alloimmunized-pregnancy-may-2024.pdf', note: 'secondary: a hospital guideline used for US titer and surveillance practice because the ACOG bulletin itself is copyrighted' },
  { id: 'hd-walhof', label: 'Walhof ML and others. Hemolytic disease of the fetus and newborn in the sensitizing pregnancy where anti-D was incorrectly identified as RhIG. J Clin Lab Anal 2022;36:e24323', year: 2022, url: 'https://doi.org/10.1002/jcla.24323' },
  { id: 'hd-pan23', label: 'Pan W and others. Fetal and neonatal outcome in severe alloimmunization managed with intrauterine transfusion: 18-year experience. Front Pediatr 2023;11:1157004', year: 2023, url: 'https://doi.org/10.3389/fped.2023.1157004' },
  { id: 'hd-rath11', label: 'Rath MEA and others. Hematological morbidity and management in neonates with hemolytic disease due to red cell alloimmunization. Early Hum Dev 2011;87:583-8', year: 2011, url: 'https://doi.org/10.1016/j.earlhumdev.2011.07.010', note: 'abstract read in full on PubMed' },
  { id: 'hd-petit', label: 'Zwiers C and others. Postponing early intrauterine transfusion with intravenous immunoglobulin treatment: the PETIT study on severe hemolytic disease of the fetus and newborn. Am J Obstet Gynecol 2018;219:291.e1-9', year: 2018, url: 'https://doi.org/10.1016/j.ajog.2018.06.007' },
  { id: 'hd-fnait25', label: 'Diagnosis and management of fetal and neonatal alloimmune thrombocytopenia. Transfus Med Hemother 2025;52:318-32', year: 2025, url: 'https://karger.com/tmh/article-split/52/5/318/932370' },
  { id: 'hd-ictmg', label: 'Lieberman L and others (ICTMG). Fetal and neonatal alloimmune thrombocytopenia: recommendations for evidence-based practice, an international approach. Br J Haematol 2019;185:549-62', year: 2019, url: 'https://doi.org/10.1111/bjh.15813', note: 'abstract read in full on PubMed' },
  { id: 'hd-kjaer17', label: 'Kj\u00e6r M and others. Fetal exposure to maternal human platelet antigen-1a does not induce tolerance (Norwegian screening cohort of more than 100 000 pregnancies). PLoS One 2017;12:e0182957', year: 2017, url: 'https://doi.org/10.1371/journal.pone.0182957' },
  { id: 'hd-burrows', label: 'Burrows RF, Kelton JG. Pregnancy in patients with idiopathic thrombocytopenic purpura: assessing the risks for the infant at delivery. Obstet Gynecol Surv 1993;48:781-8', year: 1993, url: 'https://doi.org/10.1097/00006254-199312000-00003', note: 'abstract read in full on PubMed' },
  { id: 'hd-bsh25', label: 'Regan F and others. Guideline for the investigation and management of red cell antibodies in pregnancy: a British Society for Haematology guideline. Transfus Med 2025;35:3-23', year: 2025, url: 'https://doi.org/10.1111/tme.13098', note: 'full text could not be opened; only the testing schedule from the BSH summary page is used' },
];

/* ─────────────────────────── topic 1: red cell alloimmunization in pregnancy ─────────────────────────── */
const HDFN: Topic = {
  id: 'hdfn',
  name: 'Red cell alloimmunization in pregnancy',
  short: 'HDFN',
  pillar: 'pregnancy',
  hue: 315,
  icon: 'Heart',
  oneLiner: 'One antibody, one antigen, and nine months of watching a number that is not the titer.',
  bigIdeas: [
    'The antibody tells you whether to worry. The titer tells you when to start looking. Only the Doppler tells you how anemic the fetus is.',
    'Anti-K is not a milder anti-D. It kills erythroid progenitors, so the fetus is anemic with few reticulocytes and the titer understates the danger.',
    'ABO incompatibility is in 15 to 25% of pregnancies and disease is in about 1% of group O mothers. It is the commonest cause of a positive newborn antiglobulin test and almost never the cause of hydrops.',
    'A positive antiglobulin test on a newborn is a finding, not a diagnosis: up to 15% of babies of D-negative mothers given antenatal immune globulin are positive from the injection alone.',
    'The mother is the better specimen. Her group, her current antibody screen and her immune globulin date answer the newborn question faster than anything drawn from the baby.',
  ],
  tools: ['placenta-lab', 'hdfn-pathway', 'cord-workup', 'abo-setup'],
  facts: [
    {
      title: 'Terms: the disease',
      body: '- Hemolytic disease of the fetus and newborn (HDFN): maternal IgG crosses the placenta, coats fetal red cells carrying an antigen the mother lacks, and those cells are cleared by fetal splenic macrophages. Anemia before birth, hyperbilirubinemia after it.\n- Alloimmunization (sensitization): the mother has made an antibody against a red cell antigen she does not carry, after a fetomaternal bleed or a transfusion.\n- Sensitizing event: anything that pushes fetal red cells into the maternal circulation, from delivery and miscarriage to amniocentesis, version and abdominal trauma.\n- Hydrops fetalis: fluid in two or more fetal compartments (skin, pleura, pericardium, abdomen). The end stage of fetal anemia.\n- Eluate: the antibody stripped off the baby\u2019s red cells and then identified against reagent cells. It names what is coating them; the direct antiglobulin test only says that something is.',
      src: ['hd-murray', 'hd-moise24'],
    },
    {
      title: 'Terms: what is measured',
      body: '- Antibody screen: maternal plasma against two or three reagent screening cells at 37 \u00b0C through the antiglobulin phase.\n- Titer: the highest doubling dilution still reacting, reported as the reciprocal, so 1:16 is written 16. One tube is one dilution step; only a change of two dilutions (a fourfold change) against the previous sample run beside it counts as real.\n- Critical titer: the titer at or above which fetal anemia needing transfusion becomes a real possibility, so surveillance switches from serology to Doppler.\n- MCA-PSV: peak systolic velocity in the fetal middle cerebral artery, reported as multiples of the median (MoM) for gestational age. Anemic blood is thinner and faster.\n- Cell-free fetal DNA: placental DNA in maternal plasma, used from about 11 weeks to type the fetus for RHD and other antigens.',
      src: ['hd-akron', 'hd-mari', 'hd-runkel'],
    },
    {
      title: 'The pathway, from bleed to hydrops',
      body: 'Fetal red cells reach the maternal circulation, most often at delivery and often silently in the third trimester. The mother makes IgM, then IgG. IgG1 and IgG3 are carried across the placenta by the neonatal Fc receptor, a little from the end of the first trimester and steeply after 24 weeks, so the fetal level can exceed the maternal one near term. Coated cells are destroyed in the fetal spleen. The fetus answers with reticulocytosis and liver and spleen erythropoiesis, then fails: high cardiac output, portal hypertension, low albumin, hydrops. The placenta clears the bilirubin until birth, which is why the anemia is antenatal and the jaundice is postnatal.',
      src: ['hd-murray', 'hd-unity'],
    },
    {
      title: 'Which antibodies do it',
      body: '- Severe disease: anti-D, anti-c, anti-K.\n- Real but usually milder: anti-C, anti-E, anti-e, anti-Fya, anti-Jka, anti-Jkb, anti-S, anti-s, anti-U.\n- Mild, common: IgG anti-A or anti-B from a group O mother.\n- Not a cause: anti-Lea, anti-Leb, anti-P1, anti-I, anti-H and the other cold IgM antibodies. IgM does not cross, and several of these antigens are weak on fetal cells.\nUS cell-free DNA fetal antigen typing is offered for D, C, c, E, Fya and K, which covers almost every antibody that matters.',
      src: ['hd-akron', 'hd-murray'],
    },
    {
      title: 'Anti-K is a different disease',
      body: 'Anti-Kell antibodies inhibit the growth of Kell-positive erythroid burst-forming and colony-forming units from cord blood, dose-dependently; monoclonal anti-D does not, and granulocyte and megakaryocyte progenitors are untouched. Serum from 22 women with anti-K suppressed Kell-positive but not Kell-negative progenitors (p<0.001). So the fetus is anemic from failed production, not only from destruction: reticulocytes and normoblasts are inappropriately low, bilirubin is lower than the anemia suggests, and both the titer and the old amniotic fluid bilirubin methods understate the danger.',
      src: ['hd-vaughan', 'hd-kell24'],
    },
    {
      title: 'Titers: where they work, where they stop',
      body: 'Repeat titers every 4 weeks until the critical titer is reached, always in the same laboratory and run in parallel with the stored previous sample. Critical titer is laboratory-specific and usually 8 to 32, most commonly 16. Once the critical titer is reached, or any time there is a past affected fetus, the titer stops being the monitor and the Doppler takes over. For anti-K titers do not stratify risk: reported critical titers run from 4 (100% sensitive for needing intervention but only 26% specific) through 8 and 16 (96% sensitive, 66% specific) to 32, which is why many services follow Kell pregnancies by Doppler from the start rather than by serial titers.',
      src: ['hd-akron', 'hd-kell24'],
      varies: true,
    },
    {
      title: 'ABO disease: common incompatibility, rare disease',
      body: '15 to 25% of mother and newborn pairs are ABO-incompatible, but disease is confined to about 1% of group O women, the ones with high-titre IgG anti-A or anti-B before delivery. A and B antigens are weakly expressed on fetal red cells and are also spread over every other tissue and in soluble form, which soaks up the antibody. Expect jaundice in the first 24 hours with spherocytes, a weak or negative antiglobulin test, and an answer in phototherapy, not in exchange transfusion. ABO disease does not cause hydrops and gives no reason to monitor a future pregnancy with Doppler.',
      src: ['hd-murray'],
    },
    {
      title: 'The screening schedule',
      body: 'Group, Rh type and antibody screen at the first prenatal visit, and again at 28 weeks before antenatal immune globulin. If a clinically significant antibody is found, refer to maternal-fetal medicine, start titers and type the father or the fetus. The UK guideline asks for the same two time points, at booking and at 28 weeks. A woman already alloimmunized to D gains nothing from immune globulin: it prevents immunisation, it does not treat it.',
      src: ['hd-moise24', 'hd-bsh25', 'hd-acog181'],
      varies: true,
    },
    {
      title: 'Paternal zygosity and fetal antigen typing',
      body: 'Phenotype the father of the pregnancy first. Antigen-negative means the fetus is not at risk; homozygous means every fetus carries the antigen; heterozygous means a 50% chance, and about 10% of assumed paternity is wrong. For D, serology cannot tell DD from Dd, so RHD zygosity is worked out by genotyping. Where doubt remains, type the fetus from maternal plasma: pooled sensitivity for fetal RHD is 99.9% (95% CI 99.5 to 100) with specificity 99.2% (98.5 to 99.5) across 12 studies and about 60 000 pregnancies, with a pooled false-negative rate of 0.34% (0.15 to 0.76) in the NICE analysis. Amniocentesis can raise the titer and is kept for confirming a negative result.',
      src: ['hd-akron', 'hd-runkel'],
    },
    {
      title: 'The middle cerebral artery Doppler',
      body: 'Begin by 16 weeks, or by 15 weeks when a previous fetus or neonate was affected, and repeat every 1 to 2 weeks. The expected median velocity rises with gestation, e^(2.31 + 0.04643 x weeks) cm/s, and the threshold is 1.5 multiples of that median. Above 1.5 MoM, repeat within 24 hours before acting. In the derivation study a raised velocity caught moderate or severe anemia with a sensitivity of 100% (95% CI 86 to 100 in the 23 non-hydropic fetuses) and a false positive rate of 12%, which is the price of never missing an anemic fetus.',
      src: ['hd-mari', 'hd-psv', 'hd-akron'],
    },
    {
      title: 'Intrauterine transfusion and when to deliver',
      body: 'A confirmed velocity above 1.5 MoM before 32 weeks leads to cordocentesis and intrauterine transfusion; between 32 and 35 weeks the choice between transfusing and delivering is individualised; after 35 weeks, deliver. Perinatal survival is over 95% in experienced centres and intrauterine transfusion succeeds in about 90%, but hydrops still costs: fetal survival 61.2% with hydrops against 95.6% without in an 81-fetus series. The transfusion itself, the blood chosen for it and the exchange afterwards belong to the newborn and pediatric transfusion topic.',
      src: ['hd-akron', 'hd-moise24', 'hd-pan23'],
    },
    {
      title: 'Blocking the receptor instead of the antibody',
      body: 'Nipocalimab blocks the neonatal Fc receptor, so maternal IgG is not recycled and not carried across the placenta. In UNITY, an open-label single-group phase 2 study of 13 pregnancies with previous early severe disease, 30 or 45 mg/kg weekly from 14 to 35 weeks gave live birth at 32 weeks or later without any intrauterine transfusion in 7 of 13 (54%, 95% CI 25 to 81) against a historical benchmark of 0%, with no hydrops and no transfusion at all in 6. Median delivery was 36 weeks 4 days. It is not an approved treatment for this disease: nipocalimab is licensed for generalised myasthenia gravis and warm autoimmune hemolytic anemia, and the phase 3 trial in HDFN (AZALEA) is running. Before 16 to 18 weeks there is nothing to measure and nowhere to transfuse, which is why maternal IVIG, usually 1 g/kg weekly started before 13 weeks, has been used in the worst histories: in the 52-pregnancy PETIT cohort it did not postpone transfusion (adjusted difference 4 days, 95% CI -10 to 18) but hydrops fell from 24% to 4% (adjusted odds ratio 0.03, 95% CI 0 to 0.5) and neonatal exchange from 37% to 9%.',
      src: ['hd-unity', 'hd-imaavy', 'hd-azalea', 'hd-petit'],
      updated: 'Updated 2026',
    },
    {
      title: 'The newborn work-up, in the order that answers it',
      body: '1. The mother: ABO and Rh type, her current antibody screen, and the date of any Rh immune globulin.\n2. The baby: ABO and Rh type, direct antiglobulin test, hemoglobin and bilirubin.\n3. If the antiglobulin test is positive, an eluate, to name the antibody on the cells.\nA positive test on its own predicts little: only 23% of screen-positive newborns needed phototherapy, while a 4+ reaction predicted it in 100%. Up to 15% of babies of D-negative mothers given antenatal anti-D are positive from passive antibody alone, with no hemolysis. Never settle on ABO disease in an O-negative mother with an A-positive baby until the maternal screen and the eluate have excluded anti-D: prophylaxis still fails in 0.1 to 0.4% of at-risk women, and passive anti-D cannot be told from immune anti-D in one blood draw.',
      src: ['hd-murray', 'hd-acog181', 'hd-walhof'],
    },
    {
      title: 'After discharge: late anemia and the first unit',
      body: 'Hemolysis outlives the hospital stay. 30.1% of neonates transfused in utero needed a top-up transfusion for late anemia, and 26% needed an exchange; maternal IgG persists for weeks and suppressed marrow recovers slowly, so check hemoglobin and reticulocytes weekly to monthly through the first 3 months, with folic acid and iron, and erythropoietin occasionally. Blood for the baby must be negative for the maternal antibody and crossmatch-compatible with maternal plasma. Girls and women of childbearing potential who are not yet immunized are given K-negative red cells, and matched for Rh antigens as the local service requires, to protect a future pregnancy.',
      src: ['hd-pan23', 'hd-rath11', 'hd-bsh25'],
      varies: true,
    },
  ],
  traps: [
    'Calling it ABO disease because the mother is O and the baby is A, without her antibody screen and an eluate.',
    'Reading a positive newborn antiglobulin test as hemolysis: after antenatal immune globulin it is often just the injection.',
    'Following anti-K by titer. The titer tracks nothing useful when the antibody suppresses erythropoiesis.',
    'Comparing a titer to one run last month in another laboratory, or calling a single tube change a rise.',
    'Acting on one middle cerebral artery velocity above 1.5 MoM without repeating it within 24 hours; 12% are false positives.',
    'Giving Rh immune globulin to a woman who already has immune anti-D, or withholding it because she had a dose at 28 weeks.',
  ],
};


const QUESTIONS_HDFN: Question[] = [
  {
    id: 'hdfn-1',
    topic: 'hdfn',
    stem: 'A term newborn is jaundiced at 18 hours. The mother is group O, D-negative and had Rh immune globulin at 28 weeks; the baby is group A, D-positive with a positive direct antiglobulin test and a rising bilirubin. What should be done before the cause is recorded?',
    choices: [
      'Record ABO hemolytic disease as the cause and start intensive phototherapy',
      'Give the mother a second dose of Rh immune globulin',
      'Arrange a double-volume exchange transfusion now',
      'Send the maternal screen and an eluate',
      'Repeat the D typing on a fresh heel-stick sample',
    ],
    answer: 3,
    why: 'The mother\u2019s current antibody screen says whether a clinically significant alloantibody exists at all, and the eluate names what is coating the baby\u2019s cells. Both are needed here because prophylaxis fails in 0.1 to 0.4% of at-risk women and because up to 15% of babies of D-negative mothers given antenatal anti-D have a positive antiglobulin test from the injection alone. Recording ABO disease assumes the answer; a further immune globulin dose treats nothing in a woman who may already be immunized; exchange is decided by bilirubin and hemoglobin, not by a positive test; the D typing is not in doubt.',
    src: ['hd-murray', 'hd-walhof', 'hd-acog181'],
  },
  {
    id: 'hdfn-2',
    topic: 'hdfn',
    stem: 'A woman with anti-K at a titer of 8 is 20 weeks pregnant; her previous baby needed two intrauterine transfusions. Why does the low titer not reassure?',
    choices: [
      'Kell antigens are not expressed on fetal red cells until the third trimester',
      'Anti-K is IgM and so crosses the placenta only late in pregnancy',
      'Titers for anti-K are only validated after 28 weeks of gestation',
      'Soluble Kell substance in maternal plasma neutralizes the antibody',
      'Anti-K suppresses erythroid progenitors',
    ],
    answer: 4,
    why: 'Anti-Kell inhibits Kell-positive erythroid burst-forming and colony-forming units, so the fetus becomes anemic from failed production: reticulocytes, normoblasts, bilirubin and therefore the titer all understate the danger. Kell antigens appear early in fetal erythropoiesis, anti-K that matters is IgG, there is no soluble Kell neutralizing it, and titers are used from the first visit, not from 28 weeks.',
    src: ['hd-vaughan', 'hd-kell24'],
  },
  {
    id: 'hdfn-3',
    topic: 'hdfn',
    stem: 'At 26 weeks, a fetus monitored for anti-D has a middle cerebral artery peak systolic velocity of 54 cm/s, which is 1.6 multiples of the median. What is the next step?',
    choices: [
      'Repeat the Doppler within 24 hours before acting',
      'Proceed straight to cordocentesis and intrauterine transfusion',
      'Deliver by caesarean section within 24 hours',
      'Repeat the maternal titer and act on a rise of one dilution',
      'Start maternal immunoglobulin at 1 g/kg weekly',
    ],
    answer: 0,
    why: 'The 1.5 MoM threshold was chosen for sensitivity, not specificity: it caught every moderate or severe anemia in the derivation study but at a 12% false positive rate, so a raised value is repeated within 24 hours before an invasive procedure. Delivery at 26 weeks and a single-dilution titer change are both wrong triggers, and immunoglobulin is used in the worst histories early in pregnancy, not as an answer to a raised velocity at 26 weeks.',
    src: ['hd-mari', 'hd-akron'],
  },
  {
    id: 'hdfn-4',
    topic: 'hdfn',
    stem: 'A D-negative woman with a negative antibody screen has cell-free DNA testing at 13 weeks that predicts an RHD-negative fetus. How good is that result?',
    choices: [
      'Pooled sensitivity about 99.9% and specificity about 99.2%',
      'Pooled sensitivity about 85%, so serology is still needed',
      'Reliable only after 24 weeks of gestation',
      'Accurate for D but never validated for other antigens',
      'Equivalent to amniocentesis and able to replace a maternal titer',
    ],
    answer: 0,
    why: 'Across 12 accuracy studies and about 60 000 pregnancies, pooled sensitivity was 99.9% (95% CI 99.5 to 100) and specificity 99.2% (98.5 to 99.5), with a pooled false-negative rate of 0.34% in the NICE analysis; testing is applied from about 11 weeks. US laboratories also offer fetal typing for C, c, E, Fya and K. The test predicts the fetal antigen; it says nothing about how much antibody the mother has, so it never replaces a titer.',
    src: ['hd-runkel', 'hd-akron', 'hd-shortage'],
  },
  {
    id: 'hdfn-5',
    topic: 'hdfn',
    stem: 'A woman with anti-c has a partner who types C+c+E-e+. What does that tell you about the fetus?',
    choices: [
      'The fetus cannot carry c and needs no surveillance',
      'Every fetus of this couple will be c-positive',
      'Paternal typing cannot be interpreted without a maternal titer',
      'The father is heterozygous, so the risk is about 50%',
      'Only genotyping of the mother can settle the question',
    ],
    answer: 3,
    why: 'A C+c+ father carries one C and one c, so each pregnancy has about a 50% chance of inheriting c; about 10% of assumed paternity is wrong, which is why a doubtful or heterozygous result is followed by typing the fetus from maternal plasma. An antigen-negative father would put the fetus out of risk and a homozygous father would put every fetus in it, but neither applies here.',
    src: ['hd-akron', 'hd-runkel'],
  },
  {
    id: 'hdfn-6',
    topic: 'hdfn',
    stem: 'Which finding fits ABO hemolytic disease rather than anti-D disease?',
    choices: [
      'Hydrops at 24 weeks on a surveillance scan',
      'A middle cerebral artery velocity of 1.8 MoM',
      'A maternal titer rising from 16 to 256 across the third trimester',
      'Severe anemia with a reticulocyte count of 1%',
      'Spherocytes with a weak antiglobulin test in a first baby',
    ],
    answer: 4,
    why: 'ABO disease affects first pregnancies, is mild, and gives jaundice with spherocytes and a weak or negative direct antiglobulin test, because A and B antigens are weak on fetal cells and soluble antigen mops up the antibody. Hydrops, a high velocity and a climbing titer belong to Rh-type disease; a very low reticulocyte count with severe anemia points to anti-K.',
    src: ['hd-murray', 'hd-vaughan'],
  },
  {
    id: 'hdfn-7',
    topic: 'hdfn',
    stem: 'A fetus with anti-D disease has a confirmed velocity above 1.5 MoM at 36 weeks. What is the usual plan?',
    choices: [
      'Intrauterine transfusion and expectant management to 39 weeks',
      'Delivery, with neonatal transfusion support as needed',
      'Weekly maternal plasma exchange until 38 weeks',
      'Amniocentesis to measure bilirubin before deciding',
      'Nipocalimab at 45 mg/kg weekly until delivery',
    ],
    answer: 1,
    why: 'Intrauterine transfusion is the answer before 32 weeks; between 32 and 35 weeks the choice is individualised, and after 35 weeks delivery is safer than another needle in the cord. Amniotic fluid bilirubin has been replaced by the Doppler, plasma exchange is not a term intervention, and nipocalimab is investigational in this disease and given from early in pregnancy, not at 36 weeks.',
    src: ['hd-akron', 'hd-moise24', 'hd-unity'],
  },
  {
    id: 'hdfn-8',
    topic: 'hdfn',
    stem: 'A baby transfused twice in utero for anti-D disease goes home on day 5 with a hemoglobin of 12.4 g/dL (124 g/L). What should be arranged?',
    choices: [
      'No follow-up beyond the routine newborn visit',
      'A single hemoglobin check at 6 months of age',
      'Erythropoietin for every such baby from the day of discharge',
      'Hemoglobin and reticulocytes into the third month',
      'Daily bilirubin measurements for 2 weeks',
    ],
    answer: 3,
    why: 'Maternal IgG persists for weeks and the marrow is suppressed, so late anemia is common: 30.1% of neonates transfused in utero needed a top-up transfusion, which is why hemoglobin and reticulocytes are followed through the first 3 months with folic acid and iron. Bilirubin is the problem of the first days, not of the first months, and erythropoietin is used occasionally rather than routinely.',
    src: ['hd-pan23', 'hd-rath11'],
  },
];

const FLASH_HDFN: Flashcard[] = [
  { id: 'fc-hdfn-1', topic: 'hdfn', front: 'Hemolytic disease of the fetus and newborn', back: 'Maternal IgG crosses the placenta, coats fetal red cells carrying an antigen the mother lacks, and they are destroyed in the fetal spleen: anemia before birth, hyperbilirubinemia after it.' },
  { id: 'fc-hdfn-2', topic: 'hdfn', front: 'Critical titer', back: 'The titer at or above which transfusion-level fetal anemia becomes possible, so monitoring switches from serology to Doppler. Laboratory-specific, usually 8 to 32, most often 16.' },
  { id: 'fc-hdfn-3', topic: 'hdfn', front: 'What counts as a real titer change?', back: 'Two dilutions (fourfold), against the stored previous sample run in parallel in the same laboratory. One tube is noise.' },
  { id: 'fc-hdfn-4', topic: 'hdfn', front: 'MCA-PSV threshold and its performance', back: '1.5 multiples of the median for gestational age: sensitivity 100% for moderate or severe anemia (95% CI 86 to 100 without hydrops), false positive rate 12%. Expected median = e^(2.31 + 0.04643 x weeks) cm/s.' },
  { id: 'fc-hdfn-5', topic: 'hdfn', front: 'Why anti-K behaves differently', back: 'It inhibits Kell-positive erythroid progenitors, so anemia comes with few reticulocytes and little bilirubin. The titer and the old amniotic bilirubin methods both understate it.' },
  { id: 'fc-hdfn-6', topic: 'hdfn', front: 'How common is ABO incompatibility, and how common is ABO disease?', back: 'Incompatible in 15 to 25% of mother and baby pairs; disease in about 1% of group O women, those with high-titre IgG anti-A or anti-B.' },
  { id: 'fc-hdfn-7', topic: 'hdfn', front: 'First three tests in a jaundiced newborn with a positive antiglobulin test', back: 'The mother\u2019s group and current antibody screen with her immune globulin date, then the baby\u2019s group, Rh type and antiglobulin test, then an eluate to name the antibody.' },
  { id: 'fc-hdfn-8', topic: 'hdfn', front: 'Positive newborn direct antiglobulin test after antenatal anti-D', back: 'Up to 15% are positive from passive antibody alone with no hemolysis, and no single blood draw separates passive from immune anti-D.' },
  { id: 'fc-hdfn-9', topic: 'hdfn', front: 'Accuracy of fetal RHD typing from maternal plasma', back: 'Pooled sensitivity 99.9% (95% CI 99.5 to 100), specificity 99.2% (98.5 to 99.5), false-negative rate 0.34%; used from about 11 weeks.' },
  { id: 'fc-hdfn-10', topic: 'hdfn', front: 'When to transfuse in utero and when to deliver', back: 'Confirmed velocity above 1.5 MoM before 32 weeks: intrauterine transfusion. 32 to 35 weeks: individualise. After 35 weeks: deliver.' },
  { id: 'fc-hdfn-11', topic: 'hdfn', front: 'Nipocalimab in HDFN', back: 'Anti-FcRn blocker. UNITY phase 2: live birth at 32 weeks or later without intrauterine transfusion in 7 of 13 (54%, 95% CI 25 to 81) against a 0% benchmark. Still investigational for this disease; phase 3 is AZALEA.' },
];

const CASES_HDFN: CaseFile[] = [
  {
    id: 'case-hdfn-1',
    topic: 'hdfn',
    title: 'Jaundice at 18 hours',
    setting: 'A term newborn, 3.2 kg, jaundiced at 18 hours of life. The mother is group O, D-negative; she had Rh immune globulin at 28 weeks. The baby is group A, D-positive.',
    steps: [
      {
        prompt: 'The direct antiglobulin test on cord blood is positive at 2+. What do you send first?',
        data: [
          { label: 'Age', value: '18 hours' },
          { label: 'Total bilirubin', value: '11.8 mg/dL (202 micromol/L)', flag: 'high' },
          { label: 'Hemoglobin', value: '13.1 g/dL (131 g/L)', flag: 'low' },
          { label: 'Direct antiglobulin test', value: '2+ positive', flag: 'high' },
        ],
        choices: [
          { text: 'The mother\u2019s antibody screen, with the date of her immune globulin', correct: true, feedback: 'Right. Her screen says whether a clinically significant alloantibody exists at all, and the dose date explains a weak positive test with no hemolysis. It is the fastest discriminator between passive anti-D, immune anti-D and ABO.' },
          { text: 'An eluate from the baby, before anything from the mother', feedback: 'The eluate is needed, but it comes second: without the maternal screen and immune globulin date, an eluted anti-D cannot be read as immune or passive.' },
          { text: 'A newborn screen for glucose-6-phosphate dehydrogenase deficiency', feedback: 'Reasonable later if hemolysis stays unexplained, but it does not explain a positive antiglobulin test, which means antibody is already on the cells.' },
          { text: 'Nothing more: group O mother, group A baby, positive test is ABO disease', feedback: 'This is the error the old teaching made. Prophylaxis fails in 0.1 to 0.4% of at-risk women, and up to 15% of these babies are positive from the injection alone.' },
        ],
      },
      {
        prompt: 'The mother\u2019s screen is positive with anti-D only, titer 2. The baby\u2019s eluate contains anti-D. How do you read this?',
        data: [
          { label: 'Maternal screen', value: 'anti-D, titer 2', flag: 'high' },
          { label: 'Immune globulin', value: 'given at 28 weeks, 11 weeks ago' },
          { label: 'Eluate', value: 'anti-D' },
          { label: 'Reticulocytes', value: '4.8%' },
        ],
        choices: [
          { text: 'Immune anti-D: a titer of 2 in the third trimester is always immune', feedback: 'No. Titers after immune globulin are generally low and a weak anti-D 11 weeks after a dose fits passive antibody; no single sample can prove which it is.' },
          { text: 'Consistent with passive anti-D, but managed as immune for now', correct: true, feedback: 'Right. Passive anti-D stays detectable for 3 to 4 months and sometimes 6, is usually weak, and cannot be told from immune anti-D in one draw. Treat as immune, follow the baby, and recheck her screen.' },
          { text: 'Laboratory error: anti-D cannot appear in an eluate after immune globulin', feedback: 'Passive IgG anti-D coats the baby\u2019s D-positive cells and is recoverable in an eluate. That is exactly why the dose date matters.' },
          { text: 'ABO disease with a coincidental anti-D', feedback: 'An eluate containing anti-D and no anti-A points away from ABO disease. Calling it ABO here repeats the original mistake.' },
        ],
      },
      {
        prompt: 'At 26 hours the bilirubin is 15.1 mg/dL (258 micromol/L) and rising at 0.4 mg/dL per hour on intensive phototherapy. Hemoglobin is 11.6 g/dL. What next?',
        data: [
          { label: 'Total bilirubin', value: '15.1 mg/dL (258 micromol/L)', flag: 'high' },
          { label: 'Rate of rise', value: '0.4 mg/dL per hour', flag: 'high' },
          { label: 'Hemoglobin', value: '11.6 g/dL (116 g/L)', flag: 'low' },
        ],
        choices: [
          { text: 'Stop phototherapy and observe for 12 hours', feedback: 'A rising bilirubin on intensive phototherapy in a hemolysing baby is the one situation where escalation, not observation, is needed.' },
          { text: 'Escalate phototherapy and add intravenous immunoglobulin', correct: true, feedback: 'Right. Rising bilirubin on intensive phototherapy with hemolysis is the escalation point. The thresholds and the exchange itself sit in the newborn transfusion topic.' },
          { text: 'Transfuse red cells now to correct the hemoglobin of 11.6 g/dL', feedback: 'A hemoglobin of 11.6 g/dL on day 1 is not by itself a transfusion trigger, and a simple transfusion does nothing for the bilirubin.' },
          { text: 'Give the mother a further dose of immune globulin', feedback: 'Immune globulin given to the mother after delivery prevents immunisation in a future pregnancy. It does nothing for this baby.' },
        ],
      },
      {
        prompt: 'Blood is needed for a possible exchange. What do you select?',
        data: [
          { label: 'Baby group', value: 'A, D-positive' },
          { label: 'Maternal antibody', value: 'anti-D' },
        ],
        choices: [
          { text: 'Group A, D-positive red cells, crossmatched against the baby', feedback: 'D-positive cells would be destroyed by the anti-D in the baby\u2019s plasma, whether that antibody is passive or immune.' },
          { text: 'Group O, D-negative red cells, compatible with maternal plasma', correct: true, feedback: 'Right. Negative for the maternal antibody and crossmatch-compatible with maternal plasma, because the antibody in the baby came from the mother.' },
          { text: 'Group A, D-negative red cells chosen without a crossmatch', feedback: 'D-negative is right but the compatibility testing is done against maternal plasma; skipping it misses a second maternal antibody.' },
          { text: 'Whatever is on the shelf: the exchange removes the antibody anyway', feedback: 'The exchange removes antibody and bilirubin, but incompatible cells would be hemolysed as they go in.' },
        ],
      },
      {
        prompt: 'The baby goes home on day 5 with a hemoglobin of 12.0 g/dL. What follow-up do you arrange?',
        data: [
          { label: 'Hemoglobin at discharge', value: '12.0 g/dL (120 g/L)', flag: 'low' },
          { label: 'Reticulocytes', value: '1.9%' },
        ],
        choices: [
          { text: 'Hemoglobin and reticulocytes for 3 months', correct: true, feedback: 'Right. Maternal IgG persists for weeks and the marrow is suppressed, so late anemia is expected; folic acid and iron support recovery and some babies still need a top-up transfusion.' },
          { text: 'No further blood tests: the bilirubin has settled', feedback: 'Bilirubin settles long before hemolysis stops. Late anemia is the reason these babies are followed.' },
          { text: 'A single hemoglobin at 6 months', feedback: 'Too late. Late anemia peaks in the first weeks to 3 months.' },
          { text: 'Weekly bilirubin for 3 months', feedback: 'The late problem is anemia, not jaundice.' },
        ],
      },
    ],
    takeaway: 'In a jaundiced newborn with a positive antiglobulin test, the mother is the better specimen. Her screen, her immune globulin date and the baby\u2019s eluate decide the diagnosis; the group combination alone never does.',
    src: ['hd-murray', 'hd-walhof', 'hd-rath11'],
  },
  {
    id: 'case-hdfn-2',
    topic: 'hdfn',
    title: 'Anti-c at the first visit',
    setting: 'A woman in her third pregnancy, 12 weeks, has anti-c at a titer of 4 on her booking screen. Her second baby needed phototherapy for 4 days.',
    steps: [
      {
        prompt: 'What do you arrange first?',
        data: [
          { label: 'Gestation', value: '12 weeks' },
          { label: 'Antibody', value: 'anti-c, titer 4', flag: 'high' },
          { label: 'Maternal phenotype', value: 'C+c-E-e+' },
        ],
        choices: [
          { text: 'Paternal phenotype, then fetal typing if needed', correct: true, feedback: 'Right. An antigen-negative father takes the fetus out of risk; a heterozygous father leaves a 50% chance and about 10% misattributed paternity, so the fetus is typed from maternal plasma.' },
          { text: 'Doppler surveillance from this visit', feedback: 'The middle cerebral artery velocity is not usable this early; surveillance begins by 16 weeks, or 15 with a previously affected fetus.' },
          { text: 'Amniocentesis to type the fetus', feedback: 'Amniocentesis can raise the titer and is kept for confirming a negative cell-free DNA result.' },
          { text: 'Repeat the titer in 2 weeks and do nothing else', feedback: 'Titers are repeated every 4 weeks, and they never answer the question of whether the fetus even carries c.' },
        ],
      },
      {
        prompt: 'The father is c-positive and the fetus types c-positive from maternal plasma. The titer at 16 weeks is 16, the laboratory\u2019s critical titer. What changes?',
        data: [
          { label: 'Fetal typing', value: 'c-positive' },
          { label: 'Titer at 12 weeks', value: '4' },
          { label: 'Titer at 16 weeks', value: '16', flag: 'high' },
        ],
        choices: [
          { text: 'Nothing: two dilutions is within assay noise', feedback: 'Two dilutions is exactly the change that counts as real, and this one has reached the critical titer.' },
          { text: 'Surveillance moves to Doppler every 1 to 2 weeks', correct: true, feedback: 'Right. Past the critical titer the titer stops being the monitor; the Doppler measures the thing you actually care about.' },
          { text: 'Deliver at 34 weeks regardless of later findings', feedback: 'Timing follows the fetal findings, not the titer.' },
          { text: 'Start weekly maternal immunoglobulin at 1 g/kg', feedback: 'Immunoglobulin is reserved for severe early disease, started before 13 weeks in the worst histories. A titer at threshold with a normal fetus is not that.' },
        ],
      },
      {
        prompt: 'At 27 weeks the peak systolic velocity is 51 cm/s. The expected median at 27 weeks is 35.3 cm/s. What is the MoM, and what follows?',
        data: [
          { label: 'Measured PSV', value: '51 cm/s', flag: 'high' },
          { label: 'Expected median', value: '35.3 cm/s' },
          { label: 'Ratio', value: '1.44 MoM' },
        ],
        choices: [
          { text: '1.44 MoM: below threshold, so repeat in a week', correct: true, feedback: 'Right. 51 divided by 35.3 is 1.44, under the 1.5 cut-off, so surveillance continues rather than escalates.' },
          { text: '1.44 MoM: above threshold, proceed to cordocentesis', feedback: '1.44 is below 1.5. Acting here would add the risk of a cord puncture for nothing.' },
          { text: 'The value cannot be interpreted without an amniotic bilirubin', feedback: 'Amniotic fluid bilirubin has been replaced by the Doppler in this setting.' },
          { text: 'Deliver now at 27 weeks', feedback: 'Prematurity at 27 weeks is far more dangerous than a velocity below threshold.' },
        ],
      },
      {
        prompt: 'At 30 weeks the velocity is 67 cm/s (1.63 MoM), confirmed on repeat the next day. What is the plan?',
        data: [
          { label: 'Measured PSV', value: '67 cm/s', flag: 'high' },
          { label: 'MoM', value: '1.63', flag: 'high' },
          { label: 'Repeat next day', value: '66 cm/s, 1.61 MoM', flag: 'high' },
        ],
        choices: [
          { text: 'Deliver at 30 weeks and transfuse the baby after birth', feedback: 'Before 32 weeks the balance favours transfusing in utero rather than delivering a preterm anemic baby.' },
          { text: 'Cordocentesis with intrauterine transfusion ready', correct: true, feedback: 'Right. A confirmed velocity above 1.5 MoM before 32 weeks is the trigger: sample the cord and transfuse in the same procedure.' },
          { text: 'Maternal plasma exchange to lower the antibody', feedback: 'Plasma exchange belongs to severe early disease before transfusion is technically possible, not to a fetus of 30 weeks who can be transfused directly.' },
          { text: 'Repeat the Doppler in 2 weeks', feedback: 'The value is confirmed and above threshold; waiting risks hydrops, which more than halves fetal survival.' },
        ],
      },
      {
        prompt: 'Two transfusions later she delivers at 36 weeks. What does the baby need beyond the usual bilirubin watch?',
        data: [
          { label: 'Gestation at delivery', value: '36 weeks' },
          { label: 'Intrauterine transfusions', value: '2' },
          { label: 'Cord hemoglobin', value: '13.8 g/dL (138 g/L)', flag: 'low' },
        ],
        choices: [
          { text: 'Nothing: two intrauterine transfusions make late anemia unlikely', feedback: 'The opposite. Transfused fetuses have suppressed erythropoiesis and are the group most likely to need a top-up.' },
          { text: 'Hemoglobin and reticulocytes into the third month', correct: true, feedback: 'Right. 30.1% of neonates transfused in utero needed a top-up transfusion for late anemia; a few need erythropoietin.' },
          { text: 'An immediate exchange transfusion', feedback: 'Exchange is driven by bilirubin and hemolysis after birth, not by the history of intrauterine transfusion.' },
          { text: 'Rh immune globulin for the baby', feedback: 'Immune globulin is given to D-negative mothers, never to babies.' },
        ],
      },
    ],
    takeaway: 'Type the father, then the fetus; use titers only until the critical titer; then let the Doppler decide, confirm every raised value, and transfuse in utero before 32 weeks.',
    src: ['hd-akron', 'hd-mari', 'hd-runkel', 'hd-pan23'],
  },
];


/* ─────────────────────────── topic 2: Rh immune globulin ─────────────────────────── */
const RHIG: Topic = {
  id: 'rhig',
  name: 'Rh immune globulin',
  short: 'RhIG',
  pillar: 'pregnancy',
  hue: 330,
  icon: 'Syringe',
  oneLiner: 'The cheapest prevention in medicine, undone by a missed dose or an uncounted bleed.',
  bigIdeas: [
    'Prophylaxis took D alloimmunization from 13 to 16% of at-risk pregnancies to 0.14 to 0.2%. The residual failures are missed doses, missed sensitizing events and uncounted large bleeds.',
    'One 300 micrograms syringe covers 15 mL of D-positive red cells, which is 30 mL of fetal whole blood. Everything above that has to be counted and the dose multiplied.',
    'The screen and the count answer different questions: the rosette test asks whether the bleed is over about 10 mL, the acid elution or flow count asks how many millilitres.',
    'Immune globulin prevents immunisation; it never treats it. A woman with immune anti-D gains nothing from another syringe.',
    'Passive anti-D looks exactly like weak immune anti-D for 3 to 4 months. Treat it as immune until a later sample falls.',
  ],
  tools: ['rhig-decider', 'rosette', 'kb-lab', 'passive-anti-d'],
  facts: [
    {
      title: 'Terms: the product and the tests',
      body: '- Rh immune globulin: polyclonal human IgG anti-D given to a D-negative person to stop immunisation after exposure to D-positive red cells. 300 micrograms = 1500 IU; the microdose is 50 micrograms = 250 IU.\n- Fetomaternal hemorrhage: fetal red cells in the maternal circulation, measured in millilitres of fetal whole blood or of fetal red cells. Say which.\n- Rosette screen: maternal cells are incubated with anti-D, then D-positive indicator cells are added; any D-positive fetal cell becomes the centre of a rosette. Qualitative.\n- Acid elution (Kleihauer-Betke): adult hemoglobin is washed out of the cells at acid pH, fetal hemoglobin stays, so fetal cells stain darkly among adult ghosts. Quantitative, and the percentage is counted by eye.\n- Flow cytometry: fetal cells counted with anti-hemoglobin F or anti-D. Quantitative to about 0.1%.',
      src: ['hd-rhogam', 'hd-fmh'],
    },
    {
      title: 'What prophylaxis did to the disease',
      body: 'Postpartum prophylaxis alone cut D alloimmunization from about 13 to 16% of at-risk pregnancies to about 0.5 to 1.8%. Adding the antenatal dose cut it again to 0.14 to 0.2%, because before routine antenatal dosing about 2% of women were immunized by silent third-trimester bleeding. Even done properly it is not perfect: 0.1 to 0.4% of at-risk women are still sensitized, which is the reason a positive newborn antiglobulin test is never closed out by "she had her anti-D".',
      src: ['hd-acog181'],
    },
    {
      title: 'When it is given',
      body: '- At 28 weeks, after a repeat antibody screen.\n- Within 72 hours of delivery of a D-positive newborn.\n- As soon as possible up to 28 days after delivery if the 72 hours were missed: late is far better than never.\n- Again if delivery has not happened within 12 weeks of the 26-to-28-week dose.\n- The postpartum dose may be withheld if delivery falls within 3 weeks of the antenatal dose and there is no excessive fetomaternal hemorrhage.',
      src: ['hd-acog181', 'hd-rhogam'],
    },
    {
      title: 'Sensitizing events, and the dose each needs',
      body: '- Termination or ectopic pregnancy: 50 to 120 micrograms before 12 weeks, 300 micrograms after.\n- Miscarriage after 12 weeks, or any miscarriage with instrumentation: 300 micrograms.\n- Amniocentesis, chorionic villus sampling and other invasive diagnostic procedures: 50 to 120 micrograms before 12 weeks, 125 or 300 micrograms after.\n- External cephalic version, successful or not: it carries a 2 to 6% risk of fetomaternal hemorrhage, so give it.\n- Abdominal trauma, antepartum hemorrhage after 20 weeks, second- or third-trimester fetal death: give it and quantify the bleed, with serial estimates if bleeding continues.',
      src: ['hd-acog181'],
    },
    {
      title: 'The argument below 12 weeks',
      body: 'For threatened pregnancy loss before 12 weeks with a continuing pregnancy, ACOG makes no recommendation either way, because the fetal red cell mass is tiny and the evidence is thin; for completed first-trimester miscarriage it says to consider prophylaxis, especially later in the trimester, and at least 50 micrograms if it is given. Practice splits here: several services and the WHO position have moved away from routine prophylaxis for early first-trimester bleeding, and the recent immune globulin shortages pushed US practice the same way. ACOG regards cell-free DNA typing of the fetus for RHD as a reasonable way to decide who gets the product when supply is short.',
      src: ['hd-acog181', 'hd-shortage'],
      varies: true,
      updated: 'Updated 2025',
    },
    {
      title: 'What one dose covers',
      body: 'A 300 micrograms (1500 IU) dose suppresses the response to under 15 mL of D-positive red cells, which is about 30 mL of fetal whole blood. The 50 micrograms (250 IU) microdose covers 2.5 mL of red cells, about 5 mL of whole blood. The label states the dose for a measured bleed directly: 20 micrograms per mL of D-positive red cells, rounded up to the next whole syringe. The same arithmetic in whole blood is one syringe per 30 mL.',
      src: ['hd-rhogam'],
    },
    {
      title: 'From the acid elution percentage to the number of vials',
      body: 'Work in steps and write each one down.\n1. Maternal blood volume: 5000 mL in an average adult, or 70 mL/kg if you have the weight.\n2. Fetal whole blood (mL) = percentage of fetal cells x maternal blood volume / 100. The same percentage times half that is the fetal red cell volume.\n3. Vials = fetal whole blood / 30.\n4. Round: if the digit after the decimal point is under 5 round down, otherwise round up, then add one vial for counting error.\nThat rule reproduces the published bands exactly: 0.3 to 0.8% gives 2 vials, 0.9 to 1.4% gives 3, 1.5 to 2.0% gives 4, 2.1 to 2.6% gives 5. The label calculation without the extra vial gives one fewer, and the difference is deliberate margin for a count made by eye.',
      src: ['hd-fmh', 'hd-rhogam'],
    },
    {
      title: 'The counts that lie',
      body: '- Hereditary persistence of fetal hemoglobin and maternal sickle cell disease or beta thalassemia raise hemoglobin F across many cells, so the acid elution overcounts. F cells also rise physiologically in pregnancy.\n- Acid elution needs at least 2000 red cells counted and is read by eye, so between-observer variation is wide.\n- Flow cytometry with anti-hemoglobin F separates faintly staining maternal F cells from fetal cells and measures to about 0.1%.\n- Flow cytometry with anti-D answers only D incompatibility, and misses a fetus with a weak or partial D.\n- A maternal weak D phenotype or a positive maternal direct antiglobulin test can make the rosette screen falsely positive.',
      src: ['hd-fmh'],
    },
    {
      title: 'The order of the postpartum tests',
      body: '1. Type the newborn. If the baby is D-negative, no prophylaxis is needed.\n2. If the baby is D-positive, screen every D-negative mother with the rosette test. Screening only the women who look high-risk misses about half of those who need extra doses.\n3. If the rosette screen is positive, quantify by acid elution or flow cytometry.\n4. Calculate the vials and give them within 72 hours.\nA positive rosette means the bleed is above about 10 mL of fetal whole blood; a negative one means a standard 300 micrograms dose is enough.',
      src: ['hd-acog181', 'hd-fmh'],
    },
    {
      title: 'The weak D mother',
      body: 'Serologic weak D on a routine type is an instruction to genotype, not a coin toss. Weak D types 1, 2 and 3 can be managed as D-positive, and those women do not need Rh immune globulin; other variants, including partial D, are managed as D-negative and do get it. The AABB and College of American Pathologists work group makes RHD genotyping a strong recommendation whenever a weak D phenotype is found in a pregnant woman or any female of childbearing potential.',
      src: ['hd-weakd'],
    },
    {
      title: 'Passive anti-D in the screen',
      body: 'After a dose, anti-D stays detectable for 3 to 4 months and sometimes 6 after large doses; strong tube reactivity with polyethylene glycol enhancement is mostly within the first 8 weeks. Titers are generally low: only 6% of samples attributed to immune globulin reached 3+, and a titer of 16 is described but uncommon. No serologic test on a single draw separates passive from immune anti-D, so the rule is to treat it as immune until a later sample shows a negative screen or a falling titer. Getting this backwards has cost pregnancies: a woman immunized in that pregnancy was called passive and went unmonitored.',
      src: ['hd-walhof'],
    },
    {
      title: 'The intravenous product and the transfused patient',
      body: 'After an incompatible transfusion of D-positive blood to a D-negative person, the intravenous product is dosed by volume: 90 IU (18 micrograms) per mL of red cells every 8 hours intravenously, or 45 IU (9 micrograms) per mL of whole blood, to a total of 3000 IU (600 micrograms); intramuscularly 120 IU (24 micrograms) per mL of red cells every 12 hours to a total of 6000 IU (1200 micrograms), starting within 72 hours. The intravenous product also carries a boxed warning: intravascular hemolysis leading to death has been reported when it is used to treat immune thrombocytopenia in D-positive patients. That warning does not apply to D-negative patients given it to prevent immunisation.',
      src: ['hd-winrho'],
    },
    {
      title: 'Units, routes and supply',
      body: 'International units and micrograms both appear: 1500 IU is 300 micrograms, 250 IU is 50 micrograms, and products differ in which they print. The postpartum dose also differs by product, 300 micrograms for the intramuscular standard and 600 IU (120 micrograms) for the intravenous one, so read the label you are holding rather than the dose you remember. Supply has been short in recent years, which is why services prioritise by fetal RHD typing.',
      src: ['hd-rhogam', 'hd-winrho', 'hd-shortage'],
      varies: true,
      updated: 'Updated 2025',
    },
  ],
  traps: [
    'Mixing millilitres of fetal red cells with millilitres of fetal whole blood: the second is twice the first, and the vial count doubles with it.',
    'Forgetting the extra vial after rounding, which is the margin that covers a count made by eye.',
    'Treating a positive rosette screen as a dose: it is a trigger to count, not a number.',
    'Calling a weak anti-D passive on one sample, so an immunized woman goes unmonitored for the rest of the pregnancy.',
    'Giving immune globulin to a woman with immune anti-D, or skipping the postpartum dose because she had one at 28 weeks and delivered 10 weeks later.',
    'Managing a serologic weak D mother as D-positive without genotyping: only types 1, 2 and 3 can be.',
  ],
};

const QUESTIONS_RHIG: Question[] = [
  {
    id: 'rhig-1',
    topic: 'rhig',
    stem: 'A D-negative woman delivers a D-positive baby. The rosette screen is positive and the acid elution count shows 1.2% fetal cells. Her blood volume is taken as 5000 mL. How many 300 micrograms vials?',
    choices: ['2 vials (600 micrograms)', '3 vials (900 micrograms)', '4 vials (1200 micrograms)', '5 vials (1500 micrograms)', '6 vials (1800 micrograms)'],
    answer: 1,
    why: '1.2% of 5000 mL is 60 mL of fetal whole blood; 60 divided by 30 is 2.0 vials; the digit after the decimal point is 0, so round down to 2 and add one for counting error, giving 3. This matches the published band of 0.9 to 1.4%, which is 3 vials. Two vials omits the margin, and four or more would come from a bleed above 1.4%.',
    src: ['hd-fmh', 'hd-rhogam'],
  },
  {
    id: 'rhig-2',
    topic: 'rhig',
    stem: 'A D-negative woman had an external cephalic version at 37 weeks. She had her antenatal dose at 28 weeks. What should happen?',
    choices: [
      'Give immune globulin now, whether or not it succeeded',
      'Nothing: the 28-week dose still covers her',
      'Give it only if the version succeeded in turning the baby',
      'Wait and give a double dose after delivery instead',
      'Check an antibody screen first and act only if anti-D is absent',
    ],
    answer: 0,
    why: 'Version carries a 2 to 6% risk of fetomaternal hemorrhage whether or not the baby turns, so it is a sensitizing event in its own right and needs a dose at the time. The 28-week dose is not a licence for later events, delaying to delivery wastes the 72-hour window, and a screen done now will be positive from the antenatal dose anyway and cannot be interpreted.',
    src: ['hd-acog181', 'hd-walhof'],
  },
  {
    id: 'rhig-3',
    topic: 'rhig',
    stem: 'A D-negative woman delivered 5 days ago and no immune globulin was given. The baby is D-positive. What now?',
    choices: [
      'It is too late; document the omission and screen her in a future pregnancy',
      'Give a double dose only if the acid elution count is raised',
      'Give it only if her antibody screen is still negative at 6 weeks',
      'Start plasma exchange to remove the fetal cells',
      'Give it now: the window runs to 28 days',
    ],
    answer: 4,
    why: 'Protection falls off after 72 hours but is not zero: the recommendation is to give it as soon as possible, up to 28 days after delivery. Waiting for a count or for a later screen wastes the remaining window, and plasma exchange has no role in prophylaxis.',
    src: ['hd-acog181', 'hd-winrho'],
  },
  {
    id: 'rhig-4',
    topic: 'rhig',
    stem: 'A D-negative pregnant woman with sickle cell trait has an acid elution count of 2.4% after a car crash at 30 weeks. What is the first concern about that number?',
    choices: [
      'Maternal hemoglobin F can overcount fetal cells',
      'Sickle cells cannot be counted by acid elution at all',
      'The count is unreliable above 2% in any patient',
      'Acid elution cannot be used after abdominal trauma',
      'The percentage must be converted to international units before dosing',
    ],
    answer: 0,
    why: 'Conditions that raise hemoglobin F in maternal cells, including hereditary persistence of fetal hemoglobin and maternal sickle cell disease or beta thalassemia, make the acid elution overcount; F cells also rise physiologically in pregnancy. Flow cytometry with anti-hemoglobin F separates faintly staining maternal F cells from fetal cells and measures to about 0.1%. The method is not blocked by trauma or by counts above 2%, and the dose is worked out from millilitres, not from international units.',
    src: ['hd-fmh'],
  },
  {
    id: 'rhig-5',
    topic: 'rhig',
    stem: 'A routine antenatal type reports serologic weak D in a 24-year-old woman. What should be done?',
    choices: [
      'Manage as D-positive and withhold immune globulin',
      'Manage as D-negative for life and never retype',
      'Order RHD genotyping and decide from the variant',
      'Repeat the serology in a second laboratory and accept that result',
      'Give immune globulin at 28 weeks and omit the postpartum dose',
    ],
    answer: 2,
    why: 'Genotyping is a strong recommendation whenever a weak D phenotype is found in a female of childbearing potential: types 1, 2 and 3 can be managed as D-positive and need no immune globulin, while other variants are managed as D-negative and do. Deciding either way on serology alone either wastes a short-supply product or leaves a partial D woman unprotected, and repeating the serology does not identify the variant.',
    src: ['hd-weakd'],
  },
  {
    id: 'rhig-6',
    topic: 'rhig',
    stem: 'Six weeks after an antenatal dose at 28 weeks, a D-negative woman has a positive antibody screen with anti-D at a titer of 4. What is the correct action?',
    choices: [
      'Report it as passive antibody from the dose and take no further action',
      'Repeat the dose because the titer proves it was ineffective',
      'Report it as immune and refer for intrauterine transfusion',
      'Treat it as immune until a repeat falls',
      'Start middle cerebral artery Doppler at once and plan a transfusion',
    ],
    answer: 3,
    why: 'Passive anti-D stays detectable for 3 to 4 months and is usually weak, but no single draw can separate it from weak immune anti-D, so the safe reading is immune until a later sample shows a negative screen or a falling titer. Calling it passive has left genuinely immunized pregnancies unmonitored; repeating the dose treats nothing, and a titer of 4 alone does not justify Doppler surveillance or a transfusion plan.',
    src: ['hd-walhof'],
  },
  {
    id: 'rhig-7',
    topic: 'rhig',
    stem: 'A D-negative man with immune thrombocytopenia is to be treated. Why is the intravenous anti-D product not the answer?',
    choices: [
      'It is only licensed for use in women of childbearing potential',
      'It works only in patients who have had a splenectomy',
      'He is D-negative, so there is no target cell',
      'It has no effect on the platelet count at any dose',
      'It causes immunisation to D in D-negative patients',
    ],
    answer: 2,
    why: 'The product works in immune thrombocytopenia by coating the patient\u2019s own D-positive red cells, which then occupy splenic macrophages, so a D-negative patient has no target. In D-positive patients it carries a boxed warning for intravascular hemolysis leading to death, which is why the indication is used with care; that warning does not apply to D-negative patients given it to prevent immunisation. It is not restricted by sex, nor does it require splenectomy.',
    src: ['hd-winrho'],
  },
  {
    id: 'rhig-8',
    topic: 'rhig',
    stem: 'A D-negative woman has a negative rosette screen after delivering a D-positive baby. What does that tell you?',
    choices: [
      'No fetal cells are present, so no dose is needed',
      'The dose should be halved for a negative screen',
      'The bleed is under about 10 mL: one standard dose is enough',
      'An acid elution count is still required before any dose is given',
      'The test must be repeated in 24 hours before dosing',
    ],
    answer: 2,
    why: 'The rosette test is qualitative: a negative result means the bleed is below the detection point of about 10 mL of fetal whole blood, which one standard syringe covers, so no count is needed. It does not prove the absence of fetal cells, and the postpartum dose is still given. A count is needed only after a positive screen or when the screen cannot be interpreted, for instance in a weak D mother.',
    src: ['hd-fmh', 'hd-acog181'],
  },
];

const FLASH_RHIG: Flashcard[] = [
  { id: 'fc-rhig-1', topic: 'rhig', front: 'What does one 300 micrograms dose cover?', back: 'Under 15 mL of D-positive red cells, about 30 mL of fetal whole blood. The microdose of 50 micrograms covers 2.5 mL of red cells.' },
  { id: 'fc-rhig-2', topic: 'rhig', front: 'Label rule for a measured bleed', back: '20 micrograms per mL of D-positive red cells, rounded up to the next whole syringe.' },
  { id: 'fc-rhig-3', topic: 'rhig', front: 'Acid elution to vials, step by step', back: 'Fetal whole blood mL = percentage x 5000 / 100. Vials = that / 30. Round at 0.5, then add one vial. 0.3 to 0.8% gives 2, 0.9 to 1.4% gives 3, 1.5 to 2.0% gives 4, 2.1 to 2.6% gives 5.' },
  { id: 'fc-rhig-4', topic: 'rhig', front: 'Rosette screen: what a positive means', back: 'The fetomaternal bleed is above about 10 mL of fetal whole blood, so quantify it. It is a trigger to count, never a dose.' },
  { id: 'fc-rhig-5', topic: 'rhig', front: 'What prophylaxis changed', back: 'D alloimmunization fell from 13 to 16% to 0.5 to 1.8% with postpartum dosing, and to 0.14 to 0.2% once the antenatal dose was added. Residual failure 0.1 to 0.4%.' },
  { id: 'fc-rhig-6', topic: 'rhig', front: 'Timing rules worth memorising', back: '28 weeks; within 72 hours of a D-positive birth; up to 28 days if missed; repeat if delivery is more than 12 weeks after the 26-to-28-week dose.' },
  { id: 'fc-rhig-7', topic: 'rhig', front: 'Causes of a falsely high acid elution count', back: 'Hereditary persistence of fetal hemoglobin, maternal sickle cell disease or beta thalassemia, and the physiological rise in F cells in pregnancy.' },
  { id: 'fc-rhig-8', topic: 'rhig', front: 'Weak D mother', back: 'Genotype. Weak D types 1, 2 and 3 are managed as D-positive and need no immune globulin; other variants are managed as D-negative and do.' },
  { id: 'fc-rhig-9', topic: 'rhig', front: 'How long does passive anti-D show in the screen?', back: '3 to 4 months, up to 6 after large doses; usually weak, and never distinguishable from immune anti-D on a single sample.' },
  { id: 'fc-rhig-10', topic: 'rhig', front: 'Dose after an incompatible D-positive transfusion', back: 'Intravenous 90 IU (18 micrograms) per mL of red cells every 8 hours to a total of 3000 IU; intramuscular 120 IU (24 micrograms) per mL every 12 hours to a total of 6000 IU, started within 72 hours.' },
  { id: 'fc-rhig-11', topic: 'rhig', front: 'External cephalic version and immune globulin', back: 'Give it whether or not the version worked: the procedure carries a 2 to 6% risk of fetomaternal hemorrhage.' },
];

const CASES_RHIG: CaseFile[] = [
  {
    id: 'case-rhig-1',
    topic: 'rhig',
    title: 'A big bleed after a placental abruption',
    setting: 'A 31-year-old, group A D-negative, antibody screen negative, delivers at 38 weeks after an abruption. The baby is group O D-positive, hemoglobin 9.4 g/dL. She had her antenatal dose at 28 weeks.',
    steps: [
      {
        prompt: 'What is the first laboratory step for her immune globulin dose?',
        data: [
          { label: 'Mother', value: 'A, D-negative, screen negative' },
          { label: 'Baby', value: 'O, D-positive' },
          { label: 'Baby hemoglobin', value: '9.4 g/dL (94 g/L)', flag: 'low' },
        ],
        choices: [
          { text: 'A rosette screen on a maternal sample', correct: true, feedback: 'Right. The baby is D-positive, so every D-negative mother is screened; testing only women who look high-risk misses about half of those needing extra doses.' },
          { text: 'Go straight to an acid elution count', feedback: 'Acceptable but wasteful as a routine. The screen decides who needs counting, and an anemic baby after abruption is exactly the case where it will be positive.' },
          { text: 'A repeat maternal antibody screen to see if she is immunized', feedback: 'Her screen will be positive from the 28-week dose and cannot be interpreted now; it does not decide the postpartum dose.' },
          { text: 'Nothing: the antenatal dose covers delivery', feedback: 'The antenatal dose does not cover delivery, and a large bleed needs more than one syringe.' },
        ],
      },
      {
        prompt: 'The rosette screen is positive. Acid elution shows 1.7% fetal cells. Her weight is 72 kg. How much do you give?',
        data: [
          { label: 'Fetal cells', value: '1.7%', flag: 'high' },
          { label: 'Maternal weight', value: '72 kg' },
          { label: 'Assumed blood volume', value: '5000 mL' },
        ],
        choices: [
          { text: '3 vials (900 micrograms)', feedback: 'That is the band below. 1.7% of 5000 mL is 85 mL; 85 divided by 30 is 2.83, which rounds up to 3, and the extra vial makes 4.' },
          { text: '4 vials (1200 micrograms)', correct: true, feedback: 'Right. 85 mL of fetal whole blood, 2.83 vials, round up to 3, add one for counting error: 4 vials, matching the published 1.5 to 2.0% band.' },
          { text: '2 vials only (600 micrograms)', feedback: 'That would cover 60 mL. The bleed is 85 mL.' },
          { text: '6 vials (1800 micrograms)', feedback: 'Twice what is needed. That answer comes from using 10 000 mL or from doubling the whole blood volume a second time.' },
        ],
      },
      {
        prompt: 'The blood bank asks whether the vials can all be given at once, 6 hours after delivery.',
        data: [
          { label: 'Time since delivery', value: '6 hours' },
          { label: 'Dose needed', value: '1200 micrograms' },
        ],
        choices: [
          { text: 'Give all four intramuscularly now, at separate sites', correct: true, feedback: 'Right. The whole dose should be in within 72 hours; large doses are split across sites, and the intravenous product is an alternative when volume is a problem.' },
          { text: 'Give one vial now and one a week for 4 weeks', feedback: 'Spreading the dose past 72 hours leaves fetal cells unopposed in the window that matters.' },
          { text: 'Give two vials and recount in 24 hours', feedback: 'Underdosing now is the main avoidable cause of immunisation after a large bleed.' },
          { text: 'Wait for the 72-hour mark so the fetal cells clear first', feedback: 'There is nothing to wait for; the deadline is a limit, not a target.' },
        ],
      },
      {
        prompt: 'At her 6-week visit her antibody screen is positive with anti-D, titer 2. How is that reported?',
        data: [
          { label: 'Interval since dose', value: '6 weeks' },
          { label: 'Anti-D titer', value: '2' },
        ],
        choices: [
          { text: 'Immune anti-D: refer for fetal medicine in any future pregnancy', feedback: 'Too strong on this sample alone, though the safe handling is the same until it is settled.' },
          { text: 'Consistent with passive antibody, to be treated as immune until a repeat falls', correct: true, feedback: 'Right. 1200 micrograms is a large dose and anti-D can persist 3 to 4 months, sometimes 6; the report says what it is consistent with and the follow-up settles it.' },
          { text: 'Laboratory error: the screen should be negative by 6 weeks', feedback: 'Six weeks is well inside the window in which passive anti-D is expected, especially after four vials.' },
          { text: 'Proof that the dose was inadequate', feedback: 'Detectable passive anti-D after dosing is expected, not a sign of failure.' },
        ],
      },
    ],
    takeaway: 'Screen, count, convert to millilitres, divide by 30, round and add one. Then give the whole dose inside 72 hours and read the later screen with the dose size and date in front of you.',
    src: ['hd-acog181', 'hd-fmh', 'hd-rhogam', 'hd-walhof'],
  },
  {
    id: 'case-rhig-2',
    topic: 'rhig',
    title: 'Bleeding at 9 weeks',
    setting: 'A 27-year-old, group O D-negative, antibody screen negative, presents with light vaginal bleeding at 9 weeks. The ultrasound shows a live intrauterine pregnancy.',
    steps: [
      {
        prompt: 'She asks whether she needs an injection today.',
        data: [
          { label: 'Gestation', value: '9 weeks' },
          { label: 'Pregnancy', value: 'live, intrauterine' },
          { label: 'Maternal type', value: 'O, D-negative' },
        ],
        choices: [
          { text: 'Yes: 300 micrograms now, as for any bleed at any stage of pregnancy', feedback: 'The full dose is for events after 12 weeks. Before that the fetal red cell mass is a fraction of one microdose.' },
          { text: 'No clear recommendation before 12 weeks: local policy decides', correct: true, feedback: 'Right. The evidence is thin, the fetal red cell mass is tiny, and several services and the WHO position have moved away from routine prophylaxis for early first-trimester bleeding; shortages pushed the same way.' },
          { text: 'No, and she needs none at 28 weeks either', feedback: 'The antenatal dose at 28 weeks is a separate, Level A recommendation and is not affected by this decision.' },
          { text: 'Yes, but only after an acid elution count', feedback: 'Counting a bleed of this size is meaningless: the whole first-trimester fetal red cell mass is below the detection limit of the test.' },
        ],
      },
      {
        prompt: 'She miscarries at 11 weeks and needs surgical management. What dose?',
        data: [
          { label: 'Gestation', value: '11 weeks' },
          { label: 'Management', value: 'surgical, with instrumentation' },
        ],
        choices: [
          { text: 'None: still before 12 weeks', feedback: 'Instrumentation is the point at which prophylaxis stops being optional in the first trimester.' },
          { text: 'At least 50 micrograms, the microdose, given within 72 hours', correct: true, feedback: 'Right. For first-trimester miscarriage prophylaxis is considered, and with instrumentation it is recommended; 50 micrograms covers 2.5 mL of red cells, far more than is present.' },
          { text: '300 micrograms, because any instrumented loss needs the full dose', feedback: 'The full dose belongs to losses after 12 weeks; before that 50 to 120 micrograms is the stated range.' },
          { text: '600 micrograms, to cover an unknown bleed', feedback: 'There is no bleed of that size to cover at 11 weeks.' },
        ],
      },
      {
        prompt: 'She returns pregnant a year later. Her booking screen is negative. What is the plan for RHD typing of the fetus?',
        data: [
          { label: 'Booking screen', value: 'negative' },
          { label: 'Gestation', value: '10 weeks' },
        ],
        choices: [
          { text: 'Type the fetus from maternal plasma from about 11 weeks', correct: true, feedback: 'Right. Pooled sensitivity 99.9% and specificity 99.2%; ACOG regards this as a reasonable way to prioritise immune globulin when supply is short.' },
          { text: 'Amniocentesis at 16 weeks for fetal RHD', feedback: 'Invasive, and itself a sensitizing event. It is kept for confirming a negative cell-free DNA result.' },
          { text: 'Type the father and act on his phenotype alone', feedback: 'Paternal serology cannot separate DD from Dd, and about 10% of assumed paternity is wrong.' },
          { text: 'Give immune globulin at 28 weeks without typing, in every case', feedback: 'Still correct practice where typing is unavailable, but it spends a short-supply product on the 40% of pregnancies carrying a D-negative fetus.' },
        ],
      },
      {
        prompt: 'The fetus types RHD-negative at 12 weeks. She delivers at 39 weeks. What postpartum testing does she need?',
        data: [
          { label: 'Fetal RHD typing', value: 'negative' },
          { label: 'Cord typing at birth', value: 'D-negative' },
        ],
        choices: [
          { text: 'A rosette screen and a count, as for any D-negative mother', feedback: 'Neither is needed once the newborn types D-negative: there is no D-positive cell to immunize her.' },
          { text: 'No prophylaxis and no testing: the newborn is D-negative', correct: true, feedback: 'Right. The newborn type is the first step of the postpartum algorithm, and a D-negative baby ends it.' },
          { text: 'A single 300 micrograms dose anyway, as insurance', feedback: 'It protects nobody and uses a product in short supply.' },
          { text: 'An antibody screen at 6 months to check she was not immunized', feedback: 'Reasonable in a woman who had a D-positive baby; here there was nothing to immunize her.' },
        ],
      },
    ],
    takeaway: 'Gestation sets the dose, instrumentation settles the argument in the first trimester, and the newborn D type decides whether any postpartum testing happens at all.',
    src: ['hd-acog181', 'hd-rhogam', 'hd-runkel', 'hd-shortage'],
  },
];


/* ─────────────────────────── topic 3: fetal and neonatal alloimmune thrombocytopenia ─────────────────────────── */
const FNAIT: Topic = {
  id: 'fnait',
  name: 'Fetal and neonatal alloimmune thrombocytopenia',
  short: 'FNAIT',
  pillar: 'pregnancy',
  hue: 300,
  icon: 'Shield',
  oneLiner: 'The platelet version of hemolytic disease, except that it hits the first baby and the bleed is in the head.',
  bigIdeas: [
    'A well newborn with isolated severe thrombocytopenia and a normal maternal count is alloimmune until proven otherwise.',
    'It does not spare the first pregnancy: the first-born was the affected child in about 60% of intracranial hemorrhage cases, and 54% of those hemorrhages happened before 28 weeks.',
    'Transfuse first and type afterwards. HPA-selected platelets are better but any platelets raise the count, and the hemorrhage does not wait for the right unit.',
    'The mother looks entirely normal. Her platelet count is the single fastest way to tell this from maternal immune thrombocytopenia.',
    'Antenatal management is weekly maternal immunoglobulin, not needles: fetal blood sampling and intrauterine platelet transfusion carry a 6% miscarriage risk per pregnancy.',
  ],
  tools: ['hpa-map', 'fnait-engine', 'next-pregnancy'],
  facts: [
    {
      title: 'Terms',
      body: '- Fetal and neonatal alloimmune thrombocytopenia (FNAIT): the mother makes IgG against a human platelet antigen the fetus inherited from the father, it crosses the placenta, and fetal platelets are destroyed.\n- Human platelet antigen (HPA): a polymorphic epitope on a platelet glycoprotein. HPA-1a and HPA-1b differ by one amino acid on GPIIIa (integrin beta-3), position 33, leucine against proline.\n- HPA-1bb: the phenotype of a woman who lacks HPA-1a and can therefore make anti-HPA-1a.\n- HLA-DRB3*01:01: the class II allele that presents the HPA-1a peptide, and the strongest predictor of whether an HPA-1bb woman immunizes.\n- Intracranial hemorrhage: the outcome the whole field is organised around; it is often antenatal, not perinatal.',
      src: ['hd-fnait25', 'hd-ictmg'],
    },
    {
      title: 'How common, and how severe',
      body: 'FNAIT is detected in about 40 per 100 000 newborns, 1 in 2500. It is behind roughly 10% of isolated neonatal thrombocytopenias (about 1 in 1000) and about 30% of severe thrombocytopenias under 50 x10^9/L (50 000/microlitre). Intracranial hemorrhage complicates roughly 1 to 10% of cases overall and 10 to 25% of those with a count under 50 x10^9/L, giving a population incidence of hemorrhage of about 10 per 100 000 newborns, 1 in 10 000.',
      src: ['hd-fnait25'],
    },
    {
      title: 'Why the first pregnancy is already at risk',
      body: 'GPIIIa is expressed on fetal platelets from very early in gestation and fetal cells reach the mother through the first pregnancy, so immunisation and disease can happen in the same pregnancy. The first-born child was the affected one in about 60% of intracranial hemorrhage cases, and 23 of 43 hemorrhages in a multicentre series (54%) occurred before 28 weeks. That is the opposite of red cell disease, where the first affected pregnancy is usually the one after the immunizing one, and it is why there is no reliable way to find the first case except by screening.',
      src: ['hd-fnait25'],
    },
    {
      title: 'Who immunizes: the numbers behind the risk',
      body: 'In a Norwegian screening programme of more than 100 000 pregnancies, 2.1% of women were HPA-1a negative and anti-HPA-1a was detected in 10.6% of those women, about 1 in 9. Immunisation is HLA-restricted: 27% of HPA-1bb women carrying HLA-DRB3*01:01 make the antibody, against 2% of those without it. So of 1000 pregnant women, about 21 are HPA-1a negative, about 2 make the antibody, and well under 1 has a severely affected baby.',
      src: ['hd-kjaer17', 'hd-fnait25'],
    },
    {
      title: 'Which antigens, in which population',
      body: 'In people of European ancestry, anti-HPA-1a accounts for about 75 to 80% of cases and anti-HPA-5b for about 10 to 15% of antibody-proven cases, with anti-HPA-5b usually milder. In people of Japanese ancestry the usual cause is anti-HPA-4b, because HPA-1 is almost monomorphic there. Practical consequence: a negative anti-HPA-1a in a couple with the right story does not close the case, and the HPA system to look for depends on ancestry.',
      src: ['hd-fnait25'],
      varies: true,
    },
    {
      title: 'Telling it from the other causes',
      body: 'FNAIT is the main differential in an otherwise well newborn with isolated thrombocytopenia.\n- Maternal immune thrombocytopenia: the mother is thrombocytopenic too. Across 288 live-born infants the count was under 50 x10^9/L in 10.1% (95% CI 6.6 to 13.6) and under 20 x10^9/L in 4.2% (1.9 to 6.5), with no deaths or intracranial hemorrhages and 3.5% secondary morbidity; cord or scalp sampling changed nothing and the mode of delivery made no difference.\n- Early-onset sepsis, perinatal asphyxia and placental insufficiency: the baby is sick, or growth-restricted, and other counts are off.\n- Congenital infection, inherited thrombocytopenias and marrow failure: the picture is not isolated.\nA normal maternal platelet count plus a well, severely thrombocytopenic newborn is the alloimmune pattern.',
      src: ['hd-fnait25', 'hd-burrows'],
    },
    {
      title: 'Working up the couple',
      body: 'Genotype the mother and the father for HPA and test the maternal plasma against paternal platelets and against typed panel platelets. Where the father is unknown, unavailable or heterozygous for the implicated antigen, type the fetus, using non-invasive methods where they are quality-assured. A negative antibody does not exclude the diagnosis: about 5 to 10% of mothers with the HPA-1bb phenotype and an affected child have no detectable anti-HPA-1a by standard methods, so a typing incompatibility with the right clinical picture is enough to manage as FNAIT.',
      src: ['hd-ictmg', 'hd-fnait25'],
    },
    {
      title: 'The newborn: what to give and when',
      body: 'Transfuse platelets below 25 x10^9/L (25 000/microlitre), and below 50 x10^9/L if a previous pregnancy had intracranial hemorrhage or this baby is bleeding. HPA-selected platelets should be used when they are readily available: units from HPA-1a-negative, HPA-5b-negative donors are compatible with the maternal antibody in over 90% of European cases. If they are not immediately to hand, give unselected platelets rather than wait, because an unselected unit still raises the count. Immunoglobulin alone gives no useful benefit in a newborn who is already being treated, so it does not replace the transfusion.',
      src: ['hd-fnait25', 'hd-ictmg'],
    },
    {
      title: 'Imaging the head',
      body: 'Every newborn with suspected FNAIT should be imaged for intracranial hemorrhage as soon as possible, whatever the current platelet count, because the hemorrhage is often antenatal and the count at birth does not predict it. Cranial ultrasound finds typical bleeds reliably; MRI is better, particularly for a hemorrhage less than 6 hours old, and for the parenchymal and posterior fossa lesions ultrasound reads poorly.',
      src: ['hd-fnait25'],
    },
    {
      title: 'The next pregnancy: recurrence',
      body: 'Recurrence is the rule, not the exception. Severe thrombocytopenia recurs in about 70% of later affected pregnancies. After a previous child with intracranial hemorrhage, recurrence of hemorrhage without treatment was 29% (2 of 7, 95% CI 8.2 to 64.1) in one series and 85% (11 of 13) in collected reports. After a first affected pregnancy without hemorrhage, the risk of hemorrhage in a later untreated pregnancy is estimated at about 3.2%. Recurrence also needs the fetus to carry the antigen: a homozygous father means every pregnancy does, a heterozygous father means half.',
      src: ['hd-fnait25'],
    },
    {
      title: 'Antenatal treatment',
      body: 'Maternal intravenous immunoglobulin is the treatment, most commonly 1 g/kg of maternal body weight weekly, with 0.4 to 2 g/kg used across published series and steroids added in some protocols. A woman whose previous child had an FNAIT-related intracranial hemorrhage should be offered it from as early as 12 weeks of gestation, because the hemorrhages happen early. Invasive management has been abandoned for most pregnancies: the cumulative miscarriage risk of an intrauterine platelet transfusion strategy is about 6% per pregnancy, and strategies using fetal blood sampling or intrauterine platelet transfusion carried an 11% overall complication rate in a meta-analysis.',
      src: ['hd-ictmg', 'hd-fnait25'],
    },
    {
      title: 'Delivery, and HPA-selected platelets on the shelf',
      body: 'Vaginal delivery is accepted in the standard-risk group, where one series delivered 23 of 32 women vaginally and operated only for obstetric reasons; elective caesarean is preferred in the high-risk group, partly to have the platelets, the neonatal team and the imaging ready. The international consensus panel could not agree on mode of delivery in either group, so local protocol decides. What is agreed is that HPA-selected platelets should ideally be available at the delivery of a potentially affected infant.',
      src: ['hd-fnait25', 'hd-ictmg'],
      varies: true,
    },
    {
      title: 'Screening and prophylaxis: where they stand',
      body: 'Universal HPA-1a screening is not recommended. A Dutch proposal would screen at 20 and 27 weeks and treat above 3 IU/mL of anti-HPA-1a, but treating 55% of all immunized women to prevent intracranial hemorrhage in 1.2% is judged too heavy a burden, so screening awaits better risk stratification. Prophylaxis on the Rh immune globulin model, a monoclonal anti-HPA-1a given to clear fetal platelets before the mother reacts to them, was feasible in preclinical work, but the phase 2 trial was recently discontinued.',
      src: ['hd-fnait25'],
      updated: 'Updated 2025',
    },
  ],
  traps: [
    'Waiting for HPA-selected platelets in a bleeding newborn. Unselected platelets raise the count and are given first.',
    'Excluding FNAIT because no antibody was found: 5 to 10% of HPA-1bb mothers with an affected child have none detectable.',
    'Assuming the first pregnancy is safe. It is the affected one in most hemorrhage cases.',
    'Reading a normal platelet count at birth as evidence against antenatal hemorrhage, and skipping the head imaging.',
    'Reaching for fetal blood sampling or intrauterine platelet transfusion: a 6% miscarriage risk per pregnancy against weekly maternal immunoglobulin.',
    'Looking only for anti-HPA-1a in a family of Japanese ancestry, where anti-HPA-4b is the usual cause.',
  ],
};

const QUESTIONS_FNAIT: Question[] = [
  {
    id: 'fnait-1',
    topic: 'fnait',
    stem: 'A well term newborn, first child of healthy parents, has petechiae at 4 hours and a platelet count of 18 x10^9/L. Hemoglobin and white count are normal. The mother\u2019s platelet count is 260 x10^9/L. What is the most likely diagnosis?',
    choices: [
      'Neonatal sepsis',
      'Maternal immune thrombocytopenia',
      'Fetal and neonatal alloimmune thrombocytopenia',
      'Congenital cytomegalovirus infection acquired in utero',
      'An inherited macrothrombocytopenia',
    ],
    answer: 2,
    why: 'A well baby with isolated severe thrombocytopenia and a normal maternal count is the alloimmune pattern, and FNAIT causes about 30% of counts below 50 x10^9/L. Maternal immune thrombocytopenia requires a thrombocytopenic mother and rarely takes the baby below 20 x10^9/L; sepsis and congenital infection make the baby unwell with other abnormal counts; an inherited thrombocytopenia would not normally present this severely in a first well child with normal parents.',
    src: ['hd-fnait25', 'hd-burrows'],
  },
  {
    id: 'fnait-2',
    topic: 'fnait',
    stem: 'That baby is bleeding from venepuncture sites. HPA-typed platelets are in another city, 5 hours away. What do you do?',
    choices: [
      'Wait for HPA-1a-negative platelets and give immunoglobulin meanwhile',
      'Transfuse unselected platelets now',
      'Give immunoglobulin alone and recheck in 6 hours',
      'Transfuse washed maternal platelets collected by apheresis',
      'Give a red cell transfusion to improve hemostasis',
    ],
    answer: 1,
    why: 'Unselected platelets still raise the count and should not be delayed while selected units are found; the guidance is explicit that transfusion is not held up for typing. Immunoglobulin alone gives no useful benefit in a newborn already being treated. Maternal platelets are antigen-negative but need collection, washing and irradiation, which takes longer than the bleed allows, and red cells do nothing for thrombocytopenic bleeding.',
    src: ['hd-ictmg', 'hd-fnait25'],
  },
  {
    id: 'fnait-3',
    topic: 'fnait',
    stem: 'The same baby has a platelet count of 42 x10^9/L the next day and has stopped bleeding. A previous sibling had an intracranial hemorrhage. What is the transfusion threshold now?',
    choices: [
      'Below 10 x10^9/L', 'Below 25 x10^9/L', 'Below 50 x10^9/L', 'Below 100 x10^9/L', 'No threshold: transfuse only for bleeding',
    ],
    answer: 2,
    why: 'The usual threshold in FNAIT is 25 x10^9/L, raised to 50 x10^9/L when a previous pregnancy had intracranial hemorrhage or the baby is bleeding, so this baby at 42 x10^9/L should be transfused. A threshold of 10 x10^9/L belongs to stable non-immune thrombocytopenia, 100 x10^9/L is not used in any neonatal setting, and a bleeding-only policy ignores the hemorrhage risk that defines this disease.',
    src: ['hd-fnait25'],
  },
  {
    id: 'fnait-4',
    topic: 'fnait',
    stem: 'Investigation shows the mother is HPA-1bb and the father HPA-1ab, but no anti-HPA-1a is detectable in maternal plasma. How should this be interpreted?',
    choices: [
      'FNAIT is excluded and another cause must be found',
      'The couple needs repeat testing in 6 months before any conclusion is drawn',
      'The typing mismatch is enough to manage as FNAIT',
      'The father must be retyped, as HPA-1ab is incompatible with the findings',
      'Only HLA antibodies can be responsible',
    ],
    answer: 2,
    why: 'About 5 to 10% of mothers with the HPA-1bb phenotype and an affected child have no detectable anti-HPA-1a by standard methods, so a negative antibody with a typing incompatibility and the right clinical picture is managed as FNAIT. A heterozygous father is exactly what is expected and explains a 50% recurrence, deferring the diagnosis for 6 months leaves the next pregnancy unprotected, and HLA antibodies are common in pregnancy without causing this.',
    src: ['hd-fnait25', 'hd-ictmg'],
  },
  {
    id: 'fnait-5',
    topic: 'fnait',
    stem: 'A woman whose first child had an FNAIT-related intracranial hemorrhage is now 8 weeks pregnant by the same partner, who is homozygous for HPA-1a. What is the antenatal plan?',
    choices: [
      'Serial fetal blood sampling from 20 weeks with intrauterine platelet transfusion as needed',
      'Weekly maternal immunoglobulin at 1 g/kg, offered from as early as 12 weeks',
      'Observation with monthly platelet counts and delivery at 37 weeks',
      'Maternal platelet transfusion in the third trimester',
      'Antenatal corticosteroids alone from 24 weeks',
    ],
    answer: 1,
    why: 'Women with a previous child who had an FNAIT-related intracranial hemorrhage should be offered intravenous immunoglobulin during subsequent affected pregnancies from as early as 12 weeks, because the hemorrhages happen early; 1 g/kg weekly is the commonest regimen. Invasive strategies carry about 6% cumulative miscarriage risk per pregnancy and an 11% complication rate and have been abandoned for most pregnancies; maternal platelet counts tell you nothing about the fetus, transfusing the mother does nothing for the fetus, and steroids are an adjunct, not the treatment.',
    src: ['hd-ictmg', 'hd-fnait25'],
  },
  {
    id: 'fnait-6',
    topic: 'fnait',
    stem: 'Which statement about intracranial hemorrhage in FNAIT is correct?',
    choices: [
      'It is almost always a consequence of vaginal delivery',
      'It occurs only after a previously affected pregnancy',
      'More than half occur before 28 weeks of gestation',
      'A normal platelet count at birth excludes it',
      'It is seen in about 40% of all FNAIT cases',
    ],
    answer: 2,
    why: 'In a multicentre series 23 of 43 hemorrhages (54%) happened before 28 weeks, and the first-born was affected in about 60% of hemorrhage cases, which is why every suspected newborn is imaged whatever the count and why caesarean delivery cannot prevent most of them. Hemorrhage complicates roughly 1 to 10% of cases overall, not 40%.',
    src: ['hd-fnait25'],
  },
  {
    id: 'fnait-7',
    topic: 'fnait',
    stem: 'Why is universal HPA-1a screening in pregnancy not recommended?',
    choices: [
      'HPA typing is not technically reliable in a pregnant woman',
      'Anti-HPA-1a antibodies cannot be measured quantitatively',
      'HPA-1a-negative women are too rare for screening to find them',
      'No treatment exists for an immunized pregnancy',
      'Risk stratification is too weak to target treatment',
    ],
    answer: 4,
    why: 'Treating 55% of all immunized women to prevent hemorrhage in 1.2% is judged too heavy a burden, so screening waits on better risk stratification. Typing and quantitative antibody measurement both work, 2.1% of women are HPA-1a negative so screening would find plenty, and weekly immunoglobulin is an effective treatment, which is exactly why the burden argument matters.',
    src: ['hd-fnait25'],
  },
  {
    id: 'fnait-8',
    topic: 'fnait',
    stem: 'A woman with long-standing immune thrombocytopenia and a platelet count of 70 x10^9/L is at 36 weeks. What should she be told about her baby?',
    choices: [
      'A caesarean section will protect the baby from intracranial hemorrhage',
      'Fetal blood sampling is needed to plan the delivery',
      'The baby\u2019s count will mirror hers at delivery',
      'About 10% have a count under 50 x10^9/L; serious bleeding is rare',
      'The baby needs HPA-selected platelets available at birth',
    ],
    answer: 3,
    why: 'Across 288 live-born infants of mothers with immune thrombocytopenia the count was under 50 x10^9/L in 10.1% and under 20 x10^9/L in 4.2%, with no deaths or intracranial hemorrhages, and morbidity was the same after vaginal and caesarean birth; fetal sampling did not change outcome. The baby\u2019s count does not track the mother\u2019s, and HPA-selected platelets belong to alloimmune disease, not to maternal immune thrombocytopenia.',
    src: ['hd-burrows', 'hd-fnait25'],
  },
];

const FLASH_FNAIT: Flashcard[] = [
  { id: 'fc-fnait-1', topic: 'fnait', front: 'FNAIT in one sentence', back: 'Maternal IgG against a paternal human platelet antigen crosses the placenta and destroys fetal platelets; the mother\u2019s own count is normal.' },
  { id: 'fc-fnait-2', topic: 'fnait', front: 'HPA-1a and HPA-1b', back: 'One amino acid at position 33 of GPIIIa (integrin beta-3): leucine is HPA-1a, proline is HPA-1b. An HPA-1bb woman can make anti-HPA-1a.' },
  { id: 'fc-fnait-3', topic: 'fnait', front: 'How often, and how bad', back: 'About 40 per 100 000 newborns (1 in 2500); intracranial hemorrhage in 1 to 10% overall and 10 to 25% of those under 50 x10^9/L, about 10 per 100 000 newborns.' },
  { id: 'fc-fnait-4', topic: 'fnait', front: 'The HLA link', back: 'HLA-DRB3*01:01 presents the HPA-1a peptide: 27% of HPA-1bb women who carry it make the antibody, against 2% of those who do not.' },
  { id: 'fc-fnait-5', topic: 'fnait', front: 'Antibody frequencies by ancestry', back: 'European: anti-HPA-1a 75 to 80%, anti-HPA-5b 10 to 15% and usually milder. Japanese: anti-HPA-4b is the usual cause.' },
  { id: 'fc-fnait-6', topic: 'fnait', front: 'Neonatal platelet thresholds', back: 'Transfuse below 25 x10^9/L, or below 50 x10^9/L after a previous pregnancy with intracranial hemorrhage or if the baby is bleeding.' },
  { id: 'fc-fnait-7', topic: 'fnait', front: 'Which platelets?', back: 'HPA-selected if readily available (HPA-1a-negative, HPA-5b-negative units match over 90% of European cases); otherwise unselected platelets at once, without waiting.' },
  { id: 'fc-fnait-8', topic: 'fnait', front: 'Antenatal treatment', back: 'Maternal IVIG 1 g/kg weekly (range 0.4 to 2 g/kg), from as early as 12 weeks after a previous child with intracranial hemorrhage. No routine fetal blood sampling.' },
  { id: 'fc-fnait-9', topic: 'fnait', front: 'Recurrence risks', back: 'Severe thrombocytopenia about 70%. Hemorrhage after a previous child with hemorrhage: 29% in one untreated series, 85% in collected reports. About 3.2% if the first affected child had none.' },
  { id: 'fc-fnait-10', topic: 'fnait', front: 'FNAIT against maternal immune thrombocytopenia', back: 'FNAIT: normal maternal count, severe neonatal count, hemorrhage risk. Maternal ITP: low maternal count, baby under 50 x10^9/L in about 10%, under 20 in 4.2%, serious bleeding rare.' },
  { id: 'fc-fnait-11', topic: 'fnait', front: 'Imaging rule', back: 'Image the head of every suspected newborn as soon as possible whatever the platelet count; MRI beats ultrasound, especially within 6 hours of a bleed.' },
];

const CASES_FNAIT: CaseFile[] = [
  {
    id: 'case-fnait-1',
    topic: 'fnait',
    title: 'Petechiae in a first baby',
    setting: 'A 3.4 kg term boy, first child, normal pregnancy and normal delivery. Petechiae over the trunk at 3 hours of life. He feeds well and is afebrile.',
    steps: [
      {
        prompt: 'The platelet count is 14 x10^9/L with a normal hemoglobin and white count. What do you check next in the mother?',
        data: [
          { label: 'Platelets', value: '14 x10^9/L (14 000/microlitre)', flag: 'low' },
          { label: 'Hemoglobin', value: '17.1 g/dL (171 g/L)' },
          { label: 'White cells', value: '12.4 x10^9/L' },
          { label: 'Examination', value: 'well, petechiae only' },
        ],
        choices: [
          { text: 'Her platelet count', correct: true, feedback: 'Right. A normal maternal count with a well, severely thrombocytopenic baby is the alloimmune pattern; a low maternal count points to maternal immune thrombocytopenia instead.' },
          { text: 'Her antinuclear antibody and lupus serology', feedback: 'Occasionally relevant later, but it does not separate the two diagnoses that matter in the next hour.' },
          { text: 'Her blood group and antibody screen', feedback: 'That is the red cell work-up. Nothing here suggests hemolysis.' },
          { text: 'Nothing maternal: send the baby for a bone marrow aspirate', feedback: 'Unjustified in a well baby with isolated thrombocytopenia before the simple maternal tests are done.' },
        ],
      },
      {
        prompt: 'The mother\u2019s count is 265 x10^9/L. What imaging and what treatment?',
        data: [
          { label: 'Maternal platelets', value: '265 x10^9/L' },
          { label: 'Baby platelets', value: '14 x10^9/L', flag: 'low' },
          { label: 'Bleeding', value: 'petechiae only' },
        ],
        choices: [
          { text: 'Cranial imaging now, and platelets now', correct: true, feedback: 'Right. The count is below 25 x10^9/L so platelets are given, and every suspected case is imaged as soon as possible whatever the count, because the hemorrhage is often antenatal.' },
          { text: 'Platelets now, imaging only if neurological signs appear', feedback: 'Antenatal hemorrhage is often silent; the recommendation is to image regardless of signs or count.' },
          { text: 'Imaging now, platelets only below 10 x10^9/L', feedback: 'The threshold in alloimmune thrombocytopenia is 25 x10^9/L, not the 10 x10^9/L used in stable non-immune thrombocytopenia.' },
          { text: 'Immunoglobulin now and platelets if it fails', feedback: 'Immunoglobulin alone gives no useful benefit in a newborn already being treated, and it works too slowly to be the first move at 14 x10^9/L.' },
        ],
      },
      {
        prompt: 'The blood bank has no HPA-typed platelets in stock and can get them in about 6 hours. The count is now 11 x10^9/L.',
        data: [
          { label: 'Platelets', value: '11 x10^9/L', flag: 'low' },
          { label: 'HPA-selected units', value: 'available in about 6 hours' },
          { label: 'Ultrasound', value: 'no hemorrhage seen' },
        ],
        choices: [
          { text: 'Transfuse a standard unselected apheresis platelet dose now', correct: true, feedback: 'Right. Unselected platelets raise the count and are not delayed for typing; swap to HPA-selected units when they arrive if the count does not hold.' },
          { text: 'Wait 6 hours for HPA-selected units', feedback: 'Waiting is the classic error. Six hours at 11 x10^9/L buys nothing.' },
          { text: 'Collect and wash maternal platelets', feedback: 'Antigen-negative, but collection, washing and irradiation take longer than the unselected unit that is already on the shelf.' },
          { text: 'Give immunoglobulin 1 g/kg and recheck in 12 hours', feedback: 'Again too slow, and of no added benefit once platelets are being given.' },
        ],
      },
      {
        prompt: 'The count rises to 68 x10^9/L. Maternal genotyping shows HPA-1bb, the father HPA-1aa, and anti-HPA-1a is detected. What do the parents need to be told about the next pregnancy?',
        data: [
          { label: 'Mother', value: 'HPA-1bb, anti-HPA-1a positive', flag: 'high' },
          { label: 'Father', value: 'HPA-1aa (homozygous)' },
          { label: 'This baby', value: 'no intracranial hemorrhage' },
        ],
        choices: [
          { text: 'Recurrence is unlikely because this baby did well', feedback: 'Severe thrombocytopenia recurs in about 70% of later affected pregnancies; the good outcome here does not change the antigen mismatch.' },
          { text: 'Every future fetus will carry HPA-1a and recurrence of severe thrombocytopenia is about 70%', correct: true, feedback: 'Right. A homozygous father means every pregnancy is antigen-positive, so fetal typing is unnecessary and the next pregnancy needs a plan from early gestation.' },
          { text: 'Half of future pregnancies will be affected, as the father is heterozygous', feedback: 'He is HPA-1aa, homozygous. The 50% figure belongs to a heterozygous father.' },
          { text: 'Pre-implantation genetic testing is the only option', feedback: 'Weekly maternal immunoglobulin in the next pregnancy is the established answer.' },
        ],
      },
    ],
    takeaway: 'Well baby, isolated severe thrombocytopenia, normal maternal count: treat as alloimmune. Platelets first, image the head whatever the count, and type the couple afterwards.',
    src: ['hd-fnait25', 'hd-ictmg', 'hd-burrows'],
  },
  {
    id: 'case-fnait-2',
    topic: 'fnait',
    title: 'Planning the second pregnancy',
    setting: 'A woman whose first child was born with a platelet count of 9 x10^9/L and a parenchymal intracranial hemorrhage at 30 weeks is now 7 weeks pregnant by the same partner. She is HPA-1bb with anti-HPA-1a; he is HPA-1ab.',
    steps: [
      {
        prompt: 'What is the chance this fetus carries HPA-1a, and how is it established?',
        data: [
          { label: 'Father', value: 'HPA-1ab (heterozygous)' },
          { label: 'Previous child', value: 'intracranial hemorrhage at 30 weeks', flag: 'high' },
          { label: 'Gestation', value: '7 weeks' },
        ],
        choices: [
          { text: '100%, so no typing is needed', feedback: 'That is the homozygous father case. He is heterozygous.' },
          { text: 'About 50%; type the fetus non-invasively', correct: true, feedback: 'Right. Fetal HPA typing is indicated when the father is heterozygous, unknown or unavailable, and non-invasive methods are used where they are validated.' },
          { text: 'About 25%, as both parents must contribute the allele', feedback: 'Only the paternal allele matters: the mother is HPA-1bb and contributes HPA-1b.' },
          { text: 'Unknowable before birth', feedback: 'Fetal HPA typing from maternal plasma or amniocytes answers it antenatally.' },
        ],
      },
      {
        prompt: 'The fetus types HPA-1a positive. When does treatment start, and with what?',
        data: [
          { label: 'Fetal typing', value: 'HPA-1a positive', flag: 'high' },
          { label: 'Maternal weight', value: '68 kg' },
        ],
        choices: [
          { text: 'Immunoglobulin from 20 weeks, when hemorrhages become likely', feedback: 'Too late: 54% of hemorrhages in one series happened before 28 weeks and this family\u2019s happened at 30 weeks, which is why treatment starts from as early as 12 weeks.' },
          { text: 'Immunoglobulin 1 g/kg weekly from as early as 12 weeks', correct: true, feedback: 'Right. A previous child with an FNAIT-related hemorrhage is the clearest indication, and the commonest regimen is 1 g/kg of maternal weight weekly.' },
          { text: 'Fetal blood sampling at 20 weeks to decide', feedback: 'A 6% cumulative miscarriage risk per pregnancy and an 11% complication rate make this the wrong first move.' },
          { text: 'Weekly intrauterine platelet transfusions from 24 weeks', feedback: 'Platelets survive days, so this means repeated procedures with the risks above; maternal immunoglobulin replaced it.' },
        ],
      },
      {
        prompt: 'At 34 weeks she asks about delivery. What is the honest answer?',
        data: [
          { label: 'Risk group', value: 'high (previous hemorrhage)', flag: 'high' },
          { label: 'Treatment', value: 'IVIG weekly since 12 weeks' },
        ],
        choices: [
          { text: 'Caesarean section prevents intracranial hemorrhage in FNAIT', feedback: 'It cannot: most hemorrhages are antenatal, more than half before 28 weeks.' },
          { text: 'Elective caesarean is usually preferred in the high-risk group', correct: true, feedback: 'Right. Elective caesarean is preferred in the high-risk group, partly so platelets, the neonatal team and imaging are ready; the international panel could not agree on mode of delivery in either group.' },
          { text: 'Vaginal delivery is contraindicated in any FNAIT pregnancy', feedback: 'Vaginal delivery is accepted in the standard-risk group.' },
          { text: 'The mode of delivery should follow the fetal platelet count measured at 36 weeks', feedback: 'Fetal sampling to guide delivery has been abandoned for exactly this reason.' },
        ],
      },
      {
        prompt: 'What should be ready at the delivery?',
        data: [
          { label: 'Plan', value: 'elective caesarean at 37 weeks' },
        ],
        choices: [
          { text: 'HPA-selected platelets, a cord count and early imaging', correct: true, feedback: 'Right. HPA-selected platelets should ideally be available at the delivery of a potentially affected infant, with a cord count and imaging to follow.' },
          { text: 'Immunoglobulin for the newborn as first-line treatment', feedback: 'Immunoglobulin alone gives no useful benefit in a treated newborn; platelets are the treatment.' },
          { text: 'Exchange transfusion equipment', feedback: 'That belongs to red cell disease and hyperbilirubinemia.' },
          { text: 'Nothing special: she has had immunoglobulin all pregnancy', feedback: 'Treatment reduces risk but does not remove it, and the first hours are when a low count is found.' },
        ],
      },
    ],
    takeaway: 'A previous child with an FNAIT hemorrhage sets the whole plan: type the fetus if the father is heterozygous, start weekly maternal immunoglobulin from 12 weeks, and have HPA-selected platelets and imaging ready at a planned delivery.',
    src: ['hd-ictmg', 'hd-fnait25'],
  },
];

/* ─────────────────────────── export ─────────────────────────── */
export const DOMAIN: Domain = {
  sources: SOURCES,
  topics: [HDFN, RHIG, FNAIT],
  questions: [...QUESTIONS_HDFN, ...QUESTIONS_RHIG, ...QUESTIONS_FNAIT],
  flashcards: [...FLASH_HDFN, ...FLASH_RHIG, ...FLASH_FNAIT],
  cases: [...CASES_HDFN, ...CASES_RHIG, ...CASES_FNAIT],
  notConfirmed: [
    'UK and WHO dosing of Rh immune globulin: the current BSH guideline on red cell antibodies in pregnancy (Transfus Med 2025;35:3-23) could not be opened in full text, so no UK antenatal regimen, anti-D or anti-c quantification threshold in IU/mL and no WHO dose appears anywhere in this domain. Only the UK testing schedule, booking and 28 weeks, is used.',
    'ACOG Practice Bulletin 192 is copyrighted and was not read in full. The US critical titer practice taught here (laboratory-specific, usually 8 to 32, most often 16; titres every 4 weeks; Doppler every 1 to 2 weeks; transfuse in utero before 32 weeks, individualise 32 to 35 weeks, deliver after 35) comes from a 2024 hospital maternal-fetal medicine guideline restating SMFM clinical guideline 8 and that bulletin.',
    'The report that Practice Bulletin 192 removes anti-K titres from the testing algorithm altogether is second-hand, from the 2024 Kell review, and is therefore stated here only as the reason services follow Kell pregnancies by Doppler rather than by titre.',
    'The expected median middle cerebral artery peak systolic velocity used by the Doppler tool, e^(2.31 + 0.04643 x weeks), is taken from a reputable calculator page rather than from the Mari 2000 table itself, which is behind a paywall. The 1.5 MoM threshold and its performance are from the trial abstract.',
    'The one-amino-acid basis of HPA-1a and HPA-1b (leucine against proline at position 33 of GPIIIa) is textbook immunogenetics and was not re-checked against a primary paper for this build.',
    'Fetomaternal hemorrhage calculations assume a maternal blood volume of 5000 mL, or 70 mL/kg where weight is used. Both are conventional estimates, not measured values, and the vial count inherits their error.',
    'The phototherapy risk shown for a 1+ or 3+ newborn antiglobulin test is interpolated between the two published anchors, 23% for any positive test and 100% for a 4+ test. Only those two figures are sourced.',
    'The fetal hemoglobin, bilirubin and reticulocyte curves in the placenta tool, the fetal to maternal IgG ratio by week, and the decay curve of passive anti-D are schematic models of the described biology, not measured data. Each is labelled as such in the tool. The thresholds, verdicts and doses they are read against are all sourced.',
  ],
};
