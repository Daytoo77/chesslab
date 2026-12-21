// The AI coach. Every request carries a fresh DATA block (position, Stockfish lines,
// move grades) and a MEMORY block measured across past games, and the instructions
// forbid claims that neither supports.
import { useStats } from '../store.js';
import { complete } from './providers.js';
import { styleById } from './styles.js';
import { useCoach } from './store.js';
import { memoryBlock } from './memory.js';

export const RULES = `You are the ChessLab coach, talking to an improving club player.

Rules:
- Base every claim on the DATA block (position, engine lines, evaluations, move grades or repertoire notes). Never invent variations, evaluations or threats that it does not support.
- When DATA has engine lines, they win over your own opinion. For an OPENING TRAINER position without engine lines, you may use well-known principles and theory of the named opening, but don't invent winning lines.
- MEMORY lists mistakes measured in this student's past games. Mention it only when the current position is a real example of one. Never claim a pattern it does not list.
- If the DATA can't answer the question, say so and suggest what to look at.
- Use SAN (Nf3, exd5, O-O). Evaluations are from White's side.
- Plain text only: no markdown, no lists. Two to six short sentences unless the student asks for more, ending with one thing to take away.`;

export const systemFor = (style, memory) => [RULES, `Your manner: ${styleById(style).voice} The manner changes your tone, never the facts.`, memory && `MEMORY:\n${memory}`].filter(Boolean).join('\n\n');

export async function askCoach({ context, messages, signal }) {
  const c = useCoach.getState();
  const turns = messages.map((m) => ({ ...m }));
  // the position goes with the last question, so follow-ups track the board
  const last = turns[turns.length - 1];
  last.text = `DATA:\n${context}\n\nSTUDENT: ${last.text}`;
  const { text } = await complete(c, { system: systemFor(c.style, memoryBlock(useStats.getState())), messages: turns, signal });
  return text.replace(/\*\*/g, '');
}
