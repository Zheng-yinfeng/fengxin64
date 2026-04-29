'use client';
import { useRouter } from 'next/navigation';
import { InputPanel } from '@/components/InputPanel';
import { ProgressOverlay } from '@/components/ProgressOverlay';
import { usePipelineStore } from '@/lib/store';
import type { MemoryCard, PipelineProgress } from '@/types';

export default function HomePage() {
  const router = useRouter();
  const status = usePipelineStore((s) => s.status);
  const submit = usePipelineStore((s) => s.submit);
  const setProgress = usePipelineStore((s) => s.setProgress);
  const setCards = usePipelineStore((s) => s.setCards);
  const setError = usePipelineStore((s) => s.setError);

  const isProcessing = status === 'splitting' || status === 'generating-images';

  const handleSubmit = async (text: string) => {
    submit(text);
    const sessionId = crypto.randomUUID();

    try {
      const response = await fetch('/api/split', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) {
        const err = await response.json();
        setError(err.error ?? '请求失败');
        return;
      }

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        let currentEvent = '';
        for (const line of lines) {
          if (line.startsWith('event: ')) {
            currentEvent = line.slice(7).trim();
          } else if (line.startsWith('data: ') && currentEvent) {
            try {
              const data = JSON.parse(line.slice(6));
              if (currentEvent === 'progress') {
                setProgress(data as PipelineProgress);
              } else if (currentEvent === 'cards') {
                setCards(data as MemoryCard[]);
                router.push(`/cards/${sessionId}`);
              } else if (currentEvent === 'error') {
                setError(data.message);
              }
            } catch { /* malformed JSON line, skip */ }
            currentEvent = '';
          }
        }
      }
    } catch {
      setError('网络请求失败，请检查网络连接');
    }
  };

  return (
    <main className="relative h-full">
      <InputPanel onSubmit={handleSubmit} disabled={isProcessing} />
      <ProgressOverlay />
    </main>
  );
}
