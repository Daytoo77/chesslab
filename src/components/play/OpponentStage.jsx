import React, { useEffect, useRef, useState } from 'react';
import { createStage } from '../../pieces/scene.js';
import PieceIcon from '../../pieces/PieceIcon.jsx';
import { useSettings, themeById } from '../../settings.js';

const reducedQuery = () => window.matchMedia('(prefers-reduced-motion: reduce)');

// Decorative view of the ladder; the radio group beside it is the real control.
export default function OpponentStage({ bots, index, beaten, onPick }) {
  const ref = useRef(null);
  const stage = useRef(null);
  const pick = useRef(onPick);
  pick.current = onPick;
  const [failed, setFailed] = useState(false);
  const { boardTheme, appTheme } = useSettings();
  const props = () => {
    const t = themeById(boardTheme);
    return {
      pieces: bots.map((b) => ({ type: b.piece, wood: b.wood, beaten: beaten.has(b.id) })),
      selected: index, board: { light: t.light, dark: t.dark }, theme: appTheme, reduced: reducedQuery().matches,
    };
  };
  useEffect(() => {
    try { stage.current = createStage(ref.current, { ...props(), onPick: (i) => pick.current(i) }); }
    catch { setFailed(true); }
    return () => { if (stage.current) stage.current.dispose(); stage.current = null; };
  }, []);
  useEffect(() => { if (stage.current) stage.current.update(props()); }, [index, boardTheme, appTheme, beaten]);
  if (failed) return <div className="stage-fallback"><PieceIcon type={bots[index].piece} wood={bots[index].wood} size={260} /></div>;
  return <canvas ref={ref} className="stage-canvas" aria-hidden="true" />;
}
