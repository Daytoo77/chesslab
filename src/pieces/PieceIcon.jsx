import React from 'react';
import { HEIGHTS, iconPath } from './profiles.js';

const PATHS = Object.fromEntries(['p', 'n', 'r', 'b', 'q', 'k'].map((t) => [t, iconPath(t)]));

// Flat silhouette of the same turned piece shown on the opponent stage. All types
// share one scale, so a king is taller than a pawn; `fit` fills the box instead.
export default function PieceIcon({ type, size = 22, wood, fit = false, className = '' }) {
  const h = (fit ? HEIGHTS[type] : HEIGHTS.k) + 0.06, w = 0.84;
  return (
    <svg className={`piece-icon ${wood ? `wood-${wood}` : ''} ${className}`} width={Math.round((size * w) / h)} height={size}
      viewBox={`${-w / 2} ${0.03 - h} ${w} ${h}`} aria-hidden="true" focusable="false">
      <path d={PATHS[type]} fill="currentColor" />
    </svg>
  );
}
