'use client';
/* eslint-disable @next/next/no-img-element */
import { useState } from 'react';
import type { MemoryCard as MemoryCardType } from '@/types';
import { FallbackCard } from './FallbackCard';

interface Props {
  card: MemoryCardType;
  isFlipped: boolean;
  onFlip: () => void;
}

export function MemoryCard({ card, isFlipped, onFlip }: Props) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div
      className="relative w-full h-full cursor-pointer [perspective:1000px]"
      onClick={onFlip}
    >
      <div
        className={`relative w-full h-full transition-transform duration-500 [transform-style:preserve-3d]
                    ${isFlipped ? 'card-flipped' : ''}`}
      >
        {/* Front face — image */}
        <div className="card-face absolute inset-0 rounded-2xl overflow-hidden bg-gray-900 border border-gray-800">
          {card.imageUrl && !imageFailed ? (
            <img
              src={card.imageUrl}
              alt={card.node.title}
              className="w-full h-full object-cover"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <FallbackCard title={card.node.title} keywords={card.node.keywords} />
          )}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4">
            <h2 className="text-lg font-bold text-white">{card.node.title}</h2>
          </div>
        </div>

        {/* Back face — text */}
        <div className="card-face card-back absolute inset-0 rounded-2xl overflow-hidden bg-gray-900 border border-gray-800 p-6 flex flex-col justify-center items-center gap-4">
          <h2 className="text-xl font-bold">{card.node.title}</h2>
          <p className="text-gray-300 text-center text-sm leading-relaxed">{card.node.keyPoint}</p>
          <div className="flex flex-wrap gap-2 justify-center">
            {card.node.keywords.map((kw) => (
              <span key={kw} className="px-3 py-1 rounded-full bg-blue-900/50 text-blue-300 text-xs">
                #{kw}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
