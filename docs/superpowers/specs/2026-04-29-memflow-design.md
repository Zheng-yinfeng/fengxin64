# MemFlow 文本转视觉记忆流 — 设计文档

> 日期：2026-04-29
> 状态：待评审

---

## 概述

MemFlow 是一个文本转视觉记忆流工具。用户输入任意长文本（会议纪要、文章、学习笔记），AI 自动拆分为语义节点并为每个节点生成配图，最终以滑动卡片流形式呈现，让用户像刷短视频一样快速记忆。

**目标用户：** 视觉型学习者、ADHD 用户
**核心体验：** 一屏一图一要点、自动播放、节奏可控、低阅读负荷、看图自测模式

---

## 一、架构方案

**选择：Next.js 全栈一体式**

```
            ┌──────────────────────────────┐
            │         Next.js App           │
            │  ┌─────────┐  ┌────────────┐  │
            │  │  React   │  │ API Routes │  │
            │  │  Frontend │  │  (BFF层)   │  │
            │  └─────────┘  └─────┬──────┘  │
            └────────────────────┼──────────┘
                                 │
                     ┌───────────┴───────────┐
                     │    Claude API         │
                     │    DALL-E API         │
                     └───────────────────────┘
```

**理由：**
- 单仓库单项目，开发效率高
- API Routes 保护 Key，支持 SSE 流式推送进度
- AI 处理时间长，需要真正的 Node runtime（非 Edge）
- Vercel 一键部署

---

## 二、处理管线

```
用户输入文本
    │
    ▼
┌─────────────────────────────┐
│  ① 文本语义拆分 (Claude API) │  ← SSE 进度推送
│     拆分为 N 个语义节点       │
│     每节点: {标题, 要点,      │
│             关联词, 顺序}     │
│     同时生成 imagePrompt     │
└──────────┬──────────────────┘
           │
           ▼
┌─────────────────────────────┐
│  ② 图片生成 (DALL-E)        │  ← 最多 3 张并行请求
│     每节点一张配图            │
└──────────┬──────────────────┘
           │
           ▼
┌─────────────────────────────┐
│  ③ 卡片流渲染               │
│     Swipeable Card Stream   │
└─────────────────────────────┘
```

---

## 三、技术栈

| 层 | 技术 |
|---|---|
| 框架 | Next.js 14+ (App Router) |
| 前端 | React 18 + TypeScript |
| 状态管理 | Zustand |
| 样式 | Tailwind CSS |
| AI 文本 | Anthropic SDK (调用 Claude) |
| AI 图片 | OpenAI SDK (调用 DALL-E) |
| 动画 | CSS Transform / Framer Motion |

---

## 四、项目结构

```
memflow/
├── app/
│   ├── page.tsx                # 首页（文本输入）
│   ├── cards/[id]/page.tsx     # 卡片流播放页
│   ├── api/
│   │   ├── split/route.ts      # POST: 文本→语义节点+图片（SSE）
│   │   └── review/[id]/route.ts# GET: 复习数据
│   └── layout.tsx
├── src/
│   ├── components/
│   │   ├── InputPanel.tsx      # 文本输入区
│   │   ├── CardSwiper.tsx      # 卡片滑动容器
│   │   ├── MemoryCard.tsx      # 单张记忆卡片（带翻转）
│   │   ├── ProgressBar.tsx     # 处理进度
│   │   ├── PlaybackControls.tsx# 播放控制
│   │   └── ReviewMode.tsx      # 自测模式
│   ├── lib/
│   │   ├── anthropic.ts        # Claude 客户端
│   │   ├── dalle.ts            # DALL-E 客户端
│   │   └── store.ts            # Zustand stores
│   └── types/
│       └── index.ts
├── .env.local
└── package.json
```

---

## 五、核心类型

```typescript
interface SemanticNode {
  id: string;
  title: string;       // ≤12 字
  keyPoint: string;    // ≤40 字
  keywords: string[];  // 3-5 个
  order: number;
  imagePrompt: string; // DALL-E prompt
}

interface MemoryCard {
  node: SemanticNode;
  imageUrl: string;
}

interface PipelineProgress {
  step: 'splitting' | 'generating-images' | 'ready' | 'error';
  done: number;
  total: number;
  message: string;
}
```

---

## 六、卡片交互

### 布局（竖屏 9:16 比例，模拟手机沉浸感）

```
┌─────────────┐
│   进度 3/12  │
│             │
│   ┌─────┐   │
│   │     │   │
│   │ 图  │   │  ← 60% 面积
│   │     │   │
│   └─────┘   │
│             │
│  核心要点    │  ← 标题（大号）
│  ─────────  │
│  补充说明    │  ← keyPoint（中小号）
│             │
│  ◀     ▶   │  ← 翻页指示
└─────────────┘
```

### 三种播放模式

| 模式 | 行为 | 适用场景 |
|---|---|---|
| 手动模式 | 左右滑动画廊，点卡片翻转 | 首次学习 |
| 自动播放 | 自动前进，暂停按钮控制 | 复习浏览 |
| 自测模式 | 看图→点击翻转→自评记住/没记住 | 记忆检验 |

### 手势

| 手势 | 动作 |
|---|---|
| 左滑 | 下一张 |
| 右滑 | 上一张 |
| 点击卡片 | 翻转（正→背 / 背→正） |
| 双击 | 收藏/标记 |

---

## 七、状态管理

三个独立 Zustand Store：

```typescript
// PipelineStore — 输入→处理→就绪
// PlaybackStore — 卡片流交互（模式/速度/翻转/暂停）
// ReviewStore — 测试结果（记住/忘记）
```

复习结果持久化到 localStorage，MVP 不做后端存储。

---

## 八、AI 策略

### Claude 语义拆分

- 每 200-300 字拆分 1 个节点，总数 5-20 个
- 每个节点独立可理解
- 同时为每个节点生成 DALL-E image prompt（英语，≤200 字符）
- 抽象概念使用隐喻/象征风格

### DALL-E 图片生成

- 最多 3 张并行请求，避免限流
- 统一视觉风格
- 单张失败 → 降级为渐变色关键词占位卡

### SSE 进度

```
event: progress → { step, done, total, message }
event: cards    → MemoryCard[]
event: error    → { message }
```

---

## 九、错误处理

| 层 | 策略 |
|---|---|
| 输入空文本 | 按钮禁用 + 提示 |
| 输入 >8000 字 | 提示截断 |
| Claude 超时 | 重试 2 次 |
| Claude 返回非 JSON | 校验失败，再次请求 |
| DALL-E 单张失败 | 跳过该节点，色彩卡片降级 |
| API 余额不足 | 明确报错 |
| 图片加载慢 | 骨架屏 + 渐变色占位 |

### 图片加载降级

```
加载中 → 渐变色 + 骨架脉搏动画
超时 3s → 降级色彩卡片（渐变色 + 核心关键词），仍可翻转
```

---

## 十、验证方案

1. **单元测试：** Zustand store 状态转换逻辑
2. **组件测试：** MemoryCard 翻转、CardSwiper 滑动
3. **API 测试：** /api/split SSE 流返回正确格式
4. **E2E：** 输入样本文本 → 拆分 → 生成图片 → 手动滑动 → 自动播放 → 自测翻转
5. **边界：** 空文本、超长文本（8000+ 字）、网络断开后重连

---

**不包含在 MVP 范围内：**
- 用户注册/登录
- 历史记录云端同步
- 多端共享
- 社交分享
