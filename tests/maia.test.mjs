import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Chess } from 'chess.js';
import { encode, humanMoves, policyIndex, readNet } from '../src/maia/net.js';
import { describeFindable, findable, share, startWith } from '../src/maia/findable.js';

const net = (l) => { const b = fs.readFileSync(new URL(`../src/maia/maia-${l}.bin`, import.meta.url)); return readNet(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const START = new Chess().fen();

test('every level opens like a person', () => {
  for (const l of [1100, 1500, 1900]) {
    const m = humanMoves(net(l), [START]);
    assert.equal(m.length, 20); assert.equal(m[0].san, 'e4'); assert.ok(m[0].p > 0.4);
    assert.ok(Math.abs(m.reduce((a, x) => a + x.p, 0) - 1) < 1e-6);
  }
});
test('the board is seen from the side to move', () => {
  // the same position with colours swapped gives the same answer
  const n = net(1100), w = humanMoves(n, ['4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1']), b = humanMoves(n, ['4k3/8/8/4p3/3Q4/8/8/4K3 b - - 0 1']);
  assert.equal(w[0].san, 'exd5'); assert.equal(b[0].san, 'exd4');
});
test('castling, knight and promotion moves map to distinct outputs', () => {
  for (const fen of ['r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1', '1n1n4/2P5/8/8/8/8/6k1/4K3 w - - 0 1']) {
    const ms = new Chess(fen).moves({ verbose: true }), idx = ms.map((m) => policyIndex(m, fen.includes(' b ')));
    assert.equal(new Set(idx).size, ms.length); assert.ok(idx.every((i) => Number.isInteger(i) && i >= 0 && i < 73 * 64));
  }
});
test('repeated positions are marked', () => {
  const g = new Chess(), f = [g.fen()]; for (const m of ['Nf3', 'Nf6', 'Ng1', 'Ng8']) { g.move(m); f.push(g.fen()); }
  assert.equal(encode(f)[12 * 64], 1); assert.equal(encode(f.slice(0, 4))[12 * 64], 0);
});
test('shares read as fractions', () => {
  assert.deepEqual([0.01, 0.05, 0.14, 0.34, 0.5, 0.97].map(share), ['almost none', 'about 1/20', 'about 1/7', 'about 1/3', 'about 1/2', 'almost all']);
});
test('an easier move is offered only when Stockfish agrees it is nearly as good', async () => {
  const moves = [{ san: 'e4', p: 0.6 }, { san: 'd4', p: 0.3 }, { san: 'g4', p: 0.05 }, { san: 'Na3', p: 0.02 }];
  const run = (bad) => findable({ fen: START, moves, bestSan: 'Na3', playedSan: 'g4', analyse: async (fen) => (fen === START ? { cp: 30, mate: null } : { cp: bad && fen.includes('4P3') ? 500 : -25, mate: null }) });
  assert.equal((await run(false)).alt.san, 'e4'); assert.equal((await run(true)).alt.san, 'd4');
  assert.match(describeFindable(await run(false), 1100), /Na3 is hard to see: about 1\/50 of 1100-rated players find it\. e4 is nearly as good, and about 3\/5 play it\./);
});
test('the first mistake to study is costly and within reach', () => {
  const f = (p) => ({ best: { p }, alt: null });
  assert.equal(startWith([{ winDrop: 60 }, { winDrop: 30 }, { winDrop: 25 }], { 0: f(0.05), 1: f(0.5), 2: f(0.5) }), 1);
  assert.equal(startWith([{ winDrop: 60 }], { 0: f(0.05) }), null); assert.equal(startWith([{ winDrop: 60 }], {}), null);
});
