import type { CaseFile, Domain, Flashcard, Question, Source, Topic } from '../types';

/* ─────────────────────────── sources ───────────────────────────
   Every number shown by a fact or a tool in this domain is checked in
   transfusion-work/verified-rxd.md. No table from a licensed standard is copied. */
const SOURCES: Source[] = [
  { id: 'rd-nhsn', label: 'CDC National Healthcare Safety Network, Hemovigilance Module surveillance protocol, version 3.0, January 2026', year: 2026, url: 'https://www.cdc.gov/nhsn/pdfs/biovigilance/bv-hv-protocol-current.pdf' },
  { id: 'rd-trali19', label: 'Vlaar APJ and others. A consensus redefinition of transfusion-related acute lung injury. Transfusion 2019;59:2465-76', year: 2019, url: 'https://escholarship.org/content/qt0ms3d4zw/qt0ms3d4zw.pdf', note: 'read as the author accepted manuscript in the University of California open-access repository; the journal text is paywalled' },
  { id: 'rd-taco18', label: 'SHOT chapter printing the 2018 ISBT, IHN and AABB surveillance definition of transfusion-associated circulatory overload', year: 2025, url: 'https://www.shotuk.org/wp-content/uploads/2025/04/17b.-Transfusion-Associated-Circulatory-Overload-TACO.pdf' },
  { id: 'rd-shotpulm', label: 'SHOT: pulmonary complications of transfusion', year: 2025, url: 'https://www.shotuk.org/wp-content/uploads/2025/04/17.-Pulmonary-Complications-ofTransfusion.pdf' },
  { id: 'rd-shotpulm2', label: 'SHOT: pulmonary complications, full chapter with the pre-transfusion TACO checklist', year: 2025, url: 'https://www.shotuk.org/wp-content/uploads/2025/06/18.-Pulmonary-Complications-Full-Chapter.pdf' },
  { id: 'rd-toy', label: 'Toy P and others. Transfusion-related acute lung injury: incidence and risk factors. Blood 2012;119:1757-67', year: 2012, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3286351' },
  { id: 'rd-roubinian', label: 'Roubinian N. TACO and TRALI: biology, risk factors, and prevention strategies. Hematology Am Soc Hematol Educ Program 2018;2018:585-94', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6324877' },
  { id: 'rd-fda', label: 'FDA. Fatalities reported to FDA following blood collection and transfusion: annual summary, fiscal years 2018 to 2022', year: 2024, url: 'https://www.fda.gov/media/186751/download' },
  { id: 'rd-shot24', label: 'SHOT annual report 2024: headline data, deaths, major morbidity and ABO-incompatible transfusions', year: 2025, url: 'https://www.shotuk.org/wp-content/uploads/2025/07/3.-Headline-Data-Deaths-Major-Morbidity-and-ABO-Incompatible-Transfusions-2024.pdf' },
  { id: 'rd-ehr', label: 'Wang M and others. New estimates of transfusion-associated circulatory overload from electronic health records. Transfusion 2023;63:1298-309', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10449535' },
  { id: 'rd-peds', label: 'Vossoughi S, Perez G, Whitaker BI, Fung MK, Stotler B. Analysis of pediatric adverse reactions to transfusions. Transfusion 2018;58:60-9', year: 2018, url: 'https://www.notifylibrary.org/sites/default/files/Pediatric%20adverse%20reactions%20to%20transfusions%2C%20Vossoughi_et_al-2018-Transfusion.pdf' },
  { id: 'rd-kuriri', label: 'Kuriri FA. Transfusion-related acute lung injury: current understanding, challenges, and future directions. Saudi Med J 2025;46:865-77', year: 2025, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12392415', note: 'narrative review, used only for the range of published incidence figures' },
  { id: 'rd-bsh-atr', label: 'Tinegate H and others, British Committee for Standards in Haematology. Guideline on the investigation and management of acute transfusion reactions. Br J Haematol 2012;159:143-53', year: 2012, url: 'https://www.sbp.com.br/fileadmin/user_upload/pdfs/Guideline_investigation_management_acute_transfusion_reactions.pdf', note: 'read as the guideline text hosted by the Brazilian Society of Pediatrics; the BJH page is paywalled' },
  { id: 'rd-bsh-admin', label: 'British Committee for Standards in Haematology. Guideline on the administration of blood components', year: 2010, url: 'https://b-s-h.org.uk/media/5152/admin_blood_components-BCSH-05012010.pdf' },
  { id: 'rd-circular', label: 'Circular of Information for the Use of Human Blood and Blood Components, June 2024', year: 2024, url: 'https://weareblood.org/wp-content/uploads/2024/10/Circular-of-Information-for-the-Use-of-Human-Blood-and-Blood-Components-June-2024.pdf' },
  { id: 'rd-kopolovic', label: 'Kopolovic I and others. A systematic review of transfusion-associated graft-versus-host disease. Blood 2015;126:406-14', year: 2015, url: 'https://doi.org/10.1182/blood-2015-01-620872', note: 'figures taken from the structured abstract through PubMed; the full text is paywalled' },
  { id: 'rd-gvhdrev', label: 'Transfusion-associated graft-versus-host disease in adults: a review', year: 2023, url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10518734/' },
  { id: 'rd-fdairrad', label: 'FDA memorandum: recommendations regarding license amendments and procedures for gamma irradiation of blood products', year: 1993, url: 'https://www.hhs.gov/guidance/sites/default/files/hhs-guidance-documents/FDA/Recommendations-Regarding-License-Amendments-and-Procedures-for-Gamma-Irradiation-of-Blood-Products.pdf' },
  { id: 'rd-lifeblood', label: 'Australian Red Cross Lifeblood: irradiated components, dose, shelf life and indications', year: 2026, url: 'https://www.lifeblood.com.au/health-professionals/products/blood-components/modifications/irradiated' },
  { id: 'rd-ptp', label: 'Hawkins J, Aster RH, Curtis BR. Post-transfusion purpura: current perspectives. J Blood Med 2019;10:405-15', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6910090' },
  { id: 'rd-shothtr', label: 'SHOT annual report 2024: haemolytic transfusion reactions', year: 2025, url: 'https://www.shotuk.org/wp-content/uploads/2025/07/21.-Haemolytic-Transfusion-Reactions-HTR-2024.pdf' },
  { id: 'rd-coleman', label: 'Coleman S, Westhoff CM, Friedman DF, Chou ST. Alloimmunization in patients with sickle cell disease and underrecognition of accompanying delayed hemolytic transfusion reactions. Transfusion 2019;59:2282-91', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8177758' },
  { id: 'rd-yee', label: 'Yee MEM and others. Hemoglobin A clearance in children with sickle cell anemia on chronic transfusion therapy. Transfusion 2018;58:1363-71', year: 2018, url: 'https://stacks.cdc.gov/view/cdc/56568' },
  { id: 'rd-scddhtr', label: 'Pirenne F, Yazdanbakhsh K. How to avoid the problem of erythrocyte alloimmunization in sickle cell disease, and delayed haemolytic transfusion reaction with hyperhaemolysis', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6014354' },
  { id: 'rd-hyperproto', label: 'Scottish national managed service: management of hyperhaemolysis in patients with sickle cell disease, NSD610-017.19', year: 2022, url: 'https://www.nn.nhs.scot/spah//wp-content/uploads/sites/5/2022/12/NSD610-017.19-Management-of-Hyperhaemolysis-in-patients-with-Sickle-Cell-Disease-1.pdf' },
  { id: 'rd-hhsrev', label: 'The use of eculizumab and tocilizumab in the treatment of hyperhemolysis syndrome: a comprehensive literature review. Front Med 2025;12:1651895', year: 2025, url: 'https://www.frontiersin.org/journals/medicine/articles/10.3389/fmed.2025.1651895/full', note: '22 collected cases, almost all case reports' },
  { id: 'rd-frpeds', label: 'Delayed hemolytic transfusion reaction in children with sickle cell disease: first 5-year retrospective study in mainland France. Haematologica 2023;108:889-94', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9973478' },
  { id: 'rd-tif', label: 'Thalassaemia International Federation: guidelines for the management of transfusion-dependent thalassaemia, iron overload and chelation', year: 2021, url: 'https://thalassemia.weill.cornell.edu/sites/default/files/guidelines/transfusiondependentthalassemiatdtchelationguidelines.pdf' },
];

/* ═══════════════ topic 1: lung injury and overload ═══════════════ */

const TACO_TRALI: Topic = {
  id: 'taco-trali', name: 'Lung injury and overload', short: 'Lung', pillar: 'reactions', hue: 15, icon: 'Wind',
  oneLiner: 'Two white-outs after a transfusion, and the tests you were taught to separate them often cannot.',
  bigIdeas: [
    'TACO is hydrostatic oedema from volume and rate. TRALI is permeability oedema from a primed endothelium meeting a second hit in the component. The films look the same.',
    'The clock decides what the case may be called: TRALI within 6 hours of the end of transfusion, TACO within 12, anything later is transfusion-associated dyspnea. There is no delayed TRALI.',
    'Natriuretic peptide and blood pressure do not sort them. A LOW peptide is the one result that reliably moves the diagnosis, and it moves it away from TACO.',
    'The 2019 definition keeps a fourth box, TRALI/TACO, for cases that cannot be separated. Using it is correct practice, not a failure.',
    'TACO leads the fatal reports in both US and UK hemovigilance, and it is the most preventable reaction in this app: dose, rate and review.',
    'Donor policy changed TRALI more than any bedside action: a predominantly male plasma supply cut it from about 1 in 4000 units to about 1 in 12 000.',
  ],
  tools: ['criteria-matrix', 'taco-trali-engine', 'two-hit', 'taco-risk'],
  facts: [
    {
      title: 'Terms: the six labels',
      body: '- TACO, transfusion-associated circulatory overload: hydrostatic pulmonary oedema caused by the volume or the rate of a transfusion.\n- TRALI, transfusion-related acute lung injury: permeability pulmonary oedema beginning within 6 hours of the end of a transfusion, type I with no other ARDS risk factor and type II with one.\n- TRALI/TACO: the category for a case that fits both, or where the data cannot separate them.\n- Transfusion-associated dyspnea: respiratory distress within 24 hours that fits none of the allergic, TACO or TRALI definitions. A holding label, not a mechanism.\n- P/F ratio: PaO2 in mmHg divided by the inspired oxygen fraction. 300 or less is the hypoxemia criterion.\n- Left atrial hypertension: raised left-sided filling pressure, the thing that makes oedema hydrostatic.',
      src: ['rd-nhsn', 'rd-trali19'],
    },
    {
      title: 'Terms: the two mechanisms and the ARDS risk factors',
      body: '- Hydrostatic oedema: pressure pushes protein-poor fluid out of an intact capillary. Diuresis helps.\n- Permeability oedema: the capillary leaks protein-rich fluid. Diuresis does not fix the leak.\n- Cognate antibody: a donor antibody whose target antigen the recipient actually carries. The non-cognate ones are bystanders.\n- Direct ARDS risk factors: pneumonia, gastric aspiration, inhalational injury, pulmonary contusion, pulmonary vasculitis, drowning.\n- Indirect: non-pulmonary sepsis, major trauma, pancreatitis, severe burns, non-cardiogenic shock, drug overdose.\n- Massive transfusion was REMOVED from that list in 2019, so a large transfusion on its own does not force a case into type II.',
      src: ['rd-trali19'],
      updated: 'Updated 2019',
    },
    {
      title: 'The TACO criteria, item by item',
      body: 'New onset or worsening of 3 or more of these within 12 hours of the END of transfusion, and at least one must be from the first two:\n- 1. Acute or worsening respiratory distress (dyspnoea, tachypnoea, cyanosis, falling saturation with no other cause).\n- 2. Radiographic or clinical acute or worsening pulmonary oedema.\n- 3. Raised BNP or NT-proBNP.\n- 4. Cardiovascular change not explained by the underlying condition.\n- 5. Evidence of fluid overload.\nThe old app taught "during or within 6 hours". Half of real cases declare after the 6-hour mark.',
      src: ['rd-nhsn'],
      updated: 'Updated 2026',
    },
    {
      title: 'The same definition in the ISBT, IHN and AABB wording',
      body: 'The 2018 international surveillance definition asks for onset during or up to 12 hours after transfusion, at least one required criterion (acute or worsening respiratory compromise, or acute or worsening pulmonary oedema) and 3 or more criteria in total from the five groups A to E. SHOT itself continues to accept reports up to 24 hours, so UK figures and NHSN figures are not counting exactly the same cases.',
      src: ['rd-taco18'],
      varies: true,
    },
    {
      title: 'TRALI type I, item by item',
      body: 'All five are needed:\n- 1. Acute onset.\n- 2. Hypoxemia: P/F 300 or less, or SpO2 under 90% on room air.\n- 3. Clear evidence of bilateral pulmonary oedema on imaging (radiograph, CT or lung ultrasound), which may be documented up to 24 hours after onset.\n- 4. No evidence of left atrial hypertension, or, if present, it is judged not to be the main contributor to the hypoxemia.\n- 5. Onset during or within 6 hours of the end of transfusion, with no temporal relationship to another ARDS risk factor.\nA donor white cell antibody is NOT one of the criteria.',
      src: ['rd-trali19'],
    },
    {
      title: 'TRALI type II and what it excludes',
      body: 'Type II is the same five criteria plus an ARDS risk factor or mild existing ARDS, and it adds one more requirement: a stable respiratory status in the 12 hours before the transfusion. Without that stability the deterioration cannot be attributed to the component. Moderate or severe ARDS that is already established excludes both types: that patient is deteriorating from their ARDS.',
      src: ['rd-trali19'],
    },
    {
      title: 'The hypoxemia criterion and altitude',
      body: 'Either arm satisfies it: P/F 300 or less, or SpO2 under 90% on room air, so a case with no blood gas is not lost. Above 1000 m the P/F ratio is multiplied by the barometric pressure divided by 760, which lowers it: a P/F of 320 in Denver corrects to roughly 237 and now meets the criterion. The engine in this topic does that correction for you.',
      src: ['rd-trali19'],
    },
    {
      title: 'Natriuretic peptide: what it can and cannot do',
      body: '- A post-transfusion value 1.5 times or more the pre-transfusion value supports TACO.\n- A LOW value rules TACO out well: BNP under 300 pg/mL, NT-proBNP under 2000 pg/mL.\n- A high value proves little. Median BNP was 1907 pg/mL in TACO, 693 in possible TRALI and 252 in TRALI, and the critically ill are high anyway.\n- It is rarely available: only 3 of 110 TACO cases reported to SHOT in one year had any natriuretic peptide result.\nThe old app taught "TRALI has a normal BNP, TACO an elevated BNP" as a key differentiator. That is not what the data show.',
      src: ['rd-trali19', 'rd-roubinian', 'rd-shotpulm'],
      updated: 'Corrected 2019',
    },
    {
      title: 'Blood pressure, fever, diuresis and echocardiography',
      body: '- Blood pressure: shock before transfusion was recorded in 39% of TACO cases, 44% of TRALI and 45% of possible TRALI, against 18% of controls. A hypertensive response fits TACO but cannot be relied on.\n- Fever: part of the TACO population mounts a systemic inflammatory response, so temperature sorts nothing.\n- Response to diuresis: useful but retrospective, and a leaking lung with a positive fluid balance can improve too.\n- Echocardiography: the 2019 panel suggests it as an objective way to judge left atrial hypertension when it has been ordered. No biomarker diagnoses TRALI.',
      src: ['rd-roubinian', 'rd-trali19'],
    },
    {
      title: 'The two hits, measured',
      body: 'Patient factors (the first hit), independent odds ratios: liver surgery, mainly transplantation 6.7 (1.25-35.7); chronic alcohol abuse 5.9 (1.22-28.3); shock before transfusion 4.2 (1.69-10.6); peak airway pressure above 30 cmH2O within 12 hours of intubation 3.6 (1.01-13.1); current smoking 3.4 (1.22-9.7); positive fluid balance 1.15 per litre (1.02-1.29).\nComponent factors (the second hit): cognate anti-HLA class II 3.2 per 10-fold rise (1.52-6.7); volume of strong anti-HLA class II 1.92 per 100 mL (1.08-3.4); anti-HNA volume 1.71 per 100 mL (1.18-2.5). Cognate anti-HLA class I carried no measurable risk: 1.12 (0.20-6.20).',
      src: ['rd-toy'],
    },
    {
      title: 'Donor policy and its measured effect',
      body: 'Across two centres TRALI fell from 2.57 per 10 000 units (95% CI 1.72-3.86; 23 cases) in 2006 to 0.81 per 10 000 units (0.44-1.49; 10 cases) in 2009 after a predominantly male plasma supply, p = 0.002: about 1 in 4000 units to about 1 in 12 000. Published incidence ranges from 0.08 to 15 per 10 000 transfusions depending on the definition and the population; intensive care series reached 5 to 8% of transfused patients before mitigation.',
      src: ['rd-toy', 'rd-kuriri'],
    },
    {
      title: 'TACO risk and the pre-transfusion checklist',
      body: 'Checklist items: heart failure, severe aortic stenosis or moderate to severe left ventricular dysfunction; a regular diuretic; severe anaemia; known pulmonary oedema; undiagnosed respiratory symptoms; a significantly positive fluid balance; other intravenous fluids in 24 hours; peripheral oedema; hypoalbuminaemia; significant renal impairment. Any yes prompts weight-adjusted dosing, one unit at a time, a fluid balance chart, closer observation and a prophylactic diuretic. In an electronic-record study TACO reached 0.2% of transfused inpatients, with coagulopathy (OR 1.36) and organ transplant (OR 1.99) significant; case series report 1 to 4%.',
      src: ['rd-shotpulm2', 'rd-taco18', 'rd-ehr', 'rd-roubinian'],
    },
    {
      title: 'Management: where the two part company',
      body: '- Both: stop the transfusion, keep the line open with saline, give oxygen, get a chest radiograph and a saturation, assess urgently.\n- TACO: sit the patient up, give a loop diuretic, chart fluid balance. This is the reaction a diuretic is for.\n- TRALI: ventilatory support is the treatment. A loop diuretic can increase harm in a patient whose intravascular volume is already depleted, which is where the old blanket "do NOT give diuretics" came from. It is right for that patient and wrong as a rule, because a positive fluid balance is itself a TRALI risk factor and TRALI/TACO is common.\n- Report both to the blood service. Implicated donors are investigated for HLA and HNA antibodies, but no antibody is needed for the diagnosis.',
      src: ['rd-bsh-atr', 'rd-circular', 'rd-trali19'],
      updated: 'Corrected 2012',
    },
    {
      title: 'How often they kill, and the paediatric figures',
      body: '- FDA, fiscal years 2018 to 2022: 176 transfusion-related deaths. TACO 60 (34%), TRALI including possible 32 (18%), non-ABO haemolysis 25 (14%), microbial contamination 18 (10%), allergy or anaphylaxis 18 (10%), ABO haemolysis 13 (8%). In fiscal 2022 alone TACO was 13 of 30.\n- SHOT 2024: 59 deaths related to transfusion, TACO the largest single category at 31.\n- Children report reactions about twice as often as adults, 538 against 252 per 100 000 transfusions, yet paediatric TACO ran at 3 and TRALI at 2 per 100 000 components. Neonates have a different volume risk, so weight-based dosing matters more, not less.',
      src: ['rd-fda', 'rd-shot24', 'rd-peds'],
    },
  ],
  traps: [
    'Using natriuretic peptide to separate TACO from TRALI. Only a low value helps, and it helps by arguing against TACO.',
    'Calling hypertension the key differentiator. Shock before transfusion was as common in TACO as in TRALI.',
    'Refusing a diuretic in every TRALI. That rule fits the volume-depleted patient; TRALI/TACO and a positive fluid balance are common.',
    'Diagnosing "delayed TRALI" at 9 hours. The category does not exist: within 12 hours think TACO, beyond that transfusion-associated dyspnea.',
    'Forcing a massively transfused patient into type II. Massive transfusion was removed from the ARDS risk factor list.',
    'Waiting for the donor antibody result. TRALI is a clinical diagnosis and a negative screen does not undo it.',
  ],
};

const Q_TACO: Question[] = [
  { id: 'taco-trali-1', topic: 'taco-trali', stem: 'A 68-year-old woman with myelodysplasia is transfused 2 units over 90 minutes for a hemoglobin of 6.8 g/dL (68 g/L). Three hours after the second unit she is breathless. SpO2 is 86% on room air, the chest film shows bilateral infiltrates, systolic pressure has risen from 128 to 168 mmHg, the jugular venous pressure is raised and NT-proBNP has gone from 900 to 4100 pg/mL. She improves within 2 hours of furosemide. Which label fits?', choices: ['TRALI type I', 'TRALI type II', 'TACO', 'TRALI/TACO', 'Transfusion-associated dyspnea'], answer: 2, why: 'All five TACO criteria are present inside the 12-hour window: respiratory distress, bilateral oedema, a natriuretic peptide ratio above 1.5, a cardiovascular change and fluid overload shown by the diuretic response. TRALI needs left atrial hypertension to be absent or not the main contributor, and a raised venous pressure with a 4-fold peptide rise and a response to diuresis says it is the main contributor. Transfusion-associated dyspnea is only for cases that fit none of the definitions.', src: ['rd-nhsn', 'rd-roubinian'] },
  { id: 'taco-trali-2', topic: 'taco-trali', stem: 'A 44-year-old man receives one unit of plasma before a liver biopsy. Ninety minutes later he is hypoxic with a P/F ratio of 140, the film shows bilateral white-out, the systolic pressure has fallen from 120 to 88 mmHg, the echocardiogram shows an ejection fraction of 60% with normal filling pressures and NT-proBNP is 380 pg/mL. He has no pneumonia, sepsis, trauma or pancreatitis. What is the diagnosis?', choices: ['TACO, since plasma is a volume load', 'TRALI type I', 'TRALI/TACO', 'Anaphylaxis to plasma proteins', 'Transfusion-associated dyspnea'], answer: 1, why: 'Acute onset within 6 hours, P/F of 140, bilateral oedema, no left atrial hypertension and no other ARDS risk factor is TRALI type I. An NT-proBNP of 380 pg/mL is below the 2000 pg/mL level that argues against TACO, and a single plasma unit with normal filling pressures is not a hydrostatic load. Anaphylaxis gives urticaria, wheeze and angioedema rather than bilateral oedema with a normal ejection fraction.', src: ['rd-trali19'] },
  { id: 'taco-trali-3', topic: 'taco-trali', stem: 'A 72-year-old man in intensive care with pneumonia and a P/F ratio that has sat at 260 for two days is transfused 1 unit of red cells. Four hours later the P/F ratio is 150 with new bilateral oedema, a positive fluid balance of 2 L, NT-proBNP risen from 1800 to 3300 pg/mL and raised filling pressures that the intensivist judges to be contributing but not dominant. Which report is correct?', choices: ['TRALI type II alone', 'TACO alone', 'Progression of his pneumonia, no reaction', 'TRALI/TACO', 'Transfusion-associated dyspnea'], answer: 3, why: 'The TRALI criteria are met with an ARDS risk factor and a stable respiratory status in the preceding 12 hours, which is type II, and the TACO criteria are also met with a peptide ratio above 1.5, a positive balance and new oedema. When both are satisfied the 2019 definition names the case TRALI/TACO rather than forcing a choice. Calling it pneumonia alone ignores a P/F that was stable for two days and fell within 4 hours of a unit.', src: ['rd-trali19', 'rd-nhsn'] },
  { id: 'taco-trali-4', topic: 'taco-trali', stem: 'A 9-month-old boy weighing 8 kg is transfused 20 mL/kg of red cells over 1 hour for anemia. Ninety minutes later he is tachypnoeic with a saturation of 88% in air, bilateral infiltrates and hepatomegaly. He has no sepsis, aspiration or trauma. Which single change would have most reduced this risk?', choices: ['Washing the unit to remove donor plasma', 'Using a leukoreduced unit', 'Requesting plasma from male donors only', 'Dividing the dose and slowing the rate', 'Premedicating with an antihistamine'], answer: 3, why: 'A 20 mL/kg dose over 1 hour is 20 mL/kg/h, a large hydrostatic load for an infant, and the picture is circulatory overload; splitting the dose with a slower rate is the measure that addresses it. Washing, leukoreduction and male-donor plasma are TRALI and allergy measures and change nothing about volume. Antihistamines prevent neither reaction.', src: ['rd-shotpulm2', 'rd-peds'] },
  { id: 'taco-trali-5', topic: 'taco-trali', stem: 'A blood service is asked which measure has the best measured effect on TRALI rates. Which answer is supported by the two-centre incidence study?', choices: ['Universal leukoreduction of red cells', 'Washing all plasma-rich components', 'A predominantly male plasma supply', 'Premedication with corticosteroids', 'Limiting red cell storage to 14 days'], answer: 2, why: 'TRALI fell from 2.57 to 0.81 per 10 000 units after a predominantly male plasma supply, with p = 0.002, which is the clearest measured effect in the literature. Leukoreduction removes donor white cells but not donor antibody, and storage age and steroid premedication have no comparable TRALI data. Washing every plasma-rich component is not a tested strategy and would destroy the plasma supply.', src: ['rd-toy'] },
  { id: 'taco-trali-6', topic: 'taco-trali', stem: 'A patient becomes breathless 9 hours after the end of a red cell transfusion. The film is clear, the saturation is 91% in air, NT-proBNP is 700 pg/mL and the fluid balance is even. No allergic features. How should this be classified for hemovigilance?', choices: ['Delayed TRALI', 'TACO, probable imputability', 'TRALI type II', 'Transfusion-associated dyspnea', 'Not reportable'], answer: 3, why: 'Respiratory distress within 24 hours that meets neither the allergic, TACO nor TRALI definitions is transfusion-associated dyspnea. A clear film means the pulmonary oedema criterion is not met, so TACO cannot be assembled from three criteria, and the 6-hour TRALI window has passed. There is no delayed TRALI category, and the event is reportable as dyspnea.', src: ['rd-nhsn', 'rd-trali19'] },
  { id: 'taco-trali-7', topic: 'taco-trali', stem: 'A resident argues that the donor must be investigated before TRALI can be reported, because the implicated unit came from a man who has never been transfused. What is the correct response?', choices: ['Antibody testing is needed for a definitive case', 'TRALI is a clinical diagnosis and needs no antibody', 'Only HLA class I antibodies count as evidence', 'A male donor excludes antibody-mediated TRALI', 'Report it as dyspnea until the donor is tested'], answer: 1, why: 'The 2019 panel states that the presence of a cognate white cell antibody should not be a criterion for diagnosis, so TRALI is clinical and a negative or absent donor result does not undo it. Non-antibody mediated TRALI is well described, and male donors are lower risk rather than no risk. Downgrading the case to dyspnea while awaiting serology would corrupt the hemovigilance data.', src: ['rd-trali19'] },
  { id: 'taco-trali-8', topic: 'taco-trali', stem: 'A 55-year-old woman is transfused in a clinic at 2800 m altitude. Two hours later her blood gas shows a P/F ratio of 320 with bilateral infiltrates and normal filling pressures. The house officer says the hypoxemia criterion is not met. Who is right?', choices: ['The house officer: 320 is above 300', 'The criterion is met after altitude correction', 'Only the saturation arm may be used at altitude', 'A blood gas is invalid above 2000 m', 'The criterion needs a P/F below 200'], answer: 1, why: 'Above 1000 m the P/F ratio is multiplied by the barometric pressure divided by 760, which brings 320 at 2800 m to roughly 230 and satisfies the criterion. The saturation arm is an alternative, not a replacement, and a blood gas remains valid at altitude. A P/F below 200 is the moderate ARDS band, not the TRALI threshold.', src: ['rd-trali19'] },
];

const F_TACO: Flashcard[] = [
  { id: 'fc-taco-trali-1', topic: 'taco-trali', front: 'TACO time window and criterion count', back: 'Three or more of five criteria within 12 hours of the END of transfusion, with at least one of respiratory distress or pulmonary oedema. Not 6 hours.' },
  { id: 'fc-taco-trali-2', topic: 'taco-trali', front: 'The five TACO criteria', back: 'Respiratory distress; pulmonary oedema; raised natriuretic peptide; cardiovascular change not explained by the underlying condition; evidence of fluid overload.' },
  { id: 'fc-taco-trali-3', topic: 'taco-trali', front: 'TRALI hypoxemia criterion', back: 'P/F 300 mmHg or less, or SpO2 under 90% on room air. Above 1000 m multiply the P/F by barometric pressure divided by 760.' },
  { id: 'fc-taco-trali-4', topic: 'taco-trali', front: 'TRALI type I against type II', back: 'Same five criteria. Type I has no other ARDS risk factor. Type II has one, or mild existing ARDS, plus a stable respiratory status in the 12 hours before transfusion.' },
  { id: 'fc-taco-trali-5', topic: 'taco-trali', front: 'What happened to delayed TRALI?', back: 'It was abolished in 2019. Pulmonary oedema more than 6 hours after transfusion is transfusion-associated dyspnea, or TACO if it is within 12 hours and the criteria assemble.' },
  { id: 'fc-taco-trali-6', topic: 'taco-trali', front: 'The one useful natriuretic peptide result', back: 'A LOW value: BNP under 300 pg/mL or NT-proBNP under 2000 pg/mL argues against TACO. A high value overlaps between TACO, possible TRALI and TRALI.' },
  { id: 'fc-taco-trali-7', topic: 'taco-trali', front: 'Does blood pressure separate TACO from TRALI?', back: 'No. Shock before transfusion was present in 39% of TACO, 44% of TRALI and 45% of possible TRALI cases, against 18% of controls.' },
  { id: 'fc-taco-trali-8', topic: 'taco-trali', front: 'The component factor most clearly linked to TRALI', back: 'Cognate anti-HLA class II, odds ratio 3.2 per 10-fold rise. Cognate anti-HLA class I carried no measurable risk (1.12, 95% CI 0.20-6.20).' },
  { id: 'fc-taco-trali-9', topic: 'taco-trali', front: 'Effect of a predominantly male plasma supply', back: 'TRALI fell from 2.57 to 0.81 per 10 000 units across two centres, p = 0.002: roughly 1 in 4000 units to 1 in 12 000.' },
  { id: 'fc-taco-trali-10', topic: 'taco-trali', front: 'Leading cause of reported transfusion-related death', back: 'TACO. FDA fiscal 2018-2022: 60 of 176 deaths (34%). SHOT 2024: 31 of 59 deaths.' },
  { id: 'fc-taco-trali-11', topic: 'taco-trali', front: 'When is a loop diuretic right, and when wrong?', back: 'Right in TACO. Risky in TRALI with a depleted intravascular volume, where it may increase harm. In TRALI/TACO treat the volume and support the ventilation.' },
];

const C_TACO: CaseFile[] = [
  {
    id: 'case-taco-trali-1', topic: 'taco-trali', title: 'Breathless at 3 hours on the renal ward',
    setting: 'A 74-year-old woman on haemodialysis, weight 58 kg, is transfused for a hemoglobin of 7.1 g/dL (71 g/L) the day after a missed session. Two units are started back to back, each over 1 hour. Three hours after the second unit ends she is sitting forward, unable to finish a sentence.',
    steps: [
      {
        prompt: 'The nurse calls you. What do you do first?',
        data: [
          { label: 'SpO2 on room air', value: '85%', flag: 'low' },
          { label: 'Respiratory rate', value: '34/min', flag: 'high' },
          { label: 'Blood pressure', value: '186/98 mmHg (was 134/76)', flag: 'high' },
          { label: 'Temperature', value: '37.9 °C' },
        ],
        choices: [
          { text: 'Stop the transfusion, keep the line open with saline, give oxygen and assess', correct: true, feedback: 'Right. Every acute reaction starts the same way: stop, keep venous access, oxygen, rapid assessment. Nothing you do next depends on knowing the label yet.' },
          { text: 'Slow the transfusion and give an antihistamine', feedback: 'Slowing is for a mild allergic reaction. This patient is hypoxic at 85%, and an antihistamine treats nothing here.' },
          { text: 'Give furosemide immediately and continue the unit', feedback: 'The diuretic may well be right, but finishing the unit while she desaturates adds to the load you are trying to remove.' },
          { text: 'Send a group and screen and a direct antiglobulin test', feedback: 'That is the haemolysis work-up. The fever is low grade and there is no reason to suspect haemolysis, and this would not come before oxygen.' },
        ],
      },
      {
        prompt: 'The chest film shows bilateral perihilar infiltrates with upper lobe diversion. Which test will move the diagnosis most?',
        data: [
          { label: 'Fluid balance since dialysis was missed', value: '+3.2 L', flag: 'high' },
          { label: 'Jugular venous pressure', value: 'Raised to the earlobe', flag: 'high' },
        ],
        choices: [
          { text: 'A natriuretic peptide now, with the pre-transfusion sample run alongside', correct: true, feedback: 'Yes. The ratio is what the criteria use: 1.5 times the pre-transfusion value or more supports TACO, and a low absolute value would argue against it. Running the stored pre-transfusion sample at the same time is what makes the ratio meaningful.' },
          { text: 'Donor HLA and HNA antibody testing', feedback: 'That investigates TRALI and takes days. It is worth doing if TRALI stays in play, but it will not help you in the next hour.' },
          { text: 'A D-dimer to exclude pulmonary embolism', feedback: 'A D-dimer in a 74-year-old after a missed dialysis session will be raised and will exclude nothing.' },
          { text: 'Repeat the crossmatch on a fresh sample', feedback: 'There is no sign of a haemolytic reaction, and the crossmatch does not explain pulmonary oedema.' },
        ],
      },
      {
        prompt: 'NT-proBNP has gone from 2200 to 9800 pg/mL. Count the TACO criteria that are met.',
        data: [
          { label: 'NT-proBNP ratio', value: '4.5', flag: 'high' },
          { label: 'Time from end of transfusion', value: '3 h' },
        ],
        choices: [
          { text: 'Five of five, inside the 12-hour window', correct: true, feedback: 'Respiratory distress, pulmonary oedema, a peptide ratio of 4.5, a 50 mmHg systolic rise and a 3.2 L positive balance. Three would have been enough; this is unambiguous.' },
          { text: 'Two: oedema and the peptide only', feedback: 'You have missed the respiratory distress, the cardiovascular change and the fluid overload, each of which is a separate criterion.' },
          { text: 'None, because the fever points to a febrile reaction', feedback: 'A temperature of 37.9 °C does not exclude TACO; part of the TACO population mounts an inflammatory response.' },
          { text: 'Three, but the window closed at 6 hours', feedback: 'The window is 12 hours from the end of the transfusion, not 6. That change is the single commonest error carried over from older teaching.' },
        ],
      },
      {
        prompt: 'She improves on oxygen and intravenous furosemide, and dialysis is brought forward. She will need transfusion again next month. What do you write in the notes?',
        choices: [
          { text: 'One unit at a time, weight-adjusted dose, slower rate, review between units, prophylactic diuretic, fluid balance chart', correct: true, feedback: 'That is the whole prevention package, and it is the reason TACO is the most preventable fatal reaction in hemovigilance. For 58 kg, 4 mL/kg raises the hemoglobin about 1 g/dL, so one unit is usually enough to reassess.' },
          { text: 'Avoid red cells; use erythropoietin only', feedback: 'Reasonable to optimise erythropoietin, but ruling out transfusion for life after one episode of overload is not supported and will harm her when she bleeds.' },
          { text: 'Give future units washed and irradiated', feedback: 'Washing and irradiation address allergy and TA-GVHD. Neither changes volume.' },
          { text: 'Premedicate with an antihistamine and paracetamol', feedback: 'Premedication does not prevent circulatory overload, and routine premedication is not supported for any reaction here.' },
        ],
      },
    ],
    takeaway: 'TACO is an arithmetic diagnosis made at the bedside: three of five criteria within 12 hours, with one of them respiratory. The pre-transfusion sample is what turns a natriuretic peptide into a ratio, and the prevention is dose, rate and review.',
    src: ['rd-nhsn', 'rd-shotpulm2', 'rd-fda'],
  },
  {
    id: 'case-taco-trali-2', topic: 'taco-trali', title: 'Hypoxia after plasma in a 6-year-old',
    setting: 'A 6-year-old girl weighing 20 kg with acute lymphoblastic leukaemia receives 10 mL/kg of plasma before a lumbar puncture. Her breathing has been stable all week. Ninety minutes after the plasma she needs 60% oxygen.',
    steps: [
      {
        prompt: 'Which finding would most strongly argue against circulatory overload here?',
        data: [
          { label: 'P/F ratio', value: '160', flag: 'low' },
          { label: 'Chest radiograph', value: 'New bilateral infiltrates', flag: 'high' },
          { label: 'Blood pressure', value: '84/48 mmHg (was 104/62)', flag: 'low' },
          { label: 'Plasma volume given', value: '200 mL' },
        ],
        choices: [
          { text: 'An NT-proBNP of 450 pg/mL', correct: true, feedback: 'Right. A low natriuretic peptide is the one result that reliably moves the diagnosis, and it moves it away from TACO. Below 2000 pg/mL for NT-proBNP is the quoted level.' },
          { text: 'The fall in blood pressure', feedback: 'Tempting, and it is the classic teaching, but shock before transfusion was as common in TACO as in TRALI. Blood pressure is weak evidence.' },
          { text: 'The bilateral infiltrates', feedback: 'Bilateral oedema is a criterion for BOTH entities. It is what makes them look alike on the film.' },
          { text: 'Her stable breathing all week', feedback: 'That matters for TRALI type II, where a stable respiratory status in the previous 12 hours is required, but it does not argue against overload.' },
        ],
      },
      {
        prompt: 'NT-proBNP is 450 pg/mL and the echocardiogram shows good function with normal filling pressures. She has no pneumonia, sepsis, trauma or pancreatitis. What is the diagnosis?',
        choices: [
          { text: 'TRALI type I', correct: true, feedback: 'Acute onset within 6 hours, P/F 160, bilateral oedema, no left atrial hypertension, no other ARDS risk factor. All five criteria, no risk factor, so type I.' },
          { text: 'TRALI type II, because leukaemia is a risk factor', feedback: 'Leukaemia is not on the ARDS risk factor list. The list is pneumonia, aspiration, inhalational injury, contusion, vasculitis, drowning, sepsis, trauma, pancreatitis, burns, non-cardiogenic shock and overdose.' },
          { text: 'TACO from a 200 mL plasma load', feedback: 'Ten mL/kg is a modest dose, the peptide is low and the filling pressures are normal. The criteria do not assemble.' },
          { text: 'Anaphylaxis to plasma', feedback: 'Anaphylaxis brings urticaria, wheeze, angioedema or hypotension without bilateral oedema, and it responds to adrenaline.' },
        ],
      },
      {
        prompt: 'She is intubated. The intensivist asks whether to give furosemide.',
        data: [
          { label: 'Fluid balance', value: '-200 mL' },
          { label: 'Lactate', value: '2.8 mmol/L', flag: 'high' },
        ],
        choices: [
          { text: 'No diuretic now: support ventilation and reassess the volume state', correct: true, feedback: 'Right. In TRALI the treatment is ventilatory support, and a loop diuretic in a patient who is already intravascularly depleted may increase harm. That is the real content behind the old blanket rule.' },
          { text: 'Give furosemide: all pulmonary oedema needs a diuretic', feedback: 'This is permeability oedema with a negative balance and a rising lactate. A diuretic treats the pressure, and there is no excess pressure here.' },
          { text: 'Give methylprednisolone to reduce the capillary leak', feedback: 'Steroids are not established treatment for TRALI, and the guideline does not support them.' },
          { text: 'Give albumin to pull the fluid back into the vessels', feedback: 'A leaking capillary passes albumin, so it does not hold oncotic pressure where you want it.' },
        ],
      },
      {
        prompt: 'What do you ask the blood service to do, and what do you tell the family about future transfusions?',
        choices: [
          { text: 'Report the reaction and let them investigate the donors, and say that future components are still safe', correct: true, feedback: 'Right on both counts. Donors implicated in TRALI are investigated for HLA and HNA antibodies and may be deferred, and the risk attaches to the donor, not to the patient. She can be transfused again.' },
          { text: 'Ask for washed components for life', feedback: 'Washing is for recurrent severe allergic reactions and IgA deficiency. It does not prevent TRALI.' },
          { text: 'Tell the family she must never receive plasma again', feedback: 'There is no patient-specific TRALI predisposition to act on, and withholding plasma from a child with leukaemia will cause harm.' },
          { text: 'Request HLA-matched components from now on', feedback: 'HLA matching is for platelet refractoriness. It addresses recipient antibodies, not donor ones, and HLA-matched components must be irradiated.' },
        ],
      },
    ],
    takeaway: 'In a child the volume question and the leak question are separated by the natriuretic peptide and the filling pressures, not by the blood pressure. TRALI risk belongs to the donor: report it, and keep transfusing the patient when they need it.',
    src: ['rd-trali19', 'rd-bsh-atr', 'rd-peds'],
  },
];

/* ═══════════════ topic 2: delayed hemolysis and hyperhemolysis ═══════════════ */

const DHTR: Topic = {
  id: 'dhtr', name: 'Delayed hemolysis and hyperhemolysis', short: 'Delayed', pillar: 'reactions', hue: 30, icon: 'Timer',
  oneLiner: 'The unit was compatible. A week later the antibody came back and the donor cells went.',
  bigIdeas: [
    'The window is 24 hours to 28 days, not the 3 to 14 days of older teaching. A hemoglobin that will not hold two weeks after discharge belongs here.',
    'The antibody that causes it is often undetectable on the day of the crossmatch: 40% of alloantibodies vanish within 2 months. The transfusion and antibody history, not today screen, picks the unit.',
    'Hemoglobin A is the tracer. The patient with sickle cell disease makes none, so the fall in hemoglobin A tells you exactly what happened to the donor cells.',
    'Hyperhemolysis destroys the patient own cells as well: hemoglobin below the pre-transfusion value with FALLING reticulocytes. More blood makes it worse.',
    'A negative antiglobulin test does not exclude a delayed hemolytic reaction: it was positive in only 19 of 33 tested episodes.',
  ],
  tools: ['dhtr-timeline', 'hba-nomogram', 'delay-sort'],
  facts: [
    {
      title: 'Terms: five labels that look alike',
      body: '- Delayed hemolytic transfusion reaction: hemolysis of transfused red cells between 24 hours and 28 days, from an antibody the recipient already had.\n- Delayed serologic transfusion reaction: a new alloantibody in the same window with no clinical sign of hemolysis.\n- Anamnestic response: a memory response. The antibody was made years ago, faded below the detection limit, and the antigen on the new unit wakes it.\n- Hyperhemolysis: destruction of both transfused AND autologous red cells, so the hemoglobin ends below the pre-transfusion value.\n- Bystander hemolysis: destruction of antigen-negative cells, which is how autologous cells get caught in hyperhemolysis.',
      src: ['rd-nhsn', 'rd-scddhtr'],
    },
    {
      title: 'Terms: the laboratory words',
      body: '- Direct antiglobulin test: looks for immunoglobulin or complement already on the circulating red cells.\n- Eluate: antibody stripped off those coated cells and identified. It is prepared when the antiglobulin test is positive, and it names the antibody that is doing the damage.\n- Evanescence: the fading of an alloantibody below the detection limit over months.\n- Mixed field: two red cell populations in one sample, the patient and the donor, seen while donor cells survive.\n- Hemoglobin A percentage: the share of total hemoglobin that is donor hemoglobin, in a patient who makes none of their own.',
      src: ['rd-coleman', 'rd-yee'],
    },
    {
      title: 'The two definitions, by the clock',
      body: '- Delayed hemolytic: hemolysis between 24 hours and 28 days after the end of transfusion, with serologic evidence (a positive antiglobulin test, a new or rising antibody, an eluate) and laboratory evidence of hemolysis.\n- Delayed serologic: a new alloantibody identified between 24 hours and 28 days with ABSENCE of clinical signs of hemolysis.\nNHSN version 3.0 no longer collects reports in either category, but keeps both definitions for reference, so the definitions remain the common currency while the counting has moved to other systems.',
      src: ['rd-nhsn'],
      updated: 'Updated 2026',
    },
    {
      title: 'How often, and in whom',
      body: '- UK 2024: 51 haemolytic reaction reports, 16 acute, 21 delayed and 14 hyperhaemolysis. Three deaths, all in sickle cell anaemia.\n- Sickle cell disease: 54 of 178 newly detected antibodies (30%) came with a delayed hemolytic reaction; earlier series put overt reactions at 1.6 to 11% of transfused patients.\n- Severe delayed reactions occurred in 11.5 to 16% of patients transfused with ABO and RhD matching alone, and in 4 to 7% once Rh (D, C, E, c, e) and K were matched.\nThe difference between those last two numbers is the argument for extended matching in a sentence.',
      src: ['rd-shothtr', 'rd-coleman', 'rd-scddhtr'],
    },
    {
      title: 'Which antibodies do it',
      body: '- UK 2024 delayed reactions: anti-Jka led with 8, then anti-Fya, anti-E and anti-S with 4 each, anti-Jkb 3, anti-c 2, anti-Fy3 1. Kidd antibodies head the list because they fade fastest and fix complement.\n- In sickle cell disease the proportions invert by system: non-Rh antibodies caused a reaction in 38.1% of cases against 24.3% for Rh, and anti-E was the worst of the Rh group.\n- Many patients have several antibodies at once, so the counts exceed the number of episodes.',
      src: ['rd-shothtr', 'rd-coleman'],
    },
    {
      title: 'The course, day by day',
      body: 'Nothing happens for several days while the memory response rebuilds. From about day 5 to 8 the antibody becomes detectable, the antiglobulin test turns positive, and the transfused cells are cleared: hemoglobin A falls away, bilirubin and LDH rise, haptoglobin disappears and reticulocytes climb. Severe episodes presented 6 to 30 days after transfusion with a median hemoglobin fall of 2.7 g/dL (range 1.1 to 4.1) and a nadir of 3.6 to 6.8 g/dL (36 to 68 g/L).',
      src: ['rd-coleman'],
    },
    {
      title: 'The antiglobulin test will not save you',
      body: 'It was positive in 19 of 33 tested delayed reactions, about 58%, and in some of those only weakly: the coated cells are already destroyed by the time you look. A negative test with a falling hemoglobin A, a rising bilirubin and a reticulocytosis is still a delayed hemolytic reaction. When it is positive, an eluate names the antibody, which is often the only way to identify a specificity too weak for the plasma screen.',
      src: ['rd-coleman'],
    },
    {
      title: 'Evanescence: why the history outranks the screen',
      body: 'In chronically transfused sickle cell patients 40% of alloantibodies were undetectable within 2 months, 56% within 6 months and 64% within a year, with a median time to undetectability of 5.5 months. A patient can therefore have a clean antibody screen, a compatible crossmatch and a fatal antibody. This is why a transfusion and antibody history, a shared record between hospitals and antigen-negative units for every historical specificity, matter more here than anywhere else in transfusion.',
      src: ['rd-coleman'],
    },
    {
      title: 'Hemoglobin A as the tracer, and what it should do',
      body: 'A patient with sickle cell anaemia makes no hemoglobin A, so all of it came from the bag. Measured clearance in chronically transfused children: a fall of about 2.5 g/dL per 28 days, roughly 0.09 g/dL a day. It is faster with red cell antibodies (2.70 against 2.45 g/dL per 28 days, p = 0.0028) and with splenomegaly (2.87 against 2.28, p = 0.019), and slower after splenectomy (2.46 against 2.70, p = 0.011). Antigen mismatches made no difference. When hemoglobin A is unavailable, a fall of 25% or more in total hemoglobin from the pre-transfusion value raises the suspicion.',
      src: ['rd-yee', 'rd-scddhtr'],
    },
    {
      title: 'Recognising hyperhemolysis',
      body: '- The hemoglobin ends BELOW the pre-transfusion value: both transfused and autologous cells have gone.\n- Reticulocytes FALL rather than rise, which is the opposite of every other hemolysis.\n- The hemoglobin S percentage climbs as donor hemoglobin A disappears.\n- In the acute form the antiglobulin test is negative and no alloantibody is found; the delayed form has a positive test and alloantibodies. Reticulocytopenia with high hemolysis markers was present in all but one of 22 collected cases.\n- It is easily mistaken for a vaso-occlusive crisis: pain, jaundice, dark urine and anaemia in a patient who was transfused last week.',
      src: ['rd-hhsrev', 'rd-hyperproto', 'rd-scddhtr'],
    },
    {
      title: 'Treating hyperhemolysis',
      body: 'From a national protocol: immunoglobulin 1 g/kg daily for 2 days (total 2 g/kg) with methylprednisolone 500 mg IV for 2 days in adults, or 10 mg/kg IV for 2 days to a maximum of 500 mg in children. Second line: eculizumab 900 mg IV once, with a second dose at 7 days if hemolysis is responding but continuing, or rituximab 375 mg/m2 for 2 to 4 doses a week apart. Erythropoietin 300 units/kg daily for 5 days, then alternate days, because the marrow is suppressed. Further transfusion is withheld unless the anaemia is profound and symptomatic, and the published case series stops transfusion unless the total hemoglobin is under 3 g/dL (30 g/L) with shock.',
      src: ['rd-hyperproto', 'rd-scddhtr'],
      varies: true,
    },
    {
      title: 'Preventing the next one',
      body: '- Match the next units for every antibody the patient has EVER had, not just the ones detectable today.\n- After immunisation, extend matching to Fy, Jk and Ss as well as Rh and K.\n- Rituximab before a transfusion that cannot be avoided reduces new alloantibody formation in a patient who has already had a delayed reaction.\n- A patient with a history of hyperhaemolysis who must be transfused is pre-treated with immunoglobulin and methylprednisolone.\n- Record the episode where the next hospital will see it. Evanescence means the laboratory will not find it for you.',
      src: ['rd-frpeds', 'rd-hyperproto', 'rd-scddhtr'],
    },
    {
      title: 'Children',
      body: 'In the first French national series, 37 children with sickle cell disease had a delayed hemolytic reaction over five years, and 12 of 37 went on to a severe sickle cell complication. The authors advise checking the hemoglobin and the hemoglobin A within 48 hours of every occasional transfusion, so that the baseline exists before the reaction starts, and extended Fy, Jk and MNS matching once a child is immunised.',
      src: ['rd-frpeds'],
    },
    {
      title: 'What this is not',
      body: '- Blood loss: hemoglobin falls, bilirubin and LDH stay normal and the donor hemoglobin A is still there.\n- Expected survival: hemoglobin A falling on the 2.5 g/dL per 28 day line with no hemolysis markers is a normally surviving transfusion, not a reaction.\n- Acute hemolysis: that is within 24 hours and usually ABO, and it is worked up in the acute reaction topic.\n- Marrow suppression from parvovirus B19 in sickle cell disease also gives anaemia with reticulocytopenia, but without rising bilirubin or a falling hemoglobin A.',
      src: ['rd-nhsn', 'rd-yee'],
    },
  ],
  traps: [
    'Trusting a clean antibody screen. Forty per cent of alloantibodies are gone within 2 months, and the crossmatch will be compatible.',
    'Excluding the diagnosis on a negative antiglobulin test. It was positive in only 58% of tested episodes.',
    'Using the old 3 to 14 day window and missing a reaction on day 20.',
    'Transfusing harder into hyperhemolysis. That is the one reaction where more blood makes the anaemia worse.',
    'Reading a rising reticulocyte count as reassurance in hyperhemolysis: there the count falls, and a fall is the warning.',
    'Calling the pain, jaundice and anaemia a vaso-occlusive crisis without asking when the last transfusion was.',
  ],
};

const Q_DHTR: Question[] = [
  { id: 'dhtr-1', topic: 'dhtr', stem: 'A 29-year-old woman with sickle cell disease was transfused 2 units 11 days ago for a pre-operative hemoglobin of 9.5 g/dL (95 g/L). She returns with back pain and dark urine. Hemoglobin is 6.4 g/dL, reticulocytes 14%, bilirubin 4.1 mg/dL, LDH 980 U/L, hemoglobin A 1.2% (it was 32% after the transfusion) and the antiglobulin test is negative. The antibody screen is negative. What is the diagnosis?', choices: ['Hyperhemolysis', 'Vaso-occlusive crisis with anemia', 'Delayed hemolytic transfusion reaction', 'Delayed serologic transfusion reaction', 'Parvovirus B19 aplastic crisis'], answer: 2, why: 'Hemoglobin A has collapsed from 32% to 1.2% with a rising bilirubin, LDH and reticulocyte count inside the 24 hour to 28 day window: the donor cells have been destroyed. A negative antiglobulin test does not exclude it, since it is positive in only about 58% of episodes, and a negative screen is expected because the antibody may be consumed or still faint. Hyperhemolysis would show a hemoglobin below the pre-transfusion value with FALLING reticulocytes, and an aplastic crisis gives reticulocytopenia without hemolysis markers.', src: ['rd-coleman', 'rd-nhsn'] },
  { id: 'dhtr-2', topic: 'dhtr', stem: 'The same patient is readmitted 6 months later needing surgery. Her antibody screen is negative and two units crossmatch compatible. The record from the earlier admission shows an eluate containing anti-Jkb. What should the blood bank issue?', choices: ['The crossmatch-compatible units, since the screen is negative', 'Jk(b-) units', 'Washed units of any Kidd phenotype', 'Group O negative units, uncrossmatched', 'Units matched for Rh and K only'], answer: 1, why: 'A historical anti-Jkb must be honoured for life, because Kidd antibodies fade fastest of all: 40% of alloantibodies were undetectable within 2 months. A negative screen and a compatible crossmatch in this patient are exactly the trap that produced the first reaction. Washing removes plasma, not antigen, and Rh and K matching does not cover Kidd.', src: ['rd-coleman', 'rd-shothtr'] },
  { id: 'dhtr-3', topic: 'dhtr', stem: 'A 24-year-old man with sickle cell anemia is transfused 2 units for a painful crisis. His pre-transfusion hemoglobin was 7.8 g/dL (78 g/L) and the post-transfusion value 10.4 g/dL. On day 8 he is in severe pain with a hemoglobin of 5.1 g/dL, reticulocytes 0.9% (baseline 9%), bilirubin 6.2 mg/dL, hemoglobin A 0.4% and a negative antiglobulin test. Which step is most likely to harm him?', choices: ['Starting immunoglobulin and methylprednisolone', 'Transfusing 2 further units of antigen-matched red cells', 'Giving erythropoietin', 'Sending a hemoglobin fraction and a reticulocyte count', 'Discussing eculizumab with the haematology consultant'], answer: 1, why: 'A hemoglobin below the pre-transfusion value with reticulocytopenia is hyperhemolysis, and further red cells feed the process: the published management withholds transfusion unless the anaemia is profound and symptomatic. Immunoglobulin with methylprednisolone is first-line treatment, erythropoietin addresses the suppressed marrow, and eculizumab is a recognised second-line option. Measuring the fractions and the reticulocytes is how the diagnosis is confirmed.', src: ['rd-hyperproto', 'rd-scddhtr'] },
  { id: 'dhtr-4', topic: 'dhtr', stem: 'A 62-year-old man had 3 units after a hip revision 12 days ago. He feels well. The hemoglobin is stable, bilirubin and LDH are normal, and a routine sample before a second operation shows a new anti-E with a negative antiglobulin test. How is this classified?', choices: ['Delayed hemolytic transfusion reaction, possible imputability', 'No reportable event, since he feels well', 'Delayed serologic transfusion reaction', 'Primary alloimmunisation outside any definition', 'Transfusion-associated dyspnea'], answer: 2, why: 'A new alloantibody identified between 24 hours and 28 days with no clinical sign of hemolysis is a delayed serologic reaction by definition. A hemolytic reaction needs laboratory evidence of hemolysis, which is absent here. It is a defined, reportable event even though he is well, and the consequence is practical: every future unit must be E negative.', src: ['rd-nhsn'] },
  { id: 'dhtr-5', topic: 'dhtr', stem: 'A chronically transfused 11-year-old with sickle cell anemia and a palpable spleen has a hemoglobin A of 2.6 g/dL immediately after exchange. Fourteen days later it measures 1.1 g/dL. Total hemoglobin and bilirubin are unchanged. What does this mean?', choices: ['A delayed hemolytic reaction is under way', 'Hyperhemolysis is beginning', 'The clearance is within the expected range', 'The sample was taken from the transfusion line', 'The exchange was less effective than recorded'], answer: 2, why: 'Expected clearance is about 2.5 g/dL per 28 days, so day 14 should sit near 1.35 g/dL, and splenomegaly speeds clearance to about 2.87 g/dL per 28 days, which puts the lower edge of the band near 1.17 g/dL. With an unchanged total hemoglobin and a normal bilirubin there is no hemolysis to explain. Calling this a reaction would start a work-up and withhold transfusion for nothing.', src: ['rd-yee'] },
  { id: 'dhtr-6', topic: 'dhtr', stem: 'Which single policy change reduced severe delayed hemolytic reactions most in sickle cell disease?', choices: ['Washing all red cell units before issue', 'Matching Rh (D, C, E, c, e) and K', 'Using units less than 7 days old', 'Giving a leukoreduced component', 'Premedicating with corticosteroid'], answer: 1, why: 'Severe delayed reactions fell from 11.5 to 16% of patients transfused with ABO and RhD matching alone to 4 to 7% once Rh and K were matched, which is the largest published effect. Washing removes plasma rather than antigens, and storage age, leukoreduction and premedication have no comparable data for delayed hemolysis.', src: ['rd-scddhtr'] },
  { id: 'dhtr-7', topic: 'dhtr', stem: 'A 36-year-old woman with sickle cell disease and a previous hyperhemolysis episode needs urgent surgery with expected blood loss. What is the recommended approach?', choices: ['Proceed with no transfusion under any circumstances', 'Plan extended-matched units with immunoglobulin and methylprednisolone cover', 'Give rituximab and operate the next morning', 'Use autologous blood collected on the day', 'Exchange transfuse the day before'], answer: 1, why: 'A patient with a history of hyperhaemolysis who must be transfused is pre-treated with immunoglobulin and methylprednisolone, and the units are matched for every historical specificity. Refusing transfusion absolutely leaves no plan for surgical bleeding. Rituximab needs weeks to deplete B cells and is for preventing new alloantibodies rather than cover overnight, and an elective exchange adds the same antigen load the patient reacted to.', src: ['rd-hyperproto', 'rd-frpeds'] },
  { id: 'dhtr-8', topic: 'dhtr', stem: 'A 70-year-old woman transfused 2 units 10 days ago now has a hemoglobin that has fallen 2.4 g/dL. Bilirubin and LDH are normal, haptoglobin is normal, the antiglobulin test is negative and the hemoglobin A percentage is unchanged from the post-transfusion value. What explains the fall?', choices: ['A delayed hemolytic reaction with consumed antibody', 'Hyperhemolysis without serologic markers', 'Bleeding', 'A delayed serologic reaction', 'Dilution from intravenous fluids'], answer: 2, why: 'Hemolysis of transfused cells would drop the donor hemoglobin A and raise bilirubin, LDH or both while consuming haptoglobin. With all of those intact and donor hemoglobin still present, the red cells are leaving the circulation whole, which is blood loss. A delayed serologic reaction has no hemoglobin fall at all, and dilution does not account for 2.4 g/dL ten days later.', src: ['rd-coleman', 'rd-yee'] },
];

const F_DHTR: Flashcard[] = [
  { id: 'fc-dhtr-1', topic: 'dhtr', front: 'Delayed hemolytic reaction: window', back: '24 hours to 28 days after the end of transfusion. The old teaching of 3 to 14 days misses both ends.' },
  { id: 'fc-dhtr-2', topic: 'dhtr', front: 'Delayed serologic reaction', back: 'A new alloantibody between 24 hours and 28 days with no clinical sign of hemolysis. Reportable, and it changes every future crossmatch.' },
  { id: 'fc-dhtr-3', topic: 'dhtr', front: 'Hyperhemolysis: the two findings that define it', back: 'A hemoglobin below the pre-transfusion value, and reticulocytes that FALL. Both transfused and autologous cells are destroyed.' },
  { id: 'fc-dhtr-4', topic: 'dhtr', front: 'How often is the antiglobulin test positive in a delayed hemolytic reaction?', back: 'About 58%: 19 of 33 tested episodes. A negative test does not exclude it.' },
  { id: 'fc-dhtr-5', topic: 'dhtr', front: 'Antibody evanescence', back: '40% of alloantibodies are undetectable within 2 months, 56% within 6 months, 64% within a year. Median time to undetectability 5.5 months.' },
  { id: 'fc-dhtr-6', topic: 'dhtr', front: 'Expected hemoglobin A clearance after transfusion', back: 'About 2.5 g/dL per 28 days, roughly 0.09 g/dL a day. Faster with antibodies (2.70) and splenomegaly (2.87), slower after splenectomy (2.46).' },
  { id: 'fc-dhtr-7', topic: 'dhtr', front: 'Commonest antibody in UK delayed reactions', back: 'Anti-Jka. Kidd antibodies lead because they fade fastest and fix complement.' },
  { id: 'fc-dhtr-8', topic: 'dhtr', front: 'Effect of Rh and K matching in sickle cell disease', back: 'Severe delayed reactions fell from 11.5-16% of transfused patients to 4-7%.' },
  { id: 'fc-dhtr-9', topic: 'dhtr', front: 'First-line treatment of hyperhemolysis', back: 'Immunoglobulin 1 g/kg daily for 2 days plus methylprednisolone 500 mg IV for 2 days (children 10 mg/kg, maximum 500 mg), and withhold further transfusion.' },
  { id: 'fc-dhtr-10', topic: 'dhtr', front: 'Second-line options in hyperhemolysis', back: 'Eculizumab 900 mg IV with a second dose at 7 days, or rituximab 375 mg/m2 for 2 to 4 doses a week apart. Erythropoietin 300 units/kg for the suppressed marrow.' },
  { id: 'fc-dhtr-11', topic: 'dhtr', front: 'What to check after every occasional transfusion in a child with sickle cell disease', back: 'Hemoglobin and hemoglobin A within 48 hours, so the baseline exists before a reaction starts.' },
];

const C_DHTR: CaseFile[] = [
  {
    id: 'case-dhtr-1', topic: 'dhtr', title: 'Back ten days after a compatible transfusion',
    setting: 'A 31-year-old woman with sickle cell disease had 2 units of Rh and K matched red cells before a cholecystectomy. The screen was negative and both units crossmatched compatible. Ten days later she comes to the emergency department with back and limb pain, jaundice and tea-coloured urine.',
    steps: [
      {
        prompt: 'The nurse practitioner has written "painful crisis". Which single question changes the plan?',
        data: [
          { label: 'Hemoglobin', value: '6.1 g/dL (61 g/L)', flag: 'low' },
          { label: 'Hemoglobin at discharge', value: '10.2 g/dL (102 g/L)' },
          { label: 'Bilirubin', value: '5.0 mg/dL', flag: 'high' },
        ],
        choices: [
          { text: 'When was she last transfused?', correct: true, feedback: 'Exactly. Pain, jaundice and anaemia ten days after a transfusion is a delayed hemolytic reaction until proved otherwise, and the date is what separates the two diagnoses. The crisis label costs nothing to write and a great deal to act on.' },
          { text: 'Has she taken her hydroxycarbamide?', feedback: 'Worth knowing, but adherence does not produce a 4 g/dL fall in ten days with a rising bilirubin.' },
          { text: 'Is there a fever or a cough?', feedback: 'Infection matters in sickle cell disease, but it does not explain the hemolytic picture and it does not change the first test.' },
          { text: 'What is her baseline hemoglobin?', feedback: 'Useful context, and you have it from the discharge value. It still does not tell you what destroyed the donor cells.' },
        ],
      },
      {
        prompt: 'Which set of tests will establish the diagnosis fastest?',
        choices: [
          { text: 'Hemoglobin fractions, reticulocytes, LDH, haptoglobin, antiglobulin test and a repeat antibody screen with an eluate', correct: true, feedback: 'Right. The fractions show what happened to the donor cells, the reticulocyte count separates a delayed reaction from hyperhemolysis, and the eluate names the antibody when the plasma screen is too faint.' },
          { text: 'Blood cultures, chest radiograph and a sickle solubility test', feedback: 'This is an infection work-up. The solubility test tells you she has sickle haemoglobin, which is already known.' },
          { text: 'Repeat crossmatch of the original two units', feedback: 'The units are long since transfused and the original crossmatch was compatible. It is the antibody that has changed, not the unit.' },
          { text: 'Bone marrow aspirate and parvovirus serology', feedback: 'Reasonable for isolated reticulocytopenia, but the bilirubin here points to destruction, not to failed production.' },
        ],
      },
      {
        prompt: 'Results are back. Which course does this fit?',
        data: [
          { label: 'Hemoglobin A', value: '0.8% (32% at discharge)', flag: 'low' },
          { label: 'Reticulocytes', value: '16%', flag: 'high' },
          { label: 'LDH', value: '1120 U/L', flag: 'high' },
          { label: 'Antiglobulin test', value: 'Positive, IgG 1+' },
          { label: 'Eluate', value: 'Anti-Jka' },
          { label: 'Plasma antibody screen', value: 'Negative' },
        ],
        choices: [
          { text: 'A delayed hemolytic reaction from an anamnestic anti-Jka', correct: true, feedback: 'Yes. The hemoglobin stays above the pre-transfusion value, the reticulocytes have risen, and the eluate names an antibody the plasma screen cannot see. The Kidd antibody was there years ago and faded.' },
          { text: 'Hyperhemolysis, because the hemoglobin is 6.1 g/dL', feedback: 'Check it against the pre-transfusion value, not the discharge value, and look at the reticulocytes: 16% is a marrow responding, not a marrow suppressed.' },
          { text: 'Autoimmune hemolytic anemia', feedback: 'The eluate contains a single alloantibody specificity, not a panreactive autoantibody, and the trigger is a transfusion ten days ago.' },
          { text: 'A delayed serologic reaction', feedback: 'That label needs the ABSENCE of hemolysis. The LDH, bilirubin and reticulocytes say otherwise.' },
        ],
      },
      {
        prompt: 'She recovers with supportive care. What goes into the record, and what does the laboratory do next time?',
        choices: [
          { text: 'Record anti-Jka permanently and issue Jk(b+ or -) but always Jk(a-) units for life, whatever the screen shows', correct: true, feedback: 'Right. Kidd antibodies fade first: 40% of alloantibodies are gone within 2 months, so the next screen will be clean and the next crossmatch compatible. The historical record is what protects her.' },
          { text: 'Record it, and recheck in 6 months; if negative she needs no special units', feedback: 'This is the mechanism of the next reaction. Evanescence is expected, not reassuring.' },
          { text: 'Switch her to washed units', feedback: 'Washing removes plasma. The antigen that she reacted to is on the red cell membrane.' },
          { text: 'Give rituximab now to clear the antibody', feedback: 'Rituximab is for preventing new antibodies in a patient who must be transfused again, not for erasing one that already exists.' },
        ],
      },
      {
        prompt: 'A colleague asks why the crossmatch was compatible before the first transfusion. What is the one-sentence answer?',
        choices: [
          { text: 'The antibody had faded below the detection limit, and the unit was genuinely compatible on the day', correct: true, feedback: 'That is the whole lesson of this topic. The test was not wrong; the test cannot see an antibody that is not there yet, and the memory response rebuilt it in about a week.' },
          { text: 'The crossmatch was performed immediate spin only', feedback: 'An immediate spin crossmatch does miss IgG antibodies, but it is not used when there is any antibody history, and it would not explain a negative screen as well.' },
          { text: 'The unit was from a donor with a weak Jka antigen', feedback: 'Kidd antigens are not graded like weak D in this way, and a weak antigen would not have produced severe hemolysis.' },
          { text: 'The sample was more than 3 days old', feedback: 'Sample age limits exist for exactly this reason, but a fresh sample would have been negative too.' },
        ],
      },
    ],
    takeaway: 'A compatible crossmatch certifies today, not history. In a patient who has been transfused before, the antibody record outranks the antibody screen, and an eluate finds what the plasma screen has lost.',
    src: ['rd-coleman', 'rd-shothtr', 'rd-nhsn'],
  },
  {
    id: 'case-dhtr-2', topic: 'dhtr', title: 'A 9-year-old whose hemoglobin keeps falling',
    setting: 'A 9-year-old boy with sickle cell anaemia, weight 28 kg, received 2 units of extended-matched red cells for acute chest syndrome. His pre-transfusion hemoglobin was 6.9 g/dL (69 g/L) and the post-transfusion value 9.8 g/dL. He comes back on day 7 pale, jaundiced and in pain.',
    steps: [
      {
        prompt: 'The first blood count is back. Which number is the alarm?',
        data: [
          { label: 'Hemoglobin', value: '5.6 g/dL (56 g/L)', flag: 'low' },
          { label: 'Reticulocytes', value: '1.1% (baseline 11%)', flag: 'low' },
          { label: 'Bilirubin', value: '7.4 mg/dL', flag: 'high' },
          { label: 'Hemoglobin S', value: '94% (was 41%)', flag: 'high' },
        ],
        choices: [
          { text: 'The reticulocyte count, because it has fallen during active hemolysis', correct: true, feedback: 'Right. Every other hemolysis raises the reticulocyte count. A fall during brisk hemolysis, with a hemoglobin below the pre-transfusion value, is hyperhemolysis.' },
          { text: 'The bilirubin, because 7.4 mg/dL is the highest value', feedback: 'It confirms hemolysis but does not tell you which kind. The reticulocyte direction does.' },
          { text: 'The hemoglobin S percentage, because it proves the donor cells are gone', feedback: 'It does show the donor cells have gone, which happens in an ordinary delayed reaction too. It is the reticulocytopenia that marks this one out.' },
          { text: 'The hemoglobin, because 5.6 g/dL needs transfusion', feedback: 'That is the reflex this case is built to stop. The value is below his pre-transfusion 6.9 g/dL, which is the signature of hyperhemolysis.' },
        ],
      },
      {
        prompt: 'The antiglobulin test is negative and no new alloantibody is found. What now?',
        choices: [
          { text: 'Nothing changes: the acute form typically has a negative test and no antibody', correct: true, feedback: 'Correct. The acute form is characterised by a negative antiglobulin test and the absence of alloantibodies; the delayed form has both. Waiting for serology before treating costs blood the child cannot spare.' },
          { text: 'The diagnosis is excluded; look for infection', feedback: 'Serology does not exclude it. Reticulocytopenia with a hemoglobin below the pre-transfusion value is the diagnosis.' },
          { text: 'Repeat the panel with enzyme techniques before treating', feedback: 'Send it by all means, but it will not arrive in time and a negative result would not change the management.' },
          { text: 'Assume a laboratory error and recross the units', feedback: 'The units are gone. There is nothing to re-crossmatch.' },
        ],
      },
      {
        prompt: 'What do you start, at what dose for 28 kg?',
        choices: [
          { text: 'Immunoglobulin 1 g/kg daily for 2 days and methylprednisolone 10 mg/kg IV for 2 days', correct: true, feedback: 'Right: 28 g of immunoglobulin a day for 2 days, and 280 mg of methylprednisolone a day, below the 500 mg paediatric ceiling. Erythropoietin 300 units/kg addresses the suppressed marrow.' },
          { text: 'Two further units of extended-matched red cells', feedback: 'This is the step that kills in hyperhemolysis. Further transfusion is withheld unless the anaemia is profound and symptomatic, and the published series holds out until the hemoglobin is under 3 g/dL with shock.' },
          { text: 'Exchange transfusion to remove the antibody', feedback: 'There is no demonstrable antibody to remove, and an exchange delivers the largest red cell load of all.' },
          { text: 'Prednisolone 2 mg/kg orally and observe', feedback: 'Underdosed and too slow. The protocol uses intravenous methylprednisolone with immunoglobulin from the start.' },
        ],
      },
      {
        prompt: 'By day 11 the hemoglobin is 4.4 g/dL, he is tachycardic at rest and the reticulocytes are still 1.4%. Hemolysis markers remain high. What next?',
        data: [
          { label: 'Hemoglobin', value: '4.4 g/dL (44 g/L)', flag: 'low' },
          { label: 'Heart rate', value: '148/min', flag: 'high' },
          { label: 'LDH', value: '2400 U/L', flag: 'high' },
        ],
        choices: [
          { text: 'Discuss eculizumab with the consultant and keep transfusion for profound symptomatic anaemia', correct: true, feedback: 'Right. Eculizumab 900 mg was given on days 8 and 14 in the published case and is the recognised second line when hemolysis continues; any transfusion decision goes through the consultant and is made for symptoms, not for a number.' },
          { text: 'Transfuse 10 mL/kg now, since 4.4 g/dL is unsafe', feedback: 'It is a hard call, and the protocol allows transfusion for profound symptomatic anaemia after consultant discussion, but giving it reflexively without that discussion and without eculizumab cover risks another round of destruction.' },
          { text: 'Start a second course of immunoglobulin alone', feedback: 'Repeating what has not worked wastes days. Escalate.' },
          { text: 'Stop the erythropoietin, as it is driving the hemolysis', feedback: 'Erythropoietin supports the suppressed marrow and is part of the protocol. It does not cause hemolysis.' },
        ],
      },
      {
        prompt: 'He recovers. What is written for the next transfusion, years from now?',
        choices: [
          { text: 'Previous hyperhaemolysis: pre-treat with immunoglobulin and methylprednisolone, match every historical specificity, and transfuse only when necessary', correct: true, feedback: 'That is the record that protects him. Hyperhaemolysis recurs, and the next team will not reconstruct this admission from a clean antibody screen.' },
          { text: 'Nothing special: the episode had no antibody, so there is nothing to record', feedback: 'The absence of an antibody is exactly why the note matters. The laboratory has no way to find this in its own data.' },
          { text: 'Never transfuse again under any circumstances', feedback: 'Too absolute, and it leaves no plan for surgery or acute chest syndrome. The protocol provides for a covered transfusion.' },
          { text: 'Give irradiated units in future', feedback: 'Irradiation prevents TA-GVHD. It has nothing to do with hyperhemolysis.' },
        ],
      },
    ],
    takeaway: 'In a child with sickle cell disease, compare the hemoglobin with the PRE-transfusion value and read the direction of the reticulocyte count. Falling reticulocytes with brisk hemolysis is hyperhemolysis, serology is often silent, and more blood is the wrong answer.',
    src: ['rd-hyperproto', 'rd-hhsrev', 'rd-scddhtr', 'rd-frpeds'],
  },
];

/* ═══════════════ topic 3: TA-GVHD, purpura and iron ═══════════════ */

const OTHER: Topic = {
  id: 'delayed-other', name: 'TA-GVHD, purpura and iron', short: 'GVHD/PTP', pillar: 'reactions', hue: 45, icon: 'Skull',
  oneLiner: 'Three late complications: one you prevent in the irradiator, one you treat with immunoglobulin, one you count in milligrams.',
  bigIdeas: [
    'TA-GVHD needs viable donor lymphocytes that the recipient cannot see as foreign. A one-way HLA match does that in a perfectly normal immune system, which is why directed donations from relatives are irradiated.',
    'Over 90% of reported TA-GVHD cases died. Treatment does not work, so the entire subject is prevention: the right component, irradiated, every time.',
    'Leukoreduction is not irradiation. Reported cases include leukoreduced components.',
    'Post-transfusion purpura destroys the patient own platelets, 5 to 12 days after a platelet-containing component, and responds to immunoglobulin in about 90% of cases.',
    'Iron arrives at about 250 mg a unit and has no way out. The count starts at the first transfusion, not at the first symptom.',
  ],
  tools: ['delayed-table', 'gvhd-match', 'ptp-or-not', 'iron-count'],
  facts: [
    {
      title: 'Terms: TA-GVHD and the one-way match',
      body: '- Transfusion-associated graft-versus-host disease: engraftment of viable donor T lymphocytes, which then attack recipient skin, gut, liver and marrow.\n- One-way HLA match: no donor HLA antigen is foreign to the recipient, while recipient antigens are still foreign to the donor. Written D = 0 in the systematic review. The recipient therefore does not clear the donor lymphocytes, and the donor lymphocytes still have a target.\n- Chimerism: donor cells persisting in the recipient. Detecting donor DNA or donor HLA in recipient blood or skin is how the diagnosis is confirmed.\n- Transfusion-related immunomodulation: the poorly defined immune effects of allogeneic transfusion, distinct from engraftment.',
      src: ['rd-kopolovic', 'rd-gvhdrev'],
    },
    {
      title: 'What has to be true for lymphocytes to engraft',
      body: 'Three things: the component contains viable T lymphocytes (any cellular component does, and leukoreduction does not remove them all); the lymphocytes meet a recipient that will not destroy them, either because the recipient is severely immunodeficient OR because of a one-way match; and they find a foreign target. Both routes end in the same disease. The Circular names both: recipients with severe cellular immunodeficiency, and immunologically normal recipients who are heterozygous for a tissue antigen haplotype for which the donor is homozygous.',
      src: ['rd-circular', 'rd-kopolovic'],
    },
    {
      title: 'What the 348 reported cases showed',
      body: '- Criteria for irradiation were met in 48.9% of cases (34.5% immune-compromised, 14.4% related donor), and components were NOT irradiated in 97.6% of those.\n- Components were typically whole blood and red cells; storage was 10 days or less in 94%.\n- 23 cases (6.6%) involved a leukoreduced component.\n- Of 84 cases with HLA data, 60 (71%) were one-way matches at class I or class II, and these were commoner in recipients with no classic indication for irradiation.\nThe authors conclude that the data "challenge the historic emphasis on host immune defects": the dominant mechanism in both immunocompetent and immunocompromised hosts is donor lymphocytes the recipient cannot see as foreign.',
      src: ['rd-kopolovic'],
    },
    {
      title: 'The course and the diagnosis',
      body: 'The window is 2 days to 6 weeks after transfusion; most reported cases declare on day 5 to 10. Fever comes first, then a maculopapular rash on the trunk that spreads to the limbs, palms and soles, then watery diarrhoea and a cholestatic rise in liver enzymes. The giveaway is PANCYTOPENIA: the donor lymphocytes attack the recipient marrow. That is what separates it from graft-versus-host disease after a stem cell transplant, where the graft spares the marrow it came to replace. Confirm with a skin biopsy and by showing donor cells or donor HLA in the recipient.',
      src: ['rd-nhsn', 'rd-gvhdrev'],
    },
    {
      title: 'Why prevention is the whole subject',
      body: 'Mortality is over 90%: survival was 8% across the 348 reported cases, from marrow failure and overwhelming infection. No treatment is reliable. Every irradiation indication is therefore a prevention decision made before the component leaves the laboratory, and the usual reason a case happens is that nobody asked.',
      src: ['rd-kopolovic', 'rd-gvhdrev', 'rd-circular'],
    },
    {
      title: 'Irradiation: dose, shelf life and who needs it',
      body: '- United States: 2500 cGy (25 Gy) to the central portion of the container, with at least 1500 cGy (15 Gy) at any other point. Irradiated red cells expire 28 days after irradiation or at the original outdate, whichever is sooner.\n- United Kingdom and Australia: a minimum of 25 Gy to every part with no part above 50 Gy; Australian irradiated red cells expire 14 days after irradiation, platelets at their normal 7-day expiry.\n- Mandatory regardless of immune status: cellular components from a blood relative, and from an HLA-matched or HLA-selected donor.\n- Also: intrauterine transfusion, neonatal exchange, small-volume transfusion after an intrauterine transfusion, severe congenital T-cell immunodeficiency, Hodgkin lymphoma, purine analogues, bendamustine, alemtuzumab, anti-thymocyte globulin, allogeneic and autologous stem cell transplant, and CAR-T therapy.',
      src: ['rd-fdairrad', 'rd-lifeblood'],
      varies: true,
    },
    {
      title: 'What does NOT prevent it',
      body: '- Leukoreduction. It reduces the lymphocyte dose but reported cases include leukoreduced components, so it is not a substitute.\n- A young, healthy donor. Half of reported cases had no classic risk factor.\n- A normal immune system, when the donor is homozygous for a haplotype the recipient carries.\nPathogen reduction does inactivate T cells and replaces irradiation for treated platelets and plasma in several countries, but the human comparison with gamma irradiation has not been done: the evidence is preclinical.',
      src: ['rd-kopolovic', 'rd-gvhdrev'],
    },
    {
      title: 'Post-transfusion purpura: the definition',
      body: 'Severe thrombocytopenia 5 to 12 days after a platelet-containing component in a patient with a platelet antibody. The NHSN case definition is definitive when an anti-HPA antibody is present AND the count falls below 20% of the pre-transfusion value, and probable at a fall to 20 to 80%. Counts are usually under 10 x 10^9/L (10 000/microlitre). Incidence is reported from 1 in 24 000 to 1 in 50 000 to 100 000 transfusions. Almost every patient has been pregnant or transfused before: 44 of 45 reported UK cases had been pregnant.',
      src: ['rd-nhsn', 'rd-ptp'],
    },
    {
      title: 'The paradox of post-transfusion purpura',
      body: 'The antibody is usually anti-HPA-1a, made by someone who is HPA-1b/1b, a genotype found in about 2% of white people. Among 83 sera from suspected cases, HPA-1a antibodies were present alone in 23% and with other specificities in a further 9.6%. The puzzle is why the patient own antigen-negative platelets are destroyed. Three explanations are proposed: immune complexes, passive coating of autologous platelets with soluble HPA-1a, and a transient platelet autoantibody. The autoantibody theory has the most support, and none is proved.',
      src: ['rd-ptp'],
    },
    {
      title: 'Treating post-transfusion purpura',
      body: '- Immunoglobulin 400 to 500 mg/kg/day for 1 to 10 days, or 1 to 2 g/kg/day for 2 to 5 days. About 90% respond, often within 2 days.\n- Plasma exchange was the first effective treatment and remains the option for a case that does not respond.\n- Corticosteroids are commonly given and their benefit is unproved.\n- Platelet transfusion is rarely effective even when the units lack the antigen; keep it for life-threatening bleeding.\n- Fatality is 10 to 20%, mostly intracranial haemorrhage.\n- Later components should ideally be HPA-compatible; washed or autologous red cells are alternatives. Recurrence after a subsequent transfusion is uncommon.',
      src: ['rd-ptp'],
    },
    {
      title: 'Iron: the arithmetic',
      body: 'Each red cell transfusion delivers about 250 mg of iron and the body has no route to excrete it. In a patient who began transfusion later in life, liver iron is first measured after about 12 transfusions; chelation starts when the liver iron concentration rises above about 7 mg/g dry weight, with a target band of 3 to 7. Serum ferritin is useful for following a trend, not as the threshold that starts treatment: magnetic resonance measurement of liver and cardiac iron decides that. Chelation drugs and their monitoring belong to the special patients topic.',
      src: ['rd-circular', 'rd-tif'],
    },
    {
      title: 'Iron in a child',
      body: 'Children are dosed in mL/kg, so the iron has to be converted. The published figure is per unit, 250 mg; a standard additive-solution unit is about 300 mL, which gives roughly 0.83 mg of iron per mL of component. A 15 mL/kg dose therefore carries about 12.5 mg/kg of iron. That per-mL figure is arithmetic from the per-unit value and the app says so wherever it appears. A chronically transfused child on 12 to 16 top-ups a year passes the point where liver iron needs measuring within the first year or two.',
      src: ['rd-circular', 'rd-tif'],
    },
    {
      title: 'The other late effects, in one place',
      body: '- Hypothermia: rapid infusion of a large volume of cold blood depresses body temperature. A warmer, not a slower transfusion, is the answer when the patient is bleeding.\n- Alloimmunisation: the commonest long-term consequence of transfusion, worked through in the antigen and panel topics.\n- Residual infectious risk after donor testing belongs to the donor and hemovigilance topic.\n- Transfusion-related immunomodulation is a hypothesis with inconsistent clinical trial support, not an established reaction with criteria.',
      src: ['rd-circular'],
    },
    {
      title: 'The whole delayed timetable',
      body: '- Within 6 h: TRALI.\n- Within 12 h: TACO.\n- Within 24 h: transfusion-associated dyspnea, acute haemolysis.\n- 24 h to 28 days: delayed haemolytic and delayed serologic reactions.\n- 2 days to 6 weeks: TA-GVHD.\n- 5 to 12 days: post-transfusion purpura.\n- Cumulative, no window: iron.\nWhen a patient deteriorates after a transfusion, the day number removes most of the list before any test is sent.',
      src: ['rd-nhsn'],
    },
  ],
  traps: [
    'Treating leukoreduction as irradiation. Reported cases include leukoreduced components.',
    'Accepting a directed donation from a parent or sibling without irradiation because the recipient is immunocompetent. That is precisely the one-way match setting.',
    'Forgetting that HLA-matched or HLA-selected platelets must be irradiated.',
    'Calling pancytopenia after transfusion marrow suppression from chemotherapy without asking about rash, diarrhoea and liver enzymes within the 2 day to 6 week window.',
    'Transfusing platelets to raise the count in post-transfusion purpura. They are rarely effective; immunoglobulin is the treatment.',
    'Waiting for ferritin to cross a threshold before counting iron. The count starts with the first unit, and ferritin only follows the trend.',
  ],
};

const Q_OTHER: Question[] = [
  { id: 'delayed-other-1', topic: 'delayed-other', stem: 'A fit 35-year-old man with no immune defect receives a directed red cell donation from his father before elective surgery. The unit was leukoreduced but not irradiated. Twelve days later he has fever, a rash on the palms and soles, diarrhoea, raised liver enzymes and a white count of 0.6 x 10^9/L. What is the mechanism?', choices: ['Drug reaction with eosinophilia', 'A one-way HLA match allowing donor lymphocytes to engraft', 'Viral enteritis with marrow suppression', 'Post-transfusion purpura with an atypical course', 'An anamnestic antibody destroying marrow precursors'], answer: 1, why: 'A father is homozygous for the haplotype he passed on in about one in a few hundred donations, and if every donor antigen is already in the recipient, a normal immune system will not clear the donor lymphocytes while they still have a target. Leukoreduction does not prevent it: 23 of 348 reported cases involved a leukoreduced component. Purpura affects platelets alone and never causes rash, diarrhoea and hepatitis.', src: ['rd-kopolovic', 'rd-circular'] },
  { id: 'delayed-other-2', topic: 'delayed-other', stem: 'Which single feature best separates TA-GVHD from graft-versus-host disease after an allogeneic stem cell transplant?', choices: ['The maculopapular rash', 'Watery diarrhoea', 'Pancytopenia', 'Cholestatic liver enzymes', 'Fever at onset'], answer: 2, why: 'Skin, gut, liver and fever are shared, but TA-GVHD destroys the recipient marrow and produces pancytopenia, whereas a transplant graft spares the marrow it came to replace. That is also why the mortality is over 90%: the patient dies of marrow failure and infection.', src: ['rd-gvhdrev', 'rd-kopolovic'] },
  { id: 'delayed-other-3', topic: 'delayed-other', stem: 'A blood bank in the United States is validating its irradiator. What dose specification should the procedure contain?', choices: ['15 Gy to the central portion and 25 Gy minimum elsewhere', '25 Gy to the central portion, with at least 15 Gy at any other point', '50 Gy to every part of the component', '25 Gy to every part, with a maximum of 15 Gy', '5 Gy, repeated on each of 5 days'], answer: 1, why: 'The FDA memorandum specifies 2500 cGy targeted to the central portion of the container with 1500 cGy as the minimum dose at any other point. The United Kingdom and Australia specify it the other way round, a minimum of 25 Gy to every part with no part above 50 Gy, which is why the two systems sound similar but are not identical. A total of 5 Gy is too low to stop lymphocyte proliferation.', src: ['rd-fdairrad', 'rd-lifeblood'] },
  { id: 'delayed-other-4', topic: 'delayed-other', stem: 'A 64-year-old woman with four previous pregnancies had 2 units of red cells after a hip replacement. On day 8 she has widespread purpura and epistaxis. The platelet count is 6 x 10^9/L, down from 240 before surgery. Heparin was stopped on day 2 and no new drug has been started. What is the first treatment?', choices: ['Intravenous immunoglobulin', 'HPA-1a negative platelet transfusion', 'High-dose corticosteroid alone', 'Plasma exchange', 'Romiplostim'], answer: 0, why: 'This is post-transfusion purpura: a fall to under 20% of the pre-transfusion count 8 days after a platelet-containing component in a previously pregnant woman. Immunoglobulin is first-line, with about 90% responding, often within 2 days. Platelets are rarely effective even when antigen negative, plasma exchange is the option when immunoglobulin fails, steroid benefit is unproved, and a thrombopoietin agonist does nothing against an immune destruction over days.', src: ['rd-ptp', 'rd-nhsn'] },
  { id: 'delayed-other-5', topic: 'delayed-other', stem: 'A 48-year-old man with myelofibrosis has had 28 units of red cells over two years. He asks what that means for his iron. What is the best answer with numbers?', choices: ['Iron is only a problem above 100 units transfused', 'About 7 g of iron has been delivered, with no route of excretion', 'Ferritin must exceed 2500 ng/mL before iron matters', 'Iron accumulates only when the transfusions are given weekly', 'The spleen stores the excess harmlessly in myelofibrosis'], answer: 1, why: 'At about 250 mg of iron a unit, 28 units is roughly 7000 mg, and there is no physiological route out of the body. Liver iron is first measured after about 12 transfusions in a patient who began transfusion later in life, so he is well past that point. Ferritin follows a trend rather than setting a threshold, and the rate of transfusion changes the speed of loading, not whether it happens.', src: ['rd-circular', 'rd-tif'] },
  { id: 'delayed-other-6', topic: 'delayed-other', stem: 'A haematology unit switches to pathogen-reduced platelets and proposes to stop irradiating them. What is the honest position?', choices: ['Pathogen reduction is proved superior to irradiation in patients', 'It inactivates T cells, and several countries accept it, but the human comparison with irradiation has not been done', 'Pathogen reduction has no effect on lymphocytes', 'Irradiation after pathogen reduction is required everywhere', 'Only plasma, never platelets, may be substituted this way'], answer: 1, why: 'Pathogen reduction inactivates T cells, and treated platelets and plasma replace irradiated components in several countries, so the practice is real. What is missing is adequate human data comparing it with gamma irradiation, and the supporting studies are preclinical. Saying it has no effect on lymphocytes or that it is proved superior both overstate what is known.', src: ['rd-gvhdrev'] },
  { id: 'delayed-other-7', topic: 'delayed-other', stem: 'A 7 kg infant on a chronic transfusion programme receives 15 mL/kg of red cells every four weeks. How much iron does each transfusion deliver, and what follows?', choices: ['About 2 mg/kg; no monitoring is needed before adulthood', 'About 12.5 mg/kg; liver iron will need measuring within a year or two', 'About 50 mg/kg; chelation should start immediately', 'Iron cannot be estimated from a mL/kg dose', 'About 250 mg/kg, the figure for an adult unit'], answer: 1, why: 'A unit carries about 250 mg of iron in roughly 300 mL, which is about 0.83 mg per mL, so 15 mL/kg delivers about 12.5 mg/kg. Thirteen transfusions a year passes the point at which liver iron is first measured, which is about 12 transfusions. Starting chelation immediately would precede any measurement, and the 250 mg figure is per unit, not per kilogram.', src: ['rd-circular', 'rd-tif'] },
  { id: 'delayed-other-8', topic: 'delayed-other', stem: 'A patient develops fever, rash and diarrhoea on day 24 after their last transfusion. Which reactions remain possible on that day?', choices: ['TACO and transfusion-associated dyspnea', 'TA-GVHD and a delayed haemolytic or serologic reaction', 'Post-transfusion purpura and TRALI', 'Only an acute haemolytic reaction', 'None: all windows have closed by day 21'], answer: 1, why: 'The TA-GVHD window runs from 2 days to 6 weeks and the delayed haemolytic and serologic windows run from 24 hours to 28 days, so both are open on day 24. TRALI closes at 6 hours, TACO at 12 hours and dyspnea at 24 hours, and the purpura window closes on day 12. Reading the day number first removes most of the differential before any test is sent.', src: ['rd-nhsn'] },
];

const F_OTHER: Flashcard[] = [
  { id: 'fc-delayed-other-1', topic: 'delayed-other', front: 'One-way HLA match (D = 0)', back: 'No donor HLA antigen is foreign to the recipient, while recipient antigens are still foreign to the donor. The recipient cannot clear the donor lymphocytes, and they have a target.' },
  { id: 'fc-delayed-other-2', topic: 'delayed-other', front: 'TA-GVHD window and mortality', back: '2 days to 6 weeks, most on day 5 to 10. Mortality over 90%; survival was 8% across 348 reported cases.' },
  { id: 'fc-delayed-other-3', topic: 'delayed-other', front: 'The feature that separates TA-GVHD from transplant GVHD', back: 'Pancytopenia. The donor lymphocytes attack the recipient marrow; a stem cell graft spares the marrow it replaced.' },
  { id: 'fc-delayed-other-4', topic: 'delayed-other', front: 'US irradiation dose and expiry', back: '25 Gy to the central portion of the container, at least 15 Gy anywhere else. Red cells expire 28 days after irradiation or at the original outdate, whichever is sooner.' },
  { id: 'fc-delayed-other-5', topic: 'delayed-other', front: 'Two indications for irradiation that do not depend on the recipient', back: 'Cellular components from a blood relative, and from an HLA-matched or HLA-selected donor.' },
  { id: 'fc-delayed-other-6', topic: 'delayed-other', front: 'Does leukoreduction prevent TA-GVHD?', back: 'No. 23 of 348 reported cases (6.6%) involved a leukoreduced component.' },
  { id: 'fc-delayed-other-7', topic: 'delayed-other', front: 'Post-transfusion purpura: timing and case definition', back: '5 to 12 days after a platelet-containing component. Definitive needs an anti-HPA antibody plus a fall below 20% of the pre-transfusion count; 20 to 80% is probable.' },
  { id: 'fc-delayed-other-8', topic: 'delayed-other', front: 'Which antibody and which genotype in purpura?', back: 'Usually anti-HPA-1a in an HPA-1b/1b person, a genotype found in about 2% of white people. Almost all patients have been pregnant or transfused.' },
  { id: 'fc-delayed-other-9', topic: 'delayed-other', front: 'First-line treatment of post-transfusion purpura', back: 'Immunoglobulin 400 to 500 mg/kg/day for 1 to 10 days, or 1 to 2 g/kg/day for 2 to 5 days: about 90% respond, often within 2 days. Fatality 10 to 20%, mostly intracranial haemorrhage.' },
  { id: 'fc-delayed-other-10', topic: 'delayed-other', front: 'Iron per red cell unit', back: 'About 250 mg, with no route of excretion. Liver iron is first measured after about 12 transfusions; chelation starts above about 7 mg/g dry weight.' },
  { id: 'fc-delayed-other-11', topic: 'delayed-other', front: 'The delayed timetable in one line', back: 'TRALI 6 h, TACO 12 h, dyspnea and acute haemolysis 24 h, delayed haemolytic and serologic 24 h to 28 days, TA-GVHD 2 days to 6 weeks, purpura 5 to 12 days, iron cumulative.' },
];

const C_OTHER: CaseFile[] = [
  {
    id: 'case-delayed-other-1', topic: 'delayed-other', title: 'The grandmother who donated for her grandson',
    setting: 'A 4-year-old boy weighing 16 kg is listed for craniofacial surgery. His family asks to donate, and his grandmother is group O and keen. The unit will be collected three days before the operation.',
    steps: [
      {
        prompt: 'The surgeon asks whether a directed family donation is safe. What do you say?',
        choices: [
          { text: 'It can be used, but a cellular component from a blood relative must be irradiated', correct: true, feedback: 'Right. A relative may be homozygous for a haplotype the child carries, which is a one-way match, and the child immune system will then not clear the donor lymphocytes. Irradiation is mandatory whatever the recipient immune status.' },
          { text: 'It is safer than a volunteer unit, because the family is known', feedback: 'A common belief and the opposite of the truth for this reaction. Related donors accounted for 14.4% of the 348 reported cases.' },
          { text: 'It is safe if the unit is leukoreduced', feedback: 'Leukoreduction does not prevent TA-GVHD. Reported cases include leukoreduced components.' },
          { text: 'Family donation is never permitted', feedback: 'Too absolute. It is permitted with irradiation, and some services discourage it for other reasons, but the rule to know is the irradiation one.' },
        ],
      },
      {
        prompt: 'The unit is irradiated at 25 Gy to the central portion with 15 Gy minimum elsewhere. What changes about the unit?',
        choices: [
          { text: 'The expiry shortens to 28 days from irradiation, or the original outdate if sooner', correct: true, feedback: 'Correct in the United States. Irradiation damages the membrane and potassium leaks, so the shelf life is cut. Australia and the UK cut it to 14 days from irradiation.' },
          { text: 'Nothing: irradiation does not affect storage', feedback: 'It does. The red cells leak potassium and the shelf life is shortened.' },
          { text: 'The unit must now also be washed', feedback: 'Washing is a separate decision, considered for a large volume or rapid transfusion in a small child because of the potassium, not an automatic consequence.' },
          { text: 'The unit becomes CMV safe and can be given to any neonate', feedback: 'Irradiation does not inactivate cytomegalovirus. Leukoreduction and donor testing address that, and the components topic covers it.' },
        ],
      },
      {
        prompt: 'The operation goes ahead. Eleven days later the boy has a fever of 39 °C, a rash that started on the trunk and now involves his palms, and watery diarrhoea. What do you check first?',
        data: [
          { label: 'White cell count', value: '0.9 x 10^9/L', flag: 'low' },
          { label: 'Platelets', value: '22 x 10^9/L', flag: 'low' },
          { label: 'Hemoglobin', value: '7.4 g/dL (74 g/L)', flag: 'low' },
          { label: 'ALT', value: '310 U/L', flag: 'high' },
        ],
        choices: [
          { text: 'Confirm which components he actually received and whether every one was irradiated', correct: true, feedback: 'Right. Pancytopenia with fever, rash and diarrhoea in the 2 day to 6 weeks window is TA-GVHD, and the first thing to establish is whether an unirradiated cellular component slipped through: intraoperative platelets or a second red cell unit from stock.' },
          { text: 'Start broad-spectrum antibiotics and nothing else', feedback: 'Give the antibiotics, but stopping there misses a diagnosis with over 90% mortality and a clear preventable cause to find for the next patient.' },
          { text: 'Send a drug reaction screen', feedback: 'Reasonable differential, but a drug reaction does not usually destroy the marrow, and the transfusion history is the lead here.' },
          { text: 'Assume viral gastroenteritis and rehydrate', feedback: 'Enteritis does not explain pancytopenia with a cholestatic hepatitis.' },
        ],
      },
      {
        prompt: 'A skin biopsy is consistent and donor HLA is found in his blood. The family asks about treatment.',
        choices: [
          { text: 'Supportive care and immunosuppression are tried, but survival across 348 reported cases was 8%', correct: true, feedback: 'That is the honest answer. No treatment is reliable, which is exactly why the irradiation rule exists and why this case is a serious incident to investigate.' },
          { text: 'A stem cell transplant cures it in most children', feedback: 'It has been attempted, but there is no evidence base supporting cure in most children, and marrow failure with infection usually wins first.' },
          { text: 'High-dose steroid reverses it within days', feedback: 'Steroids are given and do not reliably work. Presenting them as curative misleads the family.' },
          { text: 'Stopping all further transfusion will allow recovery', feedback: 'The donor lymphocytes have already engrafted. Withholding components does not undo it, and he needs support.' },
        ],
      },
    ],
    takeaway: 'A relative donation is the highest-risk cellular component there is for TA-GVHD, and irradiation is mandatory whatever the recipient immune status. Pancytopenia with fever, rash and diarrhoea 2 days to 6 weeks after transfusion is the diagnosis, and the treatment is prevention.',
    src: ['rd-kopolovic', 'rd-circular', 'rd-fdairrad', 'rd-lifeblood'],
  },
  {
    id: 'case-delayed-other-2', topic: 'delayed-other', title: 'Purpura on day 8 after a hip replacement',
    setting: 'A 66-year-old woman, para 4, had 2 units of red cells during a hip replacement. She went home on day 4. On day 8 she returns with bruising over both legs, blood blisters in her mouth and a nosebleed that will not settle.',
    steps: [
      {
        prompt: 'Which piece of information most narrows the diagnosis?',
        data: [
          { label: 'Platelets today', value: '5 x 10^9/L', flag: 'low' },
          { label: 'Platelets before surgery', value: '245 x 10^9/L' },
          { label: 'Heparin', value: 'Prophylactic, stopped day 4' },
          { label: 'New medicines', value: 'None since discharge' },
        ],
        choices: [
          { text: 'The count is 2% of the pre-transfusion value, 8 days after a transfusion', correct: true, feedback: 'Right. The ratio to the pre-transfusion count and the day number are the two numbers the case definition is built from: a fall below 20% with an anti-HPA antibody is definitive purpura, and the window is 5 to 12 days.' },
          { text: 'She is 66 years old', feedback: 'Age is not in any of these definitions. Previous pregnancy is the relevant history, and she has four.' },
          { text: 'The heparin was prophylactic rather than therapeutic', feedback: 'The dose does not matter for heparin-induced thrombocytopenia; the timing does, and it has to stay in the differential.' },
          { text: 'There is no splenomegaly', feedback: 'Useful for excluding sequestration but a long way from narrowing this to one diagnosis.' },
        ],
      },
      {
        prompt: 'Heparin was given from day 0 to day 4, which puts today inside the HIT window too. How do you separate them?',
        choices: [
          { text: 'HIT is prothrombotic with a fall usually to 30 to 60 x 10^9/L; a count of 5 with mucosal bleeding fits purpura, and both antibodies can be tested', correct: true, feedback: 'Right. The pattern of the fall and the bleeding phenotype point one way, and the laboratory settles it: send a platelet factor 4 antibody and a platelet antibody with HPA genotyping together.' },
          { text: 'HIT never occurs after prophylactic heparin', feedback: 'It does. The dose is not protective.' },
          { text: 'Only the platelet count matters; serology adds nothing', feedback: 'Serology is how the case definition is met and how heparin is cleared or confirmed as the culprit.' },
          { text: 'Give platelets and see whether the count rises', feedback: 'A therapeutic trial with platelets is not a diagnostic test, and in purpura the increment fails even with antigen-negative units.' },
        ],
      },
      {
        prompt: 'Platelet antibody testing shows anti-HPA-1a and she genotypes HPA-1b/1b. What do you give?',
        choices: [
          { text: 'Immunoglobulin 1 g/kg/day for 2 days', correct: true, feedback: 'Right. About 90% respond, often within 2 days. Published regimens run from 400 to 500 mg/kg/day for 1 to 10 days up to 1 to 2 g/kg/day for 2 to 5 days.' },
          { text: 'HPA-1a negative platelets, one dose daily until the count recovers', feedback: 'Platelet transfusion is rarely effective even when the units lack the antigen. Keep it for life-threatening bleeding.' },
          { text: 'Prednisolone 1 mg/kg and observe', feedback: 'Steroids are often given and their benefit is unproved. They are not the first-line choice with a count of 5 and active bleeding.' },
          { text: 'Plasma exchange daily for 5 days', feedback: 'Plasma exchange was the first effective treatment and is kept for cases that do not respond to immunoglobulin or for complex ones.' },
        ],
      },
      {
        prompt: 'Her count reaches 90 x 10^9/L on day 3 of treatment. She asks what happens if she needs blood again.',
        choices: [
          { text: 'Later components should ideally be HPA-compatible, with washed or autologous red cells as alternatives, and recurrence is uncommon', correct: true, feedback: 'That is the recorded position: a specific component plan if one can be arranged, alternatives if not, and honest reassurance that recurrence after a later transfusion is uncommon.' },
          { text: 'She can never receive blood products again', feedback: 'Not supported, and it would leave her without options for future surgery.' },
          { text: 'Any component is fine now that the antibody is known', feedback: 'The antibody is the reason to choose the component. A plan is made, not ignored.' },
          { text: 'Only irradiated components from now on', feedback: 'Irradiation prevents TA-GVHD. It has no bearing on a platelet antibody.' },
        ],
      },
    ],
    takeaway: 'Severe thrombocytopenia 5 to 12 days after any platelet-containing component, in someone who has been pregnant or transfused, is post-transfusion purpura: measure the fall as a share of the pre-transfusion count, send platelet serology with the heparin antibody, and treat with immunoglobulin rather than platelets.',
    src: ['rd-ptp', 'rd-nhsn'],
  },
];

/* ─────────────────────────── export ─────────────────────────── */

export const DOMAIN: Domain = {
  sources: SOURCES,
  topics: [TACO_TRALI, DHTR, OTHER],
  questions: [...Q_TACO, ...Q_DHTR, ...Q_OTHER],
  flashcards: [...F_TACO, ...F_DHTR, ...F_OTHER],
  cases: [...C_TACO, ...C_DHTR, ...C_OTHER],
  notConfirmed: [
    'The population probability of a one-way HLA match from an unrelated donor, and the multiple of that risk for a first-degree relative, are quoted in textbooks but were not found in any primary source that could be opened. The haplotype tool therefore computes the arithmetic from a haplotype frequency you set, labels it as arithmetic rather than epidemiology, and reports the sourced figures instead: related donors in 14.4% of 348 reported cases, and a one-way match in 60 of the 84 cases with HLA data.',
    'The iron content per mL of red cell component (about 0.83 mg/mL) is derived from the sourced 250 mg per transfusion divided by a nominal 300 mL unit. Only the per-unit figure is published; the per-mL figure is labelled as derived wherever the app shows it.',
    'Two claims often taught about pulmonary reactions were not found in the 2019 TRALI redefinition or the 2018 review that were read, and are therefore left out of the content: transient leukopenia or neutropenia after TRALI, and the oedema fluid to plasma protein ratio of 0.65 as a way to separate permeability from hydrostatic oedema.',
    'The figures from the 348-case TA-GVHD systematic review were taken from its structured abstract through PubMed; the full text is paywalled, so the sub-analyses behind those percentages were not read.',
    'The BSH guideline on acute transfusion reactions was read on a copy hosted by another professional body because the journal page is paywalled; the text matched the guideline sections cited.',
    'No guideline publishes a transfusion rate threshold in mL/kg/h for patients at risk of circulatory overload. The checklist tool therefore calculates the rate from the volume, weight and time you enter and compares it with the 4-hour hang limit and weight-adjusted dosing, without claiming a cut-off that does not exist.',
    'Whether pathogen reduction prevents TA-GVHD in people is unproved: it inactivates T cells and replaces irradiation in several countries, but the comparison with gamma irradiation rests on preclinical work.',
    'TACO incidence of 1 to 4% of transfused patients comes from case series collected in a review rather than from a prospective study; the electronic-record estimate of 0.2% per patient is from a single academic centre and is given alongside it.',
    'The hyperhemolysis treatment doses are from a national specialist protocol and a collection of 22 published cases, almost all case reports. There is no trial evidence for any of these drugs in this setting, and the regimens in the literature vary widely.',
  ],
};
