import type { Pillar, Topic } from './types';
import { DOMAINS } from './all';

export const PILLARS: Record<Pillar, { name: string; blurb: string; hue: number }> = {
  groups: { name: 'Blood groups and antibodies', blurb: 'ABO, Rh and the other systems, how antibodies destroy red cells, the antiglobulin test and autoimmune hemolysis', hue: 350 },
  testing: { name: 'Pretransfusion testing', blurb: 'The sample, the type, the screen, the panel and the crossmatch', hue: 205 },
  products: { name: 'Blood products', blurb: 'Red cells, platelets, plasma and cryoprecipitate, and what each modification does', hue: 15 },
  use: { name: 'When to transfuse', blurb: 'Thresholds from the trials, doses and the response to expect', hue: 160 },
  bleeding: { name: 'Bleeding and blood management', blurb: 'Massive transfusion, viscoelastic testing, and ways to need less blood', hue: 0 },
  reactions: { name: 'Transfusion reactions', blurb: 'Work-up, hemolysis, fever and sepsis, allergy, lung injury and overload, and the delayed reactions', hue: 30 },
  child: { name: 'Newborns and children', blurb: 'Neonatal testing and thresholds, exchange and intrauterine transfusion, pediatric dosing', hue: 190 },
  pregnancy: { name: 'Pregnancy and the fetus', blurb: 'Hemolytic disease, Rh immune globulin, and alloimmune thrombocytopenia', hue: 320 },
  special: { name: 'Special patients', blurb: 'Sickle cell disease, thalassemia and iron, transplantation', hue: 265 },
  apheresis: { name: 'Apheresis', blurb: 'Plasma exchange, red cell exchange and the cell collections and depletions', hue: 230 },
  safety: { name: 'Donors, bedside and quality', blurb: 'Donor eligibility and testing, the bedside check, hemovigilance and quality control', hue: 120 },
};

export const PILLAR_ORDER: Pillar[] = ['groups', 'testing', 'products', 'use', 'bleeding', 'reactions', 'child', 'pregnancy', 'special', 'apheresis', 'safety'];

/** Topics in teaching order: grouped by pillar, domain order within a pillar. */
export const TOPICS: Topic[] = PILLAR_ORDER.flatMap((p) => DOMAINS.flatMap((d) => d.topics).filter((t) => t.pillar === p));
export const TOPIC: Record<string, Topic> = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
