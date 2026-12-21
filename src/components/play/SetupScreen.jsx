import React, { useMemo, useState } from 'react';
import { BOTS } from '../../data/bots.js';
import { TIME_CONTROLS } from '../../hooks/useGameClock.js';
import { useStats } from '../../store.js';
import { playingLevel } from '../../level.js';
import PieceIcon from '../../pieces/PieceIcon.jsx';

const COLORS = [['white', 'White'], ['black', 'Black'], ['random', 'Random colour']];
const LOW = 300, HIGH = 2850;
const value = (b) => (b.elo === 3200 ? 2750 : b.elo);
// distance from the top of the line, in percent
const at = (v) => ((HIGH - Math.min(2800, Math.max(350, v))) / (HIGH - LOW)) * 100;
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
const clockName = (t) => (t.ms == null ? 'No clock' : t.label.replace(/^\W+(?=[A-Za-z0-9])/, ''));

export function recordLine(bot, r) {
  if (!r || !(r.w + r.d + r.l)) return `You haven't played ${bot.name} yet`;
  const parts = [r.w && `won ${times(r.w)}`, r.d && `drawn ${times(r.d)}`, r.l && `lost ${times(r.l)}`].filter(Boolean);
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0];
  return `Against ${bot.name} you have ${list}`;
}

// Choose an opponent and settings before a game. Every bot sits at its rating on
// one vertical line, and a rule across it marks where you stand.
export default function SetupScreen({
  savedGame, resumeSaved, clearSavedGame,
  vsRecord, botId, setBotId,
  colorChoice, setColorChoice, tcId, setTcId,
  evalBarPlay, setEvalBarPlay, onStart,
}) {
  const [open, setOpen] = useState(false);
  const puzzleRating = useStats((s) => s.puzzleRating);
  const bot = BOTS.find((b) => b.id === botId) || BOTS[0];
  const level = useMemo(() => playingLevel(vsRecord, BOTS), [vsRecord]);
  const mark = level ?? puzzleRating;
  const tc = TIME_CONTROLS.find((t) => t.id === tcId) || TIME_CONTROLS[0];
  const side = (COLORS.find(([id]) => id === colorChoice) || COLORS[0])[1];
  const above = bot.elo - mark;
  const where = above > 150 ? 'Well above you' : above > 25 ? 'Just above you' : above > -75 ? 'At your level' : 'Below you';

  return (
    <div className="setup">
      <h1 className="sr-only">Play</h1>
      {savedGame && (
        <div className="resume-bar">
          <span>
            Unfinished game against <b>{(BOTS.find((b) => b.id === savedGame.botId) || {}).name || 'a bot'}</b>
            {savedGame.label ? ` (${savedGame.label})` : ''}, saved {new Date(savedGame.ts).toLocaleString()}
          </span>
          <span className="resume-actions">
            <button className="btn primary" onClick={resumeSaved}>Resume game</button>
            <button className="btn" onClick={clearSavedGame}>Discard</button>
          </span>
        </div>
      )}

      <div className="rating" style={{ '--you': `${at(mark)}%`, '--pick': `${at(value(bot))}%` }}>
        <div className={`you ${level == null ? 'estimate' : ''} ${at(mark) < 26 ? 'under' : ''}`}>
          <b>{mark}</b>
          <p>{level == null
            ? 'Your puzzle rating. Play a game and the line moves to your playing level'
            : 'Your playing level, from your games against these opponents'}</p>
        </div>

        <div className="line" role="radiogroup" aria-label="Choose an opponent by rating">
          {[...BOTS].reverse().map((b) => {
            const beaten = vsRecord[b.id]?.w > 0;
            return (
              <label key={b.id} className={`rung ${beaten ? 'beaten' : ''}`} style={{ top: `${at(value(b))}%` }}>
                <input type="radio" name="bot" checked={botId === b.id} onChange={() => setBotId(b.id)}
                  aria-label={`${b.name}, ${b.elo === 3200 ? 'full strength' : `rated ${b.elo}`}${beaten ? ', beaten' : ''}`} />
                <span className="rung-elo">{b.elo === 3200 ? 'Max' : b.elo}</span>
                <PieceIcon type={b.piece} size={44} />
                <span className="rung-name">{b.name}</span>
              </label>
            );
          })}
        </div>

        <div className="pick">
          <div className="pick-inner">
          <h2 aria-live="polite">{bot.name}</h2>
          <p className="pick-line">{where}. {bot.tagline.replace(/\.$/, '')}</p>
          <p className="pick-record">{recordLine(bot, vsRecord[bot.id])}</p>
          <div className="pick-actions">
            <button className="btn primary play-btn" onClick={onStart}>Play {bot.name}</button>
            <button className="btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{side}, {tc.ms == null ? 'no clock' : clockName(tc)}</button>
          </div>
          {open && (
            <div className="pick-options">
              <fieldset className="seg">
                <legend>Your pieces</legend>
                {COLORS.map(([id, label]) => (
                  <label key={id}><input type="radio" name="side" checked={colorChoice === id} onChange={() => setColorChoice(id)} /><span>{label.replace(' colour', '')}</span></label>
                ))}
              </fieldset>
              <fieldset className="seg">
                <legend>Time</legend>
                {TIME_CONTROLS.map((t) => (
                  <label key={t.id}><input type="radio" name="tc" checked={tcId === t.id} onChange={() => setTcId(t.id)} /><span>{clockName(t)}</span></label>
                ))}
              </fieldset>
              <label className="check-row">
                <input type="checkbox" checked={evalBarPlay} onChange={(e) => setEvalBarPlay(e.target.checked)} />
                Show who is winning during the game
              </label>
            </div>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
