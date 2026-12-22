// Finds the moves inside a sentence and works out which position each belongs to,
// so they can be clicked and shown on the board.
import { Chess } from 'chess.js';

const MOVE = /(^|[^A-Za-z0-9=])((?:(\d+)\s?(\.{1,3}|…)\s?)?(O-O-O|O-O|[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x[a-h][1-8](?:=[QRBN])?|[a-h][1-8](?:=[QRBN])?)[+#]?)(?![A-Za-z0-9])/g;
// "the pawn on e5" is a square, "play e5" is a move
const SQUARE = /(?:\b(?:on|to|from|at|the|square|squares|of|over|via|around|controls?|weak|and)|-)\s*$/i;
const bare = (s) => s.replace(/[+#]/g, '');

function play(fen, sans) {
  try { const g = new Chess(fen); for (const s of sans) g.move(s); return g.fen(); } catch { return null; }
}

// bases: positions to try, most likely first. game: { sans, fens } when the text may
// quote the game itself ("12. Nf3"). Returns [{ text } | { text, base, sans } | { text, ply }].
export function parseMoves(text, bases, game = null) {
  const out = []; let at = 0, prev = null;
  for (const m of text.matchAll(MOVE)) {
    const start = m.index + m[1].length, end = start + m[2].length, san = m[5], gap = text.slice(at, start);
    const before = text.slice(0, start);
    if (/^[a-h][1-8]$/.test(san) && !m[3] && SQUARE.test(before)) continue;
    let hit = null;
    if (m[3] && game) {
      const ply = (+m[3] - 1) * 2 + (m[4] === '.' ? 0 : 1);
      if (game.sans[ply] && bare(game.sans[ply]) === san) hit = { ply: ply + 1 };
    }
    // "Nf3 Nc6 Bb5" is one line; a move after other words starts again
    if (!hit && prev && prev.base && /^[\s,]*$/.test(gap) && play(prev.base, [...prev.sans, san])) hit = { base: prev.base, sans: [...prev.sans, san] };
    if (!hit) { const base = bases.find((f) => f && play(f, [san])); if (base) hit = { base, sans: [san] }; }
    // "Qxd1 takes the rook, but Rxd1 wins it back": only possible as the reply
    if (!hit && prev && prev.base && play(prev.base, [...prev.sans, san])) hit = { base: prev.base, sans: [...prev.sans, san] };
    if (!hit) continue;
    if (gap) out.push({ text: gap });
    prev = { text: text.slice(start, end), ...hit }; out.push(prev); at = end;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}
