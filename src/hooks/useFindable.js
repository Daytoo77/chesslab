// For each of your mistakes: could a player of your level have found something better?
import { useEffect, useState } from 'react';
import { getStockfish } from '../stockfish.js';
import { stockfishAdapter } from '../stockfishAdapter.js';
import { playersMoves } from '../maia/client.js';
import { findable } from '../maia/findable.js';

const NONE = {};
export function useFindable(result, fens, level) {
  const [state, setState] = useState({ result: null, level, found: NONE });
  useEffect(() => {
    if (!result || !result.mistakes.length) return undefined;
    let on = true;
    const add = (i, f) => setState((s) => ({ result, level, found: { ...(s.result === result && s.level === level ? s.found : NONE), [i]: f } }));
    (async () => {
      const sf = stockfishAdapter(await getStockfish());
      const analyse = async (fen) => (await sf.analyse(fen, { multipv: 1, movetime: 180 }))[0];
      for (let i = 0; i < result.mistakes.length && on; i++) {
        const m = result.mistakes[i];
        const moves = await playersMoves(fens.slice(0, m.index + 1), level);
        const f = on && await findable({ fen: m.fenBefore, moves, bestSan: m.bestSan, playedSan: m.san, analyse });
        if (on && f) add(i, f);
      }
    })().catch(() => { /* the comparison is optional: the review stands without it */ });
    return () => { on = false; };
  }, [result, level]); // eslint-disable-line react-hooks/exhaustive-deps
  return state.result === result && state.level === level ? state.found : NONE;
}
