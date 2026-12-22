import React from 'react';
import MoveText from '../MoveText.jsx';
import ClassBadge from '../ClassBadge.jsx';
import { Switch } from '@/components/ui/switch.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx';
import { coachReady, useCoach } from '../../coach/store.js';
import { STYLES } from '../../coach/styles.js';

const LABEL = { inaccuracy: 'Inaccuracy', miss: 'Missed win', forced: 'Forced' };
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// What the coach says about your last move and the bot's reply.
export default function LiveCoach({ note, botNote, botName, ai, grading, unavailable, canTakeBack, onTakeBack, onAsk }) {
  const c = useCoach();
  const said = botNote && <p className="muted">{botName} played <b>{botNote.san}</b>. It {botNote.idea}.</p>;
  return (
    <div className="panel live-coach">
      <div className="live-head">
        <h3>Coach</h3>
        <label className="check-row"><Switch checked={c.live} onCheckedChange={(live) => c.set({ live })} />Comment on my moves</label>
      </div>
      {c.live && (
        <div aria-live="polite">
          {unavailable ? <p className="muted">Stockfish isn't available here, so moves can't be graded.</p>
            : note ? (
              <>
                <p className="live-move"><ClassBadge tag={note.tag} size={24} /><b>{note.san}</b> {LABEL[note.tag] || cap(note.tag)}
                  <span>Winning chances {Math.round(note.winBefore)}%{Math.round(note.winBefore) !== Math.round(note.winAfter) ? ` to ${Math.round(note.winAfter)}%` : ''}</span></p>
                <p><MoveText bases={[note.fenBefore, note.fenAfter]}>{note.text}</MoveText></p>
                {note.recurring && <p className="live-memory">{note.recurring}</p>}
                {said}
                {ai && (ai.error ? <p className="err">{ai.error}</p> : <blockquote>{ai.text ? <MoveText bases={[botNote && botNote.fenAfter, note.fenBefore, note.fenAfter]}>{ai.text}</MoveText> : 'Thinking…'}</blockquote>)}
                <p className="live-actions">
                  {canTakeBack && <button className="btn btn-mini" onClick={onTakeBack}>Take it back</button>}
                  {coachReady(c) && !ai && <button className="btn btn-mini" onClick={onAsk}>Explain more</button>}
                </p>
              </>
            ) : <>{said}<p className="muted">{grading ? 'Looking at your move…' : 'Make a move and I\'ll tell you what it did.'}</p></>}
          <div className="live-opts">
            <Select value={c.style} onValueChange={(style) => c.set({ style })}>
              <SelectTrigger size="sm" aria-label="Coach personality"><SelectValue /></SelectTrigger>
              <SelectContent position="popper">{STYLES.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
            </Select>
            {coachReady(c) && (
              <Select value={c.talk} onValueChange={(talk) => c.set({ talk })}>
                <SelectTrigger size="sm" aria-label="AI comments"><SelectValue /></SelectTrigger>
                <SelectContent position="popper"><SelectItem value="off">AI: only when asked</SelectItem><SelectItem value="key">AI: key moments</SelectItem><SelectItem value="all">AI: every move</SelectItem></SelectContent>
              </Select>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
