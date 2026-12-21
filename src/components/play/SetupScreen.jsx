import React, { useMemo } from 'react';
import { BOTS } from '../../data/bots.js';
import { TIME_CONTROLS } from '../../hooks/useGameClock.js';
import PieceIcon from '../../pieces/PieceIcon.jsx';
import OpponentStage from './OpponentStage.jsx';

const COLORS = [['white', 'White'], ['black', 'Black'], ['random', 'Random']];
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
export function recordLine(bot, r) {
  if (!r || !(r.w + r.d + r.l)) return `You haven't played ${bot.name} yet.`;
  const parts = [r.w && `won ${times(r.w)}`, r.d && `drawn ${times(r.d)}`, r.l && `lost ${times(r.l)}`].filter(Boolean);
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0];
  return `Against ${bot.name} you have ${list}.`;
}

// Bot-choice + game-setup screen shown before a game starts (Play.jsx "setup" phase).
export default function SetupScreen({
  savedGame, resumeSaved, clearSavedGame,
  vsRecord, botId, setBotId,
  colorChoice, setColorChoice, tcId, setTcId,
  evalBarPlay, setEvalBarPlay, onStart,
}) {
  const index = Math.max(0, BOTS.findIndex((b) => b.id === botId));
  const bot = BOTS[index];
  const beaten = useMemo(() => new Set(BOTS.filter((b) => (vsRecord[b.id] || {}).w > 0).map((b) => b.id)), [vsRecord]);

  return (
    <div className="setup">
      {savedGame && (
        <div className="resume-bar">
          <span>
            Unfinished game against <b>{(BOTS.find((b) => b.id === savedGame.botId) || {}).name || 'a bot'}</b>
            {savedGame.label ? ` (${savedGame.label})` : ''}, saved {new Date(savedGame.ts).toLocaleString()}.
          </span>
          <span className="resume-actions">
            <button className="btn primary" onClick={resumeSaved}>Resume game</button>
            <button className="btn" onClick={clearSavedGame}>Discard</button>
          </span>
        </div>
      )}

      <div className="setup-main">
        <div className="setup-copy" aria-live="polite">
          <h1 className="opponent-name"><span className="sr-only">Your opponent: </span>{bot.name}</h1>
          <p className="opponent-elo">{bot.elo === 3200 ? 'Full-strength Stockfish' : `Rated about ${bot.elo}`}</p>
          <p className="opponent-line">{bot.tagline}</p>
          <p className="opponent-record">{recordLine(bot, vsRecord[bot.id])}</p>
        </div>

        <div className="setup-stage">
          <OpponentStage bots={BOTS} index={index} beaten={beaten} onPick={(i) => setBotId(BOTS[i].id)} />
        </div>

        <fieldset className="ladder">
          <legend>Choose an opponent by rating{beaten.size ? ` (${beaten.size} of ${BOTS.length} beaten)` : ''}</legend>
          <div className="ladder-row">
            {BOTS.map((b) => (
              <label key={b.id} className="rung" title={b.name}>
                <input type="radio" name="bot" checked={botId === b.id} onChange={() => setBotId(b.id)}
                  aria-label={`${b.name}, ${b.elo === 3200 ? 'full strength' : `rated ${b.elo}`}${beaten.has(b.id) ? ', beaten' : ''}`} />
                <span className="rung-face">
                  <PieceIcon type={b.piece} wood={b.wood} size={58} className={beaten.has(b.id) ? 'fallen' : ''} />
                  <span className="rung-elo">{b.elo === 3200 ? 'Max' : b.elo}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="setup-controls">
          <fieldset className="seg">
            <legend>Your pieces</legend>
            <div className="seg-row">
              {COLORS.map(([id, label]) => (
                <label key={id}><input type="radio" name="side" checked={colorChoice === id} onChange={() => setColorChoice(id)} /><span>{label}</span></label>
              ))}
            </div>
          </fieldset>
          <fieldset className="seg">
            <legend>Time</legend>
            <div className="seg-row">
              {TIME_CONTROLS.map((t) => (
                <label key={t.id}><input type="radio" name="tc" checked={tcId === t.id} onChange={() => setTcId(t.id)} /><span>{t.label.replace(/^\W+(?=[A-Za-z])/, '')}</span></label>
              ))}
            </div>
          </fieldset>
          <label className="check-row">
            <input type="checkbox" checked={evalBarPlay} onChange={(e) => setEvalBarPlay(e.target.checked)} />
            Show who is winning during the game
          </label>
          <button className="btn primary play-btn" onClick={onStart}>Play {bot.name}</button>
        </div>
      </div>
    </div>
  );
}
