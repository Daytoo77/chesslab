import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeGame, openingFamily, pgnClocks, syncGames } from '../src/profile/chesscom.js';
import { buildReport, tally, priorities, timeControlLabel, mergeReviews, repertoireFor } from '../src/profile/stats.js';

const api = (o = {}) => ({
  url: o.url || 'https://www.chess.com/game/live/1', time_class: 'blitz', time_control: '300', rated: true, rules: 'chess', end_time: o.t || 1770000000,
  pgn: '[ECOUrl "https://www.chess.com/openings/Caro-Kann-Defense-Advance-Variation"]\n\n1. e4 {[%clk 0:04:58]} 1... c6 {[%clk 0:04:59.5]} 2. d4 {[%clk 0:04:50]} 2... d5 {[%clk 0:04:40]} 1-0',
  white: { username: 'Rival', rating: 520, result: 'win' }, black: { username: 'Me', rating: 500, result: 'timeout' }, accuracies: { white: 80.1, black: 60.5 }, ...o.over,
});

test('a chess.com game is read from the player\'s side', () => {
  const g = normalizeGame(api(), 'me');
  assert.deepEqual([g.color, g.res, g.how, g.rating, g.oppRating, g.acc, g.opening], ['b', 'l', 'Out of time', 500, 520, 60.5, 'Caro-Kann Defense']);
  assert.deepEqual(g.clock, [299.5, 280]);
});
test('a win takes its ending from the opponent, and draws count as draws', () => {
  assert.equal(normalizeGame(api(), 'rival').how, 'Out of time');
  const d = normalizeGame(api({ over: { white: { username: 'Rival', rating: 1, result: 'stalemate' }, black: { username: 'Me', rating: 1, result: 'stalemate' } } }), 'me');
  assert.deepEqual([d.res, d.how], ['d', 'Stalemate']);
});
test('variants are left out', () => assert.equal(normalizeGame(api({ over: { rules: 'chess960' } }), 'me'), null));
test('opening names', () => {
  assert.equal(openingFamily('https://www.chess.com/openings/Ruy-Lopez-Opening-Morphy-Defense-4.Ba4'), 'Ruy Lopez Opening');
  assert.equal(openingFamily('https://www.chess.com/openings/Queens-Pawn-Opening-1...d5'), "Queen's Pawn Opening");
  assert.equal(openingFamily(null), 'Unknown opening');
});
test('clocks and time controls', () => {
  assert.deepEqual(pgnClocks('{[%clk 1:02:03.4]}'), [3723.4]);
  assert.deepEqual(['300', '180+2', '1/259200'].map(timeControlLabel), ['5 min', '3+2', '3 days a move']);
});

const mk = (n, over) => Array.from({ length: n }, (_, i) => ({ id: `${Math.random()}`, t: 1770000000 + i * 9000, cls: 'blitz', tc: '300', rated: true, color: 'b', rating: 500, opp: `p${i}`, oppRating: 500, res: 'w', how: 'Resignation', opening: 'Caro-Kann Defense', acc: null, oppAcc: null, base: 300, inc: 0, clock: Array(25).fill(150), ...over }));

test('totals add up in every breakdown', () => {
  const r = buildReport([...mk(12, { color: 'w' }), ...mk(9, { res: 'l', oppRating: 700 }), ...mk(3, { res: 'd', oppRating: 380 })]);
  assert.deepEqual([r.total.n, r.total.w, r.total.d, r.total.l], [24, 12, 3, 9]);
  for (const rows of [r.byColor, r.byHour, r.byRival, r.byControl, [...r.openings.w, ...r.openings.b]]) assert.equal(rows.reduce((s, x) => s + x.n, 0), 24);
  assert.equal(r.endings.w.n + r.endings.l.n + r.endings.d.n, 24);
});
test('expected score follows the ratings', () => assert.ok(Math.abs(tally(mk(4, { oppRating: 900 })).exp - 1 / 11) < 1e-9));
test('three priorities, led by the biggest leak, each with a drill', () => {
  const games = [...mk(30), ...mk(30, { res: 'l', how: 'Out of time', opening: "Queen's Pawn Opening" })];
  const p = priorities(buildReport(games), null);
  assert.equal(p.length, 3);
  assert.ok(p.some((x) => x.id === 'clock') && p.some((x) => x.id === 'opening' && x.action.opening === 'slav'));
  assert.ok(p.every((x) => x.why && x.action.label));
  assert.equal(new Set(priorities(buildReport(mk(2)), null).map((x) => x.id)).size, 3);
});
test('engine summaries merge into a weakest phase', () => {
  const ph = (e) => ({ n: 20, errors: e, drop: 1 });
  const m = mergeReviews([1, 2].map((i) => ({ id: `${i}`, acc: 70, motifs: { hung_piece: 2 }, worst: [], phases: { opening: ph(1), middlegame: ph(5), endgame: { n: 0, errors: 0, drop: 0 } } })));
  assert.equal(m.weakest, 'middlegame'); assert.deepEqual(m.motifs, [['hung_piece', 4]]);
});
test('repertoire links depend on colour', () => { assert.equal(repertoireFor('Caro-Kann Defense', 'b'), 'caro'); assert.equal(repertoireFor('Caro-Kann Defense', 'w'), 'alien'); });

test('sync asks only for new months and refreshes the latest', async () => {
  const asked = [], base = 'https://api.chess.com/pub/player/me/games/';
  globalThis.fetch = async (u) => { asked.push(u); return { ok: true, status: 200, json: async () => (u.endsWith('archives') ? { archives: ['2026/01', '2026/02', '2026/03'].map((m) => base + m) } : { games: [api()] }) }; };
  const got = await syncGames('Me', { have: [{ month: '2026-01' }, { month: '2026-02' }] });
  assert.deepEqual(got.map((m) => m.month), ['2026-02', '2026-03']); assert.equal(asked.length, 3);
});
test('an unknown player gets a plain message', async () => {
  globalThis.fetch = async () => ({ ok: false, status: 404 });
  await assert.rejects(syncGames('nobody'), /No chess\.com player/);
});
