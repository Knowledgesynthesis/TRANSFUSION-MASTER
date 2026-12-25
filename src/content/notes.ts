// Cross-links to the sister sites, shown on the topic they belong to and on the Sources page.

export interface NoteLink { label: string; url: string }
export interface Note { id: string; name: string; icon: string; hue: number; text: string; links: NoteLink[]; more?: NoteLink[] }

/** Pages carrying guideline links and the author's own text. None in this app. */
export const NOTES: Note[] = [];

/** Where a subject this site leaves out is covered. */
export const ELSEWHERE: Record<string, { text: string; links: NoteLink[] }> = {
  visco: { text: 'The rest of the hemostasis laboratory, including the clotting factor assays, inhibitor work-up and anticoagulant reversal, is not covered here.', links: [{ label: 'See Coagulation Master', url: 'https://coagulation-master.vercel.app' }] },
  'plasma-when': { text: 'Reversal of the direct oral anticoagulants is not covered here.', links: [{ label: 'See Coagulation Master', url: 'https://coagulation-master.vercel.app' }] },
  'febrile-septic': { text: 'Culture of the unit and the identification of the organism are not covered here.', links: [{ label: 'See blood cultures on MicroPath Master', url: 'https://micropath-master.vercel.app/learn/blood-cx' }] },
  dhtr: { text: 'The hemoglobinopathies themselves, their crises and their drug treatment are not covered here.', links: [{ label: 'See Coagulation Master', url: 'https://coagulation-master.vercel.app' }] },
};
