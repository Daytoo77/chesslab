// Shows a line on the board without touching the game: move by move, then stays on
// the last position until you go back.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';

const STEP_MS = 700;
const calm = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function useLinePreview() {
  const [line, setLine] = useState(null); // { base, sans, step, auto }
  const boardRef = useRef(null);
  const total = line ? line.sans.length : 0;

  useEffect(() => {
    if (!line || !line.auto || line.step >= total) return undefined;
    const t = setTimeout(() => setLine((l) => l && { ...l, step: l.step + 1 }), line.step ? STEP_MS : 260);
    return () => clearTimeout(t);
  }, [line, total]);
  useEffect(() => {
    if (!line) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setLine(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [!!line]);

  const show = useMemo(() => {
    if (!line) return null;
    const g = new Chess(line.base); let last = null;
    for (const s of line.sans.slice(0, line.step)) last = g.move(s);
    return { fen: g.fen(), lastMove: last && { from: last.from, to: last.to }, arrows: last ? [[last.from, last.to, 'rgba(174, 63, 42, 0.8)']] : [] };
  }, [line]);

  return {
    line, ...(show || { fen: null, lastMove: null, arrows: [] }), boardRef,
    play(base, sans) {
      setLine({ base, sans, step: calm() ? sans.length : 0, auto: true });
      const el = boardRef.current; // on a phone the text can sit well below the board
      if (el) { const r = el.getBoundingClientRect(); if (r.top < 0 || r.bottom > window.innerHeight) el.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); }
    },
    go: (step) => setLine((l) => l && { ...l, step, auto: false }),
    clear: () => setLine(null),
  };
}
