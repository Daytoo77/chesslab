// Feedback while playing. Stockfish decides the facts; this file only words them.
import { Chess } from 'chess.js';
import { calibratedWinPct, classifyMove, classifyMotifs, sacInvestment, bookContinuations, VAL, MOTIF_META } from '@chesslab/review-core';
import { styleById } from './styles.js';

const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const cpOf = (L) => (L ? (L.mate != null ? (L.mate > 0 ? 10000 : -10000) : L.cp ?? 0) : 0);
const win = (L) => calibratedWinPct({ cp: cpOf(L), wdl: L ? L.wdl : null });
const bare = (s) => s.replace(/[+#]/g, '');
function play(fen, uci) {
  if (!uci) return null;
  try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { return null; }
}

// before / after: engine lines for the positions around the move (side to move first)
export function gradeMove({ fenBefore, move, before, after, sansBefore = [], clock = null }) {
  const g = new Chess(fenBefore);
  const legal = g.moves().length;
  const m = g.move(move);
  const fenAfter = g.fen();
  const uci = m.from + m.to + (m.promotion || '');
  const bestUci = before[0] && before[0].pv && before[0].pv[0];
  const over = g.isGameOver();
  const winBefore = win(before[0]);
  const winAfter = g.isCheckmate() ? 100 : over ? 50 : 100 - win(after[0]);
  const isBest = uci === bestUci || g.isCheckmate();
  const mateForMover = !!(before[0] && before[0].mate > 0), keptMate = g.isCheckmate() || !!(after[0] && after[0].mate < 0);
  const tag = classifyMove({
    isBest, winBefore, winAfter, secondWin: before[1] ? win(before[1]) : null,
    sacInvest: sacInvestment(fenAfter) - (VAL[m.captured] || 0), legalCount: legal,
    inBook: sansBefore.length < 16 && bookContinuations(sansBefore).map(bare).includes(bare(m.san)), mateForMover, keptMate,
  });
  const best = play(fenBefore, bestUci), reply = over ? null : play(fenAfter, after[0] && after[0].pv && after[0].pv[0]);
  const bad = ['mistake', 'blunder', 'miss'].includes(tag);
  const motifs = bad ? classifyMotifs({ fenBefore, fenAfter, playedMove: m, bestMove: best, replyMove: reply, missedMate: mateForMover && !keptMate, oppMateAfter: !!(after[0] && after[0].mate > 0), clkSeconds: clock }) : [];
  return { san: m.san, to: m.to, color: m.color, tag, winBefore, winAfter, best: isBest ? null : best, reply, motifs, fenBefore, fenAfter };
}

const TIER = { brilliant: 'good', great: 'good', best: 'good', book: 'good', excellent: 'good', forced: 'ok', good: 'ok', inaccuracy: 'bad', miss: 'bad', mistake: 'awful', blunder: 'awful' };
const pick = (a, seed) => a[seed % a.length];

// One or two sentences on the student's move.
export function describeGrade(r, style, seed = 0) {
  const s = styleById(style), out = [pick(s.lines[TIER[r.tag] || 'ok'], seed)];
  if (r.tag === 'brilliant') return `Brilliant. You gave up material and the engine agrees it is the strongest move.`;
  if (r.tag === 'great') return `${out[0]} It was the only good move here.`;
  if (r.tag === 'book') return `${out[0]} Known opening theory.`;
  if (r.tag === 'forced') return 'The only legal move.';
  if (r.motifs.includes('missed_mate') && r.best) out.push(`There was a forced mate starting with ${r.best.san}.`);
  else if (r.motifs.includes('allowed_mate')) out.push('It allows a forced mate.');
  else if (r.motifs.includes('hung_piece') && r.reply) out.push(`${r.reply.san} simply takes your ${NAME[r.reply.captured]}.`);
  else if (r.motifs.includes('allowed_fork') && r.reply) out.push(`${r.reply.san} attacks two of your pieces at once.`);
  else if (r.motifs.includes('missed_capture') && r.best) out.push(`${r.best.san} was winning a ${NAME[r.best.captured]}.`);
  else if (r.motifs.includes('missed_fork') && r.best) out.push(`${r.best.san} would have hit two pieces at once.`);
  if (r.best && TIER[r.tag] !== 'good') { if (!out.some((x) => x.includes(r.best.san))) out.push(`${r.best.san} was stronger. It ${moveIdea(r.fenBefore, r.best)}.`); }
  else if (TIER[r.tag] === 'good') out.push(cap(`It ${moveIdea(r.fenBefore, r)}.`));
  return out.join(' ');
}
const cap = (x) => x[0].toUpperCase() + x.slice(1);

const CENTRE = new Set(['d4', 'e4', 'd5', 'e5']);
// What a move does, read off the board. Completes "It …". No engine, no guesses about intent.
export function moveIdea(fen, mv) {
  const g = new Chess(fen), me = g.turn(), you = me === 'w' ? 'b' : 'w';
  const from = mv.from || null;
  const wasHit = (sq) => g.attackers(sq, you).length > 0;
  const guarded = (b, sq, c) => b.attackers(sq, c).length > 0;
  const src = from || (() => { const m = new Chess(fen).move(mv.san); return m.from; })();
  const hit = wasHit(src), covered = guarded(g, src, me);
  const cheapest = Math.min(...g.attackers(src, you).map((s) => VAL[g.get(s).type]), 1e9);
  const m = g.move(mv.san);
  if (g.isCheckmate()) return 'is checkmate';
  const val = VAL[m.piece];
  if (m.isKingsideCastle() || m.isQueensideCastle()) return 'gets the king to safety and brings the rook into play';
  if (m.captured) {
    const back = guarded(g, m.to, you);
    if (!back) return `wins a ${NAME[m.captured]} for nothing`;
    if (VAL[m.captured] > val + 60) return `wins a ${NAME[m.captured]} for a ${NAME[m.piece]}`;
    if (Math.abs(VAL[m.captured] - val) <= 60) return `trades ${NAME[m.piece] === NAME[m.captured] ? `${NAME[m.piece]}s` : `a ${NAME[m.piece]} for a ${NAME[m.captured]}`}`;
    return `takes the ${NAME[m.captured]} on ${m.to}`;
  }
  // new threats made from the square it landed on
  const targets = [];
  for (const row of g.board()) for (const p of row) {
    if (!p || p.color !== you || p.type === 'k') continue;
    if (!g.attackers(p.square, me).includes(m.to)) continue;
    if (!guarded(g, p.square, you) || VAL[p.type] > val + 60) targets.push(p);
  }
  targets.sort((a, b) => VAL[b.type] - VAL[a.type]);
  const check = g.inCheck();
  if (check && targets.length) return `gives check and attacks the ${NAME[targets[0].type]} on ${targets[0].square}`;
  if (targets.length > 1 && VAL[targets[1].type] > 100) return `attacks the ${NAME[targets[0].type]} and the ${NAME[targets[1].type]} at once`;
  if (hit && (!covered || cheapest < val)) return `moves the ${NAME[m.piece]} out of danger`;
  if (check) return 'gives check and gains time';
  if (targets.length) return `attacks the ${NAME[targets[0].type]} on ${targets[0].square}`;
  if (m.promotion) return `promotes to a ${NAME[m.promotion]}`;
  const home = me === 'w' ? '1' : '8';
  if ((m.piece === 'n' || m.piece === 'b') && m.from[1] === home) return `develops the ${NAME[m.piece]}`;
  if (m.piece === 'p' && CENTRE.has(m.to)) return 'takes space in the centre';
  if (m.piece === 'r') {
    const file = m.to[0], pawns = g.board().flat().filter((p) => p && p.type === 'p' && p.square[0] === file);
    if (!pawns.length) return `puts the rook on the open ${file}-file`;
    if (!pawns.some((p) => p.color === me)) return `puts the rook on the half-open ${file}-file`;
  }
  if (m.piece === 'p') return Math.abs(+m.to[1] - (me === 'w' ? 8 : 1)) <= 2 ? 'pushes a pawn close to promotion' : 'gains space with a pawn';
  if (m.piece === 'k') return 'steps the king to a new square';
  return `moves the ${NAME[m.piece]} to ${m.to}`;
}

// Grounding for the AI when it comments on a live move.
export function liveContext(r, botMove, playerColor) {
  const f = (x) => `${Math.round(x)}%`;
  return [
    `FEN before the move: ${r.fenBefore}`, `FEN after the move: ${r.fenAfter}`,
    `The student plays ${playerColor === 'w' ? 'White' : 'Black'} and just played ${r.san}. Stockfish grade: ${r.tag}. Student's winning chances: ${f(r.winBefore)} before, ${f(r.winAfter)} after.`,
    r.best ? `Stockfish preferred ${r.best.san}, which ${moveIdea(r.fenBefore, r.best)}.` : 'It was the engine\'s first choice.',
    r.reply && `Strongest reply: ${r.reply.san}.`,
    r.motifs.length && `Detected: ${r.motifs.map((k) => MOTIF_META[k].label).join(', ')}.`,
    botMove && `The opponent then played ${botMove.san}, which ${botMove.idea}.`,
  ].filter(Boolean).join('\n');
}
