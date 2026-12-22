// What the coach remembers across games: only counts the review measured.
import { MOTIF_META } from '@chesslab/review-core';

const PHASE = ['moves 1–10', 'moves 11–20', 'moves 21–30', 'after move 30'];

export function memoryOf(stats) {
  const wp = stats.weaknessProfile || { lifetime: {}, recent: [] };
  const recent = wp.recent || [];
  const last5 = {};
  for (const g of recent.slice(0, 5)) for (const [k, v] of Object.entries(g.counts || {})) last5[k] = (last5[k] || 0) + v;
  const mistakes = Object.entries(wp.lifetime || {}).filter(([k, v]) => v > 0 && MOTIF_META[k])
    .sort((a, b) => b[1] - a[1]).map(([key, total]) => ({ key, total, recent: last5[key] || 0, label: MOTIF_META[key].label }));
  const { count = [], sum = [] } = stats.cplProfile || {};
  const avg = count.map((c, i) => (c >= 20 ? sum[i] / c : 0));
  const worst = Math.max(0, ...avg);
  return { games: recent.length, mistakes, weakest: worst ? PHASE[avg.indexOf(worst)] : null };
}

export function memoryBlock(stats) {
  const m = memoryOf(stats);
  if (!m.mistakes.length) return '';
  return [
    `Mistakes across reviewed games: ${m.mistakes.slice(0, 5).map((x) => `${x.label} ${x.total} times (${x.recent} in the last ${Math.min(5, m.games)} games)`).join('; ')}.`,
    m.weakest && `Loses most ground in ${m.weakest}.`,
  ].filter(Boolean).join('\n');
}

// Is this mistake one of the student's three most common? -> a sentence, or null.
export function recurring(stats, motifs) {
  const top = memoryOf(stats).mistakes.slice(0, 3).filter((x) => x.total >= 3);
  const hit = top.find((x) => motifs.includes(x.key));
  return hit ? `You know this one: "${hit.label.toLowerCase()}" has come up ${hit.total} times in your reviewed games.` : null;
}
