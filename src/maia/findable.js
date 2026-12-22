// Turns "how players move" into advice: was the best move one you could have found?
import { Chess } from 'chess.js';
import { calibratedWinPct } from '@chesslab/review-core';

export const LEVELS = [1100, 1500, 1900];
const NICE = [[1, 4], [1, 3], [2, 5], [1, 2], [3, 5], [2, 3], [3, 4], [4, 5], [9, 10]];

export function fractionOf(p) {
  if (p < 0.02) return '0'; if (p > 0.95) return 'nearly every point';
  const [a, b] = [[1, 10], [1, 5], ...NICE].reduce((x, y) => (Math.abs(y[0] / y[1] - p) < Math.abs(x[0] / x[1] - p) ? y : x));
  return `about ${a}/${b}`;
}

// A share as words. The network is not precise enough for percentages.
export function share(p) {
  if (p < 0.02) return 'almost none';
  if (p > 0.95) return 'almost all';
  if (p < 0.225) { const n = 1 / p; return `about 1/${n > 12 ? Math.round(n / 5) * 5 : Math.round(n)}`; }
  const [a, b] = NICE.reduce((x, y) => (Math.abs(y[0] / y[1] - p) < Math.abs(x[0] / x[1] - p) ? y : x));
  return `about ${a}/${b}`;
}

const cpOf = (L) => (L.mate != null ? (L.mate > 0 ? 10000 : -10000) : L.cp ?? 0);
const win = (L) => calibratedWinPct({ cp: cpOf(L), wdl: L.wdl });
export const NEARLY = 5; // points of winning chances a move may cost and still count as good

// moves: from playersMoves(). analyse(fen) -> best engine line, side to move first.
export async function findable({ fen, moves, bestSan, playedSan, analyse }) {
  const at = (san) => moves.find((m) => m.san === san) || null;
  const best = at(bestSan), played = at(playedSan);
  if (!best) return null;
  let alt = null;
  const tries = moves.filter((m) => m !== best && m !== played && m.p >= 0.1 && m.p > best.p).slice(0, 3);
  if (tries.length) {
    const top = win(await analyse(fen));
    for (const m of tries) { // likeliest first, so the first good one is the easiest to find
      const g = new Chess(fen); g.move(m.san);
      const w = g.isCheckmate() ? 100 : g.isGameOver() ? 50 : 100 - win(await analyse(g.fen()));
      if (top - w <= NEARLY) { alt = { san: m.san, p: m.p }; break; }
    }
  }
  return { best: { san: best.san, p: best.p }, alt, played: played && { san: played.san, p: played.p } };
}
export const chance = (f) => Math.max(f.best.p, f.alt ? f.alt.p : 0);

export function describeFindable(f, level) {
  const who = `of ${level}-rated players`, { best, alt, played } = f, out = [];
  if (alt) out.push(`${best.san} is hard to see: ${share(best.p)} ${who} find it. ${alt.san} is nearly as good, and ${share(alt.p)} play it.`);
  else if (best.p >= 0.225) out.push(`You could have found this: ${share(best.p)} ${who} play ${best.san}.`);
  else out.push(`A hard one: ${share(best.p)} ${who} find ${best.san}.`);
  if (played && played.p >= 0.225) out.push(`${share(played.p)[0].toUpperCase()}${share(played.p).slice(1)} make the same move as you.`);
  return out.join(' ');
}

// The mistake that teaches most: costly, and within reach.
export function startWith(mistakes, found) {
  let top = null;
  mistakes.forEach((m, i) => {
    const f = found[i];
    if (!f || chance(f) < 0.225) return;
    const worth = chance(f) * (m.winDrop || 0);
    if (!top || worth > top.worth) top = { i, worth };
  });
  return top && top.i;
}
