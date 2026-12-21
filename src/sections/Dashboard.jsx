import React, { useState } from 'react';
import Profile from './Profile.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { Check } from 'lucide-react';
import SectionIcon from '../components/SectionIcon.jsx';
import PieceIcon from '../pieces/PieceIcon.jsx';
import { OPENINGS } from '../data/openings.js';
import { mergeOpenings } from '../data/openings2.js';
import { DRILLS } from '../data/endgames.js';
import { BOTS } from '../data/bots.js';
import { playingLevel, nextOpponent } from '../level.js';
import { useStats, dayKey, lineDue, weaknessTop, weaknessRecent } from '../store.js';
import { MOTIF_META } from '@chesslab/review-core';
import { motifTrends } from '../queue.js';
import { useUi } from '../settings.js';

function Sparkline({ data, w = 220, h = 44 }) {
  if (!data || data.length < 2) return null;
  const min = Math.min(...data), max = Math.max(...data);
  const span = Math.max(1, max - min);
  const pts = data.map((v, i) => `${((i / (data.length - 1)) * w).toFixed(1)},${(h - 4 - ((v - min) / span) * (h - 8)).toFixed(1)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: h, display: 'block', marginTop: 8 }}>
      <polyline points={pts} fill="none" stroke="var(--gold)" strokeWidth="1.8" />
    </svg>
  );
}

export default function Dashboard() {
  const s = useStats();
  const { progressTab, setProgressTab } = useUi();
  const [confirmReset, setConfirmReset] = useState(false);
  const setPage = useUi((u) => u.setPage);
  const ALL = mergeOpenings(OPENINGS, s.customLines);
  const totalLines = ALL.reduce((n, o) => n + o.lines.length, 0);
  const lineIds = ALL.flatMap((o) => o.lines.map((l) => l.id)); // ignores lines that were since removed
  const studied = lineIds.filter((id) => s.linesStudied[id]).length;
  const quizzed = lineIds.filter((id) => s.quizBest[id] != null).length;
  const drillsDone = Object.keys(s.drillsDone).length;
  const today = dayKey();
  const solvedToday = s.todayKey === today ? s.solvedToday.length : 0;
  const dueLines = ALL.reduce((acc, o) => acc + o.lines.filter((l) => lineDue(s.srs, l.id)).length, 0);

  const days = [...Array(7)].map((_, i) => {
    const d = new Date(Date.now() - (6 - i) * 864e5);
    return { label: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][d.getDay()], v: s.daily[dayKey(d)] || 0 };
  });
  const maxV = Math.max(1, ...days.map((d) => d.v));
  const accuracy = s.tacticsSolved + s.tacticsFailed > 0
    ? Math.round((100 * s.tacticsSolved) / (s.tacticsSolved + s.tacticsFailed)) : null;
  const vsTotals = Object.values(s.vsRecord).reduce((a, r) => ({ w: a.w + r.w, d: a.d + r.d, l: a.l + r.l }), { w: 0, d: 0, l: 0 });
  const gamesVsBots = vsTotals.w + vsTotals.d + vsTotals.l;

  const puzzlesLeft = Math.max(0, 3 - solvedToday);
  const nextBot = nextOpponent(s.vsRecord, BOTS, playingLevel(s.vsRecord, BOTS) ?? s.puzzleRating);
  const leastDrill = DRILLS.reduce((min, d) => ((s.drillsDone[d.id] || 0) < (s.drillsDone[min.id] || 0) ? d : min), DRILLS[0]);
  const today3 = [
    { done: puzzlesLeft === 0, label: puzzlesLeft === 0 ? "Today's puzzles solved" : `Solve ${puzzlesLeft} puzzle${puzzlesLeft > 1 ? 's' : ''}`, page: 'tactics' },
    { done: dueLines === 0, label: dueLines === 0 ? 'Opening reviews done' : `Review ${dueLines} opening line${dueLines > 1 ? 's' : ''}`, page: 'openings' },
    { done: false, label: `Play ${nextBot.name}, your next opponent`, page: 'play' },
    { done: false, label: `Practise ${leastDrill.name}`, page: 'endgames' },
  ];
  const weekTotal = days.reduce((n, d) => n + d.v, 0);

  return (
    <div>
      <h1 className="page-title">Progress</h1>
      <div className="tabs" role="tablist" aria-label="Progress in">
        {[['app', 'ChessLab'], ['chesscom', 'chess.com']].map(([id, label]) => (
          <button key={id} role="tab" aria-selected={progressTab === id} className={`tab ${progressTab === id ? 'active' : ''}`} onClick={() => setProgressTab(id)}>{label}</button>
        ))}
      </div>

      {progressTab === 'chesscom' ? <Profile /> : <>
      <div className="progress-top">
        <section className="panel rep-panel" aria-labelledby="rep-h">
          <div className="panel-head">
            <h2 id="rep-h">Your repertoire</h2>
            <span className="muted small">{studied} of {totalLines} lines studied, {quizzed} tested</span>
          </div>
          <p className="muted small rep-note">Each square is one opening line. It fills in as you study it, then takes its colour from your test score.</p>
          <div className="rep-rows">
            {ALL.map((o) => {
              const known = o.lines.filter((l) => s.linesStudied[l.id] || s.quizBest[l.id] != null).length;
              return (
                <div className="rep-row" key={o.id}>
                  <span className="rep-name"><span className={`side-dot ${o.color}`} title={o.color === 'w' ? 'You play White' : 'You play Black'} />{o.name}</span>
                  <span className="rep-squares" role="img" aria-label={`${known} of ${o.lines.length} lines started`}>
                    {o.lines.map((l, i) => {
                      const q = s.quizBest[l.id];
                      const st = q != null ? (q === 100 ? 'perfect' : 'tested') : s.linesStudied[l.id] ? 'studied' : 'new';
                      const due = s.srs[l.id] && lineDue(s.srs, l.id);
                      return <span key={`${l.id}-${i}`} className={`rep-sq ${st} ${due ? 'due' : ''}`} title={`${l.name}: ${q != null ? `best test ${q}%` : st === 'studied' ? 'studied, not tested' : 'not started'}${due ? ', review due' : ''}`} />;
                    })}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="rep-key small muted" aria-hidden="true">
            <span><i className="rep-sq new" />Not started</span><span><i className="rep-sq studied" />Studied</span>
            <span><i className="rep-sq tested" />Tested</span><span><i className="rep-sq perfect" />100%</span><span><i className="rep-sq studied due" />Review due</span>
          </div>
        </section>

        <section className="panel" aria-labelledby="today-h">
          <h2 id="today-h">Today</h2>
          <ul className="today-list">
            {today3.map((it) => (
              <li key={it.page} className={it.done ? 'done' : ''}>
                <SectionIcon id={it.page} />
                <span>{it.label}</span>
                {it.done ? <Check size={18} aria-label="Done" /> : <button className="btn btn-mini" aria-label={it.label} onClick={() => setPage(it.page)}>Start</button>}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="panel ladder-panel" aria-labelledby="lad-h">
        <div className="panel-head">
          <h2 id="lad-h">Opponents</h2>
          <span className="muted small">{gamesVsBots ? `${gamesVsBots} game${gamesVsBots > 1 ? 's' : ''}: ${vsTotals.w} won, ${vsTotals.d} drawn, ${vsTotals.l} lost` : 'No games played yet'}</span>
        </div>
        <div className="ladder-record">
          {BOTS.map((b) => {
            const r = s.vsRecord[b.id];
            return (
              <div key={b.id} className={`rung-static ${r ? '' : 'unplayed'}`}>
                <PieceIcon type={b.piece} wood={b.wood} size={60} className={r && r.w ? 'fallen' : ''} />
                <b>{b.name}</b>
                <span className="muted small">{r ? `${r.w} won, ${r.l} lost${r.d ? `, ${r.d} drawn` : ''}` : b.elo === 3200 ? 'Max' : b.elo}</span>
              </div>
            );
          })}
        </div>
      </section>

      <div className="progress-pair">
        <section className="panel" aria-labelledby="rat-h">
          <h2 id="rat-h">Puzzles</h2>
          <p className="big-figure">{s.puzzleRating} <span>puzzle rating</span></p>
          <Sparkline data={s.puzzleRatingHistory} />
          <dl className="facts">
            <div><dt>Solved</dt><dd>{s.tacticsSolved}</dd></div>
            <div><dt>Right first time</dt><dd>{accuracy != null ? `${accuracy}%` : 'No data yet'}</dd></div>
            <div><dt>Daily streak</dt><dd>{s.streak} day{s.streak === 1 ? '' : 's'}, best {s.bestStreak}</dd></div>
            <div><dt>Time Rush record</dt><dd>{s.rushBest}</dd></div>
          </dl>
        </section>
        <section className="panel" aria-labelledby="wk-h">
          <h2 id="wk-h">Last seven days</h2>
          <p className="big-figure">{weekTotal} <span>puzzle{weekTotal === 1 ? '' : 's'} solved</span></p>
          <div className="bars">
            {days.map((d, i) => (
              <div className="bar-wrap" key={i} title={`${d.label}: ${d.v}`}>
                <div className="bar" style={{ height: `${(d.v / maxV) * 100}%`, opacity: d.v ? 1 : 0.25 }} />
                <div className="bl">{d.label}</div>
              </div>
            ))}
          </div>
          <dl className="facts">
            <div><dt>Games reviewed</dt><dd>{s.gamesAnalyzed}</dd></div>
            <div><dt>Endgame drills mastered</dt><dd>{drillsDone} of {DRILLS.length}</dd></div>
          </dl>
        </section>
      </div>

      <div className="panel" style={{ marginTop: 16 }}>
        <h3>Where you lose ground, in centipawns per move</h3>
        {s.cplProfile.count.every((c) => !c) ? (
          <p className="small muted">Analyze a few games in Game review and your weak phase shows up here.</p>
        ) : (() => {
          const labels = ['Moves 1-10', '11-20', '21-30', '31+'];
          const avgs = s.cplProfile.count.map((c, i) => (c ? Math.round(s.cplProfile.sum[i] / c) : 0));
          const maxA = Math.max(1, ...avgs);
          const worst = avgs.indexOf(Math.max(...avgs));
          const advice = ['your opening prep — drill the Opening Explorer quizzes', 'early middlegame tactics — push the Tactics Trainer streak', 'late middlegame decisions — analyze more of your games', 'endgame technique — hit the Endgame Drills'][worst];
          return (
            <>
              <div className="bars" style={{ height: 70 }}>
                {avgs.map((a, i) => (
                  <div className="bar-wrap" key={i}>
                    <div className="bar" style={{ height: `${(a / maxA) * 100}%`, opacity: a ? 1 : 0.18, background: i === worst ? 'var(--bad)' : undefined }} />
                    <div className="bl">{labels[i]}<br />{a} cp</div>
                  </div>
                ))}
              </div>
              <p className="small" style={{ marginTop: 10 }}>You bleed the most in <b>{labels[worst].toLowerCase()}</b> — focus on {advice}.</p>
            </>
          );
        })()}
      </div>

      {(() => {
        const top = weaknessTop(s.weaknessProfile, 6);
        if (!top.length) return null;
        const recent = weaknessRecent(s.weaknessProfile, 5);
        const trends = motifTrends(s.weaknessProfile);
        const maxC = Math.max(...top.map(([, c]) => c));
        const lead = MOTIF_META[top[0][0]];
        return (
          <div className="panel" style={{ marginTop: 16 }}>
            <h3>Mistakes that keep coming back</h3>
            {top.map(([k, c]) => {
              const mm = MOTIF_META[k]; if (!mm) return null;
              const rc = recent[k] || 0;
              const tr = trends[k];
              return (
                <div key={k} style={{ margin: '9px 0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                    <span className="small">
                      <span style={{ marginRight: 5 }}>{mm.icon}</span><b>{mm.label}</b>
                      {tr && tr.dir === 'down' && <span className="chip green" style={{ marginLeft: 7, padding: '1px 7px' }} title={`${tr.olderAvg}/game → ${tr.newerAvg}/game over your recent window`}>improving</span>}
                      {tr && tr.dir === 'up' && <span className="chip red" style={{ marginLeft: 7, padding: '1px 7px' }} title={`${tr.olderAvg}/game → ${tr.newerAvg}/game over your recent window`}>rising</span>}
                    </span>
                    <span className="small muted" style={{ fontFamily: 'var(--mono)' }}>{c}× {rc > 0 && <span className="chip red" style={{ marginLeft: 6, padding: '1px 7px' }}>{rc} recent</span>}</span>
                  </div>
                  <div className="train-cat-bar" style={{ marginTop: 4 }}><div style={{ width: `${(c / maxC) * 100}%`, background: 'var(--bad)' }} /></div>
                </div>
              );
            })}
            <p className="small" style={{ marginTop: 12, marginBottom: 0 }}>Your biggest leak is <b>{lead.label.toLowerCase()}</b> — {lead.advice}</p>
          </div>
        );
      })()}

      <div className="panel" style={{ marginTop: 16 }}>
        <h3>Test scores by line</h3>
        {quizzed === 0 && <p className="small muted">No tests yet. Open a line in Openings and choose Quiz me.</p>}
        {ALL.map((o) =>
          o.lines.filter((l) => s.quizBest[l.id] != null).map((l) => (
            <p key={l.id} className="small" style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span className="muted">{o.name} — {l.name}</span>
              <span>
                {lineDue(s.srs, l.id) ? <span className="chip red" style={{ marginRight: 8 }}>due</span> : null}
                <b style={{ color: s.quizBest[l.id] === 100 ? 'var(--good)' : 'var(--gold-soft)' }}>{s.quizBest[l.id]}%</b>
              </span>
            </p>
          ))
        )}
      </div>

      <div className="btn-row" style={{ marginTop: 20 }}>
        <button className="btn" onClick={() => setConfirmReset(true)}>Reset all progress</button>
        <ConfirmDialog open={confirmReset} onOpenChange={setConfirmReset}
          title="Reset all progress?" description="Your stats, streaks and opening reviews are erased. This can't be undone."
          confirmLabel="Reset" onConfirm={() => s.resetAll()} />
      </div>
      </>}
    </div>
  );
}
