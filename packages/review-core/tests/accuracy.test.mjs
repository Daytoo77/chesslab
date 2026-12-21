import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchAccuracy, winPct } from '../src/accuracy.js';

test('winPct: equal position is 50%', () => {
  assert.ok(Math.abs(winPct(0) - 50) < 0.001);
});

test('winPct: monotonic in the eval', () => {
  let prev = -1;
  for (const cp of [-1000, -300, -100, 0, 100, 300, 1000]) {
    const w = winPct(cp);
    assert.ok(w > prev, `winPct(${cp})=${w} not > ${prev}`);
    prev = w;
  }
});

test('winPct: bounded to (0, 100)', () => {
  assert.ok(winPct(10000) <= 100);
  assert.ok(winPct(-10000) >= 0);
});

test('winPct: symmetric around 50', () => {
  assert.ok(Math.abs(winPct(150) + winPct(-150) - 100) < 0.01);
});

const mv = (before, after, lossless = false) => ({ before, after, lossless });
test('matchAccuracy: a game with nothing lost is exactly 100', () => {
  assert.equal(matchAccuracy([mv(20, 20), mv(30, 30, true), mv(-400, -400)]), 100);
  assert.equal(matchAccuracy([]), null);
});
test('matchAccuracy: losing more never scores higher', () => {
  let prev = 101;
  for (const loss of [0, 20, 60, 150, 400, 900, 5000]) {
    const a = matchAccuracy([mv(50, 50), mv(50, 50 - loss), mv(10, 10)]);
    assert.ok(a <= prev && a >= 0, `loss ${loss} -> ${a}`); prev = a;
  }
});
test('matchAccuracy: the same slip costs less once the game is decided', () => {
  assert.ok(matchAccuracy([mv(900, 700), mv(0, 0)]) > matchAccuracy([mv(100, -100), mv(0, 0)]));
});
