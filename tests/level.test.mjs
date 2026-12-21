import test from 'node:test';
import assert from 'node:assert/strict';
import { playingLevel, nextOpponent } from '../src/level.js';
import { BOTS } from '../src/data/bots.js';

const rec = (w, d, l) => ({ w, d, l });

test('no games, no level', () => assert.equal(playingLevel({}, BOTS), null));
test('winning raises the level, losing lowers it', () => {
  const win = playingLevel({ b1000: rec(3, 0, 0) }, BOTS);
  const lose = playingLevel({ b1000: rec(0, 0, 3) }, BOTS);
  assert.ok(win > 1000 && lose < 1000, `${lose} ${win}`);
});
test('an even record sits at the opponent', () => assert.equal(playingLevel({ b1000: rec(2, 0, 2) }, BOTS), 1000));
test('beating weak bots cannot reach the top', () => assert.ok(playingLevel({ b400: rec(50, 0, 0) }, BOTS) < 1400));
test('suggests an unbeaten opponent near the level', () => {
  assert.equal(nextOpponent({}, BOTS, 1000).id, 'b1000');
  assert.equal(nextOpponent({ b1000: rec(1, 0, 0) }, BOTS, 1000).id, 'b1200');
});
