import { ChordVoicing } from './chordEngine';

const FAVORITES_KEY = 'facgce-emo-chord-finder:favorites';

function isChordVoicing(value: unknown): value is ChordVoicing {
  if (!value || typeof value !== 'object') return false;

  const chord = value as ChordVoicing;

  return (
    typeof chord.id === 'string' &&
    typeof chord.name === 'string' &&
    typeof chord.fingering === 'string' &&
    Array.isArray(chord.notes) &&
    Array.isArray(chord.tags)
  );
}

function canUseLocalStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadFavoriteChords(): ChordVoicing[] {
  if (!canUseLocalStorage()) return [];

  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];

    return Array.isArray(parsed) ? parsed.filter(isChordVoicing) : [];
  } catch {
    return [];
  }
}

export function saveFavoriteChords(chords: ChordVoicing[]) {
  if (!canUseLocalStorage()) return;

  window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(chords));
}

export function clearFavoriteChords() {
  if (!canUseLocalStorage()) return;

  window.localStorage.removeItem(FAVORITES_KEY);
}
