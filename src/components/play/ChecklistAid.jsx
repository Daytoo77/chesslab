import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

// In-game thinking aid — the every-move checklist from the Training Plan,
// one tap away while you actually play (forcing moves first).
const MOVE_CHECKLIST = [
  'Checks — any check that achieves something?',
  'Threats — am I about to be checked or lose material?',
  'Hanging — is anything of mine (or theirs) undefended?',
  'Tactics — fork, pin, skewer, discovered attack?',
  'Activity — a better square, an outpost, or an open file?',
];

export default function ChecklistAid() {
  const [open, setOpen] = useState(false);
  return (
    <div className="panel">
      <button className="disclosure" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <h3>Blunder check</h3>
        <ChevronDown size={17} aria-hidden="true" />
      </button>
      {open ? (
        <ul className="checklist tight" style={{ margin: '12px 0 4px' }}>
          {MOVE_CHECKLIST.map((t) => <li key={t}>{t}</li>)}
        </ul>
      ) : (
        <p className="small muted" style={{ margin: '6px 0 0' }}>Tap before you move — run the list, most forcing first.</p>
      )}
    </div>
  );
}
