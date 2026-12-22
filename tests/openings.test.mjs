import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { OPENINGS } from '../src/data/openings.js';
import { mergeOpenings } from '../src/data/openings2.js';

// Progress, reviews and selection are all keyed by line id.
test('every opening line has its own id', () => {
  const ids = mergeOpenings(OPENINGS).flatMap((o) => o.lines.map((l) => l.id));
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});

test('every opening line is legal from the starting position', () => {
  for (const o of mergeOpenings(OPENINGS)) for (const l of o.lines) {
    const g = new Chess();
    for (const m of l.moves) assert.doesNotThrow(() => g.move(m.san), `${l.id}: ${m.san}`);
  }
});

test('the Ruy Lopez replaces the Bishop\'s Opening with at least ten lines', () => {
  const all = mergeOpenings(OPENINGS);
  assert.ok(all.find((o) => o.id === 'ruy').lines.length >= 10);
  assert.equal(all.some((o) => o.id === 'bishops'), false);
});
