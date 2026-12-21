// One set of outlines drives both the turned 3D pieces and the flat icons.
// Units are board squares; x is the radius from the piece's axis, y is height.
// Commands: ['L',x,y] line, ['Q',cx,cy,x,y] curve, ['A',cy,r,from,to] arc on the axis (degrees).
const FOOT = [['L', 0.36, 0], ['L', 0.36, 0.07], ['Q', 0.365, 0.12, 0.31, 0.135], ['Q', 0.295, 0.145, 0.3, 0.165], ['Q', 0.335, 0.2, 0.29, 0.235]];

const PROFILES = {
  p: [...FOOT, ['Q', 0.2, 0.27, 0.17, 0.36], ['Q', 0.115, 0.5, 0.105, 0.64], ['L', 0.2, 0.675], ['Q', 0.22, 0.69, 0.2, 0.705], ['L', 0.115, 0.735], ['A', 0.875, 0.175, -53, 90]],
  r: [...FOOT, ['Q', 0.22, 0.28, 0.2, 0.38], ['Q', 0.17, 0.58, 0.17, 0.77], ['L', 0.27, 0.82], ['Q', 0.29, 0.84, 0.29, 0.87], ['L', 0.29, 1.02], ['L', 0.19, 1.02], ['L', 0.19, 0.97], ['L', 0, 0.97]],
  b: [...FOOT, ['Q', 0.19, 0.28, 0.16, 0.4], ['Q', 0.11, 0.62, 0.1, 0.88], ['L', 0.2, 0.92], ['Q', 0.225, 0.935, 0.2, 0.95], ['L', 0.12, 0.985], ['Q', 0.215, 1.08, 0.18, 1.2], ['Q', 0.14, 1.33, 0.05, 1.41], ['A', 1.455, 0.06, -45, 90]],
  q: [...FOOT, ['Q', 0.2, 0.29, 0.17, 0.44], ['Q', 0.115, 0.75, 0.11, 1.08], ['L', 0.22, 1.12], ['Q', 0.245, 1.135, 0.22, 1.15], ['L', 0.14, 1.19], ['Q', 0.15, 1.36, 0.265, 1.52], ['L', 0.21, 1.545], ['Q', 0.18, 1.6, 0.05, 1.625], ['A', 1.68, 0.07, -50, 90]],
  k: [...FOOT, ['Q', 0.21, 0.3, 0.18, 0.46], ['Q', 0.125, 0.8, 0.12, 1.17], ['L', 0.23, 1.21], ['Q', 0.255, 1.225, 0.23, 1.24], ['L', 0.15, 1.28], ['Q', 0.16, 1.44, 0.245, 1.64], ['Q', 0.24, 1.68, 0.18, 1.7], ['Q', 0.12, 1.75, 0.05, 1.765], ['L', 0, 1.765]],
  n: [...FOOT, ['Q', 0.26, 0.25, 0.25, 0.31], ['L', 0, 0.31]],
};

export const HEIGHTS = { p: 1.05, n: 1.32, r: 1.13, b: 1.52, q: 1.75, k: 2.0 };

// Sample a profile into [x, y] pairs.
export function profilePoints(type, steps = 10) {
  const out = [[0, 0]];
  let x = 0, y = 0;
  for (const c of PROFILES[type]) {
    if (c[0] === 'L') { x = c[1]; y = c[2]; out.push([x, y]); }
    if (c[0] === 'Q') {
      const [, cx, cy, ex, ey] = c;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps, u = 1 - t;
        out.push([u * u * x + 2 * u * t * cx + t * t * ex, u * u * y + 2 * u * t * cy + t * t * ey]);
      }
      x = ex; y = ey;
    }
    if (c[0] === 'A') {
      const [, cy, r, a0, a1] = c, n = steps * 2;
      for (let i = 0; i <= n; i++) {
        const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
        x = Math.max(0, r * Math.cos(a)); y = cy + r * Math.sin(a);
        out.push([x, y]);
      }
    }
  }
  return out;
}

// Knight's head, side view, facing +x. Start point then cubic / line segments.
export const KNIGHT_HEAD = {
  start: [-0.2, 0.3],
  segs: [
    ['C', -0.33, 0.55, -0.3, 0.9, -0.1, 1.12],
    ['L', -0.07, 1.27], ['L', 0.03, 1.15],
    ['C', 0.11, 1.12, 0.17, 1.05, 0.2, 0.98],
    ['C', 0.26, 0.92, 0.33, 0.87, 0.36, 0.8],
    ['C', 0.37, 0.73, 0.32, 0.68, 0.27, 0.69],
    ['C', 0.21, 0.71, 0.17, 0.75, 0.1, 0.74],
    ['C', 0.05, 0.73, 0.03, 0.71, 0.02, 0.69],
    ['C', 0.07, 0.6, 0.2, 0.5, 0.2, 0.3],
  ],
};

// Merlons (rook) and cross (king) as flat boxes: [x, y, w, h]
const EXTRA = {
  r: [[-0.29, 1.0, 0.13, 0.13], [-0.065, 1.0, 0.13, 0.13], [0.16, 1.0, 0.13, 0.13]],
  k: [[-0.035, 1.74, 0.07, 0.26], [-0.105, 1.84, 0.21, 0.07]],
};

const f = (v) => v.toFixed(3);
export function iconPath(type) {
  const pts = profilePoints(type, 5);
  let d = `M${pts.map(([x, y]) => `${f(x)} ${f(-y)}`).join('L')}L${[...pts].reverse().map(([x, y]) => `${f(-x)} ${f(-y)}`).join('L')}Z`;
  if (type === 'n') {
    d += `M${f(KNIGHT_HEAD.start[0])} ${f(-KNIGHT_HEAD.start[1])}`;
    for (const [k, ...n] of KNIGHT_HEAD.segs) d += k + n.map((v, i) => f(i % 2 ? -v : v)).join(' ');
    d += 'Z';
  }
  for (const [x, y, w, h] of EXTRA[type] || []) d += `M${f(x)} ${f(-y)}h${f(w)}v${f(-h)}h${f(-w)}Z`;
  return d;
}
