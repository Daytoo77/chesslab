import React, { useEffect, useRef } from 'react';

const DURATION = 1500;
// [horizontal offset %, height %, delay as a share of the duration]
const WISPS = [[-5.4, 9, 0.12], [-3.8, 14, 0.2], [-2.1, 8, 0.3], [-0.6, 16, 0.16], [1, 10, 0.26], [2.5, 15, 0.13], [4, 9, 0.33], [5.5, 13, 0.22]];

// Plays once over the board when a brilliant move lands: the board falls dark,
// light gathers on the piece, then lets go. The next click or key ends it.
export default function BrilliantMoment({ square, san, orientation, shell, delay = 0, onDone }) {
  const done = useRef(onDone);
  done.current = onDone;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const file = square.charCodeAt(0) - 97, rank = +square[1] - 1;
  const white = orientation === 'white';
  const x = ((white ? file : 7 - file) + 0.5) * 12.5, y = ((white ? 7 - rank : rank) + 0.5) * 12.5;

  useEffect(() => {
    const end = () => done.current && done.current();
    const timer = setTimeout(end, DURATION + delay);
    // the board swaps the piece element when its travel ends, so look it up then
    let lift = null;
    const rise = setTimeout(() => {
      const piece = !reduced && shell.current && shell.current.querySelector(`[data-square="${square}"] [data-piece] svg`);
      if (!piece) return;
      piece.style.transformOrigin = '50% 80%';
      lift = piece.animate([
        { transform: 'none' },
        { transform: 'translateY(-8%) scale(1.22)', offset: 0.35, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
        { transform: 'translateY(-8%) scale(1.22)', offset: 0.62, easing: 'cubic-bezier(0.4, 0, 0.1, 1)' },
        { transform: 'none' },
      ], { duration: DURATION - 60, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
    }, delay + 40);
    // ignore the click or key press that caused the move itself
    const arm = setTimeout(() => {
      window.addEventListener('pointerdown', end, { once: true });
      window.addEventListener('keydown', end, { once: true });
    }, 60);
    return () => {
      clearTimeout(timer); clearTimeout(arm); clearTimeout(rise); if (lift) lift.cancel();
      window.removeEventListener('pointerdown', end); window.removeEventListener('keydown', end);
    };
  }, []);

  const vars = { '--x': `${x}%`, '--y': `${y}%`, '--t': `${DURATION}ms`, '--wy': y > 50 ? '18%' : '66%' };
  return (
    <div className={`moment ${reduced ? 'still' : ''}`} style={vars} role="status">
      <Delayed ms={reduced ? 0 : delay * 0.7}>
        <i className="moment-dim" />
        <i className="moment-pillar" />
        <i className="moment-ring" /><i className="moment-ring late" />
        {WISPS.map(([dx, h, d]) => <i key={dx} className="moment-wisp" style={{ '--dx': `${dx}%`, '--h': `${h}%`, '--d': d }} />)}
        <div className="moment-word"><b>Brilliant</b><span>{san}</span></div>
      </Delayed>
    </div>
  );
}

// lets the piece finish travelling before the lights go down
function Delayed({ ms, children }) {
  const [on, setOn] = React.useState(ms <= 0);
  useEffect(() => { if (ms > 0) { const t = setTimeout(() => setOn(true), ms); return () => clearTimeout(t); } }, []);
  return on ? children : null;
}
