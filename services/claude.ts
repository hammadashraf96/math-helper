import { z } from 'zod';
import type { TaskInput } from './tasks';

// The app never holds a Claude key: it asks its own server function (netlify/functions/math.mts), which does.
const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');

/** Asks the server for one task and returns its answer, checked against the schema. */
export async function askServer<T extends z.ZodType>(input: TaskInput, schema: T): Promise<z.infer<T>> {
  if (!API_URL) {
    throw new Error('No server set. Add EXPO_PUBLIC_API_URL to .env (see the README) and restart the app.');
  }
  let response: Response;
  try {
    response = await fetch(`${API_URL}/.netlify/functions/math`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
  } catch {
    throw new Error("Couldn't reach the server. Check your internet connection.");
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const why = (data as { error?: unknown } | null)?.error;
    throw new Error(typeof why === 'string' ? why : 'Something went wrong. Please try again.');
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new Error("Claude's answer couldn't be read. Please try again.");
  return parsed.data;
}
