import React, { useEffect, useMemo, useRef, useState } from 'react';
import { analyzePgn, MOTIF_META } from '@chesslab/review-core';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { syncGames } from '../profile/chesscom.js';
import { loadMonths, saveMonth, loadAnalyses, saveAnalysis, forgetPlayer } from '../profile/db.js';
import { buildReport, summarizeReview, mergeReviews, priorities } from '../profile/stats.js';
import { LineChart, RankBars, ResultLegend, ResultTable } from '../profile/charts.jsx';
import { reviewExtras } from '../review.js';
import { getStockfish } from '../stockfish.js';
import { getReviewEngines } from '../stockfishAdapter.js';
import { useSettings, useUi } from '../settings.js';
import { useStats, dayKey } from '../store.js';

const day = (t, o = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(t).toLocaleDateString('en-GB', o);
const pct = (x) => (x == null ? '–' : `${Math.round(x * 100)}%`);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const vs = (score, exp) => { const d = Math.round((score - exp) * 100); return d === 0 ? 'as the ratings predict' : `${Math.abs(d)} points ${d > 0 ? 'above' : 'below'} what the ratings predict`; };
const FRESH = 10 * 60e3;

function dateTicks(a, b, n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(a + ((b - a) * i) / (n - 1));
  return out;
}

function Pick({ label, value, onChange, options }) {
  return (
    <ToggleGroup type="single" spacing={4} className="flex-wrap" aria-label={label} value={value} onValueChange={(v) => v && onChange(v)}>
      {options.map(([id, text]) => <ToggleGroupItem key={id} value={id} className="seg-item">{text}</ToggleGroupItem>)}
    </ToggleGroup>
  );
}

export default function Profile() {
  const { chessUser, chessSyncedAt, set } = useSettings();
  const [draft, setDraft] = useState(chessUser);
  const [months, setMonths] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [sync, setSync] = useState(null);   // null | { p, month }
  const [error, setError] = useState(null);
  const [run, setRun] = useState(null);     // null | { i, n, p }
  const [forget, setForget] = useState(false);
  const stop = useRef(null);
  const requestAnalysis = useUi((u) => u.requestAnalysis);

  async function doSync(user, have) {
    const name = user.trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?chess\.com\/member\//i, '');
    if (!name) return;
    const ctl = new AbortController(); stop.current = ctl;
    setError(null); setSync({ p: 0 });
    try {
      const old = have || await loadMonths(name);
      const fresh = await syncGames(name, { have: old, signal: ctl.signal, onProgress: (p, month) => setSync({ p, month }) });
      for (const m of fresh) await saveMonth(name, m);
      set({ chessUser: name, chessSyncedAt: Date.now() });
      setDraft(name); setMonths(await loadMonths(name)); setReviews(await loadAnalyses(name));
    } catch (e) { if (e.name !== 'AbortError') setError(e.message); }
    setSync(null);
  }

  useEffect(() => {
    let on = true;
    if (chessUser) (async () => {
      const m = await loadMonths(chessUser), r = await loadAnalyses(chessUser);
      if (!on) return;
      setMonths(m); setReviews(r);
      if (navigator.onLine !== false && Date.now() - (chessSyncedAt || 0) > FRESH) doSync(chessUser, m);
    })();
    return () => { on = false; if (stop.current) stop.current.abort(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const games = useMemo(() => (months || []).flatMap((m) => m.games).sort((a, b) => b.t - a.t), [months]);
  const report = useMemo(() => buildReport(games), [games]);
  const engine = useMemo(() => mergeReviews(reviews), [reviews]);
  const byId = useMemo(() => new Map(games.map((g) => [g.id, g])), [games]);

  async function analyse(list) {
    const ctl = new AbortController(); stop.current = ctl;
    const { addMyPuzzles, recordWeaknesses } = useStats.getState();
    setError(null); setRun({ i: 0, n: list.length, p: 0 });
    try {
      await getStockfish();
      const pool = await getReviewEngines(3);
      for (let i = 0; i < list.length && !ctl.signal.aborted; i++) {
        const g = list[i];
        const res = await analyzePgn(g.pgn, g.color, { movetime: 200, engine: pool,
          onProgress: (p) => { if (ctl.signal.aborted) throw new Error('stopped'); setRun({ i, n: list.length, p }); } });
        const sum = summarizeReview(g, res, reviewExtras(res.moves, g.color).phaseOf);
        await saveAnalysis(chessUser, sum);
        recordWeaknesses(sum.motifs);
        addMyPuzzles(sum.worst.filter((w) => w.best).map((w) => ({ id: `cc-${g.id.split('/').pop()}-${w.index}`, fen: w.fen, solution: [w.best], motif: 'My games', title: `v ${g.opp}, move ${w.move}: you played ${w.san}`, date: dayKey() })));
        setReviews((r) => [...r.filter((x) => x.id !== sum.id), sum]);
      }
    } catch (e) { if (!ctl.signal.aborted) setError(e.message === 'empty' ? 'One of those games has no moves.' : 'Stockfish could not analyse a game. Try again.'); }
    setRun(null);
  }

  const connect = (
    <form className="cc-connect" onSubmit={(e) => { e.preventDefault(); doSync(draft); }}>
      <label htmlFor="cc-user">chess.com username</label>
      <div>
        <input id="cc-user" className="text-input" autoComplete="off" autoCapitalize="none" spellCheck="false" value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button className="btn primary" disabled={!draft.trim() || !!sync}>{chessUser && draft === chessUser ? 'Sync now' : 'Build my report'}</button>
      </div>
      {!report && !sync && <p className="small muted">Your games are public on chess.com, so there's no password. They are stored on this device only.</p>}
    </form>
  );

  return (
    <div className="cc">
      <div className="cc-top">
        {connect}
        {report && !sync && <p className="small muted cc-sync">{chessSyncedAt ? `Synced ${new Date(chessSyncedAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ''} <button className="btn btn-mini" onClick={() => setForget(true)}>Forget this account</button></p>}
      </div>
      <ConfirmDialog open={forget} onOpenChange={setForget} title="Forget this account?" description="Its games and analysis are removed from this device. Your chess.com account isn't affected." confirmLabel="Forget"
        onConfirm={async () => { await forgetPlayer(chessUser); set({ chessUser: '', chessSyncedAt: 0 }); setDraft(''); setMonths(null); setReviews([]); }} />
      {sync && (
        <div className="cc-progress" role="status"><span>{sync.month ? `Reading ${sync.month}` : 'Looking up the player'}</span>
          <button className="btn btn-mini" onClick={() => stop.current.abort()}>Cancel</button>
          <div className="progressbar"><div style={{ width: `${Math.round(sync.p * 100)}%` }} /></div></div>
      )}
      {error && <div className="banner err" role="alert">{error}</div>}
      {months && !report && !sync && <p className="muted">No standard chess games found for this player yet.</p>}
      {report && <Report report={report} engine={engine} games={games} byId={byId} reviews={reviews} run={run} onAnalyse={analyse} onStop={() => stop.current.abort()} onOpen={(g) => requestAnalysis(g.pgn, g.color)} />}
    </div>
  );
}

function Report({ report: r, engine, games, byId, reviews, run, onAnalyse, onStop, onOpen }) {
  const classes = Object.keys(r.ratings);
  const [cls, setCls] = useState(() => classes.reduce((a, c) => (!a || r.ratings[c].points.length > r.ratings[a].points.length ? c : a), null));
  const [side, setSide] = useState('w');
  const rt = r.ratings[cls] || r.ratings[classes[0]];
  const c = r.clock;
  return (
    <>
      <p className="cc-lead">{r.total.n.toLocaleString('en-GB')} games from {day(r.from)} to {day(r.to)}, against {r.opponents.toLocaleString('en-GB')} opponents. You score <b>{pct(r.total.score)}</b>, {vs(r.total.score, r.total.exp)}.</p>

      {rt && (
        <section>
          <div className="cc-head"><h2>Rating</h2>{classes.length > 1 && <Pick label="Time class" value={cls} onChange={setCls} options={classes.map((k) => [k, cap(k)])} />}</div>
          <div className="cc-figs"><p><b>{rt.now}</b>now</p><p><b>{rt.best}</b>best</p><p><b>{rt.now - rt.first >= 0 ? '+' : '−'}{Math.abs(rt.now - rt.first)}</b>since the first game</p></div>
          {rt.points.length > 2 && (
            <LineChart key={cls} label={`${cap(cls)} rating from ${rt.first} to ${rt.now}, best ${rt.best}`} series={[{ id: 'r', name: 'Rating', tone: 'ink', points: rt.points.map((p) => ({ x: p.t, y: p.r })) }]}
              xTicks={dateTicks} xFormat={(v) => day(v, { month: 'short', year: '2-digit' })} tip={(p) => <><b>{p.y}</b><span>{day(p.x)}</span></>} />
          )}
        </section>
      )}

      <section>
        <div className="cc-head"><h2>Results</h2><ResultLegend /></div>
        <p className="small muted cc-note">Score counts a draw as half. Expected is what your rating and your opponents' ratings predict.</p>
        <div className="cc-two">
          <ResultTable name="Colour" rows={r.byColor} />
          <ResultTable name="Opponent's rating" rows={r.byRival} />
          <ResultTable name="Time control" rows={r.byControl} limit={5} />
          <ResultTable name="Time of day" rows={r.byHour} />
        </div>
      </section>

      <section>
        <div className="cc-head"><h2>Openings</h2><Pick label="Your colour" value={side} onChange={setSide} options={[['w', 'As White'], ['b', 'As Black']]} /></div>
        <ResultTable key={side} name="Opening" rows={r.openings[side]} limit={8} minGames={3} />
      </section>

      <section>
        <h2>How games end</h2>
        <div className="cc-two">
          <div><h3>{r.endings.w.n} wins</h3><RankBars rows={r.endings.w.rows.map((x) => ({ key: x.key, label: x.key, value: x.n }))} /></div>
          <div><h3>{r.endings.l.n} losses</h3><RankBars rows={r.endings.l.rows.map((x) => ({ key: x.key, label: x.key, value: x.n }))} lead={r.endings.l.rows[0] && r.endings.l.rows[0].key} /></div>
        </div>
        {(r.afterLoss.n >= 10 || r.afterWin.n >= 10) && <p>In the two hours after a loss you score {pct(r.afterLoss.score)} ({r.afterLoss.n} games). After a win, {pct(r.afterWin.score)} ({r.afterWin.n} games).</p>}
      </section>

      {c && c.wins.length > 5 && c.losses.length > 5 && (
        <section>
          <h2>Clock</h2>
          <p>{c.leftAt20 != null && <>At move 20 you typically have <b>{Math.round(c.leftAt20)}%</b> of your time left. </>}You lost {c.lostOnTime} games on time and won {c.wonOnTime} that way. In {c.fastLosses} other losses you still had more than half your clock.</p>
          <LineChart label="Median share of the clock left after each move, in wins and in losses" yDomain={[0, 100]} yFormat={(v) => `${Math.round(v)}%`} height={210}
            series={[{ id: 'w', name: 'Wins', tone: 'ink', points: c.wins.map((p) => ({ x: p.move, y: p.left, n: p.n })) }, { id: 'l', name: 'Losses', tone: 'red', points: c.losses.map((p) => ({ x: p.move, y: p.left, n: p.n })) }]}
            xTicks={(a, b, n) => (n > 3 ? [0, 10, 20, 30, 40] : [0, 20, 40]).filter((v) => v <= b)} xFormat={(v) => (v ? `Move ${v}` : 'Start')}
            tip={(p, hits) => <><span>Move {p.x}</span>{hits.map(({ s, p: q }) => <span key={s.id}><i className={s.tone} />{s.name} <b>{Math.round(q.y)}%</b></span>)}</>} />
        </section>
      )}

      <Engine r={r} engine={engine} games={games} byId={byId} reviews={reviews} run={run} onAnalyse={onAnalyse} onStop={onStop} onOpen={onOpen} />
      <Priorities r={r} engine={engine} games={games} onOpen={onOpen} />
    </>
  );
}

const PHASE = { opening: 'Opening', middlegame: 'Middlegame', endgame: 'Endgame' };
function Engine({ r, engine, games, byId, reviews, run, onAnalyse, onStop, onOpen }) {
  const [count, setCount] = useState('10');
  const [which, setWhich] = useState('recent');
  const seen = new Set(reviews.map((x) => x.id));
  const pool = games.filter((g) => !seen.has(g.id) && /\s1\. /.test(` ${g.pgn}`) && (which === 'recent' || g.res === 'l'));
  const list = pool.slice(0, +count);
  const a = r.accuracy;
  return (
    <section id="cc-engine">
      <h2>Accuracy and mistakes</h2>
      {a && <p>chess.com has scored {a.n} of these games. Your average is <b>{a.mean.toFixed(1)}</b>{a.win != null && a.loss != null ? `: ${a.win.toFixed(1)} in wins, ${a.loss.toFixed(1)} in losses` : ''}. Your opponents average {a.opp.toFixed(1)}.</p>}
      {run ? (
        <div className="cc-progress" role="status"><span>Game {run.i + 1} of {run.n}</span><button className="btn btn-mini" onClick={onStop}>Stop, keep finished games</button>
          <div className="progressbar"><div style={{ width: `${Math.round(((run.i + run.p) / run.n) * 100)}%` }} /></div></div>
      ) : pool.length ? (
        <div className="cc-run">
          <div className="seg"><span className="seg-label">Games to check with Stockfish</span><Pick label="Which games" value={which} onChange={setWhich} options={[['recent', 'Most recent'], ['losses', 'Only losses']]} /></div>
          <div className="seg"><span className="seg-label">How many</span><Pick label="How many games" value={count} onChange={setCount} options={[['5', '5'], ['10', '10'], ['20', '20'], ['50', '50']]} /></div>
          <button className="btn primary" onClick={() => onAnalyse(list)}>Analyse {list.length} game{list.length === 1 ? '' : 's'}</button>
          <p className="small muted">Runs on this device, about 5 to 10 seconds a game. Keep the page open.</p>
        </div>
      ) : null}
      {engine && (
        <>
          <p>Stockfish has checked <b>{engine.n}</b> of your games. Average accuracy {engine.acc != null ? engine.acc.toFixed(1) : '–'}.</p>
          <div className="cc-two">
            <div><h3>Serious mistakes by phase</h3><RankBars lead={engine.weakest} rows={engine.phases.filter((p) => p.n).map((p) => ({ key: p.key, label: PHASE[p.key], value: p.rate, text: `${Math.round(p.rate * 100)}% of moves` }))} /></div>
            <div><h3>What keeps happening</h3>{engine.motifs.length ? <RankBars rows={engine.motifs.slice(0, 5).map(([k, v]) => ({ key: k, label: MOTIF_META[k] ? MOTIF_META[k].label : k, value: v }))} lead={engine.motifs[0][0]} /> : <p className="muted">No pattern yet.</p>}</div>
          </div>
          <h3>Costliest moves</h3>
          <ul className="cc-worst">
            {engine.worst.map((w) => { const g = byId.get(w.id); return g && (
              <li key={`${w.id}-${w.index}`}><button onClick={() => onOpen(g)}><b>{w.move}{w.index % 2 ? '…' : '.'} {w.san}</b><span>v {g.opp}, {day(g.t * 1000, { day: 'numeric', month: 'short' })}{w.best ? `. Better: ${w.best}` : ''}</span><em>Review</em></button></li>
            ); })}
          </ul>
        </>
      )}
    </section>
  );
}

function Priorities({ r, engine, games, onOpen }) {
  const ui = useUi();
  const list = priorities(r, engine, MOTIF_META);
  const go = (a) => {
    if (a.kind === 'play') ui.setPage('play');
    if (a.kind === 'endgames') ui.setPage('endgames');
    if (a.kind === 'opening') ui.requestOpening(a.opening);
    if (a.kind === 'tactics') ui.requestTactics(a.motif ? { motif: a.motif } : {});
    if (a.kind === 'mine') ui.requestTactics({ mode: 'mine' });
    if (a.kind === 'analyse') document.getElementById('cc-engine').scrollIntoView({ block: 'start' });
    if (a.kind === 'review-loss') { const g = games.find((x) => x.res === 'l'); if (g) onOpen(g); }
    if (a.kind !== 'analyse') window.scrollTo(0, 0);
  };
  return (
    <section className="cc-next">
      <h2>Work on these three</h2>
      <ol>
        {list.map((p) => <li key={p.id}><h3>{p.title}</h3><p>{p.why}</p><button className="btn" onClick={() => go(p.action)}>{p.action.label}</button></li>)}
      </ol>
    </section>
  );
}
