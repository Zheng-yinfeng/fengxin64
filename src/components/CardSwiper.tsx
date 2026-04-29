'use client';
import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { MemoryCard as MemoryCardType } from '@/types';
import { usePlaybackStore } from '@/lib/store';
import { MemoryCard } from './MemoryCard';
import { SPEED_MS } from '@/types';

interface Props {
  cards: MemoryCardType[];
}

export function CardSwiper({ cards }: Props) {
  const touchStartX = useRef(0);
  const {
    mode, currentIndex, isFlipped, isPaused, speed,
    goNext, goPrev, flip,
  } = usePlaybackStore();

  const total = cards.length;
  const currentCard = cards[currentIndex];

  // Auto-play
  useEffect(() => {
    if (mode !== 'auto' || isPaused) return;
    const ms = SPEED_MS[speed];
    const timer = setInterval(() => goNext(total), ms);
    return () => clearInterval(timer);
  }, [mode, isPaused, speed, currentIndex, total, goNext]);

  // Touch swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 60) {
      if (diff > 0) { goNext(total); } else { goPrev(); }
    }
  };

  if (!currentCard) return null;

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Progress indicator */}
      <div className="absolute top-4 left-0 right-0 z-10 flex justify-center">
        <span className="px-3 py-1 rounded-full bg-black/50 text-white/80 text-sm backdrop-blur">
          {currentIndex + 1} / {total}
        </span>
      </div>

      {/* Card */}
      <div className="absolute inset-4 top-12 bottom-24">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentCard.node.id}
            className="w-full h-full"
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100 }}
            transition={{ duration: 0.3 }}
          >
            <MemoryCard card={currentCard} isFlipped={isFlipped} onFlip={flip} />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation arrows */}
      <button
        aria-label="上一张"
        className="absolute left-2 top-1/2 -translate-y-1/2 p-2 text-white/50 hover:text-white transition-colors z-10"
        onClick={() => goPrev()}
        disabled={currentIndex === 0}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
      </button>
      <button
        aria-label="下一张"
        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-white/50 hover:text-white transition-colors z-10"
        onClick={() => goNext(total)}
        disabled={currentIndex === total - 1}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6" /></svg>
      </button>
    </div>
  );
}
