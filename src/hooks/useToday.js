// Today's plan, made once a day from your games and kept until tomorrow.
import { useEffect, useState } from 'react';
import { OPENINGS } from '../data/openings.js';
import { mergeOpenings } from '../data/openings2.js';
import { syncGames } from '../profile/chesscom.js';
import { loadMonths, saveMonth } from '../profile/db.js';
import { useSettings } from '../settings.js';
import { dayKey, useStats } from '../store.js';
import { makePlan, planDone } from '../today.js';

const FRESH = 60 * 60e3;

export function todayProgress(s) {
  const day = dayKey();
  const done = planDone(s.plan, { day, reviewed: s.reviewed, solved: s.todayKey === day ? s.solvedToday.length : 0, srs: s.srs, lastAnalyzeDay: s.lastAnalyzeDay });
  return { ready: !!s.plan && s.plan.day === day, done, count: Object.values(done).filter(Boolean).length };
}

export function useToday() {
  const s = useStats();
  const chessUser = useSettings((x) => x.chessUser);
  const [games, setGames] = useState([]);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const ctl = new AbortController();
    const mine = () => { const { lastGame } = useStats.getState(); return lastGame ? [lastGame] : []; };
    const plan = (list) => {
      if (ctl.signal.aborted) return;
      setGames(list);
      const st = useStats.getState(), day = dayKey();
      // keep today's choice, unless there was no game to choose this morning
      if (st.plan && st.plan.day === day && (st.plan.game || !list.length)) return;
      const next = makePlan({ day, games: list, reviewed: st.reviewed, openings: mergeOpenings(OPENINGS, st.customLines), srs: st.srs, myPuzzles: st.myPuzzles });
      st.setPlan(st.plan && st.plan.day === day ? { ...st.plan, game: next.game } : next);
    };
    (async () => {
      let months = [];
      if (chessUser) {
        months = await loadMonths(chessUser);
        const { chessSyncedAt, set } = useSettings.getState();
        if (navigator.onLine !== false && Date.now() - (chessSyncedAt || 0) > FRESH) {
          setSyncing(true);
          try {
            const signal = AbortSignal.any ? AbortSignal.any([ctl.signal, AbortSignal.timeout(12000)]) : ctl.signal;
            for (const m of await syncGames(chessUser, { have: months, signal })) await saveMonth(chessUser, m);
            set({ chessSyncedAt: Date.now() });
            months = await loadMonths(chessUser);
          } catch { /* offline or busy: plan with the games already here */ }
          if (!ctl.signal.aborted) setSyncing(false);
        }
      }
      plan([...months.flatMap((m) => m.games), ...mine()]);
    })();
    return () => ctl.abort();
  }, [chessUser]);

  return { plan: s.plan && s.plan.day === dayKey() ? s.plan : null, games, syncing, ...todayProgress(s) };
}
