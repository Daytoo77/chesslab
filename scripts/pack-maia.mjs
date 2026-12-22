// Packs a Maia network (maia-1100.pb.gz ... from github.com/CSSLab/maia-chess) for
// src/maia/net.js: folds batch normalisation into the convolutions and stores their
// weights as 8-bit numbers, one scale per output channel.
//   node scripts/pack-maia.mjs maia-1100.pb.gz src/maia/maia-1100.bin
import fs from 'node:fs';
import zlib from 'node:zlib';

function fields(buf) { // protobuf wire format: field number -> list of raw values
  const out = {}; let i = 0;
  const varint = () => { let v = 0, m = 1; for (;;) { const b = buf[i++]; v += (b & 127) * m; if (b < 128) return v; m *= 128; } };
  while (i < buf.length) {
    const tag = varint(), n = Math.floor(tag / 8), type = tag % 8; let v;
    if (type === 0) v = varint();
    else if (type === 5) { v = buf.subarray(i, i + 4); i += 4; }
    else if (type === 1) { v = buf.subarray(i, i + 8); i += 8; }
    else { const len = varint(); v = buf.subarray(i, i + len); i += len; }
    (out[n] ||= []).push(v);
  }
  return out;
}
const sub = (f, n) => (f[n] ? fields(f[n][0]) : null);
function layer(f) { // values between min and max, stored as 16-bit steps
  if (!f || !f[3]) return null;
  const lo = f[1] ? f[1][0].readFloatLE(0) : 0, hi = f[2] ? f[2][0].readFloatLE(0) : 0, p = f[3][0];
  return Float32Array.from({ length: p.length / 2 }, (_, i) => lo + ((hi - lo) * p.readUInt16LE(i * 2)) / 65535);
}
function conv(f, outC) {
  const w = layer(sub(f, 1)), means = layer(sub(f, 3)), vars = layer(sub(f, 4)), gammas = layer(sub(f, 5)), betas = layer(sub(f, 6)), biases = layer(sub(f, 2));
  const per = w.length / outC, bias = new Float32Array(outC);
  for (let o = 0; o < outC; o++) {
    const k = vars ? (gammas ? gammas[o] : 1) / Math.sqrt(vars[o] + 1e-5) : 1;
    for (let i = o * per; i < (o + 1) * per; i++) w[i] *= k;
    bias[o] = vars ? (betas ? betas[o] : 0) - ((means ? means[o] : 0) - (!betas && biases ? biases[o] : 0)) * k : biases ? biases[o] : 0;
  }
  return { w, bias, per, outC };
}

export function pack(gz) {
  const net = fields(zlib.gunzipSync(gz)), W = fields(net[10][0]);
  const res = W[2].map(fields);
  const F = layer(sub(fields(W[1][0]), 4)).length, hidden = layer(sub(sub(res[0], 3), 2)).length, P = layer(sub(fields(W[3][0]), 2)).length;
  const parts = [Buffer.from(new Int32Array([F, res.length, hidden, P]).buffer)];
  const f32 = (a) => parts.push(Buffer.from(Float32Array.from(a).buffer));
  const put = (c) => {
    const scale = new Float32Array(c.outC), q = new Int8Array((c.w.length + 3) & ~3);
    for (let o = 0; o < c.outC; o++) {
      let m = 0; for (let i = o * c.per; i < (o + 1) * c.per; i++) m = Math.max(m, Math.abs(c.w[i]));
      scale[o] = m / 127 || 1;
      for (let i = o * c.per; i < (o + 1) * c.per; i++) q[i] = Math.round(c.w[i] / scale[o]);
    }
    f32(scale); f32(c.bias); parts.push(Buffer.from(q.buffer));
  };
  put(conv(fields(W[1][0]), F));
  for (const r of res) {
    put(conv(fields(r[1][0]), F)); put(conv(fields(r[2][0]), F));
    const se = fields(r[3][0]); for (const n of [1, 2, 3, 4]) f32(layer(sub(se, n)));
  }
  put(conv(fields(W[11][0]), F)); put(conv(fields(W[3][0]), P));
  return Buffer.concat(parts);
}

if (process.argv[2]) { const b = pack(fs.readFileSync(process.argv[2])); fs.writeFileSync(process.argv[3], b); console.log(process.argv[3], b.length, 'bytes', [...new Int32Array(b.buffer.slice(b.byteOffset, b.byteOffset + 16))]); }
