export type TunedString = {
  /** Guitar string number. 6 is the lowest string, 1 is the highest string. */
  stringNumber: number;
  /** Display name with octave, useful when showing the fixed FACGCE tuning. */
  openNote: string;
  /** Pitch class used by the chord engine. Octaves are ignored for matching. */
  pitchClass: string;
  /** MIDI number for the open string. Makes fret math simple and reliable. */
  midi: number;
};

export type TuningId = 'facgce' | 'standard';

export type TuningDefinition = {
  id: TuningId;
  label: string;
  shortLabel: string;
  strings: TunedString[];
};

/** Fixed FACGCE tuning, ordered from 6th string to 1st string. */
export const FACGCE_TUNING: TunedString[] = [
  { stringNumber: 6, openNote: 'F2', pitchClass: 'F', midi: 41 },
  { stringNumber: 5, openNote: 'A2', pitchClass: 'A', midi: 45 },
  { stringNumber: 4, openNote: 'C3', pitchClass: 'C', midi: 48 },
  { stringNumber: 3, openNote: 'G3', pitchClass: 'G', midi: 55 },
  { stringNumber: 2, openNote: 'C4', pitchClass: 'C', midi: 60 },
  { stringNumber: 1, openNote: 'E4', pitchClass: 'E', midi: 64 },
];

/** Standard guitar tuning, ordered from 6th string to 1st string. */
export const STANDARD_TUNING: TunedString[] = [
  { stringNumber: 6, openNote: 'E2', pitchClass: 'E', midi: 40 },
  { stringNumber: 5, openNote: 'A2', pitchClass: 'A', midi: 45 },
  { stringNumber: 4, openNote: 'D3', pitchClass: 'D', midi: 50 },
  { stringNumber: 3, openNote: 'G3', pitchClass: 'G', midi: 55 },
  { stringNumber: 2, openNote: 'B3', pitchClass: 'B', midi: 59 },
  { stringNumber: 1, openNote: 'E4', pitchClass: 'E', midi: 64 },
];

export const TUNINGS: Record<TuningId, TuningDefinition> = {
  facgce: {
    id: 'facgce',
    label: 'FACGCE 特殊调弦',
    shortLabel: 'FACGCE',
    strings: FACGCE_TUNING,
  },
  standard: {
    id: 'standard',
    label: 'Standard EADGBE',
    shortLabel: 'EADGBE',
    strings: STANDARD_TUNING,
  },
};

export const TUNING_OPTIONS = Object.values(TUNINGS);

export const NOTE_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

export type NoteName = (typeof NOTE_NAMES_SHARP)[number];

export const ROOT_OPTIONS = [
  { label: 'C', value: 'C' },
  { label: 'C#/Db', value: 'C#' },
  { label: 'D', value: 'D' },
  { label: 'D#/Eb', value: 'D#' },
  { label: 'E', value: 'E' },
  { label: 'F', value: 'F' },
  { label: 'F#/Gb', value: 'F#' },
  { label: 'G', value: 'G' },
  { label: 'G#/Ab', value: 'G#' },
  { label: 'A', value: 'A' },
  { label: 'A#/Bb', value: 'A#' },
  { label: 'B', value: 'B' },
] as const;

export function midiToPitchClass(midi: number): NoteName {
  return NOTE_NAMES_SHARP[((midi % 12) + 12) % 12];
}

export function getTuning(tuningId: TuningId = 'facgce') {
  return TUNINGS[tuningId] ?? TUNINGS.facgce;
}

export function noteToPitchClassIndex(note: string): number {
  const normalized = note.trim();
  const index = NOTE_NAMES_SHARP.indexOf(normalized as NoteName);

  if (index === -1) {
    throw new Error(`Unknown note name: ${note}`);
  }

  return index;
}
