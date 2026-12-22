import { test } from 'node:test';
import assert from 'node:assert/strict';
import { motifTrends } from '../src/queue.js';

test('trends: fewer recent occurrences reads as improving (down)', () => {
  const mk = (c) => ({ date: '2026-07-01', counts: c });
  const profile = { recent: [mk({ hung_piece: 2 }), mk({ hung_piece: 2 }), mk({}), mk({})] };
  const t = motifTrends(profile);
  assert.equal(t.hung_piece.dir, 'down');
});

test('trends: rising motif reads as worsening (up)', () => {
  const mk = (c) => ({ date: '2026-07-01', counts: c });
  const profile = { recent: [mk({}), mk({}), mk({ missed_fork: 1 }), mk({ missed_fork: 2 })] };
  const t = motifTrends(profile);
  assert.equal(t.missed_fork.dir, 'up');
});

test('trends: too few games -> no verdict', () => {
  assert.deepEqual(motifTrends({ recent: [{ counts: { hung_piece: 3 } }] }), {});
  assert.deepEqual(motifTrends(null), {});
});
