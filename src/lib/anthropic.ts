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
