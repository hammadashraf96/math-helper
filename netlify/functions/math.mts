// The app's only way to Claude. It holds the key, builds one of two fixed requests (solve a photo, write a lesson)
// and never relays a prompt from the caller, so the key can't be used for anything else.
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { buildRequest, BadInput } from '../../services/tasks';

const MODEL = 'claude-opus-5-5';
const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the Netlify environment

// shortcut: the rate limit lives in this warm instance's memory, so a cold start or a second instance resets it;
// move it to Netlify Blobs (or Netlify's own rate limiting) if the endpoint is ever abused.
const hits = new Map<string, number[]>();
const LIMIT = 10, WINDOW_MS = 10 * 60 * 1000;
const tooMany = (ip: string, now = Date.now()) => {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > LIMIT;
};
export const _reset = () => hits.clear(); // for tests

export default async (req: Request, context?: { ip?: string }) => {
  // The phone app sends no Origin. A web build must come from ALLOWED_ORIGIN (comma-separated) or this site's own address.
  const allowed = (process.env.ALLOWED_ORIGIN || [process.env.URL, process.env.DEPLOY_PRIME_URL].filter(Boolean).join(','))
    .split(',').map((o: string) => o.trim().replace(/\/$/, '')).filter(Boolean);
  const origin = req.headers.get('origin');
  const headers: Record<string, string> = { 'Content-Type': 'application/json', Vary: 'Origin' };
  if (origin) {
    if (!allowed.includes(origin)) return Response.json({ error: 'Not allowed from this site.' }, { status: 403, headers });
    Object.assign(headers, { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' });
  }
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST') return Response.json({ error: 'Method not allowed.' }, { status: 405, headers });

  const ip = context?.ip || req.headers.get('x-nf-client-connection-ip') || 'unknown';
  if (tooMany(ip)) return Response.json({ error: 'Too many requests right now. Wait a few minutes and try again.' }, { status: 429, headers });

  let request;
  try {
    request = buildRequest(await req.json());
  } catch (err) {
    if (err instanceof BadInput) return Response.json({ error: err.message }, { status: err.status, headers });
    return Response.json({ error: 'The request could not be read.' }, { status: 400, headers });
  }

  try {
    // Not streamed: the whole answer is checked against the schema before it goes back
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      // If a safety check declines the request, the API retries it on a fallback model.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: request.system,
      messages: [{ role: 'user', content: request.content }],
      output_config: { effort: request.effort, format: betaZodOutputFormat(request.schema) },
    });
    if (response.stop_reason === 'refusal') {
      return Response.json({ error: "Claude couldn't help with this one. Try a different photo or topic." }, { status: 422, headers });
    }
    if (response.stop_reason === 'max_tokens') {
      return Response.json({ error: 'The answer was too long to finish. Try a photo with fewer problems.' }, { status: 422, headers });
    }
    const text = response.content.map((block) => (block.type === 'text' ? block.text : '')).join('');
    return Response.json(request.schema.parse(JSON.parse(text)), { headers });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return Response.json({ error: 'Too many requests right now. Wait a moment and try again.' }, { status: 429, headers });
    }
    console.error(err);
    return Response.json({ error: "Claude's answer couldn't be read. Please try again." }, { status: 502, headers });
  }
};
