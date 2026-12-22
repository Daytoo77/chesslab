// Today's plan: one game to review, a few puzzles and one opening line, each with
// the reason it was chosen. Pure functions, no store.
import { repertoireFor } from './profile/stats.js';

// The same game keeps its key however it reached the app (report, import or paste).
export function gameKey(pgn) {
  const moves = String(pgn).replace(/^\s*\[[^\]]*\]\s*$/gm, '').replace(/\{[^}]*\}/g, '').replace(/\d+\.+|1-0|0-1|1\/2-1\/2|[*!?+#\s]/g, '');
  let h = 5381;
  for (let i = 0; i < moves.length; i++) h = ((h * 33) ^ moves.charCodeAt(i)) >>> 0;
  return `${moves.length}-${h.toString(36)}`;
}
const longEnough = (pgn) => (pgn.match(/(?:^|\s)\d+\.\s/g) || []).length >= 10;

// The latest loss you haven't reviewed, else the latest game. Newest twelve only:
// a game you still remember teaches more.
export function pickGame(games, reviewed = []) {
  const seen = new Set(reviewed);
  const pool = [...games].sort((a, b) => b.t - a.t).slice(0, 12)
    .filter((g) => g.how !== 'Abandoned' && longEnough(g.pgn)).map((g) => ({ ...g, key: gameKey(g.pgn) })).filter((g) => !seen.has(g.key));
  return pool.find((g) => g.res === 'l') || pool[0] || null;
}

// How often each repertoire in the app came up in your last 100 games, and how it went.
export function repertoireUse(games) {
  const use = {};
  for (const g of [...games].sort((a, b) => b.t - a.t).slice(0, 100)) {
    const id = g.opening && repertoireFor(g.opening, g.color);
    if (!id) continue;
    const u = (use[id] ||= { n: 0, score: 0 });
    u.n++; u.score += g.res === 'w' ? 1 : g.res === 'd' ? 0.5 : 0;
  }
  return use;
}

// Lines you learned and are about to forget come first, then new ones in the
// openings you meet most and score worst in.
export function pickLine(openings, srs, use, day) {
  const need = (id) => (use[id] ? use[id].n * (1.2 - use[id].score / use[id].n) : 0);
  const all = openings.flatMap((o) => o.lines.map((l) => ({ opening: o.id, name: o.name, line: l.id, title: l.name, srs: srs[l.id] || null })));
  const due = all.filter((l) => l.srs && l.srs.due <= day).sort((a, b) => a.srs.due.localeCompare(b.srs.due) || need(b.opening) - need(a.opening));
  const fresh = all.filter((l) => !l.srs).sort((a, b) => need(b.opening) - need(a.opening));
  const pick = due[0] || fresh[0];
  return pick ? { opening: pick.opening, line: pick.line, fresh: !pick.srs } : null;
}

export function pickPuzzles(myPuzzles) {
  return myPuzzles.length >= 3 ? { mode: 'mine', n: Math.min(5, myPuzzles.length) } : { mode: 'daily', n: 3 };
}

export function makePlan({ day, games, reviewed, openings, srs, myPuzzles }) {
  const g = pickGame(games, reviewed);
  return {
    day, game: g && { key: g.key, pgn: g.pgn, color: g.color, opp: g.opp, res: g.res, t: g.t, how: g.how },
    puzzles: pickPuzzles(myPuzzles), line: pickLine(openings, srs, repertoireUse(games), day),
  };
}

// -> { game, puzzles, line } as true/false
export function planDone(plan, { day, reviewed, solved, srs, lastAnalyzeDay }) {
  if (!plan || plan.day !== day) return { game: false, puzzles: false, line: false };
  const l = plan.line && srs[plan.line.line];
  return {
    game: plan.game ? reviewed.includes(plan.game.key) : lastAnalyzeDay === day,
    puzzles: solved >= plan.puzzles.n,
    line: !plan.line || !!(l && l.due > day),
  };
}
