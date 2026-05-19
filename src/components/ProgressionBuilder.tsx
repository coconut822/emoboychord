import { useState } from 'react';
import { PlaybackMode, playProgression } from '../lib/audioEngine';
import { ChordVoicing } from '../lib/chordEngine';

type ProgressionBuilderProps = {
  progression: ChordVoicing[];
  playbackMode: PlaybackMode;
  onRemove: (index: number) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onClear: () => void;
};

function compactChordName(name: string) {
  return name.replace(/\s+/g, '');
}

export function getProgressionText(progression: ChordVoicing[]) {
  return progression.map((chord) => compactChordName(chord.name)).join(' \u2192 ');
}

export function ProgressionBuilder({ progression, playbackMode, onRemove, onMove, onClear }: ProgressionBuilderProps) {
  const progressionText = getProgressionText(progression);
  const [copyLabel, setCopyLabel] = useState('复制进行');
  const [playLabel, setPlayLabel] = useState('播放整个进行');

  async function copyProgression() {
    if (!progressionText) return;

    try {
      await navigator.clipboard.writeText(progressionText);
      setCopyLabel('已复制');
      window.setTimeout(() => setCopyLabel('复制进行'), 1400);
    } catch {
      setCopyLabel('复制失败');
      window.setTimeout(() => setCopyLabel('复制进行'), 1400);
    }
  }

  async function handlePlayProgression() {
    if (progression.length === 0) return;

    try {
      await playProgression(progression, playbackMode);
      setPlayLabel('正在播放');
      window.setTimeout(() => setPlayLabel('播放整个进行'), 1400);
    } catch {
      setPlayLabel('播放失败');
      window.setTimeout(() => setPlayLabel('播放整个进行'), 1400);
    }
  }

  return (
    <section className="workspace-panel progression-panel" aria-label="和弦进行 Builder">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Song sketch</p>
          <h2>Progression Builder</h2>
        </div>
        <div className="heading-actions">
          <button className="ghost-button accent-button" type="button" onClick={handlePlayProgression} disabled={progression.length === 0}>
            {playLabel}
          </button>
          <button className="ghost-button" type="button" onClick={copyProgression} disabled={progression.length === 0}>
            {copyLabel}
          </button>
          <button className="ghost-button" type="button" onClick={onClear} disabled={progression.length === 0}>
            清空进行
          </button>
        </div>
      </div>

      {progression.length === 0 ? (
        <p className="panel-empty">把搜索结果加入这里，快速拼出一段 verse 或 chorus。</p>
      ) : (
        <>
          <div className="progression-line">{progressionText}</div>

          <ol className="progression-list">
            {progression.map((chord, index) => (
              <li className="progression-item" key={`${chord.id}-${index}`}>
                <span className="progression-index">{index + 1}</span>
                <div>
                  <strong>{compactChordName(chord.name)}</strong>
                  <span>
                    {chord.fingering}
                    {chord.tuningName ? ` · ${chord.tuningName}` : ''}
                  </span>
                </div>
                <div className="item-actions">
                  <button className="icon-button" type="button" onClick={() => onMove(index, -1)} disabled={index === 0}>
                    ↑
                  </button>
                  <button
                    className="icon-button"
                    type="button"
                    onClick={() => onMove(index, 1)}
                    disabled={index === progression.length - 1}
                  >
                    ↓
                  </button>
                  <button className="small-button danger-button" type="button" onClick={() => onRemove(index)}>
                    删除
                  </button>
                </div>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
