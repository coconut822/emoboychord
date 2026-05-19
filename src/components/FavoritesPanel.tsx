import { ChordVoicing } from '../lib/chordEngine';

type FavoritesPanelProps = {
  favorites: ChordVoicing[];
  getTagLabel: (tag: string) => string;
  onRemove: (id: string) => void;
  onClear: () => void;
  onAddToProgression: (chord: ChordVoicing) => void;
};

export function FavoritesPanel({ favorites, getTagLabel, onRemove, onClear, onAddToProgression }: FavoritesPanelProps) {
  return (
    <section className="workspace-panel favorites-panel" aria-label="收藏和弦">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Saved shapes</p>
          <h2>Favorites</h2>
        </div>
        <button className="ghost-button" type="button" onClick={onClear} disabled={favorites.length === 0}>
          清空收藏
        </button>
      </div>

      {favorites.length === 0 ? (
        <p className="panel-empty">还没有收藏。看到顺手的 voicing，就把它留在这里。</p>
      ) : (
        <div className="saved-list">
          {favorites.map((chord) => (
            <article className="saved-item" key={chord.id}>
              <div className="saved-main">
                <strong>
                  {chord.name}
                  {chord.tuningName ? <span className="inline-tuning"> · {chord.tuningName}</span> : null}
                </strong>
                <span className="mini-fingering">{chord.fingering}</span>
              </div>

              <div className="compact-notes" aria-label="音名">
                {chord.notes.map((note, index) => (
                  <span className={note === 'x' ? 'muted-note' : ''} key={`${chord.id}-fav-note-${index}`}>
                    {note}
                  </span>
                ))}
              </div>

              <div className="tags compact-tags" aria-label="情绪标签">
                {chord.tags.map((tag) => (
                  <span key={`${chord.id}-${tag}`}>{getTagLabel(tag)}</span>
                ))}
              </div>

              <div className="item-actions">
                <button className="small-button" type="button" onClick={() => onAddToProgression(chord)}>
                  加入进行
                </button>
                <button className="small-button danger-button" type="button" onClick={() => onRemove(chord.id)}>
                  删除
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
