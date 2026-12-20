import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';

const MODEL = 'claude-opus-5-5';

const apiKey = process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY;

// The key is bundled into the app, so this setup is for personal builds only.
// A published app should call Claude through a server that holds the key.
const client = new Anthropic({
  apiKey: apiKey ?? 'missing',
  dangerouslyAllowBrowser: true,
});

interface AskOptions<T extends z.ZodType> {
  system?: string;
  content: string | Anthropic.Beta.BetaContentBlockParam[];
  schema: T;
  effort: 'low' | 'medium' | 'high';
}

/** Sends one request to Claude and returns a reply that matches the schema. */
export async function askClaude<T extends z.ZodType>({
  system,
  content,
  schema,
  effort,
}: AskOptions<T>): Promise<z.infer<T>> {
  if (!apiKey) {
    throw new Error('No Claude API key. Add EXPO_PUBLIC_ANTHROPIC_API_KEY to .env and restart the app.');
  }

  try {
    // Not streamed: React Native's fetch can't read a streamed response.
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      // If a safety check declines the request, the API retries it on a fallback model.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system,
      messages: [{ role: 'user', content }],
      output_config: { effort, format: betaZodOutputFormat(schema) },
    });

    if (response.stop_reason === 'refusal') {
      throw new Error("Claude couldn't help with this one. Try a different photo or topic.");
    }
    if (response.stop_reason === 'max_tokens') {
      throw new Error('The answer was too long to finish. Try a photo with fewer problems.');
    }

    const text = response.content.map((block) => (block.type === 'text' ? block.text : '')).join('');
    return schema.parse(JSON.parse(text));
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      throw new Error('The Claude API key was rejected. Check EXPO_PUBLIC_ANTHROPIC_API_KEY.');
    }
    if (err instanceof Anthropic.RateLimitError) {
      throw new Error('Too many requests right now. Wait a moment and try again.');
    }
    if (err instanceof Anthropic.APIConnectionError) {
      throw new Error("Couldn't reach Claude. Check your internet connection.");
    }
    if (err instanceof SyntaxError || err instanceof z.ZodError) {
      throw new Error("Claude's answer couldn't be read. Please try again.");
    }
    throw err;
  }
}
