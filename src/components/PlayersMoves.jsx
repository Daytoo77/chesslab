import React, { useEffect, useState } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx';
import { playersMoves } from '../maia/client.js';
import { LEVELS, share } from '../maia/findable.js';
import { useSettings } from '../settings.js';
import { fig } from '../figurine.js';

export function LevelSelect() {
  const { peerLevel, set } = useSettings();
  return (
    <Select value={String(peerLevel)} onValueChange={(v) => set({ peerLevel: +v })}>
      <SelectTrigger size="sm" aria-label="Compare with players rated"><SelectValue /></SelectTrigger>
      <SelectContent position="popper" align="end">{LEVELS.map((l) => <SelectItem key={l} value={String(l)}>Rated {l}</SelectItem>)}</SelectContent>
    </Select>
  );
}

// What people of your level play in this position, next to Stockfish's choice.
export default function PlayersMoves({ fens, bestSan, onPick }) {
  const level = useSettings((s) => s.peerLevel);
  const [state, setState] = useState({ moves: [] });
  const key = `${level}|${fens[fens.length - 1]}|${fens.length}`;
  useEffect(() => {
    let on = true;
    playersMoves(fens, level).then((moves) => on && setState({ moves }), () => on && setState({ moves: [], failed: true }));
    return () => { on = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const top = state.moves.slice(0, 5), best = state.moves.find((m) => m.san === bestSan);
  const rows = best && !top.includes(best) ? [...top.slice(0, 4), best] : top;
  return (
    <div className="panel peers">
      <div className="peers-head"><h3>What players play</h3><LevelSelect /></div>
      {state.failed ? <p className="muted">This comparison couldn't start in your browser.</p> : (
        <ol>
          {rows.map((m) => (
            <li key={m.san}>
              <button type="button" onClick={() => onPick && onPick(m.san)}>
                <b>{fig(m.san)}</b>
                <i aria-hidden="true"><i style={{ width: `${Math.max(1, m.p * 100)}%` }} className={m.san === bestSan ? 'best' : ''} /></i>
                <span>{share(m.p)}</span>
                {m.san === bestSan && <em>Stockfish's choice</em>}
              </button>
            </li>
          ))}
        </ol>
      )}
      <p className="small muted">Predicted by Maia, a network trained on lichess games at this rating. chess.com ratings usually run lower than lichess ones.</p>
    </div>
  );
}
