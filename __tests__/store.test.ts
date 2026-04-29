import { describe, it, expect, beforeEach } from 'vitest';
import { usePipelineStore, usePlaybackStore, useReviewStore } from '@/lib/store';

describe('usePipelineStore', () => {
  beforeEach(() => {
    usePipelineStore.setState({
      status: 'idle',
      progress: null,
      text: '',
      cards: [],
      error: null,
    });
  });

  it('initial state is idle with empty cards', () => {
    const s = usePipelineStore.getState();
    expect(s.status).toBe('idle');
    expect(s.cards).toEqual([]);
    expect(s.text).toBe('');
  });

  it('submit sets text and resets cards', () => {
    usePipelineStore.getState().submit('测试文本');
    const s = usePipelineStore.getState();
    expect(s.text).toBe('测试文本');
    expect(s.cards).toEqual([]);
  });

  it('setProgress updates progress', () => {
    usePipelineStore.getState().setProgress({ step: 'splitting', done: 1, total: 8, message: '拆分中' });
    const s = usePipelineStore.getState();
    expect(s.progress?.total).toBe(8);
  });

  it('setCards sets cards and status ready', () => {
    const cards = [{ node: { id: '1', title: '测试', keyPoint: '内容', keywords: ['a'], order: 1, imagePrompt: '' }, imageUrl: null }];
    usePipelineStore.getState().setCards(cards);
    const s = usePipelineStore.getState();
    expect(s.cards).toHaveLength(1);
    expect(s.status).toBe('ready');
  });

  it('setError sets status to error', () => {
    usePipelineStore.getState().setError('API 错误');
    const s = usePipelineStore.getState();
    expect(s.status).toBe('error');
    expect(s.error).toBe('API 错误');
  });

  it('reset clears everything', () => {
    usePipelineStore.setState({ status: 'ready', cards: [{ node: { id: '1', title: 'x', keyPoint: 'x', keywords: [], order: 1, imagePrompt: '' }, imageUrl: null }], text: 'abc' });
    usePipelineStore.getState().reset();
    const s = usePipelineStore.getState();
    expect(s.status).toBe('idle');
    expect(s.cards).toEqual([]);
    expect(s.text).toBe('');
  });
});

describe('usePlaybackStore', () => {
  beforeEach(() => {
    usePlaybackStore.setState({ mode: 'manual', currentIndex: 0, speed: 'normal', isFlipped: false, isPaused: false });
  });

  it('goNext increments index, bounded by card count', () => {
    usePlaybackStore.getState().goNext(10);
    expect(usePlaybackStore.getState().currentIndex).toBe(1);
  });

  it('goNext does not exceed total-1', () => {
    usePlaybackStore.setState({ currentIndex: 2 });
    usePlaybackStore.getState().goNext(3);
    expect(usePlaybackStore.getState().currentIndex).toBe(2);
  });

  it('goPrev decrements index, minimum 0', () => {
    usePlaybackStore.setState({ currentIndex: 1 });
    usePlaybackStore.getState().goPrev();
    expect(usePlaybackStore.getState().currentIndex).toBe(0);
  });

  it('goPrev does not go below 0', () => {
    usePlaybackStore.getState().goPrev();
    expect(usePlaybackStore.getState().currentIndex).toBe(0);
  });

  it('flip toggles isFlipped', () => {
    usePlaybackStore.getState().flip();
    expect(usePlaybackStore.getState().isFlipped).toBe(true);
    usePlaybackStore.getState().flip();
    expect(usePlaybackStore.getState().isFlipped).toBe(false);
  });

  it('setMode changes mode and resets flip', () => {
    usePlaybackStore.setState({ isFlipped: true });
    usePlaybackStore.getState().setMode('review');
    const s = usePlaybackStore.getState();
    expect(s.mode).toBe('review');
    expect(s.isFlipped).toBe(false);
  });

  it('togglePause toggles pause state', () => {
    usePlaybackStore.getState().togglePause();
    expect(usePlaybackStore.getState().isPaused).toBe(true);
    usePlaybackStore.getState().togglePause();
    expect(usePlaybackStore.getState().isPaused).toBe(false);
  });

  it('resetPlayback returns to defaults', () => {
    usePlaybackStore.setState({ currentIndex: 5, isFlipped: true, isPaused: true });
    usePlaybackStore.getState().resetPlayback();
    const s = usePlaybackStore.getState();
    expect(s.currentIndex).toBe(0);
    expect(s.isFlipped).toBe(false);
    expect(s.isPaused).toBe(false);
  });
});

describe('useReviewStore', () => {
  beforeEach(() => {
    useReviewStore.setState({ results: new Map() });
  });

  it('mark sets a result for a card', () => {
    useReviewStore.getState().mark('card1', 'remembered');
    expect(useReviewStore.getState().results.get('card1')).toBe('remembered');
  });

  it('score calculates remembered vs forgotten', () => {
    const store = useReviewStore.getState();
    store.mark('c1', 'remembered');
    store.mark('c2', 'forgotten');
    store.mark('c3', 'remembered');
    expect(store.score()).toEqual({ remembered: 2, forgotten: 1, total: 3 });
  });

  it('clearResults empties the map', () => {
    useReviewStore.getState().mark('c1', 'remembered');
    useReviewStore.getState().clearResults();
    expect(useReviewStore.getState().results.size).toBe(0);
  });
});
