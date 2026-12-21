import React, { useState } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx';
import { useCoach } from '../coach/store.js';
import { PROVIDERS, complete, listModels, modelFor } from '../coach/providers.js';
import { STYLES } from '../coach/styles.js';

function Pick({ label, value, onChange, options }) {
  return (
    <label className="settings-row"><span>{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger size="sm" className="min-w-28" aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent position="popper" align="end">{options.map(([v, text]) => <SelectItem key={v} value={v}>{text}</SelectItem>)}</SelectContent>
      </Select>
    </label>
  );
}

// Provider, key, model, reasoning and personality. Used in Settings and wherever
// the coach is opened before it has been set up.
export default function CoachSettings({ compact = false }) {
  const c = useCoach();
  const p = PROVIDERS[c.provider];
  const [models, setModels] = useState({});     // provider -> ids this key can use
  const [state, setState] = useState(null);     // { busy } | { ok, text }
  const list = models[c.provider] || [];
  const key = c.keys[c.provider] || '';
  const change = (fn) => { setState(null); fn(); };

  async function test() {
    setState({ busy: true });
    const now = useCoach.getState();
    try {
      let ids = [];
      try { ids = await listModels(now); setModels((m) => ({ ...m, [now.provider]: ids })); }
      catch (e) { if (now.provider !== 'custom') throw e; } // many local servers have no list
      if (!modelFor(now)) { setState({ ok: true, text: ids.length ? `The key works. Now choose one of ${ids.length} models.` : 'Connected. Now type a model name.' }); return; }
      const r = await complete(now, { system: 'Reply with the single word: ready', messages: [{ role: 'user', text: 'Are you ready?' }] });
      setState({ ok: true, text: `${modelFor(now)} answered.${r.reasoned ? '' : ' It has no adjustable reasoning, so that setting is ignored.'}` });
    } catch (e) { setState({ ok: false, text: e.message }); }
  }

  return (
    <div className="coach-setup">
      <Pick label="Provider" value={c.provider} onChange={(v) => change(() => c.set({ provider: v }))} options={Object.entries(PROVIDERS).map(([id, x]) => [id, x.name])} />
      {c.provider === 'custom' && (
        <label className="settings-row settings-block"><span>Server address</span>
          <input className="key-input" type="url" placeholder="http://localhost:11434/v1" value={c.baseUrl} onChange={(e) => change(() => c.set({ baseUrl: e.target.value }))} />
          <small>Any server with an OpenAI-compatible API.</small></label>
      )}
      <label className="settings-row settings-block"><span>API key{c.provider === 'custom' ? ' (if it needs one)' : ''}</span>
        <input className="key-input" type="password" autoComplete="off" value={key} onChange={(e) => change(() => c.setKey(c.provider, e.target.value))} />
        <small>Stored only in this browser and sent only to {c.provider === 'custom' ? 'that server' : p.name}. {p.keyUrl && <a href={p.keyUrl} target="_blank" rel="noreferrer">Get a key</a>}</small></label>
      <label className="settings-row settings-block"><span>Model</span>
        <input className="key-input" list={`models-${c.provider}`} autoComplete="off" spellCheck="false" placeholder={p.model || 'Test the key to see the list'} value={c.models[c.provider] || ''} onChange={(e) => change(() => c.setModel(c.provider, e.target.value))} />
        <datalist id={`models-${c.provider}`}>{list.map((m) => <option key={m} value={m} />)}</datalist>
        {list.length > 0 && <small>{list.length} models available. Start typing to filter.</small>}</label>
      <Pick label="Reasoning" value={c.reasoning} onChange={(v) => change(() => c.set({ reasoning: v }))} options={[['low', 'Low, fastest'], ['medium', 'Medium'], ['high', 'High, slowest']]} />
      {!compact && <Pick label="Personality" value={c.style} onChange={(v) => c.set({ style: v })} options={STYLES.map((s) => [s.id, s.name])} />}
      <div className="coach-test">
        <button type="button" className="btn" disabled={(state && state.busy) || (!key && c.provider !== 'custom')} onClick={test}>{state && state.busy ? 'Testing…' : 'Test connection'}</button>
        {state && !state.busy && <p role="status" className={state.ok ? 'ok' : 'err'}>{state.text}</p>}
      </div>
    </div>
  );
}
