import { CHORD_TYPE_BY_ID, ChordToneRole, intervalToRole } from './chordTypes';
import { getTuning, midiToPitchClass, NoteName, noteToPitchClassIndex, TuningId } from './tuning';

export type FretValue = number | 'x';

export type ChordVoicing = {
  id: string;
  name: string;
  fingering: string;
  notes: string[];
  tags: string[];
  emoScore?: number;
  tuningId?: TuningId;
  tuningName?: string;
};

export type GeneratedChord = ChordVoicing & {
  frets: FretValue[];
  tab: string;
  score: number;
};

type CandidateStringChoice = {
  fret: FretValue;
  note: string;
  role?: ChordToneRole;
};

const MAX_FRET = 9;
const MAX_SPAN = 5;
const MAX_FINGERED_NOTES = 4;
const RESULT_LIMIT = 12;

/**
 * Generate the most useful chord shapes for one root, chord quality, and tuning.
 *
 * This is intentionally a practical songwriter engine rather than a strict
 * theory validator. It allows missing fifths and repeated open-string colors,
 * then scores shapes by playability and Midwest emo character.
 */
export function generateChordVoicings(root: NoteName, chordTypeId: string, tuningId: TuningId = 'facgce'): GeneratedChord[] {
  const chordType = CHORD_TYPE_BY_ID[chordTypeId];
  const tuning = getTuning(tuningId);

  if (!chordType) {
    throw new Error(`Unknown chord type: ${chordTypeId}`);
  }

  const rootIndex = noteToPitchClassIndex(root);
  const chordPitchClasses = new Set(chordType.intervals.map((interval) => (rootIndex + interval) % 12));
  const roleByPitchClass = new Map<number, ChordToneRole>();

  chordType.intervals.forEach((interval) => {
    roleByPitchClass.set((rootIndex + interval) % 12, intervalToRole(interval));
  });

  const choicesByString = tuning.strings.map((string) => {
    const choices: CandidateStringChoice[] = [{ fret: 'x', note: 'x' }];

    for (let fret = 0; fret <= MAX_FRET; fret += 1) {
      const midi = string.midi + fret;
      const pitchIndex = ((midi % 12) + 12) % 12;

      if (chordPitchClasses.has(pitchIndex)) {
        choices.push({
          fret,
          note: midiToPitchClass(midi),
          role: roleByPitchClass.get(pitchIndex),
        });
      }
    }

    return choices;
  });

  const results: GeneratedChord[] = [];

  function walk(stringIndex: number, current: CandidateStringChoice[]) {
    if (stringIndex === choicesByString.length) {
      const tabLabels = tuning.strings.map((string) => string.pitchClass);
      const chord = buildChord(
        root,
        chordType.label,
        chordType.baseTags,
        chordType.preferredRoles,
        current,
        tuning.id,
        tuning.shortLabel,
        tabLabels,
      );

      if (chord) {
        results.push(chord);
      }

      return;
    }

    for (const choice of choicesByString[stringIndex]) {
      current.push(choice);
      walk(stringIndex + 1, current);
      current.pop();
    }
  }

  walk(0, []);

  return results
    .sort((a, b) => b.score - a.score || a.fingering.localeCompare(b.fingering))
    .filter(uniqueByFingering())
    .slice(0, RESULT_LIMIT);
}

function buildChord(
  root: NoteName,
  chordLabel: string,
  baseTags: string[],
  preferredRoles: ChordToneRole[],
  choices: CandidateStringChoice[],
  tuningId: TuningId,
  tuningName: string,
  tabLabels: string[],
): GeneratedChord | null {
  const soundingChoices = choices.filter((choice) => choice.fret !== 'x');
  const frettedChoices = soundingChoices.filter((choice) => typeof choice.fret === 'number' && choice.fret > 0);
  const frettedNumbers = frettedChoices.map((choice) => choice.fret as number);
  const roles = new Set(soundingChoices.map((choice) => choice.role).filter(Boolean));
  const notes = choices.map((choice) => choice.note);

  if (soundingChoices.length < 3) return null;
  if (!soundingChoices.some((choice) => choice.role === 'root')) return null;
  if (countDistinctFingerPositions(frettedNumbers) > MAX_FINGERED_NOTES) return null;
  if (getFretSpan(frettedNumbers) > MAX_SPAN) return null;

  const hasPreferredTone = preferredRoles.length === 0 || preferredRoles.some((role) => roles.has(role));
  const isPowerChord = chordLabel === 'power chord';

  if (!hasPreferredTone && !isPowerChord) return null;

  const frets = choices.map((choice) => choice.fret);
  const fingering = frets.join('-');
  const tags = buildTags(baseTags, choices);
  const score = scoreVoicing(choices, roles, preferredRoles, tags);

  return {
    id: `${tuningId}-${root}-${chordLabel}-${fingering}`,
    name: `${root} ${chordLabel}`,
    fingering,
    frets,
    notes,
    tags,
    emoScore: score,
    tuningId,
    tuningName,
    tab: buildTab(frets, tabLabels),
    score,
  };
}

function scoreVoicing(
  choices: CandidateStringChoice[],
  roles: Set<ChordToneRole | undefined>,
  preferredRoles: ChordToneRole[],
  tags: string[],
): number {
  const sounding = choices.filter((choice) => choice.fret !== 'x');
  const openCount = sounding.filter((choice) => choice.fret === 0).length;
  const mutedCount = choices.length - sounding.length;
  const frettedNumbers = sounding
    .filter((choice) => typeof choice.fret === 'number' && choice.fret > 0)
    .map((choice) => choice.fret as number);
  const highOpenBonus = choices.slice(3).filter((choice) => choice.fret === 0).length * 16;
  const preferredToneBonus = preferredRoles.filter((role) => roles.has(role)).length * 10;
  const rootCount = sounding.filter((choice) => choice.role === 'root').length;

  let score = 0;
  score += sounding.length * 6;
  score += openCount * 12;
  score += highOpenBonus;
  score += preferredToneBonus;
  score += rootCount * 8;
  score -= mutedCount * 4;
  score -= countDistinctFingerPositions(frettedNumbers) * 5;
  score -= getFretSpan(frettedNumbers) * 3;
  score -= Math.max(0, Math.max(...frettedNumbers, 0) - 5) * 2;

  if (tags.includes('midwest emo')) score += 12;
  if (tags.includes('dreamy')) score += 6;
  if (choices[5]?.fret === 0) score += 6;

  return score;
}

function buildTags(baseTags: string[], choices: CandidateStringChoice[]): string[] {
  const tags = new Set(baseTags);
  const sounding = choices.filter((choice) => choice.fret !== 'x');
  const openCount = sounding.filter((choice) => choice.fret === 0).length;
  const highOpenCount = choices.slice(3).filter((choice) => choice.fret === 0).length;
  const roles = new Set(sounding.map((choice) => choice.role).filter(Boolean));

  if (openCount >= 2) tags.add('open');
  if (highOpenCount >= 2) tags.add('midwest emo');
  if (openCount >= 3 || highOpenCount >= 2) tags.add('dreamy');
  if (roles.has('third') && roles.has('seventh')) tags.add('tense');
  if (!roles.has('third')) tags.add('unresolved');
  if (choices[5]?.fret === 0 || choices[4]?.fret === 0) tags.add('bright');
  if (roles.has('third') && sounding.some((choice) => choice.role === 'third' && choice.note.includes('#'))) tags.add('sad');

  return Array.from(tags).slice(0, 6);
}

function buildTab(frets: FretValue[], tabLabels: string[]): string {
  const highToLowFrets = [...frets].reverse();
  const highToLowLabels = [...tabLabels].reverse();

  return highToLowFrets.map((fret, index) => `${highToLowLabels[index]}|--${String(fret).padEnd(2, '-')}|`).join('\n');
}

function countDistinctFingerPositions(frets: number[]): number {
  return new Set(frets).size;
}

function getFretSpan(frets: number[]): number {
  if (frets.length <= 1) return 0;

  return Math.max(...frets) - Math.min(...frets);
}

function uniqueByFingering() {
  const seen = new Set<string>();

  return (chord: GeneratedChord) => {
    if (seen.has(chord.fingering)) {
      return false;
    }

    seen.add(chord.fingering);
    return true;
  };
}
