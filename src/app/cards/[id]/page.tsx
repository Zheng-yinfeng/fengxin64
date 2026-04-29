'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CardSwiper } from '@/components/CardSwiper';
import { PlaybackControls } from '@/components/PlaybackControls';
import { usePipelineStore, usePlaybackStore } from '@/lib/store';

export default function CardsPage() {
  const router = useRouter();
  const cards = usePipelineStore((s) => s.cards);
  const status = usePipelineStore((s) => s.status);
  const resetPlayback = usePlaybackStore((s) => s.resetPlayback);

  useEffect(() => {
    if (status !== 'ready' || cards.length === 0) {
      router.replace('/');
    }
  }, [status, cards, router]);

  useEffect(() => {
    resetPlayback();
  }, [resetPlayback]);

  if (status !== 'ready' || cards.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        跳转中...
      </div>
    );
  }

  return (
    <main className="relative h-full bg-black">
      <CardSwiper cards={cards} />
      <PlaybackControls />
    </main>
  );
}
