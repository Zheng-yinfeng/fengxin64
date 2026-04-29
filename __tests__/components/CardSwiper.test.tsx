import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CardSwiper } from '@/components/CardSwiper';
import { usePlaybackStore } from '@/lib/store';
import type { MemoryCard as MemoryCardType } from '@/types';

const cards: MemoryCardType[] = [
  { node: { id: '1', title: 'Card 1', keyPoint: 'Point 1', keywords: ['a'], order: 1, imagePrompt: '' }, imageUrl: null },
  { node: { id: '2', title: 'Card 2', keyPoint: 'Point 2', keywords: ['b'], order: 2, imagePrompt: '' }, imageUrl: null },
  { node: { id: '3', title: 'Card 3', keyPoint: 'Point 3', keywords: ['c'], order: 3, imagePrompt: '' }, imageUrl: null },
];

describe('CardSwiper', () => {
  beforeEach(() => {
    usePlaybackStore.setState({ mode: 'manual', currentIndex: 0, isFlipped: false, isPaused: false, speed: 'normal' });
  });

  it('renders current card title', () => {
    render(<CardSwiper cards={cards} />);
    const titles = screen.getAllByText('Card 1');
    expect(titles.length).toBeGreaterThanOrEqual(1);
  });

  it('renders progress indicator', () => {
    render(<CardSwiper cards={cards} />);
    expect(screen.getByText('1 / 3')).toBeTruthy();
  });

  it('navigates next on right arrow click', () => {
    render(<CardSwiper cards={cards} />);
    fireEvent.click(screen.getByLabelText('下一张'));
    expect(usePlaybackStore.getState().currentIndex).toBe(1);
  });

  it('navigates prev on left arrow click', () => {
    usePlaybackStore.setState({ currentIndex: 2 });
    render(<CardSwiper cards={cards} />);
    fireEvent.click(screen.getByLabelText('上一张'));
    expect(usePlaybackStore.getState().currentIndex).toBe(1);
  });

  it('flips card on card click', () => {
    render(<CardSwiper cards={cards} />);
    const container = screen.getAllByText('Card 1')[0].closest('[class*="cursor-pointer"]')!;
    fireEvent.click(container);
    expect(usePlaybackStore.getState().isFlipped).toBe(true);
  });
});
