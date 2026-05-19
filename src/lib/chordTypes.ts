export type ChordToneRole = 'root' | 'third' | 'fifth' | 'sixth' | 'seventh' | 'ninth' | 'eleventh';

export type ChordType = {
  /** Internal id used by selects and generation. */
  id: string;
  /** Human-friendly label shown in the UI. */
  label: string;
  /** Semitone intervals from the root. 9ths and 11ths stay extended for readability. */
  intervals: number[];
  /** Important tones the scorer should try to keep in the voicing. */
  preferredRoles: ChordToneRole[];
  /** Baseline emotional colors for this chord quality. */
  baseTags: string[];
};

export const CHORD_TYPES: ChordType[] = [
  { id: 'major', label: 'major', intervals: [0, 4, 7], preferredRoles: ['third'], baseTags: ['bright', 'open'] },
  { id: 'minor', label: 'minor', intervals: [0, 3, 7], preferredRoles: ['third'], baseTags: ['sad', 'open'] },
  { id: 'maj7', label: 'maj7', intervals: [0, 4, 7, 11], preferredRoles: ['third', 'seventh'], baseTags: ['dreamy', 'bright'] },
  { id: 'm7', label: 'm7', intervals: [0, 3, 7, 10], preferredRoles: ['third', 'seventh'], baseTags: ['sad', 'dreamy'] },
  { id: 'dom7', label: 'dom7', intervals: [0, 4, 7, 10], preferredRoles: ['third', 'seventh'], baseTags: ['tense', 'bright'] },
  { id: 'add9', label: 'add9', intervals: [0, 4, 7, 14], preferredRoles: ['third', 'ninth'], baseTags: ['open', 'bright', 'midwest emo'] },
  { id: 'madd9', label: 'madd9', intervals: [0, 3, 7, 14], preferredRoles: ['third', 'ninth'], baseTags: ['sad', 'dreamy', 'midwest emo'] },
  { id: 'sus2', label: 'sus2', intervals: [0, 2, 7], preferredRoles: ['ninth'], baseTags: ['open', 'unresolved'] },
  { id: 'sus4', label: 'sus4', intervals: [0, 5, 7], preferredRoles: ['eleventh'], baseTags: ['tense', 'unresolved'] },
  { id: '6', label: '6', intervals: [0, 4, 7, 9], preferredRoles: ['third', 'sixth'], baseTags: ['bright', 'dreamy'] },
  { id: 'm6', label: 'm6', intervals: [0, 3, 7, 9], preferredRoles: ['third', 'sixth'], baseTags: ['sad', 'tense'] },
  { id: '6/9', label: '6/9', intervals: [0, 4, 7, 9, 14], preferredRoles: ['third', 'sixth', 'ninth'], baseTags: ['open', 'dreamy', 'midwest emo'] },
  { id: 'maj9', label: 'maj9', intervals: [0, 4, 7, 11, 14], preferredRoles: ['third', 'seventh', 'ninth'], baseTags: ['dreamy', 'bright', 'midwest emo'] },
  { id: 'm9', label: 'm9', intervals: [0, 3, 7, 10, 14], preferredRoles: ['third', 'seventh', 'ninth'], baseTags: ['sad', 'dreamy', 'midwest emo'] },
  { id: 'm11', label: 'm11', intervals: [0, 3, 7, 10, 14, 17], preferredRoles: ['third', 'seventh', 'eleventh'], baseTags: ['sad', 'open', 'unresolved'] },
  { id: 'maj7#11', label: 'maj7#11', intervals: [0, 4, 7, 11, 18], preferredRoles: ['third', 'seventh', 'eleventh'], baseTags: ['dreamy', 'tense', 'unresolved'] },
  { id: 'power', label: 'power chord', intervals: [0, 7], preferredRoles: ['fifth'], baseTags: ['open', 'bright'] },
];

export const CHORD_TYPE_BY_ID = Object.fromEntries(CHORD_TYPES.map((type) => [type.id, type])) as Record<string, ChordType>;

export function intervalToRole(interval: number): ChordToneRole {
  const simpleInterval = ((interval % 12) + 12) % 12;

  if (simpleInterval === 0) return 'root';
  if (simpleInterval === 3 || simpleInterval === 4) return 'third';
  if (simpleInterval === 7) return 'fifth';
  if (simpleInterval === 9) return 'sixth';
  if (simpleInterval === 10 || simpleInterval === 11) return 'seventh';
  if (simpleInterval === 2) return 'ninth';
  return 'eleventh';
}
