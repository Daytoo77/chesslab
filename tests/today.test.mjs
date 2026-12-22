import test from 'node:test';
import assert from 'node:assert/strict';
import { gameKey, makePlan, pickGame, pickLine, pickPuzzles, planDone, repertoireUse } from '../src/today.js';

const pgn = (n, x = 'e4') => `[White "a"]\n\n${Array.from({ length: n }, (_, i) => `${i + 1}. ${x} {[%clk 0:03:0${i % 9}]} ${i + 1}... e5`).join(' ')} 0-1`;
const game = (t, res, o = {}) => ({ id: `g${t}`, t, res, color: 'w', opp: 'x', how: 'Resignation', opening: 'Ruy Lopez', pgn: pgn(20, `N${t}`), ...o });

test('a game has one key, with or without clocks and headers', () => {
  assert.equal(gameKey('[Event "x"]\n[Site "y"]\n\n1. e4 {[%clk 0:02:59.9]} 1... e5 2. Nf3! 1-0'), gameKey('1.e4 e5 2.Nf3 *'));
  assert.notEqual(gameKey('1. e4 e5'), gameKey('1. e4 c5'));
});
test('the latest unreviewed loss comes first, then the latest game', () => {
  const g = [game(1, 'l'), game(2, 'l'), game(3, 'w')];
  assert.equal(pickGame(g).t, 2); assert.equal(pickGame(g, [gameKey(g[1].pgn)]).t, 1);
  assert.equal(pickGame(g, [gameKey(g[1].pgn), gameKey(g[0].pgn)]).t, 3); assert.equal(pickGame([]), null);
});
test('very short, abandoned and old games are not suggested', () => {
  assert.equal(pickGame([game(9, 'l', { pgn: pgn(4) }), game(8, 'l', { how: 'Abandoned' })]), null);
  assert.equal(pickGame([game(1, 'l'), ...Array.from({ length: 12 }, (_, i) => game(i + 2, 'w'))]).res, 'w');
});
const O = [{ id: 'ruy', name: 'R', lines: [{ id: 'r1' }, { id: 'r2' }] }, { id: 'vienna', name: 'V', lines: [{ id: 'v1' }] }];
test('lines due for review beat new ones, then the opening you meet most', () => {
  assert.equal(pickLine(O, { v1: { step: 1, due: '2026-12-20' } }, { ruy: { n: 9, score: 0 } }, '2026-12-22').line, 'v1');
  assert.equal(pickLine(O, {}, { vienna: { n: 9, score: 3 } }, '2026-12-22').line, 'v1');
  assert.equal(pickLine(O, { r1: { step: 1, due: '2027-01-01' } }, {}, '2026-12-22').line, 'r2');
  assert.deepEqual(repertoireUse([game(1, 'w'), game(2, 'd'), game(3, 'l', { opening: 'Sicilian Defense' })]), { ruy: { n: 2, score: 1.5 } });
});
test('puzzles come from your own games once there are enough', () => {
  assert.deepEqual(pickPuzzles([1, 2]), { mode: 'daily', n: 3 }); assert.deepEqual(pickPuzzles(Array(40)), { mode: 'mine', n: 5 });
});
test('each task is ticked by doing it, and a new day starts again', () => {
  const plan = makePlan({ day: '2026-12-22', games: [game(1, 'l')], reviewed: [], openings: O, srs: {}, myPuzzles: [] });
  const at = (o) => planDone(plan, { day: '2026-12-22', reviewed: [], solved: 0, srs: {}, ...o });
  assert.deepEqual(at({}), { game: false, puzzles: false, line: false });
  assert.deepEqual(at({ reviewed: [plan.game.key], solved: 3, srs: { [plan.line.line]: { step: 0, due: '2026-12-23' } } }), { game: true, puzzles: true, line: true });
  assert.equal(at({ day: '2026-12-23', solved: 9 }).puzzles, false);
});
