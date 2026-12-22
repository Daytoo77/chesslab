// One or two sentences about any move of a reviewed game, and when to stop on it.
import { moveIdea } from './coach/live.js';

export const NAMES = { brilliant: 'Brilliant', great: 'Great', best: 'Best', excellent: 'Excellent', good: 'Good', book: 'Book', forced: 'Forced', inaccuracy: 'Inaccuracy', mistake: 'Mistake', miss: 'Missed win', blunder: 'Blunder' };
const BAD = new Set(['inaccuracy', 'mistake', 'miss', 'blunder']);
const idea = (fen, san) => { try { return moveIdea(fen, { san }); } catch { return null; } };

export function noteFor(m) {
  if (m.tag === 'forced') return 'The only legal move.';
  if (m.tag === 'brilliant') return 'It gives up material and is still the strongest move.';
  if (BAD.has(m.tag) && m.bestSan && m.bestSan !== m.san) { const i = idea(m.fenBefore, m.bestSan); return `${m.bestSan} was stronger.${i ? ` It ${i}.` : ''}`; }
  const i = idea(m.fenBefore, m.san), text = i ? `It ${i}.` : '';
  return m.tag === 'great' ? `The only good move here. ${text}`.trim() : text;
}

// The replay stops where the game changed: big swings, and moves worth admiring.
const STOP = new Set(['brilliant', 'great', 'mistake', 'miss', 'blunder']);
export function stopsHere(m) { return STOP.has(m.tag); }
const STEP = 1000;
export function holdFor(m, text) {
  if (!m) return STEP;
  if (!stopsHere(m)) return STEP;
  return Math.min(8000, Math.max(3600, 1800 + 55 * text.length)) + (m.tag === 'brilliant' ? 1500 : 0);
}
