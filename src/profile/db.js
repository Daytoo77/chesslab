// Game history is too large for localStorage, so it lives in IndexedDB.
// Falls back to memory when the browser blocks it (some private windows).
const memory = { months: new Map(), analysis: new Map() };
let opening = null;

function open() {
  if (!opening) {
    opening = new Promise((resolve) => {
      try {
        const r = indexedDB.open('chesslab_profile', 1);
        r.onupgradeneeded = () => { r.result.createObjectStore('months'); r.result.createObjectStore('analysis'); };
        r.onsuccess = () => resolve(r.result);
        r.onerror = r.onblocked = () => resolve(null);
      } catch { resolve(null); }
    });
  }
  return opening;
}
const done = (req) => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });

async function put(store, key, value) {
  const db = await open();
  if (!db) { memory[store].set(key, value); return; }
  await done(db.transaction(store, 'readwrite').objectStore(store).put(value, key));
}
async function all(store, prefix) {
  const db = await open();
  if (!db) return [...memory[store]].filter(([k]) => k.startsWith(prefix)).map(([, v]) => v);
  return done(db.transaction(store).objectStore(store).getAll(IDBKeyRange.bound(prefix, `${prefix}\uffff`)));
}
async function clear(store, prefix) {
  const db = await open();
  if (!db) { for (const k of [...memory[store].keys()]) if (k.startsWith(prefix)) memory[store].delete(k); return; }
  await done(db.transaction(store, 'readwrite').objectStore(store).delete(IDBKeyRange.bound(prefix, `${prefix}\uffff`)));
}

const u = (user) => `${user.trim().toLowerCase()}|`;
export const saveMonth = (user, m) => put('months', u(user) + m.month, m);
export const loadMonths = (user) => all('months', u(user));
export const saveAnalysis = (user, a) => put('analysis', u(user) + a.id, a);
export const loadAnalyses = (user) => all('analysis', u(user));
export const forgetPlayer = async (user) => { await clear('months', u(user)); await clear('analysis', u(user)); };
