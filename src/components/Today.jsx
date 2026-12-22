import React from 'react';
import { Check } from 'lucide-react';
import { MOTIF_META } from '@chesslab/review-core';
import { OPENINGS } from '../data/openings.js';
import { mergeOpenings } from '../data/openings2.js';
import { useSettings, useUi } from '../settings.js';
import { dayKey, useStats, weaknessRecent } from '../store.js';
import { repertoireUse } from '../today.js';
import { useToday } from '../hooks/useToday.js';
import { fractionOf } from '../maia/findable.js';

const RES = { w: 'your win against', l: 'your loss to', d: 'your draw with' };
const ago = (t) => {
  const d = Math.round((new Date(new Date().toDateString()) - new Date(new Date(t * 1000).toDateString())) / 864e5);
  return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`;
};
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

function Task({ done, title, why, action, onGo, main }) {
  return (
    <li className={done ? 'done' : ''}>
      <span className="tick" aria-hidden="true">{done && <Check size={15} strokeWidth={3} />}</span>
      <div><h3>{title}{done && <span className="sr-only"> (done)</span>}</h3><p>{why}</p></div>
      <button className={`btn ${main ? 'primary' : ''}`} onClick={onGo}>{done ? 'Again' : action}</button>
    </li>
  );
}

// Three things worth doing today, chosen from your own games.
export default function Today() {
  const { plan, games, done, count, syncing } = useToday();
  const s = useStats(), ui = useUi(), chessUser = useSettings((x) => x.chessUser);
  if (!plan) return <section className="today"><h2>Today</h2><p className="muted" role="status">{syncing ? 'Getting your latest games…' : 'Choosing today\'s work…'}</p></section>;

  const g = plan.game, all = mergeOpenings(OPENINGS, s.customLines);
  const o = plan.line && all.find((x) => x.id === plan.line.opening), line = o && o.lines.find((l) => l.id === plan.line.line);
  const use = o && repertoireUse(games)[o.id];
  const recent = Math.min(10, s.weaknessProfile.recent.length);
  const weak = Object.entries(weaknessRecent(s.weaknessProfile, 10)).filter(([k, n]) => n >= 2 && k !== 'time_trouble' && MOTIF_META[k]).sort((a, b) => b[1] - a[1])[0];
  const next = !done.game ? 'game' : !done.puzzles ? 'puzzles' : !done.line ? 'line' : null;
  const solved = s.todayKey === dayKey() ? Math.min(plan.puzzles.n, s.solvedToday.length) : 0;

  return (
    <section className="today">
      <div className="today-head"><h2>Today</h2><span>{count === 3 ? 'All three done' : `${count} of 3 done`}</span></div>
      <ol>
        {g ? (
          <Task done={done.game} main={next === 'game'} title={`Review ${RES[g.res]} ${g.opp}`} action="Review"
            why={done.game ? `Played ${ago(g.t)}.` : g.res === 'l' ? `Played ${ago(g.t)}. It's your latest loss that you haven't looked at yet.` : `Played ${ago(g.t)}. You have already reviewed your recent losses, so this is the next game.`}
            onGo={() => ui.requestAnalysis(g.pgn, g.color)} />
        ) : (
          <Task done={done.game} main={next === 'game'} title="Play a game, then review it" action="Play" onGo={() => ui.setPage('play')}
            why={chessUser ? 'All your recent games are reviewed.' : <>Or <button type="button" className="link" onClick={() => { ui.setProgressTab('chesscom'); ui.setPage('dashboard'); }}>add your chess.com username</button>, and this picks a game for you every day.</>} />
        )}
        <Task done={done.puzzles} main={next === 'puzzles'} action={solved && !done.puzzles ? 'Continue' : 'Solve'}
          title={plan.puzzles.mode === 'mine' ? `Solve ${plan.puzzles.n} positions from your own games` : `Solve today's ${plan.puzzles.n} puzzles`}
          why={[solved > 0 && !done.puzzles && `${solved} of ${plan.puzzles.n} solved.`, plan.puzzles.mode === 'mine' ? 'You went wrong in each of them.' : 'Once you review some games, these come from your own mistakes.', weak && `${MOTIF_META[weak[0]].label} came up ${times(weak[1])} in your last ${recent === 1 ? 'reviewed game' : `${recent} reviewed games`}.`].filter(Boolean).join(' ')}
          onGo={() => ui.requestTactics({ mode: plan.puzzles.mode })} />
        {line && (
          <Task done={done.line} main={next === 'line'} title={`${plan.line.fresh ? 'Learn' : 'Repeat'} a line of the ${o.name.replace(/ \(.*/, '')}`} action={plan.line.fresh ? 'Learn' : 'Quiz me'}
            why={[line.name.replace(/\.?$/, '.'), !plan.line.fresh && 'It is due for review.', use && use.n >= 3 && `This opening came up in ${use.n} of your last ${Math.min(100, games.length)} games and you scored ${fractionOf(use.score / use.n)}.`].filter(Boolean).join(' ')}
            onGo={() => ui.requestOpening(o.id, line.id, !plan.line.fresh)} />
        )}
      </ol>
      {count === 3 && <p className="today-end">That's the plan done. {s.lastSlowGameDay === dayKey() ? 'See you tomorrow.' : 'If you have more time, play a slow game.'}</p>}
    </section>
  );
}
