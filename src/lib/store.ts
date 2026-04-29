import { create } from 'zustand';
import type { MemoryCard, PipelineProgress, PipelineStep, PlaybackMode, PlaybackSpeed, ReviewResult } from '@/types';

// PipelineStore
interface PipelineState {
  status: PipelineStep;
  progress: PipelineProgress | null;
  text: string;
  cards: MemoryCard[];
  error: string | null;
  submit: (text: string) => void;
  setProgress: (p: PipelineProgress) => void;
  setCards: (cards: MemoryCard[]) => void;
  setError: (err: string) => void;
  reset: () => void;
}

export const usePipelineStore = create<PipelineState>((set) => ({
  status: 'idle',
  progress: null,
  text: '',
  cards: [],
  error: null,

  submit: (text) => set({ text, cards: [], status: 'idle', error: null, progress: null }),

  setProgress: (progress) => set({ progress, status: progress.step }),

  setCards: (cards) => set({ cards, status: 'ready', progress: null }),

  setError: (error) => set({ error, status: 'error' }),

  reset: () => set({ status: 'idle', progress: null, text: '', cards: [], error: null }),
}));

// PlaybackStore
interface PlaybackState {
  mode: PlaybackMode;
  currentIndex: number;
  speed: PlaybackSpeed;
  isFlipped: boolean;
  isPaused: boolean;
  goNext: (total: number) => void;
  goPrev: () => void;
  flip: () => void;
  setMode: (mode: PlaybackMode) => void;
  setSpeed: (speed: PlaybackSpeed) => void;
  togglePause: () => void;
  resetPlayback: () => void;
}

export const usePlaybackStore = create<PlaybackState>((set) => ({
  mode: 'manual',
  currentIndex: 0,
  speed: 'normal',
  isFlipped: false,
  isPaused: false,

  goNext: (total) => set((s) => ({ currentIndex: Math.min(s.currentIndex + 1, total - 1), isFlipped: false })),

  goPrev: () => set((s) => ({ currentIndex: Math.max(s.currentIndex - 1, 0), isFlipped: false })),

  flip: () => set((s) => ({ isFlipped: !s.isFlipped })),

  setMode: (mode) => set({ mode, isFlipped: false }),

  setSpeed: (speed) => set({ speed }),

  togglePause: () => set((s) => ({ isPaused: !s.isPaused })),

  resetPlayback: () => set({ currentIndex: 0, isFlipped: false, isPaused: false, mode: 'manual' }),
}));

// ReviewStore
interface ReviewState {
  results: Map<string, ReviewResult>;
  mark: (cardId: string, result: ReviewResult) => void;
  score: () => { remembered: number; forgotten: number; total: number };
  clearResults: () => void;
}

export const useReviewStore = create<ReviewState>((set, get) => ({
  results: new Map(),

  mark: (cardId, result) =>
    set((s) => {
      const next = new Map(s.results);
      next.set(cardId, result);
      return { results: next };
    }),

  score: () => {
    const results = get().results;
    let remembered = 0;
    let forgotten = 0;
    results.forEach((v) => (v === 'remembered' ? remembered++ : forgotten++));
    return { remembered, forgotten, total: results.size };
  },

  clearResults: () => set({ results: new Map() }),
}));
