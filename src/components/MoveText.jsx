import React, { createContext, useContext, useMemo } from 'react';
import { parseMoves } from '../moveText.js';
import { fig } from '../figurine.js';

// { play(base, sans), seek?(ply), bases, game? } from the page that owns the board
export const LineContext = createContext(null);

// Text whose chess moves can be clicked to see them on the board.
export default function MoveText({ children, bases }) {
  const ctx = useContext(LineContext);
  const text = String(children ?? ''), from = bases || (ctx && ctx.bases) || [];
  const parts = useMemo(() => (ctx ? parseMoves(text, from, ctx.game) : [{ text }]), [text, from.join(), ctx && ctx.game]); // eslint-disable-line react-hooks/exhaustive-deps
  return parts.map((p, i) => (p.base || p.ply
    ? <button key={i} type="button" className="mv-link" onClick={(e) => { e.stopPropagation(); if (p.ply) ctx.seek(p.ply); else ctx.play(p.base, p.sans); }}>{p.text}</button>
    : <React.Fragment key={i}>{p.text}</React.Fragment>));
}

// A line of moves, each clickable.
export function MoveLine({ base, sans, className }) {
  const ctx = useContext(LineContext);
  return (
    <span className={className}>
      {sans.map((s, i) => (ctx ? <button key={i} type="button" className="mv-link" onClick={(e) => { e.stopPropagation(); ctx.play(base, sans.slice(0, i + 1)); }}>{fig(s)}</button> : fig(s))).flatMap((x, i) => (i ? [' ', x] : [x]))}
    </span>
  );
}

// Under the board while a line is showing.
export function LineBar({ preview, back = 'Back to the game' }) {
  const { line } = preview;
  if (!line) return null;
  return (
    <div className="line-bar" role="status">
      <span className="line-moves">{line.sans.map((s, i) => <button key={i} type="button" className={`mv-link ${i + 1 === line.step ? 'on' : ''}`} onClick={() => preview.go(i + 1)}>{fig(s)}</button>)}</span>
      <button type="button" className="btn btn-mini" onClick={preview.clear}>{back}</button>
    </div>
  );
}
