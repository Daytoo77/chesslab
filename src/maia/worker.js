// Human-move predictions run here, off the main thread.
import { humanMoves, readNet } from './net.js';

const nets = {};
self.onmessage = ({ data: { id, level, buffer, fens } }) => {
  try {
    if (buffer) { nets[level] = readNet(buffer); self.postMessage({ id }); return; }
    self.postMessage({ id, value: humanMoves(nets[level], fens) });
  } catch (e) { self.postMessage({ id, error: String((e && e.message) || e) }); }
};
