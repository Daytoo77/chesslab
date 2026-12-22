import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRequest, complete, customBase, listModels, readReply } from '../src/coach/providers.js';
import { gradeMove, moveIdea, describeGrade } from '../src/coach/live.js';
import { memoryBlock, recurring } from '../src/coach/memory.js';

const base = { keys: { gemini: 'g', anthropic: 'a', openai: 'o', custom: '' }, models: {}, baseUrl: 'http://localhost:11434/v1/', reasoning: 'medium' };
const ask = { system: 'S', messages: [{ role: 'user', text: 'q' }, { role: 'coach', text: 'r' }, { role: 'user', text: 'q2' }] };
const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

test('each provider gets its own request shape', () => {
  const g = buildRequest({ ...base, provider: 'gemini' }, { ...ask, reasoning: 'medium' });
  assert.match(g.path, /gemini-2\.5-flash:generateContent/); assert.equal(g.body.generationConfig.thinkingConfig.thinkingBudget, 4096); assert.equal(g.body.contents[1].role, 'model');
  const a = buildRequest({ ...base, provider: 'anthropic' }, { ...ask, reasoning: 'high' });
  assert.deepEqual([a.path, a.body.system, a.body.output_config.effort, a.body.messages[1].role], ['/messages', 'S', 'high', 'assistant']); assert.equal('temperature' in a.body, false);
  const o = buildRequest({ ...base, provider: 'openai', models: { openai: 'm' } }, { ...ask, reasoning: 'low' });
  assert.deepEqual([o.path, o.body.messages[0].role, o.body.reasoning_effort], ['/chat/completions', 'system', 'low']);
  assert.throws(() => buildRequest({ ...base, provider: 'openai' }, ask), /Choose a model/);
});
test('keys go only to their own provider, in the right header', async () => {
  const seen = [];
  globalThis.fetch = async (url, o) => { seen.push([url, o.headers]); return reply(200, { data: [{ id: 'x' }, { id: 'text-embedding-9' }], models: [{ name: 'models/y', supportedGenerationMethods: ['generateContent'] }] }); };
  assert.deepEqual(await listModels({ ...base, provider: 'gemini' }), ['y']);
  assert.deepEqual(await listModels({ ...base, provider: 'openai' }), ['x']);
  await listModels({ ...base, provider: 'anthropic' }); await listModels({ ...base, provider: 'custom' });
  assert.equal(seen[0][1]['x-goog-api-key'], 'g'); assert.equal(seen[1][1].Authorization, 'Bearer o'); assert.equal(seen[2][1]['x-api-key'], 'a');
  assert.equal(seen[3][0], 'http://localhost:11434/v1/models'); assert.equal(JSON.stringify(seen[3][1]), '{}');
});
test('a model without reasoning levels is asked again without one', async () => {
  let n = 0;
  globalThis.fetch = async (_, o) => (++n, JSON.parse(o.body).reasoning_effort ? reply(400, { error: { message: "Unrecognized request argument supplied: reasoning_effort" } }) : reply(200, { choices: [{ message: { content: '<think>hm</think>ready' } }] }));
  const r = await complete({ ...base, provider: 'openai', models: { openai: 'old' } }, ask);
  assert.deepEqual([r.text, r.reasoned, n], ['ready', false, 2]);
});
test('errors are plain and never contain the key', async () => {
  globalThis.fetch = async () => reply(401, { error: { message: 'bad key g' } });
  await assert.rejects(complete({ ...base, provider: 'gemini' }, ask), /rejected the API key\.$/);
  await assert.rejects(complete({ ...base, provider: 'gemini', keys: {} }, ask), /Add your Google Gemini API key/);
  assert.throws(() => readReply('anthropic', { stop_reason: 'refusal', content: [] }), /declined/);
});
test('custom servers need https unless local', () => {
  assert.equal(customBase('https://x.dev/v1/chat/completions'), 'https://x.dev/v1');
  assert.throws(() => customBase('http://x.dev/v1'), /https/); assert.throws(() => customBase('x'), /full URL/);
});

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
test('ideas are read off the board', () => {
  const idea = (fen, san) => moveIdea(fen, { san });
  assert.equal(idea(START, 'Nf3'), 'develops the knight'); assert.equal(idea(START, 'e4'), 'takes space in the centre');
  assert.equal(idea('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'Ra8#'), 'is checkmate');
  assert.equal(idea('4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1', 'Rxd5'), 'wins a queen for nothing');
  assert.equal(idea('4k3/8/8/8/8/8/8/N3K2R w K - 0 1', 'O-O'), 'gets the king to safety and brings the rook into play');
});
test('hanging a queen is a blunder that names the reply', () => {
  const fen = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
  const g = gradeMove({ fenBefore: fen, move: 'Qg4', before: [{ cp: 40, mate: null, pv: ['g1f3'] }], after: [{ cp: 900, mate: null, pv: ['d7d5'] }], sansBefore: ['e4', 'e5', 'a3', 'a6'] });
  assert.equal(g.tag, 'blunder'); assert.equal(g.best.san, 'Nf3'); assert.match(describeGrade(g, 'blunt'), /Nf3 was stronger/);
});
test('memory speaks only about measured patterns', () => {
  const s = { weaknessProfile: { lifetime: { hung_piece: 7, missed_fork: 2 }, recent: [{ counts: { hung_piece: 2 } }] }, cplProfile: { count: [30, 30, 5, 0], sum: [300, 1800, 9000, 0] } };
  assert.match(memoryBlock(s), /Hung piece 7 times \(2 in the last 1 games\)/); assert.match(memoryBlock(s), /moves 11–20/);
  assert.match(recurring(s, ['hung_piece']), /7 times/); assert.equal(recurring(s, ['missed_fork']), null); assert.equal(memoryBlock({}), '');
});
