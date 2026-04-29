import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryCard } from '@/components/MemoryCard';
import type { MemoryCard as MemoryCardType } from '@/types';

const mockCard: MemoryCardType = {
  node: {
    id: 'n1',
    title: 'Q2营收增长',
    keyPoint: '公司Q2营收达3.2亿，同比增长20%',
    keywords: ['营收', 'Q2', '增长'],
    order: 1,
    imagePrompt: 'test prompt',
  },
  imageUrl: 'https://example.com/img.png',
};

const mockCardNoImage: MemoryCardType = {
  ...mockCard,
  imageUrl: null,
};

describe('MemoryCard', () => {
  it('renders image when imageUrl provided', () => {
    render(<MemoryCard card={mockCard} isFlipped={false} onFlip={vi.fn()} />);
    const img = screen.getByAltText('Q2营收增长') as HTMLImageElement;
    expect(img.src).toBe('https://example.com/img.png');
  });

  it('renders title on front face', () => {
    render(<MemoryCard card={mockCard} isFlipped={false} onFlip={vi.fn()} />);
    const titles = screen.getAllByText('Q2营收增长');
    expect(titles.length).toBeGreaterThanOrEqual(1);
  });

  it('shows fallback when imageUrl is null', () => {
    render(<MemoryCard card={mockCardNoImage} isFlipped={false} onFlip={vi.fn()} />);
    const titles = screen.getAllByText('Q2营收增长');
    expect(titles.length).toBeGreaterThanOrEqual(1);
  });

  it('shows keyPoint on back face when flipped', () => {
    render(<MemoryCard card={mockCard} isFlipped={true} onFlip={vi.fn()} />);
    expect(screen.getByText('公司Q2营收达3.2亿，同比增长20%')).toBeTruthy();
  });

  it('shows keywords on back face when flipped', () => {
    render(<MemoryCard card={mockCard} isFlipped={true} onFlip={vi.fn()} />);
    expect(screen.getByText('#营收')).toBeTruthy();
    expect(screen.getByText('#Q2')).toBeTruthy();
    expect(screen.getByText('#增长')).toBeTruthy();
  });

  it('calls onFlip when clicked', () => {
    const onFlip = vi.fn();
    render(<MemoryCard card={mockCard} isFlipped={false} onFlip={onFlip} />);
    const container = screen.getAllByText('Q2营收增长')[0].closest('[class*="cursor-pointer"]')!;
    fireEvent.click(container);
    expect(onFlip).toHaveBeenCalledOnce();
  });
});
