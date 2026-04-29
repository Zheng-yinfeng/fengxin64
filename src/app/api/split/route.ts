import { NextRequest } from 'next/server';
import { splitText } from '@/lib/anthropic';
import { generateImages } from '@/lib/dalle';
import type { MemoryCard, PipelineProgress } from '@/types';

// Requires Node.js runtime for Anthropic/OpenAI SDKs
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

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
        // Step 1: Text splitting via Claude
        sendSSE(controller, 'progress', {
          step: 'splitting', done: 0, total: 10, message: '正在分析文本结构...',
        } as PipelineProgress);

        const nodes = await splitText(trimmedText);

        sendSSE(controller, 'progress', {
          step: 'generating-images', done: 0, total: nodes.length, message: `已识别 ${nodes.length} 个知识点，开始生成配图...`,
        } as PipelineProgress);

        // Step 2: Generate images via DALL-E (max 3 concurrent)
        const promptsToGenerate = nodes.map((n) => ({ id: n.id, prompt: n.imagePrompt }));
        const imageMap = await generateImages(promptsToGenerate, (done, total) => {
          sendSSE(controller, 'progress', {
            step: 'generating-images', done, total, message: `${done}/${total} 配图完成`,
          } as PipelineProgress);
        });

        // Step 3: Assemble MemoryCard[]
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
