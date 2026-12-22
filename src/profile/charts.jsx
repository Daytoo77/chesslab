import React, { useEffect, useRef, useState } from 'react';

// Width of an element, so charts draw at real pixels and text never scales.
function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

function ticks(lo, hi, n = 4) {
  const raw = (hi - lo) / n, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * mag).find((s) => s >= raw);
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Math.round(v * 100) / 100);
  return out;
}

// Line chart with a crosshair. series: [{ id, name, tone, points: [{ x, y }] }].
// Hover, drag a finger, or focus and use the arrow keys.
export function LineChart({ series, height = 230, yDomain, yFormat = String, xFormat, xTicks, label, tip }) {
  const [ref, W] = useWidth();
  const [at, setAt] = useState(null);
  const pad = { l: 40, r: series.length > 1 ? 62 : 48, t: 12, b: 26 };
  const all = series.flatMap((s) => s.points);
  const xs = all.map((p) => p.x), ys = all.map((p) => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs, x0 + 1);
  let [y0, y1] = yDomain || [Math.min(...ys), Math.max(...ys)];
  if (!yDomain) { const m = Math.max(10, (y1 - y0) * 0.08); y0 -= m; y1 += m; }
  const X = (v) => pad.l + ((v - x0) / (x1 - x0)) * (W - pad.l - pad.r);
  const Y = (v) => pad.t + (1 - (v - y0) / (y1 - y0)) * (height - pad.t - pad.b);
  const main = series.reduce((a, b) => (b.points.length > a.points.length ? b : a));
  const nearest = (s, x) => s.points.reduce((a, p) => (Math.abs(p.x - x) < Math.abs(a.x - x) ? p : a), s.points[0]);
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const v = x0 + ((e.clientX - r.left - pad.l) / (W - pad.l - pad.r)) * (x1 - x0);
    setAt(main.points.indexOf(nearest(main, v)));
  };
  const key = (e) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    setAt((i) => Math.max(0, Math.min(main.points.length - 1, (i == null ? main.points.length : i) + d * Math.max(1, Math.round(main.points.length / 60)))));
  };
  const cur = at != null ? main.points[at] : null;
  const hits = cur ? series.map((s) => ({ s, p: nearest(s, cur.x) })) : [];
  return (
    <div className="chart" ref={ref} style={{ height }}>
      {W > 0 && (
        <svg width={W} height={height} role="img" aria-label={label} tabIndex={0}
          onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} onKeyDown={key} onBlur={() => setAt(null)}>
          {ticks(y0, y1).map((v) => (
            <g key={v}><line className="grid" x1={pad.l} x2={W - pad.r} y1={Y(v)} y2={Y(v)} /><text x={pad.l - 8} y={Y(v) + 4} textAnchor="end">{yFormat(v)}</text></g>
          ))}
          {xTicks(x0, x1, W < 520 ? 3 : 6).map((v, i, a) => (
            <text key={v} x={X(v)} y={height - 6} textAnchor={i === 0 && X(v) < pad.l + 20 ? 'start' : i === a.length - 1 && X(v) > W - pad.r - 20 ? 'end' : 'middle'}>{xFormat(v)}</text>
          ))}
          {cur && <line className="cross" x1={X(cur.x)} x2={X(cur.x)} y1={pad.t} y2={height - pad.b} />}
          {series.map((s) => <path key={s.id} className={`line ${s.tone}`} d={`M${s.points.map((p) => `${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`).join('L')}`} />)}
          {!cur && series.map((s, i) => {
            const p = s.points[s.points.length - 1];
            const other = series.length === 2 ? Y(series[1 - i].points[series[1 - i].points.length - 1].y) : null;
            const gap = other == null ? 0 : Math.max(0, 16 - Math.abs(Y(p.y) - other)) / 2; // keep two end labels apart
            const up = other == null || Y(p.y) < other || (Y(p.y) === other && i === 0);
            return (
              <g key={s.id}><circle className={`dot ${s.tone}`} cx={X(p.x)} cy={Y(p.y)} r="4.5" />
                <text className="end" x={X(p.x) + 9} y={Y(p.y) + 4 + (up ? -gap : gap)}>{series.length > 1 ? s.name : yFormat(p.y)}</text></g>
            );
          })}
          {hits.map(({ s, p }) => <circle key={s.id} className={`dot ${s.tone}`} cx={X(p.x)} cy={Y(p.y)} r="4.5" />)}
        </svg>
      )}
      {cur && (
        <div className="chart-tip" style={X(cur.x) > W / 2 ? { right: W - X(cur.x) + 12 } : { left: X(cur.x) + 12 }}>
          {tip(cur, hits)}
        </div>
      )}
    </div>
  );
}

const pc = (x) => (x == null ? '–' : `${Math.round(x * 100)}%`);

export function ResultLegend() {
  return <div className="res-legend"><span><i className="w" />Won</span><span><i className="d" />Drawn</span><span><i className="l" />Lost</span></div>;
}

// Rows of won / drawn / lost with the score and what the ratings predicted.
export function ResultTable({ rows, name, limit = 99, minGames = 1 }) {
  const [open, setOpen] = useState(false);
  const usable = rows.filter((r) => r.n >= minGames);
  const shown = open ? rows : (usable.length ? usable : rows).slice(0, limit);
  return (
    <>
      <table className="res-table">
        <thead><tr><th scope="col">{name}</th><th scope="col" className="num">Games</th><th scope="col" className="bar-col"><span className="sr-only">Won, drawn, lost</span></th><th scope="col" className="num">Score</th><th scope="col" className="num">Expected</th></tr></thead>
        <tbody>
          {shown.map((r) => (
            <tr key={r.key} title={`${r.w} won, ${r.d} drawn, ${r.l} lost`}>
              <th scope="row">{r.key}</th><td className="num">{r.n}</td>
              <td className="bar-col"><span className="res-bar" role="img" aria-label={`${r.w} won, ${r.d} drawn, ${r.l} lost`}>
                {['w', 'd', 'l'].map((k) => (r[k] ? <i key={k} className={k} style={{ flexGrow: r[k] }} /> : null))}
              </span></td>
              <td className="num strong">{pc(r.score)}</td><td className="num muted">{pc(r.exp)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > shown.length || open ? <button className="btn btn-mini" onClick={() => setOpen(!open)}>{open ? 'Show fewer' : `Show all ${rows.length}`}</button> : null}
    </>
  );
}

// Ranked list with thin bars. rows: [{ key, label, value, text }]
export function RankBars({ rows, lead }) {
  const max = Math.max(1e-9, ...rows.map((r) => r.value));
  return (
    <ul className="rank">
      {rows.map((r) => (
        <li key={r.key} className={lead === r.key ? 'lead' : ''}><span>{r.label}</span><b>{r.text ?? r.value}</b><i style={{ width: `${(100 * r.value) / max}%` }} /></li>
      ))}
    </ul>
  );
}
