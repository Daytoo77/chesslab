import React, { useEffect, useLayoutEffect } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover.jsx';
import Settings from './components/Settings.jsx';
import { Settings as SettingsIcon } from 'lucide-react';
import SectionIcon from './components/SectionIcon.jsx';
import { getPlayEngine } from './stockfish.js';
import Play from './sections/Play.jsx';
import Tactics from './sections/Tactics.jsx';
import Openings from './sections/Openings.jsx';
import Analyzer from './sections/Analyzer.jsx';
import Endgames from './sections/Endgames.jsx';
import Train from './sections/Train.jsx';
import Dashboard from './sections/Dashboard.jsx';
import { useSettings, useUi } from './settings.js';

const SECTIONS = [
  { id: 'play', label: 'Play', short: 'Play', comp: Play },
  { id: 'tactics', label: 'Tactics', short: 'Tactics', comp: Tactics },
  { id: 'openings', label: 'Openings', short: 'Openings', comp: Openings },
  { id: 'endgames', label: 'Endgames', short: 'Endgames', comp: Endgames },
  { id: 'train', label: 'Training plan', short: 'Plan', comp: Train },
  { id: 'analyzer', label: 'Game review', short: 'Review', comp: Analyzer },
  { id: 'dashboard', label: 'Progress', short: 'Progress', comp: Dashboard },
];

// Enter-only page animation. Deliberately NO AnimatePresence/exit around pages:
// mode="wait" gates the swap on the exit animation finishing, which hangs the
// whole app if rAF is throttled (hidden/zero-size viewport). Enter-only always
// swaps instantly and animates when frames are available.
const PAGE_ANIM = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.16, ease: [0.23, 1, 0.32, 1] },
};

export default function App() {
  const page = useUi((u) => u.page);
  const setPage = useUi((u) => u.setPage);
  const appTheme = useSettings((s) => s.appTheme);
  const uiScale = useSettings((s) => s.uiScale);
  const cbSafe = useSettings((s) => s.cbSafe);
  // warm the play engine right after first paint — the first bot/coach move
  // must never wait for a wasm boot
  useEffect(() => {
    const t = setTimeout(() => { getPlayEngine().catch(() => {}); }, 400);
    return () => clearTimeout(t);
  }, []);
  useLayoutEffect(() => { document.documentElement.dataset.theme = appTheme; }, [appTheme]);
  useEffect(() => { document.documentElement.style.fontSize = `${uiScale || 100}%`; }, [uiScale]);
  useEffect(() => { document.documentElement.dataset.cb = cbSafe ? 'true' : 'false'; }, [cbSafe]);
  const Current = (SECTIONS.find((s) => s.id === page) || SECTIONS[0]).comp;
  return (
    <MotionConfig reducedMotion="user">
    <div className="app">
      <header className="topbar">
        <span className="brand">ChessLab</span>
        <nav className="nav" aria-label="Sections">
          {SECTIONS.map((s) => (
            <button key={s.id} className={page === s.id ? 'active' : ''} aria-label={s.label} aria-current={page === s.id ? 'page' : undefined} onClick={() => setPage(s.id)}>
              <span className="icon"><SectionIcon id={s.id} size={18} /></span>
              <span className="nav-label">{s.label}</span>
              <span className="nav-short" aria-hidden="true">{s.short}</span>
            </button>
          ))}
        </nav>
        <Popover>
          <PopoverTrigger className="settings-btn" aria-label="Settings">
            <SettingsIcon size={18} strokeWidth={1.6} aria-hidden="true" /><span className="settings-label">Settings</span>
          </PopoverTrigger>
          <PopoverContent align="end" sideOffset={8} collisionPadding={10} className="settings-pop">
            <Settings />
          </PopoverContent>
        </Popover>
      </header>
      <main className="main">
        <motion.div key={page} {...PAGE_ANIM}>
          <Current />
        </motion.div>
      </main>
    </div>
    </MotionConfig>
  );
}
