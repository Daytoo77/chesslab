// Asks the Maia worker how players of a given level move. The networks ship inside
// the app, so this works offline.
import MaiaWorker from './worker.js?worker&inline';
import n1100 from './maia-1100.bin?url';
import n1500 from './maia-1500.bin?url';
import n1900 from './maia-1900.bin?url';

const URLS = { 1100: n1100, 1500: n1500, 1900: n1900 };
let worker = null, seq = 0;
const waiting = new Map(), loaded = {}, cache = new Map();

function send(msg, transfer) {
  if (!worker) {
    worker = new MaiaWorker();
    worker.onmessage = ({ data }) => { const p = waiting.get(data.id); waiting.delete(data.id); if (data.error) p.reject(new Error(data.error)); else p.resolve(data.value); };
  }
  const id = ++seq;
  return new Promise((resolve, reject) => { waiting.set(id, { resolve, reject }); worker.postMessage({ id, ...msg }, transfer || []); });
}
async function bytes(url) {
  const m = url.match(/^data:[^,]*;base64,/);
  if (!m) return (await fetch(url)).arrayBuffer();
  return Uint8Array.from(atob(url.slice(m[0].length)), (c) => c.charCodeAt(0)).buffer;
}
function load(level) {
  if (!loaded[level]) {
    loaded[level] = bytes(URLS[level]).then((buffer) => send({ level, buffer }, [buffer]));
    loaded[level].catch(() => { delete loaded[level]; });
  }
  return loaded[level];
}

// fens: the game so far, current position last. -> [{ san, from, to, p }], likeliest first
export function playersMoves(fens, level) {
  const key = `${level}|${fens.slice(-8).join('|')}`;
  if (!cache.has(key)) {
    if (cache.size > 400) cache.delete(cache.keys().next().value);
    const p = load(level).then(() => send({ level, fens }));
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return cache.get(key);
}
