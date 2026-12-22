// Grades the player's moves while they play a bot. Stockfish looks at the position
// during the player's own thinking time, so feedback lands within a moment of the move.
import { useEffect, useRef, useState } from 'react';
import { getStockfish } from '../stockfish.js';
import { stockfishAdapter } from '../stockfishAdapter.js';
import { useStats } from '../store.js';
import { useCoach, coachReady } from '../coach/store.js';
import { askCoach } from '../coach/ask.js';
import { describeGrade, gradeMove, liveContext, moveIdea } from '../coach/live.js';
import { recurring } from '../coach/memory.js';

const KEY = new Set(['brilliant', 'great', 'inaccuracy', 'miss', 'mistake', 'blunder']);
const MOMENT_MS = 1750;

export function useLiveCoach({ playerColor }) {
  const [note, setNote] = useState(null);
  const [botNote, setBotNote] = useState(null);
  const [ai, setAi] = useState(null);
  const [moment, setMoment] = useState(null);
  const [grading, setGrading] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const ahead = useRef(null);            // { fen, lines: Promise }
  const last = useRef(null);             // { grade, bot }
  const run = useRef(0);                 // bumps on reset, so late answers are dropped
  const ctl = useRef(null);

  const look = async (fen, movetime) => stockfishAdapter(await getStockfish()).analyse(fen, { multipv: 2, movetime });

  function reset() {
    run.current++; ahead.current = null; last.current = null;
    if (ctl.current) ctl.current.abort();
    setNote(null); setBotNote(null); setAi(null); setMoment(null); setGrading(false);
  }
  useEffect(() => () => { run.current++; if (ctl.current) ctl.current.abort(); }, []);

  // call when it becomes the player's turn
  function prepare(fen) {
    if (!useCoach.getState().live || (ahead.current && ahead.current.fen === fen)) return;
    const lines = look(fen, 400); lines.catch(() => setUnavailable(true));
    ahead.current = { fen, lines };
  }

  // call with the player's move. Resolves when the bot may reply.
  async function grade({ fenBefore, fenAfter, move, sansBefore, over, clock }) {
    if (!useCoach.getState().live) return;
    const id = run.current;
    setNote(null); setBotNote(null); setAi(null); setGrading(true);
    if (ctl.current) ctl.current.abort();
    try {
      prepare(fenBefore);
      const before = await ahead.current.lines;
      const after = over ? [] : await look(fenAfter, 300);
      let g = gradeMove({ fenBefore, move, before, after, sansBefore, clock });
      if (g.tag === 'brilliant') { // a sacrifice needs a deeper look before anyone celebrates
        const [b2, a2] = [await look(fenBefore, 700), over ? [] : await look(fenAfter, 700)];
        g = gradeMove({ fenBefore, move, before: b2, after: a2, sansBefore, clock });
      }
      if (id !== run.current) return;
      setUnavailable(false);
      last.current = { grade: g, bot: null };
      setNote({ ...g, text: describeGrade(g, useCoach.getState().style, sansBefore.length), recurring: recurring(useStats.getState(), g.motifs) });
      setGrading(false);
      if (g.tag === 'brilliant') { setMoment({ key: `${id}-${sansBefore.length}`, square: g.to, san: g.san }); await new Promise((r) => setTimeout(r, MOMENT_MS)); }
      else if (over) autoTalk();
    } catch { if (id === run.current) { setUnavailable(true); setGrading(false); } }
  }

  // call with the bot's reply
  function botMoved({ fenBefore, move }) {
    if (!useCoach.getState().live) return;
    const bot = { san: move.san, idea: moveIdea(fenBefore, move), fenAfter: move.after };
    setBotNote(bot);
    if (last.current) { last.current.bot = bot; autoTalk(); }
  }
  function autoTalk() {
    const c = useCoach.getState();
    if (!coachReady(c) || !last.current) return;
    if (c.talk === 'all' || (c.talk === 'key' && KEY.has(last.current.grade.tag))) ask();
  }
  async function ask() {
    const cur = last.current, id = run.current;
    if (!cur) return;
    if (ctl.current) ctl.current.abort();
    const mine = new AbortController(); ctl.current = mine;
    setAi({ text: '' });
    try {
      const text = await askCoach({ signal: mine.signal, context: liveContext(cur.grade, cur.bot, playerColor),
        messages: [{ role: 'user', text: `In at most three sentences: what did my move ${cur.grade.san} do, and ${cur.bot ? `what is the opponent's idea with ${cur.bot.san}` : 'what should I take from it'}?` }] });
      if (id === run.current && ctl.current === mine) setAi({ text });
    } catch (e) { if (e.name !== 'AbortError' && id === run.current && ctl.current === mine) setAi({ error: e.message }); }
  }

  return { note, botNote, ai, moment, grading, unavailable, clearMoment: () => setMoment(null), reset, prepare, grade, botMoved, ask };
}
