// Coach settings. Kept apart from the other stores on purpose: this one holds API
// keys, is never part of a backup (see backup.js) and never leaves this browser
// except as the key sent to the provider it belongs to.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useSettings } from '../settings.js';

export const useCoach = create(
  persist(
    (set) => ({
      provider: 'gemini',           // gemini | anthropic | openai | custom
      keys: {},
      models: {},                   // provider -> model id ('' = its default)
      baseUrl: '',                  // custom provider only
      reasoning: 'low',             // low | medium | high
      style: 'patient',             // see styles.js
      live: true,                   // feedback after each move while playing a bot
      talk: 'key',                  // AI comments while playing: off | key | all
      set: (patch) => set(patch),
      setKey: (p, key) => set((s) => ({ keys: { ...s.keys, [p]: key.trim() } })),
      setModel: (p, m) => set((s) => ({ models: { ...s.models, [p]: m.trim() } })),
    }),
    { name: 'chesslab_coach_v1', version: 1 }
  )
);

// Before v28 the Gemini key was saved with the general settings: move it here once.
const old = useSettings.getState().geminiKey;
if (old) {
  if (!useCoach.getState().keys.gemini) useCoach.getState().setKey('gemini', old);
  useSettings.setState({ geminiKey: undefined });
}

// ready to talk? (a custom server may not need a key, but it needs an address)
export const coachReady = (s) => (s.provider === 'custom' ? !!(s.baseUrl && s.models.custom) : !!s.keys[s.provider]);
