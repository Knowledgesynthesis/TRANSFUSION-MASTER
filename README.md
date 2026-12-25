# Transfusion Master

Transfusion medicine from the donor to the bedside, built for pathology and transfusion medicine trainees, pediatricians, internists, anesthesiologists, surgeons, emergency physicians, nurses and blood bank staff. Every threshold, dose, criterion and rate was checked in December 2026 against the regulation, guideline, label, protocol or trial it comes from, and every fact on the site links to its source.

Live: https://transfusion-master.vercel.app

## What is in it

46 topics in 11 groups, 163 interactive tools, 367 board-style questions, 92 branching cases and 505 flashcards, over 537 sources.

- **Blood groups and antibodies** — build an ABO antigen sugar by sugar, decode an Rh phenotype into a probable genotype, tour the other systems on a drawn membrane, watch complement and macrophages destroy cells, run an antiglobulin test step by step and break it on purpose, and work out what to transfuse in autoimmune hemolysis.
- **Pretransfusion testing** — the sample and wrong blood in tube, ABO and RhD typing with its discrepancies, the screen and the crossmatch, emergency issue minute by minute, an 11-cell antibody panel with real homozygous-aware rule-out logic and a live Fisher probability, enzyme and adsorption work-ups, anti-CD38 interference, genotyping and the rare donor search.
- **Blood products** — spin a whole blood unit into its components, follow the storage lesion day by day, test a seeded platelet unit against each bacterial strategy, read factor levels by hours after thawing, and pick the modifications a patient actually needs.
- **When to transfuse** — hemoglobin and platelet thresholds with the trial behind each one, oxygen delivery, corrected count increment and refractoriness, HLA-selected units, and why plasma does not fix a mildly raised INR.
- **Bleeding and blood management** — run a massive transfusion minute by minute in an adult, a child or a mother, generate viscoelastic tracings from the defect that caused them, and plan preoperative anemia, cell salvage and blood loss.
- **Transfusion reactions** — an engine that ranks the surveillance categories from what you enter, acute hemolysis in slow motion, fever against sepsis, allergy by sign, the current lung injury and overload definitions where the two often cannot be separated, delayed hemolysis and hyperhemolysis, graft-versus-host disease and purpura.
- **Newborns and children** — compatibility testing in the first four months, aliquots and donor exposures, potassium loads, the TOP and ETTNO thresholds side by side, exchange and intrauterine transfusion arithmetic, and pediatric dosing and massive transfusion.
- **Pregnancy and the fetus** — alloimmunization from booking to the newborn, immune globulin decisions and vial arithmetic off a drawn acid-elution field, and alloimmune thrombocytopenia.
- **Special patients** — sickle cell disease with viscosity and exchange, thalassemia with 15 years of iron loading and chelation, and the transfusion phases of transplantation.
- **Apheresis** — the circuit, removal kinetics, thrombotic thrombocytopenic purpura from score to stopping rule, the indications by category and grade, red cell exchange and cell collection.
- **Donors, bedside and quality** — eligibility and deferral with the regulation and the date, window periods and residual risk, the bedside check with seeded mismatches, and the reporting clock.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type check, content check, then build
```

`npm run check` runs the content integrity check on its own: it verifies that every fact, question, case and flashcard carries a known source, that no answer index is out of range, that every tool key is placed on a topic, and that every clinical formula reproduces its hand-worked value. The build fails if any of that is wrong.

## How the content is organised

```
src/content/domains/*.ts   facts, questions, flashcards, cases and sources, by subject
src/components/tools/*.tsx  the interactive tools, keyed by the ids topics refer to
src/lib/clinical/*.ts       the pure functions behind them, each with self-tests
scripts/check-content.ts    the integrity check run before every build
```

Progress is kept in the browser only and never leaves the device. The site works offline after the first visit.

## What is not here

Drug-induced immune hemolysis and the variant-level detail of blood group genotyping were left out: an automatic safety check stopped both sections while they were being written. The diseases themselves, and treatment beyond the transfusion decision, belong to the sister sites, which are linked from the topics that touch them. Items that could not be confirmed in full primary text are listed openly on the Sources page.
