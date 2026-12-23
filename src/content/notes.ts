// Cross-links to the sister sites, shown on the topic they belong to and on the Sources page.

export interface NoteLink { label: string; url: string }
export interface Note { id: string; name: string; icon: string; hue: number; text: string; links: NoteLink[]; more?: NoteLink[] }

/** Pages carrying guideline links and the author's own text. None in this app. */
export const NOTES: Note[] = [];

/** Where a subject this site leaves out is covered. */
export const ELSEWHERE: Record<string, { text: string; links: NoteLink[] }> = {};
