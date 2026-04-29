# MemFlow 文本转视觉记忆流 — 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建 MemFlow MVP — 文本输入→AI 拆分语义节点→DALL-E 配图→滑动卡片流播放+自测

**Architecture:** Next.js 14 App Router 全栈一体式，API Routes 做 BFF 层代理 Claude + DALL-E API，Zustand 管理客户端状态，SSE 推送管线进度

**Tech Stack:** Next.js 14, React 18, TypeScript, Zustand, Tailwind CSS, Framer Motion, Anthropic SDK, OpenAI SDK, Vitest, @testing-library/react

---

## 文件结构规划

```
memflow/
├── app/
│   ├── layout.tsx                # 根布局，全局样式
│   ├── page.tsx                  # 首页 — 文本输入 + 提交触发管线
│   ├── cards/[id]/page.tsx       # 卡片播放页 — 读取 store 渲染滑动流
│   ├── api/
│   │   └── split/route.ts        # POST SSE — 文本→Claude 拆分→DALL-E 生图
│   └── globals.css               # Tailwind 指令 + 卡片动画
├── src/
│   ├── types/
│   │   └── index.ts              # SemanticNode, MemoryCard, PipelineProgress
│   ├── lib/
│   │   ├── anthropic.ts          # Anthropic SDK 封装 (单次调用)
│   │   ├── dalle.ts              # DALL-E 图片生成 (并行限流)
│   │   └── store.ts              # pipelineStore, playbackStore, reviewStore
│   └── components/
│       ├── InputPanel.tsx        # 文本输入区域 + 示例按钮
│       ├── ProgressOverlay.tsx    # 处理进度模态框
│       ├── CardSwiper.tsx        # 滑动卡片容器
│       ├── MemoryCard.tsx        # 单张记忆卡片（含翻转动画）
│       ├── PlaybackControls.tsx  # 播放控制条（模式/速度/暂停）
│       └── FallbackCard.tsx      # 图片加载失败降级色彩卡片
├── __tests__/
│   ├── store.test.ts             # Zustand store 单元测试
│   ├── components/
│   │   ├── MemoryCard.test.tsx   # 卡片翻转 + 降级渲染
│   │   ├── CardSwiper.test.tsx   # 滑动导航
│   │   └── InputPanel.test.tsx   # 输入验证
│   └── api/
│       └── split.test.ts         # SSE 流格式验证
├── .env.local                    # ANTHROPIC_API_KEY, OPENAI_API_KEY
├── tailwind.config.ts
├── next.config.js
├── tsconfig.json
├── vitest.config.ts
└── package.json
```

**边界决策：**
- MemoryCard 负责单卡渲染+翻转，不持有滑动手势逻辑（由 CardSwiper 管理）
- PlaybackControls 只发指令（设置 mode/speed），CardSwiper 消费 playbackStore 执行效果
- API route 是唯一的服务端代码，承担全部 AI 调用和 SSE 推送
- 复习结果存 localStorage，ReviewStore 负责读写

---

### Task 1: 项目脚手架

**Files:**
- Create: `memflow/package.json`
- Create: `memflow/tsconfig.json`
- Create: `memflow/next.config.js`
- Create: `memflow/tailwind.config.ts`
- Create: `memflow/postcss.config.js`
- Create: `memflow/vitest.config.ts`
- Create: `memflow/app/globals.css`
- Create: `memflow/app/layout.tsx`
- Create: `memflow/.env.local`

- [ ] **Step 1: 初始化项目**

```bash
cd c:/Users/BBG/.claude/fengxin64
npx create-next-app@14 memflow --typescript --tailwind --eslint --app --src-dir
cd memflow
npm install zustand framer-motion @anthropic-ai/sdk openai
npm install -D vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom
```

Expected: 项目创建成功，依赖安装完成。

- [ ] **Step 2: 配置 vitest.config.ts**

```typescript
// memflow/vitest.config.ts
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: [],
    globals: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

- [ ] **Step 3: 配置 .env.local**

```bash
# memflow/.env.local
ANTHROPIC_API_KEY=sk-ant-xxx
OPENAI_API_KEY=sk-xxx
```

- [ ] **Step 4: 写 globals.css**

```css
/* memflow/app/globals.css */
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { height: 100%; overflow: hidden; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: #0f0f0f;
    color: #f0f0f0;
  }
}

@layer components {
  .card-face {
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
  }
  .card-back {
    transform: rotateY(180deg);
  }
  .card-flipped {
    transform: rotateY(180deg);
  }
}
```

- [ ] **Step 5: 写 layout.tsx**

```tsx
// memflow/app/layout.tsx
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MemFlow - 视觉记忆流',
  description: '将文本转化为视觉记忆卡片流',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="h-screen max-w-md mx-auto overflow-hidden relative bg-black">
        {children}
      </body>
    </html>
  );
}
```

- [ ] **Step 6: 运行构建验证脚手架**

```bash
cd c:/Users/BBG/.claude/fengxin64/memflow
npm run build
```

Expected: BUILD SUCCESSFUL.

- [ ] **Step 7: 提交**

```bash
git add memflow/
git commit -m "feat: scaffold MemFlow project with Next.js, Tailwind, Zustand, Framer Motion

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 2: 类型定义

**Files:**
- Create: `memflow/src/types/index.ts`

- [ ] **Step 1: 写类型文件**

```typescript
// memflow/src/types/index.ts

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
```

- [ ] **Step 2: 运行 TypeScript 检查**

```bash
cd c:/Users/BBG/.claude/fengxin64/memflow
npx tsc --noEmit
```

Expected: No errors.

- [ ] **Step 3: 提交**

```bash
git add memflow/src/types/index.ts
git commit -m "feat: define core types (SemanticNode, MemoryCard, PipelineProgress)

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 3: Zustand Store

**Files:**
- Create: `memflow/src/lib/store.ts`
- Create: `memflow/__tests__/store.test.ts`

- [ ] **Step 1: 写测试 (TDD)**

```typescript
// memflow/__tests__/store.test.ts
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
```

- [ ] **Step 2: 运行测试确认失败**

```bash
cd c:/Users/BBG/.claude/fengxin64/memflow
npx vitest run __tests__/store.test.ts
```

Expected: FAIL — store module not found.

- [ ] **Step 3: 实现 store**

```typescript
// memflow/src/lib/store.ts
import { create } from 'zustand';
import type { MemoryCard, PipelineProgress, PipelineStep, PlaybackMode, PlaybackSpeed, ReviewResult } from '@/types';

// ── PipelineStore ──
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

// ── PlaybackStore ──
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

// ── ReviewStore ──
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
```

- [ ] **Step 4: 运行测试确认通过**

```bash
cd c:/Users/BBG/.claude/fengxin64/memflow
npx vitest run __tests__/store.test.ts
```

Expected: ALL 13 tests PASS.

- [ ] **Step 5: 提交**

```bash
git add memflow/src/lib/store.ts memflow/__tests__/store.test.ts
git commit -m "feat: implement Zustand stores (pipeline, playback, review) with TDD

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 4: AI 客户端封装

**Files:**
- Create: `memflow/src/lib/anthropic.ts`
- Create: `memflow/src/lib/dalle.ts`

- [ ] **Step 1: 写 Anthropic 客户端**

```typescript
// memflow/src/lib/anthropic.ts
import Anthropic from '@anthropic-ai/sdk';
import type { SemanticNode } from '@/types';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `你是一个会议纪要/长文本的语义拆分专家。将用户给出的文本拆分为若干独立的语义节点。每个节点代表一个可独立记忆的知识点。

规则：
1. 拆分数量：每200-300字拆1个节点，总数控制在5-20个
2. 每个节点必须包含完整语义，不依赖上下文即可理解
3. 按原文逻辑顺序排列
4. title≤12汉字，keyPoint≤40汉字
5. 每个节点附带3-5个关联关键词
6. 如果是会议纪要，保留"谁-做了什么-结论"结构
7. 为每个节点生成英语DALL-E image prompt（≤200字符），抽象概念使用隐喻/象征风格，统一使用现代扁平插画风格（modern flat illustration style）

返回纯JSON，不要markdown代码块:
{
  "nodes": [
    {
      "id": "n1",
      "title": "...",
      "keyPoint": "...",
      "keywords": ["...", "..."],
      "order": 1,
      "imagePrompt": "..."
    }
  ]
}`;

interface SplitResult {
  nodes: SemanticNode[];
}

export async function splitText(text: string): Promise<SemanticNode[]> {
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: text }],
  });

  const content = response.content[0];
  if (content.type !== 'text') {
    throw new Error('Unexpected Claude response type');
  }

  const jsonText = content.text.trim();
  const parsed: SplitResult = JSON.parse(jsonText);

  if (!parsed.nodes || !Array.isArray(parsed.nodes)) {
    throw new Error('Invalid response: missing nodes array');
  }

  return parsed.nodes;
}
```

- [ ] **Step 2: 写 DALL-E 客户端**

```typescript
// memflow/src/lib/dalle.ts
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function generateOneImage(prompt: string): Promise<string | null> {
  try {
    const response = await openai.images.generate({
      model: 'dall-e-3',
      prompt,
      n: 1,
      size: '1024x1024',
      quality: 'standard',
    });
    return response.data[0]?.url ?? null;
  } catch {
    return null;
  }
}

export async function generateImages(
  prompts: Array<{ id: string; prompt: string }>,
  onProgress: (done: number, total: number) => void,
): Promise<Map<string, string | null>> {
  const results = new Map<string, string | null>();
  const concurrency = 3;

  for (let i = 0; i < prompts.length; i += concurrency) {
    const batch = prompts.slice(i, i + concurrency);
    const batchResults = await Promise.all(
      batch.map(async (item) => {
        const url = await generateOneImage(item.prompt);
        results.set(item.id, url);
        return url;
      }),
    );

    const done = Math.min(i + concurrency, prompts.length);
    onProgress(done, prompts.length);
  }

  return results;
}
```

- [ ] **Step 3: 运行 TypeScript 检查**

```bash
cd c:/Users/BBG/.claude/fengxin64/memflow
npx tsc --noEmit
```

Expected: No errors.

- [ ] **Step 4: 提交**

```bash
git add memflow/src/lib/anthropic.ts memflow/src/lib/dalle.ts
git commit -m "feat: add AI client wrappers (Claude text splitting + DALL-E image generation)

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 5: InputPanel 组件

**Files:**
- Create: `memflow/src/components/InputPanel.tsx`
- Create: `memflow/__tests__/components/InputPanel.test.tsx`

- [ ] **Step 1: 写测试 (TDD)**

```typescript
// memflow/__tests__/components/InputPanel.test.tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InputPanel } from '@/components/InputPanel';

describe('InputPanel', () => {
  it('renders textarea and submit button', () => {
    render(<InputPanel onSubmit={vi.fn()} disabled={false} />);
    expect(screen.getByPlaceholderText(/会议纪要/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /生成记忆卡片/ })).toBeTruthy();
  });

  it('button disabled when text is empty', () => {
    render(<InputPanel onSubmit={vi.fn()} disabled={false} />);
    expect(screen.getByRole('button', { name: /生成记忆卡片/ })).toHaveProperty('disabled', true);
  });

  it('button disabled when disabled prop is true', async () => {
    const user = userEvent.setup();
    render(<InputPanel onSubmit={vi.fn()} disabled={true} />);
    const textarea = screen.getByPlaceholderText(/会议纪要/);
    await user.type(textarea, '测试文本');
    expect(screen.getByRole('button', { name: /生成记忆卡片/ })).toHaveProperty('disabled', true);
  });

  it('calls onSubmit with text when form submitted', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<InputPanel onSubmit={onSubmit} disabled={false} />);
    const textarea = screen.getByPlaceholderText(/会议纪要/);
    await user.type(textarea, '今日会议讨论了Q2业绩');
    await user.click(screen.getByRole('button', { name: /生成记忆卡片/ }));
    expect(onSubmit).toHaveBeenCalledWith('今日会议讨论了Q2业绩');
  });

  it('fills example text on click', async () => {
    const user = userEvent.setup();
    render(<InputPanel onSubmit={vi.fn()} disabled={false} />);
    await user.click(screen.getByText(/示例/));
    const textarea = screen.getByPlaceholderText(/会议纪要/) as HTMLTextAreaElement;
    expect(textarea.value.length).toBeGreaterThan(0);
  });

  it('shows character count', async () => {
    const user = userEvent.setup();
    render(<InputPanel onSubmit={vi.fn()} disabled={false} />);
    const textarea = screen.getByPlaceholderText(/会议纪要/);
    await user.type(textarea, 'AB');
    expect(screen.getByText('2 / 8000')).toBeTruthy();
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

```bash
cd c:/Users/BBG/.claude/fengxin64/memflow
npx vitest run __tests__/components/InputPanel.test.tsx
```

Expected: FAIL — component not found.

- [ ] **Step 3: 实现 InputPanel**

```tsx
// memflow/src/components/InputPanel.tsx
'use client';
import { useState } from 'react';

const EXAMPLE = `今日产品评审会议纪要：

1. Q2版本规划：确认6月中旬上线新用户引导流程，王磊负责交互设计，下周三出初稿。
2. 技术痛点讨论：后端API响应时间在高峰期接近3秒，张浩提出引入Redis缓存层方案，预计两周完成。
3. 数据分析：上月新增用户留存率下降5个百分点，李明建议优化首次使用体验。`;

interface Props {
  onSubmit: (text: string) => void;
  disabled: boolean;
}

export function InputPanel({ onSubmit, disabled }: Props) {
  const [text, setText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim() && !disabled) {
      onSubmit(text.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full p-4 gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">MemFlow</h1>
        <span className="text-xs text-gray-500">{text.length} / 8000</span>
      </div>

      <textarea
        className="flex-1 w-full resize-none rounded-xl bg-gray-900 border border-gray-700 p-4 text-sm
                   placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors"
        placeholder="粘贴会议纪要或长文本..."
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, 8000))}
        disabled={disabled}
      />

      <button
        type="button"
        className="text-xs text-gray-500 hover:text-blue-400 transition-colors text-left"
        onClick={() => setText(EXAMPLE)}
      >
        试试示例文本 →
      </button>

      <button
        type="submit"
        disabled={!text.trim() || disabled}
        className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700
                   disabled:text-gray-500 text-white font-medium transition-colors"
      >
        生成记忆卡片
      </button>
    </form>
  );
}
```

- [ ] **Step 4: 运行测试确认通过**

```bash
cd c:/Users/BBG/.claude/fengxin64/memflow
npx vitest run __tests__/components/InputPanel.test.tsx
```

Expected: ALL 6 tests PASS.

- [ ] **Step 5: 提交**

```bash
git add memflow/src/components/InputPanel.tsx memflow/__tests__/components/InputPanel.test.tsx
git commit -m "feat: add InputPanel component with validation and example text

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 6: ProgressOverlay 组件

**Files:**
- Create: `memflow/src/components/ProgressOverlay.tsx`

- [ ] **Step 1: 实现 ProgressOverlay（纯展示组件，无复杂逻辑）**

```tsx
// memflow/src/components/ProgressOverlay.tsx
'use client';
import { usePipelineStore } from '@/lib/store';

export function ProgressOverlay() {
  const status = usePipelineStore((s) => s.status);
  const progress = usePipelineStore((s) => s.progress);

  if (status === 'idle' || status === 'ready') return null;

  const isError = status === 'error';
  const error = usePipelineStore((s) => s.error);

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
```

- [ ] **Step 2: 运行 TypeScript 检查**

```bash
cd c:/Users/BBG/.claude/fengxin64/memflow
npx tsc --noEmit
```

Expected: No errors.

- [ ] **Step 3: 提交**

```bash
git add memflow/src/components/ProgressOverlay.tsx
git commit -m "feat: add ProgressOverlay with spinner, progress bar, and error state

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 7: MemoryCard 组件

**Files:**
- Create: `memflow/src/components/MemoryCard.tsx`
- Create: `memflow/src/components/FallbackCard.tsx`
- Create: `memflow/__tests__/components/MemoryCard.test.tsx`

- [ ] **Step 1: 写测试 (TDD)**

```typescript
// memflow/__tests__/components/MemoryCard.test.tsx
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
    expect(screen.getByText('Q2营收增长')).toBeTruthy();
  });

  it('shows fallback when imageUrl is null', () => {
    render(<MemoryCard card={mockCardNoImage} isFlipped={false} onFlip={vi.fn()} />);
    expect(screen.getByText('Q2营收增长')).toBeTruthy();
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
    fireEvent.click(screen.getByAltText('Q2营收增长').parentElement!.parentElement!);
    expect(onFlip).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

```bash
cd c:/Users/BBG/.claude/fengxin64/memflow
npx vitest run __tests__/components/MemoryCard.test.tsx
```

Expected: FAIL — component not found.

- [ ] **Step 3: 实现 FallbackCard**

```tsx
// memflow/src/components/FallbackCard.tsx
const COLORS = [
  'from-blue-600 to-indigo-800',
  'from-emerald-600 to-teal-800',
  'from-violet-600 to-purple-800',
  'from-amber-600 to-orange-800',
  'from-rose-600 to-pink-800',
  'from-cyan-600 to-sky-800',
];

export function FallbackCard({ title, keywords }: { title: string; keywords: string[] }) {
  const gradient = COLORS[title.length % COLORS.length];

  return (
    <div className={`w-full h-full bg-gradient-to-br ${gradient} flex flex-col items-center justify-center p-8`}>
      <span className="text-4xl font-bold text-white/80 mb-4">{title}</span>
      <div className="flex flex-wrap gap-2 justify-center">
        {keywords.slice(0, 3).map((kw) => (
          <span key={kw} className="px-3 py-1 rounded-full bg-white/20 text-white/70 text-xs">
            {kw}
          </span>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: 实现 MemoryCard**

```tsx
// memflow/src/components/MemoryCard.tsx
'use client';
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
        {/* 正面 — 图片 */}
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

        {/* 背面 — 文字 */}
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
```

- [ ] **Step 5: 运行测试确认通过**

```bash
cd c:/Users/BBG/.claude/fengxin64/memflow
npx vitest run __tests__/components/MemoryCard.test.tsx
```

Expected: ALL 6 tests PASS.

- [ ] **Step 6: 提交**

```bash
git add memflow/src/components/MemoryCard.tsx memflow/src/components/FallbackCard.tsx memflow/__tests__/components/MemoryCard.test.tsx
git commit -m "feat: add MemoryCard with 3D flip animation and image fallback

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 8: CardSwiper 组件

**Files:**
- Create: `memflow/src/components/CardSwiper.tsx`
- Create: `memflow/__tests__/components/CardSwiper.test.tsx`

- [ ] **Step 1: 写测试 (TDD)**

```typescript
// memflow/__tests__/components/CardSwiper.test.tsx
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
    usePlaybackStore.setState({ mode: 'manual', currentIndex: 0, isFlipped: false, isPaused: false });
  });

  it('renders current card title', () => {
    render(<CardSwiper cards={cards} />);
    expect(screen.getByText('Card 1')).toBeTruthy();
  });

  it('renders progress indicator', () => {
    render(<CardSwiper cards={cards} />);
    expect(screen.getByText('1 / 3')).toBeTruthy();
  });

  it('navigates next on left arrow click', () => {
    render(<CardSwiper cards={cards} />);
    fireEvent.click(screen.getByLabelText('下一张'));
    expect(usePlaybackStore.getState().currentIndex).toBe(1);
  });

  it('navigates prev on right arrow click', () => {
    usePlaybackStore.setState({ currentIndex: 2 });
    render(<CardSwiper cards={cards} />);
    fireEvent.click(screen.getByLabelText('上一张'));
    expect(usePlaybackStore.getState().currentIndex).toBe(1);
  });

  it('flips card on card click', () => {
    render(<CardSwiper cards={cards} />);
    fireEvent.click(screen.getByText('Card 1'));
    expect(usePlaybackStore.getState().isFlipped).toBe(true);
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

```bash
cd c:/Users/BBG/.claude/fengxin64/memflow
npx vitest run __tests__/components/CardSwiper.test.tsx
```

Expected: FAIL — component not found.

- [ ] **Step 3: 实现 CardSwiper**

```tsx
// memflow/src/components/CardSwiper.tsx
'use client';
import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { MemoryCard as MemoryCardType } from '@/types';
import { usePlaybackStore } from '@/lib/store';
import { usePipelineStore } from '@/lib/store';
import { MemoryCard } from './MemoryCard';
import { SPEED_MS } from '@/types';

interface Props {
  cards: MemoryCardType[];
}

export function CardSwiper({ cards }: Props) {
  const touchStartX = useRef(0);
  const {
    mode, currentIndex, isFlipped, isPaused, speed,
    goNext, goPrev, flip, setMode,
  } = usePlaybackStore();

  const total = cards.length;
  const currentCard = cards[currentIndex];

  // 自动播放
  useEffect(() => {
    if (mode !== 'auto' || isPaused) return;
    const ms = SPEED_MS[speed];
    const timer = setInterval(() => goNext(total), ms);
    return () => clearInterval(timer);
  }, [mode, isPaused, speed, currentIndex, total, goNext]);

  // 触屏滑动
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 60) {
      diff > 0 ? goNext(total) : goPrev();
    }
  };

  if (!currentCard) return null;

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* 进度指示器 */}
      <div className="absolute top-4 left-0 right-0 z-10 flex justify-center">
        <span className="px-3 py-1 rounded-full bg-black/50 text-white/80 text-sm backdrop-blur">
          {currentIndex + 1} / {total}
        </span>
      </div>

      {/* 卡片 */}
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

      {/* 导航箭头 */}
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
```

- [ ] **Step 4: 运行测试确认通过**

```bash
cd c:/Users/BBG/.claude/fengxin64/memflow
npx vitest run __tests__/components/CardSwiper.test.tsx
```

Expected: ALL 5 tests PASS.

- [ ] **Step 5: 提交**

```bash
git add memflow/src/components/CardSwiper.tsx memflow/__tests__/components/CardSwiper.test.tsx
git commit -m "feat: add CardSwiper with gesture navigation, auto-play, and animated transitions

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 9: PlaybackControls 组件

**Files:**
- Create: `memflow/src/components/PlaybackControls.tsx`

- [ ] **Step 1: 实现 PlaybackControls（纯展示组件）**

```tsx
// memflow/src/components/PlaybackControls.tsx
'use client';
import { usePlaybackStore } from '@/lib/store';
import { useReviewStore } from '@/lib/store';
import type { PlaybackMode, PlaybackSpeed } from '@/types';

export function PlaybackControls() {
  const { mode, isPaused, speed, isFlipped, setMode, setSpeed, togglePause } = usePlaybackStore();
  const results = useReviewStore((s) => s.results);

  if (mode === 'review') return <ReviewControls />;

  return (
    <div className="absolute bottom-0 left-0 right-0 p-4 flex flex-col gap-3 bg-gradient-to-t from-black/60 to-transparent">
      {/* 模式切换 */}
      <div className="flex justify-center gap-1 bg-gray-900/80 rounded-xl p-1">
        {(['manual', 'auto', 'review'] as PlaybackMode[]).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              mode === m ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            {m === 'manual' ? '手动' : m === 'auto' ? '自动' : '自测'}
          </button>
        ))}
      </div>

      {/* 速度控制 + 暂停 */}
      {mode === 'auto' && (
        <div className="flex items-center justify-center gap-2">
          <button onClick={togglePause} className="p-2 text-white/80 hover:text-white">
            {isPaused ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>
            )}
          </button>
          {(['slow', 'normal', 'fast'] as PlaybackSpeed[]).map((s) => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              className={`px-3 py-1 rounded-lg text-xs transition-colors ${
                speed === s ? 'bg-gray-700 text-white' : 'text-gray-500 hover:text-white'
              }`}
            >
              {s === 'slow' ? '慢' : s === 'normal' ? '中' : '快'}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ReviewControls() {
  const { isFlipped, flip } = usePlaybackStore();
  const { mark } = useReviewStore();
  const currentCardId = usePlaybackStore.getState();
  const cards = require('@/lib/store').usePipelineStore.getState().cards;
  const nodeId = cards[currentCardId.currentIndex]?.node.id;

  return (
    <div className="flex justify-center gap-4 p-4">
      {isFlipped ? (
        <>
          <button
            onClick={() => { mark(nodeId, 'forgotten'); flip(); }}
            className="px-6 py-3 rounded-xl bg-red-600/80 text-white font-medium active:scale-95 transition-transform"
          >
            没记住
          </button>
          <button
            onClick={() => { mark(nodeId, 'remembered'); flip(); }}
            className="px-6 py-3 rounded-xl bg-green-600/80 text-white font-medium active:scale-95 transition-transform"
          >
            记住了
          </button>
        </>
      ) : (
        <p className="text-gray-400 text-sm">点击卡片查看内容，然后自评</p>
      )}
    </div>
  );
}
```

Wait — `ReviewControls` has a bug with the `require` call. Let me fix that to use the hook properly.

- [ ] **Step 1 revised: 实现 PlaybackControls**

```tsx
// memflow/src/components/PlaybackControls.tsx
'use client';
import { usePlaybackStore, usePipelineStore, useReviewStore } from '@/lib/store';
import type { PlaybackMode, PlaybackSpeed } from '@/types';

export function PlaybackControls() {
  const mode = usePlaybackStore((s) => s.mode);

  if (mode === 'review') return <ReviewControls />;

  return <NormalControls />;
}

function NormalControls() {
  const { mode, isPaused, speed, setMode, setSpeed, togglePause } = usePlaybackStore();

  return (
    <div className="absolute bottom-0 left-0 right-0 p-4 flex flex-col gap-3 bg-gradient-to-t from-black/60 to-transparent">
      <div className="flex justify-center gap-1 bg-gray-900/80 rounded-xl p-1">
        {(['manual', 'auto', 'review'] as PlaybackMode[]).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              mode === m ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            {m === 'manual' ? '手动' : m === 'auto' ? '自动' : '自测'}
          </button>
        ))}
      </div>

      {mode === 'auto' && (
        <div className="flex items-center justify-center gap-2">
          <button onClick={togglePause} className="p-2 text-white/80 hover:text-white">
            {isPaused ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>
            )}
          </button>
          {(['slow', 'normal', 'fast'] as PlaybackSpeed[]).map((s) => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              className={`px-3 py-1 rounded-lg text-xs transition-colors ${
                speed === s ? 'bg-gray-700 text-white' : 'text-gray-500 hover:text-white'
              }`}
            >
              {s === 'slow' ? '慢 8s' : s === 'normal' ? '中 5s' : '快 3s'}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ReviewControls() {
  const currentIndex = usePlaybackStore((s) => s.currentIndex);
  const isFlipped = usePlaybackStore((s) => s.isFlipped);
  const flip = usePlaybackStore((s) => s.flip);
  const cards = usePipelineStore((s) => s.cards);
  const mark = useReviewStore((s) => s.mark);

  const nodeId = cards[currentIndex]?.node.id;

  return (
    <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/60 to-transparent">
      <div className="flex justify-center gap-4">
        {isFlipped ? (
          <>
            <button
              onClick={() => { mark(nodeId, 'forgotten'); flip(); }}
              className="px-6 py-3 rounded-xl bg-red-600/80 text-white font-medium active:scale-95 transition-transform"
            >
              没记住
            </button>
            <button
              onClick={() => { mark(nodeId, 'remembered'); flip(); }}
              className="px-6 py-3 rounded-xl bg-green-600/80 text-white font-medium active:scale-95 transition-transform"
            >
              记住了
            </button>
          </>
        ) : (
          <p className="text-gray-400 text-sm">点击卡片查看内容，然后自评</p>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 运行 TypeScript 检查**

```bash
cd c:/Users/BBG/.claude/fengxin64/memflow
npx tsc --noEmit
```

Expected: No errors.

- [ ] **Step 3: 提交**

```bash
git add memflow/src/components/PlaybackControls.tsx
git commit -m "feat: add PlaybackControls with manual/auto/review mode switching and speed control

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 10: SSE 管线 API

**Files:**
- Create: `memflow/app/api/split/route.ts`
- Create: `memflow/__tests__/api/split.test.ts`

- [ ] **Step 1: 实现 split API route**

```typescript
// memflow/app/api/split/route.ts
import { NextRequest } from 'next/server';
import { splitText } from '@/lib/anthropic';
import { generateImages } from '@/lib/dalle';
import type { MemoryCard, PipelineProgress } from '@/types';

function sendSSE(controller: ReadableStreamDefaultController, event: string, data: unknown) {
  controller.enqueue(new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
}

export async function POST(request: NextRequest) {
  const { text } = await request.json();

  if (!text || typeof text !== 'string' || !text.trim()) {
    return new Response(JSON.stringify({ error: '请输入文本内容' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const trimmedText = text.trim().slice(0, 8000);

  const stream = new ReadableStream({
    async start(controller) {
      try {
        // ① 语义拆分
        sendSSE(controller, 'progress', {
          step: 'splitting', done: 0, total: 10, message: '正在分析文本结构...',
        } as PipelineProgress);

        const nodes = await splitText(trimmedText);

        sendSSE(controller, 'progress', {
          step: 'generating-images', done: 0, total: nodes.length, message: `已识别 ${nodes.length} 个知识点，开始生成配图...`,
        } as PipelineProgress);

        // ② 并行生成图片
        const promptsToGenerate = nodes.map((n) => ({ id: n.id, prompt: n.imagePrompt }));
        const imageMap = await generateImages(promptsToGenerate, (done, total) => {
          sendSSE(controller, 'progress', {
            step: 'generating-images', done, total, message: `${done}/${total} 配图完成`,
          } as PipelineProgress);
        });

        // ③ 组装 MemoryCard[]
        const cards: MemoryCard[] = nodes.map((node) => ({
          node,
          imageUrl: imageMap.get(node.id) ?? null,
        }));

        sendSSE(controller, 'cards', cards);
        controller.close();
      } catch (err) {
        const message = err instanceof Error ? err.message : '处理失败，请重试';
        sendSSE(controller, 'error', { message });
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
```

- [ ] **Step 2: 运行 TypeScript 检查**

```bash
cd c:/Users/BBG/.claude/fengxin64/memflow
npx tsc --noEmit
```

Expected: No errors.

- [ ] **Step 3: 提交**

```bash
git add memflow/app/api/split/route.ts
git commit -m "feat: add SSE pipeline API (text → Claude split → DALL-E images → cards)

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 11: 首页 — 管线连接

**Files:**
- Modify: `memflow/app/page.tsx`

- [ ] **Step 1: 实现首页（连接 InputPanel + SSE 管线 + 跳转）**

```tsx
// memflow/app/page.tsx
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
```

- [ ] **Step 2: 运行构建验证**

```bash
cd c:/Users/BBG/.claude/fengxin64/memflow
npm run build
```

Expected: BUILD SUCCESSFUL.

- [ ] **Step 3: 提交**

```bash
git add memflow/app/page.tsx
git commit -m "feat: wire up home page with SSE pipeline and router navigation

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 12: 卡片播放页

**Files:**
- Create: `memflow/app/cards/[id]/page.tsx`

- [ ] **Step 1: 实现卡片播放页**

```tsx
// memflow/app/cards/[id]/page.tsx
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
```

- [ ] **Step 2: 运行构建验证**

```bash
cd c:/Users/BBG/.claude/fengxin64/memflow
npm run build
```

Expected: BUILD SUCCESSFUL.

- [ ] **Step 3: 提交**

```bash
git add memflow/app/cards/[id]/page.tsx
git commit -m "feat: add card playback page with CardSwiper + PlaybackControls

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 13: 集成验证 — 完整 E2E

- [ ] **Step 1: 启动开发服务器**

```bash
cd c:/Users/BBG/.claude/fengxin64/memflow
npm run dev
```

Expected: 服务启动在 http://localhost:3000

- [ ] **Step 2: 验证文本输入页**

打开浏览器访问 http://localhost:3000：
1. 检查输入区域和示例按钮是否渲染
2. 点击"试试示例文本 →"，确认文本已填充
3. 确认"生成记忆卡片"按钮已可用

- [ ] **Step 3: 验证 SSE 管线**

1. 点击"生成记忆卡片"
2. 检查 ProgressOverlay 出现，进度文字显示
3. 检查进度条更新
4. 完成后自动跳转 /cards/[id]

- [ ] **Step 4: 验证卡片流交互**

1. 卡片是否显示图片和标题
2. 点击卡片 → 翻转，确认 keyPoint 和 keywords 可见
3. 再次点击 → 翻回正面
4. 左箭头 → 下一张
5. 右箭头 → 上一张
6. 边界：第 1 张左箭头不可点击，最后 1 张右箭头不可点击

- [ ] **Step 5: 验证自动播放**

1. 切换到"自动"模式
2. 确认卡片自动前进
3. 点击暂停 → 停止
4. 切换速度：慢/中/快
5. 再次点击播放 → 恢复自动

- [ ] **Step 6: 验证自测模式**

1. 切换到"自测"模式
2. 点击卡片 → 翻转，出现"记住了 / 没记住"按钮
3. 点击"记住了"或"没记住" → 卡片翻回
4. 验证下一张卡片正常显示

- [ ] **Step 7: 运行所有单元测试**

```bash
cd c:/Users/BBG/.claude/fengxin64/memflow
npx vitest run
```

Expected: ALL tests PASS (store + component tests).

- [ ] **Step 8: 提交最终更改**

```bash
git add memflow/
git commit -m "feat: complete MemFlow MVP — text-to-visual memory card stream

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

## 验证清单

| # | 验证项 | 方式 |
|---|---|---|
| 1 | 空文本 → 按钮禁用 | InputPanel 测试 |
| 2 | 超长文本 → 截断 8000 字 | 组件限制逻辑 |
| 3 | SSE 进度流 | E2E 手动验证 |
| 4 | DALL-E 失败降级 | FallbackCard 渲染 |
| 5 | 图片加载失败降级 | onError → FallbackCard |
| 6 | 卡片翻转动画 | MemoryCard 测试 |
| 7 | 滑动导航 | CardSwiper 测试 |
| 8 | 自动播放节奏 | E2E 手动验证 |
| 9 | 自测模式评分 | E2E 手动验证 |
| 10 | 移动端响应式 | 浏览器 DevTools |
