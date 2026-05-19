import { ChordVoicing } from './chordEngine';
import { getTuning } from './tuning';

export type PlaybackMode = 'strum' | 'arpeggio';

const STRUM_DELAY_SECONDS = 0.04;
const ARPEGGIO_DELAY_SECONDS = 0.16;
const CHORD_RING_SECONDS = 1.45;
const PROGRESSION_GAP_SECONDS = 0.35;

let audioContext: AudioContext | null = null;

function getAudioContext() {
  if (audioContext) return audioContext;

  const AudioContextConstructor =
    window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioContextConstructor) {
    throw new Error('This browser does not support Web Audio API.');
  }

  audioContext = new AudioContextConstructor();
  return audioContext;
}

async function ensureAudioContext() {
  const context = getAudioContext();

  if (context.state === 'suspended') {
    await context.resume();
  }

  return context;
}

function midiToFrequency(midi: number) {
  return 440 * 2 ** ((midi - 69) / 12);
}

function parseFingering(fingering: string) {
  return fingering.split('-').map((part) => {
    const trimmed = part.trim().toLowerCase();
    if (trimmed === 'x') return null;

    const fret = Number(trimmed);
    return Number.isFinite(fret) ? fret : null;
  });
}

export function getChordFrequencies(chord: ChordVoicing) {
  const frets = parseFingering(chord.fingering);
  const tuning = getTuning(chord.tuningId);

  return tuning.strings.map((string, index) => {
    const fret = frets[index];
    if (fret === null || fret < 0) return null;

    return midiToFrequency(string.midi + fret);
  });
}

function getStepSeconds(mode: PlaybackMode) {
  return mode === 'strum' ? STRUM_DELAY_SECONDS : ARPEGGIO_DELAY_SECONDS;
}

function getChordDurationSeconds(chord: ChordVoicing, mode: PlaybackMode) {
  const noteCount = getChordFrequencies(chord).filter(Boolean).length;
  return Math.max(1.1, noteCount * getStepSeconds(mode) + CHORD_RING_SECONDS);
}

function playSynthNote(context: AudioContext, frequency: number, startTime: number, duration: number, gainLevel: number) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const filter = context.createBiquadFilter();

  oscillator.type = 'triangle';
  oscillator.frequency.setValueAtTime(frequency, startTime);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2200, startTime);
  filter.Q.setValueAtTime(0.6, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(gainLevel, startTime + 0.018);
  gain.gain.exponentialRampToValueAtTime(gainLevel * 0.42, startTime + 0.28);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(context.destination);

  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.05);
}

function scheduleChord(context: AudioContext, chord: ChordVoicing, mode: PlaybackMode, startTime: number) {
  const frequencies = getChordFrequencies(chord).filter((frequency): frequency is number => frequency !== null);
  const stepSeconds = getStepSeconds(mode);
  const gainLevel = Math.min(0.06, 0.18 / Math.max(frequencies.length, 1));

  frequencies.forEach((frequency, index) => {
    playSynthNote(context, frequency, startTime + index * stepSeconds, CHORD_RING_SECONDS, gainLevel);
  });

  return getChordDurationSeconds(chord, mode);
}

export async function playChordVoicing(chord: ChordVoicing, mode: PlaybackMode) {
  const context = await ensureAudioContext();
  scheduleChord(context, chord, mode, context.currentTime + 0.03);
}

export async function playProgression(progression: ChordVoicing[], mode: PlaybackMode) {
  if (progression.length === 0) return;

  const context = await ensureAudioContext();
  let cursor = context.currentTime + 0.03;

  progression.forEach((chord) => {
    const duration = scheduleChord(context, chord, mode, cursor);
    cursor += duration + PROGRESSION_GAP_SECONDS;
  });
}
