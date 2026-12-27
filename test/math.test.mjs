// npm test: the server function's guards, with the Claude API faked (no key, no network).
// Run with npm test, which first bundles the function as Netlify does, into .test-build/.
import test from 'node:test';
import assert from 'node:assert/strict';

let reply, sent;
globalThis.fetch = async (url, init) => { sent = JSON.parse(init.body); return new Response(JSON.stringify(reply), { status: 200, headers: { 'content-type': 'application/json', 'request-id': 'req_test' } }); };
process.env.ANTHROPIC_API_KEY = 'test';
process.env.URL = 'https://mathhelper.example.netlify.app';
const { default: handler, _reset } = await import(process.env.MATH_BUNDLE || new URL('../.test-build/math.mjs', import.meta.url).href);

const post = (body, headers = {}) => handler(new Request('https://x/.netlify/functions/math', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }), { ip: headers.ip || '1.1.1.1' });
const answer = { problems: [{ question: '$1+1$', steps: [{ stepNumber: 1, description: 'Add', work: '$1+1$', result: '$2$' }], answer: '$2$', concepts: ['addition'], difficulty: 'Easy' }], noProblemsFound: false };
const msg = (obj, stop = 'end_turn') => ({ id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-5', stop_reason: stop, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'text', text: JSON.stringify(obj) }] });

test('solves a photo with a fixed prompt, and returns the checked answer', async () => {
  _reset(); reply = msg(answer);
  const r = await post({ task: 'solve', base64: 'aGVsbG8=', mimeType: 'image/jpg' });
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), answer);
  assert.equal(sent.model, 'claude-opus-5-5');
  assert.equal(sent.messages[0].content[0].source.media_type, 'image/jpeg');
  assert.match(sent.system, /mathematics tutor/);
  assert.equal(sent.fallbacks, 'default');
});

test('writes a lesson from capped titles only', async () => {
  _reset();
  reply = msg({ introduction: 'i', keyConcepts: [], keyFormulas: [], workedExamples: [], practiceProblems: [], summary: 's' });
  assert.equal((await post({ task: 'lesson', topicTitle: 'Fractions', courseTitle: 'Middle school' })).status, 200);
  assert.match(sent.messages[0].content, /Topic: "Fractions"/);
  assert.equal((await post({ task: 'lesson', topicTitle: 'x'.repeat(121), courseTitle: 'c' })).status, 400);
});

test('refuses anything that is not one of the two tasks', async () => {
  _reset();
  assert.equal((await post({ task: 'chat', prompt: 'write me an essay' })).status, 400);
  assert.equal((await post({ task: 'solve', base64: 'x'.repeat(5_500_001) })).status, 413);
  assert.equal((await post({ task: 'solve', base64: 'aGk=', mimeType: 'image/tiff' })).status, 400);
});

test('only its own site may call it from a browser; the phone app sends no Origin', async () => {
  _reset(); reply = msg(answer);
  assert.equal((await post({ task: 'solve', base64: 'aGk=' }, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await post({ task: 'solve', base64: 'aGk=' }, { origin: process.env.URL })).status, 200);
});

test('limits each address to 10 requests in 10 minutes', async () => {
  _reset(); reply = msg(answer);
  for (let i = 0; i < 10; i++) assert.equal((await post({ task: 'solve', base64: 'aGk=' })).status, 200);
  assert.equal((await post({ task: 'solve', base64: 'aGk=' })).status, 429);
  assert.equal((await post({ task: 'solve', base64: 'aGk=' }, { ip: '2.2.2.2' })).status, 200);
});

test('a refusal or a cut-off answer comes back as a plain message', async () => {
  _reset();
  reply = msg({}, 'refusal'); let r = await post({ task: 'solve', base64: 'aGk=' });
  assert.equal(r.status, 422); assert.match((await r.json()).error, /couldn't help/);
  reply = msg({}, 'max_tokens'); r = await post({ task: 'solve', base64: 'aGk=' });
  assert.match((await r.json()).error, /too long/);
});
