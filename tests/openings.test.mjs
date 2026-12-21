import test from 'node:test';
import assert from 'node:assert/strict';
import { OPENINGS } from '../src/data/openings.js';
import { mergeOpenings } from '../src/data/openings2.js';

// Progress, reviews and selection are all keyed by line id.
test('every opening line has its own id', () => {
  const ids = mergeOpenings(OPENINGS).flatMap((o) => o.lines.map((l) => l.id));
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});
