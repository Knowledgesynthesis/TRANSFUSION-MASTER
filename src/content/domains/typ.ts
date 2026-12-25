import type { CaseFile, Domain, Flashcard, Question, Source, Topic } from '../types';

/* ─────────────── sources ───────────────
   AABB, CAP and CLSI texts are described in our own words and never copied. */
const SOURCES: Source[] = [
  { id: 'ty-cfr606151', label: '21 CFR 606.151: compatibility testing (recipient sample, 3-day rule, emergencies)', year: 2026, url: 'https://www.law.cornell.edu/cfr/text/21/606.151' },
  { id: 'ty-cfr606160', label: '21 CFR 606.160: blood bank records, emergency release signature, 10-year retention', year: 2026, url: 'https://www.law.cornell.edu/cfr/text/21/606.160' },
  { id: 'ty-clia1271', label: '42 CFR 493.1271: CLIA standard for immunohematology', year: 2026, url: 'https://www.law.cornell.edu/cfr/text/42/493.1271' },
  { id: 'ty-cfr660', label: '21 CFR part 660 subpart D: reagent red blood cells', year: 2026, url: 'https://www.ecfr.gov/current/title-21/chapter-I/subchapter-F/part-660/subpart-D' },
  { id: 'ty-fda-cxm2011', label: 'FDA guidance: computer crossmatch, April 2011', year: 2011, url: 'https://fda.gov/media/80857/download' },
  { id: 'ty-fda-fatal2022', label: 'FDA: fatalities reported following blood collection and transfusion, FY2018 to FY2022', year: 2022, url: 'https://www.fda.gov/media/186751/download' },
  { id: 'ty-aabb-fund', label: 'AABB Fundamental Standards for blood collection and transfusion (public edition)', year: 2024, url: 'https://aabb.org/docs/default-source/default-document-library/standards/fundamental-standards-for-blood-collection-and-transfusion.pdf', note: 'rules restated in our words; publication year not shown in the text read' },
  { id: 'ty-aabb1902', label: 'AABB Association Bulletin 19-02: use of group O red blood cells, updated March 2026', year: 2026, url: 'https://www.aabb.org/docs/default-source/default-document-library/resources/association-bulletins/ab19-02.pdf' },
  { id: 'ty-aabb2402', label: 'AABB Association Bulletin 24-02: Rh immune globulin and supply shortages, July 2024', year: 2024, url: 'https://www.aabb.org/docs/default-source/default-document-library/resources/association-bulletins/ab24-02.pdf' },
  { id: 'ty-tjc', label: 'Joint Commission FAQ: retention of crossmatch samples', year: 2026, url: 'https://www.jointcommission.org/standards/standard-faqs/laboratory/quality-system-assessment-for-nonwaived-testing-qsa/000001681?p=1' },
  { id: 'ty-kaufman2019', label: 'Kaufman RM and others. Electronic patient identification for sample labeling reduces wrong blood in tube errors. Transfusion 2019', year: 2019, url: 'https://doi.org/10.1111/trf.15102', note: 'abstract' },
  { id: 'ty-obaidallah2022', label: 'Obaidallah N and others. Implementation of a blood bank generated tube for second blood group determination. Transfusion 2022', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9304256' },
  { id: 'ty-shot-wbit2025', label: 'SHOT Annual Report 2025, chapter 16a: wrong blood in tube', year: 2026, url: 'https://www.shotuk.org/chapter-16a-near-miss-wrong-blood-in-tube-wbit-2025/' },
  { id: 'ty-shot-wbit2024', label: 'SHOT Annual Report 2024, chapter 15a: wrong blood in tube', year: 2025, url: 'https://www.shotuk.org/wp-content/uploads/2025/07/15a.-Near-Miss-Wrong-Blood-in-Tube-WBIT-2024.pdf' },
  { id: 'ty-shot-head2025', label: 'SHOT Annual Report 2025, chapter 3: deaths and ABO-incompatible transfusions', year: 2026, url: 'https://www.shotuk.org/chapter-3-headline-data-deaths-major-morbidity-and-abo-incompatible-transfusions-2025/' },
  { id: 'ty-shot-indet', label: 'SHOT and partners: managing indeterminate ABO blood groups, good practice guidance 2024', year: 2025, url: 'https://www.shotuk.org/wp-content/uploads/2025/01/Good-Practice-Guidance-for-managing-indeterminate-ABO-blood-groups-and-support-safe-decisions-2024.pdf' },
  { id: 'ty-shot-paed', label: 'SHOT: paediatric laboratory transfusion bookmark 2020', year: 2020, url: 'https://www.shotuk.org/wp-content/uploads/2024/11/Paediatric-Laboratory-transfusion-bookmark-2020.pdf' },
  { id: 'ty-bcsh2012', label: 'Milkins C and others. Guidelines for pre-transfusion compatibility procedures in blood transfusion laboratories (BCSH). Transfus Med 2013', year: 2013, url: 'https://b-s-h.org.uk/guidelines/guidelines/pre-transfusion-compatibility-procedures-in-blood-transfusion-laboratories', note: 'text read in a posted copy; still the current BSH guideline, last reviewed 2017' },
  { id: 'ty-cbs2019', label: 'Canadian Blood Services: Clinical Guide to Transfusion, pre-transfusion testing, 2019', year: 2019, url: 'https://profedu.blood.ca/en/node/170' },
  { id: 'ty-cbs-bp', label: 'Canadian Blood Services: serological best practices', year: 2025, url: 'https://profedu.blood.ca/en/node/991068124', note: 'page date not shown' },
  { id: 'ty-michigan', label: 'University of Michigan blood bank: general information (sample expiry, preadmission samples)', year: 2026, url: 'https://www.pathology.med.umich.edu/blood-bank/general-information', note: 'one hospital policy' },
  { id: 'ty-rch', label: "Royal Children's Hospital Melbourne: pre-transfusion testing", year: 2026, url: 'https://www.rch.org.au/bloodtrans/blood_provision/Pre-transfusion_testing/', note: 'one hospital policy' },
  { id: 'ty-childrens-mn', label: "Children's Minnesota: emergency use of blood components", year: 2026, url: 'https://www.childrensmn.org/Manuals/Lab/transfusionsvc/emergency-use-of-blood-components.pdf', note: 'one hospital policy' },
  { id: 'ty-downstate', label: 'SUNY Downstate blood bank: service times', year: 2026, url: 'https://www.downstate.edu/patient-care/lab-services/_documents/blb-03.pdf', note: 'one hospital policy' },
  { id: 'ty-statpearls-disc', label: 'StatPearls: ABO typing discrepancies', year: 2022, url: 'https://statpearls.com/point-of-care/145887', note: 'secondary review; year taken from its newest reference' },
  { id: 'ty-nscc-anom', label: 'NSCC Transfusion Medicine laboratory manual: resolving ABO anomalies', year: 2022, url: 'https://pressbooks.nscc.ca/transfusion/?p=94' },
  { id: 'ty-nscc-grade', label: 'NSCC Transfusion Medicine laboratory manual: reading and grading reactions', year: 2022, url: 'https://pressbooks.nscc.ca/transfusion/?p=81' },
  { id: 'ty-ualberta-extra', label: 'University of Alberta transfusion modules: extra antigens in ABO typing', year: 2010, url: 'https://sites.ualberta.ca/~pletendr/tm-modules/abo/70abo-extraags.html', note: 'teaching page, undated' },
  { id: 'ty-ualberta-ab', label: 'University of Alberta transfusion modules: anti-A and anti-B by age', year: 2010, url: 'https://sites.ualberta.ca/~pletendr/tm-modules/abo/70abo-weakmyth.html', note: 'summary of a study abstract, undated page' },
  { id: 'ty-acqb', label: 'Ricci Hagman J and others. Recombinant deacetylase to make acquired B red cells. Blood Transfus 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10920065' },
  { id: 'ty-saboor2020', label: 'Saboor M and others. A2 and A2B subgroups and anti-A1 in blood donors. Int J Gen Med 2020', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7548237' },
  { id: 'ty-desai2023', label: 'Desai P and others. ABO blood group discrepancies at a tertiary care oncology centre. Hematol Transfus Cell Ther 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11451381' },
  { id: 'ty-bombay', label: 'Shahshahani HJ and others. Transfusion reaction in a case with the rare Bombay blood group. Asian J Transfus Sci 2013', year: 2013, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3613675' },
  { id: 'ty-sandler2015', label: 'Sandler SG and others. Phase-in RHD genotyping for patients with a serological weak D phenotype. Transfusion 2015', year: 2015, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4357540' },
  { id: 'ty-arup-freq', label: 'ARUP Laboratories: red blood cell antigen genotyping, antigen frequencies', year: 2026, url: 'https://ltd.aruplab.com/api/ltd/pdf/57' },
  { id: 'ty-learnserology-k', label: 'University of Toronto LearnSerology: Kell system', year: 2020, url: 'https://pie.med.utoronto.ca/learnserology/LearnSerology_content/LS3_Kell_System.html', note: 'teaching page, undated' },
  { id: 'ty-freq', label: 'Table of ABO and RhD distribution in the US white population and two US cohorts (PMC2657095)', year: 2009, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2657095/table/tbl2' },
  { id: 'ty-garratty2004', label: 'Garratty G and others. ABO and Rh(D) phenotype frequencies of different racial and ethnic groups in the United States. Transfusion 2004', year: 2004, url: 'https://doi.org/10.1111/j.1537-2995.2004.03338.x', note: 'abstract' },
  { id: 'ty-redcross', label: 'American Red Cross: blood types', year: 2026, url: 'https://www.redcrossblood.org/donate-blood/blood-types' },
  { id: 'ty-oberman1978', label: 'Oberman HA and others. The risk of abbreviating the major crossmatch in urgent or massive transfusion. Transfusion 1978', year: 1978, url: 'https://scilit.com/publications/09c5a916775146987ccb24e8560f3df3', note: 'abstract' },
  { id: 'ty-hkmj1999', label: 'Type and screen policy with abbreviated crossmatch. Hong Kong Med J 1999', year: 1999, url: 'https://www.hkmj.org/system/files/hkm9909p275.pdf', note: 'quotes the 1981 FDA figure second-hand' },
  { id: 'ty-shulman1984', label: 'Shulman IA and others. Experience with a cost-effective crossmatch protocol, 1984 (abstract at University of Alberta)', year: 1984, url: 'https://sites.ualberta.ca/~pletendr/tm-modules/abo/70abo-abbrevxm.html', note: 'abstract' },
  { id: 'ty-mulay2013', label: 'Mulay SB and others. Risks and adverse outcomes associated with emergency-release red blood cell transfusion. Transfusion 2013', year: 2013, url: 'https://doi.org/10.1111/j.1537-2995.2012.03922.x', note: 'abstract' },
  { id: 'ty-fiorellino2018', label: 'Fiorellino J and others. Acute haemolysis after uncross-matched blood during trauma resuscitation: case and literature review. Transfus Med 2018', year: 2018, url: 'https://experts.mcmaster.ca/display/publication1501391', note: 'abstract' },
  { id: 'ty-radkay2012', label: 'Radkay L and others. Low risk of hemolysis after transfusion of uncrossmatched red blood cells. Immunohematology 2012', year: 2012, url: 'https://reference-global.com/article/10.21307/immunohematology-2019-147', note: 'abstract' },
  { id: 'ty-frank2014', label: 'Frank SM and others. Optimizing preoperative blood ordering with a maximum surgical blood order schedule. Anesthesiology 2014', year: 2014, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4165815' },
  { id: 'ty-stat2017', label: 'Dunbar NM and others. Safety of the use of group A plasma in trauma: the STAT study. Transfusion 2017', year: 2017, url: 'https://doi.org/10.1111/trf.14139', note: 'abstract' },
  { id: 'ty-acs2026', label: 'ACS Committee on Trauma, THOR, NAEMSP and partners: RhD-positive blood for females of childbearing potential, J Am Coll Surg, July 2026', year: 2026, url: 'https://www.facs.org/for-medical-professionals/news-publications/news-and-articles/acs-brief/july-28-2026-issue/consensus-guidance-balances-trauma-survival-and-future-reproductive-risks-after-transfusion/', note: 'summary via ACS Brief' },
  { id: 'ty-yazer2024', label: 'Yazer MH and others. HDFN after RhD-positive transfusion in trauma: women who produce high titer anti-D. Trauma Surg Acute Care Open 2024', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10773421/' },
  { id: 'ty-jacobs2026', label: 'Jacobs JW and others. RhD-positive whole blood for patients with reproductive potential. Obstet Gynecol 2026', year: 2026, url: 'https://www.aabb.org/news-resources/news/article/2026/09/30/experts-question-rhd-positive-whole-blood-for-patients-with-reproductive-potential-when-compatible-products-are-available', note: 'summary via AABB News' },
  { id: 'ty-rosen2025', label: 'Rosen CL and others. D-antigen in transfusions by emergency medical services. JAMA Netw Open 2025', year: 2025, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12314721/' },
  { id: 'ty-brito2024', label: 'Brito AMP and others. Whole blood trauma resuscitation in childbearing age females. Trauma Surg Acute Care Open 2024', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11629016' },
  { id: 'ty-aagbi2010', label: 'Association of Anaesthetists: management of massive haemorrhage. Anaesthesia 2010', year: 2010, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3032944' },
  { id: 'ty-fazal2025', label: 'Fazal S and others. Algorithm for resolving incompatible crossmatches. Asian J Transfus Sci 2025', year: 2025, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12614722' },
];

/* ═══════════════ topic 1: sample-id ═══════════════ */
const T_SAMPLE: Topic = {
  id: 'sample-id', name: 'The sample and wrong blood in tube', short: 'Sample', pillar: 'testing', hue: 200, icon: 'Syringe',
  oneLiner: 'Every later test can be perfect and still kill if the blood in the tube is not the patient\'s.',
  bigIdeas: [
    'The bedside check is the only step that sees both the person and the tube. No laboratory test can replace it.',
    'Label at the patient\'s side, before you leave. A tube without a label is thrown away, never labelled later.',
    'A wrong tube is caught only when its group differs from an earlier one. About 4 in 10 random mix-ups share the group and stay silent.',
    'Transfused or pregnant in the last 3 months, or nobody knows: the sample lasts to the end of day 3, with the draw as day 0.',
    'First-time patients need a second ABO check from a separate draw, or a scanner at the bedside.',
  ],
  tools: ['wbit-sim', 'label-check', 'sample-clock'],
  facts: [
    { title: 'Words for the order', src: ['ty-aabb-fund', 'ty-bcsh2012'], body: '- Type and screen: ABO, RhD and an antibody screen on a current sample; no unit is set aside.\n- Type and crossmatch: the same, plus named units tested and reserved for this patient.\n- Pretransfusion sample: the tube on which all of this rests, usually EDTA plasma and cells.' },
    { title: 'Words for the error', src: ['ty-shot-wbit2024', 'ty-obaidallah2022'], body: '- Wrong blood in tube (WBIT): the blood in the tube is not from the person named on the label. Either the wrong person was bled, or the right person\'s blood got another label.\n- Historical type: the group on file from an earlier sample.\n- Group check (confirmatory) sample: a second, separately drawn tube that confirms the ABO group.\n- Silent WBIT: a mix-up between two people of the same group, which no ABO test can show.' },
    { title: 'Collect it in this order', src: ['ty-aabb-fund', 'ty-shot-wbit2025'], body: '- Ask the patient to state name and birth date. Do not offer the name for a yes.\n- Compare what they say with the wristband and the request. For someone who cannot speak, the band decides.\n- Draw one patient at a time.\n- Label the tube at the side of the patient, from the band, before you leave.\n- Record date, time and who drew it.\nOne person does all of it without a break.' },
    { title: 'What the label must carry', src: ['ty-aabb-fund'], body: 'Two independent identifiers of the person, identical on band, request and tube, plus a way to trace the date, time and collector. A barrier band system adds a number that exists only on this band and this tube, and blocks the unit if they differ. An emergency alias with a unique number counts as an identity.' },
    { title: 'When to reject', src: ['ty-aabb-fund', 'ty-kaufman2019'], body: 'Missing, illegible or disagreeing identifiers mean a new sample. Nobody corrects or adds a label afterwards. Among 2,844 rejected tubes with minor label errors, 1 in 71 held another person\'s blood, and 1 in 28 after correcting for chance matches. A correctly labelled tube carries about a hundred times less risk.' },
    { title: 'How often it happens', src: ['ty-kaufman2019', 'ty-obaidallah2022'], body: '- Identification by hand: 1 in 10,110 samples seen, 1 in 3,046 after adjusting for repeat samples and silent errors.\n- Electronic identification: 1 in 35,806 seen, 1 in 14,606 adjusted.\n- One hospital that asks for second samples, 2005 to 2020: 1 in 1,330, with no change over time.\nScanners were linked to about five times fewer errors, not to none.' },
    { title: 'Why it happens', updated: 'Updated 2026', src: ['ty-shot-wbit2025'], body: 'UK reports for 2025 list 992 wrong tubes, the highest yearly count so far.\n- Patient not correctly identified: 394 (39.7%).\n- Labelled away from the patient: 335 (33.8%).\n- 399 (40.2%) came from maternity care, where mother and baby or two mothers are easily crossed.\n- 58 errors were years old and surfaced only when a new sample disagreed.' },
    { title: 'From wrong tube to harm', updated: 'Updated 2026', src: ['ty-shot-wbit2025', 'ty-shot-head2025', 'ty-fda-fatal2022', 'ty-freq'], body: '- Random mix-ups in a US white population give ABO-incompatible red cells 36% of the time and the same group 38% (computed from group frequencies).\n- In UK reports of 2025, 336 of 719 wrong tubes with known groups (46.7%) could have led to an incompatible unit.\n- UK 2016 to 2025: 37 ABO-incompatible red cell transfusions against 2,949 near misses.\n- US deaths from ABO hemolysis, fiscal years 2019 to 2022: 4, 2, 5 and 0.' },
    { title: 'The second check', varies: true, src: ['ty-fda-cxm2011', 'ty-bcsh2012', 'ty-shot-wbit2024'], body: 'With no group on file, confirm ABO on a second sample drawn at another time, best by another person. Two tubes from one draw share the same error. UK guidance asks for this unless secure electronic identification is in place. FDA guidance prefers two separately drawn samples before a computer crossmatch. Until then, give group O red cells. Never delay urgent blood for it.' },
    { title: 'The 3-day rule', varies: true, src: ['ty-cfr606151', 'ty-aabb-fund', 'ty-michigan', 'ty-cbs2019', 'ty-bcsh2012'], body: 'A new red cell antibody can appear within days of exposure. If the patient was transfused or pregnant in the last 3 months, or the history is unsure, the sample must be drawn within 3 days of transfusion.\n- US: day of draw is day 0, good to 23:59 on day 3. Drawn on the 4th, it ends on the 7th.\n- UK: 72 hours. Canada: 96 hours.' },
    { title: 'Longer samples before surgery', varies: true, src: ['ty-michigan', 'ty-rch', 'ty-bcsh2012'], body: 'No transfusion, no pregnancy in 3 months and no antibody: many laboratories extend the sample.\n- Michigan: up to 1 month.\n- Melbourne: up to 30 days, with a negative DAT and a signed statement.\n- UK guidance: up to 3 months for stored plasma.\nAsk again on the day of surgery. One transfusion in between ends the extension.' },
    { title: 'Infants under 4 months', varies: true, src: ['ty-rch', 'ty-michigan', 'ty-bcsh2012', 'ty-shot-paed'], body: 'Babies rarely make red cell antibodies this early, so after one ABO and RhD type, a clean screen and a negative DAT, many hospitals do not repeat tests until 4 months of age.\n- The mother\'s plasma can be used for the screen.\n- A maternal IgG antibody or a positive DAT ends the exemption: crossmatch antigen-negative units with maternal plasma.\n- Ask for the smallest accepted volume; two children\'s and university hospitals list 1.5 and 2 mL.' },
    { title: 'Delta check: the new type disagrees with the record', src: ['ty-aabb-fund', 'ty-shot-indet'], body: 'A delta check compares today\'s result with the last one. ABO does not change in a lifetime without a transplant, so a mismatch is a wrong tube until proved otherwise. Today\'s tube or the old one may be wrong.\n- Issue nothing group-specific. Give group O red cells if it cannot wait.\n- Draw a new sample with a full bedside check.\n- Look for the second victim: another patient may have the matching error.\n- Then think of transplant, recent group O transfusion or a merged record.' },
    { title: 'Keep the evidence', src: ['ty-aabb-fund', 'ty-tjc', 'ty-cfr606160'], body: 'Refrigerate the patient sample and a segment of each red cell unit for at least 7 days after transfusion. They are what a reaction work-up needs. With a 3-day sample that means 10 days from collection. Records are kept at least 10 years.' },
  ],
  traps: [
    'Asking "Are you Mrs. Weiss?" People say yes to names they did not hear.',
    'Drawing the group sample and the confirmation sample together and holding one back. Both carry the same error.',
    'Counting the draw as day 1. It is day 0.',
    'Reading "no antibody last month" as "no antibody now" after a transfusion.',
    'Letting the nurse who drew the tube come down and write the label.',
    'Believing a matching group proves the right patient. Same-group mix-ups match too.',
  ],
};

const Q_SAMPLE: Question[] = [
  { id: 'sample-id-1', topic: 'sample-id', stem: 'A type and screen tube arrives without any label. The resident who drew it calls: he remembers the patient clearly and will come down to label it. What should the laboratory do?', choices: ['Let him label it if he signs a statement', 'Discard it and ask for a new sample', 'Test it and compare with the historical group', 'Hold it until the attending confirms'], answer: 1, why: 'An unlabelled tube has no identity, and nobody can restore one from memory. Testing it against a historical group looks clever but would accept a tube from anyone who shares that group, and a signature does not change what is in the tube.', src: ['ty-aabb-fund', 'ty-kaufman2019'] },
  { id: 'sample-id-2', topic: 'sample-id', stem: 'A woman delivered 5 weeks ago and needs surgery. Her type and screen was collected on Tuesday the 9th at 14:00. Under the usual US rule, when does the sample expire for red cell issue?', choices: ['Thursday the 11th at 23:59', 'Friday the 12th at 14:00', 'Friday the 12th at 23:59', 'Tuesday the 23rd, 14 days later'], answer: 2, why: 'She was pregnant within 3 months, so the 3-day rule applies, and the day of the draw is day 0: the 9th plus 3 is the 12th, to midnight. Friday at 14:00 is the 72-hour way of counting used in the UK. Two weeks would be a policy for people without recent exposure.', src: ['ty-cfr606151', 'ty-michigan', 'ty-bcsh2012'] },
  { id: 'sample-id-3', topic: 'sample-id', stem: 'A hospital draws two tubes from every new patient in one venipuncture, sends one now and the other 20 minutes later as the confirmatory sample. What does this achieve against wrong blood in tube?', choices: ['It detects about half of the errors', 'It detects errors between different ABO groups', 'It detects only labelling errors', 'It detects nothing'], answer: 3, why: 'If the wrong person was bled, both tubes hold that person\'s blood and agree with each other. A confirmatory sample works only because a second, independent identification stands behind it, so it must be a separate draw. A swap between different groups is what the honest version would catch.', src: ['ty-shot-wbit2024', 'ty-fda-cxm2011'] },
  { id: 'sample-id-4', topic: 'sample-id', stem: 'A 62-year-old man types as group B, RhD-positive. The computer shows group A, RhD-positive from two admissions. He has never been transfused or transplanted. His hemoglobin is 7.4 g/dL and he is stable. What is the best next step?', choices: ['Redraw with a full bedside identity check', 'Issue group AB red cells as a compromise', 'Trust today\'s result, since it is the newest', 'Trust the record, since it was confirmed twice'], answer: 0, why: 'A change of ABO group without a transplant means that one of the samples came from another person, and neither the newest nor the most frequent result settles which one. AB red cells carry both antigens and would be the worst choice for either group. He is stable, so a new sample comes first; if blood were urgent it would be group O.', src: ['ty-aabb-fund', 'ty-shot-indet'] },
  { id: 'sample-id-5', topic: 'sample-id', stem: 'In a multicenter study, what were the adjusted rates of wrong blood in tube with identification by hand and with electronic identification?', choices: ['1 in 300 and 1 in 3,000', '1 in 3,046 and 1 in 14,606', '1 in 14,606 and 1 in 3,046', '1 in 100,000 and 1 in 1 million'], answer: 1, why: 'After adjusting for repeat samples and for silent same-group errors, manual sites had 1 in 3,046 and electronic sites 1 in 14,606, about fivefold fewer. The unadjusted figures were 1 in 10,110 and 1 in 35,806: most errors are never seen. Electronic identification lowers the risk and does not abolish it.', src: ['ty-kaufman2019'] },
  { id: 'sample-id-6', topic: 'sample-id', stem: 'A 5-week-old preterm infant had an ABO and RhD type, a negative screen and a negative DAT at birth. She has had four small transfusions and needs a fifth. What repeat testing do many hospitals ask for?', choices: ['A new type and screen every 3 days', 'A new antibody screen but no ABO type', 'None until 4 months of age', 'A maternal sample before each unit'], answer: 2, why: 'Infants under 4 months rarely form red cell antibodies even after transfusion, so an initial clean work-up is commonly held valid until 4 months, sparing blood volume. The 3-day rule would apply to an older child with the same history. Maternal plasma matters when the first screen shows a maternal antibody.', src: ['ty-michigan', 'ty-rch', 'ty-bcsh2012'] },
  { id: 'sample-id-7', topic: 'sample-id', stem: 'A tube of blood from Ms. Reyes (group A) is labelled as Ms. Rivera (group O). Ms. Rivera has no record and the hospital has no second-sample rule. She needs 2 units. What will happen if no one notices?', choices: ['The antibody screen will turn positive', 'The crossmatch will be incompatible and stop the issue', 'Group O units will be issued by default', 'Group A units will crossmatch as compatible'], answer: 3, why: 'The laboratory tests the blood it has. Plasma of Ms. Reyes is compatible with group A cells in every type of crossmatch, so two group A units go to a group O patient. The screen looks for other antibodies and will not notice ABO. Only a historical type or an independent second sample could reveal this.', src: ['ty-obaidallah2022', 'ty-shot-wbit2025'] },
  { id: 'sample-id-8', topic: 'sample-id', stem: 'A man has a suspected hemolytic reaction 5 days after a transfusion. The laboratory wants to repeat the crossmatch with the original material. What should still be available?', choices: ['The patient sample and a segment of each unit', 'Only the written results', 'Only the empty blood bags from the ward', 'The archived donor sample at the blood center, nothing else'], answer: 0, why: 'Patient sample and unit segments are kept refrigerated for at least 7 days after transfusion for exactly this purpose. Written results cannot be retested. Ward bags are useful when they are returned at once with an acute reaction, and donor archives serve infectious disease questions.', src: ['ty-aabb-fund', 'ty-tjc'] },
];

const F_SAMPLE: Flashcard[] = [
  { id: 'fc-sample-id-1', topic: 'sample-id', front: 'Wrong blood in tube (WBIT)', back: 'The blood in the tube is not from the person named on the label: wrong person bled, or right person mislabelled.' },
  { id: 'fc-sample-id-2', topic: 'sample-id', front: 'Silent WBIT', back: 'A mix-up between two people of the same ABO group. No ABO check can show it. About 38% of random pairs in a US white population.' },
  { id: 'fc-sample-id-3', topic: 'sample-id', front: 'Type and screen versus type and crossmatch', back: 'Type and screen: ABO, RhD and antibody screen, no unit reserved. Type and crossmatch: the same plus units tested and set aside.' },
  { id: 'fc-sample-id-4', topic: 'sample-id', front: 'US rule for sample age after transfusion or pregnancy', back: 'Exposed within 3 months, or unknown: transfuse within 3 days of the draw. Draw day is day 0; good to 23:59 on day 3.' },
  { id: 'fc-sample-id-5', topic: 'sample-id', front: 'How the UK and Canada count the same rule', back: 'UK 72 hours from collection; Canada 96 hours.' },
  { id: 'fc-sample-id-6', topic: 'sample-id', front: 'WBIT rate: by hand and electronic (adjusted)', back: '1 in 3,046 and 1 in 14,606. Mislabelled, rejected tubes: 1 in 28.' },
  { id: 'fc-sample-id-7', topic: 'sample-id', front: 'What makes a confirmatory ABO sample valid?', back: 'A separate draw with its own identity check. Two tubes from one venipuncture share the same error.' },
  { id: 'fc-sample-id-8', topic: 'sample-id', front: 'Two leading causes of WBIT in UK 2025 reports', back: 'Patient not correctly identified (39.7%) and labelling away from the patient (33.8%).' },
  { id: 'fc-sample-id-9', topic: 'sample-id', front: 'How long are patient samples and unit segments kept?', back: 'Refrigerated, at least 7 days after transfusion.' },
  { id: 'fc-sample-id-10', topic: 'sample-id', front: 'Repeat testing in infants under 4 months', back: 'Usually none after one type, a clean screen and a negative DAT, unless a maternal antibody or a positive DAT is present.' },
  { id: 'fc-sample-id-11', topic: 'sample-id', front: 'Today\'s ABO group differs from the record. First thought?', back: 'Wrong blood in tube, today or then. New sample with full identity check; group O red cells if urgent; look for the second patient.' },
];

const C_SAMPLE: CaseFile[] = [
  { id: 'case-sample-id-1', topic: 'sample-id', title: 'Two mothers, one tray', setting: 'Labor ward, 03:10. Ms. Duarte, 29, 39 weeks, first visit to this hospital, bleeds after delivery. A midwife brings two tubes from two rooms.', steps: [
    { prompt: 'Both tubes are full and unlabelled, and the labels are in her pocket. What happens to them?', data: [{ label: 'Estimated blood loss', value: '900 mL', flag: 'high' }, { label: 'Heart rate', value: '118/min', flag: 'high' }], choices: [
      { text: 'She labels them now, since only two patients are involved', feedback: 'Two is enough for a swap. Once the tubes left the bedside, nobody can say which is which.' },
      { text: 'Both are discarded and redrawn, one patient at a time', correct: true, feedback: 'Yes. A redraw takes two minutes and is the only way back to a known identity.' },
      { text: 'The laboratory types both and assigns them by group', feedback: 'With no group on file there is nothing to assign them by.' },
    ] },
    { prompt: 'The new tube is labelled at the bedside. It types as group A, RhD-positive. She has no earlier record. The bleeding slows, hemoglobin 7.9 g/dL. What else is needed before group A red cells are routine?', data: [{ label: 'Hemoglobin', value: '7.9 g/dL', flag: 'low' }, { label: 'Antibody screen', value: 'Negative' }], choices: [
      { text: 'A second ABO type from a separately drawn sample', correct: true, feedback: 'Right. With no history, a second independent draw is the check on the first.' },
      { text: 'The spare tube from the same venipuncture, typed by another technologist', feedback: 'That checks the technologist, not the identity. The same blood gives the same answer.' },
      { text: 'Nothing: a careful bedside label is enough', feedback: 'It is the most important step, yet people err about once in 3,000 samples. First-time patients have no second barrier.' },
    ] },
    { prompt: 'The second sample types as group O. What does the laboratory do?', data: [{ label: 'Sample 1, 03:25', value: 'A pos' }, { label: 'Sample 2, 03:50', value: 'O pos', flag: 'low' }], choices: [
      { text: 'Report O, because the last sample wins', feedback: 'Order in time says nothing about which tube is right.' },
      { text: 'Report A, because the first tube was labelled with care', feedback: 'It was assumed to be. This result says one of the two assumptions is wrong.' },
      { text: 'Stop, resample, and keep group O ready', correct: true, feedback: 'Right. Group O red cells are safe under either result, and plasma would be AB, or group A by local rule.' },
      { text: 'Issue AB red cells to cover both', feedback: 'AB cells carry A and B and are incompatible with A and with O.' },
    ] },
    { prompt: 'The third sample confirms group O. The first tube held blood from the woman next door. What remains to be done?', choices: [
      { text: 'Close the event, since nobody was harmed and the record is now right', feedback: 'The other patient\'s record may now carry the matching error.' },
      { text: 'Correct the neighbor\'s record too, and report it', correct: true, feedback: 'Yes. Wrong tubes often come in pairs. Reporting is what turns a near miss into a changed routine.' },
      { text: 'Keep both groups on file for safety', feedback: 'Two groups in a record guarantee the next alarm. The false result has to be invalidated.' },
    ] },
  ], takeaway: 'An independent second sample turned an ABO-incompatible transfusion into a phone call. The first barrier is still the label written at the bedside.', src: ['ty-aabb-fund', 'ty-shot-wbit2025', 'ty-kaufman2019'] },
  { id: 'case-sample-id-2', topic: 'sample-id', title: 'The sample that aged in clinic', setting: 'Leo, 7 years, 23 kg, is booked for scoliosis surgery. The clinic drew his type and screen 16 days before the operation under the hospital\'s 30-day policy.', steps: [
    { prompt: 'What had to be true for a 30-day sample to be accepted?', data: [{ label: 'ABO and RhD', value: 'B pos, twice' }, { label: 'Antibody screen', value: 'Negative' }, { label: 'DAT', value: 'Negative' }], choices: [
      { text: 'Group and screen done twice by an automated method in this hospital', feedback: 'The method does not matter here. New antibodies come from exposure.' },
      { text: 'Age over 4 months and a normal hemoglobin', feedback: 'Neither tells you whether a new antibody may appear.' },
      { text: 'No transfusion or pregnancy in 3 months and no antibody', correct: true, feedback: 'Right. Without a recent stimulus, the plasma of day 16 looks like the plasma of day 0.' },
    ] },
    { prompt: 'On the morning of surgery the nurse repeats the questions. His father says: "He had a transfusion last week when his bowel bled." What now?', data: [{ label: 'Transfusion', value: '1 unit, 8 days ago, another hospital', flag: 'high' }], choices: [
      { text: 'Go ahead, since it is still within 30 days', feedback: 'The extension ended with the transfusion. The stored plasma cannot show what he makes now.' },
      { text: 'Send a new type and screen before the incision', correct: true, feedback: 'Yes. He was transfused within 3 months, so only a sample from the last 3 days counts.' },
      { text: 'Order an electronic crossmatch on the old sample', feedback: 'The computer relies on a valid screen. This one has expired.' },
    ] },
    { prompt: 'The new screen is positive with one of three cells. The surgeon asks if group O units would solve it.', data: [{ label: 'New screen', value: 'Cell III 2+ at antiglobulin', flag: 'high' }, { label: 'Autocontrol', value: 'Negative' }], choices: [
      { text: 'No, group O does not avoid it', correct: true, feedback: 'Right. Screening cells are group O already. He needs the antibody named and antigen-negative units.' },
      { text: 'Yes: group O red cells suit everyone', feedback: 'They avoid anti-A and anti-B only. Other antigens such as K or Jkᵃ sit on group O cells as well.' },
      { text: 'Yes, if the units are irradiated', feedback: 'Irradiation stops donor lymphocytes. It does not change red cell antigens.' },
    ] },
    { prompt: 'Elective spine surgery with expected blood loss. What is the safest plan?', choices: [
      { text: 'Start and send for units when needed', feedback: 'Antibody identification can take hours or days. The operating room is a poor place to wait.' },
      { text: 'Postpone until compatible units are on the shelf', correct: true, feedback: 'Yes. For planned surgery the blood comes first.' },
      { text: 'Give a course of steroids first to suppress the antibody', feedback: 'Steroids do not remove an alloantibody in time.' },
    ] },
  ], takeaway: 'An extended sample is a promise about history. Ask the two questions again on the day, and a single transfusion brings back the 3-day rule.', src: ['ty-rch', 'ty-cfr606151', 'ty-cbs2019'] },
];

/* ═══════════════ topic 2: abo-typing ═══════════════ */
const T_ABO: Topic = {
  id: 'abo-typing', name: 'ABO and RhD typing and discrepancies', short: 'ABO typing', pillar: 'testing', hue: 215, icon: 'FlaskConical',
  oneLiner: 'Two halves that must mirror each other: what sits on the cells, and what waits in the plasma.',
  bigIdeas: [
    'Forward typing reads the cells, reverse typing reads the plasma. They must be opposites.',
    'Read the control first. If it is positive, no forward reaction counts, the RhD type included.',
    'Name the half that looks wrong, ask who the patient is, then choose one test that settles it.',
    'While it is open: group O red cells, and plasma that suits every group still possible, usually AB.',
    'Group A forward with an extra reaction against A1 cells is anti-A1 in an A2 person until shown otherwise.',
  ],
  tools: ['type-bench', 'discrepancy-tree', 'rouleaux-lab'],
  facts: [
    { title: 'Words of the bench', src: ['ty-clia1271', 'ty-nscc-grade'], body: '- Forward (cell) type: patient red cells with anti-A, anti-B and anti-D.\n- Reverse (plasma) type: patient plasma with reagent A1 cells and B cells of known type.\n- Agglutination: antibodies tie red cells into clumps; graded 0 to 4+.\n- Control: patient cells with diluent and no antibody. It must be negative.\n- Autocontrol: patient cells with patient plasma.\n- ABO discrepancy: forward and reverse do not match, or either is too weak to trust.' },
    { title: 'The four patterns', src: ['ty-clia1271', 'ty-nscc-anom'], body: 'Order: anti-A, anti-B / A1 cells, B cells.\n- O: 0, 0 / +, +\n- A: +, 0 / 0, +\n- B: 0, + / +, 0\n- AB: +, + / 0, 0\nUS rules require both halves. Forward reactions are usually 3+ to 4+, reverse reactions 2+ to 4+.' },
    { title: 'Grades', src: ['ty-nscc-grade'], body: '- 4+: one solid clump.\n- 3+: a few large clumps, clear fluid.\n- 2+: many medium clumps, clear fluid.\n- 1+: many small clumps, cloudy fluid.\n- w+: barely visible.\n- Mixed field: clumps among free cells.\n- 0: an even suspension.\nHemolysis in the tube is a positive reaction too. It needs complement, so EDTA plasma hides it. In gel, clumps are held high and free cells reach the bottom.' },
    { title: 'How common, and why', src: ['ty-desai2023'], body: 'A cancer center found 117 discrepancies in 211,568 samples (0.055%). In 96 classified patients:\n- weak or missing antibody 26%, most of them infants\n- weak or missing antigen 28%, half with acute leukemia\n- rouleaux 29%\n- other causes, mainly Bombay and cold antibodies, 17%' },
    { title: 'Weak or missing antibody', src: ['ty-statpearls-disc', 'ty-nscc-anom', 'ty-ualberta-ab'], body: 'Newborns, hypogammaglobulinemia, chronic lymphocytic leukemia, immunosuppression, transplant. Old age alone is a weak excuse: median titers were still 128 at 90 to 97 years.\nTest: more plasma, 15 to 30 minutes at room temperature, then up to 30 minutes at 4 °C, always beside group O cells and an autocontrol, because cold antibodies wake up too.' },
    { title: 'Newborns and infants', src: ['ty-cbs2019', 'ty-nscc-anom', 'ty-ualberta-ab'], body: 'Own anti-A and anti-B appear at about 3 to 6 months and reach adult levels at 5 to 10 years. Any found earlier came from the mother. Under 4 months only the forward type is reported. A and B antigens are weaker in the first 2 years, so a 2+ or 3+ can be normal. Wharton jelly in cord blood clumps cells with every reagent: wash them or take a venous sample.' },
    { title: 'Weak or missing antigen', src: ['ty-statpearls-disc', 'ty-nscc-anom', 'ty-desai2023'], body: 'Subgroups of A or B, or leukemia that weakens the antigen. The plasma tells the true group: anti-B without anti-A means group A. Incubate longer and colder; if still unclear, adsorb and elute anti-A from the cells, or genotype. Look for an older type before the disease.' },
    { title: 'Extra reaction on the cells', src: ['ty-acqb', 'ty-ualberta-extra', 'ty-statpearls-disc'], body: '- Acquired B: bacterial enzymes in bowel disease or sepsis turn the A sugar into galactosamine. Typical: anti-A 4+, anti-B 1+, plasma still holding anti-B. The ES-4 anti-B clone reads it; other clones do not. A patient typed AB this way died after four AB units.\n- B(A): a trace of A made by the B enzyme, seen by sensitive anti-A clones.\n- T activation: polyagglutination after bacterial neuraminidase.' },
    { title: 'Mixed field', src: ['ty-nscc-anom', 'ty-shot-indet'], body: 'Two red cell populations. Ask about emergency group O units, stem cell transplant, fetal bleeding into the mother, intrauterine transfusion and twins. After an ABO-mismatched transplant, choose products that suit recipient and donor, from a written plan. Never "solve" a mixed field by reporting the stronger half.' },
    { title: 'Extra reaction in the plasma: anti-A1', src: ['ty-saboor2020', 'ty-nscc-anom', 'ty-statpearls-disc'], body: 'Pattern: anti-A 4+, anti-B 0, A1 cells 1+ to 2+, B cells 4+. Anti-A1 occurs in 1 to 8% of A2 and 22 to 35% of A2B people. Proof: patient cells negative with Dolichos biflorus lectin, and plasma negative with several A2 cells. It is usually a cold IgM of no consequence. If it reacts at 37 °C, give A2 or O red cells.' },
    { title: 'Extra reaction in the plasma: not anti-A1', src: ['ty-nscc-anom', 'ty-bombay'], body: '- Cold alloantibody (anti-M, -P1, -Leᵃ, -Leᵇ): the reagent A1 or B cell carries that antigen. Some group O screening cells react as well. Repeat with antigen-negative cells.\n- Bombay (Oh): types as a clean O, but the plasma destroys every O cell by anti-H, and the patient cells lack H. About 1 in 10,000 in India, 1 in a million in Europe. Only Bombay or autologous red cells are safe.' },
    { title: 'Rouleaux and cold autoagglutinins', src: ['ty-nscc-anom', 'ty-statpearls-disc'], body: 'Both make everything positive, control included.\n- Rouleaux: stacked coins from high protein, 2+ or weaker. Washing clears the forward type, saline replacement the reverse type; true agglutination stays.\n- Cold autoagglutinin: irregular clumps, stronger in the cold. Wash the cells three times at 37 °C and retype; read the plasma tests at 37 °C or after autoadsorption.' },
    { title: 'RhD typing in patients', varies: true, src: ['ty-sandler2015', 'ty-clia1271'], body: 'One direct test with anti-D. If it is negative, call the recipient RhD-negative: a weak D test is not needed. Weak D testing is done on blood donors and on babies of RhD-negative mothers. A weak or discordant result in a girl, a woman who may become pregnant or a transfusion candidate calls for RHD genotyping: weak D types 1, 2 and 3 are managed as RhD-positive. Details are in the Rh topic.' },
    { title: 'What to give while it is open', src: ['ty-aabb-fund', 'ty-shot-indet'], body: '- Red cells: group O only. The exception is suspected Bombay.\n- Plasma and platelets: group AB, or a group that suits every type still possible.\n- State the red cell and plasma rules separately in the record. A blanket "safe group O" note has caused the wrong plasma decision in a transplant patient.\n- No electronic crossmatch until the type is settled.\n- Report "indeterminate", not a guess.' },
  ],
  traps: [
    'Reporting AB when all forward tubes are positive without a control.',
    'Calling an extra reaction with A1 cells "an unexpected antibody" and forgetting anti-A1, the commonest one.',
    'Cooling a weak reverse type without group O cells beside it.',
    'Doing a weak D test on every RhD-negative patient.',
    'Giving group O red cells to a patient whose plasma reacts 4+ with all O cells.',
    'Typing after six emergency units and trusting the result.',
  ],
};

const Q_ABO: Question[] = [
  { id: 'abo-typing-1', topic: 'abo-typing', stem: 'A healthy 58-year-old woman has this ABO result: anti-A 4+, anti-B 0, control 0, A1 cells 2+, B cells 4+. The antibody screen with group O cells is negative at all phases. What is the most likely explanation?', choices: ['Acquired B antigen', 'Group A2 with anti-A1', 'Cold alloantibody such as anti-M', 'Group AB with weak B'], answer: 1, why: 'Cells type as A, and the plasma holds the expected anti-B plus something against A1 cells: anti-A1 in an A2 person, proved by a negative Dolichos lectin test and negative A2 cells. Anti-M would also react with M-positive group O screening cells. Acquired B shows an extra reaction in the forward type, not in the reverse type.', src: ['ty-saboor2020', 'ty-nscc-anom'] },
  { id: 'abo-typing-2', topic: 'abo-typing', stem: 'A man with obstructing colon cancer and sepsis was group A six years ago. Today: anti-A 4+, anti-B 1+, A1 cells 0, B cells 4+. Which red cells are safe, and why?', choices: ['AB, because both antigens are present', 'B, to match the new antigen', 'A or O, because his anti-B is intact', 'Only O washed cells, because the A antigen is altered'], answer: 2, why: 'This is acquired B: a bacterial enzyme changes A sugars so that some anti-B clones react. His plasma still holds strong anti-B and would destroy AB or B cells, and such a patient has died after AB units. His real group is A, so group A or O red cells are right and washing adds nothing.', src: ['ty-acqb', 'ty-ualberta-extra'] },
  { id: 'abo-typing-3', topic: 'abo-typing', stem: 'A patient with IgG myeloma has: anti-A 4+, anti-B 1+, anti-D 4+, control 1+, A1 cells 1+, B cells 4+. Which step most directly allows the type to be read?', choices: ['Washing and saline replacement', 'Incubate at 4 °C for 30 minutes', 'Test with Dolichos biflorus lectin', 'Repeat with a second lot of anti-B'], answer: 0, why: 'Weak reactions in every tube that contains his plasma, the control included, point to rouleaux from the paraprotein. Washing clears the forward type and saline replacement the reverse type, while true reactions stay. Cooling favors cold antibodies, and a new anti-B lot would be mixed with the same unwashed cells.', src: ['ty-nscc-anom', 'ty-statpearls-disc'] },
  { id: 'abo-typing-4', topic: 'abo-typing', stem: 'A 2-day-old boy types: anti-A 3+, anti-B 0, A1 cells 0, B cells 0. What does the laboratory report?', choices: ['Group AB with weak B antigen', 'Indeterminate group; send for genotyping', 'Group A from the forward type alone', 'Hypogammaglobulinemia; measure IgG'], answer: 2, why: 'Newborns have not made their own anti-A or anti-B, which appear at about 3 to 6 months, so the reverse type is not used before 4 months. Group A on the forward test is the report. Missing antibodies are normal at this age and need neither immunoglobulins nor genotyping.', src: ['ty-cbs2019', 'ty-nscc-anom'] },
  { id: 'abo-typing-5', topic: 'abo-typing', stem: 'A 23-year-old with Mycoplasma pneumonia types as anti-A 2+, anti-B 2+, anti-D 4+, control 2+, A1 cells 4+, B cells 4+. A colleague wants to report AB, RhD-positive. What is the best response?', choices: ['Agree, and select AB plasma', 'Agree on RhD only, since it is stronger than the control', 'Report O at once from the reverse type', 'Report nothing until warm-washed cells are typed'], answer: 3, why: 'A positive control makes every forward result invalid, anti-D included, because the cells are clumping on their own. A cold autoagglutinin is likely; cells washed at 37 °C will show the real type. The reverse type suggests O, but her cold antibody may cause those reactions as well, so it cannot stand alone.', src: ['ty-nscc-anom', 'ty-statpearls-disc'] },
  { id: 'abo-typing-6', topic: 'abo-typing', stem: 'A man types as a clean group O. His plasma reacts 4+ with all three group O screening cells and with six group O donor units. Autocontrol and DAT are negative. Which test comes first?', choices: ['Patient cells with anti-H lectin (Ulex europaeus)', 'Elution from his red cells', 'Saline replacement of his plasma, read again', 'Adsorption with his own cells'], answer: 0, why: 'A clean O type with plasma that destroys all O cells suggests the Bombay phenotype: no H on the cells and a strong anti-H. Lack of reaction with Ulex europaeus supports it. The DAT is negative, so there is nothing to elute, and adsorption with his own cells removes autoantibody, which a negative autocontrol argues against.', src: ['ty-bombay', 'ty-nscc-anom'] },
  { id: 'abo-typing-7', topic: 'abo-typing', stem: 'A 41-year-old man tests negative with anti-D at immediate spin before surgery. What further RhD testing does he need?', choices: ['A weak D test by antiglobulin', 'RHD genotyping', 'None; he is managed as RhD-negative', 'A repeat with polyclonal anti-D'], answer: 2, why: 'For recipients a negative direct test is enough, and calling a rare weak D person RhD-negative does no harm. Weak D testing is meant for donors, whose cells could immunize someone, and for babies of RhD-negative mothers. Genotyping answers a weak or discordant reaction, not a clean negative one.', src: ['ty-sandler2015'] },
  { id: 'abo-typing-8', topic: 'abo-typing', stem: 'A trauma patient got six uncrossmatched group O units before any sample was drawn. His type now shows anti-A 0, anti-B mixed field, A1 cells 4+, B cells 0. What should be issued next?', choices: ['Group B red cells, since the plasma reads B', 'Group O red cells until a clean type is confirmed', 'Group AB red cells', 'No red cells until genotyping is back'], answer: 1, why: 'The mixed field is donor O cells among his own B cells, and the plasma supports group B. Because the forward type is not clean and no independent sample exists, group O red cells remain the safe choice for now. AB cells would carry A against his anti-A, and waiting for a genotype would delay needed blood.', src: ['ty-nscc-anom', 'ty-aabb-fund', 'ty-shot-indet'] },
];

const F_ABO: Flashcard[] = [
  { id: 'fc-abo-typing-1', topic: 'abo-typing', front: 'Forward and reverse type', back: 'Forward: patient cells with anti-A, anti-B, anti-D. Reverse: patient plasma with A1 cells and B cells.' },
  { id: 'fc-abo-typing-2', topic: 'abo-typing', front: 'ABO discrepancy', back: 'Forward and reverse do not mirror each other, a reaction is too weak or mixed field, or the control is positive.' },
  { id: 'fc-abo-typing-3', topic: 'abo-typing', front: 'Dolichos biflorus lectin', back: 'Agglutinates A1 cells, not A2 cells. Negative with the cells of an A2 person who has anti-A1.' },
  { id: 'fc-abo-typing-4', topic: 'abo-typing', front: 'How often do A2 and A2B people make anti-A1?', back: '1 to 8% of A2 and 22 to 35% of A2B. It matters only if it reacts at 37 °C.' },
  { id: 'fc-abo-typing-5', topic: 'abo-typing', front: 'Acquired B', back: 'Group A cells altered by bacterial deacetylase (bowel cancer, sepsis). Weak anti-B reaction with clone ES-4; the patient still has anti-B. Give A or O red cells.' },
  { id: 'fc-abo-typing-6', topic: 'abo-typing', front: 'Rouleaux against true agglutination', back: 'Saline replacement: coin stacks fall apart, true agglutinates stay.' },
  { id: 'fc-abo-typing-7', topic: 'abo-typing', front: 'Cold autoagglutinin in the forward type', back: 'Control positive. Wash the cells three times with saline at 37 °C and repeat.' },
  { id: 'fc-abo-typing-8', topic: 'abo-typing', front: 'When do babies make their own anti-A and anti-B?', back: 'At about 3 to 6 months. No reverse type before 4 months.' },
  { id: 'fc-abo-typing-9', topic: 'abo-typing', front: 'Mixed field: four questions', back: 'Out-of-group red cells? Stem cell transplant? Fetal or intrauterine blood? Twin (chimera)?' },
  { id: 'fc-abo-typing-10', topic: 'abo-typing', front: 'Bombay phenotype on the bench', back: 'Types as O; plasma reacts 4+ with all O cells; cells negative with anti-H. Only Bombay or autologous red cells.' },
  { id: 'fc-abo-typing-11', topic: 'abo-typing', front: 'Products during an open ABO discrepancy', back: 'Group O red cells, group AB plasma (or one that suits every group still possible), no electronic crossmatch.' },
];

const C_ABO: CaseFile[] = [
  { id: 'case-abo-typing-1', topic: 'abo-typing', title: 'Day 40 after a transplant', setting: 'Mrs. Ito, 50, group A, received stem cells from a group O brother 40 days ago. Hemoglobin 6.6 g/dL, platelets 9 x10^9/L (9,000 per µL).', steps: [
    { prompt: 'Her type today is below. What does it show?', data: [{ label: 'Anti-A / anti-B', value: 'mixed field / 0', flag: 'high' }, { label: 'Control', value: '0' }, { label: 'A1 cells / B cells', value: '0 / 3+' }], choices: [
      { text: 'A subgroup of A', feedback: 'Subgroups are lifelong. She typed 4+ with anti-A before the transplant.' },
      { text: 'Two populations: her A cells and new O cells', correct: true, feedback: 'Yes. Her old cells are fading while the graft begins to deliver.' },
      { text: 'Contamination of the anti-A reagent on the bench', feedback: 'Contamination would affect other patients in the run. The history explains this one.' },
    ] },
    { prompt: 'Which red cells suit both her and the graft?', choices: [
      { text: 'Group A', feedback: 'The graft will make anti-A in the coming weeks and could destroy them.' },
      { text: 'Group AB', feedback: 'Her plasma holds anti-B.' },
      { text: 'Group O', correct: true, feedback: 'Yes. No A or B on the cells, so neither recipient nor donor antibodies matter.' },
    ] },
    { prompt: 'And which platelets, seen from their plasma?', choices: [
      { text: 'Group A or AB', correct: true, feedback: 'Right. Their plasma carries no anti-A against her remaining A cells and tissues.' },
      { text: 'Group O, to match the donor', feedback: 'Group O plasma is rich in anti-A. She still has A cells and A tissue.' },
      { text: 'Any group, plasma volume is small', feedback: 'A dose of apheresis platelets carries enough plasma to matter when a matching one is at hand.' },
    ] },
    { prompt: 'The resident asks for an electronic crossmatch to save time. What is the answer?', choices: [
      { text: 'Yes, once the type is entered as O', feedback: 'Entering a guess is how transplant patients get wrong plasma.' },
      { text: 'Yes, because the screen is negative', feedback: 'A clean ABO type is needed as well, and hers is changing.' },
      { text: 'No, use a serologic crossmatch', correct: true, feedback: 'Yes. With mixed field or a changing group the computer cannot vouch for ABO.' },
      { text: 'No: blood must wait until she types cleanly as O', feedback: 'That may take months. Group O red cells are safe today.' },
    ] },
  ], takeaway: 'Mixed field after a transplant is expected. Choose each product so that it fits both the patient and the donor, red cells and plasma separately.', src: ['ty-shot-indet', 'ty-bcsh2012', 'ty-nscc-anom'] },
  { id: 'case-abo-typing-2', topic: 'abo-typing', title: 'A pale newborn with a sticky sample', setting: 'Baby girl Osei, born at 36 weeks after placental abruption, 2.5 kg, pale, heart rate 190/min. Mother: group O, RhD-positive, screen negative.', steps: [
    { prompt: 'She needs red cells now. No type is known. What do you ask for?', data: [{ label: 'Hemoglobin', value: '7.0 g/dL', flag: 'low' }, { label: 'Lactate', value: '9 mmol/L', flag: 'high' }], choices: [
      { text: 'Wait for the cord type, about 10 minutes', feedback: 'She is in shock. Group O is ready at once and is what she would get anyway.' },
      { text: 'Group O, RhD-negative, at once', correct: true, feedback: 'Yes. Group O suits both baby and mother, and RhD-negative protects a girl of unknown type.' },
      { text: 'Her mother\'s blood, drawn at the bedside', feedback: 'It carries maternal antibodies and lymphocytes, and collecting and testing takes longer.' },
    ] },
    { prompt: 'The cord sample reads positive in every tube, the control included. What is the likely reason?', data: [{ label: 'Anti-A / anti-B / anti-D', value: '2+ / 2+ / 3+', flag: 'high' }, { label: 'Control', value: '2+', flag: 'high' }], choices: [
      { text: 'She is AB, RhD-positive', feedback: 'With a positive control nothing in the forward type can be believed. A group O mother does not have an AB child either, barring rare genotypes.' },
      { text: 'A cold autoantibody made by the baby', feedback: 'Newborns do not make them.' },
      { text: 'Wharton jelly in the cord blood', correct: true, feedback: 'Right. The jelly glues cells together whatever the reagent.' },
    ] },
    { prompt: 'How do you get a type you can trust?', choices: [
      { text: 'Wash the cells, or use venous blood', correct: true, feedback: 'Yes. A sample drawn before the first unit runs is best of all.' },
      { text: 'Add the reverse type to settle it', feedback: 'At this age plasma holds the mother\'s antibodies. It says nothing about the baby\'s group.' },
      { text: 'Report the mother\'s group until discharge', feedback: 'A baby inherits from two parents.' },
    ] },
    { prompt: 'The venous sample: anti-A 3+, anti-B 0, anti-D 4+, control 0. Which red cells fit her for the rest of this week?', data: [{ label: 'Baby', value: 'A, RhD-positive' }, { label: 'Mother', value: 'O, anti-A and anti-B present' }], choices: [
      { text: 'Group A, matching the baby', feedback: 'The mother\'s IgG anti-A has crossed the placenta and could coat them.' },
      { text: 'Group O', correct: true, feedback: 'Yes. Red cells must suit mother and baby. RhD-positive is fine now that her type is known.' },
      { text: 'Group AB', feedback: 'It carries A and B, both targets of the maternal antibodies.' },
    ] },
  ], takeaway: 'In newborns type the washed or venous cells forward, skip the reverse type, and choose red cells that suit the mother\'s plasma as well.', src: ['ty-bcsh2012', 'ty-statpearls-disc', 'ty-cbs2019'] },
];

/* ═══════════════ topic 3: screen-xm ═══════════════ */
const T_XM: Topic = {
  id: 'screen-xm', name: 'Screen, crossmatch and emergency issue', short: 'Crossmatch', pillar: 'testing', hue: 190, icon: 'GitBranch',
  oneLiner: 'The screen finds the antibody, the crossmatch checks the unit, and the clock decides how much of both you can wait for.',
  bigIdeas: [
    'The antibody screen does most of the safety work. After a clean screen and a clean history, the crossmatch only has to exclude an ABO error.',
    'A computer can do that check if the patient has two ABO results that agree, no antibody now or before, and the system is validated.',
    'An antibody on record counts forever, even when today\'s screen is negative.',
    'In exsanguination blood goes first: group O red cells, sample before the first unit, testing afterwards.',
    'Group O RhD-negative is for girls and women who may become pregnant. Men and older women start with RhD-positive.',
    'A run of incompatible units is evidence. Do the multiplication before you blame luck.',
  ],
  tools: ['screen-reader', 'xm-picker', 'emergency-issue', 'xm-odds'],
  facts: [
    { title: 'Words for the screen', src: ['ty-cfr660', 'ty-bcsh2012', 'ty-aabb-fund'], body: '- Antibody screen: patient plasma against two or three group O reagent cells of known antigens, to find antibodies other than anti-A and anti-B.\n- Antigram: the table that lists the antigens of each cell in that lot.\n- Phases: immediate spin (IgM), 37 °C incubation, antiglobulin (IgG).\n- Autocontrol: patient plasma with patient cells.\n- Clinically significant antibody: one that shortens red cell survival or harms a fetus, usually IgG reacting at 37 °C.' },
    { title: 'Words for the crossmatch and issue', src: ['ty-fda-cxm2011', 'ty-aabb-fund', 'ty-frank2014'], body: '- Immediate-spin (abbreviated) crossmatch: plasma plus donor cells, spun and read.\n- Antiglobulin (full) crossmatch: adds 37 °C and anti-IgG.\n- Electronic crossmatch or electronic issue: the computer compares ABO records, no tube.\n- Uncrossmatched, emergency release: issued before testing is complete.\n- MSBOS: a list of what to order for each operation.\n- C/T ratio: units crossmatched per unit transfused.' },
    { title: 'What must be on the screening cells', varies: true, src: ['ty-cfr660', 'ty-bcsh2012'], body: 'US reagent cells must show D, C, E, c, e, K, k, Fyᵃ, Fyᵇ, Jkᵃ, Jkᵇ, Leᵃ, Leᵇ, P1, M, N, S and s across the lot, and pooled cells are not for patient screens.\nUK guidance adds one R1R1 and one R2R2 cell, and at least one cell with a double dose of Fyᵃ, Fyᵇ, Jkᵃ, Jkᵇ, S and s, because weak antibodies may spare single-dose cells.' },
    { title: 'Read the pattern', src: ['ty-aabb-fund', 'ty-nscc-anom', 'ty-cbs2019'], body: '- Some cells, autocontrol negative: alloantibody.\n- All cells and autocontrol at the antiglobulin phase: warm autoantibody.\n- All cells and autocontrol at immediate spin: cold autoantibody.\n- All cells, autocontrol negative: antibody to a high-prevalence antigen, several antibodies, or anti-CD38.\n- Weak stacks everywhere before washing: rouleaux.\nA positive screen is not a specificity. That needs a panel.' },
    { title: 'What a negative screen can miss', src: ['ty-hkmj1999', 'ty-cbs-bp', 'ty-shulman1984'], body: '- Antibodies to low-prevalence antigens that no screening cell carries, such as Jsᵃ or Wrᵃ.\n- Antibodies that have faded below detection, Kidd above all.\n- Dose-dependent weak antibodies.\nThe quoted chance of missing a significant antibody is about 1 in 17,000 (1981 data). After immediate-spin crossmatch alone, 19,818 patients had no acute hemolytic reaction from the method.' },
    { title: 'Which crossmatch when', varies: true, src: ['ty-aabb-fund', 'ty-cfr606151', 'ty-bcsh2012'], body: '- Screen negative and no antibody on record: a test that detects ABO incompatibility is enough, immediate-spin or electronic.\n- Antibody now or on record, or screen positive: antigen-negative units and an antiglobulin crossmatch.\n- Also antiglobulin by UK guidance: maternal IgG antibody in a baby, ABO-incompatible stem cell transplant, incompatible organ transplant within 3 months.\n- Massive bleeding: shorten the crossmatch, do not extend it.' },
    { title: 'Requirements for the electronic crossmatch', src: ['ty-fda-cxm2011', 'ty-bcsh2012'], body: '- Two ABO and RhD determinations on the patient, best from separately drawn samples.\n- No significant antibody now or in the record.\n- No open ABO discrepancy or mixed field.\n- Unit number, component and confirmed group in the system.\n- Software validated on site that warns and can block a mismatch.\n- A written plan for when the system is down.' },
    { title: 'How long things take', varies: true, src: ['ty-childrens-mn', 'ty-downstate', 'ty-cbs2019', 'ty-aagbi2010', 'ty-frank2014'], body: 'From arrival of the sample, transport not counted:\n- Group O uncrossmatched: under 5 min.\n- Own ABO and RhD, uncrossmatched: 5 to 15 min.\n- Immediate-spin crossmatched: about 15 min.\n- Fully tested: 45 to 60 min.\n- Valid screen on file: about 5 min, electronic issue under 1 min.\n- Antibody to identify: hours to days.' },
    { title: 'Emergency release step by step', src: ['ty-aabb-fund', 'ty-cfr606160', 'ty-cfr606151', 'ty-childrens-mn'], body: '- Draw a sample before the first unit runs.\n- Red cells: group O until the laboratory itself has typed a current sample. Old cards and records do not count.\n- Tag the unit: testing not completed.\n- The requesting physician signs, before or after release (21 CFR 606.160).\n- Finish screen and crossmatch from the segments at once and phone any incompatible result.' },
    { title: 'Risk of uncrossmatched red cells', src: ['ty-fiorellino2018', 'ty-mulay2013', 'ty-radkay2012'], body: '- Review of 14 studies: acute hemolysis in 2 of 3,998 patients, 0.06% (95% CI 0.01 to 0.21%).\n- One center: 1,407 patients, 4,144 units, no acute hemolysis, fewer than 0.3% of units incompatible.\n- Another: 7 of 218 recipients (3.2%) had an active significant antibody, 1 hemolyzed.\nRisk rises with earlier transfusion or pregnancy. Refusing blood to an exsanguinating patient is far more dangerous.' },
    { title: 'Who gets RhD-negative', varies: true, updated: 'Updated 2026', src: ['ty-aabb1902', 'ty-redcross', 'ty-garratty2004'], body: 'Group O RhD-negative is 7% of the US population. Keep it for girls and women who may become pregnant, of RhD-negative or unknown type, and for patients with anti-D. Men and postmenopausal women get group O RhD-positive in emergencies, then their own type. RhD-negative people are 17.3% of white, 7.3% of Hispanic and 7.1% of Black US donors.' },
    { title: 'RhD-positive units for a woman who may become pregnant', varies: true, updated: 'Updated 2026', src: ['ty-acs2026', 'ty-yazer2024', 'ty-jacobs2026', 'ty-brito2024', 'ty-aabb2402', 'ty-rosen2025'], body: '- Anti-D after RhD-positive red cells: 7.8 to 42.7% of RhD-negative trauma patients. The old teaching figure of 80% is outdated.\n- Modelled over all women: later perinatal death 0.04%, death or serious illness 0.24%. For an RhD-negative woman the chance of an affected pregnancy is about 6.5% at 18 and near 0 at 43.\n- Trauma groups (July 2026): never withhold RhD-positive when nothing else is there. In US prehospital care 60% of females aged 12 to 50 already received it (2020 to 2024).\n- Obstetric and transfusion authors (September 2026): use RhD-negative first when it is at hand; antibody screen at about 14 weeks and by 6 months.' },
    { title: 'Plasma when the type is unknown', src: ['ty-stat2017', 'ty-aabb-fund'], body: 'Group AB plasma has neither antibody, but only about 4% of donors are AB. Group A plasma is widely used instead: in the STAT study, 354 group B or AB trauma patients who received it had no higher hospital mortality than 809 group A patients. Many hospitals check for a low anti-B titer. Switch to the patient\'s own group as soon as it is known.' },
    { title: 'Incompatible crossmatch, negative screen', src: ['ty-fazal2025', 'ty-cbs-bp', 'ty-oberman1978'], body: 'Work from the dangerous to the harmless:\n- ABO error, in the unit or in the patient tube.\n- Antibody to a low-prevalence antigen on this donor\'s cells; other units will fit.\n- Donor cells with a positive DAT: they react with any plasma in the antiglobulin phase. Return the unit.\n- Rouleaux, a cold antibody, a technical fault.\nIn 82,647 crossmatches 148 patients had this finding after a negative screen; 9 involved a significant antibody.' },
  ],
  traps: [
    'Asking for a full antiglobulin crossmatch in a massive bleed. It costs the minutes that matter.',
    'Calling the immediate-spin crossmatch historical. With a clean screen and history it is a standard final check.',
    'Trusting a negative screen in a patient with anti-Jkᵃ on record.',
    'Giving group O RhD-negative to every man in the resuscitation room.',
    'Blaming chance for five incompatible units with anti-K: 0.09^5 is 1 in 169,000.',
    'Holding back blood until the emergency form is signed.',
  ],
};

const Q_XM: Question[] = [
  { id: 'screen-xm-1', topic: 'screen-xm', stem: 'A 68-year-old man before prostatectomy is group O, RhD-positive on two separately drawn samples. His screen is negative, and no antibody is on record. The laboratory has a validated information system. What is the least testing that allows release of a red cell unit?', choices: ['Antiglobulin crossmatch', 'Immediate-spin plus antiglobulin crossmatch', 'Electronic crossmatch', 'DAT plus immediate-spin crossmatch'], answer: 2, why: 'With a clean screen and history, the final check only has to exclude an ABO error, and the computer may do that when two ABO results agree and the system is validated. The antiglobulin crossmatch looks for IgG antibodies that the screen has already excluded. A DAT examines his own cells and is no release test.', src: ['ty-fda-cxm2011', 'ty-aabb-fund'] },
  { id: 'screen-xm-2', topic: 'screen-xm', stem: 'A woman with anti-Jkᵃ identified 6 years ago needs red cells. Today her antibody screen is negative. How should units be selected?', choices: ['Jk(a-negative) units with an antiglobulin crossmatch', 'Any ABO-compatible units, electronic crossmatch', 'Any units compatible by antiglobulin crossmatch', 'Jk(a-negative) units without a crossmatch'], answer: 0, why: 'Kidd antibodies fade below detection and return within days of a new exposure, causing delayed hemolysis. The record therefore demands antigen-negative units and an antiglobulin crossmatch for life. A compatible crossmatch alone proves only that the antibody is weak today, and the electronic crossmatch is barred by the history.', src: ['ty-bcsh2012', 'ty-aabb-fund', 'ty-fda-cxm2011'] },
  { id: 'screen-xm-3', topic: 'screen-xm', stem: 'A 30-year-old man arrives in hemorrhagic shock without identification. Which first products fit current US recommendations?', choices: ['Group O RhD-negative red cells, group O plasma', 'Group O RhD-negative red cells, no plasma until typed', 'Wait 10 minutes for his own type', 'Group O RhD-positive red cells, group A or AB plasma'], answer: 3, why: 'Men receive group O RhD-positive red cells in emergencies, which spares the scarce RhD-negative units for girls and women who may become pregnant. Group A plasma performed as well as matched plasma in the STAT study, and AB is the classic alternative. Group O plasma carries anti-A and anti-B and is wrong for an unknown type; waiting costs lives.', src: ['ty-aabb1902', 'ty-stat2017'] },
  { id: 'screen-xm-4', topic: 'screen-xm', stem: 'A patient has anti-K. Five random ABO-compatible units from white donors are all incompatible by antiglobulin crossmatch. K is present in 9% of these donors. What is the best interpretation?', choices: ['Expected, since K is common', 'Bad luck of about 1 in 200; crossmatch five more units', 'Chance is about 1 in 169,000; look for another cause', 'Proof that the anti-K was misidentified'], answer: 2, why: 'If anti-K were the only problem, all five units would have to be K-positive: 0.09 to the fifth power, 0.0000059. A second antibody, one to a high-prevalence antigen, an autoantibody, a drug such as anti-CD38 or an ABO error is far more likely. Anti-K may still be right and simply not alone.', src: ['ty-learnserology-k', 'ty-arup-freq'] },
  { id: 'screen-xm-5', topic: 'screen-xm', stem: 'The antibody screen is negative and the autocontrol is negative. One of four units is incompatible at the antiglobulin phase; the other three are compatible. ABO groups are confirmed. Which finding would explain it?', choices: ['A warm autoantibody in the patient', 'A positive DAT on the donor cells', 'Rouleaux in the patient plasma', 'Anti-CD38 treatment of the patient'], answer: 1, why: 'Only one unit reacts, so the problem lies in that unit: its cells are already coated with IgG, or they carry a low-prevalence antigen the patient has an antibody to. Autoantibody and anti-CD38 would react with all cells, the screen included. Rouleaux would affect every test with his plasma and disappears after washing.', src: ['ty-fazal2025', 'ty-cbs-bp'] },
  { id: 'screen-xm-6', topic: 'screen-xm', stem: 'A 22-year-old woman of unknown type is bleeding to death in a rural hospital that has only group O RhD-positive red cells. What should be done?', choices: ['Transfuse them now, then test, counsel and follow up', 'Give plasma and crystalloid until RhD-negative units arrive', 'Transfuse only after RhIG has been given', 'Ask for a written waiver before the first unit'], answer: 0, why: 'About 83% of white and 93% of Black and Hispanic women in the US are RhD-positive anyway, and over all women the modelled chance of a later perinatal death from hemolytic disease is about 0.04%. Hemorrhagic shock kills within the hour. Record the exposure, discuss RhIG if the volume was small, and screen for anti-D at about 14 weeks and by 6 months.', src: ['ty-acs2026', 'ty-yazer2024', 'ty-jacobs2026', 'ty-garratty2004'] },
  { id: 'screen-xm-7', topic: 'screen-xm', stem: 'All three screening cells and the autocontrol are 1+ at immediate spin and at 37 °C, and negative at the antiglobulin phase after washing. The patient has IgM macroglobulinemia. What is this?', choices: ['Cold autoantibody', 'Alloantibody to a high-prevalence antigen', 'Warm autoantibody', 'Rouleaux'], answer: 3, why: 'Weak reactions in every tube that contains his plasma, gone once the plasma is washed away, are the signature of rouleaux. A cold autoantibody is strongest at immediate spin and fades at 37 °C. Warm autoantibody and high-prevalence alloantibody appear at the antiglobulin phase, where this patient is negative.', src: ['ty-nscc-anom', 'ty-statpearls-disc'] },
  { id: 'screen-xm-8', topic: 'screen-xm', stem: 'A surgical service orders crossmatched units for 240 operations and transfuses 100 of the 260 units reserved. What does the ratio say, and what is the usual answer?', choices: ['0.4; the service orders too few units', '2.6; use a surgical blood order schedule', '2.6; add an antiglobulin crossmatch to every order', '1.1; the service orders sensibly'], answer: 1, why: '260 crossmatched divided by 100 transfused is a C/T ratio of 2.6; 2.0 or lower is considered ideal. A maximum surgical blood order schedule lists which operations need nothing, a type and screen, or units. At one hospital it brought the ratio from 2.11 to 1.54. A slower crossmatch would tie up more blood, not less.', src: ['ty-frank2014'] },
];

const F_XM: Flashcard[] = [
  { id: 'fc-screen-xm-1', topic: 'screen-xm', front: 'Antibody screen', back: 'Patient plasma against 2 or 3 group O cells of known antigens, read at the antiglobulin phase after 37 °C, to find antibodies other than anti-A and anti-B.' },
  { id: 'fc-screen-xm-2', topic: 'screen-xm', front: 'Antigram', back: 'The table of antigens on each reagent cell of one lot. Every lot is different.' },
  { id: 'fc-screen-xm-3', topic: 'screen-xm', front: 'Three crossmatches and what they detect', back: 'Immediate-spin: ABO. Antiglobulin: ABO and IgG antibodies. Electronic: ABO, by comparing records.' },
  { id: 'fc-screen-xm-4', topic: 'screen-xm', front: 'Conditions for an electronic crossmatch', back: 'Two agreeing ABO results, no antibody now or before, no discrepancy, validated system that blocks a mismatch.' },
  { id: 'fc-screen-xm-5', topic: 'screen-xm', front: 'All cells and the autocontrol positive at the antiglobulin phase', back: 'Warm autoantibody. Next: DAT and adsorption to find an alloantibody underneath.' },
  { id: 'fc-screen-xm-6', topic: 'screen-xm', front: 'All cells positive, autocontrol negative', back: 'Antibody to a high-prevalence antigen, several alloantibodies, or anti-CD38.' },
  { id: 'fc-screen-xm-7', topic: 'screen-xm', front: 'Acute hemolysis after uncrossmatched red cells', back: '2 of 3,998 patients: 0.06% (95% CI 0.01 to 0.21%).' },
  { id: 'fc-screen-xm-8', topic: 'screen-xm', front: 'Emergency release: the signature', back: 'The requesting physician signs, before or after release (21 CFR 606.160). Blood does not wait for it.' },
  { id: 'fc-screen-xm-9', topic: 'screen-xm', front: 'Minutes: O uncrossmatched, own type, fully tested', back: 'Under 5; 5 to 15; 45 to 60, counted from arrival of the sample.' },
  { id: 'fc-screen-xm-10', topic: 'screen-xm', front: 'Modelled risk to later pregnancies after RhD-positive red cells, all women', back: 'Perinatal death 0.04%; death or serious illness 0.24%.' },
  { id: 'fc-screen-xm-11', topic: 'screen-xm', front: 'C/T ratio', back: 'Units crossmatched divided by units transfused. 2.0 or lower is considered ideal.' },
];

const C_XM: CaseFile[] = [
  { id: 'case-screen-xm-1', topic: 'screen-xm', title: 'Five in a row', setting: 'Mrs. Keller, 55, group O, RhD-positive, hemoglobin 6.9 g/dL from uterine bleeding. The panel shows anti-K. The first five units, taken from the shelf without K typing, are all incompatible.', steps: [
    { prompt: 'The donors are mostly white, 9% K-positive. How likely is it that anti-K alone explains five misses?', data: [{ label: 'Crossmatches', value: '5 of 5 incompatible, 2+', flag: 'high' }], choices: [
      { text: 'About 1 in 2, no surprise at all', feedback: 'That would need a K frequency near 87%.' },
      { text: 'About 1 in 55', feedback: 'That is 1 in 11, five times over, added instead of multiplied. Chances of independent events multiply.' },
      { text: 'About 1 in 169,000', correct: true, feedback: 'Yes: 0.09 x 0.09 x 0.09 x 0.09 x 0.09 = 0.0000059.' },
    ] },
    { prompt: 'You type the five units: all are K-negative. Now what do you check first?', data: [{ label: 'K typing', value: '0 of 5 positive' }, { label: 'Autocontrol', value: 'Negative' }], choices: [
      { text: 'ABO of patient and units', correct: true, feedback: 'Right. An ABO error is the lethal cause, takes a minute to exclude, and comes first.' },
      { text: 'Whether the ward can wait until tomorrow', feedback: 'It can at the moment, but the question of ABO cannot wait.' },
      { text: 'Another five units from the shelf', feedback: 'More of the same test gives more of the same riddle.' },
    ] },
    { prompt: 'ABO is right. On the panel all cells react 2+, K-positive cells 3+. The autocontrol is negative. What fits best?', data: [{ label: 'Panel', value: '11 of 11 cells positive', flag: 'high' }], choices: [
      { text: 'Anti-K alone, with a dose effect on the K-positive cells', feedback: 'K-negative cells carry no K at all, so anti-K cannot touch them.' },
      { text: 'Anti-K plus an antibody to a high-prevalence antigen', correct: true, feedback: 'Yes. Two strengths, no negative cell and a clean autocontrol: one antibody sees nearly everyone, the other adds to it.' },
      { text: 'Warm autoantibody', feedback: 'Then the autocontrol would react as well.' },
      { text: 'Rouleaux', feedback: 'It would not survive washing, and the autocontrol would show it too.' },
    ] },
    { prompt: 'The reference laboratory reports anti-K plus an antibody to a high-prevalence antigen that rarely shortens red cell survival. She is stable but still bleeding. What do you give?', choices: [
      { text: 'K-negative units, least reactive', correct: true, feedback: 'Right. The significant antibody is avoided, and the other one seldom does harm. Tell the clinician that the crossmatch will not be clean.' },
      { text: 'Group O RhD-negative emergency units', feedback: 'They avoid neither antibody.' },
      { text: 'Nothing, since no unit is compatible', feedback: 'Compatible in the tube and safe in the patient are different questions.' },
    ] },
  ], takeaway: 'Multiply before you believe. Five misses with anti-K means that something else is in the plasma, or that an ABO error is waiting.', src: ['ty-arup-freq', 'ty-fazal2025', 'ty-cbs-bp'] },
  { id: 'case-screen-xm-2', topic: 'screen-xm', title: 'Girl, 11, hit by a car', setting: 'Amira, 11 years, 38 kg, arrives with a ruptured spleen, blood pressure 64/30 mmHg. No records.', steps: [
    { prompt: 'Which red cells leave the refrigerator now?', data: [{ label: 'Blood pressure', value: '64/30 mmHg', flag: 'low' }, { label: 'Heart rate', value: '158/min', flag: 'high' }], choices: [
      { text: 'Group O, RhD-positive', feedback: 'Right for a man. She has decades of possible pregnancies ahead, and RhD-negative units are in stock.' },
      { text: 'Group O, RhD-negative', correct: true, feedback: 'Yes. She is a girl of unknown RhD type.' },
      { text: 'Her own type, in 10 minutes', feedback: 'With this pressure she does not have 10 minutes.' },
    ] },
    { prompt: 'What must happen before the first unit is running?', choices: [
      { text: 'The emergency form must be signed', feedback: 'The signature may follow. No one should wait for it.' },
      { text: 'The parents must give written consent', feedback: 'In an emergency treatment goes ahead; they are told as soon as possible.' },
      { text: 'A blood sample must be drawn', correct: true, feedback: 'Yes. Afterwards her blood is mixed with donor cells, and the type becomes hard to read.' },
    ] },
    { prompt: 'Twelve minutes later the laboratory calls: group B, RhD-positive. The screen is still incubating. What next?', data: [{ label: 'Type', value: 'B, RhD-positive' }, { label: 'Screen', value: 'Pending' }], choices: [
      { text: 'Stay on group O RhD-negative for the whole operation', feedback: 'It is safe but drains the scarcest units, and she is RhD-positive.' },
      { text: 'Change to B, RhD-positive, after a quick spin', correct: true, feedback: 'Yes, once the local rule for a confirmed type is met. The immediate spin guards against an ABO error.' },
      { text: 'Stop red cells until the screen is ready', feedback: 'She is still bleeding. The chance of acute hemolysis from an unknown antibody is about 0.06%.' },
    ] },
    { prompt: 'At 50 minutes the screen is negative. Which statement about the six units already given is right?', data: [{ label: 'Antibody screen', value: 'Negative' }], choices: [
      { text: 'Each one needs an antiglobulin crossmatch', feedback: 'With a negative screen and no history, an ABO check from the segments is enough.' },
      { text: 'An ABO check from the segments is still due', correct: true, feedback: 'Yes. Testing is completed afterwards, and the signed emergency statement goes into the file.' },
      { text: 'Nothing more is needed, since she did well', feedback: 'Standards require that testing is finished and the emergency documented.' },
    ] },
    { prompt: 'Two days later she needs another unit. Which sample can be used?', data: [{ label: 'First sample', value: 'Drawn 2 days ago' }], choices: [
      { text: 'The first sample, through day 3', correct: true, feedback: 'Right. She was transfused, so the 3-day rule applies with the first draw as day 0. After day 3 a new sample is due.' },
      { text: 'The first sample, for 30 days', feedback: 'Extended samples are for people without recent transfusion.' },
      { text: 'None: every unit needs a new sample', feedback: 'One valid sample serves all units until it expires.' },
    ] },
  ], takeaway: 'Blood first, sample before blood, then move step by step from group O to her own group to full testing.', src: ['ty-aabb1902', 'ty-aabb-fund', 'ty-childrens-mn', 'ty-fiorellino2018'] },
];

const NOT_CONFIRMED: string[] = [
  'Typing: Kaufman 2019 (wrong blood in tube), Mulay 2013, Fiorellino 2018, Radkay 2012, STAT 2017, Oberman 1978 and Shulman 1984 were read as abstracts only.',
  'Typing: the figure of 1 in 17,000 for a negative screen that misses a significant antibody is quoted second-hand from a 1999 review of 1981 FDA workshop data.',
  'Typing: the July 2026 trauma statement and the September 2026 Obstetrics and Gynecology commentary on RhD-positive blood were read as society summaries, not in full text.',
  'Typing: turnaround times come from the published tables of individual hospitals; each laboratory has its own.',
  'Typing: the shape of gel column reactions follows the common teaching description; no open primary text for the gel pictures was read.',
  'Typing: the usual strengths quoted for clean ABO reactions (forward 3+ to 4+, reverse 2+ to 4+) follow laboratory teaching convention; no open primary text was read for them.',
  'Typing: the statement that antibodies to low-prevalence antigens can be missed on routine cells comes from Canadian guidance; the exact list differs with the reagent maker.',
  'Typing: the wrong-tube simulator applies the UK share of reports with labelling away from the bedside to a North American rate; this combination is a teaching assumption.',
];

export const DOMAIN: Domain = {
  sources: SOURCES,
  topics: [T_SAMPLE, T_ABO, T_XM],
  questions: [...Q_SAMPLE, ...Q_ABO, ...Q_XM],
  flashcards: [...F_SAMPLE, ...F_ABO, ...F_XM],
  cases: [...C_SAMPLE, ...C_ABO, ...C_XM],
  notConfirmed: NOT_CONFIRMED,
};
