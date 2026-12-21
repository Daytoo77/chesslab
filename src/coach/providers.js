// One small client for every provider the coach can use. Bring-your-own-key: the
// request goes straight from this browser to the provider the user picked.
export const PROVIDERS = {
  gemini: { name: 'Google Gemini', host: 'https://generativelanguage.googleapis.com/v1beta', keyUrl: 'https://aistudio.google.com/apikey', model: 'gemini-2.5-flash' },
  anthropic: { name: 'Anthropic Claude', host: 'https://api.anthropic.com/v1', keyUrl: 'https://platform.claude.com/settings/keys', model: 'claude-opus-5-6' },
  openai: { name: 'OpenAI', host: 'https://api.openai.com/v1', keyUrl: 'https://platform.openai.com/api-keys', model: '' },
  custom: { name: 'Custom server', host: '', keyUrl: null, model: '' },
};
export const modelFor = (c) => (c.models && c.models[c.provider]) || PROVIDERS[c.provider].model;

export class CoachError extends Error {}

export function customBase(url) {
  const u = (url || '').trim().replace(/\/+$/, '').replace(/\/chat\/completions$/, '');
  let parsed;
  try { parsed = new URL(u); } catch { throw new CoachError('The server address needs to be a full URL, such as http://localhost:11434/v1.'); }
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(parsed.hostname);
  // a key on plain http can be read by anyone on the way
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && local)) throw new CoachError('Use an https address. Plain http is only allowed for a server on this computer.');
  return u;
}

function auth(c) {
  const key = (c.keys && c.keys[c.provider]) || '';
  if (!key && c.provider !== 'custom') throw new CoachError(`Add your ${PROVIDERS[c.provider].name} API key first.`);
  if (c.provider === 'gemini') return { 'x-goog-api-key': key };
  if (c.provider === 'anthropic') return { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' };
  return key ? { Authorization: `Bearer ${key}` } : {};
}
const hostOf = (c) => (c.provider === 'custom' ? customBase(c.baseUrl) : PROVIDERS[c.provider].host);

async function call(c, path, body, signal) {
  let res;
  try {
    res = await fetch(hostOf(c) + path, {
      method: body ? 'POST' : 'GET', signal,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...auth(c) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    if (e.name === 'AbortError' || e instanceof CoachError) throw e;
    throw new CoachError(c.provider === 'custom' ? 'Could not reach that server. Check the address, and that it allows requests from web pages (CORS).' : `Could not reach ${PROVIDERS[c.provider].name}. Check your connection.`);
  }
  const data = await res.json().catch(() => null);
  if (res.ok) return data;
  const raw = Array.isArray(data) ? data[0] : data;
  const msg = (raw && raw.error && (raw.error.message || (typeof raw.error === 'string' ? raw.error : ''))) || '';
  const err = new CoachError(
    res.status === 401 || res.status === 403 || /api key/i.test(msg) ? `${PROVIDERS[c.provider].name} rejected the API key.`
      : res.status === 404 ? `${PROVIDERS[c.provider].name} doesn't know the model "${modelFor(c)}". Pick another.`
        : res.status === 429 ? 'Too many requests, or the account is out of credit. Try again in a minute.'
          : msg || `The request failed (${res.status}).`);
  err.status = res.status; err.detail = msg;
  throw err;
}

// Model ids the key can use, so the list is never out of date.
export async function listModels(c, signal) {
  if (c.provider === 'gemini') {
    const d = await call(c, '/models?pageSize=200', null, signal);
    return (d.models || []).filter((m) => (m.supportedGenerationMethods || []).includes('generateContent')).map((m) => m.name.replace(/^models\//, ''));
  }
  const d = await call(c, c.provider === 'anthropic' ? '/models?limit=100' : '/models', null, signal);
  const ids = (d.data || []).map((m) => m.id);
  // OpenAI lists speech, image and embedding models in the same place
  return c.provider === 'openai' ? ids.filter((id) => !/embed|whisper|tts|dall|image|audio|realtime|moderation|transcribe|sora/i.test(id)).sort() : ids;
}

const BUDGET = { low: 512, medium: 4096, high: 12288 };
export function buildRequest(c, { system, messages, reasoning }) {
  const model = modelFor(c);
  if (!model) throw new CoachError('Choose a model first.');
  if (c.provider === 'gemini') {
    const cfg = { maxOutputTokens: 16000 };
    // 2.5 models take a token budget; later ones take a level
    if (reasoning) cfg.thinkingConfig = /gemini-2/.test(model) ? { thinkingBudget: BUDGET[reasoning] } : { thinkingLevel: reasoning };
    return { path: `/models/${encodeURIComponent(model)}:generateContent`, body: {
      systemInstruction: { parts: [{ text: system }] },
      contents: messages.map((m) => ({ role: m.role === 'coach' ? 'model' : 'user', parts: [{ text: m.text }] })), generationConfig: cfg } };
  }
  const chat = messages.map((m) => ({ role: m.role === 'coach' ? 'assistant' : 'user', content: m.text }));
  if (c.provider === 'anthropic') return { path: '/messages', body: { model, max_tokens: 16000, system, messages: chat, ...(reasoning ? { output_config: { effort: reasoning } } : {}) } };
  return { path: '/chat/completions', body: { model, messages: [{ role: 'system', content: system }, ...chat],
    ...(c.provider === 'openai' ? { max_completion_tokens: 8000 } : { max_tokens: 4000 }), ...(reasoning ? { reasoning_effort: reasoning } : {}) } };
}

export function readReply(provider, d) {
  if (provider === 'gemini') {
    const p = ((d && d.candidates) || [])[0];
    return ((p && p.content && p.content.parts) || []).filter((x) => !x.thought).map((x) => x.text || '').join('');
  }
  if (provider === 'anthropic') {
    if (d.stop_reason === 'refusal') throw new CoachError('The model declined to answer that. Try asking another way.');
    return (d.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  }
  const m = d && d.choices && d.choices[0] && d.choices[0].message;
  // some local models print their thinking inside the answer
  return ((m && m.content) || '').replace(/<think>[\s\S]*?<\/think>/g, '');
}

const plain = new Set(); // models that refused a reasoning level this session
// -> { text, reasoned }. Retries once without a reasoning level if the model has none.
export async function complete(c, { system, messages, signal }) {
  const id = `${c.provider}:${modelFor(c)}`;
  const go = async (reasoning) => {
    const { path, body } = buildRequest(c, { system, messages, reasoning });
    const text = readReply(c.provider, await call(c, path, body, signal)).trim();
    if (!text) throw new CoachError('The model returned an empty answer. Try again, or pick another model.');
    return { text, reasoned: !!reasoning };
  };
  if (plain.has(id)) return go(null);
  try { return await go(c.reasoning); }
  catch (e) {
    if (e.status !== 400 || !/reason|think|effort|unrecognized|unknown (name|parameter)|extra (input|field)|not (supported|permitted)/i.test(e.detail || '')) throw e;
    plain.add(id);
    return go(null);
  }
}
