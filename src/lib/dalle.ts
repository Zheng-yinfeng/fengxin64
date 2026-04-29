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
    return response.data?.[0]?.url ?? null;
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
    await Promise.all(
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
