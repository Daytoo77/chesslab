// Where you stand on the bot ladder, worked out from your results against it.
const expected = (r, opp) => 1 / (1 + 10 ** ((opp - r) / 400));
const PRIOR = { games: 2, elo: 1000 }; // two imaginary draws, so one win can't send you to the top

// Elo-style performance rating, rounded to 10. null until you have played.
export function playingLevel(vsRecord, bots) {
  let score = PRIOR.games / 2;
  const faced = [[PRIOR.elo, PRIOR.games]];
  let played = 0;
  for (const b of bots) {
    const r = vsRecord[b.id];
    if (!r) continue;
    const n = r.w + r.d + r.l;
    played += n; score += r.w + r.d / 2;
    faced.push([b.elo, n]);
  }
  if (!played) return null;
  let lo = 100, hi = 3600;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (faced.reduce((s, [elo, n]) => s + n * expected(mid, elo), 0) < score) lo = mid; else hi = mid;
  }
  return Math.round(lo / 10) * 10;
}

// The opponent to suggest: the first one you haven't beaten from about your level up.
export function nextOpponent(vsRecord, bots, level) {
  const unbeaten = bots.filter((b) => !(vsRecord[b.id] && vsRecord[b.id].w > 0));
  return unbeaten.find((b) => b.elo >= level - 50) || unbeaten[0] || bots[bots.length - 1];
}
