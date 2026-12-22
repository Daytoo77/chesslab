import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { parseMoves } from '../src/moveText.js';
import { holdFor, noteFor, stopsHere } from '../src/reviewNote.js';

const S = new Chess().fen();
const links = (t, b, g) => parseMoves(t, b, g).filter((p) => p.base || p.ply);
const whole = (t, b, g) => parseMoves(t, b, g).map((p) => p.text).join('');

test('moves become links, and no text is lost', () => {
  const t = 'Try Nf3, or 1. e4 e5 2. Nf3 Nc6. Not Qh5.';
  assert.equal(whole(t, [S]), t);
  assert.deepEqual(links(t, [S]).map((p) => p.sans.join(' ')), ['Nf3', 'e4', 'e4 e5', 'e4 e5 Nf3', 'e4 e5 Nf3 Nc6']);
});
test('a square is not a move', () => {
  assert.equal(links('It attacks the pawn on e4 and the e4-pawn.', [S]).length, 0);
  assert.equal(links('Play e4.', [S]).length, 1);
});
test('illegal and unknown moves stay plain text', () => {
  assert.equal(links('Bxf7+ and Rd8 are not possible; Knight, a1b2, B4.', [S]).length, 0);
  assert.equal(links('Nf3', [null, 'nonsense']).length, 0);
});
test('a move belongs to the first position where it is legal', () => {
  const g = new Chess(); g.move('e4');
  const [a, b] = links('Nf6 was better than Nf3', [g.fen(), S]);
  assert.equal(a.base, g.fen()); assert.equal(b.base, S);
});
test('numbered moves of the game jump to the game', () => {
  const g = { sans: ['e4', 'e5', 'Nf3'] };
  assert.deepEqual(links('After 1…e5 and 2. Nf3 all is well', [S], g).map((p) => p.ply), [2, 3]);
});
test('the replay stops longer where the game turned', () => {
  const m = (tag) => ({ tag, san: 'g4', bestSan: 'e4', fenBefore: S });
  assert.equal(stopsHere(m('good')), false); assert.ok(holdFor(m('blunder'), 'x'.repeat(60)) > 3 * holdFor(m('good'), ''));
  assert.equal(noteFor(m('mistake')), 'e4 was stronger. It takes space in the centre.'); assert.ok(holdFor(m('blunder'), 'x'.repeat(900)) <= 8000);
});
test('a reply mentioned later in the sentence continues the line', () => {
  const r = links('Qxd1 takes the rook, but Rxd1+ wins the queen back.', ['3k4/8/8/8/8/8/3q4/3R1RK1 b - - 0 1']);
  assert.deepEqual(r.map((p) => p.sans.join(' ')), ['Qxd1', 'Qxd1 Rxd1+'.replace('+', '')]);
});
