export const maxNoteLength = 2_000;

export const suspicionLabels = {
  normie: 'Normie',
  minion: 'Minion',
  psychopath: 'Psychopath',
} as const;

export type SuspectedRole = keyof typeof suspicionLabels;
