import { useMemo, useState } from 'react';
import { FavoritesPanel } from './components/FavoritesPanel';
import { ProgressionBuilder } from './components/ProgressionBuilder';
import { PlaybackMode, playChordVoicing } from './lib/audioEngine';
import { CHORD_TYPES } from './lib/chordTypes';
import { ChordVoicing, generateChordVoicings } from './lib/chordEngine';
import { clearFavoriteChords, loadFavoriteChords, saveFavoriteChords } from './lib/storage';
import { getTuning, NoteName, ROOT_OPTIONS, TUNING_OPTIONS, TuningId } from './lib/tuning';

const TAG_LABELS: Record<string, string> = {
  open: '开放',
  dreamy: '梦幻',
  sad: '伤感',
  tense: '紧张',
  bright: '明亮',
  unresolved: '未解决',
  'midwest emo': 'midwest emo',
};

function getTagLabel(tag: string) {
  return TAG_LABELS[tag] ?? tag;
}

function toChordVoicing(chord: ChordVoicing): ChordVoicing {
  return {
    id: chord.id,
    name: chord.name,
    fingering: chord.fingering,
    notes: chord.notes,
    tags: chord.tags,
    emoScore: chord.emoScore,
    tuningId: chord.tuningId,
    tuningName: chord.tuningName,
  };
}

function App() {
  const [tuningId, setTuningId] = useState<TuningId>('facgce');
  const [root, setRoot] = useState<NoteName>('C');
  const [chordType, setChordType] = useState('madd9');
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>('strum');
  const [audioNotice, setAudioNotice] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [favorites, setFavorites] = useState<ChordVoicing[]>(() => loadFavoriteChords());
  const [progression, setProgression] = useState<ChordVoicing[]>([]);

  const selectedTuning = getTuning(tuningId);
  const favoriteIds = useMemo(() => new Set(favorites.map((chord) => chord.id)), [favorites]);

  const voicings = useMemo(() => {
    if (!hasSearched) return [];

    return generateChordVoicings(root, chordType, tuningId);
  }, [chordType, hasSearched, root, tuningId]);

  function handleSearch() {
    setHasSearched(true);
  }

  function addFavorite(chord: ChordVoicing) {
    const nextChord = toChordVoicing(chord);

    setFavorites((current) => {
      if (current.some((favorite) => favorite.id === nextChord.id)) return current;

      const next = [nextChord, ...current];
      saveFavoriteChords(next);
      return next;
    });
  }

  function removeFavorite(id: string) {
    setFavorites((current) => {
      const next = current.filter((favorite) => favorite.id !== id);
      saveFavoriteChords(next);
      return next;
    });
  }

  function clearFavorites() {
    clearFavoriteChords();
    setFavorites([]);
  }

  function addToProgression(chord: ChordVoicing) {
    setProgression((current) => [...current, toChordVoicing(chord)]);
  }

  function removeFromProgression(index: number) {
    setProgression((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  function moveProgressionChord(index: number, direction: -1 | 1) {
    setProgression((current) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= current.length) return current;

      const next = [...current];
      const [movedChord] = next.splice(index, 1);
      next.splice(targetIndex, 0, movedChord);
      return next;
    });
  }

  async function handlePlayChord(chord: ChordVoicing) {
    try {
      await playChordVoicing(chord, playbackMode);
      setAudioNotice('正在播放。');
      window.setTimeout(() => setAudioNotice(''), 1200);
    } catch {
      setAudioNotice('播放失败：请确认浏览器允许声音，并检查系统输出设备。');
    }
  }

  return (
    <main className="app-shell">
      <section className="hero">
        <p className="eyebrow">FACGCE / EADGBE · Midwest emo voicings</p>
        <h1>FACGCE Emo Chord Finder</h1>
        <p className="intro">
          查询 FACGCE 特殊调弦或标准 EADGBE 调弦下的开放和弦按法。收藏、和弦进行 Builder、播放功能都会保留，
          并跟随每个和弦自己的调弦计算音名和频率。
        </p>
      </section>

      <section className="finder-panel" aria-label="和弦查询控制区">
        <div className="control">
          <label htmlFor="tuning">调弦模式</label>
          <select id="tuning" value={tuningId} onChange={(event) => setTuningId(event.target.value as TuningId)}>
            {TUNING_OPTIONS.map((tuning) => (
              <option key={tuning.id} value={tuning.id}>
                {tuning.label}
              </option>
            ))}
          </select>
        </div>

        <div className="control">
          <label htmlFor="root">根音</label>
          <select id="root" value={root} onChange={(event) => setRoot(event.target.value as NoteName)}>
            {ROOT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="control">
          <label htmlFor="chord-type">和弦类型</label>
          <select id="chord-type" value={chordType} onChange={(event) => setChordType(event.target.value)}>
            {CHORD_TYPES.map((type) => (
              <option key={type.id} value={type.id}>
                {type.label}
              </option>
            ))}
          </select>
        </div>

        <div className="control">
          <label htmlFor="playback-mode">播放方式</label>
          <select id="playback-mode" value={playbackMode} onChange={(event) => setPlaybackMode(event.target.value as PlaybackMode)}>
            <option value="strum">strum 扫弦</option>
            <option value="arpeggio">arpeggio 分解</option>
          </select>
        </div>

        <button className="search-button" type="button" onClick={handleSearch}>
          搜索按法
        </button>
      </section>

      <section className="tuning-strip" aria-label="当前调弦">
        {selectedTuning.strings.map((string) => (
          <span key={string.stringNumber}>
            {string.stringNumber}弦 <strong>{string.openNote}</strong>
          </span>
        ))}
      </section>

      {audioNotice && <div className="audio-notice">{audioNotice}</div>}

      <section className="workspace-grid">
        <ProgressionBuilder
          progression={progression}
          playbackMode={playbackMode}
          onRemove={removeFromProgression}
          onMove={moveProgressionChord}
          onClear={() => setProgression([])}
        />

        <FavoritesPanel
          favorites={favorites}
          getTagLabel={getTagLabel}
          onRemove={removeFavorite}
          onClear={clearFavorites}
          onAddToProgression={addToProgression}
        />
      </section>

      <section className="results-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Generated voicings · {selectedTuning.shortLabel}</p>
            <h2>搜索结果</h2>
          </div>
        </div>

        <div className="results" aria-live="polite">
          {!hasSearched ? (
            <div className="empty-state">
              选择调弦、根音和和弦类型，然后点击搜索。可以先试试 <strong>FACGCE / C madd9</strong> 或{' '}
              <strong>EADGBE / G add9</strong>。
            </div>
          ) : voicings.length === 0 ? (
            <div className="empty-state">当前规则下没有找到合适按法。可以试试更开放的和弦类型。</div>
          ) : (
            voicings.map((voicing) => {
              const isFavorite = favoriteIds.has(voicing.id);

              return (
                <article className="chord-card" key={voicing.id}>
                  <header className="card-header">
                    <div>
                      <p className="card-label">和弦 · {voicing.tuningName}</p>
                      <h2>{voicing.name}</h2>
                    </div>
                    <div className="fingering">{voicing.fingering}</div>
                  </header>

                  <div className="notes-row" aria-label="从六弦到一弦实际发出的音">
                    {voicing.notes.map((note, index) => (
                      <span className={note === 'x' ? 'muted-note' : ''} key={`${voicing.id}-${index}`}>
                        {note}
                      </span>
                    ))}
                  </div>

                  <div className="tags" aria-label="情绪标签">
                    {voicing.tags.map((tag) => (
                      <span key={tag}>{getTagLabel(tag)}</span>
                    ))}
                  </div>

                  <pre className="tab" aria-label="六线谱">
                    {voicing.tab}
                  </pre>

                  <div className="card-actions">
                    <button className="small-button play-button" type="button" onClick={() => handlePlayChord(voicing)}>
                      播放和弦
                    </button>
                    <button className="small-button" type="button" onClick={() => addFavorite(voicing)} disabled={isFavorite}>
                      {isFavorite ? '已收藏' : '加入收藏'}
                    </button>
                    <button className="small-button accent-button" type="button" onClick={() => addToProgression(voicing)}>
                      加入进行
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>
    </main>
  );
}

export default App;
