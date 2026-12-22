// UI settings + cross-section navigation (zustand, persisted separately from stats).
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const BOARD_THEMES = [
  // matches the page: soft paper squares, with a dimmer set for the dark theme
  { id: 'paper', name: 'Paper', light: '#f0e8d9', dark: '#c6b69b', night: { light: '#aaa08f', dark: '#736a5c' } },
  { id: 'classic', name: 'Classic Green', light: '#ebecd0', dark: '#739552' },
  { id: 'midnight', name: 'Midnight', light: '#c6cddf', dark: '#3c4a6e' },
  { id: 'walnut', name: 'Walnut', light: '#f0d9b5', dark: '#b58863' },
  { id: 'ocean', name: 'Ocean', light: '#cfdbe6', dark: '#5b7d99' },
  { id: 'glacier', name: 'Glacier', light: '#e8edf9', dark: '#7286a3' },
  { id: 'rose', name: 'Rosewood', light: '#e8d0c2', dark: '#9e5e51' },
  // v20 additions
  { id: 'amethyst', name: 'Amethyst', light: '#e2d7f2', dark: '#7b5ea7' },
  { id: 'forest', name: 'Deep Forest', light: '#d8e2c8', dark: '#4e6b4a' },
  { id: 'slate', name: 'Slate', light: '#d4d8de', dark: '#5f6672' },
  { id: 'coral', name: 'Coral', light: '#f5ddd0', dark: '#c2705e' },
  { id: 'sand', name: 'Desert Sand', light: '#efe3c8', dark: '#c2a25c' },
  { id: 'ice', name: 'Arctic Ice', light: '#eef4fa', dark: '#8fb0cc' },
];
export const themeById = (id, appTheme = 'light') => {
  const t = BOARD_THEMES.find((x) => x.id === id) || BOARD_THEMES[0];
  return appTheme === 'dark' && t.night ? { ...t, ...t.night } : t;
};

export const useSettings = create(
  persist(
    (set) => ({
      boardTheme: 'paper',   // matches the page background
      appTheme: 'light',     // dark | light
      pieceSet: 'classic',   // classic | unicode
      peerLevel: 1100,       // compare moves with players of this lichess rating: 1100 | 1500 | 1900
      showLegal: true,       // legal-move dots on click/drag
      coords: true,          // board coordinates
      animMs: 280,           // piece animation duration
      autoQueen: false,      // skip the promotion picker
      evalBarPlay: false,    // live eval bar while playing vs a bot
      hifiSound: true,       // richer sound set
      chessUser: '',         // chess.com username for the profile report (public data)
      chessSyncedAt: 0,
      boardHl: 'normal',     // board highlight intensity: subtle | normal | bold
      uiScale: 100,          // root font-size %, for larger text / small screens
      cbSafe: false,         // colorblind-safe move-classification palette (Okabe-Ito)
      set: (patch) => set(patch),
    }),
    {
      name: 'chesslab_settings_v1',
      // One-time moves to new defaults. Anything the player picked on purpose is kept.
      // 0 -> 1: light theme. 1 -> 2: paper board and calmer piece motion.
      version: 2,
      migrate: (saved, from) => {
        const s = { ...saved };
        if (from < 1) s.appTheme = 'light';
        if (from < 2) {
          if (s.boardTheme === 'classic') s.boardTheme = 'paper';
          if (s.animMs === 160) s.animMs = 280;
        }
        return s;
      },
    }
  )
);

// Ephemeral UI state — current page + cross-section handoffs.
export const useUi = create((set) => ({
  page: 'play',
  setPage: (page) => set({ page }),
  analyzeRequest: null, // { pgn, color }
  requestAnalysis: (pgn, color) => set({ analyzeRequest: { pgn, color }, page: 'analyzer' }),
  consumeAnalysis: () => set({ analyzeRequest: null }),
  playRequest: null, // { fen, color, name } — start a bot game from a repertoire position
  requestPlay: (fen, color, name) => set({ playRequest: { fen, color, name }, page: 'play' }),
  consumePlay: () => set({ playRequest: null }),
  openingRequest: null, // { id, line?, quiz? } — jump to that repertoire, line or quiz
  requestOpening: (id, line, quiz) => set({ openingRequest: id ? { id, line, quiz } : null, page: 'openings' }),
  consumeOpening: () => set({ openingRequest: null }),
  progressTab: 'app',   // app | chesscom
  setProgressTab: (progressTab) => set({ progressTab }),
  tacticsRequest: null, // { motif?, mode? } — jump into Tactics preloaded (analyzer/queue bridge)
  requestTactics: (req) => set({ tacticsRequest: req || {}, page: 'tactics' }),
  consumeTactics: () => set({ tacticsRequest: null }),
}));
