// The chess.com report as numbers. Pure functions: games in, summary out.
export const expected = (me, opp) => 1 / (1 + 10 ** ((opp - me) / 400));
const pts = (g) => (g.res === 'w' ? 1 : g.res === 'd' ? 0.5 : 0);

export function tally(games) {
  const t = { n: games.length, w: 0, d: 0, l: 0, exp: 0 };
  for (const g of games) { t[g.res]++; t.exp += expected(g.rating, g.oppRating); }
  t.score = t.n ? (t.w + t.d / 2) / t.n : null;
  t.exp = t.n ? t.exp / t.n : null;      // what the ratings predicted
  return t;
}

function groupBy(games, key) {
  const m = new Map();
  for (const g of games) { const k = key(g); if (k == null) continue; if (!m.has(k)) m.set(k, []); m.get(k).push(g); }
  return m;
}
const rows = (games, key, order) => {
  const r = [...groupBy(games, key)].map(([k, gs]) => ({ key: k, ...tally(gs) }));
  return order ? r.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key)) : r.sort((a, b) => b.n - a.n);
};
const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), i = s.length >> 1; return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);

export const HOURS = ['Night (0–6)', 'Morning (6–12)', 'Afternoon (12–18)', 'Evening (18–24)'];
export const RIVALS = ['100+ below you', '25–100 below', 'About equal', '25–100 above', '100+ above you'];
const rival = (g) => { const d = g.oppRating - g.rating; return RIVALS[d <= -100 ? 0 : d <= -25 ? 1 : d < 25 ? 2 : d < 100 ? 3 : 4]; };
const CLASSES = ['bullet', 'blitz', 'rapid', 'daily'];

export function timeControlLabel(tc) {
  const m = String(tc).match(/^(\d+)(?:\+(\d+))?$/);
  if (!m) return /^1\/(\d+)$/.test(tc) ? `${Math.round(+tc.split('/')[1] / 86400)} days a move` : tc || 'Unknown';
  const min = +m[1] / 60;
  return `${Number.isInteger(min) ? min : `${m[1]}s`}${m[2] ? `+${m[2]}` : ' min'}`;
}

function clockReport(games) {
  const timed = games.filter((g) => g.base && g.clock && g.clock.length >= 5);
  if (!timed.length) return null;
  const MOVES = 40, MIN = Math.max(3, Math.ceil(timed.length * 0.04));
  const curve = (gs) => {
    const out = [{ move: 0, left: 100, n: gs.length }];
    for (let i = 0; i < MOVES; i++) {
      const v = gs.filter((g) => g.clock.length > i).map((g) => (100 * g.clock[i]) / g.base);
      if (v.length < MIN) break;
      out.push({ move: i + 1, left: Math.min(100, median(v)), n: v.length });
    }
    return out;
  };
  const wins = timed.filter((g) => g.res === 'w'), losses = timed.filter((g) => g.res === 'l');
  const flagged = losses.filter((g) => g.how === 'Out of time');
  const at20 = timed.filter((g) => g.clock.length >= 20).map((g) => (100 * g.clock[19]) / g.base);
  return {
    n: timed.length, wins: curve(wins), losses: curve(losses),
    lostOnTime: flagged.length, losses_n: losses.length, wonOnTime: wins.filter((g) => g.how === 'Out of time').length,
    leftAt20: median(at20),
    // lost without ever being short of time: moves were rushed, not the clock
    fastLosses: losses.filter((g) => g.how !== 'Out of time' && g.clock[g.clock.length - 1] > g.base * 0.5).length,
  };
}

const ending = (games, res) => {
  const gs = games.filter((g) => g.res === res);
  return { n: gs.length, rows: [...groupBy(gs, (g) => g.how)].map(([key, v]) => ({ key, n: v.length })).sort((a, b) => b.n - a.n) };
};

export function buildReport(input) {
  const games = [...input].sort((a, b) => a.t - b.t);
  if (!games.length) return null;
  const classes = CLASSES.filter((c) => games.some((g) => g.cls === c));
  const ratings = {};
  for (const c of classes) {
    const pts2 = games.filter((g) => g.cls === c && g.rated).map((g) => ({ t: g.t * 1000, r: g.rating }));
    if (pts2.length) {
      const rs = pts2.map((p) => p.r);
      ratings[c] = { points: pts2, now: rs[rs.length - 1], best: Math.max(...rs), low: Math.min(...rs), first: rs[0] };
    }
  }
  const after = (res) => tally(games.filter((g, i) => i && games[i - 1].res === res && g.t - games[i - 1].t < 7200));
  const scored = games.filter((g) => g.acc != null);
  return {
    total: tally(games), from: games[0].t * 1000, to: games[games.length - 1].t * 1000,
    opponents: new Set(games.map((g) => g.opp.toLowerCase())).size,
    ratings,
    byColor: rows(games, (g) => (g.color === 'w' ? 'White' : 'Black'), ['White', 'Black']),
    openings: {
      w: rows(games.filter((g) => g.color === 'w'), (g) => g.opening),
      b: rows(games.filter((g) => g.color === 'b'), (g) => g.opening),
    },
    byControl: rows(games, (g) => timeControlLabel(g.tc)),
    byHour: rows(games, (g) => HOURS[Math.floor(new Date(g.t * 1000).getHours() / 6)], HOURS),
    byRival: rows(games, rival, RIVALS),
    endings: { w: ending(games, 'w'), l: ending(games, 'l'), d: ending(games, 'd') },
    clock: clockReport(games),
    afterLoss: after('l'), afterWin: after('w'),
    accuracy: scored.length ? {
      n: scored.length, mean: mean(scored.map((g) => g.acc)), opp: mean(scored.map((g) => g.oppAcc).filter((x) => x != null)),
      win: mean(scored.filter((g) => g.res === 'w').map((g) => g.acc)), loss: mean(scored.filter((g) => g.res === 'l').map((g) => g.acc)),
    } : null,
  };
}

// ---- engine pass ----
export const PHASES = ['opening', 'middlegame', 'endgame'];

// What the report keeps from one reviewed game.
export function summarizeReview(game, res, phaseOf) {
  const mine = res.moves.filter((m) => m.color === game.color);
  const phases = Object.fromEntries(PHASES.map((p) => [p, { n: 0, errors: 0, drop: 0 }]));
  for (const m of mine) {
    const p = phases[phaseOf(m.index)];
    p.n++; p.drop += m.winDrop || 0;
    if (['mistake', 'blunder', 'miss'].includes(m.tag)) p.errors++;
  }
  return {
    id: game.id, t: game.t, acc: res.summary.acc[game.color], phases, motifs: res.motifCounts || {},
    worst: res.mistakes.map((m) => ({ index: m.index, move: m.moveNumber, san: m.san, best: m.bestSan, drop: m.winDrop, motifs: m.motifs || [], fen: m.fenBefore }))
      .sort((a, b) => b.drop - a.drop).slice(0, 3),
  };
}

export function mergeReviews(list) {
  if (!list.length) return null;
  const phases = PHASES.map((key) => {
    const t = list.reduce((a, r) => ({ n: a.n + r.phases[key].n, errors: a.errors + r.phases[key].errors, drop: a.drop + r.phases[key].drop }), { n: 0, errors: 0, drop: 0 });
    return { key, ...t, rate: t.n ? t.errors / t.n : null };
  });
  const motifs = {};
  for (const r of list) for (const [k, v] of Object.entries(r.motifs)) motifs[k] = (motifs[k] || 0) + v;
  const enough = phases.filter((p) => p.n >= 30);
  return {
    n: list.length, acc: mean(list.map((r) => r.acc).filter((x) => x != null)), phases,
    weakest: enough.length > 1 ? enough.reduce((a, b) => (b.rate > a.rate ? b : a)).key : null,
    motifs: Object.entries(motifs).sort((a, b) => b[1] - a[1]),
    worst: list.flatMap((r) => r.worst.map((w) => ({ ...w, id: r.id }))).sort((a, b) => b.drop - a.drop).slice(0, 5),
  };
}

// ---- the three things to work on ----
const pct = (x) => `${Math.round(x * 100)}%`;
// A repertoire in the app that answers this opening, or null.
export function repertoireFor(opening, color) {
  const o = opening.toLowerCase();
  if (color === 'b') {
    if (o.includes('caro-kann')) return 'caro';
    if (/queen's|slav|london|indian|colle|zukertort|réti|reti|english/.test(o)) return 'slav';
    return null;
  }
  if (o.includes('vienna')) return 'vienna';
  if (/ruy|king's pawn|petrov|philidor|king's knight/.test(o)) return 'ruy';
  if (/caro-kann|french/.test(o)) return 'alien';
  return null;
}

// Every candidate carries the evidence it rests on. `weight` (roughly points lost
// per 100 games) only decides the order and is never shown as a measurement.
export function priorities(report, engine, motifMeta = {}) {
  const N = report.total.n, out = [];
  const c = report.clock;
  if (c && c.lostOnTime >= 5 && c.lostOnTime / Math.max(1, c.losses_n) >= 0.12) {
    out.push({ id: 'clock', weight: (50 * c.lostOnTime) / N, title: 'Keep time for the end',
      why: `${c.lostOnTime} of your ${c.losses_n} timed losses were on the clock.${c.leftAt20 != null ? ` At move 20 you typically have ${Math.round(c.leftAt20)}% of your time left.` : ''}`,
      action: { label: 'Play a 10-minute game', kind: 'play' } });
  }
  const ops = [...report.openings.w.map((r) => ({ ...r, color: 'w' })), ...report.openings.b.map((r) => ({ ...r, color: 'b' }))]
    .filter((r) => r.n >= 10 && r.exp - r.score >= 0.04).map((r) => ({ ...r, lost: (r.exp - r.score) * r.n })).sort((a, b) => b.lost - a.lost);
  if (ops.length) {
    const o = ops[0], rep = repertoireFor(o.key, o.color);
    out.push({ id: 'opening', weight: (100 * o.lost) / N, title: `${o.key} as ${o.color === 'w' ? 'White' : 'Black'}`,
      why: `You score ${pct(o.score)} over ${o.n} games. Against those opponents, your ratings predict ${pct(o.exp)}.`,
      action: rep ? { label: 'Study a line against it', kind: 'opening', opening: rep } : { label: 'Open the repertoire', kind: 'opening' } });
  }
  if (engine && engine.n >= 5) { // fewer games than that is noise, not a pattern
    const top = engine.motifs.find(([k]) => k !== 'time_trouble' && motifMeta[k]);
    if (top && top[1] >= 3) {
      const m = motifMeta[top[0]];
      out.push({ id: 'motif', weight: 6 + (4 * top[1]) / engine.n, title: m.label,
        why: `It came up ${top[1]} times in the ${engine.n} games Stockfish checked. ${m.advice}`,
        action: { label: 'Practise this pattern', kind: 'tactics', motif: top[0] } });
    }
    const w = engine.phases.find((p) => p.key === engine.weakest);
    if (w) {
      out.push({ id: 'phase', weight: 3 + 20 * w.rate, title: `Your ${w.key}`,
        why: `${pct(w.rate)} of your ${w.key} moves were serious mistakes, the highest of the three phases.`,
        action: w.key === 'endgame' ? { label: 'Run an endgame drill', kind: 'endgames' } : w.key === 'opening' ? { label: 'Drill your openings', kind: 'opening' } : { label: 'Replay your own blunders', kind: 'mine' } });
    }
  }
  const mated = report.endings.l.rows.find((r) => r.key === 'Checkmate');
  if (mated && mated.n >= 8 && mated.n / report.endings.l.n >= 0.25) {
    out.push({ id: 'mated', weight: (25 * mated.n) / N, title: 'King safety',
      why: `${mated.n} of your ${report.endings.l.n} losses ended in checkmate.`, action: { label: 'Practise mating patterns', kind: 'tactics', motif: 'allowed_mate' } });
  }
  const weaker = report.byRival.filter((r) => r.key.includes('below')).reduce((a, r) => ({ n: a.n + r.n, s: a.s + r.score * r.n, e: a.e + r.exp * r.n }), { n: 0, s: 0, e: 0 });
  if (weaker.n >= 20 && (weaker.e - weaker.s) / weaker.n >= 0.05) {
    out.push({ id: 'weaker', weight: (100 * (weaker.e - weaker.s)) / N, title: 'Games you should win',
      why: `Against lower-rated players you score ${pct(weaker.s / weaker.n)} over ${weaker.n} games, where ratings predict ${pct(weaker.e / weaker.n)}.`, action: { label: 'Practise converting an advantage', kind: 'endgames' } });
  }
  const a = report.afterLoss;
  if (a.n >= 20 && a.exp - a.score >= 0.05) {
    out.push({ id: 'tilt', weight: (100 * (a.exp - a.score) * a.n) / N, title: 'The game after a loss',
      why: `Within two hours of losing you score ${pct(a.score)} over ${a.n} games, where ratings predict ${pct(a.exp)}.`, action: { label: 'Review the last loss instead', kind: 'review-loss' } });
  }
  // always give three: fall back to habits that need no evidence of weakness
  const spare = [
    { id: 'engine', weight: 0, title: 'Let Stockfish check your games', why: 'Your recurring mistakes and weakest phase only show up once at least five games are analysed.', action: { label: 'Choose games to analyse', kind: 'analyse' }, skip: !!engine && engine.n >= 5 },
    { id: 'daily', weight: 0, title: 'Daily tactics', why: 'Nothing else stands out in these numbers, so steady puzzles are the best use of time.', action: { label: "Solve today's puzzles", kind: 'tactics' } },
    { id: 'review', weight: 0, title: 'Review your last loss', why: 'One reviewed loss usually teaches more than three new games.', action: { label: 'Review it', kind: 'review-loss' } },
    { id: 'end', weight: 0, title: 'Endgame basics', why: 'They decide games at every level and only need learning once.', action: { label: 'Run an endgame drill', kind: 'endgames' } },
  ].filter((x) => !x.skip);
  return [...out.sort((x, y) => y.weight - x.weight), ...spare].slice(0, 3);
}
