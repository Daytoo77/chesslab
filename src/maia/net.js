// Runs a Maia network (https://github.com/CSSLab/maia-chess, GPL-3.0): given a position,
// how likely is each move from a human at the network's rating? Written for ChessLab
// from the published network format. Weights are packed by scripts/pack-maia.mjs.
//
// Shape: 3x3 convolution, residual blocks with squeeze-and-excitation, and a
// convolutional policy head of 80 planes x 64 squares.
import { Chess } from 'chess.js';

const PIECES = 'pnbrqk';

export function readNet(buffer) {
  const head = new Int32Array(buffer, 0, 4);
  const [filters, blocks, hidden, policy] = head;
  let at = 16;
  const f32 = (n) => { const a = new Float32Array(buffer, at, n); at += n * 4; return a; };
  const conv = (inC, outC) => {
    const scale = f32(outC), bias = f32(outC), n = outC * inC * 9;
    const q = new Int8Array(buffer, at, n); at += (n + 3) & ~3;
    const w = new Float32Array(n), per = inC * 9;
    for (let i = 0; i < n; i++) w[i] = q[i] * scale[(i / per) | 0];
    return { w, bias, inC, outC };
  };
  const net = { filters, hidden, input: conv(112, filters), blocks: [] };
  for (let i = 0; i < blocks; i++) {
    net.blocks.push({ c1: conv(filters, filters), c2: conv(filters, filters),
      w1: f32(filters * hidden), b1: f32(hidden), w2: f32(hidden * filters * 2), b2: f32(filters * 2) });
  }
  net.p1 = conv(filters, filters); net.p2 = conv(filters, policy);
  return net;
}

// x: inC boards of 64 squares. Squares outside the board count as zero.
function convolve({ w, bias, inC, outC }, x) {
  const pad = new Float32Array(inC * 100), used = [];
  for (let c = 0; c < inC; c++) {
    let any = false;
    for (let s = 0; s < 64; s++) { const v = x[c * 64 + s]; if (v) { any = true; pad[c * 100 + 11 + (s >> 3) * 10 + (s & 7)] = v; } }
    if (any) used.push(c);
  }
  const out = new Float32Array(outC * 64);
  for (let o = 0; o < outC; o++) {
    const O = o * 64;
    for (let s = 0; s < 64; s++) out[O + s] = bias[o];
    for (const c of used) {
      const k = (o * inC + c) * 9, P = c * 100;
      const a = w[k], b = w[k + 1], d = w[k + 2], e = w[k + 3], f = w[k + 4], g = w[k + 5], h = w[k + 6], i = w[k + 7], j = w[k + 8];
      for (let r = 0; r < 8; r++) {
        let p = P + r * 10, q = O + r * 8;
        for (let n = 0; n < 8; n++, p++, q++) {
          out[q] += a * pad[p] + b * pad[p + 1] + d * pad[p + 2] + e * pad[p + 10] + f * pad[p + 11] + g * pad[p + 12] + h * pad[p + 20] + i * pad[p + 21] + j * pad[p + 22];
        }
      }
    }
  }
  return out;
}
const relu = (x) => { for (let i = 0; i < x.length; i++) if (x[i] < 0) x[i] = 0; return x; };
// weights are stored output by output
function dense(w, b, x) {
  const out = new Float32Array(b.length), n = x.length;
  for (let o = 0; o < out.length; o++) { let v = b[o]; for (let i = 0; i < n; i++) v += w[o * n + i] * x[i]; out[o] = v; }
  return out;
}

export function runNet(net, planes) {
  const F = net.filters;
  let x = relu(convolve(net.input, planes));
  for (const B of net.blocks) {
    const y = convolve(B.c2, relu(convolve(B.c1, x)));
    const mean = new Float32Array(F);
    for (let c = 0; c < F; c++) { let v = 0; for (let s = 0; s < 64; s++) v += y[c * 64 + s]; mean[c] = v / 64; }
    const se = dense(B.w2, B.b2, relu(dense(B.w1, B.b1, mean)));
    for (let c = 0; c < F; c++) {
      const gate = 1 / (1 + Math.exp(-se[c])), shift = se[F + c];
      for (let s = c * 64; s < c * 64 + 64; s++) { const v = x[s] + y[s] * gate + shift; x[s] = v > 0 ? v : 0; }
    }
  }
  return convolve(net.p2, relu(convolve(net.p1, x)));
}

// fens: the game so far, current position last. The network looks at the last eight.
export function encode(fens) {
  const x = new Float32Array(112 * 64);
  const [, turn, castling, , half] = fens[fens.length - 1].split(' ');
  const black = turn === 'b', flip = black ? 56 : 0;
  const key = (f) => f.split(' ').slice(0, 4).join(' ');
  const fromStart = fens[0].startsWith('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w');
  for (let h = 0; h < 8; h++) {
    let i = fens.length - 1 - h;
    if (i < 0) { if (fromStart) break; i = 0; } // an isolated position stands in for its own past
    const base = h * 13 * 64;
    let sq = 56;
    for (const ch of fens[i].split(' ')[0]) {
      if (ch === '/') { sq -= 16; continue; }
      if (ch >= '1' && ch <= '8') { sq += +ch; continue; }
      const low = ch.toLowerCase(), mine = (ch === low) === black;
      x[base + (PIECES.indexOf(low) + (mine ? 0 : 6)) * 64 + (sq ^ flip)] = 1;
      sq++;
    }
    if (fens.length - 1 - h > 0) { const k = key(fens[i]); for (let j = i - 2; j >= 0; j -= 2) if (key(fens[j]) === k) { x.fill(1, base + 768, base + 832); break; } }
  }
  const fill = (p, v) => x.fill(v, p * 64, p * 64 + 64);
  const [K, Q, k, q] = black ? 'kqKQ' : 'KQkq';
  if (castling.includes(Q)) fill(104, 1);
  if (castling.includes(K)) fill(105, 1);
  if (castling.includes(q)) fill(106, 1);
  if (castling.includes(k)) fill(107, 1);
  if (black) fill(108, 1);
  fill(109, +half);
  fill(111, 1);
  return x;
}

const LINES = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
const JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
// where a move sits among the 80 x 64 outputs
export function policyIndex(m, black) {
  const file = (s) => s.charCodeAt(0) - 97, rank = (s) => (black ? 8 - +s[1] : +s[1] - 1);
  const f = file(m.from), r = rank(m.from);
  // castling is written as the king taking its own rook
  const castle = m.flags && (m.flags.includes('k') ? 7 : m.flags.includes('q') ? 0 : -1);
  const df = (castle >= 0 && castle !== '' && castle != null ? castle : file(m.to)) - f, dr = rank(m.to) - r;
  const from = r * 8 + f;
  if (m.promotion && m.promotion !== 'n') return (64 + (df + 1) * 3 + 'rbq'.indexOf(m.promotion)) * 64 + from;
  const jump = JUMPS.findIndex(([a, b]) => a === df && b === dr);
  if (jump >= 0) return (56 + jump) * 64 + from;
  const n = Math.max(Math.abs(df), Math.abs(dr));
  return (LINES.findIndex(([a, b]) => a === df / n && b === dr / n) * 7 + n - 1) * 64 + from;
}

// [{ san, from, to, p }], most likely first
export function humanMoves(net, fens) {
  const g = new Chess(fens[fens.length - 1]), moves = g.moves({ verbose: true });
  if (!moves.length) return [];
  const out = runNet(net, encode(fens)), black = g.turn() === 'b';
  const raw = moves.map((m) => out[policyIndex(m, black)]), top = Math.max(...raw);
  const e = raw.map((v) => Math.exp(v - top)), sum = e.reduce((a, b) => a + b, 0);
  return moves.map((m, i) => ({ san: m.san, from: m.from, to: m.to, p: e[i] / sum })).sort((a, b) => b.p - a.p);
}
