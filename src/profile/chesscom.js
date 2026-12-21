// chess.com public data for one username: no password, read-only.
// Docs: https://www.chess.com/news/view/published-data-api
const API = 'https://api.chess.com/pub/player/';

export class ProfileError extends Error {}

async function getJson(url, signal, tries = 3) {
  let res;
  try { res = await fetch(url, { signal }); }
  catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ProfileError("chess.com didn't answer. Check your connection, or open chess.com in another tab and try again.");
  }
  if (res.status === 404) throw new ProfileError('No chess.com player has that username.');
  if (res.status === 429 && tries > 1) {
    await new Promise((r) => setTimeout(r, 4000));
    return getJson(url, signal, tries - 1);
  }
  if (!res.ok) throw new ProfileError(`chess.com answered with an error (${res.status}). Try again in a minute.`);
  try { return await res.json(); }
  catch { throw new ProfileError('chess.com sent an answer this app could not read. Try again in a minute.'); }
}

const DRAWS = new Set(['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient']);
const HOW = {
  checkmated: 'Checkmate', resigned: 'Resignation', timeout: 'Out of time', abandoned: 'Abandoned', lose: 'Other',
  agreed: 'Agreement', repetition: 'Repetition', stalemate: 'Stalemate', insufficient: 'Not enough material',
  '50move': '50-move rule', timevsinsufficient: 'Time v not enough material',
};

const NAMES = { Kings: "King's", Queens: "Queen's", Bishops: "Bishop's", Birds: "Bird's", Petrovs: "Petrov's", Alekhines: "Alekhine's", Knights: 'Knights' };
const END = new Set(['Defense', 'Game', 'Opening', 'Gambit', 'Attack', 'System', 'Countergambit']);
// ".../openings/Caro-Kann-Defense-Advance-Variation" -> "Caro-Kann Defense"
export function openingFamily(url) {
  if (!url) return 'Unknown opening';
  const words = decodeURIComponent(url.split('/').pop() || '').split('-').filter(Boolean);
  const i = words.findIndex((w) => END.has(w));
  const fam = (i < 0 ? words.slice(0, 2) : words.slice(0, i + 1)).map((w) => NAMES[w] || w);
  return fam.join(' ').replace('Caro Kann', 'Caro-Kann').replace('Nimzowitsch Larsen', 'Nimzowitsch-Larsen') || 'Unknown opening';
}

const tag = (pgn, k) => { const m = pgn.match(new RegExp(`\\[${k} "([^"]*)"\\]`)); return m ? m[1] : null; };

// Remaining seconds after each half-move, or [] when the game has no clocks.
export function pgnClocks(pgn) {
  return [...pgn.matchAll(/\[%clk (\d+):(\d+):([\d.]+)\]/g)].map((m) => +m[1] * 3600 + +m[2] * 60 + +m[3]);
}

// One API game -> the compact record the report works on. null = not standard chess.
export function normalizeGame(g, username) {
  if (!g.pgn || (g.rules && g.rules !== 'chess')) return null;
  const me = g.white.username.toLowerCase() === username.toLowerCase() ? 'white' : 'black';
  const op = me === 'white' ? 'black' : 'white';
  const mine = g[me].result, theirs = g[op].result;
  const res = mine === 'win' ? 'w' : DRAWS.has(mine) ? 'd' : 'l';
  const m = String(g.time_control || '').match(/^(\d+)(?:\+(\d+))?$/);
  const clocks = m ? pgnClocks(g.pgn) : [];
  return {
    id: g.url || `${g.end_time}`, t: g.end_time, cls: g.time_class, tc: g.time_control || '', rated: !!g.rated,
    color: me[0], rating: g[me].rating, opp: g[op].username, oppRating: g[op].rating,
    res, how: HOW[res === 'w' ? theirs : mine] || 'Other',
    opening: openingFamily(g.eco || tag(g.pgn, 'ECOUrl')),
    acc: g.accuracies ? g.accuracies[me] : null, oppAcc: g.accuracies ? g.accuracies[op] : null,
    base: m ? +m[1] : null, inc: m ? +(m[2] || 0) : null,
    clock: clocks.filter((_, i) => i % 2 === (me === 'white' ? 0 : 1)),
    pgn: g.pgn,
  };
}

// Fetches every month not already stored. Finished months never change, so only
// the newest stored month and anything after it are asked for again.
export async function syncGames(username, { have = [], onProgress, signal } = {}) {
  const user = username.trim();
  const { archives = [] } = await getJson(`${API}${encodeURIComponent(user.toLowerCase())}/games/archives`, signal);
  if (!archives.length) throw new ProfileError('This player has no public games yet.');
  const known = have.map((h) => h.month).sort();
  const last = known[known.length - 1];
  const month = (u) => u.split('/').slice(-2).join('-');
  const todo = archives.filter((u) => !known.includes(month(u)) || month(u) === last);
  const out = [];
  for (let i = 0; i < todo.length; i++) { // one at a time: chess.com limits parallel requests
    const j = await getJson(todo[i], signal);
    out.push({ month: month(todo[i]), games: (j.games || []).map((g) => normalizeGame(g, user)).filter(Boolean) });
    if (onProgress) onProgress((i + 1) / todo.length, month(todo[i]));
  }
  return out;
}
