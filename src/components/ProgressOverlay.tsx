'use client';
import { usePipelineStore } from '@/lib/store';

export function ProgressOverlay() {
  const status = usePipelineStore((s) => s.status);
  const progress = usePipelineStore((s) => s.progress);
  const error = usePipelineStore((s) => s.error);

  if (status === 'idle' || status === 'ready') return null;

  const isError = status === 'error';

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-6 p-8">
        {isError ? (
          <>
            <div className="text-4xl">!</div>
            <p className="text-red-400 text-center">{error}</p>
            <button
              onClick={() => usePipelineStore.getState().reset()}
              className="px-6 py-2 rounded-xl bg-gray-700 text-white"
            >
              返回重试
            </button>
          </>
        ) : (
          <>
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-gray-300 text-sm">{progress?.message ?? '处理中...'}</p>
            {progress && progress.total > 0 && (
              <div className="w-48 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 rounded-full transition-all duration-500"
                  style={{ width: `${(progress.done / progress.total) * 100}%` }}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
