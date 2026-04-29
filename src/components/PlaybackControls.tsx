'use client';
import { usePlaybackStore, usePipelineStore, useReviewStore } from '@/lib/store';
import type { PlaybackMode, PlaybackSpeed } from '@/types';

export function PlaybackControls() {
  const mode = usePlaybackStore((s) => s.mode);

  if (mode === 'review') return <ReviewControls />;

  return <NormalControls />;
}

function NormalControls() {
  const { mode, isPaused, speed, setMode, setSpeed, togglePause } = usePlaybackStore();

  return (
    <div className="absolute bottom-0 left-0 right-0 p-4 flex flex-col gap-3 bg-gradient-to-t from-black/60 to-transparent">
      <div className="flex justify-center gap-1 bg-gray-900/80 rounded-xl p-1">
        {(['manual', 'auto', 'review'] as PlaybackMode[]).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              mode === m ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            {m === 'manual' ? '手动' : m === 'auto' ? '自动' : '自测'}
          </button>
        ))}
      </div>

      {mode === 'auto' && (
        <div className="flex items-center justify-center gap-2">
          <button onClick={togglePause} className="p-2 text-white/80 hover:text-white">
            {isPaused ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>
            )}
          </button>
          {(['slow', 'normal', 'fast'] as PlaybackSpeed[]).map((s) => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              className={`px-3 py-1 rounded-lg text-xs transition-colors ${
                speed === s ? 'bg-gray-700 text-white' : 'text-gray-500 hover:text-white'
              }`}
            >
              {s === 'slow' ? '慢 8s' : s === 'normal' ? '中 5s' : '快 3s'}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ReviewControls() {
  const currentIndex = usePlaybackStore((s) => s.currentIndex);
  const isFlipped = usePlaybackStore((s) => s.isFlipped);
  const flip = usePlaybackStore((s) => s.flip);
  const cards = usePipelineStore((s) => s.cards);
  const mark = useReviewStore((s) => s.mark);

  const nodeId = cards[currentIndex]?.node.id;

  return (
    <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/60 to-transparent">
      <div className="flex justify-center gap-4">
        {isFlipped ? (
          <>
            <button
              onClick={() => { mark(nodeId, 'forgotten'); flip(); }}
              className="px-6 py-3 rounded-xl bg-red-600/80 text-white font-medium active:scale-95 transition-transform"
            >
              没记住
            </button>
            <button
              onClick={() => { mark(nodeId, 'remembered'); flip(); }}
              className="px-6 py-3 rounded-xl bg-green-600/80 text-white font-medium active:scale-95 transition-transform"
            >
              记住了
            </button>
          </>
        ) : (
          <p className="text-gray-400 text-sm">点击卡片查看内容，然后自评</p>
        )}
      </div>
    </div>
  );
}
