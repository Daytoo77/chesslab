// Interactive Q&A with the AI coach. The caller supplies `getContext()`,
// which returns a fresh grounding block for the CURRENT position (engine lines
// in the analyzer, repertoire notes in the opening trainer) — evaluated at
// send-time so follow-up questions always track the board.
import React, { useContext, useEffect, useRef, useState } from 'react';
import MoveText, { LineContext } from './MoveText.jsx';
import CoachSettings from './CoachSettings.jsx';
import { askCoach } from '../coach/ask.js';
import { coachReady, useCoach } from '../coach/store.js';
import { styleById } from '../coach/styles.js';

const DEFAULT_SUGG = [
  'Why was my last move a mistake?',
  "What's the plan in this position?",
  'What should I watch out for here?',
];

export default function CoachChat({
  getContext,
  suggestions = DEFAULT_SUGG,
  intro = 'Ask anything about the position on the board. The coach reads the live engine lines, so its advice is grounded — not guessed.',
  placeholder = 'Ask the coach… e.g. why couldn\'t I take that pawn?',
  keyBlurb = 'Ask about any position. The coach sees the live Stockfish lines, so its answers rest on them.',
}) {
  const coach = useCoach();
  const ctx = useContext(LineContext);
  const [setup, setSetup] = useState(() => !coachReady(useCoach.getState()));
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const logRef = useRef(null);
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [msgs, busy]);

  async function send(text) {
    const q = (text || input).trim();
    if (!q || busy) return;
    setInput('');
    setError(null);
    const context = getContext();
    const bases = ctx ? ctx.bases : undefined; // the answer is about this position, even after you move on
    const history = [...msgs, { role: 'user', text: q }];
    setMsgs(history);
    setBusy(true);
    try {
      const reply = await askCoach({ context, messages: history });
      setMsgs((m) => [...m, { role: 'coach', text: reply, bases }]);
    } catch (e) {
      setError(String(e.message || e));
      setMsgs((m) => m.slice(0, -1)); // put the question back so they can retry
      setInput(q);
    } finally {
      setBusy(false);
    }
  }

  if (!coachReady(coach) || setup) {
    return (
      <div className="panel coach-chat">
        <h3>AI coach</h3>
        <p className="small muted" style={{ marginTop: 0 }}>{keyBlurb} Bring a key from Google, Anthropic or OpenAI, or connect your own server.</p>
        <CoachSettings />
        <button className="btn primary" disabled={!coachReady(coach)} onClick={() => setSetup(false)}>Start asking</button>
      </div>
    );
  }

  return (
    <div className="panel coach-chat">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
        <h3 style={{ margin: 0 }}>AI coach <span className="muted" style={{ fontWeight: 400 }}>{styleById(coach.style).name.toLowerCase()}</span></h3>
        <span>
          <button className="btn btn-mini" onClick={() => setSetup(true)}>Change model</button>
          {msgs.length > 0 && <button className="btn btn-mini" onClick={() => { setMsgs([]); setError(null); }}>Clear</button>}
        </span>
      </div>
      <div className="coach-log" ref={logRef}>
        {msgs.length === 0 && <p className="small muted" style={{ margin: '8px 0' }}>{intro}</p>}
        {msgs.map((m, i) => <div key={i} className={`coach-msg ${m.role}`}>{m.role === 'coach' ? <MoveText bases={m.bases}>{m.text}</MoveText> : m.text}</div>)}
        {busy && <div className="coach-msg coach"><span className="thinking-dots"><span>●</span><span>●</span><span>●</span></span></div>}
      </div>
      {error && <div className="small" style={{ color: 'var(--bad)', margin: '4px 0 8px' }}>{error}</div>}
      {msgs.length === 0 && !busy && (
        <div className="coach-sugg">
          {suggestions.map((s) => <button key={s} className="chip" onClick={() => send(s)}>{s}</button>)}
        </div>
      )}
      <div className="coach-input-row">
        <input value={input} placeholder={placeholder}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') send(); }}
          disabled={busy} />
        <button className="btn primary" onClick={() => send()} disabled={busy || !input.trim()}>Ask</button>
      </div>
    </div>
  );
}
