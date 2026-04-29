export interface SemanticNode {
  id: string;
  title: string;
  keyPoint: string;
  keywords: string[];
  order: number;
  imagePrompt: string;
}

export interface MemoryCard {
  node: SemanticNode;
  imageUrl: string | null;
}

export type PipelineStep = 'idle' | 'splitting' | 'generating-images' | 'ready' | 'error';

export interface PipelineProgress {
  step: PipelineStep;
  done: number;
  total: number;
  message: string;
}

export type PlaybackMode = 'manual' | 'auto' | 'review';

export type PlaybackSpeed = 'slow' | 'normal' | 'fast';

export const SPEED_MS: Record<PlaybackSpeed, number> = {
  slow: 8000,
  normal: 5000,
  fast: 3000,
};

export type ReviewResult = 'remembered' | 'forgotten';

export interface ReviewRecord {
  cardId: string;
  result: ReviewResult;
  timestamp: number;
}
